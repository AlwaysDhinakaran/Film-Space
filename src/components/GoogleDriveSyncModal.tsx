import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MobileSheetHandle, SkeletonListRows } from './MotionPrimitives';
import {
  Cloud,
  CheckCircle2,
  RefreshCw,
  UploadCloud,
  DownloadCloud,
  LogOut,
  AlertTriangle,
  HardDrive,
  X,
  FileText,
  KeyRound,
  Users,
  Copy,
  Check,
  UserPlus,
  Trash2,
  Sparkles,
  Mail,
  Send,
  Link2,
  ExternalLink,
  RotateCcw,
  Ban,
  FolderKanban,
  Plus,
  Shield,
  Layers,
  Edit3,
  Eye,
  EyeOff,
  AlertCircle,
  Activity,
  Calendar,
  ShieldAlert,
  MessageSquare,
  Clock,
  Download,
  Upload,
  Folder,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  DriveWorkspaceFileInfo,
  WorkspaceBackupPayload,
} from '../services/googleDriveSync';
import {
  DRIVE_CHATS_BACKUP_FILENAME,
  DRIVE_CHATS_READABLE_FILENAME,
  DRIVE_ROOT_FOLDER_NAME,
  DRIVE_WORKSPACE_BACKUP_FILENAME,
  PROJECT_SUBFOLDERS,
  WORKSPACE_BACKUP_FOLDERS,
} from '../utils/backupStructure';
import type {
  SharedWorkspaceDocument,
  TeamMemberRecord,
} from '../services/teamWorkspaceSync';
import {
  DEFAULT_MEDIA_AUTO_BACKUP_STATE,
  evaluate12HourMediaAutoBackupSchedule,
  formatMediaAutoBackupActivitySummary,
  type MediaAutoBackupState,
} from '../utils/mediaExplorerLogic';
import {
  FILM_TEAM_ROLES,
  MAX_TEAM_MEMBERS,
  generateTeamAccessKey,
  generateNextTeamUserId,
  generateGuestUserId,
  isValidGuestUserId,
  isGuestAccountOrSession,
  isGuestUserExpired,
  getUserTypeLabelAndColors,
  generateTemporaryPassword,
  isMasterAdminEmail,
  MASTER_ADMIN_EMAIL,
  PUBLIC_SHARED_APP_URL,
  TEAM_PERMISSION_SPECS,
  DEFAULT_TEAM_GROUPS,
  DEFAULT_PERMISSION_PRESETS,
  PRODUCTION_STAGE_MODULES,
  getCapabilitiesForBaseLevel,
  getDefaultStageAccessForBaseLevel,
  getDefaultShootSubTabAccess,
  buildSubModuleMatrixFromLegacyPreset,
  countEnabledSubModules,
  createEmptySubModuleMatrix,
  deriveLegacyFieldsFromSubModuleMatrix,
  sanitizeSubModuleMatrix,
  SUB_MODULE_STAGE_CONFIG,
  resolveEffectiveUserAccess,
  validateTeamGroupInput,
  validatePermissionPresetInput,
  buildTeamUserLoginLink,
  hashTeamPassword,
  buildTeamUserEmailDraft,
  ensureAccessKeyOptionsForUser,
  evaluate24HourChatDriveBackupSchedule,
  trimChatArchiveForCloudRelay,
  restoreTeamChatArchive,
  extractTeamChatsArchiveFromBackupJson,
  countArchiveChatMessages,
  shouldBlockEmptyDriveChatBackup,
  packageTeamChatBackupArchive,
  summarizeTeamChatArchiveContents,
  DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL,
  formatChatChannelDisplayName,
  getVisibleChatChannelsForUser,
  computeCleanupTargetImpactSummary,
  buildInitialCleanupSteps,
  computeCleanupProgressPercent,
  type Project,
  type ScreenplayDoc,
  type StudioTask,
  type ModuleRecord,
  type ActivityRecorderItem,
  type DeletedProject,
  type MasterAccessKeyRecord,
  type TeamPermissionLevel,
  type UserAccountType,
  type TeamUserAccount,
  type ActiveTeamUserSession,
  type TeamGroupRecord,
  type CustomPermissionPreset,
  type PermissionCapabilityFlags,
  type ProductionStageModuleId,
  type StageAccessLevel,
  type ShootSubTabAccessMap,
  type ChatAccessLevel,
  type ActivitiesAccessScope,
  type AuditLogEntry,
  type TeamChatBackupArchive,
  type ChatCleanupMode,
  type FullCleanupTarget,
  type FullCleanupStepStatus,
  type FullCleanupStepItem,
  type SubModulePermissionMatrix,
} from '../utils/studioLogic';
import {
  getLocalVaultSummary,
  type MediaVaultSummaryStats,
} from '../services/mediaLocalVault';
import { CustomRoleMatrixModal } from './CustomRoleMatrixModal';
import { BackupRestoreProgressCard } from './BackupRestoreProgressCard';
import {
  runAnimatedBackupRestoreFlow,
  type BackupRestoreProgressState,
} from '../utils/backupProgressLogic';

export type AdminDashboardTab = 'users' | 'drive' | 'keys' | 'chats';
export type AccessManagementSubTopic =
  | 'users'
  | 'groups'
  | 'permissions'
  | 'audit'
  | 'cleanup';

interface GoogleDriveSyncModalProps {
  open: boolean;
  inline?: boolean;
  onClose: () => void;
  initialTab?: 'team' | 'drive' | AdminDashboardTab;
  initialTeamMode?: 'admin' | 'login';
  prefillLoginUserId?: string;
  studioName: string;
  projects: Project[];
  accessKeys: MasterAccessKeyRecord[];
  teamGroups?: TeamGroupRecord[];
  permissionPresets?: CustomPermissionPreset[];
  user: User | null;
  needsAuth: boolean;
  isCloudSyncLive?: boolean;
  isLoggingIn: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  cloudFileInfo: DriveWorkspaceFileInfo | null;
  cloudPreviewPayload: WorkspaceBackupPayload | null;
  cloudCheckError?: string | null;
  cloudRecoveredFromProjectFolders?: boolean;
  localProjectsCount: number;
  localScreenplaysCount: number;
  // Team Collaboration & User Credential props
  teamMemberRecord: TeamMemberRecord | null;
  sharedWorkspaceDoc: SharedWorkspaceDocument | null;
  isTeamBusy: boolean;
  createdTeamUsers: TeamUserAccount[];
  activeTeamSession: ActiveTeamUserSession | null;
  onCreateOrRotateAccessKey: (
    customKey: string,
    label?: string,
    projectIds?: string[]
  ) => Promise<void>;
  onToggleKeyProjectLink?: (keyCode: string, projectId: string) => void;
  onToggleAccessKeyActive?: (keyCode: string) => void;
  onDeleteAccessKey?: (keyCode: string) => void;
  onRefreshAccessKeys?: () => void;
  onCreateTeamUserAccount: (input: {
    userId: string;
    displayName: string;
    email: string;
    role: string;
    permission: TeamPermissionLevel;
    accountType?: UserAccountType;
    expiresAtIso?: string;
    groupId?: string;
    groupName?: string;
    permissionPresetId?: string;
    permissionPresetName?: string;
    password: string;
    accessKey: string;
    allowedProjectIds?: string[];
    mustChangePassword: boolean;
  }) => Promise<{
    user: TeamUserAccount;
    loginLink: string;
    emailDraft: {
      subject: string;
      body: string;
      gmailComposeUrl: string;
      mailtoUrl: string;
    };
  } | null>;
  onUpdateTeamUserPermission: (
    userId: string,
    permission: TeamPermissionLevel,
    presetOverride?: { id: string; name: string }
  ) => void;
  onUpdateTeamUserAccessKey?: (userId: string, accessKey: string) => void;
  onToggleTeamUserStatus: (userId: string) => void;
  onResetTeamUserPassword: (userId: string) => TeamUserAccount | null;
  onDeleteTeamUserAccount: (userId: string) => void;
  onSaveTeamGroup?: (group: TeamGroupRecord) => void;
  onDeleteTeamGroup?: (groupId: string) => void;
  onSavePermissionPreset?: (preset: CustomPermissionPreset) => void;
  onDeletePermissionPreset?: (presetId: string) => void;
  onSaveChangesAndRefresh?: () => void;
  auditLogs?: AuditLogEntry[];
  onClearAuditLogs?: () => void;
  onLoginWithTeamCredentials: (input: {
    userId: string;
    password: string;
    accessKey: string;
  }) =>
    | { valid: boolean; error: string; session?: ActiveTeamUserSession }
    | Promise<{ valid: boolean; error: string; session?: ActiveTeamUserSession }>;
  onCompleteFirstLoginPasswordChange: (newPassword: string | null) => void;
  onLogoutTeamSession: () => void;
  onRevokeTeamMember: (memberUid: string) => Promise<void>;
  // Google Drive props
  onGoogleLogin: () => Promise<void | boolean | { valid: boolean; error?: string }>;
  onGoogleLogout: () => Promise<void>;
  onCheckCloudBackup: () => Promise<void>;
  onConfirmSyncToDrive: () => Promise<void | { ok: boolean; message: string }>;
  onConfirmRestoreFromDrive: () => Promise<void | { ok: boolean; message: string }>;
  onDownloadLocalFullBackup: () => void | { ok: boolean; message: string };
  onRestoreFromLocalFile: (
    file: File
  ) => void | Promise<void | { ok: boolean; message: string }>;
  // Team Chats Configuration & 24h Google Drive Sync props
  teamChatsArchive?: TeamChatBackupArchive;
  onUpdateTeamChatsArchive?: (
    updater: (prev: TeamChatBackupArchive) => TeamChatBackupArchive,
    actionSummary?: string,
    options?: { restoreMode?: boolean }
  ) => void;
  onBackupChatsToGoogleDrive?: () => Promise<
    void | { ok: boolean; message: string; channelCount?: number; messageCount?: number; syncedAt?: string }
  >;
  onRestoreChatsFromGoogleDrive?: () => Promise<
    void | { ok: boolean; message: string; channelCount?: number; messageCount?: number }
  >;
  onRestoreChatsFromPreCleanupSnapshot?: () => Promise<
    void | { ok: boolean; message: string; channelCount?: number; messageCount?: number }
  >;
  // Media Library 12-hour Automatic Google Drive Backup props
  mediaAutoBackupState?: MediaAutoBackupState;
  totalPendingMediaAllProjects?: number;
  pendingDriveTrashCount?: number;
  onToggleMediaAutoBackup?: (enabled: boolean) => void;
  onRunMediaAutoBackupNow?: () => Promise<void | { ok: boolean; message: string }>;
  // System Full Cleanup props
  cleanupSummaryData?: {
    projects: Project[];
    screenplaysByProject: Record<string, ScreenplayDoc[]>;
    tasks: StudioTask[];
    moduleRecords: ModuleRecord[];
    activityRecorders: ActivityRecorderItem[];
    teamChatsArchive: TeamChatBackupArchive;
    bin: DeletedProject[];
    auditLogsCount?: number;
  };
  onExecuteFullCleanup?: (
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
  ) => Promise<void>;
}

export const GoogleDriveSyncModal: React.FC<GoogleDriveSyncModalProps> = ({
  open,
  inline = false,
  onClose,
  initialTab = 'users',
  studioName,
  projects,
  accessKeys,
  teamGroups: propGroups,
  permissionPresets: propPresets,
  user,
  needsAuth,
  isCloudSyncLive = false,
  isLoggingIn,
  isSyncing,
  lastSyncedAt,
  cloudFileInfo,
  cloudPreviewPayload,
  cloudCheckError,
  cloudRecoveredFromProjectFolders,
  localProjectsCount,
  localScreenplaysCount,
  teamMemberRecord,
  sharedWorkspaceDoc,
  isTeamBusy,
  createdTeamUsers,
  activeTeamSession,
  onCreateOrRotateAccessKey,
  onToggleKeyProjectLink,
  onToggleAccessKeyActive,
  onDeleteAccessKey,
  onRefreshAccessKeys,
  onCreateTeamUserAccount,
  onUpdateTeamUserPermission,
  onUpdateTeamUserAccessKey,
  onToggleTeamUserStatus,
  onResetTeamUserPassword,
  onDeleteTeamUserAccount,
  onSaveTeamGroup,
  onDeleteTeamGroup,
  onSavePermissionPreset,
  onDeletePermissionPreset,
  onSaveChangesAndRefresh,
  auditLogs = [],
  onClearAuditLogs,
  onCompleteFirstLoginPasswordChange,
  onLogoutTeamSession,
  onRevokeTeamMember,
  onGoogleLogin,
  onGoogleLogout,
  onCheckCloudBackup,
  onConfirmSyncToDrive,
  onConfirmRestoreFromDrive,
  onDownloadLocalFullBackup,
  onRestoreFromLocalFile,
  teamChatsArchive,
  onUpdateTeamChatsArchive,
  onBackupChatsToGoogleDrive,
  onRestoreChatsFromGoogleDrive,
  onRestoreChatsFromPreCleanupSnapshot,
  mediaAutoBackupState = DEFAULT_MEDIA_AUTO_BACKUP_STATE,
  totalPendingMediaAllProjects = 0,
  pendingDriveTrashCount = 0,
  onToggleMediaAutoBackup,
  onRunMediaAutoBackupNow,
  cleanupSummaryData,
  onExecuteFullCleanup,
}) => {
  const resolveTab = (
    tab: 'team' | 'drive' | AdminDashboardTab
  ): AdminDashboardTab => {
    if (tab === 'team') return 'users';
    return tab;
  };

  const [activeTab, setActiveTab] = useState<AdminDashboardTab>(() =>
    resolveTab(initialTab)
  );
  // Left sub-navigation inside User Account & Access Management: Users | Groups | Permissions | Audit | Cleanup
  const [subTopic, setSubTopic] = useState<AccessManagementSubTopic>('users');

  // Mobile (< 768px) Option A Native Settings Hub -> Full-Width Drill-Down Stage
  type MobileAdminSection =
    | 'hub'
    | 'users'
    | 'groups'
    | 'permissions'
    | 'keys'
    | 'drive'
    | 'chats'
    | 'audit'
    | 'cleanup';
  const [mobileAdminSection, setMobileAdminSection] = useState<MobileAdminSection>(() => {
    if (!inline) {
      const resolved = resolveTab(initialTab);
      if (resolved === 'drive') return 'drive';
      if (resolved === 'keys') return 'keys';
      if (resolved === 'chats') return 'chats';
      return 'users';
    }
    return initialTab === 'drive' ? 'drive' : 'hub';
  });
  const [mobileAdminReturnedToHub, setMobileAdminReturnedToHub] = useState(false);
  const [expandedMobileRoleIds, setExpandedMobileRoleIds] = useState<Record<string, boolean>>({});
  const toggleMobileRoleExpanded = (roleId: string) => {
    setExpandedMobileRoleIds((prev) => ({ ...prev, [roleId]: !prev[roleId] }));
  };

  const openMobileAdminSection = (section: Exclude<MobileAdminSection, 'hub'>) => {
    setMobileAdminReturnedToHub(false);
    setMobileAdminSection(section);
    if (
      section === 'users' ||
      section === 'groups' ||
      section === 'permissions' ||
      section === 'audit' ||
      section === 'cleanup'
    ) {
      setActiveTab('users');
      setSubTopic(section);
    } else if (section === 'drive') {
      setActiveTab('drive');
    } else if (section === 'keys') {
      setActiveTab('keys');
    } else if (section === 'chats') {
      setActiveTab('chats');
    }
  };

  // System Full Cleanup state
  const [selectedCleanupTarget, setSelectedCleanupTarget] =
    useState<FullCleanupTarget>('projects');
  const [cleanupDriveBackupChecked, setCleanupDriveBackupChecked] =
    useState<boolean>(true);
  const [isConfirmingFullCleanup, setIsConfirmingFullCleanup] =
    useState<boolean>(false);
  const [isRunningFullCleanup, setIsRunningFullCleanup] =
    useState<boolean>(false);
  const [cleanupSteps, setCleanupSteps] = useState<FullCleanupStepItem[]>([]);
  const [cleanupCompletedAt, setCleanupCompletedAt] = useState<string | null>(
    null
  );
  const [cleanupVaultStats, setCleanupVaultStats] = useState<MediaVaultSummaryStats>({
    localFileCount: 0,
    localBytes: 0,
    serverFileCount: 0,
    serverBytes: 0,
    fileCount: 0,
    totalBytes: 0,
  });

  const refreshCleanupVaultStats = React.useCallback(() => {
    void getLocalVaultSummary()
      .then((stats) => setCleanupVaultStats(stats))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if ((open || inline) && subTopic === 'cleanup') {
      refreshCleanupVaultStats();
    }
  }, [open, inline, subTopic, cleanupSummaryData?.moduleRecords?.length, refreshCleanupVaultStats]);

  const currentCleanupImpact = useMemo(() => {
    const fallbackData = cleanupSummaryData || {
      projects: projects || [],
      screenplaysByProject: {},
      tasks: [],
      moduleRecords: [],
      activityRecorders: [],
      teamChatsArchive: teamChatsArchive || {
        schemaVersion: '1.0',
        exportedAt: new Date().toISOString(),
        rollingCloudLimitPerChannel: DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL,
        channels: [],
        messagesByChannel: {},
      },
      bin: [],
      auditLogsCount: auditLogs?.length || 0,
    };
    return computeCleanupTargetImpactSummary(selectedCleanupTarget, {
      ...fallbackData,
      auditLogsCount: fallbackData.auditLogsCount ?? auditLogs?.length ?? 0,
      vaultFileCount: cleanupVaultStats.fileCount,
      vaultTotalBytes: cleanupVaultStats.totalBytes,
    });
  }, [
    selectedCleanupTarget,
    cleanupSummaryData,
    projects,
    teamChatsArchive,
    auditLogs?.length,
    cleanupVaultStats,
  ]);

  const cleanupProgressPercent = useMemo(
    () => computeCleanupProgressPercent(cleanupSteps),
    [cleanupSteps]
  );

  const handleRunFullCleanup = async () => {
    if (isRunningFullCleanup) return;
    setIsConfirmingFullCleanup(false);
    setIsRunningFullCleanup(true);
    setCleanupCompletedAt(null);

    const initialSteps = buildInitialCleanupSteps(
      cleanupDriveBackupChecked,
      currentCleanupImpact.label
    );
    setCleanupSteps(initialSteps);

    const updateStep = (
      stepId: string,
      status: FullCleanupStepStatus,
      detail?: string
    ) => {
      setCleanupSteps((prev) =>
        prev.map((step) =>
          step.id === stepId
            ? {
                ...step,
                status,
                detail: detail !== undefined ? detail : step.detail,
                updatedAtMs: Date.now(),
              }
            : step
        )
      );
    };

    try {
      if (onExecuteFullCleanup) {
        await onExecuteFullCleanup(selectedCleanupTarget, {
          backupToGoogleDrive: cleanupDriveBackupChecked,
          onStepUpdate: updateStep,
        });
      }
      setCleanupCompletedAt(new Date().toLocaleTimeString());
      setSnapshotRevision((v) => v + 1);
      refreshCleanupVaultStats();
    } finally {
      setIsRunningFullCleanup(false);
    }
  };

  const [pendingAction, setPendingAction] = useState<
    'overwrite-drive' | 'restore-drive' | null
  >(null);

  // Local fallback states for Groups and Permission Presets if not passed from parent
  const [localGroups, setLocalGroups] = useState<TeamGroupRecord[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_team_groups_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {
        // ignore
      }
    }
    return DEFAULT_TEAM_GROUPS;
  });

  const [localPresets, setLocalPresets] = useState<CustomPermissionPreset[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('filmstudio_permission_presets_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map((p: CustomPermissionPreset) => {
              const def = DEFAULT_PERMISSION_PRESETS.find((d) => d.id === p.id);
              const fallbackCaps = def?.capabilities || getCapabilitiesForBaseLevel(p.baseLevel);
              return {
                ...p,
                capabilities: {
                  ...fallbackCaps,
                  ...(p.capabilities || {}),
                },
              };
            });
          }
        }
      } catch {
        // ignore
      }
    }
    return DEFAULT_PERMISSION_PRESETS;
  });

  const groups = propGroups || localGroups;
  const presets = propPresets || localPresets;

  useEffect(() => {
    if (!propGroups) {
      try {
        localStorage.setItem('filmstudio_team_groups_v1', JSON.stringify(localGroups));
      } catch {
        // ignore
      }
    }
  }, [localGroups, propGroups]);

  useEffect(() => {
    if (!propPresets) {
      try {
        localStorage.setItem(
          'filmstudio_permission_presets_v1',
          JSON.stringify(localPresets)
        );
      } catch {
        // ignore
      }
    }
  }, [localPresets, propPresets]);

  // Master Access Key Management state (Top Bar 3)
  const [keyModalOpen, setKeyModalOpen] = useState<boolean>(false);
  const [newKeyCode, setNewKeyCode] = useState<string>(() => generateTeamAccessKey());
  const [newKeyLabel, setNewKeyLabel] = useState<string>('Project Unit Access Key');
  const [selectedKeyProjectIds, setSelectedKeyProjectIds] = useState<string[]>(() =>
    projects.map((p) => p.id)
  );
  const [copiedKeyCode, setCopiedKeyCode] = useState<string | null>(null);

  // ── Popup Modal 1: 3-Step Create / Edit User Wizard ──
  const [userModalOpen, setUserModalOpen] = useState<boolean>(false);
  const [createUserStep, setCreateUserStep] = useState<1 | 2 | 3>(1);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [editingUserMode, setEditingUserMode] = useState<boolean>(false);
  const [newUserAccountType, setNewUserAccountType] = useState<UserAccountType>('team');
  const [newUserExpiresAt, setNewUserExpiresAt] = useState<string>(() =>
    new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10)
  );
  const [newUserId, setNewUserId] = useState<string>('');
  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserEmail, setNewUserEmail] = useState<string>('');
  const [newUserRoleSelect, setNewUserRoleSelect] = useState<string>(FILM_TEAM_ROLES[0]);
  const [newUserCustomRole, setNewUserCustomRole] = useState<string>('');
  const [newUserGroupId, setNewUserGroupId] = useState<string>(
    () => groups[0]?.id || ''
  );
  const [newUserPermissionPresetId, setNewUserPermissionPresetId] = useState<string>(
    () => presets[2]?.id || 'perm-level-3'
  );
  const [newUserPermission, setNewUserPermission] =
    useState<TeamPermissionLevel>('edit');
  const [newUserAssignedKey, setNewUserAssignedKey] = useState<string>(
    () => accessKeys.find((k) => k.active)?.keyCode || 'FS-TEAM-2026'
  );
  const [newUserAllowedProjectIds, setNewUserAllowedProjectIds] = useState<string[]>(
    () => projects.map((p) => p.id)
  );
  const [newUserTempPassword, setNewUserTempPassword] = useState<string>('');
  const [newUserMustChangePwd, setNewUserMustChangePwd] = useState<boolean>(true);
  const [userFormError, setUserFormError] = useState<string>('');

  // Selected / Newly Created User Credential Details Card (for triggering Gmail / Mail / Copy)
  const [latestCreatedResult, setLatestCreatedResult] = useState<{
    user: TeamUserAccount;
    loginLink: string;
    emailDraft: {
      subject: string;
      body: string;
      gmailComposeUrl: string;
      mailtoUrl: string;
    };
  } | null>(null);
  const [copiedUserCredId, setCopiedUserCredId] = useState<string | null>(null);

  // ── Popup Modal 2: Create / Edit Group ──
  const [groupModalOpen, setGroupModalOpen] = useState<boolean>(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupNameInput, setGroupNameInput] = useState<string>('');
  const [groupDescInput, setGroupDescInput] = useState<string>('');
  const [groupDefaultKey, setGroupDefaultKey] = useState<string>(
    () => accessKeys[0]?.keyCode || 'FS-TEAM-2026'
  );
  const [groupProjectIds, setGroupProjectIds] = useState<string[]>(() =>
    projects.map((p) => p.id)
  );
  const [groupDefaultPermission, setGroupDefaultPermission] =
    useState<TeamPermissionLevel>('edit');
  const [groupPresetId, setGroupPresetId] = useState<string>('perm-level-3');
  const [groupModalError, setGroupModalError] = useState<string>('');

  // ── Popup Modal 3: Create / Edit Permission Role ──
  const [permModalOpen, setPermModalOpen] = useState<boolean>(false);
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [permNameInput, setPermNameInput] = useState<string>('');
  const [permDescInput, setPermDescInput] = useState<string>('');
  const [permBaseLevel, setPermBaseLevel] = useState<TeamPermissionLevel>('edit');
  const [permCapabilities, setPermCapabilities] = useState<PermissionCapabilityFlags>(
    () => getCapabilitiesForBaseLevel('edit')
  );
  const [permAllowedStages, setPermAllowedStages] = useState<
    ProductionStageModuleId[]
  >(['write', 'breakdown', 'visualize', 'plan', 'shoot']);
  const [permStageAccess, setPermStageAccess] = useState<
    Record<ProductionStageModuleId, StageAccessLevel>
  >(() => getDefaultStageAccessForBaseLevel('edit'));
  const [permShootSubTabAccess, setPermShootSubTabAccess] =
    useState<ShootSubTabAccessMap>(() => getDefaultShootSubTabAccess('edit'));
  const [permChatAccess, setPermChatAccess] = useState<ChatAccessLevel>('post_dm');
  const [permAllowChatDms, setPermAllowChatDms] = useState<boolean>(true);
  const [permAllowChatMediaPolls, setPermAllowChatMediaPolls] = useState<boolean>(true);
  const [permAllowChatAnnouncements, setPermAllowChatAnnouncements] =
    useState<boolean>(false);
  const [permActivitiesScope, setPermActivitiesScope] =
    useState<ActivitiesAccessScope>('own');
  const [permMaskContactPii, setPermMaskContactPii] = useState<boolean>(false);
  const [permSubModuleMatrix, setPermSubModuleMatrix] =
    useState<SubModulePermissionMatrix>(() => createEmptySubModuleMatrix());
  const [permModalError, setPermModalError] = useState<string>('');

  // First-Login Password Change state
  const [firstLoginNewPwd, setFirstLoginNewPwd] = useState<string>('');
  const [firstLoginPwdError, setFirstLoginPwdError] = useState<string>('');

  useEffect(() => {
    if (open || inline) {
      setActiveTab(resolveTab(initialTab));
    }
  }, [open, inline, initialTab]);

  // Immediately pull latest Master Team Access Keys when opening Access Keys or Users tab
  useEffect(() => {
    if ((open || inline) && (activeTab === 'keys' || activeTab === 'users')) {
      onRefreshAccessKeys?.();
    }
  }, [open, inline, activeTab, onRefreshAccessKeys]);

  // Keep selectedKeyProjectIds valid when projects change
  useEffect(() => {
    if (selectedKeyProjectIds.length === 0 && projects.length > 0) {
      setSelectedKeyProjectIds(projects.map((p) => p.id));
    }
  }, [projects]);

  // Keep Next User ID and Temporary Password ready when modal is closed
  useEffect(() => {
    if (!editingUserMode && !userModalOpen) {
      setNewUserId(
        newUserAccountType === 'guest'
          ? generateGuestUserId(createdTeamUsers)
          : generateNextTeamUserId(createdTeamUsers)
      );
    }
    if (!newUserTempPassword) {
      setNewUserTempPassword(generateTemporaryPassword());
    }
  }, [createdTeamUsers.length, open, inline, editingUserMode, userModalOpen, newUserAccountType]);

  const step3PreviewUser: TeamUserAccount = useMemo(() => {
    const isGuest = newUserAccountType === 'guest';
    const finalRole = isGuest
      ? newUserCustomRole.trim() || 'Guest Viewer'
      : newUserRoleSelect === 'CUSTOM'
      ? newUserCustomRole
      : newUserRoleSelect;
    const keyToUse =
      newUserAssignedKey.trim().toUpperCase() ||
      accessKeys[0]?.keyCode ||
      'FS-TEAM-2026';
    const selectedPreset = presets.find((p) => p.id === newUserPermissionPresetId);
    const resolvedPermission: TeamPermissionLevel = isGuest
      ? 'view'
      : selectedPreset?.baseLevel || newUserPermission || 'view';

    return {
      userId: newUserId.trim().toUpperCase() || (isGuest ? 'G849201' : 'FS-USR-01'),
      displayName: newUserName.trim() || (isGuest ? 'Guest User' : 'Team User'),
      email: newUserEmail.trim().toLowerCase(),
      role: finalRole,
      permission: resolvedPermission,
      accountType: isGuest ? 'guest' : 'team',
      expiresAtIso: isGuest ? newUserExpiresAt.trim() : undefined,
      tempPassword: newUserTempPassword.trim(),
      passwordHash: hashTeamPassword(
        newUserId.trim().toUpperCase(),
        newUserTempPassword.trim()
      ),
      mustChangePassword: isGuest ? false : newUserMustChangePwd,
      accessKey: keyToUse,
      allowedProjectIds: newUserAllowedProjectIds,
      groupId: isGuest ? undefined : newUserGroupId,
      permissionPresetId: isGuest ? 'perm-level-1' : newUserPermissionPresetId,
      permissionPresetName: isGuest
        ? '100% Read-Only (No Copy / No Export)'
        : selectedPreset?.name,
      status: 'active',
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
  }, [
    newUserAccountType,
    newUserExpiresAt,
    newUserId,
    newUserName,
    newUserEmail,
    newUserRoleSelect,
    newUserCustomRole,
    newUserAssignedKey,
    newUserPermissionPresetId,
    newUserPermission,
    newUserTempPassword,
    newUserMustChangePwd,
    newUserAllowedProjectIds,
    newUserGroupId,
    accessKeys,
    presets,
  ]);

  const step3LoginLink = useMemo(() => {
    return buildTeamUserLoginLink(PUBLIC_SHARED_APP_URL, step3PreviewUser);
  }, [step3PreviewUser]);

  const step3EmailDraft = useMemo(() => {
    const keyRec = accessKeys.find(
      (k) =>
        k.keyCode.toUpperCase() ===
        (step3PreviewUser.accessKey || '').trim().toUpperCase()
    );
    const linkedIds =
      step3PreviewUser.allowedProjectIds &&
      step3PreviewUser.allowedProjectIds.length > 0
        ? step3PreviewUser.allowedProjectIds
        : keyRec?.projectIds || [];
    const linkedNames = projects
      .filter((p) => linkedIds.includes(p.id))
      .map((p) => p.name)
      .join(', ');
    return buildTeamUserEmailDraft({
      studioName,
      masterEmail: user?.email || MASTER_ADMIN_EMAIL,
      user: step3PreviewUser,
      loginLink: step3LoginLink,
      linkedProjectsLabel: linkedNames || 'All Studio Projects',
    });
  }, [studioName, user?.email, step3PreviewUser, step3LoginLink, accessKeys, projects]);

  // Team Chats Configuration & 24h Google Drive Sync state (placed before early return)
  const [isChatsDriveBusy, setIsChatsDriveBusy] = useState<boolean>(false);
  const [chatsJsonStatus, setChatsJsonStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [chatsBackupProgress, setChatsBackupProgress] =
    useState<BackupRestoreProgressState | null>(null);
  const [driveBackupProgress, setDriveBackupProgress] =
    useState<BackupRestoreProgressState | null>(null);
  const driveProgressRef = useRef<HTMLDivElement | null>(null);
  const chatsProgressRef = useRef<HTMLDivElement | null>(null);
  const chatsJsonRestoreInputRef = useRef<HTMLInputElement | null>(null);

  const isDriveProgressBusy = driveBackupProgress?.phase === 'running';
  const isChatsProgressBusy = chatsBackupProgress?.phase === 'running';

  const scrollProgressIntoView = (ref: React.RefObject<HTMLDivElement | null>) => {
    requestAnimationFrame(() => {
      try {
        ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        // ignore
      }
    });
  };

  // Dedicated Chats Admin Cleanup state (App-Held Data Only — Google Drive Backups Protected)
  const [chatsCleanupMode, setChatsCleanupMode] = useState<ChatCleanupMode>('full-chats');
  const [chatsCleanupSnapshotChecked, setChatsCleanupSnapshotChecked] =
    useState<boolean>(true);
  const [isConfirmingChatsCleanup, setIsConfirmingChatsCleanup] =
    useState<boolean>(false);
  const [isRunningChatsCleanup, setIsRunningChatsCleanup] =
    useState<boolean>(false);
  const [chatsCleanupSteps, setChatsCleanupSteps] = useState<FullCleanupStepItem[]>([]);
  const [chatsCleanupCompletedAt, setChatsCleanupCompletedAt] = useState<string | null>(
    null
  );
  const [snapshotRevision, setSnapshotRevision] = useState<number>(0);

  const chatsAutoBackupEnabled = teamChatsArchive?.autoBackupEvery24h !== false;
  const chatsBackupSchedule = useMemo(
    () =>
      evaluate24HourChatDriveBackupSchedule(
        teamChatsArchive?.lastGoogleDriveBackupAt,
        Date.now(),
        chatsAutoBackupEnabled
      ),
    [teamChatsArchive?.lastGoogleDriveBackupAt, chatsAutoBackupEnabled]
  );

  const chatsRelayStats = useMemo(() => {
    if (!teamChatsArchive) {
      return {
        totalFullMessages: 0,
        relayMessagesCount: 0,
        trimmedCount: 0,
        estimatedCloudKb: 0,
        estimatedFullKb: 0,
      };
    }
    return trimChatArchiveForCloudRelay(
      teamChatsArchive,
      teamChatsArchive.rollingCloudLimitPerChannel ||
        DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL
    );
  }, [teamChatsArchive]);

  const chatsArchiveSummary = useMemo(
    () => summarizeTeamChatArchiveContents(teamChatsArchive, groups),
    [teamChatsArchive, groups]
  );

  const chatsCustomAndDmCount = useMemo(() => {
    return (
      chatsArchiveSummary.customGroupChannels + chatsArchiveSummary.dmChannels
    );
  }, [chatsArchiveSummary]);

  const chatsDriveBackupBlockedEmpty = useMemo(() => {
    if (!teamChatsArchive) return true;
    const isPostCleanupWiped =
      chatsArchiveSummary.totalMessages === 0 &&
      Number(teamChatsArchive.cleanedAt || 0) >
        Number(teamChatsArchive.restoredAt || 0) &&
      chatsArchiveSummary.customGroupChannels === 0 &&
      chatsArchiveSummary.dmChannels === 0;
    return (
      (chatsArchiveSummary.totalChannels === 0 &&
        chatsArchiveSummary.totalMessages === 0) ||
      (shouldBlockEmptyDriveChatBackup(teamChatsArchive) && isPostCleanupWiped)
    );
  }, [teamChatsArchive, chatsArchiveSummary]);

  const preCleanupChatsSnapshotInfo = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('filmstudio_pre_cleanup_recovery_snapshot_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const extracted = extractTeamChatsArchiveFromBackupJson(parsed);
      if (!extracted) return null;
      const snapSummary = summarizeTeamChatArchiveContents(
        extracted,
        extracted.teamGroups
      );
      return {
        savedAt: String(parsed?.savedAt || parsed?.syncedAt || extracted.exportedAt || ''),
        channelCount: snapSummary.totalChannels,
        departmentCount: snapSummary.departmentGroupsCount,
        groupChatCount: snapSummary.customGroupChannels,
        dmCount: snapSummary.dmChannels,
        messageCount: snapSummary.totalMessages,
      };
    } catch {
      return null;
    }
  }, [snapshotRevision, teamChatsArchive, open, inline, activeTab]);

  const chatsCleanupProgressPercent = useMemo(
    () => computeCleanupProgressPercent(chatsCleanupSteps),
    [chatsCleanupSteps]
  );

  const handleRunDedicatedChatsCleanup = async () => {
    if (isRunningChatsCleanup || !onExecuteFullCleanup) return;
    setIsConfirmingChatsCleanup(false);
    setIsRunningChatsCleanup(true);
    setChatsCleanupCompletedAt(null);

    const modeLabel =
      chatsCleanupMode === 'messages-only'
        ? 'Team Chats (Messages & Drafts Only)'
        : 'Team Chats (Full Wipe: Messages + Custom Groups & DMs)';
    const initialSteps = buildInitialCleanupSteps(
      chatsCleanupSnapshotChecked,
      modeLabel
    );
    setChatsCleanupSteps(initialSteps);

    const updateStep = (
      stepId: string,
      status: FullCleanupStepStatus,
      detail?: string
    ) => {
      setChatsCleanupSteps((prev) =>
        prev.map((step) =>
          step.id === stepId
            ? {
                ...step,
                status,
                detail: detail !== undefined ? detail : step.detail,
                updatedAtMs: Date.now(),
              }
            : step
        )
      );
    };

    try {
      await onExecuteFullCleanup('chats', {
        backupToGoogleDrive: chatsCleanupSnapshotChecked,
        chatCleanupMode: chatsCleanupMode,
        onStepUpdate: updateStep,
      });
      setChatsCleanupCompletedAt(new Date().toLocaleTimeString());
      setSnapshotRevision((v) => v + 1);
      setChatsJsonStatus({
        type: 'success',
        message:
          chatsCleanupMode === 'messages-only'
            ? 'Cleaned app-held chat messages & drafts. Custom groups, DMs, and all Google Drive backups remain untouched.'
            : 'Cleaned all app-held chat messages, drafts, custom groups & DMs. Google Drive backup files remain untouched.',
      });
    } finally {
      setIsRunningChatsCleanup(false);
    }
  };

  if (!open && !inline) return null;

  const isMaster = isMasterAdminEmail(user?.email);
  const memberSummaries = sharedWorkspaceDoc?.memberSummaries || [];
  const activeUsersCount = Math.min(
    MAX_TEAM_MEMBERS,
    Math.max(
      1,
      createdTeamUsers.filter((u) => u.status === 'active').length + (isMaster ? 1 : 0)
    )
  );

  const totalDriveFilesToWrite =
    1 + localProjectsCount * 2 + localScreenplaysCount * 2;
  const cloudProjectsCount = cloudPreviewPayload?.projects?.length ?? 0;
  const cloudScriptsCount = cloudPreviewPayload
    ? Object.values(cloudPreviewPayload.screenplaysByProject || {}).reduce(
        (acc, list) => acc + list.length,
        0
      )
    : 0;
  const hasRestorableCloudBackup = Boolean(
    cloudFileInfo || (cloudPreviewPayload && cloudProjectsCount > 0)
  );

  const getKeyProjectNames = (keyCode: string, explicitProjectIds?: string[]): string => {
    const keyRec = accessKeys.find(
      (k) => k.keyCode.toUpperCase() === keyCode.trim().toUpperCase()
    );
    const ids =
      explicitProjectIds && explicitProjectIds.length > 0
        ? explicitProjectIds
        : keyRec && keyRec.projectIds.length > 0
        ? keyRec.projectIds
        : [];
    if (ids.length === 0) return 'All Studio Projects';
    const names = projects
      .filter((p) => ids.includes(p.id))
      .map((p) => p.name);
    return names.length > 0 ? names.join(', ') : 'All Studio Projects';
  };

  const handleCopyKey = (keyToCopy: string) => {
    if (!keyToCopy) return;
    navigator.clipboard?.writeText(keyToCopy)?.catch(() => {});
    setCopiedKeyCode(keyToCopy);
    setTimeout(() => setCopiedKeyCode(null), 2000);
  };

  const handleCopyCredentials = (account: TeamUserAccount, loginLink: string) => {
    const permLabel =
      account.permissionPresetName ||
      (TEAM_PERMISSION_SPECS[account.permission] || TEAM_PERMISSION_SPECS.view).label;
    const linkedProjLabel = getKeyProjectNames(
      account.accessKey,
      account.allowedProjectIds
    );
    const summary = [
      `FILM STUDIO — TEAM LOGIN CREDENTIALS (${studioName})`,
      `Public App URL: ${PUBLIC_SHARED_APP_URL}/`,
      `• User ID         : ${account.userId}`,
      `• Password        : ${account.tempPassword || '(Set by user)'}`,
      `• Team Access Key : ${account.accessKey}`,
      `• Group           : ${account.groupName || 'General Studio Team'}`,
      `• Permission Level: ${permLabel}`,
      `• Linked Projects : ${linkedProjLabel}`,
      `• Name & Role     : ${account.displayName} (${account.role})`,
      `Direct Login Link : ${loginLink}`,
    ].join('\n');
    navigator.clipboard?.writeText(summary)?.catch(() => {});
    setCopiedUserCredId(account.userId);
    setTimeout(() => setCopiedUserCredId(null), 2200);
  };

  // Apply Group defaults (Key, Projects, and Permission) when a Group is chosen in the User Modal
  const applyGroupDefaultsToUserModal = (groupId: string) => {
    setNewUserGroupId(groupId);
    const grp = groups.find((g) => g.id === groupId);
    if (!grp) return;
    setNewUserAssignedKey(grp.defaultAccessKey);
    const matchedKey = accessKeys.find(
      (k) => k.keyCode.toUpperCase() === grp.defaultAccessKey.toUpperCase()
    );
    const projIds =
      grp.projectIds && grp.projectIds.length > 0
        ? grp.projectIds
        : matchedKey?.projectIds || projects.map((p) => p.id);
    setNewUserAllowedProjectIds(projIds);
    setNewUserPermission(grp.defaultPermission);
    if (grp.permissionPresetId) {
      setNewUserPermissionPresetId(grp.permissionPresetId);
    } else {
      const matchingPreset = presets.find((p) => p.baseLevel === grp.defaultPermission);
      if (matchingPreset) setNewUserPermissionPresetId(matchingPreset.id);
    }
  };

  const switchAccountTypeInWizard = (type: UserAccountType) => {
    setNewUserAccountType(type);
    setUserFormError('');
    if (!editingUserMode) {
      if (type === 'guest') {
        setNewUserId(generateGuestUserId(createdTeamUsers));
        setNewUserPermission('view');
        setNewUserPermissionPresetId('perm-level-1');
        setNewUserRoleSelect('CUSTOM');
        setNewUserCustomRole('Guest Viewer');
        setNewUserMustChangePwd(false);
        if (!newUserExpiresAt) {
          setNewUserExpiresAt(
            new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10)
          );
        }
      } else {
        setNewUserId(generateNextTeamUserId(createdTeamUsers));
        setNewUserRoleSelect(FILM_TEAM_ROLES[0]);
        setNewUserCustomRole('');
        setNewUserMustChangePwd(true);
        const defaultGrp = groups[0];
        if (defaultGrp) {
          applyGroupDefaultsToUserModal(defaultGrp.id);
        } else {
          setNewUserPermission('edit');
          setNewUserPermissionPresetId('perm-level-3');
        }
      }
    }
  };

  const openCreateUserPopup = () => {
    setEditingUserMode(false);
    setUserFormError('');
    setCreateUserStep(1);
    setNewUserAccountType('team');
    setNewUserExpiresAt(
      new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10)
    );
    setNewUserId(generateNextTeamUserId(createdTeamUsers));
    setNewUserName('');
    setNewUserEmail('');
    setNewUserRoleSelect(FILM_TEAM_ROLES[0]);
    setNewUserCustomRole('');
    setNewUserTempPassword(generateTemporaryPassword());
    setNewUserMustChangePwd(true);
    const defaultGrp = groups[0];
    if (defaultGrp) {
      applyGroupDefaultsToUserModal(defaultGrp.id);
    } else {
      const firstKey = accessKeys.find((k) => k.active)?.keyCode || 'FS-TEAM-2026';
      setNewUserAssignedKey(firstKey);
      setNewUserAllowedProjectIds(projects.map((p) => p.id));
      setNewUserPermission('edit');
    }
    setUserModalOpen(true);
  };

  const openEditUserPopup = (u: TeamUserAccount) => {
    setEditingUserMode(true);
    setUserFormError('');
    setCreateUserStep(1);
    const isGuest = isGuestAccountOrSession(u);
    setNewUserAccountType(isGuest ? 'guest' : 'team');
    setNewUserExpiresAt(
      u.expiresAtIso
        ? u.expiresAtIso.slice(0, 10)
        : new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10)
    );
    setNewUserId(u.userId);
    setNewUserName(u.displayName);
    setNewUserEmail(u.email);
    const isStandardRole = (FILM_TEAM_ROLES as readonly string[]).includes(u.role);
    setNewUserRoleSelect(isStandardRole ? u.role : 'CUSTOM');
    setNewUserCustomRole(isStandardRole ? '' : u.role);
    setNewUserGroupId(u.groupId || '');
    const matchingPreset = presets.find((p) => p.baseLevel === u.permission);
    const exactPreset = presets.find((p) => p.id === u.permissionPresetId);
    const effectivePresetId =
      exactPreset?.id ||
      matchingPreset?.id ||
      'perm-level-3';
    setNewUserPermission(isGuest ? 'view' : exactPreset?.baseLevel || u.permission);
    setNewUserPermissionPresetId(isGuest ? 'perm-guest-investor' : effectivePresetId);
    setNewUserAssignedKey(u.accessKey);
    setNewUserAllowedProjectIds(
      u.allowedProjectIds && u.allowedProjectIds.length > 0
        ? u.allowedProjectIds
        : projects.map((p) => p.id)
    );
    setNewUserTempPassword(u.tempPassword || '');
    setNewUserMustChangePwd(Boolean(u.mustChangePassword));
    setUserModalOpen(true);
  };

  const handleStep1Next = () => {
    setUserFormError('');
    const cleanId = newUserId.trim().toUpperCase();
    const cleanName = newUserName.trim();
    const cleanEmail = newUserEmail.trim().toLowerCase();

    if (!cleanId) {
      setUserFormError('User ID is required.');
      return;
    }
    if (newUserAccountType === 'guest' && !isValidGuestUserId(cleanId)) {
      setUserFormError(
        'Guest User ID must be exactly 7 uppercase alphanumeric characters starting with G without a hyphen (e.g. G849201).'
      );
      return;
    }
    if (!cleanName) {
      setUserFormError(
        newUserAccountType === 'guest'
          ? 'Guest Name is required.'
          : 'Full Name is required.'
      );
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setUserFormError('Please enter a valid Gmail or Email address.');
      return;
    }
    if (newUserAccountType === 'guest' && !newUserExpiresAt.trim()) {
      setUserFormError(
        'Please select an Expiry Date for this Guest User account.'
      );
      return;
    }

    // Check duplicate email against created team users
    const duplicate = createdTeamUsers.find(
      (u) =>
        (u.email || '').trim().toLowerCase() === cleanEmail &&
        (u.userId || '').trim().toUpperCase() !== cleanId
    );
    if (duplicate) {
      setUserFormError(
        `A user account with email "${cleanEmail}" already exists (${duplicate.userId}). Duplicate email addresses are not allowed.`
      );
      return;
    }

    setCreateUserStep(2);
  };

  const handleStep2Next = () => {
    setUserFormError('');
    const finalRole =
      newUserAccountType === 'guest'
        ? newUserCustomRole.trim() || 'Guest Viewer'
        : newUserRoleSelect === 'CUSTOM'
        ? newUserCustomRole.trim()
        : newUserRoleSelect;
    if (!finalRole) {
      setUserFormError('Please select or enter a production role.');
      return;
    }
    if (!newUserTempPassword || newUserTempPassword.length < 4) {
      setUserFormError('Password must be at least 4 characters.');
      return;
    }
    if (newUserAccountType === 'guest' && !newUserExpiresAt.trim()) {
      setUserFormError('Please set an Expiry Date for this Guest User.');
      return;
    }

    setCreateUserStep(3);
  };

  const handleCreateUserSubmit = async (
    e?: React.FormEvent,
    options?: { keepModalOpen?: boolean }
  ) => {
    if (e) e.preventDefault();
    setUserFormError('');
    const cleanEmail = newUserEmail.trim().toLowerCase();
    const cleanId = newUserId.trim().toUpperCase();
    const isGuest = newUserAccountType === 'guest';

    if (isGuest && !isValidGuestUserId(cleanId)) {
      setUserFormError(
        'Guest User ID must be 7 characters starting with G without a hyphen (e.g. G849201).'
      );
      setCreateUserStep(1);
      return;
    }

    // Check duplicate email
    const duplicate = createdTeamUsers.find(
      (u) =>
        (u.email || '').trim().toLowerCase() === cleanEmail &&
        (u.userId || '').trim().toUpperCase() !== cleanId
    );
    if (duplicate) {
      setUserFormError(
        `A user account with email "${cleanEmail}" already exists (${duplicate.userId}). Duplicate email addresses are not allowed.`
      );
      setCreateUserStep(1);
      return;
    }

    const finalRole = isGuest
      ? newUserCustomRole.trim() || 'Guest Viewer'
      : newUserRoleSelect === 'CUSTOM'
      ? newUserCustomRole
      : newUserRoleSelect;
    const keyToUse =
      newUserAssignedKey.trim().toUpperCase() ||
      accessKeys[0]?.keyCode ||
      'FS-TEAM-2026';
    const matchedKeyRec = accessKeys.find(
      (k) => k.keyCode.toUpperCase() === keyToUse
    );
    const allowedProjectIds =
      newUserAllowedProjectIds.length > 0
        ? newUserAllowedProjectIds
        : matchedKeyRec && matchedKeyRec.projectIds.length > 0
        ? matchedKeyRec.projectIds
        : projects.map((p) => p.id);

    const selectedGroup = groups.find((g) => g.id === newUserGroupId);
    const selectedPreset = presets.find((p) => p.id === newUserPermissionPresetId);
    const resolvedPermission: TeamPermissionLevel = isGuest
      ? 'view'
      : selectedPreset?.baseLevel || newUserPermission || 'view';
    const resolvedPreset =
      selectedPreset ||
      presets.find((p) => p.baseLevel === resolvedPermission);

    const existingAccount = createdTeamUsers.find(
      (u) => u.userId.toUpperCase() === cleanId
    );
    const resolvedPwd =
      newUserTempPassword.trim() ||
      existingAccount?.tempPassword ||
      generateTemporaryPassword();

    const result = await onCreateTeamUserAccount({
      userId: newUserId,
      displayName: newUserName,
      email: newUserEmail,
      role: finalRole,
      permission: resolvedPermission,
      accountType: isGuest ? 'guest' : 'team',
      expiresAtIso: isGuest ? newUserExpiresAt.trim() : undefined,
      groupId: isGuest ? undefined : selectedGroup?.id,
      groupName: isGuest ? 'Guest Read-Only Access' : selectedGroup?.name,
      permissionPresetId: isGuest
        ? 'perm-guest-investor'
        : resolvedPreset?.id || newUserPermissionPresetId,
      permissionPresetName: isGuest
        ? 'Guest / Client / Investor (100% Read-Only)'
        : resolvedPreset?.name ||
          (TEAM_PERMISSION_SPECS[resolvedPermission] || TEAM_PERMISSION_SPECS.view).label,
      password: resolvedPwd,
      accessKey: keyToUse,
      allowedProjectIds,
      mustChangePassword: isGuest ? false : newUserMustChangePwd,
    });
    if (result) {
      setLatestCreatedResult(result);
      if (!options?.keepModalOpen) {
        setUserModalOpen(false);
        setNewUserName('');
        setNewUserEmail('');
        setNewUserTempPassword(generateTemporaryPassword());
      } else {
        setEditingUserMode(true);
      }
      return result;
    }
    return null;
  };

  const handleShowUserCredentialsBanner = (u: TeamUserAccount) => {
    const loginLink = buildTeamUserLoginLink(PUBLIC_SHARED_APP_URL, u);
    const emailDraft = buildTeamUserEmailDraft({
      studioName,
      masterEmail: user?.email || MASTER_ADMIN_EMAIL,
      user: u,
      loginLink,
      linkedProjectsLabel: getKeyProjectNames(u.accessKey, u.allowedProjectIds),
    });
    setLatestCreatedResult({
      user: u,
      loginLink,
      emailDraft,
    });
  };

  // ── Group Popup Handlers ──
  const openCreateGroupModal = () => {
    setEditingGroupId(null);
    setGroupModalError('');
    setGroupNameInput('');
    setGroupDescInput('');
    const defaultKey = accessKeys.find((k) => k.active)?.keyCode || 'FS-TEAM-2026';
    setGroupDefaultKey(defaultKey);
    const keyRec = accessKeys.find((k) => k.keyCode.toUpperCase() === defaultKey);
    setGroupProjectIds(
      keyRec && keyRec.projectIds.length > 0
        ? keyRec.projectIds
        : projects.map((p) => p.id)
    );
    setGroupDefaultPermission('edit');
    setGroupPresetId('perm-level-3');
    setGroupModalOpen(true);
  };

  const openEditGroupModal = (grp: TeamGroupRecord) => {
    setEditingGroupId(grp.id);
    setGroupModalError('');
    setGroupNameInput(grp.name);
    setGroupDescInput(grp.description);
    setGroupDefaultKey(grp.defaultAccessKey);
    setGroupProjectIds(
      grp.projectIds && grp.projectIds.length > 0
        ? grp.projectIds
        : projects.map((p) => p.id)
    );
    setGroupDefaultPermission(grp.defaultPermission);
    setGroupPresetId(grp.permissionPresetId || 'perm-level-3');
    setGroupModalOpen(true);
  };

  const handleSaveGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGroupModalError('');
    const selectedPreset = presets.find((p) => p.id === groupPresetId);
    const resolvedPerm = selectedPreset
      ? selectedPreset.baseLevel
      : groupDefaultPermission;

    const check = validateTeamGroupInput({
      name: groupNameInput,
      description: groupDescInput,
      defaultAccessKey: groupDefaultKey,
      projectIds: groupProjectIds,
      defaultPermission: resolvedPerm,
      permissionPresetId: groupPresetId,
    });

    if (!check.valid) {
      setGroupModalError(check.error);
      return;
    }

    const record: TeamGroupRecord = {
      id: editingGroupId || `grp-${Date.now()}`,
      name: check.normalizedName,
      description: check.normalizedDescription,
      defaultAccessKey: check.normalizedAccessKey,
      projectIds: check.normalizedProjectIds,
      defaultPermission: resolvedPerm,
      permissionPresetId: groupPresetId,
      updatedAtIso: new Date().toISOString(),
    };

    if (onSaveTeamGroup) {
      onSaveTeamGroup(record);
    } else {
      setLocalGroups((prev) => {
        const exists = prev.some((g) => g.id === record.id);
        return exists
          ? prev.map((g) => (g.id === record.id ? record : g))
          : [record, ...prev];
      });
    }
    if (onSaveChangesAndRefresh) {
      onSaveChangesAndRefresh();
    }
    setGroupModalOpen(false);
  };

  const handleRemoveGroup = (groupId: string) => {
    if (onDeleteTeamGroup) {
      onDeleteTeamGroup(groupId);
    } else {
      setLocalGroups((prev) => prev.filter((g) => g.id !== groupId));
    }
  };

  // ── Permission Preset Popup Handlers (5-Stage Checkbox Matrix) ──
  const openCreatePermissionModal = () => {
    setEditingPresetId(null);
    setPermModalError('');
    setPermNameInput('');
    setPermDescInput('');
    setPermBaseLevel('edit');
    setPermCapabilities(getCapabilitiesForBaseLevel('view'));
    setPermAllowedStages([]);
    setPermStageAccess(getDefaultStageAccessForBaseLevel('view', []));
    setPermShootSubTabAccess(getDefaultShootSubTabAccess('hidden'));
    setPermChatAccess('hidden');
    setPermAllowChatDms(false);
    setPermAllowChatMediaPolls(false);
    setPermAllowChatAnnouncements(false);
    setPermActivitiesScope('own');
    setPermMaskContactPii(false);
    setPermSubModuleMatrix(createEmptySubModuleMatrix());
    setPermModalOpen(true);
  };

  const openEditPermissionModal = (preset: CustomPermissionPreset) => {
    setEditingPresetId(preset.id);
    setPermModalError('');
    setPermNameInput(preset.name);
    setPermDescInput(preset.description);
    setPermBaseLevel(preset.baseLevel);
    setPermCapabilities({
      ...getCapabilitiesForBaseLevel(preset.baseLevel),
      ...preset.capabilities,
    });
    setPermAllowedStages([...preset.allowedStages]);
    const stgMap =
      preset.stageAccess ||
      getDefaultStageAccessForBaseLevel(preset.baseLevel, preset.allowedStages);
    setPermStageAccess({ ...stgMap });
    const shootMap =
      preset.shootSubTabAccess || getDefaultShootSubTabAccess(stgMap.shoot);
    setPermShootSubTabAccess({ ...shootMap });
    const chatLvl =
      preset.chatAccess ||
      (preset.baseLevel === 'full'
        ? 'channel_manager'
        : preset.baseLevel === 'view'
        ? 'read_only'
        : 'post_dm');
    setPermChatAccess(chatLvl);
    setPermAllowChatDms(
      preset.allowChatDms ?? (chatLvl === 'post_dm' || chatLvl === 'channel_manager')
    );
    setPermAllowChatMediaPolls(
      preset.allowChatMediaPolls ??
        (chatLvl === 'post_dm' || chatLvl === 'channel_manager')
    );
    setPermAllowChatAnnouncements(
      preset.allowChatAnnouncements ?? chatLvl === 'channel_manager'
    );
    setPermActivitiesScope(
      preset.activitiesScope ||
        (preset.baseLevel === 'full' ? 'team_manager' : 'own')
    );
    setPermMaskContactPii(preset.maskContactPii ?? preset.baseLevel === 'view');
    setPermSubModuleMatrix(buildSubModuleMatrixFromLegacyPreset(preset, false));
    setPermModalOpen(true);
  };

  const openDuplicatePermissionModal = (preset: CustomPermissionPreset) => {
    openEditPermissionModal(preset);
    setEditingPresetId(null);
    setPermNameInput(`${preset.name} (Custom)`);
  };

  const handleSaveCustomRoleMatrix = (payload: {
    name: string;
    description: string;
    matrix: SubModulePermissionMatrix;
  }) => {
    setPermModalError('');
    const cleanMatrix = sanitizeSubModuleMatrix(payload.matrix, false);
    const derived = deriveLegacyFieldsFromSubModuleMatrix(cleanMatrix);
    const check = validatePermissionPresetInput({
      name: payload.name,
      description: payload.description,
      baseLevel: derived.baseLevel,
      capabilities: derived.capabilities,
      allowedStages: derived.allowedStages,
      stageAccess: derived.stageAccess,
      shootSubTabAccess: derived.shootSubTabAccess,
      subModuleMatrix: cleanMatrix,
    });
    if (!check.valid) {
      setPermModalError(check.error);
      return;
    }

    const existing = presets.find((p) => p.id === editingPresetId);
    const enabledInfo = countEnabledSubModules(cleanMatrix);
    const autoDescription =
      payload.description.trim() ||
      `Custom 5-stage role · ${enabledInfo.moduleCount} sub-modules${
        enabledInfo.mediaEnabled ? ', Media Library' : ''
      }${enabledInfo.chatsEnabled ? ', Chats' : ''}`;

    const record: CustomPermissionPreset = {
      id: editingPresetId || `perm-custom-${Date.now()}`,
      name: check.normalizedName,
      description: autoDescription,
      baseLevel: derived.baseLevel,
      capabilities: derived.capabilities,
      allowedStages: derived.allowedStages,
      stageAccess: derived.stageAccess,
      shootSubTabAccess: derived.shootSubTabAccess,
      subModuleMatrix: cleanMatrix,
      chatAccess: derived.chatAccess,
      allowChatDms: cleanMatrix.chats.access,
      allowChatMediaPolls: cleanMatrix.chats.access,
      allowChatAnnouncements: false,
      activitiesScope: existing?.activitiesScope || (derived.baseLevel === 'full' ? 'team_manager' : 'own'),
      maskContactPii: existing?.maskContactPii ?? false,
      isSystemDefault: existing?.isSystemDefault,
      updatedAtIso: new Date().toISOString(),
    };

    if (onSavePermissionPreset) {
      onSavePermissionPreset(record);
    } else {
      setLocalPresets((prev) => {
        const exists = prev.some((p) => p.id === record.id);
        return exists
          ? prev.map((p) => (p.id === record.id ? record : p))
          : [...prev, record];
      });
    }
    if (onSaveChangesAndRefresh) {
      onSaveChangesAndRefresh();
    }
    setPermModalOpen(false);
  };

  const handleRemovePermissionPreset = (presetId: string) => {
    if (onDeletePermissionPreset) {
      onDeletePermissionPreset(presetId);
    } else {
      setLocalPresets((prev) =>
        prev.filter((p) => p.id !== presetId || p.isSystemDefault)
      );
    }
  };

  const openCreateKeyPopup = () => {
    setNewKeyCode(generateTeamAccessKey());
    setNewKeyLabel('Project Unit Access Key');
    setSelectedKeyProjectIds(projects.map((p) => p.id));
    setKeyModalOpen(true);
  };

  const handleCreateNewKeySubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newKeyCode.trim()) return;
    await onCreateOrRotateAccessKey(
      newKeyCode.trim().toUpperCase(),
      newKeyLabel.trim() || 'Project Access Key',
      selectedKeyProjectIds
    );
    setNewKeyCode(generateTeamAccessKey());
    setKeyModalOpen(false);
    if (onSaveChangesAndRefresh) {
      onSaveChangesAndRefresh();
    }
  };

  const toggleProjectSelectionForNewKey = (projectId: string) => {
    setSelectedKeyProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  };

  const renderGoogleSignInButton = (label?: string) => (
    <button
      type="button"
      onClick={onGoogleLogin}
      disabled={isLoggingIn}
      className="gsi-material-button inline-flex items-center justify-center gap-3 px-4 py-2 rounded-lg bg-white hover:bg-[#F4F5F7] text-[#172B4D] border border-[#747775] font-medium text-xs sm:text-sm shadow-xs transition-all cursor-pointer disabled:opacity-60"
    >
      <div className="gsi-material-button-icon w-4 h-4 sm:w-5 sm:h-5 shrink-0">
        <svg
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          style={{ display: 'block', width: '100%', height: '100%' }}
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
          <path fill="none" d="M0 0h48v48H0z" />
        </svg>
      </div>
      <span className="gsi-material-button-contents font-semibold">
        {isLoggingIn
          ? 'Signing in with Google…'
          : label || 'Sign in with Google'}
      </span>
    </button>
  );

  const mobileAdminHeaderMeta: Record<
    Exclude<MobileAdminSection, 'hub'>,
    { title: string; count?: number; createLabel?: string; onCreate?: () => void }
  > = {
    users: {
      title: 'Team Users',
      count: createdTeamUsers.length,
      createLabel: 'User',
      onCreate: openCreateUserPopup,
    },
    groups: {
      title: 'Production Groups',
      count: groups.length,
      createLabel: 'Group',
      onCreate: openCreateGroupModal,
    },
    permissions: {
      title: 'Permissions',
      count: presets.length,
      createLabel: 'Role',
      onCreate: openCreatePermissionModal,
    },
    keys: {
      title: 'Access Keys',
      count: accessKeys.length,
      createLabel: 'Key',
      onCreate: openCreateKeyPopup,
    },
    drive: {
      title: 'Drive & Cloud Sync',
    },
    chats: {
      title: 'Chats Backup & Config',
    },
    audit: {
      title: 'Activity & Audit Log',
      count: auditLogs.length,
    },
    cleanup: {
      title: 'System Full Cleanup',
    },
  };

  const dashboardBody = (
    <div
      data-testid="admin-settings-dashboard-container"
      className={
        inline
          ? 'md:bg-[var(--bg-card)] md:border md:border-[var(--border)] md:rounded-2xl md:p-6 w-full md:shadow-xs'
          : 'bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 w-full max-w-[1320px] max-h-[92vh] overflow-y-auto shadow-2xl'
      }
    >
      {/* Desktop Header (Hidden on mobile where Option A Hub / Sticky Drill-Down Header takes over) */}
      <div className="hidden md:flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
            {activeTab === 'users' ? (
              <Users className="w-5 h-5 sm:w-6 sm:h-6" />
            ) : activeTab === 'drive' ? (
              <Cloud className="w-5 h-5 sm:w-6 sm:h-6" />
            ) : (
              <KeyRound className="w-5 h-5 sm:w-6 sm:h-6" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[var(--txt)] truncate">
              Team User Management, Login &amp; Cloud Sync
            </h3>
            <p className="text-[11px] sm:text-xs text-[var(--txt-3)]">
              Manage Users, Groups &amp; Custom Permissions, Google Drive sync, and Master Access Keys
            </p>
          </div>
        </div>
        {!inline && (
          <button
            type="button"
            onClick={() => {
              setPendingAction(null);
              onClose();
            }}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ════════════ DESKTOP 4 TOP NAVIGATION BARS (md+ ONLY) ════════════ */}
      <div
        data-testid="admin-settings-top-tabs"
        className="hidden md:flex md:flex-wrap lg:flex-nowrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] mb-5"
      >
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`flex-1 min-w-fit flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'users'
              ? 'bg-[#0052CC] text-white shadow-xs'
              : 'text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-card)]/60'
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span>User Account &amp; Access Management</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('drive')}
          className={`flex-1 min-w-fit flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'drive'
              ? 'bg-[#0052CC] text-white shadow-xs'
              : 'text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-card)]/60'
          }`}
        >
          <Cloud className="w-3.5 h-3.5 shrink-0" />
          <span>Drive &amp; Cloud Sync</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('keys')}
          className={`flex-1 min-w-fit flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'keys'
              ? 'bg-[#0052CC] text-white shadow-xs'
              : 'text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-card)]/60'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5 shrink-0" />
          <span>Master Team Access Key Management</span>
        </button>

        <button
          type="button"
          data-testid="admin-tab-chats-config"
          onClick={() => setActiveTab('chats')}
          className={`flex-1 min-w-fit flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'chats'
              ? 'bg-[#0052CC] text-white shadow-xs'
              : 'text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-card)]/60'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>Chats Configuration</span>
        </button>
      </div>

      {/* ════════════ MOBILE OPTION A: NATIVE SETTINGS HUB (< 768px ONLY) ════════════ */}
      {mobileAdminSection === 'hub' && (
        <div
          key="mobile-admin-hub"
          data-testid="mobile-admin-settings-hub"
          className={`md:hidden px-3 py-3 space-y-3.5 ${
            mobileAdminReturnedToHub ? 'fs-drill-back' : 'fs-anim-view'
          }`}
        >
          {/* Group 1: Team & Access */}
          <div className="space-y-1.5">
            <div className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
              Team &amp; Access
            </div>
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] divide-y divide-[var(--border)] overflow-hidden shadow-2xs">
              <button
                type="button"
                data-testid="mobile-admin-hub-users"
                onClick={() => openMobileAdminSection('users')}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-left active:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[var(--txt)] leading-tight">
                    Team Users
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                    {activeUsersCount} / {MAX_TEAM_MEMBERS} active · accounts &amp; logins
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border)] text-[11px] font-mono font-bold text-[#0052CC] shrink-0">
                  {createdTeamUsers.length}
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--txt-3)] shrink-0" />
              </button>

              <button
                type="button"
                data-testid="mobile-admin-hub-groups"
                onClick={() => openMobileAdminSection('groups')}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-left active:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#EAE6FF] text-[#403294] flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[var(--txt)] leading-tight">
                    Production Groups
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                    Default keys, projects &amp; role assignments
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border)] text-[11px] font-mono font-bold text-[var(--txt-2)] shrink-0">
                  {groups.length}
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--txt-3)] shrink-0" />
              </button>

              <button
                type="button"
                data-testid="mobile-admin-hub-permissions"
                onClick={() => openMobileAdminSection('permissions')}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-left active:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#00B8D9]/15 text-[#00A3BF] flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[var(--txt)] leading-tight">
                    Permissions &amp; Roles
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                    5-stage matrix &amp; custom role presets
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border)] text-[11px] font-mono font-bold text-[var(--txt-2)] shrink-0">
                  {presets.length}
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--txt-3)] shrink-0" />
              </button>

              <button
                type="button"
                data-testid="mobile-admin-hub-keys"
                onClick={() => openMobileAdminSection('keys')}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-left active:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#FFF0B3] text-[#974F0C] flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[var(--txt)] leading-tight">
                    Master Access Keys
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                    Project-linked team join keys
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[#E3FCEF] text-[#006644] text-[10.5px] font-bold whitespace-nowrap shrink-0">
                  {accessKeys.filter((k) => k.active).length} Active
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--txt-3)] shrink-0" />
              </button>
            </div>
          </div>

          {/* Group 2: Cloud & Backups */}
          <div className="space-y-1.5">
            <div className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
              Cloud &amp; Backups
            </div>
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] divide-y divide-[var(--border)] overflow-hidden shadow-2xs">
              <button
                type="button"
                data-testid="mobile-admin-hub-drive"
                onClick={() => openMobileAdminSection('drive')}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-left active:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#E3FCEF] text-[#006644] flex items-center justify-center shrink-0">
                  <Cloud className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[var(--txt)] leading-tight">
                    Drive &amp; Cloud Sync
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                    {user && !needsAuth
                      ? 'Connected · 12h media auto-push'
                      : 'Sign in with Google Drive to sync'}
                  </div>
                </div>
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    user && !needsAuth ? 'bg-[#00875A]' : 'bg-[#FF8B00]'
                  }`}
                />
                <ChevronRight className="w-4 h-4 text-[var(--txt-3)] shrink-0" />
              </button>

              <button
                type="button"
                data-testid="mobile-admin-hub-chats"
                onClick={() => openMobileAdminSection('chats')}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-left active:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[var(--txt)] leading-tight">
                    Chats Backup &amp; Config
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                    {teamChatsArchive?.channels?.length || 0} channels · 24h auto-backup
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--txt-3)] shrink-0" />
              </button>
            </div>
          </div>

          {/* Group 3: System & Audit */}
          <div className="space-y-1.5">
            <div className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
              System &amp; Audit
            </div>
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] divide-y divide-[var(--border)] overflow-hidden shadow-2xs">
              <button
                type="button"
                data-testid="mobile-admin-hub-audit"
                onClick={() => openMobileAdminSection('audit')}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-left active:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[var(--bg-subtle)] text-[var(--txt-2)] flex items-center justify-center shrink-0 border border-[var(--border)]">
                  <Activity className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[var(--txt)] leading-tight">
                    Activity &amp; Audit Log
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                    Logins, edits, exports &amp; security trail
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border)] text-[11px] font-mono font-bold text-[var(--txt-2)] shrink-0">
                  {auditLogs.length}
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--txt-3)] shrink-0" />
              </button>

              <button
                type="button"
                data-testid="mobile-admin-hub-cleanup"
                onClick={() => openMobileAdminSection('cleanup')}
                className="w-full px-3 py-2.5 flex items-center gap-3 text-left active:bg-[#FFEBE6]/50 cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#FFEBE6] text-[#DE350B] flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[#DE350B] leading-tight">
                    System Full Cleanup
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                    Reset projects, tasks or chat logs
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[#FFEBE6] text-[#DE350B] text-[10px] font-extrabold uppercase shrink-0">
                  Wipe
                </span>
                <ChevronRight className="w-4 h-4 text-[#DE350B]/70 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════ MOBILE OPTION A: STICKY DRILL-DOWN HEADER (< 768px ONLY) ════════════ */}
      {mobileAdminSection !== 'hub' && (() => {
        const meta = mobileAdminHeaderMeta[mobileAdminSection];
        return (
          <div
            data-testid="mobile-admin-drilldown-header"
            className="fs-sticky-bar md:hidden sticky top-0 z-20 bg-[var(--bg-mid)]/95 backdrop-blur-xs border-b border-[var(--border)] px-3 py-2 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                data-testid="mobile-admin-back-to-hub"
                onClick={() => {
                  setMobileAdminReturnedToHub(true);
                  setMobileAdminSection('hub');
                }}
                aria-label="Back to Admin Menu"
                className="fs-nav-tap w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--txt-2)] cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 min-w-0">
                <h4 className="font-display text-[13.5px] font-extrabold text-[var(--txt)] truncate">
                  {meta.title}
                </h4>
                {typeof meta.count === 'number' && (
                  <span className="px-1.5 py-0.5 rounded bg-[rgba(38,132,255,0.12)] text-[#0052CC] text-[10.5px] font-mono font-bold shrink-0">
                    {meta.count}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {mobileAdminSection === 'audit' && onClearAuditLogs && auditLogs.length > 0 && (
                <button
                  type="button"
                  data-testid="mobile-admin-clear-audit"
                  onClick={onClearAuditLogs}
                  className="h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[#DE350B] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
              {onSaveChangesAndRefresh && (
                <button
                  type="button"
                  onClick={onSaveChangesAndRefresh}
                  title="Save Changes & Refresh"
                  aria-label="Save Changes & Refresh"
                  className="w-8 h-8 rounded-lg border border-[#006644]/50 bg-[#E3FCEF] text-[#006644] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
              {meta.onCreate && meta.createLabel && (
                <button
                  type="button"
                  data-testid={`mobile-admin-create-${mobileAdminSection}`}
                  onClick={meta.onCreate}
                  className="h-8 px-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{meta.createLabel}</span>
                </button>
              )}
            </div>
          </div>
        );
      })()}

      <div
        key={`admin-section-${mobileAdminSection}-${activeTab}`}
        className={
          mobileAdminSection === 'hub'
            ? 'hidden md:block fs-anim-view'
            : 'block fs-drill-forward md:fs-anim-view'
        }
      >
      {/* ════════════════════════════════════════════════════════════════════════
       * TOP BAR 1: USER ACCOUNT & ACCESS MANAGEMENT DASHBOARD
       * (Left Navigation: Users | Groups | Permission Dashboard)
       * ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'users' && (
        <div className="space-y-3 md:space-y-4">
          {/* First-Login Password Prompt Only (Account details & Switch/Sign Out live exclusively in Profile) */}
          {activeTeamSession?.mustChangePassword && (
            <div className="mx-3 md:mx-0 p-3 rounded-xl bg-[var(--bg-card)] border border-[#FFE380] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#974F0C]">
                  First Login Security: Set Your Private Password
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFFAE6] text-[#974F0C]">
                  Recommended
                </span>
              </div>
              {firstLoginPwdError && (
                <div className="text-[11px] font-semibold text-[#DE350B]">
                  {firstLoginPwdError}
                </div>
              )}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="password"
                  aria-label="New Private Password"
                  value={firstLoginNewPwd}
                  onChange={(e) => {
                    setFirstLoginNewPwd(e.target.value);
                    setFirstLoginPwdError('');
                  }}
                  placeholder="Enter new password (min 4 chars)…"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-[#DFE1E6] text-xs font-semibold text-[#172B4D] focus:outline-none focus:border-[#0052CC]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (firstLoginNewPwd.trim().length < 4) {
                      setFirstLoginPwdError(
                        'New password must be at least 4 characters.'
                      );
                      return;
                    }
                    onCompleteFirstLoginPasswordChange(firstLoginNewPwd.trim());
                    setFirstLoginNewPwd('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                >
                  Save New Password
                </button>
                <button
                  type="button"
                  onClick={() => onCompleteFirstLoginPasswordChange(null)}
                  className="px-3 py-1.5 rounded-lg border border-[#DFE1E6] bg-gray-50 hover:bg-gray-100 text-[#42526E] text-xs font-semibold cursor-pointer"
                >
                  Keep Current
                </button>
              </div>
            </div>
          )}

          {/* ───────── SPLIT WORKSPACE: SMALL LEFT NAVIGATION + TOPIC CONTENT ───────── */}
          <div className="flex flex-col md:flex-row gap-3 md:gap-4 items-start">
            {/* Desktop Left Navigation Sidebar (Sticky while scrolling Users / Audit Logs) */}
            <aside
              data-testid="admin-access-control-sidebar"
              className="hidden md:flex md:flex-col w-full md:w-56 lg:w-60 shrink-0 md:sticky md:top-4 md:self-start bg-[var(--bg-input)] border border-[var(--border)] rounded-xl p-2 gap-1"
            >
              <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                Access Control Topics
              </div>
              <button
                type="button"
                onClick={() => setSubTopic('users')}
                className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  subTopic === 'users'
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-card)]'
                }`}
              >
                <span className="flex items-center gap-1.5 md:gap-2">
                  <Users className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                  <span>Users</span>
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-extrabold ${
                    subTopic === 'users'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-card)] text-[#0052CC]'
                  }`}
                >
                  {createdTeamUsers.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSubTopic('groups')}
                className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  subTopic === 'groups'
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-card)]'
                }`}
              >
                <span className="flex items-center gap-1.5 md:gap-2">
                  <Layers className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                  <span>Groups</span>
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-extrabold ${
                    subTopic === 'groups'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-card)] text-[#0052CC]'
                  }`}
                >
                  {groups.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSubTopic('permissions')}
                className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  subTopic === 'permissions'
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-card)]'
                }`}
              >
                <span className="flex items-center gap-1.5 md:gap-2">
                  <Shield className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                  <span className="md:hidden">Permissions</span>
                  <span className="hidden md:inline">Permission Dashboard</span>
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-extrabold ${
                    subTopic === 'permissions'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-card)] text-[#0052CC]'
                  }`}
                >
                  {presets.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSubTopic('audit')}
                className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  subTopic === 'audit'
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-card)]'
                }`}
              >
                <span className="flex items-center gap-1.5 md:gap-2">
                  <Activity className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                  <span className="md:hidden">Audit Log</span>
                  <span className="hidden md:inline">Activity &amp; Audit Log</span>
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-extrabold ${
                    subTopic === 'audit'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-card)] text-[#0052CC]'
                  }`}
                >
                  {auditLogs.length}
                </span>
              </button>

              <button
                type="button"
                data-testid="subtopic-btn-cleanup"
                onClick={() => setSubTopic('cleanup')}
                className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  subTopic === 'cleanup'
                    ? 'bg-[#DE350B] text-white shadow-xs'
                    : 'text-[#DE350B] hover:bg-[#FFEBE6]'
                }`}
              >
                <span className="flex items-center gap-1.5 md:gap-2">
                  <Trash2 className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                  <span className="md:hidden">Cleanup</span>
                  <span className="hidden md:inline">System Full Cleanup</span>
                </span>
                <span
                  className={`text-[9.5px] px-1.5 py-0.5 rounded font-mono font-extrabold uppercase ${
                    subTopic === 'cleanup'
                      ? 'bg-white/20 text-white'
                      : 'bg-[#FFEBE6] text-[#DE350B]'
                  }`}
                >
                  Wipe
                </span>
              </button>
            </aside>

            {/* Right Content Area */}
            <div className="flex-1 w-full min-w-0 space-y-4">
              {/* ══════════ TOPIC 1: USERS ══════════ */}
              {subTopic === 'users' && (
                <div className="p-3 md:p-4 md:rounded-xl md:bg-[var(--bg-input)] md:border md:border-[var(--border)] space-y-3 md:space-y-4">
                  {/* Desktop Users Header + Create User Button (Mobile uses compact sticky drill-down bar) */}
                  <div className="hidden md:flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-display text-sm font-extrabold text-[var(--txt)]">
                          Team Users ({createdTeamUsers.length})
                        </h4>
                        <span className="text-[10.5px] font-bold text-[#0052CC] bg-[#DEEBFF] px-2 py-0.5 rounded whitespace-nowrap">
                          {activeUsersCount} / {MAX_TEAM_MEMBERS} Active
                        </span>
                        {isCloudSyncLive && (
                          <span
                            data-testid="cloud-sync-live-badge"
                            className="text-[10.5px] font-bold text-[#006644] bg-[#E3FCEF] px-2 py-0.5 rounded whitespace-nowrap"
                          >
                            Cloud Sync Live
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--txt-3)] mt-0.5">
                        Create team user accounts, assign group / key / permissions, and trigger Gmail credentials.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {onSaveChangesAndRefresh && (
                        <button
                          type="button"
                          onClick={onSaveChangesAndRefresh}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#006644] bg-[#E3FCEF] hover:brightness-95 text-[#006644] text-xs font-extrabold shadow-xs cursor-pointer shrink-0"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Save Changes &amp; Refresh</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={openCreateUserPopup}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Create User</span>
                      </button>
                    </div>
                  </div>

                  {/* Cross-Device Cloud Sync Status Banner (Visible on BOTH Mobile and Desktop when not Google-authenticated) */}
                  {!isCloudSyncLive && (
                    <div
                      data-testid="cloud-sync-offline-banner"
                      className="p-3 rounded-xl border border-[#FFAB00]/60 bg-[#FFFAE6] dark:bg-[#2B220B] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <AlertTriangle className="w-4 h-4 text-[#FF8B00] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#172B4D] dark:text-[#FFDD80]">
                            Cross-Device Cloud Sync Offline on This Device
                          </div>
                          <p className="text-[11px] text-[#42526E] dark:text-[#D6C79A] mt-0.5 leading-snug">
                            Users created right now are saved only on this device. Connect your Master Google Account once here so Mobile &amp; Desktop sync live and new accounts can log in from any device.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="btn-connect-google-cloud-sync"
                        disabled={isLoggingIn}
                        onClick={() => {
                          void onGoogleLogin();
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap disabled:opacity-50"
                      >
                        <Cloud className="w-3.5 h-3.5" />
                        <span>{isLoggingIn ? 'Connecting...' : 'Connect Google for Cloud Sync'}</span>
                      </button>
                    </div>
                  )}

                  {/* Newly Created / Selected User Details & Email Trigger Card */}
                  {latestCreatedResult &&
                    (() => {
                      const liveUser =
                        createdTeamUsers.find(
                          (u) =>
                            u.userId.toUpperCase() ===
                            latestCreatedResult.user.userId.toUpperCase()
                        ) || latestCreatedResult.user;
                      const liveLoginLink = buildTeamUserLoginLink(
                        PUBLIC_SHARED_APP_URL,
                        liveUser
                      );
                      const liveEmailDraft = buildTeamUserEmailDraft({
                        studioName,
                        masterEmail: user?.email || MASTER_ADMIN_EMAIL,
                        user: liveUser,
                        loginLink: liveLoginLink,
                        linkedProjectsLabel: getKeyProjectNames(
                          liveUser.accessKey,
                          liveUser.allowedProjectIds
                        ),
                      });
                      return (
                        <div className="p-3.5 rounded-xl bg-[#DEEBFF] border border-[#B3D4FF] space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-extrabold text-[#172B4D]">
                              User Details: {liveUser.displayName} (
                              <span className="font-mono text-[#0052CC]">
                                {liveUser.userId}
                              </span>{' '}
                              &bull;{' '}
                              {liveUser.permissionPresetName ||
                                (
                                  TEAM_PERMISSION_SPECS[liveUser.permission] ||
                                  TEAM_PERMISSION_SPECS.view
                                ).label}
                              )
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded bg-white text-[#0052CC]">
                                &bull; Team Access Key: {liveUser.accessKey}
                              </span>
                              <button
                                type="button"
                                onClick={() => setLatestCreatedResult(null)}
                                aria-label="Dismiss user details card"
                                className="p-1 rounded text-[#42526E] hover:text-[#172B4D] cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[11px] bg-white/95 rounded-lg p-2.5 border border-[#B3D4FF] text-[#172B4D]">
                            <div>
                              <span className="text-[#42526E]">User ID:</span>{' '}
                              <strong className="font-mono">{liveUser.userId}</strong>
                            </div>
                            <div>
                              <span className="text-[#42526E]">Password:</span>{' '}
                              <strong className="font-mono">
                                {liveUser.tempPassword || '(Set by user)'}
                              </strong>
                            </div>
                            <div>
                              <span className="text-[#42526E]">
                                &bull; Team Access Key:
                              </span>{' '}
                              <strong className="font-mono text-[#0052CC]">
                                {liveUser.accessKey}
                              </strong>
                            </div>
                            <div>
                              <span className="text-[#42526E]">Group:</span>{' '}
                              <strong>
                                {liveUser.groupName || 'General Studio Team'}
                              </strong>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 bg-white border border-[#B3D4FF] rounded-lg px-2.5 py-1.5">
                            <Link2 className="w-3.5 h-3.5 text-[#0052CC] shrink-0" />
                            <input
                              type="text"
                              readOnly
                              aria-label="Generated User Login Link"
                              value={liveLoginLink}
                              className="w-full bg-transparent text-[11px] font-mono text-[#172B4D] focus:outline-none"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={liveEmailDraft.gmailComposeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold no-underline"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Send Credentials via Gmail</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>

                            <a
                              href={liveEmailDraft.mailtoUrl}
                              target="_top"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-[#0052CC] text-[#0052CC] text-xs font-bold no-underline"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Open Mail App</span>
                            </a>

                            <button
                              type="button"
                              onClick={() =>
                                handleCopyCredentials(liveUser, liveLoginLink)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-[#B3D4FF] text-[#172B4D] text-xs font-bold cursor-pointer"
                            >
                              {copiedUserCredId === liveUser.userId ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#006644]" />
                                  <span className="text-[#006644]">
                                    Copied Details &amp; Link!
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-[#0052CC]" />
                                  <span>Copy Details &amp; Link</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                  {/* Users List */}
                  <div className="space-y-2.5">
                    {createdTeamUsers.map((u) => {
                      const loginLink = buildTeamUserLoginLink(
                        PUBLIC_SHARED_APP_URL,
                        u
                      );
                      const draft = buildTeamUserEmailDraft({
                        studioName,
                        masterEmail: user?.email || MASTER_ADMIN_EMAIL,
                        user: u,
                        loginLink,
                        linkedProjectsLabel: getKeyProjectNames(
                          u.accessKey,
                          u.allowedProjectIds
                        ),
                      });
                      const userKeyOptions = ensureAccessKeyOptionsForUser(
                        accessKeys,
                        u.accessKey
                      );
                      const isSuspended = u.status === 'suspended';
                      const isGuest = isGuestAccountOrSession(u);
                      const isExpiredGuest = isGuest && isGuestUserExpired(u);
                      const userBadgeSpec = getUserTypeLabelAndColors({
                        userName: u.displayName,
                        userId: u.userId,
                        role: u.role,
                        accountType: isGuest ? 'guest' : 'team',
                      });
                      return (
                        <React.Fragment key={u.userId}>
                        {/* ── Mobile Compact Team User Card (< 768px) ── */}
                        <div
                          data-testid={`mobile-user-card-${u.userId}`}
                          className={`md:hidden flex flex-col gap-2 p-3 rounded-xl border ${
                            isSuspended || isExpiredGuest
                              ? 'bg-[var(--bg-input)] border-[var(--border)] opacity-80'
                              : 'bg-[var(--bg-card)] border-[var(--border)]'
                          }`}
                        >
                          {/* Row 1: Avatar + Name/Role + ID Pill + Edit */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border ${
                                  isGuest
                                    ? 'bg-[#FFE2BD] text-[#974F0C] border-[#FF8B00]/40'
                                    : 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                }`}
                              >
                                {(u.displayName || 'U').slice(0, 1).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13px] font-extrabold text-[var(--txt)] truncate leading-tight">
                                  {u.displayName}
                                </div>
                                <div className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                                  {u.role}
                                  {u.groupName && !isGuest ? ` · ${u.groupName}` : ''}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded whitespace-nowrap ${
                                  isGuest
                                    ? 'bg-[#FFE2BD] text-[#974F0C]'
                                    : 'bg-[#DEEBFF] text-[#0052CC]'
                                }`}
                              >
                                {u.userId}
                              </span>
                              <button
                                type="button"
                                onClick={() => openEditUserPopup(u)}
                                aria-label={`Edit user ${u.displayName}`}
                                className="h-7 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[10.5px] font-bold text-[var(--txt-2)] flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                            </div>
                          </div>

                          {/* Optional Compact Status Pills (Guest / Expired / Suspended) */}
                          {(isGuest || isSuspended) && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isGuest && (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#FFE2BD] text-[#974F0C] border border-[#FF8B00]/50 whitespace-nowrap">
                                  Guest · Read-Only
                                </span>
                              )}
                              {isGuest && u.expiresAtIso && (
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded whitespace-nowrap ${
                                    isExpiredGuest
                                      ? 'bg-[#FFEBE6] text-[#DE350B] border border-[#FFBDAD]'
                                      : 'bg-[#FFFAE6] text-[#FF8B00] border border-[#FFE380]'
                                  }`}
                                >
                                  <Calendar className="w-2.5 h-2.5" />
                                  {isExpiredGuest
                                    ? `Expired (${u.expiresAtIso.slice(0, 10)})`
                                    : `Exp: ${u.expiresAtIso.slice(0, 10)}`}
                                </span>
                              )}
                              {isSuspended && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFEBE6] text-[#DE350B] whitespace-nowrap">
                                  Suspended
                                </span>
                              )}
                            </div>
                          )}

                          {/* Row 2: Clean 2-Line Credentials Box */}
                          <div className="rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-divider)] px-2.5 py-1.5 space-y-0.5 text-[11px] font-mono">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[var(--txt-3)] truncate">{u.email}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[var(--txt-3)] truncate">
                                Pwd:{' '}
                                <strong className="text-[var(--txt)]">
                                  {u.tempPassword || 'Private'}
                                </strong>
                              </span>
                              <span className="text-[10px] text-[#0052CC] font-bold truncate shrink-0 max-w-[48%]">
                                {getKeyProjectNames(u.accessKey, u.allowedProjectIds)}
                              </span>
                            </div>
                          </div>

                          {/* Row 3: 2-Column Role & Key Selectors */}
                          <div className="grid grid-cols-2 gap-1.5">
                            {isGuest ? (
                              <div className="px-2 py-1.5 rounded-lg text-[10.5px] font-extrabold border border-[#C0B6F2] bg-[#EAE6FF] text-[#403294] flex items-center justify-center truncate">
                                Read-Only Locked
                              </div>
                            ) : (
                              <select
                                aria-label={`Mobile Permission for ${u.displayName}`}
                                value={
                                  u.permissionPresetId ||
                                  presets.find((p) => p.baseLevel === u.permission)?.id ||
                                  'perm-level-1'
                                }
                                onChange={(e) => {
                                  const selectedPreset = presets.find(
                                    (p) => p.id === e.target.value
                                  );
                                  if (!selectedPreset) return;
                                  onUpdateTeamUserPermission(
                                    u.userId,
                                    selectedPreset.baseLevel,
                                    {
                                      id: selectedPreset.id,
                                      name: selectedPreset.name,
                                    }
                                  );
                                }}
                                className="w-full min-w-0 px-2 py-1.5 rounded-lg text-[11px] font-bold border border-[var(--border)] bg-[var(--bg-input)] text-[var(--txt)] cursor-pointer truncate"
                              >
                                {presets.some((p) => !p.isSystemDefault) && (
                                  <optgroup label="Custom Roles">
                                    {presets
                                      .filter((p) => !p.isSystemDefault)
                                      .map((p) => (
                                        <option key={p.id} value={p.id}>
                                          {p.name}
                                        </option>
                                      ))}
                                  </optgroup>
                                )}
                                <optgroup label="Built-In Presets">
                                  {presets
                                    .filter((p) => p.isSystemDefault)
                                    .map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.name}
                                      </option>
                                    ))}
                                </optgroup>
                              </select>
                            )}

                            {onUpdateTeamUserAccessKey ? (
                              <select
                                aria-label={`Mobile Access Key for ${u.displayName}`}
                                value={u.accessKey}
                                onChange={(e) =>
                                  onUpdateTeamUserAccessKey(u.userId, e.target.value)
                                }
                                className="w-full min-w-0 px-2 py-1.5 rounded-lg font-mono text-[11px] font-bold border border-[var(--border)] bg-[var(--bg-input)] text-[#0052CC] cursor-pointer truncate"
                              >
                                {userKeyOptions.map((k) => (
                                  <option key={k.keyCode} value={k.keyCode}>
                                    {k.keyCode}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <div className="px-2 py-1.5 rounded-lg font-mono text-[11px] font-bold border border-[var(--border)] bg-[var(--bg-input)] text-[#0052CC] truncate">
                                {u.accessKey}
                              </div>
                            )}
                          </div>

                          {/* Row 4: Single-Row Footer Action Bar (Zero Orphan Buttons) */}
                          <div className="flex items-center justify-between gap-1 pt-2 border-t border-[var(--border-divider)]">
                            <div className="flex items-center gap-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => handleShowUserCredentialsBanner(u)}
                                className="h-7 px-2 rounded-md bg-[#DEEBFF] text-[#0052CC] text-[10.5px] font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap"
                              >
                                <Mail className="w-3 h-3 shrink-0" />
                                <span>Details</span>
                              </button>
                              <a
                                href={draft.gmailComposeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-7 px-2 rounded-md border border-[#B3D4FF] bg-[var(--bg-card)] text-[#0052CC] text-[10.5px] font-bold no-underline flex items-center gap-1 whitespace-nowrap"
                              >
                                <Send className="w-3 h-3 shrink-0" />
                                <span>Gmail</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopyCredentials(u, loginLink)}
                                className="h-7 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[10.5px] font-bold text-[var(--txt-2)] cursor-pointer flex items-center gap-1 whitespace-nowrap"
                              >
                                {copiedUserCredId === u.userId ? (
                                  <Check className="w-3 h-3 text-[#006644] shrink-0 fs-copy-check-pop" />
                                ) : (
                                  <Copy className="w-3 h-3 shrink-0" />
                                )}
                                <span>Copy</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onResetTeamUserPassword(u.userId)}
                                title="Reset Temporary Password"
                                aria-label={`Reset password for ${u.displayName}`}
                                className="w-7 h-7 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[var(--txt-2)] flex items-center justify-center cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleTeamUserStatus(u.userId)}
                                title={isSuspended ? 'Re-activate user' : 'Suspend user login'}
                                aria-label={isSuspended ? `Activate ${u.displayName}` : `Suspend ${u.displayName}`}
                                className={`w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer ${
                                  isSuspended
                                    ? 'border-[#ABF5D1] bg-[#E3FCEF] text-[#006644]'
                                    : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--txt-3)]'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTeamUserAccount(u.userId)}
                                title="Delete user account"
                                aria-label={`Delete user ${u.displayName}`}
                                className="w-7 h-7 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[#DE350B] flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* ── Desktop Team User Card (>= 768px — Streamlined 2-Column Layout) ── */}
                        <div
                          data-testid={`desktop-team-user-card-${u.userId}`}
                          className={`hidden md:flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                            isSuspended || isExpiredGuest
                              ? 'bg-[var(--bg-input)] border-[var(--border)] opacity-75'
                              : 'bg-[var(--bg-card)] border-[var(--border)] hover:border-[#0052CC]/35'
                          }`}
                        >
                          {/* Left Column: Identity, Role, Status & Credentials Metadata */}
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13px] font-extrabold text-[var(--txt)] truncate max-w-[200px]">
                                {u.displayName}
                              </span>
                              <span className="text-[11px] font-semibold text-[var(--txt-3)] whitespace-nowrap">
                                {u.role}
                              </span>
                              <span
                                className={`font-mono text-[10.5px] font-extrabold px-1.5 py-0.5 rounded whitespace-nowrap ${
                                  isGuest
                                    ? 'bg-[#FFE2BD] text-[#974F0C]'
                                    : 'bg-[#DEEBFF] text-[#0052CC]'
                                }`}
                              >
                                {u.userId}
                              </span>
                              <span
                                data-testid={`user-type-badge-${u.userId}`}
                                className="text-[10px] font-bold px-2 py-0.5 rounded border whitespace-nowrap"
                                style={{
                                  backgroundColor: userBadgeSpec.bgColor,
                                  color: userBadgeSpec.textColor,
                                  borderColor: userBadgeSpec.borderColor,
                                }}
                              >
                                {isGuest ? 'Guest · Read-Only' : 'Team'}
                              </span>
                              {u.groupName && !isGuest && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt-2)] whitespace-nowrap">
                                  {u.groupName}
                                </span>
                              )}
                              {isGuest && u.expiresAtIso && (
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                                    isExpiredGuest
                                      ? 'bg-[#FFEBE6] text-[#DE350B] border border-[#FFBDAD]'
                                      : 'bg-[#FFFAE6] text-[#FF8B00] border border-[#FFE380]'
                                  }`}
                                >
                                  <Calendar className="w-3 h-3" />
                                  {isExpiredGuest
                                    ? `Expired (${u.expiresAtIso.slice(0, 10)})`
                                    : `Exp ${u.expiresAtIso.slice(0, 10)}`}
                                </span>
                              )}
                              {isSuspended && (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#FFEBE6] text-[#DE350B] whitespace-nowrap">
                                  SUSPENDED
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--txt-3)] font-mono truncate">
                              <span>{u.email}</span>
                              <span className="mx-1.5 opacity-50">&middot;</span>
                              <span>
                                Pwd:{' '}
                                <strong className="text-[var(--txt-2)]">
                                  {u.tempPassword || 'Private'}
                                </strong>
                              </span>
                              <span className="mx-1.5 opacity-50">&middot;</span>
                              <span className="font-sans text-[var(--txt-2)]">
                                {getKeyProjectNames(u.accessKey, u.allowedProjectIds)}
                              </span>
                            </div>
                          </div>

                          {/* Right Column: Role/Key Controls + Grouped Actions */}
                          <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 pt-2 xl:pt-0 border-t xl:border-t-0 border-[var(--border-divider)] shrink-0">
                            {/* Role / Key Selectors */}
                            <div className="flex items-center gap-1.5">
                              {isGuest ? (
                                <span className="px-2 py-1 rounded-md text-[10.5px] font-extrabold border border-[#C0B6F2] bg-[#EAE6FF] text-[#403294] whitespace-nowrap">
                                  Read-Only Lock
                                </span>
                              ) : (
                                <select
                                  aria-label={`Permission for ${u.displayName}`}
                                  value={
                                    u.permissionPresetId ||
                                    presets.find((p) => p.baseLevel === u.permission)?.id ||
                                    'perm-level-1'
                                  }
                                  onChange={(e) => {
                                    const selectedPreset = presets.find(
                                      (p) => p.id === e.target.value
                                    );
                                    if (!selectedPreset) return;
                                    onUpdateTeamUserPermission(
                                      u.userId,
                                      selectedPreset.baseLevel,
                                      {
                                        id: selectedPreset.id,
                                        name: selectedPreset.name,
                                      }
                                    );
                                  }}
                                  className="h-7 px-2 rounded-md text-[11px] font-bold border border-[var(--border)] bg-[var(--bg-input)] text-[var(--txt)] cursor-pointer max-w-[165px]"
                                >
                                  {presets.some((p) => !p.isSystemDefault) && (
                                    <optgroup label="Custom Roles">
                                      {presets
                                        .filter((p) => !p.isSystemDefault)
                                        .map((p) => (
                                          <option key={p.id} value={p.id}>
                                            {p.name}
                                          </option>
                                        ))}
                                    </optgroup>
                                  )}
                                  <optgroup label="Built-In Presets">
                                    {presets
                                      .filter((p) => p.isSystemDefault)
                                      .map((p) => (
                                        <option key={p.id} value={p.id}>
                                          {p.name}
                                        </option>
                                      ))}
                                  </optgroup>
                                </select>
                              )}

                              {onUpdateTeamUserAccessKey && (
                                <select
                                  aria-label={`Access Key for ${u.displayName}`}
                                  value={u.accessKey}
                                  onChange={(e) =>
                                    onUpdateTeamUserAccessKey(u.userId, e.target.value)
                                  }
                                  className="h-7 px-2 rounded-md font-mono text-[11px] font-bold border border-[var(--border)] bg-[var(--bg-input)] text-[#0052CC] cursor-pointer max-w-[135px]"
                                >
                                  {userKeyOptions.map((k) => (
                                    <option key={k.keyCode} value={k.keyCode}>
                                      {k.keyCode}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>

                            {/* Primary Quick Actions */}
                            <div className="flex items-center gap-1 xl:pl-2 xl:border-l border-[var(--border-divider)]">
                              <button
                                type="button"
                                onClick={() => openEditUserPopup(u)}
                                title="Edit user details, group & permission"
                                aria-label={`Edit user ${u.displayName}`}
                                className="h-7 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[10.5px] font-bold text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleShowUserCredentialsBanner(u)}
                                title="View credentials & trigger email options"
                                className="h-7 px-2 rounded-md bg-[#DEEBFF] text-[#0052CC] hover:bg-[#0052CC] hover:text-white text-[10.5px] font-bold cursor-pointer flex items-center gap-1"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Email</span>
                              </button>

                              <a
                                href={draft.gmailComposeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Send login credentials via Gmail"
                                className="h-7 px-2 rounded-md border border-[#B3D4FF] bg-white text-[#0052CC] hover:bg-[#0052CC] hover:text-white text-[10.5px] font-bold no-underline flex items-center gap-1"
                              >
                                <Send className="w-3 h-3" />
                                <span>Gmail</span>
                              </a>

                              <button
                                type="button"
                                onClick={() => handleCopyCredentials(u, loginLink)}
                                title="Copy User ID, Password, Team Access Key & Login Link"
                                className="h-7 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[10.5px] font-bold text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer flex items-center gap-1"
                              >
                                {copiedUserCredId === u.userId ? (
                                  <Check className="w-3 h-3 text-[#006644]" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>Copy</span>
                              </button>
                            </div>

                            {/* Compact Account Utility Strip (Reset / Suspend / Delete) */}
                            <div className="flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-input)] p-0.5 gap-0.5">
                              <button
                                type="button"
                                onClick={() => onResetTeamUserPassword(u.userId)}
                                title="Reset Temporary Password"
                                aria-label={`Reset password for ${u.displayName}`}
                                className="w-6 h-6 rounded flex items-center justify-center text-[var(--txt-2)] hover:text-[#0052CC] hover:bg-[var(--bg-card)] cursor-pointer transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => onToggleTeamUserStatus(u.userId)}
                                title={
                                  isSuspended ? 'Re-activate user' : 'Suspend user login'
                                }
                                aria-label={
                                  isSuspended
                                    ? `Activate ${u.displayName}`
                                    : `Suspend ${u.displayName}`
                                }
                                className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer transition-colors ${
                                  isSuspended
                                    ? 'bg-[#E3FCEF] text-[#006644]'
                                    : 'text-[var(--txt-3)] hover:text-[#FF8B00] hover:bg-[var(--bg-card)]'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => onDeleteTeamUserAccount(u.userId)}
                                title="Delete user account"
                                aria-label={`Delete user ${u.displayName}`}
                                className="w-6 h-6 rounded flex items-center justify-center text-[var(--txt-3)] hover:text-[#DE350B] hover:bg-[#FFEBE6] cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ══════════ TOPIC 2: GROUPS ══════════ */}
              {subTopic === 'groups' && (
                <div className="p-3 md:p-4 md:rounded-xl md:bg-[var(--bg-input)] md:border md:border-[var(--border)] space-y-3 md:space-y-4">
                  <div className="hidden md:flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm font-extrabold text-[var(--txt)]">
                        Production Groups ({groups.length})
                      </h4>
                      <p className="text-xs text-[var(--txt-3)] mt-0.5">
                        Each Group sets a default Team Access Key, Linked Projects, and Permission Level when creating users.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {onSaveChangesAndRefresh && (
                        <button
                          type="button"
                          onClick={onSaveChangesAndRefresh}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#006644] bg-[#E3FCEF] hover:brightness-95 text-[#006644] text-xs font-extrabold shadow-xs cursor-pointer shrink-0"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Save Changes &amp; Refresh</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={openCreateGroupModal}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create Group</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {groups.map((grp) => {
                      const memberCount = createdTeamUsers.filter(
                        (u) =>
                          u.groupId === grp.id ||
                          (u.groupName &&
                            u.groupName.toLowerCase() === grp.name.toLowerCase())
                      ).length;
                      const permSpec =
                        TEAM_PERMISSION_SPECS[grp.defaultPermission] ||
                        TEAM_PERMISSION_SPECS.view;
                      const linkedProjects = projects.filter((p) =>
                        grp.projectIds.includes(p.id)
                      );
                      return (
                        <React.Fragment key={grp.id}>
                        {/* ── Mobile Compact Production Group Card (< 768px) ── */}
                        <div
                          data-testid={`mobile-group-card-${grp.id}`}
                          className="md:hidden p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] space-y-2"
                        >
                          {/* Row 1: Group Name + Member Count | Edit + Delete */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-display text-[13px] font-extrabold text-[var(--txt)] truncate leading-tight">
                                {grp.name}
                              </div>
                              <div className="text-[10.5px] font-semibold text-[var(--txt-3)] mt-0.5">
                                {memberCount} {memberCount === 1 ? 'member' : 'members'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditGroupModal(grp)}
                                aria-label={`Edit group ${grp.name}`}
                                className="h-7 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[10.5px] font-bold text-[var(--txt-2)] cursor-pointer flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              {groups.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveGroup(grp.id)}
                                  aria-label={`Delete group ${grp.name}`}
                                  className="w-7 h-7 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[#DE350B] flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Row 2: Single Meta Strip (Role + Key) */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className="text-[10px] font-extrabold px-2 py-0.5 rounded whitespace-nowrap"
                              style={{
                                backgroundColor: permSpec.bg,
                                color: permSpec.text,
                              }}
                            >
                              {permSpec.label}
                            </span>
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] whitespace-nowrap">
                              {grp.defaultAccessKey}
                            </span>
                          </div>

                          {/* Row 3: Compact 2-Line Description */}
                          {grp.description && (
                            <p className="text-[11.5px] text-[var(--txt-3)] leading-snug line-clamp-2">
                              {grp.description}
                            </p>
                          )}

                          {/* Row 4: Uniform 2-Col Default Projects Grid */}
                          {linkedProjects.length > 0 && (
                            <div className="pt-2 border-t border-[var(--border-divider)] space-y-1.5">
                              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                                Default Projects ({linkedProjects.length})
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                {linkedProjects.map((proj) => (
                                  <span
                                    key={proj.id}
                                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--bg-input)] border border-[var(--border)] text-[10.5px] font-bold text-[var(--txt)] min-w-0"
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ background: proj.color }}
                                    />
                                    <span className="truncate">{proj.name}</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* ── Desktop Production Group Card (>= 768px — Untouched) ── */}
                        <div
                          className="hidden md:flex p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-display text-xs sm:text-sm font-extrabold text-[var(--txt)]">
                                {grp.name}
                              </span>
                              <span
                                className="text-[10px] font-extrabold px-2 py-0.5 rounded"
                                style={{
                                  backgroundColor: permSpec.bg,
                                  color: permSpec.text,
                                }}
                              >
                                {permSpec.label}
                              </span>
                              <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                                Key: {grp.defaultAccessKey}
                              </span>
                              <span className="text-[11px] font-semibold text-[var(--txt-3)]">
                                &middot; {memberCount} member(s)
                              </span>
                            </div>
                            <p className="text-xs text-[var(--txt-3)]">
                              {grp.description}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap pt-1">
                              <span className="text-[10.5px] font-bold text-[var(--txt-3)]">
                                Default Projects:
                              </span>
                              {linkedProjects.map((proj) => (
                                  <span
                                    key={proj.id}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[10.5px] font-bold text-[var(--txt)]"
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full"
                                      style={{ background: proj.color }}
                                    />
                                    <span>{proj.name}</span>
                                  </span>
                                ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditGroupModal(grp)}
                              aria-label={`Edit group ${grp.name}`}
                              className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            {groups.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveGroup(grp.id)}
                                aria-label={`Delete group ${grp.name}`}
                                className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[#DE350B] hover:bg-[#FFEBE6] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ══════════ TOPIC 3: PERMISSION DASHBOARD ══════════ */}
              {subTopic === 'permissions' && (
                <div className="p-3 md:p-4 md:rounded-xl md:bg-[var(--bg-input)] md:border md:border-[var(--border)] space-y-3 md:space-y-4">
                  <div className="hidden md:flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm font-extrabold text-[var(--txt)]">
                        Permission Dashboard ({presets.length} Built-In &amp; Custom Roles)
                      </h4>
                      <p className="text-xs text-[var(--txt-3)] mt-0.5">
                        Configure Stage &amp; Shoot Sub-Tab Matrix, Team Chats Access, Activities Scope, Contact PII Masking, and 8 Action Capabilities.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {onSaveChangesAndRefresh && (
                        <button
                          type="button"
                          onClick={onSaveChangesAndRefresh}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#006644] bg-[#E3FCEF] hover:brightness-95 text-[#006644] text-xs font-extrabold shadow-xs cursor-pointer shrink-0"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Save Changes &amp; Refresh</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={openCreatePermissionModal}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create Custom Role</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {presets.map((preset) => {
                      const baseSpec =
                        TEAM_PERMISSION_SPECS[preset.baseLevel] ||
                        TEAM_PERMISSION_SPECS.view;
                      const fullCaps = {
                        ...getCapabilitiesForBaseLevel(preset.baseLevel),
                        ...preset.capabilities,
                      };
                      const capList = [
                        { key: 'View', on: fullCaps.canView },
                        { key: 'Create (+)', on: fullCaps.canCreate },
                        { key: 'Edit', on: fullCaps.canEdit },
                        { key: 'Delete', on: fullCaps.canDelete },
                        { key: 'Lock / Unlock', on: fullCaps.canLockUnlock },
                        { key: 'Export / Print', on: fullCaps.canExport ?? preset.baseLevel !== 'view' },
                        { key: 'Share to Chat', on: (preset.chatAccess !== 'hidden' && preset.chatAccess !== 'read_only') && (fullCaps.canShareToChat ?? preset.baseLevel !== 'view') },
                        { key: 'Copy Clipboard', on: fullCaps.canCopyClipboard ?? preset.baseLevel !== 'view' },
                      ];
                      const stgMap =
                        preset.stageAccess ||
                        getDefaultStageAccessForBaseLevel(
                          preset.baseLevel,
                          preset.allowedStages
                        );
                      const shootMap =
                        preset.shootSubTabAccess ||
                        getDefaultShootSubTabAccess(stgMap.shoot);
                      const chatLvl =
                        preset.chatAccess ||
                        (preset.baseLevel === 'full'
                          ? 'channel_manager'
                          : preset.baseLevel === 'view'
                          ? 'read_only'
                          : 'post_dm');
                      const chatLabel =
                        chatLvl === 'channel_manager'
                          ? 'Chats: Channel Manager'
                          : chatLvl === 'post_dm'
                          ? `Chats: Post${preset.allowChatDms === false ? ' (No DMs)' : ' & DM'}${preset.allowChatAnnouncements ? ' + Announce' : ''}`
                          : chatLvl === 'read_only'
                          ? 'Chats: Read-Only'
                          : 'Chats: Hidden';
                      const actScope =
                        preset.activitiesScope ||
                        (preset.baseLevel === 'full' ? 'team_manager' : 'own');
                      const actLabel =
                        actScope === 'team_manager'
                          ? 'Activities: All Team'
                          : actScope === 'own'
                          ? 'Activities: Own Only'
                          : 'Activities: Disabled';

                      const enabledCapsCount = capList.filter((c) => c.on).length;
                      const isMobileExpanded = !!expandedMobileRoleIds[preset.id];
                      const shortChatLabel =
                        chatLvl === 'channel_manager'
                          ? 'Chat: Manager'
                          : chatLvl === 'post_dm'
                          ? 'Chat: Post & DM'
                          : chatLvl === 'read_only'
                          ? 'Chat: Read-Only'
                          : 'Chat: Hidden';

                      return (
                        <React.Fragment key={preset.id}>
                        {/* ── Mobile Collapsible Role Card (< 768px) ── */}
                        <div
                          data-testid={`mobile-role-card-${preset.id}`}
                          className="md:hidden rounded-xl bg-[var(--bg-card)] border border-[var(--border)] overflow-hidden"
                        >
                          <div className="p-3 space-y-2">
                            {/* Row 1: Role Name + Type Pill | Duplicate / Customize / Delete */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-display text-[13px] font-extrabold text-[var(--txt)] leading-tight">
                                    {preset.name}
                                  </span>
                                  {preset.isSystemDefault ? (
                                    <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#EAE6FF] text-[#403294] whitespace-nowrap">
                                      Built-In
                                    </span>
                                  ) : (
                                    <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#E3FCEF] text-[#006644] whitespace-nowrap">
                                      Custom
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openDuplicatePermissionModal(preset)}
                                  aria-label={`Duplicate permission ${preset.name}`}
                                  title="Duplicate role"
                                  className="w-7 h-7 rounded-md border border-[#C0B6F2] bg-[#EAE6FF]/60 text-[#403294] flex items-center justify-center cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditPermissionModal(preset)}
                                  aria-label={`Edit permission ${preset.name}`}
                                  className="h-7 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[10.5px] font-bold text-[var(--txt-2)] cursor-pointer flex items-center gap-1"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                                {!preset.isSystemDefault && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePermissionPreset(preset.id)}
                                    aria-label={`Delete permission ${preset.name}`}
                                    className="w-7 h-7 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[#DE350B] flex items-center justify-center cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Row 2: 1-Line Clamped Description */}
                            <p className="text-[11.5px] text-[var(--txt-3)] leading-snug line-clamp-2">
                              {preset.description}
                            </p>

                            {/* Row 3: 3 Compact Summary Chips + Expand Details Button */}
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                <span
                                  className="text-[10px] font-extrabold px-1.5 py-0.5 rounded whitespace-nowrap"
                                  style={{
                                    backgroundColor: baseSpec.bg,
                                    color: baseSpec.text,
                                  }}
                                >
                                  {baseSpec.shortLabel}
                                </span>
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt-2)] whitespace-nowrap">
                                  {shortChatLabel}
                                </span>
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt-2)] whitespace-nowrap">
                                  {enabledCapsCount}/8 Actions
                                </span>
                              </div>
                              <button
                                type="button"
                                data-testid={`mobile-role-toggle-${preset.id}`}
                                onClick={() => toggleMobileRoleExpanded(preset.id)}
                                className="h-6 px-2 rounded-md bg-[var(--bg-subtle)] border border-[var(--border)] text-[10.5px] font-bold text-[#0052CC] flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                <span>{isMobileExpanded ? 'Hide' : 'Details'}</span>
                                <ChevronDown
                                  className={`w-3 h-3 transition-transform ${
                                    isMobileExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* Expandable Details Drawer */}
                          {isMobileExpanded && (
                            <div className="border-t border-[var(--border-divider)] bg-[var(--bg-subtle)]/40 p-3 space-y-2.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt-2)]">
                                  {actLabel}
                                </span>
                                {preset.maskContactPii && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFFAE6] text-[#FF8B00] border border-[#FFE380]">
                                    Contacts PII Masked
                                  </span>
                                )}
                                {!preset.isSystemDefault && preset.subModuleMatrix && (
                                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] border border-[#ABF5D1]">
                                    5-Stage Matrix ({countEnabledSubModules(preset.subModuleMatrix).totalEnabled}/19)
                                  </span>
                                )}
                              </div>

                              {/* Actions 2-Col Grid */}
                              <div className="space-y-1">
                                <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                                  Actions ({enabledCapsCount}/8)
                                </div>
                                <div className="grid grid-cols-2 gap-1">
                                  {capList.map((c) => (
                                    <span
                                      key={c.key}
                                      className={`text-[10px] font-bold px-2 py-1 rounded border truncate ${
                                        c.on
                                          ? 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]'
                                          : 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)] opacity-60 line-through'
                                      }`}
                                    >
                                      {c.key}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* Stages 2-Col Grid */}
                              <div className="space-y-1">
                                <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                                  Production Stages
                                </div>
                                <div className="grid grid-cols-2 gap-1">
                                  {PRODUCTION_STAGE_MODULES.map((stg, stgIdx) => {
                                    const lvl = stgMap[stg.id] || 'hidden';
                                    const isOddLast =
                                      PRODUCTION_STAGE_MODULES.length % 2 === 1 &&
                                      stgIdx === PRODUCTION_STAGE_MODULES.length - 1;
                                    const badgeTone =
                                      lvl === 'full'
                                        ? 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]'
                                        : lvl === 'edit'
                                        ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                        : lvl === 'view'
                                        ? 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)]'
                                        : 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)] opacity-45 line-through';
                                    return (
                                      <span
                                        key={stg.id}
                                        className={`text-[10px] font-bold px-2 py-1 rounded border truncate ${badgeTone} ${
                                          isOddLast ? 'col-span-2' : ''
                                        }`}
                                      >
                                        {stg.shortLabel}: {lvl.toUpperCase()}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Shoot Sub-Tabs 2-Col Grid */}
                              {stgMap.shoot !== 'hidden' && (
                                <div className="space-y-1">
                                  <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                                    Shoot Sub-Tabs
                                  </div>
                                  <div className="grid grid-cols-2 gap-1">
                                    {(
                                      [
                                        { id: 'call_sheets', label: 'Call Sheets' },
                                        { id: 'locations', label: 'Locations' },
                                        { id: 'onset_log', label: 'On-Set Log' },
                                        { id: 'dpr', label: 'DPR' },
                                      ] as const
                                    ).map((tab) => {
                                      const lvl = shootMap[tab.id] || 'hidden';
                                      return (
                                        <span
                                          key={tab.id}
                                          className={`text-[10px] font-semibold px-2 py-1 rounded border truncate ${
                                            lvl === 'hidden'
                                              ? 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)] opacity-45 line-through'
                                              : lvl === 'edit' || lvl === 'full'
                                              ? 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]'
                                              : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)]'
                                          }`}
                                        >
                                          {tab.label}: {lvl.toUpperCase()}
                                        </span>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* ── Desktop Permission Preset Card (>= 768px — Untouched) ── */}
                        <div
                          className="hidden md:flex p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] flex-col sm:flex-row sm:items-start justify-between gap-3"
                        >
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-display text-xs sm:text-sm font-extrabold text-[var(--txt)]">
                                {preset.name}
                              </span>
                              <span
                                className="text-[10px] font-extrabold px-2 py-0.5 rounded"
                                style={{
                                  backgroundColor: baseSpec.bg,
                                  color: baseSpec.text,
                                }}
                              >
                                Base: {baseSpec.shortLabel}
                              </span>
                              {preset.isSystemDefault ? (
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#EAE6FF] text-[#403294] border border-[#C0B6F2]">
                                  Built-In Preset
                                </span>
                              ) : (
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] border border-[#ABF5D1]">
                                  {preset.subModuleMatrix
                                    ? `5-Stage Matrix (${countEnabledSubModules(preset.subModuleMatrix).totalEnabled}/19)`
                                    : 'Custom Preset'}
                                </span>
                              )}
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt-2)]">
                                {chatLabel}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt-2)]">
                                {actLabel}
                              </span>
                              {preset.maskContactPii && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFFAE6] text-[#FF8B00] border border-[#FFE380]">
                                  Contacts PII Masked
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-[var(--txt-3)]">
                              {preset.description}
                            </p>

                            {/* Granular Capabilities */}
                            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mr-1">
                                Actions:
                              </span>
                              {capList.map((c) => (
                                <span
                                  key={c.key}
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                    c.on
                                      ? 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]'
                                      : 'bg-[var(--bg-input)] text-[var(--txt-3)] border-[var(--border)] opacity-60 line-through'
                                  }`}
                                >
                                  {c.key}
                                </span>
                              ))}
                            </div>

                            {/* Production Stages Matrix */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mr-1">
                                Stages:
                              </span>
                              {PRODUCTION_STAGE_MODULES.map((stg) => {
                                const lvl = stgMap[stg.id] || 'hidden';
                                const badgeTone =
                                  lvl === 'full'
                                    ? 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]'
                                    : lvl === 'edit'
                                    ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                    : lvl === 'view'
                                    ? 'bg-[var(--bg-input)] text-[var(--txt-2)] border-[var(--border)]'
                                    : 'bg-[var(--bg-input)] text-[var(--txt-3)] border-[var(--border)] opacity-45 line-through';
                                return (
                                  <span
                                    key={stg.id}
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badgeTone}`}
                                  >
                                    {stg.shortLabel}: {lvl.toUpperCase()}
                                  </span>
                                );
                              })}
                            </div>

                            {/* Shoot Sub-Tab Breakdown */}
                            {stgMap.shoot !== 'hidden' && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mr-1">
                                  Shoot Tabs:
                                </span>
                                {(
                                  [
                                    { id: 'call_sheets', label: 'Call Sheets' },
                                    { id: 'locations', label: 'Locations' },
                                    { id: 'onset_log', label: 'On-Set Log' },
                                    { id: 'dpr', label: 'DPR' },
                                  ] as const
                                ).map((tab) => {
                                  const lvl = shootMap[tab.id] || 'hidden';
                                  return (
                                    <span
                                      key={tab.id}
                                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                        lvl === 'hidden'
                                          ? 'bg-[var(--bg-input)] text-[var(--txt-3)] border-[var(--border)] opacity-45 line-through'
                                          : lvl === 'edit' || lvl === 'full'
                                          ? 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]'
                                          : 'bg-[var(--bg-input)] text-[var(--txt-2)] border-[var(--border)]'
                                      }`}
                                    >
                                      {tab.label}: {lvl.toUpperCase()}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                            <button
                              type="button"
                              onClick={() => openDuplicatePermissionModal(preset)}
                              aria-label={`Duplicate permission ${preset.name}`}
                              title="Clone this preset into a new Custom Permission Role"
                              className="px-2.5 py-1.5 rounded-lg border border-[#C0B6F2] bg-[#EAE6FF]/60 hover:bg-[#EAE6FF] text-xs font-bold text-[#403294] cursor-pointer flex items-center gap-1"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Duplicate</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditPermissionModal(preset)}
                              aria-label={`Edit permission ${preset.name}`}
                              className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Customize</span>
                            </button>
                            {!preset.isSystemDefault && (
                              <button
                                type="button"
                                onClick={() => handleRemovePermissionPreset(preset.id)}
                                aria-label={`Delete permission ${preset.name}`}
                                className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[#DE350B] hover:bg-[#FFEBE6] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ══════════ TOPIC 4: LIVE TEAM ACTIVITY & AUDIT LOG (MASTER ADMIN ONLY) ══════════ */}
              {subTopic === 'audit' && (
                <div className="p-3 md:p-4 md:rounded-xl md:bg-[var(--bg-input)] md:border md:border-[var(--border)] space-y-3 md:space-y-4">
                  <div className="hidden md:flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-[#0052CC]" />
                        <h4 className="font-display text-sm font-extrabold text-[var(--txt)]">
                          Live Team Activity &amp; Audit Log ({auditLogs.length})
                        </h4>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] whitespace-nowrap">
                          MASTER ADMIN ONLY
                        </span>
                      </div>
                      <p className="text-xs text-[var(--txt-3)] mt-0.5">
                        Real-time chronological audit trail showing who did what and when across logins, screenplay edits, script notes, exports, project freezes, and user management.
                      </p>
                    </div>
                    {onClearAuditLogs && auditLogs.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearAuditLogs}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:border-[#DE350B] text-xs font-bold text-[var(--txt-2)] hover:text-[#DE350B] cursor-pointer"
                      >
                        Clear Log
                      </button>
                    )}
                  </div>

                  {auditLogs.length === 0 ? (
                    <div className="p-8 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] text-center text-xs text-[var(--txt-3)]">
                      No team or guest activity recorded yet. Actions such as user creation, logins, screenplay edits, exports, and project freezes will appear here automatically.
                    </div>
                  ) : (
                    <>
                    {/* ── Mobile Compact Grouped Timeline (< 768px) ── */}
                    <div
                      data-testid="mobile-audit-timeline"
                      className="md:hidden rounded-xl bg-[var(--bg-card)] border border-[var(--border)] divide-y divide-[var(--border-divider)] overflow-hidden"
                    >
                      {auditLogs.map((entry) => {
                        const catBadge =
                          entry.category === 'auth'
                            ? { bg: '#E3FCEF', text: '#006644', label: 'AUTH' }
                            : entry.category === 'screenplay'
                            ? { bg: '#DEEBFF', text: '#0052CC', label: 'SCRIPT' }
                            : entry.category === 'project'
                            ? { bg: '#FFFAE6', text: '#FF8B00', label: 'PROJECT' }
                            : entry.category === 'export'
                            ? { bg: '#EAE6FF', text: '#403294', label: 'EXPORT' }
                            : { bg: '#DFE1E6', text: '#172B4D', label: 'ADMIN' };
                        const shortTime = new Date(entry.timestamp).toLocaleString(
                          undefined,
                          {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          }
                        );
                        return (
                          <div key={entry.id} className="px-3 py-2.5 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase shrink-0"
                                  style={{
                                    backgroundColor: catBadge.bg,
                                    color: catBadge.text,
                                  }}
                                >
                                  {catBadge.label}
                                </span>
                                <strong className="text-[12px] font-bold text-[var(--txt)] truncate">
                                  {entry.actorName}
                                </strong>
                                <span className="font-mono text-[9.5px] font-semibold text-[var(--txt-3)] shrink-0">
                                  {entry.actorUserId}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-[var(--txt-3)] whitespace-nowrap shrink-0">
                                {shortTime}
                              </span>
                            </div>
                            <div className="text-[11.5px] leading-snug text-[var(--txt-2)] break-words">
                              <span className="font-semibold text-[var(--txt)]">
                                {entry.action}
                              </span>{' '}
                              &mdash;{' '}
                              <span className="font-mono font-bold text-[#0052CC]">
                                {entry.target}
                              </span>
                              {entry.projectName && (
                                <span className="text-[10.5px] text-[var(--txt-3)]">
                                  {' '}
                                  in {entry.projectName}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* ── Desktop Audit Log Cards (>= 768px — Untouched) ── */}
                    <div className="hidden md:block space-y-2 max-h-[460px] overflow-y-auto pr-1">
                      {auditLogs.map((entry) => {
                        const catBadge =
                          entry.category === 'auth'
                            ? { bg: '#E3FCEF', text: '#006644', label: 'LOGIN / AUTH' }
                            : entry.category === 'screenplay'
                            ? { bg: '#DEEBFF', text: '#0052CC', label: 'SCREENPLAY' }
                            : entry.category === 'project'
                            ? { bg: '#FFFAE6', text: '#FF8B00', label: 'PROJECT' }
                            : entry.category === 'export'
                            ? { bg: '#EAE6FF', text: '#403294', label: 'EXPORT' }
                            : { bg: '#DFE1E6', text: '#172B4D', label: 'ADMIN / USER' };
                        return (
                          <div
                            key={entry.id}
                            className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className="text-[9.5px] font-extrabold px-2 py-0.5 rounded uppercase"
                                  style={{
                                    backgroundColor: catBadge.bg,
                                    color: catBadge.text,
                                  }}
                                >
                                  {catBadge.label}
                                </span>
                                <span className="font-mono text-[11px] font-extrabold text-[#0052CC]">
                                  {entry.actorUserId}
                                </span>
                                <strong className="text-xs font-bold text-[var(--txt)]">
                                  {entry.actorName}
                                </strong>
                                <span className="text-[10.5px] text-[var(--txt-3)]">
                                  ({entry.actorRole})
                                </span>
                              </div>
                              <div className="text-xs text-[var(--txt)]">
                                <span className="font-semibold">{entry.action}</span>{' '}
                                &mdash;{' '}
                                <span className="font-mono font-bold text-[#0052CC]">
                                  {entry.target}
                                </span>
                                {entry.projectName && (
                                  <span className="text-[11px] text-[var(--txt-3)]">
                                    {' '}
                                    in {entry.projectName}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-[10.5px] font-mono text-[var(--txt-3)] whitespace-nowrap shrink-0">
                              {new Date(entry.timestamp).toLocaleString()}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    </>
                  )}
                </div>
              )}

              {/* ══════════ TOPIC 5: SYSTEM FULL CLEANUP ══════════ */}
              {subTopic === 'cleanup' && (
                <div
                  data-testid="system-full-cleanup-panel"
                  className="p-3 md:p-4 md:rounded-xl md:bg-[var(--bg-input)] md:border md:border-[var(--border)] space-y-3 md:space-y-4"
                >
                  {/* Desktop Header */}
                  <div className="hidden md:flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Trash2 className="w-4 h-4 text-[#DE350B]" />
                        <h4 className="font-display text-sm font-extrabold text-[var(--txt)]">
                          System Full Cleanup
                        </h4>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#DE350B]/15 text-[#DE350B] border border-[#DE350B]/25 whitespace-nowrap">
                          Master Admin Only
                        </span>
                      </div>
                      <p className="text-xs text-[var(--txt-3)] mt-0.5">
                        Select a workspace module below to permanently clean up local storage, IndexedDB &amp; server media vaults, server store, and cloud sync relay with live status tracking.
                      </p>
                    </div>
                  </div>

                  {/* Step 1: Cleanup Target Dropdown Selector */}
                  <div className="p-3.5 sm:p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                      <div className="space-y-1 flex-1 min-w-0">
                        <label
                          htmlFor="select-full-cleanup-target"
                          className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--txt-2)]"
                        >
                          Select Cleanup Target Module
                        </label>
                        <select
                          id="select-full-cleanup-target"
                          data-testid="select-full-cleanup-target"
                          disabled={isRunningFullCleanup}
                          value={selectedCleanupTarget}
                          onChange={(e) => {
                            setSelectedCleanupTarget(
                              e.target.value as FullCleanupTarget
                            );
                            setIsConfirmingFullCleanup(false);
                            setCleanupCompletedAt(null);
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#DE350B] cursor-pointer"
                        >
                          <option value="projects">
                            Projects &amp; Production Suites (Scripts, Breakdown, Visualize, Plan, Shoot, Media Vault &amp; Bin)
                          </option>
                          <option value="media">
                            Media Library &amp; Local/Server Vault Only (Assets, Folders &amp; Binary Blobs)
                          </option>
                          <option value="tasks">
                            Tasks &amp; Activity Recorder (Studio Tasks &amp; User Activity Logs)
                          </option>
                          <option value="chats">
                            Team Chats (Messages, Reactions, Replies, Drafts &amp; Custom Groups/DMs)
                          </option>
                          <option value="audit-logs">
                            Admin Activity &amp; Audit Logs (Local &amp; Server Audit Trail)
                          </option>
                          <option value="all">
                            All Workspace Data (Projects, Suites, Media Vault, Tasks &amp; Chats)
                          </option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          data-testid="btn-initiate-full-cleanup"
                          disabled={isRunningFullCleanup}
                          onClick={() => {
                            setIsConfirmingFullCleanup(true);
                          }}
                          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DE350B] hover:bg-[#BF2600] text-white text-xs font-extrabold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>
                            {isRunningFullCleanup
                              ? 'Full Cleanup in Progress…'
                              : 'Full Cleanup'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Live Impact Summary Card for Selected Dropdown Option (Theme-Aware) */}
                    <div
                      data-testid="full-cleanup-impact-card"
                      className="p-3.5 rounded-xl bg-[#DE350B]/[0.06] border border-[#DE350B]/30 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[var(--txt)]">
                          Selected Target: {currentCleanupImpact.label}
                        </span>
                        <span
                          data-testid="full-cleanup-impact-badge"
                          className="text-[11px] font-mono font-extrabold px-2.5 py-0.5 rounded-md bg-[var(--bg-card)] text-[#DE350B] border border-[#DE350B]/35"
                        >
                          {currentCleanupImpact.badgeText}
                        </span>
                      </div>

                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[var(--txt-2)] list-disc list-inside">
                        {currentCleanupImpact.breakdown.map((line, idx) => (
                          <li key={idx} className="font-medium leading-relaxed">
                            {line}
                          </li>
                        ))}
                      </ul>

                      <div className="pt-2 border-t border-[#DE350B]/20 space-y-1.5 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[#00875A] font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            Preserved: Team User Accounts, Groups, Permission Presets, Master Access Keys &amp; Appearance
                          </span>
                          <span className="text-[var(--txt-3)] font-mono">
                            Zero-Seed Clean Slate + Anti-Resurrection Stamp
                          </span>
                        </div>
                        <div
                          data-testid="cleanup-drive-protection-badge"
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#00875A]/10 border border-[#00875A]/30 text-[#00875A] font-bold"
                        >
                          <Shield className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Google Drive backup files (including Team Chats backups) are NEVER deleted or modified by Cleanup — only application-held data is cleaned.
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Pre-Cleanup Local Recovery Snapshot Checkbox (Google Drive Never Touched) */}
                    <label
                      htmlFor="checkbox-cleanup-drive-backup"
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0052CC]/[0.07] border border-[#0052CC]/30 cursor-pointer"
                    >
                      <input
                        id="checkbox-cleanup-drive-backup"
                        data-testid="checkbox-cleanup-drive-backup"
                        type="checkbox"
                        disabled={isRunningFullCleanup}
                        checked={cleanupDriveBackupChecked}
                        onChange={(e) =>
                          setCleanupDriveBackupChecked(e.target.checked)
                        }
                        className="mt-0.5 w-4 h-4 accent-[#0052CC] rounded cursor-pointer shrink-0"
                      />
                      <div className="text-xs min-w-0">
                        <div className="font-extrabold text-[var(--txt)] flex items-start gap-1.5">
                          <HardDrive className="w-3.5 h-3.5 text-[#2684FF] shrink-0 mt-0.5" />
                          <span>
                            Save a local pre-cleanup recovery snapshot on this device before wiping (Google Drive files untouched)
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--txt-2)] mt-0.5">
                          Stores a local recovery snapshot of your current{' '}
                          {selectedCleanupTarget === 'chats'
                            ? 'Team Chats archive'
                            : selectedCleanupTarget === 'media'
                            ? 'Media Library metadata & Workspace'
                            : selectedCleanupTarget === 'audit-logs'
                            ? 'Workspace snapshot'
                            : 'Workspace & Team Chats'}{' '}
                          in this browser so you can restore in 1 click if needed. Never modifies or deletes any Google Drive backup files.
                        </p>
                      </div>
                    </label>

                    {/* 1-Click Safety Confirmation Banner (Theme-Aware & Mobile Responsive) */}
                    {isConfirmingFullCleanup && !isRunningFullCleanup && (
                      <div
                        data-testid="full-cleanup-confirm-banner"
                        className="p-3.5 rounded-xl bg-[#DE350B]/[0.11] border border-[#DE350B]/45 text-[var(--txt)] space-y-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#DE350B] shrink-0 mt-0.5" />
                          <div className="text-xs min-w-0">
                            <div className="font-extrabold text-[#DE350B]">
                              Confirm Permanent App-Held Data Cleanup:{' '}
                              {selectedCleanupTarget.toUpperCase()}
                            </div>
                            <p className="text-[11px] text-[var(--txt-2)] mt-0.5 leading-relaxed">
                              This will permanently wipe application-held{' '}
                              <strong className="text-[var(--txt)]">
                                {currentCleanupImpact.badgeText}
                              </strong>{' '}
                              across local storage
                              {selectedCleanupTarget === 'projects' ||
                              selectedCleanupTarget === 'media' ||
                              selectedCleanupTarget === 'all'
                                ? ', IndexedDB & server media vaults'
                                : ''}
                              , the app server store, and live sync relay. Your Google Drive backup files will NOT be touched.
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
                          <button
                            type="button"
                            data-testid="btn-cancel-full-cleanup"
                            onClick={() => setIsConfirmingFullCleanup(false)}
                            className="w-full sm:w-auto px-3 py-2 sm:py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-bold text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            data-testid="btn-confirm-full-cleanup"
                            onClick={handleRunFullCleanup}
                            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 sm:py-1.5 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-xs font-extrabold shadow-xs cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Start Live Full Cleanup Now</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Live 5-Step Cleanup Status Progress Tracker */}
                  {cleanupSteps.length > 0 && (
                    <div
                      data-testid="full-cleanup-live-status-panel"
                      className="p-3.5 sm:p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {isRunningFullCleanup ? (
                            <RefreshCw className="w-4 h-4 text-[#2684FF] animate-spin shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-[#00875A] shrink-0" />
                          )}
                          <span
                            data-testid="full-cleanup-status-headline"
                            className="text-xs font-extrabold text-[var(--txt)]"
                          >
                            {isRunningFullCleanup
                              ? `Live Full Cleanup Running (${cleanupProgressPercent}%)`
                              : `Full Cleanup Completed (100%)${cleanupCompletedAt ? ` · ${cleanupCompletedAt}` : ''}`}
                          </span>
                        </div>
                        <span
                          data-testid="full-cleanup-progress-percent"
                          className={`text-xs font-mono font-extrabold px-2.5 py-0.5 rounded-md ${
                            cleanupProgressPercent === 100
                              ? 'bg-[#00875A]/15 text-[#00875A]'
                              : 'bg-[#0052CC]/15 text-[#2684FF]'
                          }`}
                        >
                          {cleanupProgressPercent}%
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-2.5 rounded-full bg-[var(--bg-input)] overflow-hidden border border-[var(--border)]">
                        <div
                          className={`h-full transition-all duration-300 ${
                            cleanupProgressPercent === 100
                              ? 'bg-[#00875A]'
                              : 'bg-[#2684FF]'
                          }`}
                          style={{ width: `${cleanupProgressPercent}%` }}
                        />
                      </div>

                      {/* 5 Live Step Rows (Theme-Aware) */}
                      <div className="space-y-2">
                        {cleanupSteps.map((step) => {
                          const isDone = step.status === 'completed';
                          const isRunning = step.status === 'running';
                          const isSkipped = step.status === 'skipped';
                          const isError = step.status === 'error';
                          return (
                            <div
                              key={step.id}
                              data-testid={`cleanup-step-${step.id}`}
                              data-step-status={step.status}
                              className={`flex items-start justify-between gap-3 p-2.5 rounded-lg border text-xs transition-all ${
                                isDone
                                  ? 'bg-[#00875A]/[0.09] border-[#00875A]/30'
                                  : isRunning
                                  ? 'bg-[#0052CC]/[0.10] border-[#2684FF]/35'
                                  : isError
                                  ? 'bg-[#DE350B]/[0.10] border-[#DE350B]/35'
                                  : 'bg-[var(--bg-input)] border-[var(--border)]'
                              }`}
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="font-bold text-[var(--txt)] flex items-center gap-1.5">
                                  <span>{step.label}</span>
                                </div>
                                <div className="text-[11px] text-[var(--txt-3)]">
                                  {step.detail}
                                </div>
                              </div>
                              <span
                                className={`shrink-0 text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded ${
                                  isDone
                                    ? 'bg-[#00875A]/15 text-[#00875A]'
                                    : isRunning
                                    ? 'bg-[#0052CC] text-white'
                                    : isSkipped
                                    ? 'bg-[var(--bg-subtle)] text-[var(--txt-3)]'
                                    : isError
                                    ? 'bg-[#DE350B]/15 text-[#DE350B]'
                                    : 'bg-[var(--bg-card)] text-[var(--txt-3)]'
                                }`}
                              >
                                {isDone
                                  ? 'Completed'
                                  : isRunning
                                  ? 'Running…'
                                  : isSkipped
                                  ? 'Skipped'
                                  : isError
                                  ? 'Warning'
                                  : 'Pending'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
       * TOP BAR 2: DRIVE & CLOUD SYNC (Sign in with Google + Local .JSON Backup)
       * ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'drive' && (
        <div className="p-3 md:p-0 space-y-3 md:space-y-4">
          {driveBackupProgress && (
            <div ref={driveProgressRef}>
              <BackupRestoreProgressCard
                state={driveBackupProgress}
                onDismiss={() => setDriveBackupProgress(null)}
                testId="drive-backup-restore-progress"
              />
            </div>
          )}

          {/* 1. Sign in with Google Card */}
          <div className="p-3.5 md:p-4 rounded-xl bg-[var(--bg-card)] md:bg-[var(--bg-input)] border border-[var(--border)]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0052CC]">
                Google Account &amp; Drive Cloud Sync
              </span>
              {!needsAuth && user && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#006644] bg-[#E3FCEF] px-2 py-0.5 rounded-md">
                  <CheckCircle2 className="w-3 h-3" />
                  Connected
                </span>
              )}
            </div>

            {needsAuth || !user ? (
              <div className="flex flex-col items-center text-center py-3">
                <p className="text-xs text-[var(--txt-2)] mb-2 max-w-md">
                  Sign in with your Google account to sync your{' '}
                  <strong>{localProjectsCount} projects</strong> and{' '}
                  <strong>{localScreenplaysCount} screenplays</strong> (plus Docs, Breakdown, Visualize, Plan, Shoot &amp; Tasks) directly to Google
                  Drive, or restore an existing workspace backup.
                </p>
                <p className="text-[11px] text-[var(--txt-3)] mb-3 max-w-md">
                  Workspace data only — Team Chats backup &amp; restore is managed separately under Chats Configuration.
                </p>
                {renderGoogleSignInButton('Sign in with Google')}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 bg-[var(--bg-card)] border border-[var(--border)] rounded-lg px-3 py-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--txt)] truncate">
                      {teamMemberRecord?.displayName ||
                        user.displayName ||
                        'Master Producer'}
                    </div>
                    <div className="text-[11px] text-[var(--txt-3)] truncate">
                      {user.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onCheckCloudBackup}
                      disabled={isSyncing}
                      title="Check Google Drive for latest backup"
                      className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={onGoogleLogout}
                      disabled={isSyncing}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#DE350B] text-[11px] font-semibold text-[var(--txt-2)] hover:text-[#DE350B] cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" />
                      Sign Out
                    </button>
                  </div>
                </div>

                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-lg p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--txt-3)] font-medium">Drive Root Folder:</span>
                    <span className="font-mono font-bold text-[#0052CC] text-right truncate">
                      My Drive / {DRIVE_ROOT_FOLDER_NAME}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--txt-3)] font-medium">
                      Local Workspace:
                    </span>
                    <span className="font-semibold text-[var(--txt)] text-right">
                      {localProjectsCount} project{localProjectsCount === 1 ? '' : 's'} &middot; {localScreenplaysCount}{' '}
                      screenplay{localScreenplaysCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--txt-3)] font-medium">
                      Cloud Backup Found:
                    </span>
                    {cloudCheckError ? (
                      <span className="font-semibold text-[#DE350B] text-right">
                        Check failed — click refresh to retry
                      </span>
                    ) : cloudPreviewPayload ? (
                      <span className="font-semibold text-[#006644] text-right">
                        Yes ({cloudProjectsCount} project{cloudProjectsCount === 1 ? '' : 's'}, {cloudScriptsCount} screenplay{cloudScriptsCount === 1 ? '' : 's'})
                        {cloudRecoveredFromProjectFolders ? ' · Verified from Drive Projects/' : ''}
                      </span>
                    ) : cloudFileInfo ? (
                      <span className="font-semibold text-[#FF8B00] text-right">
                        Backup file found (preview pending — click refresh)
                      </span>
                    ) : (
                      <span className="text-[var(--txt-3)]">No backup uploaded yet</span>
                    )}
                  </div>
                  {cloudPreviewPayload && cloudProjectsCount > 0 && (
                    <div
                      data-testid="drive-detected-projects-preview"
                      className="flex items-start justify-between gap-2 pt-0.5"
                    >
                      <span className="text-[var(--txt-3)] font-medium shrink-0">
                        Projects in Drive:
                      </span>
                      <span className="font-semibold text-[var(--txt)] text-right">
                        {(() => {
                          const names = (cloudPreviewPayload.projects || [])
                            .map((p) => p?.name)
                            .filter(Boolean);
                          const shown = names.slice(0, 5).join(', ');
                          return names.length > 5
                            ? `${shown} +${names.length - 5} more`
                            : shown;
                        })()}
                      </span>
                    </div>
                  )}
                  {(lastSyncedAt || cloudFileInfo?.modifiedTime) && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--txt-3)] font-medium">
                        Last Cloud Sync:
                      </span>
                      <span className="font-mono text-[11px] text-[var(--txt-2)] text-right">
                        {lastSyncedAt ||
                          (cloudFileInfo?.modifiedTime
                            ? new Date(cloudFileInfo.modifiedTime).toLocaleString()
                            : '')}
                      </span>
                    </div>
                  )}
                </div>

                {pendingAction === 'overwrite-drive' && (
                  <div className="p-3.5 rounded-xl bg-[#FF991F]/12 border border-[#FF991F]/35 text-[var(--txt)] space-y-2.5">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#FF8B00] shrink-0 mt-0.5" />
                      <div className="text-xs">
                        <div className="font-bold">Confirm Workspace Sync to Google Drive</div>
                        <p className="text-[11px] text-[var(--txt-2)] mt-0.5">
                          This will sync{' '}
                          <strong className="text-[var(--txt)]">{totalDriveFilesToWrite}+ workspace file(s)</strong> ({localProjectsCount} project{localProjectsCount === 1 ? '' : 's'}, {localScreenplaysCount} screenplay{localScreenplaysCount === 1 ? '' : 's'}) into organized subfolders under{' '}
                          <strong className="text-[var(--txt)]">{DRIVE_ROOT_FOLDER_NAME}</strong> (
                          <span className="font-mono">{WORKSPACE_BACKUP_FOLDERS.workspaceBackups}</span> and{' '}
                          <span className="font-mono">{WORKSPACE_BACKUP_FOLDERS.projects}</span>). Team Chats are kept untouched and backed up separately under Chats Configuration.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingAction(null)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSyncing || isDriveProgressBusy}
                        onClick={async () => {
                          setPendingAction(null);
                          scrollProgressIntoView(driveProgressRef);
                          await runAnimatedBackupRestoreFlow({
                            kind: 'backup-drive-workspace',
                            onStateChange: setDriveBackupProgress,
                            execute: async () => {
                              const res = await onConfirmSyncToDrive();
                              if (res && typeof res === 'object') return res;
                              return {
                                ok: true,
                                message: `Workspace synced to Google Drive under "${DRIVE_ROOT_FOLDER_NAME}".`,
                              };
                            },
                          });
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm &amp; Sync Workspace
                      </button>
                    </div>
                  </div>
                )}

                {pendingAction === 'restore-drive' && hasRestorableCloudBackup && (
                  <div className="p-3.5 rounded-xl bg-[#0052CC]/10 border border-[#0052CC]/35 text-[var(--txt)] space-y-2.5">
                    <div className="flex items-start gap-2">
                      <DownloadCloud className="w-4 h-4 text-[#2684FF] shrink-0 mt-0.5" />
                      <div className="text-xs">
                        <div className="font-bold">
                          Restore Workspace from Google Drive?
                        </div>
                        <p className="text-[11px] text-[var(--txt-2)] mt-0.5">
                          {cloudPreviewPayload ? (
                            <>
                              This will replace your current workspace projects with{' '}
                              <strong className="text-[var(--txt)]">{cloudProjectsCount} project(s)</strong> and{' '}
                              <strong className="text-[var(--txt)]">{cloudScriptsCount} screenplay(s)</strong>
                              {cloudProjectsCount > 0 ? (
                                <>
                                  {' '}
                                  (
                                  <strong className="text-[var(--txt)]">
                                    {(cloudPreviewPayload.projects || [])
                                      .map((p) => p?.name)
                                      .filter(Boolean)
                                      .slice(0, 5)
                                      .join(', ')}
                                  </strong>
                                  )
                                </>
                              ) : null}{' '}
                              from your Google Drive workspace backup. Team Chats will not be modified.
                            </>
                          ) : (
                            <>
                              This will download and restore your latest workspace backup (projects, screenplays, tasks, and production records) from Google Drive. Team Chats will not be modified.
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingAction(null)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSyncing || isDriveProgressBusy}
                        onClick={async () => {
                          setPendingAction(null);
                          scrollProgressIntoView(driveProgressRef);
                          await runAnimatedBackupRestoreFlow({
                            kind: 'restore-drive-workspace',
                            onStateChange: setDriveBackupProgress,
                            execute: async () => {
                              const res = await onConfirmRestoreFromDrive();
                              if (res && typeof res === 'object') return res;
                              return {
                                ok: true,
                                message: `Restored ${cloudProjectsCount} project(s) and ${cloudScriptsCount} screenplay(s) from Google Drive.`,
                              };
                            },
                          });
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm Restore
                      </button>
                    </div>
                  </div>
                )}

                {isSyncing && !driveBackupProgress && (
                  <SkeletonListRows rows={2} className="pt-1" />
                )}

                {!pendingAction && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={isSyncing || isDriveProgressBusy}
                      onClick={() => setPendingAction('overwrite-drive')}
                      className="fs-btn-pop flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>
                        {isSyncing || isDriveProgressBusy
                          ? 'Syncing with Drive…'
                          : 'Sync Workspace to Drive'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isSyncing || isDriveProgressBusy || !hasRestorableCloudBackup}
                      onClick={() => setPendingAction('restore-drive')}
                      className="fs-btn-pop flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[#0052CC] bg-[#DEEBFF] hover:brightness-95 text-[#0052CC] text-xs font-bold cursor-pointer disabled:opacity-40"
                    >
                      <DownloadCloud className="w-4 h-4" />
                      <span>Restore from Google Drive</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Media Library Automatic 12-Hour Google Drive Backup Card */}
            {(() => {
              const mediaSched = evaluate12HourMediaAutoBackupSchedule(
                mediaAutoBackupState,
                totalPendingMediaAllProjects,
                pendingDriveTrashCount
              );
              const isMediaBusy = mediaAutoBackupState.lastStatus === 'running';
              return (
                <div
                  data-testid="settings-media-auto-backup-12h-card"
                  className="mt-3 p-3.5 rounded-xl bg-[#0052CC]/[0.06] border border-[#0052CC]/25 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--txt)]">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#2684FF]" />
                      <span>Media Library Auto-Push (Every 12 Hours)</span>
                    </span>
                    <button
                      type="button"
                      data-testid="settings-media-auto-backup-12h-toggle"
                      onClick={() => onToggleMediaAutoBackup?.(!mediaAutoBackupState.enabled)}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold cursor-pointer transition-colors border ${
                        mediaAutoBackupState.enabled
                          ? 'bg-[#00875A]/15 text-[#00875A] border-[#00875A]/30'
                          : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)]'
                      }`}
                    >
                      {mediaAutoBackupState.enabled ? 'Auto 12h: ON' : 'Auto 12h: OFF'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--txt-2)]">
                    <span>
                      Last Backup: <strong className="text-[var(--txt)]">{mediaSched.lastBackupLabel}</strong> · Pending Across All Projects:{' '}
                      <strong className="text-[var(--txt)]">{totalPendingMediaAllProjects}</strong>
                      {pendingDriveTrashCount > 0
                        ? ` · Queued Drive Trash: ${pendingDriveTrashCount}`
                        : ''}
                    </span>
                    <span className="font-bold text-[#2684FF]">
                      Next: {mediaSched.formattedCountdown}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#0052CC]/20 text-[11px] text-[var(--txt-3)]">
                    <span
                      data-testid="settings-media-auto-backup-summary"
                      className="truncate font-medium text-[var(--txt)]"
                      title={formatMediaAutoBackupActivitySummary(mediaAutoBackupState)}
                    >
                      {mediaAutoBackupState.lastStatus === 'waiting-drive' && (needsAuth || !user)
                        ? 'Backup due — will auto-push as soon as Google Drive is connected.'
                        : mediaAutoBackupState.lastError && !mediaAutoBackupState.lastBackupAtMs
                        ? mediaAutoBackupState.lastError
                        : formatMediaAutoBackupActivitySummary(mediaAutoBackupState)}
                    </span>
                    {onRunMediaAutoBackupNow && (
                      <button
                        type="button"
                        data-testid="btn-media-push-pending-now"
                        disabled={isMediaBusy || isDriveProgressBusy}
                        onClick={() => {
                          scrollProgressIntoView(driveProgressRef);
                          void runAnimatedBackupRestoreFlow({
                            kind: 'media-push-drive',
                            onStateChange: setDriveBackupProgress,
                            execute: async () => {
                              const res = await onRunMediaAutoBackupNow();
                              if (res && typeof res === 'object') return res;
                              return {
                                ok: true,
                                message:
                                  'Media Library Google Drive push finished. Check the ledger above for synced file counts.',
                              };
                            },
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {isMediaBusy ? 'Pushing…' : 'Push Pending Now'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Organized Folder Structure Preview */}
            <div
              data-testid="drive-folder-structure-preview"
              className="mt-3 pt-3 border-t border-[var(--border)] space-y-2"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--txt)]">
                  <Folder className="w-3.5 h-3.5 text-[#0052CC]" />
                  <span>Organized Subfolder Structure</span>
                </div>
                <span className="text-[10px] font-semibold text-[#006644] bg-[#E3FCEF] px-2 py-0.5 rounded">
                  Auto-cleans legacy root files on sync
                </span>
              </div>
              <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-lg p-2.5 font-mono text-[11px] text-[var(--txt-2)] space-y-1 overflow-x-auto">
                <div className="font-bold text-[#0052CC]">
                  My Drive / {DRIVE_ROOT_FOLDER_NAME} /
                </div>
                <div className="pl-3 space-y-1">
                  <div>
                    <span className="font-semibold text-[var(--txt)]">
                      {WORKSPACE_BACKUP_FOLDERS.workspaceBackups}/
                    </span>{' '}
                    <span className="text-[var(--txt-3)]">
                      {DRIVE_WORKSPACE_BACKUP_FILENAME}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--txt)]">
                      {WORKSPACE_BACKUP_FOLDERS.projects}/&lt;Project Name&gt;/
                    </span>
                    <div className="pl-4 text-[10px] text-[var(--txt-3)] space-y-0.5 mt-0.5">
                      <div>Project_Summary.txt &middot; project_workspace.json</div>
                      <div>
                        {PROJECT_SUBFOLDERS.screenplays}/ &middot;{' '}
                        {PROJECT_SUBFOLDERS.docs}/ &middot;{' '}
                        {PROJECT_SUBFOLDERS.breakdown}/ &middot;{' '}
                        {PROJECT_SUBFOLDERS.visualize}/ &middot;{' '}
                        {PROJECT_SUBFOLDERS.planAndShoot}/
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-[var(--txt-3)] leading-relaxed">
                Workspace data only — empty stage subfolders are omitted automatically. Team Chats has its own dedicated backup &amp; restore under Chats Configuration.
              </p>
            </div>
          </div>

          {/* 2. Local / Offline Workspace Backup File (.JSON) */}
          <div className="p-4 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
            <div className="flex items-center gap-2 mb-1">
              <HardDrive className="w-4 h-4 text-[#0052CC]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)]">
                Local / Offline Workspace Backup (.JSON)
              </span>
            </div>
            <p className="text-[11px] text-[var(--txt-3)] mb-3">
              Save a standalone workspace backup file (projects, screenplays, tasks &amp; production records) to your computer, or restore from either a workspace backup or a project&apos;s <span className="font-mono">project_workspace.json</span>.
            </p>
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                data-testid="btn-drive-export-master-json"
                disabled={isDriveProgressBusy}
                onClick={() => {
                  scrollProgressIntoView(driveProgressRef);
                  void runAnimatedBackupRestoreFlow({
                    kind: 'backup-json-workspace',
                    onStateChange: setDriveBackupProgress,
                    execute: () => {
                      const res = onDownloadLocalFullBackup();
                      if (res && typeof res === 'object') return res;
                      return {
                        ok: true,
                        message: `Saved workspace backup (.json) with ${localProjectsCount} project(s).`,
                      };
                    },
                  });
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:border-[#0052CC] disabled:opacity-50 text-xs font-bold text-[var(--txt)] hover:text-[#0052CC] cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#0052CC]" />
                <span>
                  {isDriveProgressBusy && driveBackupProgress?.kind === 'backup-json-workspace'
                    ? 'Saving Workspace Backup…'
                    : 'Save Workspace Backup (.json)'}
                </span>
              </button>

              <label
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt)] hover:text-[#0052CC] cursor-pointer ${
                  isDriveProgressBusy ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <DownloadCloud className="w-3.5 h-3.5 text-[#0052CC]" />
                <span>Restore Workspace File…</span>
                <input
                  type="file"
                  accept=".json"
                  data-testid="input-drive-restore-master-json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      e.target.value = '';
                      scrollProgressIntoView(driveProgressRef);
                      void runAnimatedBackupRestoreFlow({
                        kind: 'restore-json-workspace',
                        subtitle: file.name,
                        onStateChange: setDriveBackupProgress,
                        execute: async () => {
                          const res = await onRestoreFromLocalFile(file);
                          if (res && typeof res === 'object') return res;
                          return {
                            ok: true,
                            message: `Restored workspace backup from "${file.name}".`,
                          };
                        },
                      });
                    }
                  }}
                />
              </label>
            </div>
          </div>

          {/* Cloud Connected Google Members */}
          {memberSummaries.length > 0 && (
            <div className="p-4 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                Cloud Synced Google Members ({memberSummaries.length})
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {memberSummaries.map((m) => {
                  const isMemberMaster = m.role === 'Master Admin';
                  return (
                    <div
                      key={m.uid}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)]"
                    >
                      <div className="text-xs font-bold text-[var(--txt)] truncate">
                        {m.displayName}{' '}
                        <span className="text-[11px] font-normal text-[var(--txt-3)]">
                          ({m.role})
                        </span>
                      </div>
                      {isMaster && !isMemberMaster && (
                        <button
                          type="button"
                          onClick={() => onRevokeTeamMember(m.uid)}
                          disabled={isTeamBusy}
                          className="p-1 rounded text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
       * TOP BAR 3: MASTER TEAM ACCESS KEY MANAGEMENT DASHBOARD
       * ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'keys' && (
        <div className="space-y-3 md:space-y-4">
          {/* Master Team Access Keys Header + Create Access Key Button (opens Popup Modal) */}
          <div className="p-3 md:p-4 md:rounded-xl md:bg-[var(--bg-input)] md:border md:border-[var(--border)] space-y-3 md:space-y-4">
            <div className="hidden md:flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#0052CC]" />
                  <h4 className="font-display text-sm font-extrabold text-[var(--txt)]">
                    Master Team Access Keys ({accessKeys.length})
                  </h4>
                  <span className="text-[10.5px] font-bold text-[#0052CC] bg-[#DEEBFF] px-2 py-0.5 rounded whitespace-nowrap shrink-0">
                    {accessKeys.filter((k) => k.active).length} Active
                  </span>
                </div>
                <p className="text-xs text-[var(--txt-3)] mt-0.5">
                  Create a Team Access Key and link it to one or multiple projects. Click any project chip below to link or unlink a project.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {onSaveChangesAndRefresh && (
                  <button
                    type="button"
                    onClick={onSaveChangesAndRefresh}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#006644] bg-[#E3FCEF] hover:brightness-95 text-[#006644] text-xs font-extrabold shadow-xs cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Save Changes &amp; Refresh</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={openCreateKeyPopup}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Access Key</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {accessKeys.map((keyItem) => {
                const assignedUsers = createdTeamUsers.filter(
                  (u) => u.accessKey.toUpperCase() === keyItem.keyCode.toUpperCase()
                );
                return (
                  <React.Fragment key={keyItem.keyCode}>
                  {/* ── Mobile Compact Access Key Card (< 768px) ── */}
                  <div
                    data-testid={`mobile-key-card-${keyItem.keyCode}`}
                    className={`md:hidden p-3 rounded-xl border space-y-2.5 ${
                      keyItem.active
                        ? 'bg-[var(--bg-card)] border-[var(--border)]'
                        : 'bg-[var(--bg-input)] border-[var(--border)] opacity-75'
                    }`}
                  >
                    {/* Row 1: Full Key Code (never truncated) | Compact Action Buttons */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11.5px] font-extrabold px-2 py-0.5 rounded-md bg-[#DEEBFF] text-[#0052CC] border border-[#B3D4FF] whitespace-nowrap">
                        {keyItem.keyCode}
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyKey(keyItem.keyCode)}
                          className="h-7 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[10.5px] font-bold text-[#0052CC] cursor-pointer flex items-center gap-1 whitespace-nowrap"
                        >
                          {copiedKeyCode === keyItem.keyCode ? (
                            <>
                              <Check className="w-3 h-3 text-[#006644] fs-copy-check-pop" />
                              <span className="text-[#006644]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        {onToggleAccessKeyActive && (
                          <button
                            type="button"
                            onClick={() => onToggleAccessKeyActive(keyItem.keyCode)}
                            className="h-7 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[10.5px] font-semibold text-[var(--txt-2)] cursor-pointer whitespace-nowrap"
                          >
                            {keyItem.active ? 'Revoke' : 'Enable'}
                          </button>
                        )}
                        {onDeleteAccessKey && accessKeys.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteAccessKey(keyItem.keyCode)}
                            title="Delete Access Key"
                            aria-label={`Delete key ${keyItem.keyCode}`}
                            className="w-7 h-7 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-[#DE350B] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Key Title + Active Status Pill & Assigned Users Count */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-[var(--txt)] truncate">
                        {keyItem.label}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded uppercase whitespace-nowrap ${
                            keyItem.active
                              ? 'bg-[#E3FCEF] text-[#006644]'
                              : 'bg-[#FFEBE6] text-[#DE350B]'
                          }`}
                        >
                          {keyItem.active ? 'Active' : 'Revoked'}
                        </span>
                        <span className="text-[10.5px] font-semibold text-[var(--txt-3)] whitespace-nowrap">
                          {assignedUsers.length}{' '}
                          {assignedUsers.length === 1 ? 'user' : 'users'}
                        </span>
                      </div>
                    </div>

                    {/* Row 3: Uniform 2-Column Linked Projects Toggle Grid */}
                    <div className="pt-2 border-t border-[var(--border-divider)] space-y-1.5">
                      <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                        <span className="flex items-center gap-1">
                          <FolderKanban className="w-3 h-3 text-[#0052CC]" />
                          Linked Projects
                        </span>
                        <span className="font-semibold normal-case tracking-normal">
                          Tap to toggle
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {projects.map((proj) => {
                          const isLinked =
                            keyItem.projectIds.length === 0 ||
                            keyItem.projectIds.includes(proj.id);
                          return (
                            <button
                              key={proj.id}
                              type="button"
                              onClick={() =>
                                onToggleKeyProjectLink &&
                                onToggleKeyProjectLink(keyItem.keyCode, proj.id)
                              }
                              className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer min-w-0 ${
                                isLinked
                                  ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                  : 'bg-[var(--bg-input)] text-[var(--txt-3)] border-[var(--border)] opacity-65'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ background: proj.color }}
                                />
                                <span className="truncate">{proj.name}</span>
                              </span>
                              {isLinked && <Check className="w-3 h-3 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* ── Desktop Access Key Card (>= 768px — Untouched) ── */}
                  <div
                    className={`hidden md:block p-3.5 rounded-xl border space-y-2.5 ${
                      keyItem.active
                        ? 'bg-[var(--bg-card)] border-[var(--border)]'
                        : 'bg-[var(--bg-input)] border-[var(--border)] opacity-70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-md bg-[#DEEBFF] text-[#0052CC] border border-[#B3D4FF]">
                          {keyItem.keyCode}
                        </span>
                        <span className="text-xs font-bold text-[var(--txt)]">
                          {keyItem.label}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded uppercase ${
                            keyItem.active
                              ? 'bg-[#E3FCEF] text-[#006644]'
                              : 'bg-[#FFEBE6] text-[#DE350B]'
                          }`}
                        >
                          {keyItem.active ? 'ACTIVE' : 'REVOKED'}
                        </span>
                        <span className="text-[11px] text-[var(--txt-3)]">
                          &middot; {assignedUsers.length} user(s) assigned
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyKey(keyItem.keyCode)}
                          className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[11px] font-bold text-[#0052CC] cursor-pointer flex items-center gap-1"
                        >
                          {copiedKeyCode === keyItem.keyCode ? (
                            <>
                              <Check className="w-3 h-3 text-[#006644]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy Key</span>
                            </>
                          )}
                        </button>

                        {onToggleAccessKeyActive && (
                          <button
                            type="button"
                            onClick={() => onToggleAccessKeyActive(keyItem.keyCode)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[11px] font-semibold text-[var(--txt-2)] cursor-pointer"
                          >
                            {keyItem.active ? 'Revoke' : 'Activate'}
                          </button>
                        )}

                        {onDeleteAccessKey && accessKeys.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteAccessKey(keyItem.keyCode)}
                            title="Delete Access Key"
                            className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[#DE350B] hover:bg-[#FFEBE6] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Linked Projects Interactive Chips */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[var(--border)]">
                      <span className="text-[10.5px] font-bold text-[var(--txt-3)] flex items-center gap-1 mr-1">
                        <FolderKanban className="w-3 h-3 text-[#0052CC]" />
                        Linked Projects:
                      </span>
                      {projects.map((proj) => {
                        const isLinked =
                          keyItem.projectIds.length === 0 ||
                          keyItem.projectIds.includes(proj.id);
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() =>
                              onToggleKeyProjectLink &&
                              onToggleKeyProjectLink(keyItem.keyCode, proj.id)
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                              isLinked
                                ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                : 'bg-[var(--bg-input)] text-[var(--txt-3)] border-[var(--border)] opacity-60'
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ background: proj.color }}
                            />
                            <span>{proj.name}</span>
                            {isLinked && <Check className="w-3 h-3" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
       * TOP BAR 4: CHATS CONFIGURATION — BACKUP, RESTORE & DEDICATED CLEANUP HUB
       * ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'chats' && (
        <div
          className="p-3 md:p-0 space-y-3.5 md:space-y-4"
          data-testid="admin-chats-configuration-panel"
        >
          {/* Overview KPI Strip (Aligned for Mobile & Desktop, Light & Dark Mode) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            {/* Google Drive 24h Sync Status Card */}
            <div
              data-testid="admin-chats-drive-24h-card"
              className="lg:col-span-5 h-full p-3.5 sm:p-4 rounded-xl bg-[#0052CC]/[0.06] border border-[#0052CC]/25 flex flex-col justify-between gap-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[var(--txt)]">
                <span className="flex items-center gap-2 min-w-0">
                  <Cloud className="w-4 h-4 text-[#2684FF] shrink-0" />
                  <span className="truncate">Google Drive 24h Auto-Sync</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!onUpdateTeamChatsArchive) return;
                    const nextVal = !chatsAutoBackupEnabled;
                    onUpdateTeamChatsArchive(
                      (prev) => ({
                        ...prev,
                        autoBackupEvery24h: nextVal,
                      }),
                      nextVal
                        ? 'Enabled automatic 24-hour Google Drive chat backup'
                        : 'Paused automatic 24-hour Google Drive chat backup'
                    );
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer transition-colors border shrink-0 ${
                    chatsAutoBackupEnabled
                      ? 'bg-[#00875A]/15 text-[#00875A] border-[#00875A]/30'
                      : 'bg-[var(--bg-input)] text-[var(--txt-2)] border-[var(--border)]'
                  }`}
                >
                  {chatsAutoBackupEnabled ? 'Auto 24h: ON' : 'Auto 24h: OFF'}
                </button>
              </div>

              <div className="text-xs text-[var(--txt-2)] flex items-center justify-between gap-2 pt-0.5">
                <span className="shrink-0">Next Auto-Backup:</span>
                <span className="font-bold text-[#2684FF] text-right truncate">
                  {chatsBackupSchedule.formattedCountdown}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--txt-3)] pt-2 border-t border-[#0052CC]/20">
                <span>Archive Size: {chatsRelayStats.estimatedFullKb} KB</span>
                <span
                  className={`font-bold ${
                    user && !needsAuth ? 'text-[#00875A]' : 'text-[#FF991F]'
                  }`}
                >
                  {user && !needsAuth ? 'Drive Connected' : 'Drive Not Signed In'}
                </span>
              </div>
            </div>

            {/* Live App-Held Chat Counts (Responsive 1-col on mobile, 3-col on sm+) */}
            <div className="lg:col-span-7 h-full p-3 sm:p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-stretch">
              <div className="h-full p-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] flex flex-col justify-between gap-1">
                <div className="flex items-center justify-between sm:block">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                    Active Channels
                  </div>
                  <div
                    data-testid="admin-chats-channel-count"
                    className="text-lg font-extrabold text-[var(--txt)] sm:mt-0.5 tabular-nums leading-tight"
                  >
                    {chatsArchiveSummary.totalChannels}
                  </div>
                </div>
                <div className="text-[10px] text-[var(--txt-2)] font-semibold leading-snug">
                  {chatsArchiveSummary.departmentGroupsCount} Depts &middot; {chatsArchiveSummary.customGroupChannels} Groups &middot; {chatsArchiveSummary.dmChannels} DMs
                </div>
              </div>

              <div className="h-full p-3 rounded-lg bg-[#00875A]/[0.08] border border-[#00875A]/25 flex flex-col justify-between gap-1">
                <div className="flex items-center justify-between sm:block">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#00875A]">
                    Total Messages
                  </div>
                  <div
                    data-testid="admin-chats-message-count"
                    className="text-lg font-extrabold text-[#00875A] sm:mt-0.5 tabular-nums leading-tight"
                  >
                    {chatsRelayStats.totalFullMessages}
                  </div>
                </div>
                <div className="text-[10px] text-[var(--txt-2)] font-semibold leading-snug">
                  {chatsRelayStats.estimatedFullKb} KB App History
                </div>
              </div>

              <div className="h-full p-3 rounded-lg bg-[#0052CC]/[0.07] border border-[#0052CC]/25 flex flex-col justify-between gap-1">
                <div className="flex items-center justify-between sm:block">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#2684FF]">
                    Last Drive Backup
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[var(--txt)] sm:mt-1 tabular-nums leading-tight">
                    {teamChatsArchive?.lastGoogleDriveBackupAt
                      ? new Date(
                          teamChatsArchive.lastGoogleDriveBackupAt
                        ).toLocaleDateString()
                      : 'Not yet'}
                  </div>
                </div>
                <div className="text-[10px] text-[#2684FF] font-semibold leading-snug">
                  Drive Protected
                </div>
              </div>
            </div>
          </div>

          {/* Animated Backup / Restore Progress & Completion Tracker */}
          {chatsBackupProgress && (
            <div ref={chatsProgressRef}>
              <BackupRestoreProgressCard
                state={chatsBackupProgress}
                onDismiss={() => setChatsBackupProgress(null)}
                testId="chats-backup-restore-progress"
              />
            </div>
          )}

          {/* Inline Status Feedback Banner for Cleanup or Non-Progress Notices */}
          {chatsJsonStatus && !chatsBackupProgress && (
            <div
              data-testid="settings-chats-json-status"
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 border ${
                chatsJsonStatus.type === 'success'
                  ? 'bg-[#00875A]/12 border-[#00875A]/35 text-[#00875A]'
                  : 'bg-[#DE350B]/12 border-[#DE350B]/35 text-[#DE350B]'
              }`}
            >
              <span>{chatsJsonStatus.message}</span>
              <button
                type="button"
                onClick={() => setChatsJsonStatus(null)}
                className="text-current opacity-75 hover:opacity-100 text-[11px] font-extrabold cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* ── SECTIONS 1 & 2: SIDE-BY-SIDE ON DESKTOP (lg+), STACKED ON MOBILE ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
            {/* ── SECTION 1: CHATS BACKUP (Google Drive + Local .JSON Export) ── */}
            <div
              data-testid="admin-chats-backup-section"
              className="h-full p-3.5 sm:p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <UploadCloud className="w-4 h-4 text-[#2684FF] shrink-0" />
                    <h4 className="text-xs font-extrabold text-[var(--txt)]">
                      1. Chats Backup (Google Drive &amp; Local .JSON)
                    </h4>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0 ${
                      user && !needsAuth
                        ? 'bg-[#00875A]/12 text-[#00875A] border-[#00875A]/30'
                        : 'bg-[#FF991F]/12 text-[#FF991F] border-[#FF991F]/30'
                    }`}
                  >
                    {user && !needsAuth ? 'Google Drive Connected' : 'Sign in for Drive'}
                  </span>
                </div>

                <p className="text-[11px] text-[var(--txt-3)] leading-relaxed">
                  Saves all chat settings, channels, studio departments, custom group chats, DMs, replies, @Mentions, and @Scene/@Shot links to:
                </p>

                <div className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] font-mono text-[10.5px] text-[#2684FF] break-all">
                  My Drive / {DRIVE_ROOT_FOLDER_NAME} / {WORKSPACE_BACKUP_FOLDERS.teamChats} / {DRIVE_CHATS_BACKUP_FILENAME}
                </div>

                {/* Included Backup & Restore Package Scope Breakdown */}
                <div
                  data-testid="chats-backup-package-scope"
                  className="p-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] space-y-1.5 text-[11px]"
                >
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                    Included Backup Package
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-[#0052CC]/12 text-[#2684FF] border border-[#0052CC]/25 font-bold">
                      Auto 24h: {chatsAutoBackupEnabled ? 'ON' : 'OFF'} &middot; {teamChatsArchive?.rollingCloudLimitPerChannel || DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL} Relay Limit
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] text-[var(--txt)] border border-[var(--border)] font-bold">
                      {chatsArchiveSummary.totalChannels} Channels ({chatsArchiveSummary.announcementChannels} Announce &middot; {chatsArchiveSummary.projectChannels} Project)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#6554C0]/15 text-[#8777D9] border border-[#6554C0]/30 font-bold">
                      {chatsArchiveSummary.departmentGroupsCount} Departments
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#00875A]/12 text-[#00875A] border border-[#00875A]/25 font-bold">
                      {chatsArchiveSummary.customGroupChannels} Group Chats &middot; {chatsArchiveSummary.dmChannels} DMs
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] text-[var(--txt-2)] border border-[var(--border)] font-bold">
                      {chatsArchiveSummary.totalMessages} Messages
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {user && !needsAuth ? (
                    <button
                      type="button"
                      data-testid="btn-backup-chats-drive"
                      disabled={
                        isChatsDriveBusy ||
                        isChatsProgressBusy ||
                        !onBackupChatsToGoogleDrive ||
                        chatsDriveBackupBlockedEmpty
                      }
                      onClick={async () => {
                        if (!onBackupChatsToGoogleDrive) return;
                        setChatsJsonStatus(null);
                        setIsChatsDriveBusy(true);
                        scrollProgressIntoView(chatsProgressRef);
                        try {
                          await runAnimatedBackupRestoreFlow({
                            kind: 'backup-drive-chats',
                            onStateChange: setChatsBackupProgress,
                            execute: async () => {
                              const res = await onBackupChatsToGoogleDrive();
                              if (res && typeof res === 'object') {
                                return { ok: res.ok, message: res.message };
                              }
                              return {
                                ok: true,
                                message: `Backed up ${chatsArchiveSummary.totalChannels} channels (${chatsArchiveSummary.departmentGroupsCount} departments, ${chatsArchiveSummary.customGroupChannels} group chats, chat settings & ${chatsRelayStats.totalFullMessages} messages) to Google Drive.`,
                              };
                            },
                          });
                        } finally {
                          setIsChatsDriveBusy(false);
                        }
                      }}
                      className="w-full h-10 px-3.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <UploadCloud className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {isChatsDriveBusy ||
                        (isChatsProgressBusy && chatsBackupProgress?.kind === 'backup-drive-chats')
                          ? 'Backing up Chats to Drive…'
                          : 'Backup Chats to Google Drive'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isLoggingIn}
                      onClick={() => onGoogleLogin()}
                      className="w-full h-10 px-3.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Cloud className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {isLoggingIn
                          ? 'Connecting Google Drive…'
                          : 'Sign in with Google Drive'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="btn-export-chats-json"
                    disabled={isChatsProgressBusy}
                    onClick={() => {
                      if (!teamChatsArchive) return;
                      setChatsJsonStatus(null);
                      scrollProgressIntoView(chatsProgressRef);
                      void runAnimatedBackupRestoreFlow({
                        kind: 'backup-json-chats',
                        onStateChange: setChatsBackupProgress,
                        execute: () => {
                          const payload: TeamChatBackupArchive = packageTeamChatBackupArchive(
                            {
                              ...teamChatsArchive,
                              exportedAt: new Date().toISOString(),
                            },
                            groups
                          );
                          const expSummary = summarizeTeamChatArchiveContents(
                            payload,
                            groups
                          );
                          const blob = new Blob([JSON.stringify(payload, null, 2)], {
                            type: 'application/json',
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `film_studio_team_chats_backup_${new Date()
                            .toISOString()
                            .slice(0, 10)}.json`;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(url);
                          return {
                            ok: true,
                            message: `Exported ${expSummary.totalChannels} channels (${expSummary.departmentGroupsCount} departments, ${expSummary.customGroupChannels} group chats, ${expSummary.dmChannels} DMs, chat settings & ${expSummary.totalMessages} messages) to .JSON.`,
                          };
                        },
                      });
                    }}
                    className="w-full h-10 px-3.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)] disabled:opacity-50 text-[var(--txt)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {isChatsProgressBusy && chatsBackupProgress?.kind === 'backup-json-chats'
                        ? 'Exporting Chats .JSON…'
                        : 'Export Chats .JSON'}
                    </span>
                  </button>
                </div>

                {chatsDriveBackupBlockedEmpty && (
                  <div className="text-[11px] font-semibold text-[#00875A] bg-[#00875A]/[0.08] border border-[#00875A]/25 rounded-lg px-3 py-2 flex items-start gap-2">
                    <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      Overwrite protection active: 0 active messages in app storage — your existing Google Drive chat backup will never be overwritten with an empty archive.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* ── SECTION 2: CHATS RESTORE (Google Drive + Local .JSON + 1-Click Pre-Cleanup Snapshot) ── */}
            <div
              data-testid="admin-chats-restore-section"
              className="h-full p-3.5 sm:p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[#00875A] shrink-0" />
                  <h4 className="text-xs font-extrabold text-[var(--txt)]">
                    2. Chats Restore (Google Drive, Local .JSON &amp; Pre-Cleanup Snapshot)
                  </h4>
                </div>
                <p className="text-[11px] text-[var(--txt-3)] leading-relaxed">
                  Losslessly restores backed-up chat settings, channels, studio departments, custom group chats, DMs, and message history even after a Cleanup wipe, and syncs restored chats to all connected devices.
                </p>

                {preCleanupChatsSnapshotInfo ? (
                  <div
                    data-testid="precleanup-snapshot-meta"
                    className="text-[11px] text-[var(--txt-2)] bg-[var(--bg-input)] border border-[var(--border)] rounded-lg p-2.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#00875A]">
                        Local Pre-Cleanup Recovery Snapshot Ready
                      </span>
                      {preCleanupChatsSnapshotInfo.savedAt && (
                        <span className="font-mono text-[10px] text-[var(--txt-3)]">
                          Captured {new Date(preCleanupChatsSnapshotInfo.savedAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-[var(--txt)]">
                      {preCleanupChatsSnapshotInfo.channelCount} channels &middot;{' '}
                      {preCleanupChatsSnapshotInfo.departmentCount} departments &middot;{' '}
                      {preCleanupChatsSnapshotInfo.groupChatCount} group chats &middot;{' '}
                      {preCleanupChatsSnapshotInfo.dmCount} DMs &middot;{' '}
                      {preCleanupChatsSnapshotInfo.messageCount} messages
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-[var(--txt-3)] bg-[var(--bg-input)] border border-[var(--border)] rounded-lg p-2.5">
                    <span className="font-bold text-[var(--txt-2)]">Local Pre-Cleanup Snapshot:</span>{' '}
                    Automatically captured on this device whenever you run Section 3 Chats Cleanup with snapshot saving enabled.
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {user && !needsAuth && (
                    <button
                      type="button"
                      data-testid="btn-restore-chats-drive"
                      disabled={
                        isChatsDriveBusy || isChatsProgressBusy || !onRestoreChatsFromGoogleDrive
                      }
                      onClick={async () => {
                        if (!onRestoreChatsFromGoogleDrive) return;
                        setChatsJsonStatus(null);
                        setIsChatsDriveBusy(true);
                        scrollProgressIntoView(chatsProgressRef);
                        try {
                          await runAnimatedBackupRestoreFlow({
                            kind: 'restore-drive-chats',
                            onStateChange: setChatsBackupProgress,
                            execute: async () => {
                              const res = await onRestoreChatsFromGoogleDrive();
                              if (res && typeof res === 'object') {
                                return { ok: res.ok, message: res.message };
                              }
                              return {
                                ok: true,
                                message: 'Restored & merged Team Chats from Google Drive.',
                              };
                            },
                          });
                        } finally {
                          setIsChatsDriveBusy(false);
                        }
                      }}
                      className="w-full h-10 px-3.5 rounded-lg bg-[#0052CC]/[0.10] border border-[#0052CC]/35 text-[#2684FF] hover:bg-[#0052CC]/[0.18] disabled:opacity-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <DownloadCloud className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {isChatsProgressBusy && chatsBackupProgress?.kind === 'restore-drive-chats'
                          ? 'Restoring from Drive…'
                          : 'Restore & Merge from Drive'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="btn-restore-chats-json"
                    disabled={isChatsProgressBusy}
                    onClick={() => chatsJsonRestoreInputRef.current?.click()}
                    className={`w-full h-10 px-3.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)] disabled:opacity-50 text-[var(--txt)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      !(user && !needsAuth) ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {isChatsProgressBusy && chatsBackupProgress?.kind === 'restore-json-chats'
                        ? 'Restoring from .JSON…'
                        : 'Restore Chats from .JSON'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="btn-restore-precleanup-chats"
                    disabled={
                      isChatsDriveBusy ||
                      isChatsProgressBusy ||
                      !onRestoreChatsFromPreCleanupSnapshot ||
                      !preCleanupChatsSnapshotInfo
                    }
                    onClick={async () => {
                      if (!onRestoreChatsFromPreCleanupSnapshot) return;
                      setChatsJsonStatus(null);
                      setIsChatsDriveBusy(true);
                      scrollProgressIntoView(chatsProgressRef);
                      try {
                        await runAnimatedBackupRestoreFlow({
                          kind: 'restore-snapshot-chats',
                          onStateChange: setChatsBackupProgress,
                          execute: async () => {
                            const res = await onRestoreChatsFromPreCleanupSnapshot();
                            if (res && typeof res === 'object') {
                              return { ok: res.ok, message: res.message };
                            }
                            return {
                              ok: true,
                              message: 'Restored Team Chats from local pre-cleanup snapshot.',
                            };
                          },
                        });
                      } finally {
                        setIsChatsDriveBusy(false);
                      }
                    }}
                    className="sm:col-span-2 w-full h-10 px-3.5 rounded-lg bg-[#00875A]/12 border border-[#00875A]/35 text-[#00875A] hover:bg-[#00875A]/20 disabled:opacity-45 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {isChatsProgressBusy && chatsBackupProgress?.kind === 'restore-snapshot-chats'
                        ? 'Restoring Snapshot…'
                        : preCleanupChatsSnapshotInfo
                        ? `Restore Pre-Cleanup Snapshot (${preCleanupChatsSnapshotInfo.messageCount} msgs)`
                        : 'No Local Pre-Cleanup Snapshot Yet'}
                    </span>
                  </button>
                </div>

                <input
                  ref={chatsJsonRestoreInputRef}
                  type="file"
                  accept=".json,application/json"
                  data-testid="input-settings-restore-chats-json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file || !onUpdateTeamChatsArchive) return;
                    setChatsJsonStatus(null);
                    scrollProgressIntoView(chatsProgressRef);
                    void runAnimatedBackupRestoreFlow({
                      kind: 'restore-json-chats',
                      subtitle: file.name,
                      onStateChange: setChatsBackupProgress,
                      execute: () =>
                        new Promise((resolve) => {
                          const reader = new FileReader();
                          reader.onerror = () => {
                            resolve({
                              ok: false,
                              message: `Could not read "${file.name}". Please choose a valid .JSON backup file.`,
                            });
                          };
                          reader.onload = () => {
                            try {
                              const parsed = JSON.parse(String(reader.result));
                              const incoming = extractTeamChatsArchiveFromBackupJson(parsed);
                              if (!incoming) {
                                resolve({
                                  ok: false,
                                  message:
                                    'Invalid Team Chats backup file. Please select a valid chats or master workspace .JSON backup.',
                                });
                                return;
                              }
                              const inSummary = summarizeTeamChatArchiveContents(
                                incoming,
                                incoming.teamGroups
                              );
                              onUpdateTeamChatsArchive(
                                (prev) => restoreTeamChatArchive(prev, incoming),
                                'Restored & merged Team Chats backup (settings, channels, departments & group chats) from local JSON file',
                                { restoreMode: true }
                              );
                              resolve({
                                ok: true,
                                message: `Restored & merged ${inSummary.totalChannels} channels (${inSummary.departmentGroupsCount} departments, ${inSummary.customGroupChannels} group chats, ${inSummary.dmChannels} DMs, chat settings & ${inSummary.totalMessages} backed-up messages) from "${file.name}".`,
                              });
                            } catch {
                              resolve({
                                ok: false,
                                message: `Could not read "${file.name}". Please choose a valid .JSON backup file.`,
                              });
                            }
                          };
                          reader.readAsText(file);
                        }),
                    });
                  }}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          {/* ── SECTION 3: DEDICATED CHATS CLEANUP (APP-HELD DATA ONLY — DANGER ZONE) ── */}
          <div
            data-testid="admin-chats-cleanup-section"
            className="p-3.5 sm:p-4 rounded-xl border border-[#DE350B]/35 bg-[#DE350B]/[0.05] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Trash2 className="w-4 h-4 text-[#DE350B] shrink-0" />
                <h4 className="text-xs font-extrabold text-[var(--txt)]">
                  3. Chats Cleanup (Application-Held Data Only)
                </h4>
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#DE350B]/15 text-[#DE350B] border border-[#DE350B]/25 shrink-0">
                Danger Zone
              </span>
            </div>
            <p className="text-[11px] text-[var(--txt-2)] leading-relaxed">
              Clean Team Chats directly here without affecting Projects, Screenplays, Media Library, or Tasks.
            </p>

            {/* Strict Google Drive Backup Protection Notice */}
            <div
              data-testid="admin-chats-drive-protection-banner"
              className="flex items-start gap-2 px-3 py-2 rounded-lg bg-[#00875A]/12 border border-[#00875A]/30 text-[11px] font-bold text-[#00875A]"
            >
              <Shield className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Google Drive Backup Files Protected: Cleanup NEVER deletes, trashes, or overwrites any Google Drive backup files (including Team Chats backups). It wipes ONLY application-held chat data (browser storage, app server store &amp; live sync relay).
              </span>
            </div>

            {/* Cleanup Scope Selector + Action Button (Aligned 40px height on mobile & desktop) */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3">
              <div className="space-y-1 flex-1 min-w-0">
                <label
                  htmlFor="select-chats-cleanup-mode"
                  className="block text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-2)]"
                >
                  Select Chats Cleanup Scope
                </label>
                <select
                  id="select-chats-cleanup-mode"
                  data-testid="select-chats-cleanup-mode"
                  disabled={isRunningChatsCleanup}
                  value={chatsCleanupMode}
                  onChange={(e) => {
                    setChatsCleanupMode(e.target.value as ChatCleanupMode);
                    setIsConfirmingChatsCleanup(false);
                    setChatsCleanupCompletedAt(null);
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#DE350B] cursor-pointer truncate"
                >
                  <option value="full-chats">
                    Full Chats Wipe — All Messages, Drafts, Custom Groups &amp; DMs ({chatsRelayStats.totalFullMessages} msgs, {chatsCustomAndDmCount} custom/DM)
                  </option>
                  <option value="messages-only">
                    Messages &amp; Drafts Only — Keep Custom Groups &amp; DM Threads ({chatsRelayStats.totalFullMessages} msgs)
                  </option>
                </select>
              </div>

              <button
                type="button"
                data-testid="btn-initiate-chats-cleanup"
                disabled={isRunningChatsCleanup || !onExecuteFullCleanup}
                onClick={() => setIsConfirmingChatsCleanup(true)}
                className="w-full sm:w-auto h-10 flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#DE350B] hover:bg-[#BF2600] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 transition-colors shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isRunningChatsCleanup ? 'Cleaning Chats…' : 'Clean Chats Data'}
                </span>
              </button>
            </div>

            {/* Local Pre-Cleanup Recovery Snapshot Toggle */}
            <label
              htmlFor="checkbox-chats-cleanup-snapshot"
              className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] cursor-pointer"
            >
              <input
                id="checkbox-chats-cleanup-snapshot"
                data-testid="checkbox-chats-cleanup-snapshot"
                type="checkbox"
                disabled={isRunningChatsCleanup}
                checked={chatsCleanupSnapshotChecked}
                onChange={(e) => setChatsCleanupSnapshotChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0052CC] rounded cursor-pointer shrink-0"
              />
              <div className="text-[11px] text-[var(--txt-2)] leading-relaxed">
                <span className="font-bold text-[var(--txt)]">
                  Save local pre-cleanup snapshot on this device before cleaning
                </span>{' '}
                — enables 1-click recovery in Section 2 above without touching Google Drive.
              </div>
            </label>

            {/* 2-Step Confirmation Banner */}
            {isConfirmingChatsCleanup && !isRunningChatsCleanup && (
              <div
                data-testid="chats-cleanup-confirm-banner"
                className="p-3.5 rounded-xl bg-[#DE350B]/[0.12] border border-[#DE350B]/45 space-y-2.5"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#DE350B] shrink-0 mt-0.5" />
                  <div className="text-xs min-w-0">
                    <div className="font-extrabold text-[#DE350B]">
                      Confirm App-Held Chats Cleanup ({chatsCleanupMode === 'messages-only' ? 'Messages & Drafts Only' : 'Full Chats Wipe'})
                    </div>
                    <p className="text-[11px] text-[var(--txt-2)] mt-0.5 leading-relaxed">
                      {chatsCleanupMode === 'messages-only'
                        ? `This will permanently wipe ${chatsRelayStats.totalFullMessages} app-held message(s) and drafts while preserving your ${chatsCustomAndDmCount} custom group/DM thread(s) and all Google Drive backups.`
                        : `This will permanently wipe ${chatsRelayStats.totalFullMessages} app-held message(s), drafts, and ${chatsCustomAndDmCount} custom group/DM channel(s) across browser storage, app server store, and live sync relay. All Google Drive backups stay untouched.`}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
                  <button
                    type="button"
                    data-testid="btn-cancel-chats-cleanup"
                    onClick={() => setIsConfirmingChatsCleanup(false)}
                    className="w-full sm:w-auto h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-bold text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    data-testid="btn-confirm-chats-cleanup"
                    onClick={handleRunDedicatedChatsCleanup}
                    className="w-full sm:w-auto h-9 flex items-center justify-center gap-1.5 px-4 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-xs font-extrabold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Confirm &amp; Clean App Chats Now</span>
                  </button>
                </div>
              </div>
            )}

            {/* Live 5-Step Progress Panel for Dedicated Chats Cleanup */}
            {chatsCleanupSteps.length > 0 && (
              <div
                data-testid="chats-cleanup-live-status-panel"
                className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {isRunningChatsCleanup ? (
                      <RefreshCw className="w-4 h-4 text-[#2684FF] animate-spin shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[#00875A] shrink-0" />
                    )}
                    <span
                      data-testid="chats-cleanup-status-headline"
                      className="text-xs font-extrabold text-[var(--txt)]"
                    >
                      {isRunningChatsCleanup
                        ? `Cleaning App-Held Chats (${chatsCleanupProgressPercent}%)`
                        : `Chats Cleanup Completed (100%)${
                            chatsCleanupCompletedAt ? ` · ${chatsCleanupCompletedAt}` : ''
                          }`}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-extrabold px-2 py-0.5 rounded bg-[#00875A]/15 text-[#00875A]">
                    {chatsCleanupProgressPercent}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--bg-input)] overflow-hidden border border-[var(--border)]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      chatsCleanupProgressPercent === 100
                        ? 'bg-[#00875A]'
                        : 'bg-[#2684FF]'
                    }`}
                    style={{ width: `${chatsCleanupProgressPercent}%` }}
                  />
                </div>
                <div className="space-y-1.5">
                  {chatsCleanupSteps.map((step) => (
                    <div
                      key={step.id}
                      data-testid={`chats-cleanup-step-${step.id}`}
                      data-step-status={step.status}
                      className="flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--txt)]">{step.label}</div>
                        {step.detail && (
                          <div className="text-[var(--txt-3)] mt-0.5">{step.detail}</div>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                          step.status === 'completed'
                            ? 'bg-[#00875A]/15 text-[#00875A]'
                            : step.status === 'running'
                            ? 'bg-[#2684FF]/15 text-[#2684FF]'
                            : 'bg-[var(--bg-card)] text-[var(--txt-3)]'
                        }`}
                      >
                        {step.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Configured Channels, Departments & Group Chats Directory (Theme-Aware & Responsive Grid) */}
          {teamChatsArchive && teamChatsArchive.channels.length > 0 && (() => {
            const visibleConfiguredChannels = getVisibleChatChannelsForUser(teamChatsArchive, {
              isMasterAdmin: true,
              userId: 'MASTER-01',
              visibleProjectIds: projects.map((p) => p.id),
              teamUsers: createdTeamUsers,
              permissionPresets: presets,
            });
            return (
              <div
                data-testid="configured-chats-directory"
                className="p-3.5 sm:p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquare className="w-4 h-4 text-[#2684FF] shrink-0" />
                    <h4 className="text-xs font-extrabold text-[var(--txt)]">
                      4. Configured Studio Channels, Departments &amp; Group Chats ({visibleConfiguredChannels.length})
                    </h4>
                  </div>
                  <span className="text-[10.5px] font-semibold text-[var(--txt-3)]">
                    Included in Backup &amp; Restore
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-0.5 items-stretch">
                  {visibleConfiguredChannels.map((ch) => {
                    const msgCount = (
                      teamChatsArchive.messagesByChannel?.[ch.id] || []
                    ).length;
                    const typeLabel =
                      ch.type === 'custom'
                        ? 'Group Chat'
                        : ch.type === 'department'
                        ? 'Department'
                        : ch.type === 'dm'
                        ? 'Direct Message'
                        : ch.type === 'project'
                        ? 'Project'
                        : 'Announcement';
                    const memberLabel =
                      Array.isArray(ch.memberIds) && ch.memberIds.includes('ALL')
                        ? 'All Crew'
                        : `${(ch.memberIds || []).length} members`;
                    const flags: string[] = [];
                    if (ch.isAnnouncementOnly) flags.push('Announce-Only');
                    if (ch.allowGuestRead) flags.push('Guest Read');
                    if (ch.frozen) flags.push('Locked');
                    return (
                      <div
                        key={ch.id}
                        data-testid={`configured-chat-channel-${ch.id}`}
                        className="h-full min-h-[56px] p-2.5 sm:p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] flex items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-[var(--txt)] truncate">
                            {formatChatChannelDisplayName(
                              ch,
                              'MASTER-01',
                              'Dhinakaran (MASTER-01)',
                              createdTeamUsers
                            )}
                          </div>
                          <div className="text-[10px] text-[var(--txt-3)] truncate mt-0.5">
                            {typeLabel} &middot; {memberLabel} &middot; {msgCount} msgs
                            {flags.length > 0 ? ` · ${flags.join(', ')}` : ''}
                          </div>
                        </div>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] shrink-0">
                          {typeLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}
      </div>

      {/* ════════════════════════════════════════════════════════════════════════
       * POPUP MODAL 0: CREATE MASTER TEAM ACCESS KEY & LINK TO PROJECT(S)
       * ════════════════════════════════════════════════════════════════════════ */}
      {keyModalOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setKeyModalOpen(false);
          }}
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 sm:p-6 pt-2 md:pt-6 w-full md:max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <MobileSheetHandle />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-display text-base font-extrabold text-[var(--txt)]">
                    Create Master Team Access Key &amp; Link to Project(s)
                  </h4>
                  <p className="text-xs text-[var(--txt-3)]">
                    Create a Team Access Key and assign it to one or multiple projects
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setKeyModalOpen(false)}
                aria-label="Close access key modal"
                className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewKeySubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                    Team Access Key Code *
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      aria-label="New Team Access Key Code"
                      value={newKeyCode}
                      onChange={(e) => setNewKeyCode(e.target.value.toUpperCase())}
                      placeholder="e.g. FS-UNIT1-2026"
                      maxLength={32}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] font-mono text-xs font-bold text-[#0052CC] focus:outline-none focus:border-[#0052CC]"
                    />
                    <button
                      type="button"
                      onClick={() => setNewKeyCode(generateTeamAccessKey())}
                      title="Generate random Team Access Key"
                      className="px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-xs font-semibold text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                    Key Label / Unit Description *
                  </label>
                  <input
                    type="text"
                    aria-label="New Team Access Key Label"
                    value={newKeyLabel}
                    onChange={(e) => setNewKeyLabel(e.target.value)}
                    placeholder="e.g. Kaala Iravu Writing Room Key"
                    maxLength={80}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                  />
                </div>
              </div>

              {/* Project Assignment Checkboxes (One or Multiple Projects) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold text-[var(--txt-2)]">
                    Assign Key to Project(s) (Select One or Multiple) *
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedKeyProjectIds(projects.map((p) => p.id))}
                      className="text-[10.5px] font-bold text-[#0052CC] hover:underline cursor-pointer"
                    >
                      Select All ({projects.length})
                    </button>
                    <span className="text-[var(--txt-3)]">&middot;</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedKeyProjectIds(projects[0] ? [projects[0].id] : [])
                      }
                      className="text-[10.5px] font-semibold text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                    >
                      First Only
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {projects.map((proj) => {
                    const checked = selectedKeyProjectIds.includes(proj.id);
                    return (
                      <label
                        key={proj.id}
                        className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                          checked
                            ? 'bg-[#DEEBFF]/70 border-[#0052CC] text-[#172B4D]'
                            : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--txt-2)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProjectSelectionForNewKey(proj.id)}
                          className="rounded border-[var(--border)] text-[#0052CC]"
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ background: proj.color }}
                        />
                        <span className="truncate">{proj.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                <span className="text-[11px] text-[var(--txt-3)]">
                  Linked to {selectedKeyProjectIds.length} of {projects.length} project(s)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setKeyModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isTeamBusy ||
                      !newKeyCode.trim() ||
                      selectedKeyProjectIds.length === 0
                    }
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create &amp; Save Team Access Key</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
       * POPUP MODAL 1: 3-STEP CREATE / EDIT USER WIZARD
       * ════════════════════════════════════════════════════════════════════════ */}
      {userModalOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setUserModalOpen(false);
          }}
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 sm:p-6 pt-2 md:pt-6 w-full md:max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <MobileSheetHandle />
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center font-bold">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-display text-base font-extrabold text-[var(--txt)]">
                    {editingUserMode ? `Edit User (${newUserId})` : 'Create Team User Account'}
                  </h4>
                  <p className="text-xs text-[var(--txt-3)]">
                    3-Step Wizard: User Details &rarr; Permissions &amp; Password &rarr; Sharing &amp; Sync
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                aria-label="Close user modal"
                className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Progress Indicator Bar */}
            <div className="flex items-center justify-between gap-1 p-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
              {/* Step 1 Badge */}
              <button
                type="button"
                onClick={() => setCreateUserStep(1)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  createUserStep === 1
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : createUserStep > 1
                    ? 'bg-[#E3FCEF] text-[#006644]'
                    : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white/20 text-[10px] flex items-center justify-center font-extrabold">
                  1
                </span>
                <span>User Details</span>
              </button>

              <span className="text-[var(--txt-3)] font-mono">&rarr;</span>

              {/* Step 2 Badge */}
              <button
                type="button"
                onClick={() => {
                  if (createUserStep > 1) setCreateUserStep(2);
                  else handleStep1Next();
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  createUserStep === 2
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : createUserStep > 2
                    ? 'bg-[#E3FCEF] text-[#006644]'
                    : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white/20 text-[10px] flex items-center justify-center font-extrabold">
                  2
                </span>
                <span>Permissions &amp; Password</span>
              </button>

              <span className="text-[var(--txt-3)] font-mono">&rarr;</span>

              {/* Step 3 Badge */}
              <button
                type="button"
                onClick={() => {
                  if (createUserStep === 3) return;
                  if (createUserStep === 1) handleStep1Next();
                  if (createUserStep === 2) handleStep2Next();
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  createUserStep === 3
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white/20 text-[10px] flex items-center justify-center font-extrabold">
                  3
                </span>
                <span>Share &amp; Sync</span>
              </button>
            </div>

            {userFormError && (
              <div className="p-3 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-bold text-[#DE350B] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{userFormError}</span>
              </div>
            )}

            {/* ── STEP 1: USER DETAILS & ACCOUNT TYPE (TEAM USER vs GUEST USER) ── */}
            {createUserStep === 1 && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-[#DEEBFF]/30 border border-[#B3D4FF] text-xs text-[#0052CC] font-semibold">
                  Step 1 of 3: Select Account Type (Team User or Guest User), then enter User ID, Name, and Email.
                </div>

                {/* Account Type Selector: Team User vs Guest User */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1.5">
                    Select User Account Type *
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => switchAccountTypeInWizard('team')}
                      className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        newUserAccountType === 'team'
                          ? 'bg-[#DEEBFF]/70 border-[#0052CC] ring-1 ring-[#0052CC]'
                          : 'bg-[var(--bg-input)] border-[var(--border)] hover:border-[#0052CC]'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-display text-xs font-extrabold text-[var(--txt)]">
                        <Users className="w-4 h-4 text-[#0052CC]" />
                        <span>Team User</span>
                      </div>
                      <p className="text-[10.5px] text-[var(--txt-3)] mt-1">
                        Standard production crew (FS-USR-01) with 4-level role permissions &amp; editing.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => switchAccountTypeInWizard('guest')}
                      className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        newUserAccountType === 'guest'
                          ? 'bg-[#EAE6FF] border-[#6554C0] ring-1 ring-[#6554C0]'
                          : 'bg-[var(--bg-input)] border-[var(--border)] hover:border-[#6554C0]'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-display text-xs font-extrabold text-[#403294]">
                        <ShieldAlert className="w-4 h-4 text-[#6554C0]" />
                        <span>Guest User (Read-Only)</span>
                      </div>
                      <p className="text-[10.5px] text-[var(--txt-3)] mt-1">
                        7-char G ID (e.g. G849201), 100% Read-Only, No Copy/Export, auto-locked on Expiry Date.
                      </p>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {/* User ID */}
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                      {newUserAccountType === 'guest'
                        ? 'Guest User ID (Starts with G, Exact 7 Characters) *'
                        : 'Team User ID *'}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        aria-label="Create User ID"
                        value={newUserId}
                        readOnly={editingUserMode}
                        onChange={(e) => {
                          const raw = e.target.value.toUpperCase();
                          if (newUserAccountType === 'guest') {
                            const cleaned = raw.replace(/[^A-Z0-9]/g, '').slice(0, 7);
                            setNewUserId(
                              cleaned.startsWith('G')
                                ? cleaned
                                : `G${cleaned.replace(/^G/, '')}`.slice(0, 7)
                            );
                          } else {
                            setNewUserId(raw);
                          }
                        }}
                        placeholder={
                          newUserAccountType === 'guest' ? 'G849201' : 'FS-USR-01'
                        }
                        maxLength={newUserAccountType === 'guest' ? 7 : 24}
                        className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] font-mono text-xs font-bold text-[#0052CC] focus:outline-none focus:border-[#0052CC]"
                      />
                      {newUserAccountType === 'guest' && !editingUserMode && (
                        <button
                          type="button"
                          onClick={() =>
                            setNewUserId(generateGuestUserId(createdTeamUsers))
                          }
                          title="Auto-generate 7-character Guest ID starting with G"
                          className="px-3 py-2 rounded-lg border border-[#C0B6F2] bg-[#EAE6FF] text-[#403294] text-xs font-bold cursor-pointer flex items-center gap-1 shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Auto 7-Char G ID</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--txt-3)] mt-1">
                      {newUserAccountType === 'guest'
                        ? 'Auto-generated 7-character Guest ID starting with G (no hyphen, e.g. G849201).'
                        : 'Unique identifier assigned to this team member (e.g. FS-USR-01).'}
                    </p>
                  </div>

                  {/* Full Name / Guest Name */}
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                      {newUserAccountType === 'guest' ? 'Guest Name *' : 'Full Name *'}
                    </label>
                    <input
                      type="text"
                      aria-label="Create User Full Name"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder={
                        newUserAccountType === 'guest'
                          ? 'e.g. Vikram Guest'
                          : 'e.g. Arun Kumar'
                      }
                      maxLength={80}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                    />
                  </div>

                  {/* Guest Expiry Date (Only for Guest User) */}
                  {newUserAccountType === 'guest' && (
                    <div>
                      <label className="block text-[11px] font-bold text-[#403294] mb-1">
                        Guest Access Expiry Date * (Account Automatically Locked After This Date)
                      </label>
                      <input
                        type="date"
                        aria-label="Guest Access Expiry Date"
                        value={newUserExpiresAt}
                        onChange={(e) => setNewUserExpiresAt(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-lg bg-[#EAE6FF]/40 border border-[#C0B6F2] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#6554C0]"
                      />
                      <p className="text-[10px] text-[var(--txt-3)] mt-1">
                        Once this date passes, the Guest User is automatically locked and cannot log in.
                      </p>
                    </div>
                  )}

                  {/* User Gmail / Email */}
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                      User Gmail / Email * (No duplicates allowed)
                    </label>
                    <input
                      type="email"
                      aria-label="Create User Email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="e.g. arun.director@gmail.com"
                      maxLength={120}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                    />
                    <p className="text-[10px] text-[var(--txt-3)] mt-1">
                      Credentials and direct workspace access links will be prepared for this email.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setUserModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleStep1Next}
                    className="px-5 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <span>Next: Set Permissions &rarr;</span>
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 2: SET USER PERMISSIONS & PASSWORD ── */}
            {createUserStep === 2 && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-[#DEEBFF]/30 border border-[#B3D4FF] text-xs text-[#0052CC] font-semibold">
                  {newUserAccountType === 'guest'
                    ? `Step 2 of 3: Configure Guest Password, Expiry Date, and Project Access Key for ${newUserName || newUserId} (100% Read-Only — Copy & Export Disabled).`
                    : `Step 2 of 3: Assign Production Role, Permission Level, Access Key, and Password for ${newUserName || newUserId}.`}
                </div>

                {newUserAccountType === 'guest' ? (
                  <div className="p-3.5 rounded-xl bg-[#EAE6FF] border border-[#C0B6F2] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#403294]">
                      <ShieldAlert className="w-4 h-4 text-[#6554C0]" />
                      <span>100% Strict Guest Read-Only Policy Active</span>
                    </div>
                    <p className="text-[11px] text-[#403294]/90 leading-relaxed">
                      This Guest User (<strong className="font-mono">{newUserId}</strong>) can only view assigned projects. Text selection/copying (Ctrl+C / Right-Click), screenplay editing, file imports, and all exports/downloads are strictly blocked.
                    </p>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {newUserAccountType === 'team' ? (
                    <>
                      {/* Film Role */}
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                          Film Production Role *
                        </label>
                        <select
                          aria-label="Create User Role"
                          value={newUserRoleSelect}
                          onChange={(e) => setNewUserRoleSelect(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                        >
                          {FILM_TEAM_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                          <option value="CUSTOM">Other / Custom Role…</option>
                        </select>
                      </div>

                      {/* Assign Group */}
                      <div>
                        <label className="block text-[11px] font-bold text-[#0052CC] mb-1">
                          Assign Group (Auto-fills Key &amp; Permission)
                        </label>
                        <select
                          aria-label="Assign User Group"
                          value={newUserGroupId}
                          onChange={(e) => applyGroupDefaultsToUserModal(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#DEEBFF]/40 border border-[#B3D4FF] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                        >
                          <option value="">— Custom / No Group —</option>
                          {groups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {newUserRoleSelect === 'CUSTOM' && (
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                            Custom Film Role *
                          </label>
                          <input
                            type="text"
                            aria-label="Create User Custom Role"
                            value={newUserCustomRole}
                            onChange={(e) => setNewUserCustomRole(e.target.value)}
                            placeholder="e.g. Sound Designer, Stunt Coordinator"
                            maxLength={60}
                            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                          />
                        </div>
                      )}

                      {/* Permission Role Selector — Lists Created Custom Roles + Built-In Presets */}
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                          Permission Role *
                        </label>
                        <select
                          aria-label="Create User Permission"
                          data-testid="create-user-permission-select"
                          value={newUserPermissionPresetId}
                          onChange={(e) => {
                            const pid = e.target.value;
                            setNewUserPermissionPresetId(pid);
                            const found = presets.find((p) => p.id === pid);
                            if (found) {
                              setNewUserPermission(found.baseLevel);
                            }
                          }}
                          className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                        >
                          {presets.some((p) => !p.isSystemDefault) && (
                            <optgroup label="Custom Roles (5-Stage Matrix)">
                              {presets
                                .filter((p) => !p.isSystemDefault)
                                .map((p) => {
                                  const m = buildSubModuleMatrixFromLegacyPreset(p, false);
                                  const cnt = countEnabledSubModules(m);
                                  return (
                                    <option key={p.id} value={p.id}>
                                      {p.name} ({cnt.totalEnabled} modules)
                                    </option>
                                  );
                                })}
                            </optgroup>
                          )}
                          <optgroup label="Built-In Production Presets">
                            {presets
                              .filter((p) => p.isSystemDefault)
                              .map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} (
                                  {
                                    (
                                      TEAM_PERMISSION_SPECS[p.baseLevel] ||
                                      TEAM_PERMISSION_SPECS.view
                                    ).shortLabel
                                  }
                                  )
                                </option>
                              ))}
                          </optgroup>
                        </select>
                        {(() => {
                          const chosen = presets.find((p) => p.id === newUserPermissionPresetId);
                          if (!chosen || !chosen.subModuleMatrix) return null;
                          const info = countEnabledSubModules(chosen.subModuleMatrix);
                          return (
                            <p className="mt-1 text-[10.5px] text-[var(--txt-3)]">
                              Custom Matrix: {info.moduleCount} sub-modules
                              {' · '}Media Library: {info.mediaEnabled ? 'Allowed (Upload Master-Only)' : 'No Access'}
                              {' · '}Chats: {info.chatsEnabled ? 'Allowed' : 'Hidden'}
                            </p>
                          );
                        })()}
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-bold text-[#403294] mb-1">
                        Guest Permission Level (Locked)
                      </label>
                      <div className="w-full px-3 py-2 rounded-lg bg-[#EAE6FF] border border-[#C0B6F2] text-xs font-extrabold text-[#403294]">
                        100% Read-Only (No Copy / No Export / No Import)
                      </div>
                    </div>
                  )}

                  {/* Assign Project-Linked Team Access Key */}
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                      Assign Team Access Key *
                    </label>
                    <select
                      aria-label="Assign Team Access Key"
                      value={newUserAssignedKey}
                      onChange={(e) => {
                        const kCode = e.target.value;
                        setNewUserAssignedKey(kCode);
                        const kRec = accessKeys.find(
                          (k) => k.keyCode.toUpperCase() === kCode.toUpperCase()
                        );
                        if (kRec && kRec.projectIds.length > 0) {
                          setNewUserAllowedProjectIds(kRec.projectIds);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] font-mono text-xs font-bold text-[#0052CC] focus:outline-none focus:border-[#0052CC]"
                    >
                      {ensureAccessKeyOptionsForUser(accessKeys, newUserAssignedKey).map((k) => (
                        <option key={k.keyCode} value={k.keyCode}>
                          {k.keyCode} ({getKeyProjectNames(k.keyCode, k.projectIds)})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Expiry Date in Step 2 as well if Guest */}
                  {newUserAccountType === 'guest' && (
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-[#403294] mb-1">
                        Guest Expiry Date * (Auto-Locks Login After Date)
                      </label>
                      <input
                        type="date"
                        value={newUserExpiresAt}
                        onChange={(e) => setNewUserExpiresAt(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[#C0B6F2] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#6554C0]"
                      />
                    </div>
                  )}

                  {/* Password */}
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                      Password (Created by Master) *
                    </label>
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          aria-label="Create User Temporary Password"
                          value={newUserTempPassword}
                          onChange={(e) => setNewUserTempPassword(e.target.value)}
                          placeholder="Film#2026A"
                          maxLength={32}
                          required
                          className="w-full pl-3 pr-10 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] font-mono text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setNewUserTempPassword(generateTemporaryPassword())
                        }
                        title="Generate new temporary password"
                        className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-xs font-bold text-[#0052CC] cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Regenerate</span>
                      </button>
                    </div>
                  </div>
                </div>

                {newUserAccountType === 'team' && (
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--txt-2)] cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={newUserMustChangePwd}
                      onChange={(e) => setNewUserMustChangePwd(e.target.checked)}
                      className="rounded border-[var(--border)] text-[#0052CC]"
                    />
                    <span>Prompt user to set a private password on first login</span>
                  </label>
                )}

                {/* Effective Access Preview Card */}
                {(() => {
                  const previewAccess = resolveEffectiveUserAccess({
                    isMasterAdmin: false,
                    isGuest: newUserAccountType === 'guest',
                    account: {
                      userId: newUserId || 'FS-USR-01',
                      displayName: newUserName || 'Team Member',
                      email: newUserEmail || 'member@studio.com',
                      role:
                        newUserAccountType === 'guest'
                          ? 'Guest Viewer'
                          : newUserRoleSelect === 'CUSTOM'
                          ? newUserCustomRole || 'Crew'
                          : newUserRoleSelect,
                      permission:
                        newUserAccountType === 'guest'
                          ? 'view'
                          : presets.find((p) => p.id === newUserPermissionPresetId)
                              ?.baseLevel || newUserPermission,
                      accountType: newUserAccountType,
                      permissionPresetId:
                        newUserAccountType === 'guest'
                          ? 'perm-guest-investor'
                          : newUserPermissionPresetId,
                      accessKey: newUserAssignedKey || 'FS-TEAM-2026',
                      allowedProjectIds: newUserAllowedProjectIds,
                      createdAtIso: new Date().toISOString(),
                      updatedAtIso: new Date().toISOString(),
                      status: 'active',
                      tempPassword: '',
                      passwordHash: '',
                      mustChangePassword: false,
                    },
                    presets,
                  });
                  return (
                    <div
                      data-testid="user-effective-access-preview"
                      className="p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] space-y-2"
                    >
                      <div className="flex items-center justify-between flex-wrap gap-1.5">
                        <span className="text-[11px] font-extrabold text-[var(--txt)] flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-[#0052CC]" />
                          Effective Access Summary ({previewAccess.presetName})
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                            Chat:{' '}
                            {previewAccess.chatAccess === 'channel_manager'
                              ? 'Channel Mgr'
                              : previewAccess.chatAccess === 'post_dm'
                              ? 'Post & DM'
                              : previewAccess.chatAccess === 'read_only'
                              ? 'Read-Only'
                              : 'Hidden'}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#EAE6FF] text-[#403294]">
                            Tasks:{' '}
                            {previewAccess.activitiesScope === 'team_manager'
                              ? 'Team Manager'
                              : previewAccess.activitiesScope === 'own'
                              ? 'Own Tasks'
                              : 'Disabled'}
                          </span>
                          {previewAccess.maskContactPii && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFF0B3] text-[#974F0C]">
                              Contacts Masked
                            </span>
                          )}
                          {!previewAccess.capabilities.canCopyClipboard && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFEBE6] text-[#BF2600]">
                              Copy Denied
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-5 gap-1">
                        {PRODUCTION_STAGE_MODULES.map((mod) => {
                          const lvl = previewAccess.stageAccess[mod.id] || 'hidden';
                          return (
                            <div
                              key={mod.id}
                              className="px-1.5 py-1 rounded border border-[var(--border)] bg-[var(--bg-card)] text-center"
                            >
                              <div className="text-[9px] font-bold text-[var(--txt-3)] truncate">
                                {mod.label}
                              </div>
                              <div
                                className={`text-[10px] font-extrabold uppercase ${
                                  lvl === 'full'
                                    ? 'text-[#403294]'
                                    : lvl === 'edit'
                                    ? 'text-[#006644]'
                                    : lvl === 'view'
                                    ? 'text-[#0052CC]'
                                    : 'text-[#BF2600]'
                                }`}
                              >
                                {lvl}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center flex-wrap gap-1 pt-0.5">
                        {(
                          [
                            { key: 'call_sheets', label: 'Call Sheets' },
                            { key: 'locations', label: 'Locations' },
                            { key: 'onset_log', label: 'On-Set Log' },
                            { key: 'dpr', label: 'DPR' },
                          ] as const
                        ).map((st) => {
                          const stLvl = previewAccess.shootSubTabAccess[st.key] || 'hidden';
                          return (
                            <span
                              key={st.key}
                              className="text-[9px] font-bold px-1.5 py-0.5 rounded border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)]"
                            >
                              {st.label}:{' '}
                              <strong className="uppercase text-[var(--txt)]">
                                {stLvl}
                              </strong>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setCreateUserStep(1)}
                    className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                  >
                    &larr; Back
                  </button>
                  <button
                    type="button"
                    onClick={handleStep2Next}
                    className="px-5 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <span>Next: Sharing &amp; Sync &rarr;</span>
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: SHARING & ACTIONS & SAVE & SYNC ── */}
            {createUserStep === 3 && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-[#DEEBFF]/30 border border-[#B3D4FF] text-xs text-[#0052CC] font-semibold">
                  Step 3 of 3: Share credentials via Gmail, Mail App, or Copy, then click "Save &amp; Sync".
                </div>

                {/* Credentials Summary Card */}
                <div className="p-4 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                        {step3PreviewUser.userId}
                      </span>
                      <strong className="text-xs font-bold text-[var(--txt)]">
                        {step3PreviewUser.displayName}
                      </strong>
                    </div>
                    <span
                      className="text-[10px] font-extrabold px-2.5 py-0.5 rounded"
                      style={{
                        backgroundColor: (
                          TEAM_PERMISSION_SPECS[step3PreviewUser.permission] ||
                          TEAM_PERMISSION_SPECS.view
                        ).bg,
                        color: (
                          TEAM_PERMISSION_SPECS[step3PreviewUser.permission] ||
                          TEAM_PERMISSION_SPECS.view
                        ).text,
                      }}
                    >
                      {step3PreviewUser.permissionPresetName ||
                        (
                          TEAM_PERMISSION_SPECS[step3PreviewUser.permission] ||
                          TEAM_PERMISSION_SPECS.view
                        ).label}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[var(--txt-3)] font-semibold">User Email:</span>{' '}
                      <strong className="text-[var(--txt)] font-mono">{step3PreviewUser.email}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--txt-3)] font-semibold">Film Role:</span>{' '}
                      <strong className="text-[var(--txt)]">{step3PreviewUser.role}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--txt-3)] font-semibold">Access Key:</span>{' '}
                      <strong className="text-[#0052CC] font-mono">{step3PreviewUser.accessKey}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--txt-3)] font-semibold">Temp Password:</span>{' '}
                      <strong className="text-[var(--txt)] font-mono">{step3PreviewUser.tempPassword}</strong>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border-divider)] text-[11px] truncate">
                    <span className="text-[var(--txt-3)] font-semibold">Direct Login URL:</span>{' '}
                    <span className="font-mono text-[#0052CC]">{step3LoginLink}</span>
                  </div>
                </div>

                {!isCloudSyncLive && (
                  <div
                    data-testid="step3-cloud-sync-warning"
                    className="p-2.5 rounded-xl border border-[#FFAB00]/60 bg-[#FFFAE6] dark:bg-[#2B220B] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <p className="text-[11px] font-semibold text-[#172B4D] dark:text-[#FFDD80] leading-snug">
                      Cloud Sync is offline on this device. Connect Google first so this user syncs to Desktop/Mobile and can log in anywhere.
                    </p>
                    <button
                      type="button"
                      disabled={isLoggingIn}
                      onClick={() => {
                        void onGoogleLogin();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      {isLoggingIn ? 'Connecting...' : 'Connect Google'}
                    </button>
                  </div>
                )}

                {/* Three Action Buttons inside Popup (awaits cloud & server save BEFORE leaving page) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* Send Credentials via Gmail */}
                  <button
                    type="button"
                    disabled={isTeamBusy}
                    data-testid="step3-send-credentials-gmail"
                    onClick={async () => {
                      const saved = await handleCreateUserSubmit(undefined, { keepModalOpen: true });
                      if (!saved) return;
                      const url = saved.emailDraft?.gmailComposeUrl || step3EmailDraft.gmailComposeUrl;
                      const a = document.createElement('a');
                      a.href = url;
                      a.target = '_blank';
                      a.rel = 'noopener noreferrer';
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="p-2.5 rounded-xl border border-[#B3D4FF] bg-[#DEEBFF]/50 hover:bg-[#DEEBFF] text-[#0052CC] text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-center disabled:opacity-50"
                  >
                    <Send className="w-4 h-4 text-[#0052CC]" />
                    <span>{isTeamBusy ? 'Saving...' : 'Send Credentials via Gmail'}</span>
                  </button>

                  {/* Open Mail App */}
                  <button
                    type="button"
                    disabled={isTeamBusy}
                    data-testid="step3-send-credentials-mailto"
                    onClick={async () => {
                      const saved = await handleCreateUserSubmit(undefined, { keepModalOpen: true });
                      if (!saved) return;
                      const url = saved.emailDraft?.mailtoUrl || step3EmailDraft.mailtoUrl;
                      const a = document.createElement('a');
                      a.href = url;
                      a.target = '_top';
                      a.rel = 'noopener noreferrer';
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] hover:text-[#0052CC] text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-center disabled:opacity-50"
                  >
                    <Mail className="w-4 h-4 text-[var(--txt-2)]" />
                    <span>{isTeamBusy ? 'Saving...' : 'Open Mail App'}</span>
                  </button>

                  {/* Copy Details & Link */}
                  <button
                    type="button"
                    disabled={isTeamBusy}
                    data-testid="step3-copy-credentials"
                    onClick={async () => {
                      const saved = await handleCreateUserSubmit(undefined, { keepModalOpen: true });
                      if (!saved) return;
                      handleCopyCredentials(saved.user || step3PreviewUser, saved.loginLink || step3LoginLink);
                    }}
                    className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] hover:text-[#0052CC] text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-center disabled:opacity-50"
                  >
                    {copiedUserCredId === step3PreviewUser.userId ? (
                      <>
                        <Check className="w-4 h-4 text-[#006644]" />
                        <span className="text-[#006644]">Copied to Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[var(--txt-2)]" />
                        <span>Copy Details &amp; Link</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Footer Controls with Centered Save & Sync */}
                <div className="pt-4 border-t border-[var(--border)] flex flex-col items-center gap-3">
                  <div className="flex items-center justify-between w-full">
                    <button
                      type="button"
                      onClick={() => setCreateUserStep(2)}
                      className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                    >
                      &larr; Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserModalOpen(false)}
                      className="text-xs font-bold text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  {/* Final Centered Save & Sync Button */}
                  <button
                    type="button"
                    data-testid="step3-save-sync-account"
                    onClick={() => {
                      void handleCreateUserSubmit();
                    }}
                    disabled={isTeamBusy}
                    className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold cursor-pointer flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isTeamBusy ? 'animate-spin' : ''}`} />
                    <span>{isTeamBusy ? 'Saving & Syncing...' : 'Save & Sync Account'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
       * POPUP MODAL 2: CREATE / EDIT GROUP
       * ════════════════════════════════════════════════════════════════════════ */}
      {groupModalOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGroupModalOpen(false);
          }}
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t md:border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 sm:p-6 pt-2 md:pt-6 w-full md:max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <MobileSheetHandle />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-display text-base font-extrabold text-[var(--txt)]">
                    {editingGroupId ? 'Edit Group' : 'Create Group'}
                  </h4>
                  <p className="text-xs text-[var(--txt-3)]">
                    Configure default Team Access Key, Projects, and Permission Role for this group
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                aria-label="Close group modal"
                className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {groupModalError && (
              <div className="p-3 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-bold text-[#DE350B]">
                {groupModalError}
              </div>
            )}

            <form onSubmit={handleSaveGroupSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                  Group Name *
                </label>
                <input
                  type="text"
                  aria-label="Group Name"
                  value={groupNameInput}
                  onChange={(e) => setGroupNameInput(e.target.value)}
                  placeholder="e.g. Post-Production & VFX Unit"
                  maxLength={80}
                  required
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  aria-label="Group Description"
                  value={groupDescInput}
                  onChange={(e) => setGroupDescInput(e.target.value)}
                  placeholder="Describe this department or unit…"
                  maxLength={180}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                    Default Team Access Key *
                  </label>
                  <select
                    aria-label="Group Default Team Access Key"
                    value={groupDefaultKey}
                    onChange={(e) => {
                      const kCode = e.target.value;
                      setGroupDefaultKey(kCode);
                      const matched = accessKeys.find(
                        (k) => k.keyCode.toUpperCase() === kCode.toUpperCase()
                      );
                      if (matched && matched.projectIds.length > 0) {
                        setGroupProjectIds(matched.projectIds);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] font-mono text-xs font-bold text-[#0052CC] focus:outline-none focus:border-[#0052CC]"
                  >
                    {accessKeys.map((k) => (
                      <option key={k.keyCode} value={k.keyCode}>
                        {k.keyCode} ({k.label})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                    Default Permission Role *
                  </label>
                  <select
                    aria-label="Group Default Permission Role"
                    value={groupPresetId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setGroupPresetId(pid);
                      const found = presets.find((p) => p.id === pid);
                      if (found) setGroupDefaultPermission(found.baseLevel);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                  >
                    {presets.some((p) => !p.isSystemDefault) && (
                      <optgroup label="Custom Roles (5-Stage Matrix)">
                        {presets
                          .filter((p) => !p.isSystemDefault)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </optgroup>
                    )}
                    <optgroup label="Built-In Presets">
                      {presets
                        .filter((p) => p.isSystemDefault)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1.5">
                  Default Linked Projects *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {projects.map((proj) => {
                    const checked = groupProjectIds.includes(proj.id);
                    return (
                      <label
                        key={proj.id}
                        className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-bold cursor-pointer ${
                          checked
                            ? 'bg-[#DEEBFF]/70 border-[#0052CC] text-[#172B4D]'
                            : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--txt-2)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setGroupProjectIds((prev) =>
                              prev.includes(proj.id)
                                ? prev.filter((id) => id !== proj.id)
                                : [...prev, proj.id]
                            )
                          }
                          className="rounded border-[var(--border)] text-[#0052CC]"
                        />
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ background: proj.color }}
                        />
                        <span className="truncate">{proj.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setGroupModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{editingGroupId ? 'Save Changes & Refresh' : 'Create Group & Save'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
       * POPUP MODAL 3: 5-STAGE CUSTOM PERMISSION ROLE MATRIX
       * ════════════════════════════════════════════════════════════════════════ */}
      <CustomRoleMatrixModal
        isOpen={permModalOpen}
        isEditing={Boolean(editingPresetId)}
        initialName={permNameInput}
        initialDescription={permDescInput}
        initialMatrix={permSubModuleMatrix}
        errorMessage={permModalError}
        onClose={() => setPermModalOpen(false)}
        onSave={handleSaveCustomRoleMatrix}
      />
    </div>
  );

  if (inline) {
    return dashboardBody;
  }

  return (
    <div
      className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setPendingAction(null);
          onClose();
        }
      }}
    >
      {dashboardBody}
    </div>
  );
};
