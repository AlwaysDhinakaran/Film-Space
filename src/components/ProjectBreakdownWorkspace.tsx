import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Film,
  GripVertical,
  Layers,
  ListChecks,
  MoreVertical,
  PanelLeft,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { MobileBottomDrawer } from './MobileBottomDrawer';
import { MobileSheetHandle } from './MotionPrimitives';
import type {
  TeamPermissionLevel,
  ModuleRecord,
  Project,
  ScreenplayDoc,
  EffectiveUserAccessProfile,
  StandardSubModuleId,
} from '../utils/studioLogic';
import { extractShotListFromRecords } from '../utils/studioLogic';
import { buildStripboardXlsxBytes, triggerBinaryDownload } from '../utils/exportDocuments';
import {
  BREAKDOWN_CATEGORIES,
  getBreakdownCategorySpec,
  getStripColorSpec,
  formatPageEighths,
  formatShootMinutes,
  buildOrSyncBreakdownFromScreenplay,
  addBreakdownElementToScene,
  removeBreakdownElementFromScene,
  updateBreakdownSceneMeta,
  updateMasterElementMeta,
  addStripboardShootDay,
  updateStripboardShootDay,
  deleteStripboardShootDay,
  moveSceneStrip,
  autoSortStripboardScenes,
  computeShootDaySummary,
  countShotsBySceneNumber,
  buildShootingSchedulePdfHtml,
  serializeBreakdownToModuleRecord,
  parseBreakdownsFromModuleRecords,
  type AggregatedMasterElement,
  type BreakdownCategoryId,
  type BreakdownElementReadiness,
  type BreakdownSceneSheet,
  type BreakdownSceneStatus,
  type BreakdownWorkspaceTab,
  type ProjectBreakdownDocument,
  type StripboardSortStrategy,
} from '../utils/breakdownLogic';
import {
  MasterElementsView,
  ProductionReportsView,
  PrintableSidesView,
  printHtmlViaHiddenIframe,
  downloadTextFile,
} from './BreakdownSubViews';

interface ProjectBreakdownWorkspaceProps {
  project: Project;
  screenplays: ScreenplayDoc[];
  records: ModuleRecord[];
  onUpdateRecords: React.Dispatch<React.SetStateAction<ModuleRecord[]>>;
  initialTab: BreakdownWorkspaceTab;
  effectivePermission: TeamPermissionLevel;
  effectiveAccess?: EffectiveUserAccessProfile;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canExport?: boolean;
  currentActorLabel: string;
  projectFrozen?: boolean;
  darkMode?: boolean;
  mainNavOpen: boolean;
  onToggleMainNav: () => void;
  onBack: () => void;
  onOpenSubModule: (subModuleTitle: string) => void;
  onActiveTabChange?: (tab: BreakdownWorkspaceTab) => void;
  onCreateTaskFromElement?: (
    el: AggregatedMasterElement,
    doc: ProjectBreakdownDocument
  ) => string | void;
  onShareToTeamChat?: (title: string, summaryText: string) => void;
  showToast: (msg: string) => void;
  onLogAuditEvent?: (action: string, details: string) => void;
}

const BREAKDOWN_TAB_TO_SUBMODULE: Record<BreakdownWorkspaceTab, StandardSubModuleId> = {
  breakdown: 'breakdown_script_breakdowns',
  stripboard: 'breakdown_stripboards',
  elements: 'breakdown_elements',
  reports: 'breakdown_reports',
  sides: 'breakdown_sides',
};

/**
 * Highlights matched element tags inline inside a screenplay text line.
 */
function renderHighlightedScriptText(
  text: string,
  elements: BreakdownSceneSheet['elements'],
  darkMode: boolean
): React.ReactNode {
  if (!text || !elements || elements.length === 0) return text;

  // Gather unique searchable needles sorted longest-first
  const matchSpecs: { needle: string; category: BreakdownCategoryId }[] = [];
  const seen = new Set<string>();
  for (const el of elements) {
    const candidates = [el.matchedText, el.name].filter(
      (v): v is string => Boolean(v && v.trim().length >= 2)
    );
    for (const c of candidates) {
      const lower = c.trim().toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        matchSpecs.push({ needle: c.trim(), category: el.category });
      }
    }
  }
  if (matchSpecs.length === 0) return text;

  matchSpecs.sort((a, b) => b.needle.length - a.needle.length);
  const escaped = matchSpecs.map((m) =>
    m.needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  if (parts.length <= 1) return text;

  return parts.map((part, idx) => {
    const lowerPart = part.toLowerCase();
    const matched = matchSpecs.find((m) => m.needle.toLowerCase() === lowerPart);
    if (!matched) return <React.Fragment key={idx}>{part}</React.Fragment>;
    const spec = getBreakdownCategorySpec(matched.category);
    return (
      <mark
        key={idx}
        title={`${spec.label}`}
        className="px-1 py-0.5 rounded font-semibold"
        style={{
          backgroundColor: darkMode ? spec.bgDark : spec.bgLight,
          color: darkMode ? spec.textDark : spec.textLight,
          borderBottom: `2px solid ${spec.hex}`,
        }}
      >
        {part}
      </mark>
    );
  });
}

export const ProjectBreakdownWorkspace: React.FC<ProjectBreakdownWorkspaceProps> = ({
  project,
  screenplays,
  records,
  onUpdateRecords,
  initialTab,
  effectivePermission,
  effectiveAccess,
  canCreate: canCreateProp,
  canEdit: canEditProp,
  canDelete: canDeleteProp,
  canExport: canExportProp,
  currentActorLabel,
  projectFrozen = false,
  darkMode = false,
  mainNavOpen,
  onToggleMainNav,
  onBack,
  onOpenSubModule,
  onActiveTabChange,
  onCreateTaskFromElement,
  onShareToTeamChat,
  showToast,
  onLogAuditEvent,
}) => {
  const [activeTab, setActiveTab] = useState<BreakdownWorkspaceTab>(initialTab);
  const onActiveTabChangeRef = useRef(onActiveTabChange);
  onActiveTabChangeRef.current = onActiveTabChange;

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    onActiveTabChangeRef.current?.(activeTab);
  }, [activeTab]);

  const activeSubModuleId = BREAKDOWN_TAB_TO_SUBMODULE[activeTab];
  const baseEditable =
    (effectivePermission === 'edit' || effectivePermission === 'full') &&
    !projectFrozen;
  const canEdit = effectiveAccess
    ? !projectFrozen && effectiveAccess.canSubModule(activeSubModuleId, 'edit')
    : (canEditProp ?? baseEditable) && !projectFrozen;
  const canCreate = effectiveAccess
    ? !projectFrozen && effectiveAccess.canSubModule(activeSubModuleId, 'create')
    : (canCreateProp ?? canEdit) && !projectFrozen;
  const canDelete = effectiveAccess
    ? !projectFrozen &&
      (effectiveAccess.canSubModule(activeSubModuleId, 'deleteTemp') ||
        effectiveAccess.canSubModule(activeSubModuleId, 'deletePerm'))
    : (canDeleteProp ?? canEdit) && !projectFrozen;
  const canExport = effectiveAccess
    ? effectiveAccess.canSubModule(activeSubModuleId, 'export')
    : (canExportProp ?? true);

  // Existing persisted breakdowns for this project
  const storedBreakdowns = useMemo(
    () => parseBreakdownsFromModuleRecords(records, project.id),
    [records, project.id]
  );

  // Choose active screenplay
  const [selectedScreenplayId, setSelectedScreenplayId] = useState<number>(() => {
    if (storedBreakdowns[0]?.screenplayId) return storedBreakdowns[0].screenplayId;
    return screenplays[0]?.id ?? 0;
  });

  useEffect(() => {
    if (
      screenplays.length > 0 &&
      !screenplays.some((s) => s.id === selectedScreenplayId)
    ) {
      setSelectedScreenplayId(screenplays[0].id);
    }
  }, [screenplays, selectedScreenplayId]);

  const activeScreenplay: ScreenplayDoc | null = useMemo(
    () =>
      screenplays.find((s) => s.id === selectedScreenplayId) ||
      screenplays[0] ||
      null,
    [screenplays, selectedScreenplayId]
  );

  // Active breakdown doc: read from records or lazily synthesize from activeScreenplay
  const existingStoredDoc = useMemo(
    () =>
      storedBreakdowns.find(
        (d) => activeScreenplay && d.screenplayId === activeScreenplay.id
      ) ||
      storedBreakdowns[0] ||
      null,
    [storedBreakdowns, activeScreenplay]
  );

  const activeDoc: ProjectBreakdownDocument | null = useMemo(() => {
    if (existingStoredDoc) return existingStoredDoc;
    if (!activeScreenplay) return null;
    return buildOrSyncBreakdownFromScreenplay(null, {
      project,
      screenplay: activeScreenplay,
      actorLabel: currentActorLabel,
      nowMs: activeScreenplay.updatedAt || Date.now(),
    });
  }, [existingStoredDoc, activeScreenplay, project, currentActorLabel]);

  // Persist helper into ModuleRecord[]
  const persistDoc = (nextDoc: ProjectBreakdownDocument, auditDetail?: string) => {
    const rec = serializeBreakdownToModuleRecord(nextDoc);
    onUpdateRecords((prev) => {
      const idx = prev.findIndex((r) => r.id === rec.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = rec;
        return copy;
      }
      return [rec, ...prev];
    });
    if (auditDetail && onLogAuditEvent) {
      onLogAuditEvent('Script Breakdown & Stripboard Updated', auditDetail);
    }
  };

  // Auto-persist first generated doc once if project has a screenplay & canEdit
  const autoSeededRef = useRef<string>('');
  useEffect(() => {
    if (
      canEdit &&
      !existingStoredDoc &&
      activeDoc &&
      autoSeededRef.current !== activeDoc.id
    ) {
      autoSeededRef.current = activeDoc.id;
      persistDoc(activeDoc);
    }
  }, [canEdit, existingStoredDoc, activeDoc]);

  // 2-Way link with Shot Lists: live shot counts per scene
  const shotCountsByScene = useMemo(() => {
    const shotLists = extractShotListFromRecords(records, project.id);
    const matched =
      shotLists.find(
        (sl) => activeScreenplay && String(sl.screenplayId) === String(activeScreenplay.id)
      ) ||
      shotLists[0] ||
      null;
    return countShotsBySceneNumber(matched);
  }, [records, project.id, activeScreenplay]);

  // Tab 1 (Breakdown) State
  const [selectedSceneId, setSelectedSceneId] = useState<string>('');
  const [sceneNavSearch, setSceneNavSearch] = useState('');
  const [desktopNavCollapsed, setDesktopNavCollapsed] = useState(false);
  const [mobileBreakdownSubView, setMobileBreakdownSubView] = useState<'script' | 'tags'>('script');
  const [mobileScenePickerOpen, setMobileScenePickerOpen] = useState(false);

  // Highlight-to-Tag / Manual Add Element Modal State
  const [showAddElementModal, setShowAddElementModal] = useState(false);
  const [tagInputName, setTagInputName] = useState('');
  const [tagInputCategory, setTagInputCategory] = useState<BreakdownCategoryId>('props');
  const [tagInputQuantity, setTagInputQuantity] = useState(1);
  const [tagInputNote, setTagInputNote] = useState('');
  const [tagMatchedText, setTagMatchedText] = useState('');
  const [tagAllMatchingScenes, setTagAllMatchingScenes] = useState(false);

  // Tab 2 (Stripboard) State
  const [collapsedDayIds, setCollapsedDayIds] = useState<Record<string, boolean>>({});
  const [showBoneyard, setShowBoneyard] = useState(true);
  const [mobileBoneyardOpen, setMobileBoneyardOpen] = useState(false);
  const [draggingSceneId, setDraggingSceneId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
  const [inspectedSceneId, setInspectedSceneId] = useState<string | null>(null);
  const [mobileMoveStripSceneId, setMobileMoveStripSceneId] = useState<string | null>(null);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [showAutoSortMenu, setShowAutoSortMenu] = useState(false);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const el = tabButtonRefs.current[activeTab];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeTab]);

  // Ensure selectedSceneId always points to a valid scene
  useEffect(() => {
    if (!activeDoc || activeDoc.scenes.length === 0) return;
    if (!activeDoc.scenes.some((s) => s.id === selectedSceneId)) {
      setSelectedSceneId(activeDoc.scenes[0].id);
    }
  }, [activeDoc, selectedSceneId]);

  const activeScene = useMemo(
    () =>
      activeDoc?.scenes.find((s) => s.id === selectedSceneId) ||
      activeDoc?.scenes[0] ||
      null,
    [activeDoc, selectedSceneId]
  );

  const activeSceneIndex = useMemo(
    () => (activeDoc && activeScene ? activeDoc.scenes.findIndex((s) => s.id === activeScene.id) : 0),
    [activeDoc, activeScene]
  );

  const filteredNavScenes = useMemo(() => {
    if (!activeDoc) return [];
    const q = sceneNavSearch.trim().toLowerCase();
    if (!q) return activeDoc.scenes;
    return activeDoc.scenes.filter(
      (s) =>
        s.heading.toLowerCase().includes(q) ||
        s.sceneNumber.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q)
    );
  }, [activeDoc, sceneNavSearch]);

  const taggedScenesCount = useMemo(
    () => (activeDoc ? activeDoc.scenes.filter((s) => s.elements.length > 0).length : 0),
    [activeDoc]
  );
  const totalScenesCount = activeDoc?.scenes.length || 0;
  const breakdownPct =
    totalScenesCount > 0 ? Math.round((taggedScenesCount / totalScenesCount) * 100) : 0;

  const sceneMap = useMemo(
    () => new Map((activeDoc?.scenes || []).map((s) => [s.id, s])),
    [activeDoc?.scenes]
  );

  const inspectedScene = inspectedSceneId ? sceneMap.get(inspectedSceneId) || null : null;

  // Escape closes modals/drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAddElementModal(false);
        setShowAutoSortMenu(false);
        setMobileMoreOpen(false);
        setMobileScenePickerOpen(false);
        setMobileBoneyardOpen(false);
        setMobileMoveStripSceneId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Handlers
  const handleSyncFromScreenplay = () => {
    if (!canEdit || !activeScreenplay) return;
    const synced = buildOrSyncBreakdownFromScreenplay(activeDoc, {
      project,
      screenplay: activeScreenplay,
      actorLabel: currentActorLabel,
      nowMs: Date.now(),
    });
    persistDoc(synced, `Synced ${synced.scenes.length} scenes from "${activeScreenplay.name}"`);
    showToast(`Synced ${synced.scenes.length} scenes & Cast IDs from "${activeScreenplay.name}".`);
  };

  const openTagModal = (prefillText = '') => {
    if (!canEdit) return;
    const clean = prefillText.trim();
    setTagInputName(clean);
    setTagMatchedText(clean);
    setTagInputQuantity(1);
    setTagInputNote('');
    setTagAllMatchingScenes(false);
    setShowAddElementModal(true);
  };

  const handleScriptMouseUp = () => {
    if (!canEdit) return;
    const sel = window.getSelection?.()?.toString().trim() || '';
    if (sel.length >= 2 && sel.length <= 64) {
      openTagModal(sel);
    }
  };

  const handleSubmitNewElement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !activeDoc || !activeScene || !tagInputName.trim()) return;
    const nextDoc = addBreakdownElementToScene(activeDoc, activeScene.id, {
      name: tagInputName.trim(),
      category: tagInputCategory,
      quantity: tagInputQuantity,
      note: tagInputNote.trim() || undefined,
      matchedText: tagMatchedText.trim() || tagInputName.trim(),
      tagInAllMatchingScenes: tagAllMatchingScenes,
      actorLabel: currentActorLabel,
    });
    persistDoc(
      nextDoc,
      `Tagged "${tagInputName.trim()}" (${tagInputCategory}) in Sc ${activeScene.sceneNumber}`
    );
    setShowAddElementModal(false);
    showToast(
      tagAllMatchingScenes
        ? `Tagged "${tagInputName.trim()}" across all matching scenes.`
        : `Tagged "${tagInputName.trim()}" in Scene ${activeScene.sceneNumber}.`
    );
  };

  const handleRemoveElement = (sceneId: string, elementId: string) => {
    if (!canEdit || !activeDoc) return;
    const nextDoc = removeBreakdownElementFromScene(
      activeDoc,
      sceneId,
      elementId,
      currentActorLabel
    );
    persistDoc(nextDoc);
  };

  const handleUpdateSceneMeta = (
    sceneId: string,
    patch: Parameters<typeof updateBreakdownSceneMeta>[2]
  ) => {
    if (!canEdit || !activeDoc) return;
    persistDoc(updateBreakdownSceneMeta(activeDoc, sceneId, patch, currentActorLabel));
  };

  const handleAddShootDay = () => {
    if (!canEdit || !activeDoc) return;
    const nextDoc = addStripboardShootDay(activeDoc, { actorLabel: currentActorLabel });
    persistDoc(nextDoc, `Added Shoot Day ${nextDoc.shootDays.length}`);
    showToast(`Added Shoot Day ${nextDoc.shootDays.length}.`);
  };

  const handleAutoSort = (strategy: StripboardSortStrategy) => {
    if (!canEdit || !activeDoc) return;
    const nextDoc = autoSortStripboardScenes(activeDoc, strategy, currentActorLabel);
    persistDoc(nextDoc, `Auto-sorted Stripboard by ${strategy}`);
    setShowAutoSortMenu(false);
    const labelMap: Record<StripboardSortStrategy, string> = {
      location: 'Location',
      int_ext_time: 'INT/EXT & Day/Night',
      cast: 'Cast Member',
      script_order: 'Script Order',
    };
    showToast(`Stripboard grouped by ${labelMap[strategy]}.`);
  };

  const handleMoveStrip = (
    sceneId: string,
    targetDayId: string | 'unscheduled',
    targetIndex?: number
  ) => {
    if (!canEdit || !activeDoc) return;
    const nextDoc = moveSceneStrip(
      activeDoc,
      sceneId,
      targetDayId,
      targetIndex,
      currentActorLabel
    );
    persistDoc(nextDoc);
  };

  const handleReorderWithinDay = (
    dayId: string,
    sceneId: string,
    direction: 'up' | 'down'
  ) => {
    if (!activeDoc) return;
    const day = activeDoc.shootDays.find((d) => d.id === dayId);
    if (!day) return;
    const idx = day.sceneIds.indexOf(sceneId);
    if (idx === -1) return;
    const nextIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (nextIdx < 0 || nextIdx >= day.sceneIds.length) return;
    handleMoveStrip(sceneId, dayId, nextIdx);
  };

  const handleExportSchedulePdf = () => {
    if (!activeDoc) return;
    printHtmlViaHiddenIframe(buildShootingSchedulePdfHtml(activeDoc, project));
    showToast('Opened printable Stripboard PDF preview.');
  };

  const handleExportStripboardXlsx = async () => {
    if (!activeDoc) return;
    try {
      const bytes = await buildStripboardXlsxBytes(activeDoc, project);
      const slug =
        project.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'stripboard';
      triggerBinaryDownload(
        bytes,
        `${slug}-stripboard.xlsx`,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      showToast('Exported Stripboard Excel (.xlsx) with Unicode/Tamil support.');
    } catch {
      showToast('Could not generate Stripboard .xlsx file.');
    }
  };

  const handlePrintSchedule = () => {
    if (!activeDoc) return;
    printHtmlViaHiddenIframe(buildShootingSchedulePdfHtml(activeDoc, project));
  };

  const allTabs: {
    id: BreakdownWorkspaceTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'breakdown',
      label: 'Script Breakdowns',
      shortLabel: 'Breakdown',
      icon: <Layers size={14} />,
      badge: totalScenesCount,
    },
    {
      id: 'stripboard',
      label: 'Stripboards',
      shortLabel: 'Stripboard',
      icon: <Calendar size={14} />,
      badge: activeDoc?.shootDays.length || 0,
    },
    {
      id: 'elements',
      label: 'Elements',
      shortLabel: 'Elements',
      icon: <ListChecks size={14} />,
    },
    {
      id: 'reports',
      label: 'Reports & DOOD',
      shortLabel: 'Reports',
      icon: <ClipboardList size={14} />,
    },
    {
      id: 'sides',
      label: 'Sides',
      shortLabel: 'Sides',
      icon: <FileText size={14} />,
    },
  ];

  const tabs = effectiveAccess
    ? allTabs.filter((t) =>
        effectiveAccess.canSubModule(BREAKDOWN_TAB_TO_SUBMODULE[t.id], 'view')
      )
    : allTabs;
  const visibleTabIdsKey = tabs.map((t) => t.id).join(',');

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((t) => t.id === activeTab)) {
      setActiveTab(tabs[0].id);
    }
  }, [visibleTabIdsKey, activeTab]);

  // Empty state if project has no screenplays yet
  if (!activeDoc) {
    return (
      <div className="flex-1 flex flex-col h-full bg-[var(--bg)]">
        <div className="h-14 px-4 border-b border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--txt)] cursor-pointer"
              aria-label="Go Back"
            >
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-sm font-extrabold text-[var(--txt)]">
              {project.name} · Script Breakdown &amp; Stripboard
            </h1>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md text-center p-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] space-y-3">
            <Layers size={34} className="mx-auto text-[#0052CC]" />
            <h2 className="text-base font-extrabold text-[var(--txt)]">
              Create a Screenplay First
            </h2>
            <p className="text-xs text-[var(--txt-muted)] leading-relaxed">
              Script Breakdown &amp; Stripboard automatically parses scenes, page eighths, and
              Cast IDs from your project&apos;s screenplay.
            </p>
            <button
              type="button"
              onClick={() => onOpenSubModule('Screenplays')}
              className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
            >
              Open Screenplays
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="project-breakdown-workspace"
      className={`fs-anim-view flex-1 flex flex-col h-full min-h-0 overflow-hidden ${
        darkMode ? 'bg-[#0D1117] text-[#F0F6FC]' : 'bg-[#F4F5F7] text-[#172B4D]'
      }`}
    >
      {/* ── TOP UNIFIED WORKSPACE HEADER (Desktop + Compact Mobile) ── */}
      <header
        data-testid="breakdown-workspace-header"
        className={`shrink-0 border-b ${
          darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
        }`}
      >
        <div className="px-3 md:px-4 h-13 flex items-center justify-between gap-2">
          {/* Left: Nav Toggle, Back, Title & Screenplay Picker */}
          <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
            <button
              type="button"
              onClick={onToggleMainNav}
              aria-label={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
              className="hidden md:flex p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-hover)] text-[var(--txt-muted)] cursor-pointer"
            >
              <PanelLeft size={16} />
            </button>
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Project"
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-hover)] text-[var(--txt)] cursor-pointer shrink-0"
            >
              <ArrowLeft size={16} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xs md:text-sm font-extrabold truncate text-[var(--txt)]">
                  {project.name}
                </h1>
                <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DEEBFF] text-[#0052CC]">
                  Breakdown Suite
                </span>
              </div>
              <div className="text-[10px] text-[var(--txt-muted)] truncate">
                {activeDoc.scenes.length} Scenes · {activeDoc.shootDays.length} Shoot Days ·{' '}
                {breakdownPct}% Tagged
              </div>
            </div>
          </div>

          {/* Right: Desktop Controls */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {screenplays.length > 0 && (
              <select
                aria-label="Select Screenplay"
                data-testid="select-breakdown-screenplay"
                value={activeScreenplay?.id || ''}
                onChange={(e) => setSelectedScreenplayId(Number(e.target.value))}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold max-w-[200px] truncate ${
                  darkMode
                    ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                    : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                }`}
              >
                {screenplays.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} ({sp.version})
                  </option>
                ))}
              </select>
            )}

            {canEdit && (
              <button
                type="button"
                data-testid="btn-sync-screenplay-breakdown"
                onClick={handleSyncFromScreenplay}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  darkMode
                    ? 'border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-[#F0F6FC]'
                    : 'border-[#DFE1E6] bg-white hover:bg-[#F4F5F7] text-[#172B4D]'
                }`}
              >
                <RefreshCw size={13} /> Sync Script
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenSubModule('Shot Lists')}
              className="px-2.5 py-1.5 rounded-lg bg-[#DEEBFF] hover:bg-[#B3D4FF] text-[#0052CC] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Clapperboard size={13} /> Shot Lists
            </button>
          </div>

          {/* Right: Mobile Compact Actions */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            {canEdit && (
              <button
                type="button"
                aria-label="Sync from Screenplay"
                onClick={handleSyncFromScreenplay}
                className="p-2 rounded-lg border border-[var(--border)] text-[var(--txt)]"
              >
                <RefreshCw size={15} />
              </button>
            )}
            <button
              type="button"
              data-testid="btn-mobile-breakdown-more"
              aria-label="More Breakdown Options"
              onClick={() => setMobileMoreOpen(true)}
              className="p-2 rounded-lg border border-[var(--border)] text-[var(--txt)]"
            >
              <MoreVertical size={15} />
            </button>
          </div>
        </div>

        {/* 5-Tab Bar (Compact horizontally scrollable pills on Mobile with auto-center, underline tabs on Desktop) */}
        <div
          className={`px-2.5 md:px-4 py-1.5 md:py-0 border-t flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            darkMode ? 'border-[#30363D]' : 'border-[#EBECF0]'
          }`}
        >
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                ref={(node) => {
                  tabButtonRefs.current[t.id] = node;
                }}
                type="button"
                data-testid={`breakdown-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`px-2.5 sm:px-3 py-1.5 md:py-2.5 rounded-full md:rounded-none text-[11px] sm:text-xs font-bold flex items-center gap-1 sm:gap-1.5 shrink-0 cursor-pointer transition-colors md:border-b-2 ${
                  isActive
                    ? 'bg-[#0052CC] text-white md:bg-transparent md:text-[#0052CC] md:border-[#0052CC] shadow-xs md:shadow-none'
                    : darkMode
                    ? 'bg-[#0D1117] text-[#8B949E] md:bg-transparent md:border-transparent hover:text-[#F0F6FC]'
                    : 'bg-[#F4F5F7] text-[#5E6C84] md:bg-transparent md:border-transparent hover:text-[#172B4D]'
                }`}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.shortLabel}</span>
                {t.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      isActive
                        ? 'bg-white/25 text-white md:bg-[#DEEBFF] md:text-[#0052CC]'
                        : darkMode
                        ? 'bg-[#21262D] text-[#C9D1D9]'
                        : 'bg-[#EBECF0] text-[#42526E]'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* ── MAIN TAB CONTENT ── */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {/* =================================================================
            TAB 1: SCRIPT BREAKDOWN (3-PANE DESKTOP + 2-MODE MOBILE)
        ================================================================= */}
        {activeTab === 'breakdown' && activeScene && (
          <div data-testid="breakdown-editor-view" className="h-full flex flex-col md:flex-row min-h-0">
            {/* MOBILE TOP SCENE PICKER & 2-MODE TOGGLE (< 768px) */}
            <div
              className={`md:hidden shrink-0 px-3 py-2 border-b space-y-2 ${
                darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  aria-label="Previous Scene"
                  disabled={activeSceneIndex <= 0}
                  onClick={() =>
                    setSelectedSceneId(activeDoc.scenes[Math.max(0, activeSceneIndex - 1)].id)
                  }
                  className="p-1.5 rounded-lg border border-[var(--border)] disabled:opacity-35"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  data-testid="btn-mobile-scene-picker"
                  onClick={() => setMobileScenePickerOpen(true)}
                  className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D]'
                      : 'bg-[#F4F5F7] border-[#DFE1E6]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold truncate text-[var(--txt)]">
                      Sc {activeScene.sceneNumber} · {activeScene.location}
                    </div>
                    <div className="text-[10px] text-[var(--txt-muted)]">
                      {activeScene.intExt} · {activeScene.timeOfDay} ·{' '}
                      {formatPageEighths(activeScene.pageEighths)}
                    </div>
                  </div>
                  <ChevronDown size={14} className="shrink-0 text-[var(--txt-muted)]" />
                </button>
                <button
                  type="button"
                  aria-label="Next Scene"
                  disabled={activeSceneIndex >= activeDoc.scenes.length - 1}
                  onClick={() =>
                    setSelectedSceneId(
                      activeDoc.scenes[
                        Math.min(activeDoc.scenes.length - 1, activeSceneIndex + 1)
                      ].id
                    )
                  }
                  className="p-1.5 rounded-lg border border-[var(--border)] disabled:opacity-35"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <div
                  className={`flex-1 grid grid-cols-2 p-0.5 rounded-lg border ${
                    darkMode ? 'bg-[#0D1117] border-[#30363D]' : 'bg-[#F4F5F7] border-[#DFE1E6]'
                  }`}
                >
                  <button
                    type="button"
                    data-testid="mobile-bd-mode-script"
                    onClick={() => setMobileBreakdownSubView('script')}
                    className={`py-1 rounded-md text-xs font-bold transition-colors ${
                      mobileBreakdownSubView === 'script'
                        ? 'bg-[#0052CC] text-white'
                        : 'text-[var(--txt-muted)]'
                    }`}
                  >
                    Script Text
                  </button>
                  <button
                    type="button"
                    data-testid="mobile-bd-mode-tags"
                    onClick={() => setMobileBreakdownSubView('tags')}
                    className={`py-1 rounded-md text-xs font-bold transition-colors ${
                      mobileBreakdownSubView === 'tags'
                        ? 'bg-[#0052CC] text-white'
                        : 'text-[var(--txt-muted)]'
                    }`}
                  >
                    Scene Tags ({activeScene.elements.length})
                  </button>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    data-testid="btn-mobile-add-element"
                    onClick={() => openTagModal('')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                  >
                    <Plus size={14} /> Tag
                  </button>
                )}
              </div>
            </div>

            {/* DESKTOP LEFT PANE: SCENE NAVIGATOR */}
            <aside
              className={`hidden md:flex flex-col shrink-0 border-r transition-all ${
                desktopNavCollapsed ? 'w-12' : 'w-64'
              } ${darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'}`}
            >
              <div className="p-2.5 border-b border-[var(--border)] flex items-center justify-between gap-1.5">
                {!desktopNavCollapsed && (
                  <div className="relative flex-1">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-muted)]"
                    />
                    <input
                      type="text"
                      value={sceneNavSearch}
                      onChange={(e) => setSceneNavSearch(e.target.value)}
                      placeholder="Filter scenes..."
                      className={`w-full pl-8 pr-2 py-1 rounded-lg border text-xs focus:outline-none focus:border-[#0052CC] ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                          : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                      }`}
                    />
                  </div>
                )}
                <button
                  type="button"
                  aria-label={desktopNavCollapsed ? 'Expand Scene List' : 'Collapse Scene List'}
                  onClick={() => setDesktopNavCollapsed((v) => !v)}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--txt-muted)] cursor-pointer shrink-0"
                >
                  {desktopNavCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
                </button>
              </div>

              {!desktopNavCollapsed && (
                <>
                  {/* Breakdown Progress Bar */}
                  <div className="px-3 py-2 border-b border-[var(--border)]">
                    <div className="flex items-center justify-between text-[10px] font-bold text-[var(--txt-muted)] mb-1">
                      <span>Breakdown Progress</span>
                      <span>
                        {taggedScenesCount}/{totalScenesCount} ({breakdownPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                      <div
                        className="h-full bg-[#006644] transition-all"
                        style={{ width: `${breakdownPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Scene List */}
                  <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {filteredNavScenes.map((sc) => {
                      const isSel = sc.id === activeScene.id;
                      const col = getStripColorSpec(sc.intExt, sc.timeOfDay);
                      const shots = shotCountsByScene[sc.sceneNumber] || 0;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          data-testid={`bd-nav-scene-${sc.sceneNumber}`}
                          onClick={() => setSelectedSceneId(sc.id)}
                          className={`w-full text-left p-2 rounded-lg border transition-all cursor-pointer ${
                            isSel
                              ? darkMode
                                ? 'bg-[#1F6FEB]/20 border-[#58A6FF]'
                                : 'bg-[#DEEBFF]/75 border-[#0052CC]'
                              : darkMode
                              ? 'bg-[#0D1117]/60 border-transparent hover:border-[#30363D]'
                              : 'bg-transparent border-transparent hover:bg-[#F4F5F7]'
                          }`}
                          style={{ borderLeftWidth: '4px', borderLeftColor: col.accentBarHex }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-[var(--txt)]">
                              Sc {sc.sceneNumber}
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-semibold text-[var(--txt-muted)]">
                                {formatPageEighths(sc.pageEighths)}
                              </span>
                              {sc.elements.length > 0 && (
                                <CheckCircle2 size={12} className="text-[#006644]" />
                              )}
                            </div>
                          </div>
                          <div className="text-[11px] font-bold text-[var(--txt)] truncate mt-0.5">
                            {sc.location}
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-[var(--txt-muted)] mt-0.5">
                            <span>
                              {sc.intExt} · {sc.timeOfDay}
                            </span>
                            <span>
                              {sc.elements.length} tags{shots > 0 ? ` · ${shots} shots` : ''}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </aside>

            {/* CENTER PANE: INTERACTIVE SCRIPT READER (Highlight-to-Tag) */}
            <section
              className={`flex-1 min-w-0 overflow-y-auto p-3 md:p-6 ${
                mobileBreakdownSubView === 'tags' ? 'hidden md:block' : 'block'
              }`}
            >
              <div
                className={`max-w-3xl mx-auto rounded-2xl border shadow-sm overflow-hidden ${
                  darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
                }`}
              >
                {/* Active Scene Banner */}
                {(() => {
                  const col = getStripColorSpec(activeScene.intExt, activeScene.timeOfDay);
                  return (
                    <div
                      className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
                      style={{
                        borderLeft: `5px solid ${col.accentBarHex}`,
                        backgroundColor: darkMode ? col.stripBgDark : col.stripBgLight,
                        borderBottomColor: darkMode ? col.stripBorderDark : col.stripBorderLight,
                        color: darkMode ? col.stripTextDark : col.stripTextLight,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                          Scene {activeScene.sceneNumber} · {activeScene.intExt} ·{' '}
                          {activeScene.timeOfDay} · {formatPageEighths(activeScene.pageEighths)}
                        </div>
                        <div className="text-sm font-extrabold truncate">{activeScene.heading}</div>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          data-testid="btn-desktop-tag-element"
                          onClick={() => openTagModal('')}
                          className="hidden md:flex px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Tag size={13} /> + Tag Element
                        </button>
                      )}
                    </div>
                  );
                })()}

                {/* Highlight-to-Tag Tip Strip */}
                {canEdit && (
                  <div
                    className={`px-4 py-2 border-b text-[11px] flex items-center justify-between gap-2 ${
                      darkMode
                        ? 'bg-[#0D1117]/70 border-[#30363D] text-[#8B949E]'
                        : 'bg-[#F8FAFC] border-[#EBECF0] text-[#5E6C84]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Sparkles size={13} className="text-[#0052CC] shrink-0" />
                      Highlight any prop, costume, vehicle, or VFX word in the script below to tag it instantly.
                    </span>
                  </div>
                )}

                {/* Screenplay Lines */}
                <div
                  onMouseUp={handleScriptMouseUp}
                  className="p-4 md:p-7 font-mono text-[13px] md:text-[14px] leading-relaxed select-text space-y-2.5"
                >
                  {(activeScene.lines || []).length === 0 ? (
                    <div className="py-8 text-center font-sans text-xs text-[var(--txt-muted)]">
                      No script text in this scene yet. Add elements manually using &ldquo;+ Tag Element&rdquo;.
                    </div>
                  ) : (
                    activeScene.lines.map((line) => {
                      const highlighted = renderHighlightedScriptText(
                        line.text,
                        activeScene.elements,
                        darkMode
                      );
                      if (line.type === 'scene') {
                        return (
                          <div
                            key={line.id}
                            className="font-bold uppercase tracking-wide border-b border-[var(--border)] pb-1.5"
                          >
                            {highlighted}
                          </div>
                        );
                      }
                      if (line.type === 'character') {
                        return (
                          <div key={line.id} className="text-center font-bold uppercase pt-2">
                            {highlighted}
                          </div>
                        );
                      }
                      if (line.type === 'parenthetical') {
                        return (
                          <div key={line.id} className="text-center italic opacity-80">
                            {highlighted}
                          </div>
                        );
                      }
                      if (line.type === 'dialogue') {
                        return (
                          <div key={line.id} className="max-w-[78%] mx-auto">
                            {highlighted}
                          </div>
                        );
                      }
                      if (line.type === 'transition') {
                        return (
                          <div key={line.id} className="text-right font-bold uppercase">
                            {highlighted}
                          </div>
                        );
                      }
                      return <div key={line.id}>{highlighted}</div>;
                    })
                  )}
                </div>
              </div>
            </section>

            {/* RIGHT PANE: ACTIVE SCENE BREAKDOWN SHEET & TAGGED ELEMENTS */}
            <aside
              className={`w-full md:w-80 lg:w-[340px] shrink-0 border-l overflow-y-auto p-3.5 space-y-4 ${
                mobileBreakdownSubView === 'script' ? 'hidden md:block' : 'block'
              } ${darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'}`}
            >
              {/* Scene Meta & Quick Shot List Link */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--txt-muted)]">
                    Scene {activeScene.sceneNumber} Sheet
                  </h2>
                  <button
                    type="button"
                    onClick={() => onOpenSubModule('Shot Lists')}
                    className="text-[11px] font-bold text-[#0052CC] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Clapperboard size={12} />
                    {shotCountsByScene[activeScene.sceneNumber] || 0} Shots →
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-[var(--txt-muted)] mb-0.5">
                      Status
                    </label>
                    <select
                      aria-label="Scene Breakdown Status"
                      disabled={!canEdit}
                      value={activeScene.status}
                      onChange={(e) =>
                        handleUpdateSceneMeta(activeScene.id, {
                          status: e.target.value as BreakdownSceneStatus,
                        })
                      }
                      className={`w-full px-2 py-1.5 rounded-lg border text-xs font-bold ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                          : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                      }`}
                    >
                      <option value="Draft">Draft</option>
                      <option value="Tagged">Tagged</option>
                      <option value="Locked">Locked</option>
                      <option value="Shot">Shot</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[var(--txt-muted)] mb-0.5">
                      Est. Time (mins)
                    </label>
                    <input
                      type="number"
                      min={10}
                      step={15}
                      disabled={!canEdit}
                      value={activeScene.estShootMinutes}
                      onChange={(e) =>
                        handleUpdateSceneMeta(activeScene.id, {
                          estShootMinutes: Math.max(10, Number(e.target.value) || 30),
                        })
                      }
                      className={`w-full px-2 py-1.5 rounded-lg border text-xs font-bold ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                          : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[var(--txt-muted)] mb-0.5">
                      Script Day
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={activeScene.scriptDay}
                      onChange={(e) =>
                        handleUpdateSceneMeta(activeScene.id, { scriptDay: e.target.value })
                      }
                      className={`w-full px-2 py-1.5 rounded-lg border text-xs font-semibold ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                          : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[var(--txt-muted)] mb-0.5">
                      Unit
                    </label>
                    <select
                      aria-label="Shooting Unit"
                      disabled={!canEdit}
                      value={activeScene.unit}
                      onChange={(e) =>
                        handleUpdateSceneMeta(activeScene.id, {
                          unit: e.target.value as BreakdownSceneSheet['unit'],
                        })
                      }
                      className={`w-full px-2 py-1.5 rounded-lg border text-xs font-bold ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                          : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                      }`}
                    >
                      <option value="Main Unit">Main Unit</option>
                      <option value="2nd Unit">2nd Unit</option>
                      <option value="Splinter Unit">Splinter Unit</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[var(--txt-muted)] mb-0.5">
                    Scene Synopsis
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canEdit}
                    value={activeScene.synopsis}
                    onChange={(e) =>
                      handleUpdateSceneMeta(activeScene.id, { synopsis: e.target.value })
                    }
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs resize-none focus:outline-none focus:border-[#0052CC] ${
                      darkMode
                        ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                        : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                    }`}
                  />
                </div>
              </div>

              {/* Categorized Tagged Elements */}
              <div className="pt-3 border-t border-[var(--border)] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--txt-muted)]">
                    Tagged Elements ({activeScene.elements.length})
                  </span>
                  {canCreate && (
                    <button
                      type="button"
                      onClick={() => openTagModal('')}
                      className="text-xs font-bold text-[#0052CC] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus size={13} /> Add
                    </button>
                  )}
                </div>

                {activeScene.elements.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-[var(--border)] text-center text-xs text-[var(--txt-muted)]">
                    No elements tagged in this scene yet.
                  </div>
                ) : (
                  BREAKDOWN_CATEGORIES.map((cat) => {
                    const items = activeScene.elements.filter((e) => e.category === cat.id);
                    if (items.length === 0) return null;
                    return (
                      <div key={cat.id} className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[var(--txt)]">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat.hex }}
                          />
                          {cat.label} ({items.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {items.map((el) => (
                            <span
                              key={el.id}
                              data-testid={`scene-element-chip-${el.id}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold"
                              style={{
                                backgroundColor: darkMode ? cat.bgDark : cat.bgLight,
                                color: darkMode ? cat.textDark : cat.textLight,
                                borderColor: darkMode ? cat.borderDark : cat.borderLight,
                              }}
                            >
                              {el.castId && <span className="opacity-75">#{el.castId}</span>}
                              <span>{el.name}</span>
                              {el.quantity > 1 && <span className="opacity-75">×{el.quantity}</span>}
                              {canDelete && (
                                <button
                                  type="button"
                                  aria-label={`Remove ${el.name}`}
                                  onClick={() => handleRemoveElement(activeScene.id, el.id)}
                                  className="ml-0.5 hover:opacity-70 cursor-pointer"
                                >
                                  <X size={11} />
                                </button>
                              )}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          </div>
        )}

        {/* =================================================================
            TAB 2: COLOR-CODED DRAG-AND-DROP STRIPBOARD
        ================================================================= */}
        {activeTab === 'stripboard' && (
          <div data-testid="breakdown-stripboard-view" className="h-full flex flex-col min-h-0">
            {/* Stripboard Controls Bar — Clean single row on Mobile, full legend on Desktop */}
            <div
              className={`shrink-0 px-2.5 md:px-4 py-2 border-b flex items-center justify-between gap-1.5 md:gap-2 ${
                darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {canCreate && (
                  <button
                    type="button"
                    data-testid="btn-add-shoot-day"
                    onClick={handleAddShootDay}
                    className="px-2.5 md:px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] md:text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus size={13} />
                    <span className="md:hidden">Day</span>
                    <span className="hidden md:inline">Add Shoot Day</span>
                  </button>
                )}

                {canEdit && (
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      data-testid="btn-stripboard-autosort"
                      onClick={() => setShowAutoSortMenu((v) => !v)}
                      className={`px-2 md:px-2.5 py-1.5 rounded-lg border text-[11px] md:text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        darkMode
                          ? 'border-[#30363D] bg-[#0D1117] text-[#F0F6FC]'
                          : 'border-[#DFE1E6] bg-[#F4F5F7] text-[#172B4D]'
                      }`}
                    >
                      <SlidersHorizontal size={13} />
                      <span className="md:hidden">Sort</span>
                      <span className="hidden md:inline">Auto-Sort</span>
                      <ChevronDown size={12} />
                    </button>
                    {showAutoSortMenu && (
                      <>
                        {/* Backdrop to close Auto-Sort menu on outside tap */}
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setShowAutoSortMenu(false)}
                        />
                        <div
                          data-testid="stripboard-autosort-menu"
                          className={`absolute left-0 mt-1 w-56 rounded-xl border shadow-xl z-30 p-1.5 space-y-0.5 ${
                            darkMode
                              ? 'bg-[#161B22] border-[#30363D]'
                              : 'bg-white border-[#DFE1E6]'
                          }`}
                        >
                          {(
                            [
                              ['location', 'Group by Location (Min Moves)'],
                              ['int_ext_time', 'Group by INT/EXT & Day/Night'],
                              ['cast', 'Group by Cast Member'],
                              ['script_order', 'Reset to Script Order'],
                            ] as [StripboardSortStrategy, string][]
                          ).map(([strat, label]) => (
                            <button
                              key={strat}
                              type="button"
                              data-testid={`autosort-option-${strat}`}
                              onClick={() => handleAutoSort(strat)}
                              className={`w-full text-left px-2.5 py-2 md:py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                darkMode
                                  ? 'hover:bg-[#21262D] text-[#F0F6FC]'
                                  : 'hover:bg-[#F4F5F7] text-[#172B4D]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  data-testid="btn-toggle-boneyard"
                  onClick={() => {
                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                      setMobileBoneyardOpen(true);
                    } else {
                      setShowBoneyard((v) => !v);
                    }
                  }}
                  className={`px-2 md:px-2.5 py-1.5 rounded-lg border text-[11px] md:text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                    showBoneyard
                      ? 'md:border-[#0052CC] md:text-[#0052CC] md:bg-[#DEEBFF]/40 border-[#DFE1E6] dark:border-[#30363D] text-[var(--txt)]'
                      : darkMode
                      ? 'border-[#30363D] text-[#8B949E]'
                      : 'border-[#DFE1E6] text-[#5E6C84]'
                  }`}
                >
                  <span>Boneyard</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      activeDoc.unscheduledSceneIds.length > 0
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : darkMode
                        ? 'bg-[#21262D] text-[#8B949E]'
                        : 'bg-[#EBECF0] text-[#5E6C84]'
                    }`}
                  >
                    {activeDoc.unscheduledSceneIds.length}
                  </span>
                </button>
              </div>

              {/* Strip Legend (Desktop) + Export PDF */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden lg:flex items-center gap-2 text-[10px] font-bold">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#64748B] border border-slate-400" />
                    INT DAY
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#EAB308]" />
                    EXT DAY
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" />
                    INT NIGHT
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                    EXT NIGHT
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#F97316]" />
                    DAWN/DUSK
                  </span>
                </div>
                {canExport && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="btn-stripboard-export-xlsx"
                      aria-label="Export Stripboard XLSX"
                      onClick={() => void handleExportStripboardXlsx()}
                      className={`px-2 md:px-2.5 py-1.5 rounded-lg border text-[11px] md:text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        darkMode
                          ? 'border-[#30363D] bg-[#0D1117] text-[#3FB950] hover:bg-[#21262D]'
                          : 'border-[#ABF5D1] bg-[#E3FCEF] text-[#006644] hover:brightness-95'
                      }`}
                    >
                      <FileSpreadsheet size={13} />
                      <span className="md:hidden">XLSX</span>
                      <span className="hidden md:inline">Export XLSX</span>
                    </button>
                    <button
                      type="button"
                      data-testid="btn-stripboard-export-pdf"
                      aria-label="Export Stripboard PDF"
                      onClick={handleExportSchedulePdf}
                      className={`px-2 md:px-2.5 py-1.5 rounded-lg border text-[11px] md:text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        darkMode
                          ? 'border-[#30363D] bg-[#0D1117] text-[#C9D1D9] hover:bg-[#21262D]'
                          : 'border-[#DFE1E6] bg-white text-[#172B4D] hover:bg-[#F4F5F7]'
                      }`}
                    >
                      <Download size={13} />
                      <span className="md:hidden">PDF</span>
                      <span className="hidden md:inline">Export PDF</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Stripboard Body: Main Shoot Days + Optional Boneyard & Inspector */}
            <div className="flex-1 min-h-0 flex overflow-hidden">
              <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-4">
                {activeDoc.shootDays.map((day) => {
                  const summary = computeShootDaySummary(activeDoc, day);
                  const isCollapsed = Boolean(collapsedDayIds[day.id]);
                  const isDropTarget = dragOverTarget === day.id;

                  return (
                    <div
                      key={day.id}
                      data-testid={`stripboard-day-${day.dayNumber}`}
                      onDragOver={(e) => {
                        if (!canEdit) return;
                        e.preventDefault();
                        setDragOverTarget(day.id);
                      }}
                      onDragLeave={() => setDragOverTarget(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverTarget(null);
                        if (canEdit && draggingSceneId) {
                          handleMoveStrip(draggingSceneId, day.id);
                          setDraggingSceneId(null);
                        }
                      }}
                      className={`rounded-xl border overflow-hidden transition-all ${
                        isDropTarget
                          ? 'ring-2 ring-[#0052CC] border-[#0052CC]'
                          : darkMode
                          ? 'bg-[#161B22] border-[#30363D]'
                          : 'bg-white border-[#DFE1E6]'
                      }`}
                    >
                      {/* Shoot Day Break Banner */}
                      <div className="px-3 md:px-3.5 py-2 md:py-2.5 bg-[#172B4D] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
                        <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              aria-label={isCollapsed ? `Expand ${day.label}` : `Collapse ${day.label}`}
                              onClick={() =>
                                setCollapsedDayIds((prev) => ({ ...prev, [day.id]: !prev[day.id] }))
                              }
                              className="p-1 rounded hover:bg-white/10 cursor-pointer shrink-0"
                            >
                              {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                            </button>
                            <span className="text-xs md:text-sm font-extrabold truncate">
                              {day.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {canEdit ? (
                              <input
                                type="date"
                                aria-label={`${day.label} Shoot Date`}
                                value={day.shootDate || ''}
                                onChange={(e) =>
                                  persistDoc(
                                    updateStripboardShootDay(
                                      activeDoc,
                                      day.id,
                                      { shootDate: e.target.value },
                                      currentActorLabel
                                    )
                                  )
                                }
                                className="bg-white/10 border border-white/20 rounded px-1.5 py-0.5 text-[10px] sm:text-[11px] text-white max-w-[126px]"
                              />
                            ) : (
                              day.shootDate && (
                                <span className="text-[11px] opacity-80">{day.shootDate}</span>
                              )
                            )}
                            {canDelete && activeDoc.shootDays.length > 1 && (
                              <button
                                type="button"
                                aria-label={`Delete ${day.label}`}
                                onClick={() => {
                                  persistDoc(
                                    deleteStripboardShootDay(activeDoc, day.id, currentActorLabel)
                                  );
                                  showToast(`Removed ${day.label}; scenes moved to Boneyard.`);
                                }}
                                className="sm:hidden p-1 rounded hover:bg-rose-500/30 text-rose-200 cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-2 pl-6 sm:pl-0 text-[10px] sm:text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-white/15 font-bold">
                            {summary.sceneCount} Sc
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/15 font-bold">
                            {formatPageEighths(summary.totalEighths)}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/15 font-bold flex items-center gap-1">
                            <Clock size={11} /> {formatShootMinutes(summary.totalEstMinutes)}
                          </span>
                          {canDelete && activeDoc.shootDays.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Delete ${day.label}`}
                              onClick={() => {
                                persistDoc(
                                  deleteStripboardShootDay(activeDoc, day.id, currentActorLabel)
                                );
                                showToast(`Removed ${day.label}; scenes moved to Boneyard.`);
                              }}
                              className="hidden sm:inline-flex p-1 rounded hover:bg-rose-500/30 text-rose-200 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Overload / Conflict Warnings */}
                      {summary.warnings.length > 0 && !isCollapsed && (
                        <div
                          className={`px-3 md:px-3.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 border-b ${
                            darkMode
                              ? 'bg-amber-500/15 text-amber-300 border-[#30363D]'
                              : 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]'
                          }`}
                        >
                          <AlertTriangle size={13} className="shrink-0" />
                          <span className="leading-snug">{summary.warnings.join(' · ')}</span>
                        </div>
                      )}

                      {/* Strips Inside Shoot Day */}
                      {!isCollapsed && (
                        <div className="divide-y divide-[var(--border)]">
                          {day.sceneIds.length === 0 ? (
                            <div className="p-5 text-center text-xs text-[var(--txt-muted)]">
                              Drag scene strips here or use &ldquo;Move&rdquo; on any strip to schedule for{' '}
                              {day.label}.
                            </div>
                          ) : (
                            day.sceneIds.map((sid, sIdx) => {
                              const sc = sceneMap.get(sid);
                              if (!sc) return null;
                              const color = getStripColorSpec(sc.intExt, sc.timeOfDay);
                              const castTags = sc.elements.filter((e) => e.category === 'cast');
                              const shots = shotCountsByScene[sc.sceneNumber] || 0;

                              return (
                                <div
                                  key={sid}
                                  data-testid={`strip-card-sc-${sc.sceneNumber}`}
                                  draggable={canEdit}
                                  onDragStart={() => setDraggingSceneId(sid)}
                                  onDragEnd={() => {
                                    setDraggingSceneId(null);
                                    setDragOverTarget(null);
                                  }}
                                  onClick={() => {
                                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                      setMobileMoveStripSceneId(sid);
                                    } else {
                                      setInspectedSceneId(sid);
                                    }
                                  }}
                                  className="px-2.5 sm:px-3 py-2.5 flex items-start sm:items-center gap-2 sm:gap-2.5 cursor-pointer transition-all hover:brightness-[0.98]"
                                  style={{
                                    borderLeft: `6px solid ${color.accentBarHex}`,
                                    backgroundColor: darkMode
                                      ? color.stripBgDark
                                      : color.stripBgLight,
                                    color: darkMode ? color.stripTextDark : color.stripTextLight,
                                  }}
                                >
                                  {canEdit && (
                                    <GripVertical
                                      size={14}
                                      className="hidden sm:block shrink-0 opacity-50 cursor-grab"
                                    />
                                  )}

                                  {/* Scene # + I/E */}
                                  <div className="w-11 sm:w-16 shrink-0 pt-0.5 sm:pt-0">
                                    <div className="text-xs font-extrabold">
                                      Sc {sc.sceneNumber}
                                    </div>
                                    <div className="text-[10px] font-bold opacity-75">
                                      {sc.intExt}
                                    </div>
                                  </div>

                                  {/* Location, Inline Mobile Meta, Synopsis & Cast */}
                                  <div className="flex-1 min-w-0">
                                    <div className="text-xs font-extrabold truncate">
                                      {sc.location}
                                    </div>
                                    {/* Mobile compact meta pill line */}
                                    <div className="sm:hidden flex items-center gap-1.5 text-[10px] font-bold opacity-80 mt-0.5">
                                      <span>{sc.timeOfDay}</span>
                                      <span>·</span>
                                      <span>{formatPageEighths(sc.pageEighths)}</span>
                                      <span>·</span>
                                      <span>{formatShootMinutes(sc.estShootMinutes)}</span>
                                      {sc.elements.length > 0 && (
                                        <>
                                          <span>·</span>
                                          <span>{sc.elements.length} tags</span>
                                        </>
                                      )}
                                    </div>
                                    <div className="text-[11px] opacity-80 truncate mt-0.5 sm:mt-0">
                                      {sc.synopsis}
                                    </div>
                                    {/* Cast ID pills */}
                                    {castTags.length > 0 && (
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {castTags.slice(0, 6).map((c) => (
                                          <span
                                            key={c.id}
                                            className="px-1.5 py-0.2 rounded bg-black/10 dark:bg-white/10 text-[10px] font-bold"
                                          >
                                            {c.castId ? `#${c.castId} ` : ''}
                                            {c.name}
                                          </span>
                                        ))}
                                        {castTags.length > 6 && (
                                          <span className="text-[10px] font-bold opacity-75">
                                            +{castTags.length - 6}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {/* Desktop D/N + Pages + Shots */}
                                  <div className="hidden sm:flex flex-col items-end shrink-0 text-right">
                                    <span className="text-[11px] font-extrabold">
                                      {sc.timeOfDay}
                                    </span>
                                    <span className="text-[10px] font-bold opacity-80">
                                      {formatPageEighths(sc.pageEighths)} ·{' '}
                                      {formatShootMinutes(sc.estShootMinutes)}
                                    </span>
                                    <span className="text-[10px] opacity-75">
                                      {sc.elements.length} tags
                                      {shots > 0 ? ` · ${shots} shots` : ''}
                                    </span>
                                  </div>

                                  {/* Reorder / Move Actions */}
                                  {canEdit && (
                                    <div
                                      className="flex items-center gap-1 shrink-0"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        aria-label={`Move Scene ${sc.sceneNumber} Up`}
                                        disabled={sIdx === 0}
                                        onClick={() => handleReorderWithinDay(day.id, sid, 'up')}
                                        className="hidden sm:flex p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowUp size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={`Move Scene ${sc.sceneNumber} Down`}
                                        disabled={sIdx === day.sceneIds.length - 1}
                                        onClick={() => handleReorderWithinDay(day.id, sid, 'down')}
                                        className="hidden sm:flex p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowDown size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        data-testid={`btn-move-strip-sc-${sc.sceneNumber}`}
                                        aria-label={`Move or Schedule Scene ${sc.sceneNumber}`}
                                        onClick={() => setMobileMoveStripSceneId(sid)}
                                        className="px-2 py-1 rounded-md bg-black/10 dark:bg-white/15 text-[10px] font-bold cursor-pointer"
                                      >
                                        Move
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* DESKTOP RIGHT SIDEBAR: UNSCHEDULED BONEYARD OR INSPECTED SCENE */}
              {(showBoneyard || inspectedScene) && (
                <aside
                  className={`hidden md:flex flex-col w-80 shrink-0 border-l overflow-y-auto p-3.5 space-y-4 ${
                    darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-white border-[#DFE1E6]'
                  }`}
                >
                  {inspectedScene && (
                    <div
                      data-testid="stripboard-scene-inspector"
                      className={`p-3 rounded-xl border space-y-2.5 ${
                        darkMode ? 'bg-[#0D1117] border-[#30363D]' : 'bg-[#F8FAFC] border-[#DFE1E6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-extrabold uppercase text-[#0052CC]">
                            Scene {inspectedScene.sceneNumber} Inspector
                          </div>
                          <div className="text-xs font-extrabold text-[var(--txt)]">
                            {inspectedScene.heading}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Close Scene Inspector"
                          onClick={() => setInspectedSceneId(null)}
                          className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <p className="text-[11px] text-[var(--txt-muted)]">
                        {inspectedScene.synopsis}
                      </p>
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                        <span className="px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                          {formatPageEighths(inspectedScene.pageEighths)}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--txt)]">
                          Est. {formatShootMinutes(inspectedScene.estShootMinutes)}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--txt)]">
                          {shotCountsByScene[inspectedScene.sceneNumber] || 0} Shots
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {inspectedScene.elements.map((el) => {
                          const sp = getBreakdownCategorySpec(el.category);
                          return (
                            <span
                              key={el.id}
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold border"
                              style={{
                                backgroundColor: darkMode ? sp.bgDark : sp.bgLight,
                                color: darkMode ? sp.textDark : sp.textLight,
                                borderColor: darkMode ? sp.borderDark : sp.borderLight,
                              }}
                            >
                              {el.name}
                            </span>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSceneId(inspectedScene.id);
                          setActiveTab('breakdown');
                        }}
                        className="w-full py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
                      >
                        Open in Script Breakdown
                      </button>
                    </div>
                  )}

                  {showBoneyard && (
                    <div
                      data-testid="stripboard-boneyard"
                      onDragOver={(e) => {
                        if (!canEdit) return;
                        e.preventDefault();
                        setDragOverTarget('unscheduled');
                      }}
                      onDragLeave={() => setDragOverTarget(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverTarget(null);
                        if (canEdit && draggingSceneId) {
                          handleMoveStrip(draggingSceneId, 'unscheduled');
                          setDraggingSceneId(null);
                        }
                      }}
                      className={`flex-1 rounded-xl border border-dashed p-3 space-y-2 ${
                        dragOverTarget === 'unscheduled'
                          ? 'border-[#0052CC] bg-[#DEEBFF]/20'
                          : 'border-[var(--border)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--txt-muted)]">
                          Unscheduled Boneyard ({activeDoc.unscheduledSceneIds.length})
                        </span>
                      </div>
                      {activeDoc.unscheduledSceneIds.length === 0 ? (
                        <p className="text-[11px] text-[var(--txt-muted)] py-6 text-center">
                          All scenes are currently scheduled into Shoot Days. Drop strips here to
                          unschedule.
                        </p>
                      ) : (
                        activeDoc.unscheduledSceneIds.map((sid) => {
                          const sc = sceneMap.get(sid);
                          if (!sc) return null;
                          const col = getStripColorSpec(sc.intExt, sc.timeOfDay);
                          return (
                            <div
                              key={sid}
                              draggable={canEdit}
                              onDragStart={() => setDraggingSceneId(sid)}
                              className="p-2.5 rounded-lg border cursor-grab flex items-center justify-between gap-2"
                              style={{
                                borderLeft: `4px solid ${col.accentBarHex}`,
                                backgroundColor: darkMode ? col.stripBgDark : col.stripBgLight,
                                borderColor: darkMode ? col.stripBorderDark : col.stripBorderLight,
                                color: darkMode ? col.stripTextDark : col.stripTextLight,
                              }}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold">
                                  Sc {sc.sceneNumber} · {sc.location}
                                </div>
                                <div className="text-[10px] opacity-80">
                                  {sc.intExt} · {sc.timeOfDay} · {formatPageEighths(sc.pageEighths)}
                                </div>
                              </div>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => setMobileMoveStripSceneId(sid)}
                                  className="px-2 py-1 rounded bg-black/10 text-[10px] font-bold cursor-pointer shrink-0"
                                >
                                  Assign
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </aside>
              )}
            </div>
          </div>
        )}

        {/* =================================================================
            TAB 3: MASTER ELEMENTS DIRECTORY
        ================================================================= */}
        {activeTab === 'elements' && (
          <MasterElementsView
            doc={activeDoc}
            darkMode={darkMode}
            canEdit={
              effectiveAccess
                ? !projectFrozen &&
                  effectiveAccess.canSubModule('breakdown_elements', 'edit')
                : canEdit
            }
            onUpdateElementMeta={(category, name, patch) => {
              persistDoc(
                updateMasterElementMeta(activeDoc, category, name, patch, currentActorLabel)
              );
            }}
            onJumpToScene={(sceneId) => {
              if (
                effectiveAccess &&
                !effectiveAccess.canSubModule('breakdown_script_breakdowns', 'view')
              ) {
                showToast('Permission denied: Script Breakdowns view is restricted.');
                return;
              }
              setSelectedSceneId(sceneId);
              setActiveTab('breakdown');
            }}
            onCreateTaskFromElement={
              onCreateTaskFromElement &&
              (!effectiveAccess ||
                effectiveAccess.canSubModule('plan_tasks', 'create'))
                ? (el) => {
                    const createdTaskId = onCreateTaskFromElement(el, activeDoc);
                    if (createdTaskId) {
                      persistDoc(
                        updateMasterElementMeta(
                          activeDoc,
                          el.category,
                          el.name,
                          { linkedTaskId: createdTaskId },
                          currentActorLabel
                        )
                      );
                    }
                  }
                : undefined
            }
            showToast={showToast}
          />
        )}

        {/* =================================================================
            TAB 4: PRODUCTION REPORTS (DOOD, DEPT SHEETS, SCHEDULE)
        ================================================================= */}
        {activeTab === 'reports' && (
          <ProductionReportsView
            doc={activeDoc}
            project={project}
            darkMode={darkMode}
            canExport={
              effectiveAccess
                ? effectiveAccess.canSubModule('breakdown_reports', 'export')
                : canExport
            }
            onShareSummaryToChat={onShareToTeamChat}
            showToast={showToast}
          />
        )}

        {/* =================================================================
            TAB 5: PRINTABLE SHOOT-DAY & ACTOR SIDES
        ================================================================= */}
        {activeTab === 'sides' && (
          <PrintableSidesView
            doc={activeDoc}
            project={project}
            darkMode={darkMode}
            canExport={
              effectiveAccess
                ? effectiveAccess.canSubModule('breakdown_sides', 'export')
                : canExport
            }
            onShareSidesToChat={onShareToTeamChat}
            showToast={showToast}
          />
        )}
      </div>

      {/* ── MODAL: ADD / HIGHLIGHT-TO-TAG ELEMENT ── */}
      {showAddElementModal && activeScene && (
        <div
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowAddElementModal(false)}
        >
          <form
            data-testid="breakdown-tag-element-modal"
            onSubmit={handleSubmitNewElement}
            onClick={(e) => e.stopPropagation()}
            className={`fs-sheet-mobile w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden ${
              darkMode
                ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                : 'bg-white border-[#DFE1E6] text-[#172B4D]'
            }`}
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag size={16} className="text-[#0052CC]" />
                <span className="text-sm font-extrabold">
                  Tag Production Element · Sc {activeScene.sceneNumber}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close Tag Modal"
                onClick={() => setShowAddElementModal(false)}
                className="p-1 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 space-y-3.5 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-muted)] mb-1">
                  Element Name
                </label>
                <input
                  type="text"
                  data-testid="input-breakdown-element-name"
                  required
                  autoFocus
                  value={tagInputName}
                  onChange={(e) => setTagInputName(e.target.value)}
                  placeholder="e.g. Vintage Revolver, Rain Machine, Police Jeep..."
                  className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold focus:outline-none focus:border-[#0052CC] ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                      : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--txt-muted)] mb-1.5">
                  Category (14 Film Standards)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {BREAKDOWN_CATEGORIES.map((cat) => {
                    const sel = tagInputCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        data-testid={`tag-cat-${cat.id}`}
                        onClick={() => setTagInputCategory(cat.id)}
                        className="px-2 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer text-left transition-all"
                        style={{
                          backgroundColor: sel
                            ? cat.hex
                            : darkMode
                            ? cat.bgDark
                            : cat.bgLight,
                          color: sel ? '#FFFFFF' : darkMode ? cat.textDark : cat.textLight,
                          borderColor: sel
                            ? cat.hex
                            : darkMode
                            ? cat.borderDark
                            : cat.borderLight,
                        }}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: sel ? '#FFFFFF' : cat.hex }}
                        />
                        <span className="truncate">{cat.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--txt-muted)] mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={tagInputQuantity}
                    onChange={(e) => setTagInputQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className={`w-full px-3 py-1.5 rounded-lg border text-xs font-bold ${
                      darkMode
                        ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                        : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                    }`}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-[var(--txt-muted)] mb-1">
                    Department Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={tagInputNote}
                    onChange={(e) => setTagInputNote(e.target.value)}
                    placeholder="e.g. Hero + stunt rubber duplicate"
                    className={`w-full px-3 py-1.5 rounded-lg border text-xs ${
                      darkMode
                        ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                        : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                    }`}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
                <input
                  type="checkbox"
                  data-testid="checkbox-tag-all-scenes"
                  checked={tagAllMatchingScenes}
                  onChange={(e) => setTagAllMatchingScenes(e.target.checked)}
                  className="accent-[#0052CC]"
                />
                Tag automatically in ALL scenes mentioning this item
              </label>
            </div>

            <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddElementModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--txt-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="btn-confirm-tag-element"
                className="px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                Save Tag
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── SLIDE-UP SHEET: SCENE INSPECTOR, REORDER & MOVE STRIP ── */}
      {mobileMoveStripSceneId && (
        <div
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setMobileMoveStripSceneId(null)}
        >
          {(() => {
            const sc = sceneMap.get(mobileMoveStripSceneId);
            if (!sc) return null;
            const currentDay = activeDoc.shootDays.find((d) => d.sceneIds.includes(sc.id)) || null;
            const currentIdx = currentDay ? currentDay.sceneIds.indexOf(sc.id) : -1;
            const shots = shotCountsByScene[sc.sceneNumber] || 0;
            return (
              <div
                data-testid="strip-move-sheet"
                onClick={(e) => e.stopPropagation()}
                className={`fs-sheet-mobile w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border p-4 space-y-3 shadow-2xl max-h-[85vh] overflow-y-auto ${
                  darkMode
                    ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                    : 'bg-white border-[#DFE1E6] text-[#172B4D]'
                }`}
              >
                <MobileSheetHandle />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase text-[#0052CC]">
                      Scene {sc.sceneNumber} · {sc.intExt} · {sc.timeOfDay}
                    </div>
                    <div className="text-sm font-extrabold truncate">{sc.location}</div>
                    <div className="text-[11px] text-[var(--txt-muted)] mt-0.5 line-clamp-2">
                      {sc.synopsis}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close Move Strip Sheet"
                    onClick={() => setMobileMoveStripSceneId(null)}
                    className="p-1 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Scene Quick Stats & Tagged Elements Preview */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                    {formatPageEighths(sc.pageEighths)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded ${
                      darkMode ? 'bg-[#21262D] text-[#C9D1D9]' : 'bg-[#F4F5F7] text-[#42526E]'
                    }`}
                  >
                    Est. {formatShootMinutes(sc.estShootMinutes)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded ${
                      darkMode ? 'bg-[#21262D] text-[#C9D1D9]' : 'bg-[#F4F5F7] text-[#42526E]'
                    }`}
                  >
                    {sc.elements.length} Tags · {shots} Shots
                  </span>
                </div>

                {sc.elements.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {sc.elements.slice(0, 8).map((el) => {
                      const sp = getBreakdownCategorySpec(el.category);
                      return (
                        <span
                          key={el.id}
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold border"
                          style={{
                            backgroundColor: darkMode ? sp.bgDark : sp.bgLight,
                            color: darkMode ? sp.textDark : sp.textLight,
                            borderColor: darkMode ? sp.borderDark : sp.borderLight,
                          }}
                        >
                          {el.name}
                        </span>
                      );
                    })}
                    {sc.elements.length > 8 && (
                      <span className="text-[10px] font-bold text-[var(--txt-muted)] self-center">
                        +{sc.elements.length - 8} more
                      </span>
                    )}
                  </div>
                )}

                {/* Reorder within Current Shoot Day */}
                {canEdit && currentDay && currentDay.sceneIds.length > 1 && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={currentIdx <= 0}
                      onClick={() => handleReorderWithinDay(currentDay.id, sc.id, 'up')}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] hover:bg-[#21262D]'
                          : 'bg-[#F4F5F7] border-[#DFE1E6] hover:bg-[#EBECF0]'
                      }`}
                    >
                      <ArrowUp size={13} /> Move Up
                    </button>
                    <button
                      type="button"
                      disabled={currentIdx >= currentDay.sceneIds.length - 1}
                      onClick={() => handleReorderWithinDay(currentDay.id, sc.id, 'down')}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] hover:bg-[#21262D]'
                          : 'bg-[#F4F5F7] border-[#DFE1E6] hover:bg-[#EBECF0]'
                      }`}
                    >
                      <ArrowDown size={13} /> Move Down
                    </button>
                  </div>
                )}

                {canEdit && (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto pt-1 border-t border-[var(--border)]">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-muted)]">
                      Assign Shoot Day
                    </div>
                    {activeDoc.shootDays.map((day) => {
                      const isHere = day.sceneIds.includes(sc.id);
                      return (
                        <button
                          key={day.id}
                          type="button"
                          data-testid={`move-strip-to-day-${day.dayNumber}`}
                          onClick={() => {
                            handleMoveStrip(sc.id, day.id);
                            setMobileMoveStripSceneId(null);
                            showToast(`Moved Scene ${sc.sceneNumber} to ${day.label}.`);
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between cursor-pointer ${
                            isHere
                              ? 'bg-[#0052CC] text-white border-[#0052CC]'
                              : darkMode
                              ? 'bg-[#0D1117] border-[#30363D] hover:bg-[#21262D]'
                              : 'bg-[#F4F5F7] border-[#DFE1E6] hover:bg-[#EBECF0]'
                          }`}
                        >
                          <span>
                            {day.label}
                            {day.shootDate ? ` (${day.shootDate})` : ''}
                          </span>
                          <span className="text-[11px] opacity-80">
                            {isHere ? 'Current' : `${day.sceneIds.length} Sc`}
                          </span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      data-testid="move-strip-to-boneyard"
                      onClick={() => {
                        handleMoveStrip(sc.id, 'unscheduled');
                        setMobileMoveStripSceneId(null);
                        showToast(`Moved Scene ${sc.sceneNumber} to Unscheduled Boneyard.`);
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                        darkMode
                          ? 'bg-[#0D1117] border-[#30363D] text-amber-300'
                          : 'bg-[#FFFAE6] border-[#FFE380] text-[#974F0C]'
                      }`}
                    >
                      Move to Unscheduled Boneyard
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedSceneId(sc.id);
                    setActiveTab('breakdown');
                    setMobileMoveStripSceneId(null);
                  }}
                  className="w-full py-2 rounded-xl border border-[var(--border)] text-xs font-bold text-[#0052CC] cursor-pointer"
                >
                  Open Scene in Script Breakdown
                </button>
              </div>
            );
          })()}
        </div>
      )}

      {/* ── MOBILE BONEYARD BOTTOM SHEET ── */}
      {mobileBoneyardOpen && (
        <div
          className="fs-anim-backdrop md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setMobileBoneyardOpen(false)}
        >
          <div
            data-testid="mobile-boneyard-sheet"
            onClick={(e) => e.stopPropagation()}
            className={`fs-sheet-mobile w-full max-h-[75vh] rounded-t-3xl border p-4 flex flex-col gap-3 shadow-2xl ${
              darkMode
                ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                : 'bg-white border-[#DFE1E6] text-[#172B4D]'
            }`}
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Unscheduled Scenes
                </div>
                <div className="text-sm font-extrabold">
                  Boneyard ({activeDoc.unscheduledSceneIds.length})
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Mobile Boneyard"
                onClick={() => setMobileBoneyardOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--bg-hover)]"
              >
                <X size={16} />
              </button>
            </div>

            {activeDoc.unscheduledSceneIds.length === 0 ? (
              <div
                className={`p-6 rounded-xl border border-dashed text-center text-xs text-[var(--txt-muted)] ${
                  darkMode ? 'border-[#30363D]' : 'border-[#DFE1E6]'
                }`}
              >
                All scenes are currently scheduled into Shoot Days. Tap any strip and choose
                &ldquo;Move to Unscheduled Boneyard&rdquo; to park it here.
              </div>
            ) : (
              <div className="overflow-y-auto space-y-2">
                {activeDoc.unscheduledSceneIds.map((sid) => {
                  const sc = sceneMap.get(sid);
                  if (!sc) return null;
                  const col = getStripColorSpec(sc.intExt, sc.timeOfDay);
                  return (
                    <div
                      key={sid}
                      className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                      style={{
                        borderLeft: `5px solid ${col.accentBarHex}`,
                        backgroundColor: darkMode ? col.stripBgDark : col.stripBgLight,
                        color: darkMode ? col.stripTextDark : col.stripTextLight,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">
                          Sc {sc.sceneNumber} · {sc.location}
                        </div>
                        <div className="text-[10px] font-bold opacity-80">
                          {sc.intExt} · {sc.timeOfDay} · {formatPageEighths(sc.pageEighths)} ·{' '}
                          {formatShootMinutes(sc.estShootMinutes)}
                        </div>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobileBoneyardOpen(false);
                            setMobileMoveStripSceneId(sid);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#0052CC] text-white text-[11px] font-bold shrink-0"
                        >
                          Schedule
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MOBILE SCENE PICKER SHEET ── */}
      {mobileScenePickerOpen && (
        <div
          className="fs-anim-backdrop md:hidden fixed inset-0 z-50 bg-black/50 flex items-end justify-center"
          onClick={() => setMobileScenePickerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`fs-sheet-mobile w-full max-h-[75vh] rounded-t-3xl border p-4 flex flex-col gap-3 ${
              darkMode
                ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
                : 'bg-white border-[#DFE1E6] text-[#172B4D]'
            }`}
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold">Select Scene ({activeDoc.scenes.length})</span>
              <button
                type="button"
                aria-label="Close Scene Picker"
                onClick={() => setMobileScenePickerOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="overflow-y-auto space-y-1.5">
              {activeDoc.scenes.map((sc) => {
                const col = getStripColorSpec(sc.intExt, sc.timeOfDay);
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setSelectedSceneId(sc.id);
                      setMobileScenePickerOpen(false);
                    }}
                    className={`w-full p-2.5 rounded-xl border text-left ${
                      sc.id === activeScene?.id
                        ? 'border-[#0052CC] bg-[#DEEBFF]/30'
                        : 'border-[var(--border)]'
                    }`}
                    style={{ borderLeft: `4px solid ${col.accentBarHex}` }}
                  >
                    <div className="text-xs font-extrabold">
                      Sc {sc.sceneNumber} · {sc.location}
                    </div>
                    <div className="text-[10px] text-[var(--txt-muted)]">
                      {sc.intExt} · {sc.timeOfDay} · {formatPageEighths(sc.pageEighths)} ·{' '}
                      {sc.elements.length} tags
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE SLIDE-UP MORE OPTIONS SHEET (⋮) ── */}
      <MobileBottomDrawer
        open={mobileMoreOpen}
        onClose={() => setMobileMoreOpen(false)}
        testId="breakdown-mobile-more-sheet"
        ariaLabel="Breakdown & Stripboard Options"
        usePortal={false}
        panelClassName={`p-4 space-y-3 ${
          darkMode
            ? 'bg-[#161B22] border-[#30363D] text-[#F0F6FC]'
            : 'bg-white border-[#DFE1E6] text-[#172B4D]'
        }`}
      >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold">Breakdown &amp; Stripboard Options</span>
              <button
                type="button"
                aria-label="Close Mobile Options"
                onClick={() => setMobileMoreOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {screenplays.length > 0 && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-1">
                  Active Screenplay
                </label>
                <select
                  aria-label="Mobile Screenplay Selector"
                  value={activeScreenplay?.id || ''}
                  onChange={(e) => {
                    setSelectedScreenplayId(Number(e.target.value));
                    setMobileMoreOpen(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-bold ${
                    darkMode
                      ? 'bg-[#0D1117] border-[#30363D] text-[#F0F6FC]'
                      : 'bg-[#F4F5F7] border-[#DFE1E6] text-[#172B4D]'
                  }`}
                >
                  {screenplays.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name} ({sp.version})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    handleSyncFromScreenplay();
                    setMobileMoreOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] text-left text-xs font-bold flex items-center gap-2"
                >
                  <RefreshCw size={14} className="text-[#0052CC]" /> Re-Sync from Screenplay
                </button>
              )}
              {canExport && (
                <button
                  type="button"
                  onClick={() => {
                    handlePrintSchedule();
                    setMobileMoreOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] text-left text-xs font-bold flex items-center gap-2"
                >
                  <Download size={14} className="text-[#0052CC]" /> Print Shooting Schedule PDF
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onOpenSubModule('Shot Lists');
                  setMobileMoreOpen(false);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] text-left text-xs font-bold flex items-center gap-2"
              >
                <Clapperboard size={14} className="text-[#0052CC]" /> Open Project Shot Lists
              </button>
            </div>
      </MobileBottomDrawer>
    </div>
  );
};
