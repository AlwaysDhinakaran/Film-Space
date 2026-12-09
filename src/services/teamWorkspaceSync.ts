import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  flattenScreenplaysForFirestore,
  unflattenScreenplaysFromFirestore,
  validateTeamJoinInput,
  isMasterAdminEmail,
  hashTeamPassword,
  MAX_TEAM_MEMBERS,
  TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID,
  buildFirestoreRollingChatRelayRecord,
  type FlattenedScreenplayDoc,
  type TeamMemberSummary,
  type TeamPermissionLevel,
  type TeamUserAccount,
  type Project,
  type ScreenplayDoc,
  type StudioTask,
  type ModuleRecord,
  type DeletedProject,
  type TeamChatBackupArchive,
} from '../utils/studioLogic';
import {
  purgeStaleFirebaseAuthStorage,
  isFirestoreAuthTokenHealthy,
  type WorkspaceBackupPayload,
} from './googleDriveSync';

purgeStaleFirebaseAuthStorage();

const app =
  getApps().find((a) => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  if (typeof window !== 'undefined') {
    try {
      return initializeFirestore(
        app,
        {
          experimentalForceLongPolling: true,
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      // Fallback if Firestore was already initialized for this app and databaseId
    }
  }
  return getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = createFirestoreInstance();

function createMemoryAuthForDefaultApp(): Auth {
  try {
    return initializeAuth(app, {
      persistence: inMemoryPersistence,
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createMemoryAuthForDefaultApp();

export const MASTER_WORKSPACE_ID = 'master_studio';

// Validate connection to Firestore on boot per skill requirements
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline') &&
      !error.message.includes('token-service-api')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface TeamMemberRecord {
  uid: string;
  workspaceId: string;
  displayName: string;
  role: string;
  permission?: TeamPermissionLevel;
  userId?: string;
  accessKeyUsed: string;
  status: 'active' | 'revoked';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SharedWorkspaceDocument {
  workspaceId: string;
  ownerId: string;
  studioName: string;
  defaultMargin: 'normal' | 'narrow';
  draftEdgeShadow: boolean;
  activeAccessKey: string;
  memberCount: number;
  memberSummaries: TeamMemberSummary[];
  projects: Project[];
  screenplays: FlattenedScreenplayDoc[];
  tasks: StudioTask[];
  moduleRecords: ModuleRecord[];
  bin: DeletedProject[];
  deletedModuleRecordIds?: string[];
  updatedByUid: string;
  updatedByName: string;
  updatedByRole: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

function sanitizeForFirestore<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

/**
 * Ensures zero base64 binary blobs enter Firestore documents (1 MB hard limit):
 * - Rebuilds `mod-team-chats-live-relay` through `buildFirestoreRollingChatRelayRecord` (strips all `data:` URLs).
 * - Strips any inline base64 `data:` payloads from oversized module records so real-time sync never breaks.
 */
function sanitizeModuleRecordsForFirestore(records: ModuleRecord[]): ModuleRecord[] {
  const cleaned = (records || []).slice(0, 200).map((rec) => {
    if (!rec || typeof rec !== 'object') return rec;
    if (
      (rec.id === TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID ||
        rec.id === 'mod-team-chats-live-relay-v1') &&
      typeof rec.details === 'string'
    ) {
      try {
        const parsed = JSON.parse(rec.details) as TeamChatBackupArchive;
        if (parsed && Array.isArray(parsed.channels)) {
          return buildFirestoreRollingChatRelayRecord(parsed);
        }
      } catch {
        // Fall through to size guard
      }
    }
    if (typeof rec.details === 'string' && rec.details.length > 250_000 && rec.details.includes('data:')) {
      return {
        ...rec,
        details: rec.details.replace(/data:[a-zA-Z0-9/+.-]+;base64,[A-Za-z0-9+/=]{1024,}/g, ''),
      };
    }
    return rec;
  });
  return sanitizeForFirestore(cleaned);
}

/**
 * Checks if a user already has an active membership record in the Master Workspace.
 */
export async function fetchUserTeamMembership(
  uid: string
): Promise<TeamMemberRecord | null> {
  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) {
    return null;
  }
  const path = `workspaces/${MASTER_WORKSPACE_ID}/members/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', uid));
    if (!snap.exists()) return null;
    return snap.data() as TeamMemberRecord;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Missing or insufficient permissions') ||
        error.message.includes('token-service-api'))
    ) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Subscribes to the current user's membership record so role or revocation changes reflect live.
 */
export function subscribeToUserMembership(
  uid: string,
  onChange: (member: TeamMemberRecord | null) => void
): Unsubscribe {
  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) {
    onChange(null);
    return () => {};
  }
  const path = `workspaces/${MASTER_WORKSPACE_ID}/members/${uid}`;
  return onSnapshot(
    doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', uid),
    (snap) => {
      if (snap.exists()) {
        onChange(snap.data() as TeamMemberRecord);
      } else {
        onChange(null);
      }
    },
    (error) => {
      if (
        error instanceof Error &&
        (error.message.includes('Missing or insufficient permissions') ||
          error.message.includes('token-service-api'))
      ) {
        onChange(null);
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/**
 * Subscribes to the shared Master Studio Workspace document for real-time collaboration across up to 10 users.
 */
export function subscribeToMasterWorkspace(
  onUpdate: (docData: SharedWorkspaceDocument | null) => void
): Unsubscribe {
  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) {
    onUpdate(null);
    return () => {};
  }
  const path = `workspaces/${MASTER_WORKSPACE_ID}`;
  return onSnapshot(
    doc(db, 'workspaces', MASTER_WORKSPACE_ID),
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as SharedWorkspaceDocument);
      } else {
        onUpdate(null);
      }
    },
    (error) => {
      if (
        error instanceof Error &&
        (error.message.includes('Missing or insufficient permissions') ||
          error.message.includes('token-service-api'))
      ) {
        onUpdate(null);
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/**
 * Master Admin: Creates or rotates the Team Access Key and initializes/updates the shared Master Workspace.
 */
export async function initializeOrRotateMasterAccessKey(
  user: User,
  newKeyCode: string,
  payload: WorkspaceBackupPayload,
  existingDoc?: SharedWorkspaceDocument | null
): Promise<string> {
  if (!isMasterAdminEmail(user.email)) {
    throw new Error('Only the Master Account (info.dhinakaran@gmail.com) can create or rotate the Team Access Key.');
  }
  const cleanKey = newKeyCode.trim().toUpperCase();
  if (cleanKey.length < 6 || cleanKey.length > 32 || !/^[a-zA-Z0-9_\-]+$/.test(cleanKey)) {
    throw new Error('Team Access Key must be 6–32 characters (letters, numbers, hyphens).');
  }

  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) {
    return cleanKey;
  }

  const masterName = (user.displayName || 'Master Producer').trim().slice(0, 80);

  // 1. Create the AccessKey document in /accessKeys/{cleanKey}
  const keyPath = `accessKeys/${cleanKey}`;
  try {
    await setDoc(doc(db, 'accessKeys', cleanKey), {
      keyCode: cleanKey,
      workspaceId: MASTER_WORKSPACE_ID,
      ownerId: user.uid,
      active: true,
      maxMembers: MAX_TEAM_MEMBERS,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, keyPath);
  }

  // 2. Ensure Master Admin's own member record exists in /workspaces/master_studio/members/{uid}
  const memberPath = `workspaces/${MASTER_WORKSPACE_ID}/members/${user.uid}`;
  try {
    const existingMemberSnap = await getDoc(
      doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', user.uid)
    );
    if (!existingMemberSnap.exists()) {
      await setDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', user.uid), {
        uid: user.uid,
        workspaceId: MASTER_WORKSPACE_ID,
        displayName: masterName,
        role: 'Master Admin',
        accessKeyUsed: cleanKey,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', user.uid), {
        displayName: masterName,
        role: 'Master Admin',
        accessKeyUsed: cleanKey,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, memberPath);
  }

  // 3. Create or update /workspaces/master_studio
  const wsPath = `workspaces/${MASTER_WORKSPACE_ID}`;
  const existingSummaries = existingDoc?.memberSummaries || [];
  const hasMasterInRoster = existingSummaries.some((m) => m.uid === user.uid);
  const updatedSummaries: TeamMemberSummary[] = hasMasterInRoster
    ? existingSummaries.map((m) =>
        m.uid === user.uid
          ? { ...m, displayName: masterName, role: 'Master Admin', status: 'active' as const }
          : m
      )
    : [
        {
          uid: user.uid,
          displayName: masterName,
          role: 'Master Admin',
          status: 'active' as const,
          joinedAt: new Date().toISOString(),
        },
        ...existingSummaries,
      ].slice(0, MAX_TEAM_MEMBERS);

  const activeCount = Math.min(
    MAX_TEAM_MEMBERS,
    Math.max(1, updatedSummaries.filter((m) => m.status === 'active').length)
  );

  const sanitizedProjects = sanitizeForFirestore((payload.projects || []).slice(0, 50));
  const sanitizedScreenplays = sanitizeForFirestore(
    flattenScreenplaysForFirestore(payload.screenplaysByProject || {})
  );
  const sanitizedTasks = sanitizeForFirestore((payload.tasks || []).slice(0, 200));
  const sanitizedModules = sanitizeModuleRecordsForFirestore(payload.moduleRecords || []);
  const sanitizedBin = sanitizeForFirestore((payload.bin || []).slice(0, 50));
  const sanitizedDeletedModuleIds = Array.from(
    new Set(
      (payload.deletedModuleRecordIds || [])
        .map((id) => String(id || '').trim())
        .filter(Boolean)
    )
  ).slice(0, 500);

  try {
    const wsSnap = await getDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID));
    if (!wsSnap.exists()) {
      await setDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID), {
        workspaceId: MASTER_WORKSPACE_ID,
        ownerId: user.uid,
        studioName: (payload.studioName || 'Film Studio').slice(0, 120),
        defaultMargin: payload.defaultMargin === 'narrow' ? 'narrow' : 'normal',
        draftEdgeShadow: Boolean(payload.draftEdgeShadow),
        activeAccessKey: cleanKey,
        memberCount: activeCount,
        memberSummaries: updatedSummaries,
        projects: sanitizedProjects,
        screenplays: sanitizedScreenplays,
        tasks: sanitizedTasks,
        moduleRecords: sanitizedModules,
        bin: sanitizedBin,
        deletedModuleRecordIds: sanitizedDeletedModuleIds,
        updatedByUid: user.uid,
        updatedByName: masterName,
        updatedByRole: 'Master Admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID), {
        studioName: (payload.studioName || 'Film Studio').slice(0, 120),
        defaultMargin: payload.defaultMargin === 'narrow' ? 'narrow' : 'normal',
        draftEdgeShadow: Boolean(payload.draftEdgeShadow),
        activeAccessKey: cleanKey,
        memberCount: activeCount,
        memberSummaries: updatedSummaries,
        projects: sanitizedProjects,
        screenplays: sanitizedScreenplays,
        tasks: sanitizedTasks,
        moduleRecords: sanitizedModules,
        bin: sanitizedBin,
        deletedModuleRecordIds: sanitizedDeletedModuleIds,
        updatedByUid: user.uid,
        updatedByName: masterName,
        updatedByRole: 'Master Admin',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, wsPath);
  }

  return cleanKey;
}

/**
 * Team Member: Joins the Master Workspace using the Team Access Key, their Full Name, and their Role.
 */
export async function joinTeamWorkspaceWithKey(input: {
  user: User;
  accessKey: string;
  displayName: string;
  role: string;
}): Promise<{
  member: TeamMemberRecord;
  workspacePayload: WorkspaceBackupPayload;
}> {
  const validation = validateTeamJoinInput({
    accessKey: input.accessKey,
    displayName: input.displayName,
    role: input.role,
  });
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { normalizedKey, normalizedName, normalizedRole } = validation;

  // Step 1: Verify the Team Access Key document in /accessKeys/{normalizedKey}
  const keyPath = `accessKeys/${normalizedKey}`;
  let keySnap;
  try {
    keySnap = await getDoc(doc(db, 'accessKeys', normalizedKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, keyPath);
  }

  if (!keySnap.exists() || keySnap.data()?.active !== true) {
    throw new Error(
      'Invalid or expired Team Access Key. Please ask the Master Account for the current active Team Access Key.'
    );
  }

  // Step 2: Create or update the user's membership record in /workspaces/master_studio/members/{uid}
  const memberPath = `workspaces/${MASTER_WORKSPACE_ID}/members/${input.user.uid}`;
  try {
    const existingMember = await getDoc(
      doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', input.user.uid)
    );
    if (!existingMember.exists()) {
      await setDoc(
        doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', input.user.uid),
        {
          uid: input.user.uid,
          workspaceId: MASTER_WORKSPACE_ID,
          displayName: normalizedName,
          role: normalizedRole,
          accessKeyUsed: normalizedKey,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
    } else {
      await updateDoc(
        doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', input.user.uid),
        {
          displayName: normalizedName,
          role: normalizedRole,
           updatedAt: serverTimestamp(),
        }
      );
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Missing or insufficient permissions')
    ) {
      throw new Error(
        'Could not join with this Team Access Key (either the key was rotated by the Master Account or the 10-user team limit is full).'
      );
    }
    handleFirestoreError(error, OperationType.CREATE, memberPath);
  }

  // Step 3: Now that the user is an active member, read /workspaces/master_studio and add them to memberSummaries
  const wsPath = `workspaces/${MASTER_WORKSPACE_ID}`;
  let wsData: SharedWorkspaceDocument;
  try {
    const wsSnap = await getDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID));
    if (!wsSnap.exists()) {
      throw new Error('Master Workspace has not been initialized yet.');
    }
    wsData = wsSnap.data() as SharedWorkspaceDocument;

    const currentSummaries = wsData.memberSummaries || [];
    const alreadyInList = currentSummaries.some((m) => m.uid === input.user.uid);
    const nextSummaries: TeamMemberSummary[] = alreadyInList
      ? currentSummaries.map((m) =>
          m.uid === input.user.uid
            ? {
                ...m,
                displayName: normalizedName,
                role: normalizedRole,
                status: 'active' as const,
              }
            : m
        )
      : [
          ...currentSummaries,
          {
            uid: input.user.uid,
            displayName: normalizedName,
            role: normalizedRole,
            status: 'active' as const,
            joinedAt: new Date().toISOString(),
          },
        ].slice(0, MAX_TEAM_MEMBERS);

    const nextCount = Math.min(
      MAX_TEAM_MEMBERS,
      Math.max(1, nextSummaries.filter((m) => m.status === 'active').length)
    );

    if (!alreadyInList && wsData.memberCount < MAX_TEAM_MEMBERS) {
      await updateDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID), {
        memberCount: nextCount,
        memberSummaries: nextSummaries,
        updatedByUid: input.user.uid,
        updatedByName: normalizedName,
        updatedByRole: normalizedRole,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, wsPath);
  }

  const workspacePayload = convertSharedDocToBackupPayload(wsData!);
  return {
    member: {
      uid: input.user.uid,
      workspaceId: MASTER_WORKSPACE_ID,
      displayName: normalizedName,
      role: normalizedRole,
      accessKeyUsed: normalizedKey,
      status: 'active',
    },
    workspacePayload,
  };
}

/**
 * Syncs local studio changes (projects, screenplays, tasks, moduleRecords, bin) live to Firestore
 * so all connected team members see the updates in real time.
 */
export async function pushWorkspaceChangesToTeam(
  user: User,
  memberName: string,
  memberRole: string,
  payload: WorkspaceBackupPayload
): Promise<void> {
  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) return;
  const wsPath = `workspaces/${MASTER_WORKSPACE_ID}`;
  const sanitizedProjects = sanitizeForFirestore((payload.projects || []).slice(0, 50));
  const sanitizedScreenplays = sanitizeForFirestore(
    flattenScreenplaysForFirestore(payload.screenplaysByProject || {})
  );
  const sanitizedTasks = sanitizeForFirestore((payload.tasks || []).slice(0, 200));
  const sanitizedModules = sanitizeModuleRecordsForFirestore(payload.moduleRecords || []);
  const sanitizedBin = sanitizeForFirestore((payload.bin || []).slice(0, 50));
  const sanitizedDeletedModuleIds = Array.from(
    new Set(
      (payload.deletedModuleRecordIds || [])
        .map((id) => String(id || '').trim())
        .filter(Boolean)
    )
  ).slice(0, 500);

  try {
    await updateDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID), {
      studioName: (payload.studioName || 'Film Studio').slice(0, 120),
      defaultMargin: payload.defaultMargin === 'narrow' ? 'narrow' : 'normal',
      draftEdgeShadow: Boolean(payload.draftEdgeShadow),
      projects: sanitizedProjects,
      screenplays: sanitizedScreenplays,
      tasks: sanitizedTasks,
      moduleRecords: sanitizedModules,
      bin: sanitizedBin,
      deletedModuleRecordIds: sanitizedDeletedModuleIds,
      updatedByUid: user.uid,
      updatedByName: (memberName || user.displayName || 'Team Member').slice(0, 80),
      updatedByRole: (memberRole || 'Team Member').slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, wsPath);
  }
}

/**
 * Master Admin: Revokes a team member's access so they can no longer read or edit the workspace.
 */
export async function revokeTeamMemberAccess(
  masterUser: User,
  targetMember: TeamMemberSummary,
  currentDoc: SharedWorkspaceDocument
): Promise<void> {
  if (!isMasterAdminEmail(masterUser.email)) {
    throw new Error('Only the Master Account can remove team members.');
  }
  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) return;
  const memberPath = `workspaces/${MASTER_WORKSPACE_ID}/members/${targetMember.uid}`;
  try {
    await updateDoc(
      doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'members', targetMember.uid),
      {
        displayName: targetMember.displayName.slice(0, 80),
        role: targetMember.role.slice(0, 60),
        accessKeyUsed: currentDoc.activeAccessKey,
        status: 'revoked',
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, memberPath);
  }

  const wsPath = `workspaces/${MASTER_WORKSPACE_ID}`;
  const updatedSummaries = (currentDoc.memberSummaries || []).filter(
    (m) => m.uid !== targetMember.uid
  );
  const nextCount = Math.max(1, updatedSummaries.filter((m) => m.status === 'active').length);

  try {
    await updateDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID), {
      studioName: currentDoc.studioName,
      defaultMargin: currentDoc.defaultMargin,
      draftEdgeShadow: currentDoc.draftEdgeShadow,
      activeAccessKey: currentDoc.activeAccessKey,
      memberCount: nextCount,
      memberSummaries: updatedSummaries,
      projects: currentDoc.projects,
      screenplays: currentDoc.screenplays,
      tasks: currentDoc.tasks,
      moduleRecords: currentDoc.moduleRecords,
      bin: currentDoc.bin,
      updatedByUid: masterUser.uid,
      updatedByName: (masterUser.displayName || 'Master Admin').slice(0, 80),
      updatedByRole: 'Master Admin',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, wsPath);
  }
}

export function convertSharedDocToBackupPayload(
  docData: SharedWorkspaceDocument
): WorkspaceBackupPayload {
  return {
    schemaVersion: '1.0',
    syncedAt: new Date().toISOString(),
    studioName: docData.studioName || 'Film Studio',
    defaultMargin: docData.defaultMargin === 'narrow' ? 'narrow' : 'normal',
    draftEdgeShadow:
      typeof docData.draftEdgeShadow === 'boolean' ? docData.draftEdgeShadow : true,
    projects: Array.isArray(docData.projects) ? docData.projects : [],
    screenplaysByProject: unflattenScreenplaysFromFirestore(docData.screenplays || []),
    tasks: Array.isArray(docData.tasks) ? docData.tasks : [],
    moduleRecords: Array.isArray(docData.moduleRecords) ? docData.moduleRecords : [],
    bin: Array.isArray(docData.bin) ? docData.bin : [],
    deletedModuleRecordIds: Array.isArray(docData.deletedModuleRecordIds)
      ? docData.deletedModuleRecordIds
          .map((id) => String(id || '').trim())
          .filter(Boolean)
          .slice(0, 500)
      : [],
  };
}

export interface TeamUserCredentialFirestoreDoc {
  credentialId: string;
  userId: string;
  workspaceId: string;
  displayName: string;
  email: string;
  role: string;
  permission: TeamPermissionLevel;
  permissionPresetId?: string;
  permissionPresetName?: string;
  assignedPresetSnapshotJson?: string;
  passwordHash: string;
  accessKey: string;
  status: 'active' | 'suspended';
  mustChangePassword: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

/**
 * Master Admin: Saves or updates a created Team User's credential document in Firestore
 * at /workspaces/master_studio/credentials/{userId}
 */
export async function saveTeamUserCredentialToFirestore(
  masterUser: User,
  account: TeamUserAccount
): Promise<void> {
  if (!isMasterAdminEmail(masterUser.email)) {
    throw new Error('Only the Master Account (info.dhinakaran@gmail.com) can manage team user credentials in cloud.');
  }
  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) return;
  const credId = account.userId.trim().toUpperCase();
  const credPath = `workspaces/${MASTER_WORKSPACE_ID}/credentials/${credId}`;
  try {
    const existingSnap = await getDoc(
      doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', credId)
    );
    const firestorePermission: TeamPermissionLevel =
      account.permission === 'view' ||
      account.permission === 'comment' ||
      account.permission === 'edit' ||
      account.permission === 'full'
        ? account.permission
        : 'view';

    const cleanPresetId = (account.permissionPresetId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, '')
      .slice(0, 80);
    const cleanPresetName = (account.permissionPresetName || '').trim().slice(0, 120);
    let snapshotJson = '';
    if (account.assignedPresetSnapshot) {
      try {
        const rawJson = JSON.stringify(account.assignedPresetSnapshot);
        if (rawJson.length <= 12000) {
          snapshotJson = rawJson;
        }
      } catch {
        snapshotJson = '';
      }
    }

    const optionalRoleFields: Record<string, string> = {};
    if (cleanPresetId.length >= 1) {
      optionalRoleFields.permissionPresetId = cleanPresetId;
    }
    if (cleanPresetName.length >= 1) {
      optionalRoleFields.permissionPresetName = cleanPresetName;
    }
    if (snapshotJson.length > 0) {
      optionalRoleFields.assignedPresetSnapshotJson = snapshotJson;
    }

    if (!existingSnap.exists()) {
      await setDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', credId), {
        credentialId: credId,
        userId: credId,
        workspaceId: MASTER_WORKSPACE_ID,
        displayName: account.displayName.slice(0, 80),
        email: account.email.trim().toLowerCase().slice(0, 120),
        role: account.role.slice(0, 60),
        permission: firestorePermission,
        ...optionalRoleFields,
        passwordHash: account.passwordHash,
        accessKey: account.accessKey.trim().toUpperCase(),
        status: account.status,
        mustChangePassword: Boolean(account.mustChangePassword),
        createdByUid: masterUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      await updateDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', credId), {
        credentialId: credId,
        userId: credId,
        workspaceId: MASTER_WORKSPACE_ID,
        displayName: account.displayName.slice(0, 80),
        email: account.email.trim().toLowerCase().slice(0, 120),
        role: account.role.slice(0, 60),
        permission: firestorePermission,
        ...optionalRoleFields,
        passwordHash: account.passwordHash,
        accessKey: account.accessKey.trim().toUpperCase(),
        status: account.status,
        mustChangePassword: Boolean(account.mustChangePassword),
        createdByUid: existingData.createdByUid || masterUser.uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, credPath);
  }
}

/**
 * Team User: Fetches a credential record from Firestore if signed in with Google.
 */
export async function fetchTeamUserCredentialFromFirestore(
  userId: string
): Promise<TeamUserCredentialFirestoreDoc | null> {
  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) return null;
  const cleanId = userId.trim().toUpperCase();
  if (!cleanId) return null;
  try {
    const snap = await getDoc(
      doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', cleanId)
    );
    if (!snap.exists()) return null;
    return snap.data() as TeamUserCredentialFirestoreDoc;
  } catch {
    return null;
  }
}

/**
 * Team User / Master Admin: Updates a user's password hash in Firestore after first-login password change.
 */
export async function updateTeamUserPasswordInFirestore(
  userId: string,
  newPlainPassword: string
): Promise<void> {
  const cleanId = userId.trim().toUpperCase();
  if (!cleanId || !isFirestoreAuthTokenHealthy() || !auth.currentUser) return;
  try {
    const ref = doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', cleanId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const existing = snap.data() as TeamUserCredentialFirestoreDoc;
    await updateDoc(ref, {
      credentialId: existing.credentialId || existing.userId,
      userId: existing.userId,
      workspaceId: existing.workspaceId,
      displayName: existing.displayName,
      email: existing.email,
      role: existing.role,
      permission: existing.permission,
      passwordHash: hashTeamPassword(cleanId, newPlainPassword),
      accessKey: existing.accessKey,
      status: existing.status,
      mustChangePassword: false,
      createdByUid: existing.createdByUid,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking if user is logged in locally without Google Auth
  }
}

/**
 * Master Admin: Deletes a created user credential from Firestore.
 */
export async function deleteTeamUserCredentialFromFirestore(
  masterUser: User,
  userId: string
): Promise<void> {
  if (!isMasterAdminEmail(masterUser.email)) return;
  if (!isFirestoreAuthTokenHealthy() || !auth.currentUser) return;
  const cleanId = userId.trim().toUpperCase();
  const credPath = `workspaces/${MASTER_WORKSPACE_ID}/credentials/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', cleanId));
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, credPath);
  }
}
