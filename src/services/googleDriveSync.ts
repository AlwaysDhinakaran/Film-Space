import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  MASTER_ADMIN_EMAIL,
  isMasterAdminEmail,
  validateMasterGoogleSignInEmail,
  extractTeamChatsArchiveFromBackupJson,
  countArchiveChatMessages,
  mergeTeamChatArchives,
  packageTeamChatBackupArchive,
  type Project,
  type ScreenplayDoc,
  type StudioTask,
  type ModuleRecord,
  type DeletedProject,
  type ActivityRecorderItem,
  type TeamChatBackupArchive,
  type CleanupTimestamps,
} from '../utils/studioLogic';
import {
  DRIVE_CHATS_BACKUP_FILENAME,
  DRIVE_CHATS_READABLE_FILENAME,
  DRIVE_ROOT_FOLDER_NAME,
  DRIVE_WORKSPACE_BACKUP_FILENAME,
  WORKSPACE_BACKUP_FOLDERS,
  buildOrganizedWorkspaceManifest,
  buildTeamChatsReadableSummary,
  isLegacyFilmStudioRootFile,
  reconcileDriveWorkspaceWithProjectFolders,
  reconstructWorkspacePayloadFromProjectBundles,
  sanitizeFolderName,
  shouldBlockEmptyDriveWorkspaceBackup,
  stripTeamChatsFromWorkspacePayload,
  type DiscoveredProjectWorkspaceBundle,
  type DriveProjectFolderScanResult,
  type DriveProjectFolderScreenplayFile,
  PROJECT_SUBFOLDERS,
} from '../utils/backupStructure';
import { isSystemGeneratedMediaDriveFile } from '../utils/mediaExplorerLogic';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

/**
 * Purges any stale Firebase Auth tokens from IndexedDB / localStorage so a disabled
 * Token Service API (securetoken.googleapis.com) never causes Firestore or Auth boot errors.
 */
export function purgeStaleFirebaseAuthStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const cleanStorage = (store: Storage) => {
      const keysToRemove: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k && (k.startsWith('firebase:authUser:') || k.startsWith('firebase:host:'))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => store.removeItem(k));
    };
    cleanStorage(window.localStorage);
    cleanStorage(window.sessionStorage);
  } catch {
    // Ignore storage access errors
  }
  try {
    window.indexedDB?.deleteDatabase?.('firebaseLocalStorageDb');
  } catch {
    // Ignore IndexedDB errors
  }
}

export const sharedFirebaseApp =
  getApps().find((a) => a.name === '[DEFAULT]') ||
  initializeApp(firebaseConfig);

function createSharedPersistentAuth(): Auth {
  try {
    return initializeAuth(sharedFirebaseApp, {
      persistence: browserLocalPersistence,
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(sharedFirebaseApp);
  }
}

export const sharedFirebaseAuth = createSharedPersistentAuth();
const auth = sharedFirebaseAuth;

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({
  login_hint: MASTER_ADMIN_EMAIL,
  prompt: 'select_account',
});

// Session-scoped access token cache (survives page reloads within same browser tab; tracks Google ~55m token TTL)
const DRIVE_SESSION_STORAGE_KEY = 'filmstudio_drive_session_token_v1';
const DRIVE_TOKEN_TTL_MS = 55 * 60 * 1000;

interface StoredDriveSession {
  accessToken: string;
  expiresAtMs: number;
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
  uid?: string;
}

let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedTokenExpiresAtMs: number | null = null;
let cachedGoogleUser: User | null = null;
let hadDriveSessionThisTab = false;
let firestoreAuthTokenHealthy = false;

function persistDriveSessionToTab(session: StoredDriveSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
    } else {
      const serialized = JSON.stringify(session);
      window.localStorage.setItem(DRIVE_SESSION_STORAGE_KEY, serialized);
      window.sessionStorage.setItem(DRIVE_SESSION_STORAGE_KEY, serialized);
    }
  } catch {
    // Ignore storage restrictions
  }
}

function hydrateDriveSessionFromTab(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw =
      window.localStorage.getItem(DRIVE_SESSION_STORAGE_KEY) ||
      window.sessionStorage.getItem(DRIVE_SESSION_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<StoredDriveSession>;
    if (!parsed || !parsed.accessToken || !parsed.email || !isMasterAdminEmail(parsed.email)) {
      window.localStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
      return false;
    }
    hadDriveSessionThisTab = true;
    const expiresAt = typeof parsed.expiresAtMs === 'number' ? parsed.expiresAtMs : 0;
    if (Date.now() >= expiresAt) {
      // Token expired — clear stale token but remember this browser had a Drive session so UI shows "Session Expired"
      cachedAccessToken = null;
      cachedTokenExpiresAtMs = expiresAt;
      cachedGoogleUser = null;
      window.localStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
      return false;
    }
    cachedAccessToken = parsed.accessToken;
    cachedTokenExpiresAtMs = expiresAt;
    cachedGoogleUser = {
      uid: parsed.uid || 'drive-session-master',
      email: parsed.email,
      displayName: parsed.displayName || 'Dhinakaran',
      photoURL: parsed.photoURL || null,
      emailVerified: true,
    } as User;
    try {
      window.sessionStorage.setItem(DRIVE_SESSION_STORAGE_KEY, raw);
    } catch {
      // Ignore sessionStorage restrictions
    }
    return true;
  } catch {
    // Ignore malformed storage
    return false;
  }
}

hydrateDriveSessionFromTab();

export function isFirestoreAuthTokenHealthy(): boolean {
  return firestoreAuthTokenHealthy;
}

export function isFirebaseCloudSyncActive(): boolean {
  return Boolean(
    sharedFirebaseAuth.currentUser &&
      isMasterAdminEmail(sharedFirebaseAuth.currentUser.email)
  );
}

export interface DriveSessionStatus {
  state: 'connected' | 'expired' | 'disconnected';
  email?: string;
  expiresAtMs?: number;
}

export const DRIVE_SESSION_CHANGE_EVENT = 'filmstudio-drive-session-changed';

function notifyDriveSessionChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(DRIVE_SESSION_CHANGE_EVENT));
  } catch {
    // Ignore event dispatch errors
  }
}

export function markDriveTokenExpired(): void {
  if (cachedAccessToken || hadDriveSessionThisTab) {
    hadDriveSessionThisTab = true;
  }
  cachedAccessToken = null;
  cachedTokenExpiresAtMs = Date.now() - 1000;
  persistDriveSessionToTab(null);
  notifyDriveSessionChanged();
}

export function getDriveSessionStatus(): DriveSessionStatus {
  if (!cachedAccessToken) {
    hydrateDriveSessionFromTab();
  }
  if (cachedAccessToken) {
    if (cachedTokenExpiresAtMs && Date.now() >= cachedTokenExpiresAtMs) {
      markDriveTokenExpired();
      return {
        state: 'expired',
        email: cachedGoogleUser?.email || MASTER_ADMIN_EMAIL,
        expiresAtMs: cachedTokenExpiresAtMs || undefined,
      };
    }
    return {
      state: 'connected',
      email: cachedGoogleUser?.email || MASTER_ADMIN_EMAIL,
      expiresAtMs: cachedTokenExpiresAtMs || undefined,
    };
  }
  return {
    state: hadDriveSessionThisTab ? 'expired' : 'disconnected',
    email: cachedGoogleUser?.email || undefined,
  };
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  // Hydrate latest Drive session from localStorage/sessionStorage (survives new tabs & reloads)
  hydrateDriveSessionFromTab();

  // Immediately notify if a valid Drive token was restored from storage
  if (
    cachedGoogleUser &&
    cachedAccessToken &&
    (!cachedTokenExpiresAtMs || Date.now() < cachedTokenExpiresAtMs) &&
    isMasterAdminEmail(cachedGoogleUser.email)
  ) {
    queueMicrotask(() => {
      if (cachedGoogleUser && cachedAccessToken && onAuthSuccess) {
        onAuthSuccess(cachedGoogleUser, cachedAccessToken);
      }
    });
  }

  // Keep Drive sign-in state synced across browser tabs automatically
  const handleCrossTabDriveStorage = (e: StorageEvent) => {
    if (e.key !== DRIVE_SESSION_STORAGE_KEY) return;
    if (e.newValue) {
      const ok = hydrateDriveSessionFromTab();
      if (ok && cachedGoogleUser && cachedAccessToken) {
        notifyDriveSessionChanged();
        if (onAuthSuccess) onAuthSuccess(cachedGoogleUser, cachedAccessToken);
      }
    } else {
      cachedAccessToken = null;
      cachedTokenExpiresAtMs = null;
      cachedGoogleUser = null;
      notifyDriveSessionChanged();
      if (onAuthFailure) onAuthFailure(null);
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleCrossTabDriveStorage);
  }

  const unsubFirebase = onAuthStateChanged(auth, async (user: User | null) => {
    if (user && !isMasterAdminEmail(user.email)) {
      cachedAccessToken = null;
      cachedTokenExpiresAtMs = null;
      cachedGoogleUser = null;
      firestoreAuthTokenHealthy = false;
      persistDriveSessionToTab(null);
      await auth.signOut().catch(() => {});
      if (onAuthFailure) onAuthFailure(null);
      return;
    }
    if (user && isMasterAdminEmail(user.email)) {
      cachedGoogleUser = user;
      try {
        await user.getIdToken(false);
        firestoreAuthTokenHealthy = true;
      } catch {
        firestoreAuthTokenHealthy = false;
      }
      if (!cachedAccessToken) {
        hydrateDriveSessionFromTab();
      }
      notifyDriveSessionChanged();
      if (cachedAccessToken && (!cachedTokenExpiresAtMs || Date.now() < cachedTokenExpiresAtMs)) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else {
        // Firebase Auth is healthy (Firestore live sync works!) even if Google Drive OAuth token expired
        if (onAuthFailure) onAuthFailure(user);
      }
    } else if (!isSigningIn) {
      if (!cachedAccessToken) {
        hydrateDriveSessionFromTab();
      }
      if (
        cachedGoogleUser &&
        cachedAccessToken &&
        (!cachedTokenExpiresAtMs || Date.now() < cachedTokenExpiresAtMs) &&
        isMasterAdminEmail(cachedGoogleUser.email)
      ) {
        if (onAuthSuccess) onAuthSuccess(cachedGoogleUser, cachedAccessToken);
      } else {
        cachedAccessToken = null;
        cachedGoogleUser = null;
        firestoreAuthTokenHealthy = false;
        if (onAuthFailure) onAuthFailure(null);
      }
    }
  });

  return () => {
    unsubFirebase();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleCrossTabDriveStorage);
    }
  };
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const check = validateMasterGoogleSignInEmail(result.user.email);
    if (!check.valid) {
      cachedAccessToken = null;
      cachedTokenExpiresAtMs = null;
      cachedGoogleUser = null;
      firestoreAuthTokenHealthy = false;
      persistDriveSessionToTab(null);
      await auth.signOut().catch(() => {});
      throw new Error(check.error);
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Drive access token from Google Sign-In');
    }
    cachedAccessToken = credential.accessToken;
    cachedTokenExpiresAtMs = Date.now() + DRIVE_TOKEN_TTL_MS;
    hadDriveSessionThisTab = true;
    cachedGoogleUser = result.user;

    persistDriveSessionToTab({
      accessToken: cachedAccessToken,
      expiresAtMs: cachedTokenExpiresAtMs,
      email: result.user.email || MASTER_ADMIN_EMAIL,
      displayName: result.user.displayName,
      photoURL: result.user.photoURL,
      uid: result.user.uid,
    });

    // Verify Firebase ID token for Firestore Cloud Sync without signing out on transient hiccups
    try {
      await result.user.getIdToken(false);
      firestoreAuthTokenHealthy = true;
    } catch {
      firestoreAuthTokenHealthy = Boolean(auth.currentUser);
    }

    notifyDriveSessionChanged();
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    const code = String(error?.code || '');
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      return null;
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'POPUP_BLOCKED: Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.'
      );
    }
    console.warn('Google Sign-In warning:', code || error?.message || error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  if (!cachedAccessToken) {
    hydrateDriveSessionFromTab();
  }
  if (cachedAccessToken && cachedTokenExpiresAtMs && Date.now() >= cachedTokenExpiresAtMs) {
    markDriveTokenExpired();
    return null;
  }
  return cachedAccessToken;
};

export const logoutGoogle = async () => {
  cachedAccessToken = null;
  cachedTokenExpiresAtMs = null;
  cachedGoogleUser = null;
  hadDriveSessionThisTab = false;
  firestoreAuthTokenHealthy = false;
  persistDriveSessionToTab(null);
  notifyDriveSessionChanged();
  await auth.signOut().catch(() => {});
};

export interface WorkspaceBackupPayload {
  schemaVersion: string;
  syncedAt: string;
  studioName: string;
  defaultMargin: 'normal' | 'narrow';
  draftEdgeShadow: boolean;
  projects: Project[];
  screenplaysByProject: Record<string, ScreenplayDoc[]>;
  tasks: StudioTask[];
  moduleRecords: ModuleRecord[];
  deletedProjectIds?: string[];
  deletedModuleRecordIds?: string[];
  pendingDriveTrashIds?: string[];
  activityRecorders?: ActivityRecorderItem[];
  teamChatsArchive?: TeamChatBackupArchive;
  bin: DeletedProject[];
  cleanupTimestamps?: CleanupTimestamps;
}

export interface DriveWorkspaceFileInfo {
  fileId: string;
  name: string;
  modifiedTime?: string;
  folderId?: string;
}

function escapeDriveQueryValue(value: string): string {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'");
}

/**
 * Finds the active "Film Studio Workspace" root folder in the user's Google Drive.
 * If multiple "Film Studio Workspace" folders exist, prefers the one that actually contains
 * active project subfolders under `Projects/` (then `Workspace Backups/`, then most recently modified).
 */
export async function findActiveFilmStudioDriveRootFolder(
  accessToken: string
): Promise<string | null> {
  const escapedRoot = escapeDriveQueryValue(DRIVE_ROOT_FOLDER_NAME);
  const q = encodeURIComponent(
    `name = '${escapedRoot}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime,createdTime)&pageSize=10`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (searchRes.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please re-sign in via Settings.');
  }
  if (!searchRes.ok) {
    throw new Error(`Google Drive folder lookup failed (${searchRes.status})`);
  }
  const searchData = await searchRes.json();
  const rootCandidates: Array<{ id: string; modifiedTime?: string }> = Array.isArray(
    searchData.files
  )
    ? searchData.files
    : [];
  if (rootCandidates.length === 0) return null;
  if (rootCandidates.length === 1) return rootCandidates[0].id;

  // Score duplicate root folders so we always pick the active folder holding the user's Projects/
  let bestRootId = rootCandidates[0].id;
  let bestScore = -1;
  const escapedProjects = escapeDriveQueryValue(WORKSPACE_BACKUP_FOLDERS.projects);
  const escapedBackups = escapeDriveQueryValue(WORKSPACE_BACKUP_FOLDERS.workspaceBackups);

  for (const cand of rootCandidates) {
    let score = 0;
    try {
      const subQ = encodeURIComponent(
        `'${cand.id}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
      );
      const subRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${subQ}&fields=files(id,name)&pageSize=20`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (subRes.ok) {
        const subData = await subRes.json();
        const subs: Array<{ id: string; name: string }> = Array.isArray(subData.files)
          ? subData.files
          : [];
        const projSub = subs.find(
          (f) => f.name.toLowerCase() === escapedProjects.toLowerCase()
        );
        const backupSub = subs.find(
          (f) => f.name.toLowerCase() === escapedBackups.toLowerCase()
        );
        if (backupSub) score += 2;
        if (projSub) {
          score += 5;
          const pfQ = encodeURIComponent(
            `'${projSub.id}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
          );
          const pfRes = await fetch(
            `https://www.googleapis.com/drive/v3/files?q=${pfQ}&fields=files(id)&pageSize=5`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (pfRes.ok) {
            const pfData = await pfRes.json();
            const count = Array.isArray(pfData.files) ? pfData.files.length : 0;
            if (count > 0) score += 20 + Math.min(count, 10);
          }
        }
      }
    } catch {
      // Keep default score
    }
    if (score > bestScore) {
      bestScore = score;
      bestRootId = cand.id;
    }
  }

  return bestRootId;
}

/**
 * Finds or creates the dedicated "Film Studio Workspace" root folder in the user's Google Drive.
 */
export async function ensureFilmStudioDriveFolder(accessToken: string): Promise<string> {
  const existingId = await findActiveFilmStudioDriveRootFolder(accessToken);
  if (existingId) return existingId;

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: DRIVE_ROOT_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (createRes.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please re-sign in via Settings.');
  }
  if (!createRes.ok) {
    throw new Error(`Failed to create Google Drive folder (${createRes.status})`);
  }
  const created = await createRes.json();
  return created.id;
}

/**
 * Finds or creates a direct child folder inside a Google Drive parent folder,
 * reusing an in-memory cache during a sync pass to avoid duplicate folders or redundant API calls.
 */
export async function ensureDriveSubfolder(
  accessToken: string,
  parentFolderId: string,
  folderName: string,
  cache?: Map<string, string>
): Promise<string> {
  const cleanName = String(folderName || '').trim() || 'Untitled';
  const cacheKey = `${parentFolderId}::${cleanName.toLowerCase()}`;
  const cached = cache?.get(cacheKey);
  if (cached) return cached;

  const escapedName = escapeDriveQueryValue(cleanName);
  const q = encodeURIComponent(
    `'${parentFolderId}' in parents and name = '${escapedName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime%20asc&fields=files(id,name)&pageSize=5`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (searchRes.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please re-sign in via Settings.');
  }
  if (!searchRes.ok) {
    throw new Error(`Google Drive subfolder lookup failed for "${cleanName}" (${searchRes.status})`);
  }
  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    const existingId = searchData.files[0].id;
    cache?.set(cacheKey, existingId);
    return existingId;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: cleanName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentFolderId],
    }),
  });
  if (createRes.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please re-sign in via Settings.');
  }
  if (!createRes.ok) {
    throw new Error(`Failed to create Google Drive subfolder "${cleanName}" (${createRes.status})`);
  }
  const created = await createRes.json();
  cache?.set(cacheKey, created.id);
  return created.id;
}

/**
 * Resolves a nested path of subfolders relative to `rootFolderId`, creating any missing segments.
 */
export async function ensureDriveFolderPath(
  accessToken: string,
  rootFolderId: string,
  segments: string[],
  cache?: Map<string, string>
): Promise<string> {
  let currentId = rootFolderId;
  for (const seg of segments) {
    if (!seg || !seg.trim()) continue;
    currentId = await ensureDriveSubfolder(accessToken, currentId, seg, cache);
  }
  return currentId;
}

/**
 * Moves a Google Drive file from one parent folder to another (preserving its Drive file ID).
 */
async function moveDriveFileToFolder(
  accessToken: string,
  fileId: string,
  fromFolderId: string,
  toFolderId: string
): Promise<boolean> {
  if (!fileId || !toFolderId || fromFolderId === toFolderId) return true;
  const params = new URLSearchParams({
    addParents: toFolderId,
    removeParents: fromFolderId,
    fields: 'id,parents',
  });
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?${params.toString()}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    }
  );
  return res.ok;
}

/**
 * Moves a Google Drive file to Trash (non-permanent, recoverable from Google Drive Trash).
 */
async function trashDriveFile(accessToken: string, fileId: string): Promise<boolean> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ trashed: true }),
  });
  if (res.status === 401) {
    markDriveTokenExpired();
    return false;
  }
  if (res.status === 404) {
    // Already removed or permanently deleted in Google Drive
    return true;
  }
  return res.ok;
}

/**
 * Automatically cleans up legacy unorganized Film Studio files left directly inside
 * the root `Film Studio Workspace` folder after migrating to organized subfolders.
 * Never touches subfolders or unrelated user files.
 */
async function cleanupLegacyRootDriveFiles(
  accessToken: string,
  rootFolderId: string,
  skipFileIds?: Set<string>
): Promise<number> {
  let cleanedCount = 0;
  let pageToken: string | undefined;

  do {
    const q = encodeURIComponent(
      `'${rootFolderId}' in parents and mimeType != 'application/vnd.google-apps.folder' and trashed = false`
    );
    const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const listRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,mimeType)&pageSize=100${tokenParam}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!listRes.ok) break;
    const data = await listRes.json();
    const files: Array<{ id: string; name: string; mimeType?: string }> = data.files || [];

    for (const file of files) {
      if (skipFileIds?.has(file.id)) continue;
      if (!isLegacyFilmStudioRootFile(file.name)) continue;
      const ok = await trashDriveFile(accessToken, file.id);
      if (ok) cleanedCount += 1;
    }

    pageToken = data.nextPageToken;
  } while (pageToken);

  return cleanedCount;
}

/**
 * Checks whether an existing workspace backup file already exists in the user's Google Drive.
 * Supports both the organized `Workspace Backups/` subfolder and legacy root copies.
 */
export async function findDriveWorkspaceBackupFile(
  accessToken: string
): Promise<DriveWorkspaceFileInfo | null> {
  const escapedFile = escapeDriveQueryValue(DRIVE_WORKSPACE_BACKUP_FILENAME);
  const q = encodeURIComponent(`name = '${escapedFile}' and trashed = false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name,modifiedTime,parents)&pageSize=10`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please sign in again via Settings.');
  }
  if (!res.ok) {
    throw new Error(`Failed to query Google Drive backup (${res.status})`);
  }
  const data = await res.json();
  const files: Array<{
    id: string;
    name: string;
    modifiedTime?: string;
    parents?: string[];
  }> = data.files || [];
  if (files.length === 0) return null;

  // Prefer the newest file; if multiple exist, check if the organized Workspace Backups folder has one
  let chosen = files[0];
  if (files.length > 1) {
    try {
      const escapedSub = escapeDriveQueryValue(WORKSPACE_BACKUP_FOLDERS.workspaceBackups);
      const subQ = encodeURIComponent(
        `name = '${escapedSub}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
      );
      const subRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${subQ}&fields=files(id)&pageSize=3`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (subRes.ok) {
        const subData = await subRes.json();
        const backupFolderIds = new Set<string>(
          (subData.files || []).map((folder: { id: string }) => folder.id)
        );
        const organizedMatch = files.find((f) =>
          (f.parents || []).some((pid) => backupFolderIds.has(pid))
        );
        if (organizedMatch) {
          chosen = organizedMatch;
        }
      }
    } catch {
      // Fall back to newest file overall
    }
  }

  return {
    fileId: chosen.id,
    name: chosen.name,
    modifiedTime: chosen.modifiedTime,
    folderId: chosen.parents?.[0],
  };
}

export interface ResolvedDriveWorkspaceBackup {
  fileInfo: DriveWorkspaceFileInfo | null;
  payload: WorkspaceBackupPayload | null;
  recoveredFromProjectFolders: boolean;
  detectedProjectNames: string[];
}

async function downloadDriveFileAsText(
  accessToken: string,
  fileId: string
): Promise<string | null> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please sign in again via Settings.');
  }
  if (!res.ok) return null;
  return res.text();
}

/**
 * Scans every active project subfolder directly inside `Film Studio Workspace / Projects /`:
 *  - Reads `project_workspace.json` or `*_project_workspace.json` inside each project folder
 *  - Also reads `Project_Summary.txt` and `Screenplays/*` (.fountain / .txt / .json / .fdx)
 *    whenever the bundle is missing or has 0 screenplays so zero data is ever missed.
 */
async function scanDriveProjectFoldersInRoot(
  accessToken: string,
  rootFolderId: string
): Promise<{
  folderScans: DriveProjectFolderScanResult[];
  latestFileInfo: DriveWorkspaceFileInfo | null;
}> {
  const escapedProjects = escapeDriveQueryValue(WORKSPACE_BACKUP_FOLDERS.projects);
  const projParentQ = encodeURIComponent(
    `'${rootFolderId}' in parents and name = '${escapedProjects}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const projParentRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${projParentQ}&fields=files(id,name)&pageSize=5`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (projParentRes.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please sign in again via Settings.');
  }
  if (!projParentRes.ok) {
    return { folderScans: [], latestFileInfo: null };
  }
  const projParentData = await projParentRes.json();
  const projectsParentFolders: Array<{ id: string }> = Array.isArray(projParentData.files)
    ? projParentData.files
    : [];
  if (projectsParentFolders.length === 0) {
    return { folderScans: [], latestFileInfo: null };
  }

  const folderScans: DriveProjectFolderScanResult[] = [];
  let latestFileInfo: DriveWorkspaceFileInfo | null = null;
  const seenFolderIds = new Set<string>();

  for (const projectsParent of projectsParentFolders) {
    let pageToken: string | undefined;
    do {
      const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
      const childFoldersQ = encodeURIComponent(
        `'${projectsParent.id}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
      );
      const childFoldersRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${childFoldersQ}&orderBy=modifiedTime%20desc&fields=nextPageToken,files(id,name,modifiedTime)&pageSize=100${tokenParam}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (childFoldersRes.status === 401) {
        markDriveTokenExpired();
        throw new Error('Google Drive session expired. Please sign in again via Settings.');
      }
      if (!childFoldersRes.ok) break;
      const childFoldersData = await childFoldersRes.json();
      const projectFolders: Array<{ id: string; name: string; modifiedTime?: string }> =
        Array.isArray(childFoldersData.files) ? childFoldersData.files : [];

      for (const pf of projectFolders) {
        if (!pf?.id || seenFolderIds.has(pf.id)) continue;
        seenFolderIds.add(pf.id);

        const listQ = encodeURIComponent(
          `'${pf.id}' in parents and trashed = false`
        );
        const listRes = await fetch(
          `https://www.googleapis.com/drive/v3/files?q=${listQ}&orderBy=modifiedTime%20desc&fields=files(id,name,mimeType,modifiedTime)&pageSize=100`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (listRes.status === 401) {
          markDriveTokenExpired();
          throw new Error('Google Drive session expired. Please sign in again via Settings.');
        }
        if (!listRes.ok) continue;
        const listData = await listRes.json();
        const items: Array<{
          id: string;
          name: string;
          mimeType?: string;
          modifiedTime?: string;
        }> = Array.isArray(listData.files) ? listData.files : [];

        // 1. Look for project_workspace.json or *_project_workspace.json
        const jsonCandidate =
          items.find((f) => f.name.toLowerCase() === 'project_workspace.json') ||
          items.find((f) => f.name.toLowerCase().endsWith('_project_workspace.json'));

        let parsedBundle: DiscoveredProjectWorkspaceBundle | null = null;
        if (jsonCandidate) {
          try {
            const rawText = await downloadDriveFileAsText(accessToken, jsonCandidate.id);
            if (rawText) {
              const parsed = JSON.parse(rawText) as DiscoveredProjectWorkspaceBundle;
              if (parsed && parsed.project && parsed.project.id) {
                parsedBundle = {
                  ...parsed,
                  savedAt: parsed.savedAt || jsonCandidate.modifiedTime || pf.modifiedTime,
                };
              }
            }
          } catch (err: any) {
            if (String(err?.message || '').includes('session expired')) throw err;
          }
          if (
            !latestFileInfo ||
            String(jsonCandidate.modifiedTime || '') > String(latestFileInfo.modifiedTime || '')
          ) {
            latestFileInfo = {
              fileId: jsonCandidate.id,
              name: jsonCandidate.name,
              modifiedTime: jsonCandidate.modifiedTime || pf.modifiedTime,
              folderId: pf.id,
            };
          }
        }

        // 2. Read Project_Summary.txt when bundle is absent
        let summaryText: string | null = null;
        if (!parsedBundle) {
          const summaryFile = items.find(
            (f) =>
              f.name.toLowerCase() === 'project_summary.txt' ||
              f.name.toLowerCase().endsWith('_summary.txt')
          );
          if (summaryFile) {
            summaryText = await downloadDriveFileAsText(accessToken, summaryFile.id);
            if (
              !latestFileInfo ||
              String(summaryFile.modifiedTime || '') > String(latestFileInfo.modifiedTime || '')
            ) {
              latestFileInfo = {
                fileId: summaryFile.id,
                name: summaryFile.name,
                modifiedTime: summaryFile.modifiedTime || pf.modifiedTime,
                folderId: pf.id,
              };
            }
          }
        }

        // 3. Scan Screenplays/ subfolder when bundle is missing OR has 0 screenplays
        const screenplayFiles: DriveProjectFolderScreenplayFile[] = [];
        const bundleHasScreenplays =
          Array.isArray(parsedBundle?.screenplays) && parsedBundle!.screenplays.length > 0;
        const screenplaysSubfolder = items.find(
          (f) =>
            f.mimeType === 'application/vnd.google-apps.folder' &&
            f.name.toLowerCase() === PROJECT_SUBFOLDERS.screenplays.toLowerCase()
        );

        if (screenplaysSubfolder && (!parsedBundle || !bundleHasScreenplays)) {
          const spQ = encodeURIComponent(
            `'${screenplaysSubfolder.id}' in parents and mimeType != 'application/vnd.google-apps.folder' and trashed = false`
          );
          const spRes = await fetch(
            `https://www.googleapis.com/drive/v3/files?q=${spQ}&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime)&pageSize=50`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (spRes.status === 401) {
            markDriveTokenExpired();
            throw new Error('Google Drive session expired. Please sign in again via Settings.');
          }
          if (spRes.ok) {
            const spData = await spRes.json();
            const spList: Array<{ id: string; name: string; modifiedTime?: string }> =
              Array.isArray(spData.files) ? spData.files : [];

            // Prefer .fountain > .json > .fdx > .txt per file stem before downloading
            const getPrio = (n: string) => {
              const l = n.toLowerCase();
              if (l.endsWith('.fountain')) return 4;
              if (l.endsWith('.json')) return 3;
              if (l.endsWith('.fdx')) return 2;
              if (l.endsWith('.txt')) return 1;
              return 0;
            };
            const bestByStem = new Map<
              string,
              { id: string; name: string; modifiedTime?: string }
            >();
            for (const f of spList) {
              if (!f?.id || getPrio(f.name) === 0) continue;
              const stem = f.name.replace(/\.[^.]+$/, '').trim().toLowerCase();
              const prev = bestByStem.get(stem);
              if (!prev || getPrio(f.name) > getPrio(prev.name)) {
                bestByStem.set(stem, f);
              }
            }

            for (const spFile of bestByStem.values()) {
              const text = await downloadDriveFileAsText(accessToken, spFile.id);
              if (text && text.trim()) {
                screenplayFiles.push({
                  fileName: spFile.name,
                  content: text,
                  modifiedTime: spFile.modifiedTime,
                });
                if (
                  !latestFileInfo ||
                  String(spFile.modifiedTime || '') > String(latestFileInfo.modifiedTime || '')
                ) {
                  latestFileInfo = {
                    fileId: spFile.id,
                    name: spFile.name,
                    modifiedTime: spFile.modifiedTime || pf.modifiedTime,
                    folderId: screenplaysSubfolder.id,
                  };
                }
              }
            }
          }
        }

        folderScans.push({
          folderName: pf.name,
          folderId: pf.id,
          modifiedTime: pf.modifiedTime,
          bundle: parsedBundle,
          summaryText,
          screenplayFiles,
        });
      }

      pageToken = childFoldersData.nextPageToken;
    } while (pageToken);
  }

  return { folderScans, latestFileInfo };
}

/**
 * Finds and downloads `film_studio_workspace_sync.json` strictly inside the active
 * `Film Studio Workspace` root folder (checking `Workspace Backups/` first, then direct root).
 */
async function findScopedMasterSyncBackupInRoot(
  accessToken: string,
  rootFolderId: string
): Promise<{
  fileInfo: DriveWorkspaceFileInfo | null;
  payload: WorkspaceBackupPayload | null;
}> {
  const escapedFile = escapeDriveQueryValue(DRIVE_WORKSPACE_BACKUP_FILENAME);
  const escapedBackups = escapeDriveQueryValue(WORKSPACE_BACKUP_FOLDERS.workspaceBackups);
  const candidateFolderIds: string[] = [];

  try {
    const subQ = encodeURIComponent(
      `'${rootFolderId}' in parents and name = '${escapedBackups}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
    );
    const subRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${subQ}&fields=files(id)&pageSize=3`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (subRes.status === 401) {
      markDriveTokenExpired();
      throw new Error('Google Drive session expired. Please sign in again via Settings.');
    }
    if (subRes.ok) {
      const subData = await subRes.json();
      for (const f of subData.files || []) {
        if (f?.id) candidateFolderIds.push(f.id);
      }
    }
  } catch (err: any) {
    if (String(err?.message || '').includes('session expired')) throw err;
  }

  // Also check legacy root copy directly inside the same `Film Studio Workspace` folder
  candidateFolderIds.push(rootFolderId);

  let fallbackInfo: DriveWorkspaceFileInfo | null = null;
  let fallbackPayload: WorkspaceBackupPayload | null = null;

  for (const folderId of candidateFolderIds) {
    const q = encodeURIComponent(
      `'${folderId}' in parents and name = '${escapedFile}' and trashed = false`
    );
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime,parents)&pageSize=5`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (res.status === 401) {
      markDriveTokenExpired();
      throw new Error('Google Drive session expired. Please sign in again via Settings.');
    }
    if (!res.ok) continue;
    const data = await res.json();
    const files: Array<{
      id: string;
      name: string;
      modifiedTime?: string;
      parents?: string[];
    }> = Array.isArray(data.files) ? data.files : [];

    for (const file of files) {
      if (!file?.id) continue;
      const info: DriveWorkspaceFileInfo = {
        fileId: file.id,
        name: file.name,
        modifiedTime: file.modifiedTime,
        folderId: file.parents?.[0] || folderId,
      };
      try {
        const downloaded = await downloadWorkspaceFromGoogleDrive(accessToken, file.id);
        const cleanPayload = stripTeamChatsFromWorkspacePayload(downloaded);
        if (Array.isArray(cleanPayload.projects) && cleanPayload.projects.length > 0) {
          return { fileInfo: info, payload: cleanPayload };
        }
        if (!fallbackPayload) {
          fallbackInfo = info;
          fallbackPayload = cleanPayload;
        }
      } catch (err: any) {
        if (String(err?.message || '').includes('session expired')) throw err;
        if (!fallbackInfo) fallbackInfo = info;
      }
    }
  }

  return { fileInfo: fallbackInfo, payload: fallbackPayload };
}

/**
 * Discovers all per-project `project_workspace.json` backups stored in Google Drive
 * (used as a last-resort legacy fallback if no `Film Studio Workspace` root folder exists).
 */
export async function discoverDriveProjectWorkspaceBundles(
  accessToken: string
): Promise<{
  bundles: DiscoveredProjectWorkspaceBundle[];
  latestFileInfo: DriveWorkspaceFileInfo | null;
}> {
  const escapedName = escapeDriveQueryValue('project_workspace.json');
  const q = encodeURIComponent(`name = '${escapedName}' and trashed = false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name,modifiedTime,parents)&pageSize=50`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please sign in again via Settings.');
  }
  if (!res.ok) {
    throw new Error(`Failed to scan Google Drive project backups (${res.status})`);
  }
  const data = await res.json();
  const files: Array<{
    id: string;
    name: string;
    modifiedTime?: string;
    parents?: string[];
  }> = Array.isArray(data.files) ? data.files : [];

  const bundles: DiscoveredProjectWorkspaceBundle[] = [];
  let latestFileInfo: DriveWorkspaceFileInfo | null = null;

  for (const file of files) {
    if (!file?.id) continue;
    try {
      const rawText = await downloadDriveFileAsText(accessToken, file.id);
      if (!rawText) continue;
      const parsed = JSON.parse(rawText) as DiscoveredProjectWorkspaceBundle;
      if (parsed && parsed.project && parsed.project.id) {
        bundles.push({
          ...parsed,
          savedAt: parsed.savedAt || file.modifiedTime,
        });
        if (!latestFileInfo) {
          latestFileInfo = {
            fileId: file.id,
            name: file.name,
            modifiedTime: file.modifiedTime,
            folderId: file.parents?.[0],
          };
        }
      }
    } catch (err: any) {
      if (String(err?.message || '').includes('session expired')) {
        throw err;
      }
      // Skip malformed individual project bundle files
    }
  }

  return { bundles, latestFileInfo };
}

/**
 * Resolves the authoritative workspace-only backup from `My Drive / Film Studio Workspace`:
 * 1. Scopes strictly to the active `Film Studio Workspace` root folder.
 * 2. ALWAYS scans `Projects / <Project Name> /` first (reading `project_workspace.json`,
 *    `*_project_workspace.json`, `Project_Summary.txt`, and `Screenplays/*`).
 * 3. Reconciles those live Drive project folders against the scoped
 *    `Workspace Backups / film_studio_workspace_sync.json`:
 *    - When 1+ project folders exist in `Projects/`, ONLY those projects are returned
 *      (preventing stale/deleted default projects in an older sync file from coming back),
 *      while enriching matching projects with any extra tasks/module records so zero data is lost.
 *    - When `Projects/` has 0 folders, cleanly falls back to the scoped master sync file.
 * 4. Strips Team Chats so Drive & Cloud Sync stays strictly workspace-only.
 */
export async function resolveBestDriveWorkspaceBackup(
  accessToken: string
): Promise<ResolvedDriveWorkspaceBackup> {
  const rootFolderId = await findActiveFilmStudioDriveRootFolder(accessToken);

  if (rootFolderId) {
    const [folderResult, scopedMaster] = await Promise.all([
      scanDriveProjectFoldersInRoot(accessToken, rootFolderId),
      findScopedMasterSyncBackupInRoot(accessToken, rootFolderId),
    ]);

    const reconciled = reconcileDriveWorkspaceWithProjectFolders({
      folderScans: folderResult.folderScans,
      masterSyncPayload: scopedMaster.payload,
    });

    const chosenFileInfo =
      reconciled.usedProjectFolders
        ? folderResult.latestFileInfo || scopedMaster.fileInfo
        : scopedMaster.fileInfo || folderResult.latestFileInfo;

    return {
      fileInfo: chosenFileInfo,
      payload: reconciled.payload,
      recoveredFromProjectFolders: reconciled.usedProjectFolders,
      detectedProjectNames: reconciled.detectedProjectNames,
    };
  }

  // Ultra-legacy fallback when no `Film Studio Workspace` folder exists at all
  const legacyInfo = await findDriveWorkspaceBackupFile(accessToken);
  if (legacyInfo) {
    try {
      const downloaded = await downloadWorkspaceFromGoogleDrive(
        accessToken,
        legacyInfo.fileId
      );
      const cleanPayload = stripTeamChatsFromWorkspacePayload(downloaded);
      if (Array.isArray(cleanPayload.projects) && cleanPayload.projects.length > 0) {
        return {
          fileInfo: legacyInfo,
          payload: cleanPayload,
          recoveredFromProjectFolders: false,
          detectedProjectNames: cleanPayload.projects.map((p) => p.name),
        };
      }
    } catch (err: any) {
      if (String(err?.message || '').includes('session expired')) throw err;
    }
  }

  const discovered = await discoverDriveProjectWorkspaceBundles(accessToken);
  if (discovered.bundles.length > 0) {
    const reconstructed = stripTeamChatsFromWorkspacePayload(
      reconstructWorkspacePayloadFromProjectBundles(discovered.bundles)
    );
    return {
      fileInfo: discovered.latestFileInfo || legacyInfo,
      payload: reconstructed,
      recoveredFromProjectFolders: true,
      detectedProjectNames: reconstructed.projects.map((p) => p.name),
    };
  }

  return {
    fileInfo: legacyInfo,
    payload: null,
    recoveredFromProjectFolders: false,
    detectedProjectNames: [],
  };
}

/**
 * Downloads and parses the workspace backup JSON from Google Drive.
 */
export async function downloadWorkspaceFromGoogleDrive(
  accessToken: string,
  fileId: string
): Promise<WorkspaceBackupPayload> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please sign in again via Settings.');
  }
  if (!res.ok) {
    throw new Error(`Failed to download backup from Google Drive (${res.status})`);
  }
  const data = (await res.json()) as WorkspaceBackupPayload;
  return data;
}

/**
 * Helper to create or update a single file inside a Google Drive folder using multipart upload.
 */
async function upsertDriveFileInFolder(
  accessToken: string,
  folderId: string,
  fileName: string,
  mimeType: string,
  content: string,
  knownFileId?: string
): Promise<string> {
  let targetFileId = knownFileId;

  if (!targetFileId) {
    const escapedName = escapeDriveQueryValue(fileName);
    const q = encodeURIComponent(
      `name = '${escapedName}' and '${folderId}' in parents and trashed = false`
    );
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=1`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (searchRes.status === 401) {
      markDriveTokenExpired();
      throw new Error('Google Drive session expired (401). Please sign in again.');
    }
    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (searchData.files && searchData.files.length > 0) {
        targetFileId = searchData.files[0].id;
      }
    }
  }

  const boundary = '-------FilmStudioDriveBoundary' + Date.now();
  const metadata = targetFileId
    ? { name: fileName, mimeType }
    : { name: fileName, mimeType, parents: [folderId] };

  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;

  const url = targetFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${targetFileId}?uploadType=multipart&fields=id,name,modifiedTime`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime';

  const uploadRes = await fetch(url, {
    method: targetFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (uploadRes.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired (401). Please sign in again.');
  }
  if (!uploadRes.ok) {
    const errDetail = await uploadRes.text().catch(() => '');
    throw new Error(
      `Failed to upload "${fileName}" to Google Drive (${uploadRes.status})${
        errDetail ? `: ${errDetail.slice(0, 180)}` : ''
      }`
    );
  }
  const uploaded = await uploadRes.json();
  return uploaded.id;
}

/**
 * Uploads the complete Team Chats archive to `Film Studio Workspace / Team Chats/`
 * (both JSON backup and readable summary) and cleans up any legacy root copy.
 */
export async function uploadTeamChatsBackupToGoogleDrive(
  accessToken: string,
  archive: TeamChatBackupArchive
): Promise<{ folderId: string; fileId: string; syncedAt: string }> {
  const packaged = packageTeamChatBackupArchive(archive);
  const localMsgCount = countArchiveChatMessages(packaged);
  if (localMsgCount === 0) {
    const existingDriveArchive = await downloadTeamChatsBackupFromGoogleDrive(accessToken).catch(
      () => null
    );
    if (existingDriveArchive && countArchiveChatMessages(existingDriveArchive) > 0) {
      throw new Error(
        'No chat messages to back up — your existing Google Drive chat backup was protected from being overwritten with an empty archive.'
      );
    }
  }

  const rootFolderId = await ensureFilmStudioDriveFolder(accessToken);
  const folderCache = new Map<string, string>();
  const teamChatsFolderId = await ensureDriveSubfolder(
    accessToken,
    rootFolderId,
    WORKSPACE_BACKUP_FOLDERS.teamChats,
    folderCache
  );
  const syncedAt = new Date().toISOString();
  const payloadToSave: TeamChatBackupArchive = {
    ...packaged,
    exportedAt: syncedAt,
    lastGoogleDriveBackupAt: syncedAt,
  };
  const fileId = await upsertDriveFileInFolder(
    accessToken,
    teamChatsFolderId,
    DRIVE_CHATS_BACKUP_FILENAME,
    'application/json',
    JSON.stringify(payloadToSave, null, 2)
  );

  // Also keep a clean human-readable transcript alongside the JSON archive (best-effort)
  try {
    await upsertDriveFileInFolder(
      accessToken,
      teamChatsFolderId,
      DRIVE_CHATS_READABLE_FILENAME,
      'text/plain',
      buildTeamChatsReadableSummary(payloadToSave)
    );
  } catch {
    // Primary JSON archive is already saved; don't fail the backup on transcript write
  }

  // Clean up any legacy root copy of Team Chats backup in Film Studio Workspace/
  try {
    const escapedChats = escapeDriveQueryValue(DRIVE_CHATS_BACKUP_FILENAME);
    const qLegacy = encodeURIComponent(
      `'${rootFolderId}' in parents and name = '${escapedChats}' and trashed = false`
    );
    const legacyRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${qLegacy}&fields=files(id)&pageSize=5`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (legacyRes.ok) {
      const legacyData = await legacyRes.json();
      for (const f of legacyData.files || []) {
        if (f.id && f.id !== fileId) {
          await trashDriveFile(accessToken, f.id);
        }
      }
    }
  } catch {
    // Best-effort cleanup
  }

  return { folderId: teamChatsFolderId, fileId, syncedAt };
}

/**
 * Downloads the dedicated Team Chats archive (`film_studio_team_chats_backup.json`) from Google Drive
 * (works whether stored inside `Team Chats/` or in the legacy root folder),
 * or falls back to the `teamChatsArchive` embedded inside `film_studio_workspace_sync.json`.
 */
export async function downloadTeamChatsBackupFromGoogleDrive(
  accessToken: string
): Promise<TeamChatBackupArchive | null> {
  const escapedChats = escapeDriveQueryValue(DRIVE_CHATS_BACKUP_FILENAME);
  const qChats = encodeURIComponent(`name = '${escapedChats}' and trashed = false`);
  const resChats = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${qChats}&orderBy=modifiedTime desc&fields=files(id,name,modifiedTime,parents)&pageSize=5`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (resChats.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired (401). Please sign in again.');
  }
  if (!resChats.ok) {
    throw new Error(`Failed to search Google Drive for Team Chats backup (${resChats.status})`);
  }

  const data = await resChats.json();
  const files: Array<{ id: string }> = Array.isArray(data.files) ? data.files : [];
  let bestDedicatedArchive: TeamChatBackupArchive | null = null;
  let bestDedicatedMsgCount = -1;

  for (const file of files) {
    if (!file?.id) continue;
    const downloadRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (downloadRes.status === 401) {
      markDriveTokenExpired();
      throw new Error('Google Drive session expired (401). Please sign in again.');
    }
    if (!downloadRes.ok) continue;
    try {
      const rawJson = await downloadRes.json();
      const extracted = extractTeamChatsArchiveFromBackupJson(rawJson);
      if (extracted) {
        const msgCount = countArchiveChatMessages(extracted);
        if (msgCount > bestDedicatedMsgCount) {
          bestDedicatedArchive = extracted;
          bestDedicatedMsgCount = msgCount;
        }
        if (msgCount > 0) {
          break;
        }
      }
    } catch {
      // Try next matching file if this one is malformed
    }
  }

  // Also check the main workspace backup file when no dedicated backup exists OR the dedicated file has 0 messages
  if (!bestDedicatedArchive || bestDedicatedMsgCount === 0) {
    try {
      const mainBackupInfo = await findDriveWorkspaceBackupFile(accessToken);
      if (mainBackupInfo) {
        const mainPayload = await downloadWorkspaceFromGoogleDrive(
          accessToken,
          mainBackupInfo.fileId
        );
        const extractedFromMain = extractTeamChatsArchiveFromBackupJson(mainPayload);
        if (extractedFromMain) {
          const mainMsgCount = countArchiveChatMessages(extractedFromMain);
          if (!bestDedicatedArchive || mainMsgCount > bestDedicatedMsgCount) {
            return bestDedicatedArchive
              ? mergeTeamChatArchives(bestDedicatedArchive, extractedFromMain)
              : extractedFromMain;
          }
        }
      }
    } catch {
      // Fall back to dedicated archive if main backup lookup fails
    }
  }

  return bestDedicatedArchive;
}

/**
 * Uploads the complete workspace backup into clean plain-named subfolders under
 * `My Drive / Film Studio Workspace/`:
 *   - Workspace Backups/
 *   - Team Chats/
 *   - Projects/<Project Name>/(Screenplays, Docs & Pitch, Breakdown & Stripboard, Visualize, Plan & Shoot)
 * Automatically cleans up legacy unorganized Film Studio files left in the root folder.
 */
export async function uploadWorkspaceToGoogleDrive(
  accessToken: string,
  payload: WorkspaceBackupPayload,
  existingBackupFileId?: string
): Promise<{
  folderId: string;
  backupFileId: string;
  syncedFilesCount: number;
  cleanedLegacyFilesCount: number;
}> {
  const workspaceOnlyPayload = stripTeamChatsFromWorkspacePayload(payload);

  // Protect existing non-empty Google Drive workspace backups from accidental 0-project overwrites
  if ((workspaceOnlyPayload.projects || []).length === 0) {
    const existingCloud = await resolveBestDriveWorkspaceBackup(accessToken).catch(() => null);
    if (
      existingCloud?.payload &&
      shouldBlockEmptyDriveWorkspaceBackup(workspaceOnlyPayload, existingCloud.payload)
    ) {
      const existingCount = existingCloud.payload.projects.length;
      throw new Error(
        `Blocked empty workspace sync: your local workspace has 0 projects, while Google Drive already holds ${existingCount} project${existingCount === 1 ? '' : 's'}. Use Restore from Google Drive instead so your cloud backup is never overwritten.`
      );
    }
  }

  const rootFolderId = await ensureFilmStudioDriveFolder(accessToken);
  const folderCache = new Map<string, string>();
  const manifest = buildOrganizedWorkspaceManifest(workspaceOnlyPayload);

  const workspaceBackupsFolderId = await ensureDriveSubfolder(
    accessToken,
    rootFolderId,
    WORKSPACE_BACKUP_FOLDERS.workspaceBackups,
    folderCache
  );

  // If a known workspace backup file already lives in the legacy root folder,
  // move it into `Workspace Backups/` so its Google Drive version history is preserved.
  let targetWorkspaceBackupFileId: string | undefined;
  if (existingBackupFileId) {
    try {
      const metaRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${existingBackupFileId}?fields=id,name,parents,trashed`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (metaRes.ok) {
        const meta = await metaRes.json();
        if (!meta.trashed && meta.name === DRIVE_WORKSPACE_BACKUP_FILENAME) {
          const parents: string[] = Array.isArray(meta.parents) ? meta.parents : [];
          if (parents.includes(workspaceBackupsFolderId)) {
            targetWorkspaceBackupFileId = existingBackupFileId;
          } else if (parents.includes(rootFolderId)) {
            const moved = await moveDriveFileToFolder(
              accessToken,
              existingBackupFileId,
              rootFolderId,
              workspaceBackupsFolderId
            );
            if (moved) {
              targetWorkspaceBackupFileId = existingBackupFileId;
            }
          }
        }
      }
    } catch {
      targetWorkspaceBackupFileId = undefined;
    }
  }

  let backupFileId = '';
  let syncedFilesCount = 0;

  for (const entry of manifest) {
    const targetFolderId = await ensureDriveFolderPath(
      accessToken,
      rootFolderId,
      entry.folderSegments,
      folderCache
    );
    const isMainWorkspaceJson =
      entry.category === 'workspace_backup' &&
      entry.fileName === DRIVE_WORKSPACE_BACKUP_FILENAME;

    const uploadedId = await upsertDriveFileInFolder(
      accessToken,
      targetFolderId,
      entry.fileName,
      entry.mimeType,
      entry.content,
      isMainWorkspaceJson ? targetWorkspaceBackupFileId : undefined
    );

    if (isMainWorkspaceJson) {
      backupFileId = uploadedId;
    }
    syncedFilesCount += 1;
  }

  // Ensure every created project has its own dedicated `Projects/<Project Name>/Media Library` folder
  const seenProjectNames = new Set<string>();
  for (const proj of payload.projects || []) {
    let projFolderName = sanitizeFolderName(proj.name, `Project ${proj.id}`);
    let suffix = 2;
    while (seenProjectNames.has(projFolderName.toLowerCase())) {
      projFolderName = `${sanitizeFolderName(proj.name, 'Project')} (${suffix})`;
      suffix += 1;
    }
    seenProjectNames.add(projFolderName.toLowerCase());
    await ensureDriveFolderPath(
      accessToken,
      rootFolderId,
      [WORKSPACE_BACKUP_FOLDERS.projects, projFolderName, DRIVE_PROJECT_MEDIA_FOLDER_NAME],
      folderCache
    ).catch(() => {});
  }

  // Automatically clean up legacy loose Film Studio files from the root folder
  const cleanedLegacyFilesCount = await cleanupLegacyRootDriveFiles(
    accessToken,
    rootFolderId,
    backupFileId ? new Set([backupFileId]) : undefined
  );

  return {
    folderId: rootFolderId,
    backupFileId,
    syncedFilesCount,
    cleanedLegacyFilesCount,
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
 * PROJECT MEDIA LIBRARY — GOOGLE DRIVE FILE EXPLORER STORAGE
 * Path: Film Studio Workspace / Projects / <Project Name> / Media Library / <Subfolder...>
 * ═══════════════════════════════════════════════════════════════════════════ */

export const DRIVE_PROJECT_MEDIA_FOLDER_NAME = 'Media Library';

export interface DriveMediaUploadedFile {
  driveFileId: string;
  driveFolderId: string;
  name: string;
  mimeType: string;
  size: number;
  webViewLink?: string;
  modifiedTime?: string;
}

export interface DriveMediaListedFile {
  driveFileId: string;
  driveFolderId: string;
  folderPath: string;
  name: string;
  mimeType: string;
  size: number;
  webViewLink?: string;
  modifiedTime?: string;
}

export interface DriveMediaListedFolder {
  driveFolderId: string;
  folderPath: string;
  name: string;
}

export function getProjectMediaDriveSegments(
  projectName: string,
  relativeFolderPath = ''
): string[] {
  const safeProject = sanitizeFolderName(projectName, 'Untitled Project');
  const base = [
    WORKSPACE_BACKUP_FOLDERS.projects,
    safeProject,
    DRIVE_PROJECT_MEDIA_FOLDER_NAME,
  ];
  const subSegments = String(relativeFolderPath || '')
    .split(/[\\/]+/)
    .map((s) => sanitizeFolderName(s, ''))
    .filter(Boolean);
  return [...base, ...subSegments];
}

/**
 * Ensures `Film Studio Workspace / Projects / <Project Name> / Media Library / <relativeFolderPath>` exists
 * and returns the leaf Google Drive folder ID.
 */
export async function ensureProjectMediaDriveFolder(
  accessToken: string,
  projectName: string,
  relativeFolderPath = '',
  cache?: Map<string, string>
): Promise<{ rootFolderId: string; targetFolderId: string }> {
  const rootFolderId = await ensureFilmStudioDriveFolder(accessToken);
  const segments = getProjectMediaDriveSegments(projectName, relativeFolderPath);
  const targetFolderId = await ensureDriveFolderPath(
    accessToken,
    rootFolderId,
    segments,
    cache
  );
  return { rootFolderId, targetFolderId };
}

/**
 * Uploads ANY binary file (image, video, audio, PDF, doc, zip, LUT, etc.) directly into
 * `Film Studio Workspace / Projects / <Project Name> / Media Library / <folderPath>` in Google Drive.
 * Uses single-request binary `multipart/related` upload for files <= 5 MB (avoids browser CORS `Location`
 * header issues) and Google Drive Resumable Upload for larger files (> 5 MB), with live progress updates.
 */
const DRIVE_MULTIPART_MAX_BYTES = 5 * 1024 * 1024;

async function findExistingDriveFileByNameInFolder(
  accessToken: string,
  folderId: string,
  fileName: string
): Promise<string | null> {
  const safeName = fileName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const q = encodeURIComponent(
    `name='${safeName}' and '${folderId}' in parents and trashed=false and mimeType!='application/vnd.google-apps.folder'`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=1&orderBy=modifiedTime%20desc`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please re-sign in via Settings.');
  }
  if (!res.ok) return null;
  const data = await res.json().catch(() => null);
  const first = Array.isArray(data?.files) ? data.files[0] : null;
  return first?.id ? String(first.id) : null;
}

export async function uploadFileToProjectMediaDrive(
  accessToken: string,
  params: {
    projectName: string;
    folderPath?: string;
    file: Blob;
    fileName: string;
    mimeType?: string;
    folderCache?: Map<string, string>;
    dedupByName?: boolean;
    onProgress?: (percent: number) => void;
  }
): Promise<DriveMediaUploadedFile> {
  const {
    projectName,
    folderPath = '',
    file,
    fileName,
    folderCache,
    dedupByName = false,
    onProgress,
  } = params;
  const mimeType = params.mimeType || file.type || 'application/octet-stream';

  let targetFolderId: string;
  try {
    const ensured = await ensureProjectMediaDriveFolder(
      accessToken,
      projectName,
      folderPath,
      folderCache
    );
    targetFolderId = ensured.targetFolderId;
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes('(401)') || msg.includes('401')) {
      markDriveTokenExpired();
      throw new Error('Google Drive session expired. Please re-sign in via Settings.');
    }
    throw err;
  }

  let existingFileId: string | null = null;
  if (dedupByName) {
    existingFileId = await findExistingDriveFileByNameInFolder(
      accessToken,
      targetFolderId,
      fileName
    );
  }

  const sendWithXhrOrFetch = async (opts: {
    method: 'POST' | 'PUT' | 'PATCH';
    url: string;
    headers: Record<string, string>;
    body: Blob;
  }): Promise<{
    id: string;
    name?: string;
    mimeType?: string;
    size?: string | number;
    webViewLink?: string;
    modifiedTime?: string;
  }> => {
    if (typeof XMLHttpRequest === 'undefined') {
      const res = await fetch(opts.url, {
        method: opts.method,
        headers: opts.headers,
        body: opts.body,
      });
      if (res.status === 401) {
        markDriveTokenExpired();
        throw new Error('Google Drive session expired. Please re-sign in via Settings.');
      }
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Google Drive upload failed (${res.status}): ${errText.slice(0, 140)}`);
      }
      onProgress?.(100);
      return await res.json();
    }

    return await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(opts.method, opts.url, true);
      Object.entries(opts.headers).forEach(([k, v]) => {
        xhr.setRequestHeader(k, v);
      });
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
        }
      };
      xhr.onload = () => {
        if (xhr.status === 401) {
          markDriveTokenExpired();
          reject(new Error('Google Drive session expired. Please re-sign in via Settings.'));
          return;
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            reject(new Error('Invalid JSON response from Google Drive upload.'));
          }
        } else {
          const detail = (xhr.responseText || '').slice(0, 140);
          reject(new Error(`Google Drive upload failed (${xhr.status})${detail ? `: ${detail}` : ''}`));
        }
      };
      xhr.onerror = () =>
        reject(new Error('Network/CORS error while uploading to Google Drive.'));
      xhr.send(opts.body);
    });
  };

  let uploadedJson: {
    id: string;
    name?: string;
    mimeType?: string;
    size?: string | number;
    webViewLink?: string;
    modifiedTime?: string;
  };

  // Path A (Primary for <= 5 MB): Single-request binary multipart/related Blob upload (100% browser CORS-safe)
  if (file.size <= DRIVE_MULTIPART_MAX_BYTES) {
    const boundary = `-------FilmStudioMediaBoundary${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
    const metadataJson = JSON.stringify(
      existingFileId
        ? {
            name: fileName,
            mimeType,
          }
        : {
            name: fileName,
            mimeType,
            parents: [targetFolderId],
          }
    );
    const multipartBlob = new Blob(
      [
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataJson}\r\n`,
        `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
        file,
        `\r\n--${boundary}--`,
      ],
      { type: `multipart/related; boundary=${boundary}` }
    );

    uploadedJson = await sendWithXhrOrFetch({
      method: existingFileId ? 'PATCH' : 'POST',
      url: existingFileId
        ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,name,mimeType,size,webViewLink,modifiedTime,parents`
        : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink,modifiedTime,parents',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBlob,
    });
  } else {
    // Path B (> 5 MB large media): Google Drive Resumable Upload session
    const initRes = await fetch(
      existingFileId
        ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=resumable&fields=id,name,mimeType,size,webViewLink,modifiedTime,parents`
        : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size,webViewLink,modifiedTime,parents',
      {
        method: existingFileId ? 'PATCH' : 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': mimeType,
          'X-Upload-Content-Length': String(file.size),
        },
        body: JSON.stringify(
          existingFileId
            ? {
                name: fileName,
                mimeType,
              }
            : {
                name: fileName,
                mimeType,
                parents: [targetFolderId],
              }
        ),
      }
    );

    if (initRes.status === 401) {
      markDriveTokenExpired();
      throw new Error('Google Drive session expired. Please re-sign in via Settings.');
    }
    if (!initRes.ok) {
      const errText = await initRes.text().catch(() => '');
      throw new Error(
        `Google Drive upload session failed (${initRes.status}): ${errText.slice(0, 140)}`
      );
    }

    const uploadLocation = initRes.headers.get('Location');
    if (!uploadLocation) {
      throw new Error('Google Drive did not expose a resumable upload URL for this large file.');
    }

    uploadedJson = await sendWithXhrOrFetch({
      method: 'PUT',
      url: uploadLocation,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': mimeType,
      },
      body: file,
    });
  }

  return {
    driveFileId: uploadedJson.id,
    driveFolderId: targetFolderId,
    name: uploadedJson.name || fileName,
    mimeType: uploadedJson.mimeType || mimeType,
    size: Number(uploadedJson.size || file.size || 0),
    webViewLink:
      uploadedJson.webViewLink ||
      `https://drive.google.com/file/d/${uploadedJson.id}/view`,
    modifiedTime: uploadedJson.modifiedTime || new Date().toISOString(),
  };
}

/**
 * Recursively lists all subfolders and files under `Projects/<Project Name>/Media Library` in Google Drive.
 */
export async function listProjectMediaDriveItems(
  accessToken: string,
  projectName: string
): Promise<{
  mediaRootFolderId: string;
  folders: DriveMediaListedFolder[];
  files: DriveMediaListedFile[];
}> {
  const { targetFolderId: mediaRootFolderId } = await ensureProjectMediaDriveFolder(
    accessToken,
    projectName,
    ''
  );

  const folders: DriveMediaListedFolder[] = [];
  const files: DriveMediaListedFile[] = [];

  const walk = async (parentId: string, currentRelPath: string, depth: number) => {
    if (depth > 8) return;
    let pageToken: string | undefined;
    do {
      const q = encodeURIComponent(
        `'${parentId}' in parents and trashed = false`
      );
      const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,mimeType,size,webViewLink,modifiedTime)&pageSize=200${tokenParam}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (res.status === 401) {
        markDriveTokenExpired();
        throw new Error('Google Drive session expired. Please re-sign in via Settings.');
      }
      if (!res.ok) {
        throw new Error(`Failed to list Google Drive Media Library (${res.status})`);
      }
      const data = await res.json();
      const entries: Array<{
        id: string;
        name: string;
        mimeType?: string;
        size?: string;
        webViewLink?: string;
        modifiedTime?: string;
      }> = data.files || [];

      for (const item of entries) {
        if (item.mimeType === 'application/vnd.google-apps.folder') {
          const nextPath = currentRelPath ? `${currentRelPath}/${item.name}` : item.name;
          folders.push({
            driveFolderId: item.id,
            folderPath: nextPath,
            name: item.name,
          });
          await walk(item.id, nextPath, depth + 1);
        } else {
          if (isSystemGeneratedMediaDriveFile(item.name)) {
            continue;
          }
          files.push({
            driveFileId: item.id,
            driveFolderId: parentId,
            folderPath: currentRelPath,
            name: item.name,
            mimeType: item.mimeType || 'application/octet-stream',
            size: Number(item.size || 0),
            webViewLink:
              item.webViewLink || `https://drive.google.com/file/d/${item.id}/view`,
            modifiedTime: item.modifiedTime,
          });
        }
      }
      pageToken = data.nextPageToken;
    } while (pageToken);
  };

  await walk(mediaRootFolderId, '', 0);
  return { mediaRootFolderId, folders, files };
}

/**
 * Downloads a Google Drive file's binary content as a Blob (for in-app preview, single download, or ZIP export).
 */
export async function downloadDriveMediaFileBlob(
  accessToken: string,
  driveFileId: string
): Promise<Blob> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please re-sign in via Settings.');
  }
  if (!res.ok) {
    throw new Error(`Google Drive file download failed (${res.status})`);
  }
  return await res.blob();
}

/**
 * Renames a file or folder directly in Google Drive.
 */
export async function renameDriveMediaItem(
  accessToken: string,
  driveItemId: string,
  newName: string
): Promise<boolean> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveItemId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newName }),
    }
  );
  if (res.status === 401) {
    markDriveTokenExpired();
    return false;
  }
  return res.ok;
}

/**
 * Moves a file in Google Drive into a different folder under the same project's Media Library.
 */
export async function moveDriveMediaItemToProjectFolder(
  accessToken: string,
  driveFileId: string,
  projectName: string,
  targetFolderPath: string
): Promise<{ ok: boolean; targetFolderId: string }> {
  const { targetFolderId } = await ensureProjectMediaDriveFolder(
    accessToken,
    projectName,
    targetFolderPath
  );
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?fields=parents`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!metaRes.ok) return { ok: false, targetFolderId };
  const meta = await metaRes.json();
  const prevParents: string[] = Array.isArray(meta.parents) ? meta.parents : [];
  if (prevParents.includes(targetFolderId)) return { ok: true, targetFolderId };
  const ok = await moveDriveFileToFolder(
    accessToken,
    driveFileId,
    prevParents.join(','),
    targetFolderId
  );
  return { ok, targetFolderId };
}

/**
 * Moves a Google Drive Media Library file or folder to Trash (recoverable).
 */
export async function trashDriveMediaItem(
  accessToken: string,
  driveItemId: string
): Promise<boolean> {
  return trashDriveFile(accessToken, driveItemId);
}

/**
 * Uploads a Team Chats media attachment (image/HEIC/file) directly to
 * `Film Studio Workspace / Team Chats / Chat Media/` on Google Drive
 * so heavy files stay in Google Drive instead of bloating Firestore or localStorage.
 */
export async function uploadChatAttachmentToGoogleDrive(
  accessToken: string,
  params: {
    file: Blob;
    fileName: string;
    mimeType?: string;
  }
): Promise<{
  fileId: string;
  fileName: string;
  mimeType: string;
  size: number;
  webViewLink: string;
}> {
  const mimeType = params.mimeType || params.file.type || 'application/octet-stream';
  const safeName =
    (params.fileName || `chat-media-${Date.now()}`).replace(/[\\/:*?"<>|]+/g, '_').slice(0, 140) ||
    `chat-media-${Date.now()}`;

  const rootFolderId = await ensureFilmStudioDriveFolder(accessToken);
  const folderCache = new Map<string, string>();
  const teamChatsFolderId = await ensureDriveSubfolder(
    accessToken,
    rootFolderId,
    WORKSPACE_BACKUP_FOLDERS.teamChats,
    folderCache
  );
  const chatMediaFolderId = await ensureDriveSubfolder(
    accessToken,
    teamChatsFolderId,
    'Chat Media',
    folderCache
  );

  const boundary = `-------FilmStudioChatMedia${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
  const metadata = {
    name: safeName,
    mimeType,
    parents: [chatMediaFolderId],
  };
  const bodyBlob = new Blob(
    [
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`,
      `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
      params.file,
      `\r\n--${boundary}--`,
    ],
    { type: `multipart/related; boundary=${boundary}` }
  );

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: bodyBlob,
    }
  );
  if (res.status === 401) {
    markDriveTokenExpired();
    throw new Error('Google Drive session expired. Please re-sign in via Settings.');
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Google Drive chat media upload failed (${res.status}): ${detail.slice(0, 120)}`);
  }
  const uploaded = (await res.json()) as {
    id: string;
    name?: string;
    mimeType?: string;
    size?: string | number;
    webViewLink?: string;
  };
  return {
    fileId: uploaded.id,
    fileName: uploaded.name || safeName,
    mimeType: uploaded.mimeType || mimeType,
    size: Number(uploaded.size || params.file.size || 0),
    webViewLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
  };
}


