import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  Plus,
  Search,
  FileText,
  Lock,
  Unlock,
  Upload,
  Download,
  Printer,
  Copy,
  Trash2,
  Folder,
  LayoutGrid,
  List as ListIcon,
  CheckCircle2,
  Clock,
  Sparkles,
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Table,
  Minus,
  CheckSquare,
  X,
  Save,
  Eye,
  ShieldAlert,
  PanelLeftClose,
  PanelLeftOpen,
  MoreVertical,
} from 'lucide-react';
import { MobileBottomDrawer } from './MobileBottomDrawer';
import { MobileSheetHandle } from './MotionPrimitives';
import {
  DOC_CATEGORIES,
  DOC_COLOR_LABELS,
  DOC_MANUAL_BREAK_MARKER,
  DOC_TEMPLATES,
  JIRA_PALETTE,
  TEAM_PERMISSION_SPECS,
  buildDocExportContent,
  canUserEditProjectDoc,
  canUserPerformAction,
  computeDocMetrics,
  createDocFromTemplate,
  ensureRichDocRecord,
  filterAndSortProjectDocs,
  getDocColorSpec,
  joinDocHtmlPages,
  paginateDocHtmlPages,
  parseImportedDocFile,
  stripDocHtmlToText,
  computeMobileEditorStatsSummary,
  computeMobileWorkspaceHeaderMeta,
  type DocCategoryTag,
  type DocColorLabelId,
  type DocSortOrder,
  type DocTemplateId,
  type JiraStatusCategory,
  type ModuleRecord,
  type Project,
  type TeamPermissionLevel,
} from '../utils/studioLogic';

interface ProjectDocsWorkspaceProps {
  project: Project;
  records: ModuleRecord[];
  onUpdateRecords: (records: ModuleRecord[]) => void;
  effectivePermission: TeamPermissionLevel;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canDuplicate?: boolean;
  canLockUnlock?: boolean;
  canImport?: boolean;
  canExport?: boolean;
  currentActorLabel: string;
  projectFrozen: boolean;
  mainNavOpen: boolean;
  onToggleMainNav: () => void;
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
  onLogAuditEvent?: (action: string, details: string) => void;
}

export const ProjectDocsWorkspace: React.FC<ProjectDocsWorkspaceProps> = ({
  project,
  records,
  onUpdateRecords,
  effectivePermission,
  canCreate: canCreateProp,
  canEdit: canEditProp,
  canDelete: canDeleteProp,
  canDuplicate: canDuplicateProp,
  canLockUnlock: canLockUnlockProp,
  canImport: canImportProp,
  canExport: canExportProp,
  currentActorLabel,
  projectFrozen,
  mainNavOpen,
  onToggleMainNav,
  onBack,
  showToast,
  onLogAuditEvent,
}) => {
  // List & filter states
  const [categoryFilter, setCategoryFilter] = useState<'All' | DocCategoryTag>('All');
  const [colorFilter, setColorFilter] = useState<'all' | DocColorLabelId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | JiraStatusCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<DocSortOrder>('updated_desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Active Doc in Dedicated A4 Editor (null = list view)
  const [activeDocId, setActiveDocId] = useState<string | null>(null);

  // New Document Template Modal state
  const [newDocModalOpen, setNewDocModalOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<DocTemplateId>('synopsis');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocSubtitle, setNewDocSubtitle] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<DocCategoryTag>('Story & Pitch');
  const [newDocColor, setNewDocColor] = useState<DocColorLabelId>('blue');
  const [newDocStatus, setNewDocStatus] = useState<JiraStatusCategory>('inprogress');

  // Import Document Modal state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importTitle, setImportTitle] = useState('');
  const [importCategory, setImportCategory] = useState<DocCategoryTag>('Story & Pitch');
  const [importColor, setImportColor] = useState<DocColorLabelId>('blue');
  const [importRawText, setImportRawText] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Editor state when a document is open (Multi-Page A4 Sheets)
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const sheetRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const [editorTitle, setEditorTitle] = useState('');
  const [editorSubtitle, setEditorSubtitle] = useState('');
  const [editorCategory, setEditorCategory] = useState<DocCategoryTag>('Story & Pitch');
  const [editorColor, setEditorColor] = useState<DocColorLabelId>('blue');
  const [editorStatus, setEditorStatus] = useState<JiraStatusCategory>('inprogress');
  const [editorPages, setEditorPages] = useState<string[]>(['<p><br/></p>']);
  const [focusedPageIdx, setFocusedPageIdx] = useState<number>(0);
  const [docZoom, setDocZoom] = useState<number>(100);
  const manualBreakAfterRef = useRef<Set<number>>(new Set());
  const [mobileDocMoreOpen, setMobileDocMoreOpen] = useState<boolean>(false);
  const [mobileDocsLibSearchOpen, setMobileDocsLibSearchOpen] = useState<boolean>(false);
  const [mobileDocsLibMoreOpen, setMobileDocsLibMoreOpen] = useState<boolean>(false);

  const joinPagesPreservingOnlyManualBreaks = (pages: string[]): string => {
    const clean = (pages || []).map((p) => (p || '').trim()).filter(Boolean);
    if (clean.length === 0) return '<p><br/></p>';
    return clean
      .map((p, idx) =>
        idx < clean.length - 1 && manualBreakAfterRef.current.has(idx)
          ? `${p}\n${DOC_MANUAL_BREAK_MARKER}`
          : p
      )
      .join('\n');
  };

  const editorHtml = joinPagesPreservingOnlyManualBreaks(editorPages);

  const canCreateOrImport =
    !projectFrozen &&
    (canCreateProp ?? canUserPerformAction(effectivePermission, 'edit_content'));
  const canImportDoc =
    !projectFrozen &&
    (canImportProp ?? canCreateOrImport);
  const canDuplicateDoc =
    !projectFrozen &&
    (canDuplicateProp ?? canCreateOrImport);
  const canEditDocBase =
    !projectFrozen &&
    (canEditProp ?? canUserPerformAction(effectivePermission, 'edit_content'));
  const canDeleteDoc =
    !projectFrozen &&
    (canDeleteProp ?? canUserPerformAction(effectivePermission, 'manage_projects'));
  const canLockUnlockDoc = !projectFrozen && (canLockUnlockProp ?? canEditDocBase);
  const canExportDoc = canExportProp ?? true;
  const effectiveDocPermission: TeamPermissionLevel = canEditDocBase
    ? effectivePermission
    : 'view';
  const permSpec = TEAM_PERMISSION_SPECS[effectivePermission] || TEAM_PERMISSION_SPECS.view;

  // Filtered and sorted project docs
  const projectDocs = filterAndSortProjectDocs(records, {
    projectId: project.id,
    projectName: project.name,
    categoryFilter,
    colorFilter,
    statusFilter,
    searchQuery,
    sortBy,
  });

  // All docs for this project (unfiltered) for category badge counts
  const allProjectDocs = filterAndSortProjectDocs(records, {
    projectId: project.id,
    projectName: project.name,
  });

  const activeDocRaw = activeDocId
    ? records.find((r) => r.id === activeDocId && r.category === 'Docs') || null
    : null;
  const activeDoc = activeDocRaw ? ensureRichDocRecord(activeDocRaw, project.name) : null;

  // Sync editor fields and paginated A4 pages when switching activeDocId
  useEffect(() => {
    if (!activeDoc) return;
    setEditorTitle(activeDoc.title);
    setEditorSubtitle(activeDoc.subtitle);
    setEditorCategory(activeDoc.docCategory || 'Story & Pitch');
    setEditorColor(activeDoc.colorLabel || 'blue');
    setEditorStatus(activeDoc.status);

    // Preserve only explicit manual page breaks; strip legacy auto-overflow markers so A4 pages reflow naturally
    const rawContent = activeDoc.contentHtml || '';
    const nextManualSet = new Set<number>();
    let normalizedHtml = rawContent;
    if (rawContent.includes(DOC_MANUAL_BREAK_MARKER)) {
      const manualChunks = rawContent.split(DOC_MANUAL_BREAK_MARKER);
      let runningPageCount = 0;
      manualChunks.forEach((chunk, idx) => {
        const chunkPages = paginateDocHtmlPages(
          chunk,
          idx === 0 ? 39 : 43,
          43
        );
        runningPageCount += chunkPages.length;
        if (idx < manualChunks.length - 1) {
          nextManualSet.add(runningPageCount - 1);
        }
      });
    } else if (/<!--\s*DOC_PAGE_BREAK\s*-->/i.test(rawContent)) {
      // Legacy docs saved prior to explicit manual-break separation had DOC_PAGE_BREAK inserted at every auto boundary;
      // reflow cleanly on load so lists & paragraphs fill A4 sheets properly without premature half-empty pages.
      normalizedHtml = rawContent.replace(/<!--\s*DOC_PAGE_BREAK\s*-->/gi, '\n');
    }

    manualBreakAfterRef.current = nextManualSet;
    const initialPages = paginateDocHtmlPages(normalizedHtml);
    setEditorPages(initialPages);
    setFocusedPageIdx(0);
    setTimeout(() => {
      initialPages.forEach((pHtml, idx) => {
        const el = pageRefs.current[idx];
        if (el && el.innerHTML !== pHtml) {
          el.innerHTML = pHtml;
        }
      });
    }, 0);
  }, [activeDocId]);

  // Keep DOM innerHTML of each page in sync when page count or page array shifts
  useEffect(() => {
    if (!activeDoc) return;
    editorPages.forEach((pHtml, idx) => {
      const el = pageRefs.current[idx];
      if (el && document.activeElement !== el && el.innerHTML !== pHtml) {
        el.innerHTML = pHtml;
      }
    });
  }, [editorPages, activeDoc]);

  const openTemplateModal = (tplId: DocTemplateId = 'synopsis') => {
    const tpl = DOC_TEMPLATES.find((t) => t.id === tplId) || DOC_TEMPLATES[0];
    setSelectedTemplateId(tpl.id);
    setNewDocTitle(`${project.name} — ${tpl.shortLabel}`);
    setNewDocSubtitle(tpl.defaultSubtitle);
    setNewDocCategory(tpl.defaultCategory);
    setNewDocColor(tpl.defaultColor);
    setNewDocStatus('inprogress');
    setNewDocModalOpen(true);
  };

  const handleSelectTemplateInModal = (tplId: DocTemplateId) => {
    const tpl = DOC_TEMPLATES.find((t) => t.id === tplId) || DOC_TEMPLATES[0];
    setSelectedTemplateId(tpl.id);
    setNewDocTitle(`${project.name} — ${tpl.shortLabel}`);
    setNewDocSubtitle(tpl.defaultSubtitle);
    setNewDocCategory(tpl.defaultCategory);
    setNewDocColor(tpl.defaultColor);
  };

  const handleCreateNewDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateOrImport) {
      showToast('Permission denied: Cannot create documents in this project', 'error');
      return;
    }
    if (!newDocTitle.trim()) {
      showToast('Please enter a document title', 'warn');
      return;
    }
    const created = createDocFromTemplate({
      projectId: project.id,
      projectName: project.name,
      templateId: selectedTemplateId,
      title: newDocTitle.trim(),
      subtitle: newDocSubtitle.trim(),
      docCategory: newDocCategory,
      colorLabel: newDocColor,
      authorName: currentActorLabel,
      status: newDocStatus,
    });

    onUpdateRecords([created, ...records]);
    setNewDocModalOpen(false);
    setActiveDocId(created.id);
    onLogAuditEvent?.(
      'Created Project Document',
      `Created "${created.title}" (${created.docCategory}) in ${project.name}`
    );
    showToast(`Created "${created.title}" from template`, 'success');
  };

  const handleFileUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const parsed = parseImportedDocFile(file.name, content, project.name, currentActorLabel);
      setImportFileName(file.name);
      setImportTitle(parsed.title);
      setImportCategory(parsed.docCategory);
      setImportColor(parsed.colorLabel);
      setImportRawText(content);
      setImportModalOpen(true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canImportDoc) {
      showToast('Permission denied: Cannot import documents', 'error');
      return;
    }
    if (!importTitle.trim() && !importRawText.trim()) {
      showToast('Please select a file or paste document content to import', 'warn');
      return;
    }
    const parsed = parseImportedDocFile(
      importFileName || `${importTitle || 'Imported Document'}.md`,
      importRawText || `# ${importTitle}\n\nImported production document.`,
      project.name,
      currentActorLabel
    );
    const now = Date.now();
    const finalTitle = importTitle.trim() || parsed.title;
    const metrics = computeDocMetrics(parsed.contentHtml);

    const importedRecord: ModuleRecord = {
      id: `doc-${now}`,
      projectId: project.id,
      category: 'Docs',
      title: finalTitle,
      subtitle: parsed.subtitle,
      details: `${metrics.pageCount} pg${metrics.pageCount > 1 ? 's' : ''} · ${metrics.wordCount} words · v1`,
      status: 'inprogress',
      updatedAt: 'Just now',
      lastEditedBy: currentActorLabel,
      docCategory: importCategory,
      colorLabel: importColor,
      templateId: 'blank',
      contentHtml: parsed.contentHtml,
      locked: false,
      versionNumber: 1,
      createdAtMs: now,
      updatedAtMs: now,
    };

    onUpdateRecords([importedRecord, ...records]);
    setImportModalOpen(false);
    setImportTitle('');
    setImportRawText('');
    setImportFileName('');
    setActiveDocId(importedRecord.id);
    onLogAuditEvent?.(
      'Imported Project Document',
      `Imported "${importedRecord.title}" into ${project.name}`
    );
    showToast(`Imported "${importedRecord.title}"`, 'success');
  };

  const handleDuplicateDoc = (doc: ModuleRecord, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!canDuplicateDoc) {
      showToast('Permission denied: Cannot duplicate document', 'error');
      return;
    }
    const rich = ensureRichDocRecord(doc, project.name);
    const now = Date.now();
    const nextVer = (rich.versionNumber || 1) + 1;
    const metrics = computeDocMetrics(rich.contentHtml);
    const copyRecord: ModuleRecord = {
      ...rich,
      id: `doc-${now}`,
      title: `${rich.title.replace(/\s+v\d+$/i, '')} v${nextVer}`,
      versionNumber: nextVer,
      locked: false,
      updatedAt: 'Just now',
      lastEditedBy: currentActorLabel,
      createdAtMs: now,
      updatedAtMs: now,
      details: `${metrics.pageCount} pg${metrics.pageCount > 1 ? 's' : ''} · ${metrics.wordCount} words · v${nextVer}`,
    };
    onUpdateRecords([copyRecord, ...records]);
    showToast(`Duplicated as "${copyRecord.title}"`, 'success');
  };

  const handleDeleteDoc = (doc: ModuleRecord, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!canDeleteDoc) {
      showToast('Only Project Managers / Master Admin can delete documents', 'error');
      return;
    }
    if (doc.locked) {
      showToast('Unlock this document before deleting it', 'warn');
      return;
    }
    onUpdateRecords(records.filter((r) => r.id !== doc.id));
    if (activeDocId === doc.id) {
      setActiveDocId(null);
    }
    showToast(`Deleted "${doc.title}"`, 'warn');
  };

  const handleToggleLockDoc = (doc: ModuleRecord, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const editCheck = canUserEditProjectDoc(
      effectivePermission,
      projectFrozen,
      Boolean(doc.locked),
      canLockUnlockDoc
    );
    if (!editCheck.canToggleLock) {
      showToast(editCheck.reason || 'Lock / Unlock permission is disabled for your role.', 'error');
      return;
    }
    const nextLocked = !doc.locked;
    const now = Date.now();
    const updated = records.map((r) =>
      r.id === doc.id
        ? {
            ...ensureRichDocRecord(r, project.name),
            locked: nextLocked,
            lockedBy: nextLocked ? currentActorLabel : undefined,
            updatedAt: 'Just now',
            updatedAtMs: now,
          }
        : r
    );
    onUpdateRecords(updated);
    showToast(
      nextLocked
        ? `Locked "${doc.title}" (Read-Only Protection Active)`
        : `Unlocked "${doc.title}" for editing`,
      nextLocked ? 'warn' : 'success'
    );
  };

  const handleExportDoc = (
    doc: ModuleRecord,
    format: 'txt' | 'md' | 'doc' | 'print_html',
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation();
    if (!canExportDoc) {
      showToast('Export / Print permission is disabled for your role.', 'warn');
      return;
    }
    const exactPages =
      activeDoc && doc.id === activeDoc.id && editorPages.length > 0
        ? editorPages
        : undefined;
    const payload = buildDocExportContent(doc, project.name, format, exactPages);

    if (format === 'print_html') {
      // Trigger clean A4 print iframe without window.open
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const docWin = iframe.contentWindow;
      if (docWin) {
        docWin.document.open();
        docWin.document.write(payload.content);
        docWin.document.close();
        setTimeout(() => {
          docWin.focus();
          docWin.print();
          setTimeout(() => {
            document.body.removeChild(iframe);
          }, 1500);
        }, 250);
      }
      showToast(`Prepared A4 PDF / Print layout for "${doc.title}"`, 'success');
      return;
    }

    const blob = new Blob([payload.content], { type: payload.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = payload.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported "${payload.fileName}"`, 'success');
  };

  // Save changes from the Dedicated A4 Rich Text Editor
  const persistActiveDocChanges = (
    nextHtml?: string,
    overrides?: Partial<ModuleRecord>,
    bumpVersion: boolean = false
  ) => {
    if (!activeDoc) return;
    const htmlToSave = nextHtml !== undefined ? nextHtml : editorHtml;
    const metrics = computeDocMetrics(htmlToSave);
    const now = Date.now();
    const nextVer = bumpVersion
      ? (activeDoc.versionNumber || 1) + 1
      : activeDoc.versionNumber || 1;

    const updatedRecord: ModuleRecord = {
      ...activeDoc,
      title: (overrides?.title ?? editorTitle).trim() || activeDoc.title,
      subtitle: (overrides?.subtitle ?? editorSubtitle).trim() || activeDoc.subtitle,
      docCategory: overrides?.docCategory ?? editorCategory,
      colorLabel: overrides?.colorLabel ?? editorColor,
      status: overrides?.status ?? editorStatus,
      contentHtml: htmlToSave,
      versionNumber: nextVer,
      updatedAt: 'Just now',
      updatedAtMs: now,
      lastEditedBy: currentActorLabel,
      details: `${metrics.pageCount} pg${metrics.pageCount > 1 ? 's' : ''} · ${metrics.wordCount} words · v${nextVer}`,
    };

    onUpdateRecords(records.map((r) => (r.id === activeDoc.id ? updatedRecord : r)));
    if (bumpVersion) {
      showToast(`Saved Version v${nextVer} of "${updatedRecord.title}"`, 'success');
    }
  };

  // Helper to place caret at the end or start of a page element
  const focusPageElement = (pageIndex: number, atEnd: boolean = true) => {
    setTimeout(() => {
      const targetEl = pageRefs.current[pageIndex];
      if (!targetEl) return;
      targetEl.focus();
      setFocusedPageIdx(pageIndex);
      try {
        const range = document.createRange();
        range.selectNodeContents(targetEl);
        range.collapse(!atEnd);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } catch {
        // Ignore selection errors
      }
      sheetRefs.current[pageIndex]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 20);
  };

  // Word/DOCX-style real-time A4 page overflow handler (splits lists item-by-item & never freezes auto breaks as hard breaks)
  const handlePageInput = (pageIndex: number, moveFocusOnOverflow: boolean = true) => {
    const pageEl = pageRefs.current[pageIndex];
    if (!pageEl) return;

    const currentHtml = pageEl.innerHTML;
    const maxUnitsForThisPage = pageIndex === 0 ? 39 : 45;

    const isDesktopSheet =
      typeof window !== 'undefined' &&
      window.innerWidth >= 768 &&
      pageEl.clientHeight > 200;
    const domOverflowed = isDesktopSheet
      ? pageEl.scrollHeight > pageEl.clientHeight + 2
      : false;
    const splitByUnits = !isDesktopSheet
      ? paginateDocHtmlPages(currentHtml, maxUnitsForThisPage, 45)
      : [currentHtml];

    if (domOverflowed || splitByUnits.length > 1) {
      let stayHtml = currentHtml;
      let movedHtml = '';

      if (!isDesktopSheet && splitByUnits.length > 1) {
        stayHtml = splitByUnits[0];
        movedHtml = splitByUnits.slice(1).join('\n');
      } else {
        // Pop trailing child blocks, individual <li> items, or trailing sentences from a long <p> until physical height fits A4 box
        const movedNodes: string[] = [];
        while (pageEl.scrollHeight > pageEl.clientHeight + 2) {
          const lastChild = pageEl.lastElementChild;
          if (!lastChild) break;
          const tag = lastChild.tagName.toLowerCase();
          if ((tag === 'ul' || tag === 'ol') && lastChild.children.length > 1) {
            const poppedItems: string[] = [];
            const totalBefore = lastChild.children.length;
            const isNestedList = lastChild.getAttribute('data-nested') === 'true';
            const listStyleAttr = lastChild.getAttribute('style');
            while (
              lastChild.children.length > 1 &&
              pageEl.scrollHeight > pageEl.clientHeight + 2
            ) {
              const lastLi = lastChild.lastElementChild;
              if (!lastLi) break;
              poppedItems.unshift(lastLi.outerHTML);
              lastChild.removeChild(lastLi);
            }
            if (poppedItems.length > 0) {
              const startNum = totalBefore - poppedItems.length + 1;
              const startAttr =
                tag === 'ol' && startNum > 1 ? ` start="${startNum}"` : '';
              const nestedAttr = isNestedList ? ' data-nested="true"' : '';
              const styleAttr = listStyleAttr ? ` style="${listStyleAttr}"` : '';
              movedNodes.unshift(
                `<${tag}${nestedAttr}${styleAttr}${startAttr}>${poppedItems.join('')}</${tag}>`
              );
              if (pageEl.scrollHeight <= pageEl.clientHeight + 2) {
                break;
              }
            }
          }
          if (tag === 'p') {
            const plainText = (lastChild.textContent || '').trim();
            const sentences = plainText.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [];
            if (sentences.length > 1 && !lastChild.querySelector('img,table,br')) {
              const poppedSentences: string[] = [];
              const origHtml = lastChild.innerHTML;
              while (sentences.length > 1 && pageEl.scrollHeight > pageEl.clientHeight + 2) {
                const tail = sentences.pop();
                if (!tail) break;
                poppedSentences.unshift(tail.trim());
                lastChild.textContent = sentences.join('').trim();
              }
              if (pageEl.scrollHeight <= pageEl.clientHeight + 2 && poppedSentences.length > 0) {
                movedNodes.unshift(`<p>${poppedSentences.join(' ')}</p>`);
                break;
              }
              // Restore full <p> if even 1 sentence still overflows, then pop whole <p> below
              lastChild.innerHTML = origHtml;
            }
          }
          if (pageEl.children.length <= 1) break;
          movedNodes.unshift(lastChild.outerHTML);
          pageEl.removeChild(lastChild);
        }
        stayHtml = pageEl.innerHTML || '<p><br/></p>';
        movedHtml = movedNodes.join('\n');
      }

      if (movedHtml.trim()) {
        const nextPages = [...editorPages];
        nextPages[pageIndex] = stayHtml;
        const hadManualBreakAtPage = manualBreakAfterRef.current.has(pageIndex);

        if (pageIndex + 1 < nextPages.length && !hadManualBreakAtPage) {
          const combinedNext = `${movedHtml}\n${nextPages[pageIndex + 1]}`;
          const repaginatedRest = paginateDocHtmlPages(combinedNext, 45, 45);
          const delta = repaginatedRest.length - 1;
          if (delta > 0) {
            const shifted = new Set<number>();
            manualBreakAfterRef.current.forEach((bIdx) => {
              shifted.add(bIdx > pageIndex ? bIdx + delta : bIdx);
            });
            manualBreakAfterRef.current = shifted;
          }
          nextPages.splice(pageIndex + 1, 1, ...repaginatedRest);
        } else {
          const repaginatedMoved = paginateDocHtmlPages(movedHtml, 45, 45);
          const shifted = new Set<number>();
          manualBreakAfterRef.current.forEach((bIdx) => {
            shifted.add(bIdx >= pageIndex ? bIdx + repaginatedMoved.length : bIdx);
          });
          manualBreakAfterRef.current = shifted;
          nextPages.splice(pageIndex + 1, 0, ...repaginatedMoved);
        }

        pageEl.innerHTML = stayHtml;
        setEditorPages(nextPages);
        const fullHtml = joinPagesPreservingOnlyManualBreaks(nextPages);
        persistActiveDocChanges(fullHtml);

        setTimeout(() => {
          for (let k = pageIndex + 1; k < nextPages.length; k++) {
            const targetEl = pageRefs.current[k];
            if (targetEl) targetEl.innerHTML = nextPages[k];
          }
          if (moveFocusOnOverflow) {
            focusPageElement(pageIndex + 1, true);
          }
        }, 15);
        return;
      }
    }

    const nextPages = [...editorPages];
    nextPages[pageIndex] = currentHtml;
    setEditorPages(nextPages);
    persistActiveDocChanges(joinPagesPreservingOnlyManualBreaks(nextPages));
  };

  // Automatically check physical DOM height of mounted A4 sheets on desktop and overflow any clipped bottom lines to the next page
  useEffect(() => {
    if (typeof window === 'undefined' || window.innerWidth < 768 || !activeDoc) return;
    const timer = setTimeout(() => {
      for (let i = 0; i < editorPages.length; i++) {
        const el = pageRefs.current[i];
        if (el && el.clientHeight > 200 && el.scrollHeight > el.clientHeight + 3) {
          handlePageInput(i, false);
          break;
        }
      }
    }, 45);
    return () => clearTimeout(timer);
  }, [activeDoc?.id, editorPages]);

  // Reflow all non-manual pages seamlessly across A4 page boundaries
  const handleReflowA4Pages = () => {
    if (!activeDoc) return;
    const reflowed = paginateDocHtmlPages(joinDocHtmlPages(editorPages, false));
    manualBreakAfterRef.current = new Set();
    setEditorPages(reflowed);
    setFocusedPageIdx(0);
    setTimeout(() => {
      reflowed.forEach((pHtml, idx) => {
        const el = pageRefs.current[idx];
        if (el) el.innerHTML = pHtml;
      });
    }, 0);
    persistActiveDocChanges(joinDocHtmlPages(reflowed, false));
    showToast(
      `Reflowed document cleanly across ${reflowed.length} A4 page${reflowed.length > 1 ? 's' : ''}`,
      'success'
    );
  };

  // Insert a new A4 page / Manual Page Break right after the currently focused page
  const handleInsertPageBreak = () => {
    if (!activeDoc) return;
    const editState = canUserEditProjectDoc(
      effectiveDocPermission,
      projectFrozen,
      Boolean(activeDoc.locked),
      canLockUnlockDoc
    );
    if (!editState.canEdit) {
      showToast(editState.reason || 'Document is read-only', 'warn');
      return;
    }
    const targetIdx = Math.min(focusedPageIdx, editorPages.length - 1);
    const nextPages = [...editorPages];
    nextPages.splice(targetIdx + 1, 0, '<p>Continue writing on this A4 page...</p>');
    const shifted = new Set<number>();
    manualBreakAfterRef.current.forEach((bIdx) => {
      shifted.add(bIdx > targetIdx ? bIdx + 1 : bIdx);
    });
    shifted.add(targetIdx);
    manualBreakAfterRef.current = shifted;
    setEditorPages(nextPages);
    persistActiveDocChanges(joinPagesPreservingOnlyManualBreaks(nextPages));
    showToast(`Added A4 Page ${targetIdx + 2}`, 'success');
    focusPageElement(targetIdx + 1, true);
  };

  // Rich formatting commands inside the A4 Document Editor
  const applyEditorCommand = (cmd: string, value?: string) => {
    if (!activeDoc) return;
    const editState = canUserEditProjectDoc(
      effectiveDocPermission,
      projectFrozen,
      Boolean(activeDoc.locked),
      canLockUnlockDoc
    );
    if (!editState.canEdit) {
      showToast(editState.reason || 'Document is read-only', 'warn');
      return;
    }
    const targetIdx = Math.min(focusedPageIdx, editorPages.length - 1);
    const activePageEl = pageRefs.current[targetIdx] || pageRefs.current[0];
    if (!activePageEl) return;
    activePageEl.focus();

    if (cmd === 'insertChecklist') {
      document.execCommand(
        'insertHTML',
        false,
        '<ul><li>[ ] Action item / production verification task</li></ul>'
      );
    } else if (cmd === 'insertTable') {
      document.execCommand(
        'insertHTML',
        false,
        `<table><thead><tr><th>Scene / Element</th><th>Department Notes</th><th>Status</th></tr></thead><tbody><tr><td>SC 01</td><td>Camera &amp; Lighting setup</td><td>Ready</td></tr><tr><td>SC 02</td><td>Props &amp; Wardrobe continuity</td><td>In Review</td></tr></tbody></table><p><br/></p>`
      );
    } else if (cmd === 'insertCallout') {
      document.execCommand(
        'insertHTML',
        false,
        '<blockquote><strong>Production Note:</strong> Key creative or logistical direction for department heads.</blockquote><p><br/></p>'
      );
    } else {
      document.execCommand(cmd, false, value);
    }

    handlePageInput(targetIdx);
  };

  // ==========================================================================
  // VIEW A: DEDICATED MULTI-PAGE A4 RICH DOCUMENT EDITOR (WORD / DOCX STYLE)
  // ==========================================================================
  if (activeDoc) {
    const editPermission = canUserEditProjectDoc(
      effectiveDocPermission,
      projectFrozen,
      Boolean(activeDoc.locked),
      canLockUnlockDoc
    );
    const colorSpec = getDocColorSpec(editorColor);
    const liveMetrics = computeDocMetrics(editorHtml);
    const totalA4Pages = Math.max(1, editorPages.length);

    return (
      <div className="fs-anim-view flex flex-col h-full overflow-hidden bg-[var(--bg)]">
        {/* ═══════════════════════════════════════════════════════════════════════
            GOOGLE DOCS MOBILE VIEW TOP BAR & SINGLE-ROW FORMAT STRIP (< 768px ONLY)
            ═══════════════════════════════════════════════════════════════════════ */}
        <header
          data-testid="doc-mobile-topbar"
          className="md:hidden h-12 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-2.5 gap-1.5 shrink-0 z-20"
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                if (editPermission.canEdit) {
                  persistActiveDocChanges(editorHtml);
                }
                setActiveDocId(null);
              }}
              aria-label="Back to Project Docs"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="min-w-0 flex-1">
              <input
                type="text"
                aria-label="Mobile Document Title"
                disabled={!editPermission.canEdit}
                value={editorTitle}
                onChange={(e) => {
                  setEditorTitle(e.target.value);
                  persistActiveDocChanges(editorHtml, { title: e.target.value });
                }}
                placeholder="Document Title..."
                className="w-full font-display font-extrabold text-sm text-[var(--txt)] bg-transparent border-0 outline-none truncate p-0"
              />
              <div className="text-[10px] font-medium text-[var(--txt-3)] truncate leading-tight">
                {computeMobileEditorStatsSummary({
                  kind: 'doc',
                  pageCount: totalA4Pages,
                  wordCount: liveMetrics.wordCount,
                  versionLabel: `v${activeDoc.versionNumber || 1}`,
                  isSaved: true,
                  locked: Boolean(activeDoc.locked),
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* Compact Page Jump Select */}
            <div className="flex items-center bg-[#DEEBFF] text-[#0052CC] rounded-md px-2 py-1 text-[11px] font-extrabold tabular-nums">
              <select
                aria-label="Mobile Jump to A4 Page"
                value={focusedPageIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setFocusedPageIdx(idx);
                  sheetRefs.current[idx]?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                }}
                className="bg-transparent font-extrabold text-[#0052CC] focus:outline-none cursor-pointer"
              >
                {editorPages.map((_, idx) => (
                  <option key={idx} value={idx}>
                    Pg {idx + 1}/{totalA4Pages}
                  </option>
                ))}
              </select>
            </div>

            {editPermission.canEdit && (
              <button
                type="button"
                aria-label="Save New Document Version"
                onClick={() => persistActiveDocChanges(editorHtml, undefined, true)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0052CC] hover:bg-[#DEEBFF] cursor-pointer"
              >
                <Save className="w-4 h-4" />
              </button>
            )}

            {editPermission.canToggleLock && (
              <button
                type="button"
                aria-label={activeDoc.locked ? 'Unlock Document' : 'Lock Document'}
                onClick={() => handleToggleLockDoc(activeDoc)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                  activeDoc.locked ? 'text-[#BF2600] bg-[#FFEBE6]' : 'text-[var(--txt-2)]'
                }`}
              >
                {activeDoc.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              data-testid="doc-mobile-more-btn"
              aria-label="More document options and export"
              onClick={() => setMobileDocMoreOpen(true)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* GOOGLE DOCS MOBILE SINGLE-ROW HORIZONTAL FORMATTING BAR (< 768px ONLY) */}
        <div
          data-testid="doc-mobile-format-bar"
          className="md:hidden h-10 bg-[var(--bg-card)] border-b border-[var(--border)] flex items-center px-2 gap-1 overflow-x-auto shrink-0 z-10"
        >
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('formatBlock', 'H1')}
            aria-label="Mobile Heading 1"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('formatBlock', 'H2')}
            aria-label="Mobile Heading 2"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('formatBlock', 'H3')}
            aria-label="Mobile Heading 3"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Heading3 className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-[var(--border)] mx-0.5 shrink-0" />
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('bold')}
            aria-label="Mobile Bold"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('italic')}
            aria-label="Mobile Italic"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('underline')}
            aria-label="Mobile Underline"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Underline className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-[var(--border)] mx-0.5 shrink-0" />
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('insertUnorderedList')}
            aria-label="Mobile Bullet List"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('insertOrderedList')}
            aria-label="Mobile Numbered List"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('insertChecklist')}
            aria-label="Mobile Checklist"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <CheckSquare className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('insertCallout')}
            aria-label="Mobile Callout"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyEditorCommand('insertTable')}
            aria-label="Mobile Table"
            className="p-1.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Table className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleInsertPageBreak}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#DEEBFF] text-[#0052CC] text-[11px] font-bold whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer ml-1"
          >
            <Plus className="w-3 h-3" />
            <span>Page</span>
          </button>
        </div>

        {/* Desktop Top Editor Header (Untouched on >= 768px) */}
        <header className="hidden md:flex min-h-14 py-2.5 bg-[var(--bg-mid)] border-b border-[var(--border)] flex-wrap items-center justify-between px-4 sm:px-6 gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onToggleMainNav}
              title={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
              aria-label={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                mainNavOpen
                  ? 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC]'
                  : 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
              }`}
            >
              {mainNavOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (editPermission.canEdit) {
                  persistActiveDocChanges(editorHtml);
                }
                setActiveDocId(null);
              }}
              aria-label="Back to Project Docs"
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC] cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Docs Library</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border shrink-0"
                  style={{
                    backgroundColor: colorSpec.bgHex,
                    color: colorSpec.textHex,
                    borderColor: colorSpec.borderHex,
                  }}
                >
                  {editorCategory}
                </span>
                <span className="text-xs font-extrabold text-[#0052CC] bg-[#DEEBFF] px-2 py-0.5 rounded-md">
                  v{activeDoc.versionNumber || 1}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt-2)]">
                  {totalA4Pages} A4 Page{totalA4Pages > 1 ? 's' : ''}
                </span>
                {activeDoc.locked && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD]">
                    <Lock className="w-3 h-3" />
                    Locked
                  </span>
                )}
              </div>
              <div className="text-xs text-[var(--txt-3)] truncate mt-0.5">
                {project.name} &middot; Last edited by {activeDoc.lastEditedBy || currentActorLabel}
              </div>
            </div>
          </div>

          {/* Right Actions: Lock Toggle, Save Revision, Export & Print */}
          <div className="flex flex-wrap items-center gap-2">
            {editPermission.canToggleLock && (
              <button
                type="button"
                onClick={() => handleToggleLockDoc(activeDoc)}
                className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                  activeDoc.locked
                    ? 'bg-[#FFEBE6] text-[#BF2600] border-[#FFBDAD] hover:bg-[#FFBDAD]/60'
                    : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#0052CC]'
                }`}
              >
                {activeDoc.locked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Unlock Doc</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Lock Doc</span>
                  </>
                )}
              </button>
            )}

            {editPermission.canEdit && (
              <button
                type="button"
                onClick={() => persistActiveDocChanges(editorHtml, undefined, true)}
                className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white cursor-pointer shadow-2xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save New Version (v{(activeDoc.versionNumber || 1) + 1})</span>
              </button>
            )}

            {canExportDoc && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    handleExportDoc(
                      {
                        ...activeDoc,
                        title: editorTitle,
                        subtitle: editorSubtitle,
                        docCategory: editorCategory,
                        colorLabel: editorColor,
                        status: editorStatus,
                        contentHtml: editorHtml,
                      },
                      'print_html'
                    )
                  }
                  className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt)] hover:border-[#0052CC] cursor-pointer"
                  title="Print or Save as A4 PDF"
                >
                  <Printer className="w-3.5 h-3.5 text-[#0052CC]" />
                  <span>Print / PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleExportDoc(
                      {
                        ...activeDoc,
                        title: editorTitle,
                        subtitle: editorSubtitle,
                        docCategory: editorCategory,
                        colorLabel: editorColor,
                        status: editorStatus,
                        contentHtml: editorHtml,
                      },
                      'doc'
                    )
                  }
                  className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt)] hover:border-[#0052CC] cursor-pointer"
                  title="Export Microsoft Word (.doc)"
                >
                  <Download className="w-3.5 h-3.5 text-[#0052CC]" />
                  <span>Word (.doc)</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleExportDoc(
                      {
                        ...activeDoc,
                        title: editorTitle,
                        subtitle: editorSubtitle,
                        docCategory: editorCategory,
                        colorLabel: editorColor,
                        status: editorStatus,
                        contentHtml: editorHtml,
                      },
                      'txt'
                    )
                  }
                  className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] cursor-pointer"
                  title="Export Plain Text (.txt)"
                >
                  <span>.TXT</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleExportDoc(
                      {
                        ...activeDoc,
                        title: editorTitle,
                        subtitle: editorSubtitle,
                        docCategory: editorCategory,
                        colorLabel: editorColor,
                        status: editorStatus,
                        contentHtml: editorHtml,
                      },
                      'md'
                    )
                  }
                  className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] cursor-pointer"
                  title="Export Markdown (.md)"
                >
                  <span>.MD</span>
                </button>
              </>
            )}
          </div>
        </header>

        {/* Read-Only / Lock Banner if editing is disabled */}
        {!editPermission.canEdit && (
          <div className="bg-[#FFF0B3] border-b border-[#FFE380] px-6 py-2 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold text-[#974F0C]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{editPermission.reason}</span>
            </div>
            {editPermission.canToggleLock && activeDoc.locked && (
              <button
                type="button"
                onClick={() => handleToggleLockDoc(activeDoc)}
                className="text-xs font-extrabold px-3 py-1 rounded-md bg-[#974F0C] text-white hover:opacity-90 cursor-pointer"
              >
                Unlock Now
              </button>
            )}
          </div>
        )}

        {/* Desktop Formatting & Metadata Toolbar (Single Non-Wrapping Horizontal Row on >= 768px) */}
        <div
          data-testid="doc-desktop-toolbar"
          className="hidden md:flex bg-[var(--bg-card)] border-b border-[var(--border)] px-3 py-1.5 items-center gap-1 overflow-x-auto whitespace-nowrap shrink-0"
        >
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('formatBlock', 'H1')}
            title="Heading 1"
            aria-label="Heading 1"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('formatBlock', 'H2')}
            title="Heading 2"
            aria-label="Heading 2"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('formatBlock', 'H3')}
            title="Heading 3"
            aria-label="Heading 3"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Heading3 className="w-4 h-4" />
          </button>

          <span className="w-px h-4 bg-[var(--border)] mx-0.5 shrink-0" />

          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('bold')}
            title="Bold"
            aria-label="Bold"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('italic')}
            title="Italic"
            aria-label="Italic"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('underline')}
            title="Underline"
            aria-label="Underline"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Underline className="w-4 h-4" />
          </button>

          <span className="w-px h-4 bg-[var(--border)] mx-0.5 shrink-0" />

          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('insertUnorderedList')}
            title="Bullet List"
            aria-label="Bullet List"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('insertOrderedList')}
            title="Numbered List"
            aria-label="Numbered List"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('insertChecklist')}
            title="Insert Action Checklist"
            aria-label="Insert Action Checklist"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <CheckSquare className="w-4 h-4" />
          </button>

          <span className="w-px h-4 bg-[var(--border)] mx-0.5 shrink-0" />

          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('insertCallout')}
            title="Insert Callout Box"
            aria-label="Insert Callout Box"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('insertTable')}
            title="Insert Production Table"
            aria-label="Insert Production Table"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Table className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={() => applyEditorCommand('insertHorizontalRule')}
            title="Insert Horizontal Divider"
            aria-label="Insert Horizontal Divider"
            className="p-1 rounded hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Minus className="w-4 h-4" />
          </button>

          <span className="w-px h-4 bg-[var(--border)] mx-0.5 shrink-0" />

          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={handleInsertPageBreak}
            title="Insert New A4 Page Break"
            aria-label="Insert New A4 Page Break"
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#DEEBFF] text-[#0052CC] hover:bg-[#B3D4FF] text-[11px] font-bold disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Page Break</span>
          </button>
          <button
            type="button"
            disabled={!editPermission.canEdit}
            onClick={handleReflowA4Pages}
            title="Auto-Reflow Text Across A4 Pages"
            aria-label="Auto-Reflow A4 Pages"
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--bg)] border border-[var(--border)] text-[var(--txt-2)] hover:text-[#0052CC] hover:border-[#0052CC]/40 text-[11px] font-bold disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Reflow Pages</span>
          </button>

          <span className="w-px h-4 bg-[var(--border)] mx-1 shrink-0" />

          {/* Page Jump Pill */}
          <div className="flex items-center gap-1 bg-[var(--bg)] border border-[var(--border)] rounded-md px-2 py-1 text-[11px] font-bold text-[var(--txt-2)] shrink-0">
            <span>Page</span>
            <select
              aria-label="Jump to A4 Page"
              value={focusedPageIdx}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setFocusedPageIdx(idx);
                sheetRefs.current[idx]?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              className="bg-transparent font-extrabold text-[#0052CC] focus:outline-none cursor-pointer"
            >
              {editorPages.map((_, idx) => (
                <option key={idx} value={idx}>
                  {idx + 1} / {totalA4Pages}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Document Category Folder"
            disabled={!editPermission.canEdit}
            value={editorCategory}
            onChange={(e) => {
              const nextCat = e.target.value as DocCategoryTag;
              setEditorCategory(nextCat);
              persistActiveDocChanges(editorHtml, { docCategory: nextCat });
            }}
            className="text-[11px] font-bold bg-[var(--bg)] border border-[var(--border)] rounded-md px-2 py-1 text-[var(--txt)] focus:outline-none focus:border-[#0052CC] shrink-0"
          >
            {DOC_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                Folder: {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-[var(--bg)] border border-[var(--border)] rounded-md px-1.5 py-1 shrink-0">
            {DOC_COLOR_LABELS.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={!editPermission.canEdit}
                onClick={() => {
                  setEditorColor(c.id);
                  persistActiveDocChanges(editorHtml, { colorLabel: c.id });
                }}
                title={`Color Label: ${c.label}`}
                aria-label={`Color Label: ${c.label}`}
                className={`w-3.5 h-3.5 rounded-full transition-transform cursor-pointer ${
                  editorColor === c.id ? 'scale-125 ring-2 ring-offset-1 ring-[#0052CC]' : 'opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <select
            aria-label="Document Production Status"
            disabled={!editPermission.canEdit}
            value={editorStatus}
            onChange={(e) => {
              const nextStatus = e.target.value as JiraStatusCategory;
              setEditorStatus(nextStatus);
              persistActiveDocChanges(editorHtml, { status: nextStatus });
            }}
            className="text-[11px] font-bold bg-[var(--bg)] border border-[var(--border)] rounded-md px-2 py-1 text-[var(--txt)] focus:outline-none focus:border-[#0052CC] shrink-0"
          >
            <option value="todo">PRE-PRODUCTION</option>
            <option value="inprogress">PRODUCTION</option>
            <option value="done">POST-PRODUCTION</option>
          </select>

          <span className="w-px h-4 bg-[var(--border)] mx-0.5 shrink-0" />

          {/* Page Zoom Controls (− / Slider / + / %) matching Screenplay Editor */}
          <div className="flex items-center gap-1 shrink-0" data-testid="doc-zoom-controls">
            <button
              type="button"
              aria-label="Zoom out"
              title="Zoom out (−10%)"
              onClick={() => setDocZoom((z) => Math.max(50, z - 10))}
              className="w-6 h-6 rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--txt-2)] hover:border-[#0052CC] flex items-center justify-center text-sm font-bold cursor-pointer"
            >
              &minus;
            </button>
            <input
              type="range"
              aria-label="Zoom percentage"
              min={50}
              max={150}
              step={5}
              value={docZoom}
              onChange={(e) => setDocZoom(Number(e.target.value))}
              className="w-16 accent-[#0052CC] cursor-pointer"
            />
            <button
              type="button"
              aria-label="Zoom in"
              title="Zoom in (+10%)"
              onClick={() => setDocZoom((z) => Math.min(150, z + 10))}
              className="w-6 h-6 rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--txt-2)] hover:border-[#0052CC] flex items-center justify-center text-sm font-bold cursor-pointer"
            >
              +
            </button>
            <button
              type="button"
              title="Reset zoom to 100%"
              onClick={() => setDocZoom(100)}
              className="text-[11px] font-semibold text-[var(--txt-2)] hover:text-[#0052CC] w-9 text-right tabular-nums cursor-pointer"
            >
              {docZoom}%
            </button>
          </div>
        </div>

        {/* Main Scrollable Multi-Page A4 Workspace (Google Docs Edge-to-Edge Reflow on Mobile < 768px, Separate A4 Sheets on Desktop >= 768px) */}
        <div
          data-testid="doc-mobile-canvas"
          className="flex-1 overflow-y-auto overflow-x-hidden md:overflow-x-auto p-0 md:p-8 flex justify-center items-start bg-white md:bg-[var(--bg)]"
        >
          <div
            className="w-full md:w-auto flex flex-col items-center gap-0 md:gap-8 transition-transform origin-top"
            style={{ transform: `scale(${docZoom / 100})` }}
          >
            {editorPages.map((pageHtml, pageIdx) => {
            const pageNumber = pageIdx + 1;
            const isFirstPage = pageIdx === 0;
            const isFocusedPage = focusedPageIdx === pageIdx;

            return (
              <div
                key={`a4-sheet-${pageIdx}`}
                ref={(el) => {
                  sheetRefs.current[pageIdx] = el;
                }}
                data-testid={`doc-a4-page-${pageNumber}`}
                className="group/sheet w-full md:w-[794px] max-w-[794px] min-h-[520px] h-auto md:h-[1123px] shrink-0 bg-white text-[#091E42] rounded-none md:rounded-xl border-b border-dashed md:border-solid border-x-0 md:border-x border-t-0 md:border-t border-[#DFE1E6] px-4 sm:px-8 md:px-12 py-5 md:pt-8 md:pb-6 flex flex-col justify-between relative transition-shadow"
                style={{
                  boxShadow: isFocusedPage
                    ? `0 16px 36px -8px rgba(9, 30, 66, 0.22), 0 0 0 3px ${colorSpec.borderHex}`
                    : `0 10px 28px -8px rgba(9, 30, 66, 0.14), 0 0 0 1px #DFE1E6`,
                }}
              >
                {/* Page 1: Editable Document Title & Subtitle | Page 2+: No Running Header */}
                {isFirstPage && (
                  <div className="border-b-2 border-[#0052CC] pb-3 mb-3.5 shrink-0">
                    <input
                      type="text"
                      aria-label="Document Title"
                      disabled={!editPermission.canEdit}
                      value={editorTitle}
                      onChange={(e) => {
                        setEditorTitle(e.target.value);
                        persistActiveDocChanges(editorHtml, { title: e.target.value });
                      }}
                      placeholder="Document Title..."
                      className="w-full font-display text-2xl sm:text-3xl font-extrabold text-[#091E42] bg-transparent border-0 focus:outline-none focus:ring-0"
                    />

                    <input
                      type="text"
                      aria-label="Document Subtitle"
                      disabled={!editPermission.canEdit}
                      value={editorSubtitle}
                      onChange={(e) => {
                        setEditorSubtitle(e.target.value);
                        persistActiveDocChanges(editorHtml, { subtitle: e.target.value });
                      }}
                      placeholder="Short summary or department scope..."
                      className="w-full text-xs sm:text-sm font-medium text-[#5E6C84] bg-transparent border-0 mt-1 focus:outline-none focus:ring-0"
                    />
                  </div>
                )}

                {/* Fixed-Height Page Body (Automatically overflows excess lines to Page N+1) */}
                <div
                  ref={(el) => {
                    pageRefs.current[pageIdx] = el;
                    if (el && document.activeElement !== el && el.innerHTML !== pageHtml) {
                      el.innerHTML = pageHtml;
                    }
                  }}
                  contentEditable={editPermission.canEdit}
                  suppressContentEditableWarning
                  aria-label={`Document A4 Page ${pageNumber} Content`}
                  onFocus={() => setFocusedPageIdx(pageIdx)}
                  onInput={() => handlePageInput(pageIdx)}
                  onKeyDown={(e) => {
                    // If user presses Backspace on an empty trailing page, merge/return to previous page
                    if (
                      e.key === 'Backspace' &&
                      pageIdx > 0 &&
                      stripDocHtmlToText(pageRefs.current[pageIdx]?.innerHTML || '').length === 0
                    ) {
                      e.preventDefault();
                      const nextPages = editorPages.filter((_, idx) => idx !== pageIdx);
                      const shifted = new Set<number>();
                      manualBreakAfterRef.current.forEach((bIdx) => {
                        if (bIdx < pageIdx - 1) shifted.add(bIdx);
                        else if (bIdx >= pageIdx) shifted.add(bIdx - 1);
                      });
                      manualBreakAfterRef.current = shifted;
                      setEditorPages(nextPages.length > 0 ? nextPages : ['<p><br/></p>']);
                      persistActiveDocChanges(joinPagesPreservingOnlyManualBreaks(nextPages));
                      focusPageElement(pageIdx - 1, true);
                    }
                  }}
                  className={`flex-1 overflow-visible md:overflow-hidden outline-none prose max-w-none text-[#172B4D] leading-relaxed md:leading-[1.55] text-[15px] md:text-[14px] ${
                    isFirstPage ? '[&_h1:first-child]:hidden' : ''
                  } [&_h1]:text-xl md:[&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:text-[#091E42] [&_h1]:mt-3 [&_h1]:mb-2.5 [&_h2]:text-base md:[&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-[#0052CC] [&_h2]:border-b [&_h2]:border-[#DFE1E6] [&_h2]:pb-1 [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-sm md:[&_h3]:text-base [&_h3]:font-bold [&_h3]:text-[#172B4D] [&_h3]:mt-3 [&_h3]:mb-1.5 [&_p]:mb-2.5 md:[&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 md:[&_ul]:pl-6 [&_ul]:mb-2.5 [&_ol]:list-decimal [&_ol]:pl-5 md:[&_ol]:pl-6 [&_ol]:mb-2.5 [&_li]:mb-1 md:[&_li]:mb-0.5 [&_blockquote]:bg-[#DEEBFF]/60 [&_blockquote]:border-l-4 [&_blockquote]:border-[#0052CC] [&_blockquote]:px-3 md:[&_blockquote]:px-4 [&_blockquote]:py-2 [&_blockquote]:my-2.5 [&_blockquote]:italic [&_blockquote]:text-[#0747A6] [&_table]:w-full [&_table]:border-collapse [&_table]:my-3 [&_th]:border [&_th]:border-[#DFE1E6] [&_th]:bg-[#F4F5F7] [&_th]:p-2 [&_th]:text-left [&_th]:text-xs [&_th]:font-bold [&_td]:border [&_td]:border-[#DFE1E6] [&_td]:p-2 [&_td]:text-xs`}
                />

                {/* Bottom-Right Page Number Only (No Footer Bar) */}
                <div
                  data-testid={`doc-page-number-${pageNumber}`}
                  className="pt-1 mt-1 flex items-center justify-end gap-3 text-xs font-mono text-[#6B778C] select-none shrink-0"
                >
                  {pageIdx > 0 && editPermission.canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextPages = editorPages.filter((_, idx) => idx !== pageIdx);
                        const shifted = new Set<number>();
                        manualBreakAfterRef.current.forEach((bIdx) => {
                          if (bIdx < pageIdx - 1) shifted.add(bIdx);
                          else if (bIdx >= pageIdx) shifted.add(bIdx - 1);
                        });
                        manualBreakAfterRef.current = shifted;
                        setEditorPages(nextPages);
                        persistActiveDocChanges(joinPagesPreservingOnlyManualBreaks(nextPages));
                        focusPageElement(pageIdx - 1, true);
                      }}
                      className="text-[10px] font-sans font-bold text-[#DE350B] opacity-0 group-hover/sheet:opacity-100 focus:opacity-100 hover:underline cursor-pointer transition-opacity"
                    >
                      Remove Page {pageNumber}
                    </button>
                  )}
                  <span className="tabular-nums">{pageNumber}.</span>
                </div>
              </div>
            );
          })}
          </div>
        </div>

        {/* Live Metrics & Status Footer (Desktop >= 768px) */}
        <footer className="hidden md:flex h-10 bg-[var(--bg-mid)] border-t border-[var(--border)] px-6 items-center justify-between text-xs text-[var(--txt-3)] shrink-0">
          <div className="flex items-center gap-4 tabular-nums font-medium">
            <span>
              <strong className="text-[var(--txt)]">{liveMetrics.wordCount}</strong> words
            </span>
            <span>
              <strong className="text-[var(--txt)]">{liveMetrics.charCount}</strong> characters
            </span>
            <span>
              <strong className="text-[var(--txt)]">{liveMetrics.pageCount}</strong> A4 page
              {liveMetrics.pageCount > 1 ? 's' : ''}
            </span>
            <span>{liveMetrics.readingTimeLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#006644]" />
            <span>Auto-saved to Project Workspace</span>
          </div>
        </footer>

        {/* GOOGLE DOCS MOBILE DOCUMENT OPTIONS & EXPORT BOTTOM SHEET (< 768px ONLY) */}
        <MobileBottomDrawer
          open={mobileDocMoreOpen}
          onClose={() => setMobileDocMoreOpen(false)}
          testId="doc-mobile-more-sheet"
          ariaLabel="Document Details & Export"
          usePortal={false}
        >
              <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[var(--txt)]">
                    Document Details &amp; Export
                  </h3>
                  <p className="text-[11px] text-[var(--txt-3)]">
                    {liveMetrics.wordCount} words &middot; {totalA4Pages} A4 page{totalA4Pages > 1 ? 's' : ''} &middot; {liveMetrics.readingTimeLabel}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close mobile document options"
                  onClick={() => setMobileDocMoreOpen(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-4 overflow-y-auto">
                {/* Category & Status */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                      Category Folder
                    </label>
                    <select
                      disabled={!editPermission.canEdit}
                      value={editorCategory}
                      onChange={(e) => {
                        const nextCat = e.target.value as DocCategoryTag;
                        setEditorCategory(nextCat);
                        persistActiveDocChanges(editorHtml, { docCategory: nextCat });
                      }}
                      className="w-full text-xs font-bold bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-[var(--txt)]"
                    >
                      {DOC_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                      Production Phase
                    </label>
                    <select
                      disabled={!editPermission.canEdit}
                      value={editorStatus}
                      onChange={(e) => {
                        const nextStatus = e.target.value as JiraStatusCategory;
                        setEditorStatus(nextStatus);
                        persistActiveDocChanges(editorHtml, { status: nextStatus });
                      }}
                      className="w-full text-xs font-bold bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-[var(--txt)]"
                    >
                      <option value="todo">PRE-PRODUCTION</option>
                      <option value="inprogress">PRODUCTION</option>
                      <option value="done">POST-PRODUCTION</option>
                    </select>
                  </div>
                </div>

                {/* Color Label */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1.5">
                    Document Color Accent
                  </label>
                  <div className="flex items-center gap-2.5">
                    {DOC_COLOR_LABELS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        disabled={!editPermission.canEdit}
                        onClick={() => {
                          setEditorColor(c.id);
                          persistActiveDocChanges(editorHtml, { colorLabel: c.id });
                        }}
                        className={`w-6 h-6 rounded-full transition-transform ${
                          editorColor === c.id ? 'scale-110 ring-2 ring-offset-1 ring-[#0052CC]' : 'opacity-75'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Export Actions */}
                {canExportDoc && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1.5">
                      Export &amp; Print Document
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileDocMoreOpen(false);
                          handleExportDoc(
                            {
                              ...activeDoc,
                              title: editorTitle,
                              subtitle: editorSubtitle,
                              docCategory: editorCategory,
                              colorLabel: editorColor,
                              status: editorStatus,
                              contentHtml: editorHtml,
                            },
                            'print_html'
                          );
                        }}
                        className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#0052CC] text-white text-xs font-bold"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Print / A4 PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileDocMoreOpen(false);
                          handleExportDoc(
                            {
                              ...activeDoc,
                              title: editorTitle,
                              subtitle: editorSubtitle,
                              docCategory: editorCategory,
                              colorLabel: editorColor,
                              status: editorStatus,
                              contentHtml: editorHtml,
                            },
                            'doc'
                          );
                        }}
                        className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)]"
                      >
                        <Download className="w-4 h-4 text-[#0052CC]" />
                        <span>Word (.doc)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileDocMoreOpen(false);
                          handleExportDoc(
                            {
                              ...activeDoc,
                              title: editorTitle,
                              subtitle: editorSubtitle,
                              docCategory: editorCategory,
                              colorLabel: editorColor,
                              status: editorStatus,
                              contentHtml: editorHtml,
                            },
                            'txt'
                          );
                        }}
                        className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt-2)]"
                      >
                        <span>Plain Text (.TXT)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileDocMoreOpen(false);
                          handleExportDoc(
                            {
                              ...activeDoc,
                              title: editorTitle,
                              subtitle: editorSubtitle,
                              docCategory: editorCategory,
                              colorLabel: editorColor,
                              status: editorStatus,
                              contentHtml: editorHtml,
                            },
                            'md'
                          );
                        }}
                        className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt-2)]"
                      >
                        <span>Markdown (.MD)</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
        </MobileBottomDrawer>
      </div>
    );
  }

  // ==========================================================================
  // VIEW B: PROJECT DOCS LIBRARY (TEMPLATES, FOLDERS, COLOR TAGS, IMPORT/EXPORT)
  // ==========================================================================
  const docsLibMobileMeta = computeMobileWorkspaceHeaderMeta({
    view: 'docs-library',
    projectName: project.name,
    visibleCount: projectDocs.length,
    totalCount: allProjectDocs.length,
    categoryFilter,
    colorFilter,
    searchQuery,
  });

  return (
    <div className="fs-anim-view flex flex-col h-full overflow-hidden">
      {/* Hidden File Input for Importing (.txt, .md, .html, .doc, .json) */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.html,.htm,.doc,.json"
        onChange={handleFileUploadChange}
        className="hidden"
      />

      {/* ── MOBILE SINGLE-ROW HEADER (< 768px ONLY) ── */}
      <header
        data-testid="docs-lib-mobile-topbar"
        className="md:hidden h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-3 gap-2 shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Project Overview"
            className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--txt-2)] hover:border-[#0052CC] shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-sm font-extrabold text-[var(--txt)] truncate">
              {docsLibMobileMeta.title}
            </h2>
            <div className="text-[11px] font-medium text-[var(--txt-3)] truncate tabular-nums">
              {docsLibMobileMeta.subtitle}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label="Toggle document search"
            onClick={() => setMobileDocsLibSearchOpen((v) => !v)}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              mobileDocsLibSearchOpen || searchQuery
                ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {canCreateOrImport && (
            <button
              type="button"
              onClick={() => openTemplateModal('synopsis')}
              className="h-8 px-2.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          )}

          <button
            type="button"
            data-testid="docs-lib-mobile-more-btn"
            aria-label="More docs library options"
            onClick={() => setMobileDocsLibMoreOpen(true)}
            className={`relative w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              docsLibMobileMeta.hasActiveFilter
                ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
            }`}
          >
            <MoreVertical className="w-4 h-4" />
            {docsLibMobileMeta.hasActiveFilter && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#0052CC] ring-2 ring-[var(--bg-mid)]" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Collapsible Search Strip (< 768px ONLY) */}
      {(mobileDocsLibSearchOpen || Boolean(searchQuery)) && (
        <div className="md:hidden bg-[var(--bg-mid)] border-b border-[var(--border)] px-3 py-2 flex items-center gap-2 shrink-0">
          <div className="flex-1 flex items-center gap-1.5 bg-[var(--bg)] border border-[var(--border)] focus-within:border-[#0052CC] rounded-lg px-2.5 py-1.5">
            <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
            <input
              type="text"
              aria-label="Mobile search project documents"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, category, or content..."
              className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[var(--txt-3)] hover:text-[var(--txt)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Compact Single-Row Quick-Template Strip (< 768px ONLY) */}
      {canCreateOrImport && (
        <div
          data-testid="docs-lib-mobile-templates"
          className="md:hidden h-10 bg-[var(--bg-card)] border-b border-[var(--border)] px-3 flex items-center gap-1.5 overflow-x-auto shrink-0"
        >
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0052CC] shrink-0 mr-1">
            <Sparkles className="w-3 h-3" />
            <span>Templates:</span>
          </span>
          {DOC_TEMPLATES.map((tpl) => {
            const cSpec = getDocColorSpec(tpl.defaultColor);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => openTemplateModal(tpl.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: cSpec.bgHex,
                  color: cSpec.textHex,
                  borderColor: cSpec.borderHex,
                }}
              >
                <Plus className="w-3 h-3" />
                <span>{tpl.shortLabel}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ── DESKTOP TOP HEADER (Untouched on >= 768px) ── */}
      <header className="hidden md:flex min-h-14 py-2.5 bg-[var(--bg-mid)] border-b border-[var(--border)] flex-wrap items-center justify-between px-6 gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMainNav}
            title={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
            aria-label={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              mainNavOpen
                ? 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC]'
                : 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
            }`}
          >
            {mainNavOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Project Overview"
            className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--txt-2)] hover:border-[#0052CC] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-extrabold text-[var(--txt)]">
                {project.name} — Production Docs
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DEEBFF] text-[#0052CC]">
                {allProjectDocs.length} Doc{allProjectDocs.length === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-xs text-[var(--txt-3)]">
              Treatments, synopses, character bibles, research dossiers, and legal releases
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role Permission Badge */}
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-md border"
            style={{
              backgroundColor: permSpec.bg,
              color: permSpec.text,
              borderColor: permSpec.border,
            }}
          >
            {!canCreateOrImport && <Lock className="w-3 h-3" />}
            {projectFrozen ? 'Project Frozen (Read-Only)' : permSpec.label}
          </span>

          {canImportDoc && (
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="flex items-center gap-1.5 bg-[var(--bg-card)] hover:border-[#0052CC] text-[var(--txt)] border border-[var(--border)] font-bold text-xs px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#0052CC]" />
              <span>Import Doc</span>
            </button>
          )}

          {canCreateOrImport && (
            <button
              type="button"
              onClick={() => openTemplateModal('synopsis')}
              className="fs-plus-pop flex items-center gap-1.5 bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors cursor-pointer shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>New Document</span>
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-5">
        {/* Desktop Quick Template Strip (Untouched on >= 768px) */}
        {canCreateOrImport && (
          <div className="hidden md:block bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0052CC]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--txt)]">
                  Quick-Start Film Production Templates
                </span>
              </div>
              <span className="text-[11px] text-[var(--txt-3)]">
                Click any template to pre-load structure in A4 Editor
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {DOC_TEMPLATES.map((tpl) => {
                const cSpec = getDocColorSpec(tpl.defaultColor);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => openTemplateModal(tpl.id)}
                    className="fs-card-hover flex flex-col items-start text-left p-3 rounded-xl border border-[var(--border)] hover:border-[#0052CC] bg-[var(--bg)] transition-all cursor-pointer group"
                  >
                    <span
                      className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded mb-2"
                      style={{
                        backgroundColor: cSpec.bgHex,
                        color: cSpec.textHex,
                      }}
                    >
                      {tpl.defaultCategory}
                    </span>
                    <span className="text-xs font-bold text-[var(--txt)] group-hover:text-[#0052CC] line-clamp-1">
                      {tpl.shortLabel}
                    </span>
                    <span className="text-[11px] text-[var(--txt-3)] line-clamp-2 mt-1">
                      {tpl.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Desktop Folder / Category Tabs + Color Label Filters + Search & Sort (Untouched on >= 768px) */}
        <div className="hidden md:block bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 space-y-3">
          {/* Category Folders Row */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setCategoryFilter('All')}
              className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                categoryFilter === 'All'
                  ? 'bg-[#0052CC] text-white border-[#0052CC]'
                  : 'bg-[var(--bg)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#0052CC]'
              }`}
            >
              <Folder className="w-3.5 h-3.5" />
              <span>All Folders ({allProjectDocs.length})</span>
            </button>
            {DOC_CATEGORIES.map((cat) => {
              const count = allProjectDocs.filter((d) => d.docCategory === cat).length;
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0052CC] text-white border-[#0052CC]'
                      : 'bg-[var(--bg)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#0052CC]'
                  }`}
                >
                  <Folder className="w-3.5 h-3.5" />
                  <span>
                    {cat} ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search, Color Filter, Status Filter, Sort & Grid/List View */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-[var(--txt-3)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search project documents"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, category, or content..."
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                />
              </div>

              {/* Color Label Filter Pills */}
              <div className="flex items-center gap-1.5 bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2.5 py-1">
                <button
                  type="button"
                  onClick={() => setColorFilter('all')}
                  className={`text-[11px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                    colorFilter === 'all'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                  }`}
                >
                  All Colors
                </button>
                {DOC_COLOR_LABELS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColorFilter(colorFilter === c.id ? 'all' : c.id)}
                    title={`Filter by ${c.label}`}
                    aria-label={`Filter by ${c.label}`}
                    className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                      colorFilter === c.id ? 'scale-125 ring-2 ring-[#0052CC]' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>

              {(categoryFilter !== 'All' ||
                colorFilter !== 'all' ||
                searchQuery.trim().length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('All');
                    setColorFilter('all');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Sort documents"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as DocSortOrder)}
                className="text-xs font-bold bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
              >
                <option value="updated_desc">Modified (Newest)</option>
                <option value="updated_asc">Modified (Oldest)</option>
                <option value="name_asc">Title (A–Z)</option>
                <option value="name_desc">Title (Z–A)</option>
                <option value="category_asc">Category Folder</option>
              </select>

              <div className="flex items-center bg-[var(--bg)] border border-[var(--border)] rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid View"
                  className={`p-1.5 rounded-md cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List View"
                  className={`p-1.5 rounded-md cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[#0052CC] text-white'
                      : 'text-[var(--txt-3)] hover:text-[var(--txt)]'
                  }`}
                >
                  <ListIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Document Cards Grid / List */}
        {projectDocs.length === 0 ? (
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-12 text-center space-y-3">
            <FileText className="w-10 h-10 text-[#0052CC] mx-auto opacity-60" />
            <div className="font-display text-sm font-bold text-[var(--txt)]">
              No production documents match your filter
            </div>
            <p className="text-xs text-[var(--txt-3)] max-w-md mx-auto">
              Create a new document from one of the 7 film production templates or import an existing `.txt`, `.md`, or `.doc` file.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {(categoryFilter !== 'All' ||
                colorFilter !== 'all' ||
                searchQuery.trim().length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('All');
                    setColorFilter('all');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              )}
              {canCreateOrImport && (
                <button
                  type="button"
                  onClick={() => openTemplateModal('synopsis')}
                  className="bg-[#0052CC] text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  + New Document
                </button>
              )}
              {canImportDoc && (
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="bg-[var(--bg)] border border-[var(--border)] text-[var(--txt)] text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Import File
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                : 'flex flex-col gap-3'
            }
          >
            {projectDocs.map((doc) => {
              const cSpec = getDocColorSpec(doc.colorLabel);
              const sBadge = JIRA_PALETTE.status[doc.status];
              const metrics = computeDocMetrics(doc.contentHtml);
              const excerpt = stripDocHtmlToText(
                (doc.contentHtml || '').replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/i, '')
              ).slice(0, 140);

              return (
                <div
                  key={doc.id}
                  onClick={() => setActiveDocId(doc.id)}
                  className={`fs-card-hover group bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#0052CC] rounded-xl overflow-hidden transition-all cursor-pointer flex ${
                    viewMode === 'list' ? 'flex-row items-center p-4 gap-4' : 'flex-col'
                  }`}
                >
                  {/* Top Color Accent Bar in Grid Mode */}
                  {viewMode === 'grid' && (
                    <div
                      className="h-2 w-full"
                      style={{ backgroundColor: cSpec.hex }}
                    />
                  )}

                  <div className="p-4 flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      {/* Badges Row */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border"
                            style={{
                              backgroundColor: cSpec.bgHex,
                              color: cSpec.textHex,
                              borderColor: cSpec.borderHex,
                            }}
                          >
                            {doc.docCategory || 'Story & Pitch'}
                          </span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                            v{doc.versionNumber || 1}
                          </span>
                          {doc.locked && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFEBE6] text-[#BF2600]">
                              <Lock className="w-2.5 h-2.5" />
                              Locked
                            </span>
                          )}
                        </div>

                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded border shrink-0"
                          style={{
                            backgroundColor: sBadge.bg,
                            color: sBadge.text,
                            borderColor: sBadge.border,
                          }}
                        >
                          {sBadge.label}
                        </span>
                      </div>

                      {/* Title & Subtitle */}
                      <h3 className="font-display text-sm font-bold text-[var(--txt)] group-hover:text-[#0052CC] truncate">
                        {doc.title}
                      </h3>
                      <p className="text-xs text-[var(--txt-2)] line-clamp-1 mt-0.5">
                        {doc.subtitle}
                      </p>
                      {viewMode === 'grid' && excerpt && (
                        <p className="text-[11px] text-[var(--txt-3)] line-clamp-2 mt-2 bg-[var(--bg)] p-2 rounded-lg border border-[var(--border)]">
                          {excerpt}...
                        </p>
                      )}
                    </div>

                    {/* Footer Meta & Quick Actions */}
                    <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-[var(--border)]">
                      <div className="flex items-center gap-2 text-[11px] text-[var(--txt-3)] tabular-nums">
                        <Clock className="w-3 h-3 text-[#0052CC]" />
                        <span>
                          {metrics.wordCount} words &middot; {metrics.readingTimeLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Open in A4 Editor"
                          aria-label={`Open ${doc.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveDocId(doc.id);
                          }}
                          className="p-1.5 rounded-md hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {canLockUnlockDoc && (
                          <button
                            type="button"
                            title={doc.locked ? 'Unlock Document' : 'Lock Document'}
                            aria-label={doc.locked ? `Unlock ${doc.title}` : `Lock ${doc.title}`}
                            onClick={(e) => handleToggleLockDoc(doc, e)}
                            className="p-1.5 rounded-md hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                          >
                            {doc.locked ? (
                              <Lock className="w-3.5 h-3.5 text-[#BF2600]" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}

                        {canExportDoc && (
                          <button
                            type="button"
                            title="Print / Export A4 PDF"
                            aria-label={`Print ${doc.title}`}
                            onClick={(e) => handleExportDoc(doc, 'print_html', e)}
                            className="p-1.5 rounded-md hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {canDuplicateDoc && (
                          <button
                            type="button"
                            title="Duplicate Document"
                            aria-label={`Duplicate ${doc.title}`}
                            onClick={(e) => handleDuplicateDoc(doc, e)}
                            className="p-1.5 rounded-md hover:bg-[#DEEBFF] text-[var(--txt-2)] hover:text-[#0052CC] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {canDeleteDoc && (
                          <button
                            type="button"
                            title="Delete Document"
                            aria-label={`Delete ${doc.title}`}
                            onClick={(e) => handleDeleteDoc(doc, e)}
                            className="p-1.5 rounded-md hover:bg-[#FFEBE6] text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── SLIDE-UP DOCS LIBRARY FILTER, SORT & IMPORT SHEET (< 768px ONLY) ── */}
      <MobileBottomDrawer
        open={mobileDocsLibMoreOpen}
        onClose={() => setMobileDocsLibMoreOpen(false)}
        testId="docs-lib-mobile-more-sheet"
        ariaLabel="Docs Library Details & Filters"
        usePortal={false}
      >
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-extrabold text-[var(--txt)]">
                  Docs Library Details &amp; Filters
                </h3>
                <p className="text-[11px] text-[var(--txt-3)]">
                  {projectDocs.length} of {allProjectDocs.length} Docs &middot; {project.name}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close docs library options"
                onClick={() => setMobileDocsLibMoreOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto">
              {/* Category Folder & Sort Order */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                    Category Folder
                  </label>
                  <select
                    aria-label="Mobile filter by category folder"
                    value={categoryFilter}
                    onChange={(e) =>
                      setCategoryFilter(e.target.value as 'All' | DocCategoryTag)
                    }
                    className="w-full text-xs font-bold bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-[var(--txt)]"
                  >
                    <option value="All">All Folders ({allProjectDocs.length})</option>
                    {DOC_CATEGORIES.map((cat) => {
                      const count = allProjectDocs.filter(
                        (d) => d.docCategory === cat
                      ).length;
                      return (
                        <option key={cat} value={cat}>
                          {cat} ({count})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                    Sort Documents
                  </label>
                  <select
                    aria-label="Mobile sort documents"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as DocSortOrder)}
                    className="w-full text-xs font-bold bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-[var(--txt)]"
                  >
                    <option value="updated_desc">Modified (Newest)</option>
                    <option value="updated_asc">Modified (Oldest)</option>
                    <option value="name_asc">Title (A–Z)</option>
                    <option value="name_desc">Title (Z–A)</option>
                    <option value="category_asc">Category Folder</option>
                  </select>
                </div>
              </div>

              {/* Layout View Toggle */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1">
                  Library Layout View
                </label>
                <div className="grid grid-cols-2 gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[#0052CC] text-white'
                        : 'text-[var(--txt-2)]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Grid View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-[#0052CC] text-white'
                        : 'text-[var(--txt-2)]'
                    }`}
                  >
                    <ListIcon className="w-3.5 h-3.5" />
                    <span>List View</span>
                  </button>
                </div>
              </div>

              {/* Document Color Accent Filter */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                    Document Color Accent Filter
                  </label>
                  {(categoryFilter !== 'All' || colorFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('All');
                        setColorFilter('all');
                      }}
                      className="text-[11px] font-bold text-[#0052CC]"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setColorFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                      colorFilter === 'all'
                        ? 'bg-[#0052CC] text-white border-[#0052CC]'
                        : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] border-[var(--border)]'
                    }`}
                  >
                    All Colors
                  </button>
                  {DOC_COLOR_LABELS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={`Mobile filter by ${c.label}`}
                      onClick={() =>
                        setColorFilter(colorFilter === c.id ? 'all' : c.id)
                      }
                      className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                        colorFilter === c.id
                          ? 'scale-110 ring-2 ring-offset-1 ring-[#0052CC]'
                          : 'opacity-80'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              {/* One-Tap Create & Import Actions */}
              {(canCreateOrImport || canImportDoc) && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-1.5">
                    Create &amp; Import Actions
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {canCreateOrImport && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileDocsLibMoreOpen(false);
                          openTemplateModal('synopsis');
                        }}
                        className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#0052CC] text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>New Document</span>
                      </button>
                    )}
                    {canImportDoc && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileDocsLibMoreOpen(false);
                          setImportModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-[#0052CC]" />
                        <span>Import Doc</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
      </MobileBottomDrawer>

      {/* ==================================================================== */}
      {/* MODAL 1: NEW DOCUMENT FROM FILM PRODUCTION TEMPLATE                  */}
      {/* ==================================================================== */}
      {newDocModalOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/75 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setNewDocModalOpen(false)}
        >
          <div
            className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl w-full max-w-2xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="font-display text-base font-extrabold text-[var(--txt)]">
                  New Production Document — {project.name}
                </h3>
                <p className="text-xs text-[var(--txt-3)]">
                  Choose a film production template, category folder, and color label
                </p>
              </div>
              <button
                type="button"
                aria-label="Close New Document Modal"
                onClick={() => setNewDocModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewDoc} className="space-y-4">
              {/* Template Picker Grid */}
              <div>
                <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-2">
                  1. Select Film Production Template
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DOC_TEMPLATES.map((tpl) => {
                    const active = selectedTemplateId === tpl.id;
                    const cSpec = getDocColorSpec(tpl.defaultColor);
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplateInModal(tpl.id)}
                        className={`flex flex-col items-start text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'border-[#0052CC] bg-[#DEEBFF]/25 ring-2 ring-[#0052CC]/30'
                            : 'border-[var(--border)] bg-[var(--bg)] hover:border-[#0052CC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full mb-1">
                          <span className="text-xs font-extrabold text-[var(--txt)] truncate">
                            {tpl.name}
                          </span>
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded shrink-0 whitespace-nowrap"
                            style={{ backgroundColor: cSpec.bgHex, color: cSpec.textHex }}
                          >
                            {tpl.defaultCategory}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--txt-3)] line-clamp-1">
                          {tpl.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Document Title & Subtitle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                    Document Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newDocTitle}
                    onChange={(e) => setNewDocTitle(e.target.value)}
                    placeholder="e.g., Director's Visual Treatment"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                    Department / Scope Subtitle
                  </label>
                  <input
                    type="text"
                    value={newDocSubtitle}
                    onChange={(e) => setNewDocSubtitle(e.target.value)}
                    placeholder="Brief description..."
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
                  />
                </div>
              </div>

              {/* Folder Category, Color Label & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                    Category Folder
                  </label>
                  <select
                    value={newDocCategory}
                    onChange={(e) => setNewDocCategory(e.target.value as DocCategoryTag)}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-bold text-[var(--txt)]"
                  >
                    {DOC_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                    Color Label
                  </label>
                  <select
                    value={newDocColor}
                    onChange={(e) => setNewDocColor(e.target.value as DocColorLabelId)}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-bold text-[var(--txt)]"
                  >
                    {DOC_COLOR_LABELS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                    Stage Status
                  </label>
                  <select
                    value={newDocStatus}
                    onChange={(e) => setNewDocStatus(e.target.value as JiraStatusCategory)}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-bold text-[var(--txt)]"
                  >
                    <option value="todo">Pre-Production</option>
                    <option value="inprogress">Production</option>
                    <option value="done">Post-Production</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setNewDocModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-[#0052CC] hover:bg-[#0747A6] text-white cursor-pointer"
                >
                  Create &amp; Open in A4 Editor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: IMPORT DOCUMENT (.TXT, .MD, .DOC, .HTML, .JSON)             */}
      {/* ==================================================================== */}
      {importModalOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/75 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setImportModalOpen(false)}
        >
          <div
            className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl w-full max-w-xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="font-display text-base font-extrabold text-[var(--txt)]">
                  Import Production Document
                </h3>
                <p className="text-xs text-[var(--txt-3)]">
                  Upload a `.txt`, `.md`, `.doc`, `.html`, or `.json` file or paste content below
                </p>
              </div>
              <button
                type="button"
                aria-label="Close Import Document Modal"
                onClick={() => setImportModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--txt-2)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmImport} className="space-y-4">
              <div className="flex items-center justify-between bg-[var(--bg)] border border-dashed border-[#0052CC] rounded-xl p-4">
                <div>
                  <div className="text-xs font-bold text-[var(--txt)]">
                    {importFileName ? `Selected: ${importFileName}` : 'Choose a document file from your computer'}
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)]">
                    Supports Plain Text (.txt), Markdown (.md), Word (.doc / .html), and JSON
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-[#DEEBFF] text-[#0052CC] font-bold text-xs px-3.5 py-2 rounded-lg hover:bg-[#B3D4FF] cursor-pointer shrink-0"
                >
                  Browse File...
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                    Document Title
                  </label>
                  <input
                    type="text"
                    required
                    value={importTitle}
                    onChange={(e) => setImportTitle(e.target.value)}
                    placeholder="Imported Treatment..."
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                    Category Folder
                  </label>
                  <select
                    value={importCategory}
                    onChange={(e) => setImportCategory(e.target.value as DocCategoryTag)}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-bold text-[var(--txt)]"
                  >
                    {DOC_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                    Color Label
                  </label>
                  <select
                    value={importColor}
                    onChange={(e) => setImportColor(e.target.value as DocColorLabelId)}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-bold text-[var(--txt)]"
                  >
                    {DOC_COLOR_LABELS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[var(--txt-3)] mb-1">
                  Document Content (Markdown / Text / HTML)
                </label>
                <textarea
                  rows={5}
                  value={importRawText}
                  onChange={(e) => setImportRawText(e.target.value)}
                  placeholder="Paste text or markdown here, or use Browse File above..."
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--txt)] font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-[var(--txt-2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-[#0052CC] hover:bg-[#0747A6] text-white cursor-pointer"
                >
                  Import &amp; Open in Editor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
