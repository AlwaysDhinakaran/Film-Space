import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  Star,
  CheckCircle2,
  Copy,
  MessageSquare,
  Trash2,
  ExternalLink,
  Pencil,
  Save,
  ZoomIn,
  ZoomOut,
  FileText,
  Film,
  Music,
  Image as ImageIcon,
  FileSpreadsheet,
  FileArchive,
  FileCode2,
  Link2,
  File as FileIcon,
  Cloud,
  HardDrive,
  Loader2,
  Folder,
} from 'lucide-react';
import {
  MEDIA_APPROVAL_STATUSES,
  type MediaApprovalStatus,
  type PlanMediaAsset,
} from '../../utils/planLogic';
import {
  formatFileSize,
  getFileTypeBadgeSpec,
  isTextPreviewable,
  resolveAssetFileType,
  resolveAssetFolderPath,
  type ExplorerFileType,
} from '../../utils/mediaExplorerLogic';
import { CopyMorphIcon, MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface MediaExplorerLightboxProps {
  asset: PlanMediaAsset;
  allFolders: string[];
  canEdit: boolean;
  canDelete?: boolean;
  canExport: boolean;
  canCopyClipboard?: boolean;
  resolveBlob: (asset: PlanMediaAsset) => Promise<Blob | null>;
  onClose: () => void;
  onDownload: (asset: PlanMediaAsset) => Promise<void>;
  onToggleStar: (asset: PlanMediaAsset) => void;
  onCycleApproval: (asset: PlanMediaAsset) => void;
  onSaveEdits: (
    asset: PlanMediaAsset,
    updates: {
      title: string;
      folderPath: string;
      approvalStatus: MediaApprovalStatus;
      linkedScenes: string[];
      tags: string[];
      notes: string;
    }
  ) => Promise<void>;
  onDelete: (asset: PlanMediaAsset) => void;
  onShareToChat?: (asset: PlanMediaAsset) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

export function renderExplorerTypeIcon(
  fileType: ExplorerFileType,
  className = 'w-5 h-5'
): React.ReactNode {
  switch (fileType) {
    case 'image':
      return <ImageIcon className={`${className} text-[#006644]`} />;
    case 'video':
      return <Film className={`${className} text-[#5243AA]`} />;
    case 'audio':
      return <Music className={`${className} text-[#008DA6]`} />;
    case 'pdf':
      return <FileText className={`${className} text-[#BF2600]`} />;
    case 'spreadsheet':
      return <FileSpreadsheet className={`${className} text-[#006644]`} />;
    case 'script':
      return <FileCode2 className={`${className} text-[#974F0C]`} />;
    case 'archive':
      return <FileArchive className={`${className} text-[#42526E]`} />;
    case 'link':
      return <Link2 className={`${className} text-[#0052CC]`} />;
    case 'document':
      return <FileText className={`${className} text-[#0052CC]`} />;
    default:
      return <FileIcon className={`${className} text-[#5E6C84]`} />;
  }
}

export const MediaExplorerLightbox: React.FC<MediaExplorerLightboxProps> = ({
  asset,
  allFolders,
  canEdit,
  canDelete,
  canExport,
  canCopyClipboard = true,
  resolveBlob,
  onClose,
  onDownload,
  onToggleStar,
  onCycleApproval,
  onSaveEdits,
  onDelete,
  onShareToChat,
  showToast,
}) => {
  const fileType = resolveAssetFileType(asset);
  const badgeSpec = getFileTypeBadgeSpec(fileType);
  const folderPath = resolveAssetFolderPath(asset);

  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [textPreview, setTextPreview] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Inline Metadata Editor
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState(asset.title);
  const [editFolder, setEditFolder] = useState(folderPath);
  const [editApproval, setEditApproval] = useState<MediaApprovalStatus>(asset.approvalStatus);
  const [editScenes, setEditScenes] = useState(asset.linkedScenes.join(', '));
  const [editTags, setEditTags] = useState(asset.tags.join(', '));
  const [editNotes, setEditNotes] = useState(asset.notes || '');
  const [savingEdits, setSavingEdits] = useState(false);

  useEffect(() => {
    setEditTitle(asset.title);
    setEditFolder(resolveAssetFolderPath(asset));
    setEditApproval(asset.approvalStatus);
    setEditScenes(asset.linkedScenes.join(', '));
    setEditTags(asset.tags.join(', '));
    setEditNotes(asset.notes || '');
  }, [asset]);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const loadPreview = async () => {
      setPreviewError(null);
      setTextPreview(null);
      setPreviewObjectUrl(null);

      // Direct data URL preview (fast path for images/inline data)
      if (asset.url && asset.url.startsWith('data:')) {
        if (isTextPreviewable(asset.fileName || asset.title, asset.mimeType)) {
          try {
            const res = await fetch(asset.url);
            const txt = await res.text();
            if (active) setTextPreview(txt.slice(0, 24000));
            return;
          } catch {
            // Fall through
          }
        }
        if (active) setPreviewObjectUrl(asset.url);
        return;
      }

      // If stored in Google Drive or IndexedDB Local Vault, resolve Blob for native preview
      if (asset.driveFileId || asset.localVaultKey) {
        setLoadingPreview(true);
        try {
          const blob = await resolveBlob(asset);
          if (!active) return;
          if (!blob) {
            setPreviewError(
              asset.driveFileId
                ? 'Connect Google Drive in Settings to stream this file preview.'
                : 'File binary is unavailable in this browser session.'
            );
            return;
          }
          if (isTextPreviewable(asset.fileName || asset.title, asset.mimeType || blob.type)) {
            const text = await blob.text();
            if (active) setTextPreview(text.slice(0, 24000));
          } else {
            createdUrl = URL.createObjectURL(blob);
            if (active) setPreviewObjectUrl(createdUrl);
          }
        } catch (err) {
          if (active) {
            setPreviewError(
              err instanceof Error ? err.message : 'Unable to load preview for this file.'
            );
          }
        } finally {
          if (active) setLoadingPreview(false);
        }
      }
    };

    void loadPreview();
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [asset.id, asset.driveFileId, asset.localVaultKey, asset.url]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCopyLink = async () => {
    if (!canCopyClipboard) {
      showToast('Copying to clipboard is disabled for your current role.', 'warn');
      return;
    }
    const copyVal =
      asset.driveWebViewLink ||
      (asset.url && !asset.url.startsWith('data:') ? asset.url : '') ||
      `${asset.title} (${folderPath || 'Media Library'})`;
    try {
      await navigator.clipboard.writeText(copyVal);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1600);
      showToast('Copied file link / reference to clipboard', 'success');
    } catch {
      showToast('Unable to access clipboard', 'warn');
    }
  };

  const handleSubmitEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) {
      showToast('File name / title cannot be empty.', 'warn');
      return;
    }
    setSavingEdits(true);
    try {
      await onSaveEdits(asset, {
        title: editTitle.trim(),
        folderPath: editFolder,
        approvalStatus: editApproval,
        linkedScenes: editScenes
          .split(',')
          .map((s) => s.trim().replace(/^sc\s*/i, ''))
          .filter(Boolean),
        tags: editTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        notes: editNotes.trim(),
      });
      setEditMode(false);
    } finally {
      setSavingEdits(false);
    }
  };

  const externalHref =
    asset.driveWebViewLink ||
    (asset.url && /^https?:\/\//i.test(asset.url) ? asset.url : '');

  return (
    <ModalPortal>
    <div
      data-testid="media-lightbox-modal"
      className="fs-anim-backdrop fixed inset-0 z-[75] bg-black/75 flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        key={`lightbox-${asset.id}`}
        className="fs-lightbox-in w-full max-w-4xl bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <MobileSheetHandle />
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] flex items-center justify-center shrink-0">
              {renderExplorerTypeIcon(fileType, 'w-5 h-5')}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-extrabold text-[var(--txt)] truncate">
                  {asset.title}
                </h3>
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0"
                  style={{
                    background: badgeSpec.bg,
                    color: badgeSpec.text,
                    borderColor: badgeSpec.border,
                  }}
                >
                  {badgeSpec.label}
                </span>
                {asset.storageProvider === 'google-drive' || asset.driveFileId ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E3FCEF] text-[#006644] shrink-0">
                    <Cloud className="w-3 h-3" />
                    Google Drive
                  </span>
                ) : asset.localVaultKey ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFFAE6] text-[#974F0C] shrink-0">
                    <HardDrive className="w-3 h-3" />
                    Local Vault
                  </span>
                ) : null}
              </div>
              <div className="text-[11px] text-[var(--txt-3)] truncate flex items-center gap-1.5">
                <Folder className="w-3 h-3 shrink-0" />
                <span>{folderPath || 'Media Library'}</span>
                <span>·</span>
                <span>{formatFileSize(asset.fileSizeBytes)}</span>
                <span>·</span>
                <span>{asset.approvalStatus}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {fileType === 'image' && previewObjectUrl && (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Fit image to screen' : 'Zoom image'}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-2)] cursor-pointer"
              >
                {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => onToggleStar(asset)}
                aria-label={asset.starred ? 'Remove star' : 'Star file'}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-2)] cursor-pointer"
              >
                <Star
                  className={`w-4 h-4 ${
                    asset.starred ? 'fill-[#FFAB00] text-[#FFAB00]' : ''
                  }`}
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Preview"
              className="p-1.5 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {/* Universal Preview Stage */}
          {loadingPreview ? (
            <div className="h-64 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] flex flex-col items-center justify-center gap-2 text-xs font-semibold text-[var(--txt-3)]">
              <Loader2 className="w-6 h-6 animate-spin text-[#0052CC]" />
              <span>Loading file preview...</span>
            </div>
          ) : fileType === 'image' && (previewObjectUrl || asset.thumbnailUrl) ? (
            <div className="rounded-xl bg-[#091E42] flex items-center justify-center overflow-auto max-h-[54vh] p-2">
              <img
                src={previewObjectUrl || asset.thumbnailUrl}
                alt={asset.title}
                className={
                  zoomed
                    ? 'max-w-none w-auto rounded-lg cursor-zoom-out'
                    : 'max-h-[50vh] max-w-full object-contain rounded-lg cursor-zoom-in'
                }
                onClick={() => setZoomed((z) => !z)}
              />
            </div>
          ) : fileType === 'video' && previewObjectUrl ? (
            <div className="rounded-xl bg-black overflow-hidden flex items-center justify-center max-h-[52vh]">
              <video
                src={previewObjectUrl}
                controls
                className="max-h-[50vh] w-full"
              />
            </div>
          ) : fileType === 'audio' && previewObjectUrl ? (
            <div className="rounded-xl bg-[#E6FCFF] border border-[#79E2F2] p-6 flex flex-col items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/90 border border-[#79E2F2] flex items-center justify-center">
                <Music className="w-7 h-7 text-[#008DA6]" />
              </div>
              <audio src={previewObjectUrl} controls className="w-full max-w-lg" />
            </div>
          ) : fileType === 'pdf' && previewObjectUrl ? (
            <div className="rounded-xl border border-[var(--border)] overflow-hidden bg-white h-[52vh]">
              <iframe
                src={previewObjectUrl}
                title={`PDF Preview: ${asset.title}`}
                className="w-full h-full border-0"
              />
            </div>
          ) : textPreview !== null ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-3.5 max-h-[48vh] overflow-auto">
              <pre className="text-xs font-mono text-[var(--txt)] whitespace-pre-wrap break-words leading-relaxed">
                {textPreview || '(Empty file)'}
              </pre>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-6 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] flex items-center justify-center">
                {renderExplorerTypeIcon(fileType, 'w-7 h-7')}
              </div>
              <div className="space-y-1">
                <div className="text-sm font-extrabold text-[var(--txt)]">
                  {asset.fileName || asset.title}
                </div>
                <div className="text-xs text-[var(--txt-3)]">
                  {asset.mimeType || asset.fileMeta || `${badgeSpec.label} Asset`}
                  {asset.fileSizeBytes ? ` · ${formatFileSize(asset.fileSizeBytes)}` : ''}
                </div>
                {previewError && (
                  <p className="text-xs font-semibold text-[#974F0C] pt-1">
                    {previewError}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                {canExport && (asset.driveFileId || asset.localVaultKey || asset.url.startsWith('data:')) && (
                  <button
                    type="button"
                    onClick={() => void onDownload(asset)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download File
                  </button>
                )}
                {externalHref && (
                  <a
                    href={externalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#0052CC] text-xs font-bold text-[#0052CC]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open in Google Drive / Source
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Inline Edit Metadata Form OR Read-Only Details Grid */}
          {editMode && canEdit ? (
            <form
              onSubmit={handleSubmitEdits}
              className="rounded-xl border border-[#B3D4FF] bg-[#F4F8FF] p-3.5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="font-extrabold text-[#172B4D]">Edit File Details &amp; Folder</div>
                <button
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="text-[11px] font-bold text-[#5E6C84] hover:text-[#172B4D] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#42526E] mb-1">
                    File Name / Title
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DFE1E6] text-xs text-[#172B4D]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#42526E] mb-1">
                    Folder Location
                  </label>
                  <select
                    value={editFolder}
                    onChange={(e) => setEditFolder(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DFE1E6] text-xs text-[#172B4D]"
                  >
                    <option value="">Media Library (Root)</option>
                    {allFolders.map((fp) => (
                      <option key={fp} value={fp}>
                        {fp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#42526E] mb-1">
                    Approval Status
                  </label>
                  <select
                    value={editApproval}
                    onChange={(e) =>
                      setEditApproval(e.target.value as MediaApprovalStatus)
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DFE1E6] text-xs text-[#172B4D]"
                  >
                    {MEDIA_APPROVAL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#42526E] mb-1">
                    Linked Scenes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={editScenes}
                    onChange={(e) => setEditScenes(e.target.value)}
                    placeholder="e.g. 1, 4, 12"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DFE1E6] text-xs text-[#172B4D]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#42526E] mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="e.g. night, permit, camera-test"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DFE1E6] text-xs text-[#172B4D]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#42526E] mb-1">
                  Production Notes
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DFE1E6] text-xs text-[#172B4D] resize-none"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingEdits}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingEdits ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[var(--bg-input)] border border-[var(--border)] rounded-xl p-3.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                  Linked Scenes
                </div>
                {asset.linkedScenes.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {asset.linkedScenes.map((sc) => (
                      <span
                        key={sc}
                        className="px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] font-mono font-bold text-[11px]"
                      >
                        Sc {sc}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-[var(--txt-3)]">Not linked yet</span>
                )}
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                  Tags &amp; File Info
                </div>
                <div className="text-[var(--txt)] font-medium">
                  {asset.tags.length > 0 ? asset.tags.join(' · ') : asset.fileMeta || 'No tags'}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                  Updated By
                </div>
                <div className="text-[var(--txt)] font-medium">
                  {asset.lastEditedBy || 'Studio Team'} · {asset.updatedAt}
                </div>
              </div>
              {asset.notes && (
                <div className="sm:col-span-3 pt-2 border-t border-[var(--border)]">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-0.5">
                    Production Notes
                  </div>
                  <p className="text-xs text-[var(--txt)] whitespace-pre-wrap">
                    {asset.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            {canExport && (asset.driveFileId || asset.localVaultKey || asset.url.startsWith('data:')) && (
              <button
                type="button"
                onClick={() => void onDownload(asset)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => onCycleApproval(asset)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E3FCEF] border border-[#57D9A3] text-[#006644] text-xs font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Status: {asset.approvalStatus}
              </button>
            )}
            {canEdit && !editMode && (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Details
              </button>
            )}
            {canCopyClipboard && (
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt-2)] cursor-pointer transition-colors"
              >
                <CopyMorphIcon copied={copiedLink} className="w-3.5 h-3.5" />
                <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
              </button>
            )}
            {externalHref && (
              <a
                href={externalHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[#0052CC]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open in Drive
              </a>
            )}
            {onShareToChat && (
              <button
                type="button"
                onClick={() => onShareToChat(asset)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] border border-[#B3D4FF] text-[#0052CC] text-xs font-bold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Share to Chat
              </button>
            )}
          </div>

          {(canDelete ?? canEdit) && (
            <button
              type="button"
              onClick={() => {
                onDelete(asset);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] text-xs font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};
