import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  CheckCircle2,
  Clock,
  CircleDot,
  Play,
  Link2,
  ExternalLink,
  X,
  RotateCcw,
  Trash2,
  Filter,
  Search,
  FileCheck2,
  AlertCircle,
  Lock,
  LayoutGrid,
  Table as TableIcon,
  Sparkles,
  CheckSquare,
  Square,
  Film,
  FileText,
  Camera,
  MessageSquare,
  ArrowUpRight,
  UserCheck,
  Download,
  Eye,
} from 'lucide-react';
import { MobileThreeDotMenu } from './plan/MobileThreeDotMenu';
import { MobileSheetHandle } from './MotionPrimitives';
import {
  formatActivityDateTime,
  formatActivityDuration,
  computeActivityDurationMs,
  validateCreateActivityInput,
  validateActivityLinkRecordInput,
  createActivityRecorderItem,
  startActivityRecorderItem,
  completeActivityRecorderItem,
  reopenActivityRecorderItemByMaster,
  sanitizeActivityForTeamUserView,
  filterActivityRecordersForView,
  computeMasterActivitySummaryMetrics,
  getUserTypeLabelAndColors,
  buildUnifiedTaskActivityViewList,
  generateStageTaskTemplateItems,
  type ActivityRecorderItem,
  type ActivityRecorderStatus,
  type ActivityLinkRecord,
  type Project,
  type TeamUserAccount,
  type StudioTask,
  type ScreenplayDoc,
  type ModuleRecord,
  type TaskLinkedAsset,
  type TaskSubtaskItem,
  type TaskCommentItem,
  type ProductionTaskTemplateId,
  type ActivitiesAccessScope,
} from '../utils/studioLogic';

interface ActivitiesRecorderPanelProps {
  isMasterAdmin: boolean;
  isGuestUser: boolean;
  activitiesScope?: ActivitiesAccessScope;
  currentUserId: string;
  currentUserName: string;
  projects: Project[];
  teamUsers: TeamUserAccount[];
  activityRecorders: ActivityRecorderItem[];
  tasks?: StudioTask[];
  screenplaysByProject?: Record<string, ScreenplayDoc[]>;
  moduleRecords?: ModuleRecord[];
  onSaveActivityRecorderItem: (item: ActivityRecorderItem) => void;
  onDeleteActivityRecorderItem?: (id: string) => void;
  onNavigateToLinkedAsset?: (asset: TaskLinkedAsset) => void;
  onOpenFullTasksHub?: () => void;
  isFullPageHub?: boolean;
  scopedProjectId?: string;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const STAGE_MODULES: Array<'Write' | 'Breakdown' | 'Visualize' | 'Plan' | 'Shoot'> = [
  'Write',
  'Breakdown',
  'Visualize',
  'Plan',
  'Shoot',
];

const MODULE_DISPLAY_LABEL: Record<string, string> = {
  Write: 'Screenplay',
  Breakdown: 'Breakdown',
  Visualize: 'Visualize',
  Plan: 'Plan & Tasks',
  Shoot: 'Shoot',
};

export const ActivitiesRecorderPanel: React.FC<ActivitiesRecorderPanelProps> = ({
  isMasterAdmin,
  isGuestUser,
  activitiesScope,
  currentUserId,
  currentUserName,
  projects,
  teamUsers,
  activityRecorders,
  tasks = [],
  screenplaysByProject = {},
  moduleRecords = [],
  onSaveActivityRecorderItem,
  onDeleteActivityRecorderItem,
  onNavigateToLinkedAsset,
  onOpenFullTasksHub,
  isFullPageHub = false,
  scopedProjectId,
  showToast,
}) => {
  const isTeamActivityManager = isMasterAdmin || activitiesScope === 'team_manager';
  // Live 1-second tick for Master Admin's running duration view (never shown to Team Users)
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    if (!isMasterAdmin) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [isMasterAdmin]);

  // View Mode: Table / Activity Log vs. Kanban Board
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');

  // Filters
  const [filterUserId, setFilterUserId] = useState<string>('all');
  const [filterProjectId, setFilterProjectId] = useState<string>(scopedProjectId || 'all');
  const [filterStatus, setFilterStatus] = useState<'all' | ActivityRecorderStatus>('all');
  const [filterModule, setFilterModule] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [onlyMyTasks, setOnlyMyTasks] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (scopedProjectId) {
      setFilterProjectId(scopedProjectId);
    }
  }, [scopedProjectId]);

  // Create Task / Activity Modal (`+`)
  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [createProjectId, setCreateProjectId] = useState<string>('');
  const [createDescription, setCreateDescription] = useState<string>('');
  const [createModule, setCreateModule] = useState<'Write' | 'Breakdown' | 'Visualize' | 'Plan' | 'Shoot'>('Plan');
  const [createPriority, setCreatePriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [createInitialStatus, setCreateInitialStatus] = useState<ActivityRecorderStatus>('in_progress');
  const [createAssigneeUid, setCreateAssigneeUid] = useState<string>(currentUserId || 'MASTER-01');
  const [createDueDate, setCreateDueDate] = useState<string>(() =>
    new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10)
  );
  const [createLinkedKind, setCreateLinkedKind] = useState<'none' | 'screenplay' | 'doc' | 'shotlist'>('none');
  const [createLinkedTargetId, setCreateLinkedTargetId] = useState<string>('');
  const [createSubtasksText, setCreateSubtasksText] = useState<string>('');
  const [createError, setCreateError] = useState<string>('');

  // Template Generator Popover
  const [templateMenuOpen, setTemplateMenuOpen] = useState<boolean>(false);

  // Selected Task / Activity Modal (User Complete/View OR Master Full Details Popup)
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [solutionInput, setSolutionInput] = useState<string>('');
  const [draftLinks, setDraftLinks] = useState<ActivityLinkRecord[]>([]);
  const [newSubtaskInput, setNewSubtaskInput] = useState<string>('');
  const [newCommentInput, setNewCommentInput] = useState<string>('');
  const [completeError, setCompleteError] = useState<string>('');

  // "+ Add Record" sub-popup inside Complete Activity modal
  const [addLinkPopupOpen, setAddLinkPopupOpen] = useState<boolean>(false);
  const [newRecordName, setNewRecordName] = useState<string>('');
  const [newRecordUrl, setNewRecordUrl] = useState<string>('');
  const [addLinkError, setAddLinkError] = useState<string>('');

  // Master Admin Reopen Note input
  const [reopenNoteInput, setReopenNoteInput] = useState<string>('');

  // Combine activityRecorders and StudioTasks into one unified list
  const unifiedItems = useMemo(
    () => buildUnifiedTaskActivityViewList(activityRecorders, tasks, projects),
    [activityRecorders, tasks, projects]
  );

  const selectedActivity = useMemo(
    () => unifiedItems.find((a) => a.id === selectedActivityId) || null,
    [unifiedItems, selectedActivityId]
  );

  // Distinct user options for Master filter dropdown & assignee selector
  const userFilterOptions = useMemo(() => {
    const map = new Map<string, { userId: string; userName: string; label: string }>();
    map.set('MASTER-01', {
      userId: 'MASTER-01',
      userName: currentUserName || 'Dhinakaran',
      label: `Master(${currentUserName || 'Dhinakaran'})`,
    });
    (teamUsers || []).forEach((u) => {
      if (!u || !u.userId) return;
      if (u.accountType === 'guest') return;
      const badge = getUserTypeLabelAndColors({
        userName: u.displayName,
        userId: u.userId,
        role: u.role,
        accountType: u.accountType,
      });
      map.set(u.userId.toUpperCase(), {
        userId: u.userId.toUpperCase(),
        userName: badge.cleanUserName,
        label: badge.label,
      });
    });
    (unifiedItems || []).forEach((item) => {
      if (!item || !item.userId) return;
      const uid = item.userId.toUpperCase();
      if (!map.has(uid)) {
        map.set(uid, {
          userId: uid,
          userName: item.userName || uid,
          label: item.userBadgeLabel || `User(${item.userName || uid})`,
        });
      }
    });
    return Array.from(map.values());
  }, [teamUsers, unifiedItems, currentUserName]);

  const filteredItems = useMemo(
    () =>
      filterActivityRecordersForView(unifiedItems, {
        isMasterAdmin: isTeamActivityManager,
        currentUserId,
        filterUserId,
        filterProjectId,
        filterStatus,
        filterModule,
        filterPriority,
        onlyMyTasks,
        searchQuery,
      }),
    [
      unifiedItems,
      isTeamActivityManager,
      currentUserId,
      filterUserId,
      filterProjectId,
      filterStatus,
      filterModule,
      filterPriority,
      onlyMyTasks,
      searchQuery,
    ]
  );

  const masterMetrics = useMemo(
    () => computeMasterActivitySummaryMetrics(filteredItems),
    [filteredItems]
  );

  const userCounts = useMemo(() => {
    const allOwn = filterActivityRecordersForView(unifiedItems, {
      isMasterAdmin: false,
      currentUserId,
      filterStatus: 'all',
    });
    return {
      total: allOwn.length,
      todo: allOwn.filter((i) => i.status === 'todo').length,
      inProgress: allOwn.filter((i) => i.status === 'in_progress').length,
      completed: allOwn.filter((i) => i.status === 'completed').length,
    };
  }, [unifiedItems, currentUserId]);

  // Project assets available for deep-linking in Create Modal
  const availableScriptsForCreateProject = useMemo(
    () => (createProjectId ? screenplaysByProject[createProjectId] || [] : []),
    [screenplaysByProject, createProjectId]
  );

  const availableDocsForCreateProject = useMemo(
    () =>
      createProjectId
        ? (moduleRecords || []).filter(
            (r) => r.projectId === createProjectId && r.category === 'Docs'
          )
        : [],
    [moduleRecords, createProjectId]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (isMasterAdmin && filterUserId !== 'all') count += 1;
    if (filterProjectId !== (scopedProjectId || 'all')) count += 1;
    if (filterStatus !== 'all') count += 1;
    if (filterModule !== 'all') count += 1;
    if (filterPriority !== 'all') count += 1;
    if (onlyMyTasks) count += 1;
    if (searchQuery.trim().length > 0) count += 1;
    return count;
  }, [
    isMasterAdmin,
    filterUserId,
    filterProjectId,
    scopedProjectId,
    filterStatus,
    filterModule,
    filterPriority,
    onlyMyTasks,
    searchQuery,
  ]);

  if (isGuestUser || (!isMasterAdmin && activitiesScope === 'disabled')) {
    return null;
  }

  const handleOpenCreateModal = () => {
    const defaultProjId =
      (scopedProjectId && scopedProjectId !== 'all' ? scopedProjectId : '') ||
      (filterProjectId !== 'all' ? filterProjectId : '') ||
      projects[0]?.id ||
      '';
    setCreateProjectId(defaultProjId);
    setCreateDescription('');
    setCreateModule('Plan');
    setCreatePriority('Medium');
    setCreateInitialStatus('in_progress');
    setCreateAssigneeUid(currentUserId || 'MASTER-01');
    setCreateDueDate(new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10));
    setCreateLinkedKind('none');
    setCreateLinkedTargetId('');
    setCreateSubtasksText('');
    setCreateError('');
    setCreateOpen(true);
  };

  const handleConfirmCreateActivity = () => {
    const proj = projects.find((p) => p.id === createProjectId);
    const chosenUser = userFilterOptions.find(
      (u) => u.userId.toUpperCase() === createAssigneeUid.toUpperCase()
    );
    const resolvedUid = isTeamActivityManager && chosenUser ? chosenUser.userId : currentUserId;
    const resolvedUname = isTeamActivityManager && chosenUser ? chosenUser.userName : currentUserName;

    let linkedAsset: TaskLinkedAsset | null = null;
    if (createLinkedKind === 'screenplay' && createLinkedTargetId) {
      const sp = availableScriptsForCreateProject.find(
        (s) => String(s.id) === String(createLinkedTargetId)
      );
      if (sp && proj) {
        linkedAsset = {
          kind: 'screenplay',
          targetId: String(sp.id),
          targetTitle: sp.name,
          projectId: proj.id,
        };
      }
    } else if (createLinkedKind === 'doc' && createLinkedTargetId) {
      const doc = availableDocsForCreateProject.find(
        (d) => String(d.id) === String(createLinkedTargetId)
      );
      if (doc && proj) {
        linkedAsset = {
          kind: 'doc',
          targetId: String(doc.id),
          targetTitle: doc.title,
          projectId: proj.id,
        };
      }
    } else if (createLinkedKind === 'shotlist' && proj) {
      linkedAsset = {
        kind: 'shotlist',
        targetId: 'shotlist-main',
        targetTitle: `${proj.name} Shot List`,
        projectId: proj.id,
      };
    }

    const parsedSubtasks: TaskSubtaskItem[] = createSubtasksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text, idx) => ({
        id: `sub-${Date.now()}-${idx}`,
        text,
        done: false,
      }));

    const nextTaskKey = `FS-${101 + unifiedItems.length}`;
    const res = createActivityRecorderItem({
      userId: resolvedUid,
      userName: resolvedUname,
      projectId: proj?.id || '',
      projectName: proj?.name || '',
      description: createDescription,
      taskKey: nextTaskKey,
      module: createModule,
      priority: createPriority,
      dueDate: createDueDate,
      initialStatus: createInitialStatus,
      subtasks: parsedSubtasks,
      linkedAsset,
    });
    if (!res.valid || !res.item) {
      setCreateError(res.error);
      return;
    }
    onSaveActivityRecorderItem(res.item);
    setCreateOpen(false);
    setCreateDescription('');
    setCreateError('');
    showToast(
      `Created ${res.item.taskKey} for "${res.item.projectName}" (${
        res.item.status === 'todo' ? 'Queued / To Do' : 'In Progress · Timer Started'
      })`,
      'success'
    );
  };

  const handleLoadStageTemplate = (templateId: ProductionTaskTemplateId) => {
    const targetProj =
      projects.find((p) => p.id === filterProjectId) || projects[0];
    if (!targetProj) {
      showToast('Please create a project first before loading templates.', 'warn');
      return;
    }
    const generated = generateStageTaskTemplateItems(
      templateId,
      { id: targetProj.id, name: targetProj.name },
      { userId: currentUserId || 'MASTER-01', userName: currentUserName || 'Master Admin' },
      unifiedItems.length
    );
    generated.forEach((item) => {
      onSaveActivityRecorderItem(item);
    });
    setTemplateMenuOpen(false);
    showToast(
      `Loaded ${generated.length} production task(s) into "${targetProj.name}"!`,
      'success'
    );
  };

  const handleStartQueuedTask = (item: ActivityRecorderItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const started = startActivityRecorderItem(item);
    onSaveActivityRecorderItem(started);
    showToast(
      `Started ${started.taskKey || 'Task'} · Now In Progress!`,
      'success'
    );
  };

  const handleClearAllFilters = () => {
    setFilterUserId('all');
    setFilterProjectId(scopedProjectId || 'all');
    setFilterStatus('all');
    setFilterModule('all');
    setFilterPriority('all');
    setOnlyMyTasks(false);
    setSearchQuery('');
  };

  const handleExportActivitiesCsv = () => {
    if (isGuestUser) {
      showToast('Guest Read-Only Mode: Exporting is disabled.', 'warn');
      return;
    }
    const esc = (v: unknown) => {
      const s = String(v ?? '').replace(/"/g, '""');
      return /[",\n]/.test(s) ? `"${s}"` : s;
    };
    const headers = [
      'Task Key',
      'Project',
      'Stage',
      'Priority',
      'Status',
      'Assignee',
      'Description',
      'Due Date',
      'Solution',
    ];
    const rows = filteredItems.map((it) => [
      it.taskKey || '',
      it.projectName || '',
      it.module || '',
      it.priority || 'Medium',
      it.status,
      it.userName || it.userId || '',
      it.description || '',
      it.dueDate || '',
      it.solution || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FilmStudio_Tasks_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredItems.length} task(s) to CSV`, 'success');
  };

  const renderMobileCardOptionsMenu = (rawItem: ActivityRecorderItem) => {
    const isDone = rawItem.status === 'completed';
    const isTodo = rawItem.status === 'todo';
    const canDeleteThis = Boolean(isMasterAdmin && onDeleteActivityRecorderItem);
    return (
      <div
        className="md:hidden shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <MobileThreeDotMenu
          size="sm"
          testId={`task-card-mobile-menu-${rawItem.id}`}
          title={rawItem.taskKey ? `${rawItem.taskKey} · ${rawItem.projectName}` : rawItem.projectName}
          subtitle={rawItem.description}
          ariaLabel={`Actions for ${rawItem.taskKey || rawItem.description}`}
          items={[
            {
              id: 'start-task',
              label: 'Start Task & Timer',
              sublabel: 'Move from To Do to In Progress',
              icon: <Play className="w-4 h-4 text-[#0052CC]" />,
              tone: 'primary',
              hidden: !isTodo || isGuestUser,
              onClick: () => handleStartQueuedTask(rawItem),
            },
            {
              id: 'open-complete-or-details',
              label: isDone
                ? 'View Completed Details'
                : isTodo
                ? 'View / Edit Task Details'
                : 'Complete / Update Details',
              sublabel: isDone
                ? 'Review solution, links & history'
                : 'Open checklist, solution & links',
              icon: isDone ? (
                <Eye className="w-4 h-4 text-[#006644]" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#0052CC]" />
              ),
              tone: !isDone && !isTodo ? 'primary' : 'default',
              onClick: () => handleOpenActivityModal(rawItem),
            },
            {
              id: 'open-linked-asset',
              label: `Open Linked: ${rawItem.linkedAsset?.targetTitle || 'Asset'}`,
              sublabel: rawItem.linkedAsset?.kind
                ? `Jump directly to ${rawItem.linkedAsset.kind}`
                : undefined,
              icon: <ExternalLink className="w-4 h-4 text-[#0052CC]" />,
              hidden: !rawItem.linkedAsset || !onNavigateToLinkedAsset,
              separatorBefore: true,
              onClick: () => {
                if (rawItem.linkedAsset && onNavigateToLinkedAsset) {
                  onNavigateToLinkedAsset(rawItem.linkedAsset);
                }
              },
            },
            {
              id: 'delete-task',
              label: 'Delete Task / Activity',
              icon: <Trash2 className="w-4 h-4" />,
              tone: 'danger',
              hidden: !canDeleteThis,
              onClick: () => {
                if (onDeleteActivityRecorderItem) {
                  onDeleteActivityRecorderItem(rawItem.id);
                }
              },
            },
          ]}
        />
      </div>
    );
  };

  const handleOpenActivityModal = (item: ActivityRecorderItem) => {
    setSelectedActivityId(item.id);
    setSolutionInput(item.solution || '');
    setDraftLinks(Array.isArray(item.completedLinks) ? [...item.completedLinks] : []);
    setNewSubtaskInput('');
    setNewCommentInput('');
    setCompleteError('');
    setAddLinkPopupOpen(false);
    setNewRecordName('');
    setNewRecordUrl('');
    setAddLinkError('');
    setReopenNoteInput('');
  };

  const handleToggleSubtask = (item: ActivityRecorderItem, subtaskId: string) => {
    const nextSubtasks = (item.subtasks || []).map((st) =>
      st.id === subtaskId ? { ...st, done: !st.done } : st
    );
    const updated: ActivityRecorderItem = {
      ...item,
      subtasks: nextSubtasks,
      updatedAtMs: Date.now(),
    };
    onSaveActivityRecorderItem(updated);
  };

  const handleAddSubtaskInModal = () => {
    if (!selectedActivity || !newSubtaskInput.trim()) return;
    const newSt: TaskSubtaskItem = {
      id: `sub-${Date.now()}`,
      text: newSubtaskInput.trim(),
      done: false,
    };
    const updated: ActivityRecorderItem = {
      ...selectedActivity,
      subtasks: [...(selectedActivity.subtasks || []), newSt],
      updatedAtMs: Date.now(),
    };
    onSaveActivityRecorderItem(updated);
    setNewSubtaskInput('');
  };

  const handleAddCommentInModal = () => {
    if (!selectedActivity || !newCommentInput.trim()) return;
    const badge = getUserTypeLabelAndColors({
      userName: currentUserName,
      userId: currentUserId,
      role: isMasterAdmin ? 'Master Admin' : 'Team Member',
      accountType: 'team',
    });
    const newComment: TaskCommentItem = {
      id: `cmt-${Date.now()}`,
      authorName: currentUserName,
      authorBadge: badge.label,
      text: newCommentInput.trim(),
      createdAtIso: new Date().toISOString(),
    };
    const updated: ActivityRecorderItem = {
      ...selectedActivity,
      comments: [...(selectedActivity.comments || []), newComment],
      updatedAtMs: Date.now(),
    };
    onSaveActivityRecorderItem(updated);
    setNewCommentInput('');
  };

  const handleOpenAddLinkPopup = () => {
    setNewRecordName('');
    setNewRecordUrl('');
    setAddLinkError('');
    setAddLinkPopupOpen(true);
  };

  const handleQuickAttachLinkedAssetAsRecord = () => {
    if (!selectedActivity?.linkedAsset) return;
    const la = selectedActivity.linkedAsset;
    const newRec: ActivityLinkRecord = {
      id: `LNK-${Date.now()}`,
      recordName: `${la.kind.toUpperCase()}: ${la.targetTitle}`,
      linkUrl: `https://filmstudio.workspace/${la.projectId}/${la.kind}/${la.targetId}`,
      addedAtIso: new Date().toISOString(),
    };
    setDraftLinks((prev) => [...prev, newRec]);
    setCompleteError('');
    showToast(`Attached "${la.targetTitle}" to Completed Activity Links!`, 'success');
  };

  const handleConfirmAddLinkRecord = () => {
    const validation = validateActivityLinkRecordInput({
      recordName: newRecordName,
      linkUrl: newRecordUrl,
    });
    if (!validation.valid) {
      setAddLinkError(validation.error);
      return;
    }
    const newRec: ActivityLinkRecord = {
      id: `LNK-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      recordName: validation.normalizedRecordName,
      linkUrl: validation.normalizedLinkUrl,
      addedAtIso: new Date().toISOString(),
    };
    setDraftLinks((prev) => [...prev, newRec]);
    setNewRecordName('');
    setNewRecordUrl('');
    setAddLinkError('');
    setAddLinkPopupOpen(false);
    setCompleteError('');
  };

  const handleRemoveDraftLink = (linkId: string) => {
    setDraftLinks((prev) => prev.filter((l) => l.id !== linkId));
  };

  const handleConfirmCompleteActivity = () => {
    if (!selectedActivity) return;
    const baseItem =
      selectedActivity.status === 'todo'
        ? startActivityRecorderItem(selectedActivity, Date.now() - 60000)
        : selectedActivity;
    const res = completeActivityRecorderItem(baseItem, {
      solution: solutionInput,
      completedLinks: draftLinks,
    });
    if (!res.valid) {
      setCompleteError(res.error);
      return;
    }
    onSaveActivityRecorderItem(res.updatedItem);
    setSelectedActivityId(null);
    showToast(
      `Task ${res.updatedItem.taskKey || ''} marked as Completed!`,
      'success'
    );
  };

  const handleMasterReopenActivity = () => {
    if (!selectedActivity || !isMasterAdmin) return;
    const reopened = reopenActivityRecorderItemByMaster(
      selectedActivity,
      reopenNoteInput
    );
    onSaveActivityRecorderItem(reopened);
    setSelectedActivityId(null);
    showToast(
      `Reopened ${selectedActivity.taskKey || 'activity'} for ${selectedActivity.userBadgeLabel} · Timer resumed from ${formatActivityDuration(reopened.accumulatedDurationMs)}`,
      'success'
    );
  };

  const renderUserBadge = (item: { userId: string; userName: string; userBadgeLabel?: string }) => {
    const spec = getUserTypeLabelAndColors({
      userName: item.userName,
      userId: item.userId,
      role: item.userId === 'MASTER-01' ? 'Master Admin' : 'Team Member',
      accountType: 'team',
    });
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap"
        style={{
          backgroundColor: spec.bgColor,
          color: spec.textColor,
          borderColor: spec.borderColor,
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: spec.dotColor }}
        />
        <span>{item.userBadgeLabel || spec.label}</span>
      </span>
    );
  };

  const renderPriorityPill = (priority?: 'High' | 'Medium' | 'Low') => {
    const p = priority || 'Medium';
    const colors =
      p === 'High'
        ? 'bg-[#FFEBE6] text-[#DE350B] border-[#FFBDAD]'
        : p === 'Low'
        ? 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]'
        : 'bg-[#FFF0B3] text-[#974F0C] border-[#FFE380]';
    return (
      <span
        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase tracking-wider border ${colors}`}
      >
        {p}
      </span>
    );
  };

  const renderLinkedAssetPill = (asset?: TaskLinkedAsset | null) => {
    if (!asset) return null;
    const Icon =
      asset.kind === 'screenplay'
        ? Film
        : asset.kind === 'doc'
        ? FileText
        : Camera;
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onNavigateToLinkedAsset?.(asset);
        }}
        title={`Open linked ${asset.kind}: ${asset.targetTitle}`}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAE6FF] hover:bg-[#403294] text-[#403294] hover:text-white border border-[#C0B6F2] text-[10px] font-bold transition-colors cursor-pointer max-w-[200px]"
      >
        <Icon className="w-3 h-3 shrink-0" />
        <span className="truncate">{asset.targetTitle}</span>
        <ArrowUpRight className="w-2.5 h-2.5 shrink-0" />
      </button>
    );
  };

  const renderStatusPill = (item: ActivityRecorderItem) => {
    if (item.status === 'completed') {
      return (
        <span className="fs-status-pop inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider border bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]">
          <CheckCircle2 className="w-3 h-3" />
          <span>Completed</span>
        </span>
      );
    }
    if (item.status === 'todo') {
      return (
        <span className="fs-status-pop inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider border bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]">
          <CircleDot className="w-3 h-3" />
          <span>To Do</span>
        </span>
      );
    }
    return (
      <span className="fs-status-pop inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider border bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]">
        <Clock className="w-3 h-3 fs-live-pulse" />
        <span>In Progress</span>
      </span>
    );
  };

  return (
    <div
      data-testid="unified-tasks-activities-panel"
      className={`${
        isFullPageHub ? '' : 'mt-2 md:mt-5'
      } p-3 sm:p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-divider)] shadow-xs`}
    >
      {/* ════════════ HEADER BAR ════════════ */}
      <div className="flex items-center justify-between gap-2 sm:gap-2.5 mb-3.5 sm:mb-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
            <span className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[var(--txt-primary)] truncate">
              {isMasterAdmin ? (
                <>
                  <span className="sm:hidden">Tasks &amp; Activities</span>
                  <span className="hidden sm:inline">
                    Master Admin · Unified Tasks &amp; User Activities Recorder
                  </span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">My Tasks &amp; Activities</span>
                  <span className="hidden sm:inline">
                    My Tasks &amp; Activities Recorder
                  </span>
                </>
              )}
            </span>
            <span className="self-start sm:self-auto text-[10px] font-mono px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] font-bold shrink-0 max-w-full truncate">
              {isMasterAdmin
                ? `${filteredItems.length} Record${filteredItems.length !== 1 ? 's' : ''}`
                : `${userCounts.todo} To Do · ${userCounts.inProgress} In Progress · ${userCounts.completed} Completed`}
            </span>
          </div>
          <p className="hidden sm:block text-[11px] text-[var(--txt-muted)] mt-0.5">
            {isMasterAdmin
              ? 'Unified production tasks & live activity timer with Stage, Checklist, Deep-Links, Solution, Start/End Date & Time, and Total Duration'
              : 'Start assigned tasks or record new activities, track your sub-checklist, and submit your Solution & Completed Activity Links'}
          </p>
        </div>

        <div className="ml-auto flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
          {isFullPageHub && (
            <>
              {/* Table vs. Kanban Board View Switcher (Desktop md+ only; Mobile uses ⋮ drawer) */}
              <div className="hidden md:inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5">
                <button
                  type="button"
                  data-testid="tasks-view-mode-table"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    viewMode === 'table'
                      ? 'bg-[#0052CC] text-white shadow-2xs'
                      : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
                  }`}
                  title="Detailed Table & Activity Log View"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Table</span>
                </button>
                <button
                  type="button"
                  data-testid="tasks-view-mode-board"
                  onClick={() => setViewMode('board')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    viewMode === 'board'
                      ? 'bg-[#0052CC] text-white shadow-2xs'
                      : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
                  }`}
                  title="Kanban Board View (To Do / In Progress / Completed)"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Kanban</span>
                </button>
              </div>

              {/* 1-Click Production Stage Templates Dropdown (Desktop md+ only; Mobile uses ⋮ drawer) */}
              <div className="relative hidden md:block">
                <button
                  type="button"
                  data-testid="btn-stage-templates"
                  onClick={() => setTemplateMenuOpen((v) => !v)}
                  className="fs-btn-pop inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-2 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF]/60 hover:bg-[#DEEBFF] text-[#0052CC] text-xs font-bold cursor-pointer whitespace-nowrap"
                  title="Load 1-Click Film Production Task Checklist Templates"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Templates</span>
                </button>
                {templateMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-64 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] shadow-xl p-1.5 z-40">
                    <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                      Load Stage Task Pack
                    </div>
                    {(
                      [
                        {
                          id: 'pre_prod',
                          label: 'Pre-Production Pack (2 Tasks)',
                          sub: 'Story Bible + Scene Breakdown',
                        },
                        {
                          id: 'script_lock',
                          label: 'Script Lock Checklist',
                          sub: 'Lock scenes & export shooting script',
                        },
                        {
                          id: 'visualize_shots',
                          label: 'Visualize & Shot List Pack',
                          sub: 'Camera framing & lens list',
                        },
                        {
                          id: 'shoot_prep',
                          label: 'Shoot Day Prep Pack',
                          sub: 'Call sheet, stripboard & safety',
                        },
                      ] as const
                    ).map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleLoadStageTemplate(tpl.id)}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[var(--txt)]">
                          {tpl.label}
                        </div>
                        <div className="text-[10.5px] text-[var(--txt-3)]">
                          {tpl.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {onOpenFullTasksHub && !isFullPageHub && (
            <button
              type="button"
              data-testid="btn-open-full-tasks-hub"
              onClick={onOpenFullTasksHub}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[#0052CC] text-[var(--txt-2)] hover:text-[#0052CC] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <span>Full Tasks Hub</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="fs-plus-pop flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Create Activity</span>
            <span className="sm:hidden">Activity</span>
          </button>

          {/* Mobile-Only (< 768px) Three-Dot Options Bottom Drawer */}
          <div className="md:hidden shrink-0">
            <MobileThreeDotMenu
              testId="activities-mobile-top-menu"
              title="Tasks & Activities Options"
              subtitle={`${filteredItems.length} task${filteredItems.length === 1 ? '' : 's'} shown${activeFilterCount > 0 ? ` · ${activeFilterCount} filter${activeFilterCount === 1 ? '' : 's'} active` : ''}`}
              ariaLabel="Tasks and Activities options"
              badgeCount={activeFilterCount}
              headerSlot={
                isFullPageHub ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)] flex items-center gap-1">
                        <Filter className="w-3 h-3 text-[#0052CC]" />
                        <span>Filters</span>
                      </span>
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={handleClearAllFilters}
                          className="text-[11px] font-bold text-[#DE350B] hover:underline cursor-pointer"
                        >
                          Clear All ({activeFilterCount})
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Mobile filter by project"
                        value={filterProjectId}
                        onChange={(e) => setFilterProjectId(e.target.value)}
                        className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#0052CC]"
                      >
                        <option value="all">All Projects</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Mobile filter by status"
                        value={filterStatus}
                        onChange={(e) =>
                          setFilterStatus(
                            e.target.value as 'all' | ActivityRecorderStatus
                          )
                        }
                        className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#0052CC]"
                      >
                        <option value="all">All Statuses</option>
                        <option value="todo">To Do / Queued</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>

                      <select
                        aria-label="Mobile filter by stage"
                        value={filterModule}
                        onChange={(e) => setFilterModule(e.target.value)}
                        className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#0052CC]"
                      >
                        <option value="all">All Stages</option>
                        {STAGE_MODULES.map((m) => (
                          <option key={m} value={m}>
                            {MODULE_DISPLAY_LABEL[m] || m}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Mobile filter by priority"
                        value={filterPriority}
                        onChange={(e) => setFilterPriority(e.target.value)}
                        className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#0052CC]"
                      >
                        <option value="all">All Priorities</option>
                        <option value="High">High Priority</option>
                        <option value="Medium">Medium Priority</option>
                        <option value="Low">Low Priority</option>
                      </select>

                      {isMasterAdmin && (
                        <select
                          aria-label="Mobile filter by member"
                          value={filterUserId}
                          onChange={(e) => {
                            setFilterUserId(e.target.value);
                            setOnlyMyTasks(false);
                          }}
                          className="col-span-2 w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#0052CC]"
                        >
                          <option value="all">All Team Members</option>
                          {userFilterOptions.map((u) => (
                            <option key={u.userId} value={u.userId}>
                              {u.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {isMasterAdmin && (
                      <button
                        type="button"
                        onClick={() => setOnlyMyTasks((v) => !v)}
                        className={`w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors border ${
                          onlyMyTasks
                            ? 'bg-[#0052CC] text-white border-[#0052CC]'
                            : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] border-[var(--border)]'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>{onlyMyTasks ? 'Showing Only My Tasks' : 'Filter: Only My Tasks'}</span>
                      </button>
                    )}
                  </div>
                ) : undefined
              }
              items={[
                {
                  id: 'view-table',
                  label: 'Table / Activity Log View',
                  sublabel: 'Compact mobile task cards & timeline',
                  icon: <TableIcon className="w-4 h-4 text-[#0052CC]" />,
                  active: viewMode === 'table',
                  hidden: !isFullPageHub,
                  onClick: () => setViewMode('table'),
                },
                {
                  id: 'view-board',
                  label: 'Kanban Board View',
                  sublabel: 'To Do · In Progress · Completed columns',
                  icon: <LayoutGrid className="w-4 h-4 text-[#0052CC]" />,
                  active: viewMode === 'board',
                  hidden: !isFullPageHub,
                  onClick: () => setViewMode('board'),
                },
                {
                  id: 'tpl-pre-prod',
                  label: 'Template: Pre-Production Pack (2 Tasks)',
                  sublabel: 'Story Bible + Scene Breakdown',
                  icon: <Sparkles className="w-4 h-4 text-[#0052CC]" />,
                  tone: 'primary',
                  separatorBefore: true,
                  hidden: !isFullPageHub || isGuestUser,
                  onClick: () => handleLoadStageTemplate('pre_prod'),
                },
                {
                  id: 'tpl-script-lock',
                  label: 'Template: Script Lock Checklist',
                  sublabel: 'Lock scenes & export shooting script',
                  icon: <Sparkles className="w-4 h-4 text-[#0052CC]" />,
                  hidden: !isFullPageHub || isGuestUser,
                  onClick: () => handleLoadStageTemplate('script_lock'),
                },
                {
                  id: 'tpl-visualize-shots',
                  label: 'Template: Visualize & Shot List Pack',
                  sublabel: 'Camera framing & lens list',
                  icon: <Sparkles className="w-4 h-4 text-[#0052CC]" />,
                  hidden: !isFullPageHub || isGuestUser,
                  onClick: () => handleLoadStageTemplate('visualize_shots'),
                },
                {
                  id: 'tpl-shoot-prep',
                  label: 'Template: Shoot Day Prep Pack',
                  sublabel: 'Call sheet, stripboard & safety',
                  icon: <Sparkles className="w-4 h-4 text-[#0052CC]" />,
                  hidden: !isFullPageHub || isGuestUser,
                  onClick: () => handleLoadStageTemplate('shoot_prep'),
                },
                {
                  id: 'export-csv',
                  label: 'Export Tasks CSV',
                  sublabel: `Download ${filteredItems.length} visible task(s)`,
                  icon: <Download className="w-4 h-4 text-[var(--txt-2)]" />,
                  separatorBefore: isFullPageHub,
                  hidden: isGuestUser,
                  onClick: handleExportActivitiesCsv,
                },
                {
                  id: 'open-full-tasks-hub',
                  label: 'Open Full Tasks Hub',
                  sublabel: 'Board, filters & stage templates',
                  icon: <ArrowUpRight className="w-4 h-4 text-[#0052CC]" />,
                  tone: 'primary',
                  hidden: !onOpenFullTasksHub || isFullPageHub,
                  onClick: () => onOpenFullTasksHub?.(),
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* ════════════ MASTER ADMIN KPI SUMMARY CARDS & FILTERS ════════════ */}
      {isMasterAdmin ? (
        <>
          <div
            className={`grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 ${
              isFullPageHub ? 'mb-3.5 sm:mb-4' : ''
            }`}
          >
            <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                Total Activities
              </div>
              <div className="font-display text-base sm:text-lg font-extrabold text-[var(--txt)] mt-0.5 tabular-nums">
                {masterMetrics.totalCount}
              </div>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                To Do / Queued
              </div>
              <div className="font-display text-base sm:text-lg font-extrabold text-[var(--txt-2)] mt-0.5 tabular-nums">
                {masterMetrics.todoCount}
              </div>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-[#DEEBFF]/40 border border-[#B3D4FF]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0052CC]">
                In Progress
              </div>
              <div className="font-display text-base sm:text-lg font-extrabold text-[#0052CC] mt-0.5 tabular-nums">
                {masterMetrics.inProgressCount}
              </div>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-[#E3FCEF]/50 border border-[#ABF5D1]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#006644]">
                Completed
              </div>
              <div className="font-display text-base sm:text-lg font-extrabold text-[#006644] mt-0.5 tabular-nums">
                {masterMetrics.completedCount}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 p-2.5 sm:p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                Completed Duration
              </div>
              <div className="font-mono text-xs sm:text-sm font-extrabold text-[#0052CC] mt-1 tabular-nums flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span>{masterMetrics.formattedTotalDuration}</span>
                <span className="text-[10.5px] font-normal text-[var(--txt-muted)] whitespace-nowrap">
                  (Avg: {masterMetrics.formattedAvgDuration})
                </span>
              </div>
            </div>
          </div>

          {isFullPageHub && (
            <>
              {/* Mobile Compact Search Strip (< 768px — All filters & view modes live in Header ⋮ Drawer) */}
              <div className="md:hidden flex items-center gap-2 mb-3 pb-2.5 border-b border-[var(--border-divider)]">
                <div className="flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1.5 flex-1">
                  <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                  <input
                    type="text"
                    aria-label="Search activities mobile"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search key, project, description…"
                    className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-full"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear ({activeFilterCount})</span>
                  </button>
                )}
              </div>

              {/* Desktop Master Filter Bar (md+ unchanged) */}
              <div className="hidden md:flex flex-wrap items-center justify-between gap-2 mb-3.5 sm:mb-4 pb-3 border-b border-[var(--border-divider)]">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <div className="hidden sm:flex items-center gap-1 text-xs font-bold text-[var(--txt-2)] mr-1">
                <Filter className="w-3.5 h-3.5 text-[#0052CC]" />
                <span>Filters:</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFilterUserId('all');
                  setFilterProjectId(scopedProjectId || 'all');
                  setFilterStatus('all');
                  setFilterModule('all');
                  setFilterPriority('all');
                  setOnlyMyTasks(false);
                  setSearchQuery('');
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  filterUserId === 'all' &&
                  filterProjectId === (scopedProjectId || 'all') &&
                  filterStatus === 'all' &&
                  filterModule === 'all' &&
                  filterPriority === 'all' &&
                  !onlyMyTasks &&
                  !searchQuery.trim()
                    ? 'bg-[#172B4D] text-white'
                    : 'bg-[var(--bg-subtle)] border border-[var(--border-divider)] text-[var(--txt-2)] hover:border-[#0052CC]'
                }`}
              >
                All ({unifiedItems.length})
              </button>

              <button
                type="button"
                data-testid="filter-my-tasks-btn"
                onClick={() => setOnlyMyTasks((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  onlyMyTasks
                    ? 'bg-[#0052CC] text-white'
                    : 'bg-[var(--bg-subtle)] border border-[var(--border-divider)] text-[var(--txt-2)] hover:border-[#0052CC]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>My Tasks</span>
              </button>

              {/* Filter by User */}
              <select
                aria-label="Filter activities by user"
                value={filterUserId}
                onChange={(e) => {
                  setFilterUserId(e.target.value);
                  setOnlyMyTasks(false);
                }}
                className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#2684FF] max-w-[130px] sm:max-w-none truncate"
              >
                <option value="all">All Users</option>
                {userFilterOptions.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.label}
                  </option>
                ))}
              </select>

              {/* Filter by Project */}
              <select
                aria-label="Filter activities by project"
                value={filterProjectId}
                onChange={(e) => setFilterProjectId(e.target.value)}
                className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#2684FF] max-w-[130px] sm:max-w-none truncate"
              >
                <option value="all">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              {/* Filter by Stage / Module */}
              <select
                aria-label="Filter activities by stage"
                value={filterModule}
                onChange={(e) => setFilterModule(e.target.value)}
                className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#2684FF]"
              >
                <option value="all">All Stages</option>
                {STAGE_MODULES.map((m) => (
                  <option key={m} value={m}>
                    {MODULE_DISPLAY_LABEL[m] || m}
                  </option>
                ))}
              </select>

              {/* Filter by Status */}
              <select
                aria-label="Filter activities by status"
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value as 'all' | ActivityRecorderStatus)
                }
                className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#2684FF]"
              >
                <option value="all">All Statuses</option>
                <option value="todo">To Do / Queued</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {(filterUserId !== 'all' ||
                filterProjectId !== (scopedProjectId || 'all') ||
                filterStatus !== 'all' ||
                filterModule !== 'all' ||
                filterPriority !== 'all' ||
                onlyMyTasks ||
                searchQuery.trim().length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterUserId('all');
                    setFilterProjectId(scopedProjectId || 'all');
                    setFilterStatus('all');
                    setFilterModule('all');
                    setFilterPriority('all');
                    setOnlyMyTasks(false);
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              )}

              <div className="flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1.5 flex-1 sm:w-auto">
                <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                <input
                  type="text"
                  aria-label="Search activities"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search key, project, description, solution…"
                  className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-full sm:w-56"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            </div>
            </>
          )}
        </>
      ) : (
        /* ════════════ TEAM USER KPI CARDS & FILTER BAR (NO START/END/DURATION SHOWN) ════════════ */
        <>
          <div
            className={`grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 ${
              isFullPageHub ? 'mb-3.5 sm:mb-4' : ''
            }`}
          >
            <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                Total Activities
              </div>
              <div className="font-display text-base sm:text-lg font-extrabold text-[var(--txt)] mt-0.5 tabular-nums">
                {userCounts.total}
              </div>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                To Do / Queued
              </div>
              <div className="font-display text-base sm:text-lg font-extrabold text-[var(--txt-2)] mt-0.5 tabular-nums">
                {userCounts.todo}
              </div>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-[#DEEBFF]/40 border border-[#B3D4FF]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0052CC]">
                In Progress
              </div>
              <div className="font-display text-base sm:text-lg font-extrabold text-[#0052CC] mt-0.5 tabular-nums">
                {userCounts.inProgress}
              </div>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-[#E3FCEF]/50 border border-[#ABF5D1]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#006644]">
                Completed
              </div>
              <div className="font-display text-base sm:text-lg font-extrabold text-[#006644] mt-0.5 tabular-nums">
                {userCounts.completed}
              </div>
            </div>
          </div>

          {isFullPageHub && (
            <>
              {/* Mobile Compact Search Strip for Team Users (< 768px — Filters live in Header ⋮ Drawer) */}
              <div className="md:hidden flex items-center gap-2 mb-3 pb-2.5 border-b border-[var(--border-divider)]">
                <div className="flex items-center gap-1.5 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1.5 flex-1">
                  <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                  <input
                    type="text"
                    aria-label="Search my tasks mobile"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search my tasks & activities…"
                    className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-full"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear ({activeFilterCount})</span>
                  </button>
                )}
              </div>

              {/* Desktop Team User Filter Bar (md+ unchanged) */}
              <div className="hidden md:flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-2.5 border-b border-[var(--border-divider)]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilterStatus('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    filterStatus === 'all'
                      ? 'bg-[#172B4D] text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--txt-2)]'
                  }`}
                >
                  All ({userCounts.total})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('todo')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    filterStatus === 'todo'
                      ? 'bg-[#42526E] text-white'
                      : 'bg-[#F4F5F7] text-[#42526E]'
                  }`}
                >
                  To Do ({userCounts.todo})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('in_progress')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    filterStatus === 'in_progress'
                      ? 'bg-[#0052CC] text-white'
                      : 'bg-[#DEEBFF] text-[#0052CC]'
                  }`}
                >
                  In Progress ({userCounts.inProgress})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('completed')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    filterStatus === 'completed'
                      ? 'bg-[#006644] text-white'
                      : 'bg-[#E3FCEF] text-[#006644]'
                  }`}
                >
                  Completed ({userCounts.completed})
                </button>
              </div>

              <div className="flex items-center gap-2">
                {(filterStatus !== 'all' ||
                  filterProjectId !== (scopedProjectId || 'all') ||
                  searchQuery.trim().length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilterStatus('all');
                      setFilterProjectId(scopedProjectId || 'all');
                      setSearchQuery('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear Filters</span>
                  </button>
                )}
                <select
                  aria-label="Filter my activities by project"
                  value={filterProjectId}
                  onChange={(e) => setFilterProjectId(e.target.value)}
                  className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#2684FF]"
                >
                  <option value="all">All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            </>
          )}
        </>
      )}

      {/* ════════════ COMPLETE TRACKING LIST (SHOWN IN FULL TASKS HUB) ════════════ */}
      {isFullPageHub &&
        (viewMode === 'board' ? (
          <div
            data-testid="unified-tasks-kanban-board"
            className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
          >
          {(
            [
              {
                status: 'todo' as const,
                title: 'To Do · Pre-Prod Queue',
                headerBg: 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]',
              },
              {
                status: 'in_progress' as const,
                title: 'In Progress · Active Timer',
                headerBg: 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]',
              },
              {
                status: 'completed' as const,
                title: 'Completed · Verified',
                headerBg: 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]',
              },
            ]
          ).map((col) => {
            const colItems = filteredItems.filter((i) => i.status === col.status);
            return (
              <div
                key={col.status}
                className="flex flex-col rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)] p-3 min-h-[260px]"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[var(--border-divider)]">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${col.headerBg}`}
                  >
                    <span>{col.title}</span>
                  </span>
                  <span className="text-xs font-mono font-bold text-[var(--txt-3)]">
                    {colItems.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2.5 flex-1">
                  {colItems.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-[var(--txt-muted)] border border-dashed border-[var(--border-divider)] rounded-lg">
                      No tasks in {col.title.split('·')[0].trim()}
                    </div>
                  ) : (
                    colItems.map((rawItem) => {
                      const isDone = rawItem.status === 'completed';
                      const isTodo = rawItem.status === 'todo';
                      const durationMs = isMasterAdmin
                        ? computeActivityDurationMs(rawItem, nowMs)
                        : 0;
                      const durationText = isMasterAdmin
                        ? formatActivityDuration(durationMs)
                        : '';
                      const subtasks = rawItem.subtasks || [];
                      const doneSubtasks = subtasks.filter((s) => s.done).length;
                      const linksCount = (rawItem.completedLinks || []).length;

                      return (
                        <div
                          key={rawItem.id}
                          onClick={() => handleOpenActivityModal(rawItem)}
                          className="fs-card-hover p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] transition-all cursor-pointer flex flex-col gap-2 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              {renderPriorityPill(rawItem.priority)}
                              {rawItem.module && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--txt-2)] border border-[var(--border-divider)]">
                                  {MODULE_DISPLAY_LABEL[rawItem.module] || rawItem.module}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {renderUserBadge(rawItem)}
                              {renderMobileCardOptionsMenu(rawItem)}
                            </div>
                          </div>

                          <div className="font-display font-bold text-xs text-[var(--txt)]">
                            {rawItem.projectName}
                          </div>

                          <div className="text-xs text-[var(--txt-2)] line-clamp-2">
                            {rawItem.taskKey ? (
                              <>
                                <span className="font-mono font-extrabold text-[#0052CC]">
                                  {rawItem.taskKey}
                                </span>
                                <span>/{rawItem.description}</span>
                              </>
                            ) : (
                              rawItem.description
                            )}
                          </div>

                          {rawItem.linkedAsset && (
                            <div>{renderLinkedAssetPill(rawItem.linkedAsset)}</div>
                          )}

                          {subtasks.length > 0 && (
                            <div className="flex items-center gap-2 text-[10.5px] font-semibold text-[var(--txt-2)]">
                              <CheckSquare className="w-3 h-3 text-[#0052CC]" />
                              <span>
                                Checklist: {doneSubtasks}/{subtasks.length}
                              </span>
                              <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                                <div
                                  className="h-full bg-[#0052CC] transition-all"
                                  style={{
                                    width: `${Math.round(
                                      (doneSubtasks / subtasks.length) * 100
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          )}

                          <div className="pt-2 border-t border-[var(--border-divider)] flex items-center justify-between gap-2">
                            {isMasterAdmin ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10.5px] font-bold tabular-nums ${
                                  isDone
                                    ? 'bg-[#E3FCEF] text-[#006644]'
                                    : isTodo
                                    ? 'bg-[#F4F5F7] text-[#42526E]'
                                    : 'bg-[#DEEBFF] text-[#0052CC]'
                                }`}
                              >
                                <Clock
                                  className={`w-3 h-3 ${
                                    !isDone && !isTodo ? 'fs-live-pulse' : ''
                                  }`}
                                />
                                <span>
                                  {isTodo
                                    ? 'Not started'
                                    : isDone
                                    ? durationText
                                    : `Running · ${durationText}`}
                                </span>
                              </span>
                            ) : (
                              <span className="text-[10.5px] text-[var(--txt-muted)] flex items-center gap-1">
                                <Link2 className="w-3 h-3 text-[#0052CC]" />
                                <span>{linksCount} Link(s)</span>
                              </span>
                            )}

                            {isTodo ? (
                              <button
                                type="button"
                                onClick={(e) => handleStartQueuedTask(rawItem, e)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[10.5px] font-bold cursor-pointer"
                              >
                                <Play className="w-2.5 h-2.5" />
                                <span>Start Task</span>
                              </button>
                            ) : !isDone ? (
                              <span className="text-[10.5px] font-bold text-[#0052CC]">
                                Complete →
                              </span>
                            ) : (
                              <span className="text-[10.5px] font-bold text-[#006644]">
                                Details →
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : isMasterAdmin ? (
        /* ════════════ MASTER ADMIN TABLE & MOBILE CARDS VIEW ════════════ */
        filteredItems.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-[var(--border-divider)] text-xs text-[var(--txt-muted)]">
            No activity recorders match the current filter. Click{' '}
            <strong>+ Create Activity</strong> to record an activity.
          </div>
        ) : (
          <>
            {/* ── MOBILE CARDS (< md) ── */}
            <div
              data-testid="mobile-master-activities-list"
              className="md:hidden flex flex-col gap-2.5"
            >
              {filteredItems.map((item) => {
                const isDone = item.status === 'completed';
                const isTodo = item.status === 'todo';
                const durationMs = computeActivityDurationMs(item, nowMs);
                const durationText = formatActivityDuration(durationMs);
                const linksCount = (item.completedLinks || []).length;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleOpenActivityModal(item)}
                    className="fs-card-hover fs-anim-item p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)] hover:border-[#2684FF] transition-all cursor-pointer flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {renderUserBadge(item)}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {renderStatusPill(item)}
                        {renderMobileCardOptionsMenu(item)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display font-bold text-xs text-[var(--txt)]">
                        {item.projectName}
                      </div>
                      {renderPriorityPill(item.priority)}
                    </div>

                    <div className="text-xs text-[var(--txt-2)] line-clamp-2">
                      {item.taskKey ? (
                        <>
                          <span className="font-mono font-extrabold text-[#0052CC]">
                            {item.taskKey}
                          </span>
                          <span>/{item.description}</span>
                        </>
                      ) : (
                        item.description
                      )}
                    </div>

                    {item.linkedAsset && (
                      <div>{renderLinkedAssetPill(item.linkedAsset)}</div>
                    )}

                    {(isDone || item.solution) && (
                      <div className="pt-1.5 border-t border-[var(--border-divider)] text-[11px] text-[var(--txt-2)] flex items-center justify-between gap-2">
                        <span className="truncate">
                          <strong className="text-[#006644]">Solution: </strong>
                          {item.solution}
                        </span>
                        {linksCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] text-[10px] font-bold shrink-0">
                            <Link2 className="w-3 h-3" />
                            <span>{linksCount}</span>
                          </span>
                        )}
                      </div>
                    )}

                    <div className="pt-1.5 border-t border-[var(--border-divider)] flex items-center justify-between gap-2 text-[10.5px] font-mono">
                      <span className="text-[var(--txt-muted)] truncate">
                        {isTodo ? 'Queued (Not started)' : formatActivityDateTime(item.startTimeMs)}
                      </span>
                      {isTodo ? (
                        <button
                          type="button"
                          onClick={(e) => handleStartQueuedTask(item, e)}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#0052CC] text-white font-sans font-bold text-[10.5px] cursor-pointer"
                        >
                          <Play className="w-2.5 h-2.5" />
                          <span>Start Task</span>
                        </button>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold tabular-nums shrink-0 ${
                            isDone
                              ? 'bg-[#E3FCEF] text-[#006644]'
                              : 'bg-[#DEEBFF] text-[#0052CC]'
                          }`}
                        >
                          <Clock className={`w-3 h-3 ${!isDone ? 'fs-live-pulse' : ''}`} />
                          <span>{isDone ? durationText : `Running · ${durationText}`}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ── DESKTOP TABLE (md:block) ── */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[980px]">
                <thead>
                  <tr className="border-b border-[var(--border-divider)] text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-muted)]">
                    <th className="py-2.5 pr-3">User</th>
                    <th className="py-2.5 px-2.5">Project &amp; Stage</th>
                    <th className="py-2.5 px-2.5">Task / Activity Description</th>
                    <th className="py-2.5 px-2.5">Solution &amp; Links</th>
                    <th className="py-2.5 px-2.5">Start Date &amp; Time</th>
                    <th className="py-2.5 px-2.5">End Date &amp; Time</th>
                    <th className="py-2.5 px-2.5">Total Duration</th>
                    <th className="py-2.5 pl-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-divider)] text-xs">
                  {filteredItems.map((item) => {
                    const isDone = item.status === 'completed';
                    const isTodo = item.status === 'todo';
                    const durationMs = computeActivityDurationMs(item, nowMs);
                    const durationText = formatActivityDuration(durationMs);
                    const linksCount = (item.completedLinks || []).length;
                    const subtasks = item.subtasks || [];
                    const doneSubtasks = subtasks.filter((s) => s.done).length;

                    return (
                      <tr
                        key={item.id}
                        onClick={() => handleOpenActivityModal(item)}
                        title="Click to open full task & activity details popup"
                        className="fs-anim-item hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      >
                        <td className="py-3 pr-3 align-top">
                          <div className="flex flex-col items-start gap-1">
                            {renderUserBadge(item)}
                          </div>
                        </td>
                        <td className="py-3 px-2.5 align-top whitespace-nowrap">
                          <div className="font-display font-bold text-[var(--txt)]">
                            {item.projectName}
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            {item.module && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--txt-2)] border border-[var(--border-divider)]">
                                {MODULE_DISPLAY_LABEL[item.module] || item.module}
                              </span>
                            )}
                            {renderPriorityPill(item.priority)}
                          </div>
                        </td>
                        <td className="py-3 px-2.5 align-top max-w-[260px]">
                          <div className="line-clamp-2 text-[var(--txt)] font-medium">
                            {item.taskKey ? (
                              <>
                                <span className="font-mono font-extrabold text-[#0052CC]">
                                  {item.taskKey}
                                </span>
                                <span>/{item.description}</span>
                              </>
                            ) : (
                              item.description
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {item.linkedAsset && renderLinkedAssetPill(item.linkedAsset)}
                            {subtasks.length > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border-divider)] text-[10px] font-bold text-[var(--txt-2)]">
                                <CheckSquare className="w-3 h-3 text-[#0052CC]" />
                                <span>
                                  {doneSubtasks}/{subtasks.length}
                                </span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-2.5 align-top max-w-[240px]">
                          {isDone || item.solution ? (
                            <div>
                              <div className="line-clamp-2 text-[var(--txt)]">
                                {item.solution}
                              </div>
                              {linksCount > 0 && (
                                <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] text-[10px] font-bold">
                                  <Link2 className="w-3 h-3" />
                                  <span>
                                    {linksCount} Link{linksCount !== 1 ? 's' : ''}
                                  </span>
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] italic text-[var(--txt-muted)]">
                              {isTodo ? 'Queued to start…' : 'Pending completion…'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2.5 align-top font-mono text-[11px] text-[var(--txt-2)] whitespace-nowrap tabular-nums">
                          {isTodo ? '—' : formatActivityDateTime(item.startTimeMs)}
                        </td>
                        <td className="py-3 px-2.5 align-top font-mono text-[11px] text-[var(--txt-2)] whitespace-nowrap tabular-nums">
                          {isDone ? formatActivityDateTime(item.endTimeMs) : '—'}
                        </td>
                        <td className="py-3 px-2.5 align-top whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            {isTodo ? (
                              <button
                                type="button"
                                onClick={(e) => handleStartQueuedTask(item, e)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold cursor-pointer shadow-2xs"
                              >
                                <Play className="w-3 h-3" />
                                <span>Start Task</span>
                              </button>
                            ) : (
                              <span
                                className={`fs-status-pop inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums ${
                                  isDone
                                    ? 'bg-[#E3FCEF] text-[#006644]'
                                    : 'bg-[#DEEBFF] text-[#0052CC]'
                                }`}
                              >
                                <Clock className={`w-3 h-3 ${!isDone ? 'fs-live-pulse' : ''}`} />
                                <span>{isDone ? durationText : `Running · ${durationText}`}</span>
                              </span>
                            )}
                            {(item.reopenCount || 0) > 0 && (
                              <span className="text-[10px] font-mono font-semibold text-[var(--txt-muted)]">
                                {isDone
                                  ? `Cumulative (${item.reopenCount}x reopened)`
                                  : `Resumed from ${formatActivityDuration(item.accumulatedDurationMs)}`}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pl-2.5 align-top text-right whitespace-nowrap">
                          {renderStatusPill(item)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )
      ) : (
        /* ════════════ TEAM USER CARDS VIEW (NO START/END/DURATION SHOWN) ════════════ */
        filteredItems.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-[var(--border-divider)] text-xs text-[var(--txt-muted)]">
            You have no recorded tasks or activities in this view. Click{' '}
            <strong>+ Create Activity</strong> when starting your work.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredItems.map((rawItem) => {
              // Sanitize so Team User never has start/end/duration fields
              const safeItem = sanitizeActivityForTeamUserView(rawItem);
              const isDone = safeItem.status === 'completed';
              const isTodo = safeItem.status === 'todo';
              const linksCount = (safeItem.completedLinks || []).length;
              const subtasks = safeItem.subtasks || [];
              const doneSubtasks = subtasks.filter((s) => s.done).length;

              return (
                <div
                  key={safeItem.id}
                  onClick={() => handleOpenActivityModal(rawItem)}
                  className="fs-card-hover fs-anim-item p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)] hover:border-[#2684FF] transition-all cursor-pointer flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {safeItem.taskKey && (
                          <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] shrink-0">
                            {safeItem.taskKey}
                          </span>
                        )}
                        <span className="font-display font-bold text-sm text-[var(--txt)] truncate">
                          {safeItem.projectName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {renderStatusPill(rawItem)}
                        {renderMobileCardOptionsMenu(rawItem)}
                      </div>
                    </div>

                    <p className="text-xs text-[var(--txt-2)] mt-1.5 line-clamp-2">
                      {safeItem.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {renderPriorityPill(safeItem.priority)}
                      {safeItem.linkedAsset && renderLinkedAssetPill(safeItem.linkedAsset)}
                      {subtasks.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-divider)] text-[10px] font-bold text-[var(--txt-2)]">
                          <CheckSquare className="w-3 h-3 text-[#0052CC]" />
                          <span>
                            {doneSubtasks}/{subtasks.length} Sub-tasks
                          </span>
                        </span>
                      )}
                    </div>

                    {safeItem.reopenedByMasterNote && !isDone && (
                      <div className="mt-2 p-2 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-[11px] font-semibold text-[#DE350B] flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{safeItem.reopenedByMasterNote}</span>
                      </div>
                    )}

                    {isDone && safeItem.solution && (
                      <div className="mt-2 pt-2 border-t border-[var(--border-divider)] text-[11px] text-[var(--txt-2)]">
                        <span className="font-bold text-[#006644]">Solution: </span>
                        <span className="line-clamp-1">{safeItem.solution}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-divider)] text-[11px]">
                    <span className="text-[var(--txt-muted)] flex items-center gap-1">
                      <Link2 className="w-3 h-3 text-[#0052CC]" />
                      <span>
                        {linksCount} Activity Link{linksCount !== 1 ? 's' : ''}
                      </span>
                    </span>
                    {isTodo ? (
                      <button
                        type="button"
                        onClick={(e) => handleStartQueuedTask(rawItem, e)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Start Task</span>
                      </button>
                    ) : (
                      <span className="font-bold text-[#0052CC]">
                        {isDone ? 'View Completed Details →' : 'Open to Complete →'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ))}

      {/* ════════════ MODAL 1: CREATE UNIFIED TASK / ACTIVITY RECORDER (`+`) ════════════ */}
      {createOpen && (
        <div
          onClick={() => setCreateOpen(false)}
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Create Activity Recorder"
            className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-bold text-base text-[var(--txt)]">
                  Create Task &amp; Activity Recorder
                </h3>
                <p className="text-xs text-[var(--txt-3)] mt-0.5">
                  Start an active timer immediately or queue a task with sub-checklists &amp; deep-links
                </p>
              </div>
              <button
                type="button"
                aria-label="Close create activity modal"
                onClick={() => setCreateOpen(false)}
                className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                    Project Name *
                  </label>
                  <select
                    aria-label="Select Project Name"
                    value={createProjectId}
                    onChange={(e) => {
                      setCreateProjectId(e.target.value);
                      setCreateLinkedTargetId('');
                      setCreateError('');
                    }}
                    className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                  >
                    {projects.length === 0 ? (
                      <option value="">No projects available</option>
                    ) : (
                      projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                    Stage / Department
                  </label>
                  <select
                    aria-label="Select Stage"
                    value={createModule}
                    onChange={(e) =>
                      setCreateModule(
                        e.target.value as 'Write' | 'Breakdown' | 'Visualize' | 'Plan' | 'Shoot'
                      )
                    }
                    className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                  >
                    {STAGE_MODULES.map((m) => (
                      <option key={m} value={m}>
                        {MODULE_DISPLAY_LABEL[m] || m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {isMasterAdmin && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                      Assign To
                    </label>
                    <select
                      aria-label="Assign To User"
                      value={createAssigneeUid}
                      onChange={(e) => setCreateAssigneeUid(e.target.value)}
                      className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    >
                      {userFilterOptions.map((u) => (
                        <option key={u.userId} value={u.userId}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                    Priority
                  </label>
                  <select
                    aria-label="Select Priority"
                    value={createPriority}
                    onChange={(e) =>
                      setCreatePriority(e.target.value as 'High' | 'Medium' | 'Low')
                    }
                    className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#2684FF]"
                  >
                    <option value="High">High Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="Low">Low Priority</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                    Start Mode
                  </label>
                  <select
                    aria-label="Select Start Mode"
                    value={createInitialStatus}
                    onChange={(e) =>
                      setCreateInitialStatus(e.target.value as ActivityRecorderStatus)
                    }
                    className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--txt)] outline-none focus:border-[#2684FF]"
                  >
                    <option value="in_progress">Start Timer Now (In Progress)</option>
                    <option value="todo">Queue Task (To Do)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Activity Description *
                </label>
                <textarea
                  rows={3}
                  value={createDescription}
                  onChange={(e) => {
                    setCreateDescription(e.target.value);
                    setCreateError('');
                  }}
                  placeholder="Describe the task or scene activity you are working on…"
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF] resize-none"
                />
              </div>

              {/* Deep-Link to Screenplay, Doc, or Shot List */}
              <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)] space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)]">
                  Link Workspace Asset (Optional 1-Click Jump)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    aria-label="Linked Asset Type"
                    value={createLinkedKind}
                    onChange={(e) => {
                      const nextKind = e.target.value as
                        | 'none'
                        | 'screenplay'
                        | 'doc'
                        | 'shotlist';
                      setCreateLinkedKind(nextKind);
                      if (nextKind === 'screenplay') {
                        setCreateLinkedTargetId(
                          String(availableScriptsForCreateProject[0]?.id || '')
                        );
                      } else if (nextKind === 'doc') {
                        setCreateLinkedTargetId(
                          String(availableDocsForCreateProject[0]?.id || '')
                        );
                      } else {
                        setCreateLinkedTargetId('');
                      }
                    }}
                    className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--txt)] outline-none"
                  >
                    <option value="none">No Linked Asset</option>
                    <option value="screenplay">Link a Screenplay</option>
                    <option value="doc">Link a Production Doc</option>
                    <option value="shotlist">Link Project Shot List</option>
                  </select>

                  {createLinkedKind === 'screenplay' && (
                    <select
                      aria-label="Select Linked Screenplay"
                      value={createLinkedTargetId}
                      onChange={(e) => setCreateLinkedTargetId(e.target.value)}
                      className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--txt)] outline-none"
                    >
                      {availableScriptsForCreateProject.length === 0 ? (
                        <option value="">No screenplays in project</option>
                      ) : (
                        availableScriptsForCreateProject.map((sp) => (
                          <option key={sp.id} value={String(sp.id)}>
                            {sp.name}
                          </option>
                        ))
                      )}
                    </select>
                  )}

                  {createLinkedKind === 'doc' && (
                    <select
                      aria-label="Select Linked Doc"
                      value={createLinkedTargetId}
                      onChange={(e) => setCreateLinkedTargetId(e.target.value)}
                      className="bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--txt)] outline-none"
                    >
                      {availableDocsForCreateProject.length === 0 ? (
                        <option value="">No docs in project</option>
                      ) : (
                        availableDocsForCreateProject.map((d) => (
                          <option key={d.id} value={String(d.id)}>
                            {d.title}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </div>
              </div>

              {/* Optional Sub-task Checklist */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Sub-Task Checklist (Optional · 1 item per line)
                </label>
                <textarea
                  rows={2}
                  value={createSubtasksText}
                  onChange={(e) => setCreateSubtasksText(e.target.value)}
                  placeholder={'Lock Scene 1 dialogue\nVerify prop list'}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--txt)] outline-none focus:border-[#2684FF] resize-none"
                />
              </div>

              {createError && (
                <div className="p-2.5 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-semibold text-[#DE350B]">
                  {createError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="fs-btn-pop px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCreateActivity}
                className="fs-btn-pop px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════ MODAL 2: OPEN RECORDER (USER COMPLETE / MASTER FULL DETAILS POPUP) ════════════ */}
      {selectedActivity && (
        <div
          onClick={() => setSelectedActivityId(null)}
          className="fs-anim-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Activity Details for ${selectedActivity.projectName}`}
            className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl w-full max-w-xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <MobileSheetHandle />
            <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-[var(--border)]">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  {selectedActivity.taskKey && (
                    <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                      {selectedActivity.taskKey}
                    </span>
                  )}
                  <h3 className="font-display font-bold text-base text-[var(--txt)]">
                    {isMasterAdmin
                      ? 'Task & Activity Recorder · Full Details'
                      : selectedActivity.status === 'completed'
                      ? 'Completed Activity Details'
                      : 'Complete Task & Activity Recorder'}
                  </h3>
                  {renderStatusPill(selectedActivity)}
                </div>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {renderUserBadge(selectedActivity)}
                  <span className="text-xs font-bold text-[var(--txt-2)]">
                    &middot; {selectedActivity.projectName}
                  </span>
                  {selectedActivity.module && (
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--txt-2)] border border-[var(--border-divider)]">
                      {MODULE_DISPLAY_LABEL[selectedActivity.module] || selectedActivity.module}
                    </span>
                  )}
                  {renderPriorityPill(selectedActivity.priority)}
                  {selectedActivity.linkedAsset &&
                    renderLinkedAssetPill(selectedActivity.linkedAsset)}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close activity details modal"
                onClick={() => setSelectedActivityId(null)}
                className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* MASTER-ONLY TIMESTAMPS & TOTAL DURATION PANEL (Strictly Hidden from Team Users) */}
            {isMasterAdmin && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4 p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                    Start Date &amp; Time
                  </div>
                  <div className="font-mono text-xs font-bold text-[var(--txt)] mt-0.5">
                    {selectedActivity.status === 'todo'
                      ? 'Not started (Queued)'
                      : formatActivityDateTime(selectedActivity.startTimeMs)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                    End Date &amp; Time
                  </div>
                  <div className="font-mono text-xs font-bold text-[var(--txt)] mt-0.5">
                    {selectedActivity.status === 'completed'
                      ? formatActivityDateTime(selectedActivity.endTimeMs)
                      : selectedActivity.status === 'todo'
                      ? '—'
                      : 'In Progress (Active)'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                    Total Duration
                  </div>
                  <div className="font-mono text-xs font-extrabold text-[#0052CC] mt-0.5">
                    {selectedActivity.status === 'todo'
                      ? 'Not started'
                      : selectedActivity.status === 'completed'
                      ? formatActivityDuration(
                          computeActivityDurationMs(selectedActivity, nowMs)
                        )
                      : `Running · ${formatActivityDuration(
                          computeActivityDurationMs(selectedActivity, nowMs)
                        )}`}
                  </div>
                  {(selectedActivity.reopenCount || 0) > 0 && (
                    <div className="text-[10px] font-mono font-semibold text-[var(--txt-muted)] mt-0.5">
                      {selectedActivity.status === 'completed'
                        ? `Cumulative (${selectedActivity.reopenCount}x reopened)`
                        : `Resumed from ${formatActivityDuration(
                            selectedActivity.accumulatedDurationMs
                          )}`}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Project Name & Description */}
            <div className="space-y-3.5">
              <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-muted)]">
                    Task / Activity Description
                  </div>
                  {selectedActivity.status === 'todo' && (
                    <button
                      type="button"
                      onClick={() => handleStartQueuedTask(selectedActivity)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>Start Working Now</span>
                    </button>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-[var(--txt)] mt-1 whitespace-pre-wrap">
                  {selectedActivity.description}
                </p>
              </div>

              {/* Interactive Sub-Task Checklist */}
              <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--txt-2)] flex items-center gap-1.5">
                    <CheckSquare className="w-3.5 h-3.5 text-[#0052CC]" />
                    <span>
                      Sub-Task Checklist (
                      {(selectedActivity.subtasks || []).filter((s) => s.done).length}/
                      {(selectedActivity.subtasks || []).length})
                    </span>
                  </span>
                </div>

                {(selectedActivity.subtasks || []).length > 0 && (
                  <div className="space-y-1.5 mb-2.5">
                    {(selectedActivity.subtasks || []).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleToggleSubtask(selectedActivity, st.id)}
                        className="w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-divider)] hover:border-[#0052CC] text-xs cursor-pointer"
                      >
                        {st.done ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#006644] shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
                        )}
                        <span
                          className={
                            st.done
                              ? 'line-through text-[var(--txt-muted)]'
                              : 'text-[var(--txt)] font-medium'
                          }
                        >
                          {st.text}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {selectedActivity.status !== 'completed' && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newSubtaskInput}
                      onChange={(e) => setNewSubtaskInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSubtaskInModal();
                        }
                      }}
                      placeholder="Add a checklist step…"
                      className="flex-1 bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtaskInModal}
                      className="px-2.5 py-1.5 rounded-lg bg-[#DEEBFF] text-[#0052CC] text-xs font-bold hover:bg-[#B3D4FF] cursor-pointer"
                    >
                      + Step
                    </button>
                  </div>
                )}
              </div>

              {/* Solution Section */}
              {selectedActivity.status !== 'completed' ? (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                    Solution (Mandatory to Complete) *
                  </label>
                  <textarea
                    rows={3}
                    value={solutionInput}
                    onChange={(e) => {
                      setSolutionInput(e.target.value);
                      setCompleteError('');
                    }}
                    placeholder="Enter the solution, work summary, or deliverable notes…"
                    className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF] resize-none"
                  />
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#E3FCEF]/35 border border-[#ABF5D1]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#006644]">
                      Submitted Solution
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#006644]">
                      <Lock className="w-3 h-3" />
                      <span>Completed &amp; Locked</span>
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--txt)] mt-1 whitespace-pre-wrap">
                    {selectedActivity.solution || '—'}
                  </p>
                </div>
              )}

              {/* Completed Activity Links Section (+ Add Record Popup Trigger & Clean List View) */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
                <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] flex items-center gap-1.5">
                      <FileCheck2 className="w-3.5 h-3.5 text-[#0052CC]" />
                      <span>
                        Completed Activity Link Records{' '}
                        {selectedActivity.status !== 'completed' ? '*' : ''}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-[var(--txt-muted)]">
                      {selectedActivity.status !== 'completed'
                        ? 'Click "+ Add Record" to add one or more Completed Activity Links (mandatory)'
                        : `${(selectedActivity.completedLinks || []).length} attached activity link record(s)`}
                    </p>
                  </div>

                  {selectedActivity.status !== 'completed' && (
                    <div className="flex items-center gap-1.5">
                      {selectedActivity.linkedAsset && (
                        <button
                          type="button"
                          onClick={handleQuickAttachLinkedAssetAsRecord}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAE6FF] hover:bg-[#C0B6F2] text-[#403294] border border-[#C0B6F2] text-xs font-bold cursor-pointer transition-colors"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Attach Linked Asset</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleOpenAddLinkPopup}
                        className="fs-plus-pop flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DEEBFF] hover:bg-[#B3D4FF]/80 text-[#0052CC] border border-[#B3D4FF] text-xs font-bold cursor-pointer transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Record</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Clean One-by-One List of Added Records */}
                {(selectedActivity.status !== 'completed'
                  ? draftLinks
                  : selectedActivity.completedLinks || []
                ).length === 0 ? (
                  <div className="p-3 text-center rounded-lg border border-dashed border-[var(--border-divider)] text-xs text-[var(--txt-muted)]">
                    No activity link records added yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(selectedActivity.status !== 'completed'
                      ? draftLinks
                      : selectedActivity.completedLinks || []
                    ).map((rec, idx) => (
                      <div
                        key={rec.id || idx}
                        className="fs-anim-item flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC]">
                              #{idx + 1}
                            </span>
                            <span className="font-display font-bold text-xs text-[var(--txt)] truncate">
                              {rec.recordName}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#0052CC] font-mono truncate mt-0.5">
                            {rec.linkUrl}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={rec.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#DEEBFF] hover:bg-[#0052CC] text-[#0052CC] hover:text-white text-[11px] font-bold transition-colors"
                          >
                            <span>Open Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>

                          {selectedActivity.status !== 'completed' && (
                            <button
                              type="button"
                              aria-label={`Remove record ${rec.recordName}`}
                              onClick={() => handleRemoveDraftLink(rec.id)}
                              className="p-1 rounded-md text-[var(--txt-3)] hover:text-[#DE350B] hover:bg-[#FFEBE6] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Handoff Notes / Comments Thread */}
              <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-divider)]">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--txt-2)] flex items-center gap-1.5 mb-2">
                  <MessageSquare className="w-3.5 h-3.5 text-[#0052CC]" />
                  <span>Task Handoff &amp; Discussion Notes ({(selectedActivity.comments || []).length})</span>
                </div>
                {(selectedActivity.comments || []).length > 0 && (
                  <div className="space-y-1.5 mb-2.5 max-h-32 overflow-y-auto">
                    {(selectedActivity.comments || []).map((c) => (
                      <div
                        key={c.id}
                        className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-divider)] text-xs"
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold text-[#0052CC]">
                          <span>{c.authorBadge}</span>
                          <span className="font-mono text-[var(--txt-muted)]">
                            {formatActivityDateTime(c.createdAtIso)}
                          </span>
                        </div>
                        <div className="text-[var(--txt)] mt-0.5">{c.text}</div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newCommentInput}
                    onChange={(e) => setNewCommentInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCommentInModal();
                      }
                    }}
                    placeholder="Add a handoff or review note…"
                    className="flex-1 bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--txt)] outline-none focus:border-[#2684FF]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCommentInModal}
                    className="px-2.5 py-1.5 rounded-lg bg-[#DEEBFF] text-[#0052CC] text-xs font-bold hover:bg-[#B3D4FF] cursor-pointer"
                  >
                    Post
                  </button>
                </div>
              </div>

              {completeError && (
                <div className="p-2.5 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-semibold text-[#DE350B]">
                  {completeError}
                </div>
              )}

              {/* Master Admin Reopen / Delete Controls */}
              {isMasterAdmin && selectedActivity.status === 'completed' && (
                <div className="pt-3 border-t border-[var(--border-divider)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                    <input
                      type="text"
                      value={reopenNoteInput}
                      onChange={(e) => setReopenNoteInput(e.target.value)}
                      placeholder="Optional revision note for user…"
                      className="flex-1 bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    />
                    <button
                      type="button"
                      onClick={handleMasterReopenActivity}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFF0B3] hover:bg-[#FFE380] text-[#172B4D] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reopen Activity</span>
                    </button>
                  </div>

                  {onDeleteActivityRecorderItem && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteActivityRecorderItem(selectedActivity.id);
                        setSelectedActivityId(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FFBDAD] bg-[#FFEBE6] text-[#DE350B] text-xs font-bold hover:bg-[#FFBDAD]/50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setSelectedActivityId(null)}
                className="fs-btn-pop px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Close
              </button>
              {selectedActivity.status !== 'completed' && (
                <button
                  type="button"
                  onClick={handleConfirmCompleteActivity}
                  className="fs-btn-pop px-4 py-2 rounded-lg bg-[#006644] hover:bg-[#004D33] text-white text-xs font-bold cursor-pointer"
                >
                  Mark as Completed
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════════ MODAL 3: "+ ADD RECORD" POPUP (RECORD NAME + LINK) ════════════ */}
      {addLinkPopupOpen && selectedActivity && (
        <div
          onClick={() => setAddLinkPopupOpen(false)}
          className="fs-anim-backdrop fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Add Completed Activity Link Record"
            className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl w-full max-w-sm p-5 shadow-2xl"
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="font-display font-bold text-sm text-[var(--txt)]">
                  Add Completed Activity Record
                </h4>
                <p className="text-[11px] text-[var(--txt-3)]">
                  Enter Record Name and Link to attach to this activity
                </p>
              </div>
              <button
                type="button"
                aria-label="Close add record popup"
                onClick={() => setAddLinkPopupOpen(false)}
                className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Record Name *
                </label>
                <input
                  type="text"
                  aria-label="Record Name"
                  value={newRecordName}
                  onChange={(e) => {
                    setNewRecordName(e.target.value);
                    setAddLinkError('');
                  }}
                  placeholder="e.g. Scene 12 Breakdown Sheet"
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs sm:text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Link *
                </label>
                <input
                  type="text"
                  aria-label="Activity Link URL"
                  value={newRecordUrl}
                  onChange={(e) => {
                    setNewRecordUrl(e.target.value);
                    setAddLinkError('');
                  }}
                  placeholder="https://drive.google.com/..."
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs sm:text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>

              {addLinkError && (
                <div className="p-2 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-semibold text-[#DE350B]">
                  {addLinkError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setAddLinkPopupOpen(false)}
                className="fs-btn-pop px-3.5 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAddLinkRecord}
                className="fs-btn-pop px-4 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
