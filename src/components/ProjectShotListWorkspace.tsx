import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Camera,
  Sparkles,
  Plus,
  Copy,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Filter,
  SlidersHorizontal,
  Download,
  FileText,
  FileSpreadsheet,
  Printer,
  Search,
  X,
  Check,
  ChevronLeft,
  PanelLeftClose,
  PanelLeftOpen,
  MapPin,
  Calendar,
  Users,
  Film,
  RotateCcw,
  GripVertical,
  CornerDownRight,
  AlertTriangle,
  Eye,
  Clock,
  Image as ImageIcon,
  LayoutGrid,
  Table as TableIcon,
  Upload,
  PenTool,
  MoreVertical,
  Palette,
} from 'lucide-react';
import { MobileBottomDrawer } from './MobileBottomDrawer';
import { MobileSheetHandle, ModalPortal } from './MotionPrimitives';
import {
  SHOT_UNASSIGNED,
  SHOT_SIZE_OPTIONS,
  CAMERA_ANGLE_OPTIONS,
  CAMERA_MOVEMENT_OPTIONS,
  SHOT_LENS_OPTIONS,
  SHOT_FPS_OPTIONS,
  SHOT_FOCUS_OPTIONS,
  SHOT_CAMERA_UNIT_OPTIONS,
  SHOT_STATUS_OPTIONS,
  SHOT_TIME_OF_DAY_OPTIONS,
  SHOT_OPTIONAL_COLUMN_DEFS,
  DEFAULT_SHOT_COLUMN_VISIBILITY,
  formatShotIdentifier,
  sanitizeShotIdentifier,
  sanitizeProjectShotList,
  formatShotSizeAndAngleDisplay,
  formatMovementAndRigDisplay,
  formatLensAndFpsDisplay,
  formatShotFocusDisplay,
  generateAutomaticShotListFromScreenplay,
  addOrInsertManualShot,
  updateShotInShotList,
  duplicateShotInScene,
  reorderShotInScene,
  deleteShotFromScene,
  updateSceneHeaderInfo,
  hasActiveShotFilters,
  filterProjectShotList,
  buildShotListExportPayload,
  countStoryboardFramedShots,
  validateStoryboardImageDataUrl,
  generateStoryboardCompositionPresetSvgDataUrl,
  canUserPerformAction,
  computeMobileWorkspaceHeaderMeta,
  type Project,
  type ScreenplayDoc,
  type ModuleRecord,
  type TeamPermissionLevel,
  type ProjectShotList,
  type ShotSceneGroup,
  type ShotItem,
  type ShotStatusType,
  type ShotColumnVisibility,
  type ShotFilterCriteria,
  type ShotListViewMode,
  type ShotExportScope,
  type ShotExportFormat,
} from '../utils/studioLogic';

interface ProjectShotListWorkspaceProps {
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

const COLUMN_VISIBILITY_STORAGE_KEY = 'film_studio_shotlist_columns_v1';
const SHOT_LISTS_STORAGE_PREFIX = 'film_studio_shotlists_project_v1_';
const SHOT_VIEW_MODE_STORAGE_KEY = 'film_studio_shotlist_viewmode_v1';

async function compressStoryboardImageFile(file: File): Promise<string> {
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
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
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

export const ProjectShotListWorkspace: React.FC<ProjectShotListWorkspaceProps> = ({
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

  // Load persisted shot lists for this project (keyed by screenplayId)
  // If none saved yet and project has a screenplay, auto-seed the primary screenplay's shot list so created shot list is immediately visible
  const storageKey = `${SHOT_LISTS_STORAGE_PREFIX}${project.id}`;
  const [shotListsByScreenplay, setShotListsByScreenplay] = useState<
    Record<string, ProjectShotList>
  >(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          const sanitized: Record<string, ProjectShotList> = {};
          for (const [key, val] of Object.entries(parsed)) {
            sanitized[key] = sanitizeProjectShotList(val as ProjectShotList);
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

  // Active screenplay ID for current shot list detail view
  // null = Directory View (shows only created shot lists list, like list of screenplays / projects)
  // string = Detail / Final Landing Page View for that shot list
  const [activeScreenplayId, setActiveScreenplayId] = useState<string | null>(null);

  // Persist shotListsByScreenplay to localStorage (always with sanitized numbering, zero letters)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(shotListsByScreenplay));
    } catch {
      // ignore quota errors
    }
  }, [storageKey, shotListsByScreenplay]);

  // Aggressive migration pass on mount: cleanse any legacy stored shot lists across localStorage containing alphabet letters
  useEffect(() => {
    try {
      let needsStateUpdate = false;
      const sanitizedMap: Record<string, ProjectShotList> = {};

      for (const [key, sl] of Object.entries(shotListsByScreenplay)) {
        let hasDirtyIdentifier = false;
        for (const sc of sl.scenes || []) {
          for (const sh of sc.shots || []) {
            if (/\([A-Za-z0-9]+\)/.test(sh.shotIdentifier || '') || /[A-Za-z]/.test(sh.shotIdentifier || '') || sh.shotLetter) {
              hasDirtyIdentifier = true;
              break;
            }
          }
          if (hasDirtyIdentifier) break;
        }

        if (hasDirtyIdentifier) {
          needsStateUpdate = true;
          sanitizedMap[key] = sanitizeProjectShotList(sl);
        } else {
          sanitizedMap[key] = sl;
        }
      }

      if (needsStateUpdate) {
        setShotListsByScreenplay(sanitizedMap);
        localStorage.setItem(storageKey, JSON.stringify(sanitizedMap));
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  // Column visibility state (persisted in localStorage)
  const [columnVisibility, setColumnVisibility] = useState<ShotColumnVisibility>(() => {
    try {
      const saved = localStorage.getItem(COLUMN_VISIBILITY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_SHOT_COLUMN_VISIBILITY,
          ...parsed,
        };
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_SHOT_COLUMN_VISIBILITY };
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        COLUMN_VISIBILITY_STORAGE_KEY,
        JSON.stringify(columnVisibility)
      );
    } catch {
      // ignore
    }
  }, [columnVisibility]);

  const createdShotLists = useMemo(
    () =>
      Object.values(shotListsByScreenplay).sort(
        (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
      ),
    [shotListsByScreenplay]
  );

  const activeShotList: ProjectShotList | null = useMemo(() => {
    if (!activeScreenplayId) return null;
    return shotListsByScreenplay[activeScreenplayId] || null;
  }, [activeScreenplayId, shotListsByScreenplay]);

  // Modals state
  const [autoModalOpen, setAutoModalOpen] = useState(false);
  const [selectedScreenplayIdForGen, setSelectedScreenplayIdForGen] = useState<string>(
    () => activeScreenplayId || (screenplays[0] ? String(screenplays[0].id) : '')
  );
  const [preserveManualOnRegen, setPreserveManualOnRegen] = useState(true);

  const [columnsPopoverOpen, setColumnsPopoverOpen] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(true);

  // Confirm Delete Popup state (supports deleting either a Created Shot List card OR an individual Shot in a scene)
  const [deleteConfirmState, setDeleteConfirmState] = useState<
    | {
        kind: 'shot-list';
        screenplayId: string;
        screenplayName: string;
        sceneCount: number;
        shotCount: number;
      }
    | {
        kind: 'shot-item';
        sceneId: string;
        sceneNumber: string;
        shotId: string;
        shotIdentifier: string;
        actionPreview: string;
      }
    | null
  >(null);

  // Filters state (Section 9)
  const [filters, setFilters] = useState<ShotFilterCriteria>({
    searchQuery: '',
    sceneNumbers: [],
    character: '',
    timeOfDay: '',
    shootingLocation: '',
    shotSize: '',
    cameraMovement: '',
    lens: '',
    focus: '',
    cameraUnit: '',
    shootDate: '',
    status: '',
  });

  // Add / Edit Shot Modal state (Section 6)
  const [shotModalState, setShotModalState] = useState<{
    open: boolean;
    mode: 'add' | 'edit';
    sceneId: string;
    insertAfterShotId?: string;
    editingShotId?: string;
    shotSize: string;
    cameraAngle: string;
    movementRig: string;
    lens: string;
    customLens: string;
    fps: string;
    customFps: string;
    focus: string;
    characters: string[];
    customCharacterInput: string;
    actionDescription: string;
    originalScreenplayText: string;
    sourceType: 'action' | 'dialogue' | 'manual';
    cameraUnit: string;
    estSetupTime: string;
    takeNumbers: string;
    equipment: string;
    remarks: string;
    duration: string;
    takePriority: string;
    status: ShotStatusType;
    storyboardImageUrl: string;
    storyboardCaption: string;
  } | null>(null);

  // View Mode: 'table' vs 'storyboard'
  const [viewMode, setViewMode] = useState<ShotListViewMode>(() => {
    try {
      const saved = localStorage.getItem(SHOT_VIEW_MODE_STORAGE_KEY);
      if (saved === 'storyboard' || saved === 'table') return saved;
    } catch {
      // ignore
    }
    return 'table';
  });

  useEffect(() => {
    try {
      localStorage.setItem(SHOT_VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  // Storyboard Frame Studio Modal state (for uploading photo, pasting, 1-click blocking preset, or drawing freehand sketch)
  const [storyboardStudioState, setStoryboardStudioState] = useState<{
    sceneId: string;
    sceneNumber: string;
    shot: ShotItem;
    previewDataUrl: string;
    caption: string;
    activeTab: 'upload' | 'sketch';
    penColor: string;
    penWidth: number;
  } | null>(null);

  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);
  const [quickUploadTarget, setQuickUploadTarget] = useState<{
    sceneId: string;
    shotId: string;
    shotIdentifier: string;
  } | null>(null);

  // Inline character addition per scene header
  const [addingSceneCharSceneId, setAddingSceneCharSceneId] = useState<string | null>(
    null
  );
  const [newSceneCharName, setNewSceneCharName] = useState('');

  // Drag-and-drop reorder state within a scene
  const [draggedShotInfo, setDraggedShotInfo] = useState<{
    sceneId: string;
    shotIndex: number;
  } | null>(null);

  // Export Modal state (Section 10)
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportScope, setExportScope] = useState<ShotExportScope>('complete');
  const [exportFormat, setExportFormat] = useState<ShotExportFormat>('xlsx');
  const [mobileShotListMoreOpen, setMobileShotListMoreOpen] = useState(false);

  // Keep selectedScreenplayIdForGen valid when screenplays list updates
  useEffect(() => {
    if (
      screenplays.length > 0 &&
      !screenplays.some((s) => String(s.id) === selectedScreenplayIdForGen)
    ) {
      setSelectedScreenplayIdForGen(String(screenplays[0].id));
    }
  }, [screenplays, selectedScreenplayIdForGen]);

  const updateActiveShotList = (updater: (prev: ProjectShotList) => ProjectShotList) => {
    if (!activeShotList) return;
    const updated = updater(activeShotList);
    setShotListsByScreenplay((prev) => ({
      ...prev,
      [updated.screenplayId]: {
        ...updated,
        lastEditedBy: currentActorLabel,
      },
    }));
  };

  // Sync a lightweight record entry into `moduleRecords` so Project Overview & Global counts reflect Shot Lists
  const syncShotListSummaryToModuleRecords = (shotList: ProjectShotList) => {
    const totalShots = shotList.scenes.reduce((acc, s) => acc + s.shots.length, 0);
    const completedShots = shotList.scenes.reduce(
      (acc, s) =>
        acc +
        s.shots.filter((sh) => sh.status === 'Shot' || sh.status === 'Completed').length,
      0
    );
    const recordId = `mod-shotlist-${project.id}-${shotList.screenplayId}`;
    const summaryStatus =
      totalShots > 0 && completedShots === totalShots
        ? 'done'
        : completedShots > 0
        ? 'inprogress'
        : 'todo';

    onUpdateRecords((prev) => {
      const exists = prev.some((r) => r.id === recordId);
      const entry: ModuleRecord = {
        id: recordId,
        projectId: project.id,
        category: 'Shot Lists',
        title: `Shot List — ${shotList.screenplayName} (${shotList.scenes.length} Scenes, ${totalShots} Shots)`,
        subtitle: `Auto-generated from screenplay "${shotList.screenplayName}"`,
        details: `${completedShots}/${totalShots} Shot • ${shotList.scenes.length} Scenes`,
        status: summaryStatus,
        updatedAt: new Date().toISOString().slice(0, 10),
        lastEditedBy: currentActorLabel,
      };
      if (exists) {
        return prev.map((r) => (r.id === recordId ? entry : r));
      }
      return [entry, ...prev];
    });
  };

  // Handle Step 2 & 3: Create Automatic Shot List from selected screenplay
  const handleCreateAutomaticShotList = () => {
    const targetSp =
      screenplays.find((s) => String(s.id) === selectedScreenplayIdForGen) ||
      screenplays[0];
    if (!targetSp) {
      showToast('Please select a screenplay first.');
      return;
    }

    const spKey = String(targetSp.id);
    const existingForSp = shotListsByScreenplay[spKey] || null;
    const generated = generateAutomaticShotListFromScreenplay({
      projectId: project.id,
      projectName: project.name,
      screenplay: targetSp,
      existingShotList: existingForSp,
      preserveManualEdits: Boolean(existingForSp && preserveManualOnRegen),
    });

    setShotListsByScreenplay((prev) => ({
      ...prev,
      [spKey]: {
        ...generated,
        lastEditedBy: currentActorLabel,
      },
    }));
    setActiveScreenplayId(spKey);
    syncShotListSummaryToModuleRecords(generated);
    setAutoModalOpen(false);

    const totalShots = generated.scenes.reduce((acc, s) => acc + s.shots.length, 0);
    onLogAuditEvent?.(
      'Generated Automatic Shot List',
      `Generated ${totalShots} shots across ${generated.scenes.length} scenes from screenplay "${targetSp.name}"`
    );
    showToast(
      `Generated ${totalShots} shots across ${generated.scenes.length} scenes from "${targetSp.name}"`
    );
  };

  // Handle Confirmed Deletion (either a whole Shot List card OR an individual Shot row)
  const handleConfirmDelete = () => {
    if (!deleteConfirmState) return;

    if (deleteConfirmState.kind === 'shot-list') {
      const targetSpId = deleteConfirmState.screenplayId;
      const targetName = deleteConfirmState.screenplayName;
      const recordId = `mod-shotlist-${project.id}-${targetSpId}`;

      setShotListsByScreenplay((prev) => {
        const next = { ...prev };
        delete next[targetSpId];
        const remainingKeys = Object.keys(next);
        if (activeScreenplayId === targetSpId) {
          setActiveScreenplayId(null);
        }
        return next;
      });

      onUpdateRecords((prev) => prev.filter((r) => r.id !== recordId));
      onLogAuditEvent?.(
        'Deleted Shot List',
        `Deleted Shot List for screenplay "${targetName}" in ${project.name}`
      );
      showToast(`Deleted Shot List for "${targetName}".`);
      setDeleteConfirmState(null);
      return;
    }

    if (deleteConfirmState.kind === 'shot-item' && activeShotList) {
      const updated = deleteShotFromScene(
        activeShotList,
        deleteConfirmState.sceneId,
        deleteConfirmState.shotId
      );
      setShotListsByScreenplay((prev) => ({
        ...prev,
        [updated.screenplayId]: {
          ...updated,
          lastEditedBy: currentActorLabel,
        },
      }));
      syncShotListSummaryToModuleRecords(updated);
      onLogAuditEvent?.(
        'Deleted Shot',
        `Deleted Shot ${deleteConfirmState.shotIdentifier} from Scene ${deleteConfirmState.sceneNumber}`
      );
      showToast(
        `Deleted Shot ${deleteConfirmState.shotIdentifier} and updated scene shot numbering.`
      );
      setDeleteConfirmState(null);
    }
  };

  // Filtered view computation
  const filteredResult = useMemo(() => {
    if (!activeShotList) {
      return {
        scenes: [] as ShotSceneGroup[],
        matchingSceneCount: 0,
        matchingShotCount: 0,
        totalSceneCount: 0,
        totalShotCount: 0,
      };
    }
    return filterProjectShotList(activeShotList, filters);
  }, [activeShotList, filters]);

  const filtersAreActive = useMemo(() => hasActiveShotFilters(filters), [filters]);

  // Distinct filter options extracted from activeShotList
  const availableFilterOptions = useMemo(() => {
    if (!activeShotList) {
      return {
        sceneNumbers: [] as { num: string; slug: string }[],
        characters: [] as string[],
        locations: [] as string[],
        shootDates: [] as string[],
      };
    }
    const sceneNumbers = activeShotList.scenes.map((s) => ({
      num: s.sceneNumber,
      slug: s.slugline,
    }));
    const charSet = new Set<string>(activeShotList.allCharacters || []);
    const locSet = new Set<string>();
    const dateSet = new Set<string>();

    activeShotList.scenes.forEach((sc) => {
      sc.charactersInScene.forEach((c) => {
        if (c) charSet.add(c);
      });
      if (sc.shootingLocation.trim()) locSet.add(sc.shootingLocation.trim());
      else if (sc.scriptLocation.trim()) locSet.add(sc.scriptLocation.trim());
      if (sc.shootDate.trim()) dateSet.add(sc.shootDate.trim());
      sc.shots.forEach((sh) => {
        sh.characters.forEach((c) => {
          if (c) charSet.add(c);
        });
      });
    });

    return {
      sceneNumbers,
      characters: Array.from(charSet).sort(),
      locations: Array.from(locSet).sort(),
      shootDates: Array.from(dateSet).sort(),
    };
  }, [activeShotList]);

  // Open Add Shot Modal for a scene (or Insert After a specific shot)
  const openAddShotModal = (sceneId: string, insertAfterShotId?: string) => {
    if (!canEdit || !activeShotList) return;
    setShotModalState({
      open: true,
      mode: 'add',
      sceneId,
      insertAfterShotId,
      shotSize: '',
      cameraAngle: '',
      movementRig: '',
      lens: '',
      customLens: '',
      fps: '',
      customFps: '',
      focus: '',
      characters: [],
      customCharacterInput: '',
      actionDescription: '',
      originalScreenplayText: '',
      sourceType: 'manual',
      cameraUnit: '',
      estSetupTime: '',
      takeNumbers: '',
      equipment: '',
      remarks: '',
      duration: '',
      takePriority: '',
      status: 'Pending',
      storyboardImageUrl: '',
      storyboardCaption: '',
    });
  };

  // Open Edit Shot Modal for an existing shot
  const openEditShotModal = (sceneId: string, shot: ShotItem) => {
    if (!canEdit || !activeShotList) return;
    setShotModalState({
      open: true,
      mode: 'edit',
      sceneId,
      editingShotId: shot.id,
      shotSize: shot.shotSize || '',
      cameraAngle: shot.cameraAngle || '',
      movementRig: shot.movementRig || '',
      lens: shot.lens || '',
      customLens: shot.customLens || '',
      fps: shot.fps || '',
      customFps: shot.customFps || '',
      focus: shot.focus || '',
      characters: [...(shot.characters || [])],
      customCharacterInput: '',
      actionDescription: shot.actionDescription || '',
      originalScreenplayText: shot.originalScreenplayText || '',
      sourceType: shot.sourceType,
      cameraUnit: shot.cameraUnit || '',
      estSetupTime: shot.estSetupTime || '',
      takeNumbers: shot.takeNumbers || '',
      equipment: shot.equipment || '',
      remarks: shot.remarks || '',
      duration: shot.duration || '',
      takePriority: shot.takePriority || '',
      status: shot.status || 'Pending',
      storyboardImageUrl: shot.storyboardImageUrl || '',
      storyboardCaption: shot.storyboardCaption || '',
    });
  };

  // Save Shot from Add/Edit Modal
  const handleSaveShotModal = () => {
    if (!shotModalState || !activeShotList) return;
    if (!shotModalState.actionDescription.trim()) {
      showToast('Please enter an Action & Visual Description for the shot.');
      return;
    }

    if (shotModalState.mode === 'add') {
      const updated = addOrInsertManualShot(
        activeShotList,
        shotModalState.sceneId,
        {
          shotSize: shotModalState.shotSize,
          cameraAngle: shotModalState.cameraAngle,
          movementRig: shotModalState.movementRig,
          lens: shotModalState.lens,
          customLens: shotModalState.customLens,
          fps: shotModalState.fps,
          customFps: shotModalState.customFps,
          focus: shotModalState.focus,
          characters: shotModalState.characters,
          actionDescription: shotModalState.actionDescription.trim(),
          originalScreenplayText: shotModalState.actionDescription.trim(),
          sourceType: 'manual',
          cameraUnit: shotModalState.cameraUnit.trim(),
          estSetupTime: shotModalState.estSetupTime.trim(),
          takeNumbers: shotModalState.takeNumbers.trim(),
          equipment: shotModalState.equipment.trim(),
          remarks: shotModalState.remarks.trim(),
          duration: shotModalState.duration.trim(),
          takePriority: shotModalState.takePriority.trim(),
          status: shotModalState.status,
          storyboardImageUrl: shotModalState.storyboardImageUrl,
          storyboardCaption: shotModalState.storyboardCaption.trim(),
        },
        shotModalState.insertAfterShotId
      );
      setShotListsByScreenplay((prev) => ({
        ...prev,
        [updated.screenplayId]: updated,
      }));
      syncShotListSummaryToModuleRecords(updated);
      showToast('Shot added and sequential numbering updated.');
    } else if (shotModalState.mode === 'edit' && shotModalState.editingShotId) {
      const originalScene = activeShotList.scenes.find((sc) =>
        sc.shots.some((sh) => sh.id === shotModalState.editingShotId)
      );
      const fromSceneId = originalScene ? originalScene.id : shotModalState.sceneId;

      const updated = updateShotInShotList(
        activeShotList,
        fromSceneId,
        shotModalState.editingShotId,
        {
          shotSize: shotModalState.shotSize,
          cameraAngle: shotModalState.cameraAngle,
          movementRig: shotModalState.movementRig,
          lens: shotModalState.lens,
          customLens: shotModalState.customLens,
          fps: shotModalState.fps,
          customFps: shotModalState.customFps,
          focus: shotModalState.focus,
          characters: shotModalState.characters,
          actionDescription: shotModalState.actionDescription.trim(),
          cameraUnit: shotModalState.cameraUnit.trim(),
          estSetupTime: shotModalState.estSetupTime.trim(),
          takeNumbers: shotModalState.takeNumbers.trim(),
          equipment: shotModalState.equipment.trim(),
          remarks: shotModalState.remarks.trim(),
          duration: shotModalState.duration.trim(),
          takePriority: shotModalState.takePriority.trim(),
          status: shotModalState.status,
          storyboardImageUrl: shotModalState.storyboardImageUrl,
          storyboardCaption: shotModalState.storyboardCaption.trim(),
          storyboardUpdatedAt: shotModalState.storyboardImageUrl ? Date.now() : undefined,
        },
        shotModalState.sceneId
      );
      setShotListsByScreenplay((prev) => ({
        ...prev,
        [updated.screenplayId]: updated,
      }));
      syncShotListSummaryToModuleRecords(updated);
      showToast('Shot details saved.');
    }

    setShotModalState(null);
  };

  // Open Storyboard Frame Studio Modal for a shot
  const openStoryboardStudio = (
    sceneId: string,
    sceneNumber: string,
    shot: ShotItem,
    initialTab: 'upload' | 'sketch' = 'upload'
  ) => {
    setStoryboardStudioState({
      sceneId,
      sceneNumber,
      shot,
      previewDataUrl: shot.storyboardImageUrl || '',
      caption: shot.storyboardCaption || '',
      activeTab: initialTab,
      penColor: '#0052CC',
      penWidth: 3,
    });
  };

  // Initialize freehand sketch canvas when switching to sketch tab
  useEffect(() => {
    if (!storyboardStudioState || storyboardStudioState.activeTab !== 'sketch') return;
    const canvas = sketchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawGridBackground = () => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#DFE1E6';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      // Rule of thirds lines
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

    if (storyboardStudioState.previewDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.onerror = drawGridBackground;
      img.src = storyboardStudioState.previewDataUrl;
    } else {
      drawGridBackground();
    }
  }, [storyboardStudioState?.activeTab, storyboardStudioState?.shot.id]);

  // Trigger quick file upload for a specific shot
  const handleTriggerQuickFrameUpload = (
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
      const dataUrl = await compressStoryboardImageFile(file);
      const check = validateStoryboardImageDataUrl(dataUrl);
      if (!check.valid) {
        showToast(check.error || 'Invalid image format.');
        return;
      }
      handleInlineShotUpdate(quickUploadTarget.sceneId, quickUploadTarget.shotId, {
        storyboardImageUrl: dataUrl,
        storyboardUpdatedAt: Date.now(),
      });
      onLogAuditEvent?.(
        'Uploaded Storyboard Frame',
        `Attached storyboard frame to Shot ${quickUploadTarget.shotIdentifier}`
      );
      showToast(
        `Attached storyboard frame to Shot ${quickUploadTarget.shotIdentifier}.`
      );
    } catch {
      showToast('Could not process the selected image file.');
    } finally {
      setQuickUploadTarget(null);
    }
  };

  // Save Storyboard Frame from Studio Modal
  const handleSaveStoryboardStudio = () => {
    if (!storyboardStudioState || !activeShotList) return;
    let finalDataUrl = storyboardStudioState.previewDataUrl;
    if (storyboardStudioState.activeTab === 'sketch' && sketchCanvasRef.current) {
      finalDataUrl = sketchCanvasRef.current.toDataURL('image/jpeg', 0.88);
    }
    const cleanShotId = sanitizeShotIdentifier(
      storyboardStudioState.shot.shotIdentifier,
      storyboardStudioState.sceneNumber,
      storyboardStudioState.shot.shotIndex
    );
    handleInlineShotUpdate(
      storyboardStudioState.sceneId,
      storyboardStudioState.shot.id,
      {
        storyboardImageUrl: finalDataUrl,
        storyboardCaption: storyboardStudioState.caption.trim(),
        storyboardUpdatedAt: finalDataUrl ? Date.now() : undefined,
      }
    );
    onLogAuditEvent?.(
      finalDataUrl ? 'Updated Storyboard Frame' : 'Cleared Storyboard Frame',
      `${finalDataUrl ? 'Saved' : 'Removed'} storyboard frame for Shot ${cleanShotId}`
    );
    showToast(
      finalDataUrl
        ? `Saved storyboard frame for Shot ${cleanShotId}.`
        : `Cleared storyboard frame for Shot ${cleanShotId}.`
    );
    setStoryboardStudioState(null);
  };

  // Handle Duplicate Shot
  const handleDuplicateShot = (sceneId: string, shot: ShotItem) => {
    if (!canDuplicate || !activeShotList) return;
    const updated = duplicateShotInScene(activeShotList, sceneId, shot.id);
    setShotListsByScreenplay((prev) => ({
      ...prev,
      [updated.screenplayId]: updated,
    }));
    syncShotListSummaryToModuleRecords(updated);
    showToast(`Duplicated shot ${sanitizeShotIdentifier(shot.shotIdentifier, shot.sceneNumber)} and updated numbering.`);
  };

  // Handle Move Shot Up / Down
  const handleMoveShot = (sceneId: string, fromIdx: number, toIdx: number) => {
    if (!canEdit || !activeShotList) return;
    const updated = reorderShotInScene(activeShotList, sceneId, fromIdx, toIdx);
    setShotListsByScreenplay((prev) => ({
      ...prev,
      [updated.screenplayId]: updated,
    }));
  };

  // Inline shot field update
  const handleInlineShotUpdate = (
    sceneId: string,
    shotId: string,
    updates: Partial<ShotItem>
  ) => {
    if (!canEdit || !activeShotList) return;
    const updated = updateShotInShotList(activeShotList, sceneId, shotId, updates);
    setShotListsByScreenplay((prev) => ({
      ...prev,
      [updated.screenplayId]: updated,
    }));
    if (updates.status) {
      syncShotListSummaryToModuleRecords(updated);
    }
  };

  // Scene Header update (Location, Shoot Date, Characters)
  const handleSceneHeaderChange = (
    sceneId: string,
    updates: Partial<Pick<ShotSceneGroup, 'shootingLocation' | 'shootDate' | 'charactersInScene'>>
  ) => {
    if (!canEdit || !activeShotList) return;
    updateActiveShotList((prev) => updateSceneHeaderInfo(prev, sceneId, updates));
  };

  // Toggle scene number filter in multi-select
  const toggleSceneNumberFilter = (scNum: string) => {
    setFilters((prev) => {
      const current = prev.sceneNumbers || [];
      const exists = current.includes(scNum);
      const next = exists ? current.filter((n) => n !== scNum) : [...current, scNum];
      return { ...prev, sceneNumbers: next };
    });
  };

  const clearAllFilters = () => {
    setFilters({
      searchQuery: '',
      sceneNumbers: [],
      character: '',
      timeOfDay: '',
      shootingLocation: '',
      shotSize: '',
      cameraMovement: '',
      lens: '',
      focus: '',
      cameraUnit: '',
      shootDate: '',
      status: '',
    });
  };

  // Enabled optional columns list
  const enabledOptionalColumnDefs = useMemo(
    () => SHOT_OPTIONAL_COLUMN_DEFS.filter((c) => Boolean(columnVisibility[c.key])),
    [columnVisibility]
  );

  // Export preview calculation (Section 10)
  const exportPreview = useMemo(() => {
    if (!activeShotList) return null;
    return buildShotListExportPayload({
      shotList: activeShotList,
      scope: exportScope,
      format: exportFormat,
      filters,
      columnVisibility,
    });
  }, [activeShotList, exportScope, exportFormat, filters, columnVisibility]);

  // Helper to download or print a ShotList export payload (PDF opens printable PDF directly; XLSX/DOCX/CSV download file)
  const triggerPayloadDownload = (
    payload: ReturnType<typeof buildShotListExportPayload>,
    format: ShotExportFormat
  ) => {
    if (format === 'pdf' || format === 'storyboard-pdf') {
      try {
        const printIframe = document.createElement('iframe');
        printIframe.style.position = 'fixed';
        printIframe.style.right = '0';
        printIframe.style.bottom = '0';
        printIframe.style.width = '0';
        printIframe.style.height = '0';
        printIframe.style.border = '0';
        document.body.appendChild(printIframe);
        const doc = printIframe.contentWindow?.document;
        if (doc) {
          doc.open();
          doc.write(payload.content);
          doc.close();
          setTimeout(() => {
            try {
              printIframe.contentWindow?.focus();
              printIframe.contentWindow?.print();
            } catch {
              // ignore print dialog blocks in headless browsers
            }
            setTimeout(() => {
              if (document.body.contains(printIframe)) {
                document.body.removeChild(printIframe);
              }
            }, 2000);
          }, 250);
        }
      } catch {
        // ignore iframe print failures in restricted sandboxes
      }
      return;
    }

    const blobSource =
      payload.binaryContent && payload.binaryContent.byteLength > 0
        ? new Uint8Array(payload.binaryContent)
        : payload.content;
    const blob = new Blob([blobSource], { type: payload.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = payload.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  // Direct 1-click Excel (.xlsx) export for any shot list
  const handleQuickExcelExport = (targetShotList: ProjectShotList) => {
    const scopeToUse: ShotExportScope =
      activeShotList?.screenplayId === targetShotList.screenplayId && filtersAreActive
        ? 'filtered'
        : 'complete';
    const payload = buildShotListExportPayload({
      shotList: targetShotList,
      scope: scopeToUse,
      format: 'xlsx',
      filters: scopeToUse === 'filtered' ? filters : null,
      columnVisibility,
    });
    triggerPayloadDownload(payload, 'xlsx');
    onLogAuditEvent?.(
      'Exported Shot List (XLSX)',
      `Exported ${payload.shotCount} shots (${payload.sceneCount} scenes) as Excel .xlsx`
    );
    showToast(
      `Exported "${targetShotList.screenplayName}" (${payload.shotCount} shots) as Excel (.xlsx)`
    );
  };

  // Direct 1-click Printable 6-Panel Storyboard PDF export
  const handleQuickStoryboardPdfExport = (targetShotList: ProjectShotList) => {
    const scopeToUse: ShotExportScope =
      activeShotList?.screenplayId === targetShotList.screenplayId && filtersAreActive
        ? 'filtered'
        : 'complete';
    const payload = buildShotListExportPayload({
      shotList: targetShotList,
      scope: scopeToUse,
      format: 'storyboard-pdf',
      filters: scopeToUse === 'filtered' ? filters : null,
      columnVisibility,
    });
    triggerPayloadDownload(payload, 'storyboard-pdf');
    const pagesCount = Math.max(1, Math.ceil(payload.shotCount / 6));
    onLogAuditEvent?.(
      'Exported 6-Panel Storyboard PDF',
      `Exported ${payload.shotCount} shots across ${pagesCount} 6-panel storyboard page(s)`
    );
    showToast(
      `Exported 6-Panel Storyboard PDF (${payload.shotCount} shots across ${pagesCount} page${
        pagesCount === 1 ? '' : 's'
      })`
    );
  };

  // Execute Export from Modal (PDF, Storyboard PDF, DOCX, XLSX)
  const handleConfirmExport = () => {
    if (!activeShotList || !exportPreview) return;
    triggerPayloadDownload(exportPreview, exportFormat);

    const fmtLabel =
      exportFormat === 'storyboard-pdf'
        ? '6-PANEL STORYBOARD PDF'
        : exportFormat.toUpperCase();
    onLogAuditEvent?.(
      `Exported Shot List (${fmtLabel})`,
      `Exported ${exportPreview.shotCount} shots (${exportPreview.sceneCount} scenes) [${
        exportScope === 'filtered' ? 'Filtered View' : 'Complete Shot List'
      }]`
    );
    showToast(
      `Exported ${exportPreview.shotCount} shots (${exportPreview.sceneCount} scenes) as ${fmtLabel}`
    );
    setExportModalOpen(false);
  };

  const framedStats = useMemo(
    () => countStoryboardFramedShots(activeShotList),
    [activeShotList]
  );

  // Compute preview next shot identifier inside Add/Edit Shot modal
  const modalPreviewShotId = useMemo(() => {
    if (!shotModalState || !activeShotList) return '';
    const targetScene = activeShotList.scenes.find(
      (s) => s.id === shotModalState.sceneId
    );
    if (!targetScene) return '';
    if (shotModalState.mode === 'edit' && shotModalState.editingShotId) {
      const existingShot = targetScene.shots.find(
        (sh) => sh.id === shotModalState.editingShotId
      );
      if (existingShot) {
        return formatShotIdentifier(targetScene.sceneNumber, existingShot.shotIndex);
      }
    }
    if (shotModalState.insertAfterShotId) {
      const afterIdx = targetScene.shots.findIndex(
        (sh) => sh.id === shotModalState.insertAfterShotId
      );
      if (afterIdx !== -1) {
        return formatShotIdentifier(targetScene.sceneNumber, afterIdx + 2);
      }
    }
    return formatShotIdentifier(
      targetScene.sceneNumber,
      targetScene.shots.length + 1
    );
  }, [shotModalState, activeShotList]);

  const selectedScreenplayForModal = useMemo(
    () =>
      screenplays.find((s) => String(s.id) === selectedScreenplayIdForGen) ||
      screenplays[0] ||
      null,
    [screenplays, selectedScreenplayIdForGen]
  );

  const shotListMobileMeta = computeMobileWorkspaceHeaderMeta({
    view: 'shot-lists',
    projectName: project.name,
    hasActiveShotList: Boolean(activeShotList),
    isShotListDetailOpen: Boolean(activeShotList),
    selectedShotListName: activeShotList?.screenplayName,
    createdShotListsCount: createdShotLists.length,
    sceneCount: filteredResult.matchingSceneCount,
    shotCount: filteredResult.matchingShotCount,
    framedCount: framedStats.framedCount,
    filtersAreActive,
    optionalColumnsCount: enabledOptionalColumnDefs.length,
  });

  const handleQuickFormatExport = (
    targetShotList: ProjectShotList,
    fmt: ShotExportFormat
  ) => {
    const scopeToUse: ShotExportScope =
      activeShotList?.screenplayId === targetShotList.screenplayId && filtersAreActive
        ? 'filtered'
        : 'complete';
    const payload = buildShotListExportPayload({
      shotList: targetShotList,
      scope: scopeToUse,
      format: fmt,
      filters: scopeToUse === 'filtered' ? filters : null,
      columnVisibility,
    });
    triggerPayloadDownload(payload, fmt);
    showToast(
      `Exported "${targetShotList.screenplayName}" (${payload.shotCount} shots) as ${fmt.toUpperCase()}`
    );
  };

  return (
    <div className="fs-anim-view flex flex-col h-full overflow-hidden bg-[var(--bg)] text-[var(--txt)]">
      {/* Hidden File Input for Quick Per-Shot Storyboard Image Upload */}
      <input
        ref={quickFileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif,image/svg+xml"
        onChange={handleQuickFileSelected}
        className="hidden"
        aria-label="Upload Storyboard Frame Image"
      />

      {/* ── MOBILE SINGLE-ROW HEADER (< 768px ONLY) ── */}
      <header
        data-testid="shotlist-mobile-topbar"
        className="md:hidden h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-3 gap-2 shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={activeShotList ? () => setActiveScreenplayId(null) : onBack}
            aria-label={activeShotList ? 'Back to Shot Lists' : 'Back to Project'}
            className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--txt-2)] hover:border-[#0052CC] shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-sm font-extrabold text-[var(--txt)] truncate">
              {shotListMobileMeta.title}
            </h1>
            <div className="text-[11px] font-medium text-[var(--txt-muted)] truncate tabular-nums">
              {shotListMobileMeta.subtitle}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeShotList && (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)]">
              <button
                type="button"
                aria-label="Mobile Table View"
                onClick={() => setViewMode('table')}
                className={`px-2 py-1 rounded-md text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#0052CC] text-white'
                    : 'text-[var(--txt-2)]'
                }`}
              >
                <TableIcon className="w-3 h-3" />
                <span>Table</span>
              </button>
              <button
                type="button"
                aria-label="Mobile Storyboard Grid View"
                onClick={() => setViewMode('storyboard')}
                className={`px-2 py-1 rounded-md text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                  viewMode === 'storyboard'
                    ? 'bg-[#0052CC] text-white'
                    : 'text-[var(--txt-2)]'
                }`}
              >
                <LayoutGrid className="w-3 h-3" />
                <span>Grid</span>
              </button>
            </div>
          )}

          {canCreate && (
            <button
              type="button"
              onClick={() => {
                if (
                  activeShotList &&
                  screenplays.some(
                    (s) => String(s.id) === activeShotList.screenplayId
                  )
                ) {
                  setSelectedScreenplayIdForGen(activeShotList.screenplayId);
                } else if (screenplays[0]) {
                  setSelectedScreenplayIdForGen(String(screenplays[0].id));
                }
                setAutoModalOpen(true);
              }}
              className="h-8 px-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto</span>
            </button>
          )}

          <button
            type="button"
            data-testid="shotlist-mobile-more-btn"
            aria-label="More shot list options and exports"
            onClick={() => setMobileShotListMoreOpen(true)}
            className={`relative w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              shotListMobileMeta.hasActiveFilter
                ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
            }`}
          >
            <MoreVertical className="w-4 h-4" />
            {shotListMobileMeta.hasActiveFilter && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#0052CC] ring-2 ring-[var(--bg-mid)]" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Unified Active Script Switcher & Action Bar (< 768px ONLY) */}
      {activeShotList && createdShotLists.length > 0 && (
        <div
          data-testid="shotlist-mobile-switcher"
          className="md:hidden bg-[var(--bg-card)] border-b border-[var(--border)] px-3 py-2 space-y-1.5 shrink-0 relative"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <Film className="w-3.5 h-3.5 text-[#0052CC] shrink-0" />
              <select
                aria-label="Switch active screenplay shot list"
                value={activeShotList?.screenplayId || ''}
                onChange={(e) => setActiveScreenplayId(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-[var(--txt)] truncate focus:outline-none flex-1 min-w-0"
              >
                {createdShotLists.map((sl) => {
                  const shotsCount = sl.scenes.reduce((acc, sc) => acc + sc.shots.length, 0);
                  return (
                    <option key={sl.screenplayId} value={sl.screenplayId}>
                      {sl.screenplayName} ({sl.scenes.length} Sc · {shotsCount} Shots)
                    </option>
                  );
                })}
              </select>
            </div>
            <span className="text-[10px] font-bold text-[#0052CC] bg-[#DEEBFF] px-2 py-0.5 rounded shrink-0">
              {filteredResult.matchingShotCount}/{filteredResult.totalShotCount} Shots
            </span>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setFiltersExpanded((f) => !f)}
                className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 border cursor-pointer ${
                  filtersAreActive
                    ? 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]'
                    : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] border-[var(--border)]'
                }`}
              >
                <Filter className="w-3 h-3" />
                <span>Filters</span>
                {filtersAreActive && (
                  <span className="px-1 py-0.2 rounded bg-[#403294] text-white text-[9px] font-bold">
                    On
                  </span>
                )}
              </button>
              <button
                type="button"
                data-testid="shotlist-mobile-column-btn"
                onClick={() => setColumnsPopoverOpen((o) => !o)}
                className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer ${
                  enabledOptionalColumnDefs.length > 0
                    ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                    : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] border-[var(--border)]'
                }`}
              >
                <Edit3 className="w-3 h-3" />
                <span>Column</span>
                {enabledOptionalColumnDefs.length > 0 && (
                  <span className="px-1 py-0.2 rounded bg-[#0052CC] text-white text-[9px] font-bold">
                    +{enabledOptionalColumnDefs.length}
                  </span>
                )}
              </button>
              {filtersAreActive && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-2 py-1 rounded-md bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-[10px] font-bold shrink-0 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {canExport && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleQuickStoryboardPdfExport(activeShotList)}
                  style={{ backgroundColor: '#403294', color: '#FFFFFF' }}
                  className="px-2 py-1 rounded-md text-[11px] font-bold bg-[#403294] text-white flex items-center gap-1 shadow-2xs cursor-pointer"
                  title="6-Panel Storyboard PDF"
                >
                  <Printer className="w-3 h-3" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickExcelExport(activeShotList)}
                  style={{ backgroundColor: '#006644', color: '#FFFFFF' }}
                  className="px-2 py-1 rounded-md text-[11px] font-bold bg-[#006644] text-white flex items-center gap-1 shadow-2xs cursor-pointer"
                  title="Export Excel (.XLSX)"
                >
                  <FileSpreadsheet className="w-3 h-3" />
                  <span>XLSX</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── DESKTOP TOP HEADER BAR (Untouched on >= 768px) ── */}
      <header className="hidden md:flex min-h-14 py-2.5 bg-[var(--bg-mid)] border-b border-[var(--border)] flex-wrap items-center justify-between px-4 sm:px-6 gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onToggleMainNav}
            className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt-2)] hover:text-[#0052CC] hover:border-[#0052CC] transition-colors cursor-pointer shrink-0"
            title={mainNavOpen ? 'Hide Left Navigation' : 'Show Left Navigation'}
          >
            {mainNavOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>
          {activeShotList ? (
            <button
              type="button"
              onClick={() => setActiveScreenplayId(null)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] hover:border-[#0052CC] hover:text-[#0052CC] transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back to Shot Lists
            </button>
          ) : (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] hover:border-[#0052CC] hover:text-[#0052CC] transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back to Project
            </button>
          )}
          <div className="h-4 w-[1px] bg-[var(--border)] mx-0.5 shrink-0" />
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--txt-2)] truncate">
                  {project.name}
                </span>
                <span className="text-[var(--txt-muted)]">/</span>
                {activeShotList ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveScreenplayId(null)}
                      className="text-xs font-semibold text-[var(--txt-2)] hover:text-[#0052CC] truncate cursor-pointer"
                    >
                      Shot Lists
                    </button>
                    <span className="text-[var(--txt-muted)]">/</span>
                    <h1 className="text-sm font-extrabold text-[var(--txt)] truncate">
                      {activeShotList.screenplayName}
                    </h1>
                  </>
                ) : (
                  <>
                    <h1 className="text-sm font-extrabold text-[var(--txt)] truncate">
                      Shot Lists
                    </h1>
                    <span className="px-2 py-0.5 rounded-full bg-[#DEEBFF] text-[#0052CC] text-[11px] font-bold">
                      {createdShotLists.length} Created
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Controls: View Switcher (Table vs Storyboard Grid), Automatic Shot List, Columns, Filters, 6-Panel Storyboard PDF & Multi-Format Export */}
        <div className="flex items-center gap-2 flex-wrap">
          {activeShotList && (
            <div
              data-testid="shotlist-view-switcher"
              className="inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] shadow-2xs"
            >
              <button
                type="button"
                data-testid="shotlist-view-table"
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-extrabold transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#0052CC] text-white shadow-2xs'
                    : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Table View</span>
              </button>
              <button
                type="button"
                data-testid="shotlist-view-storyboard"
                onClick={() => setViewMode('storyboard')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-extrabold transition-all cursor-pointer ${
                  viewMode === 'storyboard'
                    ? 'bg-[#0052CC] text-white shadow-2xs'
                    : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Storyboard Grid</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                    viewMode === 'storyboard'
                      ? 'bg-white/25 text-white'
                      : 'bg-[#DEEBFF] text-[#0052CC]'
                  }`}
                >
                  {framedStats.framedCount}/{framedStats.totalCount}
                </span>
              </button>
            </div>
          )}

          {canCreate && (
            <button
              type="button"
              onClick={() => {
                if (
                  activeShotList &&
                  screenplays.some(
                    (s) => String(s.id) === activeShotList.screenplayId
                  )
                ) {
                  setSelectedScreenplayIdForGen(activeShotList.screenplayId);
                } else if (screenplays[0]) {
                  setSelectedScreenplayIdForGen(String(screenplays[0].id));
                }
                setAutoModalOpen(true);
              }}
              style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Automatic Shot List
            </button>
          )}

          {activeShotList && (
            <>
              {/* Column Button & Popover (Section 8) */}
              <div className="relative">
                <button
                  type="button"
                  data-testid="shotlist-column-btn"
                  onClick={() => setColumnsPopoverOpen((o) => !o)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    enabledOptionalColumnDefs.length > 0
                      ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                      : 'bg-[var(--bg-card)] text-[var(--txt)] border-[var(--border)] hover:border-[#0052CC]'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Column</span>
                  {enabledOptionalColumnDefs.length > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded bg-[#0052CC] text-white text-[10px] font-bold">
                      +{enabledOptionalColumnDefs.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Filter Bar Toggle */}
              <button
                type="button"
                onClick={() => setFiltersExpanded((f) => !f)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  filtersAreActive
                    ? 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]'
                    : 'bg-[var(--bg-card)] text-[var(--txt)] border-[var(--border)] hover:border-[#0052CC]'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                Filters
                {filtersAreActive && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded bg-[#403294] text-white text-[10px] font-bold">
                    Active
                  </span>
                )}
              </button>

              {/* Direct 1-Click 6-Panel Storyboard PDF + Excel (.xlsx) Export + Full Export Modal Button */}
              {canExport && (
                <>
                  <button
                    type="button"
                    data-testid="export-storyboard-pdf-btn"
                    onClick={() => handleQuickStoryboardPdfExport(activeShotList)}
                    style={{ backgroundColor: '#403294', color: '#FFFFFF' }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#403294] hover:bg-[#35297A] text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
                    title="Print / Download 6-Panel Storyboard PDF sheet"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    6-Panel Storyboard PDF
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickExcelExport(activeShotList)}
                    style={{ backgroundColor: '#006644', color: '#FFFFFF' }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#006644] hover:bg-[#004D33] text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
                    title="Download Excel (.xlsx) workbook immediately"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Export Excel (.XLSX)
                  </button>

                  <button
                    type="button"
                    data-testid="btn-open-shotlist-export-modal"
                    onClick={() => {
                      setExportScope(filtersAreActive ? 'filtered' : 'complete');
                      setExportModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--bg-card)] hover:border-[#0052CC] border border-[var(--border)] text-xs font-bold text-[var(--txt)] transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0052CC]" />
                    Export (PDF / DOCX / XLSX / CSV)
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </header>

      {/* ── MAIN SCROLLABLE WORKSPACE ── */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
        {!activeShotList ? (
          /* ── SECTION A: CREATED SHOT LISTS DIRECTORY VIEW (Shows only created shot lists list) ── */
          <section className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 mb-4">
            <div className="min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2">
                <h2 className="text-sm font-extrabold text-[var(--txt)]">
                  Created Shot Lists ({createdShotLists.length})
                </h2>
                <span className="text-[11px] font-semibold text-[var(--txt-muted)]">
                  Select a created shot list card below or generate from a project screenplay
                </span>
              </div>
            </div>

            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  if (screenplays[0] && !selectedScreenplayIdForGen) {
                    setSelectedScreenplayIdForGen(String(screenplays[0].id));
                  }
                  setAutoModalOpen(true);
                }}
                style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                className="hidden md:flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                + Create Automatic Shot List
              </button>
            )}
          </div>

          {createdShotLists.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] p-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center mx-auto mb-3">
                <Camera className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-extrabold text-[var(--txt)] mb-1">
                No Shot Lists Created Yet in {project.name}
              </h3>
              <p className="text-xs text-[var(--txt-muted)] max-w-lg mx-auto mb-4">
                Click <strong>Automatic Shot List</strong> to select a screenplay from{' '}
                <strong>{project.name}</strong> and automatically generate a scene-by-scene
                shot list.
              </p>
              <button
                type="button"
                onClick={() => setAutoModalOpen(true)}
                style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Select Screenplay &amp; Create Automatic Shot List
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {createdShotLists.map((sl) => {
                const isSelected = activeScreenplayId === sl.screenplayId;
                const totalScenes = sl.scenes.length;
                const totalShots = sl.scenes.reduce(
                  (acc, sc) => acc + sc.shots.length,
                  0
                );
                const completedShots = sl.scenes.reduce(
                  (acc, sc) =>
                    acc +
                    sc.shots.filter(
                      (sh) => sh.status === 'Shot' || sh.status === 'Completed'
                    ).length,
                  0
                );

                return (
                  <div
                    key={sl.screenplayId}
                    onClick={() => {
                      setActiveScreenplayId(sl.screenplayId);
                    }}
                    className={`fs-card-hover rounded-xl border overflow-hidden transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-[var(--bg-card)] border-[#0052CC] ring-2 ring-[#0052CC]/25 shadow-md'
                        : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:border-[#0052CC]'
                    }`}
                  >
                    <div>
                      <div
                        className="h-1.5 w-full"
                        style={{
                          background: isSelected
                            ? 'linear-gradient(90deg, #0052CC, #2684FF)'
                            : '#C1C7D0',
                        }}
                      />
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] text-[10px] font-extrabold uppercase">
                              {isSelected ? 'Active Shot List' : 'Created Shot List'}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[10px] font-bold text-[var(--txt-2)]">
                              {totalScenes} Scene{totalScenes === 1 ? '' : 's'} &bull;{' '}
                              {totalShots} Shot{totalShots === 1 ? '' : 's'}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] text-[10px] font-bold shrink-0">
                            {completedShots}/{totalShots} Shot
                          </span>
                        </div>

                        <h3 className="text-sm font-extrabold text-[var(--txt)] truncate">
                          Shot List — {sl.screenplayName}
                        </h3>
                        <p className="text-xs text-[var(--txt-2)] mt-0.5 truncate">
                          Screenplay: <strong>{sl.screenplayName}</strong> &bull;{' '}
                          {sl.allCharacters.length} Character
                          {sl.allCharacters.length === 1 ? '' : 's'}
                        </p>

                        {/* Inside Card: Preview of scenes & shots appearing upon card click */}
                        <div className="mt-3 pt-2.5 border-t border-[var(--border)] space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-extrabold text-[var(--txt-muted)] uppercase tracking-wider text-[10px]">
                              Scenes &amp; Content:
                            </span>
                            <span
                              className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#DEEBFF] text-[#0052CC]"
                            >
                              Click to Open Shot List →
                            </span>
                          </div>
                          <div className="space-y-1">
                            {sl.scenes.slice(0, 3).map((sc) => (
                              <div
                                key={sc.id}
                                className="text-[11px] px-2 py-1 rounded bg-[var(--bg-subtle)] border border-[var(--border)] flex items-center justify-between gap-1"
                              >
                                <span className="truncate font-semibold text-[var(--txt)]">
                                  <strong className="text-[#0052CC]">Sc {sc.sceneNumber}:</strong>{' '}
                                  {sc.slugline}
                                </span>
                                <span className="text-[10px] font-bold text-[var(--txt-muted)] shrink-0">
                                  {sc.shots.length} shot{sc.shots.length === 1 ? '' : 's'}
                                </span>
                              </div>
                            ))}
                            {sl.scenes.length > 3 && (
                              <div className="text-[10px] text-[var(--txt-muted)] px-1 font-semibold italic">
                                + {sl.scenes.length - 3} more scene{sl.scenes.length - 3 === 1 ? '' : 's'} in this shot list
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-3 sm:px-4 py-2.5 bg-[var(--bg-mid)] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--txt-muted)] whitespace-nowrap shrink-0 tabular-nums">
                        <Clock className="w-3 h-3 text-[#0052CC] shrink-0" />
                        {new Date(sl.updatedAt).toISOString().slice(0, 10)}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveScreenplayId(sl.screenplayId);
                          }}
                          className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded bg-[#0052CC] text-white hover:bg-[#0747A6] text-[11px] font-bold transition-colors cursor-pointer shadow-xs whitespace-nowrap"
                          title="Open Shot List Landing Page"
                        >
                          <Eye className="w-3 h-3" />
                          Open
                        </button>

                        {canExport && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleQuickExcelExport(sl);
                            }}
                            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded bg-[#E3FCEF] text-[#006644] hover:bg-[#006644] hover:text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                            title="Export this Shot List to Excel (.xlsx)"
                          >
                            <FileSpreadsheet className="w-3 h-3" />
                            XLSX
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmState({
                                kind: 'shot-list',
                                screenplayId: sl.screenplayId,
                                screenplayName: sl.screenplayName,
                                sceneCount: totalScenes,
                                shotCount: totalShots,
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded bg-[#FFEBE6] text-[#BF2600] hover:bg-[#DE350B] hover:text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                            title={`Delete Shot List for ${sl.screenplayName}`}
                            aria-label={`Delete Shot List ${sl.screenplayName}`}
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        ) : (
          /* ── SECTION B: ACTIVE SHOT LIST LANDING PAGE (FILTERS + SCENE TABLES) ── */
          <div id="active-shot-list-details" className="space-y-4 sm:space-y-6">
            {/* ── SUMMARY & FILTER TOOLBAR (Section 9 — Responsive on Desktop & Mobile) ── */}
            <div
              className={`${
                filtersExpanded ? 'block' : 'hidden md:block'
              } bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 sm:p-4 space-y-3 shadow-xs`}
            >
              {/* Top Status Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="hidden md:flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] font-bold text-[var(--txt)]">
                    <Film className="w-3.5 h-3.5 text-[#0052CC]" />
                    Active Screenplay: {activeShotList.screenplayName}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#DEEBFF] text-[#0052CC] font-extrabold">
                    {filteredResult.matchingSceneCount} of {filteredResult.totalSceneCount}{' '}
                    Scenes &bull; {filteredResult.matchingShotCount} of{' '}
                    {filteredResult.totalShotCount} Shots
                  </span>
                  {filtersAreActive && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      Clear Filters
                    </button>
                  )}
                </div>

                {/* Search Box */}
                <div className="relative w-full md:w-72">
                  <Search className="w-3.5 h-3.5 text-[var(--txt-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={filters.searchQuery || ''}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
                    }
                    placeholder="Search shot ID, dialogue, action, character..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] placeholder:text-[var(--txt-muted)] focus:outline-none focus:border-[#0052CC]"
                  />
                  {filters.searchQuery && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, searchQuery: '' }))
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Filter Controls Grid */}
              {filtersExpanded && (
                <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                  {/* Scene Multi-Select Pills */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mr-1">
                        Filter by Scene:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFilters((prev) => ({ ...prev, sceneNumbers: [] }))
                        }
                        className={`px-2.5 py-0.5 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                          (filters.sceneNumbers || []).length === 0
                            ? 'bg-[#0052CC] text-white border-[#0052CC]'
                            : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] border-[var(--border)] hover:text-[var(--txt)]'
                        }`}
                      >
                        All Scenes ({activeShotList.scenes.length})
                      </button>
                      {availableFilterOptions.sceneNumbers.map((sc) => {
                        const selected = (filters.sceneNumbers || []).includes(sc.num);
                        return (
                          <button
                            key={sc.num}
                            type="button"
                            onClick={() => toggleSceneNumberFilter(sc.num)}
                            title={sc.slug}
                            className={`px-2.5 py-0.5 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#0052CC] text-white border-[#0052CC]'
                                : 'bg-[var(--bg-subtle)] text-[var(--txt)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                            }`}
                          >
                            Scene {sc.num}
                          </button>
                        );
                      })}
                    </div>

                    {filtersAreActive && (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>Clear Filters</span>
                      </button>
                    )}
                  </div>

                  {/* 10 Dropdown Filters Row (including Focus & Camera / Unit) */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-10 gap-2">
                    {/* 1. Character */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Character
                      </label>
                      <select
                        value={filters.character || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, character: e.target.value }))
                        }
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="">All Characters</option>
                        {availableFilterOptions.characters.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 2. Time of Day */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Time of Day
                      </label>
                      <select
                        value={filters.timeOfDay || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, timeOfDay: e.target.value }))
                        }
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="">All Times</option>
                        {SHOT_TIME_OF_DAY_OPTIONS.map((tod) => (
                          <option key={tod} value={tod}>
                            {tod}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 3. Shooting Location */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Shooting Location
                      </label>
                      <input
                        type="text"
                        list="shotlist-locations-datalist"
                        value={filters.shootingLocation || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            shootingLocation: e.target.value,
                          }))
                        }
                        placeholder="All Locations..."
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                      <datalist id="shotlist-locations-datalist">
                        {availableFilterOptions.locations.map((loc) => (
                          <option key={loc} value={loc} />
                        ))}
                      </datalist>
                    </div>

                    {/* 4. Shot Size */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Shot Size
                      </label>
                      <select
                        value={filters.shotSize || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, shotSize: e.target.value }))
                        }
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="">All Shot Sizes</option>
                        {SHOT_SIZE_OPTIONS.map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 5. Camera Movement */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Camera Movement
                      </label>
                      <select
                        value={filters.cameraMovement || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            cameraMovement: e.target.value,
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="">All Movements</option>
                        {CAMERA_MOVEMENT_OPTIONS.map((mv) => (
                          <option key={mv} value={mv}>
                            {mv}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 6. Lens */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Lens
                      </label>
                      <select
                        value={filters.lens || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, lens: e.target.value }))
                        }
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="">All Lenses</option>
                        {SHOT_LENS_OPTIONS.map((ln) => (
                          <option key={ln} value={ln}>
                            {ln}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 7. Focus */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Focus
                      </label>
                      <select
                        value={filters.focus || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, focus: e.target.value }))
                        }
                        aria-label="Filter by Focus"
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="">All Focus</option>
                        {SHOT_FOCUS_OPTIONS.map((fc) => (
                          <option key={fc} value={fc}>
                            {fc}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 8. Camera / Unit */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Camera / Unit
                      </label>
                      <select
                        value={filters.cameraUnit || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, cameraUnit: e.target.value }))
                        }
                        aria-label="Filter by Camera Unit"
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="">All Units</option>
                        {SHOT_CAMERA_UNIT_OPTIONS.map((cu) => (
                          <option key={cu} value={cu}>
                            {cu}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 9. Shoot Date */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Shoot Date
                      </label>
                      <input
                        type="date"
                        value={filters.shootDate || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, shootDate: e.target.value }))
                        }
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>

                    {/* 10. Shooting Status */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                        Shooting Status
                      </label>
                      <select
                        value={filters.status || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, status: e.target.value }))
                        }
                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="">All Statuses</option>
                        {SHOT_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── SCENE-WISE SHOT LIST TABLES (Sections 3 & 4) ── */}
            <div className="space-y-6">
              {filteredResult.scenes.length === 0 ? (
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-8 text-center">
                  <p className="text-sm font-bold text-[var(--txt)] mb-1">
                    No shots match the active filters
                  </p>
                  <p className="text-xs text-[var(--txt-muted)] mb-4">
                    Try clearing or adjusting your filter criteria to view all scenes and shots.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                    className="px-4 py-2 rounded-lg bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                filteredResult.scenes.map((scene) => {
                  const fullScene =
                    activeShotList.scenes.find((s) => s.id === scene.id) || scene;

                  return (
                    <section
                      key={scene.id}
                      className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden shadow-xs"
                    >
                      {/* ── SECTION 3: SCENE INFORMATION HEADER ── */}
                      <div className="bg-[var(--bg-subtle)] border-b border-[var(--border)] p-3 sm:p-4">
                        {/* Mobile Scene Header (< md): Full-width title row + aligned badges & + Add Shot row */}
                        <div className="md:hidden flex flex-col gap-2.5 mb-3">
                          <h2 className="text-sm font-extrabold text-[var(--txt)] tracking-tight leading-snug break-words">
                            Scene {scene.sceneNumber} – {scene.slugline}
                          </h2>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <span className="px-2 py-0.5 rounded bg-[#091E42] text-white text-[11px] font-extrabold tracking-wide whitespace-nowrap">
                                Scene {scene.sceneNumber}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] text-[11px] font-bold whitespace-nowrap">
                                {scene.timeOfDay}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[11px] font-semibold text-[var(--txt-2)] whitespace-nowrap">
                                {scene.shots.length} Shot{scene.shots.length === 1 ? '' : 's'}
                              </span>
                            </div>

                            {canCreate && (
                              <button
                                type="button"
                                onClick={() => openAddShotModal(scene.id)}
                                style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5 shrink-0" />
                                Add Shot
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Desktop Scene Header (md+): Single horizontal bar */}
                        <div className="hidden md:flex items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                            <span className="px-2.5 py-1 rounded bg-[#091E42] text-white text-xs font-extrabold tracking-wide shrink-0">
                              Scene {scene.sceneNumber}
                            </span>
                            <h2 className="text-base font-extrabold text-[var(--txt)] tracking-tight">
                              Scene {scene.sceneNumber} – {scene.slugline}
                            </h2>
                            <span className="px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] text-[11px] font-bold shrink-0">
                              {scene.timeOfDay}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[11px] font-semibold text-[var(--txt-2)] shrink-0">
                              {scene.shots.length} Shot{scene.shots.length === 1 ? '' : 's'}
                            </span>
                          </div>

                          {/* Prominent + Add Shot Button on the right side of each scene's shot list */}
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => openAddShotModal(scene.id)}
                              style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5 shrink-0" />
                              Add Shot
                            </button>
                          )}
                        </div>

                        {/* Scene Metadata Row: Location & Shoot Date + Characters in Scene */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
                          {/* Location & Shoot Date (Editable independently of screenplay; stacked cleanly on mobile) */}
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <span className="text-xs font-bold text-[var(--txt)] flex items-center gap-1 shrink-0">
                              <MapPin className="w-3.5 h-3.5 text-[#0052CC]" />
                              Location &amp; Shoot Date:
                            </span>
                            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 min-w-0">
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={fullScene.shootingLocation}
                                onChange={(e) =>
                                  handleSceneHeaderChange(scene.id, {
                                    shootingLocation: e.target.value,
                                  })
                                }
                                placeholder={`Physical Location / Studio (${fullScene.scriptLocation || 'Set Location'})`}
                                className="w-full sm:flex-1 min-w-0 px-2.5 py-1 rounded bg-[var(--bg-card)] border border-[var(--border)] text-xs text-[var(--txt)] placeholder:text-[var(--txt-muted)] focus:outline-none focus:border-[#0052CC]"
                              />
                              <div className="flex items-center gap-1 shrink-0 w-full sm:w-auto">
                                <Calendar className="w-3.5 h-3.5 text-[var(--txt-muted)] shrink-0" />
                                <input
                                  type="date"
                                  disabled={!canEdit}
                                  value={fullScene.shootDate}
                                  onChange={(e) =>
                                    handleSceneHeaderChange(scene.id, {
                                      shootDate: e.target.value,
                                    })
                                  }
                                  title="Scheduled Shoot Date"
                                  className="w-full sm:w-auto px-2 py-1 rounded bg-[var(--bg-card)] border border-[var(--border)] text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Characters in Scene (Auto-extracted from screenplay + editable) */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-[var(--txt)] flex items-center gap-1 mr-1">
                              <Users className="w-3.5 h-3.5 text-[#0052CC]" />
                              Characters in Scene:
                            </span>
                            {fullScene.charactersInScene.length === 0 ? (
                              <span className="text-xs italic text-[var(--txt-muted)]">
                                None extracted
                              </span>
                            ) : (
                              fullScene.charactersInScene.map((ch) => (
                                <span
                                  key={ch}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAE6FF] text-[#403294] border border-[#C0B6F2] text-[11px] font-semibold"
                                >
                                  {ch}
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSceneHeaderChange(scene.id, {
                                          charactersInScene:
                                            fullScene.charactersInScene.filter(
                                              (c) => c !== ch
                                            ),
                                        })
                                      }
                                      className="hover:text-[#BF2600] cursor-pointer"
                                      title={`Remove ${ch} from scene header`}
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                </span>
                              ))
                            )}
                            {canEdit && (
                              <>
                                {addingSceneCharSceneId === scene.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <input
                                      type="text"
                                      value={newSceneCharName}
                                      onChange={(e) => setNewSceneCharName(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && newSceneCharName.trim()) {
                                          const clean = newSceneCharName.trim();
                                          if (!fullScene.charactersInScene.includes(clean)) {
                                            handleSceneHeaderChange(scene.id, {
                                              charactersInScene: [
                                                ...fullScene.charactersInScene,
                                                clean,
                                              ],
                                            });
                                          }
                                          setNewSceneCharName('');
                                          setAddingSceneCharSceneId(null);
                                        } else if (e.key === 'Escape') {
                                          setNewSceneCharName('');
                                          setAddingSceneCharSceneId(null);
                                        }
                                      }}
                                      placeholder="Character name..."
                                      className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-xs text-[var(--txt)] w-32"
                                      autoFocus
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const clean = newSceneCharName.trim();
                                        if (
                                          clean &&
                                          !fullScene.charactersInScene.includes(clean)
                                        ) {
                                          handleSceneHeaderChange(scene.id, {
                                            charactersInScene: [
                                              ...fullScene.charactersInScene,
                                              clean,
                                            ],
                                          });
                                        }
                                        setNewSceneCharName('');
                                        setAddingSceneCharSceneId(null);
                                      }}
                                      className="p-1 rounded bg-[#0052CC] text-white cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAddingSceneCharSceneId(scene.id);
                                      setNewSceneCharName('');
                                    }}
                                    className="px-2 py-0.5 rounded border border-dashed border-[var(--border)] text-[11px] font-semibold text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                                  >
                                    + Character
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* ── SECTION 4A: STORYBOARD GRID VIEW (When viewMode === 'storyboard') ── */}
                      {viewMode === 'storyboard' ? (
                        <div
                          data-testid="storyboard-grid-view"
                          className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 bg-[var(--bg)]/40"
                        >
                          {scene.shots.map((shot) => {
                            const realIndexInFullScene = fullScene.shots.findIndex(
                              (s) => s.id === shot.id
                            );
                            const cleanShotNum = formatShotIdentifier(
                              scene.sceneNumber,
                              shot.shotIndex || realIndexInFullScene + 1
                            );
                            const hasFrame = Boolean(
                              (shot.storyboardImageUrl || '').trim()
                            );
                            const st = shot.status || 'Pending';
                            const badgeColors =
                              st === 'Completed'
                                ? 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]'
                                : st === 'Shot'
                                ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                : st === 'Planned'
                                ? 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]'
                                : 'bg-[var(--bg-subtle)] text-[var(--txt-muted)] border-[var(--border)]';

                            return (
                              <div
                                key={shot.id}
                                data-testid={`storyboard-card-${cleanShotNum}`}
                                className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden shadow-xs flex flex-col justify-between transition-all hover:border-[#0052CC]"
                              >
                                <div>
                                  {/* Card Top Strip: Shot Number, Source Badge, Status & Actions */}
                                  <div className="px-3 py-2 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="px-2 py-0.5 rounded bg-[#091E42] text-white font-extrabold text-xs">
                                        Shot {cleanShotNum}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                          shot.sourceType === 'dialogue'
                                            ? 'bg-[#EAE6FF] text-[#403294]'
                                            : shot.sourceType === 'manual'
                                            ? 'bg-[#E3FCEF] text-[#006644]'
                                            : 'bg-[var(--bg-subtle)] text-[var(--txt-muted)]'
                                        }`}
                                      >
                                        {shot.sourceType}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <select
                                        disabled={!canEdit}
                                        value={st}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            status: e.target.value as ShotStatusType,
                                          })
                                        }
                                        aria-label={`Status for Shot ${cleanShotNum}`}
                                        className={`px-2 py-0.5 rounded border text-[10px] font-bold ${badgeColors}`}
                                      >
                                        {SHOT_STATUS_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>

                                      {(canEdit || canDuplicate || canDelete) && (
                                        <>
                                          {canEdit && (
                                            <button
                                              type="button"
                                              onClick={() => openEditShotModal(scene.id, shot)}
                                              className="p-1 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                                              title={`Edit Shot ${cleanShotNum}`}
                                              aria-label={`Edit Shot ${cleanShotNum}`}
                                            >
                                              <Edit3 className="w-3 h-3" />
                                            </button>
                                          )}
                                          {canDuplicate && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleDuplicateShot(scene.id, shot)
                                              }
                                              className="p-1 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                                              title={`Duplicate Shot ${cleanShotNum}`}
                                              aria-label={`Duplicate Shot ${cleanShotNum}`}
                                            >
                                              <Copy className="w-3 h-3" />
                                            </button>
                                          )}
                                          {canDelete && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setDeleteConfirmState({
                                                  kind: 'shot-item',
                                                  sceneId: scene.id,
                                                  sceneNumber: scene.sceneNumber,
                                                  shotId: shot.id,
                                                  shotIdentifier: cleanShotNum,
                                                  actionPreview: shot.actionDescription,
                                                })
                                              }
                                              className="p-1 rounded bg-[#FFEBE6] border border-[#FFBDAD] text-[#BF2600] hover:bg-[#DE350B] hover:text-white transition-colors cursor-pointer"
                                              title={`Delete Shot ${cleanShotNum}`}
                                              aria-label={`Delete Shot ${cleanShotNum}`}
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  {/* 16:9 WIDESCREEN STORYBOARD FRAME AREA */}
                                  <div className="relative aspect-video w-full bg-[#091E42] border-b border-[var(--border)] overflow-hidden group">
                                    {hasFrame ? (
                                      <>
                                        <img
                                          src={shot.storyboardImageUrl}
                                          alt={`Storyboard Frame for Shot ${cleanShotNum}`}
                                          className="w-full h-full object-contain bg-[#091E42]"
                                        />
                                        {canEdit && (
                                          <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/85 via-black/50 to-transparent flex items-center justify-between gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                            <div className="flex items-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleTriggerQuickFrameUpload(
                                                    scene.id,
                                                    shot.id,
                                                    cleanShotNum
                                                  )
                                                }
                                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0052CC] hover:bg-[#0747A6] text-white text-[10px] font-bold cursor-pointer shadow-xs"
                                              >
                                                <Upload className="w-3 h-3" />
                                                Replace Photo
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openStoryboardStudio(
                                                    scene.id,
                                                    scene.sceneNumber,
                                                    shot,
                                                    'sketch'
                                                  )
                                                }
                                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/90 hover:bg-white text-[#091E42] text-[10px] font-bold cursor-pointer shadow-xs"
                                              >
                                                <PenTool className="w-3 h-3" />
                                                Sketch / Presets
                                              </button>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleInlineShotUpdate(scene.id, shot.id, {
                                                  storyboardImageUrl: '',
                                                  storyboardUpdatedAt: undefined,
                                                })
                                              }
                                              className="p-1 rounded bg-[#DE350B] hover:bg-[#BF2600] text-white text-[10px] font-bold cursor-pointer"
                                              title={`Remove frame from Shot ${cleanShotNum}`}
                                              aria-label={`Remove frame from Shot ${cleanShotNum}`}
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                      </>
                                    ) : (
                                      <div
                                        className="w-full h-full flex flex-col items-center justify-center p-4 text-center"
                                        style={{
                                          backgroundColor: 'var(--bg-subtle)',
                                          backgroundImage:
                                            'linear-gradient(to right, rgba(0,82,204,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,82,204,0.08) 1px, transparent 1px)',
                                          backgroundSize: '33.33% 33.33%',
                                        }}
                                      >
                                        <div className="w-9 h-9 rounded-full bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center mb-1.5">
                                          <ImageIcon className="w-4 h-4" />
                                        </div>
                                        <div className="text-[11px] font-extrabold text-[var(--txt)]">
                                          16:9 Storyboard Frame &bull; Shot {cleanShotNum}
                                        </div>
                                        <div className="text-[10px] text-[var(--txt-muted)] mt-0.5 mb-2.5">
                                          Attach a reference photo, blocking preset, or freehand sketch
                                        </div>
                                        {canEdit && (
                                          <div className="flex items-center justify-center gap-2 flex-wrap">
                                            <button
                                              type="button"
                                              data-testid={`upload-frame-btn-${cleanShotNum}`}
                                              onClick={() =>
                                                handleTriggerQuickFrameUpload(
                                                  scene.id,
                                                  shot.id,
                                                  cleanShotNum
                                                )
                                              }
                                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
                                            >
                                              <Upload className="w-3 h-3" />
                                              + Upload Frame
                                            </button>
                                            <button
                                              type="button"
                                              data-testid={`sketch-frame-btn-${cleanShotNum}`}
                                              onClick={() =>
                                                openStoryboardStudio(
                                                  scene.id,
                                                  scene.sceneNumber,
                                                  shot,
                                                  'upload'
                                                )
                                              }
                                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] hover:border-[#0052CC] border border-[var(--border)] text-[var(--txt)] text-[11px] font-bold cursor-pointer"
                                            >
                                              <PenTool className="w-3 h-3 text-[#0052CC]" />
                                              Sketch / Presets
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {/* Cinematography Specs Grid inside Storyboard Card */}
                                  <div className="p-3 space-y-2.5">
                                    {canEdit ? (
                                      <div className="grid grid-cols-2 gap-1.5">
                                        <select
                                          value={shot.shotSize || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              shotSize: e.target.value,
                                            })
                                          }
                                          aria-label={`Storyboard Shot Size for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">Size: Unassigned</option>
                                          {SHOT_SIZE_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={shot.cameraAngle || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              cameraAngle: e.target.value,
                                            })
                                          }
                                          aria-label={`Storyboard Camera Angle for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">Angle: Unassigned</option>
                                          {CAMERA_ANGLE_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={shot.movementRig || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              movementRig: e.target.value,
                                            })
                                          }
                                          aria-label={`Storyboard Movement for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">Move: Unassigned</option>
                                          {CAMERA_MOVEMENT_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={shot.lens || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              lens: e.target.value,
                                            })
                                          }
                                          aria-label={`Storyboard Lens for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">Lens: Unassigned</option>
                                          {SHOT_LENS_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={shot.focus || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              focus: e.target.value,
                                            })
                                          }
                                          aria-label={`Storyboard Focus for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">Focus: Unassigned</option>
                                          {SHOT_FOCUS_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={shot.fps || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              fps: e.target.value,
                                            })
                                          }
                                          aria-label={`Storyboard FPS for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">FPS: Unassigned</option>
                                          {SHOT_FPS_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    ) : (
                                      <div className="flex flex-wrap gap-1.5 text-[11px] text-[var(--txt-2)]">
                                        <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">
                                          {formatShotSizeAndAngleDisplay(shot)}
                                        </span>
                                        <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">
                                          {formatMovementAndRigDisplay(shot)}
                                        </span>
                                        <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">
                                          {formatLensAndFpsDisplay(shot)}
                                        </span>
                                        <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">
                                          Focus: {formatShotFocusDisplay(shot)}
                                        </span>
                                      </div>
                                    )}

                                    {/* Characters */}
                                    {(shot.characters || []).length > 0 && (
                                      <div className="flex flex-wrap gap-1">
                                        {shot.characters.map((ch) => (
                                          <span
                                            key={ch}
                                            className="px-2 py-0.5 rounded bg-[#EAE6FF] text-[#403294] text-[10px] font-bold"
                                          >
                                            {ch}
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    {/* Action & Visual Description */}
                                    <div className="text-xs text-[var(--txt)] leading-relaxed line-clamp-3">
                                      {renderFormattedActionSegment(shot.actionDescription)}
                                    </div>

                                    {/* Enabled Optional Columns in Storyboard Grid View */}
                                    {enabledOptionalColumnDefs.length > 0 && (
                                      <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                                          Custom Columns
                                        </div>
                                        <div className="grid grid-cols-1 gap-1.5">
                                          {enabledOptionalColumnDefs.map((col) => {
                                            if (col.key === 'status') {
                                              const st = shot.status || 'Pending';
                                              return (
                                                <div
                                                  key={col.key}
                                                  className="flex items-center justify-between gap-2 text-[11px]"
                                                >
                                                  <span className="font-semibold text-[var(--txt-muted)]">
                                                    {col.label}:
                                                  </span>
                                                  <select
                                                    disabled={!canEdit}
                                                    value={st}
                                                    onChange={(e) =>
                                                      handleInlineShotUpdate(scene.id, shot.id, {
                                                        status: e.target.value as ShotStatusType,
                                                      })
                                                    }
                                                    className="px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] font-bold text-[var(--txt)]"
                                                  >
                                                    {SHOT_STATUS_OPTIONS.map((opt) => (
                                                      <option key={opt} value={opt}>
                                                        {opt}
                                                      </option>
                                                    ))}
                                                  </select>
                                                </div>
                                              );
                                            }
                                            if (col.key === 'cameraUnit') {
                                              const unitVal = shot.cameraUnit || '';
                                              return (
                                                <div
                                                  key={col.key}
                                                  className="flex items-center justify-between gap-2 text-[11px]"
                                                >
                                                  <span className="font-semibold text-[var(--txt-muted)] shrink-0">
                                                    {col.label}:
                                                  </span>
                                                  {canEdit ? (
                                                    <div className="flex items-center gap-1 flex-1 min-w-0">
                                                      <select
                                                        value={
                                                          SHOT_CAMERA_UNIT_OPTIONS.includes(
                                                            unitVal as (typeof SHOT_CAMERA_UNIT_OPTIONS)[number]
                                                          )
                                                            ? unitVal
                                                            : ''
                                                        }
                                                        onChange={(e) => {
                                                          if (e.target.value) {
                                                            handleInlineShotUpdate(
                                                              scene.id,
                                                              shot.id,
                                                              { cameraUnit: e.target.value }
                                                            );
                                                          }
                                                        }}
                                                        className="w-20 px-1.5 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)] shrink-0"
                                                      >
                                                        <option value="">Preset</option>
                                                        {SHOT_CAMERA_UNIT_OPTIONS.map((opt) => (
                                                          <option key={opt} value={opt}>
                                                            {opt}
                                                          </option>
                                                        ))}
                                                      </select>
                                                      <input
                                                        type="text"
                                                        value={unitVal}
                                                        onChange={(e) =>
                                                          handleInlineShotUpdate(
                                                            scene.id,
                                                            shot.id,
                                                            { cameraUnit: e.target.value }
                                                          )
                                                        }
                                                        placeholder="A-Cam..."
                                                        className="w-full px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                                      />
                                                    </div>
                                                  ) : (
                                                    <span className="font-medium text-[var(--txt)] truncate">
                                                      {unitVal || '—'}
                                                    </span>
                                                  )}
                                                </div>
                                              );
                                            }
                                            const val = shot[col.key] || '';
                                            return (
                                              <div
                                                key={col.key}
                                                className="flex items-center justify-between gap-2 text-[11px]"
                                              >
                                                <span className="font-semibold text-[var(--txt-muted)] shrink-0">
                                                  {col.label}:
                                                </span>
                                                {canEdit ? (
                                                  <input
                                                    type="text"
                                                    value={val}
                                                    onChange={(e) =>
                                                      handleInlineShotUpdate(scene.id, shot.id, {
                                                        [col.key]: e.target.value,
                                                      })
                                                    }
                                                    placeholder={
                                                      col.key === 'estSetupTime'
                                                        ? 'e.g. 20m'
                                                        : `Add ${col.label}...`
                                                    }
                                                    className="flex-1 min-w-0 px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                                  />
                                                ) : (
                                                  <span className="font-medium text-[var(--txt)] truncate">
                                                    {val || '—'}
                                                  </span>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}

                                    {/* Optional Frame Caption Note */}
                                    {shot.storyboardCaption && (
                                      <div className="px-2 py-1 rounded bg-[#DEEBFF]/40 border border-[#B3D4FF] text-[11px] text-[#0052CC] font-medium">
                                        <strong>Frame Note:</strong> {shot.storyboardCaption}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <>
                          {/* ── MOBILE COMPACT SHOT CARDS IN TABLE VIEW (< 768px ONLY; No Horizontal Table Scrolling) ── */}
                          <div
                            data-testid="mobile-shot-table-cards"
                            className="md:hidden divide-y divide-[var(--border)]"
                          >
                            {scene.shots.map((shot) => {
                              const realIndexInFullScene = fullScene.shots.findIndex(
                                (s) => s.id === shot.id
                              );
                              const cleanShotNum = formatShotIdentifier(
                                scene.sceneNumber,
                                shot.shotIndex || realIndexInFullScene + 1
                              );
                              const sizeAngleSummary = formatShotSizeAndAngleDisplay(shot);
                              const moveRigSummary = formatMovementAndRigDisplay(shot);
                              const lensFpsSummary = formatLensAndFpsDisplay(shot);
                              const hasFrame = Boolean(
                                (shot.storyboardImageUrl || '').trim()
                              );
                              const st = shot.status || 'Pending';
                              const badgeColors =
                                st === 'Completed'
                                  ? 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]'
                                  : st === 'Shot'
                                  ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                  : st === 'Planned'
                                  ? 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]'
                                  : 'bg-[var(--bg-subtle)] text-[var(--txt-muted)] border-[var(--border)]';

                              return (
                                <div
                                  key={`mob-card-${shot.id}`}
                                  data-testid={`mobile-shot-card-${cleanShotNum}`}
                                  className="p-3 bg-[var(--bg-card)] space-y-2.5"
                                >
                                  {/* Row 1: Shot #, Source badge, Status selector & Quick Actions */}
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="px-2 py-0.5 rounded bg-[#091E42] text-white font-mono text-xs font-extrabold">
                                        Shot {cleanShotNum}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                          shot.sourceType === 'dialogue'
                                            ? 'bg-[#EAE6FF] text-[#403294]'
                                            : shot.sourceType === 'manual'
                                            ? 'bg-[#FFEBE6] text-[#BF2600]'
                                            : 'bg-[#E3FCEF] text-[#006644]'
                                        }`}
                                      >
                                        {shot.sourceType === 'dialogue'
                                          ? 'Dialogue'
                                          : shot.sourceType === 'manual'
                                          ? 'Manual'
                                          : 'Action'}
                                      </span>
                                      <select
                                        disabled={!canEdit}
                                        value={st}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            status: e.target.value as ShotStatusType,
                                          })
                                        }
                                        aria-label={`Mobile Status for Shot ${cleanShotNum}`}
                                        className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${badgeColors}`}
                                      >
                                        {SHOT_STATUS_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    {(canEdit || canDuplicate || canDelete) && (
                                      <div className="flex items-center gap-1 shrink-0">
                                        {canEdit && (
                                          <button
                                            type="button"
                                            onClick={() => openEditShotModal(scene.id, shot)}
                                            className="p-1.5 rounded bg-[var(--bg-subtle)] text-[var(--txt)] border border-[var(--border)] cursor-pointer"
                                            title="Edit Shot"
                                            aria-label={`Mobile Edit Shot ${cleanShotNum}`}
                                          >
                                            <Edit3 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                        {canDuplicate && (
                                          <button
                                            type="button"
                                            onClick={() => handleDuplicateShot(scene.id, shot)}
                                            className="p-1.5 rounded bg-[var(--bg-subtle)] text-[var(--txt)] border border-[var(--border)] cursor-pointer"
                                            title="Duplicate Shot"
                                            aria-label={`Mobile Duplicate Shot ${cleanShotNum}`}
                                          >
                                            <Copy className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                        {canDelete && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setDeleteConfirmState({
                                                kind: 'shot-item',
                                                sceneId: scene.id,
                                                sceneNumber: scene.sceneNumber,
                                                shotId: shot.id,
                                                shotIdentifier: cleanShotNum,
                                                actionPreview: shot.actionDescription,
                                              })
                                            }
                                            className="p-1.5 rounded bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] cursor-pointer"
                                            title={`Delete Shot ${cleanShotNum}`}
                                            aria-label={`Mobile Delete Shot ${cleanShotNum}`}
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {/* Row 2: Compact Camera Specs Strip (Interactive Inline Selectors on Mobile when canEdit, Labeled Badges when Read-Only) */}
                                  {canEdit ? (
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <select
                                        value={shot.shotSize || ''}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            shotSize: e.target.value,
                                          })
                                        }
                                        aria-label={`Mobile Shot Size for ${cleanShotNum}`}
                                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                      >
                                        <option value="">Size: Unassigned</option>
                                        {SHOT_SIZE_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                      <select
                                        value={shot.cameraAngle || ''}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            cameraAngle: e.target.value,
                                          })
                                        }
                                        aria-label={`Mobile Camera Angle for ${cleanShotNum}`}
                                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                      >
                                        <option value="">Angle: Unassigned</option>
                                        {CAMERA_ANGLE_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                      <select
                                        value={shot.movementRig || ''}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            movementRig: e.target.value,
                                          })
                                        }
                                        aria-label={`Mobile Camera Movement for ${cleanShotNum}`}
                                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                      >
                                        <option value="">Move: Unassigned</option>
                                        {CAMERA_MOVEMENT_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                      <select
                                        value={shot.lens || ''}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            lens: e.target.value,
                                          })
                                        }
                                        aria-label={`Mobile Lens for ${cleanShotNum}`}
                                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                      >
                                        <option value="">Lens: Unassigned</option>
                                        {SHOT_LENS_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                      <select
                                        value={shot.focus || ''}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            focus: e.target.value,
                                          })
                                        }
                                        aria-label={`Mobile Focus for ${cleanShotNum}`}
                                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                      >
                                        <option value="">Focus: Unassigned</option>
                                        {SHOT_FOCUS_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                      <select
                                        value={shot.fps || ''}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            fps: e.target.value,
                                          })
                                        }
                                        aria-label={`Mobile FPS for ${cleanShotNum}`}
                                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                      >
                                        <option value="">FPS: Unassigned</option>
                                        {SHOT_FPS_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap gap-1.5 text-[11px] font-medium text-[var(--txt-2)]">
                                      <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">
                                        Size/Angle: {sizeAngleSummary}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">
                                        Move: {moveRigSummary}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">
                                        Lens/FPS: {lensFpsSummary}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">
                                        Focus: {formatShotFocusDisplay(shot)}
                                      </span>
                                    </div>
                                  )}

                                  {/* Row 3: Characters */}
                                  {(shot.characters || []).length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {shot.characters.map((ch) => (
                                        <span
                                          key={ch}
                                          className="px-2 py-0.5 rounded bg-[#EAE6FF] text-[#403294] text-[10px] font-bold"
                                        >
                                          {ch}
                                        </span>
                                      ))}
                                    </div>
                                  )}

                                  {/* Row 4: Action & Visual Description + Optional Frame Thumbnail */}
                                  <div className="flex items-start justify-between gap-2.5">
                                    <div className="text-xs text-[var(--txt)] leading-relaxed flex-1 min-w-0">
                                      {renderFormattedActionSegment(shot.actionDescription)}
                                    </div>
                                    {hasFrame ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openStoryboardStudio(
                                            scene.id,
                                            scene.sceneNumber,
                                            shot,
                                            'upload'
                                          )
                                        }
                                        className="w-20 aspect-video rounded-md overflow-hidden border border-[var(--border)] shrink-0 cursor-pointer"
                                        title={`Edit Frame for Shot ${cleanShotNum}`}
                                      >
                                        <img
                                          src={shot.storyboardImageUrl}
                                          alt={`Shot ${cleanShotNum}`}
                                          className="w-full h-full object-cover"
                                        />
                                      </button>
                                    ) : (
                                      canEdit && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            openStoryboardStudio(
                                              scene.id,
                                              scene.sceneNumber,
                                              shot,
                                              'upload'
                                            )
                                          }
                                          className="px-2 py-1 rounded-md border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] text-[10px] font-bold text-[#0052CC] flex items-center gap-1 shrink-0 cursor-pointer"
                                        >
                                          <ImageIcon className="w-3 h-3" />
                                          <span>+ Frame</span>
                                        </button>
                                      )
                                    )}
                                  </div>

                                  {/* Row 5: Enabled Optional Columns in Mobile Table Cards */}
                                  {enabledOptionalColumnDefs.length > 0 && (
                                    <div className="pt-2 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                      {enabledOptionalColumnDefs.map((col) => {
                                        if (col.key === 'status') {
                                          return null; // Status is already in Row 1 of mobile card
                                        }
                                        if (col.key === 'cameraUnit') {
                                          const unitVal = shot.cameraUnit || '';
                                          return (
                                            <div
                                              key={col.key}
                                              className="flex items-center justify-between gap-2 text-[11px]"
                                            >
                                              <span className="font-semibold text-[var(--txt-muted)] shrink-0">
                                                {col.label}:
                                              </span>
                                              {canEdit ? (
                                                <div className="flex items-center gap-1 flex-1 min-w-0">
                                                  <select
                                                    value={
                                                      SHOT_CAMERA_UNIT_OPTIONS.includes(
                                                        unitVal as (typeof SHOT_CAMERA_UNIT_OPTIONS)[number]
                                                      )
                                                        ? unitVal
                                                        : ''
                                                    }
                                                    onChange={(e) => {
                                                      if (e.target.value) {
                                                        handleInlineShotUpdate(
                                                          scene.id,
                                                          shot.id,
                                                          { cameraUnit: e.target.value }
                                                        );
                                                      }
                                                    }}
                                                    aria-label={`Mobile Camera Unit Preset for ${cleanShotNum}`}
                                                    className="w-24 px-1.5 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)] shrink-0"
                                                  >
                                                    <option value="">Preset</option>
                                                    {SHOT_CAMERA_UNIT_OPTIONS.map((opt) => (
                                                      <option key={opt} value={opt}>
                                                        {opt}
                                                      </option>
                                                    ))}
                                                  </select>
                                                  <input
                                                    type="text"
                                                    value={unitVal}
                                                    onChange={(e) =>
                                                      handleInlineShotUpdate(scene.id, shot.id, {
                                                        cameraUnit: e.target.value,
                                                      })
                                                    }
                                                    placeholder="e.g. A-Cam"
                                                    className="flex-1 min-w-0 px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                                  />
                                                </div>
                                              ) : (
                                                <span className="font-medium text-[var(--txt)] truncate">
                                                  {unitVal || '—'}
                                                </span>
                                              )}
                                            </div>
                                          );
                                        }
                                        const val = shot[col.key] || '';
                                        return (
                                          <div
                                            key={col.key}
                                            className="flex items-center justify-between gap-2 text-[11px]"
                                          >
                                            <span className="font-semibold text-[var(--txt-muted)] shrink-0">
                                              {col.label}:
                                            </span>
                                            {canEdit ? (
                                              <input
                                                type="text"
                                                value={val}
                                                onChange={(e) =>
                                                  handleInlineShotUpdate(scene.id, shot.id, {
                                                    [col.key]: e.target.value,
                                                  })
                                                }
                                                placeholder={
                                                  col.key === 'estSetupTime'
                                                    ? 'e.g. 20m'
                                                    : `Add ${col.label}...`
                                                }
                                                className="flex-1 min-w-0 px-2 py-0.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                              />
                                            ) : (
                                              <span className="font-medium text-[var(--txt)] truncate">
                                                {val || '—'}
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* ── SECTION 4B: DESKTOP SHOT LIST TABLE (7 DEFAULT COLUMNS + ENABLED OPTIONAL COLUMNS) ── */}
                          <div className="hidden md:block overflow-x-auto">
                            <table className="w-full min-w-[1140px] border-collapse text-left">
                              <thead>
                              <tr className="bg-[var(--bg)] border-b border-[var(--border)] text-[11px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                                <th className="py-2.5 px-3 min-w-[140px] w-40">Shot # &amp; Frame</th>
                                <th className="py-2.5 px-3 min-w-[165px] w-48">Shot Size &amp; Angle</th>
                                <th className="py-2.5 px-3 min-w-[155px] w-44">Movement &amp; Rig</th>
                                <th className="py-2.5 px-3 min-w-[155px] w-44">Lens &amp; FPS</th>
                                <th className="py-2.5 px-3 min-w-[145px] w-40">Focus</th>
                                <th className="py-2.5 px-3 min-w-[140px] w-40">Characters</th>
                                <th className="py-2.5 px-3 min-w-[260px]">
                                  Action &amp; Visual Description
                                </th>
                                {enabledOptionalColumnDefs.map((col) => (
                                  <th key={col.key} className="py-2.5 px-3 min-w-[155px] w-40">
                                    {col.label}
                                  </th>
                                ))}
                                {canEdit && (
                                  <th className="py-2.5 px-3 min-w-[135px] w-36 text-right">Actions</th>
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)] text-xs">
                              {scene.shots.map((shot) => {
                                const realIndexInFullScene = fullScene.shots.findIndex(
                                  (s) => s.id === shot.id
                                );
                                const cleanShotNum = formatShotIdentifier(
                                  scene.sceneNumber,
                                  shot.shotIndex || realIndexInFullScene + 1
                                );
                                const sizeAngleSummary = formatShotSizeAndAngleDisplay(shot);
                                const moveRigSummary = formatMovementAndRigDisplay(shot);
                                const lensFpsSummary = formatLensAndFpsDisplay(shot);
                                const focusSummary = formatShotFocusDisplay(shot);
                                const hasFrame = Boolean(
                                  (shot.storyboardImageUrl || '').trim()
                                );

                                return (
                                  <tr
                                    key={shot.id}
                                    draggable={canEdit && !filtersAreActive}
                                    onDragStart={() =>
                                      setDraggedShotInfo({
                                        sceneId: scene.id,
                                        shotIndex: realIndexInFullScene,
                                      })
                                    }
                                    onDragOver={(e) => {
                                      if (
                                        draggedShotInfo &&
                                        draggedShotInfo.sceneId === scene.id
                                      ) {
                                        e.preventDefault();
                                      }
                                    }}
                                    onDrop={() => {
                                      if (
                                        draggedShotInfo &&
                                        draggedShotInfo.sceneId === scene.id &&
                                        draggedShotInfo.shotIndex !== realIndexInFullScene
                                      ) {
                                        handleMoveShot(
                                          scene.id,
                                          draggedShotInfo.shotIndex,
                                          realIndexInFullScene
                                        );
                                      }
                                      setDraggedShotInfo(null);
                                    }}
                                    className="hover:bg-[var(--bg-hover)]/60 transition-colors align-top"
                                  >
                                    {/* COLUMN 1: Scene Number, Sequential Shot Identifier & Compact 16:9 Storyboard Frame */}
                                    <td className="py-3 px-3 whitespace-nowrap">
                                      <div className="flex items-center gap-1.5">
                                        {canEdit && !filtersAreActive && (
                                          <span title="Drag to reorder shot within scene">
                                            <GripVertical className="w-3.5 h-3.5 text-[var(--txt-muted)] cursor-grab shrink-0" />
                                          </span>
                                        )}
                                        <span className="px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] font-extrabold text-xs">
                                          {cleanShotNum}
                                        </span>
                                      </div>
                                      <div className="mt-1.5 flex items-center gap-1">
                                        <span
                                          className={`px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase ${
                                            shot.sourceType === 'dialogue'
                                              ? 'bg-[#EAE6FF] text-[#403294]'
                                              : shot.sourceType === 'manual'
                                              ? 'bg-[#E3FCEF] text-[#006644]'
                                              : 'bg-[var(--bg-subtle)] text-[var(--txt-muted)]'
                                          }`}
                                        >
                                          {shot.sourceType}
                                        </span>
                                        {canEdit && (
                                          <div className="inline-flex items-center gap-0.5 ml-1">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleMoveShot(
                                                  scene.id,
                                                  realIndexInFullScene,
                                                  realIndexInFullScene - 1
                                                )
                                              }
                                              disabled={realIndexInFullScene <= 0}
                                              title="Move Shot Up"
                                              className="p-0.5 rounded hover:bg-[var(--bg-subtle)] disabled:opacity-30 text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
                                            >
                                              <ArrowUp className="w-3 h-3" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleMoveShot(
                                                  scene.id,
                                                  realIndexInFullScene,
                                                  realIndexInFullScene + 1
                                                )
                                              }
                                              disabled={
                                                realIndexInFullScene >=
                                                fullScene.shots.length - 1
                                              }
                                              title="Move Shot Down"
                                              className="p-0.5 rounded hover:bg-[var(--bg-subtle)] disabled:opacity-30 text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
                                            >
                                              <ArrowDown className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                      </div>

                                      {/* Per-Shot Storyboard Frame Thumbnail / Attach Button in Table View */}
                                      <div className="mt-2">
                                        {hasFrame ? (
                                          <div className="relative w-28 aspect-video rounded border border-[#0052CC]/50 overflow-hidden bg-[#091E42] group">
                                            <img
                                              src={shot.storyboardImageUrl}
                                              alt={`Frame ${cleanShotNum}`}
                                              onClick={() =>
                                                openStoryboardStudio(
                                                  scene.id,
                                                  scene.sceneNumber,
                                                  shot,
                                                  'upload'
                                                )
                                              }
                                              className="w-full h-full object-cover cursor-pointer"
                                            />
                                            {canEdit && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openStoryboardStudio(
                                                    scene.id,
                                                    scene.sceneNumber,
                                                    shot,
                                                    'upload'
                                                  )
                                                }
                                                className="absolute inset-x-0 bottom-0 bg-black/75 text-white text-[9px] font-bold py-0.5 text-center cursor-pointer"
                                              >
                                                Edit Frame
                                              </button>
                                            )}
                                          </div>
                                        ) : (
                                          canEdit && (
                                            <button
                                              type="button"
                                              data-testid={`table-attach-frame-${cleanShotNum}`}
                                              onClick={() =>
                                                openStoryboardStudio(
                                                  scene.id,
                                                  scene.sceneNumber,
                                                  shot,
                                                  'upload'
                                                )
                                              }
                                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-dashed border-[var(--border)] hover:border-[#0052CC] bg-[var(--bg-subtle)] text-[10px] font-bold text-[var(--txt-2)] hover:text-[#0052CC] transition-colors cursor-pointer"
                                              title={`Attach Storyboard Sketch or Photo to Shot ${cleanShotNum}`}
                                            >
                                              <ImageIcon className="w-3 h-3 text-[#0052CC]" />
                                              + Storyboard Frame
                                            </button>
                                          )
                                        )}
                                      </div>
                                    </td>

                                  {/* COLUMN 2: Shot Size & Angle */}
                                  <td className="py-3 px-3 min-w-[165px]">
                                    {(!canEdit || sizeAngleSummary !== SHOT_UNASSIGNED) && (
                                      <div
                                        className={`text-xs font-semibold mb-1.5 ${
                                          sizeAngleSummary === SHOT_UNASSIGNED
                                            ? 'text-[var(--txt-muted)] italic'
                                            : 'text-[#0052CC]'
                                        }`}
                                      >
                                        {sizeAngleSummary}
                                      </div>
                                    )}
                                    {canEdit && (
                                      <div className="space-y-1">
                                        <select
                                          value={shot.shotSize || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              shotSize: e.target.value,
                                            })
                                          }
                                          aria-label={`Shot Size for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">Size: Unassigned</option>
                                          {SHOT_SIZE_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={shot.cameraAngle || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              cameraAngle: e.target.value,
                                            })
                                          }
                                          aria-label={`Camera Angle for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">Angle: Unassigned</option>
                                          {CAMERA_ANGLE_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    )}
                                  </td>

                                  {/* COLUMN 3: Movement & Rig */}
                                  <td className="py-3 px-3 min-w-[155px]">
                                    {(!canEdit || moveRigSummary !== SHOT_UNASSIGNED) && (
                                      <div
                                        className={`text-xs font-semibold mb-1.5 ${
                                          moveRigSummary === SHOT_UNASSIGNED
                                            ? 'text-[var(--txt-muted)] italic'
                                            : 'text-[#0052CC]'
                                        }`}
                                      >
                                        {moveRigSummary}
                                      </div>
                                    )}
                                    {canEdit && (
                                      <select
                                        value={shot.movementRig || ''}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            movementRig: e.target.value,
                                          })
                                        }
                                        aria-label={`Camera Movement for ${cleanShotNum}`}
                                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                      >
                                        <option value="">Move: Unassigned</option>
                                        {CAMERA_MOVEMENT_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    )}
                                  </td>

                                  {/* COLUMN 4: Lens & FPS */}
                                  <td className="py-3 px-3 min-w-[155px]">
                                    {(!canEdit || lensFpsSummary !== SHOT_UNASSIGNED) && (
                                      <div
                                        className={`text-xs font-semibold mb-1.5 ${
                                          lensFpsSummary === SHOT_UNASSIGNED
                                            ? 'text-[var(--txt-muted)] italic'
                                            : 'text-[#0052CC]'
                                        }`}
                                      >
                                        {lensFpsSummary}
                                      </div>
                                    )}
                                    {canEdit && (
                                      <div className="space-y-1">
                                        <select
                                          value={shot.lens || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              lens: e.target.value,
                                            })
                                          }
                                          aria-label={`Lens for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">Lens: Unassigned</option>
                                          {SHOT_LENS_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={shot.fps || ''}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              fps: e.target.value,
                                            })
                                          }
                                          aria-label={`Frame Rate for ${cleanShotNum}`}
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                        >
                                          <option value="">FPS: Unassigned</option>
                                          {SHOT_FPS_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    )}
                                  </td>

                                  {/* COLUMN 5: Focus */}
                                  <td className="py-3 px-3 min-w-[145px]">
                                    {(!canEdit || focusSummary !== SHOT_UNASSIGNED) && (
                                      <div
                                        className={`text-xs font-semibold mb-1.5 ${
                                          focusSummary === SHOT_UNASSIGNED
                                            ? 'text-[var(--txt-muted)] italic'
                                            : 'text-[#0052CC]'
                                        }`}
                                      >
                                        {focusSummary}
                                      </div>
                                    )}
                                    {canEdit && (
                                      <select
                                        value={shot.focus || ''}
                                        onChange={(e) =>
                                          handleInlineShotUpdate(scene.id, shot.id, {
                                            focus: e.target.value,
                                          })
                                        }
                                        aria-label={`Focus for ${cleanShotNum}`}
                                        className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)]"
                                      >
                                        <option value="">Focus: Unassigned</option>
                                        {SHOT_FOCUS_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    )}
                                  </td>

                                  {/* COLUMN 6: Characters */}
                                  <td className="py-3 px-3">
                                    <div className="flex flex-wrap gap-1">
                                      {(shot.characters || []).length === 0 ? (
                                        <span className="text-[11px] italic text-[var(--txt-muted)]">
                                          None assigned
                                        </span>
                                      ) : (
                                        shot.characters.map((ch) => (
                                          <span
                                            key={ch}
                                            className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)] text-[11px] font-semibold text-[var(--txt)]"
                                          >
                                            {ch}
                                          </span>
                                        ))
                                      )}
                                    </div>
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => openEditShotModal(scene.id, shot)}
                                        className="mt-1.5 text-[11px] font-semibold text-[#0052CC] hover:underline cursor-pointer"
                                      >
                                        Edit Characters
                                      </button>
                                    )}
                                  </td>

                                  {/* COLUMN 7: Action & Visual Description */}
                                  <td className="py-3 px-3">
                                    <div className="text-xs text-[var(--txt)] leading-relaxed whitespace-pre-wrap">
                                      {renderFormattedActionSegment(shot.actionDescription)}
                                    </div>
                                    {shot.originalScreenplayText &&
                                      shot.originalScreenplayText !==
                                        shot.actionDescription && (
                                        <div className="mt-1.5 p-1.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)] text-[10px] text-[var(--txt-muted)]">
                                          <strong>Original Screenplay:</strong>{' '}
                                          {renderFormattedActionSegment(
                                            shot.originalScreenplayText
                                          )}
                                        </div>
                                      )}
                                  </td>

                                  {/* OPTIONAL COLUMNS (Section 8 — Only rendered when enabled) */}
                                  {enabledOptionalColumnDefs.map((col) => {
                                    if (col.key === 'status') {
                                      const st = shot.status || 'Pending';
                                      const badgeColors =
                                        st === 'Completed'
                                          ? 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]'
                                          : st === 'Shot'
                                          ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                          : st === 'Planned'
                                          ? 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]'
                                          : 'bg-[var(--bg-subtle)] text-[var(--txt-muted)] border-[var(--border)]';
                                      return (
                                        <td key={col.key} className="py-3 px-3">
                                          <select
                                            disabled={!canEdit}
                                            value={st}
                                            onChange={(e) =>
                                              handleInlineShotUpdate(scene.id, shot.id, {
                                                status: e.target.value as ShotStatusType,
                                              })
                                            }
                                            className={`w-full px-2 py-1 rounded border text-xs font-bold ${badgeColors}`}
                                          >
                                            {SHOT_STATUS_OPTIONS.map((opt) => (
                                              <option key={opt} value={opt}>
                                                {opt}
                                              </option>
                                            ))}
                                          </select>
                                        </td>
                                      );
                                    }

                                    if (col.key === 'cameraUnit') {
                                      const unitVal = shot.cameraUnit || '';
                                      return (
                                        <td key={col.key} className="py-3 px-3 min-w-[155px]">
                                          <select
                                            disabled={!canEdit}
                                            value={
                                              SHOT_CAMERA_UNIT_OPTIONS.includes(
                                                unitVal as (typeof SHOT_CAMERA_UNIT_OPTIONS)[number]
                                              )
                                                ? unitVal
                                                : unitVal
                                                ? '__custom__'
                                                : ''
                                            }
                                            onChange={(e) => {
                                              const v = e.target.value;
                                              if (v === '__custom__') return;
                                              handleInlineShotUpdate(scene.id, shot.id, {
                                                cameraUnit: v,
                                              });
                                            }}
                                            aria-label={`Camera / Unit for ${cleanShotNum}`}
                                            className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-[11px] text-[var(--txt)] mb-1"
                                          >
                                            <option value="">Unit: Unassigned</option>
                                            {SHOT_CAMERA_UNIT_OPTIONS.map((opt) => (
                                              <option key={opt} value={opt}>
                                                {opt}
                                              </option>
                                            ))}
                                            {unitVal &&
                                              !SHOT_CAMERA_UNIT_OPTIONS.includes(
                                                unitVal as (typeof SHOT_CAMERA_UNIT_OPTIONS)[number]
                                              ) && (
                                                <option value="__custom__">
                                                  Custom: {unitVal}
                                                </option>
                                              )}
                                          </select>
                                          <input
                                            type="text"
                                            disabled={!canEdit}
                                            value={unitVal}
                                            onChange={(e) =>
                                              handleInlineShotUpdate(scene.id, shot.id, {
                                                cameraUnit: e.target.value,
                                              })
                                            }
                                            placeholder="A-Cam, B-Cam..."
                                            className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] placeholder:text-[var(--txt-muted)]"
                                          />
                                        </td>
                                      );
                                    }

                                    const fieldVal = shot[col.key] || '';
                                    return (
                                      <td key={col.key} className="py-3 px-3">
                                        <input
                                          type="text"
                                          disabled={!canEdit}
                                          value={fieldVal}
                                          onChange={(e) =>
                                            handleInlineShotUpdate(scene.id, shot.id, {
                                              [col.key]: e.target.value,
                                            })
                                          }
                                          placeholder={
                                            col.key === 'estSetupTime'
                                              ? 'e.g. 20m, 45m...'
                                              : `Add ${col.label}...`
                                          }
                                          className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] placeholder:text-[var(--txt-muted)]"
                                        />
                                      </td>
                                    );
                                  })}

                                  {/* ROW ACTIONS: Edit, Duplicate, Insert Below, Delete Shot (with Confirmation Popup) */}
                                  {(canEdit || canCreate || canDuplicate || canDelete) && (
                                    <td className="py-3 px-3 text-right whitespace-nowrap">
                                      <div className="inline-flex items-center gap-1">
                                        {canEdit && (
                                          <button
                                            type="button"
                                            onClick={() => openEditShotModal(scene.id, shot)}
                                            className="p-1.5 rounded bg-[var(--bg-subtle)] hover:bg-[#DEEBFF] hover:text-[#0052CC] text-[var(--txt)] border border-[var(--border)] transition-colors cursor-pointer"
                                            title="Edit Shot Details"
                                            aria-label={`Edit Shot ${cleanShotNum}`}
                                          >
                                            <Edit3 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                        {canDuplicate && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleDuplicateShot(scene.id, shot)
                                            }
                                            className="p-1.5 rounded bg-[var(--bg-subtle)] hover:bg-[#DEEBFF] hover:text-[#0052CC] text-[var(--txt)] border border-[var(--border)] transition-colors cursor-pointer"
                                            title="Duplicate Shot"
                                            aria-label={`Duplicate Shot ${cleanShotNum}`}
                                          >
                                            <Copy className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                        {canCreate && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openAddShotModal(scene.id, shot.id)
                                            }
                                            className="p-1.5 rounded bg-[var(--bg-subtle)] hover:bg-[#DEEBFF] hover:text-[#0052CC] text-[var(--txt)] border border-[var(--border)] transition-colors cursor-pointer"
                                            title="Insert New Shot Below"
                                            aria-label={`Insert Shot Below ${cleanShotNum}`}
                                          >
                                            <CornerDownRight className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                        {canDelete && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setDeleteConfirmState({
                                                kind: 'shot-item',
                                                sceneId: scene.id,
                                                sceneNumber: scene.sceneNumber,
                                                shotId: shot.id,
                                                shotIdentifier: cleanShotNum,
                                                actionPreview: shot.actionDescription,
                                              })
                                            }
                                            className="p-1.5 rounded bg-[#FFEBE6] hover:bg-[#DE350B] text-[#BF2600] hover:text-white border border-[#FFBDAD] transition-colors cursor-pointer"
                                            title={`Delete Shot ${cleanShotNum}`}
                                            aria-label={`Delete Shot ${cleanShotNum}`}
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      </>
                      )}
                    </section>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL 1: SELECT SCREENPLAY & CREATE AUTOMATIC SHOT LIST (Step 2) ── */}
      {autoModalOpen && (
        <div className="fs-anim-backdrop fixed inset-0 z-[100] bg-black/70 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4 overflow-y-auto">
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-xl max-w-lg w-full flex flex-col max-h-[calc(100dvh-2rem)] shadow-2xl overflow-hidden md:my-auto">
            <MobileSheetHandle />
            <div className="shrink-0 px-5 py-4 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--txt)]">
                    Automatic Shot List Generator
                  </h2>
                  <p className="text-[11px] text-[var(--txt-muted)]">
                    Select a screenplay from {project.name} to generate a scene-wise shot list
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAutoModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--txt-muted)] hover:text-[var(--txt)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {screenplays.length === 0 ? (
                <div className="p-4 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-center text-xs text-[var(--txt-muted)]">
                  No screenplays found in this project. Please create or upload a screenplay first.
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-[var(--txt)] mb-2">
                      1. Select Project Screenplay ({screenplays.length} Available)
                    </label>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {screenplays.map((sp) => {
                        const spIdStr = String(sp.id);
                        const isSelected =
                          spIdStr ===
                          (selectedScreenplayForModal
                            ? String(selectedScreenplayForModal.id)
                            : selectedScreenplayIdForGen);
                        const sceneCount = (sp.lines || []).filter(
                          (l) => l.type === 'scene'
                        ).length;
                        const hasExisting = Boolean(shotListsByScreenplay[spIdStr]);
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => setSelectedScreenplayIdForGen(spIdStr)}
                            className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? 'bg-[#DEEBFF]/50 border-[#0052CC] ring-2 ring-[#0052CC]'
                                : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:border-[#0052CC]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-extrabold text-[var(--txt)] truncate">
                                  {sp.name}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[10px] font-bold text-[var(--txt-2)]">
                                  {sp.version || 'WD'}
                                </span>
                                {hasExisting && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#E3FCEF] text-[#006644] text-[10px] font-bold">
                                    Shot List Created
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--txt-2)] mt-0.5">
                                {sceneCount} Scene{sceneCount === 1 ? '' : 's'} &bull;{' '}
                                {(sp.lines || []).length} Script Elements
                              </div>
                            </div>
                            <div
                              className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'bg-[#0052CC] border-[#0052CC] text-white'
                                  : 'border-[var(--border)] bg-[var(--bg-card)]'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected Screenplay Name Display */}
                  {selectedScreenplayForModal && (
                    <div className="p-3 rounded-lg bg-[#DEEBFF] border border-[#B3D4FF] flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0052CC]">
                          Selected Screenplay
                        </div>
                        <div className="text-xs font-extrabold text-[#091E42] mt-0.5">
                          {selectedScreenplayForModal.name}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#0052CC]">
                        Ready to generate
                      </span>
                    </div>
                  )}

                  {/* Preserve manual edits checkbox if shot list already exists */}
                  {selectedScreenplayForModal &&
                    shotListsByScreenplay[String(selectedScreenplayForModal.id)] && (
                      <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={preserveManualOnRegen}
                          onChange={(e) => setPreserveManualOnRegen(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-[#0052CC]"
                        />
                        <div className="text-xs">
                          <div className="font-bold text-[var(--txt)]">
                            Preserve manually assigned cinematography &amp; production details
                          </div>
                          <div className="text-[11px] text-[var(--txt-muted)]">
                            Keeps your existing Shot Sizes, Angles, Lenses, Locations, Shoot Dates, and Manual Shots where scenes/lines match.
                          </div>
                        </div>
                      </label>
                    )}

                  <div className="text-[11px] text-[var(--txt-2)] bg-[var(--bg-subtle)] p-3 rounded-lg border border-[var(--border)] space-y-1">
                    <div className="font-bold text-[var(--txt)]">
                      Screenplay-to-Shot Extraction Rules:
                    </div>
                    <div>
                      &bull; Every individual action paragraph and dialogue block is converted into a separate shot in exact screenplay order.
                    </div>
                    <div>
                      &bull; Cinematography fields (Shot Size, Camera Angle, Movement, Lens, FPS) remain <strong>Not assigned</strong> until you choose them.
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="shrink-0 px-5 py-3.5 bg-[var(--bg-mid)] border-t border-[var(--border)] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAutoModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateAutomaticShotList}
                disabled={!selectedScreenplayForModal}
                style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-50 text-white text-xs font-extrabold shadow-md cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Create Automatic Shot List
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: + ADD SHOT / EDIT SHOT POPUP (Section 6) ── */}
      {shotModalState && activeShotList && (
        <div className="fs-anim-backdrop fixed inset-0 z-50 bg-black/65 flex items-end md:items-center justify-center p-0 md:p-4 overflow-y-auto">
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-xl max-w-2xl w-full overflow-hidden shadow-2xl md:my-auto max-h-[92vh] flex flex-col">
            <MobileSheetHandle />
            <div className="px-5 py-3.5 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center">
                  {shotModalState.mode === 'add' ? (
                    <Plus className="w-4 h-4" />
                  ) : (
                    <Edit3 className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--txt)]">
                    {shotModalState.mode === 'add'
                      ? 'Add Shot — Manual Shot Creation'
                      : `Edit Shot ${modalPreviewShotId}`}
                  </h2>
                  <p className="text-[11px] text-[var(--txt-muted)]">
                    Assigned Shot Identifier:{' '}
                    <strong className="text-[#0052CC]">{modalPreviewShotId}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShotModalState(null)}
                className="p-1 rounded text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* A. Scene Number */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    A. Scene Number
                  </label>
                  <select
                    value={shotModalState.sceneId}
                    onChange={(e) =>
                      setShotModalState((prev) =>
                        prev ? { ...prev, sceneId: e.target.value } : null
                      )
                    }
                    className="w-full px-3 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    {activeShotList.scenes.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        Scene {sc.sceneNumber} – {sc.slugline}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    Assigned Shot #
                  </label>
                  <div className="px-3 py-1.5 rounded bg-[#DEEBFF] text-[#0052CC] font-extrabold text-xs border border-[#B3D4FF]">
                    {modalPreviewShotId}
                  </div>
                </div>
              </div>

              {/* B. Shot Size & Angle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    B1. Shot Size
                  </label>
                  <select
                    value={shotModalState.shotSize}
                    onChange={(e) =>
                      setShotModalState((prev) =>
                        prev ? { ...prev, shotSize: e.target.value } : null
                      )
                    }
                    className="w-full px-3 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="">Not assigned</option>
                    {SHOT_SIZE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    B2. Camera Angle
                  </label>
                  <select
                    value={shotModalState.cameraAngle}
                    onChange={(e) =>
                      setShotModalState((prev) =>
                        prev ? { ...prev, cameraAngle: e.target.value } : null
                      )
                    }
                    className="w-full px-3 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="">Not assigned</option>
                    {CAMERA_ANGLE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* C. Movement & Rig + D. Lens & FPS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    C. Camera Movement &amp; Rig
                  </label>
                  <select
                    value={shotModalState.movementRig}
                    onChange={(e) =>
                      setShotModalState((prev) =>
                        prev ? { ...prev, movementRig: e.target.value } : null
                      )
                    }
                    className="w-full px-3 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="">Not assigned</option>
                    {CAMERA_MOVEMENT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    D1. Lens Selection
                  </label>
                  <select
                    value={shotModalState.lens}
                    onChange={(e) =>
                      setShotModalState((prev) =>
                        prev ? { ...prev, lens: e.target.value } : null
                      )
                    }
                    className="w-full px-3 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="">Not assigned</option>
                    {SHOT_LENS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {shotModalState.lens === 'Custom Lens' && (
                    <input
                      type="text"
                      value={shotModalState.customLens}
                      onChange={(e) =>
                        setShotModalState((prev) =>
                          prev ? { ...prev, customLens: e.target.value } : null
                        )
                      }
                      placeholder="Enter custom lens (e.g. 50mm Anamorphic)"
                      className="mt-1.5 w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    D2. Frame Rate (FPS)
                  </label>
                  <select
                    value={shotModalState.fps}
                    onChange={(e) =>
                      setShotModalState((prev) =>
                        prev ? { ...prev, fps: e.target.value } : null
                      )
                    }
                    className="w-full px-3 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="">Not assigned</option>
                    {SHOT_FPS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {shotModalState.fps === 'Custom FPS' && (
                    <input
                      type="text"
                      value={shotModalState.customFps}
                      onChange={(e) =>
                        setShotModalState((prev) =>
                          prev ? { ...prev, customFps: e.target.value } : null
                        )
                      }
                      placeholder="Enter custom FPS (e.g. 96 FPS)"
                      className="mt-1.5 w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    D3. Focus
                  </label>
                  <select
                    value={shotModalState.focus}
                    onChange={(e) =>
                      setShotModalState((prev) =>
                        prev ? { ...prev, focus: e.target.value } : null
                      )
                    }
                    className="w-full px-3 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="">Not assigned</option>
                    {SHOT_FOCUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* E. Characters */}
              <div>
                <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                  E. Characters in Shot (Select one or multiple, or add manually)
                </label>
                <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {availableFilterOptions.characters.map((ch) => {
                      const isSelected = shotModalState.characters.includes(ch);
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() =>
                            setShotModalState((prev) => {
                              if (!prev) return null;
                              const next = isSelected
                                ? prev.characters.filter((c) => c !== ch)
                                : [...prev.characters, ch];
                              return { ...prev, characters: next };
                            })
                          }
                          className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#0052CC] text-white border-[#0052CC]'
                              : 'bg-[var(--bg-card)] text-[var(--txt)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '}
                          {ch}
                        </button>
                      );
                    })}
                  </div>

                  {/* Manual Character Entry */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={shotModalState.customCharacterInput}
                      onChange={(e) =>
                        setShotModalState((prev) =>
                          prev ? { ...prev, customCharacterInput: e.target.value } : null
                        )
                      }
                      onKeyDown={(e) => {
                        if (
                          e.key === 'Enter' &&
                          shotModalState.customCharacterInput.trim()
                        ) {
                          e.preventDefault();
                          const clean = shotModalState.customCharacterInput.trim();
                          setShotModalState((prev) => {
                            if (!prev) return null;
                            const next = prev.characters.includes(clean)
                              ? prev.characters
                              : [...prev.characters, clean];
                            return {
                              ...prev,
                              characters: next,
                              customCharacterInput: '',
                            };
                          });
                        }
                      }}
                      placeholder="Add manual character name..."
                      className="flex-1 px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = shotModalState.customCharacterInput.trim();
                        if (!clean) return;
                        setShotModalState((prev) => {
                          if (!prev) return null;
                          const next = prev.characters.includes(clean)
                            ? prev.characters
                            : [...prev.characters, clean];
                          return {
                            ...prev,
                            characters: next,
                            customCharacterInput: '',
                          };
                        });
                      }}
                      className="px-3 py-1 rounded bg-[var(--bg-card)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      + Add Character
                    </button>
                  </div>
                </div>
              </div>

              {/* F. Action & Visual Description */}
              <div>
                <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                  F. Action &amp; Visual Description
                </label>
                <textarea
                  rows={3}
                  value={shotModalState.actionDescription}
                  onChange={(e) =>
                    setShotModalState((prev) =>
                      prev ? { ...prev, actionDescription: e.target.value } : null
                    )
                  }
                  placeholder="Describe the visual action or dialogue segment for this shot..."
                  className="w-full px-3 py-2 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                />
                {shotModalState.originalScreenplayText && (
                  <div className="mt-1.5 p-2 rounded bg-[var(--bg-subtle)] border border-[var(--border)] text-[11px] text-[var(--txt-muted)]">
                    <strong>Original Screenplay Segment (Preserved):</strong>{' '}
                    {renderFormattedActionSegment(shotModalState.originalScreenplayText)}
                  </div>
                )}
              </div>

              {/* Enabled Optional Columns (Only shown when enabled via the Column button) */}
              {enabledOptionalColumnDefs.length > 0 && (
                <div className="pt-2 border-t border-[var(--border)]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-2">
                    Enabled Custom Columns ({enabledOptionalColumnDefs.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {columnVisibility.cameraUnit && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--txt)] mb-0.5">
                          Camera / Unit
                        </label>
                        <div className="flex gap-1.5">
                          <select
                            value={
                              SHOT_CAMERA_UNIT_OPTIONS.includes(
                                shotModalState.cameraUnit as (typeof SHOT_CAMERA_UNIT_OPTIONS)[number]
                              )
                                ? shotModalState.cameraUnit
                                : ''
                            }
                            onChange={(e) => {
                              if (e.target.value) {
                                setShotModalState((prev) =>
                                  prev ? { ...prev, cameraUnit: e.target.value } : null
                                );
                              }
                            }}
                            className="w-24 px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] shrink-0"
                          >
                            <option value="">Preset</option>
                            {SHOT_CAMERA_UNIT_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={shotModalState.cameraUnit}
                            onChange={(e) =>
                              setShotModalState((prev) =>
                                prev ? { ...prev, cameraUnit: e.target.value } : null
                              )
                            }
                            placeholder="e.g. A-Cam, B-Cam"
                            className="w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                          />
                        </div>
                      </div>
                    )}
                    {columnVisibility.estSetupTime && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--txt)] mb-0.5">
                          Est. Setup Time
                        </label>
                        <input
                          type="text"
                          value={shotModalState.estSetupTime}
                          onChange={(e) =>
                            setShotModalState((prev) =>
                              prev ? { ...prev, estSetupTime: e.target.value } : null
                            )
                          }
                          placeholder="e.g. 20m, 45m, 1h 30m"
                          className="w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                        />
                      </div>
                    )}
                    {columnVisibility.takeNumbers && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--txt)] mb-0.5">
                          Take Numbers
                        </label>
                        <input
                          type="text"
                          value={shotModalState.takeNumbers}
                          onChange={(e) =>
                            setShotModalState((prev) =>
                              prev ? { ...prev, takeNumbers: e.target.value } : null
                            )
                          }
                          placeholder="e.g. Take 1, Take 2, T1–T3"
                          className="w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                        />
                      </div>
                    )}
                    {columnVisibility.equipment && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--txt)] mb-0.5">
                          Equipment / Setup
                        </label>
                        <input
                          type="text"
                          value={shotModalState.equipment}
                          onChange={(e) =>
                            setShotModalState((prev) =>
                              prev ? { ...prev, equipment: e.target.value } : null
                            )
                          }
                          placeholder="e.g. Dana Dolly, 1/4 Pro-Mist"
                          className="w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                        />
                      </div>
                    )}
                    {columnVisibility.duration && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--txt)] mb-0.5">
                          Shot Duration
                        </label>
                        <input
                          type="text"
                          value={shotModalState.duration}
                          onChange={(e) =>
                            setShotModalState((prev) =>
                              prev ? { ...prev, duration: e.target.value } : null
                            )
                          }
                          placeholder="e.g. 6s"
                          className="w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                        />
                      </div>
                    )}
                    {columnVisibility.status && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--txt)] mb-0.5">
                          Shooting Status
                        </label>
                        <select
                          value={shotModalState.status}
                          onChange={(e) =>
                            setShotModalState((prev) =>
                              prev
                                ? { ...prev, status: e.target.value as ShotStatusType }
                                : null
                            )
                          }
                          className="w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                        >
                          {SHOT_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {columnVisibility.takePriority && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--txt)] mb-0.5">
                          Take / Priority
                        </label>
                        <input
                          type="text"
                          value={shotModalState.takePriority}
                          onChange={(e) =>
                            setShotModalState((prev) =>
                              prev ? { ...prev, takePriority: e.target.value } : null
                            )
                          }
                          placeholder="e.g. Priority 1 / A-Cam"
                          className="w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                        />
                      </div>
                    )}
                    {columnVisibility.remarks && (
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[var(--txt)] mb-0.5">
                          Remarks / Notes
                        </label>
                        <input
                          type="text"
                          value={shotModalState.remarks}
                          onChange={(e) =>
                            setShotModalState((prev) =>
                              prev ? { ...prev, remarks: e.target.value } : null
                            )
                          }
                          placeholder="Director, DOP, or continuity notes..."
                          className="w-full px-2.5 py-1 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-[var(--bg-mid)] border-t border-[var(--border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShotModalState(null)}
                className="px-4 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveShotModal}
                style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                className="px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                Save Shot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: EXPORT SHOT LIST (PDF, DOCX, XLSX, CSV — Section 10) ── */}
      {exportModalOpen && activeShotList && exportPreview && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/65 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExportModalOpen(false);
          }}
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-xl max-w-lg w-full overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <MobileSheetHandle />
            <div className="px-5 py-4 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--txt)]">
                    Export Production Shot List
                  </h2>
                  <p className="text-[11px] text-[var(--txt-muted)]">
                    Export in PDF, DOCX, Excel (.XLSX), or CSV format with customizable scope &amp; columns
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="p-1 rounded text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* 1. Export Scope Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-2">
                  1. Export Scope
                </label>
                <div className="space-y-2">
                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                      exportScope === 'complete'
                        ? 'bg-[#DEEBFF]/40 border-[#0052CC]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="shotExportScope"
                      checked={exportScope === 'complete'}
                      onChange={() => setExportScope('complete')}
                      className="mt-0.5 accent-[#0052CC]"
                    />
                    <div className="text-xs">
                      <div className="font-bold text-[var(--txt)]">
                        Export Complete Shot List (Default)
                      </div>
                      <div className="text-[11px] text-[var(--txt-muted)]">
                        Exports the entire shot list across all scenes ({filteredResult.totalSceneCount}{' '}
                        Scenes, {filteredResult.totalShotCount} Shots), ignoring active filters.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                      exportScope === 'filtered'
                        ? 'bg-[#DEEBFF]/40 border-[#0052CC]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="shotExportScope"
                      checked={exportScope === 'filtered'}
                      onChange={() => setExportScope('filtered')}
                      className="mt-0.5 accent-[#0052CC]"
                    />
                    <div className="text-xs">
                      <div className="font-bold text-[var(--txt)]">
                        Export Filtered / Displayed Results
                      </div>
                      <div className="text-[11px] text-[var(--txt-muted)]">
                        Exports only the scenes and shots currently matching your active filters (
                        {filteredResult.matchingSceneCount} Scenes,{' '}
                        {filteredResult.matchingShotCount} Shots).
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* 2. Export Format Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-2">
                  2. Export File Format
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    data-testid="export-format-pdf"
                    onClick={() => setExportFormat('pdf')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      exportFormat === 'pdf'
                        ? 'bg-[#DEEBFF]/40 border-[#0052CC] ring-1 ring-[#0052CC]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <Printer className="w-4 h-4 text-[#0052CC] mb-1" />
                    <div className="text-xs font-bold text-[var(--txt)]">PDF</div>
                    <div className="text-[10px] text-[var(--txt-muted)]">
                      Printable PDF table
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="export-format-docx"
                    onClick={() => setExportFormat('docx')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      exportFormat === 'docx'
                        ? 'bg-[#DEEBFF]/40 border-[#0052CC] ring-1 ring-[#0052CC]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <FileText className="w-4 h-4 text-[#0052CC] mb-1" />
                    <div className="text-xs font-bold text-[var(--txt)]">DOCX</div>
                    <div className="text-[10px] text-[var(--txt-muted)]">
                      Editable Word tables
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="export-format-xlsx"
                    onClick={() => setExportFormat('xlsx')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      exportFormat === 'xlsx'
                        ? 'bg-[#E3FCEF]/60 border-[#006644] ring-1 ring-[#006644]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#006644] mb-1" />
                    <div className="text-xs font-bold text-[var(--txt)]">XLSX</div>
                    <div className="text-[10px] text-[var(--txt-muted)]">
                      Excel (.xlsx) Workbook
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="export-format-csv"
                    onClick={() => setExportFormat('csv')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      exportFormat === 'csv'
                        ? 'bg-[#FFFAE6]/70 border-[#FF991F] ring-1 ring-[#FF991F]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#B65C02] mb-1" />
                    <div className="text-xs font-bold text-[var(--txt)]">CSV</div>
                    <div className="text-[10px] text-[var(--txt-muted)]">
                      UTF-8 Spreadsheet CSV
                    </div>
                  </button>
                </div>
              </div>

              {/* 3. Export Preview Information (Required by Section 10) */}
              <div className="p-3.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] space-y-1.5 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#0052CC] mb-1">
                  Export Preview Summary
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--txt-muted)]">Project Name:</span>
                  <strong className="text-[var(--txt)]">
                    {activeShotList.projectName}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--txt-muted)]">Screenplay Name:</span>
                  <strong className="text-[var(--txt)]">
                    {activeShotList.screenplayName}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--txt-muted)]">Selected Scope:</span>
                  <strong className="text-[var(--txt)]">
                    {exportScope === 'filtered'
                      ? 'Filtered View'
                      : 'Complete Shot List'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--txt-muted)]">Number of Scenes:</span>
                  <strong className="text-[var(--txt)]">
                    {exportPreview.sceneCount}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--txt-muted)]">Number of Shots:</span>
                  <strong className="text-[var(--txt)]">
                    {exportPreview.shotCount}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--txt-muted)]">Selected File Format:</span>
                  <strong className="text-[#0052CC] uppercase">{exportFormat}</strong>
                </div>
                <div className="pt-1.5 border-t border-[var(--border)] text-[11px] text-[var(--txt-muted)]">
                  <strong>Included Columns:</strong> 7 Default Columns
                  {exportPreview.enabledOptionalColumns.length > 0
                    ? ` + ${exportPreview.enabledOptionalColumns
                        .map((c) => c.label)
                        .join(', ')}`
                    : ' (Optional columns hidden)'}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-[var(--bg-mid)] border-t border-[var(--border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmExport}
                disabled={exportPreview.shotCount === 0}
                style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export {exportFormat.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* ── MODAL 4: CONFIRM DELETE POPUP (Shot List Card OR Individual Shot) ── */}
      {deleteConfirmState && (
        <div className="fs-anim-backdrop fixed inset-0 z-50 bg-black/65 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-xl max-w-md w-full overflow-hidden shadow-2xl">
            <MobileSheetHandle />
            <div className="px-5 py-4 bg-[#FFEBE6] border-b border-[#FFBDAD] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#DE350B] text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#BF2600]">
                    {deleteConfirmState.kind === 'shot-list'
                      ? 'Confirm Delete Shot List'
                      : `Confirm Delete Shot ${sanitizeShotIdentifier(deleteConfirmState.shotIdentifier, deleteConfirmState.sceneNumber)}`}
                  </h2>
                  <p className="text-[11px] text-[#BF2600]/80 font-medium">
                    Please confirm before permanently removing this item
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConfirmState(null)}
                className="p-1 rounded text-[#BF2600] hover:bg-[#FFBDAD]/40 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-[var(--txt)]">
              {deleteConfirmState.kind === 'shot-list' ? (
                <>
                  <p className="leading-relaxed">
                    Are you sure you want to delete the created Shot List for{' '}
                    <strong className="text-[#0052CC]">
                      {deleteConfirmState.screenplayName}
                    </strong>
                    ?
                  </p>
                  <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-[11px] text-[var(--txt-2)]">
                    <div>
                      <strong>Screenplay:</strong> {deleteConfirmState.screenplayName}
                    </div>
                    <div>
                      <strong>Scope:</strong> {deleteConfirmState.sceneCount} Scenes &bull;{' '}
                      {deleteConfirmState.shotCount} Shots
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="leading-relaxed">
                    Are you sure you want to delete{' '}
                    <strong className="text-[#0052CC]">
                      Shot {sanitizeShotIdentifier(deleteConfirmState.shotIdentifier, deleteConfirmState.sceneNumber)}
                    </strong>{' '}
                    from <strong>Scene {deleteConfirmState.sceneNumber}</strong>?
                  </p>
                  <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-[11px] text-[var(--txt-2)]">
                    <div className="font-bold text-[var(--txt)] mb-1">
                      Shot {sanitizeShotIdentifier(deleteConfirmState.shotIdentifier, deleteConfirmState.sceneNumber)} Description:
                    </div>
                    <div className="line-clamp-3">
                      {renderFormattedActionSegment(deleteConfirmState.actionPreview)}
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--txt-muted)]">
                    Remaining shots in Scene {deleteConfirmState.sceneNumber} will be
                    automatically renumbered in ascending sequence.
                  </p>
                </>
              )}
            </div>

            <div className="px-5 py-3 bg-[var(--bg-mid)] border-t border-[var(--border)] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteConfirmState(null)}
                className="px-4 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                style={{ backgroundColor: '#DE350B', color: '#FFFFFF' }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleteConfirmState.kind === 'shot-list'
                  ? 'Confirm Delete Shot List'
                  : 'Confirm Delete Shot'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 5: 16:9 STORYBOARD FRAME STUDIO (Upload Reference Photo, 1-Click Blocking Presets, or Freehand Sketch) ── */}
      {storyboardStudioState && (
        <div
          data-testid="storyboard-studio-modal"
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/70 flex items-end md:items-center justify-center p-0 md:p-4 overflow-y-auto"
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-xl max-w-2xl w-full overflow-hidden shadow-2xl md:my-auto max-h-[92vh] flex flex-col">
            <MobileSheetHandle />
            <div className="px-5 py-3.5 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--txt)]">
                    Storyboard Frame Studio — Shot{' '}
                    {sanitizeShotIdentifier(
                      storyboardStudioState.shot.shotIdentifier,
                      storyboardStudioState.sceneNumber,
                      storyboardStudioState.shot.shotIndex
                    )}
                  </h2>
                  <p className="text-[11px] text-[var(--txt-muted)]">
                    Upload a reference photo, stamp a 16:9 blocking preset, or sketch freehand
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStoryboardStudioState(null)}
                className="p-1 rounded text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Studio Mode Tabs */}
            <div className="px-5 pt-3 bg-[var(--bg-subtle)] border-b border-[var(--border)] flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setStoryboardStudioState((prev) =>
                    prev ? { ...prev, activeTab: 'upload' } : null
                  )
                }
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-extrabold border-b-2 transition-colors cursor-pointer ${
                  storyboardStudioState.activeTab === 'upload'
                    ? 'border-[#0052CC] text-[#0052CC] bg-[var(--bg-card)]'
                    : 'border-transparent text-[var(--txt-2)] hover:text-[var(--txt)]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Photo &amp; Blocking Presets
              </button>
              <button
                type="button"
                onClick={() =>
                  setStoryboardStudioState((prev) =>
                    prev ? { ...prev, activeTab: 'sketch' } : null
                  )
                }
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-extrabold border-b-2 transition-colors cursor-pointer ${
                  storyboardStudioState.activeTab === 'sketch'
                    ? 'border-[#0052CC] text-[#0052CC] bg-[var(--bg-card)]'
                    : 'border-transparent text-[var(--txt-2)] hover:text-[var(--txt)]'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                Freehand 16:9 Sketch Pad
              </button>
            </div>

            <div className="p-5 space-y-4">
              {storyboardStudioState.activeTab === 'upload' ? (
                <>
                  {/* 16:9 Preview Area */}
                  <div className="aspect-video w-full rounded-lg border border-[var(--border)] bg-[#091E42] overflow-hidden flex items-center justify-center relative">
                    {storyboardStudioState.previewDataUrl ? (
                      <img
                        src={storyboardStudioState.previewDataUrl}
                        alt="Storyboard Frame Preview"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="text-center p-6 text-white/75">
                        <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-60" />
                        <div className="text-xs font-bold">
                          No Storyboard Frame Attached Yet
                        </div>
                        <div className="text-[11px] opacity-75 mt-0.5">
                          Upload an image file below or select a 1-click blocking preset
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Upload from System & 1-Click Blocking Presets */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold cursor-pointer shadow-xs">
                      <Upload className="w-3.5 h-3.5" />
                      Choose Image File (PNG / JPG / WebP)
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          try {
                            const compressed = await compressStoryboardImageFile(file);
                            setStoryboardStudioState((prev) =>
                              prev ? { ...prev, previewDataUrl: compressed } : null
                            );
                          } catch {
                            showToast('Failed to read image file.');
                          }
                        }}
                      />
                    </label>

                    {storyboardStudioState.previewDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setStoryboardStudioState((prev) =>
                            prev ? { ...prev, previewDataUrl: '' } : null
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear Frame
                      </button>
                    )}
                  </div>

                  {/* 1-Click Blocking Composition Presets */}
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-2">
                      Or Stamp a 16:9 Cinematography Blocking Preset:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'wide', label: 'Wide Establishing' },
                          { id: 'medium', label: 'Medium Single' },
                          { id: 'closeup', label: 'Close-Up (CU)' },
                          { id: 'ots', label: 'Over-the-Shoulder' },
                          { id: 'twoshot', label: 'Two-Shot Blocking' },
                          { id: 'grid', label: '16:9 Rule-of-Thirds' },
                        ] as const
                      ).map((presetItem) => (
                        <button
                          key={presetItem.id}
                          type="button"
                          data-testid={`storyboard-preset-${presetItem.id}`}
                          onClick={() => {
                            const cleanId = sanitizeShotIdentifier(
                              storyboardStudioState.shot.shotIdentifier,
                              storyboardStudioState.sceneNumber,
                              storyboardStudioState.shot.shotIndex
                            );
                            const svgUrl = generateStoryboardCompositionPresetSvgDataUrl({
                              preset: presetItem.id,
                              shotIdentifier: `Shot ${cleanId}`,
                              shotSize:
                                storyboardStudioState.shot.shotSize || presetItem.label,
                              cameraAngle: storyboardStudioState.shot.cameraAngle,
                            });
                            setStoryboardStudioState((prev) =>
                              prev ? { ...prev, previewDataUrl: svgUrl } : null
                            );
                          }}
                          className="px-3 py-2 rounded-lg bg-[var(--bg-subtle)] hover:bg-[#DEEBFF] hover:text-[#0052CC] border border-[var(--border)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt)] transition-colors cursor-pointer text-left"
                        >
                          + {presetItem.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Freehand 16:9 Sketch Pad Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[var(--txt-2)]">Pen:</span>
                      {[
                        { color: '#091E42', label: 'Ink' },
                        { color: '#0052CC', label: 'Camera Blue' },
                        { color: '#DE350B', label: 'Action Red' },
                        { color: '#006644', label: 'Blocking Green' },
                      ].map((c) => (
                        <button
                          key={c.color}
                          type="button"
                          onClick={() =>
                            setStoryboardStudioState((prev) =>
                              prev ? { ...prev, penColor: c.color } : null
                            )
                          }
                          className={`px-2 py-1 rounded text-[11px] font-bold border cursor-pointer ${
                            storyboardStudioState.penColor === c.color
                              ? 'ring-2 ring-[#0052CC] border-[#0052CC]'
                              : 'border-[var(--border)]'
                          }`}
                          style={{ color: c.color }}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const canvas = sketchCanvasRef.current;
                        if (!canvas) return;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) return;
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                      }}
                      className="px-2.5 py-1 rounded bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-semibold text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer"
                    >
                      Clear Canvas
                    </button>
                  </div>

                  <div className="rounded-lg border-2 border-[#0052CC] overflow-hidden bg-white">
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
                        const nextPt = {
                          x: ((e.clientX - rect.left) / rect.width) * canvas.width,
                          y: ((e.clientY - rect.top) / rect.height) * canvas.height,
                        };
                        ctx.strokeStyle = storyboardStudioState.penColor;
                        ctx.lineWidth = storyboardStudioState.penWidth;
                        ctx.lineCap = 'round';
                        ctx.beginPath();
                        ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
                        ctx.lineTo(nextPt.x, nextPt.y);
                        ctx.stroke();
                        lastPointRef.current = nextPt;
                      }}
                      onMouseUp={() => {
                        isDrawingRef.current = false;
                        lastPointRef.current = null;
                      }}
                      onMouseLeave={() => {
                        isDrawingRef.current = false;
                        lastPointRef.current = null;
                      }}
                      className="w-full aspect-video cursor-crosshair block"
                    />
                  </div>
                </>
              )}

              {/* Optional Frame Composition Note / Caption */}
              <div>
                <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                  Frame Note / Blocking Caption (Optional)
                </label>
                <input
                  type="text"
                  value={storyboardStudioState.caption}
                  onChange={(e) =>
                    setStoryboardStudioState((prev) =>
                      prev ? { ...prev, caption: e.target.value } : null
                    )
                  }
                  placeholder="e.g. Low-angle push-in as subject enters frame left..."
                  className="w-full px-3 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                />
              </div>
            </div>

            <div className="px-5 py-3 bg-[var(--bg-mid)] border-t border-[var(--border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setStoryboardStudioState(null)}
                className="px-4 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="save-storyboard-frame-btn"
                onClick={handleSaveStoryboardStudio}
                style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                className="px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                Save Storyboard Frame
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SLIDE-UP SHOT LIST DETAILS, FILTERS, COLUMNS & EXPORT SHEET (< 768px ONLY) ── */}
      <MobileBottomDrawer
        open={mobileShotListMoreOpen}
        onClose={() => setMobileShotListMoreOpen(false)}
        testId="shotlist-mobile-more-sheet"
        ariaLabel="Shot List Details & Export"
        usePortal={false}
      >
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-extrabold text-[var(--txt)]">
                  Shot List Details &amp; Export
                </h3>
                <p className="text-[11px] text-[var(--txt-muted)]">
                  {shotListMobileMeta.subtitle}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close shot list options"
                onClick={() => setMobileShotListMoreOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto">
              {/* Active Shot List & View Mode */}
              {activeShotList && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1">
                        Active Screenplay
                      </label>
                      <select
                        aria-label="Mobile select screenplay shot list"
                        value={activeShotList.screenplayId}
                        onChange={(e) => setActiveScreenplayId(e.target.value)}
                        className="w-full text-xs font-bold bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-[var(--txt)]"
                      >
                        {createdShotLists.map((sl) => (
                          <option key={sl.screenplayId} value={sl.screenplayId}>
                            {sl.screenplayName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1">
                        Workspace View
                      </label>
                      <div className="grid grid-cols-2 gap-1 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg p-1">
                        <button
                          type="button"
                          onClick={() => setViewMode('table')}
                          className={`py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                            viewMode === 'table'
                              ? 'bg-[#0052CC] text-white'
                              : 'text-[var(--txt-2)]'
                          }`}
                        >
                          <TableIcon className="w-3.5 h-3.5" />
                          <span>Table</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode('storyboard')}
                          className={`py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                            viewMode === 'storyboard'
                              ? 'bg-[#0052CC] text-white'
                              : 'text-[var(--txt-2)]'
                          }`}
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                          <span>Grid</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Filter Shots */}
                  <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                        Filter Shots ({filteredResult.matchingShotCount}/{filteredResult.totalShotCount})
                      </label>
                      {filtersAreActive && (
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="text-[11px] font-bold text-[#DE350B]"
                        >
                          Reset Filters
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[var(--txt-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        aria-label="Mobile search shots"
                        value={filters.searchQuery || ''}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            searchQuery: e.target.value,
                          }))
                        }
                        placeholder="Search shot ID, action, dialogue, character..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Scene
                        </label>
                        <select
                          aria-label="Mobile filter by scene"
                          value={(filters.sceneNumbers || [])[0] || ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              sceneNumbers: e.target.value ? [e.target.value] : [],
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="">All Scenes ({activeShotList.scenes.length})</option>
                          {availableFilterOptions.sceneNumbers.map((sc) => (
                            <option key={sc.num} value={sc.num}>
                              Scene {sc.num}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Character
                        </label>
                        <select
                          aria-label="Mobile filter by character"
                          value={filters.character || ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              character: e.target.value,
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="">All Characters</option>
                          {availableFilterOptions.characters.map((ch) => (
                            <option key={ch} value={ch}>
                              {ch}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Shot Size
                        </label>
                        <select
                          aria-label="Mobile filter by shot size"
                          value={filters.shotSize || ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              shotSize: e.target.value,
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="">All Shot Sizes</option>
                          {SHOT_SIZE_OPTIONS.map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Focus
                        </label>
                        <select
                          aria-label="Mobile filter by focus"
                          value={filters.focus || ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              focus: e.target.value,
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="">All Focus</option>
                          {SHOT_FOCUS_OPTIONS.map((fc) => (
                            <option key={fc} value={fc}>
                              {fc}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Camera / Unit
                        </label>
                        <select
                          aria-label="Mobile filter by camera unit"
                          value={filters.cameraUnit || ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              cameraUnit: e.target.value,
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="">All Units</option>
                          {SHOT_CAMERA_UNIT_OPTIONS.map((cu) => (
                            <option key={cu} value={cu}>
                              {cu}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Shot Status
                        </label>
                        <select
                          aria-label="Mobile filter by shot status"
                          value={filters.status || ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              status: e.target.value as ShotStatusType | '',
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="">All Statuses</option>
                          {SHOT_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Column Customization (Table & Grid View) */}
                  <div className="pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                        <Edit3 className="w-3 h-3 text-[#0052CC]" />
                        <span>Column (+{enabledOptionalColumnDefs.length} Enabled)</span>
                      </label>
                      {enabledOptionalColumnDefs.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setColumnVisibility({ ...DEFAULT_SHOT_COLUMN_VISIBILITY })
                          }
                          className="text-[11px] font-bold text-[#0052CC]"
                        >
                          Reset Columns
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SHOT_OPTIONAL_COLUMN_DEFS.map((col) => {
                        const isOn = Boolean(columnVisibility[col.key]);
                        return (
                          <button
                            key={col.key}
                            type="button"
                            onClick={() =>
                              setColumnVisibility((prev) => ({
                                ...prev,
                                [col.key]: !prev[col.key],
                              }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                              isOn
                                ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                                : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] border-[var(--border)]'
                            }`}
                          >
                            {col.label} ({isOn ? 'Enabled' : 'Disabled'})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* One-Tap Exports */}
                  {canExport && (
                    <div className="pt-2 border-t border-[var(--border)]">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1.5">
                        One-Tap Export &amp; Print
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileShotListMoreOpen(false);
                            handleQuickStoryboardPdfExport(activeShotList);
                          }}
                          className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#403294] text-white text-xs font-bold cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>6-Panel Storyboard PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileShotListMoreOpen(false);
                            handleQuickFormatExport(activeShotList, 'pdf');
                          }}
                          className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Shot List Print / PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileShotListMoreOpen(false);
                            handleQuickExcelExport(activeShotList);
                          }}
                          className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#006644] text-white text-xs font-bold cursor-pointer"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                          <span>Excel (.xlsx)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileShotListMoreOpen(false);
                            handleQuickFormatExport(activeShotList, 'docx');
                          }}
                          className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                        >
                          <Download className="w-4 h-4 text-[#0052CC]" />
                          <span>Word (.docx)</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Visualize Workspaces Quick Switch */}
              {onOpenSubModule && (
                <div className="pt-2 border-t border-[var(--border)]">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1.5">
                    Visualize Workspaces
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileShotListMoreOpen(false);
                        onOpenSubModule('Storyboards');
                      }}
                      className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5 text-[#0052CC]" />
                      <span>Storyboards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileShotListMoreOpen(false);
                        onOpenSubModule('Lookbooks');
                      }}
                      className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5 text-[#403294]" />
                      <span>Lookbooks</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
      </MobileBottomDrawer>

      {/* ── COLUMN CUSTOMIZATION POPOVER / MODAL (Desktop & Mobile — Table View & Grid View) ── */}
      {columnsPopoverOpen && activeShotList && (
        <div
          data-testid="shotlist-column-modal"
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setColumnsPopoverOpen(false);
          }}
        >
          <div className="fs-sheet-mobile w-full max-w-md rounded-t-3xl md:rounded-xl bg-[var(--bg-card)] border border-[var(--border)] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <MobileSheetHandle />
            <div className="flex items-center justify-between px-4 py-3 bg-[var(--bg-mid)] border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#DEEBFF] text-[#0052CC] flex items-center justify-center shrink-0">
                  <Edit3 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--txt)]">
                    Column Customization
                  </h3>
                  <p className="text-[11px] text-[var(--txt-muted)]">
                    Enable or disable columns for Table View &amp; Storyboard Grid View
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Column Settings"
                onClick={() => setColumnsPopoverOpen(false)}
                className="p-1 rounded text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {/* Default Columns Lock Indicator */}
              <div className="p-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1.5">
                  Default Columns (Always Enabled — 7)
                </div>
                <div className="flex flex-wrap gap-1">
                  {[
                    'Shot Number',
                    'Shot Size & Angle',
                    'Movement & Rig',
                    'Lens & FPS',
                    'Focus',
                    'Characters',
                    'Action & Visual Description',
                  ].map((col) => (
                    <span
                      key={col}
                      className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[10px] font-semibold text-[var(--txt)]"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>

              {/* Optional Columns Enable / Disable List */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                  Optional Columns (Enable / Disable for Table &amp; Grid View)
                </div>
                {SHOT_OPTIONAL_COLUMN_DEFS.map((col) => {
                  const isOn = Boolean(columnVisibility[col.key]);
                  return (
                    <label
                      key={col.key}
                      className={`flex items-start justify-between gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        isOn
                          ? 'bg-[#DEEBFF]/35 border-[#0052CC]'
                          : 'bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border-[var(--border)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[var(--txt)]">
                            {col.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase ${
                              isOn
                                ? 'bg-[#E3FCEF] text-[#006644]'
                                : 'bg-[var(--bg-card)] text-[var(--txt-muted)] border border-[var(--border)]'
                            }`}
                          >
                            {isOn ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--txt-muted)] leading-snug mt-0.5">
                          {col.description}
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isOn}
                        onChange={(e) =>
                          setColumnVisibility((prev) => ({
                            ...prev,
                            [col.key]: e.target.checked,
                          }))
                        }
                        className="mt-1 h-4 w-4 accent-[#0052CC] cursor-pointer shrink-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="px-4 py-3 bg-[var(--bg-mid)] border-t border-[var(--border)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setColumnVisibility({ ...DEFAULT_SHOT_COLUMN_VISIBILITY })
                }
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0052CC] hover:bg-[#DEEBFF] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Default View
              </button>
              <button
                type="button"
                onClick={() => setColumnsPopoverOpen(false)}
                style={{ backgroundColor: '#0052CC', color: '#FFFFFF' }}
                className="px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
