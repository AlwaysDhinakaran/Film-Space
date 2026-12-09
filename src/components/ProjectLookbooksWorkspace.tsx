import React, { useState, useEffect, useMemo } from 'react';
import {
  Palette,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Sparkles,
  Play,
  FileText,
  Printer,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  Columns,
  Rows,
  X,
  Check,
  Film,
  Users,
  MapPin,
  ExternalLink,
  Copy,
  Search,
  MoreVertical,
  Camera,
} from 'lucide-react';
import { MobileBottomDrawer } from './MobileBottomDrawer';
import { SmoothImage, MobileSheetHandle, ModalPortal } from './MotionPrimitives';
import { printHtmlViaHiddenIframe } from './BreakdownSubViews';
import { buildLookbookPptxBytes, triggerBinaryDownload } from '../utils/exportDocuments';
import {
  LOOKBOOK_SECTION_SPECS,
  LOOKBOOK_COLOR_PALETTE_PRESETS,
  STORYBOARD_ASPECT_RATIO_OPTIONS,
  sanitizeProjectShotList,
  generateLookbookMoodSvgDataUrl,
  extractProjectVisualContext,
  createDefaultProjectLookbook,
  serializeLookbookToModuleRecord,
  parseLookbooksFromModuleRecords,
  buildLookbookExportPayload,
  canUserPerformAction,
  type Project,
  type ScreenplayDoc,
  type ModuleRecord,
  type TeamPermissionLevel,
  type ProjectShotList,
  type LookbookDepartmentSectionId,
  type LookbookLayoutStyle,
  type LookbookBoardItem,
  type ProjectLookbook,
  type StoryboardAspectRatio,
} from '../utils/studioLogic';

interface ProjectLookbooksWorkspaceProps {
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

async function compressLookbookImageFile(file: File): Promise<string> {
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

export const ProjectLookbooksWorkspace: React.FC<ProjectLookbooksWorkspaceProps> = ({
  project,
  screenplays,
  records,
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

  // Read project Shot Lists from localStorage to extract characters, scenes, and locations
  const projectShotLists = useMemo(() => {
    try {
      const raw = localStorage.getItem(`${SHOT_LISTS_STORAGE_PREFIX}${project.id}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return Object.values(parsed).map((v) =>
            sanitizeProjectShotList(v as ProjectShotList)
          );
        }
      }
    } catch {
      // ignore
    }
    return [] as ProjectShotList[];
  }, [project.id]);

  // Extract real Scenes, Characters, and Locations from project Screenplays & Shot Lists
  const visualContext = useMemo(
    () =>
      extractProjectVisualContext({
        screenplays,
        shotLists: projectShotLists,
      }),
    [screenplays, projectShotLists]
  );

  // Parse Lookbooks from ModuleRecord[]
  const parsedLookbooks = useMemo(
    () => parseLookbooksFromModuleRecords(records, project.id),
    [records, project.id]
  );

  // Auto-seed a starter 6-section Lookbook if none exists for this project
  useEffect(() => {
    if (parsedLookbooks.length === 0) {
      const seeded = createDefaultProjectLookbook({
        project,
        screenplays,
        shotLists: projectShotLists,
        actorLabel: currentActorLabel,
      });
      const rec = serializeLookbookToModuleRecord(
        seeded,
        `rec-lookbook-default-${project.id}`
      );
      onUpdateRecords((prev) => {
        if (prev.some((r) => r.id === rec.id)) return prev;
        return [rec, ...prev];
      });
    }
  }, [project.id, parsedLookbooks.length]);

  const [activeLookbookId, setActiveLookbookId] = useState<string>('');

  const activeLookbook: ProjectLookbook | null = useMemo(() => {
    if (parsedLookbooks.length === 0) return null;
    if (activeLookbookId) {
      const found = parsedLookbooks.find((lb) => lb.id === activeLookbookId);
      if (found) return found;
    }
    return parsedLookbooks[0];
  }, [parsedLookbooks, activeLookbookId]);

  // Active Department Section Tab ('all' or one of the 6 sections)
  const [activeSectionTab, setActiveSectionTab] = useState<
    LookbookDepartmentSectionId | 'all'
  >('all');
  const [sceneFilter, setSceneFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const hasActiveLookbookFilters =
    activeSectionTab !== 'all' ||
    sceneFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const handleClearLookbookFilters = () => {
    setActiveSectionTab('all');
    setSceneFilter('all');
    setSearchQuery('');
  };

  // Full-Screen Cinema Presentation Mode
  const [presentationMode, setPresentationMode] = useState<{
    open: boolean;
    slideIndex: number; // 0 = Cover Slide, 1..N = Board Item Slides
  }>({ open: false, slideIndex: 0 });

  // New Lookbook Modal
  const [newLookbookModal, setNewLookbookModal] = useState<{
    open: boolean;
    title: string;
    tagline: string;
    palettePresetId: string;
    aspectRatio: StoryboardAspectRatio;
  } | null>(null);

  // Add / Edit Moodboard Card Modal
  const [cardModal, setCardModal] = useState<{
    mode: 'add' | 'edit';
    item: LookbookBoardItem;
  } | null>(null);

  // Persist an updated ProjectLookbook back into ModuleRecord[]
  const saveLookbook = (updated: ProjectLookbook, toastMsg?: string) => {
    const clean: ProjectLookbook = {
      ...updated,
      updatedAt: Date.now(),
      lastEditedBy: currentActorLabel,
    };
    onUpdateRecords((prev) => {
      const existingRec = prev.find((r) => {
        if (r.projectId !== project.id || r.category !== 'Lookbooks') return false;
        if (r.id === `rec-lookbook-${clean.id}`) return true;
        try {
          const parsed = JSON.parse(r.details || '{}');
          return parsed.id === clean.id;
        } catch {
          return false;
        }
      });
      const rec = serializeLookbookToModuleRecord(clean, existingRec?.id);
      if (existingRec) {
        return prev.map((r) => (r.id === existingRec.id ? rec : r));
      }
      return [rec, ...prev];
    });
    if (toastMsg) showToast(toastMsg);
  };

  // Apply a Cinema Color Palette Preset to the Lookbook (and optionally regenerate mood SVGs)
  const handleApplyPalettePreset = (presetId: string, regradeCards: boolean) => {
    if (!activeLookbook || !canEdit) return;
    const preset = LOOKBOOK_COLOR_PALETTE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    const updatedItems = regradeCards
      ? activeLookbook.items.map((it) => {
          const secSpec = LOOKBOOK_SECTION_SPECS.find((s) => s.id === it.sectionId);
          const isSvgMood = (it.imageUrl || '').startsWith('data:image/svg+xml');
          return {
            ...it,
            colorSwatches: [...preset.swatches],
            imageUrl: isSvgMood
              ? generateLookbookMoodSvgDataUrl({
                  title: it.title,
                  sectionLabel: secSpec?.shortLabel || 'Lookbook',
                  swatches: preset.swatches,
                  aspectTag: it.aspectRatioTag || activeLookbook.aspectRatio,
                  lightingTag: it.lightingTag || 'Cinema Grade',
                })
              : it.imageUrl,
            updatedAt: Date.now(),
          };
        })
      : activeLookbook.items;

    saveLookbook(
      {
        ...activeLookbook,
        primaryPaletteName: preset.name,
        primarySwatches: [...preset.swatches],
        items: updatedItems,
      },
      `Applied "${preset.name}" Color Palette${
        regradeCards ? ' & re-graded moodboards' : ''
      }.`
    );
  };

  // Update a single hex swatch on the primary Lookbook palette
  const handleUpdatePrimarySwatch = (index: number, newHex: string) => {
    if (!activeLookbook || !canEdit) return;
    const nextSwatches = [...(activeLookbook.primarySwatches || [])];
    nextSwatches[index] = newHex.toUpperCase();
    saveLookbook({
      ...activeLookbook,
      primarySwatches: nextSwatches,
    });
  };

  // Open Add Card Modal
  const handleOpenAddCardModal = (defaultSection?: LookbookDepartmentSectionId) => {
    if (!activeLookbook || !canEdit) return;
    const sectionId: LookbookDepartmentSectionId =
      defaultSection ||
      (activeSectionTab !== 'all' ? activeSectionTab : 'cinematography');
    const secSpec = LOOKBOOK_SECTION_SPECS.find((s) => s.id === sectionId);
    const swatches = [...(activeLookbook.primarySwatches || ['#0B1D2C', '#143D59', '#1E6F72', '#D97925', '#F4B942'])];
    const now = Date.now();
    const defaultImg = generateLookbookMoodSvgDataUrl({
      title: `New ${secSpec?.shortLabel || 'Visual'} Board`,
      sectionLabel: secSpec?.shortLabel || 'Lookbook',
      swatches,
      aspectTag: activeLookbook.aspectRatio,
      lightingTag: 'Natural Practicals',
    });

    setCardModal({
      mode: 'add',
      item: {
        id: `lb-item-${now}`,
        sectionId,
        title: '',
        subtitle: '',
        notes: '',
        imageUrl: defaultImg,
        colorSwatches: swatches,
        linkedSceneNumbers:
          sceneFilter !== 'all'
            ? [sceneFilter]
            : visualContext.scenes[0]?.sceneNumber
            ? [visualContext.scenes[0].sceneNumber]
            : [],
        linkedCharacterNames: [],
        linkedLocationNames: [],
        aspectRatioTag: activeLookbook.aspectRatio,
        lightingTag: '8:1 Key-to-Fill Ratio',
        updatedAt: now,
      },
    });
  };

  const handleSaveCardModal = () => {
    if (!cardModal || !activeLookbook) return;
    const cleanTitle = cardModal.item.title.trim();
    if (!cleanTitle) {
      showToast('Please enter a Title for this moodboard card.');
      return;
    }
    const secSpec = LOOKBOOK_SECTION_SPECS.find(
      (s) => s.id === cardModal.item.sectionId
    );
    const isDefaultSvg = (cardModal.item.imageUrl || '').startsWith(
      'data:image/svg+xml'
    );
    const finalImageUrl = isDefaultSvg
      ? generateLookbookMoodSvgDataUrl({
          title: cleanTitle,
          sectionLabel: secSpec?.shortLabel || 'Lookbook',
          swatches: cardModal.item.colorSwatches,
          aspectTag: cardModal.item.aspectRatioTag || activeLookbook.aspectRatio,
          lightingTag: cardModal.item.lightingTag || 'Cinema Grade',
        })
      : cardModal.item.imageUrl;

    const finalItem: LookbookBoardItem = {
      ...cardModal.item,
      title: cleanTitle,
      subtitle: cardModal.item.subtitle.trim(),
      notes: cardModal.item.notes.trim(),
      imageUrl: finalImageUrl,
      updatedAt: Date.now(),
    };

    const nextItems =
      cardModal.mode === 'add'
        ? [...activeLookbook.items, finalItem]
        : activeLookbook.items.map((it) =>
            it.id === finalItem.id ? finalItem : it
          );

    saveLookbook(
      {
        ...activeLookbook,
        items: nextItems,
      },
      cardModal.mode === 'add'
        ? `Added "${cleanTitle}" to ${secSpec?.label || 'Lookbook'}.`
        : `Updated "${cleanTitle}".`
    );
    onLogAuditEvent?.(
      cardModal.mode === 'add' ? 'Added Lookbook Card' : 'Updated Lookbook Card',
      `${cleanTitle} (${secSpec?.label || finalItem.sectionId}) in ${activeLookbook.title}`
    );
    setCardModal(null);
  };

  const handleDeleteBoardItem = (item: LookbookBoardItem) => {
    if (!activeLookbook || !canDelete) return;
    const nextItems = activeLookbook.items.filter((it) => it.id !== item.id);
    saveLookbook(
      {
        ...activeLookbook,
        items: nextItems,
      },
      `Removed "${item.title}" from Lookbook.`
    );
  };

  const handleDuplicateBoardItem = (item: LookbookBoardItem) => {
    if (!activeLookbook || !canDuplicate) return;
    const copy: LookbookBoardItem = {
      ...item,
      id: `lb-item-${Date.now()}`,
      title: `${item.title} (Copy)`,
      updatedAt: Date.now(),
    };
    saveLookbook(
      {
        ...activeLookbook,
        items: [...activeLookbook.items, copy],
      },
      `Duplicated "${item.title}".`
    );
  };

  // Create a brand new Lookbook
  const handleCreateNewLookbook = () => {
    if (!newLookbookModal || !canCreate) return;
    const cleanTitle = newLookbookModal.title.trim();
    if (!cleanTitle) {
      showToast('Please enter a Lookbook Title.');
      return;
    }
    const created = createDefaultProjectLookbook({
      project,
      screenplays,
      shotLists: projectShotLists,
      title: cleanTitle,
      palettePresetId: newLookbookModal.palettePresetId,
      actorLabel: currentActorLabel,
    });
    const customized: ProjectLookbook = {
      ...created,
      tagline: newLookbookModal.tagline.trim() || created.tagline,
      aspectRatio: newLookbookModal.aspectRatio,
    };
    const rec = serializeLookbookToModuleRecord(customized);
    onUpdateRecords((prev) => [rec, ...prev]);
    setActiveLookbookId(customized.id);
    setNewLookbookModal(null);
    showToast(`Created Lookbook "${cleanTitle}".`);
  };

  // Export Lookbook Pitch Deck PDF (opens printable PDF preview) or Word Visual Brief (.doc)
  const handleExportLookbook = (format: 'pdf' | 'docx') => {
    if (!activeLookbook || !canExport) return;
    const payload = buildLookbookExportPayload({
      lookbook: activeLookbook,
      format,
      sectionFilter: activeSectionTab,
    });
    if (format === 'pdf') {
      printHtmlViaHiddenIframe(payload.content);
      showToast(
        `Opened printable 16:9 Lookbook Pitch Deck PDF (${payload.boardCount} boards).`
      );
      return;
    }
    const blob = new Blob([payload.content], { type: payload.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payload.fileName}.${payload.extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported Lookbook Visual Brief (.DOC) (${payload.boardCount} boards).`);
  };

  // Export Lookbook as genuine 16:9 Widescreen PowerPoint (.pptx)
  const handleExportLookbookPptx = async () => {
    if (!activeLookbook || !canExport) return;
    try {
      const bytes = await buildLookbookPptxBytes({
        lookbook: activeLookbook,
        sectionFilter: activeSectionTab,
      });
      const slug =
        (activeLookbook.title || 'lookbook')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'lookbook';
      triggerBinaryDownload(
        bytes,
        `${slug}-presentation.pptx`,
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      );
      showToast(
        `Exported 16:9 PowerPoint presentation (.pptx) with ${filteredItems.length + 1} slides.`
      );
    } catch {
      showToast('Could not generate PowerPoint (.pptx) presentation.');
    }
  };

  // Filtered Board Items
  const filteredItems = useMemo(() => {
    if (!activeLookbook) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeLookbook.items.filter((it) => {
      if (activeSectionTab !== 'all' && it.sectionId !== activeSectionTab) {
        return false;
      }
      if (
        sceneFilter !== 'all' &&
        !(it.linkedSceneNumbers || []).includes(sceneFilter)
      ) {
        return false;
      }
      if (q) {
        const hay = [
          it.title,
          it.subtitle,
          it.notes,
          it.lightingTag,
          it.aspectRatioTag,
          ...(it.linkedSceneNumbers || []).map((s) => `scene ${s}`),
          ...(it.linkedCharacterNames || []),
          ...(it.linkedLocationNames || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeLookbook, activeSectionTab, sceneFilter, searchQuery]);

  // Keyboard navigation in Full-Screen Presentation Mode
  useEffect(() => {
    if (!presentationMode.open || !activeLookbook) return;
    const maxSlide = filteredItems.length;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPresentationMode({ open: false, slideIndex: 0 });
      } else if (e.key === 'ArrowRight') {
        setPresentationMode((prev) => ({
          ...prev,
          slideIndex: Math.min(maxSlide, prev.slideIndex + 1),
        }));
      } else if (e.key === 'ArrowLeft') {
        setPresentationMode((prev) => ({
          ...prev,
          slideIndex: Math.max(0, prev.slideIndex - 1),
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [presentationMode.open, filteredItems.length, activeLookbook]);

  const compactTitle = `${project.name} · Lookbooks`;

  return (
    <div className="fs-anim-view flex-1 flex flex-col h-full min-h-0 bg-[var(--bg)] text-[var(--txt)] overflow-hidden">
      {/* ── MOBILE COMPACT SINGLE-ROW HEADER (< 768px ONLY — Matches Write Pattern) ── */}
      <header
        data-testid="lookbook-mobile-header"
        className="md:hidden h-13 bg-[var(--bg-mid)] border-b border-[var(--border)] px-2.5 flex items-center justify-between gap-2 shrink-0 z-20"
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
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
              {activeLookbook
                ? `${activeLookbook.items.length} Boards · ${activeLookbook.aspectRatio} · ${activeLookbook.primaryPaletteName}`
                : `${project.name} · Visual Pitch & Color Bible`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeLookbook && (
            <button
              type="button"
              aria-label="Toggle lookbook search"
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

          {activeLookbook && canEdit && (
            <button
              type="button"
              onClick={() => handleOpenAddCardModal()}
              className="h-8 px-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Card</span>
            </button>
          )}

          <button
            type="button"
            data-testid="lookbook-mobile-more-btn"
            aria-label="More lookbook options and exports"
            onClick={() => setMobileMoreOpen(true)}
            className={`relative w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              hasActiveLookbookFilters
                ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
            }`}
          >
            <MoreVertical className="w-4 h-4" />
            {hasActiveLookbookFilters && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#0052CC] ring-2 ring-[var(--bg-mid)]" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Collapsible Search Strip (< 768px ONLY) */}
      {activeLookbook && (mobileSearchOpen || Boolean(searchQuery)) && (
        <div
          data-testid="lookbook-mobile-search-strip"
          className="md:hidden bg-[var(--bg-mid)] border-b border-[var(--border)] px-3 py-2 flex items-center gap-2 shrink-0"
        >
          <div className="flex-1 flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#0052CC] rounded-lg px-2.5 py-1.5">
            <Search className="w-3.5 h-3.5 text-[var(--txt-muted)] shrink-0" />
            <input
              type="text"
              aria-label="Mobile search lookbook boards"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search boards, character, scene..."
              className="bg-transparent border-none outline-none text-xs text-[var(--txt)] placeholder:text-[var(--txt-muted)] w-full"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear mobile lookbook search"
                onClick={() => setSearchQuery('')}
                className="text-[var(--txt-muted)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {hasActiveLookbookFilters && (
            <button
              type="button"
              onClick={handleClearLookbookFilters}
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
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--txt)] transition-colors shrink-0 cursor-pointer"
            title="Go Back"
          >
            <ChevronLeft size={14} />
            <span>Back</span>
          </button>

          <div className="min-w-0 flex flex-col">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#403294]/15 text-[#403294] shrink-0">
                <Palette size={13} />
              </span>
              <h1 className="text-base font-bold text-[var(--txt)] truncate">
                {compactTitle}
              </h1>
              {activeLookbook && (
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#EAE6FF] text-[#403294] text-[10px] font-bold shrink-0">
                  {activeLookbook.items.length} Visual Boards · {activeLookbook.aspectRatio}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--txt-muted)] truncate">
              {activeLookbook
                ? `${activeLookbook.title} · Palette: ${activeLookbook.primaryPaletteName}`
                : `${project.name} · Visual Pitch, Moodboards & Color Bible`}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Lookbook Switcher */}
          {parsedLookbooks.length > 0 && (
            <select
              aria-label="Select Project Lookbook"
              value={activeLookbook?.id || ''}
              onChange={(e) => setActiveLookbookId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--txt)] max-w-[220px] truncate"
            >
              {parsedLookbooks.map((lb) => (
                <option key={lb.id} value={lb.id}>
                  {lb.title} ({lb.items.length})
                </option>
              ))}
            </select>
          )}

          {/* Quick-Switch to Storyboards & Shot Lists */}
          {onOpenSubModule && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onOpenSubModule('Storyboards')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--txt)] transition-colors cursor-pointer"
                title="Open Storyboards Studio"
              >
                <Film size={12} className="text-[#0052CC]" />
                <span>Storyboards</span>
                <ExternalLink size={11} className="opacity-70" />
              </button>
              <button
                type="button"
                onClick={() => onOpenSubModule('Shot Lists')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--txt)] transition-colors cursor-pointer"
                title="Open Shot Lists Table"
              >
                <span>Shot Lists</span>
                <ExternalLink size={11} className="opacity-70" />
              </button>
            </div>
          )}

          {/* Add Moodboard Card */}
          {activeLookbook && canCreate && (
            <button
              type="button"
              onClick={() => handleOpenAddCardModal()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={13} />
              <span>Add Moodboard Card</span>
            </button>
          )}

          {/* Full-Screen Presentation Mode */}
          {activeLookbook && (
            <button
              type="button"
              onClick={() => setPresentationMode({ open: true, slideIndex: 0 })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#091E42] hover:bg-[#172B4D] text-white text-xs font-bold transition-colors cursor-pointer"
              title="Launch Full-Screen Cinema Presentation Mode"
            >
              <Play size={12} className="fill-current" />
              <span>Presentation Mode</span>
            </button>
          )}

          {/* Export Buttons (Desktop) */}
          {activeLookbook && canExport && (
            <div className="flex items-center gap-1 bg-[var(--bg)] border border-[var(--border)] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => handleExportLookbook('pdf')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-[var(--txt)] hover:bg-[var(--surface-hover)] cursor-pointer"
                title="Export 16:9 Widescreen Pitch Deck PDF"
              >
                <Printer size={12} className="text-[#0052CC]" />
                <span>Pitch Deck PDF</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportLookbook('docx')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-[var(--txt)] hover:bg-[var(--surface-hover)] cursor-pointer"
                title="Export Word Visual Brief (.DOC)"
              >
                <FileText size={12} className="text-[#403294]" />
                <span>Visual Brief (.DOC)</span>
              </button>
            </div>
          )}

          {/* + New Lookbook */}
          {canCreate && (
            <button
              type="button"
              onClick={() =>
                setNewLookbookModal({
                  open: true,
                  title: `${project.name} — Lookbook #${parsedLookbooks.length + 1}`,
                  tagline: 'Director & Cinematographer Visual Bible',
                  palettePresetId: 'teal-amber-scifi',
                  aspectRatio: '2.39:1',
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--txt)] cursor-pointer"
            >
              <Plus size={12} />
              <span>New Lookbook</span>
            </button>
          )}
        </div>
      </header>

      {activeLookbook && (
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-5">
          {/* ── 1. LOOKBOOK HERO COVER & CINEMA COLOR PALETTE BAR ── */}
          <section className="bg-[#091E42] text-white rounded-2xl p-4 sm:p-6 shadow-md space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-[#0052CC] text-[10px] font-extrabold uppercase tracking-wider">
                    {project.name} · Visual Bible
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-bold text-[#B3D4FF]">
                    Aspect Ratio: {activeLookbook.aspectRatio}
                  </span>
                  <select
                    aria-label="Lookbook Approval Status"
                    disabled={!canEdit}
                    value={activeLookbook.status}
                    onChange={(e) =>
                      saveLookbook(
                        {
                          ...activeLookbook,
                          status: e.target.value as ProjectLookbook['status'],
                        },
                        `Updated Lookbook status to ${e.target.value}.`
                      )
                    }
                    className="px-2 py-0.5 rounded bg-white/15 text-white text-[11px] font-bold border border-white/20"
                  >
                    <option value="Draft" className="text-black">
                      Draft
                    </option>
                    <option value="In Review" className="text-black">
                      In Review
                    </option>
                    <option value="Approved" className="text-black">
                      Approved
                    </option>
                  </select>
                </div>

                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  {activeLookbook.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#B3D4FF]">
                  {activeLookbook.visualStatement}
                </p>
              </div>

              {/* Interactive 5-Swatch Color Palette & LUT Selector */}
              <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl p-3.5 space-y-2.5 shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#DEEBFF]">
                    Color Bible &amp; Show LUT: {activeLookbook.primaryPaletteName}
                  </span>
                  {canEdit && (
                    <select
                      aria-label="Select Cinema Color Palette Preset"
                      value={
                        LOOKBOOK_COLOR_PALETTE_PRESETS.find(
                          (p) => p.name === activeLookbook.primaryPaletteName
                        )?.id || 'teal-amber-scifi'
                      }
                      onChange={(e) => handleApplyPalettePreset(e.target.value, true)}
                      className="px-2 py-1 rounded bg-[#091E42] text-white text-[11px] font-bold border border-white/25"
                    >
                      {LOOKBOOK_COLOR_PALETTE_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* 5 Interactive Hex Swatches */}
                <div className="flex items-center gap-2 flex-wrap">
                  {(activeLookbook.primarySwatches || []).map((hex, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-1.5 bg-[#091E42]/80 px-2 py-1 rounded-lg border border-white/20 cursor-pointer hover:border-white/50 transition-colors"
                      title="Click to customize hex swatch"
                    >
                      <input
                        type="color"
                        disabled={!canEdit}
                        value={hex}
                        onChange={(e) => handleUpdatePrimarySwatch(idx, e.target.value)}
                        className="w-5 h-5 rounded border-0 cursor-pointer bg-transparent"
                      />
                      <span className="text-[11px] font-mono font-bold text-white">
                        {hex}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

          </section>

          {/* ── 2. DEPARTMENT SECTION TABS & LAYOUT SWITCHER ── */}
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-2.5 md:p-3 space-y-2.5">
            {/* 6 Department Section Tabs (Scrollable strip on mobile, Full-Width Wrapping Row on desktop) */}
            <div className="flex items-center gap-1.5 overflow-x-auto md:flex-wrap pb-0.5 md:pb-0">
              <button
                type="button"
                onClick={() => setActiveSectionTab('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeSectionTab === 'all'
                    ? 'bg-[#0052CC] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--txt)] hover:border-[#0052CC] border border-[var(--border)]'
                }`}
              >
                All Sections ({activeLookbook.items.length})
              </button>
              {LOOKBOOK_SECTION_SPECS.map((sec) => {
                const count = activeLookbook.items.filter(
                  (it) => it.sectionId === sec.id
                ).length;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSectionTab(sec.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      activeSectionTab === sec.id
                        ? 'bg-[#0052CC] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--txt)] hover:border-[#0052CC] border border-[var(--border)]'
                    }`}
                  >
                    {sec.shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            {/* Bottom Row (Desktop Only — Mobile uses 🔍 Search Strip & ⋮ Bottom Sheet) */}
            <div className="hidden md:flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
              {/* Search Moodboards */}
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-muted)]"
                />
                <input
                  type="text"
                  aria-label="Search Lookbook Moodboards"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search boards, character, note..."
                  className="pl-7 pr-6 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs text-[var(--txt)] placeholder:text-[var(--txt-muted)] w-44 sm:w-52 focus:outline-none focus:border-[#0052CC]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--txt-muted)] hover:text-[var(--txt)]"
                    aria-label="Clear lookbook search"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {/* Filter by Linked Scene */}
              <select
                aria-label="Filter Lookbook by Linked Scene"
                value={sceneFilter}
                onChange={(e) => setSceneFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-semibold text-[var(--txt)]"
              >
                <option value="all">All Linked Scenes</option>
                {visualContext.scenes.map((sc) => (
                  <option key={sc.sceneNumber} value={sc.sceneNumber}>
                    Sc {sc.sceneNumber} · {sc.slugline}
                  </option>
                ))}
              </select>

              {/* Clear Filters Button (shown whenever any filter or search is selected) */}
              {hasActiveLookbookFilters && (
                <button
                  type="button"
                  onClick={handleClearLookbookFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
                >
                  <X size={12} />
                  <span>Clear Filters</span>
                </button>
              )}

              {/* Layout Style Switcher */}
              <div className="flex items-center gap-1 bg-[var(--bg)] p-1 rounded-lg border border-[var(--border)]">
                <button
                  type="button"
                  onClick={() =>
                    saveLookbook({ ...activeLookbook, layoutStyle: 'hero-grid' })
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${
                    activeLookbook.layoutStyle === 'hero-grid'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-muted)] hover:text-[var(--txt)]'
                  }`}
                  title="Hero + 2-Column Side Grid"
                >
                  <Rows size={13} />
                  <span className="hidden sm:inline">Hero Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveLookbook({ ...activeLookbook, layoutStyle: 'masonry-3' })
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${
                    activeLookbook.layoutStyle === 'masonry-3'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-muted)] hover:text-[var(--txt)]'
                  }`}
                  title="3-Column Inspiration Wall"
                >
                  <LayoutGrid size={13} />
                  <span className="hidden sm:inline">3-Col Wall</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveLookbook({ ...activeLookbook, layoutStyle: 'split-card' })
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${
                    activeLookbook.layoutStyle === 'split-card'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-muted)] hover:text-[var(--txt)]'
                  }`}
                  title="Character / Location Split Cards"
                >
                  <Columns size={13} />
                  <span className="hidden sm:inline">Split Deck</span>
                </button>
              </div>
            </div>
          </div>

          {/* ── 3. MOODBOARD CARDS CANVAS ── */}
          {filteredItems.length === 0 ? (
            <div className="bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-xl p-8 text-center space-y-3">
              <Palette size={28} className="mx-auto text-[#0052CC]" />
              <h3 className="text-sm font-bold text-[var(--txt)]">
                {hasActiveLookbookFilters
                  ? 'No Moodboard Cards Match Your Active Filters'
                  : 'No Moodboard Cards in This Section Yet'}
              </h3>
              <p className="text-xs text-[var(--txt-muted)] max-w-md mx-auto">
                {hasActiveLookbookFilters
                  ? 'Clear your current filters to view all moodboard cards or add a new card.'
                  : 'Add a visual reference card with custom framing, hex swatches, and scene/character links.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {hasActiveLookbookFilters && (
                  <button
                    type="button"
                    onClick={handleClearLookbookFilters}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold cursor-pointer"
                  >
                    <X size={14} />
                    <span>Clear Filters</span>
                  </button>
                )}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => handleOpenAddCardModal()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Add Moodboard Card</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div
              className={
                activeLookbook.layoutStyle === 'masonry-3'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                  : activeLookbook.layoutStyle === 'split-card'
                  ? 'space-y-4'
                  : 'grid grid-cols-1 lg:grid-cols-2 gap-5'
              }
            >
              {filteredItems.map((item, idx) => {
                const secSpec = LOOKBOOK_SECTION_SPECS.find(
                  (s) => s.id === item.sectionId
                );
                const isHeroFirst =
                  activeLookbook.layoutStyle === 'hero-grid' &&
                  idx === 0 &&
                  filteredItems.length > 2;
                const isSplit = activeLookbook.layoutStyle === 'split-card';

                return (
                  <article
                    key={item.id}
                    className={`fs-card-hover bg-[var(--surface)] border border-[var(--border)] hover:border-[#0052CC] rounded-xl overflow-hidden shadow-xs transition-all flex ${
                      isSplit
                        ? 'flex-col lg:flex-row'
                        : 'flex-col justify-between'
                    } ${isHeroFirst ? 'lg:col-span-2' : ''}`}
                  >
                    {/* Visual Image Frame */}
                    <div
                      className={`bg-[#091E42] relative overflow-hidden group ${
                        isSplit
                          ? 'lg:w-1/2 aspect-video'
                          : isHeroFirst
                          ? 'aspect-[21/9] max-h-[340px]'
                          : 'aspect-video'
                      }`}
                    >
                      <SmoothImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover fs-media-zoom"
                      />

                      {/* Top Section & Technical Badges */}
                      <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded bg-[#091E42]/90 text-white text-[10px] font-extrabold uppercase tracking-wider border border-white/15">
                          {secSpec?.shortLabel || item.sectionId}
                        </span>
                        {item.aspectRatioTag && (
                          <span className="px-2 py-0.5 rounded bg-[#0052CC]/90 text-white text-[10px] font-bold">
                            {item.aspectRatioTag}
                          </span>
                        )}
                        {item.lightingTag && (
                          <span className="px-2 py-0.5 rounded bg-black/70 text-[#DEEBFF] text-[10px] font-semibold">
                            {item.lightingTag}
                          </span>
                        )}
                      </div>

                      {/* Card Action Buttons */}
                      {(canEdit || canCreate || canDelete) && (
                        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-[#091E42]/85 backdrop-blur-xs p-1 rounded-lg border border-white/15">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                setCardModal({
                                  mode: 'edit',
                                  item: {
                                    ...item,
                                    colorSwatches: [...(item.colorSwatches || [])],
                                    linkedSceneNumbers: [
                                      ...(item.linkedSceneNumbers || []),
                                    ],
                                    linkedCharacterNames: [
                                      ...(item.linkedCharacterNames || []),
                                    ],
                                    linkedLocationNames: [
                                      ...(item.linkedLocationNames || []),
                                    ],
                                  },
                                })
                              }
                              className="p-1 rounded hover:bg-white/20 text-white"
                              title="Edit Moodboard Card"
                              aria-label={`Edit ${item.title}`}
                            >
                              <Edit3 size={13} />
                            </button>
                          )}
                          {canDuplicate && (
                            <button
                              type="button"
                              onClick={() => handleDuplicateBoardItem(item)}
                              className="p-1 rounded hover:bg-white/20 text-white"
                              title="Duplicate Moodboard Card"
                              aria-label={`Duplicate ${item.title}`}
                            >
                              <Copy size={13} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBoardItem(item)}
                              className="p-1 rounded hover:bg-[#DE350B] text-white"
                              title="Delete Moodboard Card"
                              aria-label={`Delete ${item.title}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Card Details, Color Swatches & Script Element Links */}
                    <div
                      className={`p-4 flex flex-col justify-between gap-3 ${
                        isSplit ? 'lg:w-1/2' : 'flex-1'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <h3 className="text-sm sm:text-base font-bold text-[var(--txt)]">
                          {item.title}
                        </h3>
                        {item.subtitle && (
                          <div className="text-xs font-semibold text-[#0052CC]">
                            {item.subtitle}
                          </div>
                        )}
                        <p className="text-xs text-[var(--txt-muted)] leading-relaxed">
                          {item.notes}
                        </p>
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                        {/* Linked Scenes, Characters & Locations */}
                        {((item.linkedSceneNumbers || []).length > 0 ||
                          (item.linkedCharacterNames || []).length > 0 ||
                          (item.linkedLocationNames || []).length > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(item.linkedSceneNumbers || []).map((scNum) => (
                              <span
                                key={`sc-${scNum}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0747A6] text-[10px] font-bold"
                              >
                                <Film size={10} /> Scene {scNum}
                              </span>
                            ))}
                            {(item.linkedCharacterNames || []).map((ch) => (
                              <span
                                key={`ch-${ch}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAE6FF] text-[#403294] text-[10px] font-bold"
                              >
                                <Users size={10} /> {ch}
                              </span>
                            ))}
                            {(item.linkedLocationNames || []).map((loc) => (
                              <span
                                key={`loc-${loc}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644] text-[10px] font-bold"
                              >
                                <MapPin size={10} /> {loc}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Card 5-Swatch Strip */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {(item.colorSwatches || []).map((hex, sIdx) => (
                              <span
                                key={sIdx}
                                className="w-6 h-4 rounded border border-black/15 inline-block"
                                style={{ backgroundColor: hex }}
                                title={hex}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPresentationMode({
                                open: true,
                                slideIndex: idx + 1,
                              })
                            }
                            className="text-[11px] font-bold text-[#0052CC] hover:underline"
                          >
                            Present Slide →
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── ADD / EDIT MOODBOARD CARD MODAL ── */}
      {cardModal && activeLookbook && (
        <div
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lookbook-card-modal-title"
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] text-[var(--txt)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <MobileSheetHandle />
            <div className="px-5 py-3.5 bg-[#091E42] text-white flex items-center justify-between">
              <h3 id="lookbook-card-modal-title" className="text-sm sm:text-base font-bold text-white">
                {cardModal.mode === 'add'
                  ? 'Add Visual Moodboard Card'
                  : 'Edit Visual Moodboard Card'}
              </h3>
              <button
                type="button"
                onClick={() => setCardModal(null)}
                className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                aria-label="Close Moodboard Card Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-[var(--bg-card)] text-[var(--txt)]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    Department Section
                  </label>
                  <select
                    aria-label="Moodboard Department Section"
                    value={cardModal.item.sectionId}
                    onChange={(e) =>
                      setCardModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              item: {
                                ...prev.item,
                                sectionId: e.target
                                  .value as LookbookDepartmentSectionId,
                              },
                            }
                          : null
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                  >
                    {LOOKBOOK_SECTION_SPECS.map((sec) => (
                      <option
                        key={sec.id}
                        value={sec.id}
                        className="bg-[var(--bg-card)] text-[var(--txt)]"
                      >
                        {sec.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    Board Title *
                  </label>
                  <input
                    type="text"
                    value={cardModal.item.title}
                    onChange={(e) =>
                      setCardModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              item: { ...prev.item, title: e.target.value },
                            }
                          : null
                      )
                    }
                    placeholder="e.g., Monsoon Neon Shadow Contrast"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-medium text-[var(--txt)] placeholder:text-[var(--txt-muted)] focus:outline-none focus:border-[#0052CC]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    Subtitle / Camera &amp; Lens Spec
                  </label>
                  <input
                    type="text"
                    value={cardModal.item.subtitle}
                    onChange={(e) =>
                      setCardModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              item: { ...prev.item, subtitle: e.target.value },
                            }
                          : null
                      )
                    }
                    placeholder="e.g., 40mm Anamorphic · Wet Asphalt Reflections"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-medium text-[var(--txt)] placeholder:text-[var(--txt-muted)] focus:outline-none focus:border-[#0052CC]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                    Lighting &amp; Contrast Tag
                  </label>
                  <input
                    type="text"
                    value={cardModal.item.lightingTag || ''}
                    onChange={(e) =>
                      setCardModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              item: { ...prev.item, lightingTag: e.target.value },
                            }
                          : null
                      )
                    }
                    placeholder="e.g., 8:1 Negative Fill + Sodium Practicals"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-medium text-[var(--txt)] placeholder:text-[var(--txt-muted)] focus:outline-none focus:border-[#0052CC]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                  Director / Department Visual Notes
                </label>
                <textarea
                  rows={3}
                  value={cardModal.item.notes}
                  onChange={(e) =>
                    setCardModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            item: { ...prev.item, notes: e.target.value },
                          }
                        : null
                    )
                  }
                  placeholder="Describe framing, texture, costume fabric, or color temperature notes..."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-medium text-[var(--txt)] placeholder:text-[var(--txt-muted)] focus:outline-none focus:border-[#0052CC]"
                />
              </div>

              {/* Reference Image Upload or Auto-Generate Mood SVG */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[var(--txt)]">
                    Visual Reference Frame
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold cursor-pointer">
                      <Upload size={11} />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const dataUrl = await compressLookbookImageFile(file);
                          setCardModal((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  item: { ...prev.item, imageUrl: dataUrl },
                                }
                              : null
                          );
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const secSpec = LOOKBOOK_SECTION_SPECS.find(
                          (s) => s.id === cardModal.item.sectionId
                        );
                        const svg = generateLookbookMoodSvgDataUrl({
                          title: cardModal.item.title || 'Visual Mood Frame',
                          sectionLabel: secSpec?.shortLabel || 'Lookbook',
                          swatches: cardModal.item.colorSwatches,
                          aspectTag:
                            cardModal.item.aspectRatioTag ||
                            activeLookbook.aspectRatio,
                          lightingTag:
                            cardModal.item.lightingTag || 'Cinema Grade',
                        });
                        setCardModal((prev) =>
                          prev
                            ? {
                                ...prev,
                                item: { ...prev.item, imageUrl: svg },
                              }
                            : null
                        );
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[11px] font-bold text-[var(--txt)] cursor-pointer"
                    >
                      <Sparkles size={11} className="text-[#0052CC]" />
                      <span>Generate Mood SVG</span>
                    </button>
                  </div>
                </div>
                {cardModal.item.imageUrl && (
                  <div className="bg-[#091E42] rounded-xl p-2 flex justify-center">
                    <img
                      src={cardModal.item.imageUrl}
                      alt="Moodboard Preview"
                      className="max-h-[180px] rounded"
                    />
                  </div>
                )}
              </div>

              {/* Scene-to-Lookbook Linking Pills */}
              <div className="space-y-3 pt-2 border-t border-[var(--border)]">
                <div>
                  <label className="block text-xs font-bold text-[var(--txt)] mb-1.5">
                    Link to Project Scenes (Scene-to-Lookbook Sync)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {visualContext.scenes.map((sc) => {
                      const selected = cardModal.item.linkedSceneNumbers.includes(
                        sc.sceneNumber
                      );
                      return (
                        <button
                          key={sc.sceneNumber}
                          type="button"
                          onClick={() =>
                            setCardModal((prev) => {
                              if (!prev) return null;
                              const next = selected
                                ? prev.item.linkedSceneNumbers.filter(
                                    (n) => n !== sc.sceneNumber
                                  )
                                : [...prev.item.linkedSceneNumbers, sc.sceneNumber];
                              return {
                                ...prev,
                                item: { ...prev.item, linkedSceneNumbers: next },
                              };
                            })
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#0052CC] text-white border-[#0052CC]'
                              : 'bg-[var(--bg-subtle)] text-[var(--txt)] border-[var(--border)] hover:border-[#0052CC]'
                          }`}
                        >
                          Sc {sc.sceneNumber} · {sc.location}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {visualContext.characters.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-[var(--txt)] mb-1.5">
                      Link to Cast / Characters
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {visualContext.characters.map((ch) => {
                        const selected =
                          cardModal.item.linkedCharacterNames.includes(ch);
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() =>
                              setCardModal((prev) => {
                                if (!prev) return null;
                                const next = selected
                                  ? prev.item.linkedCharacterNames.filter(
                                      (c) => c !== ch
                                    )
                                  : [...prev.item.linkedCharacterNames, ch];
                                return {
                                  ...prev,
                                  item: {
                                    ...prev.item,
                                    linkedCharacterNames: next,
                                  },
                                };
                              })
                            }
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#403294] text-white border-[#403294]'
                                : 'bg-[var(--bg-subtle)] text-[var(--txt)] border-[var(--border)] hover:border-[#403294]'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {visualContext.locations.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-[var(--txt)] mb-1.5">
                      Link to Locations / Sets
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {visualContext.locations.map((loc) => {
                        const selected =
                          cardModal.item.linkedLocationNames.includes(loc);
                        return (
                          <button
                            key={loc}
                            type="button"
                            onClick={() =>
                              setCardModal((prev) => {
                                if (!prev) return null;
                                const next = selected
                                  ? prev.item.linkedLocationNames.filter(
                                      (l) => l !== loc
                                    )
                                  : [...prev.item.linkedLocationNames, loc];
                                return {
                                  ...prev,
                                  item: {
                                    ...prev.item,
                                    linkedLocationNames: next,
                                  },
                                };
                              })
                            }
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#006644] text-white border-[#006644]'
                                : 'bg-[var(--bg-subtle)] text-[var(--txt)] border-[var(--border)] hover:border-[#006644]'
                            }`}
                          >
                            {loc}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 bg-[var(--bg-subtle)] border-t border-[var(--border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCardModal(null)}
                className="px-3.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCardModal}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                <Check size={14} />
                <span>Save Moodboard Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE NEW LOOKBOOK MODAL ── */}
      {newLookbookModal && (
        <div
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-lookbook-modal-title"
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] text-[var(--txt)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <MobileSheetHandle />
            <div className="px-5 py-3.5 bg-[#091E42] text-white flex items-center justify-between">
              <h3 id="new-lookbook-modal-title" className="text-sm font-bold text-white">
                Create New Project Lookbook
              </h3>
              <button
                type="button"
                onClick={() => setNewLookbookModal(null)}
                className="p-1 rounded bg-white/10 text-white"
              >
                <X size={15} />
              </button>
            </div>
            <div className="p-5 space-y-3 bg-[var(--bg-card)] text-[var(--txt)]">
              <div>
                <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                  Lookbook Title *
                </label>
                <input
                  type="text"
                  value={newLookbookModal.title}
                  onChange={(e) =>
                    setNewLookbookModal((prev) =>
                      prev ? { ...prev, title: e.target.value } : null
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-medium text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                  Primary Color Palette &amp; LUT Preset
                </label>
                <select
                  value={newLookbookModal.palettePresetId}
                  onChange={(e) =>
                    setNewLookbookModal((prev) =>
                      prev ? { ...prev, palettePresetId: e.target.value } : null
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                >
                  {LOOKBOOK_COLOR_PALETTE_PRESETS.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      className="bg-[var(--bg-card)] text-[var(--txt)]"
                    >
                      {p.name} — {p.mood}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--txt)] mb-1">
                  Target Aspect Ratio
                </label>
                <select
                  value={newLookbookModal.aspectRatio}
                  onChange={(e) =>
                    setNewLookbookModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            aspectRatio: e.target.value as StoryboardAspectRatio,
                          }
                        : null
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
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
            <div className="px-5 py-3 bg-[var(--bg-subtle)] border-t border-[var(--border)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewLookbookModal(null)}
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateNewLookbook}
                className="px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                Create Lookbook
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. FULL-SCREEN CINEMA PRESENTATION MODE ── */}
      {presentationMode.open && activeLookbook && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[75] bg-[#050D1A] text-white flex flex-col justify-between p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Lookbook Full-Screen Cinema Presentation"
        >
          {/* Top Presentation HUD */}
          <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-2.5 py-0.5 rounded bg-[#0052CC] text-xs font-extrabold uppercase">
                {project.name}
              </span>
              <span className="text-sm font-bold truncate">
                {activeLookbook.title}
              </span>
              <span className="hidden sm:inline-block text-xs text-[#B3D4FF]">
                · Slide {presentationMode.slideIndex + 1} of{' '}
                {filteredItems.length + 1}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {canExport && (
                <button
                  type="button"
                  data-testid="btn-lookbook-export-ppt"
                  onClick={() => void handleExportLookbookPptx()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold cursor-pointer"
                >
                  <FileText size={13} />
                  <span>Export PPT</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPresentationMode({ open: false, slideIndex: 0 })}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DE350B] hover:bg-[#BF2600] text-white text-xs font-bold"
              >
                <X size={14} />
                <span>Exit Presentation</span>
              </button>
            </div>
          </div>

          {/* Center Widescreen Slide Canvas */}
          <div
            key={`slide-${presentationMode.slideIndex}`}
            className="fs-lightbox-in flex-1 flex items-center justify-center my-4 overflow-y-auto"
          >
            {presentationMode.slideIndex === 0 ? (
              /* Slide 0: Cover Slide */
              <div className="max-w-4xl w-full bg-[#091E42] border border-white/20 rounded-2xl p-6 sm:p-12 text-center space-y-6 shadow-2xl">
                <span className="inline-block px-3 py-1 rounded-full bg-[#0052CC] text-xs font-extrabold uppercase tracking-widest">
                  Director &amp; Cinematographer Visual Pitch Deck ·{' '}
                  {activeLookbook.aspectRatio}
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                  {activeLookbook.title}
                </h2>
                <p className="text-sm sm:text-base text-[#B3D4FF] max-w-2xl mx-auto">
                  {activeLookbook.visualStatement}
                </p>

                <div className="pt-4 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#DEEBFF]">
                    Primary Show LUT &amp; Color Palette:{' '}
                    {activeLookbook.primaryPaletteName}
                  </div>
                  <div className="flex items-center justify-center gap-3 flex-wrap">
                    {(activeLookbook.primarySwatches || []).map((hex, i) => (
                      <div
                        key={i}
                        className="flex flex-col items-center gap-1 bg-black/30 p-2 rounded-xl border border-white/15"
                      >
                        <div
                          className="w-14 h-10 rounded-lg border border-white/30"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="text-[11px] font-mono font-bold">
                          {hex}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Slide 1..N: Individual Board Slide */
              (() => {
                const slideItem =
                  filteredItems[presentationMode.slideIndex - 1] ||
                  filteredItems[0];
                if (!slideItem) return null;
                const secSpec = LOOKBOOK_SECTION_SPECS.find(
                  (s) => s.id === slideItem.sectionId
                );
                return (
                  <div className="max-w-5xl w-full bg-[#091E42] border border-white/20 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl">
                    <div className="lg:col-span-7 bg-black flex items-center justify-center aspect-video">
                      <img
                        src={slideItem.imageUrl}
                        alt={slideItem.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <span className="inline-block px-2.5 py-0.5 rounded bg-[#0052CC] text-[11px] font-extrabold uppercase">
                          {secSpec?.label || slideItem.sectionId}
                        </span>
                        <h3 className="text-xl sm:text-2xl font-extrabold">
                          {slideItem.title}
                        </h3>
                        {slideItem.subtitle && (
                          <div className="text-xs sm:text-sm font-bold text-[#4C9AFF]">
                            {slideItem.subtitle}
                          </div>
                        )}
                        <p className="text-xs sm:text-sm text-[#DEEBFF] leading-relaxed">
                          {slideItem.notes}
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-white/15">
                        <div className="flex flex-wrap gap-1.5">
                          {(slideItem.linkedSceneNumbers || []).map((sc) => (
                            <span
                              key={sc}
                              className="px-2 py-0.5 rounded bg-white/15 text-xs font-bold"
                            >
                              Scene {sc}
                            </span>
                          ))}
                          {(slideItem.linkedCharacterNames || []).map((ch) => (
                            <span
                              key={ch}
                              className="px-2 py-0.5 rounded bg-[#403294] text-xs font-bold"
                            >
                              {ch}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          {(slideItem.colorSwatches || []).map((hex, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded border border-white/20"
                            >
                              <span
                                className="w-4 h-4 rounded"
                                style={{ backgroundColor: hex }}
                              />
                              <span className="text-[10px] font-mono">{hex}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          {/* Bottom Slide Navigation Bar */}
          <div className="flex items-center justify-between gap-4 border-t border-white/15 pt-3">
            <button
              type="button"
              disabled={presentationMode.slideIndex === 0}
              onClick={() =>
                setPresentationMode((prev) => ({
                  ...prev,
                  slideIndex: Math.max(0, prev.slideIndex - 1),
                }))
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 text-xs font-bold"
            >
              <ChevronLeft size={15} />
              <span>Previous Slide</span>
            </button>

            <div className="flex items-center gap-1.5 overflow-x-auto max-w-md">
              {Array.from({ length: filteredItems.length + 1 }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setPresentationMode((prev) => ({ ...prev, slideIndex: idx }))
                  }
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    presentationMode.slideIndex === idx
                      ? 'bg-[#4C9AFF] w-6'
                      : 'bg-white/30 hover:bg-white/60'
                  }`}
                  aria-label={`Go to Slide ${idx + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              disabled={presentationMode.slideIndex >= filteredItems.length}
              onClick={() =>
                setPresentationMode((prev) => ({
                  ...prev,
                  slideIndex: Math.min(
                    filteredItems.length,
                    prev.slideIndex + 1
                  ),
                }))
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-30 text-xs font-bold"
            >
              <span>Next Slide</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* ── MOBILE ⋮ SLIDE-UP BOTTOM SHEET (< 768px ONLY — Matches Write Pattern) ── */}
      <MobileBottomDrawer
        open={mobileMoreOpen}
        onClose={() => setMobileMoreOpen(false)}
        testId="lookbook-mobile-more-sheet"
        ariaLabel="Lookbook Tools & Export"
        usePortal={false}
      >
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="font-display text-sm font-extrabold text-[var(--txt)] truncate">
                  Lookbook Tools &amp; Export
                </h3>
                <p className="text-[11px] text-[var(--txt-muted)] truncate">
                  {activeLookbook
                    ? `${activeLookbook.title} · ${activeLookbook.items.length} Boards`
                    : `${project.name} · Visual Pitch & Color Bible`}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close lookbook options"
                onClick={() => setMobileMoreOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto">
              {/* Lookbook Switcher + New Lookbook */}
              <div className="flex items-end gap-2">
                {parsedLookbooks.length > 0 && (
                  <div className="flex-1 min-w-0">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1">
                      Active Lookbook
                    </label>
                    <select
                      aria-label="Mobile select project lookbook"
                      value={activeLookbook?.id || ''}
                      onChange={(e) => setActiveLookbookId(e.target.value)}
                      className="w-full text-xs font-bold bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-[var(--txt)]"
                    >
                      {parsedLookbooks.map((lb) => (
                        <option key={lb.id} value={lb.id}>
                          {lb.title} ({lb.items.length})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      setNewLookbookModal({
                        open: true,
                        title: `${project.name} — Lookbook #${parsedLookbooks.length + 1}`,
                        tagline: 'Director & Cinematographer Visual Bible',
                        palettePresetId: 'teal-amber-scifi',
                        aspectRatio: '2.39:1',
                      });
                    }}
                    className="h-[34px] px-3 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New</span>
                  </button>
                )}
              </div>

              {activeLookbook && (
                <>
                  {/* Layout Style Switcher */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)] mb-1.5">
                      Board Layout Style
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() =>
                          saveLookbook({ ...activeLookbook, layoutStyle: 'hero-grid' })
                        }
                        className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          activeLookbook.layoutStyle === 'hero-grid'
                            ? 'bg-[#0052CC] text-white'
                            : 'text-[var(--txt-2)]'
                        }`}
                      >
                        <Rows className="w-3.5 h-3.5" />
                        <span>Hero Grid</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          saveLookbook({ ...activeLookbook, layoutStyle: 'masonry-3' })
                        }
                        className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          activeLookbook.layoutStyle === 'masonry-3'
                            ? 'bg-[#0052CC] text-white'
                            : 'text-[var(--txt-2)]'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>3-Col Wall</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          saveLookbook({ ...activeLookbook, layoutStyle: 'split-card' })
                        }
                        className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          activeLookbook.layoutStyle === 'split-card'
                            ? 'bg-[#0052CC] text-white'
                            : 'text-[var(--txt-2)]'
                        }`}
                      >
                        <Columns className="w-3.5 h-3.5" />
                        <span>Split Deck</span>
                      </button>
                    </div>
                  </div>

                  {/* Filters + Clear Filters */}
                  <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                        Filter Visual Boards
                      </label>
                      {hasActiveLookbookFilters && (
                        <button
                          type="button"
                          onClick={handleClearLookbookFilters}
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
                          Department Section
                        </label>
                        <select
                          aria-label="Mobile filter lookbook by department"
                          value={activeSectionTab}
                          onChange={(e) =>
                            setActiveSectionTab(
                              e.target.value as LookbookDepartmentSectionId | 'all'
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="all">
                            All Sections ({activeLookbook.items.length})
                          </option>
                          {LOOKBOOK_SECTION_SPECS.map((sec) => {
                            const count = activeLookbook.items.filter(
                              (it) => it.sectionId === sec.id
                            ).length;
                            return (
                              <option key={sec.id} value={sec.id}>
                                {sec.shortLabel} ({count})
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[var(--txt-muted)] mb-0.5">
                          Linked Scene
                        </label>
                        <select
                          aria-label="Mobile filter lookbook by linked scene"
                          value={sceneFilter}
                          onChange={(e) => setSceneFilter(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          <option value="all">All Linked Scenes</option>
                          {visualContext.scenes.map((sc) => (
                            <option key={sc.sceneNumber} value={sc.sceneNumber}>
                              Sc {sc.sceneNumber} · {sc.slugline}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Presentation & One-Tap Exports */}
                  <div className="pt-2 border-t border-[var(--border)] space-y-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                      Presentation &amp; Exports
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        setPresentationMode({ open: true, slideIndex: 0 });
                      }}
                      className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-[#091E42] hover:bg-[#172B4D] text-white text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Launch Presentation Mode</span>
                    </button>
                    {canExport && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMoreOpen(false);
                            handleExportLookbook('pdf');
                          }}
                          className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Pitch Deck PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMoreOpen(false);
                            handleExportLookbook('docx');
                          }}
                          className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#403294] text-white text-xs font-bold cursor-pointer"
                        >
                          <FileText className="w-4 h-4" />
                          <span>Visual Brief (.DOC)</span>
                        </button>
                      </div>
                    )}
                  </div>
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
                        setMobileMoreOpen(false);
                        onOpenSubModule('Shot Lists');
                      }}
                      className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#006644]" />
                      <span>Shot Lists</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
      </MobileBottomDrawer>
    </div>
  );
};
