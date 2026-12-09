import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  Hash,
  Megaphone,
  Users,
  User as UserIcon,
  Plus,
  Send,
  Pin,
  Reply,
  Trash2,
  CheckSquare,
  Search,
  Cloud,
  Download,
  Upload,
  Shield,
  Lock,
  Unlock,
  Eye,
  AtSign,
  Film,
  FileText,
  ExternalLink,
  X,
  RefreshCw,
  Info,
  Paperclip,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Columns,
  Bell,
  Volume2,
  VolumeX,
  Edit3,
  AlertCircle,
  CheckCircle2,
  Clock,
  Type,
  Bold,
  Italic,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Code,
  Image as ImageIcon,
  FolderOpen,
  Sparkles,
  MoreHorizontal,
  MoreVertical,
  BellOff,
  BarChart2,
  Forward,
  Mic,
  ArrowDown,
  RotateCcw,
} from 'lucide-react';
import { MobileBottomDrawer } from './MobileBottomDrawer';
import { MobileThreeDotMenu } from './plan/MobileThreeDotMenu';
import { MobileSheetHandle, ModalPortal } from './MotionPrimitives';
import { BackupRestoreProgressCard } from './BackupRestoreProgressCard';
import {
  runAnimatedBackupRestoreFlow,
  type BackupRestoreProgressState,
} from '../utils/backupProgressLogic';
import { parseMediaAssetsFromModuleRecords, type PlanMediaAsset } from '../utils/planLogic';
import { getLocalMediaBlob } from '../services/mediaLocalVault';
import { uploadChatAttachmentToGoogleDrive } from '../services/googleDriveSync';
import {
  ChatPollModal,
  ChatPollCard,
  ChatForwardModal,
  ChatGlobalSearchModal,
  ChatVoiceNoteRecorder,
  ChatVoiceNotePlayer,
} from './TeamChatsEnhancementsModals';
import {
  CHAT_REACTION_EMOJIS,
  HOVER_CHAT_EMOJIS,
  DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL,
  formatChatChannelDisplayName,
  formatChatChannelMembersDisplay,
  evaluateUserChatDmEligibility,
  isSelfChatWorkspaceUser,
  getChatDmCounterpartUserId,
  isChatMessageUnreadForUser,
  getUnreadChatMessageCount,
  resolveDefaultDmTargetUserId,
  getVisibleChatChannelsForUser,
  canUserPostInChatChannel,
  createCustomChatChannelOrDm,
  updateTeamChatChannelOrGroup,
  deleteTeamChatChannelOrGroup,
  sendTeamChatMessage,
  editTeamChatMessage,
  togglePinTeamChatChannel,
  isChannelMutedForUser,
  toggleMuteTeamChatChannel,
  voteTeamChatPoll,
  forwardTeamChatMessage,
  setUserChatPresenceStatus,
  groupChannelMessagesIntoThreads,
  evaluate24HourChatDriveBackupSchedule,
  toggleTeamChatReaction,
  setOrReplaceTeamChatReaction,
  togglePinTeamChatMessage,
  deleteTeamChatMessage,
  markChannelMessagesSeen,
  trimChatArchiveForCloudRelay,
  isUnrenderableHeicMediaUrl,
  restoreTeamChatArchive,
  extractTeamChatsArchiveFromBackupJson,
  sanitizeShotIdentifier,
  extractShotListFromRecords,
  extractActiveMentionQuery,
  filterAndRankMentionSuggestions,
  applyMentionSuggestion,
  extractActiveHashTagQuery,
  buildMicroProductionReferenceCatalog,
  filterMicroProductionReferences,
  formatHashTagInsertToken,
  formatChatSenderDisplayName,
  stripChatUserIdentifier,
  toggleTeamChatReminder,
  canEditOrDeleteChatMessage,
  getChatMessageAlignment,
  shouldAutoScrollChatToBottom,
  isChatScrolledNearBottom,
  getChatScrollToBottomTarget,
  applyChatFormattingAtSelection,
  parseChatMessageContent,
  resolveChatNotificationNavigation,
  getChatDayKey,
  getChatDateSeparatorLabel,
  shouldGroupConsecutiveChatMessages,
  getFirstUnreadMessageIdForUser,
  filterChannelChatMessages,
  parseChatSlashCommand,
  type ChatFormatStyle,
  type InlineChatToken,
  type ChatMentionTargetItem,
  type ChatChannelType,
  type ChatReferenceKind,
  type ChatReferenceTag,
  type ChatMessagePriority,
  type ChatMessageApprovalStamp,
  type ChatPollData,
  type ChatVoiceNote,
  type ChatNavigationTarget,
  type ChatChannelFilterChip,
  type CrewPresenceStatus,
  type TeamChatChannel,
  type TeamChatMessage,
  type TeamChatBackupArchive,
  type Project,
  type ScreenplayDoc,
  type ModuleRecord,
  type TeamUserAccount,
  type TeamGroupRecord,
  type TeamPermissionLevel,
  type CustomPermissionPreset,
  type EffectiveUserAccessProfile,
  type StudioTask,
} from '../utils/studioLogic';

export interface TeamChatsWorkspaceProps {
  darkMode?: boolean;
  isLeftNavOpen: boolean;
  onToggleLeftNav: () => void;
  onGoBack?: () => void;
  backTooltip?: string;
  archive: TeamChatBackupArchive;
  onUpdateArchive: (
    updater: (prev: TeamChatBackupArchive) => TeamChatBackupArchive,
    actionSummary?: string,
    options?: { restoreMode?: boolean }
  ) => void;
  projects: Project[];
  visibleProjects: Project[];
  screenplaysByProject: Record<string, ScreenplayDoc[]>;
  moduleRecords: ModuleRecord[];
  tasks?: StudioTask[];
  teamUsers: TeamUserAccount[];
  teamGroups: TeamGroupRecord[];
  permissionPresets?: CustomPermissionPreset[];
  isMasterAdmin: boolean;
  isGuestUser: boolean;
  currentUserId: string;
  currentActorLabel: string;
  currentActorRoleLabel: string;
  effectivePermission: TeamPermissionLevel;
  effectiveAccess?: EffectiveUserAccessProfile;
  googleAccessToken: string | null;
  onBackupChatsToGoogleDrive: () => Promise<
    void | { ok: boolean; message: string; channelCount?: number; messageCount?: number; syncedAt?: string }
  >;
  onRestoreChatsFromGoogleDrive: () => Promise<
    void | { ok: boolean; message: string; channelCount?: number; messageCount?: number }
  >;
  onOpenConnectGoogleDrive: () => void;
  onConvertMessageToTask: (message: TeamChatMessage, channel: TeamChatChannel) => StudioTask;
  onNavigateToReference: (refTag: ChatReferenceTag) => void;
  showNotification: (msg: string) => void;
  initialSelectedChannelId?: string | null;
  navigationTarget?: ChatNavigationTarget | null;
  homeResetNonce?: number;
  onActiveChannelChange?: (channelId: string | null) => void;
  chatChimeEnabled?: boolean;
  onToggleChatChime?: () => void;
  onEnableDesktopAlerts?: () => void;
}

const CHANNEL_COLORS = [
  '#0052CC',
  '#DE350B',
  '#00875A',
  '#6554C0',
  '#FF8B00',
  '#00B8D9',
  '#36B37E',
  '#403294',
];

const PRESENCE_META: Record<
  CrewPresenceStatus,
  { label: string; dotClass: string; badgeBg: string; badgeText: string }
> = {
  available: {
    label: 'Available',
    dotClass: 'bg-[#00875A]',
    badgeBg: 'bg-[#E3FCEF]',
    badgeText: 'text-[#006644]',
  },
  on_set: {
    label: 'On Set / Busy',
    dotClass: 'bg-[#DE350B]',
    badgeBg: 'bg-[#FFEBE6]',
    badgeText: 'text-[#DE350B]',
  },
  in_review: {
    label: 'In Script / Shot Review',
    dotClass: 'bg-[#FF8B00]',
    badgeBg: 'bg-[#FFF0B3]',
    badgeText: 'text-[#B65C02]',
  },
  offline: {
    label: 'Appear Offline',
    dotClass: 'bg-[#6B778C]',
    badgeBg: 'bg-[#EBECF0]',
    badgeText: 'text-[#42526E]',
  },
};

const APPROVAL_STAMP_META: Record<
  ChatMessageApprovalStamp,
  { label: string; bg: string; text: string; border: string }
> = {
  approved: {
    label: '✅ Approved for Production',
    bg: 'bg-[#E3FCEF]',
    text: 'text-[#006644]',
    border: 'border-[#ABF5D1]',
  },
  ready_for_shoot: {
    label: '🎬 Ready for Shoot',
    bg: 'bg-[#DEEBFF]',
    text: 'text-[#0052CC]',
    border: 'border-[#B3D4FF]',
  },
  revision_needed: {
    label: '⚠️ Revision Needed',
    bg: 'bg-[#FFEBE6]',
    text: 'text-[#DE350B]',
    border: 'border-[#FFBDAD]',
  },
  in_review: {
    label: '🔍 In Department Review',
    bg: 'bg-[#FFF0B3]',
    text: 'text-[#B65C02]',
    border: 'border-[#FFE380]',
  },
};

const REF_KIND_META: Record<
  ChatReferenceKind,
  { label: string; shortLabel: string; badgeBg: string; borderLeft: string }
> = {
  project: {
    label: 'Project',
    shortLabel: 'PROJECT',
    badgeBg: 'bg-[#0052CC]',
    borderLeft: 'border-l-[#0052CC]',
  },
  screenplay: {
    label: 'Screenplay',
    shortLabel: 'SCRIPT',
    badgeBg: 'bg-[#6554C0]',
    borderLeft: 'border-l-[#6554C0]',
  },
  scene: {
    label: 'Scene',
    shortLabel: 'SCENE',
    badgeBg: 'bg-[#00875A]',
    borderLeft: 'border-l-[#00875A]',
  },
  shot: {
    label: 'Shot',
    shortLabel: 'SHOT',
    badgeBg: 'bg-[#FF8B00]',
    borderLeft: 'border-l-[#FF8B00]',
  },
  location: {
    label: 'Location',
    shortLabel: 'LOCATION',
    badgeBg: 'bg-[#00B8D9]',
    borderLeft: 'border-l-[#00B8D9]',
  },
  task: {
    label: 'Task',
    shortLabel: 'TASK',
    badgeBg: 'bg-[#DE350B]',
    borderLeft: 'border-l-[#DE350B]',
  },
  media: {
    label: 'Media File',
    shortLabel: 'MEDIA',
    badgeBg: 'bg-[#403294]',
    borderLeft: 'border-l-[#403294]',
  },
  doc: {
    label: 'Doc',
    shortLabel: 'DOC',
    badgeBg: 'bg-[#42526E]',
    borderLeft: 'border-l-[#42526E]',
  },
};

type TeamsSidebarRailMode = 'teams' | 'chat' | 'activity' | 'pinned';
type ChannelHeaderTab = 'posts' | 'files' | 'tasks' | 'pinned';

export const TeamChatsWorkspace: React.FC<TeamChatsWorkspaceProps> = ({
  darkMode = false,
  isLeftNavOpen,
  onToggleLeftNav,
  onGoBack,
  backTooltip,
  archive,
  onUpdateArchive,
  projects,
  visibleProjects,
  screenplaysByProject,
  moduleRecords,
  tasks = [],
  teamUsers,
  permissionPresets = [],
  isMasterAdmin,
  isGuestUser,
  currentUserId,
  currentActorLabel,
  currentActorRoleLabel,
  effectivePermission,
  effectiveAccess,
  googleAccessToken,
  onBackupChatsToGoogleDrive,
  onRestoreChatsFromGoogleDrive,
  onOpenConnectGoogleDrive,
  onConvertMessageToTask,
  onNavigateToReference,
  showNotification,
  initialSelectedChannelId,
  navigationTarget,
  homeResetNonce,
  onActiveChannelChange,
  chatChimeEnabled = true,
  onToggleChatChime,
  onEnableDesktopAlerts,
}) => {
  const chatAccess =
    effectiveAccess?.chatAccess ||
    (isMasterAdmin
      ? 'channel_manager'
      : isGuestUser
      ? 'hidden'
      : effectivePermission === 'view'
      ? 'read_only'
      : 'post_dm');
  const allowChatDms = effectiveAccess
    ? effectiveAccess.allowChatDms
    : !isGuestUser && effectivePermission !== 'view';
  const allowChatMediaPolls = effectiveAccess
    ? effectiveAccess.allowChatMediaPolls
    : !isGuestUser && effectivePermission !== 'view';
  const allowChatAnnouncements = effectiveAccess
    ? effectiveAccess.allowChatAnnouncements
    : isMasterAdmin;
  const canManageChannels = isMasterAdmin || chatAccess === 'channel_manager';
  const visibleChannels = useMemo(
    () =>
      getVisibleChatChannelsForUser(archive, {
        isMasterAdmin,
        userId: currentUserId,
        isGuest: isGuestUser,
        visibleProjectIds: visibleProjects.map((p) => p.id),
        teamUsers,
        permissionPresets,
      }),
    [
      archive,
      isMasterAdmin,
      currentUserId,
      isGuestUser,
      visibleProjects,
      teamUsers,
      permissionPresets,
    ]
  );

  // Microsoft Teams Left Rail Mode & Top Channel Tab (always default to 'chat' / Direct Messages)
  const [railMode, setRailMode] = useState<TeamsSidebarRailMode>('chat');
  const [activeChannelTab, setActiveChannelTab] = useState<ChannelHeaderTab>('posts');
  const [isChannelsPanelOpen, setIsChannelsPanelOpen] = useState(true);
  // Track mobile viewport (< 768px) so Chats Home ('list') never silently marks unread DMs as seen
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobileViewport(mq.matches);
    onChange();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Mobile (< 768px) Master-Detail Drill-Down stage ('list' -> 'conversation')
  // Always land on Chat Home ('list') unless explicitly deep-linked by a notification target
  const [mobileViewStage, setMobileViewStage] = useState<'list' | 'conversation'>(() =>
    navigationTarget?.channelId ? 'conversation' : 'list'
  );
  const [mobileActiveReactionMsgId, setMobileActiveReactionMsgId] = useState<string | null>(
    null
  );
  const [showMobileComposerTools, setShowMobileComposerTools] = useState(false);

  const [selectedChannelId, setSelectedChannelId] = useState<string>(() => {
    const firstDm = visibleChannels.find((c) => c.type === 'dm');
    return firstDm?.id || '';
  });
  const pendingCreatedChannelIdRef = useRef<string | null>(null);
  const [channelSearch, setChannelSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [channelFilterChip, setChannelFilterChip] = useState<ChatChannelFilterChip>('all');
  const [showMobileSearchStrip, setShowMobileSearchStrip] = useState(false);
  const [showMobileMoreSheet, setShowMobileMoreSheet] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ChatChannelType>('all');
  const [showChannelDetailsDrawer, setShowChannelDetailsDrawer] = useState(false);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const [unreadAnchorByChannel, setUnreadAnchorByChannel] = useState<Record<string, string | null>>({});
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  const mountedAtRef = useRef<number>(Date.now());
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // Phase 2 & 3 Modals / Widgets state
  const [showPollModal, setShowPollModal] = useState(false);
  const [pollInitialQuestion, setPollInitialQuestion] = useState('');
  const [forwardingMessage, setForwardingMessage] = useState<TeamChatMessage | null>(null);
  const [showGlobalSearchModal, setShowGlobalSearchModal] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [showDesktopAlertsPopover, setShowDesktopAlertsPopover] = useState(false);
  const desktopAlertsRef = useRef<HTMLDivElement | null>(null);

  // Auto-saved drafts per channel (persisted in localStorage)
  const [draftsByChannel, setDraftsByChannel] = useState<Record<string, string>>(() => {
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem('filmstudio_chat_drafts_v1');
        if (raw) return JSON.parse(raw) as Record<string, string>;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  // Collapsible tree sections in Microsoft Teams sidebar
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const toggleSectionCollapse = (key: string) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Collapsible reply threads state
  const [collapsedThreadIds, setCollapsedThreadIds] = useState<Record<string, boolean>>({});

  // Composer state (Microsoft Teams "Start a post")
  const [composerSubject, setComposerSubject] = useState('');
  const [composerPriority, setComposerPriority] = useState<ChatMessagePriority>('standard');
  const [composerApprovalStamp, setComposerApprovalStamp] = useState<
    ChatMessageApprovalStamp | ''
  >('');
  const [showComposerFormatBar, setShowComposerFormatBar] = useState(false);
  const [composerText, setComposerText] = useState('');
  const [composerImages, setComposerImages] = useState<string[]>([]);
  const [failedImageKeys, setFailedImageKeys] = useState<Record<string, boolean>>({});
  const [showPlusAttachMenu, setShowPlusAttachMenu] = useState(false);
  const [showMobilePlusMenu, setShowMobilePlusMenu] = useState(false);
  const mobileComposerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [lightboxGallery, setLightboxGallery] = useState<{
    images: string[];
    index: number;
  } | null>(null);
  const composerImageInputRef = useRef<HTMLInputElement | null>(null);
  const [replyingToMessage, setReplyingToMessage] = useState<TeamChatMessage | null>(null);
  const [composerRefs, setComposerRefs] = useState<ChatReferenceTag[]>([]);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentLabel, setAttachmentLabel] = useState('');
  const [showAttachmentInput, setShowAttachmentInput] = useState(false);
  const [showMentionPicker, setShowMentionPicker] = useState(false);
  const [showReferencePicker, setShowReferencePicker] = useState(false);
  const [refProjectFilterId, setRefProjectFilterId] = useState<string>('all');
  const [refKindFilter, setRefKindFilter] = useState<ChatReferenceKind | 'all'>('all');
  const [refSearchQuery, setRefSearchQuery] = useState<string>('');
  const [hashTagHighlightIdx, setHashTagHighlightIdx] = useState<number>(0);
  const [hashTagDismissedForQuery, setHashTagDismissedForQuery] = useState<string | null>(null);
  const [showMediaLibraryPicker, setShowMediaLibraryPicker] = useState(false);
  const [mediaPickerProjectId, setMediaPickerProjectId] = useState<string>('all');
  const [mediaPickerSearch, setMediaPickerSearch] = useState<string>('');
  const [mediaPickerTypeFilter, setMediaPickerTypeFilter] = useState<
    'all' | 'image' | 'doc' | 'media' | 'link'
  >('all');

  // Inline message editing state
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingMessageSubject, setEditingMessageSubject] = useState('');
  const [editingMessageText, setEditingMessageText] = useState('');
  const [editingMessagePriority, setEditingMessagePriority] =
    useState<ChatMessagePriority>('standard');
  const [editingMessageStamp, setEditingMessageStamp] = useState<
    ChatMessageApprovalStamp | ''
  >('');

  // Modals state
  const [showCreateChannelModal, setShowCreateChannelModal] = useState(false);
  const [createChannelType, setCreateChannelType] = useState<
    'custom' | 'dm' | 'announcement'
  >('custom');
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const [newChannelColor, setNewChannelColor] = useState('#0052CC');
  const [newChannelAllMembers, setNewChannelAllMembers] = useState(true);
  const [newChannelMemberIds, setNewChannelMemberIds] = useState<string[]>([]);
  const [newChannelAllowGuestRead, setNewChannelAllowGuestRead] = useState(false);
  const [dmTargetUserId, setDmTargetUserId] = useState<string>('');
  const [dmModalTab, setDmModalTab] = useState<'active' | 'inactive'>('active');

  // Admin Group / Channel Edit Modal state & Delete Confirmation Popup state
  const [editingChannelTarget, setEditingChannelTarget] =
    useState<TeamChatChannel | null>(null);
  const [editChannelName, setEditChannelName] = useState('');
  const [editChannelDesc, setEditChannelDesc] = useState('');
  const [editChannelColor, setEditChannelColor] = useState('#0052CC');
  const [editChannelAllMembers, setEditChannelAllMembers] = useState(true);
  const [editChannelMemberIds, setEditChannelMemberIds] = useState<string[]>([]);
  const [editChannelAllowGuestRead, setEditChannelAllowGuestRead] = useState(false);
  const [channelPendingDelete, setChannelPendingDelete] =
    useState<TeamChatChannel | null>(null);

  // Google Drive Backup & 24-Hour Auto-Sync state
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [isDriveSyncBusy, setIsDriveSyncBusy] = useState(false);
  const [backupModalStatus, setBackupModalStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [chatModalProgress, setChatModalProgress] =
    useState<BackupRestoreProgressState | null>(null);
  const isChatModalProgressBusy = chatModalProgress?.phase === 'running';
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  // Inline @mention auto-suggest state (Microsoft Teams style)
  const [composerCursorPos, setComposerCursorPos] = useState<number>(0);
  const [mentionHighlightIdx, setMentionHighlightIdx] = useState<number>(0);
  const [mentionDismissedForQuery, setMentionDismissedForQuery] = useState<string | null>(null);
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Inline thread reply input per root post (Microsoft Teams thread reply box)
  const [expandedReplyRootId, setExpandedReplyRootId] = useState<string | null>(null);
  const [inlineReplyText, setInlineReplyText] = useState<string>('');
  const [inlineReplyCursorPos, setInlineReplyCursorPos] = useState<number>(0);
  const [inlineReplyHighlightIdx, setInlineReplyHighlightIdx] = useState<number>(0);
  const inlineReplyInputRef = useRef<HTMLInputElement | null>(null);

  // Right-click message context menu & clickable Seen date/time popover state
  const [messageContextMenu, setMessageContextMenu] = useState<{
    message: TeamChatMessage;
    parentMessage?: TeamChatMessage;
    x: number;
    y: number;
  } | null>(null);
  const [openSeenPopoverMessageId, setOpenSeenPopoverMessageId] = useState<string | null>(null);

  useEffect(() => {
    if (!messageContextMenu && !openSeenPopoverMessageId && !mobileActiveReactionMsgId) return;
    const handleGlobalClose = () => {
      setMessageContextMenu(null);
      setOpenSeenPopoverMessageId(null);
      setMobileActiveReactionMsgId(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMessageContextMenu(null);
        setOpenSeenPopoverMessageId(null);
        setMobileActiveReactionMsgId(null);
      }
    };
    window.addEventListener('click', handleGlobalClose);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('click', handleGlobalClose);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [messageContextMenu, openSeenPopoverMessageId, mobileActiveReactionMsgId]);

  const fileRestoreInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const prevChannelIdRef = useRef<string | null>(null);
  const prevMessagesLengthRef = useRef<number>(0);

  const scrollToBottom = useCallback((smooth = false) => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
    if (messagesEndRef.current) {
      try {
        messagesEndRef.current.scrollIntoView({
          behavior: smooth ? 'smooth' : 'auto',
          block: 'end',
        });
      } catch {
        // Fallback
      }
    }
  }, []);

  // Helper: Jump to a specific channel (and optionally scroll to & highlight a specific message)
  const jumpToChannelAndMessage = useCallback(
    (targetChannelId: string, targetMessageId?: string) => {
      const route = resolveChatNotificationNavigation(
        visibleChannels,
        targetChannelId,
        targetMessageId
      );
      if (!route) return;
      setRailMode(route.railMode);
      setSelectedChannelId(route.channelId);
      setActiveChannelTab('posts');
      setMessageSearch('');
      setChannelFilterChip('all');
      setShowMobileSearchStrip(false);
      setShowMobileMoreSheet(false);
      setMobileViewStage('conversation');

      if (route.messageId) {
        const msgId = route.messageId;
        setHighlightedMessageId(msgId);
        setTimeout(() => {
          const el = document.querySelector(
            `[data-testid="chat-message-card-${msgId}"]`
          );
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else {
            scrollToBottom(true);
          }
        }, 120);
        setTimeout(() => {
          setHighlightedMessageId((curr) => (curr === msgId ? null : curr));
        }, 2800);
      } else {
        setTimeout(() => scrollToBottom(false), 60);
      }
    },
    [visibleChannels, scrollToBottom]
  );

  // Keep selectedChannelId valid based on railMode (in 'chat' mode NEVER fall back to Team channels)
  const activeChannel = useMemo(() => {
    const exactMatch = visibleChannels.find((c) => c.id === selectedChannelId);
    if (railMode === 'chat') {
      const dmChannels = visibleChannels.filter((c) => c.type === 'dm');
      return (
        dmChannels.find((c) => c.id === selectedChannelId) ||
        (exactMatch?.type === 'dm' ? exactMatch : null) ||
        dmChannels[0] ||
        null
      );
    }
    if (railMode === 'pinned') {
      const allPinned = visibleChannels.filter((c) =>
        (c.pinnedByUsers || []).includes(currentUserId.trim().toUpperCase())
      );
      return exactMatch || allPinned[0] || visibleChannels[0] || null;
    }
    const teamChannels = visibleChannels.filter((c) => c.type !== 'dm');
    return (
      teamChannels.find((c) => c.id === selectedChannelId) ||
      teamChannels[0] ||
      null
    );
  }, [visibleChannels, selectedChannelId, railMode, currentUserId]);

  useEffect(() => {
    if (
      pendingCreatedChannelIdRef.current &&
      visibleChannels.some((c) => c.id === pendingCreatedChannelIdRef.current)
    ) {
      pendingCreatedChannelIdRef.current = null;
    }

    if (!activeChannel) {
      // Allow a freshly created DM a tick to appear in `visibleChannels` before bouncing back
      if (
        pendingCreatedChannelIdRef.current &&
        selectedChannelId === pendingCreatedChannelIdRef.current
      ) {
        return;
      }
      const explicitlyDeleted = Boolean(
        selectedChannelId && (archive.deletedChannelIds || []).includes(selectedChannelId)
      );
      if (mobileViewStage === 'conversation' && (explicitlyDeleted || visibleChannels.length === 0)) {
        setMobileViewStage('list');
      }
      return;
    }
    // Only sync selectedChannelId when the currently selected ID is no longer in visibleChannels
    // and is not currently waiting for a freshly created DM to hydrate
    if (
      pendingCreatedChannelIdRef.current &&
      selectedChannelId === pendingCreatedChannelIdRef.current
    ) {
      return;
    }
    const stillVisible = visibleChannels.some((c) => c.id === selectedChannelId);
    if (!stillVisible && activeChannel.id !== selectedChannelId) {
      setSelectedChannelId(activeChannel.id);
    }
  }, [activeChannel, selectedChannelId, visibleChannels, mobileViewStage, archive.deletedChannelIds]);

  // Sync currently active channel ID back to parent App.tsx so notification suppression & deep-linking stay accurate
  useEffect(() => {
    onActiveChannelChange?.(activeChannel?.id || null);
  }, [activeChannel?.id, onActiveChannelChange]);

  // Handle unique Notification Deep-Link navigation requests (supports DMs, Channels, & re-triggering same channel)
  const lastHandledNavNonceRef = useRef<number | null>(null);
  useEffect(() => {
    if (!navigationTarget?.channelId) return;
    if (lastHandledNavNonceRef.current === navigationTarget.nonce) return;
    const route = resolveChatNotificationNavigation(
      visibleChannels,
      navigationTarget.channelId,
      navigationTarget.messageId
    );
    if (!route) return;
    lastHandledNavNonceRef.current = navigationTarget.nonce;
    initializedFromPropRef.current = true;
    jumpToChannelAndMessage(route.channelId, route.messageId);
  }, [navigationTarget, visibleChannels, jumpToChannelAndMessage]);

  // Return to Chats tab + Chat Home ('list') whenever user explicitly clicks the main Chats nav tab
  const lastHomeResetNonceRef = useRef<number>(homeResetNonce || 0);
  useEffect(() => {
    if (!homeResetNonce || homeResetNonce === lastHomeResetNonceRef.current) return;
    lastHomeResetNonceRef.current = homeResetNonce;
    initializedFromPropRef.current = true;
    pendingCreatedChannelIdRef.current = null;
    setRailMode('chat');
    setMobileViewStage('list');
    setShowChannelDetailsDrawer(false);
    const firstDm = visibleChannels.find((c) => c.type === 'dm');
    setSelectedChannelId(firstDm?.id || '');
  }, [homeResetNonce, visibleChannels]);

  // Fallback for initialSelectedChannelId ONLY when explicitly provided at mount time (never from feedback loop)
  const mountInitialChannelIdRef = useRef<string | null>(initialSelectedChannelId || null);
  const initializedFromPropRef = useRef<boolean>(!initialSelectedChannelId);
  useEffect(() => {
    if (initializedFromPropRef.current) return;
    const targetInitialId = mountInitialChannelIdRef.current;
    if (targetInitialId && !navigationTarget) {
      const route = resolveChatNotificationNavigation(
        visibleChannels,
        targetInitialId
      );
      if (route) {
        initializedFromPropRef.current = true;
        setRailMode(route.railMode);
        setSelectedChannelId(route.channelId);
      }
    }
  }, [navigationTarget, visibleChannels]);

  // Studio Chat Search shortcut (Ctrl+Shift+F) & click-outside dismiss for Desktop Alerts popover
  // Note: Ctrl+K / Cmd+K is handled globally by the Workspace-Wide Quick Jump palette in App.tsx
  useEffect(() => {
    const handleChatShortcutKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowGlobalSearchModal((prev) => !prev);
      }
      if (e.key === 'Escape' && showDesktopAlertsPopover) {
        setShowDesktopAlertsPopover(false);
      }
    };
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        showDesktopAlertsPopover &&
        desktopAlertsRef.current &&
        !desktopAlertsRef.current.contains(e.target as Node)
      ) {
        setShowDesktopAlertsPopover(false);
      }
    };
    window.addEventListener('keydown', handleChatShortcutKeyDown);
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      window.removeEventListener('keydown', handleChatShortcutKeyDown);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [showDesktopAlertsPopover]);

  // Persist auto-saved drafts to localStorage
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('filmstudio_chat_drafts_v1', JSON.stringify(draftsByChannel));
      }
    } catch {
      // ignore quota errors
    }
  }, [draftsByChannel]);

  // Save/Restore per-channel draft when switching channels
  const lastDraftChannelIdRef = useRef<string | null>(null);
  useEffect(() => {
    const nextChanId = activeChannel?.id || null;
    if (lastDraftChannelIdRef.current === nextChanId) return;
    lastDraftChannelIdRef.current = nextChanId;
    if (nextChanId) {
      setComposerText(draftsByChannel[nextChanId] || '');
      setChannelFilterChip('all');
      setShowMobileSearchStrip(false);
      setShowVoiceRecorder(false);
    }
  }, [activeChannel?.id]);

  // Capture first unread message ID before marking channel messages seen so "New Messages" divider renders accurately.
  // On mobile viewports, ONLY mark seen once the user actually enters the conversation stage (never while on Chats Home).
  useEffect(() => {
    if (!activeChannel || !currentActorLabel) return;
    if (isMobileViewport && mobileViewStage !== 'conversation') return;
    const msgs = archive.messagesByChannel?.[activeChannel.id] || [];
    const firstUnread = getFirstUnreadMessageIdForUser(
      msgs,
      currentUserId,
      currentActorLabel
    );
    if (firstUnread) {
      setUnreadAnchorByChannel((prev) =>
        prev[activeChannel.id] ? prev : { ...prev, [activeChannel.id]: firstUnread }
      );
    }
    const hasUnseen = msgs.some(
      (m) =>
        isChatMessageUnreadForUser(m, currentUserId, currentActorLabel) ||
        !(m.seenBy || []).includes(currentActorLabel) ||
        !m.seenByTimestamps?.[currentActorLabel]
    );
    if (hasUnseen) {
      onUpdateArchive((prev) =>
        markChannelMessagesSeen(prev, activeChannel.id, currentActorLabel)
      );
    }
  }, [
    activeChannel?.id,
    archive.messagesByChannel,
    currentActorLabel,
    currentUserId,
    isMobileViewport,
    mobileViewStage,
  ]);

  // Sync refProjectFilterId when switching to a project channel
  useEffect(() => {
    if (activeChannel?.type === 'project' && activeChannel.projectId) {
      setRefProjectFilterId(activeChannel.projectId);
    }
  }, [activeChannel?.id, activeChannel?.projectId, activeChannel?.type]);

  // Auto-scroll to the last message whenever chat opens, channel switches, or new messages arrive
  useEffect(() => {
    if (!activeChannel) return;
    const isChannelSwitch = prevChannelIdRef.current !== activeChannel.id;
    prevChannelIdRef.current = activeChannel.id;

    const currentMsgs = archive.messagesByChannel?.[activeChannel.id] || [];
    const prevLen = prevMessagesLengthRef.current;
    prevMessagesLengthRef.current = currentMsgs.length;

    const lastMsg = currentMsgs[currentMsgs.length - 1];
    const isNewSelfMessage = Boolean(
      lastMsg &&
        currentMsgs.length > prevLen &&
        formatChatSenderDisplayName(
          lastMsg.senderName,
          lastMsg.senderId,
          currentUserId,
          currentActorLabel
        ) === 'Me'
    );

    const isNearBottom = messagesContainerRef.current
      ? isChatScrolledNearBottom(
          messagesContainerRef.current.scrollTop,
          messagesContainerRef.current.clientHeight,
          messagesContainerRef.current.scrollHeight
        )
      : true;

    const shouldScroll = shouldAutoScrollChatToBottom({
      isNearBottom,
      isNewSelfMessage,
      isChannelSwitch,
      isInitialLoad: isChannelSwitch,
    });

    if (shouldScroll) {
      scrollToBottom(false);
      const t1 = setTimeout(() => scrollToBottom(false), 40);
      const t2 = setTimeout(() => scrollToBottom(false), 120);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [
    activeChannel?.id,
    archive.messagesByChannel?.[activeChannel?.id || ''],
    scrollToBottom,
    currentUserId,
    currentActorLabel,
  ]);

  // 24-Hour Google Drive Auto-Backup Scheduler
  const autoBackupEnabled = archive.autoBackupEvery24h !== false;
  const backupSchedule = useMemo(
    () =>
      evaluate24HourChatDriveBackupSchedule(
        archive.lastGoogleDriveBackupAt,
        nowTickMs,
        autoBackupEnabled
      ),
    [archive.lastGoogleDriveBackupAt, nowTickMs, autoBackupEnabled]
  );

  // Refresh countdown clock every 60 seconds (24h auto-backup is orchestrated centrally in App.tsx)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTickMs(Date.now());
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const currentUserPresence: CrewPresenceStatus =
    archive.presenceByUser?.[currentUserId.toUpperCase()] || 'available';

  const getPresenceForUserId = (uid?: string): CrewPresenceStatus => {
    if (!uid) return 'available';
    return archive.presenceByUser?.[uid.trim().toUpperCase()] || 'available';
  };

  const filteredChannels = useMemo(() => {
    const q = channelSearch.trim().toLowerCase();
    return visibleChannels.filter((c) => {
      if (railMode === 'chat' && c.type !== 'dm') return false;
      if (railMode === 'teams' && c.type === 'dm') return false;
      if (categoryFilter !== 'all' && c.type !== categoryFilter) return false;
      if (!q) return true;
      const liveDisplay = formatChatChannelDisplayName(
        c,
        currentUserId,
        currentActorLabel,
        teamUsers
      ).toLowerCase();
      return (
        liveDisplay.includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.projectName || '').toLowerCase().includes(q)
      );
    });
  }, [
    visibleChannels,
    channelSearch,
    categoryFilter,
    railMode,
    currentUserId,
    currentActorLabel,
    teamUsers,
  ]);

  const cleanUidUpper = currentUserId.trim().toUpperCase();

  // Global pinned channels across BOTH Chats and Teams (used for the Pinned rail tab & its badge count)
  const allPinnedChannels = useMemo(() => {
    const q = channelSearch.trim().toLowerCase();
    return visibleChannels.filter((c) => {
      if (!(c.pinnedByUsers || []).includes(cleanUidUpper)) return false;
      if (!q) return true;
      const liveDisplay = formatChatChannelDisplayName(
        c,
        currentUserId,
        currentActorLabel,
        teamUsers
      ).toLowerCase();
      return (
        liveDisplay.includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q)
      );
    });
  }, [visibleChannels, cleanUidUpper, channelSearch, currentUserId, currentActorLabel, teamUsers]);

  const allPinnedChannelsTotalCount = useMemo(
    () =>
      visibleChannels.filter((c) =>
        (c.pinnedByUsers || []).includes(cleanUidUpper)
      ).length,
    [visibleChannels, cleanUidUpper]
  );

  const pinnedChannels = useMemo(
    () =>
      filteredChannels.filter((c) =>
        (c.pinnedByUsers || []).includes(cleanUidUpper)
      ),
    [filteredChannels, cleanUidUpper]
  );

  const groupedChannels = useMemo(() => {
    return {
      announcements: filteredChannels.filter((c) => c.type === 'announcement'),
      projects: filteredChannels.filter((c) => c.type === 'project'),
      departments: filteredChannels.filter((c) => c.type === 'department'),
      custom: filteredChannels.filter((c) => c.type === 'custom'),
      dms: filteredChannels.filter((c) => c.type === 'dm'),
    };
  }, [filteredChannels]);

  // Activity feed (@Mentions, Replies to user, Emoji Reactions, Urgent/Important posts across all visible channels)
  const activityFeedItems = useMemo(() => {
    const items: { channel: TeamChatChannel; message: TeamChatMessage; reason: string; sortTime: number }[] = [];
    const myFirstName = currentActorLabel.split('(')[0]?.trim().toLowerCase() || '';

    visibleChannels.forEach((ch) => {
      const msgs = archive.messagesByChannel?.[ch.id] || [];
      msgs.forEach((m) => {
        const mentionedMe = (m.mentions || []).some(
          (tok) =>
            tok.toLowerCase() === '@all' ||
            tok.toLowerCase().includes(cleanUidUpper.toLowerCase()) ||
            (myFirstName && tok.toLowerCase().includes(myFirstName))
        );
        const repliedToMe =
          m.replyToSenderName &&
          m.replyToSenderName.toLowerCase() === currentActorLabel.toLowerCase();
        const isHighPriority =
          m.priority === 'important' || m.priority === 'announcement';

        // Check if anyone reacted to this message with an emoji
        const reactionEntries = Object.entries(m.reactions || {}).filter(
          ([, reactors]) => (reactors || []).length > 0
        );
        const isMyOwnMessage =
          formatChatSenderDisplayName(
            m.senderName,
            m.senderId,
            currentUserId,
            currentActorLabel
          ) === 'Me';

        if (reactionEntries.length > 0) {
          const reactionSummary = reactionEntries
            .map(([emoji, reactors]) => {
              const names = reactors.map((r) => stripChatUserIdentifier(r)).join(', ');
              return `${emoji} by ${names}`;
            })
            .join(' · ');
          items.push({
            channel: ch,
            message: m,
            reason: isMyOwnMessage
              ? `Reacted to your message (${reactionSummary})`
              : `Emoji Reaction (${reactionSummary})`,
            sortTime: m.updatedAt || m.createdAt || 0,
          });
        } else if (mentionedMe || repliedToMe || isHighPriority) {
          items.push({
            channel: ch,
            message: m,
            reason: mentionedMe
              ? '@Mentioned you'
              : repliedToMe
              ? 'Replied to your post'
              : m.priority === 'announcement'
              ? 'Studio Announcement'
              : 'Important Alert (!)',
            sortTime: m.createdAt || 0,
          });
        }
      });
    });

    return items.sort((a, b) => b.sortTime - a.sortTime);
  }, [visibleChannels, archive.messagesByChannel, cleanUidUpper, currentActorLabel, currentUserId]);

  const activeMessages = useMemo(() => {
    if (!activeChannel) return [];
    const raw = archive.messagesByChannel?.[activeChannel.id] || [];
    return filterChannelChatMessages(raw, {
      search: messageSearch,
      filterChip: channelFilterChip,
      pinnedTabOnly: activeChannelTab === 'pinned',
      currentUserId,
      currentActorLabel,
    });
  }, [
    archive.messagesByChannel,
    activeChannel,
    messageSearch,
    channelFilterChip,
    activeChannelTab,
    currentUserId,
    currentActorLabel,
  ]);

  // All images in the currently open channel (for Next/Prev lightbox gallery)
  const channelAllImages = useMemo(() => {
    if (!activeChannel) return [];
    const msgs = archive.messagesByChannel?.[activeChannel.id] || [];
    const imgs: string[] = [];
    msgs.forEach((m) => {
      if (m.images && m.images.length > 0) {
        imgs.push(...m.images);
      } else if (m.imageUrl) {
        imgs.push(m.imageUrl);
      }
    });
    return imgs;
  }, [archive.messagesByChannel, activeChannel]);

  const openImageInLightbox = useCallback(
    (imgSrc: string) => {
      const idx = channelAllImages.indexOf(imgSrc);
      if (idx >= 0 && channelAllImages.length > 0) {
        setLightboxGallery({ images: channelAllImages, index: idx });
        setLightboxImageUrl(imgSrc);
      } else {
        setLightboxGallery({ images: [imgSrc], index: 0 });
        setLightboxImageUrl(imgSrc);
      }
    },
    [channelAllImages]
  );

  // Update composerText + sync auto-saved draft for the active channel
  const updateComposerTextWithDraft = useCallback(
    (nextVal: string) => {
      setComposerText(nextVal);
      if (activeChannel?.id) {
        setDraftsByChannel((prev) => {
          const trimmed = nextVal.trim();
          if (!trimmed) {
            if (!(activeChannel.id in prev)) return prev;
            const copy = { ...prev };
            delete copy[activeChannel.id];
            return copy;
          }
          return { ...prev, [activeChannel.id]: nextVal };
        });
      }
    },
    [activeChannel?.id]
  );

  // Group into Microsoft Teams threaded posts
  const threadedPosts = useMemo(
    () => groupChannelMessagesIntoThreads(activeMessages),
    [activeMessages]
  );

  const pinnedMessagesInChannel = useMemo(() => {
    if (!activeChannel) return [];
    return (archive.messagesByChannel?.[activeChannel.id] || []).filter((m) => m.pinned);
  }, [archive.messagesByChannel, activeChannel]);

  // Channel Files & Production References (for the Microsoft Teams "Files & Links" tab)
  const channelSharedFilesAndRefs = useMemo(() => {
    if (!activeChannel) return [];
    const msgs = archive.messagesByChannel?.[activeChannel.id] || [];
    const list: {
      id: string;
      kind: 'drive_link' | ChatReferenceKind;
      title: string;
      subtitle: string;
      sharedBy: string;
      sharedAt: number;
      url?: string;
      refTag?: ChatReferenceTag;
    }[] = [];

    msgs.forEach((m) => {
      const cleanSharedBy = formatChatSenderDisplayName(
        m.senderName,
        m.senderId,
        currentUserId,
        currentActorLabel
      );
      if (m.attachmentUrl) {
        list.push({
          id: `att-${m.id}`,
          kind: 'drive_link',
          title: m.attachmentLabel || m.attachmentUrl,
          subtitle: m.attachmentUrl,
          sharedBy: cleanSharedBy,
          sharedAt: m.createdAt,
          url: m.attachmentUrl,
        });
      }
      const msgImgs =
        m.images && m.images.length > 0
          ? m.images
          : m.imageUrl
          ? [m.imageUrl]
          : [];
      msgImgs.forEach((imgUrl, idx) => {
        list.push({
          id: `img-${m.id}-${idx}`,
          kind: 'drive_link',
          title: m.text ? `Image: ${m.text.slice(0, 48)}` : `Shared Image #${idx + 1}`,
          subtitle: 'Attached Image in Chat',
          sharedBy: cleanSharedBy,
          sharedAt: m.createdAt,
          url: imgUrl,
        });
      });
      (m.referenceTags || []).forEach((ref) => {
        list.push({
          id: `ref-${m.id}-${ref.id}`,
          kind: ref.kind,
          title: ref.label,
          subtitle: `Project: ${ref.projectName}`,
          sharedBy: cleanSharedBy,
          sharedAt: m.createdAt,
          refTag: ref,
        });
      });
    });

    return list.sort((a, b) => b.sharedAt - a.sharedAt);
  }, [archive.messagesByChannel, activeChannel, currentUserId, currentActorLabel]);

  // Channel Tasks (for the Microsoft Teams "Tasks" tab)
  const channelLinkedTasks = useMemo(() => {
    if (!activeChannel) return [];
    const msgs = archive.messagesByChannel?.[activeChannel.id] || [];
    const convertedTaskIds = new Set(
      msgs.map((m) => m.convertedTaskId).filter(Boolean) as string[]
    );
    return tasks.filter(
      (t) =>
        convertedTaskIds.has(t.id) ||
        (activeChannel.projectId && t.projectId === activeChannel.projectId)
    );
  }, [activeChannel, archive.messagesByChannel, tasks]);

  // Detect if the active 1-on-1 DM counterpart account is inactive (expired or disabled) -> read-only history
  const activeDmInactiveReason = useMemo<'expired' | 'disabled' | null>(() => {
    if (!activeChannel || activeChannel.type !== 'dm') return null;
    const otherId = getChatDmCounterpartUserId(activeChannel, currentUserId);
    if (!otherId || otherId === 'MASTER-01') return null;
    const matched = teamUsers.find(
      (u) => (u.userId || '').trim().toUpperCase() === otherId
    );
    if (!matched) return null;
    const elig = evaluateUserChatDmEligibility(matched, permissionPresets);
    return elig.status === 'inactive' ? elig.inactiveReason || 'disabled' : null;
  }, [activeChannel, currentUserId, teamUsers, permissionPresets]);

  const canPost = useMemo(() => {
    if (activeDmInactiveReason) return false;
    return canUserPostInChatChannel(activeChannel, {
      isMasterAdmin,
      isGuest: isGuestUser,
      effectivePermission,
      chatAccess,
      allowChatDms,
      allowChatAnnouncements,
    });
  }, [
    activeDmInactiveReason,
    activeChannel,
    isMasterAdmin,
    isGuestUser,
    effectivePermission,
    chatAccess,
    allowChatDms,
    allowChatAnnouncements,
  ]);

  // Phase 3: Quick-edit last own message when pressing ArrowUp on empty composer
  const triggerQuickEditLastOwnMessage = useCallback(() => {
    if (!activeChannel || !canPost) return false;
    const msgs = archive.messagesByChannel?.[activeChannel.id] || [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      const candidate = msgs[i];
      const check = canEditOrDeleteChatMessage(candidate, {
        isMasterAdmin,
        currentUserId,
        currentActorLabel,
      });
      if (
        check.allowed &&
        formatChatSenderDisplayName(
          candidate.senderName,
          candidate.senderId,
          currentUserId,
          currentActorLabel
        ) === 'Me' &&
        candidate.text
      ) {
        setEditingMessageId(candidate.id);
        setEditingMessageSubject(candidate.subject || '');
        setEditingMessageText(candidate.text);
        setEditingMessagePriority(candidate.priority || 'standard');
        setEditingMessageStamp(candidate.approvalStamp || '');
        return true;
      }
    }
    return false;
  }, [
    activeChannel,
    canPost,
    archive.messagesByChannel,
    isMasterAdmin,
    currentUserId,
    currentActorLabel,
  ]);

  // Archive storage stats
  const relayStats = useMemo(
    () =>
      trimChatArchiveForCloudRelay(
        archive,
        archive.rollingCloudLimitPerChannel || DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL
      ),
    [archive]
  );

  // Available mention targets (Users, Master Producer, Departments, Broadcast)
  const mentionTargets = useMemo<ChatMentionTargetItem[]>(() => {
    const list: ChatMentionTargetItem[] = [];
    const activeDmCounterpartId =
      activeChannel?.type === 'dm'
        ? getChatDmCounterpartUserId(activeChannel, cleanUidUpper)
        : '';

    // Put crew users and Master Producer first so typing @Name matches people immediately like MS Teams
    if (
      cleanUidUpper !== 'MASTER-01' &&
      !isMasterAdmin &&
      (!activeDmCounterpartId || activeDmCounterpartId === 'MASTER-01')
    ) {
      list.push({
        label: 'Dhinakaran (MASTER-01)',
        displayName: 'Dhinakaran',
        userId: 'MASTER-01',
        token: '@Master(Dhinakaran)',
        role: 'Master Producer',
        kind: 'user',
      });
    }
    teamUsers.forEach((u) => {
      const uid = (u.userId || '').trim().toUpperCase();
      if (!uid || isSelfChatWorkspaceUser(u, currentUserId, currentActorLabel, isMasterAdmin)) {
        return;
      }
      if (activeDmCounterpartId && uid !== activeDmCounterpartId) {
        return;
      }
      const eligibility = evaluateUserChatDmEligibility(u, permissionPresets);
      if (eligibility.status === 'active') {
        const cleanName = u.displayName.trim().replace(/\s+/g, '_');
        list.push({
          label: `${u.displayName} (${u.userId})`,
          displayName: u.displayName.trim(),
          userId: u.userId,
          token: `@User(${cleanName})`,
          role: u.role || 'Crew Member',
          kind: 'user',
        });
      }
    });
    if (activeChannel?.type !== 'dm') {
      list.push(
        {
          label: 'All Channel Members',
          displayName: 'All Channel Members',
          token: '@All',
          role: 'Channel Broadcast',
          kind: 'broadcast',
        },
        {
          label: 'Camera Team',
          displayName: 'Camera Team',
          token: '@CameraTeam',
          role: 'Department Unit',
          kind: 'department',
        },
        {
          label: 'Direction Team',
          displayName: 'Direction Team',
          token: '@DirectionTeam',
          role: 'Department Unit',
          kind: 'department',
        },
        {
          label: 'Post & VFX Team',
          displayName: 'Post & VFX Team',
          token: '@PostVFXTeam',
          role: 'Department Unit',
          kind: 'department',
        }
      );
    }
    return list;
  }, [
    teamUsers,
    permissionPresets,
    activeChannel,
    cleanUidUpper,
    currentUserId,
    currentActorLabel,
    isMasterAdmin,
  ]);

  // Active @mention query for main composer
  const composerMentionState = useMemo(() => {
    const state = extractActiveMentionQuery(composerText, composerCursorPos);
    if (!state.active || mentionDismissedForQuery === `${state.startIndex}:${state.query}`) {
      return { active: false, query: '', startIndex: -1, endIndex: -1, suggestions: [] };
    }
    const suggestions = filterAndRankMentionSuggestions(mentionTargets, state.query);
    return {
      ...state,
      active: suggestions.length > 0,
      suggestions,
    };
  }, [composerText, composerCursorPos, mentionTargets, mentionDismissedForQuery]);

  // Active @mention query for inline thread reply box
  const inlineReplyMentionState = useMemo(() => {
    const state = extractActiveMentionQuery(inlineReplyText, inlineReplyCursorPos);
    if (!state.active) {
      return { active: false, query: '', startIndex: -1, endIndex: -1, suggestions: [] };
    }
    const suggestions = filterAndRankMentionSuggestions(mentionTargets, state.query);
    return {
      ...state,
      active: suggestions.length > 0,
      suggestions,
    };
  }, [inlineReplyText, inlineReplyCursorPos, mentionTargets]);

  const handleSelectComposerMention = (item: ChatMentionTargetItem) => {
    const { nextText, nextCursorIndex } = applyMentionSuggestion(
      composerText,
      composerMentionState.startIndex,
      composerMentionState.endIndex,
      item.token
    );
    setComposerText(nextText);
    setComposerCursorPos(nextCursorIndex);
    setMentionHighlightIdx(0);
    setMentionDismissedForQuery(null);
    setShowMentionPicker(false);
    setTimeout(() => {
      const activeEl =
        (typeof window !== 'undefined' && window.innerWidth < 768 && mobileComposerTextareaRef.current
          ? mobileComposerTextareaRef.current
          : composerTextareaRef.current) || composerTextareaRef.current || mobileComposerTextareaRef.current;
      if (activeEl) {
        activeEl.focus();
        activeEl.setSelectionRange(nextCursorIndex, nextCursorIndex);
      }
    }, 10);
  };

  const handleSelectInlineReplyMention = (item: ChatMentionTargetItem) => {
    const { nextText, nextCursorIndex } = applyMentionSuggestion(
      inlineReplyText,
      inlineReplyMentionState.startIndex,
      inlineReplyMentionState.endIndex,
      item.token
    );
    setInlineReplyText(nextText);
    setInlineReplyCursorPos(nextCursorIndex);
    setInlineReplyHighlightIdx(0);
    setTimeout(() => {
      if (inlineReplyInputRef.current) {
        inlineReplyInputRef.current.focus();
        inlineReplyInputRef.current.setSelectionRange(nextCursorIndex, nextCursorIndex);
      }
    }, 10);
  };

  const handleSendInlineThreadReply = (rootMsg: TeamChatMessage) => {
    if (!activeChannel || !canPost || !inlineReplyText.trim()) return;
    onUpdateArchive((prev) => {
      const { archive: nextArchive } = sendTeamChatMessage(prev, {
        channelId: activeChannel.id,
        senderId: currentUserId,
        senderName: currentActorLabel,
        senderRole: currentActorRoleLabel,
        text: inlineReplyText.trim(),
        replyToMessageId: rootMsg.id,
      });
      return nextArchive;
    }, `Replied in thread in ${formatChatChannelDisplayName(activeChannel)}`);
    setInlineReplyText('');
    setExpandedReplyRootId(null);
    setTimeout(() => {
      scrollToBottom(true);
    }, 60);
  };

  // Micro-level production reference catalog (Project, Screenplay, Scene, Shot, Location, Task, Media, Doc)
  const accessibleProjectsForRefs = useMemo(
    () => (visibleProjects.length > 0 ? visibleProjects : projects),
    [visibleProjects, projects]
  );

  const microRefCatalog = useMemo(
    () =>
      buildMicroProductionReferenceCatalog({
        projects: accessibleProjectsForRefs,
        screenplaysByProject,
        moduleRecords,
        tasks,
      }),
    [accessibleProjectsForRefs, screenplaysByProject, moduleRecords, tasks]
  );

  // Active inline `#` production tag query for main composer (Desktop & Mobile)
  const composerHashTagState = useMemo(() => {
    const state = extractActiveHashTagQuery(composerText, composerCursorPos);
    if (!state.active || hashTagDismissedForQuery === `${state.startIndex}:${state.query}`) {
      return {
        active: false,
        query: '',
        startIndex: -1,
        endIndex: -1,
        suggestions: [] as ChatReferenceTag[],
      };
    }
    const suggestions = filterMicroProductionReferences(microRefCatalog, state.query, {
      kind: 'all',
      projectId: 'all',
      limit: 12,
    });
    return {
      ...state,
      active: suggestions.length > 0,
      suggestions,
    };
  }, [composerText, composerCursorPos, microRefCatalog, hashTagDismissedForQuery]);

  const handleSelectComposerHashTag = (item: ChatReferenceTag) => {
    const token = formatHashTagInsertToken(item);
    const { nextText, nextCursorIndex } = applyMentionSuggestion(
      composerText,
      composerHashTagState.startIndex,
      composerHashTagState.endIndex,
      token
    );
    updateComposerTextWithDraft(nextText);
    setComposerCursorPos(nextCursorIndex);
    setHashTagHighlightIdx(0);
    setHashTagDismissedForQuery(null);
    setComposerRefs((prev) => (prev.some((r) => r.id === item.id) ? prev : [...prev, item]));
    setTimeout(() => {
      const activeEl =
        (typeof window !== 'undefined' && window.innerWidth < 768 && mobileComposerTextareaRef.current
          ? mobileComposerTextareaRef.current
          : composerTextareaRef.current) ||
        composerTextareaRef.current ||
        mobileComposerTextareaRef.current;
      if (activeEl) {
        activeEl.focus();
        activeEl.setSelectionRange(nextCursorIndex, nextCursorIndex);
      }
    }, 10);
  };

  // Filtered production references for the Tag Picker panel
  const availableReferenceItems = useMemo(() => {
    return filterMicroProductionReferences(microRefCatalog, refSearchQuery, {
      kind: refKindFilter,
      projectId: refProjectFilterId,
      limit: 60,
    });
  }, [microRefCatalog, refSearchQuery, refKindFilter, refProjectFilterId]);

  // All Media Library assets across accessible projects for "+ -> Choose from Media Library"
  const mediaLibraryCatalog = useMemo(() => {
    const list: { asset: PlanMediaAsset; projectId: string; projectName: string }[] = [];
    accessibleProjectsForRefs.forEach((proj) => {
      const assets = parseMediaAssetsFromModuleRecords(moduleRecords, proj.id);
      assets.forEach((asset) => {
        list.push({ asset, projectId: proj.id, projectName: proj.name });
      });
    });
    return list;
  }, [accessibleProjectsForRefs, moduleRecords]);

  const filteredMediaLibraryCatalog = useMemo(() => {
    const q = mediaPickerSearch.trim().toLowerCase();
    return mediaLibraryCatalog.filter(({ asset, projectId, projectName }) => {
      if (mediaPickerProjectId !== 'all' && projectId !== mediaPickerProjectId) return false;
      if (mediaPickerTypeFilter !== 'all') {
        const mime = (asset.mimeType || '').toLowerCase();
        const isImg =
          asset.kind === 'image' ||
          asset.fileType === 'image' ||
          mime.startsWith('image/') ||
          (asset.url || '').startsWith('data:image/');
        const isDoc =
          asset.kind === 'document_link' ||
          asset.fileType === 'document' ||
          asset.fileType === 'script' ||
          asset.fileType === 'spreadsheet';
        const isMedia =
          asset.kind === 'video_link' ||
          asset.kind === 'audio_link' ||
          asset.fileType === 'video' ||
          asset.fileType === 'audio';
        const isLink = asset.fileType === 'link' || asset.kind === 'document_link';
        if (mediaPickerTypeFilter === 'image' && !isImg) return false;
        if (mediaPickerTypeFilter === 'doc' && !isDoc) return false;
        if (mediaPickerTypeFilter === 'media' && !isMedia) return false;
        if (mediaPickerTypeFilter === 'link' && !isLink) return false;
      }
      if (!q) return true;
      return (
        (asset.title || '').toLowerCase().includes(q) ||
        (asset.category || '').toLowerCase().includes(q) ||
        (asset.fileName || '').toLowerCase().includes(q) ||
        (asset.notes || '').toLowerCase().includes(q) ||
        projectName.toLowerCase().includes(q) ||
        (asset.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [mediaLibraryCatalog, mediaPickerProjectId, mediaPickerTypeFilter, mediaPickerSearch]);

  const handleAttachMediaLibraryAsset = async (
    asset: PlanMediaAsset,
    projectId: string,
    projectName: string
  ) => {
    const safeExternalUrl = (() => {
      const candidate = (asset.driveWebViewLink || asset.url || '').trim();
      if (!candidate) return '';
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
      } catch {
        // non-http URL (e.g. data: or local)
      }
      return '';
    })();

    // Attempt to attach inline image preview when the Media Library item is an image
    let inlineImageDataUrl: string | null = null;
    if (asset.url && asset.url.startsWith('data:image/')) {
      inlineImageDataUrl = asset.url;
    } else if (asset.thumbnailUrl && asset.thumbnailUrl.startsWith('data:image/')) {
      inlineImageDataUrl = asset.thumbnailUrl;
    } else if (
      asset.localVaultKey &&
      (asset.kind === 'image' ||
        asset.fileType === 'image' ||
        (asset.mimeType || '').toLowerCase().startsWith('image/'))
    ) {
      try {
        const entry = await getLocalMediaBlob(asset.localVaultKey);
        if (entry?.blob) {
          inlineImageDataUrl = await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(entry.blob);
          });
        }
      } catch {
        inlineImageDataUrl = null;
      }
    }

    if (inlineImageDataUrl) {
      setComposerImages((prev) =>
        prev.length >= 6 || prev.includes(inlineImageDataUrl!)
          ? prev
          : [...prev, inlineImageDataUrl!]
      );
    }

    if (safeExternalUrl) {
      setAttachmentUrl(safeExternalUrl);
      setAttachmentLabel(asset.title || asset.fileName || 'Media Library File');
    }

    const mediaRefTag: ChatReferenceTag = {
      id: `ref-media-${projectId}-${asset.id}`,
      kind: 'media',
      projectId,
      projectName,
      label: `Media: ${asset.title}`,
      targetId: asset.id,
      subtitle: [asset.category, asset.fileMeta, asset.approvalStatus]
        .filter(Boolean)
        .join(' · '),
      mediaUrl: safeExternalUrl || undefined,
    };
    setComposerRefs((prev) =>
      prev.some((r) => r.id === mediaRefTag.id) ? prev : [...prev, mediaRefTag]
    );

    setShowMediaLibraryPicker(false);
    showNotification(`Attached "${asset.title}" from Media Library`);
  };

  const insertComposerFormatting = (style: ChatFormatStyle) => {
    const textarea =
      (typeof window !== 'undefined' && window.innerWidth < 768 && mobileComposerTextareaRef.current
        ? mobileComposerTextareaRef.current
        : composerTextareaRef.current) || composerTextareaRef.current || mobileComposerTextareaRef.current;
    const start = textarea ? textarea.selectionStart ?? composerText.length : composerText.length;
    const end = textarea ? textarea.selectionEnd ?? composerText.length : composerText.length;
    const result = applyChatFormattingAtSelection(composerText, start, end, style);
    setComposerText(result.text);
    setComposerCursorPos(result.selectionEnd);
    setTimeout(() => {
      const activeEl =
        (typeof window !== 'undefined' && window.innerWidth < 768 && mobileComposerTextareaRef.current
          ? mobileComposerTextareaRef.current
          : composerTextareaRef.current) || composerTextareaRef.current || mobileComposerTextareaRef.current;
      if (activeEl) {
        activeEl.focus();
        activeEl.setSelectionRange(result.selectionStart, result.selectionEnd);
      }
    }, 0);
  };

  // Helper to upload chat images to Google Drive / server media vault (zero base64 blobs in Firestore)
  const attachImageFilesToComposer = useCallback(
    (files: File[], sourceLabel: 'system' | 'paste' = 'system') => {
      const imageFiles = files.filter(
        (f) => f.type.startsWith('image/') || /\.(heic|heif|jpg|jpeg|png|webp|gif)$/i.test(f.name || '')
      );
      if (imageFiles.length === 0) return;

      const stageToServerVault = async (blob: Blob, fileName: string, mimeType: string): Promise<string | null> => {
        const key = `chat-img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        try {
          const res = await fetch(`/api/media-vault/${encodeURIComponent(key)}`, {
            method: 'PUT',
            headers: {
              'Content-Type': mimeType || 'application/octet-stream',
              'X-Media-File-Name': encodeURIComponent(fileName || 'chat-image'),
            },
            body: blob,
          });
          if (res.ok) {
            return `/api/media-vault/${encodeURIComponent(key)}`;
          }
        } catch {
          // Offline / vault unavailable
        }
        return null;
      };

      const uploadOriginalToDriveIfConnected = async (
        blob: Blob,
        fileName: string,
        mimeType: string
      ): Promise<string | null> => {
        if (!googleAccessToken) return null;
        try {
          const uploaded = await uploadChatAttachmentToGoogleDrive(googleAccessToken, {
            file: blob,
            fileName,
            mimeType,
          });
          return uploaded.webViewLink;
        } catch {
          return null;
        }
      };

      imageFiles.forEach((file) => {
        const fileName = file.name || `chat-image-${Date.now()}.jpg`;
        const isHeic =
          /heic|heif/i.test(file.type || '') || /\.(heic|heif)$/i.test(fileName);

        // HEIC/HEIF cannot be rendered natively in Chromium <img>; store in Google Drive / server vault as a clean attachment
        if (isHeic) {
          void (async () => {
            const [driveUrl, vaultUrl] = await Promise.all([
              uploadOriginalToDriveIfConnected(file, fileName, file.type || 'image/heic'),
              stageToServerVault(file, fileName, file.type || 'image/heic'),
            ]);
            const resolvedUrl = driveUrl || vaultUrl;
            if (resolvedUrl) {
              const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
              setAttachmentUrl(resolvedUrl);
              setAttachmentLabel(
                `${fileName} (${sizeMb} MB · HEIC${driveUrl ? ' · Google Drive' : ''})`
              );
              setShowAttachmentInput(true);
              showNotification(
                driveUrl
                  ? `Uploaded "${fileName}" to Google Drive (Team Chats / Chat Media).`
                  : `Attached "${fileName}" via Media Vault (HEIC file link).`
              );
            } else {
              showNotification(`Could not upload "${fileName}". Try converting HEIC to JPG/PNG.`);
            }
          })();
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (!rawDataUrl) return;

          // Compress raster images onto an offscreen canvas (max 960px, JPEG 0.78) and offload binary to Drive/Vault
          const img = new window.Image();
          img.onload = () => {
            void (async () => {
              let compressedDataUrl = '';
              let uploadBlob: Blob = file;
              let uploadMime = file.type || 'image/jpeg';
              try {
                const encodeAtScale = (maxDim: number, quality: number): string => {
                  let { width, height } = img;
                  if (width > maxDim || height > maxDim) {
                    const scale = maxDim / Math.max(width, height);
                    width = Math.max(1, Math.round(width * scale));
                    height = Math.max(1, Math.round(height * scale));
                  }
                  const canvas = document.createElement('canvas');
                  canvas.width = width;
                  canvas.height = height;
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return '';
                  ctx.fillStyle = '#0d0f12';
                  ctx.fillRect(0, 0, width, height);
                  ctx.drawImage(img, 0, 0, width, height);
                  return canvas.toDataURL('image/jpeg', quality);
                };

                compressedDataUrl = encodeAtScale(960, 0.78);
                if (compressedDataUrl.length > 200_000) {
                  compressedDataUrl = encodeAtScale(720, 0.68);
                }
                if (compressedDataUrl) {
                  const blobRes = await fetch(compressedDataUrl);
                  uploadBlob = await blobRes.blob();
                  uploadMime = 'image/jpeg';
                }
              } catch {
                // Keep original file blob for Drive/vault upload
              }

              // Always back up original/compressed image to Google Drive (if connected) and serve lightweight URL via Media Vault
              const [driveUrl, vaultUrl] = await Promise.all([
                uploadOriginalToDriveIfConnected(file, fileName, file.type || uploadMime),
                stageToServerVault(uploadBlob, fileName, uploadMime),
              ]);
              if (vaultUrl) {
                setComposerImages((prev) => [...prev, vaultUrl]);
                if (driveUrl && !attachmentUrl) {
                  setAttachmentUrl(driveUrl);
                  setAttachmentLabel(`${fileName} (Google Drive)`);
                }
              } else if (compressedDataUrl && compressedDataUrl.length <= 240_000) {
                setComposerImages((prev) => [...prev, compressedDataUrl]);
              } else if (driveUrl) {
                setAttachmentUrl(driveUrl);
                setAttachmentLabel(`${fileName} (Google Drive)`);
                setShowAttachmentInput(true);
              }
            })();
          };
          img.onerror = () => {
            // Never embed undecodable raw multi-MB base64 strings directly into chat state; offload to Drive/Vault link
            void (async () => {
              const [driveUrl, vaultUrl] = await Promise.all([
                uploadOriginalToDriveIfConnected(file, fileName, file.type || 'application/octet-stream'),
                stageToServerVault(file, fileName, file.type || 'application/octet-stream'),
              ]);
              const resolvedUrl = driveUrl || vaultUrl;
              if (resolvedUrl) {
                setAttachmentUrl(resolvedUrl);
                setAttachmentLabel(`${fileName}${driveUrl ? ' (Google Drive)' : ''}`);
                setShowAttachmentInput(true);
              }
            })();
          };
          img.src = rawDataUrl;
        };
        reader.readAsDataURL(file);
      });

      setShowPlusAttachMenu(false);
      showNotification(
        sourceLabel === 'paste'
          ? `Pasted ${imageFiles.length === 1 ? 'image' : `${imageFiles.length} images`} into message.`
          : `Attached ${imageFiles.length === 1 ? 'image' : `${imageFiles.length} images`} from system.`
      );
    },
    [showNotification, googleAccessToken, attachmentUrl]
  );

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeChannel) return;
    if (!canPost) {
      showNotification('Posting is restricted in this channel for your current role.');
      return;
    }

    // Intercept Slash Commands (/poll, /urgent, /announce, /shot, /scene)
    const slashCmd = parseChatSlashCommand(composerText);
    if (slashCmd) {
      if (slashCmd.command === 'poll') {
        setPollInitialQuestion(slashCmd.restText);
        setShowPollModal(true);
        updateComposerTextWithDraft('');
        return;
      }
      if (slashCmd.command === 'shot' || slashCmd.command === 'scene') {
        setRefKindFilter(slashCmd.command);
        setShowReferencePicker(true);
        setShowMentionPicker(false);
        updateComposerTextWithDraft(slashCmd.restText);
        return;
      }
      if (slashCmd.command === 'urgent' || slashCmd.command === 'announce') {
        const nextPriority: ChatMessagePriority =
          slashCmd.command === 'urgent' ? 'important' : 'announcement';
        if (!slashCmd.restText) {
          setComposerPriority(nextPriority);
          updateComposerTextWithDraft('');
          showNotification(
            nextPriority === 'important'
              ? 'Priority set to Important (!)'
              : 'Priority set to Announcement'
          );
          return;
        }
        onUpdateArchive((prev) => {
          const { archive: nextArchive } = sendTeamChatMessage(prev, {
            channelId: activeChannel.id,
            senderId: currentUserId,
            senderName: currentActorLabel,
            senderRole: currentActorRoleLabel,
            subject: composerSubject.trim() || undefined,
            priority: nextPriority,
            approvalStamp: composerApprovalStamp || undefined,
            text: slashCmd.restText,
            replyToMessageId: replyingToMessage?.id,
            referenceTags: composerRefs,
            attachmentUrl: attachmentUrl.trim() || undefined,
            attachmentLabel: attachmentLabel.trim() || undefined,
            images: composerImages.length > 0 ? composerImages : undefined,
          });
          return nextArchive;
        }, `Sent ${nextPriority} message in ${formatChatChannelDisplayName(activeChannel)}`);
        updateComposerTextWithDraft('');
        setComposerSubject('');
        setComposerPriority('standard');
        setComposerApprovalStamp('');
        setComposerImages([]);
        setReplyingToMessage(null);
        setComposerRefs([]);
        setTimeout(() => scrollToBottom(true), 60);
        return;
      }
    }

    if (
      !composerText.trim() &&
      !composerSubject.trim() &&
      composerRefs.length === 0 &&
      !attachmentUrl.trim() &&
      composerImages.length === 0
    ) {
      return;
    }

    onUpdateArchive((prev) => {
      const { archive: nextArchive } = sendTeamChatMessage(prev, {
        channelId: activeChannel.id,
        senderId: currentUserId,
        senderName: currentActorLabel,
        senderRole: currentActorRoleLabel,
        subject: composerSubject.trim() || undefined,
        priority: composerPriority,
        approvalStamp: composerApprovalStamp || undefined,
        text:
          composerText.trim() ||
          (composerImages.length > 0
            ? ''
            : composerRefs.length > 0
            ? `Shared production reference: ${composerRefs.map((r) => r.label).join(', ')}`
            : 'Shared link attachment'),
        replyToMessageId: replyingToMessage?.id,
        referenceTags: composerRefs,
        attachmentUrl: attachmentUrl.trim() || undefined,
        attachmentLabel: attachmentLabel.trim() || undefined,
        images: composerImages.length > 0 ? composerImages : undefined,
      });
      return nextArchive;
    }, `Sent chat post in ${formatChatChannelDisplayName(activeChannel)}`);

    setComposerSubject('');
    setComposerPriority('standard');
    setComposerApprovalStamp('');
    updateComposerTextWithDraft('');
    setComposerImages([]);
    setShowPlusAttachMenu(false);
    setReplyingToMessage(null);
    setComposerRefs([]);
    setAttachmentUrl('');
    setAttachmentLabel('');
    setShowAttachmentInput(false);
    setShowMentionPicker(false);
    setShowReferencePicker(false);

    setTimeout(() => {
      scrollToBottom(true);
    }, 60);
  };

  const handleSendCrewPoll = (poll: ChatPollData) => {
    if (!activeChannel || !canPost) return;
    if (!allowChatMediaPolls) {
      showNotification('Polls and media attachments are disabled for your chat role.');
      return;
    }
    onUpdateArchive((prev) => {
      const { archive: nextArchive } = sendTeamChatMessage(prev, {
        channelId: activeChannel.id,
        senderId: currentUserId,
        senderName: currentActorLabel,
        senderRole: currentActorRoleLabel,
        text: '',
        poll,
      });
      return nextArchive;
    }, `Created crew poll "${poll.question}" in ${formatChatChannelDisplayName(activeChannel)}`);
    setShowPollModal(false);
    setPollInitialQuestion('');
    showNotification('Crew poll posted to chat.');
    setTimeout(() => scrollToBottom(true), 60);
  };

  const handleSendVoiceNoteMessage = (voiceNote: ChatVoiceNote) => {
    if (!activeChannel || !canPost) return;
    if (!allowChatMediaPolls) {
      showNotification('Voice notes and media attachments are disabled for your chat role.');
      return;
    }
    onUpdateArchive((prev) => {
      const { archive: nextArchive } = sendTeamChatMessage(prev, {
        channelId: activeChannel.id,
        senderId: currentUserId,
        senderName: currentActorLabel,
        senderRole: currentActorRoleLabel,
        text: '',
        voiceNote,
      });
      return nextArchive;
    }, `Sent voice note in ${formatChatChannelDisplayName(activeChannel)}`);
    setShowVoiceRecorder(false);
    showNotification('Voice note sent.');
    setTimeout(() => scrollToBottom(true), 60);
  };

  const handleForwardMessageConfirm = (targetChannelId: string, note: string) => {
    if (!forwardingMessage || !activeChannel) return;
    const targetCh = visibleChannels.find((c) => c.id === targetChannelId);
    onUpdateArchive((prev) => {
      const { archive: nextArchive } = forwardTeamChatMessage(
        prev,
        forwardingMessage,
        activeChannel,
        targetChannelId,
        {
          senderId: currentUserId,
          senderName: currentActorLabel,
          senderRole: currentActorRoleLabel,
          note,
        }
      );
      return nextArchive;
    }, `Forwarded message to ${targetCh ? formatChatChannelDisplayName(targetCh, currentUserId, currentActorLabel) : 'chat'}`);
    setForwardingMessage(null);
    showNotification(
      `Forwarded message to ${
        targetCh
          ? formatChatChannelDisplayName(targetCh, currentUserId, currentActorLabel)
          : 'selected chat'
      }.`
    );
  };

  const handleSaveEditedMessage = (msgId: string) => {
    if (!activeChannel || !editingMessageText.trim()) return;
    const targetMsg = (archive.messagesByChannel?.[activeChannel.id] || []).find(
      (m) => m.id === msgId
    );
    const windowCheck = canEditOrDeleteChatMessage(targetMsg, {
      isMasterAdmin,
      currentUserId,
      currentActorLabel,
    });
    if (!windowCheck.allowed) {
      setEditingMessageId(null);
      showNotification('Edit & delete window (1 hour) has expired for this message.');
      return;
    }
    onUpdateArchive(
      (prev) =>
        editTeamChatMessage(prev, activeChannel.id, msgId, {
          text: editingMessageText,
          subject: editingMessageSubject,
          priority: editingMessagePriority,
          approvalStamp: editingMessageStamp || null,
        }),
      `Edited message in ${formatChatChannelDisplayName(activeChannel)}`
    );
    setEditingMessageId(null);
    showNotification('Message updated.');
  };

  const handleToggleReminder = (messageId: string) => {
    if (!activeChannel) return;
    let wasSet = false;
    let reminderTimeStr = '';
    onUpdateArchive((prev) => {
      const res = toggleTeamChatReminder(
        prev,
        activeChannel.id,
        messageId,
        currentActorLabel
      );
      wasSet = res.active;
      if (res.reminderAtIso) {
        reminderTimeStr = new Date(res.reminderAtIso).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
      }
      return res.archive;
    });
    showNotification(
      wasSet
        ? `Reminder set for this message (${reminderTimeStr || 'Saved'})`
        : 'Reminder cleared for this message.'
    );
  };

  const openExistingDirectMessageChannel = (channel: TeamChatChannel) => {
    initializedFromPropRef.current = true;
    pendingCreatedChannelIdRef.current = null;
    setRailMode('chat');
    setSelectedChannelId(channel.id);
    setActiveChannelTab('posts');
    setMobileViewStage('conversation');
    setShowCreateChannelModal(false);
    setTimeout(() => scrollToBottom(false), 60);
    showNotification(
      `Opened chat history with ${formatChatChannelDisplayName(
        channel,
        currentUserId,
        currentActorLabel,
        teamUsers
      )}`
    );
  };

  const openOrCreateDirectMessageWithUser = (rawTargetUserId?: string) => {
    const fallbackTargetId = resolveDefaultDmTargetUserId(
      currentUserId,
      teamUsers,
      permissionPresets
    );
    const effectiveTargetId = (rawTargetUserId || dmTargetUserId || fallbackTargetId)
      .trim()
      .toUpperCase();
    const cleanMyId = (currentUserId || '').trim().toUpperCase();
    const finalTargetId =
      effectiveTargetId === cleanMyId
        ? fallbackTargetId.trim().toUpperCase()
        : effectiveTargetId;

    if (!finalTargetId || finalTargetId === cleanMyId) {
      showNotification('No eligible active crew member available to message.');
      return;
    }

    const targetUser = teamUsers.find(
      (u) => (u.userId || '').trim().toUpperCase() === finalTargetId
    );
    if (finalTargetId !== 'MASTER-01') {
      if (!targetUser) {
        showNotification('Only created workspace users can be messaged.');
        return;
      }
      const elig = evaluateUserChatDmEligibility(targetUser, permissionPresets);
      if (!elig.eligibleForChat) {
        showNotification('Chat access is hidden for this user role.');
        return;
      }
      if (elig.status === 'inactive') {
        const existingInactiveDm = (archive.channels || []).find(
          (c) =>
            c.type === 'dm' &&
            getChatDmCounterpartUserId(c, cleanMyId) === finalTargetId
        );
        if (existingInactiveDm) {
          openExistingDirectMessageChannel(existingInactiveDm);
        } else {
          showNotification('Cannot start a new DM with an inactive or expired user.');
        }
        return;
      }
    }

    const targetCleanName =
      finalTargetId === 'MASTER-01'
        ? 'Dhinakaran'
        : targetUser
        ? targetUser.displayName.trim()
        : finalTargetId;
    const targetName =
      finalTargetId === 'MASTER-01'
        ? 'Dhinakaran (MASTER-01)'
        : targetUser
        ? `${targetUser.displayName.trim()} (${targetUser.userId})`
        : finalTargetId;
    const dmDisplayName = `${currentActorLabel} ↔ ${targetName}`;

    // Resolve deterministic target channel ID synchronously so state updates immediately
    // without waiting for React's asynchronous archive state flush
    const canonicalDmId = `chan-dm-${[cleanMyId, finalTargetId].sort().join('-')}`;
    const existingDm = (archive.channels || []).find(
      (c) =>
        c.type === 'dm' &&
        (c.id === canonicalDmId ||
          getChatDmCounterpartUserId(c, cleanMyId) === finalTargetId)
    );
    const expectedChanId = existingDm?.id || canonicalDmId;

    initializedFromPropRef.current = true;
    pendingCreatedChannelIdRef.current = expectedChanId;

    onUpdateArchive((prev) => {
      const res = createCustomChatChannelOrDm(prev, {
        name: dmDisplayName,
        description: `Direct Message between ${stripChatUserIdentifier(
          currentActorLabel
        )} and ${targetCleanName}`,
        type: 'dm',
        memberIds: [cleanMyId, finalTargetId],
        dmParticipantIds: [cleanMyId, finalTargetId],
        dmParticipantNames: [currentActorLabel, targetName],
        color: '#00875A',
        createdBy: currentActorLabel,
      });
      return res.archive;
    }, `Started Direct Message with ${targetCleanName}`);

    setRailMode('chat');
    setSelectedChannelId(expectedChanId);
    setActiveChannelTab('posts');
    setMobileViewStage('conversation');
    setShowCreateChannelModal(false);
    setTimeout(() => scrollToBottom(false), 60);
    showNotification(`Opened Direct Message with ${targetCleanName}`);
  };

  const handleCreateChannelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (createChannelType === 'dm') {
      openOrCreateDirectMessageWithUser(dmTargetUserId);
      return;
    }

    if (!newChannelName.trim()) {
      showNotification('Please enter a channel or group name.');
      return;
    }

    let createdChanId = '';
    onUpdateArchive((prev) => {
      const res = createCustomChatChannelOrDm(prev, {
        name: newChannelName,
        description: newChannelDesc || `Team group chat for ${newChannelName}`,
        type: createChannelType,
        memberIds: newChannelAllMembers
          ? ['ALL']
          : Array.from(new Set(['MASTER-01', currentUserId, ...newChannelMemberIds])),
        color: newChannelColor,
        isAnnouncementOnly: createChannelType === 'announcement',
        allowGuestRead: newChannelAllowGuestRead,
        createdBy: currentActorLabel,
      });
      createdChanId = res.channel.id;
      return res.archive;
    }, `Created team chat channel #${newChannelName.trim()}`);

    if (createdChanId) {
      setRailMode('teams');
      setSelectedChannelId(createdChanId);
      setMobileViewStage('conversation');
    }
    setNewChannelName('');
    setNewChannelDesc('');
    setShowCreateChannelModal(false);
    showNotification(`Created channel #${newChannelName.trim()}`);
  };

  const handleOpenEditChannelModal = (chan: TeamChatChannel) => {
    if (!canManageChannels) return;
    setEditingChannelTarget(chan);
    setEditChannelName(chan.name.replace(/^#+/, ''));
    setEditChannelDesc(chan.description || '');
    setEditChannelColor(chan.color || '#0052CC');
    const isAll = (chan.memberIds || []).includes('ALL');
    setEditChannelAllMembers(isAll);
    if (isAll) {
      setEditChannelMemberIds([
        'MASTER-01',
        ...teamUsers.map((u) => (u.userId || '').trim().toUpperCase()).filter(Boolean),
      ]);
    } else {
      setEditChannelMemberIds(
        Array.from(
          new Set(
            ['MASTER-01', ...(chan.memberIds || [])].map((id) =>
              (id || '').trim().toUpperCase()
            )
          )
        )
      );
    }
    setEditChannelAllowGuestRead(Boolean(chan.allowGuestRead));
  };

  const handleSaveEditedChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageChannels || !editingChannelTarget) return;
    if (!editChannelName.trim()) {
      showNotification('Please enter a group or channel name.');
      return;
    }
    const targetId = editingChannelTarget.id;
    const resolvedMembers = editChannelAllMembers
      ? ['ALL']
      : Array.from(
          new Set([
            'MASTER-01',
            ...editChannelMemberIds.map((m) => (m || '').trim().toUpperCase()).filter(Boolean),
          ])
        );
    onUpdateArchive(
      (prev) =>
        updateTeamChatChannelOrGroup(prev, targetId, {
          name: editChannelName.trim(),
          description: editChannelDesc.trim(),
          color: editChannelColor,
          memberIds: resolvedMembers,
          allowGuestRead: editChannelAllowGuestRead,
        }).archive,
      `Updated group/channel #${editChannelName.trim()}`
    );
    setEditingChannelTarget(null);
    showNotification(`Updated group/channel #${editChannelName.trim()}.`);
  };

  const handleConfirmDeleteChannel = () => {
    if (!isMasterAdmin || !channelPendingDelete) return;
    const target = channelPendingDelete;
    const remaining = visibleChannels.filter((c) => c.id !== target.id);
    const nextSameMode =
      railMode === 'chat'
        ? remaining.find((c) => c.type === 'dm')
        : remaining.find((c) => c.type !== 'dm') || remaining[0];
    onUpdateArchive(
      (prev) => deleteTeamChatChannelOrGroup(prev, target.id),
      `Deleted ${
        target.type === 'dm' ? 'direct message' : 'group/channel'
      } ${formatChatChannelDisplayName(target, currentUserId, currentActorLabel)}`
    );
    if (selectedChannelId === target.id) {
      setSelectedChannelId(nextSameMode?.id || '');
    }
    setChannelPendingDelete(null);
    setEditingChannelTarget(null);
    setShowChannelDetailsDrawer(false);
    setMobileViewStage('list');
    showNotification(
      `Deleted ${formatChatChannelDisplayName(target, currentUserId, currentActorLabel)}.`
    );
  };

  const handleExportChatsJson = () => {
    if (isChatModalProgressBusy) return;
    setBackupModalStatus(null);
    void runAnimatedBackupRestoreFlow({
      kind: 'backup-json-chats',
      onStateChange: setChatModalProgress,
      execute: () => {
        const payload: TeamChatBackupArchive = {
          ...archive,
          exportedAt: new Date().toISOString(),
        };
        const totalMsgs = Object.values(payload.messagesByChannel || {}).reduce(
          (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
          0
        );
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `film_studio_team_chats_backup_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        const msg = `Exported ${payload.channels.length} channels (${totalMsgs} messages) to JSON.`;
        showNotification(msg);
        return { ok: true, message: msg };
      },
    });
  };

  const handleImportChatsJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isChatModalProgressBusy) return;
    setBackupModalStatus(null);
    void runAnimatedBackupRestoreFlow({
      kind: 'restore-json-chats',
      subtitle: file.name,
      onStateChange: setChatModalProgress,
      execute: () =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onerror = () => {
            const errMsg = `Failed to read "${file.name}". Please choose a valid .JSON backup file.`;
            showNotification(errMsg);
            resolve({ ok: false, message: errMsg });
          };
          reader.onload = () => {
            try {
              const parsed = JSON.parse(String(reader.result));
              const incomingArchive = extractTeamChatsArchiveFromBackupJson(parsed);

              if (!incomingArchive) {
                const errMsg =
                  'Invalid chat backup JSON file. Select a Team Chats or Master Workspace .JSON backup.';
                showNotification(errMsg);
                resolve({ ok: false, message: errMsg });
                return;
              }
              const backupMsgCount = Object.values(incomingArchive.messagesByChannel || {}).reduce(
                (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
                0
              );
              onUpdateArchive(
                (prev) => restoreTeamChatArchive(prev, incomingArchive),
                'Restored & merged Team Chats backup from local JSON file',
                { restoreMode: true }
              );
              const okMsg = `Restored & merged ${incomingArchive.channels.length} channels (${backupMsgCount} backed-up messages) from "${file.name}".`;
              showNotification(okMsg);
              resolve({ ok: true, message: okMsg });
            } catch {
              const errMsg = `Failed to parse "${file.name}". Please choose a valid .JSON backup file.`;
              showNotification(errMsg);
              resolve({ ok: false, message: errMsg });
            }
          };
          reader.readAsText(file);
        }),
    });
  };

  const getUnreadCountForChannel = (chan: TeamChatChannel): number => {
    const msgs = archive.messagesByChannel?.[chan.id] || [];
    return getUnreadChatMessageCount(msgs, currentUserId, currentActorLabel);
  };

  const renderChannelItem = (chan: TeamChatChannel) => {
    const isSelected = activeChannel?.id === chan.id && railMode !== 'activity';
    const unread = getUnreadCountForChannel(chan);
    const msgs = archive.messagesByChannel?.[chan.id] || [];
    const totalMsgs = msgs.length;
    const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
    const isPinnedByMe = (chan.pinnedByUsers || []).includes(cleanUidUpper);
    const isMutedByMe = isChannelMutedForUser(chan, currentUserId);
    const draftText = draftsByChannel[chan.id]?.trim();
    const dmCounterpartId =
      chan.type === 'dm' ? getChatDmCounterpartUserId(chan, currentUserId) : '';
    const dmCounterpartUser =
      dmCounterpartId && dmCounterpartId !== 'MASTER-01'
        ? teamUsers.find(
            (u) => (u.userId || '').trim().toUpperCase() === dmCounterpartId
          )
        : undefined;
    const dmCounterpartEligibility = dmCounterpartUser
      ? evaluateUserChatDmEligibility(dmCounterpartUser, permissionPresets)
      : null;
    const dmPresence = dmCounterpartId ? getPresenceForUserId(dmCounterpartId) : 'offline';
    const dmPresenceDotClass =
      dmCounterpartEligibility?.status === 'inactive'
        ? 'bg-[#DE350B]'
        : PRESENCE_META[dmPresence]?.dotClass || 'bg-[#6B778C]';
    const dmPresenceTitle =
      dmCounterpartEligibility?.status === 'inactive'
        ? dmCounterpartEligibility.inactiveReason === 'expired'
          ? 'Expired Account'
          : 'Disabled Account'
        : PRESENCE_META[dmPresence]?.label || 'Offline';

    return (
      <div
        key={chan.id}
        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-all group fs-anim-item fs-btn-pop ${
          isSelected
            ? darkMode
              ? 'bg-[#1E3A8A]/40 text-[#58A6FF] font-semibold shadow-xs'
              : 'bg-[#DEEBFF] text-[#0052CC] font-semibold shadow-xs'
            : darkMode
            ? 'text-[#8B949E] hover:bg-[#21262D] hover:text-[#F0F6FC]'
            : 'text-[#42526E] hover:bg-[#EBECF0]/70 hover:text-[#172B4D]'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setSelectedChannelId(chan.id);
            if (chan.type === 'dm' && railMode !== 'chat' && railMode !== 'pinned') {
              setRailMode('chat');
            } else if (chan.type !== 'dm' && (railMode === 'chat' || railMode === 'activity')) {
              setRailMode('teams');
            }
            setMobileViewStage('conversation');
            setTimeout(() => scrollToBottom(false), 50);
          }}
          data-testid={`chat-channel-item-${chan.id}`}
          className="flex-1 flex items-center gap-2 min-w-0 text-left py-0.5 cursor-pointer"
        >
          <span
            className={`w-6 h-6 ${
              chan.type === 'dm' ? 'rounded-full' : 'rounded-md'
            } flex items-center justify-center shrink-0 text-white text-[11px] font-bold relative`}
            style={{ backgroundColor: chan.color || '#0052CC' }}
          >
            {chan.type === 'announcement' ? (
              <Megaphone size={12} />
            ) : chan.type === 'dm' ? (
              <UserIcon size={12} />
            ) : chan.type === 'project' ? (
              <Film size={12} />
            ) : chan.type === 'department' ? (
              <Users size={12} />
            ) : (
              <Hash size={12} />
            )}
            {chan.type === 'dm' && (
              <span
                title={dmPresenceTitle}
                className={`w-2 h-2 rounded-full ${dmPresenceDotClass} ring-1 ring-white absolute -bottom-0.5 -right-0.5`}
              />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] truncate flex items-center gap-1">
              <span className="truncate">
                {formatChatChannelDisplayName(chan, currentUserId, currentActorLabel, teamUsers)}
              </span>
              {dmCounterpartEligibility?.status === 'inactive' && (
                <span className="px-1 py-0.2 rounded bg-[#FFEBE6] text-[#DE350B] text-[9px] font-bold shrink-0">
                  {dmCounterpartEligibility.inactiveReason === 'expired' ? 'Expired' : 'Disabled'}
                </span>
              )}
              {isMutedByMe && (
                <BellOff
                  size={10}
                  className="text-[#8B949E] shrink-0"
                  aria-label="Muted"
                />
              )}
              {chan.frozen && (
                <Lock size={10} className="text-[#DE350B] shrink-0" />
              )}
            </div>
            {draftText && !isSelected ? (
              <div
                data-testid={`channel-draft-badge-${chan.id}`}
                className="text-[10px] truncate flex items-center gap-1"
              >
                <span className="font-bold text-[#DE350B] shrink-0">Draft:</span>
                <span className={darkMode ? 'text-[#8B949E] truncate' : 'text-[#5E6C84] truncate'}>
                  {draftText}
                </span>
              </div>
            ) : lastMsg ? (
              <div className="text-[10px] text-[#6B778C] truncate">
                {lastMsg.subject ? `${lastMsg.subject}: ` : ''}
                {lastMsg.text ||
                  (lastMsg.poll
                    ? `📊 Poll: ${lastMsg.poll.question}`
                    : lastMsg.voiceNote
                    ? '🎤 Voice Note'
                    : '📷 Image')}
              </div>
            ) : (
              chan.projectName && (
                <div className="text-[10px] text-[#6B778C] truncate">{chan.projectName}</div>
              )
            )}
          </div>
        </button>

        <div className="flex items-center gap-0.5 shrink-0 ml-1">
          {isMasterAdmin && chan.type !== 'dm' && (
            <button
              type="button"
              data-testid={`btn-edit-channel-${chan.id}`}
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEditChannelModal(chan);
              }}
              title="Edit group/channel name & members"
              className="p-1 rounded hover:bg-white/60 text-[#0052CC] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <Edit3 size={11} />
            </button>
          )}
          {isMasterAdmin && (
            <button
              type="button"
              data-testid={`btn-delete-channel-${chan.id}`}
              onClick={(e) => {
                e.stopPropagation();
                setChannelPendingDelete(chan);
              }}
              title="Delete group/channel"
              className="p-1 rounded hover:bg-[#FFEBE6] text-[#DE350B] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <Trash2 size={11} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdateArchive((prev) =>
                togglePinTeamChatChannel(prev, chan.id, currentUserId)
              );
            }}
            title={isPinnedByMe ? 'Unpin channel' : 'Pin channel to top'}
            className={`p-1 rounded hover:bg-white/60 transition-opacity ${
              isPinnedByMe
                ? 'text-[#FF8B00] opacity-100'
                : 'text-[#6B778C] opacity-0 group-hover:opacity-100'
            }`}
          >
            <Pin size={11} />
          </button>
          {unread > 0 ? (
            <span className="px-1.5 py-0.5 rounded-full bg-[#DE350B] text-white text-[10px] font-bold">
              {unread}
            </span>
          ) : (
            totalMsgs > 0 && (
              <span className="text-[10px] text-[#6B778C] font-medium">{totalMsgs}</span>
            )
          )}
        </div>
      </div>
    );
  };

  const renderMessageContent = (
    msg: TeamChatMessage,
    isReply = false,
    parentMsg?: TeamChatMessage,
    isGrouped = false
  ) => {
    const isHighlighted = highlightedMessageId === msg.id;
    const displaySenderName = formatChatSenderDisplayName(
      msg.senderName,
      msg.senderId,
      currentUserId,
      currentActorLabel
    );
    const isOwn = displaySenderName === 'Me';
    const cleanRawSender = stripChatUserIdentifier(msg.senderName);
    const avatarInitials = (cleanRawSender || displaySenderName).slice(0, 2).toUpperCase();
    const isEditing = editingMessageId === msg.id;
    const senderPresence = getPresenceForUserId(msg.senderId);
    const presenceInfo = PRESENCE_META[senderPresence] || PRESENCE_META.available;
    const reminderIso = msg.remindersByUser?.[currentActorLabel];
    const activeReactionEntries = Object.entries(msg.reactions || {}).filter(
      ([, reactors]) => Array.isArray(reactors) && reactors.length > 0
    );
    const seenByReceivers = (Array.isArray(msg.seenBy) ? msg.seenBy : []).filter((viewerRaw) => {
      if (typeof viewerRaw !== 'string' || !viewerRaw.trim()) return false;
      const vNorm = viewerRaw.trim().toLowerCase();
      const actorNorm = (currentActorLabel || '').trim().toLowerCase();
      const senderNorm = (msg.senderName || '').trim().toLowerCase();
      if (vNorm === actorNorm || vNorm === senderNorm) return false;
      if (currentUserId && viewerRaw.toUpperCase().includes(`(${currentUserId.toUpperCase()})`)) {
        return false;
      }
      if (msg.senderId && viewerRaw.toUpperCase().includes(`(${msg.senderId.toUpperCase()})`)) {
        return false;
      }
      return true;
    });

    const openContextMenuAt = (clientX: number, clientY: number) => {
      const clampedX = Math.min(
        Math.max(12, clientX),
        typeof window !== 'undefined' ? Math.max(12, window.innerWidth - 220) : clientX
      );
      const clampedY = Math.min(
        Math.max(12, clientY),
        typeof window !== 'undefined' ? Math.max(12, window.innerHeight - 260) : clientY
      );
      setOpenSeenPopoverMessageId(null);
      setMessageContextMenu({
        message: msg,
        parentMessage: parentMsg,
        x: clampedX,
        y: clampedY,
      });
    };

    const priorityRingClass =
      msg.priority === 'announcement'
        ? 'ring-1 ring-[#0052CC]/40 border-[#0052CC]/60'
        : msg.priority === 'important'
        ? 'ring-1 ring-[#DE350B]/45 border-[#DE350B]/60'
        : msg.pinned
        ? 'ring-1 ring-[#FFAB00]/50 border-[#FFAB00]/70'
        : '';

    return (
      <div
        key={msg.id}
        data-testid={`chat-message-card-${msg.id}`}
        onClick={(e) => {
          // On touch/mobile viewports (< 768px), tapping the message toggles the 6x2 reaction & action bar
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            e.stopPropagation();
            setMobileActiveReactionMsgId((prev) => (prev === msg.id ? null : msg.id));
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          openContextMenuAt(e.clientX, e.clientY);
        }}
        title="Right-click message for actions (Reply, Convert to Task, Pin, Remind me, Delete)"
        className={`group relative flex items-start gap-1.5 sm:gap-2.5 w-fit max-w-[96%] sm:max-w-[74%] min-w-0 fs-anim-item ${
          isOwn ? 'ml-auto flex-row-reverse' : 'mr-auto flex-row'
        }`}
      >
        {/* Floating Hover Action Bar (Desktop 1-Row Pill on Hover; Mobile 6x2 Touch Grid on Tap) */}
        {activeChannel && (
          <div
            data-testid={`hover-reaction-bar-${msg.id}`}
            onClick={(e) => e.stopPropagation()}
            className={`absolute -top-16 md:-top-8 w-max ${
              isOwn ? 'right-0 md:right-9' : 'left-0 md:left-9'
            } ${
              mobileActiveReactionMsgId === msg.id
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-0 pointer-events-none'
            } group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-150 z-30 flex items-center gap-1 md:gap-0.5 p-1.5 md:px-2 md:py-1 rounded-2xl md:rounded-full shadow-lg border ${
              darkMode
                ? 'bg-[#1C2128] border-[#30363D] text-[#C9D1D9]'
                : 'bg-white border-[#E2E8F0] text-[#475569]'
            }`}
          >
            {/* 12 Emojis: 6x2 Grid on Mobile (< 768px), Single Row on Desktop (md:flex) */}
            <div className="grid grid-cols-6 gap-1 w-max shrink-0 md:flex md:items-center md:gap-0.5">
              {HOVER_CHAT_EMOJIS.map((item) => {
                const isChosenByMe = (msg.reactions?.[item.emoji] || []).includes(currentActorLabel);
                return (
                  <button
                    key={item.emoji}
                    type="button"
                    data-testid={`hover-emoji-${item.label.toLowerCase().replace(/\s+/g, '-')}-${msg.id}`}
                    title={`${item.emoji} ${item.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      const msgAuthor = stripChatUserIdentifier(msg.senderName || 'Crew Member');
                      onUpdateArchive(
                        (prev) =>
                          setOrReplaceTeamChatReaction(
                            prev,
                            activeChannel.id,
                            msg.id,
                            item.emoji,
                            currentActorLabel
                          ),
                        isChosenByMe
                          ? `Removed ${item.emoji} reaction on ${msgAuthor}'s message`
                          : `Reacted ${item.emoji} (${item.label}) to ${msgAuthor}'s message`
                      );
                      showNotification(
                        isChosenByMe
                          ? `Removed ${item.emoji} (${item.label}) reaction`
                          : `Reacted ${item.emoji} (${item.label}) to ${isOwn ? 'your' : `${msgAuthor}'s`} message`
                      );
                      setMobileActiveReactionMsgId(null);
                    }}
                    className={`w-6 h-6 flex items-center justify-center text-[13px] rounded-full transition-transform hover:scale-125 cursor-pointer ${
                      isChosenByMe
                        ? darkMode
                          ? 'bg-[#1E3A8A] ring-1 ring-[#3B82F6]'
                          : 'bg-[#EFF6FF] ring-1 ring-[#0052CC]'
                        : darkMode
                        ? 'hover:bg-[#30363D]'
                        : 'hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <span>{item.emoji}</span>
                  </button>
                );
              })}
            </div>

            <div className={`w-px h-6 md:h-4 mx-1 ${darkMode ? 'bg-[#30363D]' : 'bg-[#E2E8F0]'}`} />

            {/* Remind Me Quick Button */}
            <button
              type="button"
              data-testid={`hover-btn-remind-${msg.id}`}
              title={reminderIso ? 'Remove reminder' : 'Remind me about this message'}
              onClick={(e) => {
                e.stopPropagation();
                handleToggleReminder(msg.id);
                setMobileActiveReactionMsgId(null);
              }}
              className={`p-1 rounded-full transition-colors cursor-pointer ${
                reminderIso
                  ? darkMode
                    ? 'bg-[#2E1A47] text-[#D2A8FF]'
                    : 'bg-[#EAE6FF] text-[#403294]'
                  : darkMode
                  ? 'text-[#8B949E] hover:text-[#F0F6FC] hover:bg-[#30363D]'
                  : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
              }`}
            >
              <Bell size={13} className={reminderIso ? 'fill-current' : ''} />
            </button>

            {/* More Message Actions (...) */}
            <button
              type="button"
              data-testid={`btn-msg-context-menu-${msg.id}`}
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                setMobileActiveReactionMsgId(null);
                openContextMenuAt(rect.left, rect.bottom + 4);
              }}
              title="Message actions (Right-click or click for Reply in thread, Task, Pin, Delete)"
              className={`p-1 rounded-full transition-colors cursor-pointer ${
                darkMode
                  ? 'text-[#8B949E] hover:text-[#F0F6FC] hover:bg-[#30363D]'
                  : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
              }`}
            >
              <MoreHorizontal size={13} />
            </button>
          </div>
        )}

        {/* External Circular Avatar (hidden spacer when grouped consecutively) */}
        {isGrouped ? (
          <div className="shrink-0 w-7 sm:w-8" aria-hidden="true" />
        ) : (
          <div className="relative shrink-0 mt-5">
            <div
              className={`${
                isReply
                  ? 'w-6 h-6 text-[10px]'
                  : 'w-7 h-7 text-[10px] sm:w-8 sm:h-8 sm:text-[11px]'
              } rounded-full font-bold text-white flex items-center justify-center shadow-xs ${
                isOwn ? 'bg-[#0052CC]' : 'bg-[#0F766E]'
              }`}
            >
              {avatarInitials}
            </div>
            <span
              title={`Status: ${presenceInfo.label}`}
              className={`w-2.5 h-2.5 rounded-full ring-2 ${
                darkMode ? 'ring-[#0D1117]' : 'ring-[#F8FAFC]'
              } absolute -bottom-0.5 -right-0.5 ${presenceInfo.dotClass}`}
            />
          </div>
        )}

        {/* Bubble & Metadata Column */}
        <div
          className={`flex flex-col min-w-0 max-w-[calc(100%-2.25rem)] sm:max-w-full ${
            isOwn ? 'items-end' : 'items-start'
          }`}
        >
          {/* Compact Date/Time, Seen Eye (for sender when seen), & Status Metadata Line Above Bubble */}
          {!isGrouped && (
          <div
            className={`relative flex items-center gap-1.5 flex-wrap mb-1 px-1 ${
              isOwn ? 'justify-end' : 'justify-start'
            }`}
          >
            {!isOwn && (
              <span
                data-testid={`msg-sender-name-${msg.id}`}
                className={`text-[11px] font-bold ${
                  darkMode ? 'text-[#C9D1D9]' : 'text-[#334155]'
                }`}
              >
                {displaySenderName}
              </span>
            )}

            <span
              className={`text-[10px] ${
                darkMode ? 'text-[#8B949E]' : 'text-[#94A3B8]'
              }`}
            >
              {new Date(msg.createdAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>

            {/* Seen Eye Icon Outside Bubble on Date & Time Line (Only for Sender & Only if Seen) */}
            {activeChannel && isOwn && seenByReceivers.length > 0 && (
              <div className="relative inline-flex items-center">
                <button
                  type="button"
                  data-testid={`btn-seen-info-${msg.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMessageContextMenu(null);
                    setOpenSeenPopoverMessageId((prev) =>
                      prev === msg.id ? null : msg.id
                    );
                  }}
                  title="Seen by crew (Click to view seen date & time)"
                  className={`px-1 py-0.5 rounded flex items-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                    openSeenPopoverMessageId === msg.id
                      ? 'bg-[#0052CC] text-white'
                      : darkMode
                      ? 'text-[#58A6FF] hover:text-[#93C5FD]'
                      : 'text-[#0052CC] hover:text-[#1D4ED8]'
                  }`}
                >
                  <Eye size={11} strokeWidth={2.4} className="shrink-0" />
                  {seenByReceivers.length > 1 && (
                    <span>{seenByReceivers.length}</span>
                  )}
                </button>

                {openSeenPopoverMessageId === msg.id && (
                  <div
                    data-testid={`seen-popover-${msg.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute top-full right-0 mt-1.5 w-64 rounded-xl border shadow-xl p-2.5 z-40 text-left whitespace-normal ${
                      darkMode
                        ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                        : 'bg-white border-[#E2E8F0] text-[#0F172A]'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between pb-1.5 mb-1.5 border-b ${
                        darkMode ? 'border-[#30363D]' : 'border-[#E2E8F0]'
                      }`}
                    >
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0052CC] flex items-center gap-1">
                        <Eye size={12} strokeWidth={2.5} />
                        <span>Seen Date &amp; Time</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenSeenPopoverMessageId(null)}
                        className="text-[#64748B] hover:text-[#0F172A]"
                      >
                        <X size={12} />
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {seenByReceivers.map((viewerRaw) => {
                        const viewerLabel = stripChatUserIdentifier(viewerRaw);
                        const seenIso =
                          msg.seenByTimestamps?.[viewerRaw] ||
                          new Date(msg.createdAt).toISOString();
                        const formattedSeenDateTime = new Date(seenIso).toLocaleString(
                          [],
                          {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          }
                        );
                        return (
                          <div
                            key={viewerRaw}
                            className={`flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded-lg border ${
                              darkMode
                                ? 'bg-[#0D1117] border-[#30363D]'
                                : 'bg-[#F8FAFC] border-[#E2E8F0]'
                            }`}
                          >
                            <span className="font-bold truncate">{viewerLabel}</span>
                            <span
                              data-testid={`seen-timestamp-${msg.id}`}
                              className="text-[10px] font-semibold text-[#0052CC] shrink-0"
                            >
                              {formattedSeenDateTime}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {msg.edited && (
              <span
                className={`text-[10px] italic ${
                  darkMode ? 'text-[#8B949E]' : 'text-[#94A3B8]'
                }`}
              >
                (edited)
              </span>
            )}

            {!isReply && msg.priority === 'announcement' && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#0052CC] text-white text-[9px] font-bold uppercase tracking-wider inline-flex items-center gap-0.5">
                <Megaphone size={9} /> Broadcast
              </span>
            )}

            {!isReply && msg.priority === 'important' && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#FFEBE6] text-[#DE350B] border border-[#FFBDAD] text-[9px] font-bold uppercase tracking-wider inline-flex items-center gap-0.5">
                <AlertCircle size={9} /> Urgent
              </span>
            )}

            {msg.pinned && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#FFF0B3] text-[#B65C02] text-[9px] font-bold inline-flex items-center gap-0.5">
                <Pin size={9} /> Pinned
              </span>
            )}

            {reminderIso && (
              <span
                title={`Reminder set on ${new Date(reminderIso).toLocaleString()}`}
                className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold inline-flex items-center gap-0.5 ${
                  darkMode
                    ? 'bg-[#2E1A47] text-[#D2A8FF]'
                    : 'bg-[#EAE6FF] text-[#403294]'
                }`}
              >
                <Bell size={9} /> Reminder
              </span>
            )}

            {msg.approvalStamp && APPROVAL_STAMP_META[msg.approvalStamp] && (
              <span
                className={`px-1.5 py-0.2 rounded-full border text-[9px] font-bold ${
                  APPROVAL_STAMP_META[msg.approvalStamp].bg
                } ${APPROVAL_STAMP_META[msg.approvalStamp].text} ${
                  APPROVAL_STAMP_META[msg.approvalStamp].border
                }`}
              >
                {APPROVAL_STAMP_META[msg.approvalStamp].label}
              </span>
            )}

            {msg.convertedTaskId && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#E3FCEF] text-[#006644] text-[9px] font-bold inline-flex items-center gap-0.5">
                <CheckSquare size={9} /> Task #{msg.convertedTaskId}
              </span>
            )}
          </div>
          )}

          {/* Refined Studio Chat Bubble (Modern Teams & iMessage Style) */}
          <div
            className={`relative px-3.5 py-2.5 sm:px-4 sm:py-2.5 border transition-all max-w-full min-w-0 ${
              isOwn
                ? `rounded-2xl rounded-tr-xs ${
                    darkMode
                      ? 'bg-gradient-to-br from-[#1E3A8A]/60 to-[#172554]/80 border-[#3B82F6]/45 text-[#F8FAFC] shadow-xs'
                      : 'bg-gradient-to-br from-[#EBF5FF] to-[#E0EEFF] border-[#BFDBFE] text-[#0F172A] shadow-2xs'
                  }`
                : `rounded-2xl rounded-tl-xs ${
                    darkMode
                      ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC] shadow-xs'
                      : 'bg-white border-[#E2E8F0] text-[#0F172A] shadow-2xs'
                  }`
            } ${priorityRingClass} ${
              isHighlighted
                ? 'ring-2 ring-[#0052CC] shadow-lg shadow-[#0052CC]/25 animate-pulse'
                : ''
            }`}
          >
            {/* Forwarded Context Banner */}
            {msg.forwardedFrom && (
              <div
                data-testid={`forwarded-badge-${msg.id}`}
                className={`mb-1.5 flex items-center gap-1 text-[10px] font-bold italic ${
                  darkMode ? 'text-[#58A6FF]' : 'text-[#0052CC]'
                }`}
              >
                <Forward size={10} className="shrink-0" />
                <span className="truncate">
                  Forwarded from {msg.forwardedFrom.senderName} · {msg.forwardedFrom.channelName}
                </span>
              </div>
            )}
            {/* Reply Context Header if standalone */}
            {msg.replyToMessageId && !parentMsg && (
              <div
                className={`mb-1.5 pl-2.5 py-1 border-l-2 border-[#0052CC] rounded-r text-[11px] flex items-center gap-1.5 ${
                  darkMode
                    ? 'bg-[#0D1117]/60 text-[#8B949E]'
                    : 'bg-white/70 text-[#64748B]'
                }`}
              >
                <Reply size={10} className="text-[#0052CC] shrink-0" />
                <span
                  className={`font-semibold ${
                    darkMode ? 'text-[#C9D1D9]' : 'text-[#334155]'
                  }`}
                >
                  Replying to{' '}
                  {formatChatSenderDisplayName(
                    msg.replyToSenderName || 'message',
                    undefined,
                    currentUserId,
                    currentActorLabel
                  )}
                  :
                </span>
                <span className="truncate italic max-w-[260px]">{msg.replyToPreview}</span>
              </div>
            )}

            {/* Inline Edit Mode vs Bubble Content */}
            {isEditing ? (
              <div
                className={`space-y-2 p-2.5 rounded-xl border min-w-[260px] ${
                  darkMode
                    ? 'bg-[#0D1117] border-[#30363D]'
                    : 'bg-white border-[#CBD5E1]'
                }`}
              >
                <textarea
                  rows={2}
                  value={editingMessageText}
                  onChange={(e) => setEditingMessageText(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[12px] focus:outline-none ${
                    darkMode
                      ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                      : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
                  }`}
                />
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-1.5">
                    <select
                      value={editingMessagePriority}
                      onChange={(e) =>
                        setEditingMessagePriority(e.target.value as ChatMessagePriority)
                      }
                      className={`px-2 py-1 rounded border text-[11px] font-semibold ${
                        darkMode
                          ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                          : 'bg-white border-[#CBD5E1] text-[#0F172A]'
                      }`}
                    >
                      <option value="standard">Standard Post</option>
                      <option value="important">Important (!)</option>
                      <option value="announcement">Announcement Banner</option>
                    </select>
                    <select
                      value={editingMessageStamp}
                      onChange={(e) =>
                        setEditingMessageStamp(
                          e.target.value as ChatMessageApprovalStamp | ''
                        )
                      }
                      className={`px-2 py-1 rounded border text-[11px] font-semibold ${
                        darkMode
                          ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                          : 'bg-white border-[#CBD5E1] text-[#0F172A]'
                      }`}
                    >
                      <option value="">No Approval Stamp</option>
                      <option value="approved">✅ Approved</option>
                      <option value="ready_for_shoot">🎬 Ready for Shoot</option>
                      <option value="in_review">🔍 In Review</option>
                      <option value="revision_needed">⚠️ Revision Needed</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingMessageId(null)}
                      className={`px-2 py-1 rounded border text-[11px] font-semibold ${
                        darkMode
                          ? 'border-[#30363D] bg-[#21262D] text-[#C9D1D9]'
                          : 'border-[#CBD5E1] bg-white text-[#475569]'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveEditedMessage(msg.id)}
                      className="px-2.5 py-1 rounded bg-[#0052CC] text-white text-[11px] font-bold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {msg.subject && (
                  <div
                    className={`mb-0.5 text-[13.5px] font-bold tracking-tight ${
                      darkMode ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                    }`}
                  >
                    {msg.subject}
                  </div>
                )}

                {msg.text && (
                  <div
                    data-testid={`chat-message-formatted-text-${msg.id}`}
                    className={`text-[13.5px] whitespace-pre-wrap break-words leading-relaxed max-w-[64ch] space-y-1 ${
                      darkMode ? 'text-[#F0F6FC]' : 'text-[#0F172A]'
                    }`}
                  >
                    {(() => {
                      const renderInlineTokens = (tokens: InlineChatToken[]) =>
                        tokens.map((tok, tIdx) => {
                          if (tok.type === 'bold') {
                            return (
                              <strong key={tIdx} className="font-bold">
                                {tok.text}
                              </strong>
                            );
                          }
                          if (tok.type === 'italic') {
                            return (
                              <em key={tIdx} className="italic">
                                {tok.text}
                              </em>
                            );
                          }
                          if (tok.type === 'strike') {
                            return (
                              <del key={tIdx} className="line-through opacity-80">
                                {tok.text}
                              </del>
                            );
                          }
                          if (tok.type === 'code') {
                            return (
                              <code
                                key={tIdx}
                                className={`px-1.5 py-0.5 rounded font-mono text-[12px] ${
                                  darkMode
                                    ? 'bg-[#0D1117] text-[#79C0FF] border border-[#30363D]'
                                    : 'bg-black/5 text-[#0052CC] border border-black/10'
                                }`}
                              >
                                {tok.text}
                              </code>
                            );
                          }
                          if (tok.type === 'link') {
                            return (
                              <a
                                key={tIdx}
                                href={tok.url}
                                target="_blank"
                                rel="noreferrer"
                                className="underline text-[#0052CC] hover:text-[#0747A6] break-all"
                              >
                                {tok.text}
                              </a>
                            );
                          }
                          if (tok.type === 'mention') {
                            return (
                              <span
                                key={tIdx}
                                className={`font-bold px-1 rounded ${
                                  darkMode
                                    ? 'bg-[#1E3A8A]/60 text-[#93C5FD]'
                                    : 'bg-[#DEEBFF] text-[#0052CC]'
                                }`}
                              >
                                {tok.text}
                              </span>
                            );
                          }
                          return <React.Fragment key={tIdx}>{tok.text}</React.Fragment>;
                        });

                      const blocks = parseChatMessageContent(msg.text);
                      return blocks.map((blk, bIdx) => {
                        if (blk.type === 'codeblock') {
                          return (
                            <pre
                              key={bIdx}
                              className={`p-2.5 rounded-lg font-mono text-[12px] overflow-x-auto ${
                                darkMode
                                  ? 'bg-[#0D1117] text-[#E6EDF3] border border-[#30363D]'
                                  : 'bg-[#0F172A] text-[#F8FAFC]'
                              }`}
                            >
                              <code>{blk.code}</code>
                            </pre>
                          );
                        }
                        if (blk.type === 'quote') {
                          return (
                            <blockquote
                              key={bIdx}
                              className={`pl-2.5 border-l-3 italic ${
                                darkMode
                                  ? 'border-[#58A6FF] text-[#8B949E]'
                                  : 'border-[#0052CC] text-[#475569]'
                              }`}
                            >
                              {renderInlineTokens(blk.tokens)}
                            </blockquote>
                          );
                        }
                        if (blk.type === 'bullet') {
                          return (
                            <div key={bIdx} className="flex items-start gap-1.5 pl-1">
                              <span className="text-[#0052CC] font-bold select-none">•</span>
                              <span className="flex-1">{renderInlineTokens(blk.tokens)}</span>
                            </div>
                          );
                        }
                        if (blk.type === 'numbered') {
                          return (
                            <div key={bIdx} className="flex items-start gap-1.5 pl-1">
                              <span className="text-[#0052CC] font-bold select-none">
                                {blk.number}.
                              </span>
                              <span className="flex-1">{renderInlineTokens(blk.tokens)}</span>
                            </div>
                          );
                        }
                        return (
                          <div key={bIdx} className="min-h-[1.1em]">
                            {renderInlineTokens(blk.tokens)}
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}

                {/* Attached Images inside Chat Message Bubble */}
                {(() => {
                  const messageImages =
                    msg.images && msg.images.length > 0
                      ? msg.images
                      : msg.imageUrl
                      ? [msg.imageUrl]
                      : [];
                  if (messageImages.length === 0) return null;
                  return (
                    <div
                      data-testid={`chat-message-images-${msg.id}`}
                      className={`mt-2 grid gap-2 ${
                        messageImages.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {messageImages.map((imgSrc, imgIdx) => {
                        const imgKey = `${msg.id}-img-${imgIdx}`;
                        const isUnsupportedOrBroken =
                          isUnrenderableHeicMediaUrl(imgSrc) || Boolean(failedImageKeys[imgKey]);
                        if (isUnsupportedOrBroken) {
                          return (
                            <a
                              key={imgKey}
                              href={imgSrc}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={`chat-attachment-${imgIdx + 1}`}
                              onClick={(e) => e.stopPropagation()}
                              data-testid={`chat-message-image-fallback-${imgIdx}`}
                              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-[12px] font-semibold transition-colors max-w-[320px] ${
                                darkMode
                                  ? 'bg-[#161B22] border-[#30363D] text-[#C9D1D9] hover:border-[#58A6FF]'
                                  : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D] hover:border-[#0052CC]'
                              }`}
                            >
                              <Paperclip size={14} className="shrink-0 text-[#0052CC]" />
                              <span className="truncate">
                                {isUnrenderableHeicMediaUrl(imgSrc)
                                  ? 'HEIC Photo · Download / Open'
                                  : `Attachment ${imgIdx + 1} · Download`}
                              </span>
                            </a>
                          );
                        }
                        return (
                          <button
                            key={imgKey}
                            type="button"
                            data-testid={`chat-message-image-${imgIdx}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openImageInLightbox(imgSrc);
                            }}
                            title="Click to view full image"
                            className="group/img relative rounded-xl overflow-hidden border border-black/10 bg-black/5 max-w-[320px] max-h-[240px] cursor-pointer block text-left"
                          >
                            <img
                              src={imgSrc}
                              alt={`Chat attachment ${imgIdx + 1}`}
                              onError={() =>
                                setFailedImageKeys((prev) =>
                                  prev[imgKey] ? prev : { ...prev, [imgKey]: true }
                                )
                              }
                              className="w-full h-full max-h-[240px] object-cover transition-transform duration-200 group-hover/img:scale-[1.02]"
                            />
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Interactive Crew Poll Card */}
                {msg.poll && activeChannel && (
                  <ChatPollCard
                    poll={msg.poll}
                    messageId={msg.id}
                    currentVoterLabel={currentActorLabel}
                    isOwnBubble={isOwn}
                    darkMode={darkMode}
                    onVote={(optionId) => {
                      onUpdateArchive(
                        (prev) =>
                          voteTeamChatPoll(
                            prev,
                            activeChannel.id,
                            msg.id,
                            optionId,
                            currentActorLabel
                          ),
                        `Voted on crew poll in ${formatChatChannelDisplayName(activeChannel)}`
                      );
                    }}
                  />
                )}

                {/* Walkie-Talkie Voice Note Player */}
                {msg.voiceNote && (
                  <ChatVoiceNotePlayer voiceNote={msg.voiceNote} darkMode={darkMode} />
                )}
              </div>
            )}

            {/* Mentions Micro-Pills */}
            {msg.mentions && msg.mentions.length > 0 && (
              <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                {msg.mentions.map((men) => (
                  <span
                    key={men}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      darkMode
                        ? 'bg-[#1E3A8A]/70 text-[#93C5FD] border border-[#60A5FA]/30'
                        : 'bg-white/90 text-[#0052CC] border border-[#93C5FD]'
                    }`}
                  >
                    {men}
                  </span>
                ))}
              </div>
            )}

            {/* Embedded Production Reference Cards (@Scene, @Shot 1.1, @Screenplay, @Media, @Doc) */}
            {(() => {
              const mediaRefDeduplicatesAttachment = Boolean(
                msg.attachmentUrl &&
                  (Array.isArray(msg.referenceTags) ? msg.referenceTags : []).some((rt) => {
                    if (!rt || typeof rt !== 'object') return false;
                    if (rt.kind === 'media') return true;
                    const attLabel = (msg.attachmentLabel || '').trim().toLowerCase();
                    const rtLabel = typeof rt.label === 'string' ? rt.label.toLowerCase() : '';
                    if (attLabel && rtLabel.includes(attLabel)) return true;
                    return false;
                  })
              );

              return (
                <>
                  {msg.referenceTags && msg.referenceTags.length > 0 && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      {msg.referenceTags.map((refTag) => {
                        const kindMeta = REF_KIND_META[refTag.kind] || REF_KIND_META.shot;
                        const attachInlineExternalLink =
                          mediaRefDeduplicatesAttachment &&
                          refTag.kind === 'media' &&
                          Boolean(msg.attachmentUrl);
                        return (
                          <div
                            key={refTag.id}
                            data-testid={`chat-ref-card-${refTag.id}`}
                            className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border border-l-[3px] ${kindMeta.borderLeft} transition-colors ${
                              darkMode
                                ? 'bg-[#0D1117]/85 border-[#30363D] hover:bg-[#0D1117]'
                                : 'bg-white/95 border-[#CBD5E1] hover:bg-white'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.2 rounded ${kindMeta.badgeBg} text-white text-[9px] font-bold uppercase tracking-wider shrink-0`}
                                >
                                  #{kindMeta.shortLabel}
                                </span>
                                <span
                                  className={`text-[10px] font-semibold truncate ${
                                    darkMode ? 'text-[#8B949E]' : 'text-[#64748B]'
                                  }`}
                                >
                                  {refTag.projectName}
                                </span>
                              </div>
                              <div
                                title={refTag.label}
                                className={`text-[11.5px] font-bold truncate max-w-[320px] mt-0.5 ${
                                  darkMode ? 'text-[#F0F6FC]' : 'text-[#0F172A]'
                                }`}
                              >
                                {refTag.label}
                              </div>
                              {refTag.subtitle && (
                                <div
                                  className={`text-[10px] truncate max-w-[320px] ${
                                    darkMode ? 'text-[#8B949E]' : 'text-[#64748B]'
                                  }`}
                                >
                                  {refTag.subtitle}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {attachInlineExternalLink && msg.attachmentUrl && (
                                <a
                                  href={msg.attachmentUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={`Open ${msg.attachmentLabel || 'attached file'} in new tab`}
                                  aria-label={`Open ${msg.attachmentLabel || 'attached file'}`}
                                  data-testid={`btn-open-media-external-${refTag.id}`}
                                  className={`p-1.5 rounded-lg border transition-colors ${
                                    darkMode
                                      ? 'bg-[#161B22] border-[#30363D] text-[#8B949E] hover:text-[#58A6FF] hover:border-[#58A6FF]'
                                      : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#42526E] hover:text-[#0052CC] hover:border-[#0052CC]'
                                  }`}
                                >
                                  <ExternalLink size={12} />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onNavigateToReference(refTag)}
                                data-testid={`btn-jump-ref-${refTag.id}`}
                                className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-0.5 shrink-0 transition-colors cursor-pointer fs-btn-pop ${
                                  darkMode
                                    ? 'bg-[#161B22] border-[#30363D] text-[#58A6FF] hover:bg-[#0052CC] hover:text-white hover:border-[#0052CC]'
                                    : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0052CC] hover:bg-[#0052CC] hover:text-white hover:border-[#0052CC]'
                                }`}
                              >
                                <span>Jump</span>
                                <ChevronRight size={11} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* External Attachment / Drive Link (Suppressed when already integrated into a #MEDIA card) */}
                  {msg.attachmentUrl && !mediaRefDeduplicatesAttachment && (
                    <div className="mt-2">
                      <a
                        href={msg.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={msg.attachmentLabel || msg.attachmentUrl}
                        data-testid="chat-standalone-attachment-link"
                        className={`inline-flex items-center gap-1.5 max-w-full px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                          darkMode
                            ? 'border-[#30363D] bg-[#0D1117]/80 hover:bg-[#0D1117] text-[#58A6FF]'
                            : 'border-[#CBD5E1] bg-white/90 hover:bg-white text-[#0052CC]'
                        }`}
                      >
                        <Paperclip size={12} className="shrink-0" />
                        <span className="truncate max-w-[260px]">
                          {msg.attachmentLabel || msg.attachmentUrl}
                        </span>
                        <ExternalLink size={11} className="shrink-0" />
                      </a>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Compact Applied Reaction Pills Below Bubble (only shown when reactions exist) */}
          {activeChannel && activeReactionEntries.length > 0 && (
            <div
              className={`mt-1 flex items-center gap-1 flex-wrap px-1 ${
                isOwn ? 'justify-end' : 'justify-start'
              }`}
            >
              {activeReactionEntries.map(([emoji, reactors]) => {
                const hasReacted = reactors.includes(currentActorLabel);
                return (
                  <button
                    key={emoji}
                    type="button"
                    data-testid={`reaction-pill-${emoji}-${msg.id}`}
                    onClick={() => {
                      const emojiSpec = HOVER_CHAT_EMOJIS.find((e) => e.emoji === emoji);
                      const label = emojiSpec ? emojiSpec.label : 'Reaction';
                      const msgAuthor = stripChatUserIdentifier(msg.senderName || 'Crew Member');
                      onUpdateArchive(
                        (prev) =>
                          setOrReplaceTeamChatReaction(
                            prev,
                            activeChannel.id,
                            msg.id,
                            emoji,
                            currentActorLabel
                          ),
                        hasReacted
                          ? `Removed ${emoji} reaction`
                          : `Reacted ${emoji} (${label}) to ${msgAuthor}'s message`
                      );
                      showNotification(
                        hasReacted
                          ? `Removed ${emoji} (${label}) reaction`
                          : `Reacted ${emoji} (${label}) to ${isOwn ? 'your' : `${msgAuthor}'s`} message`
                      );
                    }}
                    title={`Reacted by: ${reactors
                      .map((r) => stripChatUserIdentifier(r))
                      .join(', ')}`}
                    className={`px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1 border shadow-2xs transition-colors cursor-pointer fs-btn-pop fs-anim-item ${
                      hasReacted
                        ? darkMode
                          ? 'bg-[#1E3A8A] border-[#3B82F6] text-[#93C5FD] font-bold'
                          : 'bg-[#EFF6FF] border-[#93C5FD] text-[#0052CC] font-bold'
                        : darkMode
                        ? 'bg-[#161B22] border-[#30363D] text-[#C9D1D9] hover:bg-[#21262D]'
                        : 'bg-white border-[#E2E8F0] text-[#334155] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span>{emoji}</span>
                    <span className="text-[10px] font-semibold">{reactors.length}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (chatAccess === 'hidden') {
    return (
      <div
        data-testid="team-chats-hidden-fallback"
        className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${
          darkMode ? 'bg-[#0D1117] text-[#C9D1D9]' : 'bg-[#F4F5F7] text-[#172B4D]'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-[#FFEBE6] text-[#DE350B] flex items-center justify-center mb-3">
          <Lock size={22} />
        </div>
        <h3 className="text-[15px] font-bold">Team Chats Restricted for Current Role</h3>
        <p className="text-[12px] text-[#6B778C] max-w-sm mt-1">
          Your current user permission preset has Team Chats set to Hidden. Ask the Master Producer to enable Chat Access for your account.
        </p>
        {onGoBack && (
          <button
            type="button"
            onClick={onGoBack}
            className="mt-4 px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-[12px] font-bold cursor-pointer"
          >
            Back to Workspace
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden fs-anim-view ${
        darkMode ? 'bg-[#0D1117] text-[#C9D1D9]' : 'bg-[#F4F5F7] text-[#172B4D]'
      }`}
      data-testid="team-chats-workspace"
    >
      {/* Top Microsoft Teams Workspace Header (Hidden on Mobile when inside a conversation to avoid triple-stacked headers!) */}
      <div
        data-testid="chat-workspace-top-header"
        className={`${
          mobileViewStage === 'conversation' ? 'hidden md:flex' : 'flex'
        } h-14 border-b px-3 sm:px-4 items-center justify-between gap-2 shrink-0 ${
          darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
          <button
            type="button"
            data-testid="btn-toggle-main-nav"
            onClick={onToggleLeftNav}
            title={isLeftNavOpen ? 'Close Navigation Sidebar (Ctrl+B)' : 'Open Navigation Sidebar (Ctrl+B)'}
            aria-label={isLeftNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
            className={`hidden md:flex w-8 h-8 rounded-lg border items-center justify-center transition-colors cursor-pointer shrink-0 fs-btn-pop ${
              isLeftNavOpen
                ? darkMode
                  ? 'bg-[#21262D] border-[#30363D] text-[#C9D1D9] hover:border-[#58A6FF] hover:text-[#58A6FF]'
                  : 'bg-white border-[#DFE1E6] text-[#42526E] hover:border-[#0052CC] hover:text-[#0052CC]'
                : darkMode
                ? 'bg-[#1E3A8A]/50 border-[#1F6FEB] text-[#58A6FF]'
                : 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
            }`}
          >
            {isLeftNavOpen ? (
              <PanelLeftClose size={16} />
            ) : (
              <PanelLeftOpen size={16} />
            )}
          </button>
          {onGoBack && (
            <button
              type="button"
              data-testid="global-btn-go-back"
              onClick={onGoBack}
              title={`${backTooltip || 'Go Back'} (Alt+←)`}
              aria-label={backTooltip || 'Go Back'}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 fs-btn-pop ${
                darkMode
                  ? 'border-[#30363D] bg-[#21262D] text-[#C9D1D9] hover:border-[#58A6FF] hover:text-[#58A6FF]'
                  : 'border-[#DFE1E6] bg-white text-[#42526E] hover:border-[#0052CC] hover:text-[#0052CC]'
              }`}
            >
              <ChevronLeft size={16} />
            </button>
          )}
          <button
            type="button"
            data-testid="btn-toggle-channels-panel"
            onClick={() => setIsChannelsPanelOpen((o) => !o)}
            title={isChannelsPanelOpen ? 'Collapse Channels Directory' : 'Expand Channels Directory'}
            aria-label={isChannelsPanelOpen ? 'Collapse Channels Directory' : 'Expand Channels Directory'}
            className={`hidden md:flex w-8 h-8 rounded-lg border items-center justify-center transition-colors cursor-pointer shrink-0 fs-btn-pop ${
              isChannelsPanelOpen
                ? darkMode
                  ? 'bg-[#21262D] border-[#30363D] text-[#C9D1D9] hover:border-[#58A6FF] hover:text-[#58A6FF]'
                  : 'bg-white border-[#DFE1E6] text-[#42526E] hover:border-[#0052CC] hover:text-[#0052CC]'
                : darkMode
                ? 'bg-[#1E3A8A]/50 border-[#1F6FEB] text-[#58A6FF]'
                : 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
            }`}
          >
            <Columns size={15} />
          </button>

          {/* Mobile-Only (< 768px) Presence Status Selector — sits cleanly beside Back button with zero overlap */}
          <div
            data-testid="chat-presence-selector-mobile"
            className={`md:hidden flex items-center gap-1.5 px-2 py-1 rounded-lg border shrink-0 ${
              darkMode ? 'border-[#30363D] bg-[#21262D]' : 'border-[#DFE1E6] bg-[#FAFBFC]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                PRESENCE_META[currentUserPresence].dotClass
              }`}
            />
            <select
              value={currentUserPresence}
              onChange={(e) => {
                const nextStatus = e.target.value as CrewPresenceStatus;
                onUpdateArchive((prev) =>
                  setUserChatPresenceStatus(prev, currentUserId, nextStatus)
                );
                showNotification(
                  `Presence status set to: ${PRESENCE_META[nextStatus].label}`
                );
              }}
              aria-label="Crew Presence Status"
              className={`text-[11px] font-semibold bg-transparent focus:outline-none cursor-pointer max-w-[82px] ${
                darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
              }`}
            >
              <option value="available" className={darkMode ? 'bg-[#21262D] text-[#F0F6FC]' : ''}>Available</option>
              <option value="on_set" className={darkMode ? 'bg-[#21262D] text-[#F0F6FC]' : ''}>On Set / Busy</option>
              <option value="in_review" className={darkMode ? 'bg-[#21262D] text-[#F0F6FC]' : ''}>In Review</option>
              <option value="offline" className={darkMode ? 'bg-[#21262D] text-[#F0F6FC]' : ''}>Appear Offline</option>
            </select>
          </div>

          {/* Desktop Studio Chat Search Trigger */}
          <button
            type="button"
            data-testid="btn-global-chat-search"
            onClick={() => setShowGlobalSearchModal(true)}
            title="Search across all Chats & Channels (Ctrl+Shift+F)"
            aria-label="Global Chat Search"
            className={`hidden md:flex px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold items-center gap-1.5 transition-colors cursor-pointer fs-btn-pop ${
              darkMode
                ? 'bg-[#21262D] border-[#30363D] text-[#8B949E] hover:border-[#58A6FF] hover:text-[#F0F6FC]'
                : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#5E6C84] hover:border-[#0052CC] hover:text-[#0052CC]'
            }`}
          >
            <Search size={13} />
            <span className="hidden sm:inline">Search chats…</span>
            <kbd
              className={`hidden xl:inline-block px-1.5 py-0.2 rounded text-[9.5px] font-mono border ${
                darkMode
                  ? 'bg-[#0D1117] border-[#30363D] text-[#8B949E]'
                  : 'bg-white border-[#DFE1E6] text-[#6B778C]'
              }`}
            >
              Ctrl+Shift+F
            </kbd>
          </button>
        </div>

        <div className="ml-auto flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
          {/* Desktop Microsoft Teams Live Presence Selector */}
          <div
            data-testid="chat-presence-selector"
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
              darkMode ? 'border-[#30363D] bg-[#21262D]' : 'border-[#DFE1E6] bg-[#FAFBFC]'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                PRESENCE_META[currentUserPresence].dotClass
              }`}
            />
            <select
              value={currentUserPresence}
              onChange={(e) => {
                const nextStatus = e.target.value as CrewPresenceStatus;
                onUpdateArchive((prev) =>
                  setUserChatPresenceStatus(prev, currentUserId, nextStatus)
                );
                showNotification(
                  `Presence status set to: ${PRESENCE_META[nextStatus].label}`
                );
              }}
              aria-label="Crew Presence Status"
              className={`text-[11px] font-semibold bg-transparent focus:outline-none cursor-pointer ${
                darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
              }`}
            >
              <option value="available" className={darkMode ? 'bg-[#21262D] text-[#F0F6FC]' : ''}>Available</option>
              <option value="on_set" className={darkMode ? 'bg-[#21262D] text-[#F0F6FC]' : ''}>On Set / Busy</option>
              <option value="in_review" className={darkMode ? 'bg-[#21262D] text-[#F0F6FC]' : ''}>In Review</option>
              <option value="offline" className={darkMode ? 'bg-[#21262D] text-[#F0F6FC]' : ''}>Appear Offline</option>
            </select>
          </div>

          {/* Mobile Search Icon Button */}
          <button
            type="button"
            data-testid="btn-global-chat-search-mobile"
            onClick={() => setShowGlobalSearchModal(true)}
            title="Search all chats"
            aria-label="Global Chat Search"
            className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 fs-btn-pop ${
              darkMode
                ? 'bg-[#21262D] border-[#30363D] text-[#8B949E] hover:border-[#58A6FF] hover:text-[#F0F6FC]'
                : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#5E6C84] hover:border-[#0052CC] hover:text-[#0052CC]'
            }`}
          >
            <Search size={14} />
          </button>

          {/* Desktop Compact Alerts Popover (Consolidates Chime Sound + Desktop Alerts) */}
          {(onToggleChatChime || onEnableDesktopAlerts) && (
            <div ref={desktopAlertsRef} className="hidden md:block relative">
              <button
                type="button"
                data-testid="btn-desktop-alerts-popover"
                onClick={() => setShowDesktopAlertsPopover((v) => !v)}
                aria-expanded={showDesktopAlertsPopover}
                aria-label="Chat Notification & Alert Settings"
                title="Notification sound & desktop alert settings"
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer fs-btn-pop ${
                  showDesktopAlertsPopover
                    ? darkMode
                      ? 'border-[#58A6FF] bg-[#1E3A8A]/40 text-[#58A6FF]'
                      : 'border-[#0052CC] bg-[#DEEBFF] text-[#0052CC]'
                    : darkMode
                    ? 'border-[#30363D] bg-[#21262D] text-[#C9D1D9] hover:border-[#58A6FF]'
                    : 'border-[#DFE1E6] bg-white text-[#172B4D] hover:bg-[#F4F5F7]'
                }`}
              >
                <span className="relative flex items-center">
                  <Bell
                    size={13}
                    className={
                      chatChimeEnabled
                        ? darkMode
                          ? 'text-[#58A6FF]'
                          : 'text-[#0052CC]'
                        : 'text-[#8B949E]'
                    }
                  />
                  <span
                    className={`absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ${
                      chatChimeEnabled ? 'bg-[#36B37E]' : 'bg-[#8B949E]'
                    }`}
                  />
                </span>
                <span>Alerts</span>
              </button>

              {showDesktopAlertsPopover && (
                <div
                  data-testid="desktop-alerts-popover"
                  className={`absolute right-0 top-full mt-1.5 w-64 rounded-xl border shadow-xl p-2 z-50 fs-anim-modal ${
                    darkMode
                      ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                      : 'bg-white border-[#DFE1E6] text-[#172B4D]'
                  }`}
                >
                  <div
                    className={`px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                      darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
                    }`}
                  >
                    Chat Notifications
                  </div>

                  {onToggleChatChime && (
                    <button
                      type="button"
                      data-testid="btn-toggle-chat-chime"
                      onClick={() => {
                        onToggleChatChime();
                      }}
                      className={`w-full mt-1 px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        darkMode ? 'hover:bg-[#21262D]' : 'hover:bg-[#F4F5F7]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {chatChimeEnabled ? (
                          <Volume2
                            size={14}
                            className={`${darkMode ? 'text-[#58A6FF]' : 'text-[#0052CC]'} shrink-0`}
                          />
                        ) : (
                          <VolumeX size={14} className="text-[#8B949E] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-bold leading-tight">
                            Chat Chime Sound
                          </div>
                          <div
                            className={`text-[10px] ${
                              darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
                            }`}
                          >
                            {chatChimeEnabled ? 'Audio chime active' : 'Audio chime muted'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase shrink-0 ${
                          chatChimeEnabled
                            ? 'bg-[#E3FCEF] text-[#006644]'
                            : darkMode
                            ? 'bg-[#21262D] text-[#8B949E]'
                            : 'bg-[#EBECF0] text-[#5E6C84]'
                        }`}
                      >
                        {chatChimeEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  )}

                  {onEnableDesktopAlerts && (
                    <button
                      type="button"
                      data-testid="btn-enable-desktop-alerts"
                      onClick={() => {
                        onEnableDesktopAlerts();
                        setShowDesktopAlertsPopover(false);
                      }}
                      className={`w-full mt-1 px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        darkMode ? 'hover:bg-[#21262D]' : 'hover:bg-[#F4F5F7]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Bell size={14} className="text-[#FF8B00] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-bold leading-tight">
                            Desktop &amp; OS Alerts
                          </div>
                          <div
                            className={`text-[10px] ${
                              darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
                            }`}
                          >
                            Browser push notifications
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={13} className="text-[#8B949E] shrink-0" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mobile-Only + DM button (Desktop already has + New DM right inside the left DM sidebar) */}
          <button
            type="button"
            onClick={() => {
              setCreateChannelType('dm');
              setDmModalTab('active');
              setDmTargetUserId(
                resolveDefaultDmTargetUserId(currentUserId, teamUsers, permissionPresets)
              );
              setShowCreateChannelModal(true);
            }}
            data-testid="btn-new-dm"
            className={`md:hidden px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer fs-btn-pop ${
              darkMode
                ? 'border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-[#C9D1D9]'
                : 'border-[#DFE1E6] bg-white hover:bg-[#F4F5F7] text-[#172B4D]'
            }`}
          >
            <UserIcon size={13} className="text-[#00875A] shrink-0" />
            <span>+ DM</span>
          </button>

          {isMasterAdmin && (
            <button
              type="button"
              onClick={() => {
                setCreateChannelType('custom');
                setShowCreateChannelModal(true);
              }}
              data-testid="btn-new-chat-group"
              className="hidden md:flex px-2.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[12px] font-semibold items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer fs-plus-pop"
            >
              <Plus size={14} className="shrink-0" />
              <span>New Team Group / Channel</span>
            </button>
          )}

          {/* Mobile-Only (< 768px) Three-Dot Menu for Chime, Alerts, & New Group/Channel */}
          <div className="md:hidden shrink-0">
            <MobileThreeDotMenu
              testId="btn-chats-header-mobile-more"
              title="Team Chats Options"
              subtitle="Notifications, alerts & new channels"
              ariaLabel="Team Chats Options"
              size="sm"
              triggerClassName={`w-8 h-8 border ${
                darkMode
                  ? 'border-[#30363D] bg-[#21262D] text-[#C9D1D9]'
                  : 'border-[#DFE1E6] bg-white text-[#42526E]'
              }`}
              items={[
                {
                  id: 'new-group',
                  label: 'New Team Group / Channel',
                  sublabel: 'Create a project or department channel',
                  icon: <Plus size={15} className="text-[#0052CC]" />,
                  tone: 'primary',
                  hidden: !isMasterAdmin,
                  onClick: () => {
                    setCreateChannelType('custom');
                    setShowCreateChannelModal(true);
                  },
                },
                {
                  id: 'new-dm',
                  label: 'New Direct Message',
                  sublabel: 'Start a 1-on-1 crew conversation',
                  icon: <UserIcon size={15} className="text-[#00875A]" />,
                  onClick: () => {
                    setCreateChannelType('dm');
                    setDmModalTab('active');
                    setDmTargetUserId(
                      resolveDefaultDmTargetUserId(currentUserId, teamUsers, permissionPresets)
                    );
                    setShowCreateChannelModal(true);
                  },
                },
                {
                  id: 'toggle-chime',
                  label: chatChimeEnabled ? 'Teams Chime: ON' : 'Teams Chime: MUTED',
                  sublabel: chatChimeEnabled
                    ? 'Tap to mute incoming chat sounds'
                    : 'Tap to enable incoming chat sounds',
                  icon: chatChimeEnabled ? (
                    <Volume2 size={15} className="text-[#0052CC]" />
                  ) : (
                    <VolumeX size={15} />
                  ),
                  active: chatChimeEnabled,
                  hidden: !onToggleChatChime,
                  separatorBefore: true,
                  onClick: () => onToggleChatChime?.(),
                },
                {
                  id: 'desktop-alerts',
                  label: 'Enable Desktop & OS Alerts',
                  sublabel: 'Get browser notifications for new messages',
                  icon: <Bell size={15} className="text-[#FF8B00]" />,
                  hidden: !onEnableDesktopAlerts,
                  onClick: () => onEnableDesktopAlerts?.(),
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Main 3-Column Microsoft Teams Body (Desktop Side-by-Side; Mobile Master-Detail Drill-Down) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Channels & Teams Directory */}
        <div
          data-testid="chat-channels-directory-panel"
          className={`${
            mobileViewStage === 'list' ? 'flex w-full fs-anim-view' : 'hidden'
          } ${
            isChannelsPanelOpen ? 'md:flex md:w-76' : 'md:hidden'
          } ${
            darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
          } border-r flex-col shrink-0 transition-all`}
        >
          {/* Microsoft Teams Top Mode Switcher (Chats / Teams / Activity / Pinned) */}
          <div
            className={`p-2.5 border-b grid grid-cols-4 gap-1 ${
              darkMode
                ? 'border-[#30363D] bg-[#161B22]'
                : 'border-[#DFE1E6] bg-[#FAFBFC]'
            }`}
          >
            {(
              [
                {
                  id: 'chat',
                  label: 'Chats',
                  icon: MessageSquare,
                  badge: visibleChannels.filter((c) => c.type === 'dm').length,
                },
                {
                  id: 'teams',
                  label: 'Teams',
                  icon: Users,
                  badge: visibleChannels.filter((c) => c.type !== 'dm').length,
                },
                {
                  id: 'activity',
                  label: 'Activity',
                  icon: Bell,
                  badge: activityFeedItems.length,
                },
                {
                  id: 'pinned',
                  label: 'Pinned',
                  icon: Pin,
                  badge: allPinnedChannelsTotalCount + pinnedMessagesInChannel.length,
                },
              ] as const
            ).map((mode) => {
              const IconComp = mode.icon;
              const isActive = railMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  data-testid={`rail-tab-${mode.id}`}
                  onClick={() => setRailMode(mode.id)}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer fs-btn-pop ${
                    isActive
                      ? 'bg-[#0052CC] text-white shadow-2xs'
                      : darkMode
                      ? 'text-[#8B949E] hover:bg-[#21262D] hover:text-[#F0F6FC]'
                      : 'text-[#42526E] hover:bg-[#EBECF0]'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <IconComp size={13} />
                    {mode.badge > 0 && (
                      <span
                        className={`px-1 rounded-full text-[9px] ${
                          isActive
                            ? 'bg-white/25 text-white'
                            : darkMode
                            ? 'bg-[#30363D] text-[#C9D1D9]'
                            : 'bg-[#DFE1E6] text-[#172B4D]'
                        }`}
                      >
                        {mode.badge}
                      </span>
                    )}
                  </div>
                  <span className="mt-0.5">{mode.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search & Category Filter */}
          <div
            className={`p-3 border-b space-y-2 ${
              darkMode ? 'border-[#30363D]' : 'border-[#DFE1E6]'
            }`}
          >
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B778C]"
              />
              <input
                type="text"
                value={channelSearch}
                onChange={(e) => setChannelSearch(e.target.value)}
                placeholder="Filter teams, channels, or DMs..."
                className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-[12px] focus:outline-none ${
                  darkMode
                    ? 'bg-[#0D1117] border border-[#30363D] text-[#F0F6FC] placeholder-[#8B949E] focus:border-[#58A6FF]'
                    : 'bg-[#F4F5F7] border border-[#DFE1E6] text-[#172B4D] focus:border-[#0052CC] focus:bg-white'
                }`}
              />
            </div>

            {railMode === 'teams' && (
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'project', label: 'Projects' },
                    { id: 'department', label: 'Depts' },
                    { id: 'custom', label: 'Groups' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors ${
                      categoryFilter === tab.id
                        ? 'bg-[#0052CC] text-white'
                        : darkMode
                        ? 'bg-[#21262D] text-[#8B949E] hover:bg-[#30363D] hover:text-[#F0F6FC]'
                        : 'bg-[#F4F5F7] text-[#5E6C84] hover:bg-[#EBECF0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Scrollable Left Rail Content */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
            {railMode === 'activity' ? (
              <div className="space-y-2">
                <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#6B778C]">
                  Recent @Mentions, Replies &amp; Alerts ({activityFeedItems.length})
                </div>
                {activityFeedItems.length === 0 ? (
                  <div className="p-4 text-center text-[11px] text-[#6B778C]">
                    No @mentions or alerts yet.
                  </div>
                ) : (
                  activityFeedItems.map((item) => (
                    <button
                      key={`act-${item.message.id}`}
                      type="button"
                      onClick={() => {
                        jumpToChannelAndMessage(item.channel.id, item.message.id);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all space-y-1 fs-anim-item fs-card-hover cursor-pointer ${
                        darkMode
                          ? 'border-[#30363D] bg-[#0D1117] hover:bg-[#1E3A8A]/25 hover:border-[#58A6FF]'
                          : 'border-[#DFE1E6] bg-[#FAFBFC] hover:bg-[#DEEBFF]/50 hover:border-[#0052CC]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span
                          className={`font-bold ${
                            darkMode ? 'text-[#58A6FF]' : 'text-[#0052CC]'
                          }`}
                        >
                          {item.reason}
                        </span>
                        <span className={darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'}>
                          {formatChatChannelDisplayName(
                            item.channel,
                            currentUserId,
                            currentActorLabel,
                            teamUsers
                          )}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] font-bold truncate ${
                          darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                        }`}
                      >
                        {stripChatUserIdentifier(item.message.senderName)}
                      </div>
                      <div
                        className={`text-[11px] line-clamp-2 ${
                          darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
                        }`}
                      >
                        {item.message.subject ? `${item.message.subject}: ` : ''}
                        {item.message.text}
                      </div>
                    </button>
                  ))
                )}
              </div>
            ) : railMode === 'pinned' ? (
              <div className="space-y-3">
                <div>
                  <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6B778C]">
                    Pinned Chats &amp; Channels ({allPinnedChannels.length})
                  </div>
                  {allPinnedChannels.length === 0 ? (
                    <div className="px-2 py-2 text-[11px] text-[#6B778C] italic">
                      Hover any chat or channel and click the Pin icon to pin it here.
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {allPinnedChannels.map(renderChannelItem)}
                    </div>
                  )}
                </div>
              </div>
            ) : railMode === 'chat' ? (
              /* ── CHATS TAB: DIRECT MESSAGES ONLY (NO UNINITIATED USER LIST) ── */
              <div className="space-y-3">
                {pinnedChannels.length > 0 && (
                  <div>
                    <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#FF8B00] flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Pin size={10} /> Pinned DMs
                      </span>
                      <span>{pinnedChannels.length}</span>
                    </div>
                    <div className="space-y-0.5">
                      {pinnedChannels.map(renderChannelItem)}
                    </div>
                  </div>
                )}

                <div>
                  <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6B778C] flex items-center justify-between">
                    <span>Direct Messages (1-on-1)</span>
                    {allowChatDms && chatAccess !== 'read_only' && (
                      <button
                        type="button"
                        data-testid="btn-sidebar-new-dm"
                        onClick={() => {
                          setCreateChannelType('dm');
                          setDmModalTab('active');
                          setDmTargetUserId(
                            resolveDefaultDmTargetUserId(
                              currentUserId,
                              teamUsers,
                              permissionPresets
                            )
                          );
                          setShowCreateChannelModal(true);
                        }}
                        className="text-[#0052CC] hover:underline text-[10px] font-bold cursor-pointer"
                      >
                        + New DM
                      </button>
                    )}
                  </div>

                  {groupedChannels.dms.length === 0 ? (
                    <div
                      data-testid="sidebar-no-dms-initiated"
                      className={`p-4 rounded-xl border border-dashed text-center space-y-2 ${
                        darkMode
                          ? 'border-[#30363D] bg-[#0D1117]/60 text-[#8B949E]'
                          : 'border-[#DFE1E6] bg-[#FAFBFC] text-[#5E6C84]'
                      }`}
                    >
                      <p className="text-[11px] leading-relaxed">
                        {allowChatDms && chatAccess !== 'read_only' ? (
                          <>
                            No direct messages initiated yet. Click{' '}
                            <strong className="text-[#0052CC]">+ New DM</strong> to select a user and start a conversation.
                          </>
                        ) : (
                          'Direct messaging is read-only or disabled for your current chat role.'
                        )}
                      </p>
                      {allowChatDms && chatAccess !== 'read_only' && (
                        <button
                          type="button"
                          onClick={() => {
                            setCreateChannelType('dm');
                            setDmModalTab('active');
                            setDmTargetUserId(
                              resolveDefaultDmTargetUserId(
                                currentUserId,
                                teamUsers,
                                permissionPresets
                              )
                            );
                            setShowCreateChannelModal(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Plus size={12} />
                          <span>+ New DM</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {groupedChannels.dms.map(renderChannelItem)}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* ── TEAMS TAB: TEAM GROUP CHATS & CHANNELS (WITH ADMIN / CHANNEL MANAGER CONTROLS) ── */
              <>
                {canManageChannels && (
                  <div className="pb-1">
                    <button
                      type="button"
                      data-testid="btn-sidebar-new-team-group"
                      onClick={() => {
                        setCreateChannelType('custom');
                        setShowCreateChannelModal(true);
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#DEEBFF]/70 hover:bg-[#DEEBFF] border border-[#B3D4FF] text-[#0052CC] text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer fs-btn-pop"
                    >
                      <Plus size={13} />
                      <span>+ New Team Group Chat / Channel</span>
                    </button>
                  </div>
                )}

                {/* Pinned Channels at Top */}
                {pinnedChannels.length > 0 && (
                  <div>
                    <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#FF8B00] flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Pin size={10} /> Pinned Channels
                      </span>
                      <span>{pinnedChannels.length}</span>
                    </div>
                    <div className="space-y-0.5">
                      {pinnedChannels.map(renderChannelItem)}
                    </div>
                  </div>
                )}

                {groupedChannels.announcements.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleSectionCollapse('announcements')}
                      className="w-full px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6B778C] flex items-center justify-between hover:text-[#172B4D]"
                    >
                      <span className="flex items-center gap-1">
                        {collapsedSections.announcements ? (
                          <ChevronRight size={11} />
                        ) : (
                          <ChevronDown size={11} />
                        )}
                        <span>Studio Broadcasts</span>
                      </span>
                      <span>{groupedChannels.announcements.length}</span>
                    </button>
                    {!collapsedSections.announcements && (
                      <div className="space-y-0.5">
                        {groupedChannels.announcements.map(renderChannelItem)}
                      </div>
                    )}
                  </div>
                )}

                {groupedChannels.projects.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleSectionCollapse('projects')}
                      className="w-full px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6B778C] flex items-center justify-between hover:text-[#172B4D]"
                    >
                      <span className="flex items-center gap-1">
                        {collapsedSections.projects ? (
                          <ChevronRight size={11} />
                        ) : (
                          <ChevronDown size={11} />
                        )}
                        <span>Production Teams (Projects)</span>
                      </span>
                      <span>{groupedChannels.projects.length}</span>
                    </button>
                    {!collapsedSections.projects && (
                      <div className="space-y-0.5">
                        {groupedChannels.projects.map(renderChannelItem)}
                      </div>
                    )}
                  </div>
                )}

                {groupedChannels.departments.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleSectionCollapse('departments')}
                      className="w-full px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6B778C] flex items-center justify-between hover:text-[#172B4D]"
                    >
                      <span className="flex items-center gap-1">
                        {collapsedSections.departments ? (
                          <ChevronRight size={11} />
                        ) : (
                          <ChevronDown size={11} />
                        )}
                        <span>Department Units</span>
                      </span>
                      <span>{groupedChannels.departments.length}</span>
                    </button>
                    {!collapsedSections.departments && (
                      <div className="space-y-0.5">
                        {groupedChannels.departments.map(renderChannelItem)}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <div className="w-full px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6B778C] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => toggleSectionCollapse('custom')}
                      className="flex items-center gap-1 hover:text-[#172B4D]"
                    >
                      {collapsedSections.custom ? (
                        <ChevronRight size={11} />
                      ) : (
                        <ChevronDown size={11} />
                      )}
                      <span>Team Group Chats ({groupedChannels.custom.length})</span>
                    </button>
                    {isMasterAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setCreateChannelType('custom');
                          setShowCreateChannelModal(true);
                        }}
                        className="text-[#0052CC] hover:underline text-[10px] font-bold cursor-pointer"
                      >
                        + New Group
                      </button>
                    )}
                  </div>
                  {!collapsedSections.custom && (
                    <div className="space-y-0.5">
                      {groupedChannels.custom.length === 0 ? (
                        <div className="px-2 py-1.5 text-[11px] text-[#6B778C] italic">
                          No custom team groups created yet.
                        </div>
                      ) : (
                        groupedChannels.custom.map(renderChannelItem)
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center Active Channel View (Microsoft Teams Header + Tabs + Stream) */}
        {activeChannel ? (
          <div
            data-testid="chat-active-conversation-panel"
            className={`${
              mobileViewStage === 'conversation' ? 'flex w-full fs-anim-view' : 'hidden'
            } md:flex flex-1 flex-col min-w-0 ${
              darkMode ? 'bg-[#0D1117]' : 'bg-white'
            }`}
          >
            {/* Active Channel Top Header (Single 52px Row on Mobile + Collapsible Search Strip + ⋮ Sheet; Full Teams Header + Tabs on Desktop) */}
            <div
              className={`px-3 sm:px-4 pt-2 md:pt-2.5 border-b shrink-0 ${
                darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-[#FAFBFC] border-[#DFE1E6]'
              }`}
            >
              <div
                data-testid="chat-channel-header-row"
                className="flex items-center justify-between gap-2 pb-2 min-h-[44px]"
              >
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  {/* Mobile-Only (< 768px) Back to Channels List Button */}
                  <button
                    type="button"
                    data-testid="btn-mobile-back-to-list"
                    onClick={() => {
                      setMobileViewStage('list');
                      setShowChannelDetailsDrawer(false);
                      setShowMobileMoreSheet(false);
                      setShowMobileSearchStrip(false);
                    }}
                    title="Back to Chats & Channels"
                    aria-label="Back to Chats & Channels"
                    className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors fs-btn-pop ${
                      darkMode
                        ? 'bg-[#21262D] border-[#30363D] text-[#F0F6FC] hover:border-[#58A6FF]'
                        : 'bg-white border-[#DFE1E6] text-[#172B4D] hover:border-[#0052CC]'
                    }`}
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <span
                    className={`w-8 h-8 ${
                      activeChannel.type === 'dm' ? 'rounded-full' : 'rounded-lg'
                    } flex items-center justify-center text-white shrink-0 shadow-xs`}
                    style={{ backgroundColor: activeChannel.color || '#0052CC' }}
                  >
                    {activeChannel.type === 'announcement' ? (
                      <Megaphone size={15} />
                    ) : activeChannel.type === 'dm' ? (
                      <UserIcon size={15} />
                    ) : activeChannel.type === 'project' ? (
                      <Film size={15} />
                    ) : (
                      <Hash size={15} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <h2
                        className={`text-[13px] sm:text-[14px] font-bold truncate ${
                          darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                        }`}
                        data-testid="active-chat-channel-title"
                      >
                        {formatChatChannelDisplayName(
                          activeChannel,
                          currentUserId,
                          currentActorLabel,
                          teamUsers
                        )}
                      </h2>
                      {activeDmInactiveReason && (
                        <span
                          data-testid="active-dm-inactive-badge"
                          className="px-1.5 py-0.5 rounded bg-[#FFEBE6] text-[#DE350B] text-[9.5px] font-bold shrink-0"
                        >
                          {activeDmInactiveReason === 'expired'
                            ? 'Expired · Read-Only History'
                            : 'Disabled · Read-Only History'}
                        </span>
                      )}
                      {isChannelMutedForUser(activeChannel, currentUserId) && (
                        <span
                          data-testid="active-channel-muted-badge"
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold flex items-center gap-1 shrink-0 ${
                            darkMode
                              ? 'bg-[#21262D] text-[#8B949E]'
                              : 'bg-[#EBECF0] text-[#5E6C84]'
                          }`}
                        >
                          <BellOff size={10} /> Muted
                        </span>
                      )}
                      {activeChannel.isAnnouncementOnly && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#FFEBE6] text-[#DE350B] text-[10px] font-bold shrink-0">
                          Master Broadcast Only
                        </span>
                      )}
                      {activeChannel.frozen && (
                        <span className="px-1.5 py-0.5 rounded bg-[#FFEBE6] text-[#DE350B] text-[10px] font-bold flex items-center gap-1 shrink-0">
                          <Lock size={10} /> Frozen
                        </span>
                      )}
                      {activeChannel.allowGuestRead && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#E3FCEF] text-[#006644] text-[10px] font-bold shrink-0">
                          Guest Read Allowed
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] truncate ${
                        darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                      }`}
                    >
                      {activeChannelTab !== 'posts'
                        ? `Viewing: ${
                            activeChannelTab === 'files'
                              ? 'Files & Links'
                              : activeChannelTab === 'tasks'
                              ? 'Channel Tasks'
                              : 'Pinned Messages'
                          }`
                        : activeChannel.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  {/* Desktop Search inside channel */}
                  <div className="relative w-44 hidden lg:block">
                    <Search
                      size={12}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B778C]"
                    />
                    <input
                      type="text"
                      data-testid="input-channel-search"
                      value={messageSearch}
                      onChange={(e) => setMessageSearch(e.target.value)}
                      placeholder="Search in channel..."
                      className={`w-full pl-7 pr-6 py-1 rounded-md text-[11px] focus:outline-none ${
                        darkMode
                          ? 'bg-[#0D1117] border border-[#30363D] text-[#F0F6FC] placeholder-[#8B949E] focus:border-[#58A6FF]'
                          : 'bg-white border border-[#DFE1E6] text-[#172B4D] focus:border-[#0052CC]'
                      }`}
                    />
                    {messageSearch && (
                      <button
                        type="button"
                        onClick={() => setMessageSearch('')}
                        aria-label="Clear channel search"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#6B778C] hover:text-[#DE350B] cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>

                  {/* Mobile / Tablet Collapsible Search Button */}
                  <button
                    type="button"
                    data-testid="btn-mobile-chat-search-toggle"
                    onClick={() => setShowMobileSearchStrip((v) => !v)}
                    title="Search inside this chat"
                    aria-label="Search inside this chat"
                    className={`lg:hidden w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                      showMobileSearchStrip || messageSearch
                        ? 'bg-[#0052CC] border-[#0052CC] text-white'
                        : darkMode
                        ? 'bg-[#21262D] border-[#30363D] text-[#C9D1D9]'
                        : 'bg-white border-[#DFE1E6] text-[#42526E]'
                    }`}
                  >
                    <Search size={14} />
                  </button>

                  {/* Per-Channel Mute Toggle (Desktop) */}
                  <button
                    type="button"
                    data-testid="btn-toggle-channel-mute"
                    onClick={() => {
                      const currentlyMuted = isChannelMutedForUser(
                        activeChannel,
                        currentUserId
                      );
                      onUpdateArchive((prev) =>
                        toggleMuteTeamChatChannel(prev, activeChannel.id, currentUserId)
                      );
                      showNotification(
                        currentlyMuted
                          ? `Unmuted notifications for ${formatChatChannelDisplayName(
                              activeChannel,
                              currentUserId,
                              currentActorLabel,
                              teamUsers
                            )}`
                          : `Muted notifications for ${formatChatChannelDisplayName(
                              activeChannel,
                              currentUserId,
                              currentActorLabel,
                              teamUsers
                            )}`
                      );
                    }}
                    title={
                      isChannelMutedForUser(activeChannel, currentUserId)
                        ? 'Unmute this chat'
                        : 'Mute notifications for this chat'
                    }
                    aria-label="Toggle channel mute"
                    className={`hidden md:flex p-1.5 rounded-md border transition-colors cursor-pointer ${
                      isChannelMutedForUser(activeChannel, currentUserId)
                        ? darkMode
                          ? 'bg-[#30363D] border-[#484F58] text-[#F85149]'
                          : 'bg-[#FFEBE6] border-[#FFBDAD] text-[#DE350B]'
                        : darkMode
                        ? 'bg-[#21262D] border-[#30363D] text-[#8B949E] hover:bg-[#30363D]'
                        : 'bg-white border-[#DFE1E6] text-[#42526E] hover:bg-[#F4F5F7]'
                    }`}
                  >
                    {isChannelMutedForUser(activeChannel, currentUserId) ? (
                      <BellOff size={14} />
                    ) : (
                      <Bell size={14} />
                    )}
                  </button>

                  {isMasterAdmin && activeChannel.type !== 'dm' && (
                    <button
                      type="button"
                      data-testid="btn-header-edit-channel"
                      onClick={() => handleOpenEditChannelModal(activeChannel)}
                      title="Edit Group / Channel Name & Manage Users"
                      className={`hidden md:flex px-2 py-1 rounded-md border text-[11px] font-bold items-center gap-1 transition-colors cursor-pointer ${
                        darkMode
                          ? 'bg-[#21262D] border-[#30363D] text-[#58A6FF] hover:bg-[#30363D]'
                          : 'bg-white border-[#DFE1E6] text-[#0052CC] hover:bg-[#DEEBFF]/60'
                      }`}
                    >
                      <Edit3 size={12} />
                      <span className="hidden sm:inline">Edit Group</span>
                    </button>
                  )}

                  {isMasterAdmin && (
                    <button
                      type="button"
                      data-testid="btn-header-delete-channel"
                      onClick={() => setChannelPendingDelete(activeChannel)}
                      title="Delete Group / Channel"
                      className={`hidden md:flex px-2 py-1 rounded-md border text-[11px] font-bold items-center gap-1 transition-colors cursor-pointer ${
                        darkMode
                          ? 'bg-[#21262D] border-[#30363D] text-[#F85149] hover:bg-[#30363D]'
                          : 'bg-[#FFEBE6]/70 border-[#FFBDAD] text-[#DE350B] hover:bg-[#FFEBE6]'
                      }`}
                    >
                      <Trash2 size={12} />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowChannelDetailsDrawer((v) => !v)}
                    className={`hidden md:flex p-1.5 rounded-md border transition-colors cursor-pointer ${
                      showChannelDetailsDrawer
                        ? darkMode
                          ? 'bg-[#1E3A8A]/50 border-[#1F6FEB] text-[#58A6FF]'
                          : 'bg-[#DEEBFF] border-[#0052CC] text-[#0052CC]'
                        : darkMode
                        ? 'bg-[#21262D] border-[#30363D] text-[#8B949E] hover:bg-[#30363D]'
                        : 'bg-white border-[#DFE1E6] text-[#42526E] hover:bg-[#F4F5F7]'
                    }`}
                    title="Channel Details & Members"
                    aria-label="Channel Details and Members"
                  >
                    <Info size={14} />
                  </button>

                  {/* Mobile-Only (< 768px) ⋮ More Menu Button (opens slide-up bottom sheet) */}
                  <button
                    type="button"
                    data-testid="chat-mobile-more-btn"
                    onClick={() => setShowMobileMoreSheet(true)}
                    title="Channel Views & Actions"
                    aria-label="More channel options"
                    className={`md:hidden relative w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                      darkMode
                        ? 'bg-[#21262D] border-[#30363D] text-[#F0F6FC]'
                        : 'bg-white border-[#DFE1E6] text-[#172B4D]'
                    }`}
                  >
                    <MoreVertical size={15} />
                    {(activeChannelTab !== 'posts' ||
                      channelFilterChip !== 'all' ||
                      isChannelMutedForUser(activeChannel, currentUserId)) && (
                      <span className="w-2 h-2 rounded-full bg-[#0052CC] absolute top-1 right-1" />
                    )}
                  </button>
                </div>
              </div>

              {/* Mobile / Tablet Collapsible In-Channel Search Strip */}
              {showMobileSearchStrip && (
                <div
                  data-testid="chat-mobile-search-strip"
                  className="lg:hidden pb-2 flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B778C]"
                    />
                    <input
                      type="text"
                      value={messageSearch}
                      onChange={(e) => setMessageSearch(e.target.value)}
                      placeholder="Search messages in this chat..."
                      className={`w-full pl-8 pr-8 py-1.5 rounded-lg text-[12px] focus:outline-none ${
                        darkMode
                          ? 'bg-[#0D1117] border border-[#30363D] text-[#F0F6FC] placeholder-[#8B949E] focus:border-[#58A6FF]'
                          : 'bg-white border border-[#DFE1E6] text-[#172B4D] focus:border-[#0052CC]'
                      }`}
                      autoFocus
                    />
                    {messageSearch && (
                      <button
                        type="button"
                        onClick={() => setMessageSearch('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B778C] hover:text-[#DE350B] cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileSearchStrip(false);
                      setShowGlobalSearchModal(true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0052CC] text-white text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    All Chats
                  </button>
                </div>
              )}

              {/* Desktop Horizontal Channel Tab Bar (Hidden on Mobile — moved to ⋮ bottom sheet for max chat space!) */}
              <div
                className={`hidden md:flex items-center gap-4 sm:gap-5 border-t pt-1 overflow-x-auto whitespace-nowrap ${
                  darkMode ? 'border-[#30363D]' : 'border-[#DFE1E6]/60'
                }`}
              >
                {(
                  [
                    {
                      id: 'posts',
                      label: 'Posts',
                      count: (archive.messagesByChannel?.[activeChannel.id] || []).length,
                    },
                    {
                      id: 'files',
                      label: 'Files & Production Links',
                      count: channelSharedFilesAndRefs.length,
                    },
                    {
                      id: 'tasks',
                      label: 'Channel Tasks',
                      count: channelLinkedTasks.length,
                    },
                    {
                      id: 'pinned',
                      label: 'Pinned',
                      count: pinnedMessagesInChannel.length,
                    },
                  ] as const
                ).map((tab) => {
                  const isTabActive = activeChannelTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveChannelTab(tab.id)}
                      data-testid={`channel-tab-${tab.id}`}
                      className={`pb-2 pt-1 text-[12px] font-bold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer fs-btn-pop ${
                        isTabActive
                          ? 'border-[#0052CC] text-[#0052CC]'
                          : darkMode
                          ? 'border-transparent text-[#8B949E] hover:text-[#F0F6FC]'
                          : 'border-transparent text-[#5E6C84] hover:text-[#172B4D]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                          isTabActive
                            ? 'bg-[#DEEBFF] text-[#0052CC]'
                            : darkMode
                            ? 'bg-[#21262D] text-[#8B949E]'
                            : 'bg-[#EBECF0] text-[#42526E]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Channel Filter Chips Bar + One-Click Clear Filters (Posts & Pinned views) */}
            {(activeChannelTab === 'posts' || activeChannelTab === 'pinned') && (
              <div
                data-testid="chat-filter-chips-bar"
                className={`px-3 sm:px-4 py-1.5 border-b flex items-center justify-between gap-2 shrink-0 ${
                  darkMode
                    ? 'bg-[#0D1117] border-[#30363D]'
                    : 'bg-white border-[#DFE1E6]'
                }`}
              >
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'media', label: 'Media' },
                      { id: 'mentions', label: '@Mentions' },
                      { id: 'approvals', label: 'Approvals' },
                      { id: 'refs', label: '@Shots & Refs' },
                      { id: 'polls', label: 'Polls' },
                      { id: 'pinned', label: 'Pinned' },
                    ] as const
                  ).map((chip) => {
                    const active = channelFilterChip === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        data-testid={`chat-filter-chip-${chip.id}`}
                        onClick={() => setChannelFilterChip(chip.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0052CC] text-white shadow-2xs'
                            : darkMode
                            ? 'bg-[#21262D] text-[#8B949E] hover:text-[#F0F6FC] hover:bg-[#30363D]'
                            : 'bg-[#F4F5F7] text-[#42526E] hover:bg-[#EBECF0]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>

                {(channelFilterChip !== 'all' || messageSearch.trim() !== '') && (
                  <button
                    type="button"
                    data-testid="btn-clear-chat-filters"
                    onClick={() => {
                      setChannelFilterChip('all');
                      setMessageSearch('');
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                      darkMode
                        ? 'bg-[#30363D] text-[#58A6FF] hover:bg-[#484F58]'
                        : 'bg-[#DEEBFF] text-[#0052CC] hover:bg-[#B3D4FF]'
                    }`}
                  >
                    <RotateCcw size={10} />
                    <span>Clear Filters</span>
                  </button>
                )}
              </div>
            )}

            {/* Pinned Notice Banner if Pinned Messages Exist (Full Dark Mode Support) */}
            {pinnedMessagesInChannel.length > 0 && activeChannelTab === 'posts' && (
              <div
                className={`px-3 sm:px-4 py-1.5 border-b flex items-center justify-between text-[11px] shrink-0 ${
                  darkMode
                    ? 'bg-[#2B210B] border-[#5C4611] text-[#F5D06B]'
                    : 'bg-[#FFFAE6] border-[#FFE380] text-[#172B4D]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Pin size={12} className="text-[#FF8B00] shrink-0" />
                  <span className="font-bold shrink-0">Pinned Notice:</span>
                  <span className="truncate">
                    {pinnedMessagesInChannel[pinnedMessagesInChannel.length - 1].subject
                      ? `${pinnedMessagesInChannel[pinnedMessagesInChannel.length - 1].subject} — `
                      : ''}
                    {pinnedMessagesInChannel[pinnedMessagesInChannel.length - 1].text}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveChannelTab('pinned')}
                  className={`font-semibold hover:underline shrink-0 ml-2 cursor-pointer ${
                    darkMode ? 'text-[#58A6FF]' : 'text-[#0052CC]'
                  }`}
                >
                  View all ({pinnedMessagesInChannel.length})
                </button>
              </div>
            )}

            {/* Tab 2: Files & Production Links View (Full Dark Mode Support) */}
            {activeChannelTab === 'files' ? (
              <div
                className={`flex-1 overflow-y-auto p-4 ${
                  darkMode ? 'bg-[#0D1117]' : 'bg-[#F8F9FA]'
                }`}
              >
                <div className="max-w-4xl mx-auto space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3
                        className={`text-[14px] font-bold ${
                          darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                        }`}
                      >
                        Shared Files, Drive Links &amp; Production References
                      </h3>
                      <p
                        className={`text-[11px] ${
                          darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                        }`}
                      >
                        All Google Drive attachments and @Scene / @Shot / @Screenplay / @Doc items shared in{' '}
                        {formatChatChannelDisplayName(
                          activeChannel,
                          currentUserId,
                          currentActorLabel,
                          teamUsers
                        )}
                      </p>
                    </div>
                  </div>

                  {channelSharedFilesAndRefs.length === 0 ? (
                    <div
                      className={`p-8 rounded-2xl border text-center ${
                        darkMode
                          ? 'bg-[#161B22] border-[#30363D]'
                          : 'bg-white border-[#DFE1E6]'
                      }`}
                    >
                      <FolderOpen size={28} className="mx-auto text-[#6B778C] mb-2" />
                      <div
                        className={`text-[13px] font-bold ${
                          darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                        }`}
                      >
                        No shared files or production links in this channel yet
                      </div>
                      <p
                        className={`text-[11px] mt-1 ${
                          darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                        }`}
                      >
                        Use &ldquo;Tag @Scene / @Shot (1.1)&rdquo; or &ldquo;Attach Drive Link&rdquo; in the composer to share items here.
                      </p>
                    </div>
                  ) : (
                    <div
                      className={`rounded-xl border overflow-x-auto ${
                        darkMode
                          ? 'bg-[#161B22] border-[#30363D]'
                          : 'bg-white border-[#DFE1E6]'
                      }`}
                    >
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr
                            className={`border-b text-[10px] font-bold uppercase ${
                              darkMode
                                ? 'bg-[#21262D] border-[#30363D] text-[#8B949E]'
                                : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#5E6C84]'
                            }`}
                          >
                            <th className="py-2.5 px-3">Type</th>
                            <th className="py-2.5 px-3">Item / File Name</th>
                            <th className="py-2.5 px-3">Shared By</th>
                            <th className="py-2.5 px-3">Date</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody
                          className={`divide-y text-[12px] ${
                            darkMode ? 'divide-[#30363D]' : 'divide-[#DFE1E6]'
                          }`}
                        >
                          {channelSharedFilesAndRefs.map((item) => (
                            <tr
                              key={item.id}
                              className={
                                darkMode ? 'hover:bg-[#21262D]/60' : 'hover:bg-[#FAFBFC]'
                              }
                            >
                              <td className="py-2.5 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    darkMode
                                      ? 'bg-[#1E3A8A]/50 text-[#58A6FF]'
                                      : 'bg-[#DEEBFF] text-[#0052CC]'
                                  }`}
                                >
                                  {item.kind === 'drive_link' ? 'Drive Link' : `@${item.kind}`}
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                <div
                                  className={`font-bold ${
                                    darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                                  }`}
                                >
                                  {item.title}
                                </div>
                                <div
                                  className={`text-[10px] truncate max-w-xs ${
                                    darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
                                  }`}
                                >
                                  {item.subtitle}
                                </div>
                              </td>
                              <td
                                className={`py-2.5 px-3 font-medium ${
                                  darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
                                }`}
                              >
                                {item.sharedBy}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-[11px] ${
                                  darkMode ? 'text-[#8B949E]' : 'text-[#6B778C]'
                                }`}
                              >
                                {new Date(item.sharedAt).toLocaleDateString()}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                {item.url ? (
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0052CC] text-white text-[11px] font-semibold"
                                  >
                                    <span>Open</span>
                                    <ExternalLink size={11} />
                                  </a>
                                ) : item.refTag ? (
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToReference(item.refTag!)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#DEEBFF] text-[#0052CC] hover:bg-[#0052CC] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                  >
                                    <span>Jump to Item</span>
                                    <ChevronRight size={12} />
                                  </button>
                                ) : null}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : activeChannelTab === 'tasks' ? (
              /* Tab 3: Channel Tasks View (Full Dark Mode Support) */
              <div
                className={`flex-1 overflow-y-auto p-4 ${
                  darkMode ? 'bg-[#0D1117]' : 'bg-[#F8F9FA]'
                }`}
              >
                <div className="max-w-4xl mx-auto space-y-3">
                  <div>
                    <h3
                      className={`text-[14px] font-bold ${
                        darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                      }`}
                    >
                      Channel Production Tasks ({channelLinkedTasks.length})
                    </h3>
                    <p
                      className={`text-[11px] ${
                        darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                      }`}
                    >
                      Studio tasks converted from messages in this channel or assigned to its linked project
                    </p>
                  </div>

                  {channelLinkedTasks.length === 0 ? (
                    <div
                      className={`p-8 rounded-2xl border text-center ${
                        darkMode
                          ? 'bg-[#161B22] border-[#30363D]'
                          : 'bg-white border-[#DFE1E6]'
                      }`}
                    >
                      <CheckSquare size={28} className="mx-auto text-[#6B778C] mb-2" />
                      <div
                        className={`text-[13px] font-bold ${
                          darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                        }`}
                      >
                        No tasks linked to this channel yet
                      </div>
                      <p
                        className={`text-[11px] mt-1 ${
                          darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                        }`}
                      >
                        Click &ldquo;Convert to Task&rdquo; on any message in the Posts tab to create a tracked production task.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2">
                      {channelLinkedTasks.map((t) => (
                        <div
                          key={t.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 fs-anim-item fs-card-hover ${
                            darkMode
                              ? 'bg-[#161B22] border-[#30363D]'
                              : 'bg-white border-[#DFE1E6]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] text-[10px] font-mono font-bold">
                                {t.key}
                              </span>
                              <span
                                className={`text-[13px] font-bold truncate ${
                                  darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                                }`}
                              >
                                {t.title}
                              </span>
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 ${
                                darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                              }`}
                            >
                              Assignee: <strong>{t.assignee}</strong> · Module: {t.module} · Due:{' '}
                              {t.dueDate}
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                              t.status === 'done'
                                ? 'bg-[#E3FCEF] text-[#006644]'
                                : t.status === 'inprogress'
                                ? 'bg-[#DEEBFF] text-[#0052CC]'
                                : 'bg-[#EBECF0] text-[#42526E]'
                            }`}
                          >
                            {t.status === 'done'
                              ? 'Completed'
                              : t.status === 'inprogress'
                              ? 'In Progress'
                              : 'To Do'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Tab 1 & Tab 4: Refined Studio Chat Bubble Stream (Date Dividers, Grouping, Unread Line, Drag-and-Drop, Jump to Latest) */
              <div
                className="relative flex-1 flex flex-col min-h-0"
                onDragOver={(e) => {
                  if (!canPost) return;
                  if (Array.from(e.dataTransfer?.types || []).includes('Files')) {
                    e.preventDefault();
                    setIsDraggingFiles(true);
                  }
                }}
                onDragLeave={(e) => {
                  if (e.currentTarget === e.target) setIsDraggingFiles(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(false);
                  if (!canPost) return;
                  const droppedFiles = Array.from(e.dataTransfer?.files || []);
                  if (droppedFiles.length > 0) {
                    attachImageFilesToComposer(droppedFiles, 'system');
                  }
                }}
              >
                {isDraggingFiles && (
                  <div
                    data-testid="chat-drag-drop-overlay"
                    className="absolute inset-3 z-30 rounded-2xl border-2 border-dashed border-[#0052CC] bg-[#0052CC]/10 backdrop-blur-[2px] flex flex-col items-center justify-center pointer-events-none"
                  >
                    <ImageIcon size={32} className="text-[#0052CC] mb-2" />
                    <div className="text-[14px] font-extrabold text-[#0052CC]">
                      Drop images here to attach to chat
                    </div>
                  </div>
                )}

                <div
                  ref={messagesContainerRef}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    const nearBottom = isChatScrolledNearBottom(
                      el.scrollTop,
                      el.clientHeight,
                      el.scrollHeight,
                      160
                    );
                    setShowJumpToLatest(!nearBottom && el.scrollHeight > el.clientHeight + 200);
                  }}
                  className={`flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 sm:px-5 sm:py-5 flex flex-col ${
                    darkMode ? 'bg-[#0D1117]' : 'bg-[#F8FAFC]'
                  }`}
                  data-testid="chat-messages-list"
                >
                  {threadedPosts.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12">
                      <div className="w-12 h-12 rounded-2xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center mb-3">
                        <MessageSquare size={24} />
                      </div>
                      <h3
                        className={`text-[14px] font-bold mb-1 ${
                          darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                        }`}
                      >
                        {channelFilterChip !== 'all' || messageSearch.trim()
                          ? 'No messages match your active filters'
                          : `Start a new message in ${formatChatChannelDisplayName(
                              activeChannel,
                              currentUserId,
                              currentActorLabel,
                              teamUsers
                            )}`}
                      </h3>
                      <p
                        className={`text-[12px] max-w-md ${
                          darkMode ? 'text-[#8B949E]' : 'text-[#5E6C84]'
                        }`}
                      >
                        {channelFilterChip !== 'all' || messageSearch.trim()
                          ? 'Try clearing your search or filter chip to view the full conversation.'
                          : 'Tag @Scene or @Shot (1.1), create a crew poll (/poll), send a voice note, or drag & drop reference frames.'}
                      </p>
                      {(channelFilterChip !== 'all' || messageSearch.trim()) && (
                        <button
                          type="button"
                          onClick={() => {
                            setChannelFilterChip('all');
                            setMessageSearch('');
                          }}
                          className="mt-3 px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-[11.5px] font-bold cursor-pointer"
                        >
                          Clear Filters
                        </button>
                      )}
                    </div>
                  ) : (
                    threadedPosts.map(({ rootMessage, replies }, idx) => {
                      const prevRoot = idx > 0 ? threadedPosts[idx - 1].rootMessage : null;
                      const prevDayKey = prevRoot ? getChatDayKey(prevRoot.createdAt) : null;
                      const currDayKey = getChatDayKey(rootMessage.createdAt);
                      const showDateDivider = prevDayKey !== currDayKey;
                      const unreadAnchorId = unreadAnchorByChannel[activeChannel.id];
                      const showUnreadDivider =
                        Boolean(unreadAnchorId) && unreadAnchorId === rootMessage.id;

                      const isGrouped =
                        !showDateDivider &&
                        !showUnreadDivider &&
                        idx > 0 &&
                        (threadedPosts[idx - 1].replies?.length || 0) === 0 &&
                        shouldGroupConsecutiveChatMessages(prevRoot, rootMessage);

                      const isThreadCollapsed = Boolean(collapsedThreadIds[rootMessage.id]);
                      const isOwnRoot =
                        formatChatSenderDisplayName(
                          rootMessage.senderName,
                          rootMessage.senderId,
                          currentUserId,
                          currentActorLabel
                        ) === 'Me';

                      return (
                        <React.Fragment key={rootMessage.id}>
                          {/* Date Separator Pill */}
                          {showDateDivider && (
                            <div
                              data-testid={`chat-date-divider-${currDayKey}`}
                              className="flex items-center justify-center my-3 select-none"
                            >
                              <div
                                className={`h-px flex-1 ${
                                  darkMode ? 'bg-[#30363D]' : 'bg-[#DFE1E6]'
                                }`}
                              />
                              <span
                                className={`mx-3 px-3 py-0.5 rounded-full text-[10.5px] font-bold border ${
                                  darkMode
                                    ? 'bg-[#161B22] border-[#30363D] text-[#8B949E]'
                                    : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
                                }`}
                              >
                                {getChatDateSeparatorLabel(rootMessage.createdAt)}
                              </span>
                              <div
                                className={`h-px flex-1 ${
                                  darkMode ? 'bg-[#30363D]' : 'bg-[#DFE1E6]'
                                }`}
                              />
                            </div>
                          )}

                          {/* Unread "New Messages" Divider */}
                          {showUnreadDivider && (
                            <div
                              data-testid="chat-unread-divider"
                              className="flex items-center justify-center my-2.5 select-none"
                            >
                              <div className="h-px flex-1 bg-[#DE350B]/50" />
                              <span className="mx-3 px-2.5 py-0.5 rounded-full bg-[#DE350B] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                                New Messages
                              </span>
                              <div className="h-px flex-1 bg-[#DE350B]/50" />
                            </div>
                          )}

                          <div
                            data-testid={`chat-thread-card-${rootMessage.id}`}
                            className={`w-full flex flex-col ${
                              isOwnRoot ? 'items-end' : 'items-start'
                            } ${isGrouped ? 'mt-1' : idx === 0 ? '' : 'mt-3.5'} ${
                              rootMessage.createdAt > mountedAtRef.current
                                ? 'fs-msg-in'
                                : ''
                            }`}
                          >
                            {renderMessageContent(rootMessage, false, undefined, isGrouped)}

                            {/* Thread Replies */}
                            {replies.length > 0 && (
                              <div
                                className={`mt-2 flex flex-col space-y-2 w-full ${
                                  isOwnRoot ? 'items-end pr-10' : 'items-start pl-10'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedThreadIds((prev) => ({
                                      ...prev,
                                      [rootMessage.id]: !prev[rootMessage.id],
                                    }))
                                  }
                                  className={`text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                                    darkMode
                                      ? 'text-[#58A6FF] hover:underline'
                                      : 'text-[#0052CC] hover:underline'
                                  }`}
                                >
                                  <Reply size={12} />
                                  <span>
                                    {replies.length}{' '}
                                    {replies.length === 1 ? 'reply' : 'replies'}
                                  </span>
                                  {isThreadCollapsed ? (
                                    <ChevronRight size={11} />
                                  ) : (
                                    <ChevronDown size={11} />
                                  )}
                                </button>
                                {!isThreadCollapsed && (
                                  <div className="space-y-2 flex flex-col w-full">
                                    {replies.map((rep) =>
                                      renderMessageContent(rep, true, rootMessage)
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </React.Fragment>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Floating "Jump to Latest" Pill Button when scrolled up */}
                {showJumpToLatest && (
                  <button
                    type="button"
                    data-testid="btn-jump-to-latest"
                    onClick={() => {
                      scrollToBottom(true);
                      setShowJumpToLatest(false);
                    }}
                    className="absolute bottom-3 right-4 z-20 px-3 py-1.5 rounded-full bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold shadow-lg flex items-center gap-1.5 transition-all cursor-pointer fs-btn-pop"
                  >
                    <ArrowDown size={13} />
                    <span>Jump to Latest</span>
                  </button>
                )}
              </div>
            )}

            {/* Bottom Microsoft Teams Post Compose Card ("Start a new post") */}
            <div
              className={`border-t px-3 sm:px-4 py-2.5 sm:py-3 ${
                darkMode ? 'border-[#30363D] bg-[#161B22]' : 'border-[#DFE1E6] bg-[#F4F5F7]'
              }`}
            >
              {/* Phase 3: Inline Walkie-Talkie Voice Note Recorder Bar */}
              {showVoiceRecorder && canPost && (
                <ChatVoiceNoteRecorder
                  darkMode={darkMode}
                  onCancel={() => setShowVoiceRecorder(false)}
                  onSendVoiceNote={handleSendVoiceNoteMessage}
                  showNotification={showNotification}
                />
              )}

              {/* Phase 3: Quick Slash Command Suggestion Bar when typing "/" */}
              {canPost && composerText.trimStart().startsWith('/') && (
                <div
                  data-testid="chat-slash-commands-bar"
                  className={`mb-2 px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 overflow-x-auto text-[11px] ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9]'
                      : 'bg-white border-[#B3D4FF] text-[#172B4D]'
                  }`}
                >
                  <span className="font-bold text-[#0052CC] shrink-0">Commands:</span>
                  {(
                    [
                      { cmd: '/poll', desc: 'Create crew poll' },
                      { cmd: '/urgent', desc: 'Important alert' },
                      { cmd: '/announce', desc: 'Announcement' },
                      { cmd: '/shot', desc: 'Tag @Shot' },
                      { cmd: '/scene', desc: 'Tag @Scene' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.cmd}
                      type="button"
                      onClick={() => {
                        if (item.cmd === '/poll') {
                          setPollInitialQuestion('');
                          setShowPollModal(true);
                          updateComposerTextWithDraft('');
                        } else if (item.cmd === '/shot' || item.cmd === '/scene') {
                          setRefKindFilter(item.cmd === '/shot' ? 'shot' : 'scene');
                          setShowReferencePicker(true);
                          updateComposerTextWithDraft('');
                        } else if (item.cmd === '/urgent') {
                          setComposerPriority('important');
                          updateComposerTextWithDraft('');
                        } else if (item.cmd === '/announce') {
                          setComposerPriority('announcement');
                          updateComposerTextWithDraft('');
                        }
                      }}
                      className={`px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        darkMode
                          ? 'bg-[#21262D] border-[#30363D] hover:border-[#58A6FF]'
                          : 'bg-[#FAFBFC] border-[#DFE1E6] hover:border-[#0052CC] hover:text-[#0052CC]'
                      }`}
                    >
                      <span className="font-mono font-bold text-[#0052CC]">{item.cmd}</span>{' '}
                      <span className="opacity-75">{item.desc}</span>
                    </button>
                  ))}
                </div>
              )}
              {/* Reply Banner */}
              {replyingToMessage && (
                <div className="mb-2 px-3 py-1.5 rounded-lg bg-[#DEEBFF]/80 border border-[#B3D4FF] flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Reply size={12} className="text-[#0052CC] shrink-0" />
                    <span className="font-bold text-[#0052CC]">
                      Replying in thread to{' '}
                      {formatChatSenderDisplayName(
                        replyingToMessage.senderName,
                        replyingToMessage.senderId,
                        currentUserId,
                        currentActorLabel
                      )}
                      :
                    </span>
                    <span className="text-[#172B4D] truncate">
                      {replyingToMessage.subject
                        ? `${replyingToMessage.subject} — `
                        : ''}
                      {replyingToMessage.text}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingToMessage(null)}
                    className="text-[#42526E] hover:text-[#DE350B]"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}

              {/* Selected Production Reference Tags Preview */}
              {composerRefs.length > 0 && (
                <div className="mb-2 flex items-center gap-1.5 flex-wrap">
                  {composerRefs.map((ref) => (
                    <span
                      key={ref.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DEEBFF] text-[#0052CC] text-[11px] font-semibold"
                    >
                      <span className="uppercase text-[9px] font-bold bg-[#0052CC] text-white px-1 rounded">
                        @{ref.kind}
                      </span>
                      <span>{ref.label}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setComposerRefs((prev) => prev.filter((r) => r.id !== ref.id))
                        }
                        className="hover:text-[#DE350B]"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Attached System / Pasted Images Preview Tray */}
              {composerImages.length > 0 && (
                <div
                  data-testid="composer-images-preview"
                  className={`mb-2 p-2.5 rounded-xl border flex items-center gap-2.5 flex-wrap ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D]'
                      : 'bg-white border-[#B3D4FF]'
                  }`}
                >
                  {composerImages.map((imgSrc, idx) => (
                    <div
                      key={`comp-img-${idx}`}
                      data-testid={`composer-image-thumb-${idx}`}
                      className="relative group w-16 h-16 rounded-lg overflow-hidden border border-[#DFE1E6] bg-[#F4F5F7] shrink-0 shadow-2xs"
                    >
                      <img
                        src={imgSrc}
                        alt={`Upload preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        data-testid={`btn-remove-composer-image-${idx}`}
                        onClick={() =>
                          setComposerImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        title="Remove image"
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/75 hover:bg-[#DE350B] text-white flex items-center justify-center cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => composerImageInputRef.current?.click()}
                    className={`w-16 h-16 rounded-lg border border-dashed flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer transition-colors ${
                      darkMode
                        ? 'border-[#30363D] text-[#58A6FF] hover:bg-[#21262D]'
                        : 'border-[#0052CC] text-[#0052CC] hover:bg-[#DEEBFF]/50'
                    }`}
                  >
                    <Plus size={14} />
                    <span>Add More</span>
                  </button>
                </div>
              )}

              {/* Optional Attachment Link Input */}
              {showAttachmentInput && (
                <div className="mb-2 p-2 rounded-lg bg-white border border-[#DFE1E6] flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={attachmentLabel}
                    onChange={(e) => setAttachmentLabel(e.target.value)}
                    placeholder="Attachment Label (e.g. Call Sheet PDF / Lookbook)"
                    className="flex-1 min-w-[180px] px-2.5 py-1 bg-[#FAFBFC] border border-[#DFE1E6] rounded text-[12px]"
                  />
                  <input
                    type="url"
                    value={attachmentUrl}
                    onChange={(e) => setAttachmentUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="flex-2 min-w-[220px] px-2.5 py-1 bg-[#FAFBFC] border border-[#DFE1E6] rounded text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAttachmentInput(false)}
                    className="p-1 text-[#6B778C] hover:text-[#DE350B]"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* @Mention Picker Popover (Toolbar Button Trigger) */}
              {showMentionPicker && (
                <div className="mb-2 p-2.5 rounded-xl bg-white border border-[#DFE1E6] shadow-md fs-anim-modal">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-[#172B4D]">
                      Tag Crew Member or Department (@Mention)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMentionPicker(false)}
                      className="text-[#6B778C] hover:text-[#172B4D]"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap max-h-28 overflow-y-auto">
                    {mentionTargets.map((t) => (
                      <button
                        key={t.token}
                        type="button"
                        onClick={() => {
                          setComposerText((prev) =>
                            prev ? `${prev} ${t.token} ` : `${t.token} `
                          );
                          setShowMentionPicker(false);
                          composerTextareaRef.current?.focus();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#F4F5F7] hover:bg-[#DEEBFF] hover:text-[#0052CC] text-[11px] font-medium text-[#172B4D] flex items-center gap-1 fs-btn-pop"
                      >
                        <span className="font-bold">{t.displayName}</span>
                        <span className="text-[10px] text-[#0052CC]">{t.token}</span>
                        <span className="text-[10px] text-[#6B778C]">({t.role})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Micro-Level Production Reference Picker (#Project, #Screenplay, #Scene, #Shot, #Location, #Task, #Media, #Doc) */}
              {showReferencePicker && (
                <div
                  data-testid="chat-reference-picker-panel"
                  className="mb-2 p-3 rounded-xl bg-white border border-[#B3D4FF] shadow-md space-y-2 fs-anim-modal"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#172B4D] flex items-center gap-1.5">
                      <Hash size={14} className="text-[#0052CC]" />
                      <span>
                        Tag Production Item (Project, Screenplay, Scene, Shot, Location, Task, Media, Doc)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowReferencePicker(false)}
                      className="text-[#6B778C] hover:text-[#172B4D] cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      data-testid="chat-ref-picker-project"
                      value={refProjectFilterId}
                      onChange={(e) => setRefProjectFilterId(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-[#DFE1E6] bg-[#F4F5F7] text-[12px] font-semibold text-[#172B4D]"
                    >
                      <option value="all">All Projects ({accessibleProjectsForRefs.length})</option>
                      {accessibleProjectsForRefs.map((p) => (
                        <option key={p.id} value={p.id}>
                          Project: {p.name}
                        </option>
                      ))}
                    </select>

                    <div className="relative flex-1 min-w-[160px]">
                      <Search
                        size={12}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B778C]"
                      />
                      <input
                        type="text"
                        data-testid="chat-ref-picker-search"
                        value={refSearchQuery}
                        onChange={(e) => setRefSearchQuery(e.target.value)}
                        placeholder="Filter by shot 1.1, scene, location, task, file..."
                        className="w-full pl-7 pr-2.5 py-1 rounded-lg border border-[#DFE1E6] bg-[#FAFBFC] text-[12px] text-[#172B4D] focus:outline-none focus:border-[#0052CC]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'project', label: '#Project' },
                        { id: 'screenplay', label: '#Screenplay' },
                        { id: 'scene', label: '#Scene' },
                        { id: 'shot', label: '#Shot' },
                        { id: 'location', label: '#Location' },
                        { id: 'task', label: '#Task' },
                        { id: 'media', label: '#Media' },
                        { id: 'doc', label: '#Doc' },
                      ] as const
                    ).map((k) => (
                      <button
                        key={k.id}
                        type="button"
                        data-testid={`ref-kind-filter-${k.id}`}
                        onClick={() => setRefKindFilter(k.id)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          refKindFilter === k.id
                            ? 'bg-[#0052CC] text-white'
                            : 'bg-[#F4F5F7] text-[#42526E] hover:bg-[#EBECF0]'
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                    {availableReferenceItems.length === 0 ? (
                      <div className="col-span-2 text-[11px] text-[#6B778C] italic py-2">
                        No matching {refKindFilter === 'all' ? 'production' : refKindFilter} items found.
                      </div>
                    ) : (
                      availableReferenceItems.map((item) => {
                        const alreadyAdded = composerRefs.some((r) => r.id === item.id);
                        const meta = REF_KIND_META[item.kind] || REF_KIND_META.shot;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`pick-ref-${item.kind}-${item.shotIdentifier || item.sceneNumber || item.id}`}
                            onClick={() => {
                              if (!alreadyAdded) {
                                setComposerRefs((prev) => [...prev, item]);
                              }
                              setShowReferencePicker(false);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              alreadyAdded
                                ? 'bg-[#E3FCEF] border-[#00875A] text-[#006644] font-bold'
                                : 'bg-[#FAFBFC] border-[#DFE1E6] hover:bg-[#DEEBFF] hover:border-[#0052CC] text-[#172B4D]'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1 py-0.2 rounded text-[8.5px] font-bold text-white uppercase shrink-0 ${meta.badgeBg}`}
                                >
                                  {meta.shortLabel}
                                </span>
                                <span className="truncate font-semibold">{item.label}</span>
                              </div>
                              <div className="text-[9.5px] text-[#6B778C] truncate mt-0.5">
                                {item.projectName}
                                {item.subtitle ? ` · ${item.subtitle}` : ''}
                              </div>
                            </div>
                            <Plus size={12} className="shrink-0" />
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {canPost ? (
                <form
                  onSubmit={handleSendMessage}
                  className={`relative rounded-xl border md:border-t-2 md:border-t-[#0052CC] shadow-xs ${
                    darkMode
                      ? 'bg-[#161B22] border-[#30363D]'
                      : 'bg-white border-[#DFE1E6]'
                  }`}
                >
                  {/* Floating Inline `#` Micro-Level Production Tag Auto-Suggest Dropdown */}
                  {composerHashTagState.active && !composerMentionState.active && (
                    <div
                      data-testid="chat-hashtag-autocomplete"
                      className="absolute bottom-full mb-2 left-3 w-96 sm:w-[440px] max-w-[calc(100%-1.5rem)] bg-white rounded-xl border border-[#0052CC] shadow-xl z-50 overflow-hidden fs-anim-modal"
                    >
                      <div className="px-3 py-1.5 bg-[#F4F8FF] border-b border-[#DFE1E6] flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#0052CC]">
                        <span className="flex items-center gap-1">
                          <Hash size={11} />
                          <span>
                            {composerHashTagState.query
                              ? `Production tags matching "#${composerHashTagState.query}"`
                              : 'Tag Project, Screenplay, Scene, Shot, Location, Media...'}
                          </span>
                        </span>
                        <span className="text-[#5E6C84]">↑↓ Navigate · Enter</span>
                      </div>
                      <div className="max-h-60 overflow-y-auto divide-y divide-[#F4F5F7]">
                        {composerHashTagState.suggestions.map((item, idx) => {
                          const isHighlighted =
                            idx ===
                            Math.min(
                              hashTagHighlightIdx,
                              composerHashTagState.suggestions.length - 1
                            );
                          const meta = REF_KIND_META[item.kind] || REF_KIND_META.shot;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              data-testid={`hashtag-suggestion-${item.kind}-${idx}`}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectComposerHashTag(item);
                              }}
                              onMouseEnter={() => setHashTagHighlightIdx(idx)}
                              className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                isHighlighted
                                  ? 'bg-[#DEEBFF] text-[#0052CC]'
                                  : 'hover:bg-[#FAFBFC] text-[#172B4D]'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-1.5 py-0.2 rounded text-[9px] font-bold text-white uppercase shrink-0 ${meta.badgeBg}`}
                                  >
                                    {meta.shortLabel}
                                  </span>
                                  <span className="text-[12px] font-bold truncate">
                                    {item.label}
                                  </span>
                                </div>
                                <div className="text-[10px] text-[#5E6C84] truncate mt-0.5">
                                  {item.projectName}
                                  {item.subtitle ? ` · ${item.subtitle}` : ''}
                                </div>
                              </div>
                              <span className="px-1.5 py-0.5 rounded bg-white/80 border border-[#DFE1E6] text-[10px] font-mono font-bold text-[#0052CC] shrink-0">
                                {formatHashTagInsertToken(item)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Floating Microsoft Teams @Mention Auto-Suggest Dropdown */}
                  {composerMentionState.active && (
                    <div
                      data-testid="chat-mention-autosuggest-dropdown"
                      className="absolute bottom-full mb-2 left-3 w-96 sm:w-[420px] max-w-[calc(100%-1.5rem)] bg-white rounded-xl border border-[#0052CC] shadow-xl z-50 overflow-hidden fs-anim-modal"
                    >
                      <div className="px-3 py-1.5 bg-[#F4F8FF] border-b border-[#DFE1E6] flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#0052CC]">
                        <span className="flex items-center gap-1">
                          <AtSign size={11} />
                          <span>
                            {composerMentionState.query
                              ? `Suggestions matching "@${composerMentionState.query}"`
                              : 'Suggested Crew & Teams (@Mention)'}
                          </span>
                        </span>
                        <span className="text-[#5E6C84]">↑↓ Navigate · Enter</span>
                      </div>
                      <div className="max-h-56 overflow-y-auto divide-y divide-[#F4F5F7]">
                        {composerMentionState.suggestions.map((item, idx) => {
                          const isHighlighted =
                            idx ===
                            Math.min(
                              mentionHighlightIdx,
                              composerMentionState.suggestions.length - 1
                            );
                          const itemPresence = getPresenceForUserId(item.userId);
                          const presDot =
                            PRESENCE_META[itemPresence]?.dotClass || 'bg-[#00875A]';
                          return (
                            <button
                              key={item.token}
                              type="button"
                              data-testid={`mention-suggestion-${item.token}`}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectComposerMention(item);
                              }}
                              onMouseEnter={() => setMentionHighlightIdx(idx)}
                              className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                                isHighlighted
                                  ? 'bg-[#DEEBFF] text-[#0052CC]'
                                  : 'hover:bg-[#FAFBFC] text-[#172B4D]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="relative shrink-0">
                                  <div
                                    className={`w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center ${
                                      item.kind === 'broadcast'
                                        ? 'bg-[#DE350B]'
                                        : item.kind === 'department'
                                        ? 'bg-[#6554C0]'
                                        : 'bg-[#0052CC]'
                                    }`}
                                  >
                                    {item.displayName.slice(0, 2).toUpperCase()}
                                  </div>
                                  <span
                                    className={`w-2.5 h-2.5 rounded-full ring-2 ring-white absolute -bottom-0.5 -right-0.5 ${presDot}`}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[12px] font-bold flex items-center gap-1.5 flex-wrap">
                                    <span className="truncate">{item.displayName}</span>
                                    {item.userId && (
                                      <span className="text-[10px] font-mono text-[#5E6C84] shrink-0">
                                        ({item.userId})
                                      </span>
                                    )}
                                    {item.isExactOrPrefixMatch &&
                                      composerMentionState.query && (
                                        <span className="px-1.5 py-0.2 rounded bg-[#0052CC] text-white text-[9px] font-bold shrink-0">
                                          Best Match
                                        </span>
                                      )}
                                  </div>
                                  <div className="text-[10px] text-[#5E6C84] truncate">
                                    {item.role}
                                  </div>
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded bg-white/80 border border-[#DFE1E6] text-[10px] font-mono font-bold text-[#0052CC] shrink-0">
                                {item.token}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quick Rich Text Format Strip */}
                  {showComposerFormatBar && (
                    <div
                      data-testid="composer-format-toolbar"
                      className={`px-3.5 py-1.5 border-b flex items-center justify-between flex-wrap gap-1.5 text-[11px] ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9]'
                          : 'bg-[#F4F8FF] border-[#DFE1E6] text-[#42526E]'
                      }`}
                    >
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="text-[10px] font-bold uppercase text-[#6B778C] mr-1">
                          Format:
                        </span>
                        <button
                          type="button"
                          data-testid="btn-format-bold"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertComposerFormatting('bold')}
                          title="Bold (**text** or Ctrl+B)"
                          className={`px-2 py-1 rounded flex items-center gap-1 font-bold border transition-colors cursor-pointer fs-btn-pop ${
                            darkMode
                              ? 'hover:bg-[#21262D] border-transparent hover:border-[#30363D]'
                              : 'hover:bg-white border-transparent hover:border-[#DFE1E6]'
                          }`}
                        >
                          <Bold size={12} />
                          <span className="text-[10px]">Bold</span>
                        </button>
                        <button
                          type="button"
                          data-testid="btn-format-italic"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertComposerFormatting('italic')}
                          title="Italic (_text_ or Ctrl+I)"
                          className={`px-2 py-1 rounded flex items-center gap-1 italic border transition-colors cursor-pointer fs-btn-pop ${
                            darkMode
                              ? 'hover:bg-[#21262D] border-transparent hover:border-[#30363D]'
                              : 'hover:bg-white border-transparent hover:border-[#DFE1E6]'
                          }`}
                        >
                          <Italic size={12} />
                          <span className="text-[10px]">Italic</span>
                        </button>
                        <button
                          type="button"
                          data-testid="btn-format-strike"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertComposerFormatting('strike')}
                          title="Strikethrough (~~text~~)"
                          className={`px-2 py-1 rounded flex items-center gap-1 line-through border transition-colors cursor-pointer fs-btn-pop ${
                            darkMode
                              ? 'hover:bg-[#21262D] border-transparent hover:border-[#30363D]'
                              : 'hover:bg-white border-transparent hover:border-[#DFE1E6]'
                          }`}
                        >
                          <Strikethrough size={12} />
                          <span className="text-[10px]">Strike</span>
                        </button>
                        <button
                          type="button"
                          data-testid="btn-format-bullet"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertComposerFormatting('bullet')}
                          title="Bullet List (• item)"
                          className={`px-2 py-1 rounded flex items-center gap-1 border transition-colors cursor-pointer fs-btn-pop ${
                            darkMode
                              ? 'hover:bg-[#21262D] border-transparent hover:border-[#30363D]'
                              : 'hover:bg-white border-transparent hover:border-[#DFE1E6]'
                          }`}
                        >
                          <List size={12} />
                          <span className="text-[10px]">Bullets</span>
                        </button>
                        <button
                          type="button"
                          data-testid="btn-format-numbered"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertComposerFormatting('numbered')}
                          title="Numbered List (1. item)"
                          className={`px-2 py-1 rounded flex items-center gap-1 border transition-colors cursor-pointer fs-btn-pop ${
                            darkMode
                              ? 'hover:bg-[#21262D] border-transparent hover:border-[#30363D]'
                              : 'hover:bg-white border-transparent hover:border-[#DFE1E6]'
                          }`}
                        >
                          <ListOrdered size={12} />
                          <span className="text-[10px]">Numbered</span>
                        </button>
                        <button
                          type="button"
                          data-testid="btn-format-quote"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertComposerFormatting('quote')}
                          title="Quote (> quote)"
                          className={`px-2 py-1 rounded flex items-center gap-1 border transition-colors cursor-pointer fs-btn-pop ${
                            darkMode
                              ? 'hover:bg-[#21262D] border-transparent hover:border-[#30363D]'
                              : 'hover:bg-white border-transparent hover:border-[#DFE1E6]'
                          }`}
                        >
                          <Quote size={12} />
                          <span className="text-[10px]">Quote</span>
                        </button>
                        <button
                          type="button"
                          data-testid="btn-format-code"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertComposerFormatting('code')}
                          title="Scene / Code Snippet (`code`)"
                          className={`px-2 py-1 rounded flex items-center gap-1 border transition-colors cursor-pointer fs-btn-pop ${
                            darkMode
                              ? 'hover:bg-[#21262D] border-transparent hover:border-[#30363D]'
                              : 'hover:bg-white border-transparent hover:border-[#DFE1E6]'
                          }`}
                        >
                          <Code size={12} />
                          <span className="text-[10px]">Code</span>
                        </button>
                      </div>
                      <span className="text-[10px] text-[#6B778C] hidden sm:inline">
                        Select text or click to format · Ctrl+B / Ctrl+I
                      </span>
                    </div>
                  )}

                  {/* Hidden System Image File Input */}
                  <input
                    ref={composerImageInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    data-testid="chat-composer-image-input"
                    onChange={(e) => {
                      const files = e.target.files ? Array.from(e.target.files) : [];
                      if (files.length > 0) {
                        attachImageFilesToComposer(files, 'system');
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {/* ── DESKTOP MESSAGE INPUT AREA & TOOLBAR (Untouched on Desktop >= 768px) ── */}
                  <div className="hidden md:block">
                    {/* Main Message Input Area */}
                    <div className="px-3.5 py-2">
                      <textarea
                        ref={composerTextareaRef}
                        rows={2}
                        value={composerText}
                        onPaste={(e) => {
                          const items = e.clipboardData?.items
                            ? Array.from(e.clipboardData.items)
                            : [];
                          const imageFiles: File[] = [];
                          items.forEach((item) => {
                            if (item.type.startsWith('image/')) {
                              const f = item.getAsFile();
                              if (f) imageFiles.push(f);
                            }
                          });
                          if (imageFiles.length === 0 && e.clipboardData?.files?.length) {
                            Array.from(e.clipboardData.files).forEach((f) => {
                              if (f.type.startsWith('image/')) imageFiles.push(f);
                            });
                          }
                          if (imageFiles.length > 0) {
                            e.preventDefault();
                            attachImageFilesToComposer(imageFiles, 'paste');
                          }
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          const pos = e.target.selectionStart ?? val.length;
                          updateComposerTextWithDraft(val);
                          setComposerCursorPos(pos);
                          setMentionHighlightIdx(0);
                          setMentionDismissedForQuery(null);
                          setHashTagHighlightIdx(0);
                          setHashTagDismissedForQuery(null);
                        }}
                        onClick={(e) => {
                          setComposerCursorPos(
                            (e.target as HTMLTextAreaElement).selectionStart ??
                              composerText.length
                          );
                        }}
                        onKeyUp={(e) => {
                          if (
                            e.key === 'ArrowLeft' ||
                            e.key === 'ArrowRight' ||
                            e.key === 'Home' ||
                            e.key === 'End'
                          ) {
                            setComposerCursorPos(
                              (e.target as HTMLTextAreaElement).selectionStart ??
                                composerText.length
                            );
                          }
                        }}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                            e.preventDefault();
                            insertComposerFormatting('bold');
                            return;
                          }
                          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
                            e.preventDefault();
                            insertComposerFormatting('italic');
                            return;
                          }
                          // Phase 3: Press Up Arrow in empty composer to quick-edit your last sent message
                          if (
                            e.key === 'ArrowUp' &&
                            !composerText.trim() &&
                            !composerMentionState.active &&
                            !composerHashTagState.active
                          ) {
                            if (triggerQuickEditLastOwnMessage()) {
                              e.preventDefault();
                              return;
                            }
                          }

                          if (composerMentionState.active) {
                            if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              setMentionHighlightIdx(
                                (prev) =>
                                  (prev + 1) % composerMentionState.suggestions.length
                              );
                              return;
                            }
                            if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              setMentionHighlightIdx((prev) =>
                                prev <= 0
                                  ? composerMentionState.suggestions.length - 1
                                  : prev - 1
                              );
                              return;
                            }
                            if (e.key === 'Enter' || e.key === 'Tab') {
                              e.preventDefault();
                              const chosen =
                                composerMentionState.suggestions[
                                  Math.min(
                                    mentionHighlightIdx,
                                    composerMentionState.suggestions.length - 1
                                  )
                                ];
                              if (chosen) {
                                handleSelectComposerMention(chosen);
                              }
                              return;
                            }
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              setMentionDismissedForQuery(
                                `${composerMentionState.startIndex}:${composerMentionState.query}`
                              );
                              return;
                            }
                          }

                          if (composerHashTagState.active) {
                            if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              setHashTagHighlightIdx(
                                (prev) =>
                                  (prev + 1) % composerHashTagState.suggestions.length
                              );
                              return;
                            }
                            if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              setHashTagHighlightIdx((prev) =>
                                prev <= 0
                                  ? composerHashTagState.suggestions.length - 1
                                  : prev - 1
                              );
                              return;
                            }
                            if (e.key === 'Enter' || e.key === 'Tab') {
                              e.preventDefault();
                              const chosen =
                                composerHashTagState.suggestions[
                                  Math.min(
                                    hashTagHighlightIdx,
                                    composerHashTagState.suggestions.length - 1
                                  )
                                ];
                              if (chosen) {
                                handleSelectComposerHashTag(chosen);
                              }
                              return;
                            }
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              setHashTagDismissedForQuery(
                                `${composerHashTagState.startIndex}:${composerHashTagState.query}`
                              );
                              return;
                            }
                          }

                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        data-testid="chat-composer-input"
                        placeholder={
                          replyingToMessage
                            ? `Reply to ${formatChatSenderDisplayName(
                                replyingToMessage.senderName,
                                replyingToMessage.senderId,
                                currentUserId,
                                currentActorLabel
                              )}... (@ mention, # tag scene/shot/project, /poll)`
                            : `Type a message in ${formatChatChannelDisplayName(
                                activeChannel,
                                currentUserId,
                                currentActorLabel,
                                teamUsers
                              )}... (@ mention, # tag project/scene/shot, /poll, or drop image)`
                        }
                        className={`w-full bg-transparent focus:outline-none text-[13px] resize-none ${
                          darkMode
                            ? 'text-[#F0F6FC] placeholder:text-[#8B949E]'
                            : 'text-[#172B4D] placeholder:text-[#6B778C]'
                        }`}
                      />
                    </div>

                    {/* Microsoft Teams Integrated Bottom Compose Toolbar (Desktop Single-Row Bar) */}
                    <div
                      data-testid="desktop-composer-toolbar"
                      className={`px-2.5 py-1.5 border-t rounded-b-xl ${
                        darkMode
                          ? 'border-[#30363D] bg-[#0D1117]'
                          : 'border-[#F4F5F7] bg-[#FAFBFC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-nowrap">
                        <div className="flex items-center gap-1 min-w-0 flex-nowrap relative">
                          {/* Universal (+) Button in Chat Typing Window: Add Images from System, Media Library, Drive Link, or Format */}
                          <div className="relative shrink-0">
                            <button
                              type="button"
                              data-testid="btn-composer-add-plus"
                              onClick={() => {
                                setShowPlusAttachMenu((v) => !v);
                              }}
                              title="Add Image from System, Media Library, Drive Link, or Formatting (+)"
                              aria-label="Add Image or Attachment (+)"
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer fs-plus-pop ${
                                showPlusAttachMenu || composerImages.length > 0
                                  ? 'bg-[#0052CC] border-[#0052CC] text-white'
                                  : darkMode
                                  ? 'bg-[#21262D] border-[#30363D] text-[#C9D1D9] hover:border-[#58A6FF]'
                                  : 'bg-white border-[#DFE1E6] text-[#0052CC] hover:bg-[#DEEBFF]/60 hover:border-[#0052CC]'
                              }`}
                            >
                              <Plus size={14} />
                            </button>

                            {showPlusAttachMenu && (
                              <div
                                data-testid="composer-plus-attach-menu"
                                className={`absolute bottom-full mb-2 left-0 w-60 rounded-xl border shadow-xl p-1.5 z-50 fs-anim-modal ${
                                  darkMode
                                    ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                                    : 'bg-white border-[#B3D4FF] text-[#172B4D]'
                                }`}
                              >
                                <button
                                  type="button"
                                  data-testid="menu-add-image-from-system"
                                  onClick={() => {
                                    setShowPlusAttachMenu(false);
                                    composerImageInputRef.current?.click();
                                  }}
                                  className="w-full px-3 py-2 rounded-lg text-left text-[12px] font-bold flex items-center gap-2 hover:bg-[#DEEBFF]/70 hover:text-[#0052CC] transition-colors cursor-pointer"
                                >
                                  <ImageIcon size={14} className="text-[#0052CC] shrink-0" />
                                  <div>
                                    <div>Add Image from System</div>
                                    <div className="text-[10px] font-normal text-[#6B778C]">
                                      PNG, JPG, WEBP or Ctrl+V to paste
                                    </div>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  data-testid="menu-choose-media-library"
                                  onClick={() => {
                                    setShowPlusAttachMenu(false);
                                    setMediaPickerSearch('');
                                    setMediaPickerTypeFilter('all');
                                    setShowMediaLibraryPicker(true);
                                  }}
                                  className="w-full px-3 py-2 rounded-lg text-left text-[12px] font-bold flex items-center gap-2 hover:bg-[#DEEBFF]/70 hover:text-[#0052CC] transition-colors cursor-pointer"
                                >
                                  <FolderOpen size={14} className="text-[#403294] shrink-0" />
                                  <div>
                                    <div>Choose from Media Library</div>
                                    <div className="text-[10px] font-normal text-[#6B778C]">
                                      Send project files, images &amp; assets ({mediaLibraryCatalog.length})
                                    </div>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowPlusAttachMenu(false);
                                    setShowAttachmentInput(true);
                                  }}
                                  className="w-full px-3 py-1.5 rounded-lg text-left text-[12px] font-semibold flex items-center gap-2 hover:bg-[#DEEBFF]/70 hover:text-[#0052CC] transition-colors cursor-pointer"
                                >
                                  <Paperclip size={13} className="text-[#00875A] shrink-0" />
                                  <span>Attach Google Drive Link</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowPlusAttachMenu(false);
                                    setShowComposerFormatBar((v) => !v);
                                  }}
                                  className="w-full px-3 py-1.5 rounded-lg text-left text-[12px] font-semibold flex items-center gap-2 hover:bg-[#DEEBFF]/70 hover:text-[#0052CC] transition-colors cursor-pointer"
                                >
                                  <Type size={13} className="text-[#6554C0] shrink-0" />
                                  <span>Toggle Text Formatting (B / I)</span>
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            data-testid="btn-composer-upload-image"
                            onClick={() => composerImageInputRef.current?.click()}
                            title="Upload image from computer or paste image (Ctrl+V)"
                            className={`px-1.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer fs-btn-pop ${
                              composerImages.length > 0
                                ? 'bg-[#DEEBFF] text-[#0052CC]'
                                : darkMode
                                ? 'hover:bg-[#21262D] text-[#8B949E]'
                                : 'hover:bg-[#EBECF0] text-[#42526E]'
                            }`}
                          >
                            <ImageIcon size={13} className="text-[#0052CC] shrink-0" />
                            <span className="hidden lg:inline">Image</span>
                            {composerImages.length > 0 && (
                              <span className="px-1 rounded-full bg-[#0052CC] text-white text-[9px] font-bold">
                                {composerImages.length}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            data-testid="btn-toggle-composer-format"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => setShowComposerFormatBar((v) => !v)}
                            title="Toggle formatting toolbar (Aa)"
                            className={`px-1.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer fs-btn-pop ${
                              showComposerFormatBar
                                ? 'bg-[#DEEBFF] text-[#0052CC]'
                                : darkMode
                                ? 'hover:bg-[#21262D] text-[#8B949E]'
                                : 'hover:bg-[#EBECF0] text-[#42526E]'
                            }`}
                          >
                            <Type size={13} className="shrink-0" />
                            <span className="hidden xl:inline">Format</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShowMentionPicker((v) => !v);
                              setShowReferencePicker(false);
                            }}
                            title="Mention crew member or department (@)"
                            className={`px-1.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer fs-btn-pop ${
                              darkMode
                                ? 'hover:bg-[#21262D] text-[#8B949E]'
                                : 'hover:bg-[#EBECF0] text-[#42526E]'
                            }`}
                          >
                            <AtSign size={13} className="text-[#0052CC] shrink-0" />
                            <span className="hidden lg:inline">Mention</span>
                          </button>

                          <button
                            type="button"
                            data-testid="btn-open-reference-picker"
                            title="Tag #Project, #Screenplay, #Scene, #Shot, #Location, #Task, #Media or #Doc"
                            onClick={() => {
                              setShowReferencePicker((v) => !v);
                              setShowMentionPicker(false);
                            }}
                            className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer fs-btn-pop ${
                              darkMode
                                ? 'bg-[#1E3A8A]/45 hover:bg-[#1E3A8A]/70 text-[#58A6FF]'
                                : 'bg-[#DEEBFF]/80 hover:bg-[#DEEBFF] text-[#0052CC]'
                            }`}
                          >
                            <Hash size={12} className="shrink-0" />
                            <span>Tag</span>
                          </button>

                          <button
                            type="button"
                            data-testid="btn-attach-drive-link"
                            title="Attach Google Drive link"
                            onClick={() => setShowAttachmentInput((v) => !v)}
                            className={`hidden md:flex px-1.5 py-1 rounded-md text-[11px] font-semibold items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer fs-btn-pop ${
                              darkMode
                                ? 'hover:bg-[#21262D] text-[#8B949E]'
                                : 'hover:bg-[#EBECF0] text-[#42526E]'
                            }`}
                          >
                            <Paperclip size={12} className="shrink-0" />
                            <span className="hidden xl:inline">Drive</span>
                          </button>

                          {/* Phase 2: Quick Crew Poll Button */}
                          <button
                            type="button"
                            data-testid="btn-open-poll-modal"
                            onClick={() => {
                              setPollInitialQuestion('');
                              setShowPollModal(true);
                            }}
                            title="Create a Quick Crew Poll (/poll)"
                            className={`hidden md:flex px-1.5 py-1 rounded-md text-[11px] font-semibold items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer fs-btn-pop ${
                              darkMode
                                ? 'hover:bg-[#21262D] text-[#8B949E]'
                                : 'hover:bg-[#EBECF0] text-[#42526E]'
                            }`}
                          >
                            <BarChart2 size={12} className="text-[#00875A] shrink-0" />
                            <span className="hidden lg:inline">Poll</span>
                          </button>

                          {/* Phase 3: Walkie-Talkie Voice Note Button */}
                          <button
                            type="button"
                            data-testid="btn-open-voice-recorder"
                            onClick={() => setShowVoiceRecorder((v) => !v)}
                            title="Record Walkie-Talkie Voice Note"
                            className={`hidden md:flex px-1.5 py-1 rounded-md text-[11px] font-semibold items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer fs-btn-pop ${
                              showVoiceRecorder
                                ? 'bg-[#FFEBE6] text-[#DE350B]'
                                : darkMode
                                ? 'hover:bg-[#21262D] text-[#8B949E]'
                                : 'hover:bg-[#EBECF0] text-[#42526E]'
                            }`}
                          >
                            <Mic size={12} className="text-[#DE350B] shrink-0" />
                            <span className="hidden lg:inline">Voice</span>
                          </button>

                          {!replyingToMessage && (
                            <div
                              className={`hidden lg:flex items-center gap-1 pl-1.5 ml-0.5 border-l shrink-0 ${
                                darkMode ? 'border-[#30363D]' : 'border-[#DFE1E6]'
                              }`}
                            >
                              <select
                                value={composerPriority}
                                onChange={(e) =>
                                  setComposerPriority(e.target.value as ChatMessagePriority)
                                }
                                aria-label="Message Priority"
                                data-testid="composer-priority-select"
                                className={`px-1.5 py-1 border rounded-md text-[11px] font-semibold cursor-pointer ${
                                  darkMode
                                    ? 'bg-[#21262D] border-[#30363D] text-[#F0F6FC]'
                                    : 'bg-white border-[#DFE1E6] text-[#172B4D]'
                                }`}
                              >
                                <option value="standard">Standard</option>
                                <option value="important">❗ Important</option>
                                <option value="announcement">📢 Announcement</option>
                              </select>
                              <select
                                value={composerApprovalStamp}
                                onChange={(e) =>
                                  setComposerApprovalStamp(
                                    e.target.value as ChatMessageApprovalStamp | ''
                                  )
                                }
                                aria-label="Production Approval Stamp"
                                data-testid="composer-stamp-select"
                                className={`px-1.5 py-1 border rounded-md text-[11px] font-semibold cursor-pointer ${
                                  darkMode
                                    ? 'bg-[#21262D] border-[#30363D] text-[#58A6FF]'
                                    : 'bg-white border-[#DFE1E6] text-[#0052CC]'
                                }`}
                              >
                                <option value="">+ Stamp</option>
                                <option value="approved">✅ Approved</option>
                                <option value="ready_for_shoot">🎬 Ready for Shoot</option>
                                <option value="in_review">🔍 In Review</option>
                                <option value="revision_needed">⚠️ Revision Needed</option>
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="submit"
                            data-testid="chat-send-button"
                            className="px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[12px] font-bold flex items-center gap-1.5 shadow-2xs whitespace-nowrap transition-colors cursor-pointer fs-btn-pop"
                          >
                            <Send size={13} />
                            <span>{replyingToMessage ? 'Reply' : 'Post'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── MOBILE WHATSAPP-STYLE MESSAGE COMPOSER (< 768px ONLY) ── */}
                  <div className="md:hidden p-2 flex flex-col gap-1.5 rounded-xl">
                    {/* Active Post Priority or Stamp Indicator Badges on Mobile */}
                    {(composerPriority !== 'standard' || composerApprovalStamp) && (
                      <div className="flex items-center gap-1.5 px-1 flex-wrap text-[10px]">
                        {composerPriority !== 'standard' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFEBE6] text-[#BF2600] font-bold">
                            <span>
                              {composerPriority === 'important'
                                ? '❗ Important'
                                : '📢 Announcement'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setComposerPriority('standard')}
                              className="cursor-pointer font-bold"
                            >
                              ×
                            </button>
                          </span>
                        )}
                        {composerApprovalStamp && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DEEBFF] text-[#0052CC] font-bold">
                            <span>
                              {composerApprovalStamp === 'approved'
                                ? '✅ Approved'
                                : composerApprovalStamp === 'ready_for_shoot'
                                ? '🎬 Ready for Shoot'
                                : composerApprovalStamp === 'in_review'
                                ? '🔍 In Review'
                                : '⚠️ Revision Needed'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setComposerApprovalStamp('')}
                              className="cursor-pointer font-bold"
                            >
                              ×
                            </button>
                          </span>
                        )}
                        {composerRefs.map((ref) => (
                          <span
                            key={ref.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAE6FF] text-[#403294] font-bold"
                          >
                            <span>@{ref.kind}: {ref.label}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setComposerRefs((prev) => prev.filter((r) => r.id !== ref.id))
                              }
                              className="cursor-pointer font-bold hover:text-[#DE350B]"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* WhatsApp-Style Row: (+) -> Text Area -> Format (Aa) -> Shots (@Shot) -> Round Send Button */}
                    <div className="flex items-end gap-1.5 relative">
                      {/* (+) Attachment Button & Popover */}
                      <div className="relative shrink-0">
                        <button
                          type="button"
                          data-testid="mobile-chat-plus-btn"
                          onClick={() => setShowMobilePlusMenu((v) => !v)}
                          title="Add Images, Drive Link, Post Type, or Stamp (+)"
                          aria-label="Add Images, Drive Link, Post Type, or Stamp"
                          className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shadow-xs ${
                            showMobilePlusMenu || composerImages.length > 0
                              ? 'bg-[#0052CC] text-white'
                              : darkMode
                              ? 'bg-[#21262D] text-[#58A6FF] border border-[#30363D]'
                              : 'bg-[#DEEBFF] text-[#0052CC] hover:bg-[#B3D4FF]'
                          }`}
                        >
                          <Plus size={18} />
                        </button>

                        {/* WhatsApp-Style Mobile Popover Menu:
                            1. Add images from sys
                            2. Attach google drive link
                            3. Post type
                            4. Stamp
                        */}
                        {showMobilePlusMenu && (
                          <div
                            data-testid="mobile-whatsapp-plus-menu"
                            className={`absolute bottom-full mb-2 left-0 w-72 rounded-2xl border shadow-2xl p-2.5 z-50 fs-anim-modal ${
                              darkMode
                                ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                                : 'bg-white border-[#B3D4FF] text-[#172B4D]'
                            }`}
                          >
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0052CC] px-2 py-1 mb-1 border-b border-[var(--border)]">
                              Attach &amp; Message Options
                            </div>

                            {/* 1. Add images from sys */}
                            <button
                              type="button"
                              data-testid="mobile-menu-add-image"
                              onClick={() => {
                                setShowMobilePlusMenu(false);
                                composerImageInputRef.current?.click();
                              }}
                              className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2.5 hover:bg-[#DEEBFF]/60 cursor-pointer transition-colors"
                            >
                              <div className="w-7 h-7 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                                <ImageIcon size={14} />
                              </div>
                              <div>
                                <div className="text-xs font-bold">Add Images from System</div>
                                <div className="text-[10px] font-normal text-[#6B778C]">
                                  PNG, JPG, WEBP from device
                                </div>
                              </div>
                            </button>

                            {/* 1B. Choose from Media Library */}
                            <button
                              type="button"
                              data-testid="mobile-menu-choose-media-library"
                              onClick={() => {
                                setShowMobilePlusMenu(false);
                                setMediaPickerSearch('');
                                setMediaPickerTypeFilter('all');
                                setShowMediaLibraryPicker(true);
                              }}
                              className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2.5 hover:bg-[#DEEBFF]/60 cursor-pointer transition-colors"
                            >
                              <div className="w-7 h-7 rounded-lg bg-[#EAE6FF] text-[#403294] flex items-center justify-center shrink-0">
                                <FolderOpen size={14} />
                              </div>
                              <div>
                                <div className="text-xs font-bold">Choose from Media Library</div>
                                <div className="text-[10px] font-normal text-[#6B778C]">
                                  Project images, docs &amp; files ({mediaLibraryCatalog.length})
                                </div>
                              </div>
                            </button>

                            {/* 2. Attach Google Drive link */}
                            <button
                              type="button"
                              data-testid="mobile-menu-drive-link"
                              onClick={() => {
                                setShowMobilePlusMenu(false);
                                setShowAttachmentInput(true);
                              }}
                              className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2.5 hover:bg-[#DEEBFF]/60 cursor-pointer transition-colors"
                            >
                              <div className="w-7 h-7 rounded-lg bg-[#E3FCEF] text-[#00875A] flex items-center justify-center shrink-0">
                                <Paperclip size={14} />
                              </div>
                              <div>
                                <div className="text-xs font-bold">Attach Google Drive Link</div>
                                <div className="text-[10px] font-normal text-[#6B778C]">
                                  Share file or folder link
                                </div>
                              </div>
                            </button>

                            {/* 3. Micro-Level Production Reference Tag (#Project / #Scene / #Shot / #Location / #Task / #Media) */}
                            <button
                              type="button"
                              data-testid="mobile-menu-tag-shot"
                              onClick={() => {
                                setShowMobilePlusMenu(false);
                                setShowReferencePicker(true);
                                setShowMentionPicker(false);
                              }}
                              className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2.5 hover:bg-[#DEEBFF]/60 cursor-pointer transition-colors"
                            >
                              <div className="w-7 h-7 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                                <Hash size={14} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-bold flex items-center gap-1.5">
                                  <span>Tag Project / Scene / Shot (#)</span>
                                  {composerRefs.length > 0 && (
                                    <span className="px-1.5 py-0.2 rounded-full bg-[#0052CC] text-white text-[9px] font-bold">
                                      {composerRefs.length}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-normal text-[#6B778C]">
                                  Script, scene, shot, location, task or file
                                </div>
                              </div>
                            </button>

                            {/* 3B. Create Crew Poll */}
                            <button
                              type="button"
                              data-testid="mobile-menu-create-poll"
                              onClick={() => {
                                setShowMobilePlusMenu(false);
                                setPollInitialQuestion('');
                                setShowPollModal(true);
                              }}
                              className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2.5 hover:bg-[#DEEBFF]/60 cursor-pointer transition-colors"
                            >
                              <div className="w-7 h-7 rounded-lg bg-[#E3FCEF] text-[#00875A] flex items-center justify-center shrink-0">
                                <BarChart2 size={14} />
                              </div>
                              <div>
                                <div className="text-xs font-bold">Create Crew Poll</div>
                                <div className="text-[10px] font-normal text-[#6B778C]">
                                  Call time, lunch slot, or location vote
                                </div>
                              </div>
                            </button>

                            {/* 3C. Walkie-Talkie Voice Note */}
                            <button
                              type="button"
                              data-testid="mobile-menu-voice-note"
                              onClick={() => {
                                setShowMobilePlusMenu(false);
                                setShowVoiceRecorder(true);
                              }}
                              className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2.5 hover:bg-[#DEEBFF]/60 cursor-pointer transition-colors"
                            >
                              <div className="w-7 h-7 rounded-lg bg-[#FFEBE6] text-[#DE350B] flex items-center justify-center shrink-0">
                                <Mic size={14} />
                              </div>
                              <div>
                                <div className="text-xs font-bold">Record Voice Note</div>
                                <div className="text-[10px] font-normal text-[#6B778C]">
                                  Quick walkie-talkie clip (up to 60s)
                                </div>
                              </div>
                            </button>

                            {!replyingToMessage && (
                              <>
                                {/* 4. Post Type */}
                                <div className="px-2.5 py-2 border-t border-[var(--border)] mt-1">
                                  <label className="text-[10px] font-bold uppercase text-[#6B778C] block mb-1">
                                    Post Type:
                                  </label>
                                  <div className="grid grid-cols-3 gap-1">
                                    {(
                                      [
                                        { id: 'standard', label: 'Standard' },
                                        { id: 'important', label: '❗ Important' },
                                        { id: 'announcement', label: '📢 Announce' },
                                      ] as const
                                    ).map((opt) => (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setComposerPriority(opt.id)}
                                        className={`px-1.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer text-center truncate ${
                                          composerPriority === opt.id
                                            ? 'bg-[#0052CC] text-white border-[#0052CC]'
                                            : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--txt-2)]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {/* 4. Stamp */}
                                <div className="px-2.5 py-2 border-t border-[var(--border)]">
                                  <label className="text-[10px] font-bold uppercase text-[#6B778C] block mb-1">
                                    Production Stamp:
                                  </label>
                                  <div className="grid grid-cols-2 gap-1">
                                    {(
                                      [
                                        { id: '', label: 'No Stamp' },
                                        { id: 'approved', label: '✅ Approved' },
                                        { id: 'ready_for_shoot', label: '🎬 Ready' },
                                        { id: 'in_review', label: '🔍 In Review' },
                                        { id: 'revision_needed', label: '⚠️ Revision' },
                                      ] as const
                                    ).map((opt) => (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setComposerApprovalStamp(opt.id as any)}
                                        className={`px-1.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer text-center truncate ${
                                          composerApprovalStamp === opt.id
                                            ? 'bg-[#0052CC] text-white border-[#0052CC]'
                                            : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--txt-2)]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Text Input Area (WhatsApp rounded capsule) */}
                      <div
                        className={`flex-1 min-w-0 rounded-2xl border px-3 py-1.5 min-h-[38px] max-h-28 overflow-y-auto flex items-center ${
                          darkMode
                            ? 'bg-[#0D1117] border-[#30363D]'
                            : 'bg-[#FAFBFC] border-[#DFE1E6]'
                        }`}
                      >
                        <textarea
                          ref={mobileComposerTextareaRef}
                          rows={1}
                          value={composerText}
                          onChange={(e) => {
                            const val = e.target.value;
                            const pos = e.target.selectionStart ?? val.length;
                            updateComposerTextWithDraft(val);
                            setComposerCursorPos(pos);
                            setMentionHighlightIdx(0);
                            setMentionDismissedForQuery(null);
                            setHashTagHighlightIdx(0);
                            setHashTagDismissedForQuery(null);
                          }}
                          onClick={(e) => {
                            setComposerCursorPos(
                              (e.target as HTMLTextAreaElement).selectionStart ?? composerText.length
                            );
                          }}
                          onKeyUp={(e) => {
                            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                              setComposerCursorPos(
                                (e.target as HTMLTextAreaElement).selectionStart ?? composerText.length
                              );
                            }
                          }}
                          onKeyDown={(e) => {
                            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                              e.preventDefault();
                              insertComposerFormatting('bold');
                              return;
                            }
                            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
                              e.preventDefault();
                              insertComposerFormatting('italic');
                              return;
                            }
                            if (composerMentionState.active) {
                              if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setMentionHighlightIdx(
                                  (prev) => (prev + 1) % composerMentionState.suggestions.length
                                );
                                return;
                              }
                              if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setMentionHighlightIdx((prev) =>
                                  prev <= 0 ? composerMentionState.suggestions.length - 1 : prev - 1
                                );
                                return;
                              }
                              if (e.key === 'Enter' || e.key === 'Tab') {
                                e.preventDefault();
                                const chosen =
                                  composerMentionState.suggestions[
                                    Math.min(
                                      mentionHighlightIdx,
                                      composerMentionState.suggestions.length - 1
                                    )
                                  ];
                                if (chosen) handleSelectComposerMention(chosen);
                                return;
                              }
                              if (e.key === 'Escape') {
                                e.preventDefault();
                                setMentionDismissedForQuery(
                                  `${composerMentionState.startIndex}:${composerMentionState.query}`
                                );
                                return;
                              }
                            }
                            if (composerHashTagState.active) {
                              if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setHashTagHighlightIdx(
                                  (prev) => (prev + 1) % composerHashTagState.suggestions.length
                                );
                                return;
                              }
                              if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setHashTagHighlightIdx((prev) =>
                                  prev <= 0 ? composerHashTagState.suggestions.length - 1 : prev - 1
                                );
                                return;
                              }
                              if (e.key === 'Enter' || e.key === 'Tab') {
                                e.preventDefault();
                                const chosen =
                                  composerHashTagState.suggestions[
                                    Math.min(
                                      hashTagHighlightIdx,
                                      composerHashTagState.suggestions.length - 1
                                    )
                                  ];
                                if (chosen) handleSelectComposerHashTag(chosen);
                                return;
                              }
                              if (e.key === 'Escape') {
                                e.preventDefault();
                                setHashTagDismissedForQuery(
                                  `${composerHashTagState.startIndex}:${composerHashTagState.query}`
                                );
                                return;
                              }
                            }
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                          placeholder={
                            replyingToMessage ? 'Reply to message...' : 'Message (@ crew, # tag)...'
                          }
                          className={`w-full bg-transparent focus:outline-none text-[13px] resize-none leading-relaxed ${
                            darkMode
                              ? 'text-[#F0F6FC] placeholder:text-[#8B949E]'
                              : 'text-[#172B4D] placeholder:text-[#6B778C]'
                          }`}
                        />
                      </div>

                      {/* Format Button (Aa) */}
                      <button
                        type="button"
                        data-testid="mobile-chat-format-btn"
                        onClick={() => setShowComposerFormatBar((v) => !v)}
                        title="Toggle Text Formatting (Aa)"
                        aria-label="Toggle Text Formatting"
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                          showComposerFormatBar
                            ? 'bg-[#0052CC] text-white'
                            : darkMode
                            ? 'bg-[#21262D] text-[#C9D1D9] border border-[#30363D]'
                            : 'bg-[#EBECF0] text-[#42526E] hover:bg-[#DFE1E6]'
                        }`}
                      >
                        <Type size={16} />
                      </button>

                      {/* Send Button (WhatsApp-style round button) */}
                      <button
                        type="submit"
                        data-testid="mobile-chat-send-btn"
                        title="Send Message"
                        aria-label="Send Message"
                        className="w-9 h-9 rounded-full bg-[#0052CC] hover:bg-[#0747A6] active:scale-95 text-white flex items-center justify-center shrink-0 shadow-sm transition-all cursor-pointer p-0"
                      >
                        <Send size={16} className="shrink-0" />
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div
                  data-testid="chat-composer-readonly-banner"
                  className="p-3 rounded-xl bg-[#F4F5F7] border border-[#DFE1E6] text-center text-[12px] text-[#5E6C84] flex items-center justify-center gap-2"
                >
                  <Lock size={14} className="text-[#DE350B]" />
                  <span>
                    {activeDmInactiveReason
                      ? `This user account is ${
                          activeDmInactiveReason === 'expired' ? 'expired' : 'disabled'
                        }. You are viewing past Direct Message history (read-only).`
                      : isGuestUser
                      ? 'Guest accounts have read-only access to permitted channels.'
                      : activeChannel.isAnnouncementOnly
                      ? 'Only the Master Producer can post in #studio-announcements. You can react with emojis above.'
                      : 'This channel is currently frozen by the Master Producer.'}
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Empty State when no DM is initiated in Chats mode */
          <div
            data-testid="chat-empty-dm-state"
            className={`${
              mobileViewStage === 'conversation' ? 'flex w-full' : 'hidden'
            } md:flex flex-1 flex-col items-center justify-center p-8 text-center ${
              darkMode ? 'bg-[#0D1117] text-[#C9D1D9]' : 'bg-white text-[#172B4D]'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center mb-3 shadow-xs">
              <MessageSquare size={26} />
            </div>
            <h3 className="text-[15px] font-bold">
              {railMode === 'chat'
                ? 'No Direct Messages Initiated Yet'
                : 'No Channel Selected'}
            </h3>
            <p className="text-[12px] text-[#6B778C] max-w-sm mt-1">
              {railMode === 'chat'
                ? 'No user list is displayed until a chat is initiated. Click + New DM to select a user and start a 1-on-1 Direct Message.'
                : 'Select a Team Group or Channel from the left sidebar.'}
            </p>
            <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">
              {mobileViewStage === 'conversation' && (
                <button
                  type="button"
                  onClick={() => setMobileViewStage('list')}
                  className="md:hidden px-3.5 py-2 rounded-xl border border-[#DFE1E6] bg-white text-[#172B4D] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  <span>Back to Chats</span>
                </button>
              )}
              {railMode === 'chat' && (
                <button
                  type="button"
                  onClick={() => {
                    setCreateChannelType('dm');
                    setDmModalTab('active');
                    setDmTargetUserId(
                      resolveDefaultDmTargetUserId(
                        currentUserId,
                        teamUsers,
                        permissionPresets
                      )
                    );
                    setShowCreateChannelModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer fs-btn-pop"
                >
                  <Plus size={14} />
                  <span>+ New DM</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Right Collapsible Channel Info Drawer (Slide-Over Sheet on Mobile; Side-by-Side Column on Desktop) */}
        {showChannelDetailsDrawer && activeChannel && (
          <div
            onClick={() => setShowChannelDetailsDrawer(false)}
            className="fs-anim-backdrop fixed inset-0 z-50 bg-black/50 flex justify-end md:static md:inset-auto md:z-auto md:bg-transparent shrink-0"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`fs-anim-drawer-r md:fs-inspector-glide w-72 h-full border-l p-4 flex flex-col gap-4 overflow-y-auto shrink-0 ${
                darkMode
                  ? 'bg-[#161B22] border-[#30363D] text-[#C9D1D9]'
                  : 'bg-white border-[#DFE1E6] text-[#172B4D]'
              }`}
            >
              <div
                className={`flex items-center justify-between border-b pb-2.5 ${
                  darkMode ? 'border-[#30363D]' : 'border-[#DFE1E6]'
                }`}
              >
                <h3
                  className={`text-[13px] font-bold ${
                    darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                  }`}
                >
                  Channel Overview
                </h3>
                <button
                  type="button"
                  onClick={() => setShowChannelDetailsDrawer(false)}
                  className="text-[#6B778C] hover:text-[#172B4D]"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="space-y-2 text-[12px]">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#6B778C]">Channel Name</div>
                  <div
                    className={`font-bold ${
                      darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                    }`}
                  >
                    {formatChatChannelDisplayName(
                      activeChannel,
                      currentUserId,
                      currentActorLabel,
                      teamUsers
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#6B778C]">Type</div>
                  <div
                    className={`capitalize font-semibold ${
                      darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
                    }`}
                  >
                    {activeChannel.type === 'dm' ? 'Direct Message' : activeChannel.type}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#6B778C]">Created By</div>
                  <div className={darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'}>
                    {stripChatUserIdentifier(activeChannel.createdBy)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#6B778C]">Members</div>
                  <div
                    data-testid="channel-overview-members"
                    className={darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'}
                  >
                    {formatChatChannelMembersDisplay(activeChannel, teamUsers)}
                  </div>
                </div>
              </div>

              {isMasterAdmin && (
                <div
                  className={`p-3 rounded-xl border space-y-2.5 ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D]'
                      : 'bg-[#F4F5F7] border-[#DFE1E6]'
                  }`}
                >
                  <div
                    className={`text-[11px] font-bold flex items-center gap-1.5 ${
                      darkMode ? 'text-[#F0F6FC]' : 'text-[#172B4D]'
                    }`}
                  >
                    <Shield size={13} className="text-[#0052CC]" />
                    <span>Master Admin Channel Controls</span>
                  </div>
                  <label
                    className={`flex items-center justify-between text-[11px] cursor-pointer ${
                      darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
                    }`}
                  >
                    <span>Allow Guest Read-Only</span>
                    <input
                      type="checkbox"
                      checked={Boolean(activeChannel.allowGuestRead)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onUpdateArchive((prev) => ({
                          ...prev,
                          channels: prev.channels.map((c) =>
                            c.id === activeChannel.id
                              ? { ...c, allowGuestRead: checked }
                              : c
                          ),
                        }));
                      }}
                    />
                  </label>
                  <label
                    className={`flex items-center justify-between text-[11px] cursor-pointer ${
                      darkMode ? 'text-[#C9D1D9]' : 'text-[#42526E]'
                    }`}
                  >
                    <span>Master Broadcast Only</span>
                    <input
                      type="checkbox"
                      checked={Boolean(activeChannel.isAnnouncementOnly)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onUpdateArchive((prev) => ({
                          ...prev,
                          channels: prev.channels.map((c) =>
                            c.id === activeChannel.id
                              ? { ...c, isAnnouncementOnly: checked }
                              : c
                          ),
                        }));
                      }}
                    />
                  </label>

                  {activeChannel.type !== 'dm' && (
                    <button
                      type="button"
                      data-testid="btn-drawer-edit-channel"
                      onClick={() => handleOpenEditChannelModal(activeChannel)}
                      className="w-full py-1.5 rounded-lg bg-[#DEEBFF] hover:bg-[#B3D4FF] text-[#0052CC] text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 size={12} />
                      <span>Edit Group Name &amp; Users</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="btn-drawer-delete-channel"
                    onClick={() => setChannelPendingDelete(activeChannel)}
                    className="w-full py-1.5 rounded-lg bg-[#FFEBE6] hover:bg-[#FFBDAD] text-[#DE350B] text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={12} />
                    <span>Delete Group / Channel</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal 1: Create New Group / Channel or Direct Message */}
      {showCreateChannelModal && (
        <ModalPortal>
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4 fs-anim-backdrop">
          <div className="bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-[#DFE1E6] w-full max-w-md max-h-[90vh] overflow-y-auto fs-sheet-mobile">
            <MobileSheetHandle />
            <div className="px-5 py-4 border-b border-[#DFE1E6] flex items-center justify-between bg-[#FAFBFC]">
              <h3 className="text-[15px] font-bold text-[#172B4D]">
                {createChannelType === 'dm'
                  ? 'Start 1-on-1 Direct Message'
                  : 'Create Team Group Chat / Channel'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowCreateChannelModal(false)}
                className="text-[#6B778C] hover:text-[#172B4D] fs-btn-pop"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateChannelSubmit} className="p-5 space-y-4">
              {isMasterAdmin && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateChannelType('custom')}
                    className={`flex-1 py-1.5 rounded-lg text-[12px] font-bold border fs-btn-pop ${
                      createChannelType === 'custom'
                        ? 'bg-[#DEEBFF] border-[#0052CC] text-[#0052CC]'
                        : 'bg-white border-[#DFE1E6] text-[#42526E]'
                    }`}
                  >
                    Team Group Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreateChannelType('dm');
                      setDmModalTab('active');
                      setDmTargetUserId(
                        resolveDefaultDmTargetUserId(
                          currentUserId,
                          teamUsers,
                          permissionPresets
                        )
                      );
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-[12px] font-bold border fs-btn-pop ${
                      createChannelType === 'dm'
                        ? 'bg-[#DEEBFF] border-[#0052CC] text-[#0052CC]'
                        : 'bg-white border-[#DFE1E6] text-[#42526E]'
                    }`}
                  >
                    Direct Message (DM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateChannelType('announcement')}
                    className={`flex-1 py-1.5 rounded-lg text-[12px] font-bold border fs-btn-pop ${
                      createChannelType === 'announcement'
                        ? 'bg-[#DEEBFF] border-[#0052CC] text-[#0052CC]'
                        : 'bg-white border-[#DFE1E6] text-[#42526E]'
                    }`}
                  >
                    Notice Board
                  </button>
                </div>
              )}

              {createChannelType === 'dm' ? (
                <div className="space-y-3">
                  <div className="text-[12px] font-bold text-[#172B4D]">
                    Select Crew Member / Producer to Message
                  </div>

                  {/* Active | Inactive Tabs + Strictly Created & Chat-Enabled Workspace Users */}
                  {(() => {
                    type DmContactRow = {
                      userId: string;
                      displayName: string;
                      role: string;
                      status: 'active' | 'inactive';
                      inactiveReason?: 'expired' | 'disabled';
                      existingDmChannel?: TeamChatChannel;
                    };

                    const findExistingDmForUid = (uid: string): TeamChatChannel | undefined => {
                      const upper = uid.trim().toUpperCase();
                      return (archive.channels || []).find(
                        (c) =>
                          c.type === 'dm' &&
                          !(archive.deletedChannelIds || []).includes(c.id) &&
                          getChatDmCounterpartUserId(c, cleanUidUpper) === upper
                      );
                    };

                    const activeContacts: DmContactRow[] = [];
                    const inactiveContacts: DmContactRow[] = [];
                    const seenUserIds = new Set<string>();

                    if (cleanUidUpper !== 'MASTER-01' && !isMasterAdmin) {
                      seenUserIds.add('MASTER-01');
                      activeContacts.push({
                        userId: 'MASTER-01',
                        displayName: 'Dhinakaran',
                        role: 'Master Producer',
                        status: 'active',
                        existingDmChannel: findExistingDmForUid('MASTER-01'),
                      });
                    }

                    teamUsers.forEach((u) => {
                      const uid = (u.userId || '').trim().toUpperCase();
                      if (
                        !uid ||
                        uid === 'MASTER-01' ||
                        seenUserIds.has(uid) ||
                        isSelfChatWorkspaceUser(u, currentUserId, currentActorLabel, isMasterAdmin)
                      ) {
                        return;
                      }
                      const eligibility = evaluateUserChatDmEligibility(u, permissionPresets);
                      // Anyone whose chat access is hidden is completely excluded from BOTH Active and Inactive tabs
                      if (!eligibility.eligibleForChat) return;

                      seenUserIds.add(uid);
                      const row: DmContactRow = {
                        userId: u.userId,
                        displayName: u.displayName.trim(),
                        role: u.role || 'Team Member',
                        status: eligibility.status === 'active' ? 'active' : 'inactive',
                        inactiveReason: eligibility.inactiveReason,
                        existingDmChannel: findExistingDmForUid(uid),
                      };
                      if (row.status === 'active') {
                        activeContacts.push(row);
                      } else {
                        inactiveContacts.push(row);
                      }
                    });

                    const visibleContacts =
                      dmModalTab === 'active' ? activeContacts : inactiveContacts;

                    return (
                      <div className="space-y-2.5">
                        {/* Active | Inactive Tab Switcher */}
                        <div
                          role="tablist"
                          aria-label="Direct Message user status"
                          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F5F7] border border-[#DFE1E6]"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={dmModalTab === 'active'}
                            data-testid="dm-modal-tab-active"
                            onClick={() => setDmModalTab('active')}
                            className={`py-1.5 px-2.5 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              dmModalTab === 'active'
                                ? 'bg-white text-[#006644] border border-[#00875A] shadow-xs'
                                : 'text-[#5E6C84] hover:text-[#172B4D] border border-transparent'
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-[#00875A]" />
                            <span>Active</span>
                            <span className="px-1.5 py-0.2 rounded-full bg-[#E3FCEF] text-[#006644] text-[10px]">
                              {activeContacts.length}
                            </span>
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={dmModalTab === 'inactive'}
                            data-testid="dm-modal-tab-inactive"
                            onClick={() => setDmModalTab('inactive')}
                            className={`py-1.5 px-2.5 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              dmModalTab === 'inactive'
                                ? 'bg-white text-[#BF2600] border border-[#DE350B] shadow-xs'
                                : 'text-[#5E6C84] hover:text-[#172B4D] border border-transparent'
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-[#DE350B]" />
                            <span>Inactive</span>
                            <span className="px-1.5 py-0.2 rounded-full bg-[#FFEBE6] text-[#BF2600] text-[10px]">
                              {inactiveContacts.length}
                            </span>
                          </button>
                        </div>

                        {visibleContacts.length === 0 ? (
                          <div
                            data-testid={`dm-modal-empty-${dmModalTab}`}
                            className="px-4 py-6 rounded-xl border border-dashed border-[#DFE1E6] bg-[#FAFBFC] text-center text-[12px] text-[#6B778C]"
                          >
                            {dmModalTab === 'active'
                              ? 'No active chat-enabled workspace users available to message yet.'
                              : 'No expired or disabled chat-enabled users found.'}
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                            {visibleContacts.map((contact) => {
                              const isActiveUser = contact.status === 'active';
                              const hasHistory = Boolean(contact.existingDmChannel);
                              const canClick = isActiveUser || hasHistory;
                              return (
                                <button
                                  key={`dm-modal-user-${contact.userId}`}
                                  type="button"
                                  disabled={!canClick}
                                  data-testid={`dm-modal-user-${contact.userId}`}
                                  data-dm-status={contact.status}
                                  onClick={() => {
                                    if (isActiveUser) {
                                      openOrCreateDirectMessageWithUser(contact.userId);
                                    } else if (contact.existingDmChannel) {
                                      openExistingDirectMessageChannel(contact.existingDmChannel);
                                    }
                                  }}
                                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border-2 text-left transition-all ${
                                    isActiveUser
                                      ? 'border-[#00875A] bg-[#E3FCEF]/30 hover:bg-[#E3FCEF]/65 text-[#172B4D] cursor-pointer'
                                      : canClick
                                      ? 'border-[#DE350B] bg-[#FFEBE6]/35 hover:bg-[#FFEBE6]/65 text-[#172B4D] cursor-pointer'
                                      : 'border-[#DE350B]/80 bg-[#FFEBE6]/25 text-[#5E6C84] opacity-75 cursor-not-allowed'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 ${
                                        isActiveUser ? 'bg-[#00875A]' : 'bg-[#DE350B]'
                                      }`}
                                    >
                                      <UserIcon size={13} />
                                    </span>
                                    <div className="min-w-0">
                                      <div className="text-[12px] font-bold truncate flex items-center gap-1.5">
                                        <span className="truncate">{contact.displayName}</span>
                                        <span className="font-mono text-[10px] text-[#0052CC] shrink-0">
                                          ({contact.userId})
                                        </span>
                                        {!isActiveUser && (
                                          <span className="px-1.5 py-0.2 rounded bg-[#FFEBE6] text-[#DE350B] text-[9.5px] font-bold shrink-0">
                                            {contact.inactiveReason === 'expired'
                                              ? 'Expired'
                                              : 'Disabled'}
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[10.5px] text-[#6B778C] truncate">
                                        {contact.role}
                                      </div>
                                    </div>
                                  </div>
                                  <span
                                    className={`text-[11px] font-bold shrink-0 ml-2 ${
                                      isActiveUser
                                        ? 'text-[#006644]'
                                        : hasHistory
                                        ? 'text-[#BF2600]'
                                        : 'text-[#6B778C]'
                                    }`}
                                  >
                                    {isActiveUser
                                      ? 'Message →'
                                      : hasHistory
                                      ? 'Open History →'
                                      : 'No History'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[12px] font-bold text-[#172B4D] mb-1">
                      Channel / Group Name
                    </label>
                    <input
                      type="text"
                      value={newChannelName}
                      onChange={(e) => setNewChannelName(e.target.value)}
                      data-testid="input-new-channel-name"
                      placeholder="e.g. stunts-coordination or vfx-review-unit"
                      className="w-full px-3 py-2 rounded-lg border border-[#DFE1E6] text-[13px] text-[#172B4D]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#172B4D] mb-1">
                      Purpose / Description
                    </label>
                    <input
                      type="text"
                      value={newChannelDesc}
                      onChange={(e) => setNewChannelDesc(e.target.value)}
                      placeholder="What is this group chat coordinating?"
                      className="w-full px-3 py-2 rounded-lg border border-[#DFE1E6] text-[13px] text-[#172B4D]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#172B4D] mb-1">
                      Badge Color
                    </label>
                    <div className="flex items-center gap-2">
                      {CHANNEL_COLORS.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setNewChannelColor(col)}
                          className={`w-6 h-6 rounded-full border-2 fs-btn-pop ${
                            newChannelColor === col ? 'border-[#172B4D] scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="flex items-center gap-2 text-[12px] font-semibold text-[#172B4D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newChannelAllMembers}
                        onChange={(e) => setNewChannelAllMembers(e.target.checked)}
                      />
                      <span>Include all active Studio Team Users</span>
                    </label>

                    {!newChannelAllMembers && teamUsers.length > 0 && (
                      <div className="p-2.5 rounded-lg bg-[#F4F5F7] border border-[#DFE1E6] max-h-36 overflow-y-auto space-y-1.5">
                        {teamUsers.map((u) => (
                          <label
                            key={u.userId}
                            className="flex items-center gap-2 text-[11px] text-[#172B4D] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={newChannelMemberIds.includes(u.userId)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setNewChannelMemberIds((p) => [...p, u.userId]);
                                } else {
                                  setNewChannelMemberIds((p) =>
                                    p.filter((id) => id !== u.userId)
                                  );
                                }
                              }}
                            />
                            <span>
                              {u.displayName} ({u.userId})
                            </span>
                          </label>
                        ))}
                      </div>
                    )}

                    <label className="flex items-center gap-2 text-[12px] text-[#42526E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newChannelAllowGuestRead}
                        onChange={(e) => setNewChannelAllowGuestRead(e.target.checked)}
                      />
                      <span>Allow Guest Accounts read-only view</span>
                    </label>
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DFE1E6]">
                <button
                  type="button"
                  onClick={() => setShowCreateChannelModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#DFE1E6] text-[12px] font-semibold text-[#42526E] fs-btn-pop"
                >
                  Cancel
                </button>
                {createChannelType !== 'dm' && (
                  <button
                    type="submit"
                    data-testid="btn-confirm-create-channel"
                    className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[12px] font-bold fs-btn-pop"
                  >
                    Create Group / Channel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Modal 1B: Admin Edit Group / Channel Name & Add/Remove Users */}
      {isMasterAdmin && editingChannelTarget && (
        <div
          data-testid="edit-channel-modal"
          className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4 fs-anim-backdrop"
        >
          <div className="bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-[#DFE1E6] w-full max-w-md max-h-[90vh] overflow-y-auto fs-sheet-mobile">
            <MobileSheetHandle />
            <div className="px-5 py-4 border-b border-[#DFE1E6] flex items-center justify-between bg-[#FAFBFC]">
              <div>
                <h3 className="text-[15px] font-bold text-[#172B4D]">
                  Edit Group / Channel &amp; Members
                </h3>
                <p className="text-[11px] text-[#5E6C84]">
                  Rename group or add/remove users from this channel
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingChannelTarget(null)}
                className="text-[#6B778C] hover:text-[#172B4D]"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEditedChannel} className="p-5 space-y-4">
              <div>
                <label className="block text-[12px] font-bold text-[#172B4D] mb-1">
                  Group / Channel Name
                </label>
                <input
                  type="text"
                  value={editChannelName}
                  onChange={(e) => setEditChannelName(e.target.value)}
                  data-testid="input-edit-channel-name"
                  placeholder="Enter group or channel name"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFE1E6] text-[13px] text-[#172B4D]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#172B4D] mb-1">
                  Purpose / Description
                </label>
                <input
                  type="text"
                  value={editChannelDesc}
                  onChange={(e) => setEditChannelDesc(e.target.value)}
                  data-testid="input-edit-channel-desc"
                  placeholder="Group description"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFE1E6] text-[13px] text-[#172B4D]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#172B4D] mb-1">
                  Badge Color
                </label>
                <div className="flex items-center gap-2">
                  {CHANNEL_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setEditChannelColor(col)}
                      className={`w-6 h-6 rounded-full border-2 fs-btn-pop ${
                        editChannelColor === col
                          ? 'border-[#172B4D] scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-[#172B4D]">
                    Group Members (Add / Remove Users)
                  </span>
                </div>

                <label className="flex items-center gap-2 text-[12px] font-semibold text-[#172B4D] cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="checkbox-edit-all-members"
                    checked={editChannelAllMembers}
                    onChange={(e) => setEditChannelAllMembers(e.target.checked)}
                  />
                  <span>All Studio Team Users (ALL)</span>
                </label>

                {!editChannelAllMembers && (
                  <div className="p-2.5 rounded-xl bg-[#F4F5F7] border border-[#DFE1E6] max-h-44 overflow-y-auto space-y-1.5">
                    <div className="flex items-center justify-between px-2 py-1 rounded bg-white border border-[#DFE1E6] text-[11px] font-semibold text-[#172B4D]">
                      <span>Dhinakaran (MASTER-01 · Admin)</span>
                      <span className="text-[10px] font-bold text-[#0052CC]">Always Included</span>
                    </div>
                    {teamUsers.map((u) => {
                      const uidUpper = (u.userId || '').trim().toUpperCase();
                      const isMember = editChannelMemberIds.includes(uidUpper);
                      return (
                        <div
                          key={u.userId}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-[#DFE1E6] text-[11px]"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-[#172B4D]">
                              {stripChatUserIdentifier(u.displayName)}
                            </span>{' '}
                            <span className="font-mono text-[10px] text-[#6B778C]">
                              ({u.userId})
                            </span>
                          </div>
                          <button
                            type="button"
                            data-testid={`btn-toggle-group-member-${u.userId}`}
                            onClick={() => {
                              if (isMember) {
                                setEditChannelMemberIds((prev) =>
                                  prev.filter((id) => id !== uidUpper)
                                );
                              } else {
                                setEditChannelMemberIds((prev) =>
                                  Array.from(new Set([...prev, uidUpper]))
                                );
                              }
                            }}
                            className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${
                              isMember
                                ? 'bg-[#FFEBE6] text-[#DE350B] hover:bg-[#FFBDAD]'
                                : 'bg-[#DEEBFF] text-[#0052CC] hover:bg-[#B3D4FF]'
                            }`}
                          >
                            {isMember ? 'Remove' : '+ Add'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <label className="flex items-center gap-2 text-[12px] text-[#42526E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editChannelAllowGuestRead}
                    onChange={(e) => setEditChannelAllowGuestRead(e.target.checked)}
                  />
                  <span>Allow Guest Accounts read-only view</span>
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#DFE1E6]">
                <button
                  type="button"
                  data-testid="btn-delete-from-edit-modal"
                  onClick={() => setChannelPendingDelete(editingChannelTarget)}
                  className="px-3 py-2 rounded-lg bg-[#FFEBE6] hover:bg-[#FFBDAD] text-[#DE350B] text-[12px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Delete Group</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingChannelTarget(null)}
                    className="px-4 py-2 rounded-lg border border-[#DFE1E6] text-[12px] font-semibold text-[#42526E] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    data-testid="btn-save-edit-channel"
                    className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[12px] font-bold cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 1C: Admin Confirm Delete Group / Channel Popup */}
      {isMasterAdmin && channelPendingDelete && (
        <div
          data-testid="confirm-delete-channel-modal"
          className="fixed inset-0 z-50 bg-black/55 flex items-end md:items-center justify-center p-0 md:p-4 fs-anim-backdrop"
        >
          <div className="bg-white rounded-t-3xl md:rounded-2xl shadow-2xl border border-[#FFBDAD] w-full max-w-sm overflow-hidden fs-sheet-mobile">
            <MobileSheetHandle />
            <div className="px-5 py-4 border-b border-[#FFEBE6] bg-[#FFF8F6] flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#DE350B]">
                <AlertCircle size={18} />
                <h3 className="text-[14px] font-bold">
                  Confirm Delete {channelPendingDelete.type === 'dm' ? 'Direct Message' : 'Group / Channel'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setChannelPendingDelete(null)}
                className="text-[#6B778C] hover:text-[#172B4D]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-[12.5px] text-[#172B4D] leading-relaxed">
                Are you sure you want to delete{' '}
                <strong className="text-[#DE350B]">
                  {formatChatChannelDisplayName(
                    channelPendingDelete,
                    currentUserId,
                    currentActorLabel,
                    teamUsers
                  )}
                </strong>
                ?
              </p>
              <p className="text-[11px] text-[#5E6C84]">
                All messages and thread replies inside this{' '}
                {channelPendingDelete.type === 'dm' ? 'conversation' : 'group / channel'} will be removed.
              </p>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DFE1E6]">
                <button
                  type="button"
                  data-testid="btn-cancel-delete-channel"
                  onClick={() => setChannelPendingDelete(null)}
                  className="px-4 py-2 rounded-lg border border-[#DFE1E6] text-[12px] font-semibold text-[#42526E] hover:bg-[#F4F5F7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="btn-confirm-delete-channel"
                  onClick={handleConfirmDeleteChannel}
                  className="px-4 py-2 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Confirm Delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Right-Click Message Context Menu (Reply, Forward, Convert to Task, Pin, Remind me, Edit, Delete) */}
      {messageContextMenu && activeChannel && (
        <div
          data-testid="chat-message-context-menu"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: `${messageContextMenu.x}px`,
            top: `${messageContextMenu.y}px`,
          }}
          className={`w-52 rounded-xl border shadow-2xl py-1.5 z-50 text-[12px] fs-anim-modal ${
            darkMode
              ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
              : 'bg-white border-[#B3D4FF] text-[#172B4D]'
          }`}
        >
          <div
            className={`px-3 py-1 border-b text-[10px] font-bold uppercase tracking-wider flex items-center justify-between ${
              darkMode
                ? 'border-[#30363D] text-[#8B949E]'
                : 'border-[#F4F5F7] text-[#6B778C]'
            }`}
          >
            <span>Message Actions</span>
            <span className={darkMode ? 'text-[#58A6FF]' : 'text-[#0052CC]'}>
              {formatChatSenderDisplayName(
                messageContextMenu.message.senderName,
                messageContextMenu.message.senderId,
                currentUserId,
                currentActorLabel
              )}
            </span>
          </div>

          {canPost && (
            <button
              type="button"
              data-testid="ctx-action-reply"
              onClick={() => {
                const targetRoot =
                  messageContextMenu.parentMessage || messageContextMenu.message;
                setReplyingToMessage(targetRoot);
                setMessageContextMenu(null);
                setTimeout(() => {
                  composerTextareaRef.current?.focus();
                }, 20);
              }}
              className={`w-full px-3 py-1.5 text-left font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                darkMode
                  ? 'hover:bg-[#1E3A8A]/40 hover:text-[#58A6FF]'
                  : 'hover:bg-[#DEEBFF]/70 hover:text-[#0052CC]'
              }`}
            >
              <Reply size={13} className="text-[#0052CC]" />
              <span>Reply</span>
            </button>
          )}

          {!isGuestUser && (
            <button
              type="button"
              data-testid="ctx-action-forward"
              onClick={() => {
                setForwardingMessage(messageContextMenu.message);
                setMessageContextMenu(null);
              }}
              className={`w-full px-3 py-1.5 text-left font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                darkMode
                  ? 'hover:bg-[#1E3A8A]/40 hover:text-[#58A6FF]'
                  : 'hover:bg-[#DEEBFF]/70 hover:text-[#0052CC]'
              }`}
            >
              <Forward size={13} className="text-[#0052CC]" />
              <span>Forward to Chat…</span>
            </button>
          )}

          {!isGuestUser && (
            <button
              type="button"
              data-testid="ctx-action-convert-task"
              onClick={() => {
                const targetMsg = messageContextMenu.message;
                const createdTask = onConvertMessageToTask(targetMsg, activeChannel);
                onUpdateArchive((prev) => ({
                  ...prev,
                  messagesByChannel: {
                    ...prev.messagesByChannel,
                    [activeChannel.id]: (
                      prev.messagesByChannel[activeChannel.id] || []
                    ).map((m) =>
                      m.id === targetMsg.id
                        ? { ...m, convertedTaskId: createdTask.id }
                        : m
                    ),
                  },
                }));
                setMessageContextMenu(null);
              }}
              className="w-full px-3 py-1.5 text-left hover:bg-[#E3FCEF] hover:text-[#006644] font-semibold flex items-center gap-2 transition-colors"
            >
              <CheckSquare size={13} className="text-[#00875A]" />
              <span>Convert to Task</span>
            </button>
          )}

          {(isMasterAdmin || canPost) && (
            <button
              type="button"
              data-testid="ctx-action-pin"
              onClick={() => {
                const targetMsg = messageContextMenu.message;
                onUpdateArchive((prev) =>
                  togglePinTeamChatMessage(prev, activeChannel.id, targetMsg.id)
                );
                showNotification(
                  targetMsg.pinned
                    ? 'Message unpinned from channel.'
                    : 'Message pinned to channel.'
                );
                setMessageContextMenu(null);
              }}
              className="w-full px-3 py-1.5 text-left hover:bg-[#FFF0B3]/60 hover:text-[#B65C02] font-semibold flex items-center gap-2 transition-colors"
            >
              <Pin size={13} className="text-[#FF8B00]" />
              <span>{messageContextMenu.message.pinned ? 'Unpin' : 'Pin'}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="ctx-action-remind-me"
            onClick={() => {
              handleToggleReminder(messageContextMenu.message.id);
              setMessageContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#EAE6FF] hover:text-[#403294] font-semibold flex items-center gap-2 transition-colors"
          >
            <Bell size={13} className="text-[#6554C0]" />
            <span>
              {messageContextMenu.message.remindersByUser?.[currentActorLabel]
                ? 'Clear Reminder'
                : 'Remind me'}
            </span>
          </button>

          {(() => {
            const editDeleteWindow = canEditOrDeleteChatMessage(
              messageContextMenu.message,
              {
                isMasterAdmin,
                currentUserId,
                currentActorLabel,
              }
            );
            if (!editDeleteWindow.allowed) return null;
            return (
              <>
                {canPost && (
                  <button
                    type="button"
                    data-testid="ctx-action-edit"
                    onClick={() => {
                      const targetMsg = messageContextMenu.message;
                      setEditingMessageId(targetMsg.id);
                      setEditingMessageSubject(targetMsg.subject || '');
                      setEditingMessageText(targetMsg.text);
                      setEditingMessagePriority(targetMsg.priority || 'standard');
                      setEditingMessageStamp(targetMsg.approvalStamp || '');
                      setMessageContextMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-[#F4F5F7] font-semibold flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Edit3 size={13} className="text-[#42526E]" />
                      <span>Edit</span>
                    </span>
                    <span className="text-[10px] text-[#6B778C] font-medium">
                      {editDeleteWindow.remainingMinutes}m left
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="ctx-action-delete"
                  onClick={() => {
                    const targetMsg = messageContextMenu.message;
                    onUpdateArchive((prev) =>
                      deleteTeamChatMessage(prev, activeChannel.id, targetMsg.id)
                    );
                    showNotification('Message deleted.');
                    setMessageContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#FFEBE6] text-[#DE350B] font-semibold flex items-center justify-between gap-2 border-t border-[#F4F5F7] mt-0.5 pt-1.5 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Trash2 size={13} className="text-[#DE350B]" />
                    <span>Delete</span>
                  </span>
                  <span className="text-[10px] text-[#DE350B]/80 font-medium">
                    {editDeleteWindow.remainingMinutes}m left
                  </span>
                </button>
              </>
            );
          })()}
        </div>
      )}

      {/* Fullscreen Image Lightbox Preview Modal with Gallery Arrows & Download */}
      {lightboxImageUrl && (
        <div
          data-testid="chat-image-lightbox"
          onClick={() => {
            setLightboxImageUrl(null);
            setLightboxGallery(null);
          }}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 fs-anim-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[88vh] flex flex-col items-center fs-lightbox-in"
          >
            <div className="absolute -top-11 right-0 flex items-center gap-2">
              {lightboxGallery && lightboxGallery.images.length > 1 && (
                <span className="px-2.5 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold">
                  {lightboxGallery.index + 1} / {lightboxGallery.images.length}
                </span>
              )}
              <a
                href={lightboxImageUrl}
                download={`studio-chat-image-${Date.now()}.jpg`}
                className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1"
              >
                <Download size={13} /> Download
              </a>
              <button
                type="button"
                onClick={() => {
                  setLightboxImageUrl(null);
                  setLightboxGallery(null);
                }}
                className="w-8 h-8 rounded-full bg-white text-[#172B4D] shadow-lg flex items-center justify-center hover:bg-[#DE350B] hover:text-white cursor-pointer"
                aria-label="Close image preview"
              >
                <X size={16} />
              </button>
            </div>

            {lightboxGallery && lightboxGallery.images.length > 1 && (
              <>
                <button
                  type="button"
                  data-testid="btn-lightbox-prev"
                  aria-label="Previous image"
                  onClick={() => {
                    const prevIdx =
                      (lightboxGallery.index - 1 + lightboxGallery.images.length) %
                      lightboxGallery.images.length;
                    setLightboxGallery({ ...lightboxGallery, index: prevIdx });
                    setLightboxImageUrl(lightboxGallery.images[prevIdx]);
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  data-testid="btn-lightbox-next"
                  aria-label="Next image"
                  onClick={() => {
                    const nextIdx =
                      (lightboxGallery.index + 1) % lightboxGallery.images.length;
                    setLightboxGallery({ ...lightboxGallery, index: nextIdx });
                    setLightboxImageUrl(lightboxGallery.images[nextIdx]);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}

            <img
              src={lightboxImageUrl}
              alt="Chat full preview"
              className="max-w-full max-h-[80vh] rounded-xl object-contain shadow-2xl border border-white/20"
            />
          </div>
        </div>
      )}

      {/* Phase 1: Mobile Slide-Up ⋮ Bottom Sheet (Channel Tabs, Mute, Info, Chime, Edit/Delete) */}
      <MobileBottomDrawer
        open={Boolean(showMobileMoreSheet && activeChannel)}
        onClose={() => setShowMobileMoreSheet(false)}
        testId="chat-mobile-more-sheet"
        ariaLabel="Channel Options"
        usePortal={false}
        panelClassName={`p-4 pb-6 space-y-3 overflow-y-auto ${
          darkMode
            ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
            : 'bg-white border-[#DFE1E6] text-[#172B4D]'
        }`}
      >
        {activeChannel && (
          <>
            <div className="flex items-center justify-between">
              <div className="font-bold text-[13.5px] truncate">
                {formatChatChannelDisplayName(
                  activeChannel,
                  currentUserId,
                  currentActorLabel,
                  teamUsers
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowMobileMoreSheet(false)}
                aria-label="Close channel menu"
                className="p-1 rounded-lg text-[#6B778C] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  {
                    id: 'posts',
                    label: 'Posts',
                    count: (archive.messagesByChannel?.[activeChannel.id] || []).length,
                  },
                  {
                    id: 'files',
                    label: 'Files & Links',
                    count: channelSharedFilesAndRefs.length,
                  },
                  {
                    id: 'tasks',
                    label: 'Channel Tasks',
                    count: channelLinkedTasks.length,
                  },
                  {
                    id: 'pinned',
                    label: 'Pinned',
                    count: pinnedMessagesInChannel.length,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`mobile-sheet-tab-${tab.id}`}
                  onClick={() => {
                    setActiveChannelTab(tab.id);
                    setShowMobileMoreSheet(false);
                  }}
                  className={`px-3 py-2 rounded-xl border text-left text-[12px] font-bold flex items-center justify-between cursor-pointer ${
                    activeChannelTab === tab.id
                      ? 'bg-[#0052CC] border-[#0052CC] text-white'
                      : darkMode
                      ? 'bg-[#21262D] border-[#30363D] text-[#C9D1D9]'
                      : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#172B4D]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[10.5px] opacity-80">{tab.count}</span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5 pt-1 border-t border-[#DFE1E6]/40">
              <button
                type="button"
                onClick={() => {
                  const currentlyMuted = isChannelMutedForUser(
                    activeChannel,
                    currentUserId
                  );
                  onUpdateArchive((prev) =>
                    toggleMuteTeamChatChannel(prev, activeChannel.id, currentUserId)
                  );
                  showNotification(
                    currentlyMuted ? 'Chat notifications unmuted.' : 'Chat notifications muted.'
                  );
                  setShowMobileMoreSheet(false);
                }}
                className={`w-full px-3 py-2.5 rounded-xl border text-[12px] font-semibold flex items-center gap-2.5 cursor-pointer ${
                  darkMode
                    ? 'bg-[#21262D] border-[#30363D] text-[#F0F6FC]'
                    : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#172B4D]'
                }`}
              >
                {isChannelMutedForUser(activeChannel, currentUserId) ? (
                  <Bell size={15} className="text-[#00875A]" />
                ) : (
                  <BellOff size={15} className="text-[#DE350B]" />
                )}
                <span>
                  {isChannelMutedForUser(activeChannel, currentUserId)
                    ? 'Unmute Notifications for This Chat'
                    : 'Mute Notifications for This Chat'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMoreSheet(false);
                  setShowGlobalSearchModal(true);
                }}
                className={`w-full px-3 py-2.5 rounded-xl border text-[12px] font-semibold flex items-center gap-2.5 cursor-pointer ${
                  darkMode
                    ? 'bg-[#21262D] border-[#30363D] text-[#F0F6FC]'
                    : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#172B4D]'
                }`}
              >
                <Search size={15} className="text-[#0052CC]" />
                <span>Search Across All Chats &amp; Channels</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMoreSheet(false);
                  setShowChannelDetailsDrawer(true);
                }}
                className={`w-full px-3 py-2.5 rounded-xl border text-[12px] font-semibold flex items-center gap-2.5 cursor-pointer ${
                  darkMode
                    ? 'bg-[#21262D] border-[#30363D] text-[#F0F6FC]'
                    : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#172B4D]'
                }`}
              >
                <Info size={15} className="text-[#0052CC]" />
                <span>Channel Details &amp; Members</span>
              </button>

              {isMasterAdmin && activeChannel.type !== 'dm' && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMoreSheet(false);
                    handleOpenEditChannelModal(activeChannel);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl border text-[12px] font-semibold flex items-center gap-2.5 cursor-pointer ${
                    darkMode
                      ? 'bg-[#21262D] border-[#30363D] text-[#58A6FF]'
                      : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#0052CC]'
                  }`}
                >
                  <Edit3 size={15} />
                  <span>Edit Group / Manage Members</span>
                </button>
              )}

              {isMasterAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMoreSheet(false);
                    setChannelPendingDelete(activeChannel);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#FFBDAD] bg-[#FFEBE6]/70 text-[#DE350B] text-[12px] font-bold flex items-center gap-2.5 cursor-pointer"
                >
                  <Trash2 size={15} />
                  <span>Delete Channel / Chat</span>
                </button>
              )}
            </div>
          </>
        )}
      </MobileBottomDrawer>

      {/* Phase 2: Quick Crew Poll Creation Modal */}
      {showPollModal && (
        <ChatPollModal
          darkMode={darkMode}
          initialQuestion={pollInitialQuestion}
          onClose={() => {
            setShowPollModal(false);
            setPollInitialQuestion('');
          }}
          onSubmitPoll={handleSendCrewPoll}
        />
      )}

      {/* Phase 2: Forward Message Modal */}
      {forwardingMessage && (
        <ChatForwardModal
          darkMode={darkMode}
          sourceMessage={forwardingMessage}
          visibleChannels={visibleChannels}
          currentUserId={currentUserId}
          currentActorLabel={currentActorLabel}
          onClose={() => setForwardingMessage(null)}
          onForwardToChannel={handleForwardMessageConfirm}
        />
      )}

      {/* Phase 2: Global Studio Chat Search Modal (Ctrl+K) */}
      {showGlobalSearchModal && (
        <ChatGlobalSearchModal
          darkMode={darkMode}
          archive={archive}
          visibleChannels={visibleChannels}
          currentUserId={currentUserId}
          currentActorLabel={currentActorLabel}
          onClose={() => setShowGlobalSearchModal(false)}
          onJumpToMessage={(chanId, msgId) => jumpToChannelAndMessage(chanId, msgId)}
        />
      )}

      {/* Choose from Media Library Modal (+ Attach Menu on Desktop & Mobile) */}
      {showMediaLibraryPicker && (
        <ModalPortal>
          <div
            data-testid="chat-media-library-picker-modal"
            className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 fs-anim-backdrop"
            onClick={() => setShowMediaLibraryPicker(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-2xl max-h-[85vh] rounded-t-2xl sm:rounded-2xl border shadow-2xl overflow-hidden flex flex-col fs-anim-sheet sm:fs-anim-modal ${
                darkMode
                  ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                  : 'bg-white border-[#DFE1E6] text-[#172B4D]'
              }`}
            >
              <MobileSheetHandle />
              <div
                className={`px-4 sm:px-5 py-3.5 border-b flex items-center justify-between gap-2 ${
                  darkMode ? 'border-[#30363D]' : 'border-[#EBECF0]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#EAE6FF] text-[#403294] flex items-center justify-center shrink-0">
                    <FolderOpen size={16} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-bold truncate">
                      Choose File from Media Library
                    </h3>
                    <p className="text-[11px] text-[#6B778C] truncate">
                      Attach project images, PDFs, call sheets, or Drive assets directly into chat
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="btn-close-media-library-picker"
                  onClick={() => setShowMediaLibraryPicker(false)}
                  className="p-1.5 rounded-lg text-[#6B778C] hover:text-[#172B4D] hover:bg-[#F4F5F7] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div
                className={`px-4 sm:px-5 py-3 border-b space-y-2 ${
                  darkMode ? 'border-[#30363D] bg-[#0D1117]/60' : 'border-[#EBECF0] bg-[#FAFBFC]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    data-testid="media-picker-project-select"
                    value={mediaPickerProjectId}
                    onChange={(e) => setMediaPickerProjectId(e.target.value)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold ${
                      darkMode
                        ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                        : 'bg-white border-[#DFE1E6] text-[#172B4D]'
                    }`}
                  >
                    <option value="all">
                      All Projects ({mediaLibraryCatalog.length}{' '}
                      {mediaLibraryCatalog.length === 1 ? 'file' : 'files'})
                    </option>
                    {accessibleProjectsForRefs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>

                  <div className="relative flex-1 min-w-[180px]">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B778C]"
                    />
                    <input
                      type="text"
                      data-testid="media-picker-search-input"
                      value={mediaPickerSearch}
                      onChange={(e) => setMediaPickerSearch(e.target.value)}
                      placeholder="Search media files, folders, tags..."
                      className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-[12px] focus:outline-none focus:border-[#0052CC] ${
                        darkMode
                          ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                          : 'bg-white border-[#DFE1E6] text-[#172B4D]'
                      }`}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      { id: 'all', label: 'All Files' },
                      { id: 'image', label: 'Images' },
                      { id: 'doc', label: 'Docs & PDFs' },
                      { id: 'media', label: 'Audio / Video' },
                      { id: 'link', label: 'Links' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMediaPickerTypeFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        mediaPickerTypeFilter === f.id
                          ? 'bg-[#0052CC] text-white'
                          : darkMode
                          ? 'bg-[#21262D] text-[#C9D1D9] hover:bg-[#30363D]'
                          : 'bg-[#EBECF0] text-[#42526E] hover:bg-[#DFE1E6]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                {filteredMediaLibraryCatalog.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <FolderOpen size={28} className="mx-auto text-[#97A0AF]" />
                    <div className="text-[13px] font-bold">No Media Library files found</div>
                    <p className="text-[11px] text-[#6B778C] max-w-sm mx-auto">
                      Upload files or save links inside Plan → Media Library for any project to send them directly in chat.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredMediaLibraryCatalog.map(({ asset, projectId, projectName }) => {
                      const thumbSrc =
                        asset.thumbnailUrl ||
                        (asset.url && asset.url.startsWith('data:image/') ? asset.url : undefined);
                      return (
                        <button
                          key={`${projectId}-${asset.id}`}
                          type="button"
                          data-testid={`media-picker-item-${asset.id}`}
                          onClick={() =>
                            handleAttachMediaLibraryAsset(asset, projectId, projectName)
                          }
                          className={`p-2.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer group ${
                            darkMode
                              ? 'bg-[#0D1117] border-[#30363D] hover:border-[#58A6FF] hover:bg-[#161B22]'
                              : 'bg-[#FAFBFC] border-[#DFE1E6] hover:border-[#0052CC] hover:bg-[#DEEBFF]/35'
                          }`}
                        >
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#DFE1E6] bg-white flex items-center justify-center shrink-0">
                            {thumbSrc ? (
                              <img
                                src={thumbSrc}
                                alt={asset.title}
                                className="w-full h-full object-cover"
                              />
                            ) : asset.kind === 'image' ? (
                              <ImageIcon size={20} className="text-[#0052CC]" />
                            ) : (
                              <FileText size={20} className="text-[#403294]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[12px] font-bold truncate group-hover:text-[#0052CC]">
                              {asset.title}
                            </div>
                            <div className="text-[10px] text-[#6B778C] truncate mt-0.5">
                              {projectName} · {asset.category}
                            </div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="px-1.5 py-0.2 rounded bg-[#EAE6FF] text-[#403294] text-[9px] font-bold uppercase">
                                {asset.fileType || asset.kind || 'file'}
                              </span>
                              {asset.fileMeta && (
                                <span className="text-[9.5px] text-[#6B778C] truncate">
                                  {asset.fileMeta}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="px-2 py-1 rounded-lg bg-[#0052CC] text-white text-[10px] font-bold shrink-0">
                            Attach
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
