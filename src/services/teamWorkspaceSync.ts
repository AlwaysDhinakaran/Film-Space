import { type User } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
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
  computeTeamLoginProofId,
  computeTeamPasswordLoginProofId,
  MAX_TEAM_MEMBERS,
  TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID,
  buildFirestoreRollingChatRelayRecord,
  type FlattenedScreenplayDoc,
  type TeamMemberSummary,
  type TeamPermissionLevel,
  type TeamAccountType,
  type TeamUserAccount,
  type MasterAccessKeyRecord,
  type CustomPermissionPreset,
  type Project,
  type ScreenplayDoc,
  type StudioTask,
  type ModuleRecord,
  type DeletedProject,
  type TeamChatBackupArchive,
} from '../utils/studioLogic';
import {
  sharedFirebaseApp,
  sharedFirebaseAuth,
  isFirestoreAuthTokenHealthy,
  type WorkspaceBackupPayload,
} from './googleDriveSync';

const app = sharedFirebaseApp;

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
export const auth = sharedFirebaseAuth;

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

let ensureMasterWorkspaceInFlight: Promise<boolean> | null = null;

/**
 * Ensures the parent /workspaces/master_studio document exists in Firestore
 * before Master writes child credentials, loginProofs, or permissionPresets.
 * Deduplicates concurrent calls so parallel user backfills never race on creation.
 */
async function ensureMasterWorkspaceDocExists(masterUser: User): Promise<boolean> {
  const currentUid = auth.currentUser?.uid || masterUser.uid;
  if (!auth.currentUser || !isMasterAdminEmail(auth.currentUser.email)) return false;
  if (ensureMasterWorkspaceInFlight) {
    return ensureMasterWorkspaceInFlight;
  }
  const wsRef = doc(db, 'workspaces', MASTER_WORKSPACE_ID);
  ensureMasterWorkspaceInFlight = (async () => {
    try {
      const wsSnap = await getDoc(wsRef);
      if (wsSnap.exists()) return true;
      const masterName =
        (masterUser.displayName || '').trim().slice(0, 80) || 'Dhinakaran';
      await setDoc(wsRef, {
        workspaceId: MASTER_WORKSPACE_ID,
        ownerId: currentUid,
        studioName: 'Film Studio Production',
        defaultMargin: 'normal',
        draftEdgeShadow: true,
        activeAccessKey: 'FS-TEAM-2026',
        memberCount: 1,
        memberSummaries: [
          {
            uid: currentUid,
            displayName: masterName,
            role: 'Master Admin',
            status: 'active',
            joinedAt: new Date().toISOString(),
          },
        ],
        projects: [],
        screenplays: [],
        tasks: [],
        moduleRecords: [],
        bin: [],
        deletedModuleRecordIds: [],
        updatedByUid: currentUid,
        updatedByName: masterName,
        updatedByRole: 'Master Admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('token-service-api')) {
        return false;
      }
      handleFirestoreError(error, OperationType.WRITE, `workspaces/${MASTER_WORKSPACE_ID}`);
    } finally {
      ensureMasterWorkspaceInFlight = null;
    }
  })();
  return ensureMasterWorkspaceInFlight;
}

function buildOptionalCredentialFields(account: TeamUserAccount): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  if (account.accountType === 'team' || account.accountType === 'guest') {
    fields.accountType = account.accountType;
  }
  const cleanExpires = (account.expiresAtIso || '').trim().slice(0, 40);
  if (cleanExpires) fields.expiresAtIso = cleanExpires;
  const cleanGroupId = (account.groupId || '').trim().slice(0, 80);
  if (cleanGroupId) fields.groupId = cleanGroupId;
  const cleanGroupName = (account.groupName || '').trim().slice(0, 120);
  if (cleanGroupName) fields.groupName = cleanGroupName;
  if (Array.isArray(account.allowedProjectIds)) {
    const cleanProjectIds = Array.from(
      new Set(
        account.allowedProjectIds
          .map((pid) => String(pid || '').trim())
          .filter(Boolean)
      )
    ).slice(0, 50);
    fields.allowedProjectIds = cleanProjectIds;
  }
  const cleanPresetId = (account.permissionPresetId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '')
    .slice(0, 80);
  if (cleanPresetId.length >= 1) fields.permissionPresetId = cleanPresetId;
  const cleanPresetName = (account.permissionPresetName || '').trim().slice(0, 120);
  if (cleanPresetName.length >= 1) fields.permissionPresetName = cleanPresetName;
  if (account.assignedPresetSnapshot) {
    try {
      const rawJson = JSON.stringify(account.assignedPresetSnapshot);
      if (rawJson.length > 0 && rawJson.length <= 12000) {
        fields.assignedPresetSnapshotJson = rawJson;
      }
    } catch {
      // Skip invalid snapshot
    }
  }
  const cleanCreatedIso = (account.createdAtIso || '').trim().slice(0, 40);
  if (cleanCreatedIso) fields.createdAtIso = cleanCreatedIso;
  const cleanUpdatedIso = (account.updatedAtIso || new Date().toISOString()).trim().slice(0, 40);
  if (cleanUpdatedIso) fields.updatedAtIso = cleanUpdatedIso;
  return fields;
}

function mapFirestoreDocToTeamUserAccount(data: Record<string, any>): TeamUserAccount {
  let parsedSnapshot: TeamUserAccount['assignedPresetSnapshot'] | undefined;
  if (typeof data.assignedPresetSnapshotJson === 'string' && data.assignedPresetSnapshotJson.length > 0) {
    try {
      parsedSnapshot = JSON.parse(data.assignedPresetSnapshotJson);
    } catch {
      parsedSnapshot = undefined;
    }
  }
  const createdIso =
    typeof data.createdAtIso === 'string' && data.createdAtIso
      ? data.createdAtIso
      : new Date().toISOString();
  const updatedIso =
    typeof data.updatedAtIso === 'string' && data.updatedAtIso
      ? data.updatedAtIso
      : createdIso;

  return {
    userId: String(data.userId || data.credentialId || '').trim().toUpperCase(),
    displayName: String(data.displayName || 'Team Member'),
    email: typeof data.email === 'string' ? data.email : '',
    role: String(data.role || 'Team Member'),
    permission: (data.permission || 'view') as TeamPermissionLevel,
    accountType: (data.accountType === 'guest' ? 'guest' : 'team') as TeamAccountType,
    expiresAtIso: typeof data.expiresAtIso === 'string' ? data.expiresAtIso : undefined,
    tempPassword: '',
    passwordHash: String(data.passwordHash || ''),
    mustChangePassword: Boolean(data.mustChangePassword),
    accessKey: String(data.accessKey || 'FS-TEAM-2026').trim().toUpperCase(),
    allowedProjectIds: Array.isArray(data.allowedProjectIds)
      ? data.allowedProjectIds.map((id: unknown) => String(id || '').trim()).filter(Boolean)
      : undefined,
    groupId: typeof data.groupId === 'string' ? data.groupId : undefined,
    groupName: typeof data.groupName === 'string' ? data.groupName : undefined,
    permissionPresetId:
      typeof data.permissionPresetId === 'string' ? data.permissionPresetId : undefined,
    permissionPresetName:
      typeof data.permissionPresetName === 'string' ? data.permissionPresetName : undefined,
    assignedPresetSnapshot: parsedSnapshot,
    status: data.status === 'suspended' ? 'suspended' : 'active',
    createdAtIso: createdIso,
    updatedAtIso: updatedIso,
  };
}

/**
 * Master Admin: Saves or updates a created Team User's credential document in Firestore
 * at /workspaces/master_studio/credentials/{userId} AND its zero-PII login proof at
 * /workspaces/master_studio/loginProofs/{proofId} so mobile & laptop stay in instant sync
 * and the new account can log in immediately from any device.
 */
export async function saveTeamUserCredentialToFirestore(
  masterUser: User,
  account: TeamUserAccount,
  previousAccount?: TeamUserAccount
): Promise<boolean> {
  if (!isMasterAdminEmail(masterUser.email)) {
    throw new Error('Only the Master Account (info.dhinakaran@gmail.com) can manage team user credentials in cloud.');
  }
  const activeAuthUser = auth.currentUser;
  if (!activeAuthUser || !isMasterAdminEmail(activeAuthUser.email)) return false;
  if (!isFirestoreAuthTokenHealthy()) {
    try {
      await activeAuthUser.getIdToken(false);
    } catch {
      return false;
    }
  }
  const credId = account.userId.trim().toUpperCase();
  const cleanAccessKey = account.accessKey.trim().toUpperCase();
  const cleanPasswordHash = (
    account.passwordHash ||
    (account.tempPassword ? hashTeamPassword(credId, account.tempPassword) : '')
  ).trim();
  if (!credId || !cleanPasswordHash || cleanAccessKey.length < 6) {
    return false;
  }

  const wsReady = await ensureMasterWorkspaceDocExists(activeAuthUser);
  if (!wsReady) return false;

  const credPath = `workspaces/${MASTER_WORKSPACE_ID}/credentials/${credId}`;
  const firestorePermission: TeamPermissionLevel =
    account.permission === 'view' ||
    account.permission === 'comment' ||
    account.permission === 'edit' ||
    account.permission === 'full'
      ? account.permission
      : 'view';
  const safeRole =
    (account.role || 'Team Member').trim() === 'Master Admin'
      ? 'Producer'
      : (account.role || 'Team Member').trim().slice(0, 60);
  const safeEmail = (account.email || `${credId.toLowerCase()}@studio.local`)
    .trim()
    .toLowerCase()
    .slice(0, 120);
  const optionalFields = buildOptionalCredentialFields({
    ...account,
    passwordHash: cleanPasswordHash,
  });

  try {
    const credRef = doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', credId);
    const existingSnap = await getDoc(credRef);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    if (!existingSnap.exists()) {
      await setDoc(credRef, {
        credentialId: credId,
        userId: credId,
        workspaceId: MASTER_WORKSPACE_ID,
        displayName: (account.displayName || credId).trim().slice(0, 80),
        email: safeEmail,
        role: safeRole,
        permission: firestorePermission,
        ...optionalFields,
        passwordHash: cleanPasswordHash,
        accessKey: cleanAccessKey,
        status: account.status === 'suspended' ? 'suspended' : 'active',
        mustChangePassword: Boolean(account.mustChangePassword),
        createdByUid: activeAuthUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(credRef, {
        displayName: (account.displayName || credId).trim().slice(0, 80) || credId,
        email: safeEmail,
        role: safeRole,
        permission: firestorePermission,
        ...optionalFields,
        passwordHash: cleanPasswordHash,
        accessKey: cleanAccessKey,
        status: account.status === 'suspended' ? 'suspended' : 'active',
        mustChangePassword: Boolean(account.mustChangePassword),
        updatedAt: serverTimestamp(),
      });
    }

    // Write zero-PII loginProofs (both keyed lp_... and password-only lpp_...)
    // so manual login from any device works whether the user enters User ID + Password + Key
    // or User ID + Password alone (without exposing emails or PII).
    const upsertLoginProof = async (targetProofId: string) => {
      const proofRef = doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'loginProofs', targetProofId);
      const existingProofSnap = await getDoc(proofRef);

      if (!existingProofSnap.exists()) {
        await setDoc(proofRef, {
          proofId: targetProofId,
          workspaceId: MASTER_WORKSPACE_ID,
          userId: credId,
          displayName: (account.displayName || credId).trim().slice(0, 80),
          role: safeRole,
          permission: firestorePermission,
          ...optionalFields,
          passwordHash: cleanPasswordHash,
          accessKey: cleanAccessKey,
          status: account.status === 'suspended' ? 'suspended' : 'active',
          mustChangePassword: Boolean(account.mustChangePassword),
          createdByUid: activeAuthUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(proofRef, {
          displayName: (account.displayName || credId).trim().slice(0, 80),
          role: safeRole,
          permission: firestorePermission,
          ...optionalFields,
          passwordHash: cleanPasswordHash,
          accessKey: cleanAccessKey,
          status: account.status === 'suspended' ? 'suspended' : 'active',
          mustChangePassword: Boolean(account.mustChangePassword),
          updatedAt: serverTimestamp(),
        });
      }
    };

    const proofId = computeTeamLoginProofId(credId, cleanPasswordHash, cleanAccessKey);
    const pwdProofId = computeTeamPasswordLoginProofId(credId, cleanPasswordHash);
    await upsertLoginProof(proofId);
    await upsertLoginProof(pwdProofId);

    // Clean up stale proofs if password or accessKey changed
    const oldHash = previousAccount?.passwordHash || existingData?.passwordHash;
    const oldKey = previousAccount?.accessKey || existingData?.accessKey;
    if (oldHash && oldKey) {
      const oldProofId = computeTeamLoginProofId(credId, String(oldHash), String(oldKey));
      if (oldProofId !== proofId) {
        await deleteDoc(
          doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'loginProofs', oldProofId)
        ).catch(() => {});
      }
    }
    if (oldHash) {
      const oldPwdProofId = computeTeamPasswordLoginProofId(credId, String(oldHash));
      if (oldPwdProofId !== pwdProofId) {
        await deleteDoc(
          doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'loginProofs', oldPwdProofId)
        ).catch(() => {});
      }
    }
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return false;
    }
    handleFirestoreError(error, OperationType.WRITE, credPath);
  }
}

/**
 * Structured wrapper around saveTeamUserCredentialToFirestore that never swallows
 * why Cloud Sync failed (e.g. Master not signed in with Google vs Firestore error).
 */
export async function syncTeamUserCredentialToFirestoreWithStatus(
  masterUser: User | null | undefined,
  account: TeamUserAccount,
  previousAccount?: TeamUserAccount
): Promise<{ ok: boolean; reason?: string }> {
  const activeAuthUser = auth.currentUser;
  const effectiveUser = activeAuthUser || masterUser;
  if (!activeAuthUser || !effectiveUser || !isMasterAdminEmail(activeAuthUser.email)) {
    return { ok: false, reason: 'not_google_signed_in' };
  }
  try {
    const ok = await saveTeamUserCredentialToFirestore(
      effectiveUser,
      account,
      previousAccount
    );
    if (!ok) {
      return { ok: false, reason: 'missing_credentials_or_auth' };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, reason: msg.slice(0, 180) };
  }
}

/**
 * Master Admin: Sequentially uploads all local team users & loginProofs to Firestore
 * and returns a concrete summary for UI feedback.
 */
export async function syncAllMasterUsersToFirestore(
  masterUser: User | null | undefined,
  users: TeamUserAccount[]
): Promise<{ syncedCount: number; skippedCount: number; failedCount: number; lastError?: string }> {
  const activeAuthUser = auth.currentUser;
  if (!activeAuthUser || !isMasterAdminEmail(activeAuthUser.email)) {
    return {
      syncedCount: 0,
      skippedCount: users.length,
      failedCount: 0,
      lastError: 'not_google_signed_in',
    };
  }
  let syncedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let lastError: string | undefined;

  for (const u of users) {
    const cleanId = (u.userId || '').trim().toUpperCase();
    const hasPassword = Boolean(u.passwordHash || u.tempPassword);
    if (!cleanId || !hasPassword || (u.accessKey || '').trim().length < 6) {
      skippedCount += 1;
      continue;
    }
    const res = await syncTeamUserCredentialToFirestoreWithStatus(
      masterUser || activeAuthUser,
      u
    );
    if (res.ok) {
      syncedCount += 1;
    } else {
      failedCount += 1;
      lastError = res.reason;
    }
  }
  return { syncedCount, skippedCount, failedCount, lastError };
}

/**
 * Master Admin: Real-time subscription to all Team/Guest users stored in Firestore
 * (/workspaces/master_studio/credentials) so mobile & laptop stay instantly synced.
 */
export function subscribeToMasterTeamUsersFromFirestore(
  masterUser: User,
  onUsers: (users: TeamUserAccount[]) => void
): Unsubscribe {
  if (!auth.currentUser || !isMasterAdminEmail(masterUser.email)) {
    return () => {};
  }
  const colPath = `workspaces/${MASTER_WORKSPACE_ID}/credentials`;
  const q = query(
    collection(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials'),
    where('workspaceId', '==', MASTER_WORKSPACE_ID),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: TeamUserAccount[] = [];
      snapshot.forEach((docSnap) => {
        const mapped = mapFirestoreDocToTeamUserAccount(docSnap.data());
        if (mapped.userId) list.push(mapped);
      });
      onUsers(list);
    },
    (error) => {
      if (error instanceof Error && error.message.includes('token-service-api')) {
        return;
      }
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  );
}

/**
 * Cross-device Team/Guest Login Verifier (zero PII):
 * Looks up /workspaces/master_studio/loginProofs/{proofId} derived from User ID + Password (+ optional Access Key).
 * Works from any phone or laptop without requiring Google Sign-In, whether the user enters
 * User ID + Password + Team Access Key or User ID + Password alone.
 */
export async function verifyTeamUserLoginViaFirestore(
  input: {
    userId: string;
    password: string;
    accessKey?: string;
    accessKeyAutoFilled?: boolean;
  },
  options?: {
    candidateAccessKeys?: string[];
    activeWorkspaceKey?: string;
    revokedAccessKeys?: string[];
  }
): Promise<TeamUserAccount | null> {
  const cleanId = (input.userId || '').trim().toUpperCase();
  const cleanPwd = (input.password || '').trim();
  const cleanKey = (input.accessKey || '').trim().toUpperCase();
  if (!cleanId || !cleanPwd) return null;

  const expectedHash = hashTeamPassword(cleanId, cleanPwd);
  const revokedSet = new Set(
    (options?.revokedAccessKeys || [])
      .map((k) => String(k || '').trim().toUpperCase())
      .filter(Boolean)
  );
  const activeMasterKey = (options?.activeWorkspaceKey || '').trim().toUpperCase();
  const activeCandidateKeys = Array.from(
    new Set(
      [
        ...(options?.candidateAccessKeys || []),
        activeMasterKey,
        'FS-TEAM-2026',
      ]
        .map((k) => String(k || '').trim().toUpperCase())
        .filter((k) => k.length >= 6 && !revokedSet.has(k))
    )
  ).slice(0, 8);

  const fetchValidProof = async (
    targetProofId: string,
    requiredKey?: string
  ): Promise<TeamUserAccount | null> => {
    const proofPath = `workspaces/${MASTER_WORKSPACE_ID}/loginProofs/${targetProofId}`;
    try {
      const snap = await getDoc(
        doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'loginProofs', targetProofId)
      );
      if (!snap.exists()) return null;
      const data = snap.data();
      if (
        String(data.userId || '').trim().toUpperCase() !== cleanId ||
        String(data.passwordHash || '').trim() !== expectedHash
      ) {
        return null;
      }
      if (
        requiredKey &&
        String(data.accessKey || '').trim().toUpperCase() !== requiredKey
      ) {
        return null;
      }
      return mapFirestoreDocToTeamUserAccount(data);
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('token-service-api') ||
          error.message.includes('Missing or insufficient permissions') ||
          error.message.includes('offline'))
      ) {
        return null;
      }
      handleFirestoreError(error, OperationType.GET, proofPath);
    }
  };

  // 1. If a Team Access Key was entered, verify exact keyed proof first
  if (cleanKey.length >= 6) {
    if (revokedSet.has(cleanKey)) {
      return null;
    }
    const exactProofId = computeTeamLoginProofId(cleanId, expectedHash, cleanKey);
    const exactMatch = await fetchValidProof(exactProofId, cleanKey);
    if (exactMatch) return exactMatch;

    // Only fall back to key-independent / workspace-key proofs if the entered key was
    // auto-filled from stale local cache OR is an authorized active workspace key
    // (never bypass an explicitly typed invalid/unknown key).
    const isAuthorizedFallbackKey =
      Boolean(input.accessKeyAutoFilled) ||
      cleanKey === activeMasterKey ||
      activeCandidateKeys.includes(cleanKey);

    if (!isAuthorizedFallbackKey) {
      return null;
    }
  }

  // 2. Try key-independent ID + Password capability proof (1 Firestore read)
  const pwdProofId = computeTeamPasswordLoginProofId(cleanId, expectedHash);
  const pwdMatch = await fetchValidProof(pwdProofId);
  if (pwdMatch) return pwdMatch;

  // 3. Backwards-compatible fallback for accounts synced before lpp_ proofs existed:
  // check known active workspace access keys in parallel.
  const remainingKeys = activeCandidateKeys.filter((k) => k !== cleanKey);
  if (remainingKeys.length === 0) return null;

  const parallelMatches = await Promise.all(
    remainingKeys.map((k) =>
      fetchValidProof(computeTeamLoginProofId(cleanId, expectedHash, k), k).catch(
        () => null
      )
    )
  );
  return parallelMatches.find((m): m is TeamUserAccount => Boolean(m)) || null;
}

/**
 * Team User: Fetches a credential record from Firestore if signed in with Google.
 */
export async function fetchTeamUserCredentialFromFirestore(
  userId: string
): Promise<TeamUserCredentialFirestoreDoc | null> {
  if (!auth.currentUser) return null;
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
  if (!cleanId || !auth.currentUser) return;
  try {
    const ref = doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', cleanId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const existing = snap.data() as TeamUserCredentialFirestoreDoc;
    const nextHash = hashTeamPassword(cleanId, newPlainPassword);
    const nowIso = new Date().toISOString();
    await updateDoc(ref, {
      passwordHash: nextHash,
      mustChangePassword: false,
      updatedAtIso: nowIso,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking if user is logged in locally without Google Auth
  }
}

/**
 * Master Admin: Deletes a created user credential and its loginProof from Firestore.
 */
export async function deleteTeamUserCredentialFromFirestore(
  masterUser: User,
  userId: string,
  previousAccount?: TeamUserAccount
): Promise<void> {
  if (!isMasterAdminEmail(masterUser.email)) return;
  if (!auth.currentUser || !isMasterAdminEmail(auth.currentUser.email)) return;
  const cleanId = userId.trim().toUpperCase();
  const credPath = `workspaces/${MASTER_WORKSPACE_ID}/credentials/${cleanId}`;
  try {
    const credRef = doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'credentials', cleanId);
    const existingSnap = await getDoc(credRef).catch(() => null);
    const existingData = existingSnap?.exists() ? existingSnap.data() : null;

    await deleteDoc(credRef);

    const hashToClear = previousAccount?.passwordHash || existingData?.passwordHash;
    const keyToClear = previousAccount?.accessKey || existingData?.accessKey;
    if (hashToClear && keyToClear) {
      const oldProofId = computeTeamLoginProofId(
        cleanId,
        String(hashToClear),
        String(keyToClear)
      );
      await deleteDoc(
        doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'loginProofs', oldProofId)
      ).catch(() => {});
    }
    if (hashToClear) {
      const oldPwdProofId = computeTeamPasswordLoginProofId(
        cleanId,
        String(hashToClear)
      );
      await deleteDoc(
        doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'loginProofs', oldPwdProofId)
      ).catch(() => {});
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, credPath);
  }
}

/**
 * Master Admin: Saves or updates a Master Team Access Key in Firestore (/accessKeys/{keyCode}).
 */
export async function saveMasterAccessKeyToFirestore(
  masterUser: User,
  keyRecord: MasterAccessKeyRecord
): Promise<boolean> {
  if (!auth.currentUser || !isMasterAdminEmail(masterUser.email)) return false;
  const cleanCode = (keyRecord.keyCode || '').trim().toUpperCase();
  if (cleanCode.length < 6 || cleanCode.length > 32 || !/^[a-zA-Z0-9_\-]+$/.test(cleanCode)) {
    return false;
  }
  const keyPath = `accessKeys/${cleanCode}`;
  const cleanProjectIds = Array.from(
    new Set((keyRecord.projectIds || []).map((id) => String(id || '').trim()).filter(Boolean))
  ).slice(0, 50);
  const nowIso = keyRecord.updatedAtIso || new Date().toISOString();
  const isActive = keyRecord.active !== false && keyRecord.status !== 'revoked';
  try {
    const keyRef = doc(db, 'accessKeys', cleanCode);
    const snap = await getDoc(keyRef);
    if (!snap.exists()) {
      await setDoc(keyRef, {
        keyCode: cleanCode,
        workspaceId: MASTER_WORKSPACE_ID,
        ownerId: auth.currentUser.uid,
        label: (keyRecord.label || cleanCode).trim().slice(0, 120),
        projectIds: cleanProjectIds,
        status: isActive ? 'active' : 'revoked',
        active: isActive,
        maxMembers: MAX_TEAM_MEMBERS,
        createdAtIso: (keyRecord.createdAtIso || nowIso).slice(0, 40),
        updatedAtIso: nowIso.slice(0, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(keyRef, {
        label: (keyRecord.label || cleanCode).trim().slice(0, 120),
        projectIds: cleanProjectIds,
        status: isActive ? 'active' : 'revoked',
        active: isActive,
        maxMembers: MAX_TEAM_MEMBERS,
        updatedAtIso: nowIso.slice(0, 40),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return false;
    }
    handleFirestoreError(error, OperationType.WRITE, keyPath);
  }
}

/**
 * Master Admin: Deletes a Master Team Access Key from Firestore (/accessKeys/{keyCode}).
 */
export async function deleteMasterAccessKeyFromFirestore(
  masterUser: User,
  keyCode: string
): Promise<void> {
  if (!auth.currentUser || !isMasterAdminEmail(masterUser.email)) return;
  const cleanCode = (keyCode || '').trim().toUpperCase();
  if (!cleanCode) return;
  const keyPath = `accessKeys/${cleanCode}`;
  try {
    await deleteDoc(doc(db, 'accessKeys', cleanCode));
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, keyPath);
  }
}

/**
 * Master Admin: Real-time subscription to Master Team Access Keys in Firestore (/accessKeys).
 */
export function subscribeToMasterAccessKeysFromFirestore(
  masterUser: User,
  onKeys: (keys: MasterAccessKeyRecord[]) => void
): Unsubscribe {
  if (!auth.currentUser || !isMasterAdminEmail(masterUser.email)) {
    return () => {};
  }
  const colPath = 'accessKeys';
  const q = query(
    collection(db, 'accessKeys'),
    where('ownerId', '==', auth.currentUser.uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: MasterAccessKeyRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const code = String(d.keyCode || docSnap.id || '').trim().toUpperCase();
        if (!code) return;
        const active = d.active !== false && d.status !== 'revoked';
        list.push({
          keyCode: code,
          label: typeof d.label === 'string' && d.label ? d.label : code,
          projectIds: Array.isArray(d.projectIds)
            ? d.projectIds.map((id: unknown) => String(id || '').trim()).filter(Boolean)
            : [],
          active,
          status: active ? 'active' : 'revoked',
          createdAtIso:
            typeof d.createdAtIso === 'string' && d.createdAtIso
              ? d.createdAtIso
              : new Date().toISOString(),
          updatedAtIso:
            typeof d.updatedAtIso === 'string' && d.updatedAtIso
              ? d.updatedAtIso
              : undefined,
        });
      });
      onKeys(list);
    },
    (error) => {
      if (error instanceof Error && error.message.includes('token-service-api')) {
        return;
      }
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  );
}

/**
 * Master Admin: Saves or updates a Custom 5-Stage Permission Preset in Firestore.
 */
export async function savePermissionPresetToFirestore(
  masterUser: User,
  preset: CustomPermissionPreset
): Promise<boolean> {
  if (!auth.currentUser || !isMasterAdminEmail(masterUser.email)) return false;
  const cleanId = (preset.id || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80);
  if (!cleanId) return false;
  const payloadJson = JSON.stringify(preset);
  if (payloadJson.length > 16000) return false;

  const wsReady = await ensureMasterWorkspaceDocExists(auth.currentUser);
  if (!wsReady) return false;

  const presetPath = `workspaces/${MASTER_WORKSPACE_ID}/permissionPresets/${cleanId}`;
  const baseLevel: TeamPermissionLevel =
    preset.baseLevel === 'view' ||
    preset.baseLevel === 'comment' ||
    preset.baseLevel === 'edit' ||
    preset.baseLevel === 'full'
      ? preset.baseLevel
      : 'view';
  const nowIso = (preset.updatedAtIso || new Date().toISOString()).slice(0, 40);
  try {
    const ref = doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'permissionPresets', cleanId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        presetId: cleanId,
        workspaceId: MASTER_WORKSPACE_ID,
        name: (preset.name || cleanId).trim().slice(0, 120),
        description: (preset.description || '').trim().slice(0, 400),
        baseLevel,
        payloadJson,
        updatedAtIso: nowIso,
        createdByUid: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: (preset.name || cleanId).trim().slice(0, 120),
        description: (preset.description || '').trim().slice(0, 400),
        baseLevel,
        payloadJson,
        updatedAtIso: nowIso,
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return false;
    }
    handleFirestoreError(error, OperationType.WRITE, presetPath);
  }
}

/**
 * Master Admin: Deletes a Custom 5-Stage Permission Preset from Firestore.
 */
export async function deletePermissionPresetFromFirestore(
  masterUser: User,
  presetId: string
): Promise<void> {
  if (!auth.currentUser || !isMasterAdminEmail(masterUser.email)) return;
  const cleanId = (presetId || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80);
  if (!cleanId) return;
  const presetPath = `workspaces/${MASTER_WORKSPACE_ID}/permissionPresets/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', MASTER_WORKSPACE_ID, 'permissionPresets', cleanId));
  } catch (error) {
    if (error instanceof Error && error.message.includes('token-service-api')) {
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, presetPath);
  }
}

/**
 * Master Admin: Real-time subscription to Custom Permission Presets in Firestore.
 */
export function subscribeToPermissionPresetsFromFirestore(
  masterUser: User,
  onPresets: (presets: CustomPermissionPreset[]) => void
): Unsubscribe {
  if (!auth.currentUser || !isMasterAdminEmail(masterUser.email)) {
    return () => {};
  }
  const colPath = `workspaces/${MASTER_WORKSPACE_ID}/permissionPresets`;
  const q = query(
    collection(db, 'workspaces', MASTER_WORKSPACE_ID, 'permissionPresets'),
    where('workspaceId', '==', MASTER_WORKSPACE_ID),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: CustomPermissionPreset[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.payloadJson === 'string' && d.payloadJson) {
          try {
            const parsed = JSON.parse(d.payloadJson) as CustomPermissionPreset;
            if (parsed && parsed.id) list.push(parsed);
          } catch {
            // Skip malformed preset
          }
        }
      });
      onPresets(list);
    },
    (error) => {
      if (error instanceof Error && error.message.includes('token-service-api')) {
        return;
      }
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  );
}
