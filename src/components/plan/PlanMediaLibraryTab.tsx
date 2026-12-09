import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Upload,
  Link2,
  Search,
  LayoutGrid,
  List,
  Download,
  Trash2,
  Star,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  Cloud,
  CloudUpload,
  HardDrive,
  ArrowUpDown,
  SlidersHorizontal,
  X,
  Pencil,
  FolderInput,
  Eye,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Archive,
  Loader2,
  Check,
  Clock,
  FolderTree,
  AlertTriangle,
  Layers,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { MobileThreeDotMenu } from './MobileThreeDotMenu';
import type { Project } from '../../utils/studioLogic';
import {
  MEDIA_APPROVAL_STATUSES,
  type MediaApprovalStatus,
  type PlanMediaAsset,
} from '../../utils/planLogic';
import {
  DEFAULT_MEDIA_AUTO_BACKUP_STATE,
  EXPLORER_FILE_TYPE_OPTIONS,
  buildBreadcrumbs,
  buildFolderTreeNodes,
  classifyPendingAssetsAvailability,
  collectAllFolderPaths,
  detectExplorerFileType,
  ensureFileNameWithExtension,
  evaluate12HourMediaAutoBackupSchedule,
  filterAndSortMediaAssets,
  filterAssetsByQuickView,
  formatFileSize,
  formatMediaAutoBackupActivitySummary,
  getChildFoldersForPath,
  getFolderBaseName,
  getParentFolderPath,
  getPendingAssetAvailability,
  getFileTypeBadgeSpec,
  isAssetPendingDrivePush,
  isInsideFolder,
  joinFolderPath,
  mapExplorerTypeToLegacyKind,
  mapFolderToCategory,
  normalizeFolderPath,
  normalizeFolderSegment,
  reconcileDriveMediaSync,
  renameFolderPathPrefix,
  resolveAssetFileType,
  resolveAssetFolderPath,
  type ExplorerFileType,
  type ExplorerQuickView,
  type MediaAutoBackupState,
  type MediaFolderRecord,
  type MediaFolderTreeNode,
  type MediaSortDir,
  type MediaSortField,
} from '../../utils/mediaExplorerLogic';
import {
  DRIVE_SESSION_CHANGE_EVENT,
  downloadDriveMediaFileBlob,
  ensureProjectMediaDriveFolder,
  getAccessToken,
  getDriveSessionStatus,
  listProjectMediaDriveItems,
  moveDriveMediaItemToProjectFolder,
  renameDriveMediaItem,
  trashDriveMediaItem,
  uploadFileToProjectMediaDrive,
  type DriveSessionStatus,
} from '../../services/googleDriveSync';
import {
  checkLocalMediaBlobsAvailability,
  deleteLocalMediaBlob,
  deleteServerMediaVaultBlob,
  getLocalMediaBlob,
  putLocalMediaBlob,
} from '../../services/mediaLocalVault';
import {
  MediaExplorerLightbox,
  renderExplorerTypeIcon,
} from './MediaExplorerLightbox';
import { MediaExplorerInspector } from './MediaExplorerInspector';
import { MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface PlanMediaLibraryTabProps {
  project: Project;
  assets: PlanMediaAsset[];
  customFolders: MediaFolderRecord[];
  canUpload?: boolean;
  canCreate?: boolean;
  canEdit: boolean;
  canDownload?: boolean;
  canDeleteTemp?: boolean;
  canDeletePerm?: boolean;
  canDelete?: boolean;
  canExport: boolean;
  canCopyClipboard?: boolean;
  actorLabel: string;
  onSaveAsset: (asset: PlanMediaAsset) => void;
  onSaveManyAssets: (assets: PlanMediaAsset[]) => void;
  onDeleteAsset: (
    assetId: string,
    opts?: { silent?: boolean; queueDriveFileId?: string }
  ) => void;
  onDeleteManyAssets: (
    assetIds: string[],
    opts?: { silent?: boolean; queueDriveFileIds?: string[]; skipTombstone?: boolean }
  ) => void;
  onSaveFolder: (folder: MediaFolderRecord) => void;
  onSaveManyFolders: (folders: MediaFolderRecord[]) => void;
  onDeleteFolderRecords: (folderIds: string[], queueDriveFolderIds?: string[]) => void;
  deletedModuleRecordIds?: string[];
  pendingDriveTrashIds?: string[];
  onQueueDriveTrash?: (driveFileIds: string[]) => void;
  onClearQueuedDriveTrash?: (driveFileIds: string[]) => void;
  mediaAutoBackupState?: MediaAutoBackupState;
  totalPendingMediaAllProjects?: number;
  onToggleMediaAutoBackup?: (enabled: boolean) => void;
  onRunMediaAutoBackupNow?: () => Promise<void | { ok: boolean; message: string }>;
  onMarkMediaBackupCompleted?: (summary: {
    uploadedCount: number;
    trashedCount: number;
    missingLocalCount?: number;
  }) => void;
  onOpenDriveSettings?: () => void;
  onShareAssetToChat?: (asset: PlanMediaAsset) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const APPROVAL_STYLES: Record<
  MediaApprovalStatus,
  { bg: string; text: string; border: string }
> = {
  Draft: { bg: '#F4F5F7', text: '#42526E', border: '#DFE1E6' },
  'In Review': { bg: '#FFFAE6', text: '#974F0C', border: '#FFE380' },
  Approved: { bg: '#E3FCEF', text: '#006644', border: '#57D9A3' },
  Final: { bg: '#DEEBFF', text: '#0052CC', border: '#B3D4FF' },
};

async function generateImageThumbnailDataUrl(file: Blob): Promise<string | undefined> {
  if (!file.type.startsWith('image/')) return undefined;
  if (file.type === 'image/svg+xml' && file.size < 120_000) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 480;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch {
          resolve(undefined);
        }
      };
      img.onerror = () => resolve(undefined);
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || 'download';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const PlanMediaLibraryTab: React.FC<PlanMediaLibraryTabProps> = ({
  project,
  assets,
  customFolders,
  canUpload: canUploadProp,
  canCreate: canCreateProp,
  canEdit,
  canDownload: canDownloadProp,
  canDeleteTemp: canDeleteTempProp,
  canDeletePerm: canDeletePermProp,
  canDelete: canDeleteProp,
  canExport,
  canCopyClipboard: canCopyClipboardProp,
  actorLabel,
  onSaveAsset,
  onSaveManyAssets,
  onDeleteAsset,
  onDeleteManyAssets,
  onSaveFolder,
  onSaveManyFolders,
  onDeleteFolderRecords,
  deletedModuleRecordIds = [],
  pendingDriveTrashIds = [],
  onQueueDriveTrash,
  onClearQueuedDriveTrash,
  mediaAutoBackupState = DEFAULT_MEDIA_AUTO_BACKUP_STATE,
  totalPendingMediaAllProjects,
  onToggleMediaAutoBackup,
  onRunMediaAutoBackupNow,
  onMarkMediaBackupCompleted,
  onOpenDriveSettings,
  onShareAssetToChat,
  showToast,
}) => {
  const canUploadFiles = canUploadProp ?? canCreateProp ?? canEdit;
  const canCreate = canUploadFiles;
  const canDownloadFiles = canDownloadProp ?? canExport;
  const canDeleteTemp = canDeleteTempProp ?? canDeleteProp ?? canEdit;
  const canDeletePerm = canDeletePermProp ?? canDeleteProp ?? canEdit;
  const canDelete = canDeleteTemp || canDeletePerm;
  const canCopyClipboard = canCopyClipboardProp ?? canDownloadFiles;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const reuploadInputRef = useRef<HTMLInputElement | null>(null);
  const [reuploadTargetAsset, setReuploadTargetAsset] = useState<PlanMediaAsset | null>(null);
  const [pendingAvailabilityMap, setPendingAvailabilityMap] = useState<Record<string, boolean>>({});
  const [checkingPendingAvailability, setCheckingPendingAvailability] = useState<boolean>(false);
  const [cleanupMissingModalOpen, setCleanupMissingModalOpen] = useState<boolean>(false);
  const [mobileReconnectDismissed, setMobileReconnectDismissed] = useState<boolean>(false);

  // Explorer navigation & view state
  const [currentFolderPath, setCurrentFolderPath] = useState<string>('');
  const [quickView, setQuickView] = useState<ExplorerQuickView>('folder');
  const [treeSidebarOpen, setTreeSidebarOpen] = useState<boolean>(true);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [inspectedAssetId, setInspectedAssetId] = useState<string | null>(null);
  const [mobileFoldersDrawerOpen, setMobileFoldersDrawerOpen] = useState<boolean>(false);
  const [foldersExpanded, setFoldersExpanded] = useState<boolean>(true);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'table' | 'grid'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'grid' : 'table'
  );

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAllFolders, setSearchAllFolders] = useState(false);
  const [fileTypeFilter, setFileTypeFilter] = useState<'All' | ExplorerFileType>('All');
  const [approvalFilter, setApprovalFilter] = useState<'All' | MediaApprovalStatus>('All');
  const [sceneFilter, setSceneFilter] = useState('');
  const [starredOnly, setStarredOnly] = useState(false);
  const [sortBy, setSortBy] = useState<MediaSortField>('updated');
  const [sortDir, setSortDir] = useState<MediaSortDir>('desc');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Multi-select
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Google Drive session state (read-only check of existing app login/Settings session — NO duplicate login UI!)
  const [driveStatus, setDriveStatus] = useState<DriveSessionStatus>(() =>
    getDriveSessionStatus()
  );
  const driveConnected = driveStatus.state === 'connected';
  const [syncingDrive, setSyncingDrive] = useState<boolean>(false);
  const [pushingPending, setPushingPending] = useState<boolean>(false);
  const [zipping, setZipping] = useState<boolean>(false);

  // Upload progress & Drag-over state
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    active: boolean;
    fileName: string;
    current: number;
    total: number;
    percent: number;
  } | null>(null);

  // Modals
  const [lightboxAssetId, setLightboxAssetId] = useState<string | null>(null);
  const [newFolderModalOpen, setNewFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [addLinkModalOpen, setAddLinkModalOpen] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkScenes, setLinkScenes] = useState('');
  const [linkTags, setLinkTags] = useState('');
  const [linkNotes, setLinkNotes] = useState('');
  const [linkApproval, setLinkApproval] = useState<MediaApprovalStatus>('Draft');

  const [moveTargetIds, setMoveTargetIds] = useState<string[] | null>(null);
  const [moveDestinationFolder, setMoveDestinationFolder] = useState<string>('');

  const [renameTarget, setRenameTarget] = useState<
    | { kind: 'file'; asset: PlanMediaAsset }
    | { kind: 'folder'; folderPath: string }
    | null
  >(null);
  const [renameValue, setRenameValue] = useState('');

  const refreshDriveStatus = useCallback(() => {
    setDriveStatus(getDriveSessionStatus());
  }, []);

  useEffect(() => {
    refreshDriveStatus();
    const onSessionChanged = () => refreshDriveStatus();
    window.addEventListener(DRIVE_SESSION_CHANGE_EVENT, onSessionChanged);
    const interval = window.setInterval(refreshDriveStatus, 3000);
    return () => {
      window.removeEventListener(DRIVE_SESSION_CHANGE_EVENT, onSessionChanged);
      window.clearInterval(interval);
    };
  }, [refreshDriveStatus]);

  // Derived Explorer data
  const allFolderPaths = useMemo(
    () => collectAllFolderPaths(assets, customFolders),
    [assets, customFolders]
  );

  const folderTree = useMemo(
    () => buildFolderTreeNodes(allFolderPaths, assets),
    [allFolderPaths, assets]
  );

  const childFolders = useMemo(
    () =>
      quickView === 'folder'
        ? getChildFoldersForPath(currentFolderPath, allFolderPaths, assets)
        : [],
    [quickView, currentFolderPath, allFolderPaths, assets]
  );

  const breadcrumbs = useMemo(
    () => buildBreadcrumbs(currentFolderPath),
    [currentFolderPath]
  );

  const quickViewSourceAssets = useMemo(
    () => filterAssetsByQuickView(assets, quickView),
    [assets, quickView]
  );

  const filteredAssets = useMemo(
    () =>
      filterAndSortMediaAssets(quickViewSourceAssets, {
        currentFolderPath: quickView === 'folder' ? currentFolderPath : '',
        searchAllFolders: quickView !== 'folder' || searchAllFolders,
        searchQuery,
        fileTypeFilter,
        approvalFilter,
        sceneFilter,
        starredOnly,
        sortBy,
        sortDir,
      }),
    [
      quickViewSourceAssets,
      quickView,
      currentFolderPath,
      searchAllFolders,
      searchQuery,
      fileTypeFilter,
      approvalFilter,
      sceneFilter,
      starredOnly,
      sortBy,
      sortDir,
    ]
  );

  const pendingLocalDriveAssets = useMemo(
    () => assets.filter((a) => isAssetPendingDrivePush(a)),
    [assets]
  );

  const pendingVaultKeysSignature = useMemo(
    () =>
      pendingLocalDriveAssets
        .map((a) => (a.localVaultKey ? String(a.localVaultKey).trim() : ''))
        .filter(Boolean)
        .sort()
        .join('|'),
    [pendingLocalDriveAssets]
  );

  useEffect(() => {
    let active = true;
    const keys = pendingVaultKeysSignature
      ? pendingVaultKeysSignature.split('|').filter(Boolean)
      : [];
    if (keys.length === 0) {
      setPendingAvailabilityMap({});
      setCheckingPendingAvailability(false);
      return;
    }
    setCheckingPendingAvailability(true);
    void checkLocalMediaBlobsAvailability(keys)
      .then((map) => {
        if (active) setPendingAvailabilityMap(map);
      })
      .finally(() => {
        if (active) setCheckingPendingAvailability(false);
      });
    return () => {
      active = false;
    };
  }, [pendingVaultKeysSignature]);

  useEffect(() => {
    setMobileReconnectDismissed(false);
  }, [driveStatus.state]);

  const pendingClassification = useMemo(
    () => classifyPendingAssetsAvailability(pendingLocalDriveAssets, pendingAvailabilityMap),
    [pendingLocalDriveAssets, pendingAvailabilityMap]
  );
  const readyToPushAssets = pendingClassification.readyToPush;
  const missingLocalOnlyAssets = pendingClassification.missingLocalOnly;

  const selectedPendingAssets = useMemo(
    () => assets.filter((a) => selectedIds.has(a.id) && isAssetPendingDrivePush(a)),
    [assets, selectedIds]
  );

  const effectiveTotalPendingCount =
    typeof totalPendingMediaAllProjects === 'number'
      ? totalPendingMediaAllProjects
      : pendingLocalDriveAssets.length;

  const autoBackupSchedule = useMemo(
    () =>
      evaluate12HourMediaAutoBackupSchedule(
        mediaAutoBackupState,
        effectiveTotalPendingCount,
        pendingDriveTrashIds.length
      ),
    [mediaAutoBackupState, effectiveTotalPendingCount, pendingDriveTrashIds.length]
  );

  const starredCount = useMemo(
    () => assets.filter((a) => Boolean(a.starred)).length,
    [assets]
  );

  const recentCount = useMemo(
    () => filterAssetsByQuickView(assets, 'recent').length,
    [assets]
  );

  const driveBackedCount = useMemo(
    () => assets.filter((a) => Boolean(a.driveFileId)).length,
    [assets]
  );

  const lightboxAsset = useMemo(
    () => (lightboxAssetId ? assets.find((a) => a.id === lightboxAssetId) || null : null),
    [assets, lightboxAssetId]
  );

  const inspectedAsset = useMemo(
    () => (inspectedAssetId ? assets.find((a) => a.id === inspectedAssetId) || null : null),
    [assets, inspectedAssetId]
  );

  const totalSizeBytes = useMemo(
    () => assets.reduce((acc, a) => acc + (a.fileSizeBytes || 0), 0),
    [assets]
  );

  const activeFiltersCount = useMemo(() => {
    let n = 0;
    if (fileTypeFilter !== 'All') n += 1;
    if (approvalFilter !== 'All') n += 1;
    if (sceneFilter.trim()) n += 1;
    if (starredOnly) n += 1;
    return n;
  }, [fileTypeFilter, approvalFilter, sceneFilter, starredOnly]);

  // Helper: Resolve binary Blob from Google Drive (preferred) -> Local IndexedDB Vault -> Data URL
  const resolveAssetBlob = useCallback(async (asset: PlanMediaAsset): Promise<Blob | null> => {
    // 1. Local IndexedDB cache (instant)
    if (asset.localVaultKey) {
      const localEntry = await getLocalMediaBlob(asset.localVaultKey);
      if (localEntry?.blob) return localEntry.blob;
    }
    // 2. Google Drive download via existing session token
    if (asset.driveFileId) {
      const token = await getAccessToken();
      if (token) {
        return await downloadDriveMediaFileBlob(token, asset.driveFileId);
      }
    }
    // 3. Inline data URL fallback
    if (asset.url && asset.url.startsWith('data:')) {
      const res = await fetch(asset.url);
      return await res.blob();
    }
    return null;
  }, []);

  /* ── UPLOAD FILES (ANY FILE TYPE -> GOOGLE DRIVE OR LOCAL VAULT) ── */
  const handleUploadFiles = async (fileList: FileList | File[]) => {
    if (!canUploadFiles) {
      showToast('Media Library uploads are strictly restricted to Master Admin only.', 'error');
      return;
    }
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const token = await getAccessToken();
    const statusAtStart = getDriveSessionStatus();
    const targetFolder = normalizeFolderPath(currentFolderPath || 'General Files');
    const createdAssets: PlanMediaAsset[] = [];
    let driveCount = 0;
    let localCount = 0;
    let lastDriveError: string | null = null;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setUploadProgress({
        active: true,
        fileName: file.name,
        current: i + 1,
        total: files.length,
        percent: 5,
      });

      const fileType = detectExplorerFileType(file.name, file.type);
      const thumbnailUrl = await generateImageThumbnailDataUrl(file);
      const assetId = `media-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
      const vaultKey = `vault-${project.id}-${assetId}`;
      const nowIso = new Date().toISOString();

      // Always cache locally in IndexedDB for instant preview & offline download
      const savedLocal = await putLocalMediaBlob(
        vaultKey,
        file,
        file.name,
        file.type || 'application/octet-stream'
      );

      let driveFileId: string | undefined;
      let driveFolderId: string | undefined;
      let driveWebViewLink: string | undefined;
      let storageProvider: 'google-drive' | 'local-vault' = 'local-vault';

      if (token) {
        try {
          const uploaded = await uploadFileToProjectMediaDrive(token, {
            projectName: project.name,
            folderPath: targetFolder,
            file,
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            onProgress: (pct) =>
              setUploadProgress({
                active: true,
                fileName: file.name,
                current: i + 1,
                total: files.length,
                percent: pct,
              }),
          });
          driveFileId = uploaded.driveFileId;
          driveFolderId = uploaded.driveFolderId;
          driveWebViewLink = uploaded.webViewLink;
          storageProvider = 'google-drive';
          driveCount += 1;
        } catch (err) {
          console.error('Drive upload fallback to local vault:', err);
          lastDriveError =
            err instanceof Error ? err.message : 'Google Drive upload failed';
          localCount += 1;
        }
      } else {
        localCount += 1;
      }

      createdAssets.push({
        id: assetId,
        projectId: project.id,
        title: file.name,
        fileName: file.name,
        category: mapFolderToCategory(targetFolder),
        folderPath: targetFolder,
        kind: mapExplorerTypeToLegacyKind(fileType),
        fileType,
        mimeType: file.type || 'application/octet-stream',
        fileSizeBytes: file.size,
        url: driveWebViewLink || '',
        thumbnailUrl,
        fileMeta: `${formatFileSize(file.size)} · ${file.type || fileType.toUpperCase()}`,
        linkedScenes: [],
        tags: [],
        approvalStatus: 'Draft',
        starred: false,
        storageProvider,
        driveFileId,
        driveFolderId,
        driveWebViewLink,
        localVaultKey: savedLocal ? vaultKey : undefined,
        updatedAt: new Date().toLocaleDateString(),
        updatedAtIso: nowIso,
        lastEditedBy: actorLabel,
      });
    }

    setUploadProgress(null);
    refreshDriveStatus();
    if (createdAssets.length > 0) {
      onSaveManyAssets(createdAssets);
      setInspectedAssetId(createdAssets[0].id);
      const latestStatus = getDriveSessionStatus();
      if (driveCount > 0 && localCount === 0) {
        showToast(
          `Uploaded ${driveCount} file${driveCount === 1 ? '' : 's'} to Google Drive (Projects/${project.name}/Media Library/${targetFolder})`,
          'success'
        );
      } else if (driveCount > 0 && localCount > 0) {
        showToast(
          `Uploaded ${driveCount} to Google Drive; ${localCount} saved locally${
            lastDriveError ? ` (${lastDriveError})` : ''
          }.`,
          'warn'
        );
      } else if (lastDriveError) {
        showToast(
          `Saved locally — Google Drive upload failed: ${lastDriveError}`,
          'warn'
        );
      } else if (statusAtStart.state === 'expired' || latestStatus.state === 'expired') {
        showToast(
          `Saved ${localCount} file${localCount === 1 ? '' : 's'} locally — Google Drive session expired. Re-connect in Settings, then click Push to Drive.`,
          'warn'
        );
      } else {
        showToast(
          `Saved ${localCount} file${localCount === 1 ? '' : 's'} to Local Vault. Sign in with Google Drive in Settings to sync to Drive.`,
          'success'
        );
      }
    }
  };

  /* ── HELPER: FLUSH ANY QUEUED GOOGLE DRIVE DELETIONS ── */
  const flushQueuedDriveTrash = async (token: string): Promise<number> => {
    if (!pendingDriveTrashIds.length) return 0;
    const trashedIds: string[] = [];
    for (const driveId of pendingDriveTrashIds) {
      const ok = await trashDriveMediaItem(token, driveId).catch(() => false);
      if (ok) {
        trashedIds.push(driveId);
      }
    }
    if (trashedIds.length > 0) {
      onClearQueuedDriveTrash?.(trashedIds);
    }
    return trashedIds.length;
  };

  /* ── 2-WAY SYNC FROM GOOGLE DRIVE (PULL NEW FILES/FOLDERS + CLEAN UP TRASHED DRIVE FILES) ── */
  const handleSyncFromDrive = async () => {
    const token = await getAccessToken();
    const status = getDriveSessionStatus();
    refreshDriveStatus();
    if (!token) {
      showToast(
        status.state === 'expired'
          ? 'Google Drive session expired — re-authorize in Settings to sync Media Library.'
          : 'Sign in to Google Drive in Settings to sync Media Library files.',
        'warn'
      );
      return;
    }
    setSyncingDrive(true);
    try {
      // 1. Flush any locally-deleted Drive items queued for Drive Trash first so they aren't re-imported
      const trashedQueuedCount = await flushQueuedDriveTrash(token);

      // 2. List live files & folders inside Projects/<Project Name>/Media Library
      const listed = await listProjectMediaDriveItems(token, project.name);

      // 3. Merge subfolders
      const existingFolderMap = new Map(
        customFolders.map((f) => [normalizeFolderPath(f.path).toLowerCase(), f])
      );
      const newFolders: MediaFolderRecord[] = [];
      for (const f of listed.folders) {
        const norm = normalizeFolderPath(f.folderPath);
        if (!norm || existingFolderMap.has(norm.toLowerCase())) continue;
        newFolders.push({
          id: `media-folder-drv-${f.driveFolderId}`,
          projectId: project.id,
          path: norm,
          driveFolderId: f.driveFolderId,
          updatedAt: new Date().toLocaleDateString(),
          lastEditedBy: actorLabel,
        });
      }
      if (newFolders.length > 0) onSaveManyFolders(newFolders);

      // 4. 2-way reconciliation: import new Drive files (skipping system index files & tombstones)
      //    and remove local Drive-backed records that were deleted/trashed in Google Drive
      const remainingTrashQueue = pendingDriveTrashIds.filter((id) => Boolean(id));
      const reconciled = reconcileDriveMediaSync({
        existingAssets: assets,
        driveFiles: listed.files,
        deletedModuleRecordIds,
        pendingDriveTrashIds: remainingTrashQueue,
      });

      const newAssets: PlanMediaAsset[] = reconciled.filesToImport.map((df) => {
        const folderPath = normalizeFolderPath(df.folderPath || 'General Files');
        const fileType = detectExplorerFileType(df.name, df.mimeType, df.webViewLink);
        return {
          id: `media-drv-${df.driveFileId}`,
          projectId: project.id,
          title: df.name,
          fileName: df.name,
          category: mapFolderToCategory(folderPath),
          folderPath,
          kind: mapExplorerTypeToLegacyKind(fileType),
          fileType,
          mimeType: df.mimeType,
          fileSizeBytes: df.size,
          url: df.webViewLink || '',
          fileMeta: `${formatFileSize(df.size)} · Google Drive`,
          linkedScenes: [],
          tags: [],
          approvalStatus: 'Draft',
          storageProvider: 'google-drive',
          driveFileId: df.driveFileId,
          driveFolderId: df.driveFolderId,
          driveWebViewLink: df.webViewLink,
          updatedAt: df.modifiedTime
            ? new Date(df.modifiedTime).toLocaleDateString()
            : 'Synced',
          updatedAtIso: df.modifiedTime || new Date().toISOString(),
          lastEditedBy: 'Google Drive Sync',
        };
      });

      const combinedToSave = [...newAssets, ...reconciled.assetsToUpdate];
      if (combinedToSave.length > 0) {
        onSaveManyAssets(combinedToSave);
      }

      if (reconciled.staleAssetIdsToRemove.length > 0) {
        onDeleteManyAssets(reconciled.staleAssetIdsToRemove, {
          silent: true,
          skipTombstone: true,
        });
      }

      const parts: string[] = [];
      if (newAssets.length > 0) parts.push(`${newAssets.length} pulled from Drive`);
      if (reconciled.assetsToUpdate.length > 0) {
        parts.push(`${reconciled.assetsToUpdate.length} updated from Drive`);
      }
      if (newFolders.length > 0) parts.push(`${newFolders.length} folder(s) added`);
      if (reconciled.staleAssetIdsToRemove.length > 0) {
        parts.push(`${reconciled.staleAssetIdsToRemove.length} removed (deleted in Drive)`);
      }
      if (trashedQueuedCount > 0) {
        parts.push(`${trashedQueuedCount} moved to Drive Trash`);
      }

      showToast(
        parts.length > 0
          ? `Google Drive Sync complete: ${parts.join(', ')}.`
          : `Google Drive Media Library is up to date (${listed.files.length} file${
              listed.files.length === 1 ? '' : 's'
            } in Drive).`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to sync Media Library from Google Drive.',
        'error'
      );
    } finally {
      refreshDriveStatus();
      setSyncingDrive(false);
    }
  };

  /* ── PUSH PENDING LOCAL VAULT FILES TO GOOGLE DRIVE (REUSABLE FOR ALL / SELECTED / SINGLE) ── */
  const handlePushAssetsList = async (
    targetAssets: PlanMediaAsset[],
    opts?: { includeQueuedTrash?: boolean; clearSelectionAfter?: boolean }
  ) => {
    const includeQueuedTrash = Boolean(opts?.includeQueuedTrash);
    const token = await getAccessToken();
    const status = getDriveSessionStatus();
    refreshDriveStatus();
    if (!token) {
      showToast(
        status.state === 'expired'
          ? 'Google Drive session expired — re-authorize in Settings, then click Push.'
          : 'Sign in to Google Drive in Settings first to push pending files.',
        'warn'
      );
      return;
    }

    if (targetAssets.length === 0 && (!includeQueuedTrash || pendingDriveTrashIds.length === 0)) {
      showToast('All selected files are already backed up to Google Drive.', 'success');
      return;
    }

    setPushingPending(true);
    let uploadedCount = 0;
    let missingLocalBlobCount = 0;
    let failedCount = 0;
    let trashedCount = 0;
    let lastErrorMsg = '';

    try {
      if (includeQueuedTrash) {
        trashedCount = await flushQueuedDriveTrash(token);
      }
      const folderCache = new Map<string, string>();

      for (let i = 0; i < targetAssets.length; i++) {
        const asset = targetAssets[i];
        let uploadBlob: Blob | null = null;
        let resolvedMime = asset.mimeType || 'application/octet-stream';

        // 1. Try Local IndexedDB Vault (with automatic server staging fallback)
        if (asset.localVaultKey) {
          const entry = await getLocalMediaBlob(asset.localVaultKey).catch(() => null);
          if (entry?.blob) {
            uploadBlob = entry.blob;
            resolvedMime = asset.mimeType || entry.mimeType || resolvedMime;
          }
        }
        // 2. Fallback to inline data: URL if stored directly on asset
        if (!uploadBlob && asset.url && asset.url.startsWith('data:')) {
          try {
            const res = await fetch(asset.url);
            uploadBlob = await res.blob();
            if (uploadBlob.type) resolvedMime = uploadBlob.type;
          } catch {
            uploadBlob = null;
          }
        }

        if (!uploadBlob) {
          missingLocalBlobCount += 1;
          if (asset.localVaultKey) {
            const k = asset.localVaultKey;
            setPendingAvailabilityMap((prev) => ({ ...prev, [k]: false }));
          }
          continue;
        }

        const uploadFileName = ensureFileNameWithExtension(
          asset.fileName || asset.title,
          resolvedMime
        );

        setUploadProgress({
          active: true,
          fileName: uploadFileName,
          current: i + 1,
          total: targetAssets.length,
          percent: 10,
        });

        try {
          const uploaded = await uploadFileToProjectMediaDrive(token, {
            projectName: project.name,
            folderPath: resolveAssetFolderPath(asset),
            file: uploadBlob,
            fileName: uploadFileName,
            mimeType: resolvedMime,
            folderCache,
            dedupByName: true,
            onProgress: (pct) =>
              setUploadProgress({
                active: true,
                fileName: uploadFileName,
                current: i + 1,
                total: targetAssets.length,
                percent: pct,
              }),
          });

          // Preserve image thumbnail if pushing a legacy inline data: image so UI previews never break
          let preservedThumb = asset.thumbnailUrl;
          if (!preservedThumb && resolvedMime.startsWith('image/')) {
            preservedThumb = await generateImageThumbnailDataUrl(uploadBlob).catch(() => undefined);
          }

          // Save IMMEDIATELY per file so partial progress is never lost if a later file fails
          onSaveAsset({
            ...asset,
            fileName: uploaded.name || uploadFileName,
            mimeType: uploaded.mimeType || resolvedMime,
            fileSizeBytes: uploaded.size || uploadBlob.size || asset.fileSizeBytes,
            thumbnailUrl: preservedThumb,
            storageProvider: 'google-drive',
            driveFileId: uploaded.driveFileId,
            driveFolderId: uploaded.driveFolderId,
            driveWebViewLink: uploaded.webViewLink,
            url: uploaded.webViewLink || asset.url,
            updatedAt: new Date().toLocaleDateString(),
            updatedAtIso: new Date().toISOString(),
            lastEditedBy: actorLabel,
          });
          if (asset.localVaultKey) {
            void deleteServerMediaVaultBlob(asset.localVaultKey);
          }
          uploadedCount += 1;
        } catch (fileErr) {
          failedCount += 1;
          lastErrorMsg =
            fileErr instanceof Error ? fileErr.message : 'Google Drive upload failed';
          if (lastErrorMsg.toLowerCase().includes('session expired')) {
            break;
          }
        }
      }

      if (uploadedCount > 0 || trashedCount > 0 || missingLocalBlobCount > 0) {
        onMarkMediaBackupCompleted?.({
          uploadedCount,
          trashedCount,
          missingLocalCount: missingLocalBlobCount,
        });
      }

      if (opts?.clearSelectionAfter && uploadedCount > 0) {
        setSelectedIds(new Set());
      }

      if (uploadedCount > 0 && failedCount === 0 && missingLocalBlobCount === 0) {
        showToast(
          `Pushed ${uploadedCount} file${uploadedCount === 1 ? '' : 's'} to Google Drive${
            trashedCount > 0 ? ` and trashed ${trashedCount} deleted item(s)` : ''
          }.`,
          'success'
        );
      } else if (uploadedCount > 0) {
        const notes: string[] = [`Pushed ${uploadedCount} to Google Drive`];
        if (missingLocalBlobCount > 0) {
          notes.push(
            `${missingLocalBlobCount} skipped (original device only — use Re-upload File)`
          );
        }
        if (failedCount > 0) {
          notes.push(`${failedCount} failed${lastErrorMsg ? ` (${lastErrorMsg})` : ''}`);
        }
        showToast(notes.join(' · '), 'warn');
      } else if (failedCount > 0) {
        showToast(
          `Push to Google Drive failed: ${lastErrorMsg || 'Unable to upload file(s).'}`,
          'error'
        );
      } else if (missingLocalBlobCount > 0) {
        showToast(
          `${missingLocalBlobCount} pending file${
            missingLocalBlobCount === 1 ? '' : 's'
          } only exist on the original device — use Re-upload File or Clean Up Missing.`,
          'warn'
        );
      } else if (trashedCount > 0) {
        showToast(`Synced ${trashedCount} queued deletion(s) to Google Drive Trash.`, 'success');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed while pushing pending files to Google Drive.',
        'error'
      );
    } finally {
      refreshDriveStatus();
      setUploadProgress(null);
      setPushingPending(false);
    }
  };

  const handlePushPendingToDrive = async () => {
    await handlePushAssetsList(pendingLocalDriveAssets, { includeQueuedTrash: true });
  };

  const handlePushSelectedToDrive = async () => {
    await handlePushAssetsList(selectedPendingAssets, {
      includeQueuedTrash: false,
      clearSelectionAfter: true,
    });
  };

  const handlePushSingleAsset = async (asset: PlanMediaAsset) => {
    await handlePushAssetsList([asset], { includeQueuedTrash: false });
  };

  /* ── RE-UPLOAD MISSING LOCAL-ONLY FILE (PRESERVES METADATA + PUSHES TO DRIVE IF CONNECTED) ── */
  const triggerReuploadForAsset = (asset: PlanMediaAsset) => {
    if (!canEdit) return;
    setReuploadTargetAsset(asset);
    window.setTimeout(() => {
      reuploadInputRef.current?.click();
    }, 0);
  };

  const handleReuploadFileSelected = async (file: File) => {
    const asset = reuploadTargetAsset;
    setReuploadTargetAsset(null);
    if (!asset || !canEdit) return;

    const targetFolder = resolveAssetFolderPath(asset) || 'General Files';
    const vaultKey =
      asset.localVaultKey ||
      `media-vault-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const resolvedMime = file.type || asset.mimeType || 'application/octet-stream';
    const uploadFileName = ensureFileNameWithExtension(
      file.name || asset.fileName || asset.title,
      resolvedMime
    );
    const fType = detectExplorerFileType(uploadFileName, resolvedMime);

    setUploadProgress({
      active: true,
      fileName: uploadFileName,
      current: 1,
      total: 1,
      percent: 15,
    });

    try {
      await putLocalMediaBlob(vaultKey, file, uploadFileName, resolvedMime);
      setPendingAvailabilityMap((prev) => ({ ...prev, [vaultKey]: true }));
      const thumb =
        fType === 'image'
          ? await generateImageThumbnailDataUrl(file).catch(() => asset.thumbnailUrl)
          : asset.thumbnailUrl;

      const token = await getAccessToken();
      if (token) {
        try {
          const uploaded = await uploadFileToProjectMediaDrive(token, {
            projectName: project.name,
            folderPath: targetFolder,
            file,
            fileName: uploadFileName,
            mimeType: resolvedMime,
            dedupByName: true,
            onProgress: (pct) =>
              setUploadProgress({
                active: true,
                fileName: uploadFileName,
                current: 1,
                total: 1,
                percent: pct,
              }),
          });
          onSaveAsset({
            ...asset,
            fileName: uploaded.name || uploadFileName,
            mimeType: uploaded.mimeType || resolvedMime,
            fileSizeBytes: uploaded.size || file.size,
            fileType: fType,
            kind: mapExplorerTypeToLegacyKind(fType),
            thumbnailUrl: thumb,
            localVaultKey: vaultKey,
            storageProvider: 'google-drive',
            driveFileId: uploaded.driveFileId,
            driveFolderId: uploaded.driveFolderId,
            driveWebViewLink: uploaded.webViewLink,
            url: uploaded.webViewLink || asset.url,
            updatedAt: new Date().toLocaleDateString(),
            updatedAtIso: new Date().toISOString(),
            lastEditedBy: actorLabel,
          });
          void deleteServerMediaVaultBlob(vaultKey);
          onMarkMediaBackupCompleted?.({
            uploadedCount: 1,
            trashedCount: 0,
            missingLocalCount: 0,
          });
          showToast(`Re-uploaded "${asset.title}" and synced it to Google Drive.`, 'success');
          return;
        } catch {
          // Fall through to Ready to Push local vault save
        }
      }

      onSaveAsset({
        ...asset,
        fileName: uploadFileName,
        mimeType: resolvedMime,
        fileSizeBytes: file.size,
        fileType: fType,
        kind: mapExplorerTypeToLegacyKind(fType),
        thumbnailUrl: thumb,
        localVaultKey: vaultKey,
        storageProvider: 'local-vault',
        updatedAt: new Date().toLocaleDateString(),
        updatedAtIso: new Date().toISOString(),
        lastEditedBy: actorLabel,
      });
      showToast(
        `Re-uploaded "${asset.title}" — now Ready to Push to Google Drive.`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to re-upload replacement file.',
        'error'
      );
    } finally {
      refreshDriveStatus();
      setUploadProgress(null);
    }
  };

  const handleConfirmCleanupMissing = () => {
    if (!canEdit || missingLocalOnlyAssets.length === 0) {
      setCleanupMissingModalOpen(false);
      return;
    }
    const idsToDelete = missingLocalOnlyAssets.map((a) => a.id);
    const idSet = new Set(idsToDelete);
    onDeleteManyAssets(idsToDelete, { silent: true });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      idsToDelete.forEach((id) => next.delete(id));
      return next;
    });
    if (inspectedAssetId && idSet.has(inspectedAssetId)) {
      setInspectedAssetId(null);
    }
    if (lightboxAssetId && idSet.has(lightboxAssetId)) {
      setLightboxAssetId(null);
    }
    setCleanupMissingModalOpen(false);
    showToast(
      `Cleaned up ${idsToDelete.length} missing local-only file stub${
        idsToDelete.length === 1 ? '' : 's'
      }.`,
      'success'
    );
  };

  /* ── SINGLE FILE DOWNLOAD & MULTI-SELECT ZIP DOWNLOAD ── */
  const handleDownloadSingle = async (asset: PlanMediaAsset) => {
    if (!canExport) {
      showToast('Guest Read-Only Mode: Downloading files is disabled.', 'warn');
      return;
    }
    try {
      const blob = await resolveAssetBlob(asset);
      if (blob) {
        triggerBlobDownload(blob, asset.fileName || asset.title);
        showToast(`Downloaded "${asset.fileName || asset.title}"`, 'success');
        return;
      }
      if (asset.driveWebViewLink || (asset.url && /^https?:\/\//i.test(asset.url))) {
        const href = asset.driveWebViewLink || asset.url;
        if (canCopyClipboard) {
          await navigator.clipboard.writeText(href).catch(() => {});
          showToast(
            asset.driveFileId
              ? 'Connect Google Drive in Settings for direct download (link copied).'
              : 'External link copied to clipboard.',
            'warn'
          );
        } else {
          showToast(
            'Copying links to clipboard is disabled for your role.',
            'warn'
          );
        }
        return;
      }
      showToast('No downloadable file data attached to this item.', 'warn');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Download failed.',
        'error'
      );
    }
  };

  const handleBulkDownloadZip = async () => {
    if (!canExport) {
      showToast('Guest Read-Only Mode: Downloading ZIP archives is disabled.', 'warn');
      return;
    }
    const chosen = assets.filter((a) => selectedIds.has(a.id));
    if (chosen.length === 0) return;

    setZipping(true);
    try {
      const zip = new JSZip();
      let addedCount = 0;
      const linksManifest: string[] = [];

      for (const asset of chosen) {
        const folder = resolveAssetFolderPath(asset);
        const blob = await resolveAssetBlob(asset);
        if (blob) {
          const safeName = asset.fileName || asset.title || `${asset.id}.bin`;
          const entryPath = folder ? `${folder}/${safeName}` : safeName;
          zip.file(entryPath, blob);
          addedCount += 1;
        } else if (asset.driveWebViewLink || asset.url) {
          linksManifest.push(`${asset.title} (${folder || 'Root'}): ${asset.driveWebViewLink || asset.url}`);
        }
      }

      if (linksManifest.length > 0) {
        zip.file('External_Links.txt', linksManifest.join('\n'));
      }

      if (addedCount === 0 && linksManifest.length === 0) {
        showToast('Selected items have no downloadable binaries or links yet.', 'warn');
        return;
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const safeProj = project.name.replace(/[^\w\-]+/g, '_');
      triggerBlobDownload(zipBlob, `${safeProj}_Media_Library.zip`);
      showToast(
        `Downloaded ZIP (${addedCount} file${addedCount === 1 ? '' : 's'}${
          linksManifest.length ? ` + ${linksManifest.length} link(s)` : ''
        })`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to build ZIP archive.',
        'error'
      );
    } finally {
      setZipping(false);
    }
  };

  /* ── FOLDER OPERATIONS (CREATE / RENAME / DELETE) ── */
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canUploadFiles) {
      showToast('Only Master Admin can create folders or upload in Media Library.', 'error');
      return;
    }
    const cleanName = normalizeFolderSegment(newFolderName);
    if (!cleanName) {
      showToast('Please enter a folder name.', 'warn');
      return;
    }
    const nextPath = joinFolderPath(currentFolderPath, cleanName);
    if (allFolderPaths.some((p) => p.toLowerCase() === nextPath.toLowerCase())) {
      showToast(`Folder "${cleanName}" already exists here.`, 'warn');
      return;
    }

    let driveFolderId: string | undefined;
    const token = await getAccessToken();
    if (token) {
      try {
        const res = await ensureProjectMediaDriveFolder(token, project.name, nextPath);
        driveFolderId = res.targetFolderId;
      } catch (err) {
        console.error('Drive folder creation skipped:', err);
      }
    }

    onSaveFolder({
      id: `media-folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: project.id,
      path: nextPath,
      driveFolderId,
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    });

    if (currentFolderPath) {
      setExpandedFolders((prev) => ({ ...prev, [currentFolderPath]: true }));
    }
    setNewFolderName('');
    setNewFolderModalOpen(false);
    showToast(
      driveFolderId
        ? `Created folder "${nextPath}" in Media Library & Google Drive`
        : `Created folder "${nextPath}"`,
      'success'
    );
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !renameTarget) return;
    const clean = renameValue.trim();
    if (!clean) {
      showToast('Name cannot be empty.', 'warn');
      return;
    }

    const token = await getAccessToken();

    if (renameTarget.kind === 'file') {
      const asset = renameTarget.asset;
      if (token && asset.driveFileId) {
        await renameDriveMediaItem(token, asset.driveFileId, clean).catch(() => false);
      }
      onSaveAsset({
        ...asset,
        title: clean,
        fileName: clean,
        fileType: detectExplorerFileType(clean, asset.mimeType, asset.url),
        updatedAt: new Date().toLocaleDateString(),
        updatedAtIso: new Date().toISOString(),
        lastEditedBy: actorLabel,
      });
      setRenameTarget(null);
      showToast(`Renamed file to "${clean}"`, 'success');
      return;
    }

    // Folder rename: propagate prefix across all matching custom folders and assets
    const oldPath = renameTarget.folderPath;
    const parent = getParentFolderPath(oldPath);
    const cleanSeg = normalizeFolderSegment(clean);
    if (!cleanSeg) return;
    const newPath = joinFolderPath(parent, cleanSeg);
    if (newPath.toLowerCase() === oldPath.toLowerCase()) {
      setRenameTarget(null);
      return;
    }

    const folderRec = customFolders.find(
      (f) => normalizeFolderPath(f.path).toLowerCase() === oldPath.toLowerCase()
    );
    if (token && folderRec?.driveFolderId) {
      await renameDriveMediaItem(token, folderRec.driveFolderId, cleanSeg).catch(() => false);
    }

    const updatedFolders = customFolders
      .filter((f) => isInsideFolder(oldPath, f.path))
      .map((f) => ({
        ...f,
        path: renameFolderPathPrefix(f.path, oldPath, newPath),
        updatedAt: new Date().toLocaleDateString(),
      }));
    if (updatedFolders.length > 0) {
      onSaveManyFolders(updatedFolders);
    } else {
      onSaveFolder({
        id: `media-folder-${Date.now()}`,
        projectId: project.id,
        path: newPath,
        updatedAt: new Date().toLocaleDateString(),
        lastEditedBy: actorLabel,
      });
    }

    const affectedAssets = assets
      .filter((a) => isInsideFolder(oldPath, resolveAssetFolderPath(a)))
      .map((a) => {
        const nextFp = renameFolderPathPrefix(resolveAssetFolderPath(a), oldPath, newPath);
        return {
          ...a,
          folderPath: nextFp,
          category: mapFolderToCategory(nextFp),
          updatedAt: new Date().toLocaleDateString(),
          updatedAtIso: new Date().toISOString(),
        };
      });
    if (affectedAssets.length > 0) onSaveManyAssets(affectedAssets);

    if (isInsideFolder(oldPath, currentFolderPath)) {
      setCurrentFolderPath(renameFolderPathPrefix(currentFolderPath, oldPath, newPath));
    }
    setRenameTarget(null);
    showToast(`Renamed folder to "${cleanSeg}"`, 'success');
  };

  const handleDeleteFolder = async (folderPath: string) => {
    if (!canDelete) return;
    const filesInside = assets.filter((a) =>
      isInsideFolder(folderPath, resolveAssetFolderPath(a))
    );
    const foldersInside = customFolders.filter((f) => isInsideFolder(folderPath, f.path));

    const token = await getAccessToken();
    const queuedDriveFolderIds: string[] = [];
    for (const f of foldersInside) {
      if (!f.driveFolderId) continue;
      if (token) {
        const trashed = await trashDriveMediaItem(token, f.driveFolderId).catch(() => false);
        if (!trashed) queuedDriveFolderIds.push(f.driveFolderId);
      } else {
        queuedDriveFolderIds.push(f.driveFolderId);
      }
    }

    // Move any files inside back to parent folder so nothing is accidentally destroyed
    const parentPath = getParentFolderPath(folderPath) || 'General Files';
    if (filesInside.length > 0) {
      const movedAssets = filesInside.map((a) => ({
        ...a,
        folderPath: parentPath,
        category: mapFolderToCategory(parentPath),
        updatedAt: new Date().toLocaleDateString(),
        updatedAtIso: new Date().toISOString(),
      }));
      onSaveManyAssets(movedAssets);
    }

    if (foldersInside.length > 0) {
      onDeleteFolderRecords(
        foldersInside.map((f) => f.id),
        queuedDriveFolderIds.length > 0 ? queuedDriveFolderIds : undefined
      );
    }

    if (isInsideFolder(folderPath, currentFolderPath)) {
      setCurrentFolderPath(getParentFolderPath(folderPath));
    }
    showToast(
      filesInside.length > 0
        ? `Removed folder "${getFolderBaseName(folderPath)}" (moved ${filesInside.length} file(s) to ${parentPath})`
        : `Removed folder "${getFolderBaseName(folderPath)}"`,
      'warn'
    );
  };

  /* ── ADD EXTERNAL LINK ── */
  const handleSaveLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canUploadFiles) {
      showToast('Media Library uploads and links are restricted to Master Admin only.', 'error');
      return;
    }
    if (!linkTitle.trim() || !linkUrl.trim()) {
      showToast('Please enter both a title and a valid link URL.', 'warn');
      return;
    }
    const targetFolder = normalizeFolderPath(currentFolderPath || 'General Files');
    const fileType = detectExplorerFileType(linkTitle.trim(), '', linkUrl.trim());
    const asset: PlanMediaAsset = {
      id: `media-link-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      projectId: project.id,
      title: linkTitle.trim(),
      fileName: linkTitle.trim(),
      category: mapFolderToCategory(targetFolder),
      folderPath: targetFolder,
      kind: mapExplorerTypeToLegacyKind(fileType),
      fileType: fileType === 'other' ? 'link' : fileType,
      url: linkUrl.trim(),
      fileMeta: linkUrl.includes('drive.google.com')
        ? 'Google Drive Link'
        : linkUrl.includes('youtube.com') || linkUrl.includes('youtu.be')
        ? 'YouTube Link'
        : linkUrl.includes('vimeo.com')
        ? 'Vimeo Link'
        : 'External Web Link',
      linkedScenes: linkScenes
        .split(',')
        .map((s) => s.trim().replace(/^sc\s*/i, ''))
        .filter(Boolean),
      tags: linkTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      approvalStatus: linkApproval,
      notes: linkNotes.trim() || undefined,
      starred: false,
      storageProvider: 'external-link',
      updatedAt: new Date().toLocaleDateString(),
      updatedAtIso: new Date().toISOString(),
      lastEditedBy: actorLabel,
    };

    onSaveAsset(asset);
    setLinkTitle('');
    setLinkUrl('');
    setLinkScenes('');
    setLinkTags('');
    setLinkNotes('');
    setAddLinkModalOpen(false);
    showToast(`Added "${asset.title}" to ${targetFolder}`, 'success');
  };

  /* ── MOVE / DELETE / STAR / APPROVAL / INLINE EDIT ── */
  const handleMoveAssetsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !moveTargetIds || moveTargetIds.length === 0) return;

    const targetFolder = normalizeFolderPath(moveDestinationFolder || 'General Files');
    const token = await getAccessToken();
    const updated: PlanMediaAsset[] = [];

    for (const id of moveTargetIds) {
      const asset = assets.find((a) => a.id === id);
      if (!asset) continue;
      let nextDriveFolderId = asset.driveFolderId;
      if (token && asset.driveFileId) {
        const res = await moveDriveMediaItemToProjectFolder(
          token,
          asset.driveFileId,
          project.name,
          targetFolder
        ).catch(() => null);
        if (res?.ok) nextDriveFolderId = res.targetFolderId;
      }
      updated.push({
        ...asset,
        folderPath: targetFolder,
        category: mapFolderToCategory(targetFolder),
        driveFolderId: nextDriveFolderId,
        updatedAt: new Date().toLocaleDateString(),
        updatedAtIso: new Date().toISOString(),
        lastEditedBy: actorLabel,
      });
    }

    if (updated.length > 0) onSaveManyAssets(updated);
    setMoveTargetIds(null);
    setSelectedIds(new Set());
    showToast(`Moved ${updated.length} file(s) to ${targetFolder}`, 'success');
  };

  const handleDeleteSingleAsset = async (asset: PlanMediaAsset) => {
    if (!canDelete) {
      showToast('Permission denied: Delete is restricted for your role on Media Library.', 'error');
      return;
    }
    const isPermanentDelete = canDeletePerm;
    const token = await getAccessToken();
    let driveTrashed = false;
    let queuedDriveFileId: string | undefined;

    if (asset.driveFileId) {
      if (token) {
        driveTrashed = await trashDriveMediaItem(token, asset.driveFileId).catch(() => false);
        if (!driveTrashed) {
          queuedDriveFileId = asset.driveFileId;
          onQueueDriveTrash?.([asset.driveFileId]);
        }
      } else {
        queuedDriveFileId = asset.driveFileId;
        onQueueDriveTrash?.([asset.driveFileId]);
      }
    }
    if (isPermanentDelete && asset.localVaultKey) {
      await deleteLocalMediaBlob(asset.localVaultKey).catch(() => false);
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(asset.id);
      return next;
    });
    if (inspectedAssetId === asset.id) setInspectedAssetId(null);
    if (lightboxAssetId === asset.id) setLightboxAssetId(null);

    onDeleteAsset(asset.id, {
      silent: true,
      queueDriveFileId: queuedDriveFileId,
    });
    refreshDriveStatus();

    if (!isPermanentDelete) {
      showToast(
        `Moved "${asset.title}" to temporary trash (Delete Permanent is restricted for your role).`,
        'warn'
      );
    } else if (asset.driveFileId && driveTrashed) {
      showToast(`Deleted "${asset.title}" and moved its Google Drive copy to Trash.`, 'warn');
    } else if (queuedDriveFileId) {
      showToast(
        `Deleted "${asset.title}" locally — queued for Google Drive Trash once Drive is reconnected.`,
        'warn'
      );
    } else {
      showToast(`Deleted "${asset.title}" permanently from Media Library.`, 'warn');
    }
  };

  const handleBulkDelete = async () => {
    if (!canDelete || selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    const token = await getAccessToken();
    let driveTrashedCount = 0;
    const queuedDriveFileIds: string[] = [];

    for (const id of ids) {
      const a = assets.find((x) => x.id === id);
      if (!a) continue;
      if (a.driveFileId) {
        if (token) {
          const ok = await trashDriveMediaItem(token, a.driveFileId).catch(() => false);
          if (ok) driveTrashedCount += 1;
          else queuedDriveFileIds.push(a.driveFileId);
        } else {
          queuedDriveFileIds.push(a.driveFileId);
        }
      }
      if (a.localVaultKey) {
        await deleteLocalMediaBlob(a.localVaultKey).catch(() => false);
      }
    }
    if (queuedDriveFileIds.length > 0) {
      onQueueDriveTrash?.(queuedDriveFileIds);
    }
    onDeleteManyAssets(ids, {
      silent: true,
      queueDriveFileIds: queuedDriveFileIds.length > 0 ? queuedDriveFileIds : undefined,
    });
    if (inspectedAssetId && selectedIds.has(inspectedAssetId)) setInspectedAssetId(null);
    if (lightboxAssetId && selectedIds.has(lightboxAssetId)) setLightboxAssetId(null);
    setSelectedIds(new Set());
    refreshDriveStatus();

    if (queuedDriveFileIds.length > 0) {
      showToast(
        `Deleted ${ids.length} file(s) locally (${queuedDriveFileIds.length} queued for Google Drive Trash on reconnect).`,
        'warn'
      );
    } else if (driveTrashedCount > 0) {
      showToast(
        `Deleted ${ids.length} file(s) and moved ${driveTrashedCount} Google Drive copy(ies) to Trash.`,
        'warn'
      );
    } else {
      showToast(`Deleted ${ids.length} file(s) permanently from Media Library.`, 'warn');
    }
  };

  const handleBulkApproval = (status: MediaApprovalStatus) => {
    if (!canEdit || selectedIds.size === 0) return;
    const updated = assets
      .filter((a) => selectedIds.has(a.id))
      .map((a) => ({
        ...a,
        approvalStatus: status,
        updatedAt: new Date().toLocaleDateString(),
        updatedAtIso: new Date().toISOString(),
        lastEditedBy: actorLabel,
      }));
    if (updated.length > 0) onSaveManyAssets(updated);
    setSelectedIds(new Set());
    showToast(`Marked ${updated.length} file(s) as ${status}`, 'success');
  };

  const toggleStar = (asset: PlanMediaAsset) => {
    if (!canEdit) return;
    onSaveAsset({
      ...asset,
      starred: !asset.starred,
      updatedAt: asset.updatedAt,
    });
  };

  const cycleApproval = (asset: PlanMediaAsset) => {
    if (!canEdit) return;
    const idx = MEDIA_APPROVAL_STATUSES.indexOf(asset.approvalStatus);
    const next = MEDIA_APPROVAL_STATUSES[(idx + 1) % MEDIA_APPROVAL_STATUSES.length];
    onSaveAsset({
      ...asset,
      approvalStatus: next,
      updatedAt: new Date().toLocaleDateString(),
      updatedAtIso: new Date().toISOString(),
      lastEditedBy: actorLabel,
    });
    showToast(`Marked "${asset.title}" as ${next}`, 'success');
  };

  const handleSaveLightboxEdits = async (
    asset: PlanMediaAsset,
    updates: {
      title: string;
      folderPath: string;
      approvalStatus: MediaApprovalStatus;
      linkedScenes: string[];
      tags: string[];
      notes: string;
    }
  ) => {
    const token = await getAccessToken();
    const normFolder = normalizeFolderPath(updates.folderPath || 'General Files');
    let nextDriveFolderId = asset.driveFolderId;

    if (token && asset.driveFileId) {
      if (updates.title !== asset.title) {
        await renameDriveMediaItem(token, asset.driveFileId, updates.title).catch(() => false);
      }
      if (normFolder !== resolveAssetFolderPath(asset)) {
        const mv = await moveDriveMediaItemToProjectFolder(
          token,
          asset.driveFileId,
          project.name,
          normFolder
        ).catch(() => null);
        if (mv?.ok) nextDriveFolderId = mv.targetFolderId;
      }
    }

    onSaveAsset({
      ...asset,
      title: updates.title,
      fileName: updates.title,
      folderPath: normFolder,
      category: mapFolderToCategory(normFolder),
      approvalStatus: updates.approvalStatus,
      linkedScenes: updates.linkedScenes,
      tags: updates.tags,
      notes: updates.notes || undefined,
      driveFolderId: nextDriveFolderId,
      updatedAt: new Date().toLocaleDateString(),
      updatedAtIso: new Date().toISOString(),
      lastEditedBy: actorLabel,
    });
    showToast('Saved file metadata', 'success');
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleSelected =
    filteredAssets.length > 0 && filteredAssets.every((a) => selectedIds.has(a.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredAssets.map((a) => a.id)));
    }
  };

  /* ── RENDER RECURSIVE FOLDER TREE NODE (DESKTOP SIDEBAR) ── */
  const renderTreeNode = (node: MediaFolderTreeNode): React.ReactNode => {
    const isActive = quickView === 'folder' && currentFolderPath === node.path;
    const hasChildren = node.children.length > 0;
    const isExpanded = Boolean(expandedFolders[node.path]) || isInsideFolder(node.path, currentFolderPath);

    return (
      <div key={node.path}>
        <div
          className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors ${
            isActive
              ? 'bg-[#DEEBFF] text-[#0052CC] font-bold'
              : 'text-[var(--txt-2)] hover:bg-[var(--bg-input)] font-semibold'
          }`}
          style={{ paddingLeft: `${8 + node.depth * 14}px` }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpandedFolders((prev) => ({
                  ...prev,
                  [node.path]: !isExpanded,
                }));
              }}
              aria-label={`Toggle ${node.name} subfolders`}
              className="p-0.5 rounded hover:bg-black/5 cursor-pointer shrink-0"
            >
              {isExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}

          <button
            type="button"
            onClick={() => selectFolderPath(node.path)}
            className="flex items-center gap-1.5 flex-1 min-w-0 text-left cursor-pointer"
          >
            {isActive ? (
              <FolderOpen className="w-3.5 h-3.5 text-[#0052CC] shrink-0" />
            ) : (
              <Folder className="w-3.5 h-3.5 text-[#FFAB00] shrink-0" />
            )}
            <span className="truncate">{node.name}</span>
          </button>

          <span className="text-[10px] font-mono text-[var(--txt-3)] shrink-0">
            {node.totalCount}
          </span>
        </div>

        {hasChildren && isExpanded && (
          <div className="mt-0.5 space-y-0.5">
            {node.children.map((ch) => renderTreeNode(ch))}
          </div>
        )}
      </div>
    );
  };

  const selectFolderPath = (path: string) => {
    setQuickView('folder');
    setCurrentFolderPath(path);
    setSelectedIds(new Set());
    setMobileFoldersDrawerOpen(false);
  };

  const selectQuickViewMode = (mode: ExplorerQuickView) => {
    setQuickView(mode);
    if (mode !== 'folder') {
      setCurrentFolderPath('');
    }
    setSelectedIds(new Set());
    setMobileFoldersDrawerOpen(false);
  };

  const renderSidebarNavigationContent = () => (
    <>
      {/* Quick Views */}
      <div className="p-2.5 space-y-0.5 border-b border-[var(--border)] shrink-0">
        <div className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
          Quick Views
        </div>
        {[
          {
            id: 'all' as ExplorerQuickView,
            label: 'All Files',
            count: assets.length,
            icon: Layers,
          },
          {
            id: 'starred' as ExplorerQuickView,
            label: 'Starred',
            count: starredCount,
            icon: Star,
          },
          {
            id: 'recent' as ExplorerQuickView,
            label: 'Recent',
            count: recentCount,
            icon: Clock,
          },
          {
            id: 'pending-drive' as ExplorerQuickView,
            label: 'Pending Drive Sync',
            count: pendingLocalDriveAssets.length,
            icon: CloudUpload,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = quickView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectQuickViewMode(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                active
                  ? 'bg-[#DEEBFF] text-[#0052CC] font-extrabold'
                  : 'text-[var(--txt-2)] hover:bg-[var(--bg-input)] font-semibold'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    item.id === 'starred' && active
                      ? 'fill-[#FFAB00] text-[#FFAB00]'
                      : item.id === 'pending-drive' && item.count > 0
                      ? 'text-[#974F0C]'
                      : ''
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                  item.id === 'pending-drive' && item.count > 0
                    ? 'bg-[#FFFAE6] text-[#974F0C] font-bold'
                    : active
                    ? 'bg-white/70 text-[#0052CC]'
                    : 'text-[var(--txt-3)]'
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Expandable Project Folder Tree (Fills all remaining height — zero blank gap) */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1 min-h-0">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
            Project Folders
          </span>
          {canUploadFiles && (
            <button
              type="button"
              onClick={() => {
                setNewFolderName('');
                setNewFolderModalOpen(true);
                setMobileFoldersDrawerOpen(false);
              }}
              aria-label="Create Folder in Sidebar"
              title="New Folder"
              className="p-1 rounded hover:bg-[var(--bg-input)] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => selectFolderPath('')}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
            quickView === 'folder' && currentFolderPath === ''
              ? 'bg-[#DEEBFF] text-[#0052CC] font-extrabold'
              : 'text-[var(--txt-2)] hover:bg-[var(--bg-input)] font-semibold'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Media Library (Root)</span>
          </span>
          <span className="text-[10px] font-mono">{assets.length}</span>
        </button>

        <div className="pt-0.5 space-y-0.5">
          {folderTree.map((node) => renderTreeNode(node))}
        </div>
      </div>

      {/* Docked Bottom Storage, Google Drive & 12h Auto-Backup Summary */}
      <div className="p-3 border-t border-[var(--border)] bg-[var(--bg-input)]/60 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-1 text-[11px]">
          <span className="font-bold text-[var(--txt)] inline-flex items-center gap-1.5 min-w-0">
            {driveStatus.state === 'connected' ? (
              <Cloud className="w-3.5 h-3.5 text-[#006644] shrink-0" />
            ) : driveStatus.state === 'expired' ? (
              <AlertTriangle className="w-3.5 h-3.5 text-[#974F0C] shrink-0" />
            ) : (
              <HardDrive className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
            )}
            <span className="truncate">
              {driveStatus.state === 'connected'
                ? 'Google Drive Connected'
                : driveStatus.state === 'expired'
                ? 'Drive Session Expired'
                : 'Local Vault Mode'}
            </span>
          </span>
          {!driveConnected && onOpenDriveSettings && (
            <button
              type="button"
              onClick={onOpenDriveSettings}
              className="text-[10px] font-bold text-[#0052CC] hover:underline shrink-0 cursor-pointer"
            >
              Settings
            </button>
          )}
        </div>
        <div
          className="text-[10px] font-mono text-[var(--txt-3)] truncate"
          title={`Projects/${project.name}/Media Library`}
        >
          Projects/{project.name}/Media Library
        </div>
        <div className="flex items-center justify-between text-[10.5px] text-[var(--txt-2)]">
          <span>
            {driveBackedCount} Drive · {pendingLocalDriveAssets.length} Local
          </span>
          <span className="font-mono font-bold text-[var(--txt)]">
            {formatFileSize(totalSizeBytes)}
          </span>
        </div>

        {/* Automatic 12-Hour Media Backup Status, Activity Summary, Toggle & Push Now */}
        <div
          data-testid="media-auto-backup-12h-card"
          className="pt-2 border-t border-[var(--border)] space-y-1.5"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10.5px] font-bold text-[var(--txt)] inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#0052CC]" />
              <span>Auto-Push (12h)</span>
            </span>
            <button
              type="button"
              data-testid="media-auto-backup-12h-toggle"
              onClick={() => onToggleMediaAutoBackup?.(!mediaAutoBackupState.enabled)}
              aria-label={
                mediaAutoBackupState.enabled
                  ? 'Pause 12-hour automatic Drive backup'
                  : 'Enable 12-hour automatic Drive backup'
              }
              className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold cursor-pointer transition-colors ${
                mediaAutoBackupState.enabled
                  ? 'bg-[#E3FCEF] text-[#006644] border border-[#ABF5D1]'
                  : 'bg-[var(--bg-card)] text-[var(--txt-3)] border border-[var(--border)]'
              }`}
            >
              {mediaAutoBackupState.enabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <div
            data-testid="sidebar-media-auto-backup-summary"
            title={formatMediaAutoBackupActivitySummary(mediaAutoBackupState)}
            className="text-[10px] text-[var(--txt-2)] truncate"
          >
            {mediaAutoBackupState.lastStatus === 'waiting-drive' && !driveConnected
              ? 'Waiting for Drive session'
              : formatMediaAutoBackupActivitySummary(mediaAutoBackupState)}
          </div>
          <div className="flex items-center justify-between gap-1.5 text-[10px]">
            <span className="font-semibold text-[#0052CC] truncate">
              Next: {autoBackupSchedule.formattedCountdown}
            </span>
            {canEdit && (effectiveTotalPendingCount > 0 || pendingDriveTrashIds.length > 0) && (
              <button
                type="button"
                data-testid="sidebar-push-now-btn"
                disabled={pushingPending || mediaAutoBackupState.lastStatus === 'running'}
                onClick={() => {
                  setMobileFoldersDrawerOpen(false);
                  if (onRunMediaAutoBackupNow) {
                    void onRunMediaAutoBackupNow();
                  } else {
                    void handlePushPendingToDrive();
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0052CC] hover:bg-[#0747A6] text-white text-[9.5px] font-bold cursor-pointer disabled:opacity-50 shrink-0"
              >
                <CloudUpload className="w-2.5 h-2.5" />
                <span>
                  {pushingPending || mediaAutoBackupState.lastStatus === 'running'
                    ? 'Pushing…'
                    : 'Push Now'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div
      data-testid="media-explorer-root"
      className="h-full flex flex-col overflow-hidden bg-[var(--bg)]"
      onDragOver={(e) => {
        e.preventDefault();
        if (canUploadFiles) setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDraggingOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        if (e.dataTransfer.files?.length > 0) {
          if (!canUploadFiles) {
            showToast('Media Library uploads are strictly restricted to Master Admin only.', 'error');
            return;
          }
          void handleUploadFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Hidden Universal Multi-File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="*/*"
        className="hidden"
        aria-label="Upload files to Media Library"
        onChange={(e) => {
          if (e.target.files?.length) {
            void handleUploadFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Hidden Single-File Input for Re-uploading Missing Local-Only Stubs */}
      <input
        ref={reuploadInputRef}
        type="file"
        accept="*/*"
        className="hidden"
        data-testid="media-reupload-file-input"
        aria-label="Re-upload replacement file"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) {
            void handleReuploadFileSelected(picked);
          } else {
            setReuploadTargetAsset(null);
          }
          e.target.value = '';
        }}
      />

      {/* Unified Sticky Top Explorer Command & Breadcrumb Bar */}
      <div className="bg-[var(--bg-card)] border-b border-[var(--border)] px-3 sm:px-4 py-2 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Sidebar/Drawer toggle + Breadcrumbs + Drive Badge */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {/* Mobile Slide-Over Folders Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileFoldersDrawerOpen(true)}
              aria-label="Open Folders Drawer"
              className="lg:hidden inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] cursor-pointer shrink-0"
            >
              <FolderTree className="w-4 h-4 text-[#0052CC]" />
            </button>

            {/* Desktop Left Sidebar Toggle */}
            <button
              type="button"
              onClick={() => setTreeSidebarOpen((v) => !v)}
              aria-label={treeSidebarOpen ? 'Hide Folder Tree' : 'Show Folder Tree'}
              className="hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] cursor-pointer shrink-0"
            >
              {treeSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>

            {/* Breadcrumb Path Bar */}
            <div
              data-testid="media-explorer-breadcrumbs"
              className="flex items-center gap-1 text-xs overflow-x-auto min-w-0"
            >
              {quickView !== 'folder' ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => selectFolderPath('')}
                    className="px-2 py-1 rounded-md text-[var(--txt-2)] hover:bg-[var(--bg-input)] font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Media Library
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                  <span className="px-2 py-1 rounded-md bg-[#DEEBFF] text-[#0052CC] font-extrabold whitespace-nowrap">
                    {quickView === 'all'
                      ? 'All Files'
                      : quickView === 'starred'
                      ? 'Starred'
                      : quickView === 'recent'
                      ? 'Recent'
                      : 'Pending Drive Sync'}
                  </span>
                </div>
              ) : (
                <>
                  {currentFolderPath && (
                    <button
                      type="button"
                      onClick={() => selectFolderPath(getParentFolderPath(currentFolderPath))}
                      aria-label="Go to parent folder"
                      className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded hover:bg-[var(--bg-input)] text-[var(--txt-2)] font-bold cursor-pointer shrink-0"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Up</span>
                    </button>
                  )}
                  {breadcrumbs.map((crumb, idx) => {
                    const isLast = idx === breadcrumbs.length - 1;
                    return (
                      <React.Fragment key={crumb.path || 'root'}>
                        {idx > 0 && (
                          <ChevronRight className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                        )}
                        <button
                          type="button"
                          onClick={() => selectFolderPath(crumb.path)}
                          className={`px-2 py-1 rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                            isLast
                              ? 'bg-[#DEEBFF] text-[#0052CC] font-extrabold'
                              : 'text-[var(--txt-2)] hover:bg-[var(--bg-input)] font-semibold'
                          }`}
                        >
                          {crumb.label}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </>
              )}
            </div>

            {/* Compact Clickable Drive Status Badge (Desktop xl+) */}
            <div className="hidden xl:inline-flex items-center ml-2 shrink-0">
              {driveStatus.state === 'connected' ? (
                <button
                  type="button"
                  data-testid="media-drive-status-btn"
                  onClick={() => onOpenDriveSettings?.()}
                  title="Google Drive connected — click to open Drive & Cloud Sync settings"
                  className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] border border-[#ABF5D1] hover:brightness-95 cursor-pointer"
                >
                  <Cloud className="w-3 h-3 shrink-0" />
                  <span>Google Drive</span>
                </button>
              ) : driveStatus.state === 'expired' ? (
                <button
                  type="button"
                  data-testid="media-drive-status-btn"
                  onClick={() => onOpenDriveSettings?.()}
                  title="Open Drive & Cloud Sync Settings to reconnect Google Drive"
                  className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded bg-[#FFFAE6] text-[#974F0C] border border-[#FFE380] hover:bg-[#FFF0B3] cursor-pointer"
                >
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>Drive Session Expired · Re-connect in Settings</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="media-drive-status-btn"
                  onClick={() => onOpenDriveSettings?.()}
                  title="Open Drive & Cloud Sync Settings to sign in to Google Drive"
                  className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-input)] text-[var(--txt-3)] border border-[var(--border)] hover:border-[#0052CC] hover:text-[#0052CC] cursor-pointer"
                >
                  <HardDrive className="w-3 h-3 shrink-0" />
                  <span>Local Vault · Sign in via Settings for Drive</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Single-Row Major Action (+ Upload) + Three-Dot Menu */}
          <div className="ml-auto flex sm:hidden items-center justify-end gap-1.5 shrink-0">
            {canCreate && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
              </button>
            )}
            <MobileThreeDotMenu
              testId="media-mobile-top-menu"
              title="Media Library Options"
              subtitle={`Projects/${project.name}/Media Library${currentFolderPath ? `/${currentFolderPath}` : ''}`}
              ariaLabel="Media Library options"
              badgeCount={activeFiltersCount + (starredOnly ? 1 : 0)}
              items={[
                {
                  id: 'new-folder',
                  label: 'New Folder',
                  icon: <FolderPlus className="w-4 h-4 text-[#FFAB00]" />,
                  hidden: !canCreate,
                  onClick: () => {
                    setNewFolderName('');
                    setNewFolderModalOpen(true);
                  },
                },
                {
                  id: 'add-link',
                  label: 'Add External Link',
                  icon: <Link2 className="w-4 h-4 text-[#0052CC]" />,
                  hidden: !canCreate,
                  onClick: () => setAddLinkModalOpen(true),
                },
                {
                  id: 'toggle-view',
                  label: viewMode === 'table' ? 'Switch to Grid View' : 'Switch to List View',
                  icon:
                    viewMode === 'table' ? (
                      <LayoutGrid className="w-4 h-4 text-[var(--txt-2)]" />
                    ) : (
                      <List className="w-4 h-4 text-[var(--txt-2)]" />
                    ),
                  separatorBefore: canEdit,
                  onClick: () => setViewMode((v) => (v === 'table' ? 'grid' : 'table')),
                },
                {
                  id: 'starred-only',
                  label: starredOnly ? 'Show All Files (Starred Active)' : 'Starred Only',
                  icon: (
                    <Star
                      className={`w-4 h-4 ${
                        starredOnly ? 'fill-[#FFAB00] text-[#FFAB00]' : 'text-[var(--txt-2)]'
                      }`}
                    />
                  ),
                  active: starredOnly,
                  badge: starredOnly ? 'ON' : undefined,
                  onClick: () => setStarredOnly((v) => !v),
                },
                {
                  id: 'filters-sort',
                  label: mobileFiltersOpen ? 'Hide Filters & Sort' : 'Filters & Sort',
                  icon: <SlidersHorizontal className="w-4 h-4 text-[var(--txt-2)]" />,
                  active: mobileFiltersOpen || activeFiltersCount > 0,
                  badge: activeFiltersCount > 0 ? activeFiltersCount : undefined,
                  onClick: () => setMobileFiltersOpen((v) => !v),
                },
                {
                  id: 'sync-drive',
                  label: syncingDrive
                    ? 'Syncing from Google Drive...'
                    : driveConnected
                    ? 'Sync with Google Drive'
                    : 'Sync with Google Drive (Settings)',
                  icon: (
                    <RefreshCw
                      className={`w-4 h-4 ${
                        driveConnected ? 'text-[#006644]' : 'text-[#974F0C]'
                      } ${syncingDrive ? 'animate-spin' : ''}`}
                    />
                  ),
                  disabled: syncingDrive,
                  separatorBefore: true,
                  onClick: () => void handleSyncFromDrive(),
                },
                {
                  id: 'push-pending',
                  label: pushingPending
                    ? 'Pushing Pending Files...'
                    : 'Push Pending to Google Drive',
                  icon: <CloudUpload className="w-4 h-4 text-[#974F0C]" />,
                  tone: pendingLocalDriveAssets.length > 0 ? 'warn' : 'default',
                  badge: pendingLocalDriveAssets.length > 0 ? pendingLocalDriveAssets.length : undefined,
                  hidden: !canEdit || (pendingLocalDriveAssets.length === 0 && pendingDriveTrashIds.length === 0),
                  disabled: pushingPending,
                  onClick: () => void handlePushPendingToDrive(),
                },
                {
                  id: 'auto-backup-12h',
                  label: mediaAutoBackupState.enabled
                    ? `Auto-Backup Every 12h (${autoBackupSchedule.formattedCountdown})`
                    : 'Auto-Backup Every 12h (Paused)',
                  icon: <Clock className="w-4 h-4 text-[#0052CC]" />,
                  active: mediaAutoBackupState.enabled,
                  badge: mediaAutoBackupState.enabled ? 'ON' : 'OFF',
                  onClick: () => onToggleMediaAutoBackup?.(!mediaAutoBackupState.enabled),
                },
                {
                  id: 'open-drive-settings',
                  label:
                    driveStatus.state === 'expired'
                      ? 'Re-authorize Google Drive in Settings'
                      : 'Google Drive Settings',
                  icon: <Cloud className="w-4 h-4 text-[#0052CC]" />,
                  hidden: driveConnected || !onOpenDriveSettings,
                  onClick: () => onOpenDriveSettings?.(),
                },
              ]}
            />
          </div>

          {/* Desktop sm+ Action Controls */}
          <div className="hidden sm:flex items-center gap-1.5 flex-wrap shrink-0">
            {canEdit && (pendingLocalDriveAssets.length > 0 || pendingDriveTrashIds.length > 0) && (
              <button
                type="button"
                data-testid="media-push-drive-btn"
                onClick={() => void handlePushPendingToDrive()}
                disabled={pushingPending}
                title={
                  driveConnected
                    ? `Push ${pendingLocalDriveAssets.length} pending local file(s) to Google Drive`
                    : 'Google Drive not connected — click for status or re-authorize in Settings'
                }
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#FFFAE6] border border-[#FFE380] text-[#974F0C] hover:bg-[#FFF0B3] text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>
                  {pushingPending
                    ? 'Pushing...'
                    : `Push (${pendingLocalDriveAssets.length || pendingDriveTrashIds.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              data-testid="media-sync-drive-btn"
              onClick={() => void handleSyncFromDrive()}
              disabled={syncingDrive}
              title={
                driveConnected
                  ? '2-way sync with Google Drive Media Library'
                  : 'Re-authorize Google Drive in Settings to sync'
              }
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-bold cursor-pointer disabled:opacity-60 ${
                driveConnected
                  ? 'bg-[var(--bg-input)] border-[var(--border)] hover:border-[#0052CC] text-[var(--txt-2)]'
                  : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--txt-3)] hover:border-[#974F0C] hover:text-[#974F0C]'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingDrive ? 'animate-spin' : ''}`} />
              <span>{syncingDrive ? 'Syncing...' : 'Sync'}</span>
            </button>

            {!canUploadFiles && (
              <span
                data-testid="media-upload-master-only-badge"
                title="Only Master Admin can upload files to Media Library"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFFAE6] border border-[#FFE380] text-[#974F0C] text-[10.5px] font-bold"
              >
                Uploads: Master Admin Only
              </span>
            )}

            {canUploadFiles && (
              <>
                <button
                  type="button"
                  data-testid="media-new-folder-btn"
                  onClick={() => {
                    setNewFolderName('');
                    setNewFolderModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#FFAB00]" />
                  <span>New Folder</span>
                </button>
                <button
                  type="button"
                  data-testid="media-add-link-btn"
                  onClick={() => setAddLinkModalOpen(true)}
                  aria-label="Add External Link"
                  title="Add External Link"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#0052CC]" />
                  <span>Add Link</span>
                </button>
                <button
                  type="button"
                  data-testid="media-upload-files-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Files</span>
                </button>
              </>
            )}

            {/* Desktop sm+ List / Grid Switcher */}
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-input)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Detailed List View"
                className={`p-1.5 rounded-md cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#0052CC] text-white'
                    : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Thumbnail Grid View"
                className={`p-1.5 rounded-md cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#0052CC] text-white'
                    : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Option A Desktop Right Inspector Panel Toggle */}
            <button
              type="button"
              onClick={() => setInspectorOpen((v) => !v)}
              aria-label={inspectorOpen ? 'Hide Details Panel' : 'Show Details Panel'}
              title={inspectorOpen ? 'Hide Details & Preview Panel' : 'Show Details & Preview Panel'}
              className={`hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg border cursor-pointer shrink-0 ${
                inspectorOpen
                  ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                  : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--txt-2)] hover:border-[#0052CC]'
              }`}
            >
              {inspectorOpen ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Upload Progress Bar */}
        {uploadProgress?.active && (
          <div className="rounded-lg bg-[#F4F8FF] border border-[#B3D4FF] p-2 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-[#0052CC]">
              <span className="truncate">
                Uploading {uploadProgress.current}/{uploadProgress.total}: {uploadProgress.fileName}
              </span>
              <span className="font-mono shrink-0">{uploadProgress.percent}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#DEEBFF] overflow-hidden">
              <div
                className="h-full bg-[#0052CC] transition-all duration-150"
                style={{ width: `${uploadProgress.percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Full-Height 3-Pane Explorer Body (Left Docked Tree + Center Explorer + Right Inspector) */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Pane 1: Full-Height Docked Left Sidebar (Desktop lg+) */}
        {treeSidebarOpen && (
          <aside
            data-testid="media-folder-tree"
            className="hidden lg:flex flex-col w-60 shrink-0 bg-[var(--bg-card)] border-r border-[var(--border)] h-full overflow-hidden"
          >
            {renderSidebarNavigationContent()}
          </aside>
        )}

        {/* Pane 2: Center Explorer Workspace */}
        <div
          className={`flex-1 min-w-0 flex flex-col overflow-hidden transition-colors ${
            isDraggingOver ? 'ring-2 ring-inset ring-[#0052CC] bg-[#F4F8FF]/60' : ''
          }`}
        >
          {/* Compact Sticky Search, Filter & Sort Toolbar */}
          <div className="bg-[var(--bg-card)] border-b border-[var(--border)] px-3 sm:px-4 py-2 shrink-0 space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-[var(--txt-3)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search files, extensions (.pdf, .mp4), scenes, or tags..."
                  aria-label="Search Media Explorer"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                />
              </div>

              <button
                type="button"
                onClick={() => setStarredOnly((v) => !v)}
                aria-label="Filter starred files only"
                className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer shrink-0 ${
                  starredOnly
                    ? 'bg-[#FFFAE6] border-[#FFE380] text-[#974F0C]'
                    : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--txt-2)]'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${starredOnly ? 'fill-[#FFAB00] text-[#FFAB00]' : ''}`} />
                <span>Starred</span>
              </button>
            </div>

            {/* Slim Mobile-Only Drive Reconnect Strip (Only when disconnected with pending work or expired session) */}
            {!driveConnected &&
              !mobileReconnectDismissed &&
              (pendingLocalDriveAssets.length > 0 ||
                pendingDriveTrashIds.length > 0 ||
                driveStatus.state === 'expired') && (
                <div
                  data-testid="mobile-drive-reconnect-strip"
                  className="sm:hidden flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FFFAE6] border border-[#FFE380] text-[11px] text-[#974F0C]"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-semibold truncate">
                      {driveStatus.state === 'expired'
                        ? 'Drive session expired'
                        : `${pendingLocalDriveAssets.length || pendingDriveTrashIds.length} pending · Connect Drive`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onOpenDriveSettings && (
                      <button
                        type="button"
                        data-testid="mobile-drive-reconnect-btn"
                        onClick={onOpenDriveSettings}
                        className="px-2 py-0.5 rounded bg-[#974F0C] text-white text-[10.5px] font-bold cursor-pointer"
                      >
                        {driveStatus.state === 'expired' ? 'Reconnect' : 'Settings'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMobileReconnectDismissed(true)}
                      aria-label="Dismiss Drive reconnect reminder"
                      className="p-0.5 rounded hover:bg-[#FFE380]/60 text-[#974F0C] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

            {/* Filter & Sort Controls (Always visible on sm+, toggleable on mobile) */}
            <div
              className={`${
                mobileFiltersOpen
                  ? 'grid grid-cols-2 gap-2 pt-0.5'
                  : 'hidden sm:flex sm:items-center sm:flex-wrap sm:gap-2'
              }`}
            >
              <select
                value={fileTypeFilter}
                onChange={(e) =>
                  setFileTypeFilter(e.target.value as 'All' | ExplorerFileType)
                }
                aria-label="Filter by file type"
                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
              >
                {EXPLORER_FILE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                value={approvalFilter}
                onChange={(e) =>
                  setApprovalFilter(e.target.value as 'All' | MediaApprovalStatus)
                }
                aria-label="Filter by approval status"
                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
              >
                <option value="All">All Approvals</option>
                {MEDIA_APPROVAL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={sceneFilter}
                onChange={(e) => setSceneFilter(e.target.value)}
                placeholder="Scene # (e.g. 4)"
                aria-label="Filter by scene number"
                className="w-full sm:w-28 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
              />

              <div className="flex items-center gap-1 col-span-2 sm:col-span-1 sm:ml-auto">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as MediaSortField)}
                  aria-label="Sort files by"
                  className="flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                >
                  <option value="updated">Sort: Modified</option>
                  <option value="name">Sort: Name</option>
                  <option value="size">Sort: Size</option>
                  <option value="type">Sort: Type</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                  aria-label="Toggle sort direction"
                  title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt-2)] cursor-pointer shrink-0"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>{sortDir === 'asc' ? 'A–Z' : 'Z–A'}</span>
                </button>
              </div>

              {quickView === 'folder' && currentFolderPath && (
                <label className="col-span-2 sm:col-span-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--txt-3)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={searchAllFolders}
                    onChange={(e) => setSearchAllFolders(e.target.checked)}
                    className="rounded border-[var(--border)]"
                  />
                  <span>Search all folders</span>
                </label>
              )}
            </div>
          </div>

          {/* Scrollable Explorer Content Area */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
            {/* Drag Overlay Hint */}
            {isDraggingOver && (
              <div className="rounded-xl border-2 border-dashed border-[#0052CC] bg-[#DEEBFF]/70 p-4 text-center text-xs font-extrabold text-[#0052CC]">
                Drop files here to upload into {currentFolderPath || 'Media Library / General Files'}
              </div>
            )}

            {/* Pending Drive Sync Readiness Banner (Ready to Push vs Original Device Only + Clean Up Missing) */}
            {quickView === 'pending-drive' && pendingLocalDriveAssets.length > 0 && (
              <div
                data-testid="pending-drive-status-banner"
                className="rounded-xl border border-[#FFE380] bg-[#FFFAE6] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 font-extrabold text-[#006644] bg-[#E3FCEF] border border-[#ABF5D1] px-2 py-0.5 rounded">
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>{readyToPushAssets.length} Ready to Push</span>
                  </span>
                  {missingLocalOnlyAssets.length > 0 && (
                    <span className="inline-flex items-center gap-1 font-extrabold text-[#BF2600] bg-[#FFEBE6] border border-[#FFBDAD] px-2 py-0.5 rounded">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{missingLocalOnlyAssets.length} Original Device Only</span>
                    </span>
                  )}
                  <span className={`text-[11px] text-[#5E6C84] ${inspectorOpen ? 'hidden 2xl:inline' : ''}`}>
                    {missingLocalOnlyAssets.length > 0
                      ? 'Re-upload missing files here or clean up orphaned stubs.'
                      : 'All pending files are staged and ready to push to Google Drive.'}
                  </span>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    {readyToPushAssets.length > 0 && (
                      <button
                        type="button"
                        data-testid="pending-banner-push-ready-btn"
                        disabled={pushingPending}
                        onClick={() =>
                          void handlePushAssetsList(readyToPushAssets, {
                            includeQueuedTrash: true,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        <CloudUpload className="w-3.5 h-3.5" />
                        <span>
                          {pushingPending
                            ? 'Pushing...'
                            : `Push Ready (${readyToPushAssets.length})`}
                        </span>
                      </button>
                    )}
                    {canDelete && missingLocalOnlyAssets.length > 0 && (
                      <button
                        type="button"
                        data-testid="cleanup-missing-btn"
                        onClick={() => setCleanupMissingModalOpen(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] hover:bg-[#FFBDAD]/70 text-[#BF2600] text-[11px] font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clean Up Missing ({missingLocalOnlyAssets.length})</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Multi-Select Bulk Action Bar */}
            {selectedIds.size > 0 && (
              <div
                data-testid="media-bulk-bar"
                className="bg-[#091E42] text-white rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sticky top-0 z-20 shadow-md"
              >
                <div className="flex items-center gap-2 font-bold">
                  <Check className="w-4 h-4 text-[#57D9A3]" />
                  <span>{selectedIds.size} selected</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="text-[11px] text-white/75 hover:text-white underline cursor-pointer ml-1"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {canEdit && selectedPendingAssets.length > 0 && (
                    <button
                      type="button"
                      data-testid="bulk-push-drive-btn"
                      disabled={pushingPending}
                      onClick={() => void handlePushSelectedToDrive()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFAB00] hover:bg-[#FF991F] text-[#172B4D] font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      <span>
                        {pushingPending
                          ? 'Pushing...'
                          : `Push to Drive (${selectedPendingAssets.length})`}
                      </span>
                    </button>
                  )}
                  {canExport && (
                    <button
                      type="button"
                      onClick={() => void handleBulkDownloadZip()}
                      disabled={zipping}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold cursor-pointer disabled:opacity-60"
                    >
                      {zipping ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Archive className="w-3.5 h-3.5" />
                      )}
                      <span>Download ZIP</span>
                    </button>
                  )}
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMoveTargetIds(Array.from(selectedIds));
                          setMoveDestinationFolder(currentFolderPath || 'General Files');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold cursor-pointer"
                      >
                        <FolderInput className="w-3.5 h-3.5" />
                        <span>Move</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkApproval('Approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00875A] hover:bg-[#006644] font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    </>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleBulkDelete()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Collapsible Subfolder Cards */}
            {childFolders.length > 0 && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setFoldersExpanded((v) => !v)}
                  className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)] hover:text-[var(--txt)] px-0.5 cursor-pointer"
                >
                  {foldersExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                  <span>Folders ({childFolders.length})</span>
                </button>
                {foldersExpanded && (
                  <div className="flex sm:grid sm:grid-cols-3 xl:grid-cols-4 gap-2 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0">
                    {childFolders.map((folder) => (
                      <div
                        key={folder.path}
                        className="group min-w-[152px] max-w-[180px] shrink-0 sm:min-w-0 sm:max-w-none sm:shrink bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#0052CC] rounded-xl px-2.5 py-2 flex items-center justify-between gap-1.5 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => selectFolderPath(folder.path)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <Folder className="w-4 h-4 text-[#FFAB00] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[var(--txt)] group-hover:text-[#0052CC] truncate">
                              {folder.name}
                            </div>
                            <div className="text-[10px] text-[var(--txt-3)] truncate">
                              {folder.itemCount} file{folder.itemCount === 1 ? '' : 's'}
                              {folder.subfolderCount > 0
                                ? ` · ${folder.subfolderCount} sub`
                                : ''}
                            </div>
                          </div>
                        </button>

                        {(canEdit || canDelete) && (
                          <>
                            <div className="sm:hidden shrink-0">
                              <MobileThreeDotMenu
                                size="sm"
                                title={folder.name}
                                subtitle={`${folder.itemCount} file${folder.itemCount === 1 ? '' : 's'}`}
                                ariaLabel={`Options for folder ${folder.name}`}
                                items={[
                                  {
                                    id: 'rename-folder',
                                    label: 'Rename Folder',
                                    icon: <Pencil className="w-4 h-4 text-[#0052CC]" />,
                                    hidden: !canEdit,
                                    onClick: () => {
                                      setRenameTarget({ kind: 'folder', folderPath: folder.path });
                                      setRenameValue(folder.name);
                                    },
                                  },
                                  {
                                    id: 'delete-folder',
                                    label: 'Delete Folder',
                                    icon: <Trash2 className="w-4 h-4" />,
                                    tone: 'danger',
                                    hidden: !canDelete,
                                    onClick: () => void handleDeleteFolder(folder.path),
                                  },
                                ]}
                              />
                            </div>
                            <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenameTarget({ kind: 'folder', folderPath: folder.path });
                                    setRenameValue(folder.name);
                                  }}
                                  aria-label={`Rename folder ${folder.name}`}
                                  className="p-1 rounded hover:bg-[var(--bg-input)] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteFolder(folder.path)}
                                  aria-label={`Delete folder ${folder.name}`}
                                  className="p-1 rounded hover:bg-[#FFEBE6] text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          {/* Files Section */}
          {filteredAssets.length === 0 ? (
            <div className="bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-xl p-8 text-center space-y-2.5">
              <Upload className="w-9 h-9 mx-auto text-[var(--txt-3)] opacity-60" />
              <div className="text-sm font-bold text-[var(--txt)]">
                No files in {currentFolderPath || 'Media Library'} matching your filters
              </div>
              <p className="text-xs text-[var(--txt-3)] max-w-md mx-auto">
                {canUploadFiles
                  ? 'Drag and drop any file here (images, videos, audio, PDFs, Office docs, scripts, ZIPs, LUTs) or click Upload Files.'
                  : 'Only Master Admin can upload files to the Media Library. Use assigned View, Download, or Delete actions on shared assets.'}
              </p>
              {canUploadFiles && (
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Any File
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddLinkModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Add Link
                  </button>
                </div>
              )}
            </div>
          ) : viewMode === 'table' ? (
            /* ── DETAILED FILE EXPLORER TABLE VIEW ── */
            <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--bg-input)] border-b border-[var(--border)] text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                      <th className="py-2.5 pl-3 pr-1.5 w-8">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          aria-label="Select all visible files"
                          className="rounded border-[var(--border)] cursor-pointer"
                        />
                      </th>
                      <th className={`py-2.5 ${inspectorOpen ? 'px-1.5' : 'px-2'}`}>Name</th>
                      <th className={`py-2.5 ${inspectorOpen ? 'px-1.5' : 'px-2'} hidden sm:table-cell`}>Type</th>
                      <th className={`py-2.5 px-2 hidden ${inspectorOpen ? '2xl:table-cell' : 'md:table-cell'}`}>Size</th>
                      <th className={`py-2.5 ${inspectorOpen ? 'px-1.5' : 'px-2'} hidden lg:table-cell`}>Scenes / Folder</th>
                      <th className={`py-2.5 ${inspectorOpen ? 'px-1.5' : 'px-2'} hidden sm:table-cell`}>Approval</th>
                      <th className={`py-2.5 px-2 hidden ${inspectorOpen ? '2xl:table-cell' : 'xl:table-cell'}`}>Updated</th>
                      <th className={`py-2.5 ${inspectorOpen ? 'pl-1.5 pr-2.5' : 'pl-2 pr-3'} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredAssets.map((asset) => {
                      const fType = resolveAssetFileType(asset);
                      const typeSpec = getFileTypeBadgeSpec(fType);
                      const approvalSpec = APPROVAL_STYLES[asset.approvalStatus];
                      const folder = resolveAssetFolderPath(asset);
                      const isSelected = selectedIds.has(asset.id);
                      const isInspected = inspectedAssetId === asset.id;
                      const isPending = isAssetPendingDrivePush(asset);
                      const pendingAvail = isPending
                        ? getPendingAssetAvailability(
                            asset,
                            pendingAvailabilityMap,
                            checkingPendingAvailability
                          )
                        : null;

                      return (
                        <tr
                          key={asset.id}
                          onClick={() => setInspectedAssetId(asset.id)}
                          onDoubleClick={() => setLightboxAssetId(asset.id)}
                          className={`transition-colors cursor-pointer ${
                            isSelected || isInspected
                              ? 'bg-[#F4F8FF]'
                              : 'hover:bg-[var(--bg-input)]/60'
                          }`}
                        >
                          <td
                            className="py-2.5 pl-3 pr-1.5 align-middle"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectId(asset.id)}
                              aria-label={`Select ${asset.title}`}
                              className="rounded border-[var(--border)] cursor-pointer"
                            />
                          </td>

                          <td className={`py-2.5 ${inspectorOpen ? 'px-1.5 max-w-[185px] xl:max-w-[215px]' : 'px-2 max-w-[260px] sm:max-w-[300px]'} align-middle`}>
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleStar(asset);
                                }}
                                aria-label={asset.starred ? `Unstar ${asset.title}` : `Star ${asset.title}`}
                                className="hidden sm:inline-flex shrink-0 p-0.5 text-[var(--txt-3)] hover:text-[#FFAB00] cursor-pointer"
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    asset.starred ? 'fill-[#FFAB00] text-[#FFAB00]' : ''
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setInspectedAssetId(asset.id);
                                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                    setLightboxAssetId(asset.id);
                                  } else if (!inspectorOpen) {
                                    setLightboxAssetId(asset.id);
                                  }
                                }}
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  setLightboxAssetId(asset.id);
                                }}
                                className="flex items-center gap-2 min-w-0 flex-1 text-left group cursor-pointer"
                              >
                                {asset.thumbnailUrl || (fType === 'image' && asset.url.startsWith('data:image/')) ? (
                                  <img
                                    src={asset.thumbnailUrl || asset.url}
                                    alt=""
                                    className="w-8 h-8 rounded object-cover border border-[var(--border)] shrink-0"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded bg-[var(--bg-input)] border border-[var(--border)] flex items-center justify-center shrink-0">
                                    {renderExplorerTypeIcon(fType, 'w-4 h-4')}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="font-bold text-[var(--txt)] group-hover:text-[#0052CC] truncate">
                                    {asset.title}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[10px] text-[var(--txt-3)] truncate">
                                    {asset.driveFileId ? (
                                      <span className="inline-flex items-center gap-0.5 text-[#006644] font-semibold">
                                        <Cloud className="w-2.5 h-2.5" />
                                        Drive
                                      </span>
                                    ) : isPending ? (
                                      pendingAvail === 'missing-local' ? (
                                        <span className="inline-flex items-center gap-0.5 text-[#BF2600] font-bold">
                                          <AlertTriangle className="w-2.5 h-2.5" />
                                          Original Device Only
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-0.5 text-[#974F0C] font-semibold">
                                          <HardDrive className="w-2.5 h-2.5" />
                                          Ready to Push
                                        </span>
                                      )
                                    ) : (
                                      <span>Link</span>
                                    )}
                                    <span className="sm:hidden">· {formatFileSize(asset.fileSizeBytes)}</span>
                                    {asset.fileMeta && (
                                      <span className="hidden sm:inline truncate">· {asset.fileMeta}</span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            </div>
                          </td>

                          <td className={`py-2.5 ${inspectorOpen ? 'px-1.5' : 'px-2'} align-middle hidden sm:table-cell whitespace-nowrap`}>
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded border"
                              style={{
                                background: typeSpec.bg,
                                color: typeSpec.text,
                                borderColor: typeSpec.border,
                              }}
                            >
                              {typeSpec.label}
                            </span>
                          </td>

                          <td className={`py-2.5 px-2 align-middle hidden ${inspectorOpen ? '2xl:table-cell' : 'md:table-cell'} font-mono text-[11px] text-[var(--txt-2)] whitespace-nowrap`}>
                            {formatFileSize(asset.fileSizeBytes)}
                          </td>

                          <td className={`py-2.5 ${inspectorOpen ? 'px-1.5 max-w-[125px]' : 'px-2 max-w-[180px]'} align-middle hidden lg:table-cell`}>
                            <div className="space-y-0.5">
                              <div className="text-[11px] text-[var(--txt-3)] truncate">
                                {folder || 'Root'}
                              </div>
                              {asset.linkedScenes.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {asset.linkedScenes.slice(0, 3).map((sc) => (
                                    <span
                                      key={sc}
                                      className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]"
                                    >
                                      Sc {sc}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>

                          <td className={`py-2.5 ${inspectorOpen ? 'px-1.5' : 'px-2'} align-middle hidden sm:table-cell whitespace-nowrap`}>
                            <button
                              type="button"
                              onClick={() => cycleApproval(asset)}
                              disabled={!canEdit}
                              className="text-[10px] font-bold px-2 py-0.5 rounded border cursor-pointer disabled:cursor-default"
                              style={{
                                background: approvalSpec.bg,
                                color: approvalSpec.text,
                                borderColor: approvalSpec.border,
                              }}
                            >
                              {asset.approvalStatus}
                            </button>
                          </td>

                          <td className={`py-2.5 px-2 align-middle hidden ${inspectorOpen ? '2xl:table-cell' : 'xl:table-cell'} text-[11px] text-[var(--txt-3)] whitespace-nowrap`}>
                            {asset.updatedAt}
                          </td>

                          <td
                            className={`py-2.5 ${inspectorOpen ? 'pl-1.5 pr-2.5' : 'pl-2 pr-3'} align-middle text-right whitespace-nowrap`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {/* Mobile Single Three-Dot Menu (All File Options) */}
                            <div className="sm:hidden inline-flex justify-end">
                              <MobileThreeDotMenu
                                size="sm"
                                title={asset.title}
                                subtitle={`${folder || 'Root'} · ${asset.fileSizeBytes ? formatFileSize(asset.fileSizeBytes) : typeSpec.label}`}
                                ariaLabel={`Options for ${asset.title}`}
                                headerSlot={
                                  canEdit ? (
                                    <div className="space-y-1.5">
                                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)] px-1">
                                        Approval Status
                                      </div>
                                      <div className="grid grid-cols-4 gap-1.5">
                                        {MEDIA_APPROVAL_STATUSES.map((st) => {
                                          const stSpec = APPROVAL_STYLES[st];
                                          const active = asset.approvalStatus === st;
                                          return (
                                            <button
                                              key={st}
                                              type="button"
                                              onClick={() => {
                                                onSaveAsset({
                                                  ...asset,
                                                  approvalStatus: st,
                                                  updatedAt: new Date().toLocaleDateString(),
                                                  updatedAtIso: new Date().toISOString(),
                                                  lastEditedBy: actorLabel,
                                                });
                                                showToast(`Marked "${asset.title}" as ${st}`, 'success');
                                              }}
                                              className={`px-2 py-1.5 rounded-lg text-[10.5px] font-bold border text-center cursor-pointer ${
                                                active ? 'ring-1 ring-[#0052CC]' : 'opacity-80'
                                              }`}
                                              style={
                                                active
                                                  ? {
                                                      background: stSpec.bg,
                                                      color: stSpec.text,
                                                      borderColor: stSpec.border,
                                                    }
                                                  : undefined
                                              }
                                            >
                                              {st}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ) : undefined
                                }
                                items={[
                                  {
                                    id: 'preview',
                                    label: 'Full Preview',
                                    icon: <Eye className="w-4 h-4 text-[#0052CC]" />,
                                    tone: 'primary',
                                    onClick: () => setLightboxAssetId(asset.id),
                                  },
                                  {
                                    id: 'push-to-drive',
                                    label: 'Push to Google Drive',
                                    icon: <CloudUpload className="w-4 h-4 text-[#974F0C]" />,
                                    tone: 'warn',
                                    hidden: !canEdit || !isPending || pendingAvail === 'missing-local',
                                    disabled: pushingPending,
                                    onClick: () => void handlePushSingleAsset(asset),
                                  },
                                  {
                                    id: 'reupload-missing',
                                    label: 'Re-upload File',
                                    sublabel: 'Original device only — replace to sync',
                                    icon: <Upload className="w-4 h-4 text-[#BF2600]" />,
                                    tone: 'warn',
                                    hidden: !canEdit || !isPending || pendingAvail !== 'missing-local',
                                    onClick: () => triggerReuploadForAsset(asset),
                                  },
                                  {
                                    id: 'open-in-drive',
                                    label: 'Open in Google Drive',
                                    icon: <ExternalLink className="w-4 h-4 text-[#006644]" />,
                                    hidden: !asset.driveFileId || !asset.driveWebViewLink,
                                    href: asset.driveWebViewLink,
                                  },
                                  {
                                    id: 'download',
                                    label: 'Download File',
                                    icon: <Download className="w-4 h-4 text-[#006644]" />,
                                    hidden: !canExport,
                                    onClick: () => void handleDownloadSingle(asset),
                                  },
                                  {
                                    id: 'star',
                                    label: asset.starred ? 'Remove Star' : 'Star File',
                                    icon: (
                                      <Star
                                        className={`w-4 h-4 ${
                                          asset.starred ? 'fill-[#FFAB00] text-[#FFAB00]' : 'text-[var(--txt-2)]'
                                        }`}
                                      />
                                    ),
                                    onClick: () => toggleStar(asset),
                                  },
                                  {
                                    id: 'rename',
                                    label: 'Rename',
                                    icon: <Pencil className="w-4 h-4 text-[var(--txt-2)]" />,
                                    hidden: !canEdit,
                                    separatorBefore: true,
                                    onClick: () => {
                                      setRenameTarget({ kind: 'file', asset });
                                      setRenameValue(asset.title);
                                    },
                                  },
                                  {
                                    id: 'move',
                                    label: 'Move to Folder',
                                    icon: <FolderInput className="w-4 h-4 text-[var(--txt-2)]" />,
                                    hidden: !canEdit,
                                    onClick: () => {
                                      setMoveTargetIds([asset.id]);
                                      setMoveDestinationFolder(folder || 'General Files');
                                    },
                                  },
                                  {
                                    id: 'copy-link',
                                    label: 'Copy Link',
                                    icon: <Copy className="w-4 h-4 text-[var(--txt-2)]" />,
                                    hidden: !canCopyClipboard,
                                    onClick: () => {
                                      if (!canCopyClipboard) return;
                                      const linkToCopy = asset.driveWebViewLink || asset.url || asset.title;
                                      navigator.clipboard?.writeText(linkToCopy).catch(() => {});
                                      showToast('Copied file link to clipboard', 'success');
                                    },
                                  },
                                  {
                                    id: 'share',
                                    label: 'Share to Team Chats',
                                    icon: <MessageSquare className="w-4 h-4 text-[#0052CC]" />,
                                    hidden: !onShareAssetToChat,
                                    onClick: () => onShareAssetToChat?.(asset),
                                  },
                                  {
                                    id: 'delete',
                                    label: 'Delete File',
                                    icon: <Trash2 className="w-4 h-4" />,
                                    tone: 'danger',
                                    hidden: !canDelete,
                                    onClick: () => void handleDeleteSingleAsset(asset),
                                  },
                                ]}
                              />
                            </div>

                            {/* Desktop sm+ Inline Action Strip */}
                            <div className="hidden sm:inline-flex items-center gap-0.5">
                              {canEdit && isPending && pendingAvail === 'missing-local' && (
                                <button
                                  type="button"
                                  onClick={() => triggerReuploadForAsset(asset)}
                                  aria-label={`Re-upload ${asset.title}`}
                                  title="Re-upload File (Original Device Only)"
                                  className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-[#FFEBE6] border border-[#FFBDAD] hover:bg-[#FFBDAD]/70 text-[#BF2600] text-[10px] font-bold cursor-pointer mr-0.5"
                                >
                                  <Upload className="w-3 h-3" />
                                  <span>Re-upload</span>
                                </button>
                              )}
                              {canEdit && isPending && pendingAvail !== 'missing-local' && (
                                <button
                                  type="button"
                                  disabled={pushingPending}
                                  onClick={() => void handlePushSingleAsset(asset)}
                                  aria-label={`Push ${asset.title} to Drive`}
                                  title="Push to Google Drive"
                                  className="p-1.5 rounded hover:bg-[#FFFAE6] text-[#974F0C] cursor-pointer disabled:opacity-50"
                                >
                                  <CloudUpload className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {asset.driveFileId && asset.driveWebViewLink && (
                                <a
                                  href={asset.driveWebViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Open ${asset.title} in Drive`}
                                  title="Open in Google Drive"
                                  className="p-1.5 rounded hover:bg-[#E3FCEF] text-[var(--txt-3)] hover:text-[#006644]"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => setLightboxAssetId(asset.id)}
                                aria-label={`Preview ${asset.title}`}
                                title="Preview"
                                className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {canExport && (
                                <button
                                  type="button"
                                  onClick={() => void handleDownloadSingle(asset)}
                                  aria-label={`Download ${asset.title}`}
                                  title="Download"
                                  className="p-1.5 rounded hover:bg-[#E3FCEF] text-[var(--txt-3)] hover:text-[#006644] cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRenameTarget({ kind: 'file', asset });
                                      setRenameValue(asset.title);
                                    }}
                                    aria-label={`Rename ${asset.title}`}
                                    title="Rename"
                                    className="p-1.5 rounded hover:bg-[var(--bg-input)] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMoveTargetIds([asset.id]);
                                      setMoveDestinationFolder(folder || 'General Files');
                                    }}
                                    aria-label={`Move ${asset.title}`}
                                    title="Move to Folder"
                                    className="p-1.5 rounded hover:bg-[var(--bg-input)] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                                  >
                                    <FolderInput className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {onShareAssetToChat && (
                                <button
                                  type="button"
                                  onClick={() => onShareAssetToChat(asset)}
                                  aria-label={`Share ${asset.title} to Team Chats`}
                                  title="Share to Team Chats"
                                  className="hidden md:inline-flex p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteSingleAsset(asset)}
                                  aria-label={`Delete ${asset.title}`}
                                  title="Delete"
                                  className="p-1.5 rounded hover:bg-[#FFEBE6] text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ── THUMBNAIL GRID VIEW (2-COL MOBILE / 3-4 COL DESKTOP) ── */
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
              {filteredAssets.map((asset) => {
                const fType = resolveAssetFileType(asset);
                const typeSpec = getFileTypeBadgeSpec(fType);
                const approvalSpec = APPROVAL_STYLES[asset.approvalStatus];
                const isSelected = selectedIds.has(asset.id);
                const isInspected = inspectedAssetId === asset.id;
                const isPending = isAssetPendingDrivePush(asset);
                const pendingAvail = isPending
                  ? getPendingAssetAvailability(
                      asset,
                      pendingAvailabilityMap,
                      checkingPendingAvailability
                    )
                  : null;
                const imgSrc =
                  asset.thumbnailUrl ||
                  (fType === 'image' && asset.url.startsWith('data:image/')
                    ? asset.url
                    : undefined);

                return (
                  <div
                    key={asset.id}
                    className={`bg-[var(--bg-card)] border rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                      isSelected || isInspected
                        ? 'border-[#0052CC] ring-1 ring-[#0052CC]'
                        : 'border-[var(--border)] hover:border-[#B3D4FF]'
                    }`}
                  >
                    <div className="relative">
                      {/* Select & Star overlay controls */}
                      <div className="absolute top-2 left-2 z-10 flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectId(asset.id)}
                          aria-label={`Select ${asset.title}`}
                          className="w-4 h-4 rounded border-white/80 bg-white/90 cursor-pointer shadow-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleStar(asset)}
                        aria-label={asset.starred ? `Unstar ${asset.title}` : `Star ${asset.title}`}
                        className="absolute top-2 right-2 z-10 p-1 rounded-full bg-white/85 hover:bg-white shadow-xs cursor-pointer"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            asset.starred
                              ? 'fill-[#FFAB00] text-[#FFAB00]'
                              : 'text-[#5E6C84]'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setInspectedAssetId(asset.id);
                          if (
                            (typeof window !== 'undefined' && window.innerWidth < 1024) ||
                            !inspectorOpen
                          ) {
                            setLightboxAssetId(asset.id);
                          }
                        }}
                        onDoubleClick={() => setLightboxAssetId(asset.id)}
                        aria-label={`Preview ${asset.title}`}
                        className="w-full block text-left group cursor-pointer"
                      >
                        {imgSrc ? (
                          <div className="h-32 sm:h-36 bg-[#091E42] overflow-hidden">
                            <img
                              src={imgSrc}
                              alt={asset.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          </div>
                        ) : (
                          <div
                            className="h-32 sm:h-36 flex flex-col items-center justify-center gap-1.5 px-3 text-center"
                            style={{ background: typeSpec.bg }}
                          >
                            {renderExplorerTypeIcon(fType, 'w-8 h-8')}
                            <span
                              className="text-[10px] font-extrabold uppercase tracking-wider"
                              style={{ color: typeSpec.text }}
                            >
                              {typeSpec.label}
                              {asset.fileSizeBytes
                                ? ` · ${formatFileSize(asset.fileSizeBytes)}`
                                : ''}
                            </span>
                          </div>
                        )}

                        <div className="p-2.5 space-y-1">
                          <div className="text-xs font-extrabold text-[var(--txt)] group-hover:text-[#0052CC] truncate">
                            {asset.title}
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[10px] text-[var(--txt-3)]">
                            <span className="truncate">
                              {resolveAssetFolderPath(asset) || 'Root'}
                            </span>
                            <span
                              className="font-bold px-1.5 py-0.5 rounded border shrink-0"
                              style={{
                                background: approvalSpec.bg,
                                color: approvalSpec.text,
                                borderColor: approvalSpec.border,
                              }}
                            >
                              {asset.approvalStatus}
                            </span>
                          </div>
                          {asset.linkedScenes.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {asset.linkedScenes.slice(0, 3).map((sc) => (
                                <span
                                  key={sc}
                                  className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]"
                                >
                                  Sc {sc}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </button>
                    </div>

                    <div className="px-2.5 py-1.5 border-t border-[var(--border)] flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--txt-3)] min-w-0 truncate">
                        {asset.driveFileId ? (
                          <>
                            <Cloud className="w-3 h-3 text-[#006644] shrink-0" />
                            <span className="text-[#006644] truncate">Drive</span>
                          </>
                        ) : isPending ? (
                          pendingAvail === 'missing-local' ? (
                            <>
                              <AlertTriangle className="w-3 h-3 text-[#BF2600] shrink-0" />
                              <span className="text-[#BF2600] truncate">Original Device</span>
                            </>
                          ) : (
                            <>
                              <HardDrive className="w-3 h-3 text-[#974F0C] shrink-0" />
                              <span className="text-[#974F0C] truncate">Ready to Push</span>
                            </>
                          )
                        ) : (
                          <>
                            <Link2 className="w-3 h-3 text-[#0052CC] shrink-0" />
                            <span className="truncate">Link</span>
                          </>
                        )}
                      </span>
                      {/* Mobile Single Three-Dot Menu on Grid Card */}
                      <div className="sm:hidden shrink-0">
                        <MobileThreeDotMenu
                          size="sm"
                          title={asset.title}
                          subtitle={`${resolveAssetFolderPath(asset) || 'Root'} · ${asset.fileSizeBytes ? formatFileSize(asset.fileSizeBytes) : typeSpec.label}`}
                          ariaLabel={`Options for ${asset.title}`}
                          items={[
                            {
                              id: 'preview',
                              label: 'Full Preview',
                              icon: <Eye className="w-4 h-4 text-[#0052CC]" />,
                              tone: 'primary',
                              onClick: () => setLightboxAssetId(asset.id),
                            },
                            {
                              id: 'push-to-drive',
                              label: 'Push to Google Drive',
                              icon: <CloudUpload className="w-4 h-4 text-[#974F0C]" />,
                              tone: 'warn',
                              hidden: !canEdit || !isPending || pendingAvail === 'missing-local',
                              disabled: pushingPending,
                              onClick: () => void handlePushSingleAsset(asset),
                            },
                            {
                              id: 'reupload-missing',
                              label: 'Re-upload File',
                              sublabel: 'Original device only — replace to sync',
                              icon: <Upload className="w-4 h-4 text-[#BF2600]" />,
                              tone: 'warn',
                              hidden: !canEdit || !isPending || pendingAvail !== 'missing-local',
                              onClick: () => triggerReuploadForAsset(asset),
                            },
                            {
                              id: 'open-in-drive',
                              label: 'Open in Google Drive',
                              icon: <ExternalLink className="w-4 h-4 text-[#006644]" />,
                              hidden: !asset.driveFileId || !asset.driveWebViewLink,
                              href: asset.driveWebViewLink,
                            },
                            {
                              id: 'download',
                              label: 'Download File',
                              icon: <Download className="w-4 h-4 text-[#006644]" />,
                              hidden: !canExport,
                              onClick: () => void handleDownloadSingle(asset),
                            },
                            {
                              id: 'star',
                              label: asset.starred ? 'Remove Star' : 'Star File',
                              icon: (
                                <Star
                                  className={`w-4 h-4 ${
                                    asset.starred ? 'fill-[#FFAB00] text-[#FFAB00]' : 'text-[var(--txt-2)]'
                                  }`}
                                />
                              ),
                              onClick: () => toggleStar(asset),
                            },
                            {
                              id: 'rename',
                              label: 'Rename',
                              icon: <Pencil className="w-4 h-4 text-[var(--txt-2)]" />,
                              hidden: !canEdit,
                              separatorBefore: true,
                              onClick: () => {
                                setRenameTarget({ kind: 'file', asset });
                                setRenameValue(asset.title);
                              },
                            },
                            {
                              id: 'move',
                              label: 'Move to Folder',
                              icon: <FolderInput className="w-4 h-4 text-[var(--txt-2)]" />,
                              hidden: !canEdit,
                              onClick: () => {
                                setMoveTargetIds([asset.id]);
                                setMoveDestinationFolder(resolveAssetFolderPath(asset) || 'General Files');
                              },
                            },
                            {
                              id: 'copy-link',
                              label: 'Copy Link',
                              icon: <Copy className="w-4 h-4 text-[var(--txt-2)]" />,
                              hidden: !canCopyClipboard,
                              onClick: () => {
                                if (!canCopyClipboard) return;
                                const linkToCopy = asset.driveWebViewLink || asset.url || asset.title;
                                navigator.clipboard?.writeText(linkToCopy).catch(() => {});
                                showToast('Copied file link to clipboard', 'success');
                              },
                            },
                            {
                              id: 'share',
                              label: 'Share to Team Chats',
                              icon: <MessageSquare className="w-4 h-4 text-[#0052CC]" />,
                              hidden: !onShareAssetToChat,
                              onClick: () => onShareAssetToChat?.(asset),
                            },
                            {
                              id: 'delete',
                              label: 'Delete File',
                              icon: <Trash2 className="w-4 h-4" />,
                              tone: 'danger',
                              hidden: !canDelete,
                              onClick: () => void handleDeleteSingleAsset(asset),
                            },
                          ]}
                        />
                      </div>

                      {/* Desktop sm+ Inline Quick Actions */}
                      <div className="hidden sm:flex items-center gap-0.5 shrink-0">
                        {canEdit && isPending && pendingAvail === 'missing-local' && (
                          <button
                            type="button"
                            onClick={() => triggerReuploadForAsset(asset)}
                            aria-label={`Re-upload ${asset.title}`}
                            title="Re-upload File"
                            className="p-1 rounded hover:bg-[#FFEBE6] text-[#BF2600] cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canEdit && isPending && pendingAvail !== 'missing-local' && (
                          <button
                            type="button"
                            disabled={pushingPending}
                            onClick={() => void handlePushSingleAsset(asset)}
                            aria-label={`Push ${asset.title} to Drive`}
                            title="Push to Google Drive"
                            className="p-1 rounded hover:bg-[#FFFAE6] text-[#974F0C] cursor-pointer disabled:opacity-50"
                          >
                            <CloudUpload className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {asset.driveFileId && asset.driveWebViewLink && (
                          <a
                            href={asset.driveWebViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${asset.title} in Drive`}
                            title="Open in Google Drive"
                            className="p-1 rounded hover:bg-[#E3FCEF] text-[var(--txt-3)] hover:text-[#006644]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {canExport && (
                          <button
                            type="button"
                            onClick={() => void handleDownloadSingle(asset)}
                            aria-label={`Download ${asset.title}`}
                            className="p-1 rounded hover:bg-[#E3FCEF] text-[var(--txt-3)] hover:text-[#006644] cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteSingleAsset(asset)}
                            aria-label={`Delete ${asset.title}`}
                            className="p-1 rounded hover:bg-[#FFEBE6] text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>
        </div>

        {/* Pane 3: Option A Toggleable Right-Side Quick Preview / Details Inspector (Desktop lg+) */}
        {inspectorOpen && (
          <MediaExplorerInspector
            asset={inspectedAsset}
            projectName={project.name}
            currentFolderPath={currentFolderPath}
            totalFilesInProject={assets.length}
            totalSizeBytes={totalSizeBytes}
            canEdit={canEdit}
            canExport={canExport}
            resolveBlob={resolveAssetBlob}
            isPendingDrivePush={
              inspectedAsset ? isAssetPendingDrivePush(inspectedAsset) : false
            }
            pendingAvailability={
              inspectedAsset && isAssetPendingDrivePush(inspectedAsset)
                ? getPendingAssetAvailability(
                    inspectedAsset,
                    pendingAvailabilityMap,
                    checkingPendingAvailability
                  )
                : 'ready'
            }
            pushingPending={pushingPending}
            onPushSingle={(a) => void handlePushSingleAsset(a)}
            onReuploadMissing={(a) => triggerReuploadForAsset(a)}
            onClose={() => setInspectorOpen(false)}
            onOpenFullPreview={(a) => setLightboxAssetId(a.id)}
            onDownload={handleDownloadSingle}
            onToggleStar={toggleStar}
            onCycleApproval={(a, nextStatus) => {
              onSaveAsset({
                ...a,
                approvalStatus: nextStatus,
                updatedAt: new Date().toLocaleDateString(),
                updatedAtIso: new Date().toISOString(),
                lastEditedBy: actorLabel,
              });
              showToast(`Marked "${a.title}" as ${nextStatus}`, 'success');
            }}
            onMove={(a) => {
              setMoveTargetIds([a.id]);
              setMoveDestinationFolder(resolveAssetFolderPath(a) || 'General Files');
            }}
            onDelete={(a) => void handleDeleteSingleAsset(a)}
            canDelete={canDelete}
            canCopyClipboard={canCopyClipboard}
            onCopyLink={(a) => {
              if (!canCopyClipboard) {
                showToast('Copying to clipboard is disabled for your current role.', 'warn');
                return;
              }
              const linkToCopy = a.driveWebViewLink || a.url || a.title;
              navigator.clipboard?.writeText(linkToCopy).catch(() => {});
              showToast('Copied file link to clipboard', 'success');
            }}
            onShareToChat={onShareAssetToChat}
          />
        )}
      </div>

      {/* Mobile Slide-Over Folders & Quick Views Drawer */}
      {mobileFoldersDrawerOpen && (
        <ModalPortal>
        <div className="lg:hidden fixed inset-0 z-[70] flex">
          <button
            type="button"
            aria-label="Close Folders Drawer Backdrop"
            onClick={() => setMobileFoldersDrawerOpen(false)}
            className="fs-anim-backdrop fixed inset-0 bg-black/50"
          />
          <div
            data-testid="mobile-folders-drawer"
            className="fs-anim-drawer-l relative z-10 w-72 max-w-[82vw] h-full bg-[var(--bg-card)] border-r border-[var(--border)] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-3.5 py-3 border-b border-[var(--border)] shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FolderTree className="w-4 h-4 text-[#0052CC] shrink-0" />
                <span className="text-xs font-extrabold text-[var(--txt)] truncate">
                  {project.name} · Media Folders
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileFoldersDrawerOpen(false)}
                aria-label="Close Folders Drawer"
                className="p-1 rounded-md hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarNavigationContent()}
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Universal File Preview Lightbox */}
      {lightboxAsset && (
        <MediaExplorerLightbox
          asset={lightboxAsset}
          allFolders={allFolderPaths}
          canEdit={canEdit}
          canDelete={canDelete}
          canExport={canExport}
          canCopyClipboard={canCopyClipboard}
          resolveBlob={resolveAssetBlob}
          onClose={() => setLightboxAssetId(null)}
          onDownload={handleDownloadSingle}
          onToggleStar={toggleStar}
          onCycleApproval={cycleApproval}
          onSaveEdits={handleSaveLightboxEdits}
          onDelete={(a) => void handleDeleteSingleAsset(a)}
          onShareToChat={onShareAssetToChat}
          showToast={showToast}
        />
      )}

      {/* New Folder Modal */}
      {newFolderModalOpen && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setNewFolderModalOpen(false)}
        >
          <div
            className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--txt)]">
                Create New Folder
              </h3>
              <button
                type="button"
                onClick={() => setNewFolderModalOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreateFolder(e)} className="p-4 space-y-3">
              <div className="text-xs text-[var(--txt-3)]">
                Parent location:{' '}
                <span className="font-bold text-[var(--txt)]">
                  Media Library{currentFolderPath ? ` / ${currentFolderPath}` : ''}
                </span>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                  Folder Name *
                </label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. Warehouse Night Scouts"
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setNewFolderModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                >
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Add External Link Modal */}
      {addLinkModalOpen && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setAddLinkModalOpen(false)}
        >
          <div
            className="fs-sheet-mobile w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--txt)]">
                Add Cloud / Reference Link
              </h3>
              <button
                type="button"
                onClick={() => setAddLinkModalOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveLink} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="e.g. Bridge Set Lighting Reference Reel"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                  URL (Google Drive, YouTube, Vimeo, Dropbox, Web) *
                </label>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                    Linked Scenes
                  </label>
                  <input
                    type="text"
                    value={linkScenes}
                    onChange={(e) => setLinkScenes(e.target.value)}
                    placeholder="e.g. 1, 4, 12"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                    Approval Status
                  </label>
                  <select
                    value={linkApproval}
                    onChange={(e) =>
                      setLinkApproval(e.target.value as MediaApprovalStatus)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    {MEDIA_APPROVAL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                  Tags &amp; Notes
                </label>
                <input
                  type="text"
                  value={linkTags}
                  onChange={(e) => setLinkTags(e.target.value)}
                  placeholder="Tags (comma-separated, e.g. night, rain, anamorphic)"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] mb-2"
                />
                <textarea
                  rows={2}
                  value={linkNotes}
                  onChange={(e) => setLinkNotes(e.target.value)}
                  placeholder="Optional production notes..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAddLinkModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                >
                  Save Link
                </button>
              </div>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Move Files Modal */}
      {moveTargetIds && moveTargetIds.length > 0 && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setMoveTargetIds(null)}
        >
          <div
            className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--txt)]">
                Move {moveTargetIds.length} File{moveTargetIds.length === 1 ? '' : 's'}
              </h3>
              <button
                type="button"
                onClick={() => setMoveTargetIds(null)}
                aria-label="Close modal"
                className="p-1 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleMoveAssetsSubmit(e)} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                  Destination Folder
                </label>
                <select
                  value={moveDestinationFolder}
                  onChange={(e) => setMoveDestinationFolder(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                >
                  {allFolderPaths.map((fp) => (
                    <option key={fp} value={fp}>
                      {fp}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMoveTargetIds(null)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                >
                  Move Here
                </button>
              </div>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Rename File or Folder Modal */}
      {renameTarget && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setRenameTarget(null)}
        >
          <div
            className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--txt)]">
                Rename {renameTarget.kind === 'folder' ? 'Folder' : 'File'}
              </h3>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                aria-label="Close modal"
                className="p-1 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleRenameSubmit(e)} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-2)] mb-1">
                  New Name *
                </label>
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                >
                  Rename
                </button>
              </div>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Safe In-App Confirmation Modal: Clean Up Missing Local-Only File Stubs */}
      {cleanupMissingModalOpen && missingLocalOnlyAssets.length > 0 && (
        <ModalPortal>
        <div
          data-testid="cleanup-missing-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Clean up missing local-only files"
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setCleanupMissingModalOpen(false)}
        >
          <div
            className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#DE350B]" />
                <h3 className="text-sm font-extrabold text-[var(--txt)]">
                  Clean Up {missingLocalOnlyAssets.length} Missing File
                  {missingLocalOnlyAssets.length === 1 ? '' : 's'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCleanupMissingModalOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs text-[var(--txt-2)]">
              <p className="leading-relaxed">
                These pending records were originally uploaded on another browser or device and have no file data available here to push to Google Drive. Removing them cleans up broken stubs without affecting any Google Drive files.
              </p>
              <div className="rounded-xl bg-[var(--bg-input)] border border-[var(--border)] p-2.5 max-h-40 overflow-y-auto space-y-1">
                {missingLocalOnlyAssets.slice(0, 8).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="font-bold text-[var(--txt)] truncate">{a.title}</span>
                    <span className="text-[10px] text-[var(--txt-3)] shrink-0">
                      {resolveAssetFolderPath(a) || 'Root'}
                    </span>
                  </div>
                ))}
                {missingLocalOnlyAssets.length > 8 && (
                  <div className="text-[10.5px] font-semibold text-[var(--txt-3)] pt-1">
                    +{missingLocalOnlyAssets.length - 8} more missing file(s)
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCleanupMissingModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="confirm-cleanup-missing-btn"
                  onClick={handleConfirmCleanupMissing}
                  className="px-4 py-2 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-xs font-bold cursor-pointer"
                >
                  Remove Missing Files
                </button>
              </div>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
