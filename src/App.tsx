import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import JSZip from 'jszip';
import {
  Home,
  FolderKanban,
  CheckSquare,
  Settings,
  Trash2,
  Sun,
  Moon,
  Search,
  X,
  LayoutGrid,
  List,
  Download,
  Upload,
  Plus,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  FileText,
  Layers,
  Eye,
  Flag,
  Film,
  Copy,
  RotateCcw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  PanelLeftClose,
  PanelLeftOpen,
  Clock,
  ChevronDown,
  Check,
  FolderOpen,
  HardDrive,
  CheckCircle2,
  Cloud,
  KeyRound,
  Users,
  Crown,
  Camera,
  ImagePlus,
  MessageSquare,
  Volume2,
  VolumeX,
  Bell,
  MoreVertical,
  MapPin,
  Clapperboard,
  ClipboardCheck,
  Shield,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  DRIVE_ROOT_FOLDER_NAME,
  WORKSPACE_BACKUP_FOLDERS,
  buildOrganizedWorkspaceManifest,
  buildProjectBackupFiles,
  reconstructWorkspacePayloadFromProjectBundles,
  sanitizeFolderName,
  stripTeamChatsFromWorkspacePayload,
} from './utils/backupStructure';
import {
  getInitials,
  getJiraStatusBadgeProps,
  filterProjectsList,
  buildProjectSummaryText,
  parseExportFile,
  parseFountainToArray,
  parseScreenplayImport,
  buildFountainText,
  buildTxtExport,
  validateScreenplayWizard,
  getDraftVersionInfo,
  formatVersionBadgeText,
  formatScreenplayDateTime,
  filterAndSortScreenplays,
  formatProjectStorageLocation,
  buildProjectDataBundle,
  isMasterAdminEmail,
  validateMasterGoogleSignInEmail,
  MASTER_ADMIN_EMAIL,
  PUBLIC_SHARED_APP_URL,
  MAX_TEAM_MEMBERS,
  MAX_TEAM_SESSION_DURATION_MS,
  isSessionExpired,
  DEFAULT_SEED_TEAM_USERS,
  DEFAULT_SEED_ACCESS_KEYS,
  DEFAULT_TEAM_GROUPS,
  DEFAULT_PERMISSION_PRESETS,
  TEAM_PERMISSION_SPECS,
  hashTeamPassword,
  generateTemporaryPassword,
  validateCreateTeamUserInput,
  validateCreateAccessKeyInput,
  filterProjectsForUserSession,
  reconcileAccessKeysAndUsersWithRealProjects,
  buildTeamUserLoginLink,
  parseTeamUserLoginFromSearch,
  buildTeamUserEmailDraft,
  mergeSyncedMasterAccessKeys,
  mergeImportedLoginLinkUser,
  propagateGroupAccessKeyToUsers,
  propagateAccessKeyProjectsToUsers,
  authenticateTeamUserLogin,
  resolveAuthoritativeLoginUserAccount,
  authenticateMasterAdminLogin,
  buildAssignedPresetSnapshot,
  mergePermissionPresets,
  syncTeamUsersWithGroupsAndPresets,
  resolveEffectiveUserAccess,
  canUserPerformAction,
  canUserCreateProject,
  canUserExportOrCopy,
  isGuestAccountOrSession,
  isGuestUserExpired,
  getUserTypeLabelAndColors,
  isProjectFrozen,
  createAuditLogEntry,
  mergeAuditLogs,
  computeProjectStageStatusSummary,
  mergeScreenplayLists,
  mergeScreenplaysByProject,
  mergeProjectLists,
  buildCompactLocalWorkspacePayload,
  shouldAutoHydrateFromDriveBackup,
  mergeActivityRecorderLists,
  canUploadProjectThumbnail,
  validateProjectThumbnailDataUrl,
  applyProjectThumbnailUpdate,
  computeWorkspaceSyncSignature,
  DEFAULT_ANIMATION_EFFECTS_ENABLED,
  resolveAnimationEffectsPreference,
  updateAnimationEffectsPreference,
  SP_VERSIONS,
  FILM_PIPELINE_STAGES,
  FILM_COLOR_SPEC,
  type Project,
  type ProjectStatus,
  type DeletedProject,
  type ScreenplayDoc,
  type ScreenplayLine,
  type StudioTask,
  type ModuleRecord,
  type ActivityRecorderItem,
  type ParsedImportProject,
  type JiraStatusCategory,
  type MasterAccessKeyRecord,
  type TeamPermissionLevel,
  type TeamAccountType,
  type TeamGroupRecord,
  type CustomPermissionPreset,
  type TeamUserAccount,
  type ActiveTeamUserSession,
  type AuditLogEntry,
  type AuditActionCategory,
  TEAM_CHATS_STORAGE_KEY,
  TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID,
  DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL,
  seedDefaultTeamChatArchive,
  syncChatArchiveWithProjectsAndGroups,
  getVisibleChatChannelsForUser,
  getUnreadChatMessageCount,
  createCustomChatChannelOrDm,
  stripChatUserIdentifier,
  mergeTeamChatArchives,
  buildFirestoreRollingChatRelayRecord,
  extractAndMergeChatRelayFromModuleRecords,
  evaluate24HourChatDriveBackupSchedule,
  shouldNotifyUserForChatMessage,
  formatChatMessageNotification,
  playTeamsNotificationSound,
  showDesktopNotification,
  requestDesktopNotificationPermission,
  pushNavigationHistory,
  popNavigationHistory,
  getHierarchicalFallbackNavigation,
  getNavigationLabel,
  canNavigateBack,
  areNavigationSnapshotsEqual,
  applyWorkspaceFullCleanup,
  computeCleanupTargetImpactSummary,
  CLEANUP_TIMESTAMPS_STORAGE_KEY,
  detectNewTeamChatEmojiReactions,
  formatChatEmojiReactionNotification,
  computeHomeMobileTabCounts,
  computeMobileWorkspaceHeaderMeta,
  computeMobileBottomNavState,
  formatProjectDetailMobileSubtitle,
  syncActivityRecorderToStudioTasks,
  createActivityRecorderItem,
  sendTeamChatMessage,
  buildShareToChatPeopleList,
  dispatchShareToTeamChatTargets,
  type ShareToChatPersonOption,
  type TaskLinkedAsset,
  type NavigationSnapshot,
  type ActiveStudioView,
  type ChatNotificationItem,
  type ChatNavigationTarget,
  type TeamChatBackupArchive,
  type TeamChatChannel,
  type TeamChatMessage,
  type ChatReferenceTag,
  type FullCleanupTarget,
  type FullCleanupStepStatus,
  type CleanupTimestamps,
  restoreTeamChatArchive,
  extractTeamChatsArchiveFromBackupJson,
  countArchiveChatMessages,
  shouldBlockEmptyDriveChatBackup,
  mergeTeamGroupsForChatArchive,
  packageTeamChatBackupArchive,
  summarizeTeamChatArchiveContents,
  isMediaLibraryModuleRecord,
  formatCleanupVaultBytes,
  formatTopBarUserBadgeLabel,
  buildGlobalCommandPaletteItems,
  resolveGoogleUserMatchedTeamAccount,
  mergeSyncedTeamUsers,
  reconcileFirestoreMasterTeamUsers,
  type ChatCleanupMode,
  type GlobalCommandPaletteItem,
  type StandardSubModuleId,
} from './utils/studioLogic';
import {
  BREAKDOWN_SUBMODULE_TITLES,
  mapSubModuleTitleToBreakdownTab,
  getBreakdownCategorySpec,
} from './utils/breakdownLogic';
import {
  PLAN_SUBMODULE_TITLES,
  mapSubModuleTitleToPlanTab,
  parseMediaAssetsFromModuleRecords,
  serializeMediaAssetToModuleRecord,
} from './utils/planLogic';
import {
  SHOOT_SUBMODULE_TITLES,
  mapSubModuleTitleToShootTab,
} from './utils/shootLogic';
import {
  DEFAULT_MEDIA_AUTO_BACKUP_STATE,
  MEDIA_AUTO_BACKUP_STORAGE_KEY,
  ensureFileNameWithExtension,
  evaluate12HourMediaAutoBackupSchedule,
  isAssetPendingDrivePush,
  mergeDeletedIdLists,
  mergeModuleRecordsWithTombstones,
  resolveAssetFolderPath,
  type MediaAutoBackupState,
} from './utils/mediaExplorerLogic';
import { LoginScreen } from './components/LoginScreen';
import { SplashScreen } from './components/SplashScreen';
import { ScreenplayEditor } from './components/ScreenplayEditor';
import { ModuleWorkspace } from './components/ModuleWorkspace';
import { MobileBottomDrawer } from './components/MobileBottomDrawer';
import { ProjectDocsWorkspace } from './components/ProjectDocsWorkspace';
import { ProjectShotListWorkspace } from './components/ProjectShotListWorkspace';
import { ProjectStoryboardsWorkspace } from './components/ProjectStoryboardsWorkspace';
import { ProjectLookbooksWorkspace } from './components/ProjectLookbooksWorkspace';
import { ProjectBreakdownWorkspace } from './components/ProjectBreakdownWorkspace';
import { PlanWorkspace } from './components/PlanWorkspace';
import { ShootWorkspace } from './components/ShootWorkspace';
import { TeamChatsWorkspace } from './components/TeamChatsWorkspace';
import { ShareToChatModal } from './components/ShareToChatModal';
import { GoogleDriveSyncModal } from './components/GoogleDriveSyncModal';
import { GlobalCommandPalette } from './components/GlobalCommandPalette';
import { ActivitiesRecorderPanel } from './components/ActivitiesRecorderPanel';
import {
  useSlidingTabIndicator,
  MobileSheetHandle,
  SmoothImage,
} from './components/MotionPrimitives';
import {
  getDrillDirection,
  getRouteDepth,
  getCappedStaggerDelayMs,
} from './utils/motionHelpers';
import {
  initAuth,
  googleSignIn,
  getAccessToken,
  logoutGoogle,
  resolveBestDriveWorkspaceBackup,
  uploadWorkspaceToGoogleDrive,
  uploadTeamChatsBackupToGoogleDrive,
  downloadTeamChatsBackupFromGoogleDrive,
  ensureProjectMediaDriveFolder,
  trashDriveMediaItem,
  uploadFileToProjectMediaDrive,
  DRIVE_SESSION_CHANGE_EVENT,
  sharedFirebaseAuth,
  isFirebaseCloudSyncActive,
  type DriveWorkspaceFileInfo,
  type WorkspaceBackupPayload,
} from './services/googleDriveSync';
import {
  clearAllLocalMediaVaultBlobs,
  deleteServerMediaVaultBlob,
  getLocalMediaBlob,
  getLocalVaultSummary,
} from './services/mediaLocalVault';
import {
  fetchUserTeamMembership,
  subscribeToUserMembership,
  subscribeToMasterWorkspace,
  initializeOrRotateMasterAccessKey,
  pushWorkspaceChangesToTeam,
  revokeTeamMemberAccess,
  convertSharedDocToBackupPayload,
  saveTeamUserCredentialToFirestore,
  syncTeamUserCredentialToFirestoreWithStatus,
  syncAllMasterUsersToFirestore,
  subscribeToMasterTeamUsersFromFirestore,
  verifyTeamUserLoginViaFirestore,
  updateTeamUserPasswordInFirestore,
  deleteTeamUserCredentialFromFirestore,
  saveMasterAccessKeyToFirestore,
  deleteMasterAccessKeyFromFirestore,
  subscribeToMasterAccessKeysFromFirestore,
  savePermissionPresetToFirestore,
  deletePermissionPresetFromFirestore,
  subscribeToPermissionPresetsFromFirestore,
  type TeamMemberRecord,
  type SharedWorkspaceDocument,
} from './services/teamWorkspaceSync';

type ActiveView = ActiveStudioView;

const SWATCH_COLORS = [
  '#0052CC', // Primary Brand Blue (Atlassian Blue)
  '#2684FF', // Secondary / Light Blue
  '#172B4D', // Deep Dark Blue
  '#006644', // Jira Done Green
  '#6554C0', // Jira Purple
  '#008DA6', // Jira Teal
  '#FF5630', // Jira Coral Red
  '#FFAB00', // Jira Amber
];

export default function App() {
  const initialLoginLinkParams = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return parseTeamUserLoginFromSearch(window.location.search);
  }, []);

  // Step 1: Login Page (before Let's Start splash page)
  // Step 2: Let's Start Splash Page
  // Step 3: Film Studio Workspace
  const [showLoginScreen, setShowLoginScreen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      // If explicit loginMode requested via shared invite link, show login screen
      if (params.get('loginMode') === '1') {
        return true;
      }
      if (params.get('autostart') === '1') {
        return false;
      }
      // Check if an active session already exists in localStorage so page refresh stays logged in
      try {
        const rawSession = localStorage.getItem('filmstudio_active_team_session_v1');
        if (rawSession) {
          const parsed = JSON.parse(rawSession);
          if (parsed && (parsed.userId || parsed.email)) {
            // Check 10-hour maximum session time: auto-logout if expired
            if (isSessionExpired(parsed, MAX_TEAM_SESSION_DURATION_MS)) {
              localStorage.removeItem('filmstudio_active_team_session_v1');
              return true;
            }

            const isMaster =
              parsed.userId === 'MASTER-01' ||
              isMasterAdminEmail(parsed.email);
            if (!isMaster && parsed.userId) {
              const cleanId = parsed.userId.trim().toUpperCase();

              // Check if deleted by Master Admin
              const rawDel = localStorage.getItem('filmstudio_deleted_user_ids_v1');
              if (rawDel) {
                try {
                  const delList = JSON.parse(rawDel);
                  if (
                    Array.isArray(delList) &&
                    delList.some((d: any) => String(d).trim().toUpperCase() === cleanId)
                  ) {
                    localStorage.removeItem('filmstudio_active_team_session_v1');
                    return true;
                  }
                } catch {}
              }

              let usersList: any[] = [];
              const rawUsers = localStorage.getItem('filmstudio_created_team_users_v1');
              if (rawUsers) {
                try {
                  const p = JSON.parse(rawUsers);
                  if (Array.isArray(p)) usersList = p;
                } catch {}
              }
              const account = usersList.find(
                (u: any) =>
                  (u.userId || '').trim().toUpperCase() === cleanId
              );
              // If account was deleted, suspended, or guest expired, force login screen & purge session
              if (!account || account.status === 'suspended' || isGuestUserExpired(account) || isGuestUserExpired(parsed)) {
                localStorage.removeItem('filmstudio_active_team_session_v1');
                return true;
              }
            }
            return false;
          }
        }
      } catch {
        // Fallback to login screen if storage error
      }
    }
    return true;
  });

  const [showSplash, setShowSplash] = useState<boolean>(false);

  const [darkMode, setDarkMode] = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [showGlobalCommandPalette, setShowGlobalCommandPalette] = useState(false);

  const initialSavedWorkspace = useMemo<WorkspaceBackupPayload | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('filmstudio_full_workspace_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as WorkspaceBackupPayload;
      if (parsed && Array.isArray(parsed.projects)) {
        return parsed;
      }
    } catch {
      // Ignore corrupt local cache
    }
    return null;
  }, []);

  const [cleanupTimestamps, setCleanupTimestamps] = useState<CleanupTimestamps>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(CLEANUP_TIMESTAMPS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CleanupTimestamps;
          if (parsed && typeof parsed === 'object') {
            return parsed;
          }
        }
      } catch {
        // Ignore corrupt storage
      }
    }
    return initialSavedWorkspace?.cleanupTimestamps || {};
  });
  const cleanupTimestampsRef = useRef<CleanupTimestamps>(cleanupTimestamps);
  useEffect(() => {
    cleanupTimestampsRef.current = cleanupTimestamps;
  }, [cleanupTimestamps]);

  const [deletedProjectIds, setDeletedProjectIds] = useState<string[]>(() => {
    const fromWorkspace = Array.isArray(initialSavedWorkspace?.deletedProjectIds)
      ? initialSavedWorkspace!.deletedProjectIds!
      : [];
    let fromStorage: string[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_deleted_project_ids_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) fromStorage = parsed;
        }
      } catch {
        // Ignore storage errors
      }
    }
    return mergeDeletedIdLists(fromWorkspace, fromStorage);
  });
  const deletedProjectIdsRef = useRef<string[]>(deletedProjectIds);
  useEffect(() => {
    deletedProjectIdsRef.current = deletedProjectIds;
    try {
      localStorage.setItem(
        'filmstudio_deleted_project_ids_v1',
        JSON.stringify(deletedProjectIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [deletedProjectIds]);

  const [projects, setProjects] = useState<Project[]>(() => {
    const initialList = Array.isArray(initialSavedWorkspace?.projects)
      ? initialSavedWorkspace!.projects
      : [];
    const deletedSet = new Set(deletedProjectIds);
    return initialList.filter((p) => p && p.id && !deletedSet.has(String(p.id).trim()));
  });
  const [bin, setBin] = useState<DeletedProject[]>(
    () => initialSavedWorkspace?.bin ?? []
  );
  const [screenplaysByProject, setScreenplaysByProject] = useState<
    Record<string, ScreenplayDoc[]>
  >(() => initialSavedWorkspace?.screenplaysByProject ?? {});
  const [tasks, setTasks] = useState<StudioTask[]>(
    () => initialSavedWorkspace?.tasks ?? []
  );
  const [deletedModuleRecordIds, setDeletedModuleRecordIds] = useState<string[]>(() => {
    const fromWorkspace = Array.isArray(initialSavedWorkspace?.deletedModuleRecordIds)
      ? initialSavedWorkspace!.deletedModuleRecordIds!
      : [];
    let fromStorage: string[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_deleted_module_record_ids_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) fromStorage = parsed;
        }
      } catch {
        // Ignore storage errors
      }
    }
    return mergeDeletedIdLists(fromWorkspace, fromStorage);
  });
  const deletedModuleRecordIdsRef = useRef<string[]>(deletedModuleRecordIds);
  useEffect(() => {
    deletedModuleRecordIdsRef.current = deletedModuleRecordIds;
    try {
      localStorage.setItem(
        'filmstudio_deleted_module_record_ids_v1',
        JSON.stringify(deletedModuleRecordIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [deletedModuleRecordIds]);

  const [pendingDriveTrashIds, setPendingDriveTrashIds] = useState<string[]>(() => {
    const fromWorkspace = Array.isArray(initialSavedWorkspace?.pendingDriveTrashIds)
      ? initialSavedWorkspace!.pendingDriveTrashIds!
      : [];
    let fromStorage: string[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_pending_drive_trash_ids_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) fromStorage = parsed;
        }
      } catch {
        // Ignore storage errors
      }
    }
    return mergeDeletedIdLists(fromWorkspace, fromStorage);
  });
  const pendingDriveTrashIdsRef = useRef<string[]>(pendingDriveTrashIds);
  useEffect(() => {
    pendingDriveTrashIdsRef.current = pendingDriveTrashIds;
    try {
      localStorage.setItem(
        'filmstudio_pending_drive_trash_ids_v1',
        JSON.stringify(pendingDriveTrashIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [pendingDriveTrashIds]);

  const [mediaAutoBackupState, setMediaAutoBackupState] = useState<MediaAutoBackupState>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(MEDIA_AUTO_BACKUP_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<MediaAutoBackupState>;
          if (parsed && typeof parsed === 'object') {
            return {
              ...DEFAULT_MEDIA_AUTO_BACKUP_STATE,
              ...parsed,
              // Never start stuck in 'running' after a reload
              lastStatus: parsed.lastStatus === 'running' ? 'idle' : parsed.lastStatus || 'idle',
            };
          }
        }
      } catch {
        // Ignore corrupt local cache
      }
    }
    return DEFAULT_MEDIA_AUTO_BACKUP_STATE;
  });
  const mediaAutoBackupStateRef = useRef<MediaAutoBackupState>(mediaAutoBackupState);
  useEffect(() => {
    mediaAutoBackupStateRef.current = mediaAutoBackupState;
    try {
      localStorage.setItem(
        MEDIA_AUTO_BACKUP_STORAGE_KEY,
        JSON.stringify(mediaAutoBackupState)
      );
    } catch {
      // Ignore storage errors
    }
  }, [mediaAutoBackupState]);

  const [moduleRecords, setModuleRecords] = useState<ModuleRecord[]>(() => {
    const initialList = Array.isArray(initialSavedWorkspace?.moduleRecords)
      ? initialSavedWorkspace!.moduleRecords
      : [];
    const deletedSet = new Set(deletedModuleRecordIds);
    return initialList.filter((r) => r && r.id && !deletedSet.has(String(r.id)));
  });
  const [activityRecorders, setActivityRecorders] = useState<ActivityRecorderItem[]>(
    () =>
      Array.isArray(initialSavedWorkspace?.activityRecorders)
        ? initialSavedWorkspace!.activityRecorders!
        : []
  );

  // Navigation & selection state
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [currentScriptId, setCurrentScriptId] = useState<number | null>(null);
  const [activeModuleTab, setActiveModuleTab] = useState<
    'overview' | 'write' | 'breakdown' | 'visualize' | 'plan' | 'shoot'
  >('overview');
  const [activeSubModuleTitle, setActiveSubModuleTitle] = useState<string>('Docs');

  // Home filtering & view mode
  const [searchQuery, setSearchQuery] = useState('');
  const [statusCategoryFilter, setStatusCategoryFilter] = useState<
    'all' | JiraStatusCategory
  >('all');
  const [projViewMode, setProjViewMode] = useState<'grid' | 'list'>('grid');

  // Screenplay List filtering, sorting & view mode
  const [spViewMode, setSpViewMode] = useState<'grid' | 'list'>('grid');
  const [spSearchQuery, setSpSearchQuery] = useState('');
  const [spDraftFilter, setSpDraftFilter] = useState<string>('ALL');
  const [spSortBy, setSpSortBy] = useState<'name' | 'date'>('date');
  const [spSortOrder, setSpSortOrder] = useState<'asc' | 'desc'>('desc');
  const [mobileSpListSearchOpen, setMobileSpListSearchOpen] = useState(false);
  const [mobileSpListMoreOpen, setMobileSpListMoreOpen] = useState(false);
  const [mobileProjectDetailMoreOpen, setMobileProjectDetailMoreOpen] = useState(false);
  const [recentlyAddedProjectId, setRecentlyAddedProjectId] = useState<string | null>(null);
  const prevRouteDepthRef = useRef<number>(0);

  // Settings & Navigation state
  const [mainNavOpen, setMainNavOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const stored = localStorage.getItem('filmstudio_main_nav_open_v1');
      if (stored !== null) return stored !== 'false';
    } catch {
      // ignore
    }
    return true;
  });

  const toggleMainNav = useCallback(() => {
    setMainNavOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('filmstudio_main_nav_open_v1', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);
  const [homeMobileTab, setHomeMobileTab] = useState<'status' | 'activities'>('status');
  const [mobileProjectStorageOpen, setMobileProjectStorageOpen] = useState<boolean>(false);
  const [settingsTab, setSettingsTab] = useState<'general' | 'profile' | 'admin'>(
    'general'
  );
  const [profileNewPassword, setProfileNewPassword] = useState('');
  const [studioName, setStudioName] = useState(
    () => initialSavedWorkspace?.studioName || 'Film Studio Production'
  );
  const [defaultMargin, setDefaultMargin] = useState<'normal' | 'narrow'>(
    () => initialSavedWorkspace?.defaultMargin || 'normal'
  );
  const [draftEdgeShadow, setDraftEdgeShadow] = useState<boolean>(
    () => initialSavedWorkspace?.draftEdgeShadow ?? true
  );
  const [animationPrefsByUser, setAnimationPrefsByUser] = useState<
    Record<string, boolean>
  >(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem('filmstudio_animation_effects_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return {};
  });

  // Google Drive Cloud Sync & Team Collaboration State
  const [driveModalOpen, setDriveModalOpen] = useState<boolean>(false);
  const [driveModalTab, setDriveModalTab] = useState<'team' | 'drive' | 'users' | 'keys'>('users');
  const [driveModalTeamMode, setDriveModalTeamMode] = useState<'admin' | 'login'>(() =>
    initialLoginLinkParams ? 'login' : 'admin'
  );
  const [prefillLoginUserId] = useState<string>(
    () => initialLoginLinkParams?.prefillUserId || ''
  );
  const [prefillLoginAccessKey] = useState<string>(
    () => initialLoginLinkParams?.importedUser?.accessKey || ''
  );
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [needsDriveAuth, setNeedsDriveAuth] = useState(true);
  const [isDriveLoggingIn, setIsDriveLoggingIn] = useState(false);
  const [isDriveSyncing, setIsDriveSyncing] = useState(false);
  const [lastDriveSyncTime, setLastDriveSyncTime] = useState<string | null>(null);
  const [cloudFileInfo, setCloudFileInfo] = useState<DriveWorkspaceFileInfo | null>(
    null
  );
  const [cloudPreviewPayload, setCloudPreviewPayload] =
    useState<WorkspaceBackupPayload | null>(null);
  const [cloudCheckError, setCloudCheckError] = useState<string | null>(null);
  const [cloudRecoveredFromProjectFolders, setCloudRecoveredFromProjectFolders] =
    useState<boolean>(false);

  // Team Access Keys, Created Team Users & Active Team User Session State
  const [teamMemberRecord, setTeamMemberRecord] = useState<TeamMemberRecord | null>(
    null
  );
  const [sharedWorkspaceDoc, setSharedWorkspaceDoc] =
    useState<SharedWorkspaceDocument | null>(null);
  const [isTeamBusy, setIsTeamBusy] = useState(false);

  const [deletedKeyCodes, setDeletedKeyCodes] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_deleted_access_keys_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed.map((c: any) => String(c || '').trim().toUpperCase()).filter(Boolean);
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    return [];
  });
  const deletedKeyCodesRef = useRef<string[]>(deletedKeyCodes);
  useEffect(() => {
    deletedKeyCodesRef.current = deletedKeyCodes;
    try {
      localStorage.setItem(
        'filmstudio_deleted_access_keys_v1',
        JSON.stringify(deletedKeyCodes)
      );
    } catch {
      // Ignore storage errors
    }
  }, [deletedKeyCodes]);

  const [accessKeys, setAccessKeys] = useState<MasterAccessKeyRecord[]>(() => {
    let baseKeys: MasterAccessKeyRecord[] = DEFAULT_SEED_ACCESS_KEYS;
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_master_access_keys_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            baseKeys = parsed;
          }
        }
      } catch {
        // Fallback to seed keys
      }
      try {
        const rawDelKeys = localStorage.getItem('filmstudio_deleted_access_keys_v1');
        if (rawDelKeys) {
          const delParsed = JSON.parse(rawDelKeys);
          if (Array.isArray(delParsed) && delParsed.length > 0) {
            const delSet = new Set(
              delParsed.map((c: any) => String(c || '').trim().toUpperCase())
            );
            baseKeys = baseKeys.filter(
              (k) => !delSet.has(String(k?.keyCode || '').trim().toUpperCase())
            );
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    if (initialLoginLinkParams?.importedUser?.accessKey) {
      const impKey = initialLoginLinkParams.importedUser.accessKey.trim().toUpperCase();
      if (!baseKeys.some((k) => k.keyCode.toUpperCase() === impKey)) {
        baseKeys = [
          {
            keyCode: impKey,
            label: 'Shared Invitation Key',
            projectIds:
              initialLoginLinkParams.importedUser.allowedProjectIds || [
                'proj-1',
                'proj-2',
                'proj-3',
              ],
            active: true,
            createdAtIso: new Date().toISOString(),
            updatedAtIso: new Date().toISOString(),
          },
          ...baseKeys,
        ];
      }
    }
    return baseKeys;
  });

  const [deletedUserIds, setDeletedUserIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_deleted_user_ids_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed.map((id: any) => String(id).trim().toUpperCase());
          }
        }
      } catch {}
    }
    return [];
  });
  const deletedUserIdsRef = useRef<string[]>(deletedUserIds);
  deletedUserIdsRef.current = deletedUserIds;

  const [createdTeamUsers, setCreatedTeamUsers] = useState<TeamUserAccount[]>(() => {
    let baseList: TeamUserAccount[] = []; // No test users by default!
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_created_team_users_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            baseList = parsed;
          }
        }
      } catch {
        // Fallback
      }
    }

    // Filter out any user IDs that were deleted by the Master Admin
    let deletedList: string[] = [];
    if (typeof window !== 'undefined') {
      try {
        const rawDel = localStorage.getItem('filmstudio_deleted_user_ids_v1');
        if (rawDel) {
          const p = JSON.parse(rawDel);
          if (Array.isArray(p)) {
            deletedList = p.map((d: any) => String(d).trim().toUpperCase());
          }
        }
      } catch {}
    }
    baseList = baseList.filter(
      (u) => !deletedList.includes(u.userId.trim().toUpperCase())
    );

    if (initialLoginLinkParams?.importedUser) {
      baseList = mergeImportedLoginLinkUser(
        baseList,
        initialLoginLinkParams.importedUser,
        deletedList
      );
    }
    return baseList;
  });

  const [activeTeamSession, setActiveTeamSession] =
    useState<ActiveTeamUserSession | null>(() => {
      if (typeof window === 'undefined') return null;
      try {
        const raw = localStorage.getItem('filmstudio_active_team_session_v1');
        if (!raw) return null;
        const parsed = JSON.parse(raw) as ActiveTeamUserSession;
        if (!parsed) return null;

        // Enforce 10-Hour Maximum Active Session Time
        if (isSessionExpired(parsed, MAX_TEAM_SESSION_DURATION_MS)) {
          localStorage.removeItem('filmstudio_active_team_session_v1');
          return null;
        }

        if (parsed.userId) {
          const cleanId = parsed.userId.trim().toUpperCase();
          const isMaster =
            cleanId === 'MASTER-01' ||
            isMasterAdminEmail(parsed.email);
          if (!isMaster) {
            // Check deleted blacklist
            let deletedList: string[] = [];
            try {
              const rawDel = localStorage.getItem('filmstudio_deleted_user_ids_v1');
              if (rawDel) {
                const p = JSON.parse(rawDel);
                if (Array.isArray(p)) {
                  deletedList = p.map((d: any) => String(d).trim().toUpperCase());
                }
              }
            } catch {}
            if (deletedList.includes(cleanId)) {
              localStorage.removeItem('filmstudio_active_team_session_v1');
              return null;
            }

            let usersList: any[] = [];
            const rawUsers = localStorage.getItem('filmstudio_created_team_users_v1');
            if (rawUsers) {
              try {
                const p = JSON.parse(rawUsers);
                if (Array.isArray(p)) usersList = p;
              } catch {}
            }
            const account = usersList.find(
              (u: any) =>
                (u.userId || '').trim().toUpperCase() === cleanId
            );
            if (!account || account.status === 'suspended' || isGuestUserExpired(account) || isGuestUserExpired(parsed)) {
              localStorage.removeItem('filmstudio_active_team_session_v1');
              return null;
            }
          }
        }
        return parsed;
      } catch {
        return null;
      }
    });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_audit_logs_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {}
    }
    return [];
  });

  const [teamGroups, setTeamGroups] = useState<TeamGroupRecord[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_team_groups_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {
        // Fallback to defaults
      }
    }
    return DEFAULT_TEAM_GROUPS;
  });

  const [permissionPresets, setPermissionPresets] = useState<
    CustomPermissionPreset[]
  >(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_permission_presets_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const existingMap = new Map(
              parsed.map((p: CustomPermissionPreset) => [p.id, p])
            );
            const mergedDefaults = DEFAULT_PERMISSION_PRESETS.map((def) => {
              const saved = existingMap.get(def.id);
              return saved
                ? {
                    ...def,
                    ...saved,
                    capabilities: {
                      ...def.capabilities,
                      ...(saved.capabilities || {}),
                      canCopyClipboard:
                        saved.capabilities?.canCopyClipboard ??
                        def.capabilities?.canCopyClipboard ??
                        true,
                    },
                    stageAccess: saved.stageAccess || def.stageAccess,
                    shootSubTabAccess:
                      saved.shootSubTabAccess || def.shootSubTabAccess,
                  }
                : def;
            });
            const customExtras = parsed
              .filter(
                (p: CustomPermissionPreset) =>
                  !DEFAULT_PERMISSION_PRESETS.some((d) => d.id === p.id)
              )
              .map((p: CustomPermissionPreset) => ({
                ...p,
                capabilities: p.capabilities
                  ? {
                      ...p.capabilities,
                      canCopyClipboard:
                        p.capabilities.canCopyClipboard ?? p.baseLevel !== 'view',
                    }
                  : p.capabilities,
              }));
            return [...mergedDefaults, ...customExtras];
          }
        }
      } catch {
        // Fallback to defaults
      }
    }
    return DEFAULT_PERMISSION_PRESETS;
  });

  const [deletedPresetIds, setDeletedPresetIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_deleted_preset_ids_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed.map((id: unknown) => String(id || '').trim()).filter(Boolean);
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    return [];
  });
  const deletedPresetIdsRef = useRef<string[]>(deletedPresetIds);
  deletedPresetIdsRef.current = deletedPresetIds;

  useEffect(() => {
    try {
      localStorage.setItem(
        'filmstudio_deleted_preset_ids_v1',
        JSON.stringify(deletedPresetIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [deletedPresetIds]);

  // Team Chats & Group Messaging Archive (100% Zero-Cost, Google Drive Backed, Zero Firestore 1GB Cap Dependency)
  const [teamChatsArchive, setTeamChatsArchive] = useState<TeamChatBackupArchive>(() => {
    const deletedSet = new Set(deletedProjectIds);
    const initialProjectsForChats = (
      Array.isArray(initialSavedWorkspace?.projects)
        ? initialSavedWorkspace!.projects
        : []
    ).filter((p) => p && p.id && !deletedSet.has(String(p.id).trim()));
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(TEAM_CHATS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as TeamChatBackupArchive;
          if (parsed && Array.isArray(parsed.channels)) {
            return syncChatArchiveWithProjectsAndGroups(
              parsed,
              initialProjectsForChats,
              DEFAULT_TEAM_GROUPS
            );
          }
        }
      } catch {
        // Fallback to seed archive
      }
    }
    return seedDefaultTeamChatArchive(initialProjectsForChats, DEFAULT_TEAM_GROUPS);
  });

  const [activeChatChannelId, setActiveChatChannelId] = useState<string | null>(null);
  const [pendingChatNavTarget, setPendingChatNavTarget] = useState<ChatNavigationTarget | null>(null);
  const [chatHomeResetNonce, setChatHomeResetNonce] = useState<number>(0);
  const [chatToasts, setChatToasts] = useState<ChatNotificationItem[]>([]);

  const isChatHiddenRef = useRef<boolean>(false);

  const handleOpenChatFromNotification = useCallback(
    (channelId: string, messageId?: string) => {
      if (isChatHiddenRef.current) return;
      setShowSplash(false);
      setActiveView('chats');
      setActiveChatChannelId(channelId);
      setPendingChatNavTarget({
        channelId,
        messageId,
        nonce: Date.now() + Math.random(),
      });
    },
    []
  );
  const [chatChimeEnabled, setChatChimeEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('filmstudio_chat_chime_enabled_v1') !== 'false';
    }
    return true;
  });

  // Track known chat message IDs and previous archive snapshot to detect incoming messages & emoji reactions in real-time
  const knownChatMessageIdsRef = useRef<Set<string> | null>(null);
  const prevTeamChatsArchiveRef = useRef<TeamChatBackupArchive | null>(null);

  // Keep Team Chats channels automatically synced whenever Projects or Team Groups change
  useEffect(() => {
    setTeamChatsArchive((prev) =>
      syncChatArchiveWithProjectsAndGroups(prev, projects, teamGroups)
    );
  }, [projects, teamGroups]);

  // Keep a live ref to the latest archive so handlers & 24h scheduler never read stale state
  const teamChatsArchiveRef = useRef<TeamChatBackupArchive>(teamChatsArchive);
  useEffect(() => {
    teamChatsArchiveRef.current = teamChatsArchive;
    try {
      localStorage.setItem(TEAM_CHATS_STORAGE_KEY, JSON.stringify(teamChatsArchive));
    } catch {
      // Ignore storage quota errors
    }
  }, [teamChatsArchive]);

  // Merge incoming Firestore rolling chat relay from moduleRecords into full local archive without losing history
  useEffect(() => {
    if (isFullCleanupInFlightRef.current) return;
    setTeamChatsArchive((prev) => {
      const merged = extractAndMergeChatRelayFromModuleRecords(prev, moduleRecords);
      if (JSON.stringify(merged) === JSON.stringify(prev)) return prev;
      teamChatsArchiveRef.current = merged;
      return merged;
    });
  }, [moduleRecords]);

  // Cross-tab instant chat sync & cleanup propagation via BroadcastChannel
  useEffect(() => {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('filmstudio_team_chats_live_channel_v1');
      bc.onmessage = (ev) => {
        if (isFullCleanupInFlightRef.current) return;
        const payload = ev.data;
        if (!payload || typeof payload !== 'object') return;
        if (payload.type === 'cleanup') {
          if (payload.cleanupTimestamps && typeof payload.cleanupTimestamps === 'object') {
            const mergedCleanup: CleanupTimestamps = {
              ...(cleanupTimestampsRef.current || {}),
              ...payload.cleanupTimestamps,
            };
            cleanupTimestampsRef.current = mergedCleanup;
            setCleanupTimestamps(mergedCleanup);
            try {
              localStorage.setItem(
                CLEANUP_TIMESTAMPS_STORAGE_KEY,
                JSON.stringify(mergedCleanup)
              );
            } catch {}
          }
          if (payload.teamChatsArchive && Array.isArray(payload.teamChatsArchive.channels)) {
            const incomingClean = payload.teamChatsArchive as TeamChatBackupArchive;
            setTeamChatsArchive((prev) => {
              const next = mergeTeamChatArchives(prev, incomingClean);
              teamChatsArchiveRef.current = next;
              return next;
            });
          }
          return;
        }
        if (Array.isArray(payload.channels)) {
          setTeamChatsArchive((prev) => {
            const next = mergeTeamChatArchives(prev, payload as TeamChatBackupArchive);
            teamChatsArchiveRef.current = next;
            return next;
          });
        }
      };
    } catch {
      // Ignore BroadcastChannel errors
    }
    return () => {
      try {
        bc?.close();
      } catch {}
    };
  }, []);

  const syncTeamChatsSideEffects = (
    next: TeamChatBackupArchive,
    options?: { restoreMode?: boolean; skipServerPost?: boolean }
  ) => {
    const isRestore = Boolean(options?.restoreMode);
    if (
      isRestore &&
      cleanupTimestampsRef.current?.chats &&
      (next.restoredAt || Date.now()) >= cleanupTimestampsRef.current.chats
    ) {
      const nextCleanup = { ...cleanupTimestampsRef.current };
      delete nextCleanup.chats;
      cleanupTimestampsRef.current = nextCleanup;
      setCleanupTimestamps(nextCleanup);
      try {
        localStorage.setItem(CLEANUP_TIMESTAMPS_STORAGE_KEY, JSON.stringify(nextCleanup));
      } catch {}
    }

    // When restoring a chat archive that embeds department/team group definitions, merge them into studio teamGroups
    if (
      isRestore &&
      ((Array.isArray(next.teamGroups) && next.teamGroups.length > 0) ||
        (Array.isArray(next.channels) &&
          next.channels.some((c) => c.type === 'department')))
    ) {
      setTeamGroups((prevGroups) => {
        const mergedGroups = mergeTeamGroupsForChatArchive(
          prevGroups,
          next.teamGroups,
          next.channels
        );
        try {
          localStorage.setItem('filmstudio_team_groups_v1', JSON.stringify(mergedGroups));
        } catch {}
        return mergedGroups;
      });
    }

    try {
      localStorage.setItem(TEAM_CHATS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('filmstudio_team_chats_live_channel_v1');
        bc.postMessage(next);
        bc.close();
      }
    } catch {}
    // Push immediately to shared server endpoint so Master & all Team Users see 1-to-1 and channel messages right away
    // (Skipped during an explicit full-workspace restore because the single atomic POST /api/workspace persists both workspace & chats together.)
    if (!options?.skipServerPost) {
      fetch('/api/workspace/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamChatsArchive: next, restoreMode: isRestore }),
      })
        .then(async (res) => {
          if (!res.ok) return null;
          return res.json();
        })
        .then((data) => {
          if (data?.teamChatsArchive && Array.isArray(data.teamChatsArchive.channels)) {
            setTeamChatsArchive((curr) => {
              const merged = mergeTeamChatArchives(curr, data.teamChatsArchive);
              if (JSON.stringify(merged) === JSON.stringify(curr)) return curr;
              teamChatsArchiveRef.current = merged;
              return merged;
            });
          }
        })
        .catch(() => {});
    }

    // Embed rolling chat relay into moduleRecords for Firestore real-time cloud sync
    const relayRecord = buildFirestoreRollingChatRelayRecord(next);
    setModuleRecords((prevRecords) => {
      const filtered = prevRecords.filter(
        (r) =>
          r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID &&
          r.id !== 'mod-team-chats-live-relay-v1'
      );
      return [...filtered, relayRecord];
    });
  };

  const handleUpdateTeamChatsArchive = (
    updater: (prev: TeamChatBackupArchive) => TeamChatBackupArchive,
    actionSummary?: string,
    options?: { restoreMode?: boolean }
  ) => {
    const current = teamChatsArchiveRef.current;
    const rawNext = updater(current);
    if (!options?.restoreMode && rawNext === current) {
      return;
    }
    const next = options?.restoreMode
      ? packageTeamChatBackupArchive(
          rawNext,
          mergeTeamGroupsForChatArchive(teamGroups, rawNext.teamGroups, rawNext.channels)
        )
      : packageTeamChatBackupArchive(rawNext, teamGroups);
    teamChatsArchiveRef.current = next;
    setTeamChatsArchive(next);
    syncTeamChatsSideEffects(next, options);
    if (actionSummary) {
      logAuditEvent('Team Chats Activity', actionSummary, 'workspace');
    }
  };

  const handleBackupChatsToGoogleDrive = async (): Promise<{
    ok: boolean;
    message: string;
    channelCount?: number;
    messageCount?: number;
    syncedAt?: string;
  }> => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      setDriveModalTab('drive');
      setDriveModalOpen(true);
      const message = 'Please sign in with Google Drive first.';
      showToast(message, 'warn');
      return { ok: false, message };
    }
    try {
      const snapshot = packageTeamChatBackupArchive(
        teamChatsArchiveRef.current,
        teamGroups
      );
      const summary = summarizeTeamChatArchiveContents(snapshot, teamGroups);
      const msgCount = summary.totalMessages;
      const isPostCleanupWiped =
        msgCount === 0 &&
        Number(snapshot.cleanedAt || 0) > Number(snapshot.restoredAt || 0) &&
        summary.customGroupChannels === 0 &&
        summary.dmChannels === 0;
      if (
        (summary.totalChannels === 0 && msgCount === 0) ||
        (shouldBlockEmptyDriveChatBackup(snapshot) && isPostCleanupWiped)
      ) {
        const protectedMsg =
          'No chat messages to back up — your existing Google Drive backup was protected from being overwritten with an empty archive.';
        showToast(protectedMsg, 'warn');
        return {
          ok: false,
          message: protectedMsg,
          channelCount: snapshot.channels.length,
          messageCount: 0,
        };
      }
      const res = await uploadTeamChatsBackupToGoogleDrive(token, snapshot);
      handleUpdateTeamChatsArchive((prev) => ({
        ...prev,
        exportedAt: res.syncedAt,
        lastGoogleDriveBackupAt: res.syncedAt,
      }));
      const message = `Backed up ${summary.totalChannels} channels (${summary.departmentGroupsCount} departments, ${summary.customGroupChannels} group chats, ${summary.dmChannels} DMs, chat settings & ${msgCount} messages) to Google Drive!`;
      showToast(
        'Backed up Team Chats (Settings, Channels, Departments, Group Chats & Messages) to Google Drive!',
        'success'
      );
      return {
        ok: true,
        message,
        channelCount: snapshot.channels.length,
        messageCount: msgCount,
        syncedAt: res.syncedAt,
      };
    } catch (err: any) {
      const msg = String(err?.message || 'Failed to back up Team Chats to Google Drive.');
      if (msg.includes('401') || msg.toLowerCase().includes('unauthorized') || msg.toLowerCase().includes('expired')) {
        setNeedsDriveAuth(true);
        setDriveModalTab('drive');
        setDriveModalOpen(true);
        const expiredMsg = 'Google Drive session expired. Please sign in again to back up chats.';
        showToast(expiredMsg, 'warn');
        return { ok: false, message: expiredMsg };
      }
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }
  };

  const handleRestoreChatsFromGoogleDrive = async (): Promise<{
    ok: boolean;
    message: string;
    channelCount?: number;
    messageCount?: number;
  }> => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      setDriveModalTab('drive');
      setDriveModalOpen(true);
      const message = 'Please sign in with Google Drive first.';
      showToast(message, 'warn');
      return { ok: false, message };
    }
    try {
      const restored = await downloadTeamChatsBackupFromGoogleDrive(token);
      if (!restored) {
        const notFoundMsg = 'No Team Chats backup found in Google Drive yet.';
        showToast(notFoundMsg, 'warn');
        return { ok: false, message: notFoundMsg };
      }
      const nextMerged = restoreTeamChatArchive(teamChatsArchiveRef.current, restored);
      handleUpdateTeamChatsArchive(
        () => nextMerged,
        'Restored & merged Team Chats archive (settings, channels, departments & group chats) from Google Drive',
        { restoreMode: true }
      );
      const summary = summarizeTeamChatArchiveContents(nextMerged, nextMerged.teamGroups);
      const backupMsgCount = countArchiveChatMessages(restored);
      const message = `Restored ${summary.totalChannels} channels (${summary.departmentGroupsCount} departments, ${summary.customGroupChannels} group chats, ${summary.dmChannels} DMs, chat settings & ${backupMsgCount} backed-up messages; ${summary.totalMessages} total active) from Google Drive!`;
      showToast(message, 'success');
      return {
        ok: true,
        message,
        channelCount: nextMerged.channels.length,
        messageCount: summary.totalMessages,
      };
    } catch (err: any) {
      const msg = String(err?.message || 'Failed to restore Team Chats from Google Drive.');
      if (msg.includes('401') || msg.toLowerCase().includes('unauthorized') || msg.toLowerCase().includes('expired')) {
        setNeedsDriveAuth(true);
        setDriveModalTab('drive');
        setDriveModalOpen(true);
        const expiredMsg = 'Google Drive session expired. Please sign in again to restore chats.';
        showToast(expiredMsg, 'warn');
        return { ok: false, message: expiredMsg };
      }
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }
  };

  const handleRestoreChatsFromPreCleanupSnapshot = async (): Promise<{
    ok: boolean;
    message: string;
    channelCount?: number;
    messageCount?: number;
  }> => {
    try {
      const raw = localStorage.getItem('filmstudio_pre_cleanup_recovery_snapshot_v1');
      if (!raw) {
        const missingMsg = 'No local pre-cleanup recovery snapshot found on this device.';
        showToast(missingMsg, 'warn');
        return { ok: false, message: missingMsg };
      }
      const parsed = JSON.parse(raw);
      const extracted = extractTeamChatsArchiveFromBackupJson(parsed);
      if (!extracted) {
        const invalidMsg = 'The saved local recovery snapshot does not contain Team Chats data.';
        showToast(invalidMsg, 'warn');
        return { ok: false, message: invalidMsg };
      }
      const backupMsgCount = countArchiveChatMessages(extracted);
      const nextMerged = restoreTeamChatArchive(teamChatsArchiveRef.current, extracted);
      handleUpdateTeamChatsArchive(
        () => nextMerged,
        'Restored Team Chats (settings, channels, departments & group chats) from local pre-cleanup recovery snapshot',
        { restoreMode: true }
      );
      const summary = summarizeTeamChatArchiveContents(nextMerged, nextMerged.teamGroups);
      const message = `Restored ${summary.totalChannels} channels (${summary.departmentGroupsCount} departments, ${summary.customGroupChannels} group chats, ${summary.dmChannels} DMs, chat settings & ${backupMsgCount} snapshot messages; ${summary.totalMessages} active) from local pre-cleanup snapshot!`;
      showToast(message, 'success');
      return {
        ok: true,
        message,
        channelCount: nextMerged.channels.length,
        messageCount: summary.totalMessages,
      };
    } catch {
      const errMsg = 'Failed to read local pre-cleanup recovery snapshot.';
      showToast(errMsg, 'error');
      return { ok: false, message: errMsg };
    }
  };

  // Automatic 24-Hour Google Drive Backup Scheduler for Team Chats (never overwrites Drive with 0 messages)
  useEffect(() => {
    if (!driveUser || needsDriveAuth) return;
    const runScheduled24hChatBackupIfNeeded = async () => {
      if (isFullCleanupInFlightRef.current) return;
      const latestArchive = teamChatsArchiveRef.current;
      if (shouldBlockEmptyDriveChatBackup(latestArchive)) return;
      const autoEnabled = latestArchive.autoBackupEvery24h !== false;
      const sched = evaluate24HourChatDriveBackupSchedule(
        latestArchive.lastGoogleDriveBackupAt,
        Date.now(),
        autoEnabled
      );
      if (!sched.isDue) return;
      const token = await getAccessToken();
      if (!token) return;
      try {
        const res = await uploadTeamChatsBackupToGoogleDrive(token, latestArchive);
        handleUpdateTeamChatsArchive((prev) => ({
          ...prev,
          exportedAt: res.syncedAt,
          lastGoogleDriveBackupAt: res.syncedAt,
        }));
      } catch {
        // Ignore transient network errors; will retry on next check
      }
    };

    runScheduled24hChatBackupIfNeeded();
    const intervalId = window.setInterval(runScheduled24hChatBackupIfNeeded, 5 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [
    driveUser,
    needsDriveAuth,
    teamChatsArchive.lastGoogleDriveBackupAt,
    teamChatsArchive.autoBackupEvery24h,
  ]);

  // Permanent tombstone-tracked deletion for Plan Suite / Media Library records (prevents 1.2s sync resurrection)
  const handleDeleteModuleRecords = useCallback(
    (
      recordIds: string[],
      driveFileIdsToTrash?: string[],
      opts?: { skipTombstone?: boolean }
    ) => {
      const cleanIds = recordIds.map((id) => String(id || '').trim()).filter(Boolean);
      if (cleanIds.length === 0) return;
      if (!opts?.skipTombstone) {
        const nextDeleted = mergeDeletedIdLists(deletedModuleRecordIdsRef.current, cleanIds);
        deletedModuleRecordIdsRef.current = nextDeleted;
        setDeletedModuleRecordIds(nextDeleted);
      }
      const idSet = new Set(cleanIds);
      setModuleRecords((prev) => prev.filter((r) => !idSet.has(String(r.id))));

      if (driveFileIdsToTrash && driveFileIdsToTrash.length > 0) {
        const nextTrash = mergeDeletedIdLists(
          pendingDriveTrashIdsRef.current,
          driveFileIdsToTrash
        );
        pendingDriveTrashIdsRef.current = nextTrash;
        setPendingDriveTrashIds(nextTrash);
      }
    },
    []
  );

  const handleQueueDriveTrash = useCallback((driveFileIds: string[]) => {
    const clean = driveFileIds.map((id) => String(id || '').trim()).filter(Boolean);
    if (clean.length === 0) return;
    const next = mergeDeletedIdLists(pendingDriveTrashIdsRef.current, clean);
    pendingDriveTrashIdsRef.current = next;
    setPendingDriveTrashIds(next);
  }, []);

  const handleClearQueuedDriveTrash = useCallback((driveFileIds: string[]) => {
    const removeSet = new Set(driveFileIds.map((id) => String(id || '').trim()).filter(Boolean));
    if (removeSet.size === 0) return;
    const next = pendingDriveTrashIdsRef.current.filter((id) => !removeSet.has(id));
    pendingDriveTrashIdsRef.current = next;
    setPendingDriveTrashIds(next);
  }, []);

  // Total pending local Media Library files across ALL projects (for 12-hour automatic backup)
  const totalPendingMediaAllProjects = useMemo(() => {
    let count = 0;
    for (const proj of projects) {
      const projAssets = parseMediaAssetsFromModuleRecords(moduleRecords, proj.id);
      for (const a of projAssets) {
        if (isAssetPendingDrivePush(a)) count += 1;
      }
    }
    return count;
  }, [projects, moduleRecords]);

  const projectsRef = useRef(projects);
  projectsRef.current = projects;
  const accessKeysRef = useRef(accessKeys);
  accessKeysRef.current = accessKeys;
  const createdTeamUsersRef = useRef(createdTeamUsers);
  createdTeamUsersRef.current = createdTeamUsers;
  const moduleRecordsRef = useRef(moduleRecords);
  moduleRecordsRef.current = moduleRecords;
  const mediaAutoBackupRunningRef = useRef(false);

  const syncReconciledKeysAndUsers = useCallback(
    (nextProjects: Project[], nextDeletedIds: string[] = deletedProjectIdsRef.current) => {
      const reconciled = reconcileAccessKeysAndUsersWithRealProjects(
        accessKeysRef.current,
        createdTeamUsersRef.current,
        nextProjects,
        nextDeletedIds
      );
      if (reconciled.keysChanged) {
        accessKeysRef.current = reconciled.accessKeys;
        setAccessKeys(reconciled.accessKeys);
        try {
          localStorage.setItem(
            'filmstudio_master_access_keys_v1',
            JSON.stringify(reconciled.accessKeys)
          );
        } catch {
          // Ignore storage errors
        }
        fetch('/api/team-keys', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ keys: reconciled.accessKeys }),
        }).catch(() => {});
      }
      if (reconciled.usersChanged) {
        createdTeamUsersRef.current = reconciled.users;
        setCreatedTeamUsers(reconciled.users);
        try {
          localStorage.setItem(
            'filmstudio_created_team_users_v1',
            JSON.stringify(reconciled.users)
          );
        } catch {
          // Ignore storage errors
        }
        fetch('/api/team-users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ users: reconciled.users }),
        }).catch(() => {});
      }
    },
    []
  );

  const handleToggleMediaAutoBackup = useCallback(
    (enabled: boolean) => {
      setMediaAutoBackupState((prev) => ({
        ...prev,
        enabled,
        lastError: enabled ? undefined : prev.lastError,
      }));
      showToast(
        enabled
          ? 'Automatic 12-hour Google Drive Media Library backup enabled.'
          : 'Automatic 12-hour Google Drive Media Library backup paused.',
        'success'
      );
    },
    []
  );

  const handleMarkMediaBackupCompleted = useCallback(
    (summary: { uploadedCount: number; trashedCount: number; missingLocalCount?: number }) => {
      setMediaAutoBackupState((prev) => ({
        ...prev,
        lastBackupAtMs: Date.now(),
        lastStatus: 'success',
        lastUploadedCount: summary.uploadedCount,
        lastTrashedCount: summary.trashedCount,
        lastMissingLocalCount: summary.missingLocalCount ?? 0,
        lastError: undefined,
      }));
    },
    []
  );

  const runMediaLibraryAutoPushAllProjects = useCallback(
    async (opts?: { manual?: boolean }): Promise<{ ok: boolean; message: string }> => {
      if (mediaAutoBackupRunningRef.current) {
        return {
          ok: false,
          message: 'Media Library Google Drive push is already running.',
        };
      }
      const manual = Boolean(opts?.manual);

      const currentProjects = projectsRef.current;
      const currentRecords = moduleRecordsRef.current;
      const pendingItems: Array<{ project: Project; asset: ReturnType<typeof parseMediaAssetsFromModuleRecords>[number] }> = [];

      for (const proj of currentProjects) {
        const projAssets = parseMediaAssetsFromModuleRecords(currentRecords, proj.id);
        for (const asset of projAssets) {
          if (isAssetPendingDrivePush(asset)) {
            pendingItems.push({ project: proj, asset });
          }
        }
      }

      const queuedTrash = [...pendingDriveTrashIdsRef.current];
      if (pendingItems.length === 0 && queuedTrash.length === 0) {
        const upToDateMsg =
          'All Media Library files across your projects are already backed up to Google Drive.';
        if (manual) {
          showToast(upToDateMsg, 'success');
        }
        return { ok: true, message: upToDateMsg };
      }

      const token = await getAccessToken();
      if (!token) {
        setMediaAutoBackupState((prev) => ({
          ...prev,
          lastStatus: 'waiting-drive',
          lastError: undefined,
        }));
        const authMsg =
          'Sign in or re-authorize Google Drive in Settings to push pending Media Library files.';
        if (manual) {
          showToast(authMsg, 'warn');
        }
        return { ok: false, message: authMsg };
      }

      mediaAutoBackupRunningRef.current = true;
      setMediaAutoBackupState((prev) => ({
        ...prev,
        lastStatus: 'running',
        lastError: undefined,
      }));

      let uploadedCount = 0;
      let trashedCount = 0;
      let missingLocalCount = 0;
      let lastError: string | undefined;

      try {
        // 1. Process any queued Google Drive deletions first
        const clearedTrashIds: string[] = [];
        for (const driveId of queuedTrash) {
          const ok = await trashDriveMediaItem(token, driveId).catch(() => false);
          if (ok) {
            clearedTrashIds.push(driveId);
            trashedCount += 1;
          }
        }
        if (clearedTrashIds.length > 0) {
          handleClearQueuedDriveTrash(clearedTrashIds);
        }

        // 2. Push pending local files across all projects (saving each file immediately)
        const folderCache = new Map<string, string>();
        for (const { project: proj, asset } of pendingItems) {
          let blob: Blob | null = null;
          let mimeType = asset.mimeType || 'application/octet-stream';

          if (asset.localVaultKey) {
            const entry = await getLocalMediaBlob(asset.localVaultKey).catch(() => null);
            if (entry?.blob) {
              blob = entry.blob;
              mimeType = asset.mimeType || entry.mimeType || mimeType;
            }
          }
          if (!blob && asset.url && asset.url.startsWith('data:')) {
            try {
              const res = await fetch(asset.url);
              blob = await res.blob();
              if (blob.type) mimeType = blob.type;
            } catch {
              blob = null;
            }
          }
          if (!blob) {
            missingLocalCount += 1;
            continue;
          }

          const uploadFileName = ensureFileNameWithExtension(
            asset.fileName || asset.title,
            mimeType
          );

          try {
            const uploaded = await uploadFileToProjectMediaDrive(token, {
              projectName: proj.name,
              folderPath: resolveAssetFolderPath(asset),
              file: blob,
              fileName: uploadFileName,
              mimeType,
              folderCache,
              dedupByName: true,
            });
            const preservedThumb =
              asset.thumbnailUrl ||
              (asset.url && asset.url.startsWith('data:image/') ? asset.url : undefined);
            const updatedRecord = serializeMediaAssetToModuleRecord(
              {
                ...asset,
                fileName: uploaded.name || uploadFileName,
                mimeType: uploaded.mimeType || mimeType,
                fileSizeBytes: uploaded.size || blob.size || asset.fileSizeBytes,
                thumbnailUrl: preservedThumb,
                storageProvider: 'google-drive',
                driveFileId: uploaded.driveFileId,
                driveFolderId: uploaded.driveFolderId,
                driveWebViewLink: uploaded.webViewLink,
                url: uploaded.webViewLink || asset.url,
                updatedAt: new Date().toLocaleDateString(),
                updatedAtIso: new Date().toISOString(),
                lastEditedBy: 'Auto-Backup (12h)',
              },
              'Auto-Backup (12h)'
            );
            setModuleRecords((prev) => {
              const idx = prev.findIndex((r) => r.id === updatedRecord.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = updatedRecord;
                return next;
              }
              return [updatedRecord, ...prev];
            });
            if (asset.localVaultKey) {
              void deleteServerMediaVaultBlob(asset.localVaultKey);
            }
            uploadedCount += 1;
          } catch (err) {
            lastError =
              err instanceof Error ? err.message : 'Google Drive auto-push failed';
            if (lastError.toLowerCase().includes('session expired')) {
              break;
            }
          }
        }

        const nextStatus =
          lastError && lastError.toLowerCase().includes('session expired')
            ? 'waiting-drive'
            : lastError && uploadedCount === 0 && trashedCount === 0
            ? 'error'
            : 'success';

        setMediaAutoBackupState((prev) => ({
          ...prev,
          lastBackupAtMs: nextStatus === 'success' ? Date.now() : prev.lastBackupAtMs,
          lastStatus: nextStatus,
          lastUploadedCount: uploadedCount,
          lastTrashedCount: trashedCount,
          lastMissingLocalCount: missingLocalCount,
          lastError,
        }));

        if (uploadedCount > 0 || trashedCount > 0) {
          logAuditEvent(
            'Media Library 12h Auto-Backup',
            `Pushed ${uploadedCount} file(s) and trashed ${trashedCount} item(s) on Google Drive`,
            'workspace'
          );
        }

        let summaryMsg =
          'All Media Library files across your projects are already backed up to Google Drive.';
        let ok = true;

        if (uploadedCount > 0 || trashedCount > 0) {
          summaryMsg = `Backed up ${uploadedCount} Media Library file(s) to Google Drive${
            trashedCount > 0 ? ` and trashed ${trashedCount} deleted item(s)` : ''
          }.`;
          if (manual) showToast(summaryMsg, 'success');
        } else if (missingLocalCount > 0) {
          summaryMsg = `${missingLocalCount} pending file(s) were uploaded on another device/browser and have no local cache here.`;
          ok = false;
          if (manual) showToast(summaryMsg, 'warn');
        } else if (lastError) {
          summaryMsg = lastError;
          ok = false;
          if (manual) showToast(lastError, 'error');
        }

        return { ok, message: summaryMsg };
      } finally {
        mediaAutoBackupRunningRef.current = false;
      }
    },
    [handleClearQueuedDriveTrash]
  );

  // Automatic 12-Hour Media Library Google Drive Backup Scheduler (app-level across all projects)
  useEffect(() => {
    const checkAndRun12hMediaBackup = async () => {
      const state = mediaAutoBackupStateRef.current;
      const sched = evaluate12HourMediaAutoBackupSchedule(
        state,
        totalPendingMediaAllProjects,
        pendingDriveTrashIdsRef.current.length
      );
      if (!sched.isDue) return;
      await runMediaLibraryAutoPushAllProjects({ manual: false });
    };

    void checkAndRun12hMediaBackup();
    const intervalId = window.setInterval(
      () => void checkAndRun12hMediaBackup(),
      15 * 60 * 1000
    );
    return () => window.clearInterval(intervalId);
  }, [
    driveUser,
    mediaAutoBackupState.enabled,
    mediaAutoBackupState.lastBackupAtMs,
    totalPendingMediaAllProjects,
    pendingDriveTrashIds.length,
    runMediaLibraryAutoPushAllProjects,
  ]);

  const isApplyingRemoteSnapshotRef = useRef(false);
  const isFullCleanupInFlightRef = useRef(false);
  const isExplicitRestoreInFlightRef = useRef(false);
  const lastExplicitRestoreAtRef = useRef<number>(0);
  const lastAppliedWorkspaceRestoredAtRef = useRef<number>(0);
  const hasHydratedFromServerRef = useRef(false);
  const lastRemoteSyncSignatureRef = useRef<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(
        'filmstudio_team_groups_v1',
        JSON.stringify(teamGroups)
      );
    } catch {
      // Ignore storage errors
    }
  }, [teamGroups]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'filmstudio_permission_presets_v1',
        JSON.stringify(permissionPresets)
      );
    } catch {
      // Ignore storage errors
    }
  }, [permissionPresets]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'filmstudio_master_access_keys_v1',
        JSON.stringify(accessKeys)
      );
    } catch {
      // Ignore storage errors
    }
  }, [accessKeys]);

  // Live cross-device Master Team Access Keys sync (polls every 2s + refreshes on focus/resume/modal open)
  const syncAccessKeysFromServer = useCallback(() => {
    fetch('/api/team-keys', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return null;
        return res.json();
      })
      .then((data) => {
        if (!data || !Array.isArray(data.keys)) return;
        const serverDeleted: string[] = Array.isArray(data.deletedKeyCodes)
          ? data.deletedKeyCodes
              .map((c: any) => String(c || '').trim().toUpperCase())
              .filter(Boolean)
          : [];
        if (serverDeleted.length > 0) {
          setDeletedKeyCodes((prev) => {
            const combined = Array.from(new Set([...prev, ...serverDeleted]));
            return combined.length === prev.length ? prev : combined;
          });
        }

        let keysToPush: MasterAccessKeyRecord[] = [];
        setAccessKeys((prev) => {
          const mergedRes = mergeSyncedMasterAccessKeys({
            localKeys: prev,
            serverKeys: data.keys as MasterAccessKeyRecord[],
            localDeletedCodes: deletedKeyCodesRef.current,
            serverDeletedCodes: serverDeleted,
          });
          keysToPush = mergedRes.missingOnServer;
          const nextKeys =
            mergedRes.keys.length > 0 ? mergedRes.keys : prev.length > 0 ? [] : prev;
          return JSON.stringify(prev) === JSON.stringify(nextKeys) ? prev : nextKeys;
        });

        if (keysToPush.length > 0) {
          fetch('/api/team-keys', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keys: keysToPush }),
          }).catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    syncAccessKeysFromServer();
    const timer = setInterval(syncAccessKeysFromServer, 2000);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncAccessKeysFromServer();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [syncAccessKeysFromServer]);

  // Immediately refresh Access Keys whenever Admin / Settings / Drive modal opens
  useEffect(() => {
    if (driveModalOpen || activeView === 'settings') {
      syncAccessKeysFromServer();
    }
  }, [driveModalOpen, activeView, syncAccessKeysFromServer]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'filmstudio_created_team_users_v1',
        JSON.stringify(createdTeamUsers)
      );
    } catch {
      // Ignore storage errors
    }
  }, [createdTeamUsers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'filmstudio_deleted_user_ids_v1',
        JSON.stringify(deletedUserIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [deletedUserIds]);

  // 10-Hour Maximum Active Session Heartbeat & Guest Expiry Lock: automatically log out when expired
  useEffect(() => {
    if (!activeTeamSession) return;
    const checkExpiry = () => {
      if (isGuestUserExpired(activeTeamSession)) {
        setActiveTeamSession(null);
        setShowLoginScreen(true);
        try {
          localStorage.removeItem('filmstudio_active_team_session_v1');
        } catch {}
        showToast(
          'Your Guest User access has reached its expiry date and is now locked.',
          'error'
        );
        return;
      }
      if (isSessionExpired(activeTeamSession, MAX_TEAM_SESSION_DURATION_MS)) {
        setActiveTeamSession(null);
        setShowLoginScreen(true);
        try {
          localStorage.removeItem('filmstudio_active_team_session_v1');
        } catch {
          // Ignore storage errors
        }
        showToast(
          'Your active session timed out after 10 hours. Please log in again.',
          'warn'
        );
      }
    };
    checkExpiry();
    const interval = setInterval(checkExpiry, 15000); // Check every 15 seconds
    return () => clearInterval(interval);
  }, [activeTeamSession]);

  useEffect(() => {
    let isMounted = true;
    const syncTeamUsersFromServer = () => {
      fetch('/api/team-users', { cache: 'no-store' })
        .then(async (res) => {
          if (!res.ok) return null;
          const ct = res.headers.get('content-type') || '';
          if (!ct.includes('application/json')) return null;
          return res.json();
        })
        .then((data) => {
          if (!isMounted || !data) return;
          const serverDeleted: string[] = Array.isArray(data.deletedUserIds)
            ? data.deletedUserIds
                .map((d: any) => String(d).trim().toUpperCase())
                .filter((id: string) => Boolean(id) && !activeFirestoreUserIdsRef.current.has(id))
            : [];
          if (serverDeleted.length > 0) {
            setDeletedUserIds((prev) => {
              const combined = Array.from(new Set([...prev, ...serverDeleted]));
              return combined.length === prev.length ? prev : combined;
            });
          }

          if (Array.isArray(data.users)) {
            const isMasterNow = activeTeamSession
              ? activeTeamSession.userId === 'MASTER-01' ||
                isMasterAdminEmail(activeTeamSession.email)
              : driveUser
              ? isMasterAdminEmail(driveUser.email)
              : false;

            const serverDeletedSet = new Set(serverDeleted);
            const activeServerIds = new Set<string>(
              data.users
                .map((u: any) => String(u?.userId || '').trim().toUpperCase())
                .filter((id: string) => Boolean(id) && !serverDeletedSet.has(id))
            );

            // On non-Master / logged-out devices, an active user returned by the server
            // revives any stale local deletedUserIds entry (e.g. an ID deleted earlier and recreated).
            if (!isMasterNow && activeServerIds.size > 0) {
              setDeletedUserIds((prev) => {
                const filtered = prev.filter((id) => !activeServerIds.has(id));
                if (filtered.length !== prev.length) {
                  deletedUserIdsRef.current = filtered;
                  return filtered;
                }
                return prev;
              });
            }

            setCreatedTeamUsers((prev) => {
              const allDeleted = Array.from(new Set([...deletedUserIds, ...serverDeleted])).filter(
                (id) =>
                  !activeFirestoreUserIdsRef.current.has(id) &&
                  (isMasterNow || !activeServerIds.has(id))
              );
              const {
                users: merged,
                missingOnServer,
                healedForServer,
              } = mergeSyncedTeamUsers(prev, data.users, allDeleted, {
                isMasterAdmin: isMasterNow,
              });

              if (missingOnServer.length > 0) {
                fetch('/api/team-users', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ users: missingOnServer }),
                }).catch(() => {});
              }

              if (healedForServer && healedForServer.length > 0) {
                fetch('/api/team-users', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ users: healedForServer, healAuthOnly: true }),
                }).catch(() => {});
              }

              return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
            });
          }
        })
        .catch(() => {
          // Ignore offline/local static preview errors
        });
    };

    syncTeamUsersFromServer();
    const timer = setInterval(syncTeamUsersFromServer, 2000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [deletedUserIds, activeTeamSession, driveUser]);

  // Auto-heal server passwordHash/tempPassword whenever a user opens an emailed ?uToken= login link
  useEffect(() => {
    const imported = initialLoginLinkParams?.importedUser;
    if (!imported || !imported.userId) return;
    if (!imported.passwordHash && !imported.tempPassword) return;
    fetch('/api/team-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: imported, healAuthOnly: true }),
    }).catch(() => {});
  }, [initialLoginLinkParams]);

  // Live cross-device sync for custom 5-stage permission roles (/api/permission-presets)
  useEffect(() => {
    let isMounted = true;
    const syncPermissionPresetsFromServer = () => {
      fetch('/api/permission-presets', { cache: 'no-store' })
        .then(async (res) => {
          if (!res.ok) return null;
          const ct = res.headers.get('content-type') || '';
          if (!ct.includes('application/json')) return null;
          return res.json();
        })
        .then((data) => {
          if (!isMounted || !data) return;
          const serverDeleted: string[] = Array.isArray(data.deletedPresetIds)
            ? data.deletedPresetIds.map((d: unknown) => String(d || '').trim()).filter(Boolean)
            : [];
          if (serverDeleted.length > 0) {
            setDeletedPresetIds((prev) => {
              const combined = Array.from(new Set([...prev, ...serverDeleted]));
              return combined.length === prev.length ? prev : combined;
            });
          }

          if (Array.isArray(data.presets)) {
            const serverPresets = data.presets as CustomPermissionPreset[];
            setPermissionPresets((prev) => {
              const allDeleted = Array.from(new Set([...deletedPresetIds, ...serverDeleted]));
              const merged = mergePermissionPresets(prev, serverPresets, allDeleted);

              // Bidirectional push: if this client has custom presets not yet stored on server, push them
              const serverById = new Map(
                serverPresets.map((p) => [p.id, p])
              );
              const customToPush = merged.filter((p) => {
                if (p.isSystemDefault) return false;
                if (allDeleted.includes(p.id)) return false;
                const onServer = serverById.get(p.id);
                if (!onServer) return true;
                return (p.updatedAtIso || '') > (onServer.updatedAtIso || '');
              });
              if (customToPush.length > 0) {
                fetch('/api/permission-presets', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ presets: customToPush }),
                }).catch(() => {});
              }

              return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
            });
          }
        })
        .catch(() => {
          // Ignore offline/local static preview errors
        });
    };

    syncPermissionPresetsFromServer();
    const timer = setInterval(syncPermissionPresetsFromServer, 2000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [deletedPresetIds]);

  const isInitialSessionMountRef = useRef(true);
  useEffect(() => {
    if (isInitialSessionMountRef.current) {
      isInitialSessionMountRef.current = false;
      return;
    }
    try {
      if (activeTeamSession) {
        localStorage.setItem(
          'filmstudio_active_team_session_v1',
          JSON.stringify(activeTeamSession)
        );
      } else {
        localStorage.removeItem('filmstudio_active_team_session_v1');
      }
    } catch {
      // Ignore storage errors
    }
  }, [activeTeamSession]);

  // Keep active session in immediate sync whenever createdTeamUsers are modified
  useEffect(() => {
    if (!activeTeamSession) return;
    const isMaster =
      activeTeamSession.userId === 'MASTER-01' ||
      isMasterAdminEmail(activeTeamSession.email);
    if (isMaster) return;

    const matched = createdTeamUsers.find(
      (u) => String(u?.userId || '').toUpperCase() === String(activeTeamSession.userId || '').toUpperCase()
    );

    // If account was deleted by the Master Admin, invalidate session immediately
    if (!matched) {
      if (deletedUserIds.includes(activeTeamSession.userId.trim().toUpperCase())) {
        setActiveTeamSession(null);
        setShowLoginScreen(true);
        try {
          localStorage.removeItem('filmstudio_active_team_session_v1');
        } catch {
          // Ignore storage error
        }
        showToast('Your account was removed by the Master Admin.', 'error');
      }
      return;
    }

    // If account was suspended/blocked by the Master Admin, invalidate session immediately
    if (matched.status === 'suspended') {
      setActiveTeamSession(null);
      setShowLoginScreen(true);
      try {
        localStorage.removeItem('filmstudio_active_team_session_v1');
      } catch {
        // Ignore storage error
      }
      showToast(`Account "${matched.userId}" is suspended by the Master Admin.`, 'error');
      return;
    }

    // If Guest account has expired, invalidate session immediately
    if (isGuestUserExpired(matched)) {
      setActiveTeamSession(null);
      setShowLoginScreen(true);
      try {
        localStorage.removeItem('filmstudio_active_team_session_v1');
      } catch {}
      showToast(`Guest Account "${matched.userId}" has expired and is now locked.`, 'error');
      return;
    }

    const isGuestUser = isGuestAccountOrSession(matched);
    const liveMatchedPreset = !isGuestUser && matched.permissionPresetId
      ? permissionPresets.find((p) => p.id === matched.permissionPresetId)
      : undefined;
    const latestSnapshot = isGuestUser
      ? undefined
      : liveMatchedPreset &&
        (!matched.assignedPresetSnapshot ||
          (liveMatchedPreset.updatedAtIso || '') >=
            (matched.assignedPresetSnapshot.updatedAtIso || ''))
      ? buildAssignedPresetSnapshot(liveMatchedPreset)
      : matched.assignedPresetSnapshot;

    const effectiveMatchedPerm: TeamPermissionLevel = isGuestUser
      ? 'view'
      : latestSnapshot?.baseLevel || matched.permission;
    const effectivePresetId = isGuestUser
      ? 'perm-guest-investor'
      : matched.permissionPresetId;
    const effectivePresetName = isGuestUser
      ? 'Guest / Client / Investor'
      : latestSnapshot?.name || matched.permissionPresetName;

    const projectsChanged =
      JSON.stringify(matched.allowedProjectIds || []) !==
      JSON.stringify(activeTeamSession.allowedProjectIds || []);
    const snapshotChanged =
      JSON.stringify(latestSnapshot || null) !==
      JSON.stringify(activeTeamSession.assignedPresetSnapshot || null);

    if (
      matched &&
      (effectiveMatchedPerm !== activeTeamSession.permission ||
        effectivePresetId !== activeTeamSession.permissionPresetId ||
        effectivePresetName !== activeTeamSession.permissionPresetName ||
        snapshotChanged ||
        projectsChanged ||
        matched.groupId !== activeTeamSession.groupId ||
        matched.groupName !== activeTeamSession.groupName ||
        matched.role !== activeTeamSession.role ||
        matched.displayName !== activeTeamSession.displayName ||
        matched.accessKey !== activeTeamSession.accessKey ||
        matched.accountType !== activeTeamSession.accountType ||
        matched.expiresAtIso !== activeTeamSession.expiresAtIso)
    ) {
      setActiveTeamSession((prev) =>
        prev
          ? {
              ...prev,
              displayName: matched.displayName,
              role: matched.role,
              permission: effectiveMatchedPerm,
              groupId: isGuestUser ? undefined : matched.groupId,
              groupName: isGuestUser ? undefined : matched.groupName,
              permissionPresetId: effectivePresetId,
              permissionPresetName: effectivePresetName,
              assignedPresetSnapshot: latestSnapshot,
              accountType: matched.accountType,
              expiresAtIso: matched.expiresAtIso,
              accessKey: matched.accessKey,
              allowedProjectIds: matched.allowedProjectIds,
            }
          : null
      );
    }
  }, [createdTeamUsers, permissionPresets, activeTeamSession?.userId]);

  // Compute Effective Profile Info & RBAC Permission Level from Google Login OR Team User Session
  const profileUserInfo = useMemo(() => {
    if (activeTeamSession) {
      const isMasterSession =
        activeTeamSession.userId === 'MASTER-01' ||
        isMasterAdminEmail(activeTeamSession.email);
      const liveAccount = createdTeamUsers.find(
        (u) => String(u?.userId || '').toUpperCase() === String(activeTeamSession.userId || '').toUpperCase()
      );
      const perm = isMasterSession
        ? 'full'
        : liveAccount?.permission || activeTeamSession.permission || 'edit';
      const name =
        liveAccount?.displayName ||
        activeTeamSession.displayName ||
        (liveAccount as { name?: string } | undefined)?.name ||
        (activeTeamSession as { name?: string }).name ||
        activeTeamSession.userId ||
        'Team User';
      return {
        name,
        email: liveAccount?.email || activeTeamSession.email || '',
        userId: activeTeamSession.userId,
        role: isMasterSession
          ? 'Master Admin'
          : liveAccount?.role || activeTeamSession.role || 'Team Member',
        permission: perm as TeamPermissionLevel,
        accessKey: liveAccount?.accessKey || activeTeamSession.accessKey || 'FS-TEAM-2026',
        initials: getInitials(name),
        isMasterAdmin: isMasterSession,
        source: 'team-login' as const,
      };
    }
    if (driveUser) {
      const isMaster = isMasterAdminEmail(driveUser.email);
      const matchedTeamUser = resolveGoogleUserMatchedTeamAccount(
        driveUser,
        createdTeamUsers
      );
      const name =
        teamMemberRecord?.displayName ||
        matchedTeamUser?.displayName ||
        driveUser.displayName ||
        (driveUser.email ? driveUser.email.split('@')[0] : 'Studio User');
      const role = isMaster
        ? 'Master Admin'
        : teamMemberRecord?.role || matchedTeamUser?.role || 'Producer';
      const permission: TeamPermissionLevel = isMaster
        ? 'full'
        : matchedTeamUser?.permission || 'edit';
      return {
        name,
        email: driveUser.email || MASTER_ADMIN_EMAIL,
        userId: isMaster ? 'MASTER-01' : matchedTeamUser?.userId || 'GOOGLE-USR',
        role,
        permission,
        accessKey: sharedWorkspaceDoc?.activeAccessKey || 'FS-TEAM-2026',
        initials: getInitials(name),
        isMasterAdmin: isMaster,
        source: 'google' as const,
      };
    }
    return {
      name: 'Dhinakaran',
      email: MASTER_ADMIN_EMAIL,
      userId: 'MASTER-01',
      role: 'Master Admin',
      permission: 'full' as TeamPermissionLevel,
      accessKey: sharedWorkspaceDoc?.activeAccessKey || 'FS-TEAM-2026',
      initials: 'D',
      isMasterAdmin: true,
      source: 'default-master' as const,
    };
  }, [activeTeamSession, createdTeamUsers, driveUser, teamMemberRecord, sharedWorkspaceDoc]);

  const isEffectiveMasterAdmin = profileUserInfo.isMasterAdmin;
  const liveTeamUserAccount = useMemo(
    () =>
      createdTeamUsers.find(
        (u) => String(u?.userId || '').toUpperCase() === String(profileUserInfo.userId || '').toUpperCase()
      ) || null,
    [createdTeamUsers, profileUserInfo.userId]
  );

  const isCurrentGuestUser = useMemo(() => {
    if (isEffectiveMasterAdmin) return false;
    if (isGuestAccountOrSession(activeTeamSession)) return true;
    return isGuestAccountOrSession(liveTeamUserAccount);
  }, [isEffectiveMasterAdmin, activeTeamSession, liveTeamUserAccount]);

  const effectiveAccess = useMemo(
    () =>
      resolveEffectiveUserAccess({
        isMasterAdmin: isEffectiveMasterAdmin,
        isGuest: isCurrentGuestUser,
        session: activeTeamSession,
        account: liveTeamUserAccount,
        presets: permissionPresets,
        fallbackPermission: isCurrentGuestUser ? 'view' : profileUserInfo.permission,
      }),
    [
      isEffectiveMasterAdmin,
      isCurrentGuestUser,
      activeTeamSession,
      liveTeamUserAccount,
      permissionPresets,
      profileUserInfo.permission,
    ]
  );

  const effectivePermission: TeamPermissionLevel = effectiveAccess.baseLevel;
  const getStageEffectivePermission = useCallback(
    (stageId: 'write' | 'breakdown' | 'visualize' | 'plan' | 'shoot'): TeamPermissionLevel => {
      if (effectiveAccess.isMasterAdmin) return 'full';
      if (effectiveAccess.canDeleteInStage(stageId)) return 'full';
      if (effectiveAccess.canEditStage(stageId)) {
        return 'edit';
      }
      return 'view';
    },
    [effectiveAccess]
  );

  const mapSubModuleTitleToMatrixId = useCallback(
    (title: string): StandardSubModuleId | 'media_library' | null => {
      switch (title) {
        case 'Screenplays':
          return 'write_screenplays';
        case 'Docs':
          return 'write_docs';
        case 'Script Breakdowns':
          return 'breakdown_script_breakdowns';
        case 'Stripboards':
          return 'breakdown_stripboards';
        case 'Reports':
          return 'breakdown_reports';
        case 'Sides':
          return 'breakdown_sides';
        case 'Elements':
          return 'breakdown_elements';
        case 'Shot Lists':
          return 'visualize_shot_lists';
        case 'Storyboards':
          return 'visualize_storyboards';
        case 'Lookbooks':
          return 'visualize_lookbooks';
        case 'Project Contacts':
          return 'plan_contacts';
        case 'Tasks':
          return 'plan_tasks';
        case 'Calendars':
          return 'plan_calendars';
        case 'Media Library':
          return 'media_library';
        case 'Call Sheets':
          return 'shoot_call_sheets';
        case 'Locations':
          return 'shoot_locations';
        case 'On-Set Log':
          return 'shoot_onset_log';
        case 'Daily Production Reports':
          return 'shoot_dpr';
        default:
          return null;
      }
    },
    []
  );

  const canViewSubModuleByTitle = useCallback(
    (title: string): boolean => {
      const id = mapSubModuleTitleToMatrixId(title);
      if (!id) return true;
      if (id === 'media_library') {
        return effectiveAccess.canMediaLibrary('view');
      }
      return effectiveAccess.canSubModule(id, 'view');
    },
    [effectiveAccess, mapSubModuleTitleToMatrixId]
  );

  const activeMatrixSubModule = useMemo<
    StandardSubModuleId | 'media_library' | 'chats' | null
  >(() => {
    if (activeView === 'screenplay-list' || activeView === 'screenplay-editor') {
      return 'write_screenplays';
    }
    if (activeView === 'chats') {
      return 'chats';
    }
    if (activeView === 'global-tasks') {
      return 'plan_tasks';
    }
    if (activeView === 'module-workspace') {
      return mapSubModuleTitleToMatrixId(activeSubModuleTitle);
    }
    return null;
  }, [activeView, activeSubModuleTitle, mapSubModuleTitleToMatrixId]);

  const isChatHidden = !effectiveAccess.canChatAccess();
  isChatHiddenRef.current = isChatHidden;

  const canExportOrCopy =
    canUserExportOrCopy(isEffectiveMasterAdmin, activeTeamSession) &&
    !isCurrentGuestUser &&
    effectiveAccess.capabilities.canExport;
  const canCopyClipboard =
    !isCurrentGuestUser &&
    effectiveAccess.canCopyClipboardForSubModule(activeMatrixSubModule);
  const canShareToChat =
    !isCurrentGuestUser &&
    !isChatHidden &&
    effectiveAccess.capabilities.canShareToChat;
  const canCreateProject =
    canUserCreateProject(isEffectiveMasterAdmin, activeTeamSession) &&
    effectiveAccess.capabilities.canCreate;
  const currentActorLabel = `${profileUserInfo.name} (${profileUserInfo.userId})`;

  // Total lockdown: if Team Chats is hidden for current role, eject immediately from 'chats' & clear toasts
  useEffect(() => {
    if (!isChatHidden) return;
    if (chatToasts.length > 0) {
      setChatToasts([]);
    }
    if (activeView === 'chats') {
      setActiveChatChannelId(null);
      setActiveView('home');
    }
  }, [isChatHidden, activeView, chatToasts.length]);

  // Live Role Update Guard: prevent blank white screen if a user's open view/tab becomes restricted after a role update
  useEffect(() => {
    if (isEffectiveMasterAdmin) return;

    if (
      (isCurrentGuestUser || effectiveAccess.activitiesScope === 'disabled') &&
      homeMobileTab === 'activities'
    ) {
      setHomeMobileTab('status');
    }

    if (activeView === 'settings' && settingsTab === 'admin') {
      setSettingsTab('profile');
      return;
    }

    if (
      activeView === 'global-tasks' &&
      effectiveAccess.activitiesScope === 'disabled' &&
      !effectiveAccess.canAccessStage('plan')
    ) {
      setActiveView('home');
      showToast('Your role permissions were updated. Redirected to allowed workspace.', 'warn');
      return;
    }

    if (activeView === 'detail' && activeModuleTab !== 'overview') {
      const stageId = activeModuleTab as 'write' | 'breakdown' | 'visualize' | 'plan' | 'shoot';
      if (!effectiveAccess.canAccessStage(stageId)) {
        setActiveModuleTab('overview');
      }
      return;
    }

    if (
      (activeView === 'screenplay-list' || activeView === 'screenplay-editor') &&
      !effectiveAccess.canSubModule('write_screenplays', 'view')
    ) {
      if (currentProjectId && effectiveAccess.canSubModule('write_docs', 'view')) {
        setActiveSubModuleTitle('Docs');
        setActiveView('module-workspace');
      } else if (currentProjectId) {
        setActiveModuleTab('overview');
        setActiveView('detail');
      } else {
        setActiveView('home');
      }
      showToast('Your role permissions were updated. Redirected to allowed workspace.', 'warn');
      return;
    }

    if (activeView === 'module-workspace') {
      const canCurrentSub = canViewSubModuleByTitle(activeSubModuleTitle);
      if (canCurrentSub) return;

      const visualizeTitles = ['Shot Lists', 'Storyboards', 'Lookbooks'] as const;

      // Try switching to another permitted sub-module within the same stage first
      if ((BREAKDOWN_SUBMODULE_TITLES as readonly string[]).includes(activeSubModuleTitle)) {
        const nextAllowed = (BREAKDOWN_SUBMODULE_TITLES as readonly string[]).find((t) =>
          canViewSubModuleByTitle(t)
        );
        if (nextAllowed) {
          setActiveSubModuleTitle(nextAllowed);
          return;
        }
      } else if ((visualizeTitles as readonly string[]).includes(activeSubModuleTitle)) {
        const nextAllowed = (visualizeTitles as readonly string[]).find((t) =>
          canViewSubModuleByTitle(t)
        );
        if (nextAllowed) {
          setActiveSubModuleTitle(nextAllowed);
          return;
        }
      } else if ((PLAN_SUBMODULE_TITLES as readonly string[]).includes(activeSubModuleTitle)) {
        const nextAllowed = (PLAN_SUBMODULE_TITLES as readonly string[]).find((t) =>
          canViewSubModuleByTitle(t)
        );
        if (nextAllowed) {
          setActiveSubModuleTitle(nextAllowed);
          return;
        }
      } else if ((SHOOT_SUBMODULE_TITLES as readonly string[]).includes(activeSubModuleTitle)) {
        const nextAllowed = (SHOOT_SUBMODULE_TITLES as readonly string[]).find((t) =>
          canViewSubModuleByTitle(t)
        );
        if (nextAllowed) {
          setActiveSubModuleTitle(nextAllowed);
          return;
        }
      }

      // Otherwise return to Project Overview or Home Dashboard
      if (currentProjectId) {
        setActiveModuleTab('overview');
        setActiveView('detail');
      } else {
        setActiveView('home');
      }
      showToast('Your role permissions were updated. Redirected to allowed workspace.', 'warn');
    }
  }, [
    isEffectiveMasterAdmin,
    isCurrentGuestUser,
    homeMobileTab,
    activeView,
    settingsTab,
    activeModuleTab,
    activeSubModuleTitle,
    currentProjectId,
    effectiveAccess,
    canViewSubModuleByTitle,
  ]);

  const animationEffectsEnabled = useMemo(
    () =>
      resolveAnimationEffectsPreference(
        profileUserInfo.userId,
        animationPrefsByUser,
        DEFAULT_ANIMATION_EFFECTS_ENABLED
      ),
    [profileUserInfo.userId, animationPrefsByUser]
  );

  useEffect(() => {
    document.body.classList.toggle(
      'fs-animations-enabled',
      animationEffectsEnabled
    );
    document.body.classList.toggle(
      'fs-animations-disabled',
      !animationEffectsEnabled
    );
  }, [animationEffectsEnabled]);

  const handleToggleAnimationEffects = () => {
    const next = !animationEffectsEnabled;
    setAnimationPrefsByUser((prev) => {
      const updated = updateAnimationEffectsPreference(
        profileUserInfo.userId,
        next,
        prev
      );
      try {
        localStorage.setItem(
          'filmstudio_animation_effects_v1',
          JSON.stringify(updated)
        );
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
    showToast(
      next
        ? 'Animation effects enabled'
        : 'Animation effects disabled (normal mode)',
      'success'
    );
  };

  const logAuditEvent = (
    action: string,
    details: string,
    category: AuditActionCategory = 'workspace',
    extra?: { projectId?: string; projectName?: string }
  ) => {
    const entry = createAuditLogEntry({
      actorUserId: profileUserInfo.userId,
      actorName: profileUserInfo.name,
      actorRole: isCurrentGuestUser ? 'Guest User' : profileUserInfo.role,
      action,
      category: category as any,
      target: details,
      projectId: extra?.projectId,
      projectName: extra?.projectName,
    });
    setAuditLogs((prev) => {
      const next = mergeAuditLogs([entry], prev);
      try {
        localStorage.setItem('filmstudio_audit_logs_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    fetch('/api/audit-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entry }),
    }).catch(() => {});
  };

  const handleClearAuditLogs = () => {
    if (!isEffectiveMasterAdmin) return;
    setAuditLogs([]);
    try {
      localStorage.setItem('filmstudio_audit_logs_v1', JSON.stringify([]));
    } catch {}
    fetch('/api/audit-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clear: true }),
    }).catch(() => {});
    showToast('Cleared activity & audit log history', 'warn');
  };

  const cleanupSummaryData = useMemo(
    () => ({
      projects,
      screenplaysByProject,
      tasks,
      moduleRecords,
      activityRecorders,
      teamChatsArchive,
      bin,
      auditLogsCount: auditLogs.length,
    }),
    [
      projects,
      screenplaysByProject,
      tasks,
      moduleRecords,
      activityRecorders,
      teamChatsArchive,
      bin,
      auditLogs.length,
    ]
  );

  const handleExecuteFullCleanup = async (
    target: FullCleanupTarget,
    options: {
      backupToGoogleDrive: boolean;
      chatCleanupMode?: ChatCleanupMode;
      onStepUpdate: (
        stepId: string,
        status: FullCleanupStepStatus,
        detail?: string
      ) => void;
    }
  ) => {
    const {
      backupToGoogleDrive: saveLocalRecoverySnapshot,
      chatCleanupMode = 'full-chats',
      onStepUpdate,
    } = options;
    const waitMs = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const affectsMediaVault =
      target === 'projects' || target === 'media' || target === 'all';
    const vaultBefore = affectsMediaVault
      ? await getLocalVaultSummary().catch(() => ({
          localFileCount: 0,
          localBytes: 0,
          serverFileCount: 0,
          serverBytes: 0,
          fileCount: 0,
          totalBytes: 0,
        }))
      : {
          localFileCount: 0,
          localBytes: 0,
          serverFileCount: 0,
          serverBytes: 0,
          fileCount: 0,
          totalBytes: 0,
        };

    const currentChatsSnapshot = teamChatsArchiveRef.current;
    const impactBefore = computeCleanupTargetImpactSummary(target, {
      projects,
      screenplaysByProject,
      tasks,
      moduleRecords,
      activityRecorders,
      teamChatsArchive: currentChatsSnapshot,
      bin,
      auditLogsCount: auditLogs.length,
      vaultFileCount: vaultBefore.fileCount,
      vaultTotalBytes: vaultBefore.totalBytes,
    });

    isFullCleanupInFlightRef.current = true;
    isApplyingRemoteSnapshotRef.current = true;
    try {
      // ── STEP 1: Local Pre-Cleanup Recovery Snapshot ONLY (Google Drive backup files are NEVER touched) ──
      if (saveLocalRecoverySnapshot) {
        onStepUpdate(
          'drive-backup',
          'running',
          `Saving local pre-cleanup recovery snapshot of ${impactBefore.badgeText} (Google Drive backups protected)…`
        );
        await waitMs(150);
        try {
          const preCleanupPayload: WorkspaceBackupPayload & {
            savedAt: string;
            cleanupTarget: FullCleanupTarget;
          } = {
            schemaVersion: '1.0',
            syncedAt: new Date().toISOString(),
            savedAt: new Date().toISOString(),
            cleanupTarget: target,
            studioName,
            defaultMargin,
            draftEdgeShadow,
            projects,
            screenplaysByProject,
            tasks,
            moduleRecords,
            deletedModuleRecordIds,
            pendingDriveTrashIds,
            teamChatsArchive: packageTeamChatBackupArchive(currentChatsSnapshot, teamGroups),
            activityRecorders,
            bin,
            cleanupTimestamps: cleanupTimestampsRef.current,
          };
          localStorage.setItem(
            'filmstudio_pre_cleanup_recovery_snapshot_v1',
            JSON.stringify(preCleanupPayload)
          );
          onStepUpdate(
            'drive-backup',
            'completed',
            'Saved local pre-cleanup recovery snapshot on this device (Google Drive backup files untouched & protected)'
          );
        } catch {
          onStepUpdate(
            'drive-backup',
            'completed',
            'Local storage full — skipped snapshot (Google Drive backup files untouched & protected)'
          );
        }
      } else {
        onStepUpdate(
          'drive-backup',
          'skipped',
          'Skipped local recovery snapshot (Google Drive backup files remain untouched & protected)'
        );
      }

      // ── STEP 2: Clearing Local Workspace, IndexedDB Vault & Browser Storage (App-Held Data Only) ──
      onStepUpdate(
        'local-state',
        'running',
        `Wiping app-held ${impactBefore.badgeText} from local state${
          affectsMediaVault ? ', IndexedDB Media Vault,' : ''
        } & browser caches…`
      );
      await waitMs(160);

      const nowMs = Date.now();
      const cleaned = applyWorkspaceFullCleanup(
        target,
        {
          projects,
          screenplaysByProject,
          tasks,
          moduleRecords,
          activityRecorders,
          teamChatsArchive: currentChatsSnapshot,
          bin,
          teamGroups,
          cleanupTimestamps: cleanupTimestampsRef.current,
        },
        nowMs,
        { chatCleanupMode }
      );

      cleanupTimestampsRef.current = cleaned.cleanupTimestamps;
      setCleanupTimestamps(cleaned.cleanupTimestamps);
      teamChatsArchiveRef.current = cleaned.teamChatsArchive;
      try {
        localStorage.setItem(
          CLEANUP_TIMESTAMPS_STORAGE_KEY,
          JSON.stringify(cleaned.cleanupTimestamps)
        );
      } catch {}

      let localVaultPurge = { clearedLocalFiles: 0, clearedLocalBytes: 0 };
      if (affectsMediaVault) {
        localVaultPurge = await clearAllLocalMediaVaultBlobs().catch(() => ({
          clearedLocalFiles: 0,
          clearedLocalBytes: 0,
        }));
        pendingDriveTrashIdsRef.current = [];
        setPendingDriveTrashIds([]);
        try {
          localStorage.removeItem('filmstudio_pending_drive_trash_ids_v1');
        } catch {}
      }

      let nextDeletedModuleRecordIds = deletedModuleRecordIdsRef.current;
      if (target === 'projects' || target === 'all') {
        setCurrentProjectId(null);
        setCurrentScriptId(null);
        nextDeletedModuleRecordIds = [];
        deletedModuleRecordIdsRef.current = [];
        setDeletedModuleRecordIds([]);
        try {
          localStorage.removeItem('filmstudio_deleted_module_record_ids_v1');
          localStorage.removeItem('filmstudio_screenplay_presence_v1');
          const keysToDelete: string[] = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('filmstudio_project_bundle_')) {
              keysToDelete.push(k);
            }
          }
          keysToDelete.forEach((k) => localStorage.removeItem(k));
        } catch {}
      }

      if (target === 'chats' || target === 'all') {
        try {
          localStorage.removeItem('filmstudio_chat_drafts_v1');
        } catch {}
      }

      if (target === 'audit-logs') {
        setAuditLogs([]);
        try {
          localStorage.setItem('filmstudio_audit_logs_v1', JSON.stringify([]));
        } catch {}
      }

      setProjects(cleaned.projects);
      setScreenplaysByProject(cleaned.screenplaysByProject);
      setTasks(cleaned.tasks);
      setModuleRecords(cleaned.moduleRecords);
      setActivityRecorders(cleaned.activityRecorders);
      setTeamChatsArchive(cleaned.teamChatsArchive);
      setBin(cleaned.bin);

      const affectsProjectsCleanup = target === 'projects' || target === 'all';
      const nextDeletedProjectIds = affectsProjectsCleanup
        ? []
        : deletedProjectIdsRef.current;
      if (affectsProjectsCleanup) {
        deletedProjectIdsRef.current = [];
        setDeletedProjectIds([]);
        try {
          localStorage.removeItem('filmstudio_deleted_project_ids_v1');
        } catch {}
      }

      const cleanedPayload: WorkspaceBackupPayload = {
        schemaVersion: '1.0',
        syncedAt: new Date(nowMs).toISOString(),
        studioName,
        defaultMargin,
        draftEdgeShadow,
        projects: cleaned.projects,
        screenplaysByProject: cleaned.screenplaysByProject,
        tasks: cleaned.tasks,
        moduleRecords: cleaned.moduleRecords,
        deletedProjectIds: nextDeletedProjectIds,
        deletedModuleRecordIds: nextDeletedModuleRecordIds,
        pendingDriveTrashIds: affectsMediaVault ? [] : pendingDriveTrashIdsRef.current,
        teamChatsArchive: cleaned.teamChatsArchive,
        activityRecorders: cleaned.activityRecorders,
        bin: cleaned.bin,
        cleanupTimestamps: cleaned.cleanupTimestamps,
      };

      lastRemoteSyncSignatureRef.current = JSON.stringify({
        p: cleaned.projects,
        s: cleaned.screenplaysByProject,
        t: cleaned.tasks,
        m: cleaned.moduleRecords,
        b: cleaned.bin,
        sn: studioName,
        dm: defaultMargin,
        de: draftEdgeShadow,
      });

      try {
        localStorage.setItem(
          'filmstudio_full_workspace_v1',
          JSON.stringify(cleanedPayload)
        );
        localStorage.setItem(
          TEAM_CHATS_STORAGE_KEY,
          JSON.stringify(cleaned.teamChatsArchive)
        );
      } catch {}

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('filmstudio_team_chats_live_channel_v1');
          bc.postMessage({
            type: 'cleanup',
            target,
            cleanupTimestamps: cleaned.cleanupTimestamps,
            teamChatsArchive: cleaned.teamChatsArchive,
          });
          bc.close();
        }
      } catch {}

      const localVaultDetail =
        affectsMediaVault && localVaultPurge.clearedLocalFiles > 0
          ? ` · Freed ${localVaultPurge.clearedLocalFiles} IndexedDB vault file(s) (${formatCleanupVaultBytes(
              localVaultPurge.clearedLocalBytes
            )})`
          : '';
      const chatModeDetail =
        target === 'chats' || target === 'all'
          ? chatCleanupMode === 'messages-only'
            ? ' (Messages & Drafts wiped; Custom Groups/DMs kept)'
            : ' (Messages, Drafts, Custom Groups & DMs wiped)'
          : '';
      onStepUpdate(
        'local-state',
        'completed',
        `Wiped local ${target.toUpperCase()} state (${impactBefore.badgeText})${chatModeDetail}${localVaultDetail} & locked against resurrection`
      );

      // ── STEP 3: Wiping Server Workspace Store & Staging Vault (/api/workspace/full-cleanup) ──
      onStepUpdate(
        'server-store',
        'running',
        `Purging app server store${
          affectsMediaVault ? ' & staging media vault' : ''
        } (/api/workspace/full-cleanup)…`
      );
      await waitMs(140);

      let serverVaultPurge = { deletedFiles: 0, freedBytes: 0 };
      let finalCleanedPayload = cleanedPayload;
      try {
        const res = await fetch('/api/workspace/full-cleanup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target,
            timestamp: nowMs,
            chatCleanupMode,
            workspace: cleanedPayload,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            workspace?: WorkspaceBackupPayload;
            cleanupTimestamps?: CleanupTimestamps;
            vaultPurge?: { deletedFiles?: number; freedBytes?: number };
          };
          if (data?.vaultPurge) {
            serverVaultPurge = {
              deletedFiles: Number(data.vaultPurge.deletedFiles || 0),
              freedBytes: Number(data.vaultPurge.freedBytes || 0),
            };
          }
          if (data?.cleanupTimestamps) {
            cleanupTimestampsRef.current = data.cleanupTimestamps;
            setCleanupTimestamps(data.cleanupTimestamps);
            try {
              localStorage.setItem(
                CLEANUP_TIMESTAMPS_STORAGE_KEY,
                JSON.stringify(data.cleanupTimestamps)
              );
            } catch {}
          }
          if (data?.workspace?.teamChatsArchive && (target === 'chats' || target === 'all')) {
            teamChatsArchiveRef.current = data.workspace.teamChatsArchive;
            setTeamChatsArchive(data.workspace.teamChatsArchive);
            finalCleanedPayload = {
              ...cleanedPayload,
              teamChatsArchive: data.workspace.teamChatsArchive,
              moduleRecords: data.workspace.moduleRecords || cleanedPayload.moduleRecords,
              cleanupTimestamps: data.cleanupTimestamps || cleanedPayload.cleanupTimestamps,
            };
            try {
              localStorage.setItem(
                TEAM_CHATS_STORAGE_KEY,
                JSON.stringify(data.workspace.teamChatsArchive)
              );
              localStorage.setItem(
                'filmstudio_full_workspace_v1',
                JSON.stringify(finalCleanedPayload)
              );
            } catch {}
          }
        }
      } catch {}

      const serverVaultDetail =
        affectsMediaVault && serverVaultPurge.deletedFiles > 0
          ? ` · Purged ${serverVaultPurge.deletedFiles} staging media file(s) (${formatCleanupVaultBytes(
              serverVaultPurge.freedBytes
            )})`
          : '';
      onStepUpdate(
        'server-store',
        'completed',
        `App server store wiped${serverVaultDetail} & stamped against stale polling (Google Drive backups untouched)`
      );

      // ── STEP 4: Purging Live App Sync Relay (Firebase Firestore) ──
      onStepUpdate(
        'cloud-relay',
        'running',
        'Purging live app sync relay & broadcasting anti-resurrection stamp…'
      );
      await waitMs(140);

      if (driveUser && sharedWorkspaceDoc) {
        const memberName =
          teamMemberRecord?.displayName ||
          driveUser.displayName ||
          'Master Admin';
        await pushWorkspaceChangesToTeam(
          driveUser,
          memberName,
          'Master Admin',
          finalCleanedPayload
        ).catch(() => {});
      }

      onStepUpdate(
        'cloud-relay',
        'completed',
        'Live sync relay purged & anti-resurrection epoch active (Google Drive backups untouched)'
      );

      // ── STEP 5: Recording Master Audit Log & Finalizing Clean State ──
      onStepUpdate(
        'audit-finalize',
        'running',
        target === 'audit-logs'
          ? 'Finalizing empty Admin Activity & Audit Log history…'
          : 'Recording Master Admin audit trail & finalizing clean workspace…'
      );
      await waitMs(120);

      if (target !== 'audit-logs') {
        const totalVaultFreed = Math.max(
          localVaultPurge.clearedLocalBytes,
          serverVaultPurge.freedBytes
        );
        logAuditEvent(
          `System Full Cleanup (${target.toUpperCase()})`,
          `Master Admin executed Full Cleanup on ${impactBefore.label}${chatModeDetail} — wiped app-held ${impactBefore.badgeText}${
            totalVaultFreed > 0
              ? ` · freed ${formatCleanupVaultBytes(totalVaultFreed)} vault storage`
              : ''
          } (Google Drive backups preserved)`,
          'workspace'
        );
      }

      onStepUpdate(
        'audit-finalize',
        'completed',
        target === 'audit-logs'
          ? 'Audit log store cleanly emptied — Full Cleanup 100% complete'
          : `Audit log recorded — ${target.toUpperCase()} Full Cleanup 100% complete (Google Drive backups untouched)`
      );

      showToast(
        `Full Cleanup (${target.toUpperCase()}) completed! Wiped app-held ${impactBefore.badgeText}. Google Drive backups untouched.`,
        'success'
      );
    } finally {
      setTimeout(() => {
        isFullCleanupInFlightRef.current = false;
        isApplyingRemoteSnapshotRef.current = false;
      }, 250);
    }
  };

  const handleSaveActivityRecorderItem = (item: ActivityRecorderItem) => {
    setActivityRecorders((prev) => mergeActivityRecorderLists(prev, [item]));
    setTasks((prev) => syncActivityRecorderToStudioTasks(item, prev));
    fetch('/api/workspace/activity-recorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item }),
    }).catch(() => {});

    logAuditEvent(
      item.status === 'completed'
        ? 'Completed Activity Recorder'
        : item.status === 'todo'
        ? 'Queued Task / Activity'
        : 'Updated Activity Recorder',
      `${item.userBadgeLabel} · ${item.projectName}: ${item.description.slice(0, 60)} (${
        item.status === 'completed'
          ? 'Completed'
          : item.status === 'todo'
          ? 'To Do'
          : 'In Progress'
      })`,
      'task',
      { projectId: item.projectId, projectName: item.projectName }
    );
  };

  const handleDeleteActivityRecorderItem = (id: string) => {
    if (!isEffectiveMasterAdmin) return;
    setTasks((prev) =>
      prev.filter(
        (t) =>
          t.linkedActivityId !== id &&
          `ACT-TASK-${t.id}` !== id &&
          `task-sync-${id}` !== t.id
      )
    );
    setActivityRecorders((prev) => {
      const next = prev.filter((a) => a.id !== id);
      fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspace: {
            schemaVersion: '1.0',
            syncedAt: new Date().toISOString(),
            studioName,
            defaultMargin,
            draftEdgeShadow,
            projects,
            screenplaysByProject,
            tasks,
            moduleRecords,
            activityRecorders: next,
            bin,
          },
        }),
      }).catch(() => {});
      return next;
    });
    showToast('Deleted task & activity record', 'warn');
  };

  const handleNavigateToTaskLinkedAsset = (asset: TaskLinkedAsset) => {
    const proj = projects.find((p) => p.id === asset.projectId);
    const projName = proj?.name || 'Production Project';
    if (asset.kind === 'screenplay') {
      const spList = screenplaysByProject[asset.projectId] || [];
      const matchedSp =
        spList.find((s) => String(s.id) === String(asset.targetId)) || spList[0];
      if (matchedSp) {
        navigateTo({
          view: 'screenplay-editor',
          projectId: asset.projectId,
          projectName: projName,
          scriptId: matchedSp.id,
          scriptTitle: matchedSp.name,
        });
      } else {
        navigateTo({
          view: 'screenplay-list',
          projectId: asset.projectId,
          projectName: projName,
        });
      }
    } else if (asset.kind === 'doc') {
      setActiveSubModuleTitle('Docs');
      navigateTo({
        view: 'module-workspace',
        projectId: asset.projectId,
        projectName: projName,
        subModuleTitle: 'Docs',
      });
    } else if (asset.kind === 'shotlist') {
      setActiveSubModuleTitle('Shot Lists');
      navigateTo({
        view: 'module-workspace',
        projectId: asset.projectId,
        projectName: projName,
        subModuleTitle: 'Shot Lists',
      });
    } else if (asset.kind === 'storyboard') {
      setActiveSubModuleTitle('Storyboards');
      navigateTo({
        view: 'module-workspace',
        projectId: asset.projectId,
        projectName: projName,
        subModuleTitle: 'Storyboards',
      });
    } else if (asset.kind === 'lookbook') {
      setActiveSubModuleTitle('Lookbooks');
      navigateTo({
        view: 'module-workspace',
        projectId: asset.projectId,
        projectName: projName,
        subModuleTitle: 'Lookbooks',
      });
    }
  };

  // Global keyboard copy/cut/print/save lock based on Guest Read-Only & 8 Granular Capabilities
  useEffect(() => {
    if (canCopyClipboard && canExportOrCopy && !isCurrentGuestUser) return;
    const handleRestrictedKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (!canCopyClipboard && (k === 'c' || k === 'x')) {
          e.preventDefault();
          e.stopPropagation();
          showToast(
            isCurrentGuestUser
              ? 'Guest Read-Only Mode: Copy & Cut are disabled.'
              : 'Copy to Clipboard is disabled for your current role.',
            'warn'
          );
          return;
        }
        if ((isCurrentGuestUser || !canExportOrCopy) && (k === 'p' || k === 's')) {
          e.preventDefault();
          e.stopPropagation();
          showToast(
            isCurrentGuestUser
              ? 'Guest Read-Only Mode: Print & Export are disabled.'
              : 'Print & Export are disabled for your current role.',
            'warn'
          );
        }
      }
    };
    window.addEventListener('keydown', handleRestrictedKeyDown, true);
    return () => window.removeEventListener('keydown', handleRestrictedKeyDown, true);
  }, [isCurrentGuestUser, canCopyClipboard, canExportOrCopy]);

  // Filter projects based on the logged-in user's assigned Team Access Key and live user access
  const visibleProjects = useMemo(
    () =>
      filterProjectsForUserSession(
        projects,
        activeTeamSession,
        isEffectiveMasterAdmin,
        accessKeys,
        createdTeamUsers
      ),
    [projects, activeTeamSession, isEffectiveMasterAdmin, accessKeys, createdTeamUsers]
  );

  // Toast notification
  const [toast, setToast] = useState<{
    msg: string;
    type: 'success' | 'error' | 'warn';
  } | null>(null);

  const showToast = (
    msg: string,
    type: 'success' | 'error' | 'warn' = 'success'
  ) => {
    setToast({ msg, type });
  };

  const handleToggleChatChime = () => {
    setChatChimeEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('filmstudio_chat_chime_enabled_v1', String(next));
      } catch {}
      showToast(
        next
          ? 'Teams notification chime enabled (soft chime on new messages)!'
          : 'Teams notification chime muted.',
        'success'
      );
      return next;
    });
  };

  const handleEnableDesktopAlerts = async () => {
    const granted = await requestDesktopNotificationPermission();
    if (granted) {
      showToast('Desktop & OS alerts enabled for new messages!', 'success');
      showDesktopNotification('Film Studio Notifications', {
        body: 'Desktop notifications are active for all production channels and mentions.',
      });
    } else {
      showToast('Desktop notifications were not granted by browser settings.', 'warn');
    }
  };

  // Live incoming message notification watcher across all channels
  useEffect(() => {
    if (isChatHidden) return;
    if (!teamChatsArchive?.messagesByChannel) return;

    // First load & initial server hydration: seed with existing message IDs so past history does not flood toast banners
    if (knownChatMessageIdsRef.current === null || !hasHydratedFromServerRef.current) {
      const initialSet = knownChatMessageIdsRef.current || new Set<string>();
      Object.values(teamChatsArchive.messagesByChannel).forEach((msgs) => {
        msgs.forEach((m) => initialSet.add(m.id));
      });
      knownChatMessageIdsRef.current = initialSet;
      prevTeamChatsArchiveRef.current = teamChatsArchive;
      return;
    }

    const currentKnown = knownChatMessageIdsRef.current;
    const prevArchive = prevTeamChatsArchiveRef.current;
    prevTeamChatsArchiveRef.current = teamChatsArchive;

    const newArrivals: { message: TeamChatMessage; channel: TeamChatChannel }[] = [];

    const visibleProjectIds = visibleProjects.map((p) => p.id);
    const accessibleChannels = getVisibleChatChannelsForUser(teamChatsArchive, {
      isMasterAdmin: isEffectiveMasterAdmin,
      userId: profileUserInfo.userId,
      isGuest: isCurrentGuestUser,
      visibleProjectIds,
      teamUsers: createdTeamUsers,
      permissionPresets,
    });
    const accessibleChannelIds = new Set(accessibleChannels.map((c) => c.id));

    Object.entries(teamChatsArchive.messagesByChannel).forEach(([chanId, msgs]) => {
      const channel = teamChatsArchive.channels.find((c) => c.id === chanId);
      if (!channel) return;
      const isChannelAccessible = accessibleChannelIds.has(chanId);

      msgs.forEach((m) => {
        if (!currentKnown.has(m.id)) {
          currentKnown.add(m.id);
          const shouldNotify = shouldNotifyUserForChatMessage(m, channel, {
            currentUserId: profileUserInfo.userId,
            currentActorLabel,
            currentActorRole: profileUserInfo.role,
            isCurrentMasterAdmin: isEffectiveMasterAdmin,
            isChannelAccessible,
            activeChannelId: activeChatChannelId,
            isChatViewActive: activeView === 'chats',
          });
          if (shouldNotify) {
            newArrivals.push({ message: m, channel });
          }
        }
      });
    });

    // Detect new emoji reactions on messages in accessible channels
    const reactionAlerts = detectNewTeamChatEmojiReactions(
      prevArchive,
      teamChatsArchive,
      currentActorLabel,
      profileUserInfo.userId
    ).filter((alert) => accessibleChannelIds.has(alert.channelId));

    const messageToasts = newArrivals.map(({ message, channel }) =>
      formatChatMessageNotification(message, channel, {
        currentUserId: profileUserInfo.userId,
        currentActorLabel,
        currentActorRole: profileUserInfo.role,
      })
    );

    const reactionToasts = reactionAlerts.map((alert) =>
      formatChatEmojiReactionNotification(alert)
    );

    const allNewToasts = [...reactionToasts, ...messageToasts];

    if (allNewToasts.length > 0) {
      // Play Teams audio chime once for batch
      if (chatChimeEnabled) {
        playTeamsNotificationSound({ volume: 0.28 });
      }

      // Show OS desktop notification for each new arrival or emoji reaction
      allNewToasts.forEach((notif) => {
        showDesktopNotification(
          `Film Studio · ${notif.senderName} (${notif.channelName})`,
          {
            body: notif.reactionEmoji
              ? `${notif.reactionEmoji} ${notif.textSnippet}`
              : notif.isMention
              ? `📢 Mentioned you: ${notif.textSnippet}`
              : notif.textSnippet,
            tag: `chat-${notif.id}`,
            onClick: () => {
              try {
                window.focus();
              } catch {
                // ignore focus restriction
              }
              handleOpenChatFromNotification(notif.channelId, notif.messageId);
            },
          }
        );
      });

      // Append up to 3 active floating banners
      setChatToasts((prev) => [...allNewToasts, ...prev].slice(0, 3));

      // Auto-dismiss after 6.5 seconds
      const timer = setTimeout(() => {
        const arrivalIds = new Set(allNewToasts.map((t) => t.id));
        setChatToasts((prev) => prev.filter((t) => !arrivalIds.has(t.id)));
      }, 6500);

      return () => clearTimeout(timer);
    }
  }, [
    teamChatsArchive,
    profileUserInfo.userId,
    profileUserInfo.role,
    currentActorLabel,
    isEffectiveMasterAdmin,
    isCurrentGuestUser,
    visibleProjects,
    activeChatChannelId,
    activeView,
    chatChimeEnabled,
    isChatHidden,
  ]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    document.body.classList.toggle('dark-theme', darkMode);
  }, [darkMode]);

  // Modals state
  const [createOpen, setCreateOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cType, setCType] = useState('Feature Film');
  const [cStatus, setCStatus] = useState<ProjectStatus>('Pre-Prod');
  const [cColor, setCColor] = useState('#091E42');
  const [cThumbnailUrl, setCThumbnailUrl] = useState<string>('');
  const [cThumbnailError, setCThumbnailError] = useState<string>('');
  const [cStorageBase, setCStorageBase] = useState('');
  const [cStorageLocation, setCStorageLocation] = useState('');
  const [cLocationError, setCLocationError] = useState(false);
  const [cPwdToggle, setCPwdToggle] = useState(false);
  const [cPwd, setCPwd] = useState('');
  const [cNameError, setCNameError] = useState(false);

  // Master-Only Project Thumbnail Edit Modal State
  const [thumbnailModalProject, setThumbnailModalProject] = useState<Project | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>('');
  const [thumbnailError, setThumbnailError] = useState<string>('');
  const [isProcessingThumbnail, setIsProcessingThumbnail] = useState(false);

  // System Folder Handles & State for Project Storage
  const projectDirHandlesRef = useRef<Record<string, any>>({});
  const pendingDirHandleRef = useRef<any>(null);
  const [connectedFolderIds, setConnectedFolderIds] = useState<Record<string, boolean>>({});

  // Password Unlock Modal (for project or screenplay)
  const [unlockModal, setUnlockModal] = useState<{
    kind: 'project' | 'screenplay';
    targetId: string | number;
    targetName: string;
    expectedPwd: string;
  } | null>(null);
  const [unlockPwdInput, setUnlockPwdInput] = useState('');
  const [unlockError, setUnlockError] = useState('');

  // Project Password Change Modal
  const [pwdChangeOpen, setPwdChangeOpen] = useState(false);
  const [pwdVerifyInput, setPwdVerifyInput] = useState('');
  const [pwdNewInput, setPwdNewInput] = useState('');
  const [pwdVerifyErr, setPwdVerifyErr] = useState('');
  const [pwdNewErr, setPwdNewErr] = useState('');

  // Delete Project Modal
  const [deleteTargetProject, setDeleteTargetProject] = useState<Project | null>(null);
  const [delPwdInput, setDelPwdInput] = useState('');
  const [delPwdErr, setDelPwdErr] = useState('');

  // Permanent Delete Modal
  const [permDeleteIdx, setPermDeleteIdx] = useState<number | null>(null);

  // Import Project Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [parsedImport, setParsedImport] = useState<ParsedImportProject | null>(null);
  const [importError, setImportError] = useState('');

  // Duplicate Screenplay Modal
  const [dupTargetScript, setDupTargetScript] = useState<ScreenplayDoc | null>(null);
  const [dupNameInput, setDupNameInput] = useState('');

  // New Screenplay Wizard Modal
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizName, setWizName] = useState('');
  const [wizVersionIdx, setWizVersionIdx] = useState(0);
  const [wizVersionNumber, setWizVersionNumber] = useState(1);
  const [wizDraftOpen, setWizDraftOpen] = useState(false);
  const [wizPickedColor, setWizPickedColor] = useState(false);
  const [wizPickedVer, setWizPickedVer] = useState(false);
  const [wizMargin, setWizMargin] = useState<'normal' | 'narrow'>('normal');
  const [wizPwdEnabled, setWizPwdEnabled] = useState(false);
  const [wizPwd, setWizPwd] = useState('');
  const [wizStartFrom, setWizStartFrom] = useState<'plain' | 'import'>('plain');
  const [wizImportedLines, setWizImportedLines] = useState<ScreenplayLine[] | null>(
    null
  );
  const [wizImportedFileName, setWizImportedFileName] = useState('');

  const currentProject = projects.find((p) => p.id === currentProjectId) || null;

  // Unified Share to Chat Recipient Picker Modal state (Channels & People DMs)
  const [shareToChatDraft, setShareToChatDraft] = useState<{
    title: string;
    summaryText: string;
    projectId?: string;
    projectName?: string;
  } | null>(null);

  const shareableChatChannels = useMemo(
    () =>
      getVisibleChatChannelsForUser(teamChatsArchive, {
        isMasterAdmin: isEffectiveMasterAdmin,
        userId: profileUserInfo.userId || 'MASTER-01',
        isGuest: isCurrentGuestUser,
        visibleProjectIds: visibleProjects.map((p) => p.id),
        teamUsers: createdTeamUsers,
        permissionPresets,
      }),
    [
      teamChatsArchive,
      isEffectiveMasterAdmin,
      profileUserInfo.userId,
      isCurrentGuestUser,
      visibleProjects,
      createdTeamUsers,
      permissionPresets,
    ]
  );

  const shareableChatPeople = useMemo(
    () =>
      buildShareToChatPeopleList(
        createdTeamUsers,
        profileUserInfo.userId || 'MASTER-01',
        permissionPresets
      ),
    [createdTeamUsers, profileUserInfo.userId, permissionPresets]
  );

  const globalCommandPaletteItems = useMemo(() => {
    if (!showGlobalCommandPalette) return [];
    const canSeeTasks =
      isEffectiveMasterAdmin ||
      effectiveAccess.activitiesScope !== 'disabled' ||
      effectiveAccess.canAccessStage('plan');
    const canSeeChats = effectiveAccess.chatAccess !== 'hidden';
    return buildGlobalCommandPaletteItems({
      projects: visibleProjects,
      screenplaysByProject,
      moduleRecords,
      tasks,
      channels: shareableChatChannels,
      currentUserId: profileUserInfo.userId || 'MASTER-01',
      isMasterAdmin: isEffectiveMasterAdmin,
      canAccessTasks: canSeeTasks,
      canAccessChats: canSeeChats,
    });
  }, [
    showGlobalCommandPalette,
    visibleProjects,
    screenplaysByProject,
    moduleRecords,
    tasks,
    shareableChatChannels,
    profileUserInfo.userId,
    isEffectiveMasterAdmin,
    effectiveAccess,
  ]);

  const openShareToChatPicker = useCallback(
    (title: string, summaryText: string) => {
      if (!canShareToChat) {
        showToast('Your role does not have permission to share to Team Chat.', 'warn');
        return;
      }
      setShareToChatDraft({
        title,
        summaryText,
        projectId: currentProject?.id,
        projectName: currentProject?.name,
      });
    },
    [canShareToChat, currentProject?.id, currentProject?.name, showToast]
  );

  const handleConfirmShareToChat = useCallback(
    (selection: {
      channelIds: string[];
      personTargets: ShareToChatPersonOption[];
      optionalNote: string;
    }) => {
      if (!shareToChatDraft) return;
      const targetLabels: string[] = [
        ...selection.channelIds
          .map((cid) => shareableChatChannels.find((c) => c.id === cid))
          .filter((c): c is TeamChatChannel => Boolean(c))
          .map((c) => `#${c.name}`),
        ...selection.personTargets.map((p) => p.displayName),
      ];

      handleUpdateTeamChatsArchive(
        (prev) =>
          dispatchShareToTeamChatTargets(prev, {
            channelIds: selection.channelIds,
            personTargets: selection.personTargets,
            senderId: profileUserInfo.userId || 'MASTER-01',
            senderName: currentActorLabel,
            senderRole: profileUserInfo.role || 'Producer',
            title: shareToChatDraft.title,
            summaryText: shareToChatDraft.summaryText,
            optionalNote: selection.optionalNote,
            priority: 'announcement',
          }).archive,
        `Shared "${shareToChatDraft.title}" to ${targetLabels.join(', ') || 'Team Chat'}`
      );

      const summaryTargets =
        targetLabels.length > 0
          ? targetLabels.slice(0, 3).join(', ') +
            (targetLabels.length > 3 ? ` +${targetLabels.length - 3} more` : '')
          : 'Team Chat';

      showToast(`Shared "${shareToChatDraft.title}" to ${summaryTargets}.`, 'success');
      setShareToChatDraft(null);
    },
    [
      shareToChatDraft,
      shareableChatChannels,
      handleUpdateTeamChatsArchive,
      profileUserInfo.userId,
      profileUserInfo.role,
      currentActorLabel,
      showToast,
    ]
  );
  const currentProjectScripts = currentProjectId
    ? screenplaysByProject[currentProjectId] || []
    : [];
  const currentScript =
    currentProjectScripts.find((s) => s.id === currentScriptId) || null;

  // Live Project / Screenplay Access Guard: prevent blank main view if open project becomes restricted or deleted
  useEffect(() => {
    const requiresProject =
      activeView === 'detail' ||
      activeView === 'screenplay-list' ||
      activeView === 'screenplay-editor' ||
      activeView === 'module-workspace';

    if (requiresProject) {
      const isProjectAccessible =
        Boolean(currentProject) &&
        (isEffectiveMasterAdmin ||
          visibleProjects.some((p) => p.id === currentProject?.id));

      if (!isProjectAccessible) {
        setCurrentProjectId(null);
        setCurrentScriptId(null);
        setActiveView(visibleProjects.length > 0 ? 'projects' : 'home');
        showToast('Project access updated. Redirected to your available workspace.', 'warn');
        return;
      }
    }

    if (activeView === 'screenplay-editor' && !currentScript) {
      setCurrentScriptId(null);
      setActiveView(currentProject ? 'screenplay-list' : 'home');
    }
  }, [
    activeView,
    currentProject,
    currentScript,
    isEffectiveMasterAdmin,
    visibleProjects,
  ]);

  const filteredAndSortedScripts = useMemo(
    () =>
      filterAndSortScreenplays(currentProjectScripts, {
        query: spSearchQuery,
        draftFilter: spDraftFilter,
        sortBy: spSortBy,
        sortOrder: spSortOrder,
      }),
    [currentProjectScripts, spSearchQuery, spDraftFilter, spSortBy, spSortOrder]
  );

  // Global Navigation History Stack & Smart Go-Back
  const [navHistory, setNavHistory] = useState<NavigationSnapshot[]>([]);

  const currentNavSnapshot = useMemo<NavigationSnapshot>(() => {
    return {
      view: activeView,
      projectId: currentProjectId || undefined,
      projectName: currentProject?.name,
      scriptId: currentScriptId || undefined,
      scriptTitle: currentScript?.name,
      subModuleTitle: activeSubModuleTitle || undefined,
      chatChannelId: activeChatChannelId || undefined,
      settingsTab: settingsTab,
    };
  }, [
    activeView,
    currentProjectId,
    currentProject?.name,
    currentScriptId,
    currentScript?.name,
    activeSubModuleTitle,
    activeChatChannelId,
    settingsTab,
  ]);

  const navigateTo = useCallback(
    (target: Partial<NavigationSnapshot> & { view: ActiveView }) => {
      if (target.view === 'chats' && isChatHidden) {
        showToast('Team Chats access is hidden for your current role.', 'warn');
        return;
      }
      if (target.view === 'screenplay-list' || target.view === 'screenplay-editor') {
        if (!effectiveAccess.canSubModule('write_screenplays', 'view')) {
          if (target.view === 'screenplay-list' && effectiveAccess.canSubModule('write_docs', 'view')) {
            if (target.projectId) setCurrentProjectId(target.projectId);
            setActiveSubModuleTitle('Docs');
            setActiveView('module-workspace');
            return;
          }
          showToast('Screenplays access is hidden for your current role.', 'warn');
          return;
        }
      }
      const fullTarget: NavigationSnapshot = {
        view: target.view,
        projectId:
          target.projectId !== undefined
            ? target.projectId
            : target.view === 'home' ||
              target.view === 'projects' ||
              target.view === 'global-tasks' ||
              target.view === 'chats' ||
              target.view === 'settings'
            ? undefined
            : currentProjectId || undefined,
        projectName:
          target.projectName ||
          (target.projectId
            ? projects.find((p) => p.id === target.projectId)?.name
            : currentProject?.name),
        scriptId:
          target.scriptId !== undefined
            ? target.scriptId
            : target.view === 'screenplay-editor'
            ? currentScriptId || undefined
            : undefined,
        scriptTitle: target.scriptTitle,
        subModuleTitle:
          target.subModuleTitle !== undefined
            ? target.subModuleTitle
            : target.view === 'module-workspace'
            ? activeSubModuleTitle
            : undefined,
        chatChannelId:
          target.chatChannelId !== undefined ? target.chatChannelId : undefined,
        settingsTab: target.settingsTab !== undefined ? target.settingsTab : settingsTab,
      };

      setNavHistory((prev) => pushNavigationHistory(prev, currentNavSnapshot, fullTarget));

      if (target.projectId !== undefined) setCurrentProjectId(target.projectId || null);
      if (target.scriptId !== undefined) {
        setCurrentScriptId(
          typeof target.scriptId === 'number'
            ? target.scriptId
            : target.scriptId
            ? Number(target.scriptId)
            : null
        );
      }
      if (target.subModuleTitle !== undefined) setActiveSubModuleTitle(target.subModuleTitle);
      if (target.chatChannelId !== undefined) setActiveChatChannelId(target.chatChannelId || null);
      if (target.settingsTab !== undefined) setSettingsTab(target.settingsTab);

      setActiveView(target.view);
    },
    [
      isChatHidden,
      effectiveAccess,
      currentNavSnapshot,
      currentProjectId,
      currentProject?.name,
      projects,
      currentScriptId,
      activeSubModuleTitle,
      activeChatChannelId,
      settingsTab,
    ]
  );

  const handleSmartGoBack = useCallback(() => {
    if (navHistory.length > 0) {
      let remainingStack = navHistory;
      let target: NavigationSnapshot | null = null;
      while (remainingStack.length > 0) {
        const popped = popNavigationHistory(remainingStack);
        remainingStack = popped.remaining;
        if (popped.target && !(isChatHidden && popped.target.view === 'chats')) {
          target = popped.target;
          break;
        }
      }
      setNavHistory(remainingStack);
      if (target) {
        if (target.projectId !== undefined) setCurrentProjectId(target.projectId || null);
        if (target.scriptId !== undefined) {
          setCurrentScriptId(
            typeof target.scriptId === 'number'
              ? target.scriptId
              : target.scriptId
              ? Number(target.scriptId)
              : null
          );
        }
        if (target.subModuleTitle !== undefined)
          setActiveSubModuleTitle(target.subModuleTitle || '');
        if (target.chatChannelId !== undefined) {
          setActiveChatChannelId(target.chatChannelId || null);
        } else if (target.view === 'chats') {
          setPendingChatNavTarget(null);
          setActiveChatChannelId(null);
          setChatHomeResetNonce((n) => n + 1);
        }
        if (target.settingsTab !== undefined) setSettingsTab(target.settingsTab);
        setActiveView(target.view);
        return;
      }
    }

    const fallback = getHierarchicalFallbackNavigation(currentNavSnapshot);
    if (fallback && !areNavigationSnapshotsEqual(fallback, currentNavSnapshot)) {
      if (fallback.projectId !== undefined) setCurrentProjectId(fallback.projectId || null);
      if (fallback.scriptId !== undefined) {
        setCurrentScriptId(
          typeof fallback.scriptId === 'number'
            ? fallback.scriptId
            : fallback.scriptId
            ? Number(fallback.scriptId)
            : null
        );
      }
      if (fallback.subModuleTitle !== undefined)
        setActiveSubModuleTitle(fallback.subModuleTitle || '');
      if (fallback.chatChannelId !== undefined)
        setActiveChatChannelId(fallback.chatChannelId || null);
      if (fallback.settingsTab !== undefined) setSettingsTab(fallback.settingsTab);
      setActiveView(fallback.view);
    }
  }, [navHistory, currentNavSnapshot, isChatHidden]);

  const nextBackTarget = useMemo<NavigationSnapshot | null>(() => {
    if (navHistory.length > 0) {
      return navHistory[navHistory.length - 1];
    }
    if (currentNavSnapshot.view === 'home') {
      return null;
    }
    const fallback = getHierarchicalFallbackNavigation(currentNavSnapshot);
    if (fallback && !areNavigationSnapshotsEqual(fallback, currentNavSnapshot)) {
      return fallback;
    }
    return null;
  }, [navHistory, currentNavSnapshot]);

  const canGoBack = Boolean(nextBackTarget) && canNavigateBack(navHistory, currentNavSnapshot);
  const backTooltip = useMemo(() => {
    if (!nextBackTarget) return 'Go Back';
    return `Back to ${getNavigationLabel(nextBackTarget)}`;
  }, [nextBackTarget]);

  // Global Keyboard Shortcuts (Ctrl+K / Cmd+K Quick Jump, Ctrl+B Sidebar, Alt+Left Go Back)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        setShowGlobalCommandPalette((prev) => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && !e.shiftKey && !e.altKey) {
        if (!isTyping) {
          e.preventDefault();
          toggleMainNav();
        }
      }

      if (e.altKey && e.key === 'ArrowLeft' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleSmartGoBack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleMainNav, handleSmartGoBack]);

  const handleSelectCommandPaletteItem = useCallback(
    (item: GlobalCommandPaletteItem) => {
      if (item.kind === 'view' && item.viewTarget) {
        if (item.viewTarget === 'settings') {
          navigateTo({
            view: 'settings',
            settingsTab: item.settingsTab || 'general',
          });
        } else if (item.viewTarget === 'chats') {
          setPendingChatNavTarget(null);
          setActiveChatChannelId(null);
          setChatHomeResetNonce((n) => n + 1);
          navigateTo({ view: 'chats' });
        } else {
          navigateTo({ view: item.viewTarget });
        }
        return;
      }

      if (item.kind === 'channel' && item.channelId) {
        setActiveChatChannelId(item.channelId);
        setPendingChatNavTarget({
          channelId: item.channelId,
          nonce: Date.now(),
        });
        navigateTo({ view: 'chats' });
        return;
      }

      const refTag = item.referenceTag;
      if (!refTag) return;

      if (refTag.kind === 'project') {
        const matchedProj = visibleProjects.find((p) => p.id === refTag.projectId);
        if (matchedProj) {
          setActiveModuleTab('overview');
          navigateTo({
            view: 'detail',
            projectId: matchedProj.id,
            projectName: matchedProj.name,
          });
        }
      } else if (refTag.kind === 'screenplay') {
        const spList = screenplaysByProject[refTag.projectId] || [];
        const matchedSp =
          spList.find((s) => String(s.id) === String(refTag.targetId)) || spList[0];
        if (matchedSp) {
          navigateTo({
            view: 'screenplay-editor',
            projectId: refTag.projectId,
            projectName: refTag.projectName,
            scriptId: matchedSp.id,
            scriptTitle: matchedSp.name,
          });
        } else {
          navigateTo({
            view: 'screenplay-list',
            projectId: refTag.projectId,
            projectName: refTag.projectName,
          });
        }
      } else if (refTag.kind === 'scene' && refTag.screenplayId) {
        const spList = screenplaysByProject[refTag.projectId] || [];
        const matchedSp =
          spList.find((s) => String(s.id) === String(refTag.screenplayId)) || spList[0];
        if (matchedSp) {
          navigateTo({
            view: 'screenplay-editor',
            projectId: refTag.projectId,
            projectName: refTag.projectName,
            scriptId: matchedSp.id,
            scriptTitle: matchedSp.name,
          });
        } else {
          navigateTo({
            view: 'module-workspace',
            projectId: refTag.projectId,
            projectName: refTag.projectName,
            subModuleTitle: 'Shot Lists',
          });
        }
      } else if (refTag.kind === 'location') {
        navigateTo({
          view: 'module-workspace',
          projectId: refTag.projectId,
          projectName: refTag.projectName,
          subModuleTitle: 'Locations',
        });
      } else if (refTag.kind === 'task') {
        navigateTo({
          view: 'module-workspace',
          projectId: refTag.projectId,
          projectName: refTag.projectName,
          subModuleTitle: 'Tasks',
        });
      } else if (refTag.kind === 'media') {
        navigateTo({
          view: 'module-workspace',
          projectId: refTag.projectId,
          projectName: refTag.projectName,
          subModuleTitle: 'Media Library',
        });
      } else if (refTag.kind === 'doc') {
        navigateTo({
          view: 'module-workspace',
          projectId: refTag.projectId,
          projectName: refTag.projectName,
          subModuleTitle: 'Docs',
        });
      } else {
        navigateTo({
          view: 'module-workspace',
          projectId: refTag.projectId,
          projectName: refTag.projectName,
          subModuleTitle: 'Shot Lists',
        });
      }
      showToast(`Jumped to ${item.title}`, 'success');
    },
    [navigateTo, visibleProjects, screenplaysByProject, showToast]
  );

  const renderGlobalNavControls = () => {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          data-testid="btn-toggle-main-nav"
          onClick={toggleMainNav}
          title={mainNavOpen ? 'Close Navigation Sidebar (Ctrl+B)' : 'Open Navigation Sidebar (Ctrl+B)'}
          aria-label={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
          className={`hidden md:flex w-8 h-8 rounded-lg border items-center justify-center transition-colors cursor-pointer shrink-0 ${
            mainNavOpen
              ? 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC]'
              : 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
          }`}
        >
          {mainNavOpen ? (
            <PanelLeftClose className="w-4 h-4" />
          ) : (
            <PanelLeftOpen className="w-4 h-4" />
          )}
        </button>

        {canGoBack && (
          <button
            type="button"
            data-testid="global-btn-go-back"
            onClick={handleSmartGoBack}
            title={`${backTooltip} (Alt+←)`}
            aria-label={backTooltip}
            className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC] cursor-pointer shrink-0 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  };

  // Navigation helpers
  const goHome = () => {
    navigateTo({ view: 'home', projectId: undefined, scriptId: undefined });
  };

  const handleOpenProject = (proj: Project) => {
    if (proj.locked) {
      setUnlockModal({
        kind: 'project',
        targetId: proj.id,
        targetName: proj.name,
        expectedPwd: proj.pwd,
      });
      setUnlockPwdInput('');
      setUnlockError('');
      return;
    }
    setActiveModuleTab('overview');
    navigateTo({ view: 'detail', projectId: proj.id, projectName: proj.name });
  };

  const handleConfirmUnlock = () => {
    if (!unlockModal) return;
    if (unlockPwdInput.trim() !== unlockModal.expectedPwd) {
      setUnlockError('Incorrect password. Try again.');
      setUnlockPwdInput('');
      return;
    }
    if (unlockModal.kind === 'project') {
      const pid = String(unlockModal.targetId);
      setUnlockModal(null);
      setActiveModuleTab('overview');
      navigateTo({ view: 'detail', projectId: pid, projectName: unlockModal.targetName });
    } else {
      const sid = Number(unlockModal.targetId);
      setUnlockModal(null);
      navigateTo({ view: 'screenplay-editor', scriptId: sid, scriptTitle: unlockModal.targetName });
    }
  };

  // System Folder Persistence Helpers
  const writeTextFileToDir = async (dir: any, fileName: string, content: string) => {
    const fileHandle = await dir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  };

  const writeProjectToDirectoryHandle = async (
    dirHandle: any,
    proj: Project,
    projScripts: ScreenplayDoc[],
    allTasks: StudioTask[],
    allRecords: ModuleRecord[]
  ): Promise<boolean> => {
    if (!dirHandle) return false;
    try {
      if (typeof dirHandle.queryPermission === 'function') {
        const perm = await dirHandle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted' && typeof dirHandle.requestPermission === 'function') {
          const req = await dirHandle.requestPermission({ mode: 'readwrite' });
          if (req !== 'granted') return false;
        }
      }

      const entries = buildProjectBackupFiles({
        project: proj,
        screenplays: projScripts,
        tasks: allTasks,
        moduleRecords: allRecords,
        includeWorkspaceJson: true,
      });

      const projectFolderName = sanitizeFolderName(proj.name, 'Project');
      const selectedName = String(dirHandle.name || '').trim().toLowerCase();
      const targetRootDir =
        typeof dirHandle.getDirectoryHandle === 'function' &&
        selectedName !== projectFolderName.toLowerCase() &&
        selectedName !== proj.name.trim().toLowerCase()
          ? await dirHandle.getDirectoryHandle(projectFolderName, { create: true })
          : dirHandle;

      const dirCache = new Map<string, any>();
      dirCache.set('', targetRootDir);

      const resolveSubdir = async (segments: string[]): Promise<any> => {
        if (!segments.length || typeof targetRootDir.getDirectoryHandle !== 'function') {
          return targetRootDir;
        }
        let current = targetRootDir;
        let pathKey = '';
        for (const seg of segments) {
          pathKey = pathKey ? `${pathKey}/${seg}` : seg;
          const cached = dirCache.get(pathKey);
          if (cached) {
            current = cached;
          } else {
            current = await current.getDirectoryHandle(seg, { create: true });
            dirCache.set(pathKey, current);
          }
        }
        return current;
      };

      for (const entry of entries) {
        const destDir = await resolveSubdir(entry.folderSegments);
        await writeTextFileToDir(destDir, entry.fileName, entry.content);
      }

      return true;
    } catch {
      return false;
    }
  };

  const triggerBrowserFileDownload = (
    fileName: string,
    content: Blob | string,
    mimeType = 'text/plain;charset=utf-8'
  ) => {
    if (!canExportOrCopy) {
      showToast('Guest Read-Only Mode: Exporting or downloading files is disabled.', 'warn');
      return;
    }
    const blob =
      content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadScreenplayFileToDisk = (
    proj: Project,
    sp: ScreenplayDoc,
    format: 'fountain' | 'txt' = 'fountain'
  ) => {
    if (!canExportOrCopy) {
      showToast('Guest Read-Only Mode: Exporting screenplays is disabled.', 'warn');
      return;
    }
    const safeProj = proj.name.trim().replace(/[^\w\-]/g, '_') || 'Project';
    const safeScript = sp.name.trim().replace(/[^\w\-]/g, '_') || `Screenplay_${sp.id}`;
    const versionLabel = `Version ${sp.versionNumber || 1}`;
    const content =
      format === 'fountain'
        ? buildFountainText(sp.name, versionLabel, sp.lines)
        : buildTxtExport(sp.name, versionLabel, sp.lines);
    const ext = format === 'fountain' ? 'fountain' : 'txt';
    triggerBrowserFileDownload(`${safeProj}_${safeScript}.${ext}`, content);
  };

  const downloadProjectWorkspaceFolderZip = async (
    proj: Project,
    projScripts: ScreenplayDoc[],
    allTasks: StudioTask[],
    allRecords: ModuleRecord[]
  ) => {
    try {
      const zip = new JSZip();
      const folderName = sanitizeFolderName(proj.name, 'Project');
      const safeFileSlug = proj.name.trim().replace(/[^\w\-]/g, '_') || 'Project';
      const root = zip.folder(folderName) || zip;

      const entries = buildProjectBackupFiles({
        project: proj,
        screenplays: projScripts,
        tasks: allTasks,
        moduleRecords: allRecords,
        includeWorkspaceJson: true,
      });

      entries.forEach((entry) => {
        const relPath =
          entry.folderSegments.length > 0
            ? `${entry.folderSegments.join('/')}/${entry.fileName}`
            : entry.fileName;
        root.file(relPath, entry.content);
      });

      const blob = await zip.generateAsync({ type: 'blob' });
      triggerBrowserFileDownload(`${safeFileSlug}_Folder.zip`, blob, 'application/zip');
    } catch {
      showToast('Could not package project folder ZIP', 'error');
    }
  };

  // Auto-save all project-related data whenever projects, screenplays, tasks, module records, or activity recorders change
  useEffect(() => {
    const fullPayload: WorkspaceBackupPayload = {
      schemaVersion: '1.0',
      syncedAt: new Date().toISOString(),
      studioName,
      defaultMargin,
      draftEdgeShadow,
      projects,
      screenplaysByProject,
      tasks,
      moduleRecords,
      deletedProjectIds,
      deletedModuleRecordIds,
      pendingDriveTrashIds,
      teamChatsArchive,
      activityRecorders,
      bin,
      cleanupTimestamps,
    };
    const compactLocalModuleRecords = moduleRecords.filter(
      (r) =>
        r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID &&
        r.id !== 'mod-team-chats-live-relay-v1'
    );
    const localCachePayload: WorkspaceBackupPayload = {
      ...fullPayload,
      moduleRecords: compactLocalModuleRecords,
    };
    try {
      localStorage.setItem('filmstudio_full_workspace_v1', JSON.stringify(localCachePayload));
    } catch {
      // Never wipe user projects on browser storage quota overflow — save a compact payload instead
      try {
        const compactFallback = buildCompactLocalWorkspacePayload(fullPayload);
        localStorage.setItem('filmstudio_full_workspace_v1', JSON.stringify(compactFallback));
      } catch {
        try {
          const ultraCompact = buildCompactLocalWorkspacePayload(fullPayload, {
            stripInlineThumbnails: true,
          });
          localStorage.setItem('filmstudio_full_workspace_v1', JSON.stringify(ultraCompact));
        } catch {
          // Preserve existing localStorage entry instead of deleting it
        }
      }
    }

    // Push workspace changes to the shared backend endpoint so all logged-in Team Users & Master Admin stay in sync
    if (
      hasHydratedFromServerRef.current &&
      !isApplyingRemoteSnapshotRef.current &&
      !isExplicitRestoreInFlightRef.current &&
      !isFullCleanupInFlightRef.current
    ) {
      const baseSig = computeWorkspaceSyncSignature({
        projects,
        screenplaysByProject,
        tasks,
        moduleRecords,
        activityRecorders,
        studioName,
        defaultMargin,
        draftEdgeShadow,
      });
      const chatMessageTotal = Object.values(teamChatsArchive?.messagesByChannel || {}).reduce(
        (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
        0
      );
      const sig = `${baseSig}|chats:${teamChatsArchive?.exportedAt || ''}:${
        teamChatsArchive?.restoredAt || 0
      }:${teamChatsArchive?.channels?.length || 0}:${chatMessageTotal}|delProj:${deletedProjectIds.length}:${deletedProjectIds[deletedProjectIds.length - 1] || ''}|delMod:${deletedModuleRecordIds.length}:${deletedModuleRecordIds[deletedModuleRecordIds.length - 1] || ''}|drvTrash:${pendingDriveTrashIds.length}`;
      if (sig !== lastRemoteSyncSignatureRef.current) {
        lastRemoteSyncSignatureRef.current = sig;
        fetch('/api/workspace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ workspace: fullPayload }),
        }).catch(() => {});
      }
    }

    projects.forEach((proj) => {
      const projScripts = screenplaysByProject[proj.id] || [];
      const bundle = buildProjectDataBundle(proj, projScripts, tasks, moduleRecords);
      try {
        localStorage.setItem(
          `filmstudio_project_bundle_${proj.id}`,
          JSON.stringify(bundle)
        );
      } catch {
        // Ignore storage quota errors
      }
      const handle = projectDirHandlesRef.current[proj.id];
      if (handle) {
        writeProjectToDirectoryHandle(handle, proj, projScripts, tasks, moduleRecords);
      }
    });
  }, [
    projects,
    screenplaysByProject,
    tasks,
    moduleRecords,
    deletedProjectIds,
    deletedModuleRecordIds,
    pendingDriveTrashIds,
    teamChatsArchive,
    activityRecorders,
    bin,
    studioName,
    defaultMargin,
    draftEdgeShadow,
  ]);

  // Live Cross-User & Cross-Tab Workspace + Screenplay + Team Chats Sync (Server Poll + Storage Event Listener)
  useEffect(() => {
    let isMounted = true;

    const applyIncomingWorkspace = (incoming: any) => {
      if (
        !isMounted ||
        isFullCleanupInFlightRef.current ||
        isExplicitRestoreInFlightRef.current ||
        !incoming ||
        typeof incoming !== 'object'
      )
        return;

      const incCleanup: CleanupTimestamps =
        incoming.cleanupTimestamps && typeof incoming.cleanupTimestamps === 'object'
          ? incoming.cleanupTimestamps
          : {};
      const incomingRestoredAt = Number(incoming.restoredAt || 0);
      const localCleanupRaw = cleanupTimestampsRef.current || {};
      let localCleanup: CleanupTimestamps = localCleanupRaw;
      if (
        incomingRestoredAt > 0 &&
        ((localCleanupRaw.projects && localCleanupRaw.projects <= incomingRestoredAt) ||
          (localCleanupRaw.media && localCleanupRaw.media <= incomingRestoredAt) ||
          (localCleanupRaw.tasks && localCleanupRaw.tasks <= incomingRestoredAt) ||
          (localCleanupRaw.chats && localCleanupRaw.chats <= incomingRestoredAt))
      ) {
        const sanitizedLocal: CleanupTimestamps = { ...localCleanupRaw };
        if (sanitizedLocal.projects && sanitizedLocal.projects <= incomingRestoredAt) delete sanitizedLocal.projects;
        if (sanitizedLocal.media && sanitizedLocal.media <= incomingRestoredAt) delete sanitizedLocal.media;
        if (sanitizedLocal.tasks && sanitizedLocal.tasks <= incomingRestoredAt) delete sanitizedLocal.tasks;
        if (sanitizedLocal.chats && sanitizedLocal.chats <= incomingRestoredAt) delete sanitizedLocal.chats;
        localCleanup = sanitizedLocal;
        cleanupTimestampsRef.current = sanitizedLocal;
        setCleanupTimestamps(sanitizedLocal);
        try {
          localStorage.setItem(CLEANUP_TIMESTAMPS_STORAGE_KEY, JSON.stringify(sanitizedLocal));
        } catch {}
      }

      // If incoming has a newer cleanup timestamp for any target, honor the wipe immediately
      const remoteProjectsWipedNewer =
        (incCleanup.projects || 0) > (localCleanup.projects || 0);
      const remoteMediaWipedNewer =
        (incCleanup.media || 0) > (localCleanup.media || 0);
      const remoteTasksWipedNewer =
        (incCleanup.tasks || 0) > (localCleanup.tasks || 0);
      const localChatsRestoredAt = Number(teamChatsArchiveRef.current?.restoredAt || 0);
      const localChatsCleanedAt = Number(teamChatsArchiveRef.current?.cleanedAt || 0);
      const incChatsCleanedAt = Number(incoming.teamChatsArchive?.cleanedAt || 0);
      const effectiveIncChatsCleanup = Math.max(incCleanup.chats || 0, incChatsCleanedAt);
      const effectiveLocalChatsCleanup = Math.max(localCleanup.chats || 0, localChatsCleanedAt);
      const remoteChatsWipedNewer =
        effectiveIncChatsCleanup > Math.max(effectiveLocalChatsCleanup, localChatsRestoredAt);
      const remoteAuditLogsWipedNewer =
        (incCleanup.auditLogs || 0) > (localCleanup.auditLogs || 0);

      if (
        remoteProjectsWipedNewer ||
        remoteMediaWipedNewer ||
        remoteTasksWipedNewer ||
        remoteChatsWipedNewer ||
        remoteAuditLogsWipedNewer
      ) {
        const mergedCleanup: CleanupTimestamps = {
          projects: Math.max(incCleanup.projects || 0, localCleanup.projects || 0) || undefined,
          media: Math.max(incCleanup.media || 0, localCleanup.media || 0) || undefined,
          tasks: Math.max(incCleanup.tasks || 0, localCleanup.tasks || 0) || undefined,
          chats: Math.max(effectiveIncChatsCleanup, effectiveLocalChatsCleanup) || undefined,
          auditLogs: Math.max(incCleanup.auditLogs || 0, localCleanup.auditLogs || 0) || undefined,
        };
        cleanupTimestampsRef.current = mergedCleanup;
        setCleanupTimestamps(mergedCleanup);
        try {
          localStorage.setItem(
            CLEANUP_TIMESTAMPS_STORAGE_KEY,
            JSON.stringify(mergedCleanup)
          );
        } catch {}
      }

      if (remoteAuditLogsWipedNewer) {
        setAuditLogs([]);
        try {
          localStorage.setItem('filmstudio_audit_logs_v1', JSON.stringify([]));
        } catch {}
      }

      const remoteRestoreNewer =
        incomingRestoredAt > 0 &&
        incomingRestoredAt > lastAppliedWorkspaceRestoredAtRef.current &&
        incomingRestoredAt >= (localCleanup.projects || 0);

      const incomingDeletedProjectIds = Array.isArray(incoming.deletedProjectIds)
        ? incoming.deletedProjectIds
        : [];
      const mergedDeletedProjectIds = remoteProjectsWipedNewer
        ? []
        : remoteRestoreNewer
        ? incomingDeletedProjectIds
        : mergeDeletedIdLists(deletedProjectIdsRef.current, incomingDeletedProjectIds);
      if (
        remoteProjectsWipedNewer ||
        remoteRestoreNewer ||
        mergedDeletedProjectIds.length !== deletedProjectIdsRef.current.length
      ) {
        deletedProjectIdsRef.current = mergedDeletedProjectIds;
        setDeletedProjectIds(mergedDeletedProjectIds);
      }

      if (remoteProjectsWipedNewer) {
        isApplyingRemoteSnapshotRef.current = true;
        setProjects(Array.isArray(incoming.projects) ? incoming.projects : []);
        setScreenplaysByProject(incoming.screenplaysByProject || {});
        setBin(Array.isArray(incoming.bin) ? incoming.bin : []);
        setModuleRecords(Array.isArray(incoming.moduleRecords) ? incoming.moduleRecords : []);
        deletedModuleRecordIdsRef.current = [];
        setDeletedModuleRecordIds([]);
        pendingDriveTrashIdsRef.current = [];
        setPendingDriveTrashIds([]);
        void clearAllLocalMediaVaultBlobs().catch(() => {});
        try {
          localStorage.removeItem('filmstudio_deleted_project_ids_v1');
          localStorage.removeItem('filmstudio_deleted_module_record_ids_v1');
          localStorage.removeItem('filmstudio_pending_drive_trash_ids_v1');
          localStorage.removeItem('filmstudio_screenplay_presence_v1');
        } catch {}
        setTimeout(() => {
          isApplyingRemoteSnapshotRef.current = false;
        }, 120);
      } else if (remoteRestoreNewer) {
        // Explicit server-side restore supersedes previous local projects so old/default projects never merge back in
        lastAppliedWorkspaceRestoredAtRef.current = incomingRestoredAt;
        isApplyingRemoteSnapshotRef.current = true;
        const restoredProjects = Array.isArray(incoming.projects) ? incoming.projects : [];
        setProjects(restoredProjects);
        setScreenplaysByProject(incoming.screenplaysByProject || {});
        setTasks(Array.isArray(incoming.tasks) ? incoming.tasks : []);
        setActivityRecorders(
          Array.isArray(incoming.activityRecorders) ? incoming.activityRecorders : []
        );
        setBin(Array.isArray(incoming.bin) ? incoming.bin : []);
        setModuleRecords((prev) => {
          const currentRelay = prev.find(
            (r) =>
              r.id === TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID ||
              r.id === 'mod-team-chats-live-relay-v1'
          );
          const incomingList = Array.isArray(incoming.moduleRecords)
            ? incoming.moduleRecords
            : [];
          const incomingHasRelay = incomingList.some(
            (r: ModuleRecord) =>
              r.id === TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID ||
              r.id === 'mod-team-chats-live-relay-v1'
          );
          return !incomingHasRelay && currentRelay
            ? [...incomingList, currentRelay]
            : incomingList;
        });
        setCurrentProjectId((prevId) => {
          if (!prevId) return prevId;
          return restoredProjects.some((p: Project) => p.id === prevId)
            ? prevId
            : restoredProjects[0]?.id || null;
        });
        setTimeout(() => {
          isApplyingRemoteSnapshotRef.current = false;
        }, 150);
      } else if (
        !(
          (localCleanup.projects || 0) > (incCleanup.projects || 0)
        )
      ) {
        const incomingScripts = incoming.screenplaysByProject;
        if (incomingScripts && typeof incomingScripts === 'object') {
          setScreenplaysByProject((prev) => {
            const merged = mergeScreenplaysByProject(prev, incomingScripts);
            const prevSig = computeWorkspaceSyncSignature({ screenplaysByProject: prev });
            const nextSig = computeWorkspaceSyncSignature({ screenplaysByProject: merged });
            if (prevSig === nextSig) return prev;
            isApplyingRemoteSnapshotRef.current = true;
            setTimeout(() => {
              isApplyingRemoteSnapshotRef.current = false;
            }, 120);
            return merged;
          });
        }
        if (
          (Array.isArray(incoming.projects) && incoming.projects.length > 0) ||
          mergedDeletedProjectIds.length > 0
        ) {
          setProjects((prev) => {
            const mergedList = mergeProjectLists(
              prev,
              Array.isArray(incoming.projects) ? incoming.projects : [],
              mergedDeletedProjectIds
            );
            if (JSON.stringify(prev) === JSON.stringify(mergedList)) return prev;
            isApplyingRemoteSnapshotRef.current = true;
            setTimeout(() => {
              isApplyingRemoteSnapshotRef.current = false;
            }, 120);
            return mergedList;
          });
        }
      }
      if (remoteTasksWipedNewer) {
        setTasks(Array.isArray(incoming.tasks) ? incoming.tasks : []);
        setActivityRecorders(
          Array.isArray(incoming.activityRecorders) ? incoming.activityRecorders : []
        );
      } else if (
        !remoteRestoreNewer &&
        !((localCleanup.tasks || 0) > (incCleanup.tasks || 0))
      ) {
        if (Array.isArray(incoming.tasks) && incoming.tasks.length > 0) {
          setTasks((prev) => {
            if (JSON.stringify(prev) === JSON.stringify(incoming.tasks)) return prev;
            const byId = new Map<string, StudioTask>();
            prev.forEach((t) => byId.set(t.id, t));
            incoming.tasks.forEach((t: StudioTask) => {
              if (t && t.id) byId.set(t.id, t);
            });
            const mergedTasks = Array.from(byId.values());
            if (JSON.stringify(prev) === JSON.stringify(mergedTasks)) return prev;
            return mergedTasks;
          });
        }
        if (
          Array.isArray(incoming.activityRecorders) &&
          incoming.activityRecorders.length > 0
        ) {
          setActivityRecorders((prev) => {
            const merged = mergeActivityRecorderLists(prev, incoming.activityRecorders);
            if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
            isApplyingRemoteSnapshotRef.current = true;
            setTimeout(() => {
              isApplyingRemoteSnapshotRef.current = false;
            }, 120);
            return merged;
          });
        }
      }

      if (!remoteProjectsWipedNewer && remoteMediaWipedNewer) {
        pendingDriveTrashIdsRef.current = [];
        setPendingDriveTrashIds([]);
        void clearAllLocalMediaVaultBlobs().catch(() => {});
        try {
          localStorage.removeItem('filmstudio_pending_drive_trash_ids_v1');
        } catch {}
        setModuleRecords((prev) => prev.filter((r) => !isMediaLibraryModuleRecord(r)));
      }

      const incomingDeletedIds = Array.isArray(incoming.deletedModuleRecordIds)
        ? incoming.deletedModuleRecordIds
        : [];
      const mergedDeletedIds = remoteProjectsWipedNewer
        ? []
        : mergeDeletedIdLists(deletedModuleRecordIdsRef.current, incomingDeletedIds);
      if (mergedDeletedIds.length !== deletedModuleRecordIdsRef.current.length) {
        deletedModuleRecordIdsRef.current = mergedDeletedIds;
        setDeletedModuleRecordIds(mergedDeletedIds);
      }

      if (
        !remoteProjectsWipedNewer &&
        !remoteRestoreNewer &&
        !((localCleanup.projects || 0) > (incCleanup.projects || 0)) &&
        (Array.isArray(incoming.moduleRecords) || incomingDeletedIds.length > 0)
      ) {
        const localMediaWipedNewer =
          (localCleanup.media || 0) > (incCleanup.media || 0);
        setModuleRecords((prev) => {
          const incomingListRaw = Array.isArray(incoming.moduleRecords)
            ? incoming.moduleRecords
            : [];
          const incomingList = localMediaWipedNewer
            ? incomingListRaw.filter((r: ModuleRecord) => !isMediaLibraryModuleRecord(r))
            : incomingListRaw;
          const mergedRecords = mergeModuleRecordsWithTombstones(
            prev,
            incomingList,
            mergedDeletedIds
          );
          if (JSON.stringify(prev) === JSON.stringify(mergedRecords)) return prev;
          return mergedRecords;
        });
      }

      if (
        incoming.teamChatsArchive &&
        Array.isArray(incoming.teamChatsArchive.channels)
      ) {
        const incRestoredAt = Number(incoming.teamChatsArchive.restoredAt || 0);
        const localWipeBlocksIncoming =
          effectiveLocalChatsCleanup > Math.max(effectiveIncChatsCleanup, incRestoredAt);
        if (remoteChatsWipedNewer) {
          teamChatsArchiveRef.current = incoming.teamChatsArchive;
          setTeamChatsArchive(incoming.teamChatsArchive);
        } else if (!localWipeBlocksIncoming) {
          setTeamChatsArchive((prev) => {
            const merged = mergeTeamChatArchives(prev, incoming.teamChatsArchive);
            if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
            teamChatsArchiveRef.current = merged;
            isApplyingRemoteSnapshotRef.current = true;
            setTimeout(() => {
              isApplyingRemoteSnapshotRef.current = false;
            }, 120);
            return merged;
          });
        }
      }
    };

    const pollServerWorkspace = () => {
      if (isFullCleanupInFlightRef.current || isExplicitRestoreInFlightRef.current) return;
      const pollStartedAt = Date.now();
      fetch('/api/workspace')
        .then(async (res) => {
          if (!res.ok) return null;
          const ct = res.headers.get('content-type') || '';
          if (!ct.includes('application/json')) return null;
          return res.json();
        })
        .then((data) => {
          if (
            isFullCleanupInFlightRef.current ||
            isExplicitRestoreInFlightRef.current ||
            pollStartedAt < lastExplicitRestoreAtRef.current
          ) {
            return;
          }
          if (data && data.workspace) {
            if (
              !hasHydratedFromServerRef.current &&
              data.workspace.teamChatsArchive?.messagesByChannel
            ) {
              const seedSet = knownChatMessageIdsRef.current || new Set<string>();
              Object.values(data.workspace.teamChatsArchive.messagesByChannel).forEach(
                (list: any) => {
                  if (Array.isArray(list)) {
                    list.forEach((m: any) => {
                      if (m?.id) seedSet.add(String(m.id));
                    });
                  }
                }
              );
              knownChatMessageIdsRef.current = seedSet;
            }
            applyIncomingWorkspace(data.workspace);
          }
          if (data && Array.isArray(data.auditLogs) && data.auditLogs.length > 0) {
            setAuditLogs((prev) => {
              const merged = mergeAuditLogs(prev, data.auditLogs);
              return merged.length === prev.length ? prev : merged;
            });
          }
          if (!hasHydratedFromServerRef.current) {
            hasHydratedFromServerRef.current = true;
          }
        })
        .catch(() => {
          if (!hasHydratedFromServerRef.current) {
            hasHydratedFromServerRef.current = true;
          }
        });
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (isFullCleanupInFlightRef.current) return;
      if (e.key === 'filmstudio_full_workspace_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          applyIncomingWorkspace(parsed);
        } catch {
          // Ignore malformed JSON
        }
      } else if (e.key === TEAM_CHATS_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && Array.isArray(parsed.channels)) {
            setTeamChatsArchive((prev) => {
              const next = mergeTeamChatArchives(prev, parsed);
              teamChatsArchiveRef.current = next;
              return next;
            });
          }
        } catch {
          // Ignore malformed JSON
        }
      } else if (e.key === 'filmstudio_created_team_users_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setCreatedTeamUsers(parsed);
          }
        } catch {
          // Ignore malformed JSON
        }
      } else if (e.key === 'filmstudio_deleted_user_ids_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setDeletedUserIds(parsed);
          }
        } catch {
          // Ignore malformed JSON
        }
      } else if (e.key === 'filmstudio_master_access_keys_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setAccessKeys(parsed);
          }
        } catch {
          // Ignore malformed JSON
        }
      } else if (e.key === 'filmstudio_deleted_access_keys_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setDeletedKeyCodes(parsed);
          }
        } catch {
          // Ignore malformed JSON
        }
      } else if (e.key === 'filmstudio_deleted_project_ids_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            deletedProjectIdsRef.current = parsed;
            setDeletedProjectIds(parsed);
            const delSet = new Set(parsed.map((id: any) => String(id || '').trim()));
            setProjects((prev) => prev.filter((p) => !delSet.has(String(p.id).trim())));
          }
        } catch {
          // Ignore malformed JSON
        }
      }
    };

    pollServerWorkspace();
    const interval = setInterval(pollServerWorkspace, 1200);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, []);

  const [firebaseAuthReadyTick, setFirebaseAuthReadyTick] = useState(0);
  const [isCloudSyncLive, setIsCloudSyncLive] = useState<boolean>(() =>
    isFirebaseCloudSyncActive()
  );
  const backfilledFirestoreUsersRef = useRef<Set<string>>(new Set());
  const backfilledFirestoreKeysRef = useRef<Set<string>>(new Set());
  const backfilledFirestorePresetsRef = useRef<Set<string>>(new Set());
  const recentlyDeletedFirestoreUserIdsRef = useRef<Map<string, number>>(new Map());
  const activeFirestoreUserIdsRef = useRef<Set<string>>(new Set());

  // Initialize Firebase Google Auth listener for Google Drive Sync & Team Access Key
  useEffect(() => {
    const syncAuthLiveFlag = () => {
      const live = isFirebaseCloudSyncActive();
      setIsCloudSyncLive(live);
      if (live) {
        setFirebaseAuthReadyTick((t) => t + 1);
      }
    };
    const unsubscribe = initAuth(
      (u) => {
        setDriveUser(u);
        setNeedsDriveAuth(false);
        syncAuthLiveFlag();
      },
      (u) => {
        setDriveUser(u || null);
        setNeedsDriveAuth(true);
        syncAuthLiveFlag();
      }
    );
    const handleSessionEvent = () => {
      syncAuthLiveFlag();
    };
    window.addEventListener(DRIVE_SESSION_CHANGE_EVENT, handleSessionEvent);
    return () => {
      unsubscribe();
      window.removeEventListener(DRIVE_SESSION_CHANGE_EVENT, handleSessionEvent);
    };
  }, []);

  // Subscribe to Team Membership & Live Shared Workspace when signed in
  useEffect(() => {
    if (!driveUser) {
      setTeamMemberRecord(null);
      setSharedWorkspaceDoc(null);
      return;
    }

    let unsubMember: (() => void) | null = null;
    let unsubWorkspace: (() => void) | null = null;
    const isMaster = isMasterAdminEmail(driveUser.email);

    const startWorkspaceSubscription = () => {
      if (unsubWorkspace) return;
      unsubWorkspace = subscribeToMasterWorkspace((docData) => {
        setSharedWorkspaceDoc(docData);
        if (
          !docData ||
          isFullCleanupInFlightRef.current ||
          isExplicitRestoreInFlightRef.current ||
          (lastExplicitRestoreAtRef.current > 0 &&
            Date.now() - lastExplicitRestoreAtRef.current < 15000)
        ) {
          return;
        }

        const payload = convertSharedDocToBackupPayload(docData);
        const sig = JSON.stringify({
          p: payload.projects,
          s: payload.screenplaysByProject,
          t: payload.tasks,
          m: payload.moduleRecords,
          b: payload.bin,
          sn: payload.studioName,
          dm: payload.defaultMargin,
          de: payload.draftEdgeShadow,
        });

        if (sig !== lastRemoteSyncSignatureRef.current) {
          lastRemoteSyncSignatureRef.current = sig;
          isApplyingRemoteSnapshotRef.current = true;
          applyRestoredWorkspacePayload(payload);
          setTimeout(() => {
            isApplyingRemoteSnapshotRef.current = false;
          }, 150);
        }
      });
    };

    if (isMaster) {
      startWorkspaceSubscription();
    }

    unsubMember = subscribeToUserMembership(driveUser.uid, (member) => {
      setTeamMemberRecord(member);
      if (member && member.status === 'active') {
        startWorkspaceSubscription();
      }
    });

    return () => {
      if (unsubMember) unsubMember();
      if (unsubWorkspace) unsubWorkspace();
    };
  }, [driveUser?.uid, driveUser?.email, firebaseAuthReadyTick]);

  // Real-time Firestore cross-device sync for Master Admin: Team Users, Access Keys, and Custom Roles
  useEffect(() => {
    const activeAuthUser = sharedFirebaseAuth.currentUser;
    if (!activeAuthUser || !isMasterAdminEmail(activeAuthUser.email)) {
      return;
    }

    let isCancelled = false;
    let userBackfillChain: Promise<void> = Promise.resolve();
    let keyBackfillChain: Promise<void> = Promise.resolve();
    let presetBackfillChain: Promise<void> = Promise.resolve();

    const enqueueUserUploads = (toUpload: TeamUserAccount[]) => {
      if (toUpload.length === 0) return;
      userBackfillChain = userBackfillChain.then(async () => {
        for (const u of toUpload) {
          if (isCancelled) return;
          const cleanId = u.userId.trim().toUpperCase();
          const versionKey = `${cleanId}:${u.updatedAtIso || ''}:${u.passwordHash || ''}:${u.accessKey || ''}`;
          if (!cleanId || backfilledFirestoreUsersRef.current.has(versionKey)) continue;
          backfilledFirestoreUsersRef.current.add(versionKey);
          const res = await syncTeamUserCredentialToFirestoreWithStatus(activeAuthUser, u);
          if (!res.ok) {
            backfilledFirestoreUsersRef.current.delete(versionKey);
          }
        }
      });
    };

    const unsubUsers = subscribeToMasterTeamUsersFromFirestore(activeAuthUser, (cloudUsers) => {
      const now = Date.now();
      const recentDelIds: string[] = [];
      recentlyDeletedFirestoreUserIdsRef.current.forEach((ts, id) => {
        if (now - ts < 15000) {
          recentDelIds.push(id);
        } else {
          recentlyDeletedFirestoreUserIdsRef.current.delete(id);
        }
      });

      const reconciled = reconcileFirestoreMasterTeamUsers(
        createdTeamUsersRef.current,
        cloudUsers,
        {
          localDeletedIds: deletedUserIdsRef.current,
          recentlyDeletedIds: recentDelIds,
        }
      );

      activeFirestoreUserIdsRef.current = new Set(reconciled.activeCloudIds);

      if (reconciled.revivedUserIds.length > 0) {
        const revivedSet = new Set(reconciled.revivedUserIds);
        const nextDel = deletedUserIdsRef.current.filter((id) => !revivedSet.has(id));
        deletedUserIdsRef.current = nextDel;
        setDeletedUserIds(nextDel);
        try {
          localStorage.setItem('filmstudio_deleted_user_ids_v1', JSON.stringify(nextDel));
        } catch {
          // Ignore storage errors
        }
      }

      const prevUsers = createdTeamUsersRef.current;
      if (JSON.stringify(prevUsers) !== JSON.stringify(reconciled.users)) {
        createdTeamUsersRef.current = reconciled.users;
        setCreatedTeamUsers(reconciled.users);
        try {
          localStorage.setItem(
            'filmstudio_created_team_users_v1',
            JSON.stringify(reconciled.users)
          );
        } catch {
          // Ignore storage errors
        }
        if (cloudUsers.length > 0) {
          fetch('/api/team-users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ users: reconciled.users }),
          }).catch(() => {});
        }
      }

      if (reconciled.toUploadToCloud.length > 0) {
        enqueueUserUploads(reconciled.toUploadToCloud);
      }
    });

    const unsubKeys = subscribeToMasterAccessKeysFromFirestore(activeAuthUser, (cloudKeys) => {
      const prevKeys = accessKeysRef.current;
      const mergedRes = mergeSyncedMasterAccessKeys({
        localKeys: prevKeys,
        serverKeys: cloudKeys,
        localDeletedCodes: deletedKeyCodesRef.current,
        serverDeletedCodes: [],
      });

      if (mergedRes.keys.length > 0 && JSON.stringify(prevKeys) !== JSON.stringify(mergedRes.keys)) {
        accessKeysRef.current = mergedRes.keys;
        setAccessKeys(mergedRes.keys);
        try {
          localStorage.setItem(
            'filmstudio_master_access_keys_v1',
            JSON.stringify(mergedRes.keys)
          );
        } catch {
          // Ignore storage errors
        }
        if (cloudKeys.length > 0) {
          fetch('/api/team-keys', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keys: mergedRes.keys }),
          }).catch(() => {});
        }
      }

      if (mergedRes.missingOnServer.length > 0) {
        const keysToPush = mergedRes.missingOnServer;
        keyBackfillChain = keyBackfillChain.then(async () => {
          for (const k of keysToPush) {
            if (isCancelled) return;
            const code = k.keyCode.trim().toUpperCase();
            if (!code || backfilledFirestoreKeysRef.current.has(code)) continue;
            backfilledFirestoreKeysRef.current.add(code);
            const ok = await saveMasterAccessKeyToFirestore(activeAuthUser, k).catch(() => false);
            if (!ok) {
              backfilledFirestoreKeysRef.current.delete(code);
            }
          }
        });
      }
    });

    const unsubPresets = subscribeToPermissionPresetsFromFirestore(activeAuthUser, (cloudPresets) => {
      let presetsToPush: CustomPermissionPreset[] = [];
      setPermissionPresets((prev) => {
        const merged = mergePermissionPresets(prev, cloudPresets, deletedPresetIdsRef.current);
        const cloudIds = new Set(cloudPresets.map((p) => p.id));
        presetsToPush = merged.filter((p) => !p.isSystemDefault && !cloudIds.has(p.id));

        const changed = JSON.stringify(prev) !== JSON.stringify(merged);
        if (changed) {
          try {
            localStorage.setItem('filmstudio_permission_presets_v1', JSON.stringify(merged));
          } catch {
            // Ignore storage errors
          }
          if (cloudPresets.length > 0) {
            fetch('/api/permission-presets', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ presets: merged }),
            }).catch(() => {});
          }
          return merged;
        }
        return prev;
      });

      if (presetsToPush.length > 0) {
        const queued = presetsToPush;
        presetBackfillChain = presetBackfillChain.then(async () => {
          for (const p of queued) {
            if (isCancelled) return;
            if (backfilledFirestorePresetsRef.current.has(p.id)) continue;
            backfilledFirestorePresetsRef.current.add(p.id);
            const ok = await savePermissionPresetToFirestore(activeAuthUser, p).catch(() => false);
            if (!ok) {
              backfilledFirestorePresetsRef.current.delete(p.id);
            }
          }
        });
      }
    });

    return () => {
      isCancelled = true;
      unsubUsers();
      unsubKeys();
      unsubPresets();
    };
  }, [driveUser?.uid, driveUser?.email, firebaseAuthReadyTick]);

  // Debounced live push to Firestore when Master or an active Team Member edits workspace data
  useEffect(() => {
    if (!driveUser || !sharedWorkspaceDoc) return;
    if (isApplyingRemoteSnapshotRef.current) return;

    const isMaster = isMasterAdminEmail(driveUser.email);
    const isActiveMember =
      isMaster || (teamMemberRecord && teamMemberRecord.status === 'active');
    if (!isActiveMember) return;

    const currentSig = JSON.stringify({
      p: projects,
      s: screenplaysByProject,
      t: tasks,
      m: moduleRecords,
      b: bin,
      sn: studioName,
      dm: defaultMargin,
      de: draftEdgeShadow,
    });

    if (currentSig === lastRemoteSyncSignatureRef.current) return;

    const timer = setTimeout(() => {
      lastRemoteSyncSignatureRef.current = currentSig;
      const memberName =
        teamMemberRecord?.displayName ||
        driveUser.displayName ||
        (isMaster ? 'Master Admin' : 'Team Member');
      const memberRole = isMaster
        ? 'Master Admin'
        : teamMemberRecord?.role || 'Team Member';

      pushWorkspaceChangesToTeam(
        driveUser,
        memberName,
        memberRole,
        buildCurrentWorkspacePayload()
      ).catch(() => {
        // Handled by Firestore error logger
      });
    }, 650);

    return () => clearTimeout(timer);
  }, [
    projects,
    screenplaysByProject,
    tasks,
    moduleRecords,
    bin,
    studioName,
    defaultMargin,
    draftEdgeShadow,
    driveUser,
    teamMemberRecord,
    sharedWorkspaceDoc,
  ]);

  const buildCurrentWorkspacePayload = (): WorkspaceBackupPayload => {
    const cleanModuleRecords = moduleRecords.filter(
      (r) => r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID
    );
    const relayRecord = buildFirestoreRollingChatRelayRecord(teamChatsArchive);
    return {
      schemaVersion: '1.0',
      syncedAt: new Date().toISOString(),
      studioName,
      defaultMargin,
      draftEdgeShadow,
      projects,
      screenplaysByProject,
      tasks,
      moduleRecords: [...cleanModuleRecords, relayRecord],
      deletedProjectIds,
      deletedModuleRecordIds,
      pendingDriveTrashIds,
      activityRecorders,
      teamChatsArchive,
      bin,
    };
  };

  /**
   * Builds a strictly workspace-only backup payload (Projects, Screenplays, Docs,
   * Breakdown, Visualize, Plan, Shoot, Tasks, Activity Recorders, Bin) with
   * Team Chats stripped out — used exclusively by Drive & Cloud Sync.
   */
  const buildWorkspaceOnlyBackupPayload = (): WorkspaceBackupPayload =>
    stripTeamChatsFromWorkspacePayload(buildCurrentWorkspacePayload());

  const applyRestoredWorkspacePayload = async (
    payload: WorkspaceBackupPayload,
    options?: { isExplicitRestore?: boolean; preserveTeamChats?: boolean }
  ): Promise<void> => {
    if (!payload || !Array.isArray(payload.projects)) {
      showToast('Invalid workspace backup file', 'error');
      return;
    }
    const isExplicitRestore = Boolean(options?.isExplicitRestore);
    const preserveTeamChats = Boolean(options?.preserveTeamChats);
    if (isExplicitRestore) {
      isExplicitRestoreInFlightRef.current = true;
      lastExplicitRestoreAtRef.current = Date.now();
    }

    try {
      const restoredProjectIdSet = new Set(
        (payload.projects || []).map((p) => String(p?.id || '').trim()).filter(Boolean)
      );
      const nextDeletedProjectIds = isExplicitRestore
        ? (Array.isArray(payload.deletedProjectIds) ? payload.deletedProjectIds : []).filter(
            (id) => !restoredProjectIdSet.has(String(id || '').trim())
          )
        : mergeDeletedIdLists(
            deletedProjectIdsRef.current,
            payload.deletedProjectIds
          ).filter((id) => !restoredProjectIdSet.has(String(id || '').trim()));
      deletedProjectIdsRef.current = nextDeletedProjectIds;
      setDeletedProjectIds(nextDeletedProjectIds);

      const finalProjects = isExplicitRestore
        ? payload.projects
        : payload.projects.filter(
            (p) => p && p.id && !nextDeletedProjectIds.includes(String(p.id).trim())
          );
      setProjects(finalProjects);
      syncReconciledKeysAndUsers(finalProjects, nextDeletedProjectIds);
      if (isExplicitRestore) {
        setCurrentProjectId((prevId) => {
          if (!prevId) return prevId;
          return finalProjects.some((p) => p.id === prevId)
            ? prevId
            : finalProjects[0]?.id || null;
        });
      }
      const nextScreenplays = payload.screenplaysByProject
        ? isExplicitRestore
          ? payload.screenplaysByProject
          : mergeScreenplaysByProject(screenplaysByProject, payload.screenplaysByProject)
        : screenplaysByProject;
      if (payload.screenplaysByProject) {
        setScreenplaysByProject(nextScreenplays);
      }
      const nextTasks = Array.isArray(payload.tasks) ? payload.tasks : tasks;
      if (Array.isArray(payload.tasks)) {
        setTasks(payload.tasks);
      }
      const nextActivityRecorders = Array.isArray(payload.activityRecorders)
        ? payload.activityRecorders
        : activityRecorders;
      if (Array.isArray(payload.activityRecorders)) {
        setActivityRecorders(payload.activityRecorders);
      }

      const restoredDeletedIds = isExplicitRestore
        ? Array.isArray(payload.deletedModuleRecordIds)
          ? payload.deletedModuleRecordIds
          : []
        : mergeDeletedIdLists(
            deletedModuleRecordIdsRef.current,
            payload.deletedModuleRecordIds
          );
      if (
        restoredDeletedIds.length !== deletedModuleRecordIdsRef.current.length ||
        isExplicitRestore
      ) {
        deletedModuleRecordIdsRef.current = restoredDeletedIds;
        setDeletedModuleRecordIds(restoredDeletedIds);
      }

      const nextPendingDriveTrashIds = Array.isArray(payload.pendingDriveTrashIds)
        ? payload.pendingDriveTrashIds
        : isExplicitRestore
        ? []
        : pendingDriveTrashIdsRef.current;
      if (Array.isArray(payload.pendingDriveTrashIds) || isExplicitRestore) {
        pendingDriveTrashIdsRef.current = nextPendingDriveTrashIds;
        setPendingDriveTrashIds(nextPendingDriveTrashIds);
      }

      let restoredChatsArchive = teamChatsArchiveRef.current;
      let hasRestoredChats = false;
      let filteredRecords: ModuleRecord[] | null = null;
      if (Array.isArray(payload.moduleRecords)) {
        const deletedSet = new Set(restoredDeletedIds);
        filteredRecords = payload.moduleRecords.filter(
          (r) => r && r.id && !deletedSet.has(String(r.id))
        );
      }

      let finalModuleRecords = moduleRecords;
      if (preserveTeamChats) {
        // Strictly workspace-only restore: keep current Team Chats & live chat relay completely untouched
        const currentRelay = moduleRecords.find(
          (r) =>
            r.id === TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID ||
            r.id === 'mod-team-chats-live-relay-v1'
        );
        if (filteredRecords) {
          const withoutRelay = filteredRecords.filter(
            (r) =>
              r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID &&
              r.id !== 'mod-team-chats-live-relay-v1' &&
              r.category !== 'Team Chats'
          );
          finalModuleRecords = currentRelay
            ? [...withoutRelay, currentRelay]
            : withoutRelay;
          setModuleRecords(finalModuleRecords);
        }
      } else if (isExplicitRestore) {
        const extractedChats = extractTeamChatsArchiveFromBackupJson(payload);
        if (extractedChats) {
          restoredChatsArchive = restoreTeamChatArchive(
            teamChatsArchiveRef.current,
            extractedChats
          );
          hasRestoredChats = true;
        }
        if (filteredRecords) {
          const withoutRelay = filteredRecords.filter(
            (r) =>
              r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID &&
              r.id !== 'mod-team-chats-live-relay-v1'
          );
          finalModuleRecords = hasRestoredChats
            ? [...withoutRelay, buildFirestoreRollingChatRelayRecord(restoredChatsArchive)]
            : filteredRecords;
          setModuleRecords(finalModuleRecords);
        }
      } else {
        if (filteredRecords) {
          finalModuleRecords = filteredRecords;
          setModuleRecords(filteredRecords);
          restoredChatsArchive = extractAndMergeChatRelayFromModuleRecords(
            restoredChatsArchive,
            filteredRecords
          );
          hasRestoredChats = true;
        }
        if (payload.teamChatsArchive && Array.isArray(payload.teamChatsArchive.channels)) {
          restoredChatsArchive = mergeTeamChatArchives(
            restoredChatsArchive,
            payload.teamChatsArchive
          );
          hasRestoredChats = true;
        }
      }

      if (hasRestoredChats && !preserveTeamChats) {
        teamChatsArchiveRef.current = restoredChatsArchive;
        setTeamChatsArchive(restoredChatsArchive);
        syncTeamChatsSideEffects(restoredChatsArchive, {
          restoreMode: isExplicitRestore,
          skipServerPost: isExplicitRestore,
        });
      }
      const nextBin = Array.isArray(payload.bin) ? payload.bin : bin;
      if (Array.isArray(payload.bin)) {
        setBin(payload.bin);
      }
      const nextStudioName = payload.studioName || studioName;
      if (payload.studioName) {
        setStudioName(payload.studioName);
      }
      const nextDefaultMargin = payload.defaultMargin || defaultMargin;
      if (payload.defaultMargin) {
        setDefaultMargin(payload.defaultMargin);
      }
      const nextDraftEdgeShadow =
        typeof payload.draftEdgeShadow === 'boolean'
          ? payload.draftEdgeShadow
          : draftEdgeShadow;
      if (typeof payload.draftEdgeShadow === 'boolean') {
        setDraftEdgeShadow(payload.draftEdgeShadow);
      }

      if (isExplicitRestore) {
        const nextCleanup: CleanupTimestamps = { ...(cleanupTimestampsRef.current || {}) };
        delete nextCleanup.projects;
        delete nextCleanup.media;
        delete nextCleanup.tasks;
        if (!preserveTeamChats) {
          delete nextCleanup.chats;
        }
        cleanupTimestampsRef.current = nextCleanup;
        setCleanupTimestamps(nextCleanup);
        try {
          localStorage.setItem(CLEANUP_TIMESTAMPS_STORAGE_KEY, JSON.stringify(nextCleanup));
        } catch {}

        const effectiveChatsForLocal = preserveTeamChats
          ? teamChatsArchiveRef.current
          : hasRestoredChats
          ? restoredChatsArchive
          : payload.teamChatsArchive || teamChatsArchiveRef.current;

        const restoredPayloadForServer: WorkspaceBackupPayload = {
          schemaVersion: payload.schemaVersion || '2.0',
          studioName: nextStudioName,
          defaultMargin: nextDefaultMargin,
          draftEdgeShadow: nextDraftEdgeShadow,
          projects: payload.projects,
          screenplaysByProject: nextScreenplays,
          tasks: nextTasks,
          moduleRecords: finalModuleRecords,
          deletedProjectIds: deletedProjectIdsRef.current,
          deletedModuleRecordIds: restoredDeletedIds,
          pendingDriveTrashIds: nextPendingDriveTrashIds,
          activityRecorders: nextActivityRecorders,
          teamChatsArchive: effectiveChatsForLocal,
          bin: nextBin,
          cleanupTimestamps: nextCleanup,
          syncedAt: new Date().toISOString(),
        };

        try {
          localStorage.setItem(
            'filmstudio_full_workspace_v1',
            JSON.stringify(restoredPayloadForServer)
          );
        } catch {
          // Never remove restored projects on localStorage quota error — save a compact copy instead
          try {
            const compactRestored = buildCompactLocalWorkspacePayload(restoredPayloadForServer);
            localStorage.setItem('filmstudio_full_workspace_v1', JSON.stringify(compactRestored));
          } catch {
            try {
              const ultraCompact = buildCompactLocalWorkspacePayload(restoredPayloadForServer, {
                stripInlineThumbnails: true,
              });
              localStorage.setItem('filmstudio_full_workspace_v1', JSON.stringify(ultraCompact));
            } catch {}
          }
        }

        const restoredBaseSig = computeWorkspaceSyncSignature({
          projects: restoredPayloadForServer.projects,
          screenplaysByProject: restoredPayloadForServer.screenplaysByProject,
          tasks: restoredPayloadForServer.tasks,
          moduleRecords: restoredPayloadForServer.moduleRecords,
          activityRecorders: restoredPayloadForServer.activityRecorders,
          studioName: restoredPayloadForServer.studioName,
          defaultMargin: restoredPayloadForServer.defaultMargin,
          draftEdgeShadow: restoredPayloadForServer.draftEdgeShadow,
        });
        const restoredChatMsgTotal = Object.values(
          restoredPayloadForServer.teamChatsArchive?.messagesByChannel || {}
        ).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
        lastRemoteSyncSignatureRef.current = `${restoredBaseSig}|chats:${
          restoredPayloadForServer.teamChatsArchive?.exportedAt || ''
        }:${restoredPayloadForServer.teamChatsArchive?.restoredAt || 0}:${
          restoredPayloadForServer.teamChatsArchive?.channels?.length || 0
        }:${restoredChatMsgTotal}|delMod:${restoredDeletedIds.length}:${
          restoredDeletedIds[restoredDeletedIds.length - 1] || ''
        }|drvTrash:${nextPendingDriveTrashIds.length}`;

        try {
          const restoreRes = await fetch('/api/workspace', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              workspace: restoredPayloadForServer,
              restoreMode: true,
              workspaceOnly: preserveTeamChats,
            }),
          });
          if (restoreRes.ok) {
            const restoreJson = await restoreRes.json().catch(() => null);
            const serverRestoredAt = Number(
              restoreJson?.workspace?.restoredAt || Date.now()
            );
            lastAppliedWorkspaceRestoredAtRef.current = Math.max(
              lastAppliedWorkspaceRestoredAtRef.current,
              serverRestoredAt
            );
          }
          lastExplicitRestoreAtRef.current = Date.now();
        } catch {
          // Local browser state is already restored even if offline
        }
      }
    } finally {
      if (isExplicitRestore) {
        lastExplicitRestoreAtRef.current = Date.now();
        setTimeout(() => {
          isExplicitRestoreInFlightRef.current = false;
        }, 450);
      }
    }
  };

  const handleCheckCloudBackup = async (tokenOverride?: string) => {
    const token = tokenOverride || (await getAccessToken());
    if (!token) {
      setNeedsDriveAuth(true);
      return;
    }
    setIsDriveSyncing(true);
    setCloudCheckError(null);
    try {
      const resolved = await resolveBestDriveWorkspaceBackup(token);
      setCloudFileInfo(resolved.fileInfo);
      setCloudPreviewPayload(resolved.payload);
      setCloudRecoveredFromProjectFolders(resolved.recoveredFromProjectFolders);
      if (resolved.fileInfo && !resolved.payload) {
        setCloudCheckError(
          'Found a backup file in Google Drive, but could not parse its contents. Click refresh to retry.'
        );
      } else if (resolved.payload) {
        // Automatically hydrate real project(s) from Google Drive when the app currently has 0 projects
        const autoHydrate = shouldAutoHydrateFromDriveBackup({
          currentProjects: projectsRef.current,
          drivePayload: resolved.payload,
          cleanupTimestamps: cleanupTimestampsRef.current,
        });
        if (autoHydrate.shouldHydrate) {
          await applyRestoredWorkspacePayload(resolved.payload, {
            isExplicitRestore: true,
            preserveTeamChats: true,
          });
          showToast(
            `Restored ${resolved.payload.projects.length} project${
              resolved.payload.projects.length !== 1 ? 's' : ''
            } from your Google Drive automatically!`,
            'success'
          );
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'Could not check Google Drive backup';
      setCloudCheckError(msg);
      showToast(msg, 'error');
    } finally {
      setIsDriveSyncing(false);
    }
  };

  // Auto-check Google Drive workspace backup as soon as Master single Google Sign-In session is active
  useEffect(() => {
    if (
      driveUser &&
      !needsDriveAuth &&
      !cloudFileInfo &&
      !cloudPreviewPayload &&
      !isDriveSyncing &&
      !cloudCheckError
    ) {
      void handleCheckCloudBackup();
    }
  }, [
    driveUser,
    needsDriveAuth,
    cloudFileInfo,
    cloudPreviewPayload,
    isDriveSyncing,
    cloudCheckError,
  ]);

  const handleGoogleLogin = async (): Promise<{ valid: boolean; error?: string }> => {
    setIsDriveLoggingIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        const check = validateMasterGoogleSignInEmail(res.user.email);
        if (!check.valid) {
          await logoutGoogle();
          setDriveUser(null);
          setNeedsDriveAuth(true);
          showToast(check.error, 'error');
          return { valid: false, error: check.error };
        }

        setDriveUser(res.user);
        setNeedsDriveAuth(false);
        const liveNow = isFirebaseCloudSyncActive();
        setIsCloudSyncLive(liveNow);
        if (liveNow) {
          setFirebaseAuthReadyTick((t) => t + 1);
        }
        const masterSession: ActiveTeamUserSession = {
          userId: 'MASTER-01',
          displayName: res.user.displayName || 'Dhinakaran',
          email: res.user.email || MASTER_ADMIN_EMAIL,
          role: 'Master Admin',
          permission: 'full',
          accessKey: sharedWorkspaceDoc?.activeAccessKey || 'FS-TEAM-2026',
          mustChangePassword: false,
          loggedInAtIso: new Date().toISOString(),
        };
        setActiveTeamSession(masterSession);
        try {
          localStorage.setItem(
            'filmstudio_active_team_session_v1',
            JSON.stringify(masterSession)
          );
        } catch {
          // Ignore storage errors
        }
        showToast(
          liveNow
            ? `Signed in as Master Account (${res.user.email}) — Cloud Sync Active across Mobile & Desktop!`
            : `Signed in as Master Account (${res.user.email}) — Studio & Profile updated!`,
          'success'
        );
        if (showLoginScreen) {
          setShowLoginScreen(false);
          setShowSplash(true);
        }
        await handleCheckCloudBackup(res.accessToken);
        return { valid: true };
      }
      const cancelledMsg =
        'Google Sign-In was cancelled before completion. Click Sign in with Google whenever you are ready.';
      showToast(cancelledMsg, 'warn');
      return { valid: false, error: cancelledMsg };
    } catch (err: any) {
      const rawMsg = String(err?.message || '');
      if (rawMsg.startsWith('UNAUTHORIZED_MASTER:')) {
        const cleanError = rawMsg.replace('UNAUTHORIZED_MASTER:', '').trim();
        showToast(cleanError, 'error');
        return { valid: false, error: cleanError };
      }
      if (rawMsg.startsWith('POPUP_BLOCKED:')) {
        const cleanError = rawMsg.replace('POPUP_BLOCKED:', '').trim();
        showToast(cleanError, 'warn');
        return { valid: false, error: cleanError };
      }
      const fallbackError =
        'Google Sign-In was cancelled or failed. Only info.dhinakaran@gmail.com is authorized to sign in as Master User.';
      showToast(fallbackError, 'warn');
      return { valid: false, error: fallbackError };
    } finally {
      setIsDriveLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logoutGoogle();
    setDriveUser(null);
    setNeedsDriveAuth(true);
    setIsCloudSyncLive(false);
    setTeamMemberRecord(null);
    setSharedWorkspaceDoc(null);
    setCloudFileInfo(null);
    setCloudPreviewPayload(null);
    setCloudCheckError(null);
    setCloudRecoveredFromProjectFolders(false);
    showToast('Signed out of Google Account', 'warn');
  };

  const handleCreateOrRotateAccessKey = async (
    customKey: string,
    label = 'Project Access Key',
    projectIds: string[] = projects.map((p) => p.id)
  ) => {
    const check = validateCreateAccessKeyInput({
      keyCode: customKey,
      label,
      projectIds,
    });
    if (!check.valid) {
      showToast(check.error, 'warn');
      return;
    }
    const nowIso = new Date().toISOString();
    const newRecord: MasterAccessKeyRecord = {
      keyCode: check.normalizedKey,
      label: check.normalizedLabel,
      projectIds: check.normalizedProjectIds,
      active: true,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    // Un-delete if re-creating a previously deleted key
    setDeletedKeyCodes((prev) =>
      prev.filter((c) => c.toUpperCase() !== newRecord.keyCode)
    );

    setAccessKeys((prev) => {
      const next = [
        newRecord,
        ...prev.filter((k) => k.keyCode.toUpperCase() !== newRecord.keyCode),
      ];
      try {
        localStorage.setItem('filmstudio_master_access_keys_v1', JSON.stringify(next));
      } catch {}
      return next;
    });

    fetch('/api/team-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: newRecord }),
    }).catch(() => {});

    if (!driveUser) {
      showToast(
        `Created Team Access Key "${newRecord.keyCode}" linked to ${newRecord.projectIds.length} project(s)!`,
        'success'
      );
      return;
    }
    setIsTeamBusy(true);
    try {
      const savedKey = await initializeOrRotateMasterAccessKey(
        driveUser,
        newRecord.keyCode,
        buildCurrentWorkspacePayload(),
        sharedWorkspaceDoc
      );
      await saveMasterAccessKeyToFirestore(driveUser, newRecord).catch(() => {});
      showToast(
        `Team Access Key "${savedKey}" saved & linked to ${newRecord.projectIds.length} project(s)!`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not save Team Access Key', 'error');
    } finally {
      setIsTeamBusy(false);
    }
  };

  const handleToggleKeyProjectLink = (keyCode: string, projectId: string) => {
    const cleanCode = keyCode.trim().toUpperCase();
    let updatedKey: MasterAccessKeyRecord | null = null;
    setAccessKeys((prev) => {
      const next = prev.map((k) => {
        if (k.keyCode.toUpperCase() !== cleanCode) return k;
        const exists = k.projectIds.includes(projectId);
        if (exists && k.projectIds.length <= 1) {
          showToast('A Team Access Key must remain linked to at least 1 project.', 'warn');
          return k;
        }
        const nextProjectIds = exists
          ? k.projectIds.filter((id) => id !== projectId)
          : [...k.projectIds, projectId];
        updatedKey = {
          ...k,
          projectIds: nextProjectIds,
          updatedAtIso: new Date().toISOString(),
        };
        return updatedKey;
      });
      accessKeysRef.current = next;
      try {
        localStorage.setItem('filmstudio_master_access_keys_v1', JSON.stringify(next));
      } catch {}
      return next;
    });

    if (updatedKey) {
      const keyToSave: MasterAccessKeyRecord = updatedKey;
      fetch('/api/team-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: keyToSave }),
      }).catch(() => {});
      if (driveUser && isMasterAdminEmail(driveUser.email)) {
        saveMasterAccessKeyToFirestore(driveUser, keyToSave).catch(() => {});
      }

      // Propagate updated project links to all users assigned this Access Key
      setCreatedTeamUsers((prevUsers) => {
        const propagated = propagateAccessKeyProjectsToUsers(
          prevUsers,
          cleanCode,
          keyToSave.projectIds
        );
        if (propagated !== prevUsers) {
          createdTeamUsersRef.current = propagated;
          try {
            localStorage.setItem(
              'filmstudio_created_team_users_v1',
              JSON.stringify(propagated)
            );
          } catch {}
          const affected = propagated.filter(
            (u) => String(u?.accessKey || '').trim().toUpperCase() === cleanCode
          );
          if (affected.length > 0) {
            fetch('/api/team-users', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ users: affected, forceOverwrite: true }),
            }).catch(() => {});
            if (driveUser && isMasterAdminEmail(driveUser.email)) {
              affected.forEach((u) => {
                saveTeamUserCredentialToFirestore(driveUser, u).catch(() => {});
              });
            }
          }
        }
        return propagated;
      });
    }
  };

  const handleToggleAccessKeyActive = (keyCode: string) => {
    const cleanCode = keyCode.trim().toUpperCase();
    let updatedKey: MasterAccessKeyRecord | null = null;
    setAccessKeys((prev) => {
      const next = prev.map((k) => {
        if (k.keyCode.toUpperCase() !== cleanCode) return k;
        updatedKey = {
          ...k,
          active: !k.active,
          status: !k.active ? 'active' : 'revoked',
          updatedAtIso: new Date().toISOString(),
        };
        return updatedKey;
      });
      accessKeysRef.current = next;
      try {
        localStorage.setItem('filmstudio_master_access_keys_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    if (updatedKey) {
      const keyToSave: MasterAccessKeyRecord = updatedKey;
      fetch('/api/team-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: keyToSave }),
      }).catch(() => {});
      if (driveUser && isMasterAdminEmail(driveUser.email)) {
        saveMasterAccessKeyToFirestore(driveUser, keyToSave).catch(() => {});
      }
      showToast(
        `Access Key ${keyToSave.keyCode} is now ${keyToSave.active ? 'ACTIVE' : 'REVOKED'}`,
        keyToSave.active ? 'success' : 'warn'
      );
    }
  };

  const handleDeleteAccessKey = (keyCode: string) => {
    const cleanCode = keyCode.trim().toUpperCase();
    setDeletedKeyCodes((prev) => Array.from(new Set([...prev, cleanCode])));
    setAccessKeys((prev) => {
      const next = prev.filter((k) => k.keyCode.toUpperCase() !== cleanCode);
      accessKeysRef.current = next;
      try {
        localStorage.setItem('filmstudio_master_access_keys_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    fetch(`/api/team-keys/${encodeURIComponent(cleanCode)}`, {
      method: 'DELETE',
    }).catch(() => {});
    if (driveUser && isMasterAdminEmail(driveUser.email)) {
      deleteMasterAccessKeyFromFirestore(driveUser, cleanCode).catch(() => {});
    }
    showToast(`Deleted Team Access Key ${cleanCode}`, 'warn');
  };

  const handleCreateTeamUserAccount = async (input: {
    userId: string;
    displayName: string;
    email: string;
    role: string;
    permission: TeamPermissionLevel;
    accountType?: TeamAccountType;
    expiresAtIso?: string;
    password: string;
    accessKey: string;
    allowedProjectIds?: string[];
    groupId?: string;
    groupName?: string;
    permissionPresetId?: string;
    permissionPresetName?: string;
    mustChangePassword: boolean;
  }) => {
    const check = validateCreateTeamUserInput(input, createdTeamUsers);
    if (!check.valid) {
      showToast(check.error, 'warn');
      return null;
    }
    const matchedKey = accessKeys.find(
      (k) => k.keyCode.toUpperCase() === check.normalizedKey
    );
    const resolvedProjectIds =
      input.allowedProjectIds && input.allowedProjectIds.length > 0
        ? input.allowedProjectIds
        : matchedKey?.projectIds || projects.map((p) => p.id);

    const isGuest = check.normalizedAccountType === 'guest';
    const selectedPresetForUser = isGuest
      ? permissionPresets.find((p) => p.id === 'perm-guest-investor') ||
        DEFAULT_PERMISSION_PRESETS.find((p) => p.id === 'perm-guest-investor')
      : (input.permissionPresetId
          ? permissionPresets.find((p) => p.id === input.permissionPresetId)
          : undefined) ||
        permissionPresets.find((p) => p.baseLevel === check.normalizedPermission);

    const nowIso = new Date().toISOString();
    const newAccount: TeamUserAccount = {
      userId: check.normalizedUserId,
      displayName: check.normalizedName,
      email: check.normalizedEmail,
      role: check.normalizedRole,
      permission: isGuest
        ? 'view'
        : selectedPresetForUser?.baseLevel || check.normalizedPermission,
      accountType: check.normalizedAccountType,
      expiresAtIso: isGuest ? check.normalizedExpiresAtIso : undefined,
      tempPassword: check.normalizedPassword,
      passwordHash: hashTeamPassword(
        check.normalizedUserId,
        check.normalizedPassword
      ),
      mustChangePassword: isGuest ? false : input.mustChangePassword,
      accessKey: check.normalizedKey,
      allowedProjectIds: resolvedProjectIds,
      groupId: isGuest ? undefined : input.groupId,
      groupName: isGuest ? undefined : input.groupName,
      permissionPresetId: isGuest
        ? 'perm-guest-investor'
        : selectedPresetForUser?.id || input.permissionPresetId,
      permissionPresetName: isGuest
        ? selectedPresetForUser?.name || 'Guest / Client / Investor'
        : selectedPresetForUser?.name || input.permissionPresetName,
      assignedPresetSnapshot: buildAssignedPresetSnapshot(selectedPresetForUser),
      status: 'active',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    const linkedProjectsLabel = resolvedProjectIds
      .map((pid) => projects.find((p) => p.id === pid)?.name)
      .filter(Boolean)
      .join(', ');
    const loginLink = buildTeamUserLoginLink(PUBLIC_SHARED_APP_URL, newAccount);
    const emailDraft = buildTeamUserEmailDraft({
      studioName,
      masterEmail: driveUser?.email || MASTER_ADMIN_EMAIL,
      user: newAccount,
      loginLink,
      linkedProjectsLabel: linkedProjectsLabel || undefined,
    });

    setIsTeamBusy(true);
    try {
      const cleanNewId = newAccount.userId.trim().toUpperCase();
      recentlyDeletedFirestoreUserIdsRef.current.delete(cleanNewId);
      const previousAccount = createdTeamUsersRef.current.find(
        (u) => u.userId.toUpperCase() === cleanNewId
      );

      setDeletedUserIds((prev) => {
        const nextDel = prev.filter((id) => id !== cleanNewId);
        deletedUserIdsRef.current = nextDel;
        return nextDel;
      });
      try {
        const rawDel = localStorage.getItem('filmstudio_deleted_user_ids_v1');
        if (rawDel) {
          const p = JSON.parse(rawDel);
          if (Array.isArray(p)) {
            const nextDel = p.filter((d: any) => String(d).trim().toUpperCase() !== cleanNewId);
            localStorage.setItem('filmstudio_deleted_user_ids_v1', JSON.stringify(nextDel));
          }
        }
      } catch {
        // Ignore storage error
      }

      const nextUsersList = [
        newAccount,
        ...createdTeamUsersRef.current.filter(
          (u) => u.userId.toUpperCase() !== cleanNewId
        ),
      ];
      createdTeamUsersRef.current = nextUsersList;
      setCreatedTeamUsers(nextUsersList);
      try {
        localStorage.setItem('filmstudio_created_team_users_v1', JSON.stringify(nextUsersList));
      } catch {}

      const syncTasks: Promise<unknown>[] = [
        fetch('/api/team-users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user: newAccount }),
        }).then((r) => r.ok),
      ];

      if (selectedPresetForUser && !selectedPresetForUser.isSystemDefault) {
        syncTasks.push(
          fetch('/api/permission-presets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ preset: selectedPresetForUser }),
          }).catch(() => false)
        );
      }

      let firestoreSaved = false;
      let firestoreFailReason: string | undefined;
      const effectiveCloudUser = sharedFirebaseAuth.currentUser || driveUser;
      if (effectiveCloudUser && isMasterAdminEmail(effectiveCloudUser.email)) {
        syncTasks.push(
          syncTeamUserCredentialToFirestoreWithStatus(
            effectiveCloudUser,
            newAccount,
            previousAccount
          ).then((res) => {
            firestoreSaved = res.ok;
            firestoreFailReason = res.reason;
            return res.ok;
          })
        );
        if (selectedPresetForUser && !selectedPresetForUser.isSystemDefault) {
          syncTasks.push(
            savePermissionPresetToFirestore(effectiveCloudUser, selectedPresetForUser).catch(
              () => false
            )
          );
        }
      } else {
        firestoreFailReason = 'not_google_signed_in';
      }

      await Promise.allSettled(syncTasks);

      if (
        activeTeamSession &&
        activeTeamSession.userId.toUpperCase() === newAccount.userId.toUpperCase()
      ) {
        setActiveTeamSession({
          ...activeTeamSession,
          displayName: newAccount.displayName,
          role: newAccount.role,
          permission: newAccount.permission,
          groupId: newAccount.groupId,
          groupName: newAccount.groupName,
          permissionPresetId: newAccount.permissionPresetId,
          permissionPresetName: newAccount.permissionPresetName,
          assignedPresetSnapshot: newAccount.assignedPresetSnapshot,
          accountType: newAccount.accountType,
          expiresAtIso: newAccount.expiresAtIso,
          accessKey: newAccount.accessKey,
          allowedProjectIds: newAccount.allowedProjectIds,
        });
      }

      logAuditEvent(
        isGuest ? 'Created Guest User' : 'Created Team User',
        `${newAccount.displayName} (${newAccount.userId}) • ${
          isGuest
            ? `Guest Read-Only • Expires ${newAccount.expiresAtIso}`
            : (TEAM_PERMISSION_SPECS[newAccount.permission] || TEAM_PERMISSION_SPECS.view).label
        } • Key: ${newAccount.accessKey}`,
        'user_mgmt'
      );

      navigator.clipboard?.writeText(loginLink)?.catch(() => {});
      if (firestoreSaved) {
        showToast(
          `Saved ${isGuest ? 'Guest User' : 'Team User'} ${newAccount.displayName} (${
            newAccount.userId
          }) • Synced to Cloud (Mobile & Desktop)`,
          'success'
        );
      } else if (firestoreFailReason === 'not_google_signed_in') {
        showToast(
          `Saved ${newAccount.displayName} (${newAccount.userId}) on THIS device only — tap "Connect Google for Cloud Sync" to sync across Mobile & Desktop.`,
          'warn'
        );
      } else {
        showToast(
          `Saved ${newAccount.displayName} (${newAccount.userId}) locally, but Cloud Sync failed (${firestoreFailReason || 'network error'}).`,
          'warn'
        );
      }
      return { user: newAccount, loginLink, emailDraft };
    } finally {
      setIsTeamBusy(false);
    }
  };

  const handleUpdateTeamUserPermission = (
    userId: string,
    permission: TeamPermissionLevel,
    presetOverride?: { id: string; name: string }
  ) => {
    const cleanUid = String(userId || '').trim().toUpperCase();
    const presetIdMap: Record<TeamPermissionLevel, string> = {
      view: 'perm-level-1',
      comment: 'perm-level-2',
      edit: 'perm-level-3',
      full: 'perm-level-4',
    };
    const resolvedPresetId = presetOverride?.id || presetIdMap[permission];
    const matchedPreset =
      permissionPresets.find((p) => p.id === resolvedPresetId) ||
      permissionPresets.find((p) => p.baseLevel === permission);
    const resolvedPermission = matchedPreset?.baseLevel || permission;
    const resolvedPresetName =
      presetOverride?.name ||
      matchedPreset?.name ||
      (TEAM_PERMISSION_SPECS[resolvedPermission] || TEAM_PERMISSION_SPECS.view).label;
    const presetSnapshot = buildAssignedPresetSnapshot(matchedPreset);

    const effectiveCloudUser = sharedFirebaseAuth.currentUser || driveUser;
    if (matchedPreset && !matchedPreset.isSystemDefault) {
      fetch('/api/permission-presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preset: matchedPreset }),
      }).catch(() => {});
      if (effectiveCloudUser && isMasterAdminEmail(effectiveCloudUser.email)) {
        savePermissionPresetToFirestore(effectiveCloudUser, matchedPreset).catch(() => {});
      }
    }

    const previousAccount = createdTeamUsersRef.current.find(
      (u) => String(u?.userId || '').trim().toUpperCase() === cleanUid
    );
    if (!previousAccount) return;

    const updatedAccount: TeamUserAccount = {
      ...previousAccount,
      permission: resolvedPermission,
      permissionPresetId: resolvedPresetId,
      permissionPresetName: resolvedPresetName,
      assignedPresetSnapshot: presetSnapshot,
      updatedAtIso: new Date().toISOString(),
    };
    const nextUsers = createdTeamUsersRef.current.map((u) =>
      String(u?.userId || '').trim().toUpperCase() === cleanUid ? updatedAccount : u
    );
    createdTeamUsersRef.current = nextUsers;
    setCreatedTeamUsers(nextUsers);
    try {
      localStorage.setItem('filmstudio_created_team_users_v1', JSON.stringify(nextUsers));
    } catch {
      // Ignore storage errors
    }

    fetch('/api/team-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: updatedAccount }),
    }).catch(() => {});
    if (effectiveCloudUser && isMasterAdminEmail(effectiveCloudUser.email)) {
      void syncTeamUserCredentialToFirestoreWithStatus(
        effectiveCloudUser,
        updatedAccount,
        previousAccount
      );
    }

    if (
      activeTeamSession &&
      activeTeamSession.userId.toUpperCase() === cleanUid
    ) {
      setActiveTeamSession({
        ...activeTeamSession,
        permission: resolvedPermission,
        permissionPresetId: resolvedPresetId,
        permissionPresetName: resolvedPresetName,
        assignedPresetSnapshot: presetSnapshot,
      });
    }
    showToast(
      `Updated ${cleanUid} permission to ${resolvedPresetName}`,
      'success'
    );
  };

  const handleUpdateTeamUserAccessKey = (userId: string, newKeyCode: string) => {
    const cleanKey = newKeyCode.trim().toUpperCase();
    const cleanUid = userId.trim().toUpperCase();
    const matchedKey = accessKeys.find(
      (k) => k.keyCode.toUpperCase() === cleanKey
    );
    const allowedProjectIds =
      matchedKey && matchedKey.projectIds.length > 0
        ? matchedKey.projectIds
        : projects.map((p) => p.id);

    const previousAccount = createdTeamUsersRef.current.find(
      (u) => u.userId.trim().toUpperCase() === cleanUid
    );
    if (!previousAccount) return;

    const updatedAccount: TeamUserAccount = {
      ...previousAccount,
      accessKey: cleanKey,
      allowedProjectIds,
      updatedAtIso: new Date().toISOString(),
    };
    const nextUsers = createdTeamUsersRef.current.map((u) =>
      u.userId.trim().toUpperCase() === cleanUid ? updatedAccount : u
    );
    createdTeamUsersRef.current = nextUsers;
    setCreatedTeamUsers(nextUsers);
    try {
      localStorage.setItem('filmstudio_created_team_users_v1', JSON.stringify(nextUsers));
    } catch {
      // Ignore storage errors
    }

    fetch('/api/team-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: updatedAccount }),
    }).catch(() => {});

    const effectiveCloudUser = sharedFirebaseAuth.currentUser || driveUser;
    if (effectiveCloudUser && isMasterAdminEmail(effectiveCloudUser.email)) {
      void syncTeamUserCredentialToFirestoreWithStatus(
        effectiveCloudUser,
        updatedAccount,
        previousAccount
      ).then((res) => {
        if (!res.ok && res.reason !== 'not_google_signed_in') {
          showToast(
            `Key "${cleanKey}" saved locally for ${cleanUid}, but Cloud Sync failed (${res.reason}).`,
            'warn'
          );
        }
      });
    }

    if (
      activeTeamSession &&
      activeTeamSession.userId.toUpperCase() === cleanUid
    ) {
      setActiveTeamSession({
        ...activeTeamSession,
        accessKey: cleanKey,
        allowedProjectIds,
      });
    }
    showToast(`Assigned Team Access Key "${cleanKey}" to ${cleanUid}`, 'success');
  };

  const handleToggleTeamUserStatus = (userId: string) => {
    const cleanUid = userId.trim().toUpperCase();
    const previousAccount = createdTeamUsersRef.current.find(
      (u) => u.userId.trim().toUpperCase() === cleanUid
    );
    if (!previousAccount) return;

    const nextStatus: 'active' | 'suspended' =
      previousAccount.status === 'active' ? 'suspended' : 'active';
    const updatedAccount: TeamUserAccount = {
      ...previousAccount,
      status: nextStatus,
      updatedAtIso: new Date().toISOString(),
    };
    const nextUsers = createdTeamUsersRef.current.map((u) =>
      u.userId.trim().toUpperCase() === cleanUid ? updatedAccount : u
    );
    createdTeamUsersRef.current = nextUsers;
    setCreatedTeamUsers(nextUsers);
    try {
      localStorage.setItem('filmstudio_created_team_users_v1', JSON.stringify(nextUsers));
    } catch {
      // Ignore storage errors
    }

    fetch('/api/team-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: updatedAccount }),
    }).catch(() => {});
    const effectiveCloudUser = sharedFirebaseAuth.currentUser || driveUser;
    if (effectiveCloudUser && isMasterAdminEmail(effectiveCloudUser.email)) {
      void syncTeamUserCredentialToFirestoreWithStatus(
        effectiveCloudUser,
        updatedAccount,
        previousAccount
      );
    }

    if (
      activeTeamSession &&
      activeTeamSession.userId.toUpperCase() === cleanUid &&
      nextStatus === 'suspended'
    ) {
      setActiveTeamSession(null);
      setShowLoginScreen(true);
      try {
        localStorage.removeItem('filmstudio_active_team_session_v1');
      } catch {
        // Ignore storage error
      }
    }
    showToast(
      `User ${cleanUid} is now ${nextStatus.toUpperCase()}`,
      nextStatus === 'active' ? 'success' : 'warn'
    );
  };

  const handleResetTeamUserPassword = (userId: string): TeamUserAccount | null => {
    const cleanUid = userId.trim().toUpperCase();
    const previousAccount = createdTeamUsersRef.current.find(
      (u) => u.userId.trim().toUpperCase() === cleanUid
    );
    if (!previousAccount) return null;

    const newTemp = generateTemporaryPassword();
    const updatedAccount: TeamUserAccount = {
      ...previousAccount,
      tempPassword: newTemp,
      passwordHash: hashTeamPassword(previousAccount.userId, newTemp),
      mustChangePassword: true,
      updatedAtIso: new Date().toISOString(),
    };
    const nextUsers = createdTeamUsersRef.current.map((u) =>
      u.userId.trim().toUpperCase() === cleanUid ? updatedAccount : u
    );
    createdTeamUsersRef.current = nextUsers;
    setCreatedTeamUsers(nextUsers);
    try {
      localStorage.setItem('filmstudio_created_team_users_v1', JSON.stringify(nextUsers));
    } catch {
      // Ignore storage errors
    }

    fetch('/api/team-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: updatedAccount }),
    }).catch(() => {});
    const effectiveCloudUser = sharedFirebaseAuth.currentUser || driveUser;
    if (effectiveCloudUser && isMasterAdminEmail(effectiveCloudUser.email)) {
      void syncTeamUserCredentialToFirestoreWithStatus(
        effectiveCloudUser,
        updatedAccount,
        previousAccount
      );
    }

    showToast(
      `Reset password for ${cleanUid} to "${newTemp}"`,
      'success'
    );
    return updatedAccount;
  };

  const handleDeleteTeamUserAccount = (userId: string) => {
    const cleanId = userId.trim().toUpperCase();
    const prevAccount = createdTeamUsersRef.current.find(
      (u) => u.userId.toUpperCase() === cleanId
    );
    recentlyDeletedFirestoreUserIdsRef.current.set(cleanId, Date.now());
    activeFirestoreUserIdsRef.current.delete(cleanId);
    setDeletedUserIds((prev) => {
      const next = Array.from(new Set([...prev, cleanId]));
      deletedUserIdsRef.current = next;
      return next;
    });
    try {
      const rawCur = localStorage.getItem('filmstudio_deleted_user_ids_v1');
      const curDel = rawCur ? JSON.parse(rawCur) : [];
      const updatedDel = Array.from(
        new Set([...(Array.isArray(curDel) ? curDel : []), cleanId])
      );
      localStorage.setItem(
        'filmstudio_deleted_user_ids_v1',
        JSON.stringify(updatedDel)
      );
    } catch {}

    const nextUsers = createdTeamUsersRef.current.filter(
      (u) => u.userId.toUpperCase() !== cleanId
    );
    createdTeamUsersRef.current = nextUsers;
    setCreatedTeamUsers(nextUsers);
    try {
      localStorage.setItem('filmstudio_created_team_users_v1', JSON.stringify(nextUsers));
    } catch {}
    if (
      activeTeamSession &&
      activeTeamSession.userId.toUpperCase() === cleanId
    ) {
      setActiveTeamSession(null);
      setShowLoginScreen(true);
      try {
        localStorage.removeItem('filmstudio_active_team_session_v1');
      } catch {
        // Ignore storage error
      }
    }
    fetch(`/api/team-users/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
    }).catch(() => {});
    const effectiveCloudUser = sharedFirebaseAuth.currentUser || driveUser;
    if (effectiveCloudUser && isMasterAdminEmail(effectiveCloudUser.email)) {
      deleteTeamUserCredentialFromFirestore(effectiveCloudUser, cleanId, prevAccount).catch(() => {});
    }
    showToast(`Deleted user ${cleanId}`, 'warn');
  };

  const handleSaveTeamGroup = (group: TeamGroupRecord) => {
    setTeamGroups((prev) => {
      const exists = prev.some((g) => g.id === group.id);
      const next = exists
        ? prev.map((g) => (g.id === group.id ? group : g))
        : [...prev, group];
      setCreatedTeamUsers((usersPrev) => {
        const propagated = propagateGroupAccessKeyToUsers(
          usersPrev,
          group,
          accessKeys
        );
        const synced = syncTeamUsersWithGroupsAndPresets(
          propagated,
          next,
          permissionPresets,
          accessKeys
        );
        try {
          localStorage.setItem(
            'filmstudio_created_team_users_v1',
            JSON.stringify(synced)
          );
        } catch {}
        fetch('/api/team-users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ users: synced, forceOverwrite: true }),
        }).catch(() => {});
        if (driveUser && isMasterAdminEmail(driveUser.email)) {
          synced
            .filter((u) => u.groupId === group.id)
            .forEach((u) => {
              saveTeamUserCredentialToFirestore(driveUser, u).catch(() => {});
            });
        }
        return synced;
      });
      return next;
    });
    showToast(`Saved Group "${group.name}" & synced linked users`, 'success');
  };

  const handleDeleteTeamGroup = (groupId: string) => {
    setTeamGroups((prev) => prev.filter((g) => g.id !== groupId));
    showToast('Deleted group', 'warn');
  };

  const handleSavePermissionPreset = (preset: CustomPermissionPreset) => {
    const stampedPreset: CustomPermissionPreset = {
      ...preset,
      updatedAtIso: new Date().toISOString(),
    };
    setDeletedPresetIds((prev) => {
      const next = prev.filter((id) => id !== stampedPreset.id);
      deletedPresetIdsRef.current = next;
      return next;
    });

    fetch('/api/permission-presets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preset: stampedPreset }),
    }).catch(() => {});
    if (driveUser && isMasterAdminEmail(driveUser.email)) {
      savePermissionPresetToFirestore(driveUser, stampedPreset).catch(() => {});
    }

    setPermissionPresets((prev) => {
      const exists = prev.some((p) => p.id === stampedPreset.id);
      const next = exists
        ? prev.map((p) => (p.id === stampedPreset.id ? stampedPreset : p))
        : [...prev, stampedPreset];
      try {
        localStorage.setItem('filmstudio_permission_presets_v1', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      setCreatedTeamUsers((usersPrev) => {
        const synced = syncTeamUsersWithGroupsAndPresets(
          usersPrev,
          teamGroups,
          next,
          accessKeysRef.current
        );
        createdTeamUsersRef.current = synced;
        try {
          localStorage.setItem(
            'filmstudio_created_team_users_v1',
            JSON.stringify(synced)
          );
        } catch {
          // Ignore storage errors
        }
        fetch('/api/team-users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ users: synced, forceOverwrite: true }),
        }).catch(() => {});
        if (driveUser && isMasterAdminEmail(driveUser.email)) {
          synced
            .filter((u) => u.permissionPresetId === stampedPreset.id)
            .forEach((u) => {
              saveTeamUserCredentialToFirestore(driveUser, u).catch(() => {});
            });
        }
        return synced;
      });
      return next;
    });
    showToast(`Saved Role "${stampedPreset.name}" & synced linked users`, 'success');
  };

  const handleDeletePermissionPreset = (presetId: string) => {
    setDeletedPresetIds((prev) => {
      const next = Array.from(new Set([...prev, presetId]));
      deletedPresetIdsRef.current = next;
      return next;
    });
    setPermissionPresets((prev) => {
      const next = prev.filter((p) => p.id !== presetId);
      try {
        localStorage.setItem('filmstudio_permission_presets_v1', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    fetch(`/api/permission-presets/${encodeURIComponent(presetId)}`, {
      method: 'DELETE',
    }).catch(() => {});
    if (driveUser && isMasterAdminEmail(driveUser.email)) {
      deletePermissionPresetFromFirestore(driveUser, presetId).catch(() => {});
    }
    showToast('Deleted custom permission role', 'warn');
  };

  const handleSaveChangesAndRefresh = () => {
    const latestKeys = accessKeysRef.current;
    fetch('/api/permission-presets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presets: permissionPresets, forceOverwrite: true }),
    }).catch(() => {});

    fetch('/api/team-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys: latestKeys, forceOverwrite: true }),
    }).catch(() => {});

    if (driveUser && isMasterAdminEmail(driveUser.email)) {
      latestKeys.forEach((k) => {
        saveMasterAccessKeyToFirestore(driveUser, k).catch(() => {});
      });
      permissionPresets
        .filter((p) => !p.isSystemDefault)
        .forEach((p) => {
          savePermissionPresetToFirestore(driveUser, p).catch(() => {});
        });
    }

    setCreatedTeamUsers((prev) => {
      const sourceUsers =
        createdTeamUsersRef.current.length >= prev.length
          ? createdTeamUsersRef.current
          : prev;
      const synced = syncTeamUsersWithGroupsAndPresets(
        sourceUsers,
        teamGroups,
        permissionPresets,
        latestKeys
      );
      createdTeamUsersRef.current = synced;
      try {
        localStorage.setItem(
          'filmstudio_created_team_users_v1',
          JSON.stringify(synced)
        );
      } catch {
        // Ignore storage errors
      }
      const activeIds = new Set(synced.map((u) => u.userId.trim().toUpperCase()));
      setDeletedUserIds((prevDel) => {
        const nextDel = prevDel.filter((id) => !activeIds.has(id));
        deletedUserIdsRef.current = nextDel;
        return nextDel;
      });
      try {
        const rawDel = localStorage.getItem('filmstudio_deleted_user_ids_v1');
        if (rawDel) {
          const p = JSON.parse(rawDel);
          if (Array.isArray(p)) {
            const nextDel = p.filter((d: any) => !activeIds.has(String(d).trim().toUpperCase()));
            localStorage.setItem('filmstudio_deleted_user_ids_v1', JSON.stringify(nextDel));
          }
        }
      } catch {}

      fetch('/api/team-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ users: synced, forceOverwrite: true }),
      }).catch(() => {});

      if (activeTeamSession) {
        const currentAccount = synced.find(
          (u) => u.userId.toUpperCase() === activeTeamSession.userId.toUpperCase()
        );
        if (currentAccount) {
          setActiveTeamSession({
            ...activeTeamSession,
            displayName: currentAccount.displayName,
            email: currentAccount.email,
            role: currentAccount.role,
            permission: currentAccount.permission,
            groupId: currentAccount.groupId,
            groupName: currentAccount.groupName,
            permissionPresetId: currentAccount.permissionPresetId,
            permissionPresetName: currentAccount.permissionPresetName,
            assignedPresetSnapshot: currentAccount.assignedPresetSnapshot,
            accessKey: currentAccount.accessKey,
            allowedProjectIds: currentAccount.allowedProjectIds,
          });
        }
      }
      return synced;
    });

    const latestUsersSnapshot = createdTeamUsersRef.current;
    if (isFirebaseCloudSyncActive() && sharedFirebaseAuth.currentUser) {
      void syncAllMasterUsersToFirestore(
        sharedFirebaseAuth.currentUser,
        latestUsersSnapshot
      ).then((summary) => {
        if (summary.failedCount > 0) {
          showToast(
            `Cloud Sync updated ${summary.syncedCount} user(s), ${summary.failedCount} failed (${summary.lastError || 'check connection'}).`,
            'warn'
          );
        } else {
          showToast(
            `Synced ${summary.syncedCount} user(s), keys & roles to Cloud (Mobile & Desktop)!`,
            'success'
          );
        }
      });
    } else {
      showToast(
        'Saved locally on this device. Tap "Connect Google for Cloud Sync" to sync across Mobile & Desktop.',
        'warn'
      );
    }
  };

  const handleLoginWithTeamCredentials = async (input: {
    userId: string;
    password: string;
    accessKey: string;
    accessKeyAutoFilled?: boolean;
  }) => {
    const cleanId = (input.userId || '').trim().toUpperCase();
    const reviveDeletedUserIdLocally = (targetId: string) => {
      if (!targetId) return;
      if (deletedUserIdsRef.current.includes(targetId)) {
        const filtered = deletedUserIdsRef.current.filter((id) => id !== targetId);
        deletedUserIdsRef.current = filtered;
        setDeletedUserIds(filtered);
        try {
          localStorage.setItem(
            'filmstudio_deleted_user_ids_v1',
            JSON.stringify(filtered)
          );
        } catch {
          // Ignore storage errors
        }
      }
    };

    const attemptAuth = (
      authInput: { userId: string; password: string; accessKey: string },
      candidateUsers: TeamUserAccount[],
      candidateKeys: MasterAccessKeyRecord[],
      candidateDeletedIds: string[]
    ) => {
      const syncedUsers = syncTeamUsersWithGroupsAndPresets(
        candidateUsers,
        teamGroups,
        permissionPresets,
        candidateKeys
      );
      return authenticateTeamUserLogin(
        authInput,
        syncedUsers,
        sharedWorkspaceDoc?.activeAccessKey,
        candidateKeys,
        candidateDeletedIds
      );
    };

    let nextUsers = createdTeamUsersRef.current;
    let nextKeys = accessKeysRef.current;
    let nextDeletedIds = deletedUserIdsRef.current;
    let effectiveAuthInput = input;
    let cloudResolvedAccount: TeamUserAccount | null = null;

    // 1. Cloud-first timestamp-safe verification (when online):
    // Prevents a stale local "active" cache from letting a user suspended on another device
    // log in, while still allowing a newer cloud reactivation or newer local suspension to win.
    const isBrowserOnline =
      typeof navigator === 'undefined' || navigator.onLine !== false;
    if (isBrowserOnline && cleanId) {
      try {
        const activeCandidateKeys = nextKeys
          .filter((k) => k.active !== false && k.status !== 'revoked')
          .map((k) => k.keyCode);
        const revokedKeys = nextKeys
          .filter((k) => k.active === false || k.status === 'revoked')
          .map((k) => k.keyCode);

        const cloudAccount = await Promise.race<TeamUserAccount | null>([
          verifyTeamUserLoginViaFirestore(input, {
            candidateAccessKeys: activeCandidateKeys,
            activeWorkspaceKey: sharedWorkspaceDoc?.activeAccessKey,
            revokedAccessKeys: revokedKeys,
          }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 2200)),
        ]);

        if (cloudAccount) {
          cloudResolvedAccount = cloudAccount;
          const cloudId = cloudAccount.userId.trim().toUpperCase();
          const existingLocalUser = nextUsers.find(
            (u) => (u.userId || '').trim().toUpperCase() === cloudId
          );
          const { account: authoritativeAccount, source } =
            resolveAuthoritativeLoginUserAccount(existingLocalUser, cloudAccount);

          if (source === 'cloud' && authoritativeAccount) {
            reviveDeletedUserIdLocally(cloudId);
            nextDeletedIds = nextDeletedIds.filter((id) => id !== cloudId);

            const hydratedCloudAccount: TeamUserAccount = {
              ...authoritativeAccount,
              tempPassword: input.password.trim(),
            };
            nextUsers = [
              hydratedCloudAccount,
              ...nextUsers.filter((u) => (u.userId || '').trim().toUpperCase() !== cloudId),
            ];
            createdTeamUsersRef.current = nextUsers;
            setCreatedTeamUsers(nextUsers);
            try {
              localStorage.setItem(
                'filmstudio_created_team_users_v1',
                JSON.stringify(nextUsers)
              );
            } catch {
              // Ignore storage errors
            }

            // Cache verified cloud user onto current server instance too
            fetch('/api/team-users', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ user: hydratedCloudAccount }),
            }).catch(() => {});

            const cloudKeyCode = (hydratedCloudAccount.accessKey || '').trim().toUpperCase();
            if (
              cloudKeyCode &&
              !nextKeys.some((k) => k.keyCode.trim().toUpperCase() === cloudKeyCode)
            ) {
              const syntheticKey: MasterAccessKeyRecord = {
                keyCode: cloudKeyCode,
                label: `Team Access Key (${cloudKeyCode})`,
                projectIds: hydratedCloudAccount.allowedProjectIds || [],
                active: true,
                status: 'active',
                createdAtIso: hydratedCloudAccount.createdAtIso,
                updatedAtIso: hydratedCloudAccount.updatedAtIso,
              };
              nextKeys = [...nextKeys, syntheticKey];
              accessKeysRef.current = nextKeys;
              setAccessKeys(nextKeys);
            }

            effectiveAuthInput = {
              ...input,
              accessKey:
                input.accessKeyAutoFilled || !input.accessKey.trim()
                  ? cloudKeyCode
                  : input.accessKey,
            };
          }
        }
      } catch {
        // Proceed with local/server validation if Firestore lookup fails
      }
    }

    let res = attemptAuth(
      effectiveAuthInput,
      nextUsers,
      nextKeys,
      nextDeletedIds
    );

    // 2. Server cache fallback ONLY when not already definitively blocked as suspended/expired.
    const matchedAfterPrimary = nextUsers.find(
      (u) => (u.userId || '').trim().toUpperCase() === cleanId
    );
    const isDefinitivelyLocked = Boolean(
      matchedAfterPrimary &&
        (matchedAfterPrimary.status === 'suspended' ||
          isGuestUserExpired(matchedAfterPrimary))
    );

    if ((!res.valid || !res.session) && !isDefinitivelyLocked) {
      try {
        const [usersRes, keysRes] = await Promise.all([
          fetch('/api/team-users', { cache: 'no-store' }),
          fetch('/api/team-keys', { cache: 'no-store' }),
        ]);

        if (usersRes.ok && (usersRes.headers.get('content-type') || '').includes('application/json')) {
          const usersJson = await usersRes.json().catch(() => null);
          if (usersJson && Array.isArray(usersJson.users)) {
            const serverDeleted: string[] = Array.isArray(usersJson.deletedUserIds)
              ? usersJson.deletedUserIds.map((d: any) => String(d).trim().toUpperCase())
              : [];
            const serverHasActiveTarget =
              Boolean(cleanId) &&
              !serverDeleted.includes(cleanId) &&
              usersJson.users.some(
                (u: any) => String(u?.userId || '').trim().toUpperCase() === cleanId
              );
            if (serverHasActiveTarget) {
              reviveDeletedUserIdLocally(cleanId);
              nextDeletedIds = nextDeletedIds.filter((id) => id !== cleanId);
            }
            nextDeletedIds = Array.from(new Set([...nextDeletedIds, ...serverDeleted])).filter(
              (id) => !(serverHasActiveTarget && id === cleanId)
            );
            const mergedUsersRes = mergeSyncedTeamUsers(
              nextUsers,
              usersJson.users,
              nextDeletedIds,
              { isMasterAdmin: false }
            );
            nextUsers = mergedUsersRes.users;
            if (cloudResolvedAccount) {
              const cloudId = cloudResolvedAccount.userId.trim().toUpperCase();
              const mergedTarget = nextUsers.find(
                (u) => (u.userId || '').trim().toUpperCase() === cloudId
              );
              const { account: authoritativeAfterServer, source } =
                resolveAuthoritativeLoginUserAccount(mergedTarget, cloudResolvedAccount);
              if (source === 'cloud' && authoritativeAfterServer) {
                nextUsers = [
                  { ...authoritativeAfterServer, tempPassword: input.password.trim() },
                  ...nextUsers.filter((u) => (u.userId || '').trim().toUpperCase() !== cloudId),
                ];
              }
            }
            createdTeamUsersRef.current = nextUsers;
            setCreatedTeamUsers(nextUsers);
            if (mergedUsersRes.healedForServer && mergedUsersRes.healedForServer.length > 0) {
              fetch('/api/team-users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  users: mergedUsersRes.healedForServer,
                  healAuthOnly: true,
                }),
              }).catch(() => {});
            }
          }
        }

        if (keysRes.ok && (keysRes.headers.get('content-type') || '').includes('application/json')) {
          const keysJson = await keysRes.json().catch(() => null);
          if (keysJson && Array.isArray(keysJson.keys)) {
            const serverDeletedKeys: string[] = Array.isArray(keysJson.deletedKeyCodes)
              ? keysJson.deletedKeyCodes
                  .map((c: any) => String(c || '').trim().toUpperCase())
                  .filter(Boolean)
              : [];
            const mergedKeysRes = mergeSyncedMasterAccessKeys({
              localKeys: accessKeysRef.current,
              serverKeys: keysJson.keys as MasterAccessKeyRecord[],
              localDeletedCodes: deletedKeyCodesRef.current,
              serverDeletedCodes: serverDeletedKeys,
            });
            if (mergedKeysRes.keys.length > 0) {
              nextKeys = mergedKeysRes.keys;
              accessKeysRef.current = nextKeys;
              setAccessKeys(nextKeys);
            }
          }
        }

        const retryInput = effectiveAuthInput.accessKeyAutoFilled
          ? { ...effectiveAuthInput, accessKey: '' }
          : effectiveAuthInput;
        res = attemptAuth(retryInput, nextUsers, nextKeys, nextDeletedIds);
      } catch {
        // Ignore network errors and keep primary validation result
      }
    }

    if (!res.valid || !res.session) {
      showToast(res.error || 'Invalid login credentials', 'error');
      return res;
    }
    setActiveTeamSession(res.session);
    try {
      localStorage.setItem(
        'filmstudio_active_team_session_v1',
        JSON.stringify(res.session)
      );
    } catch {
      // Ignore storage errors
    }
    if (typeof window !== 'undefined' && window.location.search) {
      try {
        window.history.replaceState({}, '', window.location.pathname);
      } catch {
        // Ignore history state errors
      }
    }
    if (showLoginScreen) {
      setShowLoginScreen(false);
      setShowSplash(true);
    }
    const isGuestSession = isGuestAccountOrSession(res.session);
    logAuditEvent(
      isGuestSession ? 'Guest User Login' : 'Team User Login',
      `${res.session.displayName} (${res.session.userId}) signed in with key ${res.session.accessKey}`,
      'auth'
    );
    showToast(
      `Welcome ${res.session.displayName}! Logged in as ${
        isGuestSession
          ? 'Guest User (100% Read-Only)'
          : res.session.permissionPresetName ||
            (TEAM_PERMISSION_SPECS[res.session.permission] || TEAM_PERMISSION_SPECS.view).label
      }.`,
      'success'
    );
    return res;
  };

  const handleLoginWithMasterCredentials = (input: {
    email: string;
    accessKeyOrPassword: string;
  }) => {
    const res = authenticateMasterAdminLogin(
      input,
      sharedWorkspaceDoc?.activeAccessKey || 'FS-TEAM-2026'
    );
    if (!res.valid || !res.session) {
      showToast(res.error || 'Invalid Master Account credentials', 'error');
      return res;
    }
    setActiveTeamSession(res.session);
    try {
      localStorage.setItem(
        'filmstudio_active_team_session_v1',
        JSON.stringify(res.session)
      );
    } catch {
      // Ignore storage errors
    }
    setShowLoginScreen(false);
    setShowSplash(true);
    logAuditEvent(
      'Master Admin Login',
      `Master Admin (${res.session.email}) signed in with full studio control`,
      'auth'
    );
    showToast(
      `Signed in as Master Account (${res.session.email}) — Full Control active!`,
      'success'
    );
    return res;
  };

  const handleCompleteFirstLoginPasswordChange = (newPassword: string | null) => {
    if (!activeTeamSession) return;
    const uid = activeTeamSession.userId;
    if (newPassword && newPassword.trim().length >= 4) {
      const cleanPwd = newPassword.trim();
      setCreatedTeamUsers((prev) =>
        prev.map((u) => {
          if (u.userId.toUpperCase() !== uid.toUpperCase()) return u;
          const updated: TeamUserAccount = {
            ...u,
            tempPassword: cleanPwd,
            passwordHash: hashTeamPassword(u.userId, cleanPwd),
            mustChangePassword: false,
            updatedAtIso: new Date().toISOString(),
          };
          fetch('/api/team-users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user: updated }),
          }).catch(() => {});
          return updated;
        })
      );
      updateTeamUserPasswordInFirestore(uid, cleanPwd).catch(() => {});
      setActiveTeamSession({ ...activeTeamSession, mustChangePassword: false });
      showToast('Your private password has been saved!', 'success');
    } else {
      setCreatedTeamUsers((prev) =>
        prev.map((u) => {
          if (u.userId.toUpperCase() !== uid.toUpperCase()) return u;
          const updated: TeamUserAccount = {
            ...u,
            mustChangePassword: false,
            updatedAtIso: new Date().toISOString(),
          };
          fetch('/api/team-users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user: updated }),
          }).catch(() => {});
          return updated;
        })
      );
      setActiveTeamSession({ ...activeTeamSession, mustChangePassword: false });
      showToast('Password preference saved', 'success');
    }
  };

  const handleLogoutTeamSession = () => {
    setActiveTeamSession(null);
    setDriveModalOpen(false);
    setActiveView('home');
    setSettingsTab('general');
    setShowLoginScreen(true);
    setShowSplash(false);
    try {
      localStorage.removeItem('filmstudio_active_team_session_v1');
    } catch {
      // Ignore storage errors
    }
    showToast('Signed out — returned to Login Page', 'warn');
  };

  const handleRevokeTeamMember = async (memberUid: string) => {
    if (!driveUser || !sharedWorkspaceDoc) return;
    const target = (sharedWorkspaceDoc.memberSummaries || []).find(
      (m) => m.uid === memberUid
    );
    if (!target) return;
    setIsTeamBusy(true);
    try {
      await revokeTeamMemberAccess(driveUser, target, sharedWorkspaceDoc);
      showToast(`Removed ${target.displayName} from the team`, 'warn');
    } catch (err: any) {
      showToast(err?.message || 'Could not remove team member', 'error');
    } finally {
      setIsTeamBusy(false);
    }
  };

  const handleConfirmSyncToDrive = async (): Promise<{ ok: boolean; message: string }> => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      const msg = 'Please sign in with Google first';
      showToast(msg, 'warn');
      return { ok: false, message: msg };
    }
    setIsDriveSyncing(true);
    setCloudCheckError(null);
    try {
      const payload = buildWorkspaceOnlyBackupPayload();
      const result = await uploadWorkspaceToGoogleDrive(
        token,
        payload,
        cloudFileInfo?.fileId
      );
      const nowStr = new Date().toLocaleString();
      setLastDriveSyncTime(nowStr);
      setCloudFileInfo({
        fileId: result.backupFileId,
        name: 'film_studio_workspace_sync.json',
        modifiedTime: new Date().toISOString(),
        folderId: result.folderId,
      });
      setCloudPreviewPayload(payload);
      setCloudRecoveredFromProjectFolders(false);
      const scriptsTotal = Object.values(payload.screenplaysByProject || {}).reduce(
        (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
        0
      );
      const cleanupNote =
        result.cleanedLegacyFilesCount > 0
          ? ` and cleaned up ${result.cleanedLegacyFilesCount} legacy root file${result.cleanedLegacyFilesCount === 1 ? '' : 's'}`
          : '';
      const msg = `Synced ${result.syncedFilesCount} workspace file(s) (${payload.projects.length} project(s), ${scriptsTotal} screenplay(s)) to "${DRIVE_ROOT_FOLDER_NAME}"${cleanupNote}.`;
      showToast(msg, 'success');
      return { ok: true, message: msg };
    } catch (err: any) {
      const msg = err?.message || 'Google Drive sync failed';
      showToast(msg, 'error');
      return { ok: false, message: msg };
    } finally {
      setIsDriveSyncing(false);
    }
  };

  const handleConfirmRestoreFromDrive = async (): Promise<{ ok: boolean; message: string }> => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      return { ok: false, message: 'Please sign in with Google Drive first.' };
    }
    setIsDriveSyncing(true);
    setCloudCheckError(null);
    try {
      // Resolve best workspace-only backup from Drive (automatically falling back to
      // `Projects/<Project Name>/project_workspace.json` if the master index has 0 projects).
      const resolved = await resolveBestDriveWorkspaceBackup(token);
      setCloudFileInfo(resolved.fileInfo);
      setCloudPreviewPayload(resolved.payload);
      setCloudRecoveredFromProjectFolders(resolved.recoveredFromProjectFolders);

      if (!resolved.payload) {
        const msg = 'No workspace backup found in Google Drive.';
        showToast(msg, 'warn');
        return { ok: false, message: msg };
      }

      const workspaceData = stripTeamChatsFromWorkspacePayload(resolved.payload);
      await applyRestoredWorkspacePayload(workspaceData, {
        isExplicitRestore: true,
        preserveTeamChats: true,
      });

      const scriptsTotal = Object.values(workspaceData.screenplaysByProject || {}).reduce(
        (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
        0
      );
      const recoveryNote = resolved.recoveredFromProjectFolders
        ? ' (recovered from Drive Projects/ folder)'
        : '';
      const msg = `Restored ${workspaceData.projects.length} project(s) and ${scriptsTotal} screenplay(s) from Google Drive${recoveryNote}.`;
      showToast(msg, 'success');
      return { ok: true, message: msg };
    } catch (err: any) {
      const msg = err?.message || 'Failed to restore workspace from Google Drive';
      showToast(msg, 'error');
      return { ok: false, message: msg };
    } finally {
      setIsDriveSyncing(false);
    }
  };

  const handleDownloadLocalFullBackup = (): { ok: boolean; message: string } => {
    const payload = buildWorkspaceOnlyBackupPayload();
    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `FilmStudio_Workspace_Backup_${dateStr}.json`;
    triggerBrowserFileDownload(
      filename,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    const scriptsTotal = Object.values(payload.screenplaysByProject || {}).reduce(
      (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
      0
    );
    const msg = `Saved workspace backup "${filename}" (${payload.projects.length} project(s), ${scriptsTotal} screenplay(s)).`;
    showToast('Saved workspace backup (.json) to your system', 'success');
    return { ok: true, message: msg };
  };

  const handleRestoreFromLocalFile = (
    file: File
  ): Promise<{ ok: boolean; message: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => {
        const msg = `Could not read "${file.name}". Please try selecting the backup file again.`;
        showToast(msg, 'error');
        resolve({ ok: false, message: msg });
      };
      reader.onload = async (ev) => {
        try {
          const rawParsed = JSON.parse(String(ev.target?.result || ''));
          let normalizedPayload: WorkspaceBackupPayload | null = null;

          if (rawParsed && Array.isArray(rawParsed.projects)) {
            normalizedPayload = stripTeamChatsFromWorkspacePayload(
              rawParsed as WorkspaceBackupPayload
            );
          } else if (rawParsed && rawParsed.project && rawParsed.project.id) {
            // Also accept a single-project `project_workspace.json` export directly
            normalizedPayload = reconstructWorkspacePayloadFromProjectBundles([rawParsed]);
          }

          if (!normalizedPayload) {
            const msg = `Invalid JSON workspace backup file "${file.name}".`;
            showToast(msg, 'error');
            resolve({ ok: false, message: msg });
            return;
          }

          await applyRestoredWorkspacePayload(normalizedPayload, {
            isExplicitRestore: true,
            preserveTeamChats: true,
          });
          const scriptsTotal = Object.values(
            normalizedPayload.screenplaysByProject || {}
          ).reduce((acc, list) => acc + (Array.isArray(list) ? list.length : 0), 0);
          const msg = `Restored ${normalizedPayload.projects.length} project(s) and ${scriptsTotal} screenplay(s) from "${file.name}".`;
          showToast(msg, 'success');
          resolve({ ok: true, message: msg });
        } catch {
          const msg = 'Invalid JSON workspace backup file';
          showToast(msg, 'error');
          resolve({ ok: false, message: msg });
        }
      };
      reader.readAsText(file);
    });
  };

  // Compress and center-crop an uploaded image file to a crisp 16:9 widescreen JPEG Data URL
  const compressImageFileToWidescreenDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file (PNG, JPG, WEBP, GIF, or SVG).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        const rawDataUrl = String(reader.result || '');
        if (file.type === 'image/svg+xml') {
          resolve(rawDataUrl);
          return;
        }
        const img = new Image();
        img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
        img.onload = () => {
          try {
            const targetW = 640;
            const targetH = 360; // 16:9 widescreen film frame
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(rawDataUrl);
              return;
            }
            ctx.fillStyle = '#091E42';
            ctx.fillRect(0, 0, targetW, targetH);

            // Center-crop to 16:9 aspect ratio
            const srcRatio = img.width / Math.max(1, img.height);
            const dstRatio = targetW / targetH;
            let sx = 0;
            let sy = 0;
            let sw = img.width;
            let sh = img.height;
            if (srcRatio > dstRatio) {
              sw = img.height * dstRatio;
              sx = (img.width - sw) / 2;
            } else if (srcRatio < dstRatio) {
              sh = img.width / dstRatio;
              sy = (img.height - sh) / 2;
            }
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
            const compressed = canvas.toDataURL('image/jpeg', 0.84);
            resolve(compressed);
          } catch {
            resolve(rawDataUrl);
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  const canUploadThumbnail = canUploadProjectThumbnail(
    activeTeamSession,
    isEffectiveMasterAdmin
  );

  const openProjectThumbnailModal = (proj: Project, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!canUploadThumbnail) {
      showToast(
        'Only the Master Account (Master(Dhinakaran)) can upload or change project thumbnails.',
        'warn'
      );
      return;
    }
    setThumbnailModalProject(proj);
    setThumbnailPreviewUrl(proj.thumbnailUrl || '');
    setThumbnailError('');
  };

  const handleSaveProjectThumbnailModal = () => {
    if (!thumbnailModalProject) return;
    const result = applyProjectThumbnailUpdate(
      thumbnailModalProject,
      thumbnailPreviewUrl.trim() ? thumbnailPreviewUrl.trim() : null,
      {
        userOrSession: activeTeamSession,
        isMasterAdmin: isEffectiveMasterAdmin,
        actorDisplayName: profileUserInfo.name,
      }
    );
    if (!result.valid) {
      setThumbnailError(result.error);
      showToast(result.error, 'error');
      return;
    }
    const updatedProject = result.updatedProject;
    setProjects((prev) =>
      prev.map((p) => (p.id === updatedProject.id ? updatedProject : p))
    );
    fetch('/api/workspace/project', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: updatedProject }),
    }).catch(() => {});

    const actionText = updatedProject.thumbnailUrl
      ? `Updated 16:9 project thumbnail for "${updatedProject.name}"`
      : `Removed custom thumbnail for "${updatedProject.name}"`;
    logAuditEvent('Updated Project Thumbnail', actionText, 'project', {
      projectId: updatedProject.id,
      projectName: updatedProject.name,
    });
    setThumbnailModalProject(null);
    showToast(actionText, 'success');
  };

  const openCreateProjectModal = () => {
    if (!canCreateProject) {
      showToast(
        'Only the Master Admin account is authorized to create new projects.',
        'warn'
      );
      return;
    }
    setCName('');
    setCType('Feature Film');
    setCStatus('Pre-Prod');
    setCColor('#091E42');
    setCThumbnailUrl('');
    setCThumbnailError('');
    const defaultBase = '~/Documents/FilmStudio';
    setCStorageBase(defaultBase);
    setCStorageLocation(formatProjectStorageLocation('New_Project', defaultBase));
    setCLocationError(false);
    setCPwdToggle(false);
    setCPwd('');
    setCNameError(false);
    pendingDirHandleRef.current = null;
    setCreateOpen(true);
  };

  const handleChooseSystemFolderForNewProject = async () => {
    setCLocationError(false);
    const win = window as any;
    if (typeof win.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await win.showDirectoryPicker({ mode: 'readwrite' });
        pendingDirHandleRef.current = dirHandle;
        const folderName = dirHandle.name || 'FilmStudio';
        const basePath = `~/${folderName}`;
        setCStorageBase(basePath);
        const fullLoc = formatProjectStorageLocation(cName || 'New_Project', basePath);
        setCStorageLocation(fullLoc);
        showToast(
          `Connected live system folder "${folderName}" — files will write directly to disk`,
          'success'
        );
        return;
      } catch (err: any) {
        if (err && err.name === 'AbortError') {
          return;
        }
        // In an embedded preview iframe, browsers block showDirectoryPicker with SecurityError
      }
    }
    const defaultBase = cStorageBase || '~/Documents/FilmStudio';
    setCStorageBase(defaultBase);
    const fullLoc = formatProjectStorageLocation(cName || 'New_Project', defaultBase);
    setCStorageLocation(fullLoc);
    showToast(
      `Folder path set to ${fullLoc} — project & screenplay files will automatically save to your system`,
      'success'
    );
  };

  const handleChooseSystemFolderForCurrentProject = async () => {
    if (!currentProject) return;
    const win = window as any;
    if (typeof win.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await win.showDirectoryPicker({ mode: 'readwrite' });
        projectDirHandlesRef.current[currentProject.id] = dirHandle;
        setConnectedFolderIds((prev) => ({ ...prev, [currentProject.id]: true }));
        const newLoc = formatProjectStorageLocation(
          currentProject.name,
          `~/${dirHandle.name || 'FilmStudio'}`
        );
        const updatedProj: Project = { ...currentProject, storageLocation: newLoc };
        setProjects((prev) =>
          prev.map((p) => (p.id === currentProject.id ? updatedProj : p))
        );
        const wrote = await writeProjectToDirectoryHandle(
          dirHandle,
          updatedProj,
          screenplaysByProject[currentProject.id] || [],
          tasks,
          moduleRecords
        );
        if (wrote) {
          showToast(
            `Connected folder "${dirHandle.name}" — wrote project_workspace.json, Project_Summary.txt & screenplays!`,
            'success'
          );
          return;
        }
      } catch (err: any) {
        if (err && err.name === 'AbortError') return;
      }
    }
    // Fallback if inside preview iframe: immediately save the full project folder ZIP to disk
    await downloadProjectWorkspaceFolderZip(
      currentProject,
      screenplaysByProject[currentProject.id] || [],
      tasks,
      moduleRecords
    );
    showToast(
      `Saved "${currentProject.name}" folder bundle (.zip) with all screenplays to your system`,
      'success'
    );
  };

  const handleSyncCurrentProjectToDisk = async () => {
    if (!currentProject) return;
    const projScripts = screenplaysByProject[currentProject.id] || [];
    const dirHandle = projectDirHandlesRef.current[currentProject.id];
    if (dirHandle) {
      const ok = await writeProjectToDirectoryHandle(
        dirHandle,
        currentProject,
        projScripts,
        tasks,
        moduleRecords
      );
      if (ok) {
        showToast(
          `Synced ${projScripts.length} screenplay(s) & project files to ${currentProject.storageLocation}`,
          'success'
        );
        return;
      }
    }
    await downloadProjectWorkspaceFolderZip(
      currentProject,
      projScripts,
      tasks,
      moduleRecords
    );
    showToast(
      `Saved "${currentProject.name}" folder (.zip) with ${projScripts.length} screenplay(s) to your computer`,
      'success'
    );
  };

  const handleCreateProject = async () => {
    if (!canCreateProject) {
      showToast(
        'Only the Master Admin account is authorized to create new projects.',
        'warn'
      );
      setCreateOpen(false);
      return;
    }
    if (!cName.trim()) {
      setCNameError(true);
      return;
    }
    if (!cStorageLocation.trim()) {
      setCLocationError(true);
      const suggestedBase = cStorageBase || '~/Documents/FilmStudio';
      setCStorageBase(suggestedBase);
      setCStorageLocation(formatProjectStorageLocation(cName.trim(), suggestedBase));
      showToast(
        'Please choose or confirm the system location to save all project data',
        'warn'
      );
      return;
    }
    const locked = cPwdToggle && cPwd.trim().length > 0;
    const finalStorageLocation = formatProjectStorageLocation(
      cName.trim(),
      cStorageBase || cStorageLocation.trim()
    );
    const nowMs = Date.now();
    const validThumb =
      cThumbnailUrl && validateProjectThumbnailDataUrl(cThumbnailUrl).valid
        ? cThumbnailUrl
        : undefined;
    const newProj: Project = {
      id: `proj-${nowMs}`,
      name: cName.trim(),
      type: cType,
      initials: getInitials(cName),
      color: cColor,
      thumbnailUrl: validThumb,
      thumbnailUpdatedBy: validThumb ? profileUserInfo.name : undefined,
      thumbnailUpdatedAt: validThumb ? nowMs : undefined,
      lastEditedBy: profileUserInfo.name,
      lastEditedAt: nowMs,
      locked,
      pwd: locked ? cPwd.trim() : '',
      scenes: 0,
      status: cStatus,
      storageLocation: finalStorageLocation,
    };

    const pickedHandle = pendingDirHandleRef.current;
    pendingDirHandleRef.current = null;

    const nextDeletedProjectIds = deletedProjectIdsRef.current.filter(
      (id) => id !== newProj.id
    );
    deletedProjectIdsRef.current = nextDeletedProjectIds;
    setDeletedProjectIds(nextDeletedProjectIds);
    const nextProjectsList = [...projectsRef.current, newProj];
    projectsRef.current = nextProjectsList;
    setProjects(nextProjectsList);
    syncReconciledKeysAndUsers(nextProjectsList, nextDeletedProjectIds);
    setRecentlyAddedProjectId(newProj.id);
    window.setTimeout(() => {
      setRecentlyAddedProjectId((cur) => (cur === newProj.id ? null : cur));
    }, 1000);
    fetch('/api/workspace/project', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: newProj }),
    }).catch(() => {});
    // Automatically provision dedicated `Projects/<Project Name>/Media Library` folder in Google Drive
    getAccessToken()
      .then((token) => {
        if (token) {
          ensureProjectMediaDriveFolder(token, newProj.name, '').catch(() => {});
        }
      })
      .catch(() => {});
    setCreateOpen(false);
    setCName('');
    setCThumbnailUrl('');
    setCThumbnailError('');
    setCStorageBase('');
    setCStorageLocation('');
    setCLocationError(false);
    setCPwd('');
    setCPwdToggle(false);
    setCNameError(false);

    if (pickedHandle) {
      projectDirHandlesRef.current[newProj.id] = pickedHandle;
      setConnectedFolderIds((prev) => ({ ...prev, [newProj.id]: true }));
      const wrote = await writeProjectToDirectoryHandle(
        pickedHandle,
        newProj,
        [],
        tasks,
        moduleRecords
      );
      if (wrote) {
        showToast(
          `Created "${newProj.name}" — saved Project_Summary.txt & project_workspace.json to ${finalStorageLocation}`,
          'success'
        );
        return;
      }
    }

    logAuditEvent(
      'Created Project',
      `Created project "${newProj.name}" (${newProj.type} • ${newProj.status})`,
      'project',
      { projectId: newProj.id, projectName: newProj.name }
    );
    showToast(`Created project "${newProj.name}"`, 'success');
  };

  const handleToggleProjectFreeze = (proj: Project, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!isEffectiveMasterAdmin) {
      showToast('Only the Master Admin can freeze or unfreeze a project.', 'warn');
      return;
    }
    const nextFrozen = !proj.frozen;
    const nowIso = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) =>
        p.id === proj.id
          ? {
              ...p,
              frozen: nextFrozen,
              frozenAtIso: nextFrozen ? nowIso : undefined,
              frozenBy: nextFrozen ? currentActorLabel : undefined,
              lastEditedBy: currentActorLabel,
            }
          : p
      )
    );
    logAuditEvent(
      nextFrozen ? 'Frozen Project (Read-Only)' : 'Unfrozen Project',
      `${nextFrozen ? 'Locked/Froze' : 'Unfroze'} project "${proj.name}"`,
      'project',
      { projectId: proj.id, projectName: proj.name }
    );
    showToast(
      nextFrozen
        ? `"${proj.name}" is now FROZEN (Read-Only for all team users)`
        : `"${proj.name}" is now UNFROZEN (Edits re-enabled)`,
      nextFrozen ? 'warn' : 'success'
    );
  };

  const handleAddSceneCounter = () => {
    if (!currentProject) return;
    if (isProjectFrozen(currentProject)) {
      showToast('Project is Frozen (Read-Only) by Master Admin. Unfreeze to edit.', 'warn');
      return;
    }
    if (!effectiveAccess.canCreateInStage('write')) {
      showToast('Create (+) permission is disabled for your current role.', 'warn');
      return;
    }
    setProjects((prev) =>
      prev.map((p) =>
        p.id === currentProject.id
          ? { ...p, scenes: p.scenes + 1, lastEditedBy: currentActorLabel }
          : p
      )
    );
    logAuditEvent(
      'Added Scene to Project',
      `Incremented scene count on "${currentProject.name}"`,
      'project',
      { projectId: currentProject.id, projectName: currentProject.name }
    );
    showToast('Added scene to project breakdown count', 'success');
  };

  const handleCycleProjectStatus = (proj: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isProjectFrozen(proj)) {
      showToast(`"${proj.name}" is Frozen (Read-Only) by Master Admin.`, 'warn');
      return;
    }
    if (!canUserPerformAction(effectivePermission, 'edit_content')) {
      showToast('View Only permission: Status changes are disabled.', 'warn');
      return;
    }
    const order: ProjectStatus[] = ['Pre-Prod', 'Active', 'Post-Prod', 'Wrapped'];
    const next = order[(order.indexOf(proj.status) + 1) % order.length];
    setProjects((prev) =>
      prev.map((p) =>
        p.id === proj.id
          ? { ...p, status: next, lastEditedBy: currentActorLabel }
          : p
      )
    );
    logAuditEvent(
      'Updated Project Status',
      `Changed "${proj.name}" status from ${proj.status} to ${next}`,
      'project',
      { projectId: proj.id, projectName: proj.name }
    );
    showToast(`"${proj.name}" status updated to ${next}`, 'success');
  };

  const downloadProjectSummary = (p: Project | null) => {
    if (!canExportOrCopy) {
      showToast('Guest Read-Only Mode: Exporting project summary is disabled.', 'warn');
      return;
    }
    if (!p) {
      showToast('No project selected to export', 'warn');
      return;
    }
    const content = buildProjectSummaryText(p);
    const blob = new Blob([content], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${p.name.replace(/\s+/g, '_')}_FilmStudio_Export.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Project exported successfully', 'success');
  };

  const exportAllAsZip = async () => {
    if (!canExportOrCopy) {
      showToast('Guest Read-Only Mode: Exporting projects is disabled.', 'warn');
      return;
    }
    if (projects.length === 0) {
      showToast('No projects to export', 'warn');
      return;
    }
    try {
      const zip = new JSZip();
      const date = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const dateFile = new Date().toISOString().slice(0, 10);

      const rootFolder = zip.folder(DRIVE_ROOT_FOLDER_NAME) || zip;
      const manifestEntries = buildOrganizedWorkspaceManifest(
        buildCurrentWorkspacePayload()
      );
      manifestEntries.forEach((entry) => {
        const relPath =
          entry.folderSegments.length > 0
            ? `${entry.folderSegments.join('/')}/${entry.fileName}`
            : entry.fileName;
        rootFolder.file(relPath, entry.content);
      });

      const manifestLines = [
        'FILM STUDIO — All Projects Manifest',
        '═'.repeat(40),
        `Exported on : ${date}`,
        `Total projects : ${projects.length}`,
        `Total files    : ${manifestEntries.length}`,
        '',
        '─'.repeat(40),
        ...projects.map(
          (p, i) =>
            `${i + 1}. ${p.name}  [${p.type}]  Status: ${p.status}  Scenes: ${
              p.scenes
            }${p.locked ? '  (Password Protected)' : ''}`
        ),
        '─'.repeat(40),
      ];
      rootFolder.file(
        `${WORKSPACE_BACKUP_FOLDERS.workspaceBackups}/manifest.txt`,
        manifestLines.join('\n')
      );

      const blob = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `FilmStudio_Workspace_${dateFile}.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast(
        `Exported ${projects.length} projects in organized subfolders (${manifestEntries.length} files)`,
        'success'
      );
    } catch (err) {
      showToast('ZIP export failed', 'error');
    }
  };

  const handleConfirmPwdChange = () => {
    if (!currentProject) return;
    if (currentProject.locked) {
      if (pwdVerifyInput !== currentProject.pwd) {
        setPwdVerifyErr('Incorrect current password.');
        return;
      }
    }
    if (!currentProject.locked && !pwdNewInput.trim()) {
      setPwdNewErr('Please enter a password.');
      return;
    }

    const updatedLocked = pwdNewInput.trim().length > 0;
    const updatedPwd = pwdNewInput.trim();
    setProjects((prev) =>
      prev.map((p) =>
        p.id === currentProject.id
          ? { ...p, locked: updatedLocked, pwd: updatedPwd }
          : p
      )
    );
    setPwdChangeOpen(false);
    showToast(
      updatedLocked ? 'Password updated successfully' : 'Password protection removed',
      'success'
    );
  };

  const handleConfirmDeleteProject = () => {
    if (!deleteTargetProject) return;
    if (deleteTargetProject.locked) {
      if (delPwdInput !== deleteTargetProject.pwd) {
        setDelPwdErr('Incorrect password. Try again.');
        setDelPwdInput('');
        return;
      }
    }
    const deletedId = String(deleteTargetProject.id).trim();
    const nextDeletedProjectIds = mergeDeletedIdLists(deletedProjectIdsRef.current, [deletedId]);
    deletedProjectIdsRef.current = nextDeletedProjectIds;
    setDeletedProjectIds(nextDeletedProjectIds);
    setBin((prev) => [
      { project: { ...deleteTargetProject }, deletedAt: Date.now() },
      ...prev,
    ]);
    setProjects((prev) => prev.filter((p) => p.id !== deleteTargetProject.id));
    fetch(`/api/workspace/project/${encodeURIComponent(deletedId)}`, {
      method: 'DELETE',
    }).catch(() => {});
    if (currentProjectId === deleteTargetProject.id) {
      setCurrentProjectId(null);
      setActiveView('home');
    }
    showToast(`"${deleteTargetProject.name}" moved to Bin`, 'warn');
    setDeleteTargetProject(null);
  };

  const handleImportProjectFile = (file: File | undefined) => {
    setImportError('');
    if (!file) {
      setImportError('No file selected.');
      return;
    }
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.txt') && !lowerName.endsWith('.json')) {
      setImportError('Only .txt and .json Film Studio export files are supported.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseExportFile(String(ev.target?.result || ''));
      if (!parsed) {
        setImportError('Could not parse file. Ensure it is a valid .txt or .json Film Studio export.');
        return;
      }
      setParsedImport(parsed);
    };
    reader.readAsText(file);
  };

  const handleApplyImport = () => {
    if (!parsedImport || !currentProject) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === currentProject.id
          ? {
              ...p,
              name: parsedImport.name || p.name,
              type: parsedImport.type || p.type,
              status: parsedImport.status || p.status,
              scenes: parsedImport.scenes ?? p.scenes,
              initials: parsedImport.initials || getInitials(parsedImport.name),
              color: parsedImport.color || p.color,
            }
          : p
      )
    );
    setImportModalOpen(false);
    setParsedImport(null);
    showToast('Project data imported successfully', 'success');
  };

  // Screenplay List & Wizard Handlers
  const openScreenplayWizard = () => {
    if (isProjectFrozen(currentProject)) {
      showToast('Project is Frozen (Read-Only) by Master Admin. Unfreeze to create screenplays.', 'warn');
      return;
    }
    if (!effectiveAccess.canSubModule('write_screenplays', 'create')) {
      showToast(
        'Creating new screenplays is disabled for your current role.',
        'warn'
      );
      return;
    }
    setWizName('');
    setWizVersionIdx(0);
    setWizVersionNumber(1);
    setWizDraftOpen(false);
    setWizPickedColor(false);
    setWizPickedVer(false);
    setWizMargin(defaultMargin);
    setWizPwdEnabled(false);
    setWizPwd('');
    setWizStartFrom('plain');
    setWizImportedLines(null);
    setWizImportedFileName('');
    setWizardOpen(true);
  };

  const wizValidation = validateScreenplayWizard({
    name: wizName,
    pwdEnabled: wizPwdEnabled,
    pwd: wizPwd,
    startFrom: wizStartFrom,
    importedLines: wizImportedLines,
  });

  const handleCreateFromWizard = async () => {
    if (!wizValidation.valid || !currentProjectId) return;
    const verObj = SP_VERSIONS[wizVersionIdx] || SP_VERSIONS[0];
    const initialLines: ScreenplayLine[] =
      wizStartFrom === 'import' && wizImportedLines
        ? wizImportedLines
        : [
            { id: 1, type: 'scene', text: 'INT. LOCATION - DAY' },
            { id: 2, type: 'action', text: 'Description of the scene goes here.' },
            { id: 3, type: 'character', text: 'CHARACTER' },
            { id: 4, type: 'dialogue', text: 'Dialogue goes here.' },
          ];
    const now = Date.now();
    const newDoc: ScreenplayDoc = {
      id: now,
      name: wizName.trim(),
      version: verObj.code,
      versionIdx: wizVersionIdx,
      versionNumber: wizVersionNumber,
      margin: wizMargin,
      locked: wizPwdEnabled && wizPwd.length >= 8,
      pwd: wizPwdEnabled ? wizPwd : null,
      lines: initialLines,
      nextId: initialLines.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    const nextProjectScripts = mergeScreenplayLists(
      screenplaysByProject[currentProjectId] || [],
      [newDoc]
    );
    setScreenplaysByProject((prev) => ({
      ...prev,
      [currentProjectId]: mergeScreenplayLists(prev[currentProjectId] || [], [newDoc]),
    }));
    fetch('/api/workspace/screenplay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: currentProjectId, screenplay: newDoc }),
    }).catch(() => {});
    setWizardOpen(false);
    navigateTo({
      view: 'screenplay-editor',
      projectId: currentProjectId,
      scriptId: newDoc.id,
      scriptTitle: newDoc.name,
    });

    const proj = projects.find((p) => p.id === currentProjectId);
    if (proj) {
      const dirHandle = projectDirHandlesRef.current[proj.id];
      if (dirHandle) {
        const wrote = await writeProjectToDirectoryHandle(
          dirHandle,
          proj,
          nextProjectScripts,
          tasks,
          moduleRecords
        );
        if (wrote) {
          showToast(
            `Screenplay "${newDoc.name}" saved directly into folder ${proj.storageLocation || dirHandle.name}`,
            'success'
          );
          return;
        }
      }
    }
    logAuditEvent(
      'Created Screenplay',
      `Created screenplay "${newDoc.name}" (Version ${wizVersionNumber})`,
      'screenplay',
      { projectId: currentProjectId, projectName: proj?.name }
    );
    showToast(
      `Screenplay "${newDoc.name}" (Version ${wizVersionNumber}) created`,
      'success'
    );
  };

  const handleOpenScriptFromList = (doc: ScreenplayDoc) => {
    if (doc.locked && doc.pwd) {
      setUnlockModal({
        kind: 'screenplay',
        targetId: doc.id,
        targetName: doc.name,
        expectedPwd: doc.pwd,
      });
      setUnlockPwdInput('');
      setUnlockError('');
      return;
    }
    navigateTo({
      view: 'screenplay-editor',
      projectId: currentProjectId || undefined,
      projectName: currentProject?.name,
      scriptId: doc.id,
      scriptTitle: doc.name,
    });
  };

  const handleSaveScreenplayDoc = (projectId: string, updatedScript: ScreenplayDoc) => {
    setScreenplaysByProject((prev) => {
      const mergedList = mergeScreenplayLists(prev[projectId] || [], [updatedScript]);
      const nextMap = {
        ...prev,
        [projectId]: mergedList,
      };
      try {
        const fullPayload: WorkspaceBackupPayload = {
          schemaVersion: '1.0',
          syncedAt: new Date().toISOString(),
          studioName,
          defaultMargin,
          draftEdgeShadow,
          projects,
          screenplaysByProject: nextMap,
          tasks,
          moduleRecords,
          bin,
        };
        localStorage.setItem('filmstudio_full_workspace_v1', JSON.stringify(fullPayload));
      } catch {
        // Ignore storage quota errors
      }
      return nextMap;
    });

    fetch('/api/workspace/screenplay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, screenplay: updatedScript }),
    }).catch(() => {});
  };

  const handleConfirmDuplicateScript = async () => {
    if (!dupTargetScript || !currentProjectId) return;
    if (!effectiveAccess.canSubModule('write_screenplays', 'duplicate')) {
      showToast('Duplicate permission is disabled for your current role on Screenplays.', 'error');
      setDupTargetScript(null);
      return;
    }
    const now = Date.now();
    const copy: ScreenplayDoc = {
      ...dupTargetScript,
      id: now,
      name: dupNameInput.trim() || `${dupTargetScript.name} copy`,
      lines: dupTargetScript.lines.map((l) => ({ ...l })),
      createdAt: now,
      updatedAt: now,
    };
    const currentList = screenplaysByProject[currentProjectId] || [];
    const idx = currentList.findIndex((s) => s.id === dupTargetScript.id);
    const nextList = [...currentList];
    nextList.splice(idx + 1, 0, copy);

    setScreenplaysByProject((prev) => ({
      ...prev,
      [currentProjectId]: nextList,
    }));
    fetch('/api/workspace/screenplay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: currentProjectId, screenplay: copy }),
    }).catch(() => {});
    setDupTargetScript(null);

    const proj = projects.find((p) => p.id === currentProjectId);
    if (proj) {
      const dirHandle = projectDirHandlesRef.current[proj.id];
      if (dirHandle) {
        const wrote = await writeProjectToDirectoryHandle(
          dirHandle,
          proj,
          nextList,
          tasks,
          moduleRecords
        );
        if (wrote) {
          showToast(`Duplicated "${copy.name}" & saved to project folder`, 'success');
          return;
        }
      }
    }
    showToast(`Duplicated as "${copy.name}"`, 'success');
  };

  const openSubModule = (title: string) => {
    const stageForTitle: 'write' | 'breakdown' | 'visualize' | 'plan' | 'shoot' | null =
      title === 'Docs' || title === 'Screenplays'
        ? 'write'
        : (BREAKDOWN_SUBMODULE_TITLES as readonly string[]).includes(title)
        ? 'breakdown'
        : title === 'Shot Lists' || title === 'Storyboards' || title === 'Lookbooks'
        ? 'visualize'
        : (PLAN_SUBMODULE_TITLES as readonly string[]).includes(title)
        ? 'plan'
        : (SHOOT_SUBMODULE_TITLES as readonly string[]).includes(title)
        ? 'shoot'
        : null;
    if (
      !canViewSubModuleByTitle(title) ||
      (stageForTitle && !effectiveAccess.canAccessStage(stageForTitle))
    ) {
      showToast(`"${title}" is restricted for your current role.`, 'warn');
      return;
    }
    if (title === 'Screenplays') {
      navigateTo({
        view: 'screenplay-list',
        projectId: currentProjectId || undefined,
        projectName: currentProject?.name,
      });
      return;
    }
    navigateTo({
      view: 'module-workspace',
      subModuleTitle: title,
      projectId: currentProjectId || undefined,
      projectName: currentProject?.name,
    });
  };

  // Filtered projects for Home View (Scoped to Key-Linked Projects for Team Users)
  const searchedProjects = filterProjectsList(visibleProjects, searchQuery).filter(
    (p) => {
      if (statusCategoryFilter === 'all') return true;
      const badge = getJiraStatusBadgeProps(p.status);
      return badge.category === statusCategoryFilter;
    }
  );

  const todoCount = visibleProjects.filter(
    (p) => getJiraStatusBadgeProps(p.status).category === 'todo'
  ).length;
  const inProgressCount = visibleProjects.filter(
    (p) => getJiraStatusBadgeProps(p.status).category === 'inprogress'
  ).length;
  const doneCount = visibleProjects.filter(
    (p) => getJiraStatusBadgeProps(p.status).category === 'done'
  ).length;

  const renderTopRightPermissionBadge = () => {
    const userSpec = getUserTypeLabelAndColors({
      userName: profileUserInfo.name,
      userId: profileUserInfo.userId,
      role: isEffectiveMasterAdmin
        ? 'Master Admin'
        : isCurrentGuestUser
        ? 'Guest User'
        : profileUserInfo.role,
      accountType: isCurrentGuestUser ? 'guest' : 'team',
    });
    const displayBadgeLabel = formatTopBarUserBadgeLabel(userSpec.label);

    if (isEffectiveMasterAdmin) {
      return (
        <span
          data-testid="top-user-type-badge"
          title={`Signed in as ${displayBadgeLabel} (${profileUserInfo.email})`}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[11px] font-extrabold tracking-wide whitespace-nowrap shrink-0 border"
          style={{
            backgroundColor: userSpec.bgColor,
            color: userSpec.textColor,
            borderColor: userSpec.borderColor,
          }}
        >
          <Crown className="w-3.5 h-3.5 shrink-0" style={{ color: userSpec.dotColor }} />
          <span>{displayBadgeLabel}</span>
        </span>
      );
    }
    if (isCurrentGuestUser) {
      return (
        <span
          data-testid="top-user-type-badge"
          title={`${displayBadgeLabel} (${profileUserInfo.userId}) — 100% Read-Only (No Copy / No Export)`}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[11px] font-extrabold tracking-wide whitespace-nowrap shrink-0 border"
          style={{
            backgroundColor: userSpec.bgColor,
            color: userSpec.textColor,
            borderColor: userSpec.borderColor,
          }}
        >
          <Lock className="w-3 h-3 shrink-0" style={{ color: userSpec.dotColor }} />
          <span>{displayBadgeLabel}</span>
        </span>
      );
    }
    const spec = TEAM_PERMISSION_SPECS[effectivePermission] || TEAM_PERMISSION_SPECS.view;
    return (
      <span
        data-testid="top-user-type-badge"
        title={`${displayBadgeLabel} • ${spec.label} — Key: ${profileUserInfo.accessKey}`}
        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[11px] font-extrabold tracking-wide whitespace-nowrap shrink-0 border"
        style={{
          backgroundColor: userSpec.bgColor,
          color: userSpec.textColor,
          borderColor: userSpec.borderColor,
        }}
      >
        <KeyRound className="w-3 h-3 shrink-0" style={{ color: userSpec.dotColor }} />
        <span>{displayBadgeLabel}</span>
      </span>
    );
  };

  const currentRouteDepth = getRouteDepth(activeView);
  const routeDrillDir = getDrillDirection(prevRouteDepthRef.current, currentRouteDepth);
  useEffect(() => {
    prevRouteDepthRef.current = currentRouteDepth;
  }, [currentRouteDepth]);

  const viewMotionClass =
    routeDrillDir === 'forward'
      ? 'fs-drill-forward'
      : routeDrillDir === 'back'
      ? 'fs-drill-back'
      : 'fs-anim-view';

  const homeMobileTabIndicator = useSlidingTabIndicator(homeMobileTab, [
    activeView,
    effectiveAccess.activitiesScope,
  ]);
  const projectStageTabIndicator = useSlidingTabIndicator(activeModuleTab, [
    activeView,
    currentProjectId,
    effectiveAccess.baseLevel,
  ]);
  const settingsTopTabIndicator = useSlidingTabIndicator(settingsTab, [
    activeView,
    isEffectiveMasterAdmin,
  ]);
  const mobileBottomNavActiveId = computeMobileBottomNavState({
    activeView,
    unreadChatsCount: 0,
  }).activeTabId;
  const mobileBottomNavIndicator = useSlidingTabIndicator(mobileBottomNavActiveId, [
    activeView,
    isChatHidden,
    effectiveAccess.activitiesScope,
  ]);

  return (
    <>
      {showLoginScreen && (
        <LoginScreen
          studioName={studioName}
          createdTeamUsers={createdTeamUsers}
          activeWorkspaceKey={sharedWorkspaceDoc?.activeAccessKey || 'FS-TEAM-2026'}
          prefillUserId={prefillLoginUserId}
          prefillAccessKey={prefillLoginAccessKey}
          initialMode="team"
          isGoogleLoggingIn={isDriveLoggingIn}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onTeamUserLogin={handleLoginWithTeamCredentials}
          onMasterCredentialsLogin={handleLoginWithMasterCredentials}
          onMasterGoogleLogin={handleGoogleLogin}
        />
      )}

      {!showLoginScreen && showSplash && (
        <SplashScreen
          userName={profileUserInfo.name}
          userRole={profileUserInfo.role}
          userPermission={profileUserInfo.permission}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onEnter={() => setShowSplash(false)}
          onSwitchAccount={() => {
            setShowLoginScreen(true);
            setShowSplash(true);
          }}
        />
      )}

      {!showLoginScreen && (
      <div
        className={`flex w-full h-[100dvh] max-h-[100dvh] min-h-0 overflow-hidden bg-[var(--bg)] text-[var(--txt)] ${
          !canCopyClipboard ? 'select-none' : ''
        }`}
        onCopy={(e) => {
          if (!canCopyClipboard) {
            e.preventDefault();
            showToast(
              isCurrentGuestUser
                ? 'Guest Read-Only Mode: Copying text is disabled.'
                : 'Copy to Clipboard is disabled for your current role.',
              'warn'
            );
          }
        }}
        onCut={(e) => {
          if (!canCopyClipboard) {
            e.preventDefault();
            showToast(
              isCurrentGuestUser
                ? 'Guest Read-Only Mode: Cutting text is disabled.'
                : 'Copy to Clipboard is disabled for your current role.',
              'warn'
            );
          }
        }}
        onContextMenu={(e) => {
          if (!canCopyClipboard) {
            e.preventDefault();
            showToast(
              isCurrentGuestUser
                ? 'Guest Read-Only Mode: Context menu is disabled.'
                : 'Copy to Clipboard is disabled for your current role.',
              'warn'
            );
          }
        }}
      >
        {/* ════════════ LEFT SIDEBAR (Smooth Desktop Rail Glide) ════════════ */}
        <aside
          aria-hidden={!mainNavOpen}
          className={`fs-rail-glide h-full max-h-full min-h-0 overflow-y-auto overflow-x-hidden bg-[var(--bg-sidebar)] hidden md:flex flex-col items-center justify-between pt-3 sm:pt-4 pb-[max(3.25rem,calc(env(safe-area-inset-bottom,0px)+2.25rem))] sm:pb-[max(2.75rem,calc(env(safe-area-inset-bottom,0px)+1.75rem))] lg:pb-5 shrink-0 z-20 select-none ${
            mainNavOpen
              ? 'w-[68px] sm:w-[72px] opacity-100 border-r border-[var(--border-divider)] shadow-sm'
              : 'w-0 opacity-0 border-r-0 pointer-events-none'
          }`}
        >
            <div className="flex flex-col items-center w-full shrink-0">
              {/* Logo */}
              <button
                type="button"
                onClick={goHome}
                title="Film Studio — End to End Film Workspace"
                aria-label="Film Studio Home"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[var(--bg-card)] border border-[var(--border-divider)] flex items-center justify-center p-1 mb-3 sm:mb-5 shadow-sm transition-all hover:scale-105 hover:bg-[var(--bg-hover)] cursor-pointer shrink-0 overflow-hidden"
              >
                <img
                  src="/favicon.ico"
                  alt="Film Studio Logo"
                  className="w-full h-full object-contain"
                />
              </button>

              {/* Primary Navigation Items (Home, Projects, Tasks, Chats) */}
              <nav className="flex flex-col items-center gap-1 sm:gap-1.5 w-full shrink-0">
                {[
                  {
                    id: 'home',
                    label: 'Home',
                    icon: Home,
                    active: activeView === 'home',
                    badgeCount: 0,
                    onClick: goHome,
                  },
                  {
                    id: 'projects',
                    label: 'Projects',
                    icon: FolderKanban,
                    active:
                      activeView === 'projects' ||
                      activeView === 'detail' ||
                      activeView === 'screenplay-list' ||
                      activeView === 'screenplay-editor' ||
                      activeView === 'module-workspace',
                    badgeCount: 0,
                    onClick: () => {
                      navigateTo({ view: 'projects' });
                    },
                  },
                  {
                    id: 'tasks',
                    label: 'Tasks',
                    icon: CheckSquare,
                    active: activeView === 'global-tasks',
                    badgeCount: 0,
                    hidden:
                      !isEffectiveMasterAdmin &&
                      effectiveAccess.activitiesScope === 'disabled' &&
                      !effectiveAccess.canAccessStage('plan'),
                    onClick: () => navigateTo({ view: 'global-tasks' }),
                  },
                  {
                    id: 'chats',
                    label: 'Chats',
                    icon: MessageSquare,
                    active: activeView === 'chats',
                    hidden: effectiveAccess.chatAccess === 'hidden',
                    badgeCount: getVisibleChatChannelsForUser(teamChatsArchive, {
                      isMasterAdmin: isEffectiveMasterAdmin,
                      userId: profileUserInfo.userId,
                      isGuest: isCurrentGuestUser,
                      visibleProjectIds: visibleProjects.map((p) => p.id),
                      teamUsers: createdTeamUsers,
                      permissionPresets,
                    }).reduce((acc, ch) => {
                      const msgs = teamChatsArchive.messagesByChannel?.[ch.id] || [];
                      return (
                        acc +
                        getUnreadChatMessageCount(
                          msgs,
                          profileUserInfo.userId,
                          currentActorLabel
                        )
                      );
                    }, 0),
                    onClick: () => {
                      setPendingChatNavTarget(null);
                      setActiveChatChannelId(null);
                      setChatHomeResetNonce((n) => n + 1);
                      navigateTo({ view: 'chats' });
                    },
                  },
                ]
                  .filter((item) => !('hidden' in item && item.hidden))
                  .map((item) => {
                  const Icon = item.icon;
                  const tooltipMap: Record<string, string> = {
                    home: 'Home — Production Status Dashboard',
                    projects: 'Projects — My Productions & Workspaces',
                    tasks: 'Tasks — Global Production Checklist',
                    chats: 'Chats — Channels & Direct Messages',
                  };
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`left-nav-${item.id}`}
                      title={tooltipMap[item.id] || item.label}
                      aria-current={item.active ? 'page' : undefined}
                      onClick={item.onClick}
                      className={`group relative w-full py-2.5 flex flex-col items-center gap-1 transition-all cursor-pointer shrink-0 ${
                        item.active
                          ? 'text-[#2684FF] bg-[rgba(38,132,255,0.12)]'
                          : 'text-[var(--txt-muted)] hover:text-[var(--txt-primary)] hover:bg-[rgba(38,132,255,0.06)]'
                      }`}
                    >
                      {item.active ? (
                        <span
                          data-testid={`left-nav-active-bar-${item.id}`}
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-[#2684FF] rounded-r-full shadow-[0_0_8px_rgba(38,132,255,0.45)]"
                        />
                      ) : (
                        <span className="absolute left-0 top-3 bottom-3 w-[3px] bg-[#2684FF]/0 group-hover:bg-[#2684FF]/40 rounded-r-full transition-colors" />
                      )}
                      <div className="relative">
                        <Icon className="w-[19px] h-[19px] transition-transform group-hover:scale-105" />
                        {item.badgeCount > 0 && (
                          <span
                            key={item.badgeCount}
                            className="fs-badge-pop absolute -top-1.5 -right-2.5 px-1 min-w-[15px] h-[15px] rounded-full bg-[#DE350B] text-white text-[9px] font-extrabold flex items-center justify-center leading-none"
                          >
                            {item.badgeCount > 99 ? '99+' : item.badgeCount}
                          </span>
                        )}
                      </div>
                      <span className="text-[9.5px] font-semibold uppercase tracking-wider">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Controls: Quick Jump + Theme Toggle + Combined Profile & Account Settings Button */}
            <div className="mt-4 pt-3 border-t border-[var(--border-divider)] flex flex-col items-center gap-2.5 w-full shrink-0 mb-3 sm:mb-4 lg:mb-0">
              <button
                type="button"
                data-testid="left-rail-quick-jump-btn"
                onClick={() => setShowGlobalCommandPalette(true)}
                title="Quick Jump across Workspace (Ctrl+K)"
                aria-label="Open Quick Jump (Ctrl+K)"
                className="fs-btn-pop w-9 h-9 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-divider)] hover:bg-[#0052CC] hover:border-[#0052CC] hover:text-white text-[var(--txt-primary)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                title={darkMode ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                aria-label="Toggle color theme"
                className="fs-theme-toggle fs-btn-pop w-9 h-9 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-divider)] hover:bg-[#0052CC] hover:text-white text-[var(--txt-primary)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                data-testid="left-nav-settings"
                onClick={() => {
                  navigateTo({ view: 'settings', settingsTab: 'general' });
                }}
                title={`Settings & Profile: ${profileUserInfo.name} (${profileUserInfo.role})`}
                aria-label="Settings and Profile"
                aria-current={activeView === 'settings' ? 'page' : undefined}
                className="relative group w-full py-1.5 flex flex-col items-center gap-1 cursor-pointer shrink-0"
              >
                {activeView === 'settings' && (
                  <span
                    data-testid="left-nav-active-bar-settings"
                    className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-[#2684FF] rounded-r-full shadow-[0_0_8px_rgba(38,132,255,0.45)]"
                  />
                )}
                <span
                  className={`relative w-10 h-10 rounded-full bg-gradient-to-br from-[#0052CC] to-[#2684FF] text-white font-display font-bold text-xs flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 ${
                    activeView === 'settings'
                      ? 'ring-2 ring-[#2684FF] ring-offset-2 ring-offset-[var(--bg-sidebar)]'
                      : ''
                  }`}
                >
                  <span>{profileUserInfo.initials}</span>
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0B132B] border border-[#2684FF] flex items-center justify-center text-[#2684FF] shadow-xs">
                    <Settings className="w-2.5 h-2.5" />
                  </span>
                </span>
                <span
                  className={`text-[9px] font-semibold uppercase tracking-wider leading-none ${
                    activeView === 'settings'
                      ? 'text-[#2684FF]'
                      : 'text-[var(--txt-muted)] group-hover:text-[var(--txt-primary)]'
                  }`}
                >
                  Account
                </span>
              </button>
            </div>
          </aside>

        {/* ════════════ MAIN SHELL ════════════ */}
        <main className="flex-1 flex flex-col overflow-hidden relative min-w-0">
          {/* ── 1A. HOME VIEW (Project Status Tracking Dashboard) ── */}
          {activeView === 'home' && (() => {
            const homeTabCounts = computeHomeMobileTabCounts(
              visibleProjects.length,
              activityRecorders,
              {
                isMasterAdmin: isEffectiveMasterAdmin,
                currentUserId: profileUserInfo.userId,
              }
            );
            return (
              <div key="view-home" className={`${viewMotionClass} flex flex-col h-full overflow-hidden`}>
                {/* Topbar — Single-row h-14 on Mobile (Teams-style) & Full Header on Desktop */}
                <header className="h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4 shrink-0">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    {renderGlobalNavControls()}
                    <h1 className="font-display text-sm sm:text-lg font-extrabold text-[var(--txt)] truncate">
                      <span className="sm:hidden">Status Dashboard</span>
                      <span className="hidden sm:inline">
                        Film Studio &middot; Status Dashboard
                      </span>
                    </h1>
                    <span
                      className="hidden md:inline-block text-[11px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider tabular-nums shrink-0"
                      style={{ background: '#DEEBFF', color: '#0052CC' }}
                    >
                      {visibleProjects.length} project{visibleProjects.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigateTo({ view: 'projects' })}
                      className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#0052CC] bg-[rgba(38,132,255,0.1)] text-[#2684FF] hover:bg-[#0052CC] hover:text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FolderKanban className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden sm:inline">
                        My Productions ({visibleProjects.length})
                      </span>
                      <span className="sm:hidden">Projects ({visibleProjects.length})</span>
                    </button>

                    {canCreateProject && (
                      <button
                        type="button"
                        onClick={openCreateProjectModal}
                        className="fs-plus-pop flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New</span>
                        <span className="hidden sm:inline">Project</span>
                      </button>
                    )}

                    {/* Top-Right Edge Visual Permission Badge */}
                    <div className="hidden sm:inline-flex">
                      {renderTopRightPermissionBadge()}
                    </div>
                  </div>
                </header>

                {/* ── MOBILE 2-TAB SEGMENTED SWITCHER (Teams-style, < md) ── */}
                {!isCurrentGuestUser &&
                  (isEffectiveMasterAdmin || effectiveAccess.activitiesScope !== 'disabled') && (
                  <div
                    ref={homeMobileTabIndicator.containerRef}
                    data-testid="home-mobile-tabs"
                    className="md:hidden relative bg-[var(--bg-mid)] border-b border-[var(--border)] p-2 grid grid-cols-2 gap-1.5 shrink-0"
                  >
                    {homeMobileTabIndicator.indicator.visible && (
                      <span
                        aria-hidden="true"
                        className={`fs-tab-indicator ${
                          homeMobileTabIndicator.hasInitialized ? 'fs-tab-indicator-animated' : ''
                        } absolute top-2 bottom-2 left-0 rounded-lg bg-[#0052CC] shadow-2xs`}
                        style={{
                          width: `${homeMobileTabIndicator.indicator.width}px`,
                          transform: `translate3d(${homeMobileTabIndicator.indicator.x}px, 0, 0)`,
                        }}
                      />
                    )}
                    <button
                      ref={homeMobileTabIndicator.registerTab('status')}
                      type="button"
                      data-testid="home-mobile-tab-status"
                      onClick={() => setHomeMobileTab('status')}
                      className={`relative z-10 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer fs-nav-tap ${
                        homeMobileTab === 'status'
                          ? 'text-white'
                          : 'text-[var(--txt-2)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <FolderKanban className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Project Status</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[9.5px] tabular-nums ${
                          homeMobileTab === 'status'
                            ? 'bg-white/25 text-white'
                            : 'bg-[var(--bg-subtle)] text-[var(--txt-2)]'
                        }`}
                      >
                        {homeTabCounts.statusCount}
                      </span>
                    </button>

                    <button
                      ref={homeMobileTabIndicator.registerTab('activities')}
                      type="button"
                      data-testid="home-mobile-tab-activities"
                      onClick={() => setHomeMobileTab('activities')}
                      className={`relative z-10 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer fs-nav-tap ${
                        homeMobileTab === 'activities'
                          ? 'text-white'
                          : 'text-[var(--txt-2)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Activity Recorder</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[9.5px] tabular-nums ${
                          homeMobileTab === 'activities'
                            ? 'bg-white/25 text-white'
                            : 'bg-[var(--bg-subtle)] text-[var(--txt-2)]'
                        }`}
                      >
                        {homeTabCounts.activityCount}
                      </span>
                    </button>
                  </div>
                )}

                {/* Main Content: Project Status Tracking Dashboard & Activities Recorder */}
                <div className="flex-1 overflow-y-auto p-3 sm:p-6">
                  {/* ── SECTION 1: PROJECT STATUS TRACKING DASHBOARD ── */}
                  <div
                    data-testid="home-status-dashboard"
                    className={`${
                      homeMobileTab === 'status' ||
                      isCurrentGuestUser ||
                      (!isEffectiveMasterAdmin && effectiveAccess.activitiesScope === 'disabled')
                        ? 'block'
                        : 'hidden'
                    } md:block p-3 sm:p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-divider)] shadow-xs`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-3.5">
                      <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
                        <span className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[var(--txt-primary)]">
                          Project Status Tracking Dashboard
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[rgba(38,132,255,0.12)] text-[#2684FF] font-bold whitespace-nowrap shrink-0">
                          {visibleProjects.length} Active
                        </span>
                      </div>
                      <div className="hidden sm:block text-[11px] text-[var(--txt-muted)]">
                        Live stage status across Screenplay, Breakdown, Visualize, Plan &amp; Tasks, and Shoot
                      </div>
                    </div>

                    {visibleProjects.length === 0 ? (
                      <div className="p-6 text-center rounded-lg border border-dashed border-[var(--border-divider)] text-xs text-[var(--txt-muted)]">
                        No projects linked to your Team Access Key yet.
                      </div>
                    ) : (
                      <>
                        {/* ── MOBILE STATUS CARDS (< md) ── */}
                        <div
                          data-testid="home-mobile-status-cards"
                          className="md:hidden flex flex-col gap-3"
                        >
                          {visibleProjects.map((proj) => {
                            const summary = computeProjectStageStatusSummary(
                              proj,
                              screenplaysByProject[proj.id] || [],
                              tasks,
                              moduleRecords
                            );
                            const badgeProps = getJiraStatusBadgeProps(proj.status);
                            const renderMobileStageTile = (
                              stageTitle: string,
                              stageInfo: {
                                statusLabel: 'Completed' | 'In Progress' | 'Pending';
                                summaryText: string;
                              },
                              onClickStage: () => void,
                              spanFull?: boolean
                            ) => {
                              const isDone = stageInfo.statusLabel === 'Completed';
                              const isProg = stageInfo.statusLabel === 'In Progress';
                              return (
                                <button
                                  type="button"
                                  onClick={onClickStage}
                                  className={`text-left px-2.5 py-2 rounded-lg border transition-all cursor-pointer active:scale-[0.99] ${
                                    spanFull ? 'col-span-2' : ''
                                  } ${
                                    isDone
                                      ? 'bg-[#E3FCEF]/40 border-[#36B37E]/40 text-[var(--txt)]'
                                      : isProg
                                      ? 'bg-[#DEEBFF]/30 border-[#2684FF]/40 text-[var(--txt)]'
                                      : 'bg-[var(--bg-subtle)] border-[var(--border-divider)] text-[var(--txt-muted)]'
                                  }`}
                                >
                                  {spanFull ? (
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="text-[11px] font-bold text-[var(--txt)]">
                                        {stageTitle}
                                      </span>
                                      <span
                                        className={`text-[9px] font-extrabold uppercase tracking-wider shrink-0 whitespace-nowrap ${
                                          isDone
                                            ? 'text-[#006644]'
                                            : isProg
                                            ? 'text-[#0052CC]'
                                            : 'text-[var(--txt-muted)]'
                                        }`}
                                      >
                                        {stageInfo.statusLabel}
                                      </span>
                                    </div>
                                  ) : (
                                    <div>
                                      <div className="text-[11px] font-bold text-[var(--txt)] leading-tight">
                                        {stageTitle}
                                      </div>
                                      <div
                                        className={`text-[9px] font-extrabold uppercase tracking-wider mt-0.5 whitespace-nowrap ${
                                          isDone
                                            ? 'text-[#006644]'
                                            : isProg
                                            ? 'text-[#0052CC]'
                                            : 'text-[var(--txt-muted)]'
                                        }`}
                                      >
                                        {stageInfo.statusLabel}
                                      </div>
                                    </div>
                                  )}
                                  <div className="text-[10px] text-[var(--txt-muted)] truncate mt-0.5 tabular-nums">
                                    {stageInfo.summaryText}
                                  </div>
                                </button>
                              );
                            };

                            return (
                              <div
                                key={proj.id}
                                className="p-3 rounded-xl bg-[var(--bg-subtle)]/50 border border-[var(--border-divider)] flex flex-col gap-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div
                                    onClick={() => handleOpenProject(proj)}
                                    className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                                  >
                                    <div
                                      className="w-11 h-7 rounded-md overflow-hidden shrink-0 border border-[var(--border)] flex items-center justify-center relative"
                                      style={{
                                        background:
                                          'linear-gradient(135deg, #091E42 0%, #172B4D 100%)',
                                      }}
                                    >
                                      {proj.thumbnailUrl ? (
                                        <img
                                          src={proj.thumbnailUrl}
                                          alt={proj.name}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <span className="font-display font-extrabold text-[10px] text-white/90 tracking-wider">
                                          {proj.initials || getInitials(proj.name)}
                                        </span>
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="font-display font-bold text-xs text-[var(--txt)] truncate flex items-center gap-1">
                                        <span className="truncate">{proj.name}</span>
                                        {proj.locked && (
                                          <Lock className="w-3 h-3 text-[#FFAB00] shrink-0" />
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-0.5">
                                        <span
                                          className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider"
                                          style={{
                                            background: badgeProps.bg,
                                            color: badgeProps.text,
                                          }}
                                        >
                                          {badgeProps.displayStatus}
                                        </span>
                                        <span className="text-[10px] text-[var(--txt-muted)] truncate">
                                          {proj.type}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex flex-col items-end shrink-0">
                                    <span className="font-mono font-extrabold text-xs text-[#0052CC] tabular-nums">
                                      {summary.overallProgressPct}%
                                    </span>
                                    <div className="w-14 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden mt-1 border border-[var(--border-divider)]">
                                      <div
                                        className="fs-progress-bar h-full rounded-full bg-[#0052CC] transition-all"
                                        style={{ width: `${summary.overallProgressPct}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-1.5">
                                  {renderMobileStageTile('Screenplay', summary.stages.write, () => {
                                    if (proj.locked) {
                                      handleOpenProject(proj);
                                      return;
                                    }
                                    navigateTo({
                                      view: 'screenplay-list',
                                      projectId: proj.id,
                                      projectName: proj.name,
                                    });
                                  })}
                                  {renderMobileStageTile('Breakdown', summary.stages.breakdown, () => {
                                    if (proj.locked) {
                                      handleOpenProject(proj);
                                      return;
                                    }
                                    setActiveModuleTab('breakdown');
                                    navigateTo({
                                      view: 'detail',
                                      projectId: proj.id,
                                      projectName: proj.name,
                                    });
                                  })}
                                  {renderMobileStageTile('Visualize', summary.stages.visualize, () => {
                                    if (proj.locked) {
                                      handleOpenProject(proj);
                                      return;
                                    }
                                    setActiveModuleTab('visualize');
                                    navigateTo({
                                      view: 'detail',
                                      projectId: proj.id,
                                      projectName: proj.name,
                                    });
                                  })}
                                  {renderMobileStageTile('Plan & Tasks', summary.stages.plan, () => {
                                    if (proj.locked) {
                                      handleOpenProject(proj);
                                      return;
                                    }
                                    setActiveModuleTab('plan');
                                    navigateTo({
                                      view: 'detail',
                                      projectId: proj.id,
                                      projectName: proj.name,
                                    });
                                  })}
                                  {renderMobileStageTile(
                                    'Shoot Stage',
                                    summary.stages.shoot,
                                    () => {
                                      if (proj.locked) {
                                        handleOpenProject(proj);
                                        return;
                                      }
                                      setActiveModuleTab('shoot');
                                      navigateTo({
                                        view: 'detail',
                                        projectId: proj.id,
                                        projectName: proj.name,
                                      });
                                    },
                                    true
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* ── DESKTOP 7-COLUMN TABLE (md:block — 100% Untouched) ── */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse min-w-[720px]">
                            <thead>
                              <tr className="border-b border-[var(--border-divider)] text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-muted)]">
                                <th className="py-2 pr-3">Project &amp; Phase</th>
                                <th className="py-2 px-2">Screenplay</th>
                                <th className="py-2 px-2">Breakdown</th>
                                <th className="py-2 px-2">Visualize</th>
                                <th className="py-2 px-2">Plan &amp; Tasks</th>
                                <th className="py-2 px-2">Shoot</th>
                                <th className="py-2 pl-3 text-right">Overall</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-divider)] text-xs">
                              {visibleProjects.map((proj) => {
                                const summary = computeProjectStageStatusSummary(
                                  proj,
                                  screenplaysByProject[proj.id] || [],
                                  tasks,
                                  moduleRecords
                                );
                                const badgeProps = getJiraStatusBadgeProps(proj.status);
                                const renderStagePill = (
                                  stageInfo: {
                                    statusLabel: 'Completed' | 'In Progress' | 'Pending';
                                    summaryText: string;
                                  },
                                  onClickStage: () => void
                                ) => {
                                  const isDone = stageInfo.statusLabel === 'Completed';
                                  const isProg = stageInfo.statusLabel === 'In Progress';
                                  return (
                                    <button
                                      type="button"
                                      onClick={onClickStage}
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer hover:border-[#2684FF] ${
                                        isDone
                                          ? 'bg-[#E3FCEF]/40 border-[#36B37E]/40 text-[var(--txt)]'
                                          : isProg
                                          ? 'bg-[#DEEBFF]/30 border-[#2684FF]/40 text-[var(--txt)]'
                                          : 'bg-[var(--bg-subtle)] border-[var(--border-divider)] text-[var(--txt-muted)]'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span
                                          className={`text-[10px] font-extrabold uppercase tracking-wider ${
                                            isDone
                                              ? 'text-[#006644]'
                                              : isProg
                                              ? 'text-[#0052CC]'
                                              : 'text-[var(--txt-muted)]'
                                          }`}
                                        >
                                          {stageInfo.statusLabel}
                                        </span>
                                      </div>
                                      <div className="text-[10px] text-[var(--txt-muted)] truncate mt-0.5 tabular-nums">
                                        {stageInfo.summaryText}
                                      </div>
                                    </button>
                                  );
                                };

                                return (
                                  <tr
                                    key={proj.id}
                                    className="hover:bg-[var(--bg-hover)] transition-colors"
                                  >
                                    <td className="py-2.5 pr-3">
                                      <div className="flex items-center gap-2.5">
                                        <div
                                          onClick={() => handleOpenProject(proj)}
                                          className="w-12 h-7 rounded-md overflow-hidden shrink-0 border border-[var(--border)] flex items-center justify-center relative cursor-pointer"
                                          style={{
                                            background:
                                              'linear-gradient(135deg, #091E42 0%, #172B4D 100%)',
                                          }}
                                        >
                                          {proj.thumbnailUrl ? (
                                            <img
                                              src={proj.thumbnailUrl}
                                              alt={proj.name}
                                              className="w-full h-full object-cover"
                                            />
                                          ) : (
                                            <span className="font-display font-extrabold text-[10px] text-white/90 tracking-wider">
                                              {proj.initials || getInitials(proj.name)}
                                            </span>
                                          )}
                                        </div>
                                        <div>
                                          <button
                                            type="button"
                                            onClick={() => handleOpenProject(proj)}
                                            className="font-display font-bold text-xs sm:text-sm text-[var(--txt)] hover:text-[#0052CC] cursor-pointer text-left flex items-center gap-1.5"
                                          >
                                            <span>{proj.name}</span>
                                            {proj.locked && (
                                              <Lock className="w-3 h-3 text-[#FFAB00]" />
                                            )}
                                          </button>
                                          <div className="flex items-center gap-1.5 mt-0.5">
                                            <span
                                              className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider"
                                              style={{
                                                background: badgeProps.bg,
                                                color: badgeProps.text,
                                              }}
                                            >
                                              {badgeProps.displayStatus}
                                            </span>
                                            <span className="text-[10px] text-[var(--txt-muted)]">
                                              {proj.type}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-2 px-1.5">
                                      {renderStagePill(summary.stages.write, () => {
                                        if (proj.locked) {
                                          handleOpenProject(proj);
                                          return;
                                        }
                                        navigateTo({
                                          view: 'screenplay-list',
                                          projectId: proj.id,
                                          projectName: proj.name,
                                        });
                                      })}
                                    </td>
                                    <td className="py-2 px-1.5">
                                      {renderStagePill(summary.stages.breakdown, () => {
                                        if (proj.locked) {
                                          handleOpenProject(proj);
                                          return;
                                        }
                                        setActiveModuleTab('breakdown');
                                        navigateTo({
                                          view: 'detail',
                                          projectId: proj.id,
                                          projectName: proj.name,
                                        });
                                      })}
                                    </td>
                                    <td className="py-2 px-1.5">
                                      {renderStagePill(summary.stages.visualize, () => {
                                        if (proj.locked) {
                                          handleOpenProject(proj);
                                          return;
                                        }
                                        setActiveModuleTab('visualize');
                                        navigateTo({
                                          view: 'detail',
                                          projectId: proj.id,
                                          projectName: proj.name,
                                        });
                                      })}
                                    </td>
                                    <td className="py-2 px-1.5">
                                      {renderStagePill(summary.stages.plan, () => {
                                        if (proj.locked) {
                                          handleOpenProject(proj);
                                          return;
                                        }
                                        setActiveModuleTab('plan');
                                        navigateTo({
                                          view: 'detail',
                                          projectId: proj.id,
                                          projectName: proj.name,
                                        });
                                      })}
                                    </td>
                                    <td className="py-2 px-1.5">
                                      {renderStagePill(summary.stages.shoot, () => {
                                        if (proj.locked) {
                                          handleOpenProject(proj);
                                          return;
                                        }
                                        setActiveModuleTab('shoot');
                                        navigateTo({
                                          view: 'detail',
                                          projectId: proj.id,
                                          projectName: proj.name,
                                        });
                                      })}
                                    </td>
                                    <td className="py-2 pl-3 text-right">
                                      <div className="inline-flex flex-col items-end">
                                        <span className="font-mono font-extrabold text-xs text-[#0052CC] tabular-nums">
                                          {summary.overallProgressPct}%
                                        </span>
                                        <div className="w-16 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden mt-1 border border-[var(--border-divider)]">
                                          <div
                                            className="fs-progress-bar h-full rounded-full bg-[#0052CC] transition-all"
                                            style={{ width: `${summary.overallProgressPct}%` }}
                                          />
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  {/* ── SECTION 2: ACTIVITIES RECORDER (Team User Silent Timer & Master Admin Full Table) ── */}
                  <div
                    className={`${
                      homeMobileTab === 'activities' ? 'block' : 'hidden'
                    } md:block`}
                  >
                    <ActivitiesRecorderPanel
                      isMasterAdmin={isEffectiveMasterAdmin}
                      isGuestUser={isCurrentGuestUser}
                      activitiesScope={effectiveAccess.activitiesScope}
                      currentUserId={profileUserInfo.userId}
                      currentUserName={profileUserInfo.name}
                      projects={visibleProjects}
                      teamUsers={createdTeamUsers}
                      activityRecorders={activityRecorders}
                      tasks={tasks}
                      screenplaysByProject={screenplaysByProject}
                      moduleRecords={moduleRecords}
                      onSaveActivityRecorderItem={handleSaveActivityRecorderItem}
                      onDeleteActivityRecorderItem={handleDeleteActivityRecorderItem}
                      onNavigateToLinkedAsset={handleNavigateToTaskLinkedAsset}
                      onOpenFullTasksHub={() => navigateTo({ view: 'global-tasks' })}
                      showToast={showToast}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── 1B. PROJECTS VIEW (My Productions) ── */}
          {activeView === 'projects' && (
            <div key="view-projects" className={`${viewMotionClass} flex flex-col h-full overflow-hidden`}>
              {/* Topbar — Single-row h-14 on Mobile (Teams-style) & Full Header on Desktop */}
              <header className="h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4 shrink-0">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  {renderGlobalNavControls()}
                  <h1 className="font-display text-sm sm:text-lg font-extrabold text-[var(--txt)] truncate">
                    My Productions
                  </h1>
                  <span
                    className="hidden sm:inline-block text-[11px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider tabular-nums shrink-0"
                    style={{ background: '#DEEBFF', color: '#0052CC' }}
                  >
                    {searchQuery.trim()
                      ? `${searchedProjects.length} result${
                          searchedProjects.length !== 1 ? 's' : ''
                        }`
                      : `${visibleProjects.length} project${
                          visibleProjects.length !== 1 ? 's' : ''
                        }`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                  {/* Desktop Search Input (hidden on mobile; mobile has dedicated search below 4-tab bar like Chats) */}
                  <div className="hidden md:flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1.5">
                    <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                    <input
                      type="text"
                      aria-label="Search projects"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search projects…"
                      className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-44"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setSearchQuery('')}
                        className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* View Toggle (Visible on both Mobile & Desktop) */}
                  <div className="flex items-center bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg p-0.5">
                    <button
                      type="button"
                      aria-label="Grid view"
                      onClick={() => setProjViewMode('grid')}
                      className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                        projViewMode === 'grid'
                          ? 'bg-[#0052CC] text-white'
                          : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="List view"
                      onClick={() => setProjViewMode('list')}
                      className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                        projViewMode === 'list'
                          ? 'bg-[#0052CC] text-white'
                          : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Export All ZIP (Hidden for Guest Users) */}
                  {canExportOrCopy && (
                    <button
                      type="button"
                      onClick={exportAllAsZip}
                      className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export All
                    </button>
                  )}

                  {/* Primary CTA (Master Admin Account Only) */}
                  {canCreateProject && (
                    <button
                      type="button"
                      onClick={openCreateProjectModal}
                      className="fs-plus-pop flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New</span>
                      <span className="hidden sm:inline">Project</span>
                    </button>
                  )}

                  {/* Top-Right Edge Visual Permission Badge */}
                  <div className="hidden sm:inline-flex">
                    {renderTopRightPermissionBadge()}
                  </div>
                </div>
              </header>

              {/* ── MOBILE 4-TAB SEGMENTED PHASE SWITCHER & SEARCH BAR (Teams-style, < md) ── */}
              <div
                data-testid="projects-mobile-controls"
                className="md:hidden bg-[var(--bg-mid)] border-b border-[var(--border)] shrink-0"
              >
                <div className="p-2 grid grid-cols-4 gap-1 border-b border-[var(--border-divider)]">
                  {(
                    [
                      {
                        id: 'all',
                        label: 'All',
                        count: visibleProjects.length,
                        icon: FolderKanban,
                      },
                      {
                        id: 'todo',
                        label: 'Pre-Prod',
                        count: todoCount,
                        icon: FileText,
                      },
                      {
                        id: 'inprogress',
                        label: 'Production',
                        count: inProgressCount,
                        icon: Film,
                      },
                      {
                        id: 'done',
                        label: 'Post-Prod',
                        count: doneCount,
                        icon: CheckCircle2,
                      },
                    ] as const
                  ).map((tab) => {
                    const IconComp = tab.icon;
                    const isActive = statusCategoryFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        data-testid={`projects-mobile-tab-${tab.id}`}
                        onClick={() => setStatusCategoryFilter(tab.id)}
                        className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer fs-btn-pop ${
                          isActive
                            ? 'bg-[#0052CC] text-white shadow-2xs'
                            : 'text-[var(--txt-2)] hover:bg-[var(--bg-hover)]'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          <IconComp className="w-3.5 h-3.5" />
                          <span
                            className={`px-1 rounded-full text-[9px] tabular-nums ${
                              isActive
                                ? 'bg-white/25 text-white'
                                : 'bg-[var(--bg-subtle)] text-[var(--txt-2)]'
                            }`}
                          >
                            {tab.count}
                          </span>
                        </div>
                        <span className="mt-0.5 truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="p-2.5 flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1.5">
                    <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                    <input
                      type="text"
                      aria-label="Search projects mobile"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search productions by title or genre…"
                      className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-full"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        aria-label="Clear search mobile"
                        onClick={() => setSearchQuery('')}
                        className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Main Content: My Productions */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-6">
                {/* ── DESKTOP 3-PHASE PRODUCTION STATUS BAR & FILTER (hidden on mobile; 100% Untouched on Desktop) ── */}
                <div className="hidden md:flex flex-wrap items-center justify-between gap-3 sm:gap-4 mb-5 pb-3.5 border-b border-[var(--border)]">
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--txt)]">
                      My Productions
                    </h2>
                    <p className="text-xs text-[var(--txt-3)]">
                      End to End Film Workspace &middot; Signed in as{' '}
                      <strong className="text-[var(--txt-2)]">
                        {profileUserInfo.name}
                      </strong>{' '}
                      ({profileUserInfo.role}) &middot;{' '}
                      <button
                        type="button"
                        onClick={handleLogoutTeamSession}
                        className="text-[#0052CC] font-bold hover:underline cursor-pointer"
                      >
                        Switch Account
                      </button>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setStatusCategoryFilter('all')}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer transition-colors ${
                        statusCategoryFilter === 'all'
                          ? 'bg-[#172B4D] text-white'
                          : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt-2)]'
                      }`}
                    >
                      All ({visibleProjects.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusCategoryFilter('todo')}
                      className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wider border cursor-pointer transition-all tabular-nums"
                      style={{
                        background: '#DFE1E6',
                        color: '#172B4D',
                        borderColor:
                          statusCategoryFilter === 'todo' ? '#172B4D' : '#C1C7D0',
                      }}
                    >
                      Pre-Production ({todoCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusCategoryFilter('inprogress')}
                      className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wider border cursor-pointer transition-all tabular-nums"
                      style={{
                        background: '#DEEBFF',
                        color: '#0052CC',
                        borderColor:
                          statusCategoryFilter === 'inprogress' ? '#0052CC' : '#B3D4FF',
                      }}
                    >
                      Production ({inProgressCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusCategoryFilter('done')}
                      className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wider border cursor-pointer transition-all tabular-nums"
                      style={{
                        background: '#E3FCEF',
                        color: '#006644',
                        borderColor:
                          statusCategoryFilter === 'done' ? '#006644' : '#ABF5D1',
                      }}
                    >
                      Post-Production ({doneCount})
                    </button>

                    {(statusCategoryFilter !== 'all' ||
                      searchQuery.trim().length > 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusCategoryFilter('all');
                          setSearchQuery('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-[11px] sm:text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Clear Filters</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Projects Grid / List */}
                <div
                  className={
                    projViewMode === 'grid'
                      ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4'
                      : 'flex flex-col gap-2.5'
                  }
                >
                  {searchedProjects.map((p, idx) => {
                    const badge = getJiraStatusBadgeProps(p.status);
                    const staggerDelay = getCappedStaggerDelayMs(idx, 24, 6);
                    return (
                      <div
                        key={p.id}
                        onClick={() => handleOpenProject(p)}
                        style={staggerDelay > 0 ? { animationDelay: `${staggerDelay}ms` } : undefined}
                        className={`fs-card-hover fs-anim-item group bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl overflow-hidden cursor-pointer transition-all hover:shadow-md ${
                          recentlyAddedProjectId === p.id ? 'fs-item-highlight' : ''
                        } ${
                          projViewMode === 'list'
                            ? 'flex items-center p-2.5 gap-4'
                            : 'flex flex-col'
                        }`}
                      >
                        {/* Option A: 16:9 Widescreen Film Frame Header in Grid View / 16:9 Mini Frame in List View */}
                        <div
                          className={`flex items-center justify-center shrink-0 relative overflow-hidden ${
                            projViewMode === 'list'
                              ? 'w-20 aspect-video rounded-lg border border-[var(--border)]'
                              : 'w-full aspect-video border-b border-[var(--border)]'
                          }`}
                          style={{
                            background:
                              'linear-gradient(135deg, #091E42 0%, #172B4D 55%, #0B132B 100%)',
                          }}
                        >
                          {p.thumbnailUrl ? (
                            <SmoothImage
                              src={p.thumbnailUrl}
                              alt={`${p.name} thumbnail`}
                              className="w-full h-full object-cover fs-media-zoom"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center select-none">
                              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 backdrop-blur-xs">
                                <Film
                                  className={
                                    projViewMode === 'list'
                                      ? 'w-3 h-3 text-[#4C9AFF]'
                                      : 'w-4 h-4 text-[#4C9AFF]'
                                  }
                                />
                                <span
                                  className={`font-display font-extrabold text-white tracking-wider ${
                                    projViewMode === 'list' ? 'text-xs' : 'text-lg'
                                  }`}
                                >
                                  {p.initials || getInitials(p.name)}
                                </span>
                              </div>
                              {projViewMode === 'grid' && (
                                <span className="text-[9.5px] font-semibold uppercase tracking-widest text-white/55 mt-1">
                                  16:9 Film Frame
                                </span>
                              )}
                            </div>
                          )}

                          {/* Subtle bottom gradient overlay for legibility */}
                          {projViewMode === 'grid' && (
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/55 to-transparent" />
                          )}

                          {/* Master-Only Thumbnail Upload / Edit Button */}
                          {canUploadThumbnail && projViewMode === 'grid' && (
                            <button
                              type="button"
                              aria-label={`Upload or change thumbnail for ${p.name}`}
                              title="Master Only: Upload or change 16:9 project thumbnail"
                              onClick={(e) => openProjectThumbnailModal(p, e)}
                              className="absolute top-2 left-2 z-10 flex items-center gap-1 px-2 py-1 rounded-md bg-black/65 hover:bg-[#0052CC] text-white text-[10px] font-bold border border-white/20 backdrop-blur-xs transition-colors cursor-pointer"
                            >
                              <Camera className="w-3 h-3" />
                              <span>{p.thumbnailUrl ? 'Change Cover' : 'Upload Cover'}</span>
                            </button>
                          )}

                          {p.locked && projViewMode === 'grid' && (
                            <span
                              title="Password Protected"
                              className="absolute top-2 right-2 z-10 w-6 h-6 rounded-md bg-black/55 text-white flex items-center justify-center border border-white/15"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>

                        <div
                          className={
                            projViewMode === 'list'
                              ? 'flex-1 flex items-center justify-between gap-4 min-w-0'
                              : 'p-3.5 flex-1 flex flex-col justify-between'
                          }
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <div className="font-display font-bold text-sm text-[var(--txt)] truncate">
                                {p.name}
                              </div>
                              {p.locked && projViewMode === 'list' && (
                                <span title="Password Protected" className="inline-flex shrink-0">
                                  <Lock className="w-3.5 h-3.5 text-[#FFAB00]" />
                                </span>
                              )}
                              {p.frozen && (
                                <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#FFEBE6] text-[#DE350B] border border-[#FFBDAD] uppercase tracking-wider shrink-0">
                                  Frozen
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[var(--txt-3)] mt-0.5 tabular-nums">
                              {p.type} &middot; {p.scenes} scenes
                            </div>
                            <div
                              title={`Saved in system location: ${
                                p.storageLocation || formatProjectStorageLocation(p.name)
                              }`}
                              className="flex items-center gap-1 text-[10.5px] text-[#0052CC] font-mono truncate mt-1"
                            >
                              <FolderOpen className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {p.storageLocation || formatProjectStorageLocation(p.name)}
                              </span>
                            </div>
                            {p.lastEditedBy && (
                              <div className="text-[10px] text-[var(--txt-3)] truncate mt-0.5">
                                Edited by {p.lastEditedBy}
                              </div>
                            )}
                          </div>

                          <div
                            className={`flex items-center justify-between gap-2 ${
                              projViewMode === 'list' ? 'shrink-0' : 'mt-3'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => handleCycleProjectStatus(p, e)}
                              title="Click to cycle project status"
                              className="text-[10.5px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider border cursor-pointer"
                              style={{
                                background: badge.bg,
                                color: badge.text,
                                borderColor: badge.border,
                              }}
                            >
                              {p.status}
                            </button>

                            <div className="flex items-center gap-1">
                              {canUploadThumbnail && projViewMode === 'list' && (
                                <button
                                  type="button"
                                  aria-label={`Upload or change thumbnail for ${p.name}`}
                                  title="Master Only: Upload or change 16:9 project thumbnail"
                                  onClick={(e) => openProjectThumbnailModal(p, e)}
                                  className="p-1.5 rounded-md text-[var(--txt-3)] hover:text-[#0052CC] hover:bg-[#DEEBFF] transition-colors cursor-pointer"
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {canUserPerformAction(
                                effectivePermission,
                                'manage_projects'
                              ) && (
                                <button
                                  type="button"
                                  aria-label={`Delete ${p.name}`}
                                  title="Move project to Bin"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteTargetProject(p);
                                    setDelPwdInput('');
                                    setDelPwdErr('');
                                  }}
                                  className="p-1.5 rounded-md text-[var(--txt-3)] hover:text-[#DE350B] hover:bg-[#FFEBE6] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Project Card (Master Admin Account Only) */}
                  {!searchQuery.trim() && canCreateProject && (
                    <button
                      type="button"
                      onClick={openCreateProjectModal}
                      className={`fs-plus-pop bg-[var(--bg-card)] border-2 border-dashed border-[var(--border)] hover:border-[#0052CC] hover:bg-[#DEEBFF]/30 rounded-xl flex items-center justify-center gap-2 text-[var(--txt-3)] hover:text-[#0052CC] transition-all cursor-pointer ${
                        projViewMode === 'list'
                          ? 'h-16 flex-row px-4'
                          : 'min-h-[196px] flex-col'
                      }`}
                    >
                      <Plus className="w-6 h-6" />
                      <span className="text-xs font-bold">New Project</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── 2. PROJECT DETAIL VIEW ── */}
          {activeView === 'detail' && currentProject && (
            <div key={`view-detail-${currentProject.id}`} className={`${viewMotionClass} flex flex-col h-full overflow-hidden`}>
              {/* ── MOBILE SINGLE-ROW HEADER (< 768px ONLY) ── */}
              <header
                data-testid="project-detail-mobile-topbar"
                className="md:hidden h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-3 gap-2 shrink-0"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {renderGlobalNavControls()}
                  <div
                    onClick={
                      canUploadThumbnail
                        ? (e) => openProjectThumbnailModal(currentProject, e)
                        : undefined
                    }
                    className="w-9 h-7 rounded-md overflow-hidden shrink-0 border border-[var(--border)] flex items-center justify-center relative"
                    style={{
                      background:
                        'linear-gradient(135deg, #091E42 0%, #172B4D 100%)',
                    }}
                  >
                    {currentProject.thumbnailUrl ? (
                      <img
                        src={currentProject.thumbnailUrl}
                        alt={currentProject.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display font-extrabold text-[10px] text-white/90 tracking-wider">
                        {currentProject.initials || getInitials(currentProject.name)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-sm font-extrabold text-[var(--txt)] truncate">
                        {currentProject.name}
                      </h2>
                      {currentProject.frozen && (
                        <Lock className="w-3 h-3 text-[#DE350B] shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] font-medium text-[var(--txt-3)] truncate tabular-nums">
                      {formatProjectDetailMobileSubtitle({
                        status: currentProject.status,
                        category: currentProject.type,
                        scenesCount: currentProject.scenes,
                        frozen: currentProject.frozen,
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isProjectFrozen(currentProject) &&
                    effectiveAccess.canCreateInStage('write') && (
                      <button
                        type="button"
                        onClick={handleAddSceneCounter}
                        className="h-8 px-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Scene</span>
                      </button>
                    )}
                  <button
                    type="button"
                    data-testid="project-detail-mobile-more-btn"
                    onClick={() => setMobileProjectDetailMoreOpen(true)}
                    aria-label="Project Options and Backup"
                    className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </header>

              {/* Desktop Full Header (Untouched on >= 768px) */}
              <header className="hidden md:flex h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4 shrink-0">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  {renderGlobalNavControls()}
                  <div
                    onClick={
                      canUploadThumbnail
                        ? (e) => openProjectThumbnailModal(currentProject, e)
                        : undefined
                    }
                    title={
                      canUploadThumbnail
                        ? 'Click to change 16:9 project thumbnail (Master Only)'
                        : currentProject.name
                    }
                    className={`w-10 sm:w-12 h-7 rounded-md overflow-hidden shrink-0 border border-[var(--border)] flex items-center justify-center relative ${
                      canUploadThumbnail ? 'cursor-pointer hover:border-[#0052CC]' : ''
                    }`}
                    style={{
                      background:
                        'linear-gradient(135deg, #091E42 0%, #172B4D 100%)',
                    }}
                  >
                    {currentProject.thumbnailUrl ? (
                      <img
                        src={currentProject.thumbnailUrl}
                        alt={currentProject.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display font-extrabold text-[10px] text-white/90 tracking-wider">
                        {currentProject.initials || getInitials(currentProject.name)}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--txt)] truncate">
                    {currentProject.name}
                  </h2>
                  {currentProject.frozen && (
                    <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md bg-[#FFEBE6] text-[#DE350B] border border-[#FFBDAD] text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                      <Lock className="w-3 h-3" />
                      <span className="hidden sm:inline">Frozen (Read-Only)</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                  {isEffectiveMasterAdmin && (
                    <button
                      type="button"
                      onClick={(e) => handleToggleProjectFreeze(currentProject, e)}
                      title={
                        currentProject.frozen
                          ? 'Project is Frozen (Read-Only). Click to Unfreeze and allow team edits.'
                          : 'Freeze this project into Read-Only mode for all users.'
                      }
                      className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                        currentProject.frozen
                          ? 'bg-[#FFEBE6] border-[#FFBDAD] text-[#DE350B] hover:bg-[#FFBDAD]/40'
                          : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)] hover:border-[#DE350B] hover:text-[#DE350B]'
                      }`}
                    >
                      {currentProject.frozen ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span className="hidden md:inline">Unfreeze Project</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span className="hidden md:inline">Freeze Project</span>
                        </>
                      )}
                    </button>
                  )}

                  {canExportOrCopy && (
                    <button
                      type="button"
                      onClick={() => downloadProjectSummary(currentProject)}
                      className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC] text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Export</span>
                    </button>
                  )}

                  {!isProjectFrozen(currentProject) &&
                    effectiveAccess.canCreateInStage('write') && (
                      <button
                        type="button"
                        onClick={() => {
                          setParsedImport(null);
                          setImportError('');
                          setImportModalOpen(true);
                        }}
                        className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF] text-[#0052CC] text-xs font-semibold hover:brightness-95 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Import</span>
                      </button>
                    )}

                  {canUserPerformAction(effectivePermission, 'manage_projects') && (
                    <button
                      type="button"
                      aria-label="Manage project password"
                      onClick={() => {
                        setPwdVerifyInput('');
                        setPwdNewInput('');
                        setPwdVerifyErr('');
                        setPwdNewErr('');
                        setPwdChangeOpen(true);
                      }}
                      title={
                        currentProject.locked
                          ? 'Password protected — click to manage'
                          : 'No password — click to set one'
                      }
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                        currentProject.locked
                          ? 'bg-[#FFEBE6] border-[#FFBDAD] text-[#DE350B]'
                          : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)] hover:border-[#0052CC]'
                      }`}
                    >
                      {currentProject.locked ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <Unlock className="w-4 h-4" />
                      )}
                    </button>
                  )}

                  {!isProjectFrozen(currentProject) &&
                    effectiveAccess.canCreateInStage('write') && (
                      <button
                        type="button"
                        onClick={handleAddSceneCounter}
                        className="fs-plus-pop flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Add Scene</span>
                        <span className="sm:hidden">Scene</span>
                      </button>
                    )}

                  <div className="hidden sm:inline-flex">
                    {renderTopRightPermissionBadge()}
                  </div>
                </div>
              </header>

              {/* Module Tab Bar — Sliding Active Indicator on Desktop & Mobile */}
              <div
                ref={projectStageTabIndicator.containerRef}
                className="relative bg-[var(--bg-mid)] border-b border-[var(--border)] px-2 sm:px-6 flex items-center gap-1 overflow-x-auto shrink-0"
              >
                {projectStageTabIndicator.indicator.visible && (
                  <span
                    aria-hidden="true"
                    data-testid="project-stage-tab-indicator"
                    className={`fs-tab-indicator ${
                      projectStageTabIndicator.hasInitialized ? 'fs-tab-indicator-animated' : ''
                    } absolute bottom-0 left-0 h-0.5 bg-[#0052CC] rounded-t`}
                    style={{
                      width: `${projectStageTabIndicator.indicator.width}px`,
                      transform: `translate3d(${projectStageTabIndicator.indicator.x}px, 0, 0)`,
                    }}
                  />
                )}
                {(
                  [
                    { id: 'overview', label: 'Overview', color: '#0052CC' },
                    { id: 'write', label: 'Write', color: '#0052CC' },
                    { id: 'breakdown', label: 'Breakdown', color: '#2684FF' },
                    { id: 'visualize', label: 'Visualize', color: '#6554C0' },
                    { id: 'plan', label: 'Plan', color: '#FF5630' },
                    { id: 'shoot', label: 'Shoot', color: '#00875A' },
                  ] as const
                )
                  .filter(
                    (tab) =>
                      tab.id === 'overview' || effectiveAccess.canAccessStage(tab.id)
                  )
                  .map((tab) => {
                    const active = activeModuleTab === tab.id;
                    return (
                      <button
                        ref={projectStageTabIndicator.registerTab(tab.id)}
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveModuleTab(tab.id)}
                        className={`px-3 sm:px-4 py-2.5 sm:py-3 text-xs font-bold border-b-2 border-transparent transition-colors cursor-pointer whitespace-nowrap fs-nav-tap ${
                          active
                            ? 'text-[#0052CC]'
                            : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
              </div>

              {/* Detail Content */}
              <div key={`detail-tab-${activeModuleTab}`} className="fs-anim-view flex-1 overflow-y-auto p-3 sm:p-6">
                {/* ── MOBILE COMPACT PROJECT BANNER (< sm) ── */}
                <div className="sm:hidden rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 mb-3.5">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: currentProject.color }}
                      >
                        <span className="font-display font-extrabold text-sm text-white tracking-wider">
                          {currentProject.initials || getInitials(currentProject.name)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-base font-extrabold text-[var(--txt)] truncate">
                          {currentProject.name}
                        </div>
                        <div className="text-[11px] text-[var(--txt-2)] truncate">
                          {currentProject.type} &middot;{' '}
                          <span className="font-semibold tabular-nums">
                            {currentProject.scenes} scenes
                          </span>
                        </div>
                      </div>
                    </div>

                    {(() => {
                      const b = getJiraStatusBadgeProps(currentProject.status);
                      return (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border shrink-0"
                          style={{
                            background: b.bg,
                            color: b.text,
                            borderColor: b.border,
                          }}
                        >
                          {currentProject.status}
                        </span>
                      );
                    })()}
                  </div>

                  {canExportOrCopy && (
                    <div className="mt-2.5 pt-2.5 border-t border-[var(--border)]">
                      <button
                        type="button"
                        onClick={() => setMobileProjectStorageOpen((o) => !o)}
                        className="w-full flex items-center justify-between text-[11px] font-bold text-[#0052CC] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <HardDrive className="w-3.5 h-3.5" />
                          <span>Storage, Cloud Backup &amp; Project Files</span>
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            mobileProjectStorageOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {mobileProjectStorageOpen && (
                        <div className="mt-2.5 space-y-2">
                          <div className="flex flex-wrap gap-1.5">
                            {isEffectiveMasterAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSettingsTab('admin');
                                  setDriveModalTab('drive');
                                  setActiveView('settings');
                                }}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF] text-[#0052CC] text-[10.5px] font-bold cursor-pointer"
                              >
                                <Cloud className="w-3 h-3" />
                                <span>Google Drive Sync</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleSyncCurrentProjectToDisk}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0052CC] text-white text-[10.5px] font-bold cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>Save .ZIP</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* ── DESKTOP PROJECT HERO BANNER (sm:flex — 100% Untouched) ── */}
                <div className="hidden sm:flex flex-col sm:flex-row rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg-card)] mb-6">
                  <div
                    className="sm:w-52 h-32 sm:h-auto flex items-center justify-center shrink-0"
                    style={{ background: currentProject.color }}
                  >
                    <span className="font-display font-extrabold text-4xl text-white tracking-widest">
                      {currentProject.initials || getInitials(currentProject.name)}
                    </span>
                  </div>
                  <div className="flex-1 p-6 flex flex-col justify-center">
                    <div className="flex flex-wrap items-center gap-3 mb-1">
                      <h1 className="font-display text-2xl font-extrabold text-[var(--txt)]">
                        {currentProject.name}
                      </h1>
                      {(() => {
                        const b = getJiraStatusBadgeProps(currentProject.status);
                        return (
                          <span
                            className="text-[11px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider border"
                            style={{
                              background: b.bg,
                              color: b.text,
                              borderColor: b.border,
                            }}
                          >
                            {currentProject.status}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="text-xs text-[var(--txt-2)]">
                      {currentProject.type} &middot; {studioName} &middot;{' '}
                      <span className="font-semibold tabular-nums">
                        {currentProject.scenes} scenes
                      </span>
                    </div>

                    {/* System Storage Location Bar & Saved Project Files */}
                    <div className="mt-3 pt-3 border-t border-[var(--border)] flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-md bg-[#DEEBFF] text-[#0052CC] border border-[#B3D4FF] font-mono truncate">
                            <HardDrive className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {currentProject.storageLocation ||
                                formatProjectStorageLocation(currentProject.name)}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#006644]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {connectedFolderIds[currentProject.id]
                              ? 'Connected to Live OS Folder'
                              : `${2 + currentProjectScripts.length * 2} files ready in project folder`}
                          </span>
                        </div>

                        {canExportOrCopy && (
                          <div className="flex items-center gap-2 flex-wrap">
                            {isEffectiveMasterAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSettingsTab('admin');
                                  setDriveModalTab('drive');
                                  setActiveView('settings');
                                }}
                                className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF] hover:brightness-95 text-[#0052CC] text-[11px] font-bold cursor-pointer"
                              >
                                <Cloud className="w-3.5 h-3.5" />
                                Sync with Google Drive
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleSyncCurrentProjectToDisk}
                              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold cursor-pointer shadow-2xs"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Save Folder to Disk (.ZIP)
                            </button>
                            <button
                              type="button"
                              onClick={handleChooseSystemFolderForCurrentProject}
                              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[11px] font-bold text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                              {connectedFolderIds[currentProject.id]
                                ? 'Change System Folder'
                                : 'Connect System Folder'}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Saved Project Folder Contents (Hidden for Guest Read-Only Users) */}
                      {canExportOrCopy && (
                        <div className="flex items-center gap-1.5 flex-wrap bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-3 py-2">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--txt-3)] mr-1">
                            Folder Files:
                          </span>
                          <button
                            type="button"
                            onClick={() => downloadProjectSummary(currentProject)}
                            title="Click to save Project_Summary.txt to your computer"
                            className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#0052CC] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                          >
                            <FileText className="w-3 h-3 text-[#0052CC]" />
                            Project_Summary.txt
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const bundle = buildProjectDataBundle(
                                currentProject,
                                currentProjectScripts,
                                tasks,
                                moduleRecords
                              );
                              triggerBrowserFileDownload(
                                `${currentProject.name.replace(/[^\w\-]/g, '_')}_project_workspace.json`,
                                JSON.stringify(bundle, null, 2),
                                'application/json'
                              );
                              showToast('Saved project_workspace.json to disk', 'success');
                            }}
                            title="Click to save project_workspace.json to your computer"
                            className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#0052CC] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                          >
                            <FileText className="w-3 h-3 text-[#0052CC]" />
                            project_workspace.json
                          </button>
                          {currentProjectScripts.map((sp) => {
                            const safeName =
                              sp.name.trim().replace(/[^\w\-]/g, '_') || `Screenplay_${sp.id}`;
                            return (
                              <button
                                key={sp.id}
                                type="button"
                                onClick={() => {
                                  downloadScreenplayFileToDisk(currentProject, sp, 'fountain');
                                  showToast(`Saved ${safeName}.fountain to your computer`, 'success');
                                }}
                                title={`Click to save ${safeName}.fountain to your computer`}
                                className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[#DEEBFF]/60 border border-[#B3D4FF] hover:border-[#0052CC] text-[#0052CC] cursor-pointer"
                              >
                                <FileText className="w-3 h-3" />
                                Screenplays/{safeName}.fountain
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Feature Rows */}
                <div className="space-y-3.5" data-testid="project-stage-feature-rows">
                  {/* WRITE */}
                  {(activeModuleTab === 'overview' || activeModuleTab === 'write') &&
                    effectiveAccess.canAccessStage('write') && (
                    <div
                      data-testid="stage-card-write"
                      className="flex flex-col sm:flex-row items-stretch bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl overflow-hidden transition-colors"
                    >
                      <div
                        onClick={() => {
                          if (effectiveAccess.canSubModule('write_screenplays', 'view')) {
                            navigateTo({
                              view: 'screenplay-list',
                              projectId: currentProject.id,
                              projectName: currentProject.name,
                            });
                          } else if (effectiveAccess.canSubModule('write_docs', 'view')) {
                            openSubModule('Docs');
                          }
                        }}
                        className="sm:w-40 bg-[#0052CC] text-white flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-2.5 sm:gap-2 px-3.5 py-2.5 sm:p-5 cursor-pointer hover:brightness-110 shrink-0"
                      >
                        <div className="flex items-center sm:flex-col gap-2.5 sm:gap-2">
                          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                          </div>
                          <span className="text-xs font-bold tracking-wide uppercase">
                            Write
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/80 sm:hidden shrink-0" />
                      </div>
                      <div className="flex-1 grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 p-3 sm:p-4 sm:flex-wrap">
                        {effectiveAccess.canSubModule('write_screenplays', 'view') && (
                          <button
                            type="button"
                            onClick={() =>
                              navigateTo({
                                view: 'screenplay-list',
                                projectId: currentProject.id,
                                projectName: currentProject.name,
                              })
                            }
                            className="w-full sm:w-auto flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-[var(--border)] sm:border-transparent bg-[var(--bg-subtle)]/40 sm:bg-transparent hover:bg-[#DEEBFF]/50 transition-transform hover:-translate-y-0.5 sm:min-w-[104px] min-h-[88px] cursor-pointer text-center"
                          >
                            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <span className="text-xs font-bold text-[#0052CC] text-center leading-tight">
                              Screenplays
                            </span>
                          </button>
                        )}
                        {effectiveAccess.canSubModule('write_docs', 'view') && (
                          <button
                            type="button"
                            onClick={() => openSubModule('Docs')}
                            className="w-full sm:w-auto flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-[var(--border)] sm:border-transparent bg-[var(--bg-subtle)]/40 sm:bg-transparent hover:bg-[#DEEBFF]/50 transition-transform hover:-translate-y-0.5 sm:min-w-[104px] min-h-[88px] cursor-pointer text-center"
                          >
                            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <span className="text-xs font-bold text-[#0052CC] text-center leading-tight">
                              Docs
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* BREAKDOWN */}
                  {(activeModuleTab === 'overview' || activeModuleTab === 'breakdown') &&
                    effectiveAccess.canAccessStage('breakdown') && (
                    <div
                      data-testid="stage-card-breakdown"
                      className="flex flex-col sm:flex-row items-stretch bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl overflow-hidden transition-colors"
                    >
                      <div
                        onClick={() => {
                          const firstBreakdown = [
                            'Script Breakdowns',
                            'Stripboards',
                            'Reports',
                            'Sides',
                            'Elements',
                          ].find((item) => canViewSubModuleByTitle(item));
                          if (firstBreakdown) openSubModule(firstBreakdown);
                        }}
                        className="sm:w-40 bg-[#2684FF] text-white flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-2.5 sm:gap-2 px-3.5 py-2.5 sm:p-5 cursor-pointer hover:brightness-110 shrink-0"
                      >
                        <div className="flex items-center sm:flex-col gap-2.5 sm:gap-2">
                          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                            <Layers className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                          </div>
                          <span className="text-xs font-bold tracking-wide uppercase">
                            Breakdown
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/80 sm:hidden shrink-0" />
                      </div>
                      <div className="flex-1 grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 p-3 sm:p-4 sm:flex-wrap">
                        {[
                          'Script Breakdowns',
                          'Stripboards',
                          'Reports',
                          'Sides',
                          'Elements',
                        ]
                          .filter((item) => canViewSubModuleByTitle(item))
                          .map((item, idx, arr) => {
                            const spanOddLast = arr.length % 2 === 1 && idx === arr.length - 1;
                            return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => openSubModule(item)}
                              className={`${spanOddLast ? 'col-span-2 sm:col-span-1' : ''} w-full sm:w-auto flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-[var(--border)] sm:border-transparent bg-[var(--bg-subtle)]/40 sm:bg-transparent hover:bg-[#DEEBFF]/50 transition-transform hover:-translate-y-0.5 sm:min-w-[104px] min-h-[88px] cursor-pointer text-center`}
                            >
                              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                                <Layers className="w-5 h-5 sm:w-6 sm:h-6" />
                              </div>
                              <span className="text-xs font-bold text-[#0052CC] text-center leading-tight">
                                {item}
                              </span>
                            </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* VISUALIZE */}
                  {(activeModuleTab === 'overview' || activeModuleTab === 'visualize') &&
                    effectiveAccess.canAccessStage('visualize') && (
                    <div
                      data-testid="stage-card-visualize"
                      className="flex flex-col sm:flex-row items-stretch bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl overflow-hidden transition-colors"
                    >
                      <div
                        onClick={() => {
                          const firstVis = [
                            'Shot Lists',
                            'Storyboards',
                            'Lookbooks',
                          ].find((item) => canViewSubModuleByTitle(item));
                          if (firstVis) openSubModule(firstVis);
                        }}
                        className="sm:w-40 bg-[#172B4D] text-white flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-2.5 sm:gap-2 px-3.5 py-2.5 sm:p-5 cursor-pointer hover:brightness-110 shrink-0"
                      >
                        <div className="flex items-center sm:flex-col gap-2.5 sm:gap-2">
                          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                            <Eye className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                          </div>
                          <span className="text-xs font-bold tracking-wide uppercase">
                            Visualize
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/80 sm:hidden shrink-0" />
                      </div>
                      <div className="flex-1 grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 p-3 sm:p-4 sm:flex-wrap">
                        {['Shot Lists', 'Storyboards', 'Lookbooks']
                          .filter((item) => canViewSubModuleByTitle(item))
                          .map((item, idx, arr) => {
                            const spanOddLast = arr.length % 2 === 1 && idx === arr.length - 1;
                            return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => openSubModule(item)}
                              className={`${spanOddLast ? 'col-span-2 sm:col-span-1' : ''} w-full sm:w-auto flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-[var(--border)] sm:border-transparent bg-[var(--bg-subtle)]/40 sm:bg-transparent hover:bg-[#DEEBFF]/50 transition-transform hover:-translate-y-0.5 sm:min-w-[104px] min-h-[88px] cursor-pointer text-center`}
                            >
                              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#DFE1E6] text-[#172B4D] flex items-center justify-center shrink-0">
                                <Eye className="w-5 h-5 sm:w-6 sm:h-6" />
                              </div>
                              <span className="text-xs font-bold text-[var(--txt)] text-center leading-tight">
                                {item}
                              </span>
                            </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* PLAN */}
                  {(activeModuleTab === 'overview' || activeModuleTab === 'plan') &&
                    effectiveAccess.canAccessStage('plan') && (
                    <div
                      data-testid="stage-card-plan"
                      className="flex flex-col sm:flex-row items-stretch bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl overflow-hidden transition-colors"
                    >
                      <div
                        onClick={() => {
                          const firstPlan = [
                            'Project Contacts',
                            'Tasks',
                            'Calendars',
                            'Media Library',
                          ].find((item) => canViewSubModuleByTitle(item));
                          if (firstPlan) openSubModule(firstPlan);
                        }}
                        className="sm:w-40 bg-[#0052CC] text-white flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-2.5 sm:gap-2 px-3.5 py-2.5 sm:p-5 cursor-pointer hover:brightness-110 shrink-0"
                      >
                        <div className="flex items-center sm:flex-col gap-2.5 sm:gap-2">
                          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                            <Flag className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                          </div>
                          <span className="text-xs font-bold tracking-wide uppercase">
                            Plan
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/80 sm:hidden shrink-0" />
                      </div>
                      <div className="flex-1 grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 p-3 sm:p-4 sm:flex-wrap">
                        {[
                          'Project Contacts',
                          'Tasks',
                          'Calendars',
                          'Media Library',
                        ]
                          .filter((item) => canViewSubModuleByTitle(item))
                          .map((item, idx, arr) => {
                            const spanOddLast = arr.length % 2 === 1 && idx === arr.length - 1;
                            return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => openSubModule(item)}
                              className={`${spanOddLast ? 'col-span-2 sm:col-span-1' : ''} w-full sm:w-auto flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-[var(--border)] sm:border-transparent bg-[var(--bg-subtle)]/40 sm:bg-transparent hover:bg-[#DEEBFF]/50 transition-transform hover:-translate-y-0.5 sm:min-w-[104px] min-h-[88px] cursor-pointer text-center`}
                            >
                              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                                <Flag className="w-5 h-5 sm:w-6 sm:h-6" />
                              </div>
                              <span className="text-xs font-bold text-[#0052CC] text-center leading-tight">
                                {item}
                              </span>
                            </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* SHOOT */}
                  {(activeModuleTab === 'overview' || activeModuleTab === 'shoot') &&
                    effectiveAccess.canAccessStage('shoot') && (
                    <div
                      data-testid="stage-card-shoot"
                      className="flex flex-col sm:flex-row items-stretch bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl overflow-hidden transition-colors"
                    >
                      <div
                        onClick={() => {
                          const firstShootSubModule =
                            ([
                              { key: 'call_sheets' as const, label: 'Call Sheets' },
                              { key: 'locations' as const, label: 'Locations' },
                              { key: 'onset_log' as const, label: 'On-Set Log' },
                              { key: 'dpr' as const, label: 'Daily Production Reports' },
                            ].find((s) => effectiveAccess.canAccessShootTab(s.key))
                              ?.label) || 'Call Sheets';
                          openSubModule(firstShootSubModule);
                        }}
                        className="sm:w-40 bg-[#006644] text-white flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-2.5 sm:gap-2 px-3.5 py-2.5 sm:p-5 cursor-pointer hover:brightness-110 shrink-0"
                      >
                        <div className="flex items-center sm:flex-col gap-2.5 sm:gap-2">
                          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                            <Film className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                          </div>
                          <span className="text-xs font-bold tracking-wide uppercase">
                            Shoot
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/80 sm:hidden shrink-0" />
                      </div>
                      <div className="flex-1 grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 p-3 sm:p-4 sm:flex-wrap">
                        {(
                          [
                            { key: 'call_sheets', label: 'Call Sheets', Icon: FileText },
                            { key: 'locations', label: 'Locations', Icon: MapPin },
                            { key: 'onset_log', label: 'On-Set Log', Icon: Clapperboard },
                            {
                              key: 'dpr',
                              label: 'Daily Production Reports',
                              Icon: ClipboardCheck,
                            },
                          ] as const
                        )
                          .filter(({ key }) => effectiveAccess.canAccessShootTab(key))
                          .map(({ label, Icon }, idx, arr) => {
                            const spanOddLast = arr.length % 2 === 1 && idx === arr.length - 1;
                            return (
                            <button
                              key={label}
                              type="button"
                              onClick={() => openSubModule(label)}
                              className={`${spanOddLast ? 'col-span-2 sm:col-span-1' : ''} w-full sm:w-auto flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-[var(--border)] sm:border-transparent bg-[var(--bg-subtle)]/40 sm:bg-transparent hover:bg-[#E3FCEF]/70 transition-transform hover:-translate-y-0.5 sm:min-w-[104px] min-h-[88px] cursor-pointer text-center`}
                            >
                              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#E3FCEF] text-[#006644] flex items-center justify-center shrink-0">
                                <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                              </div>
                              <span className="text-xs font-bold text-[#006644] text-center leading-tight">
                                {label}
                              </span>
                            </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ── MOBILE SLIDE-UP PROJECT OPTIONS & BACKUP SHEET (⋮) (< 768px ONLY) ── */}
              <MobileBottomDrawer
                open={mobileProjectDetailMoreOpen}
                onClose={() => setMobileProjectDetailMoreOpen(false)}
                testId="project-detail-mobile-more-sheet"
                ariaLabel="Project Actions & Backup"
                usePortal={false}
              >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] shrink-0">
                      <div>
                        <div className="font-display text-sm font-extrabold text-[var(--txt)]">
                          Project Actions &amp; Backup
                        </div>
                        <div className="text-[11px] text-[var(--txt-3)]">
                          {currentProject.name} &middot;{' '}
                          {formatProjectDetailMobileSubtitle({
                            status: currentProject.status,
                            category: currentProject.type,
                            scenesCount: currentProject.scenes,
                            frozen: currentProject.frozen,
                          })}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMobileProjectDetailMoreOpen(false)}
                        className="w-8 h-8 rounded-full bg-[var(--bg-subtle)] text-[var(--txt-2)] flex items-center justify-center cursor-pointer"
                        aria-label="Close Project Options Sheet"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-4 overflow-y-auto space-y-4">
                      {/* Export & Backup Section */}
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)] mb-1.5">
                          Backup, Export &amp; Sync
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {canExportOrCopy && (
                            <button
                              type="button"
                              onClick={() => {
                                setMobileProjectDetailMoreOpen(false);
                                handleSyncCurrentProjectToDisk();
                              }}
                              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                              <span>Save Folder (.ZIP)</span>
                            </button>
                          )}

                          {canExportOrCopy && (
                            <button
                              type="button"
                              onClick={() => {
                                setMobileProjectDetailMoreOpen(false);
                                downloadProjectSummary(currentProject);
                              }}
                              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--txt)] text-xs font-bold cursor-pointer"
                            >
                              <FileText className="w-4 h-4 text-[#0052CC]" />
                              <span>Export Summary</span>
                            </button>
                          )}

                          {canExportOrCopy &&
                            !isProjectFrozen(currentProject) &&
                            effectiveAccess.capabilities.canCreate && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileProjectDetailMoreOpen(false);
                                  setParsedImport(null);
                                  setImportError('');
                                  setImportModalOpen(true);
                                }}
                                className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[#B3D4FF] bg-[#DEEBFF] text-[#0052CC] text-xs font-bold cursor-pointer"
                              >
                                <Upload className="w-4 h-4" />
                                <span>Import Backup</span>
                              </button>
                            )}

                          {canUploadThumbnail && (
                            <button
                              type="button"
                              onClick={(e) => {
                                setMobileProjectDetailMoreOpen(false);
                                openProjectThumbnailModal(currentProject, e);
                              }}
                              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--txt)] text-xs font-bold cursor-pointer"
                            >
                              <Camera className="w-4 h-4 text-[#0052CC]" />
                              <span>Thumbnail</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Security & Access Controls */}
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)] mb-1.5">
                          Security &amp; Protection
                        </label>
                        <div className="space-y-2">
                          {canUserPerformAction(effectivePermission, 'manage_projects') && (
                            <button
                              type="button"
                              onClick={() => {
                                setMobileProjectDetailMoreOpen(false);
                                setPwdVerifyInput('');
                                setPwdNewInput('');
                                setPwdVerifyErr('');
                                setPwdNewErr('');
                                setPwdChangeOpen(true);
                              }}
                              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                            >
                              <span className="flex items-center gap-2">
                                {currentProject.locked ? (
                                  <Lock className="w-4 h-4 text-[#DE350B]" />
                                ) : (
                                  <Unlock className="w-4 h-4 text-[#0052CC]" />
                                )}
                                <span>
                                  {currentProject.locked
                                    ? 'Manage Project Password (Protected)'
                                    : 'Set Project Password'}
                                </span>
                              </span>
                              <span className="text-[10px] font-extrabold uppercase text-[#0052CC]">
                                Configure
                              </span>
                            </button>
                          )}

                          {isEffectiveMasterAdmin && (
                            <button
                              type="button"
                              onClick={(e) => {
                                setMobileProjectDetailMoreOpen(false);
                                handleToggleProjectFreeze(currentProject, e);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                                currentProject.frozen
                                  ? 'bg-[#FFEBE6] border-[#FFBDAD] text-[#DE350B]'
                                  : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--txt)]'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                {currentProject.frozen ? (
                                  <Unlock className="w-4 h-4" />
                                ) : (
                                  <Lock className="w-4 h-4 text-[#DE350B]" />
                                )}
                                <span>
                                  {currentProject.frozen
                                    ? 'Unfreeze Project (Restore Edits)'
                                    : 'Freeze Project (Read-Only Lock)'}
                                </span>
                              </span>
                              <span className="text-[10px] font-extrabold uppercase">
                                {currentProject.frozen ? 'Frozen' : 'Active'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
              </MobileBottomDrawer>
            </div>
          )}

          {/* ── 3. SCREENPLAY LIST VIEW ── */}
          {activeView === 'screenplay-list' &&
            effectiveAccess.canSubModule('write_screenplays', 'view') &&
            currentProject &&
            (() => {
            const spListMobileMeta = computeMobileWorkspaceHeaderMeta({
              view: 'screenplay-list',
              projectName: currentProject.name,
              visibleCount: filteredAndSortedScripts.length,
              totalCount: currentProjectScripts.length,
              draftFilter: spDraftFilter,
              searchQuery: spSearchQuery,
            });
            return (
            <div key={`view-sp-list-${currentProject.id}`} className={`${viewMotionClass} flex flex-col h-full overflow-hidden`}>
              {/* ── MOBILE SINGLE-ROW HEADER (< 768px ONLY) ── */}
              <header
                data-testid="sp-list-mobile-topbar"
                className="md:hidden h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-3 gap-2 shrink-0"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={handleSmartGoBack}
                    aria-label="Back to Project Overview"
                    className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--txt-2)] hover:border-[#0052CC] shrink-0 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-sm font-extrabold text-[var(--txt)] truncate">
                      {spListMobileMeta.title}
                    </h2>
                    <div className="text-[11px] font-medium text-[var(--txt-3)] truncate tabular-nums">
                      {spListMobileMeta.subtitle}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Toggle screenplay search"
                    onClick={() => setMobileSpListSearchOpen((v) => !v)}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      mobileSpListSearchOpen || spSearchQuery
                        ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                        : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
                    }`}
                  >
                    <Search className="w-4 h-4" />
                  </button>

                  {!isProjectFrozen(currentProject) &&
                    effectiveAccess.canSubModule('write_screenplays', 'create') && (
                      <button
                        type="button"
                        onClick={openScreenplayWizard}
                        className="h-8 px-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New</span>
                      </button>
                    )}

                  <button
                    type="button"
                    data-testid="sp-list-mobile-more-btn"
                    aria-label="More screenplay list options"
                    onClick={() => setMobileSpListMoreOpen(true)}
                    className={`relative w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      spListMobileMeta.hasActiveFilter
                        ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                        : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
                    }`}
                  >
                    <MoreVertical className="w-4 h-4" />
                    {spListMobileMeta.hasActiveFilter && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#0052CC] ring-2 ring-[var(--bg-mid)]" />
                    )}
                  </button>
                </div>
              </header>

              {/* Mobile Collapsible Search Strip (< 768px ONLY) */}
              {(mobileSpListSearchOpen || Boolean(spSearchQuery)) && (
                <div className="md:hidden bg-[var(--bg-mid)] border-b border-[var(--border)] px-3 py-2 flex items-center gap-2 shrink-0">
                  <div className="flex-1 flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1.5">
                    <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                    <input
                      type="text"
                      aria-label="Mobile search screenplays"
                      value={spSearchQuery}
                      onChange={(e) => setSpSearchQuery(e.target.value)}
                      placeholder="Filter by script name or version…"
                      className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-full"
                    />
                    {spSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setSpSearchQuery('')}
                        className="text-[var(--txt-3)] hover:text-[var(--txt)]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* ── DESKTOP HEADER (Untouched on >= 768px) ── */}
              <header className="hidden md:flex min-h-14 py-2 bg-[var(--bg-mid)] border-b border-[var(--border)] flex-wrap items-center justify-between px-6 gap-4 shrink-0">
                <div className="flex items-center gap-2.5">
                  {renderGlobalNavControls()}
                  <h2 className="font-display text-base font-extrabold text-[var(--txt)]">
                    {currentProject.name} &mdash; Screenplays
                  </h2>
                  <span
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider tabular-nums"
                    style={{ background: '#DEEBFF', color: '#0052CC' }}
                  >
                    {filteredAndSortedScripts.length} of {currentProjectScripts.length}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="flex items-center bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg p-0.5">
                    <button
                      type="button"
                      aria-label="Screenplay grid view"
                      onClick={() => setSpViewMode('grid')}
                      className={`p-1.5 rounded-md cursor-pointer ${
                        spViewMode === 'grid'
                          ? 'bg-[#0052CC] text-white'
                          : 'text-[var(--txt-3)]'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Screenplay list view"
                      onClick={() => setSpViewMode('list')}
                      className={`p-1.5 rounded-md cursor-pointer ${
                        spViewMode === 'list'
                          ? 'bg-[#0052CC] text-white'
                          : 'text-[var(--txt-3)]'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {!isCurrentGuestUser &&
                    effectiveAccess.canSubModule('write_screenplays', 'export') && (
                    <button
                      type="button"
                      onClick={handleSyncCurrentProjectToDisk}
                      title="Save all screenplays and project files to your system folder"
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF] hover:brightness-95 text-[#0052CC] text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Save Folder to Disk
                    </button>
                  )}

                  {!isProjectFrozen(currentProject) &&
                    effectiveAccess.canSubModule('write_screenplays', 'import') && (
                      <label
                        data-testid="btn-direct-import-screenplay"
                        title="Import Screenplay from .txt, .json, .fountain, or .fdx file"
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF] hover:brightness-95 text-[#0052CC] text-xs font-bold cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Import (.txt / .json)</span>
                        <input
                          type="file"
                          accept=".txt,.json,.fountain,.fdx,application/json,text/plain"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const r = new FileReader();
                            r.onload = (ev) => {
                              const imported = parseScreenplayImport(
                                String(ev.target?.result || ''),
                                f.name
                              );
                              openScreenplayWizard();
                              setWizStartFrom('import');
                              setWizImportedFileName(f.name);
                              setWizImportedLines(imported.lines);
                              const cleanFallbackName = f.name
                                .replace(/\.(txt|json|fountain|fdx)$/i, '')
                                .replace(/[_-]+/g, ' ')
                                .trim();
                              setWizName(imported.title || cleanFallbackName || 'Imported Screenplay');
                              if (typeof imported.versionIdx === 'number') {
                                setWizVersionIdx(imported.versionIdx);
                              }
                              if (typeof imported.versionNumber === 'number') {
                                setWizVersionNumber(imported.versionNumber);
                              }
                              if (imported.margin === 'narrow' || imported.margin === 'normal') {
                                setWizMargin(imported.margin);
                              }
                            };
                            r.readAsText(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}

                  {!isProjectFrozen(currentProject) &&
                    effectiveAccess.canSubModule('write_screenplays', 'create') && (
                      <button
                        type="button"
                        onClick={openScreenplayWizard}
                        className="fs-plus-pop flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        New Screenplay
                      </button>
                    )}

                  {renderTopRightPermissionBadge()}
                </div>
              </header>

              {/* Desktop Filter & Sort Controls Bar (Untouched on >= 768px) */}
              <div className="hidden md:flex bg-[var(--bg-mid)] border-b border-[var(--border)] px-6 py-2.5 flex-wrap items-center justify-between gap-3 shrink-0">
                {/* Left: Search & Draft Color Swatch Filter (No "Pink Draft" / "Green Draft" names) */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-3 py-1.5">
                    <Search className="w-3.5 h-3.5 text-[var(--txt-3)]" />
                    <input
                      type="text"
                      aria-label="Search screenplays"
                      value={spSearchQuery}
                      onChange={(e) => setSpSearchQuery(e.target.value)}
                      placeholder="Filter by script name or version…"
                      className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-44"
                    />
                    {spSearchQuery && (
                      <button
                        type="button"
                        aria-label="Clear screenplay search"
                        onClick={() => setSpSearchQuery('')}
                        className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-1">
                    <Filter className="w-3.5 h-3.5 text-[var(--txt-3)] mr-0.5" />
                    <button
                      type="button"
                      onClick={() => setSpDraftFilter('ALL')}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        spDraftFilter === 'ALL'
                          ? 'bg-[#0052CC] text-white'
                          : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
                      }`}
                    >
                      All
                    </button>
                    {SP_VERSIONS.map((v, i) => (
                      <button
                        key={v.code}
                        type="button"
                        aria-label={`Filter by draft color ${i + 1}`}
                        onClick={() =>
                          setSpDraftFilter((prev) => (prev === v.code ? 'ALL' : v.code))
                        }
                        className={`w-5 h-5 rounded border transition-transform cursor-pointer ${
                          spDraftFilter === v.code
                            ? 'ring-2 ring-offset-1 ring-[#0052CC] scale-110'
                            : 'hover:scale-110 opacity-85 hover:opacity-100'
                        }`}
                        style={{
                          background: v.color,
                          borderColor: v.borderColor,
                        }}
                      />
                    ))}
                  </div>

                  {(spDraftFilter !== 'ALL' ||
                    spSearchQuery.trim().length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSpDraftFilter('ALL');
                        setSpSearchQuery('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Clear Filters</span>
                    </button>
                  )}
                </div>

                {/* Right: Sort by Name or Date (Ascending / Descending) */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--txt-3)] flex items-center gap-1">
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    Sort by:
                  </span>
                  <div className="flex items-center bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg p-0.5">
                    <button
                      type="button"
                      onClick={() => setSpSortBy('name')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                        spSortBy === 'name'
                          ? 'bg-[#0052CC] text-white'
                          : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
                      }`}
                    >
                      Name
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpSortBy('date')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                        spSortBy === 'date'
                          ? 'bg-[#0052CC] text-white'
                          : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
                      }`}
                    >
                      Date
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="Toggle sort order ascending or descending"
                    onClick={() =>
                      setSpSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt)] cursor-pointer transition-colors"
                  >
                    {spSortOrder === 'asc' ? (
                      <>
                        <ArrowUp className="w-3.5 h-3.5 text-[#0052CC]" />
                        <span>
                          {spSortBy === 'name' ? 'Ascending (A → Z)' : 'Ascending (Oldest)'}
                        </span>
                      </>
                    ) : (
                      <>
                        <ArrowDown className="w-3.5 h-3.5 text-[#0052CC]" />
                        <span>
                          {spSortBy === 'name' ? 'Descending (Z → A)' : 'Descending (Newest)'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 sm:p-6">
                <div
                  className={
                    spViewMode === 'grid'
                      ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'
                      : 'flex flex-col gap-2.5'
                  }
                >
                  {filteredAndSortedScripts.map((script) => {
                    const draftInfo = getDraftVersionInfo(
                      script.versionIdx ?? script.version
                    );
                    const verNum = script.versionNumber || 1;
                    const sceneCount = script.lines.filter((l) => l.type === 'scene').length;
                    const wordCount = script.lines.reduce(
                      (acc, l) =>
                        acc + (l.text.trim() ? l.text.trim().split(/\s+/).length : 0),
                      0
                    );
                    return (
                      <div
                        key={script.id}
                        onClick={() => handleOpenScriptFromList(script)}
                        className={`fs-card-hover fs-anim-item group relative bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl overflow-hidden cursor-pointer transition-all hover:shadow-md ${
                          spViewMode === 'list'
                            ? 'flex items-center p-3 gap-4'
                            : 'flex flex-col'
                        }`}
                      >
                        <div
                          className={`flex items-center justify-center relative shrink-0 ${
                            spViewMode === 'list'
                              ? 'w-14 h-14 rounded-lg'
                              : 'h-28 w-full'
                          }`}
                          style={{
                            background: 'linear-gradient(135deg, #0052CC, #2684FF)',
                          }}
                        >
                          <FileText className="w-9 h-9 text-white/45" />
                          {script.locked && (
                            <span className="absolute bottom-2 left-2 bg-black/50 text-white p-1 rounded">
                              <Lock className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        <div
                          className={
                            spViewMode === 'list'
                              ? 'flex-1 flex items-center justify-between gap-4 min-w-0'
                              : 'p-3.5 flex-1 flex flex-col justify-between min-w-0'
                          }
                        >
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[var(--txt)] truncate">
                              {script.name}
                            </div>
                            <div className="text-xs text-[var(--txt-3)] mt-0.5 tabular-nums">
                              {sceneCount} scene{sceneCount !== 1 ? 's' : ''} &middot;{' '}
                              {wordCount} words
                            </div>
                          </div>

                          <div
                            className={
                              spViewMode === 'list'
                                ? 'flex items-center gap-3 shrink-0'
                                : 'flex flex-wrap items-center justify-between gap-2 mt-3'
                            }
                          >
                            {/* Small Card in Chosen Draft Color with Chosen Version Inside */}
                            <div
                              className="inline-flex items-center justify-center text-xs font-extrabold px-3 py-1 rounded-lg border shadow-2xs tabular-nums"
                              style={{
                                background: draftInfo.color,
                                color: draftInfo.cardText,
                                borderColor: draftInfo.borderColor,
                              }}
                            >
                              {formatVersionBadgeText(verNum)}
                            </div>

                            <span
                              title="Last modified date and time"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--txt-3)] tabular-nums"
                            >
                              <Clock className="w-3 h-3 text-[#0052CC] shrink-0" />
                              <span>
                                {formatScreenplayDateTime(
                                  script.updatedAt ?? script.createdAt
                                )}
                              </span>
                            </span>
                          </div>
                        </div>

                        {!isProjectFrozen(currentProject) &&
                          effectiveAccess.canSubModule('write_screenplays', 'duplicate') && (
                            <button
                              type="button"
                              title="Duplicate Screenplay"
                              aria-label={`Duplicate ${script.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setDupTargetScript(script);
                                setDupNameInput(`${script.name} v2`);
                              }}
                              className={`w-7 h-7 rounded-md bg-[#0052CC] text-white flex items-center justify-center opacity-90 hover:opacity-100 cursor-pointer shadow-sm shrink-0 ${
                                spViewMode === 'list'
                                  ? 'static'
                                  : 'absolute top-2.5 right-2.5'
                              }`}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                      </div>
                    );
                  })}

                  {!isProjectFrozen(currentProject) &&
                    effectiveAccess.canSubModule('write_screenplays', 'create') && (
                      <button
                        type="button"
                        onClick={openScreenplayWizard}
                        className={`fs-plus-pop bg-[var(--bg-card)] border-2 border-dashed border-[var(--border)] hover:border-[#0052CC] hover:bg-[#DEEBFF]/30 rounded-xl flex items-center justify-center gap-2 text-[var(--txt-3)] hover:text-[#0052CC] transition-all cursor-pointer ${
                          spViewMode === 'list' ? 'h-16 flex-row' : 'min-h-[190px] flex-col'
                        }`}
                      >
                        <Plus className="w-6 h-6" />
                        <span className="text-xs font-bold">New Screenplay</span>
                      </button>
                    )}
                </div>
              </div>

              {/* ── SLIDE-UP SCREENPLAYS OPTIONS, FILTER & EXPORT SHEET (< 768px ONLY) ── */}
              <MobileBottomDrawer
                open={mobileSpListMoreOpen}
                onClose={() => setMobileSpListMoreOpen(false)}
                testId="sp-list-mobile-more-sheet"
                ariaLabel="Screenplays Details & Filters"
                usePortal={false}
              >
                    <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-sm font-extrabold text-[var(--txt)]">
                          Screenplays Details &amp; Filters
                        </h3>
                        <p className="text-[11px] text-[var(--txt-3)]">
                          {filteredAndSortedScripts.length} of {currentProjectScripts.length} scripts &middot; {currentProject.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Close screenplay list options"
                        onClick={() => setMobileSpListMoreOpen(false)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-4 space-y-4 overflow-y-auto">
                      {/* View Mode & Sort Order */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                            Layout View
                          </label>
                          <div className="grid grid-cols-2 gap-1 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg p-1">
                            <button
                              type="button"
                              onClick={() => setSpViewMode('grid')}
                              className={`py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                                spViewMode === 'grid'
                                  ? 'bg-[#0052CC] text-white'
                                  : 'text-[var(--txt-2)]'
                              }`}
                            >
                              <LayoutGrid className="w-3.5 h-3.5" />
                              <span>Grid</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSpViewMode('list')}
                              className={`py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                                spViewMode === 'list'
                                  ? 'bg-[#0052CC] text-white'
                                  : 'text-[var(--txt-2)]'
                              }`}
                            >
                              <List className="w-3.5 h-3.5" />
                              <span>List</span>
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                            Sort Scripts By
                          </label>
                          <select
                            aria-label="Mobile sort screenplays"
                            value={`${spSortBy}_${spSortOrder}`}
                            onChange={(e) => {
                              const [by, ord] = e.target.value.split('_') as [
                                'name' | 'date',
                                'asc' | 'desc'
                              ];
                              setSpSortBy(by);
                              setSpSortOrder(ord);
                            }}
                            className="w-full text-xs font-bold bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-[var(--txt)]"
                          >
                            <option value="date_desc">Date (Newest First)</option>
                            <option value="date_asc">Date (Oldest First)</option>
                            <option value="name_asc">Name (A → Z)</option>
                            <option value="name_desc">Name (Z → A)</option>
                          </select>
                        </div>
                      </div>

                      {/* Draft Color Accent Filter */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                            Draft Color Accent Filter
                          </label>
                          {spDraftFilter !== 'ALL' && (
                            <button
                              type="button"
                              onClick={() => setSpDraftFilter('ALL')}
                              className="text-[11px] font-bold text-[#0052CC]"
                            >
                              Reset Color
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setSpDraftFilter('ALL')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                              spDraftFilter === 'ALL'
                                ? 'bg-[#0052CC] text-white border-[#0052CC]'
                                : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] border-[var(--border)]'
                            }`}
                          >
                            All
                          </button>
                          {SP_VERSIONS.map((v, i) => (
                            <button
                              key={v.code}
                              type="button"
                              aria-label={`Mobile filter draft color ${i + 1}`}
                              onClick={() =>
                                setSpDraftFilter((prev) => (prev === v.code ? 'ALL' : v.code))
                              }
                              className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                                spDraftFilter === v.code
                                  ? 'scale-110 ring-2 ring-offset-1 ring-[#0052CC]'
                                  : 'opacity-85'
                              }`}
                              style={{
                                background: v.color,
                                borderColor: v.borderColor,
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      {/* One-Tap File & Folder Actions */}
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1.5">
                          Import &amp; Backup Actions
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {!isCurrentGuestUser &&
                            effectiveAccess.canSubModule('write_screenplays', 'export') && (
                            <button
                              type="button"
                              onClick={() => {
                                setMobileSpListMoreOpen(false);
                                handleSyncCurrentProjectToDisk();
                              }}
                              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                              <span>Save Folder</span>
                            </button>
                          )}

                          {!isProjectFrozen(currentProject) &&
                            effectiveAccess.canSubModule('write_screenplays', 'import') && (
                              <label className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer">
                                <Upload className="w-4 h-4 text-[#0052CC]" />
                                <span>Import Script</span>
                                <input
                                  type="file"
                                  accept=".txt,.json,.fountain,.fdx,application/json,text/plain"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    setMobileSpListMoreOpen(false);
                                    const r = new FileReader();
                                    r.onload = (ev) => {
                                      const imported = parseScreenplayImport(
                                        String(ev.target?.result || ''),
                                        f.name
                                      );
                                      openScreenplayWizard();
                                      setWizStartFrom('import');
                                      setWizImportedFileName(f.name);
                                      setWizImportedLines(imported.lines);
                                      const cleanFallbackName = f.name
                                        .replace(/\.(txt|json|fountain|fdx)$/i, '')
                                        .replace(/[_-]+/g, ' ')
                                        .trim();
                                      setWizName(
                                        imported.title ||
                                          cleanFallbackName ||
                                          'Imported Screenplay'
                                      );
                                      if (typeof imported.versionIdx === 'number') {
                                        setWizVersionIdx(imported.versionIdx);
                                      }
                                      if (typeof imported.versionNumber === 'number') {
                                        setWizVersionNumber(imported.versionNumber);
                                      }
                                      if (
                                        imported.margin === 'narrow' ||
                                        imported.margin === 'normal'
                                      ) {
                                        setWizMargin(imported.margin);
                                      }
                                    };
                                    r.readAsText(f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            )}
                        </div>
                      </div>
                    </div>
              </MobileBottomDrawer>
            </div>
            );
          })()}

          {/* ── 4. SCREENPLAY EDITOR VIEW ── */}
          {activeView === 'screenplay-editor' &&
            effectiveAccess.canSubModule('write_screenplays', 'view') &&
            currentScript &&
            currentProjectId && (
            <ScreenplayEditor
              script={currentScript}
              projectId={currentProjectId}
              projectScreenplays={currentProjectScripts}
              projectFrozen={isProjectFrozen(currentProject)}
              isGuestUser={isCurrentGuestUser}
              draftEdgeShadow={draftEdgeShadow}
              mainNavOpen={mainNavOpen}
              onToggleMainNav={toggleMainNav}
              effectivePermission={getStageEffectivePermission('write')}
              canEdit={effectiveAccess.canSubModule('write_screenplays', 'edit')}
              canLockUnlock={effectiveAccess.canSubModule('write_screenplays', 'lockUnlock')}
              canImport={effectiveAccess.canSubModule('write_screenplays', 'import')}
              canExport={!isCurrentGuestUser && effectiveAccess.canSubModule('write_screenplays', 'export')}
              canCopyClipboard={!isCurrentGuestUser && effectiveAccess.canSubModule('write_screenplays', 'clipboardCopy')}
              currentActorLabel={currentActorLabel}
              currentUser={{
                userId: profileUserInfo.userId,
                userName: profileUserInfo.name,
                role: profileUserInfo.role,
                accountType: isCurrentGuestUser ? 'guest' : 'team',
              }}
              onSaveScript={(updated) => {
                handleSaveScreenplayDoc(currentProjectId, updated);
              }}
              onLogAuditEvent={(action: string, details: string, category?: AuditActionCategory) =>
                logAuditEvent(action, details, category || 'screenplay', {
                  projectId: currentProjectId,
                  projectName: currentProject?.name,
                })
              }
              onClose={handleSmartGoBack}
              showToast={showToast}
            />
          )}

          {/* ── 5A. DEDICATED PROJECT DOCS WORKSPACE ── */}
          {activeView === 'module-workspace' &&
            activeSubModuleTitle === 'Docs' &&
            effectiveAccess.canSubModule('write_docs', 'view') &&
            currentProject && (
              <ProjectDocsWorkspace
                project={currentProject}
                records={moduleRecords}
                onUpdateRecords={setModuleRecords}
                effectivePermission={getStageEffectivePermission('write')}
                canCreate={effectiveAccess.canSubModule('write_docs', 'create')}
                canEdit={effectiveAccess.canSubModule('write_docs', 'edit')}
                canDelete={
                  effectiveAccess.canSubModule('write_docs', 'deleteTemp') ||
                  effectiveAccess.canSubModule('write_docs', 'deletePerm')
                }
                canDuplicate={effectiveAccess.canSubModule('write_docs', 'duplicate')}
                canLockUnlock={effectiveAccess.canSubModule('write_docs', 'lockUnlock')}
                canImport={effectiveAccess.canSubModule('write_docs', 'import')}
                canExport={!isCurrentGuestUser && effectiveAccess.canSubModule('write_docs', 'export')}
                currentActorLabel={currentActorLabel}
                projectFrozen={isProjectFrozen(currentProject)}
                mainNavOpen={mainNavOpen}
                onToggleMainNav={toggleMainNav}
                onBack={handleSmartGoBack}
                showToast={showToast}
                onLogAuditEvent={(action, details) =>
                  logAuditEvent(action, details, 'project', {
                    projectId: currentProject.id,
                    projectName: currentProject.name,
                  })
                }
              />
            )}

          {/* ── 5A-2. DEDICATED AUTOMATIC SHOT LIST WORKSPACE ── */}
          {activeView === 'module-workspace' &&
            activeSubModuleTitle === 'Shot Lists' &&
            effectiveAccess.canSubModule('visualize_shot_lists', 'view') &&
            currentProject && (
              <ProjectShotListWorkspace
                project={currentProject}
                screenplays={screenplaysByProject[currentProject.id] || []}
                records={moduleRecords}
                onUpdateRecords={setModuleRecords}
                effectivePermission={getStageEffectivePermission('visualize')}
                canCreate={effectiveAccess.canSubModule('visualize_shot_lists', 'create')}
                canEdit={effectiveAccess.canSubModule('visualize_shot_lists', 'edit')}
                canDuplicate={effectiveAccess.canSubModule('visualize_shot_lists', 'duplicate')}
                canDelete={
                  effectiveAccess.canSubModule('visualize_shot_lists', 'deleteTemp') ||
                  effectiveAccess.canSubModule('visualize_shot_lists', 'deletePerm')
                }
                canExport={!isCurrentGuestUser && effectiveAccess.canSubModule('visualize_shot_lists', 'export')}
                currentActorLabel={currentActorLabel}
                projectFrozen={isProjectFrozen(currentProject)}
                mainNavOpen={mainNavOpen}
                onToggleMainNav={toggleMainNav}
                onBack={handleSmartGoBack}
                onOpenSubModule={openSubModule}
                showToast={showToast}
                onLogAuditEvent={(action, details) =>
                  logAuditEvent(action, details, 'project', {
                    projectId: currentProject.id,
                    projectName: currentProject.name,
                  })
                }
              />
            )}

          {/* ── 5A-3. DEDICATED STORYBOARDS WORKSPACE (2-WAY SYNC WITH SHOT LISTS) ── */}
          {activeView === 'module-workspace' &&
            activeSubModuleTitle === 'Storyboards' &&
            effectiveAccess.canSubModule('visualize_storyboards', 'view') &&
            currentProject && (
              <ProjectStoryboardsWorkspace
                project={currentProject}
                screenplays={screenplaysByProject[currentProject.id] || []}
                records={moduleRecords}
                onUpdateRecords={setModuleRecords}
                effectivePermission={getStageEffectivePermission('visualize')}
                canCreate={effectiveAccess.canSubModule('visualize_storyboards', 'create')}
                canEdit={effectiveAccess.canSubModule('visualize_storyboards', 'edit')}
                canDuplicate={effectiveAccess.canSubModule('visualize_storyboards', 'duplicate')}
                canDelete={
                  effectiveAccess.canSubModule('visualize_storyboards', 'deleteTemp') ||
                  effectiveAccess.canSubModule('visualize_storyboards', 'deletePerm')
                }
                canExport={!isCurrentGuestUser && effectiveAccess.canSubModule('visualize_storyboards', 'export')}
                currentActorLabel={currentActorLabel}
                projectFrozen={isProjectFrozen(currentProject)}
                mainNavOpen={mainNavOpen}
                onToggleMainNav={toggleMainNav}
                onBack={handleSmartGoBack}
                onOpenSubModule={openSubModule}
                showToast={showToast}
                onLogAuditEvent={(action, details) =>
                  logAuditEvent(action, details, 'project', {
                    projectId: currentProject.id,
                    projectName: currentProject.name,
                  })
                }
              />
            )}

          {/* ── 5A-4. DEDICATED LOOKBOOKS WORKSPACE (VISUAL PITCH & COLOR BIBLE) ── */}
          {activeView === 'module-workspace' &&
            activeSubModuleTitle === 'Lookbooks' &&
            effectiveAccess.canSubModule('visualize_lookbooks', 'view') &&
            currentProject && (
              <ProjectLookbooksWorkspace
                project={currentProject}
                screenplays={screenplaysByProject[currentProject.id] || []}
                records={moduleRecords}
                onUpdateRecords={setModuleRecords}
                effectivePermission={getStageEffectivePermission('visualize')}
                canCreate={effectiveAccess.canSubModule('visualize_lookbooks', 'create')}
                canEdit={effectiveAccess.canSubModule('visualize_lookbooks', 'edit')}
                canDuplicate={effectiveAccess.canSubModule('visualize_lookbooks', 'duplicate')}
                canDelete={
                  effectiveAccess.canSubModule('visualize_lookbooks', 'deleteTemp') ||
                  effectiveAccess.canSubModule('visualize_lookbooks', 'deletePerm')
                }
                canExport={!isCurrentGuestUser && effectiveAccess.canSubModule('visualize_lookbooks', 'export')}
                currentActorLabel={currentActorLabel}
                projectFrozen={isProjectFrozen(currentProject)}
                mainNavOpen={mainNavOpen}
                onToggleMainNav={toggleMainNav}
                onBack={handleSmartGoBack}
                onOpenSubModule={openSubModule}
                showToast={showToast}
                onLogAuditEvent={(action, details) =>
                  logAuditEvent(action, details, 'project', {
                    projectId: currentProject.id,
                    projectName: currentProject.name,
                  })
                }
              />
            )}

          {/* ── 5A-5. DEDICATED SCRIPT BREAKDOWN & STRIPBOARD SUITE (5 TABS) ── */}
          {activeView === 'module-workspace' &&
            (BREAKDOWN_SUBMODULE_TITLES as readonly string[]).includes(
              activeSubModuleTitle
            ) &&
            effectiveAccess.canAccessStage('breakdown') &&
            currentProject && (
              <ProjectBreakdownWorkspace
                project={currentProject}
                screenplays={screenplaysByProject[currentProject.id] || []}
                records={moduleRecords}
                onUpdateRecords={setModuleRecords}
                initialTab={mapSubModuleTitleToBreakdownTab(activeSubModuleTitle)}
                effectivePermission={getStageEffectivePermission('breakdown')}
                effectiveAccess={effectiveAccess}
                canCreate={effectiveAccess.canCreateInStage('breakdown')}
                canEdit={effectiveAccess.canEditStage('breakdown')}
                canDelete={effectiveAccess.canDeleteInStage('breakdown')}
                canExport={!isCurrentGuestUser && canExportOrCopy}
                currentActorLabel={currentActorLabel}
                projectFrozen={isProjectFrozen(currentProject)}
                darkMode={darkMode}
                mainNavOpen={mainNavOpen}
                onToggleMainNav={toggleMainNav}
                onBack={handleSmartGoBack}
                onOpenSubModule={openSubModule}
                onActiveTabChange={(tab) => {
                  const titleMap = {
                    breakdown: 'Script Breakdowns',
                    stripboard: 'Stripboards',
                    elements: 'Elements',
                    reports: 'Reports',
                    sides: 'Sides',
                  } as const;
                  const nextTitle = titleMap[tab];
                  if (nextTitle && nextTitle !== activeSubModuleTitle) {
                    setActiveSubModuleTitle(nextTitle);
                  }
                }}
                onCreateTaskFromElement={(el, bdDoc) => {
                  const spec = getBreakdownCategorySpec(el.category);
                  const newTaskId = `task-bd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                  const nextKey = `BD-${tasks.length + 1}`;
                  const sceneSummary = el.sceneNumbers.map((n) => `Sc ${n}`).join(', ');
                  const daySummary =
                    el.shootDayNumbers.length > 0
                      ? ` · Shoot Days: ${el.shootDayNumbers.map((d) => `Day ${d}`).join(', ')}`
                      : '';
                  setTasks((prev) => [
                    {
                      id: newTaskId,
                      key: nextKey,
                      title: `[${spec.shortLabel}] Arrange "${el.name}" (${sceneSummary})`,
                      module: 'Breakdown',
                      projectId: currentProject.id,
                      assignee: el.owner || spec.department,
                      priority: el.category === 'stunts' || el.category === 'vehicles' ? 'High' : 'Medium',
                      status: 'todo',
                      dueDate: new Date().toISOString().slice(0, 10),
                      lastEditedBy: currentActorLabel,
                      description: `Auto-created from Script Breakdown "${bdDoc.screenplayName}". Qty: ${el.totalQuantity}. Scenes: ${sceneSummary}${daySummary}.${el.note ? ` Note: ${el.note}` : ''}`,
                    },
                    ...prev,
                  ]);
                  logAuditEvent(
                    'Production Task Created from Breakdown',
                    `Created task ${nextKey} for "${el.name}" (${spec.label})`,
                    'project',
                    {
                      projectId: currentProject.id,
                      projectName: currentProject.name,
                    }
                  );
                  showToast(`Created Task ${nextKey} for "${el.name}" in Tasks Hub.`);
                  return newTaskId;
                }}
                onShareToTeamChat={
                  canShareToChat
                    ? (title, summaryText) => openShareToChatPicker(title, summaryText)
                    : undefined
                }
                showToast={showToast}
                onLogAuditEvent={(action, details) =>
                  logAuditEvent(action, details, 'project', {
                    projectId: currentProject.id,
                    projectName: currentProject.name,
                  })
                }
              />
            )}

          {/* ── 5A-6. DEDICATED PLAN SUITE (4 TABS: CONTACTS, TASKS, CALENDARS, MEDIA LIBRARY) ── */}
          {activeView === 'module-workspace' &&
            (PLAN_SUBMODULE_TITLES as readonly string[]).includes(
              activeSubModuleTitle
            ) &&
            effectiveAccess.canAccessStage('plan') &&
            currentProject && (
              <PlanWorkspace
                project={currentProject}
                initialTab={mapSubModuleTitleToPlanTab(activeSubModuleTitle)}
                records={moduleRecords}
                onUpdateRecords={setModuleRecords}
                deletedModuleRecordIds={deletedModuleRecordIds}
                onDeleteModuleRecords={handleDeleteModuleRecords}
                pendingDriveTrashIds={pendingDriveTrashIds}
                onQueueDriveTrash={handleQueueDriveTrash}
                onClearQueuedDriveTrash={handleClearQueuedDriveTrash}
                mediaAutoBackupState={mediaAutoBackupState}
                totalPendingMediaAllProjects={totalPendingMediaAllProjects}
                onToggleMediaAutoBackup={handleToggleMediaAutoBackup}
                onRunMediaAutoBackupNow={() =>
                  runMediaLibraryAutoPushAllProjects({ manual: true })
                }
                onMarkMediaBackupCompleted={handleMarkMediaBackupCompleted}
                onOpenDriveSettings={() => {
                  setDriveModalTab('drive');
                  if (isEffectiveMasterAdmin) {
                    setSettingsTab('admin');
                    setActiveView('settings');
                  } else {
                    setDriveModalOpen(true);
                  }
                }}
                tasks={tasks}
                onUpdateTasks={setTasks}
                teamUsers={createdTeamUsers}
                effectivePermission={getStageEffectivePermission('plan')}
                effectiveAccess={effectiveAccess}
                canExportOrCopy={!isCurrentGuestUser}
                projectFrozen={isProjectFrozen(currentProject)}
                currentActorLabel={currentActorLabel}
                mainNavOpen={mainNavOpen}
                onToggleMainNav={toggleMainNav}
                onBack={handleSmartGoBack}
                onOpenSubModule={openSubModule}
                onOpenFullTasksHub={() => setActiveView('global-tasks')}
                onShareToTeamChat={
                  canShareToChat
                    ? (title, summaryText) => openShareToChatPicker(title, summaryText)
                    : undefined
                }
                onMessageContactInChat={
                  canShareToChat
                    ? (contact) => {
                        const myId = (profileUserInfo.userId || 'MASTER-01').trim().toUpperCase();
                        const contactNameLower = (contact.name || '').trim().toLowerCase();
                        const contactEmailLower = (contact.email || '').trim().toLowerCase();
                        const matchedTeamUser = createdTeamUsers.find(
                          (u) =>
                            (contactEmailLower &&
                              (u.email || '').trim().toLowerCase() === contactEmailLower) ||
                            (contactNameLower &&
                              (u.displayName || '').trim().toLowerCase() === contactNameLower)
                        );
                        const existingDm = (teamChatsArchiveRef.current.channels || []).find((ch) => {
                          if (ch.type !== 'dm') return false;
                          const ids = (ch.dmParticipantIds || []).map((id) => String(id).trim().toUpperCase());
                          if (matchedTeamUser && ids.includes(matchedTeamUser.userId.trim().toUpperCase())) {
                            return true;
                          }
                          return (ch.dmParticipantNames || []).some((n) =>
                            stripChatUserIdentifier(n).toLowerCase() === contactNameLower
                          );
                        });
                        if (existingDm) {
                          handleOpenChatFromNotification(existingDm.id);
                          showToast(`Opened Direct Message with ${contact.name}`);
                          return;
                        }
                        const targetUserId = (
                          matchedTeamUser?.userId ||
                          `CONTACT-${String(contact.id || contact.name || Date.now())
                            .replace(/[^a-zA-Z0-9]/g, '')
                            .toUpperCase()
                            .slice(0, 12)}`
                        )
                          .trim()
                          .toUpperCase();
                        const targetLabel = matchedTeamUser
                          ? `${matchedTeamUser.displayName} (${matchedTeamUser.userId})`
                          : `${contact.name} (${targetUserId})`;
                        let openedChannelId = '';
                        handleUpdateTeamChatsArchive(
                          (prev) => {
                            const res = createCustomChatChannelOrDm(prev, {
                              name: `${currentActorLabel} ↔ ${targetLabel}`,
                              description: `Direct Message between ${stripChatUserIdentifier(
                                currentActorLabel
                              )} and ${contact.name}`,
                              type: 'dm',
                              memberIds: [myId, targetUserId],
                              dmParticipantIds: [myId, targetUserId],
                              dmParticipantNames: [currentActorLabel, targetLabel],
                              color: '#00875A',
                              createdBy: currentActorLabel,
                            });
                            openedChannelId = res.channel.id;
                            return res.archive;
                          },
                          `Opened Direct Message with ${contact.name}`
                        );
                        if (openedChannelId) {
                          handleOpenChatFromNotification(openedChannelId);
                        } else {
                          navigateTo({ view: 'chats' });
                        }
                        showToast(`Opened Direct Message with ${contact.name}`);
                      }
                    : undefined
                }
                showToast={showToast}
                onLogAuditEvent={(action, details) =>
                  logAuditEvent(action, details, 'project', {
                    projectId: currentProject.id,
                    projectName: currentProject.name,
                  })
                }
              />
            )}

          {/* ── 5A-7. DEDICATED SHOOT SUITE (4 TABS: CALL SHEETS, LOCATIONS, ON-SET LOG, DPR) ── */}
          {activeView === 'module-workspace' &&
            (SHOOT_SUBMODULE_TITLES as readonly string[]).includes(
              activeSubModuleTitle
            ) &&
            effectiveAccess.canAccessStage('shoot') &&
            currentProject && (
              <ShootWorkspace
                project={currentProject}
                initialTab={mapSubModuleTitleToShootTab(activeSubModuleTitle)}
                records={moduleRecords}
                onUpdateRecords={setModuleRecords}
                onDeleteModuleRecords={handleDeleteModuleRecords}
                effectivePermission={getStageEffectivePermission('shoot')}
                effectiveAccess={effectiveAccess}
                canExportOrCopy={!isCurrentGuestUser}
                projectFrozen={isProjectFrozen(currentProject)}
                currentActorLabel={currentActorLabel}
                mainNavOpen={mainNavOpen}
                onToggleMainNav={toggleMainNav}
                onBack={handleSmartGoBack}
                onOpenSubModule={openSubModule}
                onShareToTeamChat={
                  canShareToChat
                    ? (title, summaryText) => openShareToChatPicker(title, summaryText)
                    : undefined
                }
                showToast={showToast}
                onLogAuditEvent={(action, details) =>
                  logAuditEvent(action, details, 'project', {
                    projectId: currentProject.id,
                    projectName: currentProject.name,
                  })
                }
              />
            )}

          {/* ── 5B. MODULE WORKSPACE OR GLOBAL TASKS VIEW ── */}
          {((activeView === 'module-workspace' &&
            activeSubModuleTitle !== 'Docs' &&
            activeSubModuleTitle !== 'Shot Lists' &&
            activeSubModuleTitle !== 'Storyboards' &&
            activeSubModuleTitle !== 'Lookbooks' &&
            !(BREAKDOWN_SUBMODULE_TITLES as readonly string[]).includes(
              activeSubModuleTitle
            ) &&
            !(PLAN_SUBMODULE_TITLES as readonly string[]).includes(
              activeSubModuleTitle
            ) &&
            !(SHOOT_SUBMODULE_TITLES as readonly string[]).includes(
              activeSubModuleTitle
            )) ||
            (activeView === 'global-tasks' &&
              (isEffectiveMasterAdmin ||
                effectiveAccess.activitiesScope !== 'disabled' ||
                effectiveAccess.canAccessStage('plan')))) && (
            <ModuleWorkspace
              mode={activeView === 'global-tasks' ? 'global-tasks' : 'project-module'}
              moduleTitle={
                activeView === 'global-tasks' ? 'Tasks' : activeSubModuleTitle
              }
              project={currentProject || undefined}
              projects={visibleProjects}
              tasks={tasks}
              onUpdateTasks={setTasks}
              records={moduleRecords}
              onUpdateRecords={setModuleRecords}
              effectivePermission={effectivePermission}
              currentActorLabel={currentActorLabel}
              teamUsers={createdTeamUsers}
              mainNavOpen={mainNavOpen}
              onToggleMainNav={toggleMainNav}
              isMasterAdmin={isEffectiveMasterAdmin}
              isGuestUser={isCurrentGuestUser}
              activitiesScope={effectiveAccess.activitiesScope}
              currentUserId={profileUserInfo.userId}
              currentUserName={profileUserInfo.name}
              activityRecorders={activityRecorders}
              screenplaysByProject={screenplaysByProject}
              onSaveActivityRecorderItem={handleSaveActivityRecorderItem}
              onDeleteActivityRecorderItem={handleDeleteActivityRecorderItem}
              onNavigateToLinkedAsset={handleNavigateToTaskLinkedAsset}
              onBack={handleSmartGoBack}
              showToast={showToast}
            />
          )}

          {/* ── 5C. TEAM CHATS & PRODUCTION CHANNELS WORKSPACE ── */}
          {activeView === 'chats' && !isChatHidden && (
            <TeamChatsWorkspace
              darkMode={darkMode}
              isLeftNavOpen={mainNavOpen}
              onToggleLeftNav={toggleMainNav}
              onGoBack={canGoBack ? handleSmartGoBack : undefined}
              backTooltip={backTooltip}
              archive={teamChatsArchive}
              onUpdateArchive={handleUpdateTeamChatsArchive}
              projects={projects}
              visibleProjects={visibleProjects}
              screenplaysByProject={screenplaysByProject}
              moduleRecords={moduleRecords}
              tasks={tasks}
              teamUsers={createdTeamUsers}
              teamGroups={teamGroups}
              permissionPresets={permissionPresets}
              isMasterAdmin={isEffectiveMasterAdmin}
              isGuestUser={isCurrentGuestUser}
              currentUserId={profileUserInfo.userId}
              currentActorLabel={currentActorLabel}
              currentActorRoleLabel={profileUserInfo.role}
              effectivePermission={effectivePermission}
              effectiveAccess={effectiveAccess}
              googleAccessToken={driveUser && !needsDriveAuth ? 'connected' : null}
              onBackupChatsToGoogleDrive={handleBackupChatsToGoogleDrive}
              onRestoreChatsFromGoogleDrive={handleRestoreChatsFromGoogleDrive}
              onOpenConnectGoogleDrive={() => {
                setDriveModalTab('drive');
                setDriveModalOpen(true);
              }}
              onConvertMessageToTask={(msg, channel) => {
                const targetProjectId =
                  channel.projectId ||
                  msg.referenceTags?.[0]?.projectId ||
                  visibleProjects[0]?.id ||
                  projects[0]?.id ||
                  'proj-1';
                const targetProj = projects.find((p) => p.id === targetProjectId);
                const taskNum = tasks.length + 101;
                const ref0 = msg.referenceTags?.[0];
                const linkedAsset: TaskLinkedAsset | null = ref0
                  ? {
                      kind:
                        ref0.kind === 'doc'
                          ? 'doc'
                          : ref0.kind === 'shot'
                          ? 'shotlist'
                          : 'screenplay',
                      targetId: String(ref0.targetId),
                      targetTitle: ref0.label || ref0.projectName || 'Linked Asset',
                      projectId: ref0.projectId,
                    }
                  : null;
                const newTask: StudioTask = {
                  id: `task-chat-${Date.now()}`,
                  key: `FS-${taskNum}`,
                  title:
                    msg.text.length > 90
                      ? `${msg.text.slice(0, 87)}...`
                      : msg.text,
                  module: 'Plan',
                  projectId: targetProjectId,
                  assignee: msg.senderName,
                  assigneeUserId: msg.senderId,
                  priority: 'High',
                  status: 'todo',
                  dueDate: new Date(Date.now() + 86400000 * 3)
                    .toISOString()
                    .slice(0, 10),
                  lastEditedBy: currentActorLabel,
                  linkedAsset,
                };
                setTasks((prev) => [newTask, ...prev]);
                const actRes = createActivityRecorderItem({
                  userId: msg.senderId || profileUserInfo.userId,
                  userName: msg.senderName || profileUserInfo.name,
                  projectId: targetProjectId,
                  projectName: targetProj?.name || 'Production Project',
                  description: newTask.title,
                  taskKey: newTask.key,
                  linkedTaskId: newTask.id,
                  module: 'Plan',
                  priority: 'High',
                  dueDate: newTask.dueDate,
                  initialStatus: 'todo',
                  linkedAsset,
                });
                if (actRes.valid && actRes.item) {
                  handleSaveActivityRecorderItem(actRes.item);
                }
                logAuditEvent(
                  'Converted Chat Message to Task',
                  `Created Task ${newTask.key}: "${newTask.title}" from ${channel.name}`,
                  'workspace',
                  { projectId: targetProjectId }
                );
                showToast(
                  `Created Task ${newTask.key} from chat message!`,
                  'success'
                );
                return newTask;
              }}
              onNavigateToReference={(refTag) => {
                if (refTag.kind === 'project') {
                  navigateTo({
                    view: 'detail',
                    projectId: refTag.projectId,
                    projectName: refTag.projectName,
                  });
                } else if (refTag.kind === 'screenplay') {
                  const spList = screenplaysByProject[refTag.projectId] || [];
                  const matchedSp =
                    spList.find((s) => String(s.id) === String(refTag.targetId)) ||
                    spList[0];
                  if (matchedSp) {
                    navigateTo({
                      view: 'screenplay-editor',
                      projectId: refTag.projectId,
                      projectName: refTag.projectName,
                      scriptId: matchedSp.id,
                      scriptTitle: matchedSp.name,
                    });
                  } else {
                    navigateTo({
                      view: 'screenplay-list',
                      projectId: refTag.projectId,
                      projectName: refTag.projectName,
                    });
                  }
                } else if (refTag.kind === 'scene' && refTag.screenplayId) {
                  const spList = screenplaysByProject[refTag.projectId] || [];
                  const matchedSp =
                    spList.find((s) => String(s.id) === String(refTag.screenplayId)) ||
                    spList[0];
                  if (matchedSp) {
                    navigateTo({
                      view: 'screenplay-editor',
                      projectId: refTag.projectId,
                      projectName: refTag.projectName,
                      scriptId: matchedSp.id,
                      scriptTitle: matchedSp.name,
                    });
                  } else {
                    navigateTo({
                      view: 'module-workspace',
                      projectId: refTag.projectId,
                      projectName: refTag.projectName,
                      subModuleTitle: 'Shot Lists',
                    });
                  }
                } else if (refTag.kind === 'location') {
                  navigateTo({
                    view: 'module-workspace',
                    projectId: refTag.projectId,
                    projectName: refTag.projectName,
                    subModuleTitle: 'Locations',
                  });
                } else if (refTag.kind === 'task') {
                  navigateTo({
                    view: 'module-workspace',
                    projectId: refTag.projectId,
                    projectName: refTag.projectName,
                    subModuleTitle: 'Tasks',
                  });
                } else if (refTag.kind === 'media') {
                  navigateTo({
                    view: 'module-workspace',
                    projectId: refTag.projectId,
                    projectName: refTag.projectName,
                    subModuleTitle: 'Media Library',
                  });
                } else if (refTag.kind === 'doc') {
                  navigateTo({
                    view: 'module-workspace',
                    projectId: refTag.projectId,
                    projectName: refTag.projectName,
                    subModuleTitle: 'Docs',
                  });
                } else {
                  navigateTo({
                    view: 'module-workspace',
                    projectId: refTag.projectId,
                    projectName: refTag.projectName,
                    subModuleTitle: 'Shot Lists',
                  });
                }
                showToast(`Opened ${refTag.label} in ${refTag.projectName}`, 'success');
              }}
              showNotification={(msg) => showToast(msg, 'success')}
              initialSelectedChannelId={activeChatChannelId}
              navigationTarget={pendingChatNavTarget}
              homeResetNonce={chatHomeResetNonce}
              onActiveChannelChange={setActiveChatChannelId}
              chatChimeEnabled={chatChimeEnabled}
              onToggleChatChime={handleToggleChatChime}
              onEnableDesktopAlerts={handleEnableDesktopAlerts}
            />
          )}

          {/* ── 6. SETTINGS VIEW (Role-Based Top Navigation: General Settings, Profile, Admin Settings) ── */}
          {activeView === 'settings' && (
            <div key="view-settings" className={`${viewMotionClass} flex flex-col h-full overflow-hidden`}>
              <header className="h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4 shrink-0">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  {renderGlobalNavControls()}
                  <h2 className="font-display text-sm sm:text-lg font-extrabold text-[var(--txt)] truncate">
                    Studio Settings &amp; Account
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="settings-mobile-theme-btn"
                    onClick={() => setDarkMode((d) => !d)}
                    title={darkMode ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                    aria-label="Toggle color theme"
                    className="fs-theme-toggle fs-btn-pop md:hidden w-8 h-8 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt)] flex items-center justify-center cursor-pointer"
                  >
                    {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                  <div className="hidden sm:inline-flex">
                    {renderTopRightPermissionBadge()}
                  </div>
                </div>
              </header>

              {/* Top Navigation Tabs with Sliding Active Indicator */}
              <div
                ref={settingsTopTabIndicator.containerRef}
                className={`relative bg-[var(--bg-mid)] border-b border-[var(--border)] px-2 sm:px-6 ${
                  isEffectiveMasterAdmin ? 'grid grid-cols-3' : 'grid grid-cols-2'
                } sm:flex sm:items-center sm:gap-2 shrink-0`}
              >
                {settingsTopTabIndicator.indicator.visible && (
                  <span
                    aria-hidden="true"
                    data-testid="settings-top-tab-indicator"
                    className={`fs-tab-indicator ${
                      settingsTopTabIndicator.hasInitialized ? 'fs-tab-indicator-animated' : ''
                    } absolute bottom-0 left-0 h-0.5 bg-[#0052CC] rounded-t`}
                    style={{
                      width: `${settingsTopTabIndicator.indicator.width}px`,
                      transform: `translate3d(${settingsTopTabIndicator.indicator.x}px, 0, 0)`,
                    }}
                  />
                )}
                <button
                  ref={settingsTopTabIndicator.registerTab('general')}
                  type="button"
                  onClick={() => setSettingsTab('general')}
                  className={`px-2 sm:px-4 py-3 text-xs font-bold border-b-2 border-transparent flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap fs-nav-tap ${
                    settingsTab === 'general'
                      ? 'text-[#0052CC]'
                      : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">General</span>
                  <span className="hidden sm:inline">General Settings</span>
                </button>

                <button
                  ref={settingsTopTabIndicator.registerTab('profile')}
                  type="button"
                  onClick={() => setSettingsTab('profile')}
                  className={`px-2 sm:px-4 py-3 text-xs font-bold border-b-2 border-transparent flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap fs-nav-tap ${
                    settingsTab === 'profile'
                      ? 'text-[#0052CC]'
                      : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Profile</span>
                </button>

                {isEffectiveMasterAdmin && (
                  <button
                    ref={settingsTopTabIndicator.registerTab('admin')}
                    type="button"
                    onClick={() => setSettingsTab('admin')}
                    className={`px-2 sm:px-4 py-3 text-xs font-bold border-b-2 border-transparent flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap fs-nav-tap ${
                      settingsTab === 'admin'
                        ? 'text-[#0052CC]'
                        : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5 text-[#FF8B00] shrink-0" />
                    <span className="sm:hidden">Admin</span>
                    <span className="hidden sm:inline">Admin Settings</span>
                  </button>
                )}
              </div>

              <div
                key={`settings-panel-${settingsTab}`}
                className={`fs-anim-view flex-1 overflow-y-auto ${
                  settingsTab === 'admin' && isEffectiveMasterAdmin
                    ? 'p-0 md:p-6'
                    : 'p-4 sm:p-6'
                }`}
              >
                {settingsTab === 'admin' && isEffectiveMasterAdmin ? (
                  /* ════════════ TAB 3: ADMIN SETTINGS (Team User Management, Login & Cloud Sync) ════════════ */
                  <div
                    data-testid="settings-admin-wide-container"
                    className="w-full max-w-[1320px] mx-auto md:space-y-4"
                  >
                    <GoogleDriveSyncModal
                      open={true}
                      inline={true}
                      onClose={() => setSettingsTab('general')}
                      initialTab={driveModalTab}
                      initialTeamMode={driveModalTeamMode}
                      prefillLoginUserId={prefillLoginUserId}
                      studioName={studioName}
                      projects={projects}
                      accessKeys={accessKeys}
                      user={driveUser}
                      needsAuth={needsDriveAuth}
                      isCloudSyncLive={isCloudSyncLive}
                      isLoggingIn={isDriveLoggingIn}
                      isSyncing={isDriveSyncing}
                      lastSyncedAt={lastDriveSyncTime}
                      cloudFileInfo={cloudFileInfo}
                      cloudPreviewPayload={cloudPreviewPayload}
                      cloudCheckError={cloudCheckError}
                      cloudRecoveredFromProjectFolders={cloudRecoveredFromProjectFolders}
                      localProjectsCount={projects.length}
                      localScreenplaysCount={Object.values(screenplaysByProject).reduce(
                        (acc, list) => acc + list.length,
                        0
                      )}
                      teamMemberRecord={teamMemberRecord}
                      sharedWorkspaceDoc={sharedWorkspaceDoc}
                      isTeamBusy={isTeamBusy}
                      createdTeamUsers={createdTeamUsers}
                      activeTeamSession={activeTeamSession}
                      teamGroups={teamGroups}
                      permissionPresets={permissionPresets}
                      onSaveTeamGroup={handleSaveTeamGroup}
                      onDeleteTeamGroup={handleDeleteTeamGroup}
                      onSavePermissionPreset={handleSavePermissionPreset}
                      onDeletePermissionPreset={handleDeletePermissionPreset}
                      onSaveChangesAndRefresh={handleSaveChangesAndRefresh}
                      onCreateOrRotateAccessKey={handleCreateOrRotateAccessKey}
                      onToggleKeyProjectLink={handleToggleKeyProjectLink}
                      onToggleAccessKeyActive={handleToggleAccessKeyActive}
                      onDeleteAccessKey={handleDeleteAccessKey}
                      onRefreshAccessKeys={syncAccessKeysFromServer}
                      onCreateTeamUserAccount={handleCreateTeamUserAccount}
                      onUpdateTeamUserPermission={handleUpdateTeamUserPermission}
                      onUpdateTeamUserAccessKey={handleUpdateTeamUserAccessKey}
                      onToggleTeamUserStatus={handleToggleTeamUserStatus}
                      onResetTeamUserPassword={handleResetTeamUserPassword}
                      onDeleteTeamUserAccount={handleDeleteTeamUserAccount}
                      onLoginWithTeamCredentials={handleLoginWithTeamCredentials}
                      onCompleteFirstLoginPasswordChange={
                        handleCompleteFirstLoginPasswordChange
                      }
                      onLogoutTeamSession={handleLogoutTeamSession}
                      onRevokeTeamMember={handleRevokeTeamMember}
                      onGoogleLogin={handleGoogleLogin}
                      onGoogleLogout={handleGoogleLogout}
                      onCheckCloudBackup={() => handleCheckCloudBackup()}
                      onConfirmSyncToDrive={handleConfirmSyncToDrive}
                      onConfirmRestoreFromDrive={handleConfirmRestoreFromDrive}
                      onDownloadLocalFullBackup={handleDownloadLocalFullBackup}
                      onRestoreFromLocalFile={handleRestoreFromLocalFile}
                      teamChatsArchive={teamChatsArchive}
                      onUpdateTeamChatsArchive={handleUpdateTeamChatsArchive}
                      mediaAutoBackupState={mediaAutoBackupState}
                      totalPendingMediaAllProjects={totalPendingMediaAllProjects}
                      pendingDriveTrashCount={pendingDriveTrashIds.length}
                      onToggleMediaAutoBackup={handleToggleMediaAutoBackup}
                      onRunMediaAutoBackupNow={() =>
                        runMediaLibraryAutoPushAllProjects({ manual: true })
                      }
                      onBackupChatsToGoogleDrive={handleBackupChatsToGoogleDrive}
                      onRestoreChatsFromGoogleDrive={handleRestoreChatsFromGoogleDrive}
                      onRestoreChatsFromPreCleanupSnapshot={
                        handleRestoreChatsFromPreCleanupSnapshot
                      }
                      auditLogs={auditLogs}
                      onClearAuditLogs={handleClearAuditLogs}
                      cleanupSummaryData={cleanupSummaryData}
                      onExecuteFullCleanup={handleExecuteFullCleanup}
                    />
                  </div>
                ) : settingsTab === 'profile' ? (
                  /* ════════════ TAB 2: PROFILE (User & Admin Identity, Assigned Key, Linked Projects) ════════════ */
                  <div className="w-full max-w-4xl mx-auto space-y-5">
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0052CC] to-[#2684FF] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0">
                            {profileUserInfo.initials}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-display text-base font-extrabold text-[var(--txt)]">
                                {profileUserInfo.name}
                              </h3>
                              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                                {profileUserInfo.userId}
                              </span>
                              {renderTopRightPermissionBadge()}
                            </div>
                            <div className="text-xs text-[var(--txt-3)] mt-0.5">
                              {profileUserInfo.email} &middot; Role:{' '}
                              <strong className="text-[var(--txt-2)]">
                                {profileUserInfo.role}
                              </strong>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {isEffectiveMasterAdmin && (
                            <button
                              type="button"
                              onClick={() => setSettingsTab('admin')}
                              className="px-3 py-1.5 rounded-lg border border-[#0052CC] bg-[#DEEBFF] text-[#0052CC] text-xs font-bold cursor-pointer"
                            >
                              Open Admin Settings
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleLogoutTeamSession}
                            className="px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                          >
                            Switch / Sign Out
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border)] text-xs">
                        <div className="p-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)]">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                            User ID &amp; Name
                          </div>
                          <div className="font-bold text-[var(--txt)] mt-0.5 truncate">
                            {profileUserInfo.userId} &middot; {profileUserInfo.name}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)]">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                            Email Account
                          </div>
                          <div className="font-mono font-semibold text-[var(--txt)] mt-0.5 truncate">
                            {profileUserInfo.email}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)]">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                            &bull; Assigned Team Access Key
                          </div>
                          <div className="font-mono font-bold text-[#0052CC] mt-0.5 truncate">
                            {profileUserInfo.accessKey}
                          </div>
                        </div>
                      </div>

                      {/* Key-Linked Projects Summary */}
                      <div className="p-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] space-y-1.5">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                          Key-Linked Accessible Projects ({visibleProjects.length})
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {visibleProjects.map((p) => (
                            <span
                              key={p.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ background: p.color }}
                              />
                              <span>{p.name}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Animation Effects Toggle for Both Admin and Team Users in Profile Tab */}
                      <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                        <div>
                          <div className="text-xs font-bold text-[var(--txt)]">
                            Animation Effects
                          </div>
                          <div className="text-[11px] text-[var(--txt-3)] mt-0.5">
                            Enable smooth view transitions, + button click smooth pop, modal pop-in, and live status animations. Turn OFF to keep normal static mode.
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={animationEffectsEnabled}
                          aria-label="Toggle Animation Effects"
                          onClick={handleToggleAnimationEffects}
                          className={`fs-btn-pop px-3.5 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wider border transition-colors cursor-pointer shrink-0 ${
                            animationEffectsEnabled
                              ? 'bg-[#0052CC] text-white border-[#0052CC]'
                              : 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)]'
                          }`}
                        >
                          {animationEffectsEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      {/* Change Password Card for Logged-In Team Users */}
                      {activeTeamSession && !isEffectiveMasterAdmin && (
                        <div className="p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] space-y-2">
                          <div className="text-xs font-bold text-[var(--txt)]">
                            Update Your Password
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="password"
                              value={profileNewPassword}
                              onChange={(e) => setProfileNewPassword(e.target.value)}
                              placeholder="Enter new password (min 4 characters)"
                              className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--txt)] outline-none focus:border-[#0052CC]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (profileNewPassword.trim().length < 4) {
                                  showToast(
                                    'New password must be at least 4 characters',
                                    'warn'
                                  );
                                  return;
                                }
                                handleCompleteFirstLoginPasswordChange(
                                  profileNewPassword.trim()
                                );
                                setProfileNewPassword('');
                              }}
                              className="fs-btn-pop px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                            >
                              Update Password
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* ════════════ TAB 1: GENERAL SETTINGS (+ Recycle Bin for Master Admin & Level 4 Only) ════════════ */
                  <div className="max-w-3xl space-y-6">
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-5 space-y-4">
                      <h3 className="font-display text-base font-bold text-[var(--txt)]">
                        Workspace Preferences
                      </h3>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                          Production Studio Label
                        </label>
                        <input
                          type="text"
                          value={studioName}
                          disabled={
                            !isEffectiveMasterAdmin &&
                            !canUserPerformAction(effectivePermission, 'manage_projects')
                          }
                          onChange={(e) => setStudioName(e.target.value)}
                          className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF] disabled:opacity-60"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                            Default Screenplay A4 Margin
                          </label>
                          <select
                            value={defaultMargin}
                            onChange={(e) =>
                              setDefaultMargin(e.target.value as 'normal' | 'narrow')
                            }
                            className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                          >
                            <option value="normal">Normal (2.54 cm / 96px)</option>
                            <option value="narrow">Narrow (1.27 cm / 48px)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                            Interface Theme
                          </label>
                          <button
                            type="button"
                            onClick={() => setDarkMode((d) => !d)}
                            className="w-full py-2 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-sm font-semibold text-[var(--txt)] hover:border-[#0052CC] cursor-pointer text-left"
                          >
                            {darkMode ? 'Dark Mode (#070C14)' : 'Light Mode (#FAFBFC)'}
                          </button>
                        </div>
                      </div>

                      {/* Animation Effects Toggle (Account Setting for Admin & Team User) */}
                      <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                        <div>
                          <div className="text-xs font-bold text-[var(--txt)]">
                            Animation Effects
                          </div>
                          <div className="text-[11px] text-[var(--txt-3)] mt-0.5">
                            Enable smooth view transitions, + button click smooth pop, modal pop-in, and live status animations. Turn OFF to keep normal static mode.
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={animationEffectsEnabled}
                          aria-label="Toggle Animation Effects"
                          onClick={handleToggleAnimationEffects}
                          className={`fs-btn-pop px-3.5 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wider border transition-colors cursor-pointer shrink-0 ${
                            animationEffectsEnabled
                              ? 'bg-[#0052CC] text-white border-[#0052CC]'
                              : 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)]'
                          }`}
                        >
                          {animationEffectsEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      {/* Screenplay Draft Color Paper Edge Shadow Toggle */}
                      <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                        <div>
                          <div className="text-xs font-bold text-[var(--txt)]">
                            Draft Color Paper Edge Shadow
                          </div>
                          <div className="text-[11px] text-[var(--txt-3)] mt-0.5">
                            Display a light colored shadow around the A4 typing paper edge matching the screenplay&apos;s selected draft color
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={draftEdgeShadow}
                          aria-label="Toggle Draft Color Paper Edge Shadow"
                          onClick={() => {
                            const next = !draftEdgeShadow;
                            setDraftEdgeShadow(next);
                            showToast(
                              next
                                ? 'Draft color paper edge shadow enabled'
                                : 'Draft color paper edge shadow disabled',
                              'success'
                            );
                          }}
                          className={`fs-btn-pop px-3.5 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wider border transition-colors cursor-pointer shrink-0 ${
                            draftEdgeShadow
                              ? 'bg-[#0052CC] text-white border-[#0052CC]'
                              : 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)]'
                          }`}
                        >
                          {draftEdgeShadow ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => showToast('Studio preferences saved', 'success')}
                        className="fs-btn-pop px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                      >
                        Save Preferences
                      </button>
                    </div>

                    {/* Recycle Bin Section — Accessible when Delete & Recycle Bin capability is enabled */}
                    {(isEffectiveMasterAdmin ||
                      effectiveAccess.capabilities.canDelete) && (
                      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <Trash2 className="w-4 h-4 text-[#DE350B]" />
                              <h3 className="font-display text-base font-bold text-[var(--txt)]">
                                Recycle Bin ({bin.length})
                              </h3>
                            </div>
                            <p className="text-xs text-[var(--txt-3)] mt-0.5">
                              Deleted projects are retained for 30 days before permanent deletion.
                            </p>
                          </div>
                          {bin.length > 0 &&
                            (isEffectiveMasterAdmin ||
                              (effectiveAccess.subModuleMatrix?.modules
                                ? Object.values(
                                    effectiveAccess.subModuleMatrix.modules
                                  ).some((m) => m?.deletePerm) ||
                                  Boolean(effectiveAccess.subModuleMatrix.mediaLibrary?.deletePerm)
                                : effectiveAccess.capabilities.canDelete)) && (
                            <button
                              type="button"
                              onClick={() => {
                                const count = bin.length;
                                setBin([]);
                                showToast(
                                  `${count} project${count !== 1 ? 's' : ''} permanently deleted`,
                                  'error'
                                );
                              }}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FFBDAD] bg-[#FFEBE6] text-[#DE350B] text-xs font-bold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Empty Bin
                            </button>
                          )}
                        </div>

                        {bin.length === 0 ? (
                          <div className="bg-[var(--bg-input)] border border-[var(--border)] rounded-xl p-8 text-center">
                            <Trash2 className="w-8 h-8 text-[var(--txt-3)] mx-auto mb-2 opacity-40" />
                            <div className="font-display font-bold text-sm text-[var(--txt)]">
                              Recycle Bin is empty
                            </div>
                            <div className="text-xs text-[var(--txt-3)] mt-1">
                              Deleted projects appear here for 30 days.
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {bin.map((item, bi) => {
                              const p = item.project;
                              const daysAgo = Math.floor(
                                (Date.now() - item.deletedAt) / 86400000
                              );
                              const daysLeft = Math.max(1, 30 - daysAgo);
                              return (
                                <div
                                  key={`${p.id}-${bi}`}
                                  className="bg-[var(--bg-input)] border border-[var(--border)] rounded-xl p-4 flex items-center justify-between gap-4"
                                >
                                  <div className="flex items-center gap-3.5 min-w-0">
                                    <div
                                      className="w-11 h-11 rounded-lg flex items-center justify-center font-display font-bold text-white shrink-0"
                                      style={{ background: p.color }}
                                    >
                                      {p.initials || getInitials(p.name)}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="font-display font-bold text-sm text-[var(--txt)] truncate">
                                        {p.name}
                                      </div>
                                      <div className="text-xs text-[var(--txt-3)]">
                                        {p.type} &middot; {p.scenes} scenes &middot; {p.status}
                                      </div>
                                      <div className="text-[11px] text-[var(--txt-3)] mt-0.5">
                                        Deleted {daysAgo === 0 ? 'today' : `${daysAgo}d ago`} &middot;{' '}
                                        {daysLeft} days remaining
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const restored = bin[bi].project;
                                        const restoredId = String(restored.id).trim();
                                        setDeletedProjectIds((prev) => {
                                          const next = prev.filter((id) => id !== restoredId);
                                          deletedProjectIdsRef.current = next;
                                          return next;
                                        });
                                        setBin((prev) => prev.filter((_, i) => i !== bi));
                                        setProjects((prev) => [...prev, restored]);
                                        fetch('/api/workspace/project', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ project: restored }),
                                        }).catch(() => {});
                                        showToast(
                                          `"${restored.name}" restored to Projects`,
                                          'success'
                                        );
                                      }}
                                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF] text-[#0052CC] text-xs font-bold cursor-pointer"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      Restore
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPermDeleteIdx(bi)}
                                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FFBDAD] bg-[#FFEBE6] text-[#DE350B] text-xs font-bold cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Delete Forever
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── SAFE FALLBACK: Prevent blank white main area during live permission/project transitions ── */}
          {(() => {
            const hasRenderedMainView =
              activeView === 'home' ||
              activeView === 'projects' ||
              activeView === 'settings' ||
              (activeView === 'chats' && !isChatHidden) ||
              (activeView === 'global-tasks' &&
                (isEffectiveMasterAdmin ||
                  effectiveAccess.activitiesScope !== 'disabled' ||
                  effectiveAccess.canAccessStage('plan'))) ||
              (activeView === 'detail' && Boolean(currentProject)) ||
              (activeView === 'screenplay-list' &&
                effectiveAccess.canSubModule('write_screenplays', 'view') &&
                Boolean(currentProject)) ||
              (activeView === 'screenplay-editor' &&
                effectiveAccess.canSubModule('write_screenplays', 'view') &&
                Boolean(currentScript) &&
                Boolean(currentProjectId)) ||
              (activeView === 'module-workspace' &&
                Boolean(currentProject) &&
                canViewSubModuleByTitle(activeSubModuleTitle));

            if (hasRenderedMainView) return null;
            return (
              <div
                data-testid="workspace-permission-transition-fallback"
                className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-[var(--bg)]"
              >
                <div className="max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-xs space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center mx-auto">
                    <Shield className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-sm font-extrabold text-[var(--txt)]">
                    Updating Workspace Access
                  </h2>
                  <p className="text-xs text-[var(--txt-3)] leading-relaxed">
                    Your role or project permissions were updated. Returning you to an allowed view.
                  </p>
                  <button
                    type="button"
                    onClick={goHome}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>Go to Home Dashboard</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* ════════════ MOBILE BOTTOM NAVIGATION BAR (< 768px ONLY; Desktop Untouched) ════════════ */}
          {(() => {
            const unreadChatsTotal = isChatHidden
              ? 0
              : getVisibleChatChannelsForUser(teamChatsArchive, {
                  isMasterAdmin: isEffectiveMasterAdmin,
                  userId: profileUserInfo.userId,
                  isGuest: isCurrentGuestUser,
                  visibleProjectIds: visibleProjects.map((p) => p.id),
                  teamUsers: createdTeamUsers,
                  permissionPresets,
                }).reduce((acc, ch) => {
                  const msgs = teamChatsArchive.messagesByChannel?.[ch.id] || [];
                  return (
                    acc +
                    getUnreadChatMessageCount(
                      msgs,
                      profileUserInfo.userId,
                      currentActorLabel
                    )
                  );
                }, 0);
            const mobileBottomNav = computeMobileBottomNavState({
              activeView,
              unreadChatsCount: unreadChatsTotal,
            });
            if (!mobileBottomNav.visible) return null;

            const bottomItems = [
              {
                id: 'home' as const,
                label: 'Home',
                icon: Home,
                badge: null as string | null,
                hidden: false,
                onClick: goHome,
              },
              {
                id: 'projects' as const,
                label: 'Projects',
                icon: FolderKanban,
                badge: null as string | null,
                hidden: false,
                onClick: () => navigateTo({ view: 'projects' }),
              },
              {
                id: 'tasks' as const,
                label: 'Tasks',
                icon: CheckSquare,
                badge: null as string | null,
                hidden:
                  !isEffectiveMasterAdmin &&
                  effectiveAccess.activitiesScope === 'disabled' &&
                  !effectiveAccess.canAccessStage('plan'),
                onClick: () => navigateTo({ view: 'global-tasks' }),
              },
              {
                id: 'chats' as const,
                label: 'Chats',
                icon: MessageSquare,
                badge: mobileBottomNav.unreadChatsBadge,
                hidden: isChatHidden,
                onClick: () => {
                  setPendingChatNavTarget(null);
                  setActiveChatChannelId(null);
                  setChatHomeResetNonce((n) => n + 1);
                  navigateTo({ view: 'chats' });
                },
              },
              {
                id: 'settings' as const,
                label: 'Account',
                icon: Settings,
                badge: null as string | null,
                hidden: false,
                onClick: () => navigateTo({ view: 'settings', settingsTab: 'general' }),
              },
            ].filter((item) => !item.hidden);

            return (
              <nav
                ref={mobileBottomNavIndicator.containerRef as React.RefObject<HTMLElement>}
                data-testid="mobile-bottom-nav"
                aria-label="Mobile Primary Navigation"
                className="md:hidden relative h-14 bg-[var(--bg-sidebar)] border-t border-[var(--border-divider)] flex items-center justify-around px-1 shrink-0 z-30 select-none"
              >
                {mobileBottomNavIndicator.indicator.visible && (
                  <span
                    aria-hidden="true"
                    data-testid="mobile-bottom-nav-indicator"
                    className={`fs-tab-indicator ${
                      mobileBottomNavIndicator.hasInitialized ? 'fs-tab-indicator-animated' : ''
                    } absolute top-0 left-0 h-0.5 bg-[#2684FF] rounded-b`}
                    style={{
                      width: `${Math.max(24, mobileBottomNavIndicator.indicator.width - 24)}px`,
                      transform: `translate3d(${mobileBottomNavIndicator.indicator.x + 12}px, 0, 0)`,
                    }}
                  />
                )}
                {bottomItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = mobileBottomNav.activeTabId === item.id;
                  return (
                    <button
                      ref={mobileBottomNavIndicator.registerTab(item.id)}
                      key={item.id}
                      type="button"
                      data-testid={`mobile-bottom-nav-${item.id}`}
                      onClick={item.onClick}
                      className={`fs-nav-tap relative flex-1 h-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'text-[#2684FF]'
                          : 'text-[var(--txt-muted)] hover:text-[var(--txt-primary)]'
                      }`}
                    >
                      <div className="relative">
                        <Icon className={`w-4 h-4 transition-transform duration-150 ${isActive ? 'scale-105' : ''}`} />
                        {item.badge && (
                          <span
                            key={item.badge}
                            className="fs-badge-pop absolute -top-1.5 -right-2.5 px-1 min-w-[14px] h-[14px] rounded-full bg-[#DE350B] text-white text-[8.5px] font-extrabold flex items-center justify-center leading-none"
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-bold tracking-tight">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            );
          })()}
        </main>

        {/* ════════════ MODALS ════════════ */}

        {/* Create Project Modal (Master Account Only) */}
        {createOpen && canCreateProject && (
          <div
            className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCreateOpen(false);
            }}
          >
            <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 md:p-6 pt-2 md:pt-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
              <MobileSheetHandle className="mb-2" />
              <h3 className="font-display text-lg font-extrabold text-[var(--txt)]">
                New Project
              </h3>
              <p className="text-xs text-[var(--txt-3)] mb-5">
                Set up your project in the End to End Film Workspace and choose a system location to save all project data
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                    Project Title
                  </label>
                  <input
                    type="text"
                    value={cName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCName(val);
                      setCNameError(false);
                      if (cStorageBase) {
                        setCStorageLocation(
                          formatProjectStorageLocation(val || 'New_Project', cStorageBase)
                        );
                      }
                    }}
                    placeholder="e.g. Crimson Horizon"
                    className={`w-full bg-[var(--bg-input)] border rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none ${
                      cNameError ? 'border-[#DE350B]' : 'border-[var(--border)] focus:border-[#2684FF]'
                    }`}
                  />
                </div>

                {/* System Storage Location Selector (Required on Project Creation) */}
                <div
                  className={`p-3.5 rounded-xl border transition-colors ${
                    cLocationError
                      ? 'bg-[#FFEBE6]/40 border-[#DE350B]'
                      : 'bg-[var(--bg-input)] border-[var(--border)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0052CC]">
                        Project Storage Location (System Folder)
                      </label>
                      <p className="text-[11px] text-[var(--txt-3)]">
                        Choose a folder on your system where all data related to this project will be saved
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleChooseSystemFolderForNewProject}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-2xs cursor-pointer shrink-0"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Browse Folder…
                    </button>
                  </div>

                  {/* Quick System Location Presets */}
                  <div className="flex items-center gap-1.5 flex-wrap mb-2">
                    {[
                      { label: 'Documents', base: '~/Documents/FilmStudio' },
                      { label: 'Desktop', base: '~/Desktop/FilmStudio' },
                      { label: 'Local Drive (D:)', base: 'D:/FilmStudio/Projects' },
                      { label: 'Studio Drive', base: '/Volumes/StudioDrive/FilmStudio' },
                    ].map((preset) => {
                      const active = cStorageBase === preset.base;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setCStorageBase(preset.base);
                            setCStorageLocation(
                              formatProjectStorageLocation(
                                cName || 'New_Project',
                                preset.base
                              )
                            );
                            setCLocationError(false);
                          }}
                          className={`text-[10.5px] font-bold px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#DEEBFF] text-[#0052CC] border-[#2684FF]'
                              : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#0052CC]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 bg-[var(--bg-card)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-3 py-1.5">
                    <HardDrive className="w-4 h-4 text-[#0052CC] shrink-0" />
                    <input
                      type="text"
                      aria-label="System storage path"
                      value={cStorageLocation}
                      onChange={(e) => {
                        setCStorageLocation(e.target.value);
                        setCStorageBase('');
                        setCLocationError(false);
                      }}
                      placeholder="Click 'Browse Folder…' or select a system location above"
                      className="w-full bg-transparent border-none outline-none text-xs font-mono text-[var(--txt)]"
                    />
                  </div>

                  {cStorageLocation && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#006644] mt-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        All screenplays, breakdowns, shot lists &amp; tasks will save to{' '}
                        <span className="font-mono font-bold">{cStorageLocation}</span>
                      </span>
                    </div>
                  )}

                  {cLocationError && (
                    <div className="text-[11px] font-bold text-[#DE350B] mt-1.5">
                      Please confirm or choose a system folder location for this project.
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                      Production Type
                    </label>
                    <select
                      value={cType}
                      onChange={(e) => setCType(e.target.value)}
                      className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    >
                      <option>Feature Film</option>
                      <option>Short Film</option>
                      <option>Documentary</option>
                      <option>Commercial</option>
                      <option>Web Series</option>
                      <option>TV Show</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                      Initial Status
                    </label>
                    <select
                      value={cStatus}
                      onChange={(e) => setCStatus(e.target.value as ProjectStatus)}
                      className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    >
                      <option value="Pre-Prod">Pre-Prod (Pre-Production)</option>
                      <option value="Active">Active (Production)</option>
                      <option value="Post-Prod">Post-Prod (Post-Production)</option>
                      <option value="Wrapped">Wrapped (Completed)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)]">
                      Project Thumbnail (16:9 Widescreen)
                    </label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] border border-[#ABF5D1]">
                      Master Account Only
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-36 aspect-video rounded-lg overflow-hidden border border-[var(--border)] shrink-0 flex items-center justify-center relative"
                      style={{
                        background:
                          'linear-gradient(135deg, #091E42 0%, #172B4D 55%, #0B132B 100%)',
                      }}
                    >
                      {cThumbnailUrl ? (
                        <img
                          src={cThumbnailUrl}
                          alt="New project thumbnail preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-white/80">
                          <span className="font-display font-extrabold text-sm tracking-wider">
                            {getInitials(cName || 'New Project')}
                          </span>
                          <span className="text-[8.5px] uppercase tracking-wider text-white/50">
                            16:9 Slate
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 flex flex-col gap-1.5">
                      <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#DEEBFF] hover:bg-[#B3D4FF]/70 text-[#0052CC] border border-[#B3D4FF] text-xs font-bold cursor-pointer transition-colors">
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{cThumbnailUrl ? 'Replace Image' : 'Upload 16:9 Image'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                          aria-label="Upload project thumbnail image"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setCThumbnailError('');
                            try {
                              const dataUrl = await compressImageFileToWidescreenDataUrl(file);
                              const check = validateProjectThumbnailDataUrl(dataUrl);
                              if (!check.valid) {
                                setCThumbnailError(check.error);
                                return;
                              }
                              setCThumbnailUrl(check.normalizedUrl);
                            } catch (err: any) {
                              setCThumbnailError(
                                err?.message || 'Could not process image file.'
                              );
                            }
                          }}
                        />
                      </label>
                      {cThumbnailUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setCThumbnailUrl('');
                            setCThumbnailError('');
                          }}
                          className="text-[11px] font-semibold text-[#DE350B] hover:underline text-left cursor-pointer"
                        >
                          Remove uploaded image (use default film slate)
                        </button>
                      )}
                      <p className="text-[10.5px] text-[var(--txt-3)] leading-snug">
                        Auto-crops to 16:9 widescreen film frame for Grid, List &amp; Home views.
                      </p>
                      {cThumbnailError && (
                        <p className="text-[10.5px] font-semibold text-[#DE350B]">
                          {cThumbnailError}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Password Protection Toggle */}
                <div className="flex items-center justify-between bg-[var(--bg-input)] border border-[var(--border)] rounded-lg p-3">
                  <div>
                    <div className="text-xs font-bold text-[var(--txt)] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#0052CC]" />
                      Password Protection
                    </div>
                    <div className="text-[11px] text-[var(--txt-3)]">
                      Require a password to open this project
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    aria-label="Enable password protection"
                    checked={cPwdToggle}
                    onChange={(e) => setCPwdToggle(e.target.checked)}
                    className="w-4 h-4 accent-[#0052CC] cursor-pointer"
                  />
                </div>

                {cPwdToggle && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                      Set Password
                    </label>
                    <input
                      type="password"
                      value={cPwd}
                      onChange={(e) => setCPwd(e.target.value)}
                      placeholder="Enter project password"
                      className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateProject}
                  className="flex-1 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-sm font-bold cursor-pointer"
                >
                  Create Project
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Password Unlock Modal */}
        {unlockModal && (
          <div
            className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setUnlockModal(null);
            }}
          >
            <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 md:p-6 pt-2 md:pt-6 w-full md:max-w-sm text-center shadow-2xl">
              <MobileSheetHandle className="mb-2" />
              <div className="w-12 h-12 rounded-full bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center mx-auto mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-extrabold text-[var(--txt)]">
                Password Protected
              </h3>
              <p className="text-xs text-[var(--txt-3)] mt-1 mb-4">
                Enter the password to open &ldquo;{unlockModal.targetName}&rdquo;
              </p>
              <input
                type="password"
                aria-label="Enter password to unlock"
                value={unlockPwdInput}
                onChange={(e) => setUnlockPwdInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConfirmUnlock();
                }}
                placeholder="Enter password"
                className="w-full text-center bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                autoFocus
              />
              <div className="text-xs text-[#DE350B] min-h-[20px] mt-1.5">
                {unlockError}
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => setUnlockModal(null)}
                  className="fs-btn-pop px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmUnlock}
                  className="fs-btn-pop flex-1 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-sm font-bold cursor-pointer"
                >
                  Unlock &rarr;
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Manage / Set Project Password Modal */}
        {pwdChangeOpen && currentProject && (
          <div
            className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPwdChangeOpen(false);
            }}
          >
            <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 md:p-6 pt-2 md:pt-6 w-full md:max-w-sm shadow-2xl">
              <MobileSheetHandle className="mb-2" />
              <h3 className="font-display text-lg font-extrabold text-[var(--txt)]">
                {currentProject.locked ? 'Manage Password' : 'Set Password'}
              </h3>
              <p className="text-xs text-[var(--txt-3)] mt-1 mb-4">
                {currentProject.locked
                  ? 'Verify your current password, then set a new one or leave blank to remove protection.'
                  : 'Protect this project with a password.'}
              </p>

              {currentProject.locked && (
                <div className="mb-3">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={pwdVerifyInput}
                    onChange={(e) => setPwdVerifyInput(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                  />
                  {pwdVerifyErr && (
                    <div className="text-xs text-[#DE350B] mt-1">{pwdVerifyErr}</div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  {currentProject.locked
                    ? 'New Password (leave blank to remove)'
                    : 'Password'}
                </label>
                <input
                  type="password"
                  value={pwdNewInput}
                  onChange={(e) => setPwdNewInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmPwdChange();
                  }}
                  placeholder="Enter new password"
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
                {pwdNewErr && (
                  <div className="text-xs text-[#DE350B] mt-1">{pwdNewErr}</div>
                )}
              </div>

              <div className="flex gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setPwdChangeOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPwdChange}
                  className="flex-1 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-sm font-bold cursor-pointer"
                >
                  {currentProject.locked ? 'Update' : 'Set Password'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Project Confirmation Modal */}
        {deleteTargetProject && (
          <div
            className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDeleteTargetProject(null);
            }}
          >
            <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 md:p-6 pt-2 md:pt-6 w-full md:max-w-sm text-center shadow-2xl">
              <MobileSheetHandle className="mb-2" />
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center font-display font-bold text-lg text-white mx-auto mb-3"
                style={{ background: deleteTargetProject.color }}
              >
                {deleteTargetProject.initials || getInitials(deleteTargetProject.name)}
              </div>
              <h3 className="font-display text-lg font-extrabold text-[var(--txt)]">
                Delete &ldquo;{deleteTargetProject.name}&rdquo;?
              </h3>
              <p className="text-xs text-[var(--txt-3)] mt-1 mb-4">
                {deleteTargetProject.locked
                  ? 'This project is password protected. Enter the password to confirm deletion.'
                  : 'This project will be moved to the Bin. You can restore it within 30 days.'}
              </p>

              {deleteTargetProject.locked && (
                <div className="text-left mb-4">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                    Enter Password to Confirm
                  </label>
                  <input
                    type="password"
                    value={delPwdInput}
                    onChange={(e) => setDelPwdInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleConfirmDeleteProject();
                    }}
                    placeholder="Project password"
                    className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                  />
                  {delPwdErr && (
                    <div className="text-xs text-[#DE350B] mt-1">{delPwdErr}</div>
                  )}
                  <button
                    type="button"
                    onClick={() => downloadProjectSummary(deleteTargetProject)}
                    className="w-full mt-3 py-2 px-3 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF] text-[#0052CC] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Project Summary (Optional)
                  </button>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetProject(null)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteProject}
                  className="flex-1 py-2 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-sm font-bold cursor-pointer"
                >
                  Move to Bin
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Permanent Delete Confirmation Modal */}
        {permDeleteIdx !== null && bin[permDeleteIdx] && (
          <div
            className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPermDeleteIdx(null);
            }}
          >
            <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 md:p-6 pt-2 md:pt-6 w-full md:max-w-sm text-center shadow-2xl">
              <MobileSheetHandle className="mb-2" />
              <Trash2 className="w-10 h-10 text-[#DE350B] mx-auto mb-3" />
              <h3 className="font-display text-lg font-extrabold text-[var(--txt)]">
                Permanently Delete?
              </h3>
              <p className="text-xs text-[var(--txt-3)] mt-1 mb-5">
                &ldquo;{bin[permDeleteIdx].project.name}&rdquo; will be permanently erased. This
                cannot be undone.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPermDeleteIdx(null)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const name = bin[permDeleteIdx].project.name;
                    setBin((prev) => prev.filter((_, i) => i !== permDeleteIdx));
                    setPermDeleteIdx(null);
                    showToast(`"${name}" permanently deleted`, 'error');
                  }}
                  className="flex-1 py-2 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-sm font-bold cursor-pointer"
                >
                  Delete Forever
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Import Project Data Modal */}
        {importModalOpen && (
          <div
            className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setImportModalOpen(false);
            }}
          >
            <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 md:p-6 pt-2 md:pt-6 w-full md:max-w-md shadow-2xl">
              <MobileSheetHandle className="mb-2" />
              <h3 className="font-display text-lg font-extrabold text-[var(--txt)]">
                Import Project Data
              </h3>
              <p className="text-xs text-[var(--txt-3)] mt-1 mb-4">
                Upload a Film Studio export file (.txt or .json) to restore project metadata into the
                current project.
              </p>

              <label className="border-2 border-dashed border-[var(--border)] hover:border-[#0052CC] rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer bg-[var(--bg-input)]">
                <Upload className="w-8 h-8 text-[#0052CC]" />
                <span className="text-xs font-bold text-[var(--txt)]">
                  Click to select export file (.txt or .json)
                </span>
                <input
                  type="file"
                  accept=".txt,.json,application/json,text/plain"
                  className="hidden"
                  onChange={(e) => handleImportProjectFile(e.target.files?.[0])}
                />
              </label>

              {parsedImport && (
                <div className="mt-4 p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-xs space-y-1.5">
                  <div className="font-bold text-[#0052CC] uppercase tracking-wider text-[10px]">
                    Parsed Project Data
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--txt-3)]">Project Name</span>
                    <span className="font-bold text-[var(--txt)]">{parsedImport.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--txt-3)]">Type</span>
                    <span className="font-semibold text-[var(--txt)]">
                      {parsedImport.type}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--txt-3)]">Status</span>
                    <span className="font-semibold text-[var(--txt)]">
                      {parsedImport.status}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--txt-3)]">Scenes</span>
                    <span className="font-semibold text-[var(--txt)] tabular-nums">
                      {parsedImport.scenes}
                    </span>
                  </div>
                </div>
              )}

              {importError && (
                <div className="text-xs text-[#DE350B] mt-2">{importError}</div>
              )}

              <div className="flex gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                {parsedImport && (
                  <button
                    type="button"
                    onClick={handleApplyImport}
                    className="flex-1 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-sm font-bold cursor-pointer"
                  >
                    Apply to Current Project
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Duplicate Screenplay Modal */}
        {dupTargetScript && (
          <div
            className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDupTargetScript(null);
            }}
          >
            <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 md:p-6 pt-2 md:pt-6 w-full md:max-w-sm shadow-2xl">
              <MobileSheetHandle className="mb-2" />
              <h3 className="font-display text-lg font-extrabold text-[var(--txt)]">
                Duplicate Screenplay
              </h3>
              <p className="text-xs text-[var(--txt-3)] mt-1 mb-4">
                Creating a copy of &ldquo;{dupTargetScript.name}&rdquo;
              </p>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                New Name
              </label>
              <input
                type="text"
                value={dupNameInput}
                onChange={(e) => setDupNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConfirmDuplicateScript();
                }}
                className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                autoFocus
              />
              <div className="flex gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setDupTargetScript(null)}
                  className="fs-btn-pop px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDuplicateScript}
                  className="fs-btn-pop flex-1 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-sm font-bold cursor-pointer"
                >
                  Duplicate
                </button>
              </div>
            </div>
          </div>
        )}

        {/* New Screenplay Wizard Modal */}
        {wizardOpen && (
          <div
            className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setWizardOpen(false);
            }}
          >
            <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 md:p-6 pt-2 md:pt-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
              <MobileSheetHandle className="mb-2" />
              <h3 className="font-display text-lg font-extrabold text-[var(--txt)]">
                New Screenplay
              </h3>
              <p className="text-xs text-[var(--txt-3)] mb-5">
                Configure A4 page margins, draft color, and screenplay source
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0052CC] mb-1">
                    Screenplay Name
                  </label>
                  <input
                    type="text"
                    value={wizName}
                    onChange={(e) => setWizName(e.target.value)}
                    placeholder="e.g. Episode 01 — Pilot"
                    className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    autoFocus
                  />
                </div>

                {/* Draft Color & Version Popover Trigger (Stays Closed Until Clicked; Auto-Closes When Color & Version Chosen) */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0052CC] mb-1.5">
                    Draft Color &amp; Version
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setWizDraftOpen((prev) => {
                        const next = !prev;
                        if (next) {
                          setWizPickedColor(false);
                          setWizPickedVer(false);
                        }
                        return next;
                      })
                    }
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#2684FF] cursor-pointer transition-colors"
                  >
                    <span className="text-xs font-semibold text-[var(--txt-2)]">
                      Click to choose draft color &amp; version
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className="text-xs font-extrabold px-2.5 py-1 rounded-lg border tabular-nums"
                        style={{
                          background: (SP_VERSIONS[wizVersionIdx] || SP_VERSIONS[0]).color,
                          color: (SP_VERSIONS[wizVersionIdx] || SP_VERSIONS[0]).cardText,
                          borderColor: (SP_VERSIONS[wizVersionIdx] || SP_VERSIONS[0]).borderColor,
                        }}
                      >
                        Version {wizVersionNumber}
                      </span>
                      <ChevronDown className="w-4 h-4 text-[var(--txt-3)]" />
                    </div>
                  </button>

                  {wizDraftOpen && (
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[#2684FF] shadow-lg">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0052CC] mb-2">
                          Draft Color
                        </label>
                        <div className="flex items-center gap-2 flex-wrap">
                          {SP_VERSIONS.map((v, i) => (
                            <button
                              key={v.code}
                              type="button"
                              aria-label={`Select draft color ${i + 1}`}
                              onClick={() => {
                                setWizVersionIdx(i);
                                setWizPickedColor(true);
                                if (wizPickedVer) {
                                  setWizDraftOpen(false);
                                }
                              }}
                              className={`w-7 h-7 rounded-md border transition-transform cursor-pointer flex items-center justify-center ${
                                wizVersionIdx === i
                                  ? 'ring-2 ring-offset-1 ring-[#0052CC] scale-110'
                                  : 'hover:scale-105'
                              }`}
                              style={{
                                background: v.color,
                                borderColor: v.borderColor,
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="sm:border-l sm:border-[var(--border)] sm:pl-3.5 flex flex-col justify-between">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0052CC] mb-2">
                            Version
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Decrease wizard version"
                              onClick={() => {
                                setWizVersionNumber((n) => Math.max(1, n - 1));
                                setWizPickedVer(true);
                                if (wizPickedColor) {
                                  setWizDraftOpen(false);
                                }
                              }}
                              disabled={wizVersionNumber <= 1}
                              className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt)] hover:border-[#0052CC] disabled:opacity-35 font-bold cursor-pointer"
                            >
                              &minus;
                            </button>
                            <span className="font-display font-extrabold text-sm text-[var(--txt)] min-w-[28px] text-center tabular-nums">
                              {wizVersionNumber}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase wizard version"
                              onClick={() => {
                                setWizVersionNumber((n) => n + 1);
                                setWizPickedVer(true);
                                if (wizPickedColor) {
                                  setWizDraftOpen(false);
                                }
                              }}
                              className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt)] hover:border-[#0052CC] font-bold cursor-pointer"
                            >
                              +
                            </button>

                            <button
                              type="button"
                              onClick={() => setWizDraftOpen(false)}
                              className="ml-auto px-2.5 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Done
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0052CC] mb-1.5">
                    Page Margins (A4)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        {
                          id: 'normal',
                          title: 'Normal',
                          desc: 'Top/Bottom: 2.54 cm · Left/Right: 2.54 cm',
                        },
                        {
                          id: 'narrow',
                          title: 'Narrow',
                          desc: 'Top/Bottom: 1.27 cm · Left/Right: 1.27 cm',
                        },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setWizMargin(m.id)}
                        className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          wizMargin === m.id
                            ? 'border-[#0052CC] bg-[#DEEBFF]/40'
                            : 'border-[var(--border)] bg-[var(--bg-input)]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[var(--txt)]">
                          {m.title}
                        </div>
                        <div className="text-[11px] text-[var(--txt-3)] mt-0.5">
                          {m.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Password Protect */}
                <div className="p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-[var(--txt)]">
                        Password Protect
                      </div>
                      <div className="text-[11px] text-[var(--txt-3)]">
                        Lock this screenplay with a password (min 8 characters)
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      aria-label="Password protect screenplay"
                      checked={wizPwdEnabled}
                      onChange={(e) => setWizPwdEnabled(e.target.checked)}
                      className="w-4 h-4 accent-[#0052CC] cursor-pointer"
                    />
                  </div>
                  {wizPwdEnabled && (
                    <div className="mt-2.5">
                      <input
                        type="password"
                        value={wizPwd}
                        onChange={(e) => setWizPwd(e.target.value)}
                        placeholder="Enter password (minimum 8 characters)"
                        className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                      />
                      {wizValidation.pwdError && (
                        <div className="text-xs text-[#DE350B] mt-1">
                          {wizValidation.pwdError}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Start From */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0052CC] mb-1.5">
                    Start From
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setWizStartFrom('plain')}
                      className={`p-3 rounded-xl border-2 text-center cursor-pointer ${
                        wizStartFrom === 'plain'
                          ? 'border-[#0052CC] bg-[#DEEBFF]/40'
                          : 'border-[var(--border)] bg-[var(--bg-input)]'
                      }`}
                    >
                      <FileText className="w-5 h-5 text-[#0052CC] mx-auto mb-1" />
                      <div className="text-xs font-bold text-[var(--txt)]">
                        Plain Screenplay
                      </div>
                      <div className="text-[11px] text-[var(--txt-3)]">
                        Blank A4 with starter lines
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWizStartFrom('import')}
                      className={`p-3 rounded-xl border-2 text-center cursor-pointer ${
                        wizStartFrom === 'import'
                          ? 'border-[#0052CC] bg-[#DEEBFF]/40'
                          : 'border-[var(--border)] bg-[var(--bg-input)]'
                      }`}
                    >
                      <Upload className="w-5 h-5 text-[#0052CC] mx-auto mb-1" />
                      <div className="text-xs font-bold text-[var(--txt)]">
                        Import Existing
                      </div>
                      <div className="text-[11px] text-[var(--txt-3)]">
                        Load .txt, .json, or .fountain
                      </div>
                    </button>
                  </div>

                  {wizStartFrom === 'import' && (
                    <label
                      data-testid="wiz-import-screenplay-dropzone"
                      className="mt-3 border-2 border-dashed border-[#2684FF] rounded-xl p-4 flex items-center justify-center gap-2 cursor-pointer bg-[var(--bg-input)] text-xs font-semibold text-[#0052CC]"
                    >
                      <Upload className="w-4 h-4" />
                      <span>
                        {wizImportedLines
                          ? `Imported ${wizImportedLines.length} lines from "${wizImportedFileName}"`
                          : 'Click to choose a file (.txt / .json / .fountain / .fdx)'}
                      </span>
                      <input
                        data-testid="wiz-import-screenplay-input"
                        type="file"
                        accept=".txt,.json,.fountain,.fdx,application/json,text/plain"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setWizImportedFileName(f.name);
                          const r = new FileReader();
                          r.onload = (ev) => {
                            const imported = parseScreenplayImport(
                              String(ev.target?.result || ''),
                              f.name
                            );
                            setWizImportedLines(imported.lines);
                            if (!wizName.trim()) {
                              const cleanFallbackName = f.name
                                .replace(/\.(txt|json|fountain|fdx)$/i, '')
                                .replace(/[_-]+/g, ' ')
                                .trim();
                              setWizName(imported.title || cleanFallbackName || 'Imported Screenplay');
                            }
                            if (typeof imported.versionIdx === 'number') {
                              setWizVersionIdx(imported.versionIdx);
                            }
                            if (typeof imported.versionNumber === 'number') {
                              setWizVersionNumber(imported.versionNumber);
                            }
                            if (imported.margin === 'narrow' || imported.margin === 'normal') {
                              setWizMargin(imported.margin);
                            }
                          };
                          r.readAsText(f);
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="flex gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setWizardOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!wizValidation.valid}
                  onClick={handleCreateFromWizard}
                  className="flex-1 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-45 text-white text-sm font-bold cursor-pointer"
                >
                  Create Screenplay
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Master-Only 16:9 Project Thumbnail Upload Modal */}
        {thumbnailModalProject && canUploadThumbnail && (
          <div
            onClick={() => setThumbnailModalProject(null)}
            className="fs-anim-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label={`Project Thumbnail for ${thumbnailModalProject.name}`}
              className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl w-full md:max-w-md p-5 md:p-6 pt-2 md:pt-6 shadow-2xl"
            >
              <MobileSheetHandle className="mb-2" />
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-base text-[var(--txt)]">
                      Project Thumbnail (16:9)
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] border border-[#ABF5D1]">
                      Master Only
                    </span>
                  </div>
                  <p className="text-xs text-[var(--txt-3)] mt-0.5">
                    {thumbnailModalProject.name} &middot; 16:9 Widescreen Film Frame Header
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close thumbnail modal"
                  onClick={() => setThumbnailModalProject(null)}
                  className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 16:9 Widescreen Live Preview */}
              <div
                className="w-full aspect-video rounded-xl overflow-hidden border border-[var(--border)] flex items-center justify-center relative mb-4"
                style={{
                  background:
                    'linear-gradient(135deg, #091E42 0%, #172B4D 55%, #0B132B 100%)',
                }}
              >
                {thumbnailPreviewUrl ? (
                  <img
                    src={thumbnailPreviewUrl}
                    alt={`${thumbnailModalProject.name} 16:9 preview`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-white/85">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 border border-white/15">
                      <Film className="w-4 h-4 text-[#4C9AFF]" />
                      <span className="font-display font-extrabold text-xl tracking-wider">
                        {thumbnailModalProject.initials ||
                          getInitials(thumbnailModalProject.name)}
                      </span>
                    </div>
                    <span className="text-[10px] uppercase tracking-widest text-white/55 mt-1.5">
                      Default 16:9 Film Slate
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 mb-3">
                <label className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#DEEBFF] hover:bg-[#B3D4FF]/75 text-[#0052CC] border border-[#B3D4FF] text-xs font-bold cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {isProcessingThumbnail
                      ? 'Processing Image…'
                      : thumbnailPreviewUrl
                      ? 'Choose Another Image'
                      : 'Upload 16:9 Thumbnail Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    aria-label="Choose project thumbnail file"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setThumbnailError('');
                      setIsProcessingThumbnail(true);
                      try {
                        const dataUrl = await compressImageFileToWidescreenDataUrl(file);
                        const check = validateProjectThumbnailDataUrl(dataUrl);
                        if (!check.valid) {
                          setThumbnailError(check.error);
                        } else {
                          setThumbnailPreviewUrl(check.normalizedUrl);
                        }
                      } catch (err: any) {
                        setThumbnailError(
                          err?.message || 'Could not process selected image.'
                        );
                      } finally {
                        setIsProcessingThumbnail(false);
                      }
                    }}
                  />
                </label>

                {thumbnailPreviewUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnailPreviewUrl('');
                      setThumbnailError('');
                    }}
                    className="px-3 py-2.5 rounded-lg border border-[#FFBDAD] bg-[#FFEBE6] text-[#DE350B] text-xs font-bold hover:bg-[#FFBDAD]/50 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              {thumbnailError && (
                <div className="mb-3 p-2.5 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-semibold text-[#DE350B]">
                  {thumbnailError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setThumbnailModalProject(null)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isProcessingThumbnail}
                  onClick={handleSaveProjectThumbnailModal}
                  className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  Save Thumbnail
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Team User Management, Login & Google Drive Sync Modal */}
        <GoogleDriveSyncModal
          open={driveModalOpen}
          onClose={() => setDriveModalOpen(false)}
          initialTab={driveModalTab}
          initialTeamMode={driveModalTeamMode}
          prefillLoginUserId={prefillLoginUserId}
          studioName={studioName}
          projects={projects}
          accessKeys={accessKeys}
          user={driveUser}
          needsAuth={needsDriveAuth}
          isCloudSyncLive={isCloudSyncLive}
          isLoggingIn={isDriveLoggingIn}
          isSyncing={isDriveSyncing}
          lastSyncedAt={lastDriveSyncTime}
          cloudFileInfo={cloudFileInfo}
          cloudPreviewPayload={cloudPreviewPayload}
          cloudCheckError={cloudCheckError}
          cloudRecoveredFromProjectFolders={cloudRecoveredFromProjectFolders}
          localProjectsCount={projects.length}
          localScreenplaysCount={Object.values(screenplaysByProject).reduce(
            (acc, list) => acc + list.length,
            0
          )}
          teamMemberRecord={teamMemberRecord}
          sharedWorkspaceDoc={sharedWorkspaceDoc}
          isTeamBusy={isTeamBusy}
          createdTeamUsers={createdTeamUsers}
          activeTeamSession={activeTeamSession}
          teamGroups={teamGroups}
          permissionPresets={permissionPresets}
          onSaveTeamGroup={handleSaveTeamGroup}
          onDeleteTeamGroup={handleDeleteTeamGroup}
          onSavePermissionPreset={handleSavePermissionPreset}
          onDeletePermissionPreset={handleDeletePermissionPreset}
          onSaveChangesAndRefresh={handleSaveChangesAndRefresh}
          onCreateOrRotateAccessKey={handleCreateOrRotateAccessKey}
          onToggleKeyProjectLink={handleToggleKeyProjectLink}
          onToggleAccessKeyActive={handleToggleAccessKeyActive}
          onDeleteAccessKey={handleDeleteAccessKey}
          onRefreshAccessKeys={syncAccessKeysFromServer}
          onCreateTeamUserAccount={handleCreateTeamUserAccount}
          onUpdateTeamUserPermission={handleUpdateTeamUserPermission}
          onUpdateTeamUserAccessKey={handleUpdateTeamUserAccessKey}
          onToggleTeamUserStatus={handleToggleTeamUserStatus}
          onResetTeamUserPassword={handleResetTeamUserPassword}
          onDeleteTeamUserAccount={handleDeleteTeamUserAccount}
          onLoginWithTeamCredentials={handleLoginWithTeamCredentials}
          onCompleteFirstLoginPasswordChange={handleCompleteFirstLoginPasswordChange}
          onLogoutTeamSession={handleLogoutTeamSession}
          onRevokeTeamMember={handleRevokeTeamMember}
          onGoogleLogin={handleGoogleLogin}
          onGoogleLogout={handleGoogleLogout}
          onCheckCloudBackup={() => handleCheckCloudBackup()}
          onConfirmSyncToDrive={handleConfirmSyncToDrive}
          onConfirmRestoreFromDrive={handleConfirmRestoreFromDrive}
          onDownloadLocalFullBackup={handleDownloadLocalFullBackup}
          onRestoreFromLocalFile={handleRestoreFromLocalFile}
          teamChatsArchive={teamChatsArchive}
          onUpdateTeamChatsArchive={handleUpdateTeamChatsArchive}
          mediaAutoBackupState={mediaAutoBackupState}
          totalPendingMediaAllProjects={totalPendingMediaAllProjects}
          pendingDriveTrashCount={pendingDriveTrashIds.length}
          onToggleMediaAutoBackup={handleToggleMediaAutoBackup}
          onRunMediaAutoBackupNow={() =>
            runMediaLibraryAutoPushAllProjects({ manual: true })
          }
          onBackupChatsToGoogleDrive={handleBackupChatsToGoogleDrive}
          onRestoreChatsFromGoogleDrive={handleRestoreChatsFromGoogleDrive}
          onRestoreChatsFromPreCleanupSnapshot={handleRestoreChatsFromPreCleanupSnapshot}
          auditLogs={auditLogs}
          onClearAuditLogs={handleClearAuditLogs}
          cleanupSummaryData={cleanupSummaryData}
          onExecuteFullCleanup={handleExecuteFullCleanup}
        />

        {/* Floating Microsoft Teams-Style Live Chat & Emoji Reaction Toast Notification Banners */}
        {!showLoginScreen && !showSplash && !isChatHidden && chatToasts.length > 0 && (
          <div
            data-testid="live-chat-toast-container"
            className="fixed top-3 right-3 md:top-auto md:bottom-5 md:right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-1.5rem)] sm:w-full pointer-events-none"
          >
            {chatToasts.map((toast) => (
              <div
                key={toast.id}
                role="button"
                tabIndex={0}
                data-testid={`chat-toast-${toast.messageId}`}
                onClick={() => {
                  handleOpenChatFromNotification(toast.channelId, toast.messageId);
                  setChatToasts((prev) => prev.filter((t) => t.id !== toast.id));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenChatFromNotification(toast.channelId, toast.messageId);
                    setChatToasts((prev) => prev.filter((t) => t.id !== toast.id));
                  }
                }}
                className={`pointer-events-auto w-full rounded-xl border shadow-2xl p-3.5 flex flex-col gap-2 transition-all transform animate-in slide-in-from-bottom-3 fade-in duration-200 cursor-pointer ${
                  darkMode
                    ? 'bg-[#161B22] text-[#F0F6FC] border-[#1F6FEB] hover:border-[#58A6FF]'
                    : 'bg-white text-[#172B4D] border-[#B3D4FF] hover:border-[#0052CC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative shrink-0">
                      <div className="w-7 h-7 rounded-full bg-[#0052CC] text-white text-[11px] font-extrabold flex items-center justify-center">
                        {toast.reactionEmoji
                          ? toast.reactionEmoji
                          : toast.senderName.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="w-2 h-2 rounded-full bg-[#00875A] ring-1 ring-white absolute -bottom-0.5 -right-0.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[12px] font-bold truncate ${
                            darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                          }`}
                        >
                          {toast.senderName}
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9.5px] font-semibold ${
                            darkMode
                              ? 'bg-[#21262D] text-[#8B949E]'
                              : 'bg-[#EBECF0] text-[#5E6C84]'
                          }`}
                        >
                          {toast.senderRole}
                        </span>
                      </div>
                      <span
                        className={`text-[10.5px] font-bold ${
                          darkMode ? 'text-[#58A6FF]' : 'text-[#0052CC]'
                        }`}
                      >
                        {toast.channelType === 'dm'
                          ? `Direct Message · ${toast.channelName}`
                          : toast.channelName}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`btn-dismiss-toast-${toast.messageId}`}
                    aria-label="Dismiss notification"
                    onClick={(e) => {
                      e.stopPropagation();
                      setChatToasts((prev) => prev.filter((t) => t.id !== toast.id));
                    }}
                    className={`p-1 rounded-md cursor-pointer ${
                      darkMode
                        ? 'text-[#8B949E] hover:text-[#F0F6FC] hover:bg-[#21262D]'
                        : 'text-[#6B778C] hover:text-[#172B4D] hover:bg-[#F4F5F7]'
                    }`}
                  >
                    <X size={14} />
                  </button>
                </div>

                {toast.reactionEmoji ? (
                  <div
                    data-testid={`chat-toast-reaction-badge-${toast.messageId}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E3FCEF] border border-[#ABF5D1] text-[#006644] text-[10px] font-bold w-fit"
                  >
                    <span>
                      {toast.reactionEmoji} Emoji Reaction ({toast.reactionLabel || 'Reaction'})
                    </span>
                  </div>
                ) : (
                  toast.isMention && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF0B3] border border-[#FFE380] text-[#172B4D] text-[10px] font-bold w-fit">
                      <span>📢 @Mentioned you</span>
                    </div>
                  )
                )}

                <p
                  className={`text-[11.5px] leading-relaxed line-clamp-2 ${
                    darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
                  }`}
                >
                  {toast.textSnippet}
                </p>

                <div
                  className={`flex items-center justify-between gap-2 pt-1 border-t ${
                    darkMode ? 'border-[#30363D]' : 'border-[#F4F5F7]'
                  }`}
                >
                  <span
                    className={`text-[10px] ${
                      darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
                    }`}
                  >
                    Click anywhere to open
                  </span>
                  <button
                    type="button"
                    data-testid={`btn-open-chat-toast-${toast.messageId}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenChatFromNotification(toast.channelId, toast.messageId);
                      setChatToasts((prev) => prev.filter((t) => t.id !== toast.id));
                    }}
                    className="px-2.5 py-1 rounded-md bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                  >
                    <MessageSquare size={12} />
                    <span>Open in Chat</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Unified Share to Team Chat Recipient Picker (Channels & People DMs) */}
        <ShareToChatModal
          open={Boolean(shareToChatDraft)}
          onClose={() => setShareToChatDraft(null)}
          title={shareToChatDraft?.title || ''}
          summaryText={shareToChatDraft?.summaryText || ''}
          projectId={shareToChatDraft?.projectId}
          projectName={shareToChatDraft?.projectName}
          channels={shareableChatChannels}
          people={shareableChatPeople}
          allowDirectMessages={effectiveAccess.allowChatDms}
          onConfirmSend={handleConfirmShareToChat}
        />

        {/* Workspace-Wide Ctrl+K / Cmd+K Quick Jump Command Palette */}
        <GlobalCommandPalette
          open={showGlobalCommandPalette}
          onClose={() => setShowGlobalCommandPalette(false)}
          items={globalCommandPaletteItems}
          onSelectItem={handleSelectCommandPaletteItem}
          darkMode={darkMode}
        />
      </div>
      )}

      {/* Toast Notification (mounted outside workspace shell so sign-out & login toasts remain visible) */}
      {toast && (
        <div className="fs-toast-pop fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-[#172B4D] text-white px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 text-xs font-semibold">
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background:
                toast.type === 'success'
                  ? '#36B37E'
                  : toast.type === 'error'
                  ? '#FF5630'
                  : '#2684FF',
            }}
          />
          <span>{toast.msg}</span>
        </div>
      )}
    </>
  );
}
