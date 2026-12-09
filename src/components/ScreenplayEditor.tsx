import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RotateCw,
  AlignLeft,
  Upload,
  Download,
  FileText,
  Lock,
  Unlock,
  Edit3,
  X,
  ChevronDown,
  Search,
  UserCheck,
  GripVertical,
  ArrowUp,
  ArrowDown,
  PanelLeftClose,
  PanelLeftOpen,
  Check,
  MessageSquare,
  GitCompare,
  Hash,
  ShieldAlert,
  Stamp,
  Plus,
  Trash2,
  MoreVertical,
} from 'lucide-react';
import { MobileBottomDrawer } from './MobileBottomDrawer';
import { MobileSheetHandle } from './MotionPrimitives';
import {
  SP_TYPES,
  SP_NEXT,
  SP_TAB_CYCLE,
  SP_VERSIONS,
  parseFountainToArray,
  parseScreenplayImport,
  buildFountainText,
  buildTxtExport,
  buildScreenplayJsonExport,
  buildRtfExport,
  buildScreenplayDocExport,
  getCharacterSuggestions,
  getUniqueCharacters,
  getTransitionSuggestions,
  paginateScreenplayLines,
  findMatchesInScreenplay,
  replaceInScreenplay,
  renameCharacterEverywhere,
  reorderScenesInScreenplay,
  canUserPerformAction,
  TEAM_PERMISSION_SPECS,
  getCollaboratorColor,
  formatCollaboratorCursorLabel,
  getUserTypeLabelAndColors,
  mergeCollaboratorPresence,
  getRemoteCollaboratorsForScript,
  computeSceneNumbers,
  lockScreenplaySceneNumbers,
  compareScreenplayDrafts,
  getMobileScreenplayElementSpecs,
  computeMobileEditorStatsSummary,
  type ScreenplayDoc,
  type ScreenplayElementType,
  type ScreenplayLine,
  type ScreenplayComment,
  type TeamPermissionLevel,
  type TeamAccountType,
  type ScreenplayCollaboratorPresence,
} from '../utils/studioLogic';

interface ScreenplayEditorProps {
  script: ScreenplayDoc;
  projectId?: string;
  projectScreenplays?: ScreenplayDoc[];
  projectFrozen?: boolean;
  isGuestUser?: boolean;
  onSaveScript: (updated: ScreenplayDoc) => void;
  onClose: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
  onLogAuditEvent?: (action: string, target: string) => void;
  draftEdgeShadow?: boolean;
  mainNavOpen?: boolean;
  onToggleMainNav?: () => void;
  effectivePermission?: TeamPermissionLevel;
  canEdit?: boolean;
  canLockUnlock?: boolean;
  canImport?: boolean;
  canExport?: boolean;
  canCopyClipboard?: boolean;
  currentActorLabel?: string;
  currentUser?: {
    userId: string;
    userName: string;
    role: string;
    accountType?: TeamAccountType;
    color?: string;
  };
}

export const ScreenplayEditor: React.FC<ScreenplayEditorProps> = ({
  script,
  projectId = 'proj-default',
  projectScreenplays = [],
  projectFrozen = false,
  isGuestUser = false,
  onSaveScript,
  onClose,
  showToast,
  onLogAuditEvent,
  draftEdgeShadow = true,
  mainNavOpen = true,
  onToggleMainNav,
  effectivePermission = 'full',
  canEdit: canEditProp,
  canLockUnlock: canLockUnlockProp,
  canImport: canImportProp,
  canExport: canExportProp,
  canCopyClipboard: canCopyClipboardProp,
  currentActorLabel = 'Master Admin',
  currentUser,
}) => {
  const baseCanEdit = canUserPerformAction(
    effectivePermission,
    'edit_screenplay'
  );
  const canEditScreenplay = (canEditProp ?? baseCanEdit) && !projectFrozen && !isGuestUser;
  const canLockUnlockScreenplay = (canLockUnlockProp ?? canEditScreenplay) && !projectFrozen && !isGuestUser;
  const canImportScreenplay = (canImportProp ?? canEditScreenplay) && !projectFrozen && !isGuestUser;
  const canExportScreenplay = (canExportProp ?? !isGuestUser) && !isGuestUser;
  const canCopyScreenplay = (canCopyClipboardProp ?? !isGuestUser) && !isGuestUser;
  const isViewOnlyPermission = !canEditScreenplay;
  const [title, setTitle] = useState(script.name);
  const [lines, setLines] = useState<ScreenplayLine[]>(script.lines);
  const [nextId, setNextId] = useState<number>(
    script.nextId || Math.max(0, ...script.lines.map((l) => l.id)) + 1
  );
  const [activeType, setActiveType] = useState<ScreenplayElementType>('scene');
  const [focusedLineId, setFocusedLineId] = useState<number | null>(
    script.lines[0]?.id ?? null
  );
  const [versionIdx, setVersionIdx] = useState<number>(script.versionIdx || 0);
  const [versionNumber, setVersionNumber] = useState<number>(script.versionNumber || 1);
  const [verDropdownOpen, setVerDropdownOpen] = useState(false);
  const [pickedColorInOpen, setPickedColorInOpen] = useState(false);
  const [pickedVerInOpen, setPickedVerInOpen] = useState(false);
  const [sceneNavOpen, setSceneNavOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [manualLocked, setManualLocked] = useState<boolean>(script.locked);
  const locked = !canEditScreenplay || manualLocked;
  const [unlockPwdPromptOpen, setUnlockPwdPromptOpen] = useState(false);
  const [unlockPwdInput, setUnlockPwdInput] = useState('');
  const [unlockPwdError, setUnlockPwdError] = useState('');
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [outlineText, setOutlineText] = useState(script.outline || '');
  const [scratchOpen, setScratchOpen] = useState(false);
  const [scratchText, setScratchText] = useState(script.scratchpad || '');
  const [zoom, setZoom] = useState(100);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [spotlightLineId, setSpotlightLineId] = useState<number | null>(null);
  const spotlightTimerRef = useRef<number | null>(null);

  // Screenplay Revision Enhancements State
  const [sceneNumbersLocked, setSceneNumbersLocked] = useState<boolean>(
    Boolean(script.sceneNumbersLocked)
  );
  const [comments, setComments] = useState<ScreenplayComment[]>(
    Array.isArray(script.comments) ? script.comments : []
  );
  const [commentsDrawerOpen, setCommentsDrawerOpen] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [watermarkEnabled, setWatermarkEnabled] = useState<boolean>(
    Boolean(script.watermarkEnabled)
  );
  const [compareDraftOpen, setCompareDraftOpen] = useState(false);
  const [compareTargetScriptId, setCompareTargetScriptId] = useState<number | 'initial'>('initial');
  const initialLinesRef = useRef<ScreenplayLine[]>(
    script.lines.map((l) => ({ ...l }))
  );

  const [undoStack, setUndoStack] = useState<ScreenplayLine[][]>([]);
  const [redoStack, setRedoStack] = useState<ScreenplayLine[][]>([]);

  // Find & Replace + Character Rename Panel state
  const [findPanelOpen, setFindPanelOpen] = useState(false);
  const [findTab, setFindTab] = useState<'find' | 'rename'>('find');
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [renameOldChar, setRenameOldChar] = useState('');
  const [renameNewChar, setRenameNewChar] = useState('');

  // Scene Drag-and-Drop state
  const [draggedSceneIdx, setDraggedSceneIdx] = useState<number | null>(null);
  const [dragOverSceneIdx, setDragOverSceneIdx] = useState<number | null>(null);

  // Google Docs Mobile View bottom sheets (< 768px only)
  const [mobileScenesSheetOpen, setMobileScenesSheetOpen] = useState(false);
  const [mobileMoreSheetOpen, setMobileMoreSheetOpen] = useState(false);

  // Modals
  const [titlePageOpen, setTitlePageOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [tpTitle, setTpTitle] = useState(script.name);
  const [tpAuthor, setTpAuthor] = useState('Dhinakaran');
  const [tpBasedOn, setTpBasedOn] = useState('');
  const [tpDraft, setTpDraft] = useState(`Version ${script.versionNumber || 1}`);
  const [tpDate, setTpDate] = useState(new Date().toISOString().slice(0, 10));
  const [tpContact, setTpContact] = useState('studio@filmstudio.io');

  // Autocomplete state
  const [suggestBox, setSuggestBox] = useState<{
    lineId: number;
    kind: 'character' | 'transition';
    items: string[];
    highlightIdx: number;
    top: number;
    left: number;
  } | null>(null);

  const lineRefs = useRef<Record<number, HTMLTextAreaElement | null>>({});
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const verDropdownRef = useRef<HTMLDivElement | null>(null);
  const currentScriptIdRef = useRef<number>(script.id);
  const lastLocalSaveTimeRef = useRef<number>(script.updatedAt || 0);
  const pendingSaveDocRef = useRef<ScreenplayDoc | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resolvedCurrentUser = useMemo(() => {
    const accountType: TeamAccountType = isGuestUser
      ? 'guest'
      : currentUser?.accountType || 'team';
    if (currentUser && currentUser.userId) {
      const uid = currentUser.userId.trim().toUpperCase();
      const spec = getUserTypeLabelAndColors({
        userName: currentUser.userName || uid,
        userId: uid,
        role: currentUser.role,
        accountType,
      });
      return {
        userId: uid,
        userName: spec.cleanUserName,
        role: currentUser.role || (isGuestUser ? 'Guest User' : 'Team Member'),
        accountType,
        color: spec.bgColor,
        spec,
      };
    }
    const match = currentActorLabel.match(/^(.+?)\s*\(([^)]+)\)$/);
    const parsedName = match ? match[1].trim() : currentActorLabel.trim();
    const parsedId = match ? match[2].trim().toUpperCase() : 'MASTER-01';
    const spec = getUserTypeLabelAndColors({
      userName: parsedName || 'Master Admin',
      userId: parsedId,
      role: parsedId === 'MASTER-01' ? 'Master Admin' : isGuestUser ? 'Guest User' : 'Team Member',
      accountType,
    });
    return {
      userId: parsedId,
      userName: spec.cleanUserName,
      role: parsedId === 'MASTER-01' ? 'Master Admin' : isGuestUser ? 'Guest User' : 'Team Member',
      accountType,
      color: spec.bgColor,
      spec,
    };
  }, [currentUser, currentActorLabel, isGuestUser]);

  const [collaboratorPresence, setCollaboratorPresence] = useState<
    ScreenplayCollaboratorPresence[]
  >(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem('filmstudio_screenplay_presence_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return mergeCollaboratorPresence([], parsed);
        }
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  const stampLineWithCollaborator = (line: ScreenplayLine): ScreenplayLine => ({
    ...line,
    lastEditedBy: resolvedCurrentUser.spec.label,
    lastEditedByUserId: resolvedCurrentUser.userId,
    lastEditedByColor: resolvedCurrentUser.color,
    lastEditedAt: Date.now(),
  });

  const broadcastCursorPresence = (
    targetLineId: number | null,
    isTypingNow = false,
    cursorPos = 0
  ) => {
    const entry: ScreenplayCollaboratorPresence = {
      userId: resolvedCurrentUser.userId,
      userName: resolvedCurrentUser.userName,
      role: resolvedCurrentUser.role,
      accountType: resolvedCurrentUser.accountType,
      color: resolvedCurrentUser.color,
      projectId,
      scriptId: script.id,
      lineId: targetLineId,
      cursorOffset: cursorPos,
      isTyping: isTypingNow,
      updatedAt: Date.now(),
    };

    setCollaboratorPresence((prev) => {
      const next = mergeCollaboratorPresence(prev, entry);
      try {
        localStorage.setItem(
          'filmstudio_screenplay_presence_v1',
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });

    fetch('/api/workspace/presence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        presence: entry,
        leave: targetLineId === null,
      }),
    }).catch(() => {});
  };

  // Broadcast initial cursor focus and heartbeat while editing this screenplay
  useEffect(() => {
    broadcastCursorPresence(focusedLineId, false);
    const heartbeat = setInterval(() => {
      if (focusedLineId !== null) {
        broadcastCursorPresence(focusedLineId, false);
      }
    }, 4000);
    return () => clearInterval(heartbeat);
  }, [
    focusedLineId,
    script.id,
    projectId,
    resolvedCurrentUser.userId,
    resolvedCurrentUser.userName,
  ]);

  // Clear presence when leaving / closing the screenplay editor
  useEffect(() => {
    return () => {
      broadcastCursorPresence(null, false);
    };
  }, [script.id, projectId, resolvedCurrentUser.userId]);

  useEffect(() => {
    let isMounted = true;
    const fetchPresence = () => {
      fetch(
        `/api/workspace/presence?projectId=${encodeURIComponent(
          projectId
        )}&scriptId=${encodeURIComponent(String(script.id))}`
      )
        .then(async (res) => {
          if (!res.ok) return null;
          const ct = res.headers.get('content-type') || '';
          if (!ct.includes('application/json')) return null;
          return res.json();
        })
        .then((data) => {
          if (!isMounted || !data || !Array.isArray(data.presence)) return;
          setCollaboratorPresence((prev) => {
            const next = mergeCollaboratorPresence(prev, data.presence);
            try {
              localStorage.setItem(
                'filmstudio_screenplay_presence_v1',
                JSON.stringify(next)
              );
            } catch {
              // Ignore storage errors
            }
            return next;
          });
        })
        .catch(() => {});
    };

    fetchPresence();
    const interval = setInterval(fetchPresence, 1000);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'filmstudio_screenplay_presence_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setCollaboratorPresence((prev) =>
              mergeCollaboratorPresence(prev, parsed)
            );
          }
        } catch {
          // Ignore parse errors
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('storage', handleStorage);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [projectId, script.id]);

  // Active OTHER collaborators working on this same screenplay file (excludes current user)
  const remoteScriptCollaborators = useMemo(
    () =>
      getRemoteCollaboratorsForScript(
        collaboratorPresence,
        resolvedCurrentUser.userId,
        projectId,
        script.id
      ),
    [collaboratorPresence, resolvedCurrentUser.userId, projectId, script.id]
  );

  // Sync incoming remote screenplay changes (from Master or another Team User) live into editor state
  useEffect(() => {
    const incomingTime = script.updatedAt || 0;
    const isDifferentScript = script.id !== currentScriptIdRef.current;
    if (isDifferentScript || incomingTime > lastLocalSaveTimeRef.current) {
      if (isDifferentScript) {
        initialLinesRef.current = script.lines.map((l) => ({ ...l }));
      }
      currentScriptIdRef.current = script.id;
      lastLocalSaveTimeRef.current = incomingTime;
      pendingSaveDocRef.current = null;
      setTitle(script.name);
      setLines(script.lines);
      setNextId(
        script.nextId || Math.max(0, ...script.lines.map((l) => l.id)) + 1
      );
      setVersionIdx(script.versionIdx || 0);
      setVersionNumber(script.versionNumber || 1);
      setManualLocked(script.locked);
      setOutlineText(script.outline || '');
      setScratchText(script.scratchpad || '');
      setSceneNumbersLocked(Boolean(script.sceneNumbersLocked));
      setComments(Array.isArray(script.comments) ? script.comments : []);
      setWatermarkEnabled(Boolean(script.watermarkEnabled));
    }
  }, [script]);

  // Flush any pending save on unmount so no newly added line or edit is ever lost
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      if (pendingSaveDocRef.current) {
        onSaveScript(pendingSaveDocRef.current);
        pendingSaveDocRef.current = null;
      }
    };
  }, []);

  // Sync margin CSS custom property
  useEffect(() => {
    const pad = script.margin === 'narrow' ? 48 : 96;
    document.documentElement.style.setProperty('--sp-page-pad', `${pad}px`);
  }, [script.margin]);

  // Close Draft Color & Version popover when clicking outside or pressing Escape
  useEffect(() => {
    if (!verDropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        verDropdownRef.current &&
        !verDropdownRef.current.contains(e.target as Node)
      ) {
        setVerDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [verDropdownOpen]);

  // Auto-resize all textareas only on initial script load, zoom change, or margin change (never collapse all textareas on every keystroke)
  useLayoutEffect(() => {
    const firstTa = Object.values(lineRefs.current).find(Boolean);
    const canvas = firstTa?.closest('.sp-editor-canvas') as HTMLElement | null;
    const prevScroll = canvas ? canvas.scrollTop : null;
    Object.values(lineRefs.current).forEach((ta) => {
      if (ta) {
        ta.style.height = '0px';
        ta.style.height = `${ta.scrollHeight}px`;
      }
    });
    if (canvas && prevScroll !== null && canvas.scrollTop !== prevScroll) {
      canvas.scrollTop = prevScroll;
    }
  }, [script.id, zoom, script.margin]);

  // Global Ctrl+F shortcut inside ScreenplayEditor + Guest Anti-Copy/Print/Save protection
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (isGuestUser && (e.ctrlKey || e.metaKey)) {
        const key = e.key.toLowerCase();
        if (key === 'c' || key === 'x' || key === 'p' || key === 's') {
          e.preventDefault();
          e.stopPropagation();
          showToast('Guest Read-Only Mode: Copying, saving, and printing are disabled.', 'warn');
          return;
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFindPanelOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
  }, [isGuestUser]);

  const uniqueCharacters = useMemo(() => getUniqueCharacters(lines), [lines]);

  // Keep default selected character in sync when opening Rename tab
  useEffect(() => {
    if (!renameOldChar && uniqueCharacters.length > 0) {
      setRenameOldChar(uniqueCharacters[0]);
    }
  }, [uniqueCharacters, renameOldChar]);

  const searchResult = useMemo(
    () => findMatchesInScreenplay(lines, findQuery, false),
    [lines, findQuery]
  );

  const currentMatchLineId =
    searchResult.matches[activeMatchIdx]?.lineId ??
    searchResult.matches[0]?.lineId ??
    null;

  const sceneNumberMap = useMemo(
    () => computeSceneNumbers(lines, sceneNumbersLocked),
    [lines, sceneNumbersLocked]
  );

  const otherProjectScripts = useMemo(
    () => (projectScreenplays || []).filter((sp) => sp.id !== script.id),
    [projectScreenplays, script.id]
  );

  const baselineCompareLines = useMemo(() => {
    if (compareTargetScriptId === 'initial') {
      return initialLinesRef.current;
    }
    const found = otherProjectScripts.find(
      (sp) => sp.id === Number(compareTargetScriptId)
    );
    return found ? found.lines : initialLinesRef.current;
  }, [compareTargetScriptId, otherProjectScripts]);

  const draftComparison = useMemo(
    () => compareScreenplayDrafts(lines, baselineCompareLines),
    [lines, baselineCompareLines]
  );

  const commentsByLineId = useMemo(() => {
    const map: Record<number, ScreenplayComment[]> = {};
    for (const c of comments) {
      if (!map[c.lineId]) map[c.lineId] = [];
      map[c.lineId].push(c);
    }
    return map;
  }, [comments]);

  const triggerAutoSave = (
    nextLines = lines,
    nextTitle = title,
    nextVerIdx = versionIdx,
    nextLocked = manualLocked,
    nextOutline = outlineText,
    nextScratch = scratchText,
    nextIdVal = nextId,
    nextVerNum = versionNumber,
    nextSceneLocked = sceneNumbersLocked,
    nextComments = comments,
    nextWatermark = watermarkEnabled
  ) => {
    if (!canEditScreenplay) return;
    const now = Date.now();
    lastLocalSaveTimeRef.current = now;
    const updatedDoc: ScreenplayDoc = {
      ...script,
      name: nextTitle,
      lines: nextLines,
      nextId: nextIdVal,
      versionIdx: nextVerIdx,
      version: SP_VERSIONS[nextVerIdx]?.code || 'WD',
      versionNumber: nextVerNum,
      locked: nextLocked,
      outline: nextOutline,
      scratchpad: nextScratch,
      sceneNumbersLocked: nextSceneLocked,
      comments: nextComments,
      watermarkEnabled: nextWatermark,
      updatedAt: now,
      lastEditedBy: currentActorLabel,
    };
    pendingSaveDocRef.current = updatedDoc;
    setSaveState((prev) => (prev === 'saving' ? prev : 'saving'));
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      setSaveState('saved');
      pendingSaveDocRef.current = null;
      onSaveScript(updatedDoc);
    }, 350);
  };

  const handleToggleLockSceneNumbers = () => {
    if (locked) {
      showToast('Unlock the script to change scene number locking', 'warn');
      return;
    }
    if (!sceneNumbersLocked) {
      const lockedLines = lockScreenplaySceneNumbers(lines);
      setLines(lockedLines);
      setSceneNumbersLocked(true);
      triggerAutoSave(
        lockedLines,
        title,
        versionIdx,
        manualLocked,
        outlineText,
        scratchText,
        nextId,
        versionNumber,
        true,
        comments,
        watermarkEnabled
      );
      onLogAuditEvent?.('Locked scene numbers (1A/2A revision numbering)', title);
      showToast('Scene numbers locked — newly inserted scenes will be numbered 1A, 2A, etc.', 'success');
    } else {
      setSceneNumbersLocked(false);
      triggerAutoSave(
        lines,
        title,
        versionIdx,
        manualLocked,
        outlineText,
        scratchText,
        nextId,
        versionNumber,
        false,
        comments,
        watermarkEnabled
      );
      showToast('Scene numbers unlocked — scenes re-numbered sequentially', 'warn');
    }
  };

  const handleAddInlineComment = () => {
    if (isGuestUser) {
      showToast('Guest Read-Only Mode: Adding notes is disabled.', 'warn');
      return;
    }
    const cleanText = newCommentText.trim();
    if (!cleanText) return;
    const targetLineId = focusedLineId ?? lines[0]?.id ?? 1;
    const comment: ScreenplayComment = {
      id: `CMT-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      lineId: targetLineId,
      authorName: resolvedCurrentUser.userName,
      authorUserId: resolvedCurrentUser.userId,
      authorRole: resolvedCurrentUser.role,
      text: cleanText,
      createdAt: Date.now(),
    };
    const nextComments = [comment, ...comments];
    setComments(nextComments);
    setNewCommentText('');
    const now = Date.now();
    lastLocalSaveTimeRef.current = now;
    const updatedDoc: ScreenplayDoc = {
      ...script,
      name: title,
      lines,
      nextId,
      versionIdx,
      version: SP_VERSIONS[versionIdx]?.code || 'WD',
      versionNumber,
      locked: manualLocked,
      outline: outlineText,
      scratchpad: scratchText,
      sceneNumbersLocked,
      comments: nextComments,
      watermarkEnabled,
      updatedAt: now,
      lastEditedBy: currentActorLabel,
    };
    onSaveScript(updatedDoc);
    onLogAuditEvent?.(`Added script note on Line #${lines.findIndex((l) => l.id === targetLineId) + 1}`, title);
    showToast('Script note added to line', 'success');
  };

  const handleDeleteInlineComment = (commentId: string) => {
    if (isGuestUser || projectFrozen) return;
    const nextComments = comments.filter((c) => c.id !== commentId);
    setComments(nextComments);
    const now = Date.now();
    lastLocalSaveTimeRef.current = now;
    const updatedDoc: ScreenplayDoc = {
      ...script,
      name: title,
      lines,
      nextId,
      versionIdx,
      version: SP_VERSIONS[versionIdx]?.code || 'WD',
      versionNumber,
      locked: manualLocked,
      outline: outlineText,
      scratchpad: scratchText,
      sceneNumbersLocked,
      comments: nextComments,
      watermarkEnabled,
      updatedAt: now,
      lastEditedBy: currentActorLabel,
    };
    onSaveScript(updatedDoc);
    showToast('Script note removed', 'warn');
  };

  const pushSnapshot = () => {
    setUndoStack((prev) => [...prev.slice(-79), lines.map((l) => ({ ...l }))]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (locked || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, lines.map((l) => ({ ...l }))]);
    setUndoStack((u) => u.slice(0, -1));
    setLines(prev);
    triggerAutoSave(prev);
    showToast('Undo', 'warn');
  };

  const handleRedo = () => {
    if (locked || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, lines.map((l) => ({ ...l }))]);
    setRedoStack((r) => r.slice(0, -1));
    setLines(next);
    triggerAutoSave(next);
    showToast('Redo', 'success');
  };

  const setElement = (type: ScreenplayElementType) => {
    if (locked) return;
    setActiveType(type);
    if (focusedLineId !== null) {
      pushSnapshot();
      const updated = lines.map((l) => {
        if (l.id !== focusedLineId) return l;
        const text = SP_TYPES[type].upper ? l.text.toUpperCase() : l.text;
        return stampLineWithCollaborator({ ...l, type, text });
      });
      setLines(updated);
      triggerAutoSave(updated);
      setTimeout(() => {
        lineRefs.current[focusedLineId]?.focus();
      }, 10);
    }
  };

  // Find & Replace / Scene Jump Handler (Calm Spotlight, Zero Typing Latency)
  const focusLineById = (lineId: number) => {
    setFocusedLineId(lineId);
    if (spotlightTimerRef.current !== null) {
      window.clearTimeout(spotlightTimerRef.current);
    }
    setSpotlightLineId(lineId);
    spotlightTimerRef.current = window.setTimeout(() => {
      setSpotlightLineId(null);
      spotlightTimerRef.current = null;
    }, 760);
    setTimeout(() => {
      const el = lineRefs.current[lineId];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
    }, 15);
  };

  const handleNavigateMatch = (delta: number) => {
    const count = searchResult.matches.length;
    if (count === 0) return;
    const nextIdx = (activeMatchIdx + delta + count) % count;
    setActiveMatchIdx(nextIdx);
    const target = searchResult.matches[nextIdx];
    if (target) {
      focusLineById(target.lineId);
    }
  };

  const handleReplaceSingle = () => {
    if (locked) {
      showToast('Unlock the script before replacing text', 'warn');
      return;
    }
    if (!findQuery.trim() || currentMatchLineId === null) return;
    pushSnapshot();
    const res = replaceInScreenplay(lines, findQuery, replaceText, {
      targetLineId: currentMatchLineId,
    });
    if (res.replacedCount > 0) {
      setLines(res.lines);
      triggerAutoSave(res.lines);
      showToast(`Replaced ${res.replacedCount} occurrence in line`, 'success');
    }
  };

  const handleReplaceAll = () => {
    if (locked) {
      showToast('Unlock the script before replacing text', 'warn');
      return;
    }
    if (!findQuery.trim() || searchResult.totalCount === 0) return;
    pushSnapshot();
    const res = replaceInScreenplay(lines, findQuery, replaceText);
    if (res.replacedCount > 0) {
      setLines(res.lines);
      setActiveMatchIdx(0);
      triggerAutoSave(res.lines);
      showToast(`Replaced ${res.replacedCount} occurrences across script`, 'success');
    }
  };

  const handleRenameCharacterEverywhere = () => {
    if (locked) {
      showToast('Unlock the script before renaming characters', 'warn');
      return;
    }
    const fromName = renameOldChar.trim();
    const toName = renameNewChar.trim();
    if (!fromName || !toName) {
      showToast('Select a character and enter a new name', 'warn');
      return;
    }
    pushSnapshot();
    const res = renameCharacterEverywhere(lines, fromName, toName);
    if (res.cuesUpdated === 0 && res.mentionsUpdated === 0) {
      showToast(`No matches found for "${fromName}"`, 'warn');
      return;
    }
    setLines(res.lines);
    setRenameOldChar(toName.toUpperCase());
    setRenameNewChar('');
    triggerAutoSave(res.lines);
    showToast(
      `Renamed "${fromName.toUpperCase()}" → "${toName.toUpperCase()}" (${res.cuesUpdated} cues, ${res.mentionsUpdated} mentions)`,
      'success'
    );
  };

  // Scene Reordering Handler (Drag-and-Drop & Up/Down buttons)
  const handleReorderScenes = (fromSceneIdx: number, toSceneIdx: number) => {
    if (locked) {
      showToast('Unlock the script to reorder scenes', 'warn');
      return;
    }
    if (fromSceneIdx === toSceneIdx) return;
    pushSnapshot();
    const reordered = reorderScenesInScreenplay(lines, fromSceneIdx, toSceneIdx);
    setLines(reordered);
    triggerAutoSave(reordered);
    showToast(`Moved Scene ${fromSceneIdx + 1} to Scene ${toSceneIdx + 1}`, 'success');
  };

  const updateSuggestions = (
    line: ScreenplayLine,
    val: string,
    ta: HTMLTextAreaElement | null
  ) => {
    if (!ta) {
      setSuggestBox(null);
      return;
    }
    if (line.type === 'character') {
      const items = getCharacterSuggestions(lines, val);
      if (items.length > 0) {
        const rect = ta.getBoundingClientRect();
        setSuggestBox({
          lineId: line.id,
          kind: 'character',
          items,
          highlightIdx: 0,
          top: rect.bottom + 4,
          left: rect.left + 180,
        });
        return;
      }
    } else if (line.type === 'transition') {
      const items = getTransitionSuggestions(val);
      if (items.length > 0) {
        const rect = ta.getBoundingClientRect();
        setSuggestBox({
          lineId: line.id,
          kind: 'transition',
          items,
          highlightIdx: 0,
          top: rect.bottom + 4,
          left: rect.right - 220,
        });
        return;
      }
    }
    setSuggestBox(null);
  };

  const applySuggestion = (lineId: number, textVal: string) => {
    const updated = lines.map((l) =>
      l.id === lineId ? stampLineWithCollaborator({ ...l, text: textVal }) : l
    );
    setLines(updated);
    setSuggestBox(null);
    triggerAutoSave(updated);
    setTimeout(() => {
      lineRefs.current[lineId]?.focus();
    }, 10);
  };

  const handleLineChange = (line: ScreenplayLine, rawVal: string, ta: HTMLTextAreaElement) => {
    if (locked) return;
    const text = SP_TYPES[line.type].upper ? rawVal.toUpperCase() : rawVal;
    const stamped = stampLineWithCollaborator({ ...line, text });
    const updated = lines.map((l) => (l.id === line.id ? stamped : l));
    setLines(updated);
    triggerAutoSave(updated);
    updateSuggestions(stamped, text, ta);
    broadcastCursorPresence(line.id, true, ta.selectionStart || text.length);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      broadcastCursorPresence(line.id, false, ta.selectionStart || text.length);
    }, 1500);
  };

  const handleLineKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    line: ScreenplayLine
  ) => {
    // Autocomplete keyboard navigation (Up/Down to choose, Enter/Tab to apply, Escape to close)
    if (suggestBox && suggestBox.lineId === line.id && suggestBox.items.length > 0) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSuggestBox(null);
        return;
      }
      if (e.key === 'ArrowDown' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setSuggestBox((prev) =>
          prev
            ? {
                ...prev,
                highlightIdx: (prev.highlightIdx + 1) % prev.items.length,
              }
            : null
        );
        return;
      }
      if (e.key === 'ArrowUp' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setSuggestBox((prev) =>
          prev
            ? {
                ...prev,
                highlightIdx:
                  (prev.highlightIdx - 1 + prev.items.length) % prev.items.length,
              }
            : null
        );
        return;
      }
      if (
        (e.key === 'Tab' ||
          (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey)) &&
        suggestBox.items[suggestBox.highlightIdx]
      ) {
        e.preventDefault();
        applySuggestion(line.id, suggestBox.items[suggestBox.highlightIdx]);
        return;
      }
    }

    // Top and Bottom Arrow Key Navigation across screenplay lines
    if (e.key === 'ArrowUp' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const ta = e.currentTarget;
      const textBeforeCursor = ta.value.slice(0, ta.selectionStart);
      const isFirstRow = !textBeforeCursor.includes('\n') && ta.selectionStart <= 60;
      if (isFirstRow) {
        const idx = lines.findIndex((l) => l.id === line.id);
        if (idx > 0) {
          e.preventDefault();
          setSuggestBox(null);
          const prevLine = lines[idx - 1];
          const colOffset = ta.selectionStart;
          setFocusedLineId(prevLine.id);
          setActiveType(prevLine.type);
          const prevTa = lineRefs.current[prevLine.id];
          if (prevTa) {
            prevTa.focus();
            const targetPos = Math.min(prevTa.value.length, colOffset);
            prevTa.setSelectionRange(targetPos, targetPos);
          }
          return;
        }
      }
    }

    if (e.key === 'ArrowDown' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const ta = e.currentTarget;
      const textAfterCursor = ta.value.slice(ta.selectionEnd);
      const isLastRow = !textAfterCursor.includes('\n') && textAfterCursor.length <= 60;
      if (isLastRow) {
        const idx = lines.findIndex((l) => l.id === line.id);
        if (idx >= 0 && idx < lines.length - 1) {
          e.preventDefault();
          setSuggestBox(null);
          const nextLine = lines[idx + 1];
          const colOffset = ta.selectionStart;
          setFocusedLineId(nextLine.id);
          setActiveType(nextLine.type);
          const nextTa = lineRefs.current[nextLine.id];
          if (nextTa) {
            nextTa.focus();
            const targetPos = Math.min(nextTa.value.length, colOffset);
            nextTa.setSelectionRange(targetPos, targetPos);
          }
          return;
        }
      }
    }

    if (locked) return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      handleUndo();
      return;
    }
    if (
      (e.ctrlKey || e.metaKey) &&
      (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
    ) {
      e.preventDefault();
      handleRedo();
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      const shortcutMap: Record<string, ScreenplayElementType> = {
        '1': 'scene',
        '2': 'action',
        '3': 'character',
        '4': 'dialogue',
        '5': 'parenthetical',
        '6': 'transition',
        '7': 'note',
        '8': 'none',
      };
      if (shortcutMap[e.key]) {
        e.preventDefault();
        setElement(shortcutMap[e.key]);
        return;
      }
    }

    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      pushSnapshot();
      const nextType = SP_TAB_CYCLE[line.type] || 'action';
      const updated = lines.map((l) =>
        l.id === line.id
          ? stampLineWithCollaborator({
              ...l,
              type: nextType,
              text: SP_TYPES[nextType].upper ? l.text.toUpperCase() : l.text,
            })
          : l
      );
      setLines(updated);
      setActiveType(nextType);
      triggerAutoSave(updated);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      pushSnapshot();
      const idx = lines.findIndex((l) => l.id === line.id);
      const newType = e.shiftKey ? line.type : SP_NEXT[line.type] || 'action';
      const createdId = nextId;
      const newLine: ScreenplayLine = stampLineWithCollaborator({
        id: createdId,
        type: newType,
        text: '',
      });
      const updated = [...lines.slice(0, idx + 1), newLine, ...lines.slice(idx + 1)];
      setLines(updated);
      setNextId(createdId + 1);
      setActiveType(newType);
      setFocusedLineId(createdId);
      setSuggestBox(null);
      triggerAutoSave(
        updated,
        title,
        versionIdx,
        manualLocked,
        outlineText,
        scratchText,
        createdId + 1
      );
      setTimeout(() => {
        const el = lineRefs.current[createdId];
        if (el) {
          el.focus();
        }
      }, 20);
      return;
    }

    if (e.key === 'Backspace' && line.text === '' && lines.length > 1) {
      e.preventDefault();
      pushSnapshot();
      const idx = lines.findIndex((l) => l.id === line.id);
      const prevLine = lines[idx - 1] || lines[idx + 1];
      const updated = lines.filter((l) => l.id !== line.id);
      setLines(updated);
      setSuggestBox(null);
      triggerAutoSave(updated);
      if (prevLine) {
        setFocusedLineId(prevLine.id);
        setTimeout(() => {
          const el = lineRefs.current[prevLine.id];
          if (el) {
            el.focus();
            const len = el.value.length;
            el.setSelectionRange(len, len);
          }
        }, 20);
      }
    }
  };

  const handleImportFile = (file: File | undefined) => {
    if (!canImportScreenplay) {
      showToast('Permission denied: Import is restricted for your role on Screenplays.', 'error');
      return;
    }
    if (manualLocked || projectFrozen || !file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      const imported = parseScreenplayImport(content, file.name);
      const parsed = imported.lines;
      const nextOutline = imported.outline !== undefined ? imported.outline : outlineText;
      const nextScratch = imported.scratchpad !== undefined ? imported.scratchpad : scratchText;
      const nextLockedScenes =
        imported.sceneNumbersLocked !== undefined
          ? imported.sceneNumbersLocked
          : sceneNumbersLocked;
      const nextComments = imported.comments !== undefined ? imported.comments : comments;

      pushSnapshot();
      setLines(parsed);
      setNextId(parsed.length + 1);
      if (imported.outline !== undefined) setOutlineText(imported.outline);
      if (imported.scratchpad !== undefined) setScratchText(imported.scratchpad);
      if (imported.sceneNumbersLocked !== undefined) {
        setSceneNumbersLocked(imported.sceneNumbersLocked);
      }
      if (imported.comments !== undefined) setComments(imported.comments);

      triggerAutoSave(
        parsed,
        title,
        versionIdx,
        manualLocked,
        nextOutline,
        nextScratch,
        parsed.length + 1,
        versionNumber,
        nextLockedScenes,
        nextComments,
        watermarkEnabled
      );
      showToast(
        `Imported ${parsed.length} lines from ${file.name} (.${imported.format})`,
        'success'
      );
    };
    reader.readAsText(file);
  };

  const handleInsertTitlePage = () => {
    if (locked) return;
    pushSnapshot();
    let idCounter = nextId;
    const headerLines: ScreenplayLine[] = [
      { id: idCounter++, type: 'scene', text: (tpTitle || title).toUpperCase() },
      { id: idCounter++, type: 'action', text: 'Written by' },
      { id: idCounter++, type: 'character', text: (tpAuthor || 'Author').toUpperCase() },
    ];
    if (tpBasedOn.trim()) {
      headerLines.push({
        id: idCounter++,
        type: 'action',
        text: `Based on: ${tpBasedOn.trim()}`,
      });
    }
    headerLines.push({
      id: idCounter++,
      type: 'action',
      text: `${tpDraft}${tpDate ? ` — ${tpDate}` : ''}`,
    });
    if (tpContact.trim()) {
      headerLines.push({ id: idCounter++, type: 'note', text: tpContact.trim() });
    }
    headerLines.push({ id: idCounter++, type: 'transition', text: 'FADE IN:' });

    const updated = [...headerLines, ...lines];
    setLines(updated);
    setNextId(idCounter);
    setTitlePageOpen(false);
    triggerAutoSave(updated, title, versionIdx, manualLocked, outlineText, scratchText, idCounter);
    showToast('Title page inserted at top of script', 'success');
  };

  const pages = useMemo(
    () => paginateScreenplayLines(lines, script.margin || 'normal'),
    [lines, script.margin]
  );

  const scenes = useMemo(() => lines.filter((l) => l.type === 'scene'), [lines]);

  // Determine which scene block the focusedLineId belongs to
  const activeSceneId = useMemo(() => {
    if (focusedLineId === null) return scenes[0]?.id ?? null;
    let currentSceneLineId: number | null = scenes[0]?.id ?? null;
    for (const l of lines) {
      if (l.type === 'scene') currentSceneLineId = l.id;
      if (l.id === focusedLineId) break;
    }
    return currentSceneLineId;
  }, [lines, focusedLineId, scenes]);

  const handleExportFormat = (fmt: 'fountain' | 'txt' | 'json' | 'pdf' | 'docx' | 'rtf') => {
    setExportModalOpen(false);
    const cleanTitle = (title || 'Screenplay').replace(/\s+/g, '_');
    const verLabel = `Version ${versionNumber}`;

    if (isGuestUser) {
      setExportModalOpen(false);
      showToast('Guest Read-Only Mode: Exporting and downloading files are strictly disabled.', 'error');
      return;
    }
    if (fmt === 'fountain' || fmt === 'txt') {
      const ext = fmt === 'fountain' ? '.fountain' : '.txt';
      const content =
        fmt === 'fountain'
          ? buildFountainText(title, verLabel, lines)
          : buildTxtExport(title, verLabel, lines);
      const blob = new Blob([content], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = cleanTitle + ext;
      a.click();
      URL.revokeObjectURL(a.href);
      onLogAuditEvent?.(`Exported screenplay as ${ext}`, title);
      showToast(`Exported screenplay as ${ext}`, 'success');
    } else if (fmt === 'json') {
      const jsonContent = buildScreenplayJsonExport({
        title,
        versionLabel: verLabel,
        versionIdx,
        versionNumber,
        margin: script.margin || 'normal',
        lines,
        outline: outlineText,
        scratchpad: scratchText,
        sceneNumbersLocked,
        comments,
      });
      const blob = new Blob([jsonContent], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${cleanTitle}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      onLogAuditEvent?.('Exported screenplay as .json', title);
      showToast('Exported screenplay as .json', 'success');
    } else if (fmt === 'docx') {
      const docPayload = buildScreenplayDocExport({
        title,
        versionLabel: verLabel,
        margin: script.margin || 'normal',
        pages,
        sceneNumbersMap: sceneNumberMap,
        authorLabel: currentActorLabel,
        watermarkText:
          watermarkEnabled || isGuestUser
            ? `${resolvedCurrentUser.userName} • ${resolvedCurrentUser.userId}`
            : undefined,
      });
      const blob = new Blob([docPayload.content], { type: docPayload.mimeType });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${cleanTitle}.doc`;
      a.click();
      URL.revokeObjectURL(a.href);
      onLogAuditEvent?.('Exported screenplay as Word (.doc)', title);
      showToast(`Exported Microsoft Word .doc (${pages.length} A4 pg)`, 'success');
    } else if (fmt === 'rtf') {
      const rtf = buildRtfExport(pages, script.margin || 'normal');
      const blob = new Blob([rtf], { type: 'application/rtf' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${cleanTitle}.rtf`;
      a.click();
      URL.revokeObjectURL(a.href);
      onLogAuditEvent?.('Exported screenplay as .rtf', title);
      showToast(`Exported Rich Text .rtf (${pages.length} pg)`, 'success');
    } else if (fmt === 'pdf') {
      onLogAuditEvent?.('Opened Print / PDF export view', title);
      window.print();
      showToast('Print / Save as PDF dialog opened', 'success');
    }
  };

  const currentVersion = SP_VERSIONS[versionIdx] || SP_VERSIONS[0];

  const handleStepVersion = (delta: number) => {
    if (locked) return;
    const nextNum = Math.max(1, versionNumber + delta);
    if (nextNum === versionNumber) return;
    setVersionNumber(nextNum);
    setTpDraft(`Version ${nextNum}`);
    setPickedVerInOpen(true);
    triggerAutoSave(
      lines,
      title,
      versionIdx,
      manualLocked,
      outlineText,
      scratchText,
      nextId,
      nextNum
    );
    if (pickedColorInOpen) {
      setVerDropdownOpen(false);
    }
  };

  return (
    <div
      className={`flex flex-col h-full w-full overflow-hidden bg-[var(--bg)] ${
        !canCopyScreenplay ? 'select-none' : ''
      }`}
      onCopy={(e) => {
        if (!canCopyScreenplay) {
          e.preventDefault();
          showToast(
            isGuestUser
              ? 'Guest Read-Only Mode: Copying text is disabled.'
              : 'Copying to clipboard is disabled for your role.',
            'warn'
          );
        }
      }}
      onCut={(e) => {
        if (!canCopyScreenplay) {
          e.preventDefault();
          showToast(
            isGuestUser
              ? 'Guest Read-Only Mode: Cutting text is disabled.'
              : 'Copying / cutting text is disabled for your role.',
            'warn'
          );
        }
      }}
      onContextMenu={(e) => {
        if (!canCopyScreenplay) {
          e.preventDefault();
          showToast(
            isGuestUser
              ? 'Guest Read-Only Mode: Right-click copy menu is disabled.'
              : 'Right-click copy menu is disabled for your role.',
            'warn'
          );
        }
      }}
    >
      {/* ═══════════════════════════════════════════════════════════════════════
          GOOGLE DOCS MOBILE VIEW TOP BAR & ELEMENT STRIP (< 768px ONLY)
          ═══════════════════════════════════════════════════════════════════════ */}
      <div
        data-testid="sp-mobile-topbar"
        className="md:hidden h-12 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-2.5 gap-1.5 shrink-0 z-20"
      >
        {/* Left: Back + Editable Title + Subtitle */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            aria-label="Back to screenplays"
            onClick={() => {
              if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current);
              }
              if (pendingSaveDocRef.current && canEditScreenplay) {
                onSaveScript(pendingSaveDocRef.current);
                pendingSaveDocRef.current = null;
              }
              onClose();
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1">
            <input
              type="text"
              aria-label="Mobile Screenplay Title"
              value={title}
              readOnly={locked}
              disabled={locked}
              onChange={(e) => {
                if (locked) return;
                setTitle(e.target.value);
                triggerAutoSave(lines, e.target.value);
              }}
              className="w-full font-display font-extrabold text-sm text-[var(--txt)] bg-transparent border-0 outline-none truncate p-0"
            />
            <div className="text-[10px] font-medium text-[var(--txt-3)] truncate leading-tight">
              {computeMobileEditorStatsSummary({
                kind: 'screenplay',
                pageCount: pages.length,
                sceneCount: scenes.length,
                versionLabel: `v${versionNumber}`,
                isSaved: saveState === 'saved',
                locked,
              })}
            </div>
          </div>
        </div>

        {/* Right: Undo/Redo + Scenes Sheet + Find + More Menu */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={locked || undoStack.length === 0}
            aria-label="Mobile Undo"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)] disabled:opacity-30 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={locked || redoStack.length === 0}
            aria-label="Mobile Redo"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)] disabled:opacity-30 cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="sp-mobile-scenes-btn"
            onClick={() => setMobileScenesSheetOpen(true)}
            className="px-2 py-1 rounded-md bg-[#DEEBFF] text-[#0052CC] text-[11px] font-extrabold tabular-nums cursor-pointer"
          >
            Sc ({scenes.length})
          </button>
          <button
            type="button"
            aria-label="Mobile Find in Script"
            onClick={() => setFindPanelOpen((v) => !v)}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              findPanelOpen ? 'bg-[#DEEBFF] text-[#0052CC]' : 'text-[var(--txt-2)]'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="sp-mobile-more-btn"
            aria-label="More screenplay options"
            onClick={() => setMobileMoreSheetOpen(true)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* GOOGLE DOCS MOBILE SINGLE-ROW HORIZONTAL ELEMENT BAR (< 768px ONLY) */}
      <div
        data-testid="sp-mobile-element-bar"
        className="md:hidden fs-sticky-bar h-10 bg-[var(--bg-card)]/95 backdrop-blur-sm border-b border-[var(--border)] flex items-center px-2 gap-1.5 overflow-x-auto shrink-0 z-10"
      >
        {getMobileScreenplayElementSpecs().map((spec) => (
          <button
            key={spec.key}
            type="button"
            disabled={locked}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setElement(spec.key)}
            className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 ${
              activeType === spec.key
                ? 'bg-[#0052CC] text-white shadow-2xs'
                : 'bg-[var(--bg-subtle)] text-[var(--txt-2)]'
            }`}
          >
            {spec.shortLabel}
          </button>
        ))}
      </div>

      {/* DESKTOP TOOLBAR ROW 1 (Untouched on >= 768px) */}
      <div className="hidden md:flex min-h-12 py-1.5 bg-[var(--bg-mid)] border-b border-[var(--border)] flex-wrap items-center justify-between px-3 gap-2 shrink-0 relative z-20">
        {/* Left: Main Nav Toggle + Back + Title */}
        <div className="flex items-center gap-2 min-w-0">
          {onToggleMainNav && (
            <button
              type="button"
              onClick={onToggleMainNav}
              title={mainNavOpen ? 'Close App Navigation' : 'Open App Navigation'}
              aria-label={mainNavOpen ? 'Close App Navigation' : 'Open App Navigation'}
              className="p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:text-[#0052CC] hover:border-[#0052CC] transition-colors cursor-pointer shrink-0"
            >
              {mainNavOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current);
              }
              if (pendingSaveDocRef.current && canEditScreenplay) {
                onSaveScript(pendingSaveDocRef.current);
                pendingSaveDocRef.current = null;
              }
              onClose();
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--txt-2)] hover:text-[#0052CC] px-2.5 py-1.5 rounded-md hover:bg-[var(--bg-hover)] transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="w-px h-5 bg-[var(--border)] shrink-0" />
          <input
            type="text"
            aria-label="Screenplay Title"
            value={title}
            readOnly={locked}
            disabled={locked}
            onChange={(e) => {
              if (locked) return;
              setTitle(e.target.value);
              triggerAutoSave(lines, e.target.value);
            }}
            style={{ width: `${Math.min(26, Math.max(12, title.length + 2))}ch` }}
            className={`font-display font-bold text-xs sm:text-sm text-[var(--txt)] bg-transparent border-b border-transparent outline-none px-1.5 py-0.5 max-w-[160px] sm:max-w-[240px] truncate ${
              locked ? 'opacity-75 cursor-not-allowed' : 'focus:border-[#0052CC]'
            }`}
          />
          {locked && (
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FFEBE6] text-[#DE350B] border border-[#FFBDAD] shrink-0">
              <Lock className="w-3 h-3" />
              {!canEditScreenplay
                ? `${(TEAM_PERMISSION_SPECS[effectivePermission] || TEAM_PERMISSION_SPECS.view).shortLabel} (Read-Only)`
                : 'Read-Only'}
            </span>
          )}
        </div>

        {/* Center: Undo / Redo / Save Status */}
        <div className="hidden md:flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={locked || undoStack.length === 0}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={locked || redoStack.length === 0}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:text-[#0052CC] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-5 bg-[var(--border)] mx-1" />
          <span
            className="inline-flex items-center justify-center gap-1 min-w-[72px] text-center text-[11px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider transition-colors duration-200"
            style={
              saveState === 'saved'
                ? { background: '#E3FCEF', color: '#006644' }
                : { background: '#DEEBFF', color: '#0052CC' }
            }
          >
            {saveState === 'saved' && (
              <Check key="sp-saved-chk" className="w-3 h-3 fs-check-pop" />
            )}
            <span>{saveState === 'saved' ? 'Saved' : 'Saving…'}</span>
          </span>

          {/* Live Collaborator Cursor Chips (Current User + Other Users Actively in This Screenplay) */}
          {/* Live Collaborator Cursor Chips (Only other collaborators working on this same screenplay file) */}
          {remoteScriptCollaborators.length > 0 && (
            <div
              className="flex items-center gap-1.5 ml-1.5 pl-2 border-l border-[var(--border)]"
              aria-label="Active screenplay collaborators"
            >
              {remoteScriptCollaborators.map((collab) => {
              const lineIdx =
                collab.lineId !== null
                  ? lines.findIndex((l) => l.id === collab.lineId)
                  : -1;
              const spec = getUserTypeLabelAndColors({
                userName: collab.userName,
                userId: collab.userId,
                role: collab.role,
                accountType: collab.accountType,
              });
              return (
                <button
                  key={collab.userId}
                  type="button"
                  onClick={() => {
                    if (collab.lineId !== null) {
                      focusLineById(collab.lineId);
                    }
                  }}
                  title={`${spec.label} (${spec.colorName}) — ${
                    lineIdx >= 0 ? `Active on Line ${lineIdx + 1}` : 'Viewing screenplay'
                  }`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold shadow-2xs transition-transform hover:scale-105 cursor-pointer whitespace-nowrap border"
                  style={{
                    backgroundColor: spec.bgColor,
                    color: spec.textColor,
                    borderColor: spec.borderColor,
                  }}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      collab.isTyping ? 'animate-ping' : ''
                    }`}
                    style={{ backgroundColor: spec.dotColor }}
                  />
                  <span>{spec.label}</span>
                  {lineIdx >= 0 && (
                    <span
                      className="font-mono text-[9px] px-1 rounded"
                      style={{
                        backgroundColor: `${spec.borderColor}33`,
                        color: spec.textColor,
                      }}
                    >
                      L{lineIdx + 1}
                    </span>
                  )}
                </button>
              );
            })}
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setFindPanelOpen((v) => !v)}
            title="Find & Replace / Rename Character Everywhere (Ctrl+F)"
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer ${
              findPanelOpen
                ? 'bg-[#DEEBFF] text-[#0052CC] border-[#2684FF]'
                : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#2684FF] hover:text-[#0052CC]'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Find &amp; Rename</span>
          </button>

          <button
            type="button"
            onClick={() => setCompareDraftOpen((v) => !v)}
            title="Live Revision Diff & Compare Drafts (*)"
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer ${
              compareDraftOpen
                ? 'bg-[#DEEBFF] text-[#0052CC] border-[#2684FF]'
                : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#2684FF] hover:text-[#0052CC]'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Compare Drafts</span>
          </button>

          <button
            type="button"
            disabled={locked}
            onClick={handleToggleLockSceneNumbers}
            title="Lock Scene Numbers so new scenes use 1A, 2A revision numbering"
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              sceneNumbersLocked
                ? 'bg-[#EAE6FF] text-[#403294] border-[#8777D9]'
                : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#2684FF]'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {sceneNumbersLocked ? 'Scene # Locked' : 'Lock Scene #'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsDrawerOpen((c) => !c)}
            title="Inline Script Notes & Scene Comments"
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer ${
              commentsDrawerOpen
                ? 'bg-[#DEEBFF] text-[#0052CC] border-[#2684FF]'
                : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#2684FF]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Notes ({comments.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isGuestUser) {
                showToast('Watermark is permanently active for Guest Read-Only views.', 'warn');
                return;
              }
              const nextWm = !watermarkEnabled;
              setWatermarkEnabled(nextWm);
              if (canEditScreenplay) {
                triggerAutoSave(
                  lines,
                  title,
                  versionIdx,
                  manualLocked,
                  outlineText,
                  scratchText,
                  nextId,
                  versionNumber,
                  sceneNumbersLocked,
                  comments,
                  nextWm
                );
              }
              showToast(
                nextWm
                  ? 'Security Watermark enabled on A4 pages & PDF print'
                  : 'Security Watermark hidden',
                'success'
              );
            }}
            title="Toggle Diagonal Security Watermark on A4 Pages"
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer ${
              watermarkEnabled || isGuestUser
                ? 'bg-[#DEEBFF] text-[#0052CC] border-[#2684FF]'
                : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#2684FF]'
            }`}
          >
            <Stamp className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Watermark</span>
          </button>

          <button
            type="button"
            onClick={() => setOutlineOpen((o) => !o)}
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer ${
              outlineOpen
                ? 'bg-[#DEEBFF] text-[#0052CC] border-[#2684FF]'
                : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#2684FF]'
            }`}
          >
            <AlignLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Outline</span>
          </button>

          {canImportScreenplay && (
            <label
              data-testid="btn-import-screenplay-editor"
              title="Import Screenplay (.txt, .json, .fountain, .fdx)"
              className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border border-[#B3D4FF] bg-[#DEEBFF] text-[#0052CC] transition-all ${
                manualLocked || projectFrozen
                  ? 'opacity-40 pointer-events-none cursor-not-allowed'
                  : 'hover:brightness-95 cursor-pointer'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import</span>
              <input
                type="file"
                accept=".txt,.json,.fountain,.fdx,application/json,text/plain"
                disabled={manualLocked || projectFrozen}
                className="hidden"
                onChange={(e) => handleImportFile(e.target.files?.[0])}
              />
            </label>
          )}

          {canExportScreenplay && (
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md bg-[#0052CC] text-white hover:bg-[#0747A6] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          )}

          {canEditScreenplay && (
            <button
              type="button"
              disabled={locked}
              onClick={() => {
                if (locked) return;
                setTitlePageOpen(true);
              }}
              className="hidden sm:flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Title Page</span>
            </button>
          )}

          <button
            type="button"
            disabled={!canLockUnlockScreenplay}
            title={
              !canLockUnlockScreenplay
                ? 'Lock / Unlock Scripts permission is disabled for your role'
                : locked
                  ? 'Unlock Script for Editing'
                  : 'Lock Script in Read-Only Mode'
            }
            onClick={() => {
              if (!canLockUnlockScreenplay) {
                showToast(
                  'Lock / Unlock Scripts permission is disabled for your role.',
                  'warn'
                );
                return;
              }
              if (manualLocked && script.pwd) {
                setUnlockPwdInput('');
                setUnlockPwdError('');
                setUnlockPwdPromptOpen(true);
                return;
              }
              const nextLock = !manualLocked;
              setManualLocked(nextLock);
              if (nextLock) {
                setVerDropdownOpen(false);
                setSuggestBox(null);
              }
              triggerAutoSave(lines, title, versionIdx, nextLock);
              showToast(
                nextLock
                  ? 'Script locked in full Read-Only mode'
                  : 'Script unlocked for editing',
                'success'
              );
            }}
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border transition-colors ${
              !canLockUnlockScreenplay
                ? 'bg-[#FFEBE6] text-[#DE350B] border-[#FFBDAD] opacity-75 cursor-not-allowed'
                : locked
                  ? 'bg-[#FFEBE6] text-[#DE350B] border-[#FFBDAD] cursor-pointer'
                  : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#0052CC] cursor-pointer'
            }`}
          >
            {locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">
              {!canLockUnlockScreenplay
                ? locked
                  ? 'Locked'
                  : 'Lock Restricted'
                : locked
                  ? 'Unlock Script'
                  : 'Lock Script'}
            </span>
          </button>
        </div>
      </div>

      {/* DESKTOP TOOLBAR ROW 2: Scene Nav Toggle + Element Selector + Draft & Version + Page Count + Zoom */}
      <div className="hidden md:flex h-10 bg-[var(--bg-mid)] border-b border-[var(--border)] items-center px-3 gap-2 shrink-0 overflow-x-auto relative z-10">
        {/* Scene Navigation Open / Close Toggle */}
        <button
          type="button"
          onClick={() => setSceneNavOpen((s) => !s)}
          title={sceneNavOpen ? 'Close Scene Navigation' : 'Open Scene Navigation'}
          className={`flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded border transition-colors cursor-pointer whitespace-nowrap ${
            sceneNavOpen
              ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
              : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:border-[#0052CC]'
          }`}
        >
          {sceneNavOpen ? (
            <PanelLeftClose className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftOpen className="w-3.5 h-3.5" />
          )}
          <span>Scenes ({scenes.length})</span>
        </button>

        <div className="w-px h-5 bg-[var(--border)]" />

        <div className="flex items-center gap-1">
          {(
            [
              ['scene', 'Scene'],
              ['action', 'Action'],
              ['character', 'Character'],
              ['dialogue', 'Dialogue'],
              ['parenthetical', 'Parenthetical'],
              ['transition', 'Transition'],
              ['note', 'Note'],
              ['none', 'No Format'],
            ] as [ScreenplayElementType, string][]
          ).map(([elKey, label], idx) => (
            <button
              key={elKey}
              type="button"
              disabled={locked}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setElement(elKey)}
              title={`Ctrl+${idx + 1}`}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                activeType === elKey
                  ? 'bg-[#0052CC] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] hover:bg-[var(--bg-hover)]'
              } ${elKey === 'none' ? 'border border-dashed border-[var(--border)]' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-[var(--border)]" />

        {/* Draft Color & Version Popover Trigger (Stays Closed Until Clicked; Auto-Closes When Color & Version Chosen) */}
        <div className="relative shrink-0" ref={verDropdownRef}>
          <button
            type="button"
            disabled={locked}
            onClick={() => {
              if (locked) return;
              setVerDropdownOpen((v) => {
                const next = !v;
                if (next) {
                  setPickedColorInOpen(false);
                  setPickedVerInOpen(false);
                }
                return next;
              });
            }}
            title="Choose Draft Color & Version"
            className="flex items-center gap-2 text-xs font-semibold px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt)] hover:border-[#2684FF] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <span className="text-[11px] font-bold text-[var(--txt-2)]">Draft</span>
            <span
              className="text-[10.5px] font-extrabold px-2 py-0.5 rounded border tabular-nums"
              style={{
                background: currentVersion.color,
                color: currentVersion.cardText,
                borderColor: currentVersion.borderColor,
              }}
            >
              Version {versionNumber}
            </span>
            <ChevronDown className="w-3 h-3 text-[var(--txt-3)]" />
          </button>

          {verDropdownOpen && !locked && (
            <div className="fixed mt-1.5 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-2xl p-3.5 z-50 flex items-stretch gap-4 min-w-[300px]">
              {/* Left Side: Draft Color Swatches Only */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-2">
                  Draft Color
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {SP_VERSIONS.map((v, i) => (
                    <button
                      key={v.code}
                      type="button"
                      aria-label={`Select draft color ${i + 1}`}
                      onClick={() => {
                        setVersionIdx(i);
                        setPickedColorInOpen(true);
                        triggerAutoSave(
                          lines,
                          title,
                          i,
                          locked,
                          outlineText,
                          scratchText,
                          nextId,
                          versionNumber
                        );
                        showToast('Draft color updated', 'success');
                        if (pickedVerInOpen) {
                          setVerDropdownOpen(false);
                        }
                      }}
                      className={`w-9 h-7 rounded-md border transition-all cursor-pointer flex items-center justify-center ${
                        i === versionIdx
                          ? 'ring-2 ring-offset-1 ring-[#0052CC] scale-105'
                          : 'hover:scale-105'
                      }`}
                      style={{
                        background: v.color,
                        borderColor: v.borderColor,
                      }}
                    >
                      {i === versionIdx && (
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ background: v.cardText }}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="w-px bg-[var(--border)]" />

              {/* Right Side: Version (+ and - and Number) + Done Button */}
              <div className="flex flex-col justify-between min-w-[130px]">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-2">
                    Version
                  </div>
                  <div className="flex items-center gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg p-1 justify-between">
                    <button
                      type="button"
                      aria-label="Decrease version in menu"
                      onClick={() => handleStepVersion(-1)}
                      disabled={versionNumber <= 1}
                      className="w-7 h-7 rounded-md bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt)] hover:border-[#0052CC] hover:text-[#0052CC] disabled:opacity-35 font-bold text-sm flex items-center justify-center cursor-pointer"
                    >
                      &minus;
                    </button>
                    <span className="font-display font-extrabold text-sm text-[var(--txt)] px-2 tabular-nums">
                      {versionNumber}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase version in menu"
                      onClick={() => handleStepVersion(1)}
                      className="w-7 h-7 rounded-md bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt)] hover:border-[#0052CC] hover:text-[#0052CC] font-bold text-sm flex items-center justify-center cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Preview + Done Button */}
                <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex flex-col gap-2">
                  <span
                    className="inline-flex items-center justify-center text-[11px] font-extrabold px-2.5 py-1 rounded-md border shadow-2xs tabular-nums"
                    style={{
                      background: currentVersion.color,
                      color: currentVersion.cardText,
                      borderColor: currentVersion.borderColor,
                    }}
                  >
                    Version {versionNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => setVerDropdownOpen(false)}
                    className="w-full py-1 px-2.5 rounded-md bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Page Count Badge */}
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] tabular-nums whitespace-nowrap">
          {pages.length} pg
        </span>

        {/* Keyboard Navigation Hint */}
        <span className="hidden 2xl:inline-block text-[11px] text-[var(--txt-3)] ml-1 whitespace-nowrap">
          Use &uarr; / &darr; arrow keys to navigate lines
        </span>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(50, z - 10))}
            className="w-6 h-6 rounded border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] flex items-center justify-center text-sm font-bold cursor-pointer"
          >
            &minus;
          </button>
          <input
            type="range"
            aria-label="Zoom percentage"
            min={50}
            max={150}
            step={5}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-20 accent-[#0052CC] cursor-pointer"
          />
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(150, z + 10))}
            className="w-6 h-6 rounded border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] flex items-center justify-center text-sm font-bold cursor-pointer"
          >
            +
          </button>
          <span className="text-[11px] font-semibold text-[var(--txt-2)] w-9 text-right tabular-nums">
            {zoom}%
          </span>
        </div>
      </div>

      {/* FIND & REPLACE + RENAME CHARACTER EVERYWHERE BAR */}
      {findPanelOpen && (
        <div className="bg-[var(--bg-mid)] border-b border-[#2684FF]/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xs z-10">
          {/* Mode Switcher */}
          <div className="flex items-center gap-1 bg-[var(--bg-subtle)] p-1 rounded-lg border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setFindTab('find')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                findTab === 'find'
                  ? 'bg-[#0052CC] text-white'
                  : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              Find &amp; Replace
            </button>
            <button
              type="button"
              onClick={() => setFindTab('rename')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                findTab === 'rename'
                  ? 'bg-[#0052CC] text-white'
                  : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Rename Character Everywhere
            </button>
          </div>

          {findTab === 'find' ? (
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1">
                <Search className="w-3.5 h-3.5 text-[var(--txt-3)]" />
                <input
                  type="text"
                  aria-label="Find in screenplay"
                  value={findQuery}
                  onChange={(e) => {
                    setFindQuery(e.target.value);
                    setActiveMatchIdx(0);
                  }}
                  placeholder="Find text in script…"
                  className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-40"
                />
                {findQuery.trim() && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded tabular-nums"
                    style={
                      searchResult.totalCount > 0
                        ? { background: '#DEEBFF', color: '#0052CC' }
                        : { background: '#DFE1E6', color: '#172B4D' }
                    }
                  >
                    {searchResult.matches.length > 0
                      ? `${activeMatchIdx + 1}/${searchResult.matches.length} lines (${searchResult.totalCount})`
                      : '0 matches'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous match"
                  onClick={() => handleNavigateMatch(-1)}
                  disabled={searchResult.matches.length === 0}
                  className="p-1.5 rounded border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Next match"
                  onClick={() => handleNavigateMatch(1)}
                  disabled={searchResult.matches.length === 0}
                  className="p-1.5 rounded border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:border-[#0052CC] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>

              <input
                type="text"
                aria-label="Replace with"
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
                placeholder="Replace with…"
                className="bg-[var(--bg-input)] border border-[var(--border)] focus:border-[#2684FF] rounded-lg px-2.5 py-1 text-xs text-[var(--txt)] outline-none w-40"
              />

              <button
                type="button"
                onClick={handleReplaceSingle}
                disabled={searchResult.totalCount === 0}
                className="px-2.5 py-1 rounded-md border border-[#B3D4FF] bg-[#DEEBFF] text-[#0052CC] text-xs font-bold hover:brightness-95 disabled:opacity-40 cursor-pointer"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={handleReplaceAll}
                disabled={searchResult.totalCount === 0}
                className="px-2.5 py-1 rounded-md bg-[#0052CC] text-white text-xs font-bold hover:bg-[#0747A6] disabled:opacity-40 cursor-pointer"
              >
                Replace All
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)]">
                  Character:
                </span>
                <select
                  aria-label="Select character to rename"
                  value={renameOldChar}
                  onChange={(e) => setRenameOldChar(e.target.value)}
                  className="bg-[var(--bg-input)] border border-[var(--border)] focus:border-[#2684FF] rounded-lg px-2.5 py-1 text-xs font-bold text-[var(--txt)] outline-none"
                >
                  {uniqueCharacters.length === 0 ? (
                    <option value="">No character cues yet</option>
                  ) : (
                    uniqueCharacters.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <span className="text-xs text-[var(--txt-3)]">&rarr;</span>

              <input
                type="text"
                aria-label="New character name"
                value={renameNewChar}
                onChange={(e) => setRenameNewChar(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameCharacterEverywhere();
                }}
                placeholder="New character name (e.g. CAPTAIN MERCER)"
                className="bg-[var(--bg-input)] border border-[var(--border)] focus:border-[#2684FF] rounded-lg px-2.5 py-1 text-xs text-[var(--txt)] outline-none w-56"
              />

              <button
                type="button"
                onClick={handleRenameCharacterEverywhere}
                disabled={!renameOldChar.trim() || !renameNewChar.trim()}
                className="px-3 py-1 rounded-md bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Rename Character Everywhere
              </button>

              <span className="text-[11px] text-[var(--txt-3)] hidden xl:inline">
                Updates all Character cues (including V.O./O.S.) and Action/Dialogue mentions
              </span>
            </div>
          )}

          <button
            type="button"
            aria-label="Close Find and Rename bar"
            onClick={() => setFindPanelOpen(false)}
            className="p-1 rounded-md text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* COMPARE DRAFTS / LIVE REVISION DIFF BAR */}
      {compareDraftOpen && (
        <div className="bg-[var(--bg-mid)] border-b border-[#2684FF]/40 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0 z-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0052CC]">
              <GitCompare className="w-4 h-4" />
              Live Revision Diff &amp; Compare Drafts
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-[var(--txt-2)]">
                Baseline Draft:
              </span>
              <select
                aria-label="Select baseline draft to compare"
                value={String(compareTargetScriptId)}
                onChange={(e) => {
                  const val = e.target.value;
                  setCompareTargetScriptId(val === 'initial' ? 'initial' : Number(val));
                }}
                className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-1 text-xs font-bold text-[var(--txt)] outline-none"
              >
                <option value="initial">Session Opening Baseline ({title})</option>
                {otherProjectScripts.map((sp) => (
                  <option key={sp.id} value={String(sp.id)}>
                    {sp.name} (v{sp.versionNumber || 1} &bull; {sp.version})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded bg-[#E3FCEF] text-[#006644]">
                +{draftComparison.addedLineIds.length} Added
              </span>
              <span className="px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                ~{draftComparison.changedLineIds.length} Modified (*)
              </span>
              <span className="px-2 py-0.5 rounded bg-[#FFEBE6] text-[#DE350B]">
                &minus;{draftComparison.removedCount} Removed
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCompareDraftOpen(false)}
            className="p-1 rounded text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* READ-ONLY BANNER WHEN SCRIPT IS LOCKED, PROJECT FROZEN, OR GUEST USER */}
      {locked && (
        <div className="bg-[#FFEBE6] border-b border-[#FFBDAD] px-4 py-1.5 flex items-center justify-between text-xs font-semibold text-[#DE350B] shrink-0">
          <div className="flex items-center gap-2">
            {isGuestUser ? (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isGuestUser
                ? '100% Strict Guest Read-Only Mode — Editing, text copying, printing, importing, and exporting are completely disabled.'
                : projectFrozen
                ? 'Project Frozen by Master Admin — This project is currently locked in Read-Only mode for all users.'
                : !canEditScreenplay
                ? 'Read-Only Mode — Your account permission (Level 1 / Level 2) only allows viewing this screenplay.'
                : 'Read-Only Mode — This screenplay is locked and uneditable. Unlock the script to make changes.'}
            </span>
          </div>
          {canLockUnlockScreenplay && manualLocked && (
            <button
              type="button"
              onClick={() => {
                if (manualLocked && script.pwd) {
                  setUnlockPwdInput('');
                  setUnlockPwdError('');
                  setUnlockPwdPromptOpen(true);
                  return;
                }
                setManualLocked(false);
                triggerAutoSave(lines, title, versionIdx, false);
                showToast('Script unlocked for editing', 'success');
              }}
              className="px-2.5 py-0.5 rounded bg-[#DE350B] text-white text-[11px] font-bold hover:bg-[#BF2600] cursor-pointer"
            >
              Unlock Script
            </button>
          )}
        </div>
      )}

      {/* EDITOR BODY: Scene Nav + A4 Pages + Outline Drawer */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Scene Navigator with Smooth Desktop Rail Glide and Drag-and-Drop Scene Reordering (Desktop >= 768px) */}
        <div
          className={`hidden md:flex fs-rail-glide shrink-0 bg-[var(--bg-mid)] border-r border-[var(--border)] flex-col overflow-hidden ${
            sceneNavOpen ? 'w-60' : 'w-9 items-center py-3 gap-2'
          }`}
        >
        {sceneNavOpen ? (
          <div className="flex flex-col flex-1 min-h-0 w-60 overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] block">
                  Scenes
                </span>
                <span className="text-[10px] text-[var(--txt-3)]">
                  {locked ? 'Read-only view' : 'Drag or use arrows to reorder'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#DFE1E6] text-[#172B4D] tabular-nums">
                  {scenes.length}
                </span>
                <button
                  type="button"
                  aria-label="Close Scene Navigation"
                  title="Close Scene Navigation"
                  onClick={() => setSceneNavOpen(false)}
                  className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                >
                  <PanelLeftClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {scenes.length === 0 ? (
              <div className="text-xs text-[var(--txt-3)] text-center py-8 px-2">
                Add a Scene Heading to navigate and reorder scenes here.
              </div>
            ) : (
              scenes.map((sc, idx) => {
                const isActiveScene = activeSceneId === sc.id;
                const isDragging = draggedSceneIdx === idx;
                const isDragOver = dragOverSceneIdx === idx && draggedSceneIdx !== idx;

                return (
                  <div
                    key={sc.id}
                    draggable={!locked}
                    onDragStart={(e) => {
                      setDraggedSceneIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(idx));
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverSceneIdx !== idx) {
                        setDragOverSceneIdx(idx);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverSceneIdx === idx) {
                        setDragOverSceneIdx(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const fromRaw = e.dataTransfer.getData('text/plain');
                      const fromIdx =
                        draggedSceneIdx !== null ? draggedSceneIdx : parseInt(fromRaw, 10);
                      setDraggedSceneIdx(null);
                      setDragOverSceneIdx(null);
                      if (!Number.isNaN(fromIdx) && fromIdx !== idx) {
                        handleReorderScenes(fromIdx, idx);
                      }
                    }}
                    onDragEnd={() => {
                      setDraggedSceneIdx(null);
                      setDragOverSceneIdx(null);
                    }}
                    onClick={() => focusLineById(sc.id)}
                    className={`group flex items-center gap-1.5 px-2 py-2 rounded-lg border transition-all cursor-pointer select-none ${
                      isDragging ? 'opacity-45 scale-[0.98]' : 'opacity-100'
                    } ${
                      isDragOver
                        ? 'border-t-2 border-t-[#0052CC] bg-[#DEEBFF]/60'
                        : isActiveScene
                        ? 'bg-[#DEEBFF] border-[#B3D4FF]'
                        : 'bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border-[var(--border-lt)]'
                    }`}
                  >
                    <span
                      title="Drag to reorder scene"
                      className="text-[var(--txt-3)] group-hover:text-[#0052CC] cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] font-bold text-[#0052CC] uppercase tracking-wider tabular-nums">
                        SC {idx + 1}
                      </div>
                      <div className="text-xs font-medium text-[var(--txt)] truncate mt-0.5">
                        {sc.text || '(Untitled Scene)'}
                      </div>
                    </div>

                    {/* Accessible Up/Down Reorder Buttons */}
                    <div className="flex flex-col gap-0.5 opacity-70 group-hover:opacity-100 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move Scene ${idx + 1} up`}
                        title="Move scene up"
                        disabled={idx === 0 || locked}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReorderScenes(idx, idx - 1);
                        }}
                        className="p-0.5 rounded hover:bg-[#0052CC] hover:text-white text-[var(--txt-2)] disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move Scene ${idx + 1} down`}
                        title="Move scene down"
                        disabled={idx === scenes.length - 1 || locked}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReorderScenes(idx, idx + 1);
                        }}
                        className="p-0.5 rounded hover:bg-[#0052CC] hover:text-white text-[var(--txt-2)] disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              aria-label="Open Scene Navigation"
              title="Open Scene Navigation"
              onClick={() => setSceneNavOpen(true)}
              className="p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-card)] text-[var(--txt-2)] hover:text-[#0052CC] hover:border-[#0052CC] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span
              className="text-[10px] font-bold uppercase tracking-widest text-[var(--txt-3)] select-none"
              style={{ writingMode: 'vertical-rl' }}
            >
              Scenes ({scenes.length})
            </span>
          </>
        )}
        </div>

        {/* Center A4 Scroll Canvas (Edge-to-Edge Google Docs Reflow on Mobile < 768px, Floating A4 on Desktop >= 768px) */}
        <div
          data-testid="sp-mobile-canvas"
          className="flex-1 overflow-y-auto overflow-x-hidden md:overflow-x-auto sp-editor-canvas flex justify-center items-start py-0 px-0 md:py-8 md:px-6"
          onClick={() => setSuggestBox(null)}
        >
          <div
            className="w-full md:w-auto flex flex-col items-center gap-0 md:gap-6 sp-pages-print-area transition-transform origin-top"
            style={{ transform: `scale(${zoom / 100})` }}
          >
            {pages.map((pageLines, pageIdx) => (
              <React.Fragment key={pageIdx}>
                {pageIdx > 0 && (
                  <div className="text-[10px] font-bold uppercase tracking-widest px-3 py-0.5 rounded bg-[#172B4D] text-white shadow-sm">
                    Page {pageIdx + 1}
                  </div>
                )}
                <div
                  className="sp-page-card relative overflow-hidden"
                  style={
                    draftEdgeShadow
                      ? {
                          boxShadow: `0 0 0 1.5px ${currentVersion.color}99, 0 8px 32px -2px ${currentVersion.color}66, 0 0 22px 2px ${currentVersion.color}40`,
                        }
                      : undefined
                  }
                >
                  {/* Diagonal Security Watermark Overlay */}
                  {(watermarkEnabled || isGuestUser) && (
                    <div
                      data-testid="screenplay-watermark"
                      className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0 overflow-hidden"
                    >
                      <div
                        className="text-[28px] font-mono font-extrabold uppercase tracking-[0.25em] text-[#172B4D]/[0.07] whitespace-nowrap"
                        style={{ transform: 'rotate(-34deg)' }}
                      >
                        {resolvedCurrentUser.userName} &bull; {resolvedCurrentUser.userId}
                      </div>
                    </div>
                  )}

                  <div className="sp-page-inner relative z-10">
                    {pageLines.map((line) => {
                      const isSearchMatch =
                        findPanelOpen &&
                        findQuery.trim().length > 0 &&
                        searchResult.matches.some((m) => m.lineId === line.id);
                      const isCurrentMatch =
                        isSearchMatch && currentMatchLineId === line.id;

                      // Find any remote collaborators focused on this screenplay line (EXCLUDING myself)
                      const remoteCollabsOnLine = remoteScriptCollaborators.filter(
                        (c) => c.lineId === line.id
                      );

                      // Only other collaborators working on this same screenplay file are displayed on lines
                      const linePresenceBadges = remoteCollabsOnLine.map((rc) => {
                        const spec = getUserTypeLabelAndColors({
                          userName: rc.userName,
                          userId: rc.userId,
                          role: rc.role,
                          accountType: rc.accountType,
                        });
                        return {
                          key: rc.userId,
                          label: spec.label,
                          bgColor: spec.bgColor,
                          textColor: spec.textColor,
                          borderColor: spec.borderColor,
                          dotColor: spec.dotColor,
                          isTyping: Boolean(rc.isTyping),
                        };
                      });

                      const primaryLineBadge = linePresenceBadges[0] || null;

                      const sceneNum =
                        line.type === 'scene' ? sceneNumberMap[line.id] : undefined;
                      const diffInfo = compareDraftOpen
                        ? draftComparison.diffByLineId[line.id]
                        : undefined;
                      const isRevisionChanged =
                        Boolean(line.revisionMark) ||
                        (diffInfo &&
                          (diffInfo.status === 'modified' || diffInfo.status === 'added'));
                      const lineComments = commentsByLineId[line.id] || [];

                      return (
                        <div
                          key={line.id}
                          data-line-id={line.id}
                          onClick={() => {
                            if (focusedLineId !== line.id) {
                              setFocusedLineId(line.id);
                              setActiveType(line.type);
                              broadcastCursorPresence(line.id, false, 0);
                            }
                          }}
                          className={`relative group rounded transition-shadow ${
                            spotlightLineId === line.id ? 'fs-scene-spotlight ' : ''
                          }${
                            isCurrentMatch
                              ? 'ring-2 ring-[#0052CC] bg-[#DEEBFF]/70'
                              : isSearchMatch
                              ? 'bg-[#DEEBFF]/35'
                              : diffInfo?.status === 'added'
                              ? 'bg-[#E3FCEF]/65'
                              : diffInfo?.status === 'modified'
                              ? 'bg-[#DEEBFF]/45'
                              : ''
                          }`}
                          style={
                            primaryLineBadge
                              ? {
                                  boxShadow: `0 0 0 1.5px ${primaryLineBadge.borderColor}, inset 3px 0 0 0 ${primaryLineBadge.borderColor}`,
                                  backgroundColor: `${primaryLineBadge.bgColor}4D`,
                                }
                              : undefined
                          }
                        >
                          {/* Automatic Scene Numbering (Inline inside padding on Mobile <768px, Outer Margin on Desktop >=768px) */}
                          {sceneNum && (
                            <>
                              <span
                                data-testid={`scene-number-left-${line.id}`}
                                className="absolute left-1.5 md:-left-10 top-1 md:top-0.5 font-mono text-xs font-extrabold text-[#172B4D] select-none pointer-events-none"
                              >
                                {sceneNum}
                              </span>
                              <span
                                data-testid={`scene-number-right-${line.id}`}
                                className="absolute right-1.5 md:-right-8 top-1 md:top-0.5 font-mono text-xs font-extrabold text-[#172B4D] select-none pointer-events-none"
                              >
                                {sceneNum}
                              </span>
                            </>
                          )}

                          {/* Industry-Standard Revision Asterisk (*) in Right Margin */}
                          {isRevisionChanged && (
                            <span
                              data-testid={`revision-asterisk-${line.id}`}
                              title={
                                diffInfo?.previousText
                                  ? `Previous: "${diffInfo.previousText}"`
                                  : 'Revised line (*)'
                              }
                              className="absolute right-6 md:-right-12 top-0.5 font-mono text-sm font-extrabold text-[#0052CC] select-none"
                            >
                              *
                            </span>
                          )}

                          {/* Inline Script Notes Count Badge */}
                          {lineComments.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setFocusedLineId(line.id);
                                setCommentsDrawerOpen(true);
                              }}
                              title={`${lineComments.length} script note(s) on this line`}
                              className="absolute left-7 md:-left-16 top-0.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FFAB00] text-[#172B4D] text-[9px] font-extrabold shadow-2xs cursor-pointer"
                            >
                              <MessageSquare className="w-2.5 h-2.5" />
                              {lineComments.length}
                            </button>
                          )}

                          <span className="hidden md:inline absolute -left-24 top-1 text-[9px] font-bold uppercase tracking-wider text-[#6B778C] opacity-0 group-focus-within:opacity-100 pointer-events-none select-none">
                            {SP_TYPES[line.type]?.label}
                          </span>

                          {/* Excel / Google Sheets Style User Type Label on Screenplay Line:
                              Master(username) in Light Green, User(username) in Light Blue, Guest(username) in Light Orange */}
                          {linePresenceBadges.length > 0 && (
                            <div
                              data-testid={`line-cursor-label-${line.id}`}
                              className="absolute -top-3.5 right-1.5 z-10 flex items-center gap-1 pointer-events-none select-none"
                            >
                              {linePresenceBadges.map((b) => (
                                <span
                                  key={b.key}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-t-md rounded-bl-md text-[10px] font-extrabold shadow-xs whitespace-nowrap border"
                                  style={{
                                    backgroundColor: b.bgColor,
                                    color: b.textColor,
                                    borderColor: b.borderColor,
                                  }}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      b.isTyping ? 'animate-ping' : ''
                                    }`}
                                    style={{ backgroundColor: b.dotColor }}
                                  />
                                  <span>{b.label}</span>
                                  {b.isTyping && (
                                    <span className="text-[8.5px] opacity-90 italic">
                                      typing…
                                    </span>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}

                          <textarea
                            ref={(el) => {
                              lineRefs.current[line.id] = el;
                              if (el) {
                                const measureKey = `${line.type}:${line.text}`;
                                if (el.dataset.measuredKey !== measureKey || !el.style.height) {
                                  const canvas = el.closest('.sp-editor-canvas') as HTMLElement | null;
                                  const prevScroll = canvas ? canvas.scrollTop : null;
                                  el.style.height = '0px';
                                  el.style.height = `${el.scrollHeight}px`;
                                  el.dataset.measuredKey = measureKey;
                                  if (canvas && prevScroll !== null && canvas.scrollTop !== prevScroll) {
                                    canvas.scrollTop = prevScroll;
                                  }
                                }
                              }
                            }}
                            className={`sp-line ${isGuestUser ? 'select-none' : ''}`}
                            data-type={line.type}
                            data-id={line.id}
                            value={line.text}
                            rows={1}
                            readOnly={locked}
                            placeholder={
                              line.type === 'scene'
                                ? 'INT. LOCATION - DAY'
                                : line.type === 'character'
                                ? 'CHARACTER NAME'
                                : line.type === 'transition'
                                ? 'CUT TO:'
                                : ''
                            }
                            onClick={(e) => {
                              setFocusedLineId(line.id);
                              setActiveType(line.type);
                              broadcastCursorPresence(
                                line.id,
                                false,
                                e.currentTarget.selectionStart || 0
                              );
                            }}
                            onFocus={(e) => {
                              setFocusedLineId(line.id);
                              setActiveType(line.type);
                              if (!locked && line.type === 'character' && !line.text.trim()) {
                                updateSuggestions(line, line.text, e.currentTarget);
                              }
                              broadcastCursorPresence(
                                line.id,
                                false,
                                e.currentTarget.selectionStart || 0
                              );
                            }}
                            onChange={(e) => {
                              const ta = e.currentTarget;
                              const canvas = ta.closest('.sp-editor-canvas') as HTMLElement | null;
                              const prevScroll = canvas ? canvas.scrollTop : null;
                              ta.style.height = '0px';
                              ta.style.height = `${ta.scrollHeight}px`;
                              if (canvas && prevScroll !== null && canvas.scrollTop !== prevScroll) {
                                canvas.scrollTop = prevScroll;
                              }
                              handleLineChange(line, e.target.value, ta);
                            }}
                            onKeyDown={(e) => handleLineKeyDown(e, line)}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="absolute bottom-4 right-10 font-mono text-xs text-[#6B778C] select-none pointer-events-none tabular-nums">
                    {pageIdx + 1}.
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Right Script Notes & Inline Comments Drawer */}
        {commentsDrawerOpen && (
          <div className="w-72 shrink-0 bg-[var(--bg-mid)] border-l border-[var(--border)] flex flex-col">
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#0052CC]" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)]">
                  Script Notes ({comments.length})
                </span>
              </div>
              <button
                type="button"
                aria-label="Close Script Notes"
                onClick={() => setCommentsDrawerOpen(false)}
                className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isGuestUser && !projectFrozen && (
              <div className="p-3 border-b border-[var(--border)] bg-[var(--bg-card)] space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                  Add Note to Active Line (#{Math.max(1, lines.findIndex((l) => l.id === focusedLineId) + 1)})
                </div>
                <textarea
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  placeholder="Write a timestamped production or story note on this line…"
                  rows={2}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] focus:border-[#0052CC] rounded-lg p-2 text-xs text-[var(--txt)] outline-none resize-none"
                />
                <button
                  type="button"
                  onClick={handleAddInlineComment}
                  disabled={!newCommentText.trim()}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Script Note
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {comments.length === 0 ? (
                <div className="text-xs text-[var(--txt-3)] text-center py-8">
                  No inline script notes yet. Select any screenplay line and add a note above.
                </div>
              ) : (
                comments.map((cmt) => {
                  const lineIdx = lines.findIndex((l) => l.id === cmt.lineId);
                  return (
                    <div
                      key={cmt.id}
                      onClick={() => focusLineById(cmt.lineId)}
                      className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:border-[#0052CC] transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-extrabold text-[#0052CC]">
                          {cmt.authorName} ({cmt.authorUserId})
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                            L{lineIdx >= 0 ? lineIdx + 1 : '?'}
                          </span>
                          {!isGuestUser && !projectFrozen && (
                            <button
                              type="button"
                              aria-label="Delete note"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteInlineComment(cmt.id);
                              }}
                              className="p-0.5 rounded text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[var(--txt)] leading-relaxed">
                        {cmt.text}
                      </p>
                      <div className="text-[9.5px] text-[var(--txt-3)]">
                        {new Date(cmt.createdAt).toLocaleString()}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Right Outline Panel */}
        {outlineOpen && (
          <div className="w-64 shrink-0 bg-[var(--bg-mid)] border-l border-[var(--border)] flex flex-col">
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)]">
                Story Outline
              </span>
              <button
                type="button"
                aria-label="Close outline"
                onClick={() => setOutlineOpen(false)}
                className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 p-3">
              <textarea
                aria-label="Story Outline Notes"
                value={outlineText}
                readOnly={locked}
                disabled={locked}
                onChange={(e) => {
                  if (locked) return;
                  setOutlineText(e.target.value);
                  triggerAutoSave(lines, title, versionIdx, locked, e.target.value, scratchText);
                }}
                placeholder={
                  locked ? 'Script is locked (Read-Only)' : 'Outline your acts and beats here...'
                }
                className="w-full h-full bg-transparent border-none outline-none resize-none text-xs leading-relaxed text-[var(--txt)] disabled:opacity-70"
              />
            </div>
          </div>
        )}

        {/* Autocomplete Floating Dropdown (Characters & Transitions) */}
        {suggestBox && suggestBox.items.length > 0 && (
          <div
            data-testid="screenplay-suggest-box"
            role="listbox"
            aria-label={suggestBox.kind === 'character' ? 'Character Suggestions' : 'Transitions'}
            className="fixed z-[70] bg-[var(--bg-card)] border border-[#2684FF] rounded-lg shadow-xl p-1 min-w-[200px] max-h-60 overflow-y-auto"
            style={{ top: suggestBox.top, left: suggestBox.left }}
          >
            <div className="flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-wider text-[var(--txt-3)] px-2 py-1">
              <span>
                {suggestBox.kind === 'character' ? 'Character Suggestions' : 'Transitions'}
              </span>
              <span className="font-mono normal-case text-[8.5px] opacity-80">
                ↑↓ · Enter
              </span>
            </div>
            {suggestBox.items.map((item, i) => (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={i === suggestBox.highlightIdx}
                onMouseEnter={() =>
                  setSuggestBox((prev) => (prev ? { ...prev, highlightIdx: i } : null))
                }
                onMouseDown={(e) => {
                  e.preventDefault();
                  applySuggestion(suggestBox.lineId, item);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-mono font-bold uppercase cursor-pointer ${
                  i === suggestBox.highlightIdx
                    ? 'bg-[#DEEBFF] text-[#0052CC]'
                    : 'text-[var(--txt)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {/* Floating Scratchpad Button & Panel */}
        <button
          type="button"
          onClick={() => setScratchOpen((s) => !s)}
          title="Scratchpad"
          aria-label="Toggle Scratchpad"
          className="fixed bottom-6 right-6 w-11 h-11 rounded-full bg-[#0052CC] hover:bg-[#0747A6] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer z-30"
        >
          <Edit3 className="w-4 h-4" />
        </button>

        {scratchOpen && (
          <div className="fixed bottom-20 right-6 w-72 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-2xl overflow-hidden z-30 flex flex-col">
            <div className="px-3.5 py-2.5 bg-[#DEEBFF] text-[#0052CC] border-b border-[#B3D4FF] flex items-center justify-between text-xs font-bold">
              <span>Scratchpad {locked ? '(Read-Only)' : ''}</span>
              <button
                type="button"
                aria-label="Close scratchpad"
                onClick={() => setScratchOpen(false)}
                className="cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <textarea
              aria-label="Scratchpad notes"
              value={scratchText}
              readOnly={locked}
              disabled={locked}
              onChange={(e) => {
                if (locked) return;
                setScratchText(e.target.value);
                triggerAutoSave(lines, title, versionIdx, locked, outlineText, e.target.value);
              }}
              placeholder={
                locked
                  ? 'Script is locked (Read-Only)'
                  : 'Quick scene notes, camera lens ideas, reminders...'
              }
              className="p-3 text-xs text-[var(--txt)] bg-transparent border-none outline-none resize-none h-40 leading-relaxed disabled:opacity-70"
            />
          </div>
        )}
      </div>

      {/* GOOGLE DOCS MOBILE SCENES BOTTOM SHEET (< 768px ONLY) */}
      {mobileScenesSheetOpen && (
        <div
          data-testid="sp-mobile-scenes-sheet"
          className="fs-anim-backdrop md:hidden fixed inset-0 bg-black/50 z-50 flex flex-col justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileScenesSheetOpen(false);
          }}
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border-t border-[var(--border)] rounded-t-3xl max-h-[72vh] flex flex-col overflow-hidden shadow-2xl">
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-extrabold text-[var(--txt)]">
                  Document Outline · Scenes ({scenes.length})
                </h3>
                <p className="text-[11px] text-[var(--txt-3)]">
                  Tap any scene heading to jump directly to it
                </p>
              </div>
              <button
                type="button"
                aria-label="Close mobile scenes sheet"
                onClick={() => setMobileScenesSheetOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {scenes.length === 0 ? (
                <div className="text-xs text-[var(--txt-3)] text-center py-8">
                  No scene headings yet.
                </div>
              ) : (
                scenes.map((sc, idx) => (
                  <div
                    key={sc.id}
                    onClick={() => {
                      focusLineById(sc.id);
                      setMobileScenesSheetOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border cursor-pointer ${
                      activeSceneId === sc.id
                        ? 'bg-[#DEEBFF] border-[#2684FF]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0052CC]">
                        Scene {idx + 1}
                      </div>
                      <div className="text-xs font-bold text-[var(--txt)] truncate mt-0.5">
                        {sc.text || '(Untitled Scene)'}
                      </div>
                    </div>
                    {!locked && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderScenes(idx, idx - 1);
                          }}
                          className="p-1.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt-2)] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === scenes.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderScenes(idx, idx + 1);
                          }}
                          className="p-1.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[var(--txt-2)] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* GOOGLE DOCS MOBILE TOOLS & MORE SHEET (< 768px ONLY) */}
      <MobileBottomDrawer
        open={mobileMoreSheetOpen}
        onClose={() => setMobileMoreSheetOpen(false)}
        testId="sp-mobile-more-sheet"
        ariaLabel="Screenplay Tools & Options"
        usePortal={false}
      >
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-extrabold text-[var(--txt)]">
                  Screenplay Tools &amp; Options
                </h3>
                <p className="text-[11px] text-[var(--txt-3)]">
                  Draft color, version, notes, outline, and export
                </p>
              </div>
              <button
                type="button"
                aria-label="Close mobile options sheet"
                onClick={() => setMobileMoreSheetOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-2)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto">
              {/* Draft Color & Version */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-3)] mb-2">
                  Draft Color &amp; Revision Version (v{versionNumber})
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {SP_VERSIONS.map((v, i) => (
                    <button
                      key={v.code}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        setVersionIdx(i);
                        triggerAutoSave(
                          lines,
                          title,
                          i,
                          locked,
                          outlineText,
                          scratchText,
                          nextId,
                          versionNumber
                        );
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-extrabold border ${
                        i === versionIdx ? 'ring-2 ring-[#0052CC]' : ''
                      }`}
                      style={{
                        background: v.color,
                        color: v.cardText,
                        borderColor: v.borderColor,
                      }}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Grid */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreSheetOpen(false);
                    setCompareDraftOpen((v) => !v);
                  }}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)]"
                >
                  <GitCompare className="w-4 h-4 text-[#0052CC]" />
                  <span>Compare Drafts</span>
                </button>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    handleToggleLockSceneNumbers();
                    setMobileMoreSheetOpen(false);
                  }}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] disabled:opacity-40"
                >
                  <Hash className="w-4 h-4 text-[#0052CC]" />
                  <span>{sceneNumbersLocked ? 'Scene # Locked' : 'Lock Scene #'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreSheetOpen(false);
                    setCommentsDrawerOpen((c) => !c);
                  }}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)]"
                >
                  <MessageSquare className="w-4 h-4 text-[#0052CC]" />
                  <span>Notes ({comments.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreSheetOpen(false);
                    setOutlineOpen((o) => !o);
                  }}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)]"
                >
                  <AlignLeft className="w-4 h-4 text-[#0052CC]" />
                  <span>Story Outline</span>
                </button>
                {canExportScreenplay && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreSheetOpen(false);
                      setExportModalOpen(true);
                    }}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-[#0052CC] text-white text-xs font-bold"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Script</span>
                  </button>
                )}
                {canEditScreenplay && (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      setMobileMoreSheetOpen(false);
                      setTitlePageOpen(true);
                    }}
                    className="flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--txt)] disabled:opacity-40"
                  >
                    <FileText className="w-4 h-4 text-[#0052CC]" />
                    <span>Title Page</span>
                  </button>
                )}
              </div>
            </div>
      </MobileBottomDrawer>

      {/* TITLE PAGE MODAL */}
      {titlePageOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTitlePageOpen(false);
          }}
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
            <MobileSheetHandle />
            <h3 className="font-display text-lg font-bold text-[var(--txt)] mb-4">
              Screenplay Title Page
            </h3>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Script Title
                </label>
                <input
                  type="text"
                  value={tpTitle}
                  onChange={(e) => setTpTitle(e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Written By
                </label>
                <input
                  type="text"
                  value={tpAuthor}
                  onChange={(e) => setTpAuthor(e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Based On
                </label>
                <input
                  type="text"
                  value={tpBasedOn}
                  onChange={(e) => setTpBasedOn(e.target.value)}
                  placeholder="Original Story"
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Version
                </label>
                <input
                  type="text"
                  value={tpDraft}
                  onChange={(e) => setTpDraft(e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={tpDate}
                  onChange={(e) => setTpDate(e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Contact / Studio
                </label>
                <input
                  type="text"
                  value={tpContact}
                  onChange={(e) => setTpContact(e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTitlePageOpen(false)}
                className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInsertTitlePage}
                className="flex-1 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-sm font-semibold cursor-pointer"
              >
                Insert Title Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXPORT MODAL */}
      {exportModalOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExportModalOpen(false);
          }}
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-xl p-6 w-full max-w-sm shadow-2xl max-h-[90vh] overflow-y-auto">
            <MobileSheetHandle />
            <h3 className="font-display text-lg font-bold text-[var(--txt)] mb-1">
              Export Screenplay
            </h3>
            <p className="text-xs text-[var(--txt-3)] mb-4">
              Choose an industry-standard format for your script
            </p>
            <div className="space-y-2">
              {[
                {
                  fmt: 'fountain' as const,
                  title: '.fountain',
                  sub: 'Industry-standard plain text screenplay format',
                  badge: '#DEEBFF',
                  color: '#0052CC',
                },
                {
                  fmt: 'txt' as const,
                  title: '.txt',
                  sub: 'Clean formatted plain text document',
                  badge: '#DFE1E6',
                  color: '#172B4D',
                },
                {
                  fmt: 'json' as const,
                  title: '.json',
                  sub: 'Structured JSON screenplay data (lines, scenes & notes)',
                  badge: '#EAE6FF',
                  color: '#403294',
                },
                {
                  fmt: 'pdf' as const,
                  title: '.pdf (Print View)',
                  sub: 'Print-ready A4 screenplay layout',
                  badge: '#E3FCEF',
                  color: '#006644',
                },
                {
                  fmt: 'docx' as const,
                  title: '.doc / .docx (Microsoft Word)',
                  sub: `1-to-1 A4 Word screenplay (${pages.length} A4 pages)`,
                  badge: '#DEEBFF',
                  color: '#0052CC',
                },
                {
                  fmt: 'rtf' as const,
                  title: '.rtf (Rich Text)',
                  sub: `Standard Rich Text screenplay (${pages.length} A4 pages)`,
                  badge: '#DFE1E6',
                  color: '#172B4D',
                },
              ].map((item) => (
                <button
                  key={item.fmt}
                  type="button"
                  onClick={() => handleExportFormat(item.fmt)}
                  className="w-full flex items-center justify-between p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] transition-colors text-left cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-bold text-[var(--txt)]">{item.title}</div>
                    <div className="text-xs text-[var(--txt-3)]">{item.sub}</div>
                  </div>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded uppercase"
                    style={{ background: item.badge, color: item.color }}
                  >
                    Download
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setExportModalOpen(false)}
              className="w-full mt-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Script Password Unlock Prompt Modal */}
      {unlockPwdPromptOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setUnlockPwdPromptOpen(false);
          }}
        >
          <div className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <MobileSheetHandle />
            <h3 className="font-display text-base font-extrabold text-[var(--txt)] mb-1">
              Unlock Protected Screenplay
            </h3>
            <p className="text-xs text-[var(--txt-3)] mb-4">
              Enter the password for <strong>{title}</strong> to unlock editing.
            </p>
            <input
              type="password"
              value={unlockPwdInput}
              onChange={(e) => {
                setUnlockPwdInput(e.target.value);
                setUnlockPwdError('');
              }}
              placeholder="Enter screenplay password"
              className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#0052CC]"
            />
            {unlockPwdError && (
              <div className="text-xs font-semibold text-[#DE350B] mt-2">
                {unlockPwdError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setUnlockPwdPromptOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--txt-2)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (unlockPwdInput.trim() !== script.pwd) {
                    setUnlockPwdError('Incorrect screenplay password.');
                    return;
                  }
                  setUnlockPwdPromptOpen(false);
                  setManualLocked(false);
                  triggerAutoSave(lines, title, versionIdx, false);
                  showToast('Script unlocked for editing', 'success');
                }}
                className="px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                Unlock Script
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
