import type { ModuleRecord } from './studioLogic';
import type {
  MediaApprovalStatus,
  MediaAssetKind,
  MediaCategory,
  PlanMediaAsset,
} from './planLogic';

export const MEDIA_FOLDER_PAYLOAD_MARKER = 'plan_media_folder_v1';

export const DEFAULT_MEDIA_FOLDERS = [
  'Location Scouts',
  'Casting & Wardrobe',
  'Props & Set Design',
  'Contracts & Releases',
  'Audio & Music',
  'Video & Previs',
  'Mood & Stills',
  'General Files',
] as const;

export type ExplorerFileType =
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'document'
  | 'spreadsheet'
  | 'script'
  | 'archive'
  | 'link'
  | 'other';

export type MediaStorageProvider = 'google-drive' | 'local-vault' | 'external-link';

export type MediaSortField = 'name' | 'updated' | 'size' | 'type';
export type MediaSortDir = 'asc' | 'desc';

export interface MediaFolderRecord {
  id: string;
  projectId: string;
  path: string; // e.g. 'Location Scouts/Warehouse'
  driveFolderId?: string;
  updatedAt: string;
  lastEditedBy?: string;
}

export interface MediaFolderTreeNode {
  name: string;
  path: string;
  depth: number;
  directCount: number;
  totalCount: number;
  isDefault: boolean;
  children: MediaFolderTreeNode[];
}

export interface MediaExplorerFilterOptions {
  currentFolderPath: string;
  searchAllFolders?: boolean;
  searchQuery?: string;
  fileTypeFilter?: 'All' | ExplorerFileType;
  approvalFilter?: 'All' | MediaApprovalStatus;
  sceneFilter?: string;
  starredOnly?: boolean;
  sortBy?: MediaSortField;
  sortDir?: MediaSortDir;
}

export const EXPLORER_FILE_TYPE_OPTIONS: Array<{
  value: 'All' | ExplorerFileType;
  label: string;
}> = [
  { value: 'All', label: 'All File Types' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
  { value: 'audio', label: 'Audio' },
  { value: 'pdf', label: 'PDFs' },
  { value: 'document', label: 'Documents' },
  { value: 'spreadsheet', label: 'Spreadsheets' },
  { value: 'script', label: 'Scripts' },
  { value: 'archive', label: 'Archives & LUTs' },
  { value: 'link', label: 'Web / Cloud Links' },
  { value: 'other', label: 'Other Files' },
];

export function normalizeFolderSegment(raw: string): string {
  return String(raw || '')
    .replace(/[\\:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 80);
}

export function normalizeFolderPath(rawPath?: string | null): string {
  if (!rawPath) return '';
  const parts = String(rawPath)
    .split(/[\\/]+/)
    .map((p) => normalizeFolderSegment(p))
    .filter(Boolean);
  return parts.join('/');
}

export function joinFolderPath(parentPath: string, childName: string): string {
  const cleanParent = normalizeFolderPath(parentPath);
  const cleanChild = normalizeFolderPath(childName);
  if (!cleanParent) return cleanChild;
  if (!cleanChild) return cleanParent;
  return `${cleanParent}/${cleanChild}`;
}

export function getParentFolderPath(folderPath: string): string {
  const clean = normalizeFolderPath(folderPath);
  if (!clean || !clean.includes('/')) return '';
  return clean.slice(0, clean.lastIndexOf('/'));
}

export function getFolderBaseName(folderPath: string): string {
  const clean = normalizeFolderPath(folderPath);
  if (!clean) return 'Media Library';
  const parts = clean.split('/');
  return parts[parts.length - 1];
}

export function buildBreadcrumbs(
  folderPath: string
): Array<{ label: string; path: string }> {
  const crumbs: Array<{ label: string; path: string }> = [
    { label: 'Media Library', path: '' },
  ];
  const clean = normalizeFolderPath(folderPath);
  if (!clean) return crumbs;
  const parts = clean.split('/');
  let acc = '';
  for (const part of parts) {
    acc = acc ? `${acc}/${part}` : part;
    crumbs.push({ label: part, path: acc });
  }
  return crumbs;
}

export function isInsideFolder(folderPath: string, candidatePath: string): boolean {
  const f = normalizeFolderPath(folderPath);
  const c = normalizeFolderPath(candidatePath);
  if (!f) return true;
  return c === f || c.startsWith(`${f}/`);
}

export function isDirectChildFolder(
  parentPath: string,
  candidatePath: string
): boolean {
  const p = normalizeFolderPath(parentPath);
  const c = normalizeFolderPath(candidatePath);
  if (!c) return false;
  return getParentFolderPath(c) === p;
}

export function renameFolderPathPrefix(
  currentPath: string,
  oldPrefix: string,
  newPrefix: string
): string {
  const cur = normalizeFolderPath(currentPath);
  const oldP = normalizeFolderPath(oldPrefix);
  const newP = normalizeFolderPath(newPrefix);
  if (!oldP || !cur) return cur;
  if (cur === oldP) return newP;
  if (cur.startsWith(`${oldP}/`)) {
    return newP ? `${newP}${cur.slice(oldP.length)}` : cur.slice(oldP.length + 1);
  }
  return cur;
}

/**
 * Resolves the explorer folder path for any PlanMediaAsset (including legacy category-only records).
 */
export function resolveAssetFolderPath(asset: PlanMediaAsset): string {
  if (asset.folderPath !== undefined) {
    return normalizeFolderPath(asset.folderPath);
  }
  if (asset.category === 'Audio / Music Refs') return 'Audio & Music';
  return normalizeFolderPath(asset.category || 'General Files');
}

export function mapFolderToCategory(folderPath: string): MediaCategory {
  const root = normalizeFolderPath(folderPath).split('/')[0] || 'General Files';
  if (root === 'Location Scouts') return 'Location Scouts';
  if (root === 'Casting & Wardrobe') return 'Casting & Wardrobe';
  if (root === 'Props & Set Design') return 'Props & Set Design';
  if (root === 'Contracts & Releases' || root === 'Contracts & Permits') {
    return 'Contracts & Releases';
  }
  if (root === 'Audio & Music' || root === 'Audio / Music Refs') {
    return 'Audio / Music Refs';
  }
  if (root === 'Mood & Stills' || root === 'Video & Previs') return 'Mood & Stills';
  return 'General Files';
}

export function getFileExtension(fileName?: string, url?: string): string {
  const candidates = [fileName || '', url || ''];
  for (const raw of candidates) {
    const clean = raw.split('?')[0].split('#')[0].trim();
    const match = clean.match(/\.([a-z0-9]{1,10})$/i);
    if (match) return match[1].toLowerCase();
  }
  return '';
}

export function detectExplorerFileType(
  fileName?: string,
  mimeType?: string,
  url?: string
): ExplorerFileType {
  const mime = String(mimeType || '').toLowerCase();
  const ext = getFileExtension(fileName, url);
  const u = String(url || '').toLowerCase();

  if (
    mime.startsWith('image/') ||
    u.startsWith('data:image/') ||
    ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'avif', 'heic', 'tiff'].includes(ext)
  ) {
    return 'image';
  }
  if (
    mime.startsWith('video/') ||
    u.startsWith('data:video/') ||
    ['mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v', 'mxf', 'r3d'].includes(ext) ||
    /youtube\.com|youtu\.be|vimeo\.com/.test(u)
  ) {
    return 'video';
  }
  if (
    mime.startsWith('audio/') ||
    u.startsWith('data:audio/') ||
    ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'aiff'].includes(ext) ||
    /soundcloud\.com|spotify\.com/.test(u)
  ) {
    return 'audio';
  }
  if (mime === 'application/pdf' || ext === 'pdf') {
    return 'pdf';
  }
  if (['fdx', 'fountain', 'celtx', 'highland', 'fadein'].includes(ext)) {
    return 'script';
  }
  if (
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    mime === 'text/csv' ||
    ['xlsx', 'xls', 'csv', 'ods', 'numbers'].includes(ext)
  ) {
    return 'spreadsheet';
  }
  if (
    mime.includes('wordprocessing') ||
    mime.includes('msword') ||
    mime.includes('presentation') ||
    mime.includes('powerpoint') ||
    mime.startsWith('text/') ||
    ['doc', 'docx', 'rtf', 'txt', 'md', 'odt', 'ppt', 'pptx', 'key', 'pages', 'json'].includes(ext)
  ) {
    return 'document';
  }
  if (
    mime.includes('zip') ||
    mime.includes('tar') ||
    mime.includes('rar') ||
    mime.includes('7z') ||
    ['zip', 'rar', '7z', 'tar', 'gz', 'cube', '3dl', 'lut'].includes(ext)
  ) {
    return 'archive';
  }
  if (/^https?:\/\//i.test(u) && !ext) {
    return 'link';
  }
  return 'other';
}

export function mapExplorerTypeToLegacyKind(fileType: ExplorerFileType): MediaAssetKind {
  if (fileType === 'image') return 'image';
  if (fileType === 'video') return 'video_link';
  if (fileType === 'audio') return 'audio_link';
  return 'document_link';
}

export function resolveAssetFileType(asset: PlanMediaAsset): ExplorerFileType {
  if (asset.fileType) return asset.fileType;
  const detected = detectExplorerFileType(
    asset.fileName || asset.title,
    asset.mimeType,
    asset.url
  );
  if (detected !== 'other') return detected;
  if (asset.kind === 'image') return 'image';
  if (asset.kind === 'video_link') return 'video';
  if (asset.kind === 'audio_link') return 'audio';
  return asset.url && /^https?:\/\//i.test(asset.url) ? 'link' : 'document';
}

export function formatFileSize(bytes?: number): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return '—';
  }
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function getFileTypeBadgeSpec(fileType: ExplorerFileType): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  switch (fileType) {
    case 'image':
      return { label: 'Image', bg: '#E3FCEF', text: '#006644', border: '#ABF5D1' };
    case 'video':
      return { label: 'Video', bg: '#EAE6FF', text: '#403294', border: '#C0B6F2' };
    case 'audio':
      return { label: 'Audio', bg: '#E6FCFF', text: '#008DA6', border: '#79E2F2' };
    case 'pdf':
      return { label: 'PDF', bg: '#FFEBE6', text: '#BF2600', border: '#FFBDAD' };
    case 'document':
      return { label: 'Doc', bg: '#DEEBFF', text: '#0052CC', border: '#B3D4FF' };
    case 'spreadsheet':
      return { label: 'Sheet', bg: '#E3FCEF', text: '#006644', border: '#79F2C0' };
    case 'script':
      return { label: 'Script', bg: '#FFFAE6', text: '#974F0C', border: '#FFE380' };
    case 'archive':
      return { label: 'Archive', bg: '#F4F5F7', text: '#42526E', border: '#C1C7D0' };
    case 'link':
      return { label: 'Link', bg: '#DEEBFF', text: '#0747A6', border: '#B3D4FF' };
    default:
      return { label: 'File', bg: '#F4F5F7', text: '#42526E', border: '#DFE1E6' };
  }
}

export function isTextPreviewable(fileName?: string, mimeType?: string): boolean {
  const mime = String(mimeType || '').toLowerCase();
  const ext = getFileExtension(fileName);
  return (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    ['txt', 'md', 'csv', 'json', 'fountain', 'xml', 'fdx', 'log', 'yaml', 'yml'].includes(ext)
  );
}

/**
 * Collects all folder paths (default film folders + custom empty folders + folders used by assets)
 * along with all intermediate parent paths so the Folder Tree never has broken branches.
 */
export function collectAllFolderPaths(
  assets: PlanMediaAsset[],
  customFolders: MediaFolderRecord[]
): string[] {
  const set = new Set<string>();
  const addWithAncestors = (rawPath: string) => {
    const norm = normalizeFolderPath(rawPath);
    if (!norm) return;
    const parts = norm.split('/');
    let acc = '';
    for (const p of parts) {
      acc = acc ? `${acc}/${p}` : p;
      set.add(acc);
    }
  };

  DEFAULT_MEDIA_FOLDERS.forEach(addWithAncestors);
  customFolders.forEach((f) => addWithAncestors(f.path));
  assets.forEach((a) => addWithAncestors(resolveAssetFolderPath(a)));

  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function buildFolderTreeNodes(
  allFolderPaths: string[],
  assets: PlanMediaAsset[]
): MediaFolderTreeNode[] {
  const defaultSet = new Set<string>(DEFAULT_MEDIA_FOLDERS);
  const directCounts = new Map<string, number>();
  const totalCounts = new Map<string, number>();

  for (const a of assets) {
    const fp = resolveAssetFolderPath(a);
    directCounts.set(fp, (directCounts.get(fp) || 0) + 1);
    if (fp) {
      const parts = fp.split('/');
      let acc = '';
      for (const p of parts) {
        acc = acc ? `${acc}/${p}` : p;
        totalCounts.set(acc, (totalCounts.get(acc) || 0) + 1);
      }
    }
  }

  const nodeMap = new Map<string, MediaFolderTreeNode>();
  const roots: MediaFolderTreeNode[] = [];

  for (const path of allFolderPaths) {
    const parts = path.split('/');
    const node: MediaFolderTreeNode = {
      name: parts[parts.length - 1],
      path,
      depth: parts.length - 1,
      directCount: directCounts.get(path) || 0,
      totalCount: totalCounts.get(path) || 0,
      isDefault: defaultSet.has(path),
      children: [],
    };
    nodeMap.set(path, node);
  }

  for (const path of allFolderPaths) {
    const node = nodeMap.get(path)!;
    const parentPath = getParentFolderPath(path);
    if (parentPath && nodeMap.has(parentPath)) {
      nodeMap.get(parentPath)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export function getChildFoldersForPath(
  currentFolderPath: string,
  allFolderPaths: string[],
  assets: PlanMediaAsset[]
): Array<{ name: string; path: string; itemCount: number; subfolderCount: number }> {
  const cur = normalizeFolderPath(currentFolderPath);
  const directChildren = allFolderPaths.filter((p) => isDirectChildFolder(cur, p));

  return directChildren.map((childPath) => {
    const itemCount = assets.filter((a) =>
      isInsideFolder(childPath, resolveAssetFolderPath(a))
    ).length;
    const subfolderCount = allFolderPaths.filter((p) =>
      isDirectChildFolder(childPath, p)
    ).length;
    return {
      name: getFolderBaseName(childPath),
      path: childPath,
      itemCount,
      subfolderCount,
    };
  });
}

export function filterAndSortMediaAssets(
  assets: PlanMediaAsset[],
  options: MediaExplorerFilterOptions
): PlanMediaAsset[] {
  const {
    currentFolderPath,
    searchAllFolders = false,
    searchQuery = '',
    fileTypeFilter = 'All',
    approvalFilter = 'All',
    sceneFilter = '',
    starredOnly = false,
    sortBy = 'updated',
    sortDir = 'desc',
  } = options;

  const cur = normalizeFolderPath(currentFolderPath);
  const q = searchQuery.trim().toLowerCase();
  const sceneQ = sceneFilter.trim().toLowerCase().replace(/^sc\s*/i, '');

  const hasActiveGlobalFilter =
    searchAllFolders ||
    Boolean(q) ||
    fileTypeFilter !== 'All' ||
    approvalFilter !== 'All' ||
    Boolean(sceneQ) ||
    starredOnly;

  const filtered = assets.filter((asset) => {
    const assetFolder = resolveAssetFolderPath(asset);

    if (cur) {
      if (hasActiveGlobalFilter && searchAllFolders) {
        // Search across entire project
      } else if (hasActiveGlobalFilter) {
        if (!isInsideFolder(cur, assetFolder)) return false;
      } else {
        if (assetFolder !== cur) return false;
      }
    } else if (!hasActiveGlobalFilter) {
      // At root (Media Library), show all files if at root OR root-level files?
      // Showing root-level files + allowing "All Files" view is classic explorer;
      // at root (''), showing files directly at root + when searching showing everything,
      // OR showing all project files below the top-level folders makes root immediately useful!
      // Keeping all assets visible at root ensures users immediately see all project media on entry.
    }

    if (starredOnly && !asset.starred) return false;
    if (approvalFilter !== 'All' && asset.approvalStatus !== approvalFilter) return false;

    const fType = resolveAssetFileType(asset);
    if (fileTypeFilter !== 'All' && fType !== fileTypeFilter) return false;

    if (sceneQ) {
      const matchesScene = asset.linkedScenes.some(
        (sc) => sc.toLowerCase() === sceneQ || sc.toLowerCase().includes(sceneQ)
      );
      if (!matchesScene) return false;
    }

    if (q) {
      const hay = [
        asset.title,
        asset.fileName || '',
        assetFolder,
        asset.category,
        asset.fileMeta || '',
        asset.mimeType || '',
        asset.notes || '',
        ...asset.tags,
        ...asset.linkedScenes.map((s) => `sc ${s}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const dir = sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    // Keep starred items subtly prioritized only if sorting by default updated? No, keep pure sort predictable!
    if (sortBy === 'name') {
      return a.title.localeCompare(b.title) * dir;
    }
    if (sortBy === 'size') {
      const sa = a.fileSizeBytes || 0;
      const sb = b.fileSizeBytes || 0;
      return (sa - sb) * dir || a.title.localeCompare(b.title);
    }
    if (sortBy === 'type') {
      const ta = resolveAssetFileType(a);
      const tb = resolveAssetFileType(b);
      return ta.localeCompare(tb) * dir || a.title.localeCompare(b.title);
    }
    // sortBy === 'updated'
    const ua = a.updatedAtIso || a.updatedAt || '';
    const ub = b.updatedAtIso || b.updatedAt || '';
    return ua.localeCompare(ub) * dir || a.title.localeCompare(b.title);
  });
}

export function serializeMediaFolderToModuleRecord(
  folder: MediaFolderRecord,
  actorLabel?: string
): ModuleRecord {
  const normPath = normalizeFolderPath(folder.path);
  return {
    id: folder.id,
    projectId: folder.projectId,
    category: 'Media Library',
    title: getFolderBaseName(normPath),
    subtitle: `Folder · ${normPath}`,
    details: JSON.stringify({
      __planType: MEDIA_FOLDER_PAYLOAD_MARKER,
      path: normPath,
      driveFolderId: folder.driveFolderId,
    }),
    status: 'done',
    updatedAt: folder.updatedAt || new Date().toLocaleDateString(),
    lastEditedBy: actorLabel || folder.lastEditedBy,
  };
}

export function parseMediaFoldersFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): MediaFolderRecord[] {
  const out: MediaFolderRecord[] = [];
  for (const r of records) {
    if (!r || r.projectId !== projectId || r.category !== 'Media Library') continue;
    try {
      const parsed = JSON.parse(r.details || '{}');
      if (parsed && parsed.__planType === MEDIA_FOLDER_PAYLOAD_MARKER && parsed.path) {
        const normPath = normalizeFolderPath(String(parsed.path));
        if (!normPath) continue;
        out.push({
          id: r.id,
          projectId,
          path: normPath,
          driveFolderId: parsed.driveFolderId ? String(parsed.driveFolderId) : undefined,
          updatedAt: r.updatedAt || 'Today',
          lastEditedBy: r.lastEditedBy,
        });
      }
    } catch {
      // Not a folder record
    }
  }
  return out;
}

export type ExplorerQuickView = 'folder' | 'all' | 'starred' | 'recent' | 'pending-drive';

export function filterAssetsByQuickView(
  assets: PlanMediaAsset[],
  quickView: ExplorerQuickView,
  nowMs: number = Date.now()
): PlanMediaAsset[] {
  if (quickView === 'all' || quickView === 'folder') {
    return [...assets];
  }
  if (quickView === 'starred') {
    return assets.filter((a) => Boolean(a.starred));
  }
  if (quickView === 'pending-drive') {
    return assets.filter((a) => !a.driveFileId && Boolean(a.localVaultKey));
  }
  // 'recent': updated within last 14 days (or top 20 newest)
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  const recent = assets.filter((a) => {
    if (!a.updatedAtIso) return true;
    const ts = Date.parse(a.updatedAtIso);
    if (!Number.isFinite(ts)) return true;
    return nowMs - ts <= fourteenDaysMs;
  });
  return [...recent]
    .sort((a, b) => (b.updatedAtIso || b.updatedAt || '').localeCompare(a.updatedAtIso || a.updatedAt || ''))
    .slice(0, 25);
}

export type DriveConnectionState = 'connected' | 'expired' | 'disconnected';

export function resolveDriveConnectionState(params: {
  hasToken: boolean;
  tokenExpiresAtMs?: number | null;
  hadDriveSession: boolean;
  nowMs?: number;
}): DriveConnectionState {
  const now = params.nowMs ?? Date.now();
  if (params.hasToken) {
    if (
      typeof params.tokenExpiresAtMs === 'number' &&
      Number.isFinite(params.tokenExpiresAtMs) &&
      now >= params.tokenExpiresAtMs
    ) {
      return 'expired';
    }
    return 'connected';
  }
  return params.hadDriveSession ? 'expired' : 'disconnected';
}

/* ═══════════════════════════════════════════════════════════════════════════
 * TOMBSTONE-SAFE MODULE RECORD MERGE (PREVENTS DELETED MEDIA FROM RETURNING)
 * ═══════════════════════════════════════════════════════════════════════════ */

export function mergeDeletedIdLists(...lists: Array<string[] | undefined | null>): string[] {
  const set = new Set<string>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      const id = String(raw || '').trim();
      if (id) set.add(id);
    }
  }
  return Array.from(set);
}

export function mergeModuleRecordsWithTombstones(
  baseList: ModuleRecord[] = [],
  incomingList: ModuleRecord[] = [],
  deletedIds: Iterable<string> = []
): ModuleRecord[] {
  const deletedSet = new Set<string>();
  for (const raw of deletedIds) {
    const id = String(raw || '').trim();
    if (id) deletedSet.add(id);
  }
  const byId = new Map<string, ModuleRecord>();
  for (const r of baseList || []) {
    if (!r || !r.id) continue;
    const id = String(r.id);
    if (deletedSet.has(id)) continue;
    byId.set(id, r);
  }
  for (const inc of incomingList || []) {
    if (!inc || !inc.id) continue;
    const id = String(inc.id);
    if (deletedSet.has(id)) continue;
    byId.set(id, inc);
  }
  return Array.from(byId.values());
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2-WAY GOOGLE DRIVE MEDIA SYNC RECONCILIATION & SYSTEM FILE FILTERING
 * ═══════════════════════════════════════════════════════════════════════════ */

const SYSTEM_GENERATED_MEDIA_DRIVE_FILENAMES = new Set<string>([
  'media_library_index.txt',
  'project_summary.txt',
  'film_studio_workspace_sync.json',
  'film_studio_team_chats_backup.json',
  'team_chats_readable_transcript.txt',
  'contacts_directory.txt',
  'tasks_summary.txt',
  'calendar_events.txt',
]);

export function isSystemGeneratedMediaDriveFile(fileName?: string | null): boolean {
  const clean = String(fileName || '').trim().toLowerCase();
  if (!clean) return true;
  if (SYSTEM_GENERATED_MEDIA_DRIVE_FILENAMES.has(clean)) return true;
  if (clean.endsWith('_index.txt') && clean.includes('media_library')) return true;
  return false;
}

export interface DriveMediaSyncCandidate {
  driveFileId: string;
  driveFolderId: string;
  folderPath: string;
  name: string;
  mimeType: string;
  size: number;
  webViewLink?: string;
  modifiedTime?: string;
}

export function reconcileDriveMediaSync(params: {
  existingAssets: PlanMediaAsset[];
  driveFiles: DriveMediaSyncCandidate[];
  deletedModuleRecordIds?: Iterable<string>;
  pendingDriveTrashIds?: Iterable<string>;
}): {
  filesToImport: DriveMediaSyncCandidate[];
  assetsToUpdate: PlanMediaAsset[];
  staleAssetIdsToRemove: string[];
  skippedSystemCount: number;
} {
  const deletedRecordSet = new Set<string>(
    Array.from(params.deletedModuleRecordIds || []).map((x) => String(x || '').trim())
  );
  const pendingTrashSet = new Set<string>(
    Array.from(params.pendingDriveTrashIds || []).map((x) => String(x || '').trim())
  );

  const existingByDriveId = new Map<string, PlanMediaAsset>();
  for (const asset of params.existingAssets) {
    if (asset.driveFileId) {
      existingByDriveId.set(asset.driveFileId, asset);
    }
  }

  const liveDriveIds = new Set<string>();
  const filesToImport: DriveMediaSyncCandidate[] = [];
  const assetsToUpdate: PlanMediaAsset[] = [];
  let skippedSystemCount = 0;

  for (const df of params.driveFiles) {
    if (!df || !df.driveFileId) continue;
    if (isSystemGeneratedMediaDriveFile(df.name)) {
      skippedSystemCount += 1;
      continue;
    }
    liveDriveIds.add(df.driveFileId);

    // Never re-import a file that was deleted locally (either queued for Drive trash or tombstoned by ID)
    if (pendingTrashSet.has(df.driveFileId)) continue;
    if (deletedRecordSet.has(`media-drv-${df.driveFileId}`)) continue;

    const existing = existingByDriveId.get(df.driveFileId);
    if (existing) {
      // 2-way metadata sync: reflect files renamed or moved to another subfolder in Google Drive
      const nextFolderPath = normalizeFolderPath(df.folderPath || 'General Files');
      const curFolderPath = resolveAssetFolderPath(existing);
      const nextFileName = df.name || existing.fileName || existing.title;
      const curFileName = existing.fileName || existing.title;
      const folderChanged = nextFolderPath.toLowerCase() !== curFolderPath.toLowerCase();
      const nameChanged = nextFileName !== curFileName;
      const sizeChanged = df.size > 0 && df.size !== (existing.fileSizeBytes || 0);
      const folderIdChanged = Boolean(df.driveFolderId) && df.driveFolderId !== existing.driveFolderId;

      if (folderChanged || nameChanged || sizeChanged || folderIdChanged) {
        const nextFileType = detectExplorerFileType(nextFileName, df.mimeType, df.webViewLink);
        assetsToUpdate.push({
          ...existing,
          title: nameChanged && existing.title === curFileName ? nextFileName : existing.title,
          fileName: nextFileName,
          folderPath: nextFolderPath,
          category: mapFolderToCategory(nextFolderPath),
          fileType: nextFileType,
          kind: mapExplorerTypeToLegacyKind(nextFileType),
          mimeType: df.mimeType || existing.mimeType,
          fileSizeBytes: df.size > 0 ? df.size : existing.fileSizeBytes,
          driveFolderId: df.driveFolderId || existing.driveFolderId,
          driveWebViewLink: df.webViewLink || existing.driveWebViewLink,
          updatedAt: df.modifiedTime
            ? new Date(df.modifiedTime).toLocaleDateString()
            : existing.updatedAt,
          updatedAtIso: df.modifiedTime || existing.updatedAtIso || new Date().toISOString(),
        });
      }
      continue;
    }

    filesToImport.push(df);
  }

  // 2-way sync: any Drive-backed local asset whose driveFileId no longer exists in Drive
  // (e.g. user deleted/trashed it directly in Google Drive) should be removed locally too.
  const staleAssetIdsToRemove: string[] = [];
  for (const asset of params.existingAssets) {
    if (!asset.driveFileId) continue;
    if (!liveDriveIds.has(asset.driveFileId)) {
      staleAssetIdsToRemove.push(asset.id);
    }
  }

  return {
    filesToImport,
    assetsToUpdate,
    staleAssetIdsToRemove,
    skippedSystemCount,
  };
}

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
  'audio/mp4': '.m4a',
  'application/pdf': '.pdf',
  'text/plain': '.txt',
  'text/csv': '.csv',
  'application/json': '.json',
  'application/zip': '.zip',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
};

/**
 * Ensures files uploaded to Google Drive have a proper extension when the record only had a title
 * (e.g. legacy inline image "62929" with MIME "image/jpeg" -> "62929.jpg").
 */
export function ensureFileNameWithExtension(name: string, mimeType?: string): string {
  const clean = String(name || '').trim() || 'media_file';
  if (/\.[a-z0-9]{1,8}$/i.test(clean)) return clean;
  const normalizedMime = String(mimeType || '').toLowerCase().split(';')[0].trim();
  const ext = MIME_TO_EXTENSION[normalizedMime];
  return ext ? `${clean}${ext}` : clean;
}

export function isAssetPendingDrivePush(asset: PlanMediaAsset): boolean {
  if (!asset || asset.driveFileId) return false;
  if (asset.storageProvider === 'external-link') return false;
  return Boolean(asset.localVaultKey) || Boolean(asset.url && asset.url.startsWith('data:'));
}

/* ═══════════════════════════════════════════════════════════════════════════
 * AUTOMATIC 12-HOUR MEDIA LIBRARY GOOGLE DRIVE BACKUP / PUSH SCHEDULER
 * ═══════════════════════════════════════════════════════════════════════════ */

export const MEDIA_AUTO_BACKUP_INTERVAL_MS = 12 * 60 * 60 * 1000;
export const MEDIA_AUTO_BACKUP_STORAGE_KEY = 'filmstudio_media_auto_backup_v1';

export type MediaAutoBackupStatus = 'idle' | 'running' | 'success' | 'waiting-drive' | 'error';

export interface MediaAutoBackupState {
  enabled: boolean;
  lastBackupAtMs: number | null;
  lastStatus: MediaAutoBackupStatus;
  lastUploadedCount: number;
  lastTrashedCount: number;
  lastMissingLocalCount?: number;
  lastError?: string;
}

export const DEFAULT_MEDIA_AUTO_BACKUP_STATE: MediaAutoBackupState = {
  enabled: true,
  lastBackupAtMs: null,
  lastStatus: 'idle',
  lastUploadedCount: 0,
  lastTrashedCount: 0,
};

export interface MediaAutoBackupScheduleEvaluation {
  enabled: boolean;
  isDue: boolean;
  hasWork: boolean;
  nextBackupAtMs: number | null;
  remainingMs: number;
  formattedCountdown: string;
  lastBackupLabel: string;
}

export function formatShortDurationMs(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalMinutes = Math.ceil(clamped / 60_000);
  if (totalMinutes <= 1) return '< 1m';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function formatRelativeBackupTimestamp(
  tsMs: number | null | undefined,
  nowMs: number = Date.now()
): string {
  if (!tsMs || !Number.isFinite(tsMs)) return 'Not backed up yet';
  const diff = Math.max(0, nowMs - tsMs);
  if (diff < 60_000) return 'Just now';
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function evaluate12HourMediaAutoBackupSchedule(
  state: MediaAutoBackupState,
  pendingFilesCount: number,
  queuedTrashCount: number = 0,
  nowMs: number = Date.now()
): MediaAutoBackupScheduleEvaluation {
  const hasWork = pendingFilesCount > 0 || queuedTrashCount > 0;
  const lastBackupLabel = formatRelativeBackupTimestamp(state.lastBackupAtMs, nowMs);

  if (!state.enabled) {
    return {
      enabled: false,
      isDue: false,
      hasWork,
      nextBackupAtMs: null,
      remainingMs: 0,
      formattedCountdown: 'Paused',
      lastBackupLabel,
    };
  }

  if (!state.lastBackupAtMs || !Number.isFinite(state.lastBackupAtMs)) {
    return {
      enabled: true,
      isDue: hasWork,
      hasWork,
      nextBackupAtMs: hasWork ? nowMs : nowMs + MEDIA_AUTO_BACKUP_INTERVAL_MS,
      remainingMs: hasWork ? 0 : MEDIA_AUTO_BACKUP_INTERVAL_MS,
      formattedCountdown: hasWork ? 'Due now' : 'Every 12h',
      lastBackupLabel,
    };
  }

  const nextBackupAtMs = state.lastBackupAtMs + MEDIA_AUTO_BACKUP_INTERVAL_MS;
  const remainingMs = Math.max(0, nextBackupAtMs - nowMs);
  const intervalElapsed = remainingMs === 0;

  return {
    enabled: true,
    isDue: intervalElapsed && hasWork,
    hasWork,
    nextBackupAtMs,
    remainingMs,
    formattedCountdown: intervalElapsed
      ? hasWork
        ? 'Due now'
        : 'Up to date'
      : `In ${formatShortDurationMs(remainingMs)}`,
    lastBackupLabel,
  };
}

export type PendingAssetAvailability = 'ready' | 'missing-local' | 'checking';

export function getPendingAssetAvailability(
  asset: PlanMediaAsset,
  availabilityMap: Record<string, boolean>,
  isChecking = false
): PendingAssetAvailability {
  if (asset.url && asset.url.startsWith('data:')) {
    return 'ready';
  }
  const key = asset.localVaultKey ? String(asset.localVaultKey).trim() : '';
  if (!key) {
    return 'missing-local';
  }
  if (Object.prototype.hasOwnProperty.call(availabilityMap, key)) {
    return availabilityMap[key] ? 'ready' : 'missing-local';
  }
  return isChecking ? 'checking' : 'missing-local';
}

export function classifyPendingAssetsAvailability(
  pendingAssets: PlanMediaAsset[],
  availabilityMap: Record<string, boolean>
): {
  readyToPush: PlanMediaAsset[];
  missingLocalOnly: PlanMediaAsset[];
} {
  const readyToPush: PlanMediaAsset[] = [];
  const missingLocalOnly: PlanMediaAsset[] = [];
  for (const asset of pendingAssets) {
    const state = getPendingAssetAvailability(asset, availabilityMap, false);
    if (state === 'ready') {
      readyToPush.push(asset);
    } else {
      missingLocalOnly.push(asset);
    }
  }
  return { readyToPush, missingLocalOnly };
}

export function formatMediaAutoBackupActivitySummary(
  state: MediaAutoBackupState,
  nowMs: number = Date.now()
): string {
  if (state.lastStatus === 'running') {
    return 'Pushing pending files to Google Drive...';
  }
  if (state.lastStatus === 'waiting-drive' && !state.lastBackupAtMs) {
    return 'Waiting for Google Drive connection';
  }
  if (state.lastStatus === 'error' && state.lastError && !state.lastBackupAtMs) {
    return state.lastError;
  }
  if (!state.lastBackupAtMs || !Number.isFinite(state.lastBackupAtMs)) {
    return 'No Drive push recorded yet';
  }

  const parts: string[] = [];
  if (state.lastUploadedCount > 0) {
    parts.push(`${state.lastUploadedCount} uploaded`);
  }
  if (state.lastTrashedCount > 0) {
    parts.push(`${state.lastTrashedCount} trashed`);
  }
  if ((state.lastMissingLocalCount || 0) > 0) {
    parts.push(`${state.lastMissingLocalCount} skipped (original device only)`);
  }

  const detail = parts.length > 0 ? parts.join(', ') : 'Up to date';
  const rel = formatRelativeBackupTimestamp(state.lastBackupAtMs, nowMs);
  return `Last push: ${detail} · ${rel}`;
}


