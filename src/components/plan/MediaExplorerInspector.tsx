import React, { useEffect, useState } from 'react';
import {
  X,
  Maximize2,
  Download,
  ExternalLink,
  Copy,
  MessageSquare,
  FolderInput,
  Trash2,
  Star,
  Cloud,
  CloudUpload,
  HardDrive,
  Upload,
  AlertTriangle,
  Link2,
  FileText,
  Film,
  Music,
  Image as ImageIcon,
  FileSpreadsheet,
  Archive,
  File as FileIcon,
  FolderOpen,
  Loader2,
} from 'lucide-react';
import type { MediaApprovalStatus, PlanMediaAsset } from '../../utils/planLogic';
import {
  formatFileSize,
  getFileTypeBadgeSpec,
  isTextPreviewable,
  resolveAssetFileType,
  resolveAssetFolderPath,
  type ExplorerFileType,
  type PendingAssetAvailability,
} from '../../utils/mediaExplorerLogic';
import { CopyMorphIcon } from '../MotionPrimitives';

interface MediaExplorerInspectorProps {
  asset: PlanMediaAsset | null;
  projectName: string;
  currentFolderPath: string;
  totalFilesInProject: number;
  totalSizeBytes: number;
  canEdit: boolean;
  canDelete?: boolean;
  canExport: boolean;
  canCopyClipboard?: boolean;
  resolveBlob: (asset: PlanMediaAsset) => Promise<Blob | null>;
  onClose: () => void;
  onOpenFullPreview: (asset: PlanMediaAsset) => void;
  onDownload: (asset: PlanMediaAsset) => Promise<void> | void;
  onToggleStar: (asset: PlanMediaAsset) => void;
  onCycleApproval: (asset: PlanMediaAsset, nextStatus: MediaApprovalStatus) => void;
  onMove: (asset: PlanMediaAsset) => void;
  onDelete: (asset: PlanMediaAsset) => void;
  onCopyLink: (asset: PlanMediaAsset) => void;
  onShareToChat?: (asset: PlanMediaAsset) => void;
  isPendingDrivePush?: boolean;
  pendingAvailability?: PendingAssetAvailability;
  pushingPending?: boolean;
  onPushSingle?: (asset: PlanMediaAsset) => void;
  onReuploadMissing?: (asset: PlanMediaAsset) => void;
}

function renderLargeTypeIcon(fileType: ExplorerFileType) {
  const cls = 'w-10 h-10';
  switch (fileType) {
    case 'image':
      return <ImageIcon className={`${cls} text-[#00875A]`} />;
    case 'video':
      return <Film className={`${cls} text-[#6554C0]`} />;
    case 'audio':
      return <Music className={`${cls} text-[#00A3BF]`} />;
    case 'pdf':
      return <FileText className={`${cls} text-[#DE350B]`} />;
    case 'spreadsheet':
      return <FileSpreadsheet className={`${cls} text-[#00875A]`} />;
    case 'archive':
      return <Archive className={`${cls} text-[#5E6C84]`} />;
    case 'link':
      return <Link2 className={`${cls} text-[#0052CC]`} />;
    default:
      return <FileIcon className={`${cls} text-[#0052CC]`} />;
  }
}

export const MediaExplorerInspector: React.FC<MediaExplorerInspectorProps> = ({
  asset,
  projectName,
  currentFolderPath,
  totalFilesInProject,
  totalSizeBytes,
  canEdit,
  canDelete,
  canExport,
  canCopyClipboard = true,
  resolveBlob,
  onClose,
  onOpenFullPreview,
  onDownload,
  onToggleStar,
  onCycleApproval,
  onMove,
  onDelete,
  onCopyLink,
  onShareToChat,
  isPendingDrivePush = false,
  pendingAvailability = 'ready',
  pushingPending = false,
  onPushSingle,
  onReuploadMissing,
}) => {
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [textSnippet, setTextSnippet] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setPreviewObjectUrl(null);
    setTextSnippet(null);

    if (!asset) return;

    const loadPreview = async () => {
      const fType = resolveAssetFileType(asset);
      if (fType === 'link') return;
      if (asset.thumbnailUrl && fType === 'image' && !asset.localVaultKey && !asset.driveFileId) {
        return;
      }
      setLoadingPreview(true);
      try {
        const blob = await resolveBlob(asset);
        if (!active || !blob) return;
        if (isTextPreviewable(asset.fileName || asset.title, blob.type || asset.mimeType)) {
          const txt = await blob.text();
          if (active) setTextSnippet(txt.slice(0, 1200));
        } else if (fType === 'image' || fType === 'video' || fType === 'audio') {
          createdUrl = URL.createObjectURL(blob);
          if (active) setPreviewObjectUrl(createdUrl);
        }
      } catch {
        // Fallback to thumbnail or file-type hero card
      } finally {
        if (active) setLoadingPreview(false);
      }
    };

    void loadPreview();
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [asset, resolveBlob]);

  if (!asset) {
    return (
      <aside
        data-testid="media-inspector-panel"
        className="hidden xl:flex fs-inspector-glide flex-col w-72 2xl:w-80 shrink-0 border-l border-[var(--border)] bg-[var(--bg-card)] h-full overflow-y-auto"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
            Details &amp; Preview
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Details Panel"
            className="p-1 rounded-md hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#DEEBFF]/70 text-[#0052CC] flex items-center justify-center">
            <FolderOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-[var(--txt)]">
              {currentFolderPath || 'Media Library'}
            </div>
            <p className="text-[11px] text-[var(--txt-3)] leading-relaxed">
              Click any file to inspect its preview, Drive sync status, scenes, and quick actions right here.
            </p>
          </div>
          <div className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border)] p-3 text-left space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--txt-3)]">Drive Folder</span>
              <span className="font-bold text-[var(--txt)] truncate max-w-[140px]">
                {projectName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--txt-3)]">Total Files</span>
              <span className="font-mono font-bold text-[var(--txt)]">{totalFilesInProject}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--txt-3)]">Total Size</span>
              <span className="font-mono font-bold text-[var(--txt)]">
                {formatFileSize(totalSizeBytes)}
              </span>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const fileType = resolveAssetFileType(asset);
  const badge = getFileTypeBadgeSpec(fileType);
  const folderPath = resolveAssetFolderPath(asset) || 'Root';
  const imageSrc =
    previewObjectUrl ||
    asset.thumbnailUrl ||
    (fileType === 'image' && asset.url ? asset.url : '');
  const externalLink =
    asset.driveWebViewLink ||
    (asset.url && /^https?:\/\//i.test(asset.url) ? asset.url : '');

  return (
    <aside
      key={`inspector-${asset.id}`}
      data-testid="media-inspector-panel"
      className="hidden lg:flex fs-inspector-glide fs-anim-view flex-col w-72 xl:w-80 shrink-0 border-l border-[var(--border)] bg-[var(--bg-card)] h-full overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border)] shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="text-[10px] font-extrabold px-1.5 py-0.5 rounded border shrink-0"
            style={{
              backgroundColor: badge.bg,
              color: badge.text,
              borderColor: badge.border,
            }}
          >
            {badge.label}
          </span>
          <span className="text-xs font-extrabold text-[var(--txt)] truncate" title={asset.title}>
            {asset.title}
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {canEdit && (
            <button
              type="button"
              onClick={() => onToggleStar(asset)}
              aria-label={asset.starred ? 'Unstar selected file' : 'Star selected file'}
              className="p-1 rounded hover:bg-[var(--bg-input)] cursor-pointer"
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  asset.starred ? 'fill-[#FFAB00] text-[#FFAB00]' : 'text-[var(--txt-3)]'
                }`}
              />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Details Panel"
            className="p-1 rounded hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {/* Live Preview Stage */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-input)] overflow-hidden relative">
          {loadingPreview ? (
            <div className="h-44 flex items-center justify-center gap-2 text-xs text-[var(--txt-3)]">
              <Loader2 className="w-4 h-4 animate-spin text-[#0052CC]" />
              <span>Loading preview...</span>
            </div>
          ) : fileType === 'image' && imageSrc ? (
            <button
              type="button"
              onClick={() => onOpenFullPreview(asset)}
              className="w-full h-44 bg-black/5 flex items-center justify-center overflow-hidden cursor-pointer group relative"
            >
              <img
                src={imageSrc}
                alt={asset.title}
                className="w-full h-full object-contain"
              />
              <span className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/70 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                <Maximize2 className="w-3 h-3" />
                Expand
              </span>
            </button>
          ) : fileType === 'video' && previewObjectUrl ? (
            <video src={previewObjectUrl} controls className="w-full h-44 bg-black" />
          ) : fileType === 'audio' && previewObjectUrl ? (
            <div className="p-4 space-y-2.5 text-center">
              <Music className="w-8 h-8 text-[#00A3BF] mx-auto" />
              <audio src={previewObjectUrl} controls className="w-full" />
            </div>
          ) : textSnippet !== null ? (
            <div className="p-2.5 max-h-44 overflow-auto">
              <pre className="text-[10.5px] font-mono text-[var(--txt)] whitespace-pre-wrap break-words leading-relaxed">
                {textSnippet || '(Empty file)'}
              </pre>
            </div>
          ) : (
            <div className="h-36 flex flex-col items-center justify-center gap-2 p-4 text-center">
              {renderLargeTypeIcon(fileType)}
              <span className="text-[11px] font-semibold text-[var(--txt-2)] truncate max-w-full">
                {asset.fileName || asset.title}
              </span>
            </div>
          )}
        </div>

        {/* Primary Quick Actions */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onOpenFullPreview(asset)}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Full Preview</span>
          </button>
          {canExport && (
            <button
              type="button"
              onClick={() => void onDownload(asset)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          )}
        </div>

        {/* Storage & Sync Status */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--txt-3)] font-semibold">Storage</span>
            {asset.driveFileId ? (
              <span className="inline-flex items-center gap-1 font-bold text-[#006644]">
                <Cloud className="w-3.5 h-3.5" />
                Google Drive
              </span>
            ) : isPendingDrivePush ? (
              pendingAvailability === 'missing-local' ? (
                <span className="inline-flex items-center gap-1 font-bold text-[#BF2600]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Original Device Only
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-bold text-[#974F0C]">
                  <HardDrive className="w-3.5 h-3.5" />
                  Ready to Push
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1 font-bold text-[#0052CC]">
                <Link2 className="w-3.5 h-3.5" />
                External Link
              </span>
            )}
          </div>
          {canEdit && isPendingDrivePush && (
            <div className="pt-1">
              {pendingAvailability === 'missing-local' ? (
                onReuploadMissing && (
                  <button
                    type="button"
                    data-testid="inspector-reupload-btn"
                    onClick={() => onReuploadMissing(asset)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] hover:bg-[#FFBDAD]/60 text-[#BF2600] text-[11px] font-bold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Re-upload File</span>
                  </button>
                )
              ) : (
                onPushSingle && (
                  <button
                    type="button"
                    data-testid="inspector-push-drive-btn"
                    disabled={pushingPending}
                    onClick={() => onPushSingle(asset)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFFAE6] border border-[#FFE380] hover:bg-[#FFF0B3] text-[#974F0C] text-[11px] font-bold cursor-pointer disabled:opacity-60"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>{pushingPending ? 'Pushing...' : 'Push to Google Drive'}</span>
                  </button>
                )
              )}
            </div>
          )}
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--txt-3)] font-semibold">Folder</span>
            <span className="font-bold text-[var(--txt)] truncate max-w-[165px]" title={folderPath}>
              {folderPath}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--txt-3)] font-semibold">Size</span>
            <span className="font-mono font-bold text-[var(--txt)]">
              {formatFileSize(asset.fileSizeBytes)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--txt-3)] font-semibold">Updated</span>
            <span className="text-[var(--txt-2)] truncate max-w-[165px]">
              {asset.updatedAt}
            </span>
          </div>
          {asset.lastEditedBy && (
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--txt-3)] font-semibold">By</span>
              <span className="text-[var(--txt-2)] truncate max-w-[165px]">
                {asset.lastEditedBy}
              </span>
            </div>
          )}
        </div>

        {/* Approval Status Switcher */}
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
            Approval Status
          </div>
          <div className="grid grid-cols-2 gap-1">
            {(['Draft', 'In Review', 'Approved', 'Final'] as MediaApprovalStatus[]).map((st) => {
              const active = asset.approvalStatus === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onCycleApproval(asset, st)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
                    active
                      ? st === 'Approved'
                        ? 'bg-[#E3FCEF] border-[#57D9A3] text-[#006644]'
                        : st === 'In Review'
                        ? 'bg-[#FFFAE6] border-[#FFE380] text-[#974F0C]'
                        : st === 'Final'
                        ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                        : 'bg-[#F4F5F7] border-[#C1C7D0] text-[#42526E]'
                      : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--txt-3)] hover:text-[var(--txt)]'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scenes & Tags */}
        {(asset.linkedScenes.length > 0 || asset.tags.length > 0 || asset.notes) && (
          <div className="space-y-2 text-[11px]">
            {asset.linkedScenes.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                  Linked Scenes
                </div>
                <div className="flex flex-wrap gap-1">
                  {asset.linkedScenes.map((sc) => (
                    <span
                      key={sc}
                      className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]"
                    >
                      Sc {sc}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {asset.tags.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                  Tags
                </div>
                <div className="flex flex-wrap gap-1">
                  {asset.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt-2)]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {asset.notes && (
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                  Notes
                </div>
                <p className="text-[11px] text-[var(--txt-2)] leading-relaxed bg-[var(--bg-input)] rounded-lg p-2 border border-[var(--border)]">
                  {asset.notes}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Secondary Actions */}
        <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
          {externalLink && (
            <a
              href={externalLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt-2)]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{asset.driveFileId ? 'Open in Google Drive' : 'Open External Link'}</span>
            </a>
          )}
          <div className="grid grid-cols-2 gap-1.5">
            {canCopyClipboard && (
              <button
                type="button"
                onClick={() => {
                  onCopyLink(asset);
                  setCopiedLink(true);
                  window.setTimeout(() => setCopiedLink(false), 1600);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-[11px] font-bold text-[var(--txt-2)] cursor-pointer transition-colors"
              >
                <CopyMorphIcon copied={copiedLink} className="w-3 h-3" />
                <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
              </button>
            )}
            {onShareToChat && (
              <button
                type="button"
                onClick={() => onShareToChat(asset)}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-[11px] font-bold text-[var(--txt-2)] cursor-pointer"
              >
                <MessageSquare className="w-3 h-3" />
                <span>Share</span>
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => onMove(asset)}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-[11px] font-bold text-[var(--txt-2)] cursor-pointer"
              >
                <FolderInput className="w-3 h-3" />
                <span>Move</span>
              </button>
            )}
            {(canDelete ?? canEdit) && (
              <button
                type="button"
                onClick={() => onDelete(asset)}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] hover:bg-[#FFBDAD] text-[11px] font-bold text-[#BF2600] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
