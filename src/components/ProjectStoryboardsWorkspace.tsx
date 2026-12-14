import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Film,
  Camera,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Upload,
  PenTool,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileText,
  Printer,
  Search,
  X,
  Check,
  ChevronLeft,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  Columns,
  Rows,
  ClipboardCheck,
  Sparkles,
  Copy,
  RefreshCw,
  Eye,
  MessageSquare,
  ExternalLink,
  MoreVertical,
} from 'lucide-react';
import { MobileBottomDrawer } from './MobileBottomDrawer';
import { SmoothImage, MobileSheetHandle } from './MotionPrimitives';
import {
  SHOT_SIZE_OPTIONS,
  CAMERA_ANGLE_OPTIONS,
  CAMERA_MOVEMENT_OPTIONS,
  SHOT_LENS_OPTIONS,
  SHOT_FOCUS_OPTIONS,
  STORYBOARD_APPROVAL_OPTIONS,
  STORYBOARD_ASPECT_RATIO_OPTIONS,
  sanitizeProjectShotList,
  generateAutomaticShotListFromScreenplay,
  addOrInsertManualShot,
  updateShotInShotList,
  duplicateShotInScene,
  reorderShotInScene,
  deleteShotFromScene,
  validateStoryboardImageDataUrl,
  generateStoryboardBlockingSvgDataUrl,
  computeStoryboardStats,
  buildStoryboardPresentationPdfPayload,
  canUserPerformAction,
  type Project,
  type ScreenplayDoc,
  type ModuleRecord,
  type TeamPermissionLevel,
  type ProjectShotList,
  type ShotItem,
  type StoryboardApprovalStatus,
  type StoryboardAspectRatio,
} from '../utils/studioLogic';

interface ProjectStoryboardsWorkspaceProps {
  project: Project;
  screenplays: ScreenplayDoc[];
  records: ModuleRecord[];
  onUpdateRecords: React.Dispatch<React.SetStateAction<ModuleRecord[]>>;
  effectivePermission: TeamPermissionLevel;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canDuplicate?: boolean;
  canExport?: boolean;
  currentActorLabel: string;
  projectFrozen?: boolean;
  mainNavOpen: boolean;
  onToggleMainNav: () => void;
  onBack: () => void;
  onOpenSubModule?: (subModuleTitle: string) => void;
  showToast: (msg: string) => void;
  onLogAuditEvent?: (action: string, details: string) => void;
}

const SHOT_LISTS_STORAGE_PREFIX = 'film_studio_shotlists_project_v1_';
const STORYBOARD_VIEW_MODE_KEY = 'film_studio_storyboard_viewmode_v1';

type StoryboardViewMode = 'sequence' | 'grid-2' | 'grid-3' | 'review';

async function compressStoryboardFrameFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (file.type === 'image/svg+xml') {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          const maxW = 960;
          const maxH = 540;
          let targetW = img.width || 640;
          let targetH = img.height || 360;
          if (targetW > maxW || targetH > maxH) {
            const ratio = Math.min(maxW / targetW, maxH / targetH);
            targetW = Math.max(1, Math.round(targetW * ratio));
            targetH = Math.max(1, Math.round(targetH * ratio));
          }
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
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function getApprovalBadgeStyle(status?: StoryboardApprovalStatus) {
  switch (status) {
    case 'Director Locked':
      return {
        bg: 'bg-[#E3FCEF]',
        text: 'text-[#006644]',
        border: 'border-[#ABF5D1]',
        label: 'Director Locked',
      };
    case 'DP Approved':
      return {
        bg: 'bg-[#DEEBFF]',
        text: 'text-[#0747A6]',
        border: 'border-[#B3D4FF]',
        label: 'DP Approved',
      };
    case 'Needs Revision':
      return {
        bg: 'bg-[#FFEBE6]',
        text: 'text-[#BF2600]',
        border: 'border-[#FFBDAD]',
        label: 'Needs Revision',
      };
    default:
      return {
        bg: 'bg-[#F4F5F7]',
        text: 'text-[#42526E]',
        border: 'border-[#DFE1E6]',
        label: 'Draft',
      };
  }
}

function getAspectRatioCssClass(ratio?: StoryboardAspectRatio): string {
  switch (ratio) {
    case '2.39:1':
      return 'aspect-[239/100]';
    case '1.85:1':
      return 'aspect-[185/100]';
    case '4:3':
      return 'aspect-[4/3]';
    default:
      return 'aspect-video';
  }
}

function renderFormattedActionSegment(text: string) {
  const raw = String(text || '');
  const match = raw.match(/^\*\*(.+?)\*\*\s*(.*)$/s);
  if (match) {
    return (
      <span>
        <strong className="font-bold text-[var(--txt)]">{match[1]}</strong>{' '}
        <span>{match[2]}</span>
      </span>
    );
  }
  return <span>{raw}</span>;
}

export const ProjectStoryboardsWorkspace: React.FC<ProjectStoryboardsWorkspaceProps> = ({
  project,
  screenplays,
  onUpdateRecords,
  effectivePermission,
  canCreate: canCreateProp,
  canEdit: canEditProp,
  canDelete: canDeleteProp,
  canDuplicate: canDuplicateProp,
  canExport: canExportProp,
  currentActorLabel,
  projectFrozen = false,
  mainNavOpen,
  onToggleMainNav,
  onBack,
  onOpenSubModule,
  showToast,
  onLogAuditEvent,
}) => {
  const baseEditable =
    !projectFrozen && canUserPerformAction(effectivePermission, 'edit_content');
  const canEdit = !projectFrozen && (canEditProp ?? baseEditable);
  const canCreate = !projectFrozen && (canCreateProp ?? canEdit);
  const canDuplicate = !projectFrozen && (canDuplicateProp ?? canCreate);
  const canDelete = !projectFrozen && (canDeleteProp ?? canEdit);
  const canExport = canExportProp ?? effectivePermission !== 'view';
  const canReview =
    !projectFrozen &&
    (canEdit || canUserPerformAction(effectivePermission, 'edit_tasks'));

  const storageKey = `${SHOT_LISTS_STORAGE_PREFIX}${project.id}`;

  // Load synced Shot Lists from shared project storage (or auto-seed from primary screenplay)
  const [shotListsByScreenplay, setShotListsByScreenplay] = useState<
    Record<string, ProjectShotList>
  >(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          const sanitized: Record<string, ProjectShotList> = {};
          for (const [k, v] of Object.entries(parsed)) {
            sanitized[k] = sanitizeProjectShotList(v as ProjectShotList);
          }
          return sanitized;
        }
      }
    } catch {
      // ignore storage errors
    }
    if (screenplays.length > 0) {
      const firstSp = screenplays[0];
      const seeded = generateAutomaticShotListFromScreenplay({
        projectId: project.id,
        projectName: project.name,
        screenplay: firstSp,
      });
      return {
        [String(firstSp.id)]: {
          ...seeded,
          lastEditedBy: currentActorLabel,
        },
      };
    }
    return {};
  });

  // Persist changes back to shared localStorage so Shot Lists & Storyboards stay 100% in live 2-way sync
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(shotListsByScreenplay));
    } catch {
      // ignore quota errors
    }
  }, [storageKey, shotListsByScreenplay]);

  const createdShotLists = useMemo(
    () =>
      Object.values(shotListsByScreenplay).sort(
        (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
      ),
    [shotListsByScreenplay]
  );

  // Default to active sequence if one exists, or directory if user clicks "All Sequences"
  const [activeScreenplayId, setActiveScreenplayId] = useState<string | null>(() => {
    const first = Object.keys(shotListsByScreenplay)[0];
    return first || null;
  });

  const activeShotList: ProjectShotList | null = useMemo(() => {
    if (!activeScreenplayId) return null;
    return shotListsByScreenplay[activeScreenplayId] || null;
  }, [activeScreenplayId, shotListsByScreenplay]);

  // View mode & Aspect Ratio Guide
  const [viewMode, setViewMode] = useState<StoryboardViewMode>(() => {
    try {
      const saved = localStorage.getItem(STORYBOARD_VIEW_MODE_KEY);
      if (
        saved === 'sequence' ||
        saved === 'grid-2' ||
        saved === 'grid-3' ||
        saved === 'review'
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'grid-2';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORYBOARD_VIEW_MODE_KEY, viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  const [globalAspectRatio, setGlobalAspectRatio] =
    useState<StoryboardAspectRatio>('2.39:1');

  // Filters
  const [sceneFilter, setSceneFilter] = useState<string>('all');
  const [approvalFilter, setApprovalFilter] = useState<string>('all');
  const [framingFilter, setFramingFilter] = useState<'all' | 'framed' | 'unframed'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const hasActiveStoryboardFilters =
    sceneFilter !== 'all' ||
    approvalFilter !== 'all' ||
    framingFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const handleClearStoryboardFilters = () => {
    setSceneFilter('all');
    setApprovalFilter('all');
    setFramingFilter('all');
    setSearchQuery('');
  };

  // Drag and drop state for reordering panels within a scene
  const [draggedShot, setDraggedShot] = useState<{
    sceneId: string;
    shotId: string;
  } | null>(null);

  // Quick file upload input ref
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);
  const [quickUploadTarget, setQuickUploadTarget] = useState<{
    sceneId: string;
    shotId: string;
    shotIdentifier: string;
  } | null>(null);

  // Sketch & Blocking Studio Modal state
  const [studioModal, setStudioModal] = useState<{
    sceneId: string;
    sceneNumber: string;
    shot: ShotItem;
    previewDataUrl: string;
    caption: string;
    aspectRatio: StoryboardAspectRatio;
    approvalStatus: StoryboardApprovalStatus;
    reviewNote: string;
    activeTab: 'blocking' | 'sketch' | 'upload';
    penColor: string;
    penWidth: number;
  } | null>(null);

  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  // Sync both Shot Lists & Storyboards summary records into ModuleRecord[]
  const syncStoryboardAndShotListRecords = (shotList: ProjectShotList) => {
    const stats = computeStoryboardStats(shotList);
    const completedShots = shotList.scenes.reduce(
      (acc, s) =>
        acc +
        s.shots.filter((sh) => sh.status === 'Shot' || sh.status === 'Completed').length,
      0
    );
    const shotListRecordId = `mod-shotlist-${project.id}-${shotList.screenplayId}`;
    const storyboardRecordId = `mod-storyboard-${project.id}-${shotList.screenplayId}`;

    const storyboardStatus =
      stats.totalShots > 0 && stats.framedShots === stats.totalShots
        ? 'done'
        : stats.framedShots > 0 || stats.approvedShots > 0
        ? 'inprogress'
        : 'todo';

    const shotListStatus =
      stats.totalShots > 0 && completedShots === stats.totalShots
        ? 'done'
        : completedShots > 0 || stats.framedShots > 0
        ? 'inprogress'
        : 'todo';

    onUpdateRecords((prev) => {
      const next = [...prev];
      const sbEntry: ModuleRecord = {
        id: storyboardRecordId,
        projectId: project.id,
        category: 'Storyboards',
        title: `Storyboard — ${shotList.screenplayName} (${stats.framedShots}/${stats.totalShots} Framed)`,
        subtitle: `${stats.approvedShots} Approved/Locked · ${shotList.scenes.length} Scenes · ${globalAspectRatio}`,
        details: `${stats.framedShots}/${stats.totalShots} Panels Framed • ${stats.directorLockedShots} Director Locked • ${stats.dpApprovedShots} DP Approved`,
        status: storyboardStatus,
        updatedAt: new Date().toISOString().slice(0, 10),
        lastEditedBy: currentActorLabel,
      };

      const slEntry: ModuleRecord = {
        id: shotListRecordId,
        projectId: project.id,
        category: 'Shot Lists',
        title: `Shot List — ${shotList.screenplayName} (${shotList.scenes.length} Scenes, ${stats.totalShots} Shots)`,
        subtitle: `2-Way Synced with Storyboards · "${shotList.screenplayName}"`,
        details: `${completedShots}/${stats.totalShots} Shot • ${stats.framedShots} Storyboarded`,
        status: shotListStatus,
        updatedAt: new Date().toISOString().slice(0, 10),
        lastEditedBy: currentActorLabel,
      };

      const sbIdx = next.findIndex((r) => r.id === storyboardRecordId);
      if (sbIdx >= 0) next[sbIdx] = sbEntry;
      else next.unshift(sbEntry);

      const slIdx = next.findIndex((r) => r.id === shotListRecordId);
      if (slIdx >= 0) next[slIdx] = slEntry;
      else next.unshift(slEntry);

      return next;
    });
  };

  const applyShotListUpdate = (updated: ProjectShotList) => {
    const clean = sanitizeProjectShotList({
      ...updated,
      updatedAt: Date.now(),
      lastEditedBy: currentActorLabel,
    });
    setShotListsByScreenplay((prev) => ({
      ...prev,
      [clean.screenplayId]: clean,
    }));
    syncStoryboardAndShotListRecords(clean);
  };

  // Auto-generate all unframed shots in active sequence using intelligent camera blocking SVG frames
  const handleAutoFrameEntireSequence = () => {
    if (!activeShotList || !canEdit) return;
    let generatedCount = 0;
    const nextScenes = activeShotList.scenes.map((sc) => ({
      ...sc,
      shots: sc.shots.map((sh) => {
        if (sh.storyboardImageUrl && sh.storyboardImageUrl.trim()) {
          return sh;
        }
        generatedCount++;
        const moveLower = (sh.movementRig || '').toLowerCase();
        const sizeLower = (sh.shotSize || '').toLowerCase();
        let preset:
          | 'wide'
          | 'medium'
          | 'closeup'
          | 'ots'
          | 'twoshot'
          | 'dolly'
          | 'pan'
          | 'thirds' = 'medium';
        if (moveLower.includes('dolly') || moveLower.includes('push') || moveLower.includes('zoom')) {
          preset = 'dolly';
        } else if (moveLower.includes('pan') || moveLower.includes('track') || moveLower.includes('steadicam')) {
          preset = 'pan';
        } else if (sizeLower.includes('wide') || sizeLower.includes('establishing')) {
          preset = 'wide';
        } else if (sizeLower.includes('close')) {
          preset = 'closeup';
        } else if (sizeLower.includes('over') || sizeLower.includes('ots')) {
          preset = 'ots';
        } else if ((sh.characters || []).length >= 2 || sizeLower.includes('two')) {
          preset = 'twoshot';
        }

        const svgUrl = generateStoryboardBlockingSvgDataUrl({
          preset,
          shotIdentifier: sh.shotIdentifier,
          shotSize: sh.shotSize,
          cameraAngle: sh.cameraAngle,
          movementRig: sh.movementRig,
          lens: sh.lens,
          focus: sh.focus,
          aspectRatio: sh.storyboardAspectRatio || globalAspectRatio,
        });

        return {
          ...sh,
          storyboardImageUrl: svgUrl,
          storyboardCaption:
            sh.storyboardCaption ||
            `${sh.shotSize !== 'Unassigned' ? sh.shotSize : 'Medium Shot'} · ${
              sh.movementRig !== 'Unassigned' ? sh.movementRig : 'Static'
            }`,
          storyboardAspectRatio: sh.storyboardAspectRatio || globalAspectRatio,
          storyboardApprovalStatus: sh.storyboardApprovalStatus || 'Draft',
          storyboardUpdatedAt: Date.now(),
        };
      }),
    }));

    if (generatedCount === 0) {
      showToast('All panels in this sequence already have storyboard frames.');
      return;
    }

    const updated: ProjectShotList = {
      ...activeShotList,
      scenes: nextScenes,
      updatedAt: Date.now(),
      lastEditedBy: currentActorLabel,
    };
    applyShotListUpdate(updated);
    onLogAuditEvent?.(
      'Auto-Framed Storyboard Sequence',
      `Generated ${generatedCount} blocking storyboard panels for "${activeShotList.screenplayName}"`
    );
    showToast(`Auto-generated ${generatedCount} storyboard blocking frames (synced with Shot List).`);
  };

  // Sync / Generate from a project screenplay
  const handleSyncFromScreenplay = (sp: ScreenplayDoc) => {
    const spKey = String(sp.id);
    const existing = shotListsByScreenplay[spKey] || null;
    const generated = generateAutomaticShotListFromScreenplay({
      projectId: project.id,
      projectName: project.name,
      screenplay: sp,
      existingShotList: existing,
      preserveManualEdits: true,
    });
    applyShotListUpdate(generated);
    setActiveScreenplayId(spKey);
    showToast(`Synced Storyboard & Shot List with screenplay "${sp.name}".`);
  };

  // Quick update a single shot field (2-way synced with Shot List)
  const handleUpdateShotFields = (
    sceneId: string,
    shotId: string,
    fields: Partial<ShotItem>,
    toastMsg?: string
  ) => {
    if (!activeShotList) return;
    const updated = updateShotInShotList(activeShotList, sceneId, shotId, fields);
    applyShotListUpdate(updated);
    if (toastMsg) showToast(toastMsg);
  };

  // Insert a new Storyboard Panel right after a shot (or at end of scene)
  const handleInsertPanel = (sceneId: string, afterShot?: ShotItem) => {
    if (!activeShotList || !canEdit) return;
    const defaultSvg = generateStoryboardBlockingSvgDataUrl({
      preset: 'medium',
      shotIdentifier: 'NEW',
      shotSize: afterShot?.shotSize || 'Medium Shot (MS)',
      cameraAngle: afterShot?.cameraAngle || 'Eye Level',
      movementRig: afterShot?.movementRig || 'Static / Tripod',
      lens: afterShot?.lens || '35mm',
      focus: afterShot?.focus || 'Shallow Focus',
      aspectRatio: globalAspectRatio,
    });

    const updated = addOrInsertManualShot(
      activeShotList,
      sceneId,
      {
        shotSize: afterShot?.shotSize || 'Medium Shot (MS)',
        cameraAngle: afterShot?.cameraAngle || 'Eye Level',
        movementRig: afterShot?.movementRig || 'Static / Tripod',
        lens: afterShot?.lens || '35mm',
        fps: afterShot?.fps || '24 fps',
        focus: afterShot?.focus || 'Shallow Focus',
        characters: afterShot?.characters ? [...afterShot.characters] : [],
        actionDescription: 'New visual coverage beat inserted from Storyboards.',
        originalScreenplayText: 'Storyboard Panel Insert',
        sourceType: 'manual',
        status: 'Planned',
        storyboardImageUrl: defaultSvg,
        storyboardCaption: 'New Storyboard Panel',
        storyboardApprovalStatus: 'Draft',
        storyboardAspectRatio: globalAspectRatio,
      },
      afterShot?.id
    );
    applyShotListUpdate(updated);
    showToast('Inserted new Storyboard panel and re-numbered sequence (synced to Shot List).');
  };

  const handleDuplicatePanel = (sceneId: string, shotId: string) => {
    if (!activeShotList || !canDuplicate) return;
    const updated = duplicateShotInScene(activeShotList, sceneId, shotId);
    applyShotListUpdate(updated);
    showToast('Duplicated storyboard panel and updated sequential shot numbers.');
  };

  const handleReorderPanel = (
    sceneId: string,
    shotId: string,
    direction: 'up' | 'down'
  ) => {
    if (!activeShotList || !canEdit) return;
    const scene = activeShotList.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    const fromIdx = scene.shots.findIndex((sh) => sh.id === shotId);
    if (fromIdx < 0) return;
    const toIdx = direction === 'up' ? fromIdx - 1 : fromIdx + 1;
    if (toIdx < 0 || toIdx >= scene.shots.length) return;
    const updated = reorderShotInScene(activeShotList, sceneId, fromIdx, toIdx);
    applyShotListUpdate(updated);
    showToast('Reordered storyboard panel (synced with Shot List).');
  };

  const handleDropOnShot = (targetSceneId: string, targetShotId: string) => {
    if (!draggedShot || !activeShotList || !canEdit) {
      setDraggedShot(null);
      return;
    }
    if (
      draggedShot.sceneId !== targetSceneId ||
      draggedShot.shotId === targetShotId
    ) {
      setDraggedShot(null);
      return;
    }
    const scene = activeShotList.scenes.find((s) => s.id === targetSceneId);
    if (!scene) {
      setDraggedShot(null);
      return;
    }
    const fromIdx = scene.shots.findIndex((sh) => sh.id === draggedShot.shotId);
    const toIdx = scene.shots.findIndex((sh) => sh.id === targetShotId);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) {
      setDraggedShot(null);
      return;
    }

    const currentList = reorderShotInScene(
      activeShotList,
      targetSceneId,
      fromIdx,
      toIdx
    );
    applyShotListUpdate(currentList);
    setDraggedShot(null);
    showToast('Reordered panel position and updated sequential shot numbers.');
  };

  const handleDeletePanel = (sceneId: string, shot: ShotItem) => {
    if (!activeShotList || !canEdit) return;
    const updated = deleteShotFromScene(activeShotList, sceneId, shot.id);
    applyShotListUpdate(updated);
    showToast(`Removed Panel ${shot.shotIdentifier} and re-sequenced scene.`);
  };

  // Trigger quick file upload
  const handleTriggerQuickUpload = (
    sceneId: string,
    shotId: string,
    shotIdentifier: string
  ) => {
    if (!canEdit) return;
    setQuickUploadTarget({ sceneId, shotId, shotIdentifier });
    setTimeout(() => {
      quickFileInputRef.current?.click();
    }, 10);
  };

  const handleQuickFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !quickUploadTarget || !activeShotList) return;
    try {
      const dataUrl = await compressStoryboardFrameFile(file);
      const check = validateStoryboardImageDataUrl(dataUrl);
      if (!check.valid) {
        showToast(check.error || 'Invalid image file.');
        return;
      }
      handleUpdateShotFields(
        quickUploadTarget.sceneId,
        quickUploadTarget.shotId,
        {
          storyboardImageUrl: dataUrl,
          storyboardUpdatedAt: Date.now(),
        },
        `Uploaded frame for Shot ${quickUploadTarget.shotIdentifier} (synced to Shot List).`
      );
    } catch {
      showToast('Could not process image file.');
    } finally {
      setQuickUploadTarget(null);
    }
  };

  // Open Sketch & Blocking Studio Modal
  const openStudioModal = (
    sceneId: string,
    sceneNumber: string,
    shot: ShotItem,
    tab: 'blocking' | 'sketch' | 'upload' = 'blocking'
  ) => {
    setStudioModal({
      sceneId,
      sceneNumber,
      shot,
      previewDataUrl: shot.storyboardImageUrl || '',
      caption: shot.storyboardCaption || '',
      aspectRatio: shot.storyboardAspectRatio || globalAspectRatio,
      approvalStatus: shot.storyboardApprovalStatus || 'Draft',
      reviewNote: shot.storyboardReviewNote || '',
      activeTab: tab,
      penColor: '#0052CC',
      penWidth: 3,
    });
  };

  // Initialize freehand sketch canvas when in sketch tab
  useEffect(() => {
    if (!studioModal || studioModal.activeTab !== 'sketch') return;
    const canvas = sketchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawBaseGrid = () => {
      ctx.fillStyle = '#091E42';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(canvas.width / 3, 0);
      ctx.lineTo(canvas.width / 3, canvas.height);
      ctx.moveTo((canvas.width * 2) / 3, 0);
      ctx.lineTo((canvas.width * 2) / 3, canvas.height);
      ctx.moveTo(0, canvas.height / 3);
      ctx.lineTo(canvas.width, canvas.height / 3);
      ctx.moveTo(0, (canvas.height * 2) / 3);
      ctx.lineTo(canvas.width, (canvas.height * 2) / 3);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    if (studioModal.previewDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#091E42';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.onerror = drawBaseGrid;
      img.src = studioModal.previewDataUrl;
    } else {
      drawBaseGrid();
    }
  }, [studioModal?.activeTab, studioModal?.shot.id]);

  const handleSaveStudioModal = () => {
    if (!studioModal || !activeShotList) return;
    handleUpdateShotFields(
      studioModal.sceneId,
      studioModal.shot.id,
      {
        storyboardImageUrl: studioModal.previewDataUrl,
        storyboardCaption: studioModal.caption.trim(),
        storyboardAspectRatio: studioModal.aspectRatio,
        storyboardApprovalStatus: studioModal.approvalStatus,
        storyboardReviewNote: studioModal.reviewNote.trim(),
        storyboardUpdatedAt: studioModal.previewDataUrl ? Date.now() : undefined,
      },
      `Saved Storyboard Frame & Review for Shot ${studioModal.shot.shotIdentifier}.`
    );
    setStudioModal(null);
  };

  // Export Storyboard Presentation PDF
  const handleExportStoryboardPdf = (layout: '6-panel' | '2-panel' | 'deck') => {
    if (!activeShotList || !canExport) return;
    const payload = buildStoryboardPresentationPdfPayload({
      shotList: activeShotList,
      layout,
      aspectRatio: globalAspectRatio,
      onlyFramed: false,
    });
    const blob = new Blob([payload.content], { type: payload.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payload.fileName}.${payload.extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(
      `Exported ${
        layout === '6-panel'
          ? '6-Panel Storyboard Sheet'
          : layout === '2-panel'
          ? '2-Panel Director Presentation'
          : '1-Panel Widescreen Pitch Deck'
      } (${payload.panelCount} panels).`
    );
  };

  // Computed stats & filtered scenes
  const stats = useMemo(
    () => computeStoryboardStats(activeShotList),
    [activeShotList]
  );

  const filteredScenes = useMemo(() => {
    if (!activeShotList) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeShotList.scenes
      .filter((sc) => sceneFilter === 'all' || sc.sceneNumber === sceneFilter)
      .map((sc) => {
        const matchingShots = sc.shots.filter((sh) => {
          const hasFrame = Boolean(
            sh.storyboardImageUrl && sh.storyboardImageUrl.trim()
          );
          if (framingFilter === 'framed' && !hasFrame) return false;
          if (framingFilter === 'unframed' && hasFrame) return false;

          const status = sh.storyboardApprovalStatus || 'Draft';
          if (approvalFilter !== 'all' && status !== approvalFilter) return false;

          if (q) {
            const hay = [
              sh.shotIdentifier,
              sh.shotSize,
              sh.cameraAngle,
              sh.movementRig,
              sh.lens,
              sh.focus,
              sh.actionDescription,
              sh.storyboardCaption,
              sh.storyboardReviewNote,
              ...(sh.characters || []),
            ]
              .join(' ')
              .toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return {
          ...sc,
          shots: matchingShots,
        };
      })
      .filter((sc) => sc.shots.length > 0 || (sceneFilter !== 'all' && !q));
  }, [activeShotList, sceneFilter, approvalFilter, framingFilter, searchQuery]);

  const compactTitle = `${project.name} · Storyboards`;

  return (
    <div className="fs-anim-view flex-1 flex flex-col h-full min-h-0 bg-[var(--bg)] text-[var(--txt)] overflow-hidden">
      {/* Hidden Quick File Input */}
      <input
        ref={quickFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleQuickFileSelected}
      />

      {/* ── MOBILE COMPACT SINGLE-ROW HEADER (< 768px ONLY — Matches Write Pattern) ── */}
      <header
        data-testid="storyboard-mobile-header"
        className="md:hidden h-13 bg-[var(--bg-mid)] border-b border-[var(--border)] px-2.5 flex items-center justify-between gap-2 shrink-0 z-20"
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              if (activeScreenplayId && createdShotLists.length > 1) {
                setActiveScreenplayId(null);
              } else {
                onBack();
              }
            }}
            aria-label="Go Back"
            className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="text-[13px] font-extrabold text-[var(--txt)] truncate leading-tight">
              {compactTitle}
            </h1>
            <p className="text-[11px] font-medium text-[var(--txt-muted)] truncate leading-tight tabular-nums">
              {activeShotList
                ? `${stats.framedShots}/${stats.totalShots} Framed (${stats.framedPct}%) · ${activeShotList.scenes.length} Sc`
                : `${createdShotLists.length} Sequence${createdShotLists.length === 1 ? '' : 's'} · 2-Way Sync`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeShotList && (
            <button
              type="button"
              aria-label="Toggle storyboard search"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                mobileSearchOpen || searchQuery
                  ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                  : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {activeShotList && canEdit ? (
            <button
              type="button"
              onClick={handleAutoFrameEntireSequence}
              className="h-8 px-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto</span>
            </button>
          ) : !activeShotList && screenplays.length > 0 && canEdit ? (
            <button
              type="button"
              onClick={() => handleSyncFromScreenplay(screenplays[0])}
              className="h-8 px-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sync</span>
            </button>
          ) : null}

          <button
            type="button"
            data-testid="storyboard-mobile-more-btn"
            aria-label="More storyboard options and exports"
            onClick={() => setMobileMoreOpen(true)}
            className={`relative w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              hasActiveStoryboardFilters
                ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
            }`}
          >
            <MoreVertical className="w-4 h-4" />
            {hasActiveStoryboardFilters && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#0052CC] ring-2 ring-[var(--bg-mid)]" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Collapsible Search Strip (< 768px ONLY) */}
      {activeShotList && (mobileSearchOpen || Boolean(searchQuery)) && (
        <div
          data-testid="storyboard-mobile-search-strip"
          className="md:hidden bg-[var(--bg-mid)] border-b border-[var(--border)] px-3 py-2 flex items-center gap-2 shrink-0"
        >
          <div className="flex-1 flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#0052CC] rounded-lg px-2.5 py-1.5">
            <Search className="w-3.5 h-3.5 text-[var(--txt-muted)] shrink-0" />
            <input
              type="text"
              aria-label="Mobile search storyboard panels"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shot, lens, note..."
              className="bg-transparent border-none outline-none text-xs text-[var(--txt)] placeholder:text-[var(--txt-muted)] w-full"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear mobile storyboard search"
                onClick={() => setSearchQuery('')}
                className="text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {hasActiveStoryboardFilters && (
            <button
              type="button"
              onClick={handleClearStoryboardFilters}
              className="px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-[11px] font-bold shrink-0 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* ── DESKTOP TOP HEADER BAR (>= 768px ONLY — Untouched) ── */}
      <header className="hidden md:flex shrink-0 bg-[var(--surface)] border-b border-[var(--border)] px-5 py-2.5 flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onToggleMainNav}
            className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-[var(--txt)] transition-colors shrink-0 cursor-pointer"
            title={mainNavOpen ? 'Hide Left Navigation' : 'Show Left Navigation'}
            aria-label={mainNavOpen ? 'Hide Left Navigation' : 'Show Left Navigation'}
          >
            {mainNavOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeScreenplayId && createdShotLists.length > 1) {
                setActiveScreenplayId(null);
              } else {
                onBack();
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--txt)] transition-colors shrink-0 cursor-pointer"
            title="Go Back"
          >
            <ChevronLeft size={14} />
            <span>Back</span>
          </button>

          <div className="min-w-0 flex flex-col">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#0052CC]/10 text-[#0052CC] shrink-0">
                <Film size={13} />
              </span>
              <h1 className="text-base font-bold text-[var(--txt)] truncate">
                {compactTitle}
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] text-[10px] font-bold border border-[#ABF5D1] shrink-0">
                <RefreshCw size={10} /> Live 2-Way Shot List Sync
              </span>
            </div>
            <p className="text-[11px] text-[var(--txt-muted)] truncate">
              {activeShotList
                ? `Sequence: ${activeShotList.screenplayName} · ${stats.framedShots}/${stats.totalShots} Framed (${stats.framedPct}%) · ${stats.approvedShots} Approved/Locked`
                : `${project.name} · Visual Sequencing, Blocking & Department Review Studio`}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Sequence Switcher */}
          {createdShotLists.length > 0 && (
            <select
              aria-label="Select Storyboard Sequence"
              value={activeScreenplayId || ''}
              onChange={(e) => setActiveScreenplayId(e.target.value || null)}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--txt)] max-w-[220px] truncate"
            >
              <option value="">All Sequences ({createdShotLists.length})</option>
              {createdShotLists.map((sl) => (
                <option key={sl.screenplayId} value={sl.screenplayId}>
                  {sl.screenplayName} ({sl.scenes.reduce((a, s) => a + s.shots.length, 0)} shots)
                </option>
              ))}
            </select>
          )}

          {/* Jump to Shot Lists & Lookbooks buttons */}
          {onOpenSubModule && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onOpenSubModule('Shot Lists')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--txt)] transition-colors cursor-pointer"
                title="Open synced Shot Lists Table"
              >
                <Camera size={13} className="text-[#0052CC]" />
                <span>Shot Lists</span>
                <ExternalLink size={11} className="opacity-70" />
              </button>
              <button
                type="button"
                onClick={() => onOpenSubModule('Lookbooks')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--txt)] transition-colors cursor-pointer"
                title="Open Project Lookbooks & Color Bible"
              >
                <span>Lookbooks</span>
                <ExternalLink size={11} className="opacity-70" />
              </button>
            </div>
          )}

          {/* Auto-Frame Sequence Button */}
          {activeShotList && canEdit && (
            <button
              type="button"
              onClick={handleAutoFrameEntireSequence}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              title="Automatically generate camera blocking frames for all unframed shots"
            >
              <Sparkles size={13} />
              <span>Auto-Frame Sequence</span>
            </button>
          )}

          {/* Export Storyboard PDF Menu */}
          {activeShotList && canExport && (
            <div className="relative">
              <button
                type="button"
                data-testid="storyboard-export-pdf-btn"
                aria-expanded={exportMenuOpen}
                aria-haspopup="menu"
                onClick={() => setExportMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--txt)] transition-colors cursor-pointer"
                title="Export Storyboard Presentation PDF"
              >
                <Printer size={13} className="text-[#0052CC]" />
                <span>Export PDF</span>
              </button>

              {exportMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setExportMenuOpen(false)}
                  />
                  <div
                    role="menu"
                    data-testid="storyboard-export-pdf-menu"
                    className="absolute right-0 mt-1.5 w-60 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] shadow-xl py-1.5 z-40"
                  >
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                      Presentation PDF Layouts
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="storyboard-export-6panel"
                      onClick={() => {
                        setExportMenuOpen(false);
                        handleExportStoryboardPdf('6-panel');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-[var(--txt)] hover:bg-[var(--bg-subtle)] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>6-Panel Storyboard Sheet</span>
                      <span className="text-[10px] text-[var(--txt-muted)]">A4 Grid</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="storyboard-export-2panel"
                      onClick={() => {
                        setExportMenuOpen(false);
                        handleExportStoryboardPdf('2-panel');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-[var(--txt)] hover:bg-[var(--bg-subtle)] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>2-Panel Director Deck</span>
                      <span className="text-[10px] text-[var(--txt-muted)]">Notes</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="storyboard-export-deck"
                      onClick={() => {
                        setExportMenuOpen(false);
                        handleExportStoryboardPdf('deck');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-[var(--txt)] hover:bg-[var(--bg-subtle)] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>1-Panel Widescreen Pitch</span>
                      <span className="text-[10px] text-[var(--txt-muted)]">16:9</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

        </div>
      </header>

      {/* ── DIRECTORY VIEW (When no active sequence is selected) ── */}
      {!activeShotList && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DEEBFF] text-[#0747A6] text-[11px] font-bold uppercase tracking-wider">
                  Visualize · Storyboards Studio
                </span>
                <h2 className="text-lg font-bold text-[var(--txt)] mt-1">
                  Visual Storyboard Sequences ({createdShotLists.length})
                </h2>
                <p className="text-xs text-[var(--txt-muted)] mt-0.5">
                  Every Storyboard sequence stays in 100% live two-way sync with your project Shot Lists. Reordering panels, sketching frames, or updating lenses updates both workspaces immediately.
                </p>
              </div>
              {screenplays.length > 0 && canEdit && (
                <button
                  type="button"
                  onClick={() => handleSyncFromScreenplay(screenplays[0])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shrink-0"
                >
                  <Sparkles size={14} />
                  <span>Sync from Screenplay</span>
                </button>
              )}
            </div>

            {createdShotLists.length === 0 ? (
              <div className="bg-[var(--surface)] border border-dashed border-[var(--border)] rounded-xl p-8 text-center space-y-3">
                <Film size={32} className="mx-auto text-[#0052CC]" />
                <h3 className="text-base font-bold text-[var(--txt)]">
                  No Storyboard Sequences Yet
                </h3>
                <p className="text-xs text-[var(--txt-muted)] max-w-md mx-auto">
                  Generate a Shot List & Storyboard sequence directly from your project screenplay to start framing shots, sketching camera blocking, and reviewing with your DP.
                </p>
                {screenplays.length > 0 && canEdit && (
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    {screenplays.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => handleSyncFromScreenplay(sp)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold"
                      >
                        <Sparkles size={14} />
                        <span>Generate from &ldquo;{sp.name}&rdquo;</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {createdShotLists.map((sl) => {
                  const sStats = computeStoryboardStats(sl);
                  return (
                    <div
                      key={sl.screenplayId}
                      className="bg-[var(--surface)] border border-[var(--border)] hover:border-[#0052CC] rounded-xl p-4 flex flex-col justify-between gap-4 transition-all shadow-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0052CC]">
                              Synced Sequence · {sl.scenes.length} Scenes
                            </span>
                            <h3 className="text-base font-bold text-[var(--txt)]">
                              {sl.screenplayName}
                            </h3>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] text-[11px] font-bold">
                            {sStats.framedPct}% Framed
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-[var(--bg)] overflow-hidden border border-[var(--border)]">
                          <div
                            className="h-full bg-[#0052CC] transition-all"
                            style={{ width: `${sStats.framedPct}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                          <div className="p-2 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                            <div className="text-xs font-bold text-[var(--txt)]">
                              {sStats.framedShots}/{sStats.totalShots}
                            </div>
                            <div className="text-[10px] text-[var(--txt-muted)]">
                              Framed Panels
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                            <div className="text-xs font-bold text-[#006644]">
                              {sStats.directorLockedShots}
                            </div>
                            <div className="text-[10px] text-[var(--txt-muted)]">
                              Director Locked
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                            <div className="text-xs font-bold text-[#0747A6]">
                              {sStats.dpApprovedShots}
                            </div>
                            <div className="text-[10px] text-[var(--txt-muted)]">
                              DP Approved
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                        <span className="text-[11px] text-[var(--txt-muted)]">
                          Last edited by {sl.lastEditedBy || 'Master Admin'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveScreenplayId(sl.screenplayId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold"
                        >
                          <span>Open Storyboard Studio</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── ACTIVE STORYBOARD SEQUENCE WORKSPACE ── */}
      {activeShotList && (
        <>
          {/* Secondary Toolbar: Multi-View Switcher, Aspect Ratio Matte, Filters & Stats (Desktop Only — Mobile uses ⋮ Bottom Sheet) */}
          <div className="hidden md:block shrink-0 bg-[var(--surface)] border-b border-[var(--border)] px-5 py-2 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* View Mode Switcher */}
              <div className="flex items-center gap-1 bg-[var(--bg)] p-1 rounded-lg border border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setViewMode('sequence')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    viewMode === 'sequence'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-muted)] hover:text-[var(--txt)]'
                  }`}
                >
                  <Columns size={13} />
                  <span>Sequence Strip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid-2')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    viewMode === 'grid-2'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-muted)] hover:text-[var(--txt)]'
                  }`}
                >
                  <Rows size={13} />
                  <span>2-Col Widescreen</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid-3')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    viewMode === 'grid-3'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-muted)] hover:text-[var(--txt)]'
                  }`}
                >
                  <LayoutGrid size={13} />
                  <span>3-Col Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('review')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    viewMode === 'review'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-muted)] hover:text-[var(--txt)]'
                  }`}
                >
                  <ClipboardCheck size={13} />
                  <span>Dept Review ({stats.approvedPct}%)</span>
                </button>
              </div>

              {/* Aspect Ratio Guide & Filters */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Aspect Ratio Guide Selector */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-[11px] font-bold text-[var(--txt-muted)]">
                    Frame Guide:
                  </span>
                  <select
                    aria-label="Storyboard Aspect Ratio Guide"
                    value={globalAspectRatio}
                    onChange={(e) =>
                      setGlobalAspectRatio(e.target.value as StoryboardAspectRatio)
                    }
                    className="px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--txt)]"
                  >
                    {STORYBOARD_ASPECT_RATIO_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Scene Filter */}
                <select
                  aria-label="Filter Storyboards by Scene"
                  value={sceneFilter}
                  onChange={(e) => setSceneFilter(e.target.value)}
                  className="px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--txt)] max-w-[170px]"
                >
                  <option value="all">All Scenes ({activeShotList.scenes.length})</option>
                  {activeShotList.scenes.map((sc) => (
                    <option key={sc.id} value={sc.sceneNumber}>
                      Sc {sc.sceneNumber} · {sc.slugline}
                    </option>
                  ))}
                </select>

                {/* Approval Status Filter */}
                <select
                  aria-label="Filter Storyboards by Department Approval"
                  value={approvalFilter}
                  onChange={(e) => setApprovalFilter(e.target.value)}
                  className="px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--txt)]"
                >
                  <option value="all">All Approvals</option>
                  {STORYBOARD_APPROVAL_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                {/* Framing Status Filter */}
                <select
                  aria-label="Filter Storyboards by Framing Status"
                  value={framingFilter}
                  onChange={(e) =>
                    setFramingFilter(e.target.value as 'all' | 'framed' | 'unframed')
                  }
                  className="px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--txt)]"
                >
                  <option value="all">All Panels ({stats.totalShots})</option>
                  <option value="framed">Framed Only ({stats.framedShots})</option>
                  <option value="unframed">Needs Frame ({stats.unframedShots})</option>
                </select>

                {/* Search Input */}
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-muted)]"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search shot, lens, note..."
                    className="pl-7 pr-6 py-1 rounded-md border border-[var(--border)] bg-[var(--bg-input)] text-xs text-[var(--txt)] placeholder:text-[var(--txt-muted)] w-40 sm:w-48"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--txt-muted)] hover:text-[var(--txt)]"
                      aria-label="Clear search"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                {/* Clear Filters Button (shown whenever any filter or search is active) */}
                {hasActiveStoryboardFilters && (
                  <button
                    type="button"
                    onClick={handleClearStoryboardFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
                  >
                    <X size={12} />
                    <span>Clear Filters</span>
                  </button>
                )}
              </div>
            </div>

            {/* Mobile Quick Switch Row */}
            {onOpenSubModule && (
              <div className="flex lg:hidden items-center justify-end gap-2 pt-1 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => onOpenSubModule('Shot Lists')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#DEEBFF] text-[#0747A6] text-[11px] font-bold"
                >
                  <Camera size={11} /> Shot Lists
                </button>
              </div>
            )}
          </div>

          {/* ── MAIN SCROLLABLE STORYBOARD CANVAS ── */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-6">
            {filteredScenes.length === 0 ? (
              <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-8 text-center space-y-2">
                <p className="text-sm font-bold text-[var(--txt)]">
                  No storyboard panels match your current filter criteria.
                </p>
                <button
                  type="button"
                  onClick={handleClearStoryboardFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold cursor-pointer"
                >
                  <X size={13} />
                  <span>Clear Filters</span>
                </button>
              </div>
            ) : (
              filteredScenes.map((scene) => {
                const sceneFramedCount = scene.shots.filter((sh) =>
                  Boolean(sh.storyboardImageUrl && sh.storyboardImageUrl.trim())
                ).length;
                const sceneLockedCount = scene.shots.filter(
                  (sh) =>
                    sh.storyboardApprovalStatus === 'Director Locked' ||
                    sh.storyboardApprovalStatus === 'DP Approved'
                ).length;

                return (
                  <section
                    key={scene.id}
                    className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden shadow-xs"
                  >
                    {/* Scene Strip Header */}
                    <div className="bg-[#091E42] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2.5 py-0.5 rounded bg-[#0052CC] text-white text-xs font-extrabold tracking-wide shrink-0">
                          SCENE {scene.sceneNumber}
                        </span>
                        <h2 className="text-xs sm:text-sm font-bold truncate">
                          {scene.slugline}
                        </h2>
                        <span className="hidden md:inline-block text-[11px] text-[#B3D4FF] truncate">
                          · {scene.shootingLocation || scene.scriptLocation || 'Studio Set'} ·{' '}
                          {scene.timeOfDay || 'Day'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-semibold text-[#DEEBFF]">
                          {sceneFramedCount}/{scene.shots.length} Framed
                        </span>
                        <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-[#006644]/40 text-[11px] font-semibold text-[#ABF5D1]">
                          {sceneLockedCount} Approved
                        </span>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              handleInsertPanel(
                                scene.id,
                                scene.shots[scene.shots.length - 1]
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold transition-colors"
                          >
                            <Plus size={12} />
                            <span>Insert Panel</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* View Mode 4: Department Review Board */}
                    {viewMode === 'review' ? (
                      <div className="divide-y divide-[var(--border)]">
                        {scene.shots.map((shot) => {
                          const hasFrame = Boolean(
                            shot.storyboardImageUrl && shot.storyboardImageUrl.trim()
                          );
                          const badge = getApprovalBadgeStyle(
                            shot.storyboardApprovalStatus
                          );
                          return (
                            <div
                              key={shot.id}
                              className="p-3 sm:p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 hover:bg-[var(--surface-hover)] transition-colors"
                            >
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                {/* Thumbnail */}
                                <div
                                  onClick={() =>
                                    openStudioModal(
                                      scene.id,
                                      scene.sceneNumber,
                                      shot,
                                      'blocking'
                                    )
                                  }
                                  className="w-36 sm:w-44 aspect-video rounded-lg bg-[#091E42] border border-[var(--border)] overflow-hidden shrink-0 cursor-pointer relative group"
                                >
                                  {hasFrame ? (
                                    <SmoothImage
                                      src={shot.storyboardImageUrl}
                                      alt={`Shot ${shot.shotIdentifier}`}
                                      className="w-full h-full object-cover fs-media-zoom"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center text-[#B3D4FF] text-[10px] p-2 text-center">
                                      <PenTool size={14} className="mb-1 opacity-80" />
                                      <span>Click to Frame</span>
                                    </div>
                                  )}
                                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#091E42]/90 text-white text-[10px] font-extrabold">
                                    {shot.shotIdentifier}
                                  </span>
                                </div>

                                {/* Shot & Technical Info */}
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-extrabold text-[var(--txt)]">
                                      Shot {shot.shotIdentifier}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
                                    >
                                      {badge.label}
                                    </span>
                                    <span className="text-[11px] font-semibold text-[#0052CC]">
                                      {shot.shotSize} · {shot.cameraAngle} · {shot.movementRig}
                                    </span>
                                    <span className="text-[11px] text-[var(--txt-muted)]">
                                      ({shot.lens} · {shot.focus})
                                    </span>
                                  </div>
                                  <p className="text-xs text-[var(--txt)] line-clamp-2">
                                    {renderFormattedActionSegment(shot.actionDescription)}
                                  </p>
                                  {shot.storyboardCaption && (
                                    <p className="text-[11px] font-semibold text-[#0747A6]">
                                      Framing Note: {shot.storyboardCaption}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Department Review Controls */}
                              <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                                <select
                                  aria-label={`Approval Status for Shot ${shot.shotIdentifier}`}
                                  disabled={!canReview}
                                  value={shot.storyboardApprovalStatus || 'Draft'}
                                  onChange={(e) =>
                                    handleUpdateShotFields(
                                      scene.id,
                                      shot.id,
                                      {
                                        storyboardApprovalStatus: e.target
                                          .value as StoryboardApprovalStatus,
                                      },
                                      `Updated Shot ${shot.shotIdentifier} approval to ${e.target.value}.`
                                    )
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--txt)]"
                                >
                                  {STORYBOARD_APPROVAL_OPTIONS.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>

                                <input
                                  type="text"
                                  disabled={!canReview}
                                  defaultValue={shot.storyboardReviewNote || ''}
                                  onBlur={(e) => {
                                    const val = e.target.value.trim();
                                    if (val !== (shot.storyboardReviewNote || '')) {
                                      handleUpdateShotFields(
                                        scene.id,
                                        shot.id,
                                        { storyboardReviewNote: val },
                                        `Saved department review note for Shot ${shot.shotIdentifier}.`
                                      );
                                    }
                                  }}
                                  placeholder="Add DP / Director revision note..."
                                  className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--txt)] sm:w-60"
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    openStudioModal(
                                      scene.id,
                                      scene.sceneNumber,
                                      shot,
                                      'blocking'
                                    )
                                  }
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-bold"
                                >
                                  <PenTool size={12} />
                                  <span>Studio</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* View Modes 1, 2, 3: Sequence Strip, 2-Col Widescreen, 3-Col Grid */
                      <div
                        className={
                          viewMode === 'sequence'
                            ? 'flex gap-4 overflow-x-auto p-4 pb-5 snap-x'
                            : viewMode === 'grid-3'
                            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4'
                            : 'grid grid-cols-1 lg:grid-cols-2 gap-5 p-4'
                        }
                      >
                        {scene.shots.map((shot, idx) => {
                          const hasFrame = Boolean(
                            shot.storyboardImageUrl && shot.storyboardImageUrl.trim()
                          );
                          const badge = getApprovalBadgeStyle(
                            shot.storyboardApprovalStatus
                          );
                          const effectiveRatio =
                            shot.storyboardAspectRatio || globalAspectRatio;
                          const aspectCss = getAspectRatioCssClass(effectiveRatio);

                          return (
                            <div
                              key={shot.id}
                              draggable={canEdit}
                              onDragStart={() =>
                                setDraggedShot({ sceneId: scene.id, shotId: shot.id })
                              }
                              onDragOver={(e) => {
                                if (canEdit) e.preventDefault();
                              }}
                              onDrop={() => handleDropOnShot(scene.id, shot.id)}
                              className={`fs-card-hover bg-[var(--bg)] border border-[var(--border)] hover:border-[#0052CC] rounded-xl overflow-hidden flex flex-col justify-between transition-all shadow-xs ${
                                viewMode === 'sequence'
                                  ? 'min-w-[300px] sm:min-w-[340px] max-w-[340px] snap-start shrink-0'
                                  : ''
                              }`}
                            >
                              {/* Top Panel Bar */}
                              <div>
                                <div className="px-3 py-2 bg-[var(--surface)] border-b border-[var(--border)] flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="px-2 py-0.5 rounded bg-[#091E42] text-white text-xs font-extrabold">
                                      {shot.shotIdentifier}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
                                    >
                                      {badge.label}
                                    </span>
                                    <span className="text-[10px] font-bold text-[var(--txt-muted)]">
                                      {effectiveRatio}
                                    </span>
                                  </div>

                                  {/* Panel Reorder & Insert Actions */}
                                  {(canEdit || canCreate || canDelete) && (
                                    <div className="flex items-center gap-1">
                                      {canEdit && (
                                        <>
                                          <button
                                            type="button"
                                            disabled={idx === 0}
                                            onClick={() =>
                                              handleReorderPanel(scene.id, shot.id, 'up')
                                            }
                                            className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--txt-muted)] disabled:opacity-30"
                                            title="Move Panel Earlier"
                                            aria-label={`Move Shot ${shot.shotIdentifier} Earlier`}
                                          >
                                            <ArrowLeft size={13} />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={idx === scene.shots.length - 1}
                                            onClick={() =>
                                              handleReorderPanel(scene.id, shot.id, 'down')
                                            }
                                            className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--txt-muted)] disabled:opacity-30"
                                            title="Move Panel Later"
                                            aria-label={`Move Shot ${shot.shotIdentifier} Later`}
                                          >
                                            <ArrowRight size={13} />
                                          </button>
                                        </>
                                      )}
                                      {canCreate && (
                                        <button
                                          type="button"
                                          onClick={() => handleInsertPanel(scene.id, shot)}
                                          className="p-1 rounded hover:bg-[#DEEBFF] text-[#0052CC]"
                                          title="Insert New Panel After This Shot"
                                          aria-label={`Insert Panel After Shot ${shot.shotIdentifier}`}
                                        >
                                          <Plus size={13} />
                                        </button>
                                      )}
                                      {canDuplicate && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleDuplicatePanel(scene.id, shot.id)
                                          }
                                          className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--txt-muted)]"
                                          title="Duplicate Panel"
                                          aria-label={`Duplicate Shot ${shot.shotIdentifier}`}
                                        >
                                          <Copy size={12} />
                                        </button>
                                      )}
                                      {canDelete && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeletePanel(scene.id, shot)}
                                          className="p-1 rounded hover:bg-[#FFEBE6] text-[#DE350B]"
                                          title="Delete Panel"
                                          aria-label={`Delete Shot ${shot.shotIdentifier}`}
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* Widescreen Visual Frame Canvas with Aspect Ratio Matte */}
                                <div className="bg-[#091E42] p-2 flex items-center justify-center relative group">
                                  <div
                                    className={`w-full ${aspectCss} max-h-[240px] rounded overflow-hidden bg-[#091E42] border border-white/20 relative flex items-center justify-center`}
                                  >
                                    {hasFrame ? (
                                      <SmoothImage
                                        src={shot.storyboardImageUrl}
                                        alt={`Storyboard Panel ${shot.shotIdentifier}`}
                                        className="w-full h-full object-cover fs-media-zoom"
                                      />
                                    ) : (
                                      <div className="text-center p-4 space-y-2">
                                        <div className="text-xs font-bold text-[#B3D4FF]">
                                          Shot {shot.shotIdentifier} · Unframed Panel
                                        </div>
                                        <p className="text-[11px] text-white/70 max-w-xs mx-auto">
                                          Generate a 1-click camera blocking diagram, sketch freehand, or upload a reference frame.
                                        </p>
                                      </div>
                                    )}

                                    {/* Quick Hover / Action Bar inside Frame */}
                                    <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1.5 bg-[#091E42]/90 backdrop-blur-xs px-2.5 py-1.5 rounded-lg border border-white/15">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openStudioModal(
                                            scene.id,
                                            scene.sceneNumber,
                                            shot,
                                            'blocking'
                                          )
                                        }
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold"
                                      >
                                        <PenTool size={11} />
                                        <span>Sketch &amp; Blocking Studio</span>
                                      </button>

                                      {canEdit && (
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleTriggerQuickUpload(
                                                scene.id,
                                                shot.id,
                                                shot.shotIdentifier
                                              )
                                            }
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold"
                                            title="Upload Reference Image"
                                          >
                                            <Upload size={11} />
                                            <span>Upload</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Live 2-Way Synced Camera Setup Selectors */}
                                <div className="p-3 space-y-2.5">
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                    <div>
                                      <label className="block text-[9px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                                        Shot Size
                                      </label>
                                      <select
                                        aria-label={`Shot Size for ${shot.shotIdentifier}`}
                                        disabled={!canEdit}
                                        value={shot.shotSize}
                                        onChange={(e) =>
                                          handleUpdateShotFields(scene.id, shot.id, {
                                            shotSize: e.target.value,
                                          })
                                        }
                                        className="w-full px-1.5 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--txt)] truncate"
                                      >
                                        {SHOT_SIZE_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-[9px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                                        Movement / Rig
                                      </label>
                                      <select
                                        aria-label={`Camera Movement for ${shot.shotIdentifier}`}
                                        disabled={!canEdit}
                                        value={shot.movementRig}
                                        onChange={(e) =>
                                          handleUpdateShotFields(scene.id, shot.id, {
                                            movementRig: e.target.value,
                                          })
                                        }
                                        className="w-full px-1.5 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--txt)] truncate"
                                      >
                                        {CAMERA_MOVEMENT_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="col-span-2 sm:col-span-1 grid grid-cols-2 gap-1.5">
                                      <div>
                                        <label className="block text-[9px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                                          Lens
                                        </label>
                                        <select
                                          aria-label={`Lens for ${shot.shotIdentifier}`}
                                          disabled={!canEdit}
                                          value={shot.lens}
                                          onChange={(e) =>
                                            handleUpdateShotFields(scene.id, shot.id, {
                                              lens: e.target.value,
                                            })
                                          }
                                          className="w-full px-1.5 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--txt)] truncate"
                                        >
                                          {SHOT_LENS_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                      </div>

                                      <div>
                                        <label className="block text-[9px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                                          Focus
                                        </label>
                                        <select
                                          aria-label={`Focus for ${shot.shotIdentifier}`}
                                          disabled={!canEdit}
                                          value={shot.focus || 'Unassigned'}
                                          onChange={(e) =>
                                            handleUpdateShotFields(scene.id, shot.id, {
                                              focus: e.target.value,
                                            })
                                          }
                                          className="w-full px-1.5 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--txt)] truncate"
                                        >
                                          {SHOT_FOCUS_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Action / Beat Description */}
                                  <div className="text-xs text-[var(--txt)] bg-[var(--surface)] p-2 rounded-lg border border-[var(--border)] line-clamp-2">
                                    {renderFormattedActionSegment(shot.actionDescription)}
                                  </div>

                                  {/* Framing Caption Input */}
                                  <input
                                    type="text"
                                    disabled={!canEdit}
                                    defaultValue={shot.storyboardCaption || ''}
                                    onBlur={(e) => {
                                      const val = e.target.value.trim();
                                      if (val !== (shot.storyboardCaption || '')) {
                                        handleUpdateShotFields(
                                          scene.id,
                                          shot.id,
                                          { storyboardCaption: val },
                                          `Updated framing caption for Shot ${shot.shotIdentifier}.`
                                        );
                                      }
                                    }}
                                    placeholder="Framing / blocking caption (e.g., Push in on Arjun's eyes)..."
                                    className="w-full px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-[11px] text-[var(--txt)]"
                                  />
                                </div>
                              </div>

                              {/* Bottom Department Review Footer */}
                              <div className="px-3 py-2 bg-[var(--surface)] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-bold text-[var(--txt-muted)]">
                                    Review:
                                  </span>
                                  <select
                                    aria-label={`Department Approval for ${shot.shotIdentifier}`}
                                    disabled={!canReview}
                                    value={shot.storyboardApprovalStatus || 'Draft'}
                                    onChange={(e) =>
                                      handleUpdateShotFields(
                                        scene.id,
                                        shot.id,
                                        {
                                          storyboardApprovalStatus: e.target
                                            .value as StoryboardApprovalStatus,
                                        },
                                        `Marked Shot ${shot.shotIdentifier} as ${e.target.value}.`
                                      )
                                    }
                                    className="px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--bg)] text-[11px] font-bold text-[var(--txt)]"
                                  >
                                    {STORYBOARD_APPROVAL_OPTIONS.map((st) => (
                                      <option key={st} value={st}>
                                        {st}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {shot.storyboardReviewNote ? (
                                  <span
                                    onClick={() =>
                                      openStudioModal(
                                        scene.id,
                                        scene.sceneNumber,
                                        shot,
                                        'blocking'
                                      )
                                    }
                                    className="text-[11px] font-semibold text-[#BF2600] truncate max-w-[180px] cursor-pointer"
                                    title={shot.storyboardReviewNote}
                                  >
                                    Note: {shot.storyboardReviewNote}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openStudioModal(
                                        scene.id,
                                        scene.sceneNumber,
                                        shot,
                                        'blocking'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0052CC] hover:underline"
                                  >
                                    <MessageSquare size={11} />
                                    <span>Add Review Note</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })
            )}
          </div>
        </>
      )}

      {/* ── SKETCH & BLOCKING STUDIO MODAL ── */}
      {studioModal && (
        <div
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="storyboard-studio-modal-title"
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] text-[var(--txt)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <MobileSheetHandle />
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 bg-[#091E42] text-white flex items-center justify-between gap-2 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#0052CC] text-xs font-extrabold">
                    SHOT {studioModal.shot.shotIdentifier}
                  </span>
                  <h3
                    id="storyboard-studio-modal-title"
                    className="text-sm sm:text-base font-bold text-white"
                  >
                    Storyboard Blocking, Sketch &amp; Review Studio
                  </h3>
                </div>
                <p className="text-[11px] text-[#B3D4FF] mt-0.5 truncate">
                  Scene {studioModal.sceneNumber} · {studioModal.shot.shotSize} ·{' '}
                  {studioModal.shot.movementRig} · {studioModal.shot.lens}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStudioModal(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                aria-label="Close Storyboard Studio Modal"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-[var(--bg-card)] text-[var(--txt)]">
              {/* Studio Mode Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-[var(--bg-subtle)] p-1 rounded-lg border border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() =>
                      setStudioModal((prev) =>
                        prev ? { ...prev, activeTab: 'blocking' } : null
                      )
                    }
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      studioModal.activeTab === 'blocking'
                        ? 'bg-[#0052CC] text-white'
                        : 'text-[var(--txt)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    1-Click Camera Blocking Presets
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStudioModal((prev) =>
                        prev ? { ...prev, activeTab: 'sketch' } : null
                      )
                    }
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      studioModal.activeTab === 'sketch'
                        ? 'bg-[#0052CC] text-white'
                        : 'text-[var(--txt)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    Freehand Sketch Pad
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStudioModal((prev) =>
                        prev ? { ...prev, activeTab: 'upload' } : null
                      )
                    }
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      studioModal.activeTab === 'upload'
                        ? 'bg-[#0052CC] text-white'
                        : 'text-[var(--txt)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    Upload Reference Frame
                  </button>
                </div>

                {/* Aspect Ratio Selector */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[var(--txt-muted)]">
                    Aspect Guide:
                  </span>
                  <select
                    aria-label="Panel Aspect Ratio"
                    value={studioModal.aspectRatio}
                    onChange={(e) =>
                      setStudioModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              aspectRatio: e.target.value as StoryboardAspectRatio,
                            }
                          : null
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt)]"
                  >
                    {STORYBOARD_ASPECT_RATIO_OPTIONS.map((opt) => (
                      <option
                        key={opt}
                        value={opt}
                        className="bg-[var(--bg-card)] text-[var(--txt)]"
                      >
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* TAB 1: 1-Click Camera Blocking & Movement Presets */}
              {studioModal.activeTab === 'blocking' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'wide', label: 'Wide / Establishing' },
                        { id: 'medium', label: 'Medium Single' },
                        { id: 'closeup', label: 'Close-Up (CU)' },
                        { id: 'ots', label: 'Over-the-Shoulder' },
                        { id: 'twoshot', label: 'Two-Shot Blocking' },
                        { id: 'dolly', label: 'Dolly Push-In Arrows' },
                        { id: 'pan', label: 'Pan / Lateral Track' },
                        { id: 'thirds', label: 'Rule of Thirds Grid' },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          const svgDataUrl = generateStoryboardBlockingSvgDataUrl({
                            preset: preset.id,
                            shotIdentifier: studioModal.shot.shotIdentifier,
                            shotSize: studioModal.shot.shotSize,
                            cameraAngle: studioModal.shot.cameraAngle,
                            movementRig: studioModal.shot.movementRig,
                            lens: studioModal.shot.lens,
                            focus: studioModal.shot.focus,
                            aspectRatio: studioModal.aspectRatio,
                          });
                          setStudioModal((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  previewDataUrl: svgDataUrl,
                                  caption:
                                    prev.caption ||
                                    `${preset.label} · ${studioModal.shot.lens}`,
                                }
                              : null
                          );
                        }}
                        className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[#0052CC] hover:bg-[#DEEBFF]/30 text-xs font-bold text-[var(--txt)] text-left transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Preview Canvas */}
                  <div className="bg-[#091E42] rounded-xl p-3 flex items-center justify-center">
                    {studioModal.previewDataUrl ? (
                      <img
                        src={studioModal.previewDataUrl}
                        alt="Storyboard Blocking Preview"
                        className="max-h-[260px] w-auto rounded border border-white/20"
                      />
                    ) : (
                      <div className="h-48 flex items-center justify-center text-xs text-[#B3D4FF]">
                        Select any camera blocking preset above to generate a widescreen frame.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: Freehand Sketch Pad */}
              {studioModal.activeTab === 'sketch' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--txt)]">
                        Pen Color:
                      </span>
                      {['#FFFFFF', '#4C9AFF', '#FFAB00', '#36B37E', '#FF5630'].map(
                        (hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              setStudioModal((prev) =>
                                prev ? { ...prev, penColor: hex } : null
                              )
                            }
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              studioModal.penColor === hex
                                ? 'border-[#0052CC] scale-110'
                                : 'border-slate-400'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Select Pen Color ${hex}`}
                          />
                        )
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const canvas = sketchCanvasRef.current;
                        if (!canvas) return;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) return;
                        ctx.fillStyle = '#091E42';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                        setStudioModal((prev) =>
                          prev
                            ? { ...prev, previewDataUrl: canvas.toDataURL('image/png') }
                            : null
                        );
                      }}
                      className="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--txt)] cursor-pointer"
                    >
                      Clear Canvas
                    </button>
                  </div>

                  <div className="bg-[#091E42] rounded-xl p-2 flex justify-center">
                    <canvas
                      ref={sketchCanvasRef}
                      width={640}
                      height={360}
                      onMouseDown={(e) => {
                        const canvas = sketchCanvasRef.current;
                        if (!canvas) return;
                        const rect = canvas.getBoundingClientRect();
                        isDrawingRef.current = true;
                        lastPointRef.current = {
                          x: ((e.clientX - rect.left) / rect.width) * canvas.width,
                          y: ((e.clientY - rect.top) / rect.height) * canvas.height,
                        };
                      }}
                      onMouseMove={(e) => {
                        if (!isDrawingRef.current || !lastPointRef.current) return;
                        const canvas = sketchCanvasRef.current;
                        if (!canvas) return;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) return;
                        const rect = canvas.getBoundingClientRect();
                        const pt = {
                          x: ((e.clientX - rect.left) / rect.width) * canvas.width,
                          y: ((e.clientY - rect.top) / rect.height) * canvas.height,
                        };
                        ctx.strokeStyle = studioModal.penColor;
                        ctx.lineWidth = studioModal.penWidth;
                        ctx.lineCap = 'round';
                        ctx.beginPath();
                        ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
                        ctx.lineTo(pt.x, pt.y);
                        ctx.stroke();
                        lastPointRef.current = pt;
                      }}
                      onMouseUp={() => {
                        if (!isDrawingRef.current) return;
                        isDrawingRef.current = false;
                        const canvas = sketchCanvasRef.current;
                        if (canvas) {
                          const dataUrl = canvas.toDataURL('image/png');
                          setStudioModal((prev) =>
                            prev ? { ...prev, previewDataUrl: dataUrl } : null
                          );
                        }
                      }}
                      className="w-full max-w-[640px] aspect-video rounded border border-white/25 cursor-crosshair bg-[#091E42]"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: Upload Reference Frame */}
              {studioModal.activeTab === 'upload' && (
                <div className="space-y-3">
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-[var(--border)] hover:border-[#0052CC] rounded-xl p-6 cursor-pointer bg-[var(--bg-subtle)]">
                    <Upload size={24} className="text-[#0052CC] mb-2" />
                    <span className="text-xs font-bold text-[var(--txt)]">
                      Click to Upload Reference Photo or Concept Frame
                    </span>
                    <span className="text-[11px] text-[var(--txt-muted)] mt-0.5">
                      Supports PNG, JPG, WebP, or SVG (auto-compressed for cloud sync)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const compressed = await compressStoryboardFrameFile(file);
                        setStudioModal((prev) =>
                          prev ? { ...prev, previewDataUrl: compressed } : null
                        );
                      }}
                    />
                  </label>
                  {studioModal.previewDataUrl && (
                    <div className="bg-[#091E42] rounded-xl p-3 flex justify-center">
                      <img
                        src={studioModal.previewDataUrl}
                        alt="Uploaded Reference"
                        className="max-h-[220px] rounded"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Caption & Department Review Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    Framing / Camera Blocking Caption
                  </label>
                  <input
                    type="text"
                    value={studioModal.caption}
                    onChange={(e) =>
                      setStudioModal((prev) =>
                        prev ? { ...prev, caption: e.target.value } : null
                      )
                    }
                    placeholder="e.g., Low angle push-in as lights flicker..."
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-medium text-[var(--txt)] placeholder:text-[var(--txt-muted)] focus:outline-none focus:border-[#0052CC]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    Department Approval Status
                  </label>
                  <select
                    aria-label="Modal Department Approval Status"
                    value={studioModal.approvalStatus}
                    onChange={(e) =>
                      setStudioModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              approvalStatus: e.target
                                .value as StoryboardApprovalStatus,
                            }
                          : null
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                  >
                    {STORYBOARD_APPROVAL_OPTIONS.map((st) => (
                      <option
                        key={st}
                        value={st}
                        className="bg-[var(--bg-card)] text-[var(--txt)]"
                      >
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    Director / DP Review &amp; Revision Note
                  </label>
                  <input
                    type="text"
                    value={studioModal.reviewNote}
                    onChange={(e) =>
                      setStudioModal((prev) =>
                        prev ? { ...prev, reviewNote: e.target.value } : null
                      )
                    }
                    placeholder="e.g., Approved by DP — bring 50mm anamorphic + haze machine for this setup"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-medium text-[var(--txt)] placeholder:text-[var(--txt-muted)] focus:outline-none focus:border-[#0052CC]"
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3 bg-[var(--bg-subtle)] border-t border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
              {studioModal.previewDataUrl ? (
                <button
                  type="button"
                  onClick={() =>
                    setStudioModal((prev) =>
                      prev ? { ...prev, previewDataUrl: '' } : null
                    )
                  }
                  className="text-xs font-bold text-[#DE350B] hover:underline cursor-pointer"
                >
                  Remove Frame
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStudioModal(null)}
                  className="px-3.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveStudioModal}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                >
                  <Check size={14} />
                  <span>Save Panel &amp; Sync Shot List</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE ⋮ SLIDE-UP BOTTOM SHEET (< 768px ONLY — Matches Write Pattern) ── */}
      <MobileBottomDrawer
        open={mobileMoreOpen}
        onClose={() => setMobileMoreOpen(false)}
        testId="storyboard-mobile-more-sheet"
        ariaLabel="Storyboards Tools & Export"
        usePortal={false}
      >
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="font-display text-sm font-extrabold text-[var(--txt)] truncate">
                  Storyboards Tools &amp; Export
                </h3>
                <p className="text-[11px] text-[var(--txt-muted)] truncate">
                  {activeShotList
                    ? `${activeShotList.screenplayName} · ${stats.framedShots}/${stats.totalShots} Framed`
                    : `${createdShotLists.length} Sequences · ${project.name}`}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close storyboard options"
                onClick={() => setMobileMoreOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto">
              {/* Sequence Switcher */}
              {createdShotLists.length > 0 && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1">
                    Storyboard Sequence
                  </label>
                  <select
                    aria-label="Mobile select storyboard sequence"
                    value={activeScreenplayId || ''}
                    onChange={(e) => setActiveScreenplayId(e.target.value || null)}
                    className="w-full text-xs font-bold bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-[var(--txt)]"
                  >
                    <option value="">All Sequences ({createdShotLists.length})</option>
                    {createdShotLists.map((sl) => (
                      <option key={sl.screenplayId} value={sl.screenplayId}>
                        {sl.screenplayName} ({sl.scenes.reduce((a, s) => a + s.shots.length, 0)} shots)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeShotList && (
                <>
                  {/* View Mode Switcher */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1.5">
                      Layout View Mode
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => setViewMode('sequence')}
                        className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          viewMode === 'sequence'
                            ? 'bg-[#0052CC] text-white'
                            : 'text-[var(--txt-2)]'
                        }`}
                      >
                        <Columns className="w-3.5 h-3.5" />
                        <span>Sequence Strip</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('grid-2')}
                        className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          viewMode === 'grid-2'
                            ? 'bg-[#0052CC] text-white'
                            : 'text-[var(--txt-2)]'
                        }`}
                      >
                        <Rows className="w-3.5 h-3.5" />
                        <span>2-Col Widescreen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('grid-3')}
                        className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          viewMode === 'grid-3'
                            ? 'bg-[#0052CC] text-white'
                            : 'text-[var(--txt-2)]'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>3-Col Grid</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('review')}
                        className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          viewMode === 'review'
                            ? 'bg-[#0052CC] text-white'
                            : 'text-[var(--txt-2)]'
                        }`}
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>Dept Review ({stats.approvedPct}%)</span>
                      </button>
                    </div>
                  </div>

                  {/* Frame Guide & Filters */}
                  <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                        Frame Guide &amp; Filters
                      </label>
                      {hasActiveStoryboardFilters && (
                        <button
                          type="button"
                          onClick={handleClearStoryboardFilters}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-[11px] font-bold cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Clear Filters</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Aspect Ratio
                        </label>
                        <select
                          aria-label="Mobile storyboard aspect ratio"
                          value={globalAspectRatio}
                          onChange={(e) =>
                            setGlobalAspectRatio(e.target.value as StoryboardAspectRatio)
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          {STORYBOARD_ASPECT_RATIO_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Scene
                        </label>
                        <select
                          aria-label="Mobile filter storyboard by scene"
                          value={sceneFilter}
                          onChange={(e) => setSceneFilter(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="all">All Scenes ({activeShotList.scenes.length})</option>
                          {activeShotList.scenes.map((sc) => (
                            <option key={sc.id} value={sc.sceneNumber}>
                              Sc {sc.sceneNumber} · {sc.slugline}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Department Approval
                        </label>
                        <select
                          aria-label="Mobile filter storyboard by approval"
                          value={approvalFilter}
                          onChange={(e) => setApprovalFilter(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="all">All Approvals</option>
                          {STORYBOARD_APPROVAL_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Framing Status
                        </label>
                        <select
                          aria-label="Mobile filter storyboard by framing status"
                          value={framingFilter}
                          onChange={(e) =>
                            setFramingFilter(
                              e.target.value as 'all' | 'framed' | 'unframed'
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="all">All Panels ({stats.totalShots})</option>
                          <option value="framed">Framed Only ({stats.framedShots})</option>
                          <option value="unframed">Needs Frame ({stats.unframedShots})</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* One-Tap Exports */}
                  {canExport && (
                    <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                        Export Presentation PDF
                      </label>
                      <div className="grid grid-cols-1 gap-1.5">
                        <button
                          type="button"
                          data-testid="storyboard-mobile-export-6panel"
                          onClick={() => {
                            setMobileMoreOpen(false);
                            handleExportStoryboardPdf('6-panel');
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Printer className="w-3.5 h-3.5 text-[#0052CC]" />
                            <span>6-Panel Storyboard Sheet</span>
                          </span>
                          <span className="text-[10px] text-[var(--txt-muted)]">PDF</span>
                        </button>
                        <button
                          type="button"
                          data-testid="storyboard-mobile-export-2panel"
                          onClick={() => {
                            setMobileMoreOpen(false);
                            handleExportStoryboardPdf('2-panel');
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Printer className="w-3.5 h-3.5 text-[#0052CC]" />
                            <span>2-Panel Director Presentation</span>
                          </span>
                          <span className="text-[10px] text-[var(--txt-muted)]">PDF</span>
                        </button>
                        <button
                          type="button"
                          data-testid="storyboard-mobile-export-deck"
                          onClick={() => {
                            setMobileMoreOpen(false);
                            handleExportStoryboardPdf('deck');
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Printer className="w-3.5 h-3.5 text-[#0052CC]" />
                            <span>1-Panel Widescreen Pitch Deck</span>
                          </span>
                          <span className="text-[10px] text-[var(--txt-muted)]">PDF</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Quick Switch across Visualize */}
              {onOpenSubModule && (
                <div className="pt-2 border-t border-[var(--border)]">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1.5">
                    Visualize Workspaces
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        onOpenSubModule('Shot Lists');
                      }}
                      className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#0052CC]" />
                      <span>Shot Lists</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        onOpenSubModule('Lookbooks');
                      }}
                      className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#403294]" />
                      <span>Lookbooks</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
      </MobileBottomDrawer>
    </div>
  );
};
