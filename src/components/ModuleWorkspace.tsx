import React, { useState } from 'react';
import {
  ChevronLeft,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  CircleDot,
  Search,
  Lock,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import {
  JIRA_PALETTE,
  TEAM_PERMISSION_SPECS,
  canUserPerformAction,
  computeTaskPhaseCounts,
  type JiraStatusCategory,
  type ModuleRecord,
  type StudioTask,
  type Project,
  type TeamPermissionLevel,
  type TeamUserAccount,
  type ActivityRecorderItem,
  type ActivitiesAccessScope,
  type ScreenplayDoc,
  type TaskLinkedAsset,
  createActivityRecorderItem,
  mapTaskStatusToActivityStatus,
} from '../utils/studioLogic';
import { ActivitiesRecorderPanel } from './ActivitiesRecorderPanel';
import { MobileThreeDotMenu } from './plan/MobileThreeDotMenu';

interface ModuleWorkspaceProps {
  mode: 'global-tasks' | 'project-module';
  moduleTitle: string;
  project?: Project;
  projects: Project[];
  tasks: StudioTask[];
  onUpdateTasks: (tasks: StudioTask[]) => void;
  records: ModuleRecord[];
  onUpdateRecords: (records: ModuleRecord[]) => void;
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
  effectivePermission?: TeamPermissionLevel;
  currentActorLabel?: string;
  teamUsers?: TeamUserAccount[];
  mainNavOpen?: boolean;
  onToggleMainNav?: () => void;
  isMasterAdmin?: boolean;
  isGuestUser?: boolean;
  activitiesScope?: ActivitiesAccessScope;
  currentUserId?: string;
  currentUserName?: string;
  activityRecorders?: ActivityRecorderItem[];
  screenplaysByProject?: Record<string, ScreenplayDoc[]>;
  onSaveActivityRecorderItem?: (item: ActivityRecorderItem) => void;
  onDeleteActivityRecorderItem?: (id: string) => void;
  onNavigateToLinkedAsset?: (asset: TaskLinkedAsset) => void;
}

export const ModuleWorkspace: React.FC<ModuleWorkspaceProps> = ({
  mode,
  moduleTitle,
  project,
  projects,
  tasks,
  onUpdateTasks,
  records,
  onUpdateRecords,
  onBack,
  showToast,
  effectivePermission = 'full',
  currentActorLabel = 'Master Admin',
  teamUsers = [],
  mainNavOpen = true,
  onToggleMainNav,
  isMasterAdmin = true,
  isGuestUser = false,
  activitiesScope,
  currentUserId = 'MASTER-01',
  currentUserName = 'Dhinakaran',
  activityRecorders = [],
  screenplaysByProject = {},
  onSaveActivityRecorderItem,
  onDeleteActivityRecorderItem,
  onNavigateToLinkedAsset,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | JiraStatusCategory>('all');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // New item form state
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newDetails, setNewDetails] = useState('');
  const [newStatus, setNewStatus] = useState<JiraStatusCategory>('todo');
  const [newModule, setNewModule] = useState<StudioTask['module']>('Plan');
  const [newAssignee, setNewAssignee] = useState(
    teamUsers[0]
      ? `${teamUsers[0].displayName} (${teamUsers[0].userId})`
      : 'Dhinakaran'
  );
  const [newPriority, setNewPriority] = useState<StudioTask['priority']>('Medium');

  const isTasksBoard = mode === 'global-tasks' || moduleTitle === 'Tasks';
  const canEdit = isTasksBoard
    ? canUserPerformAction(effectivePermission, 'edit_tasks')
    : canUserPerformAction(effectivePermission, 'edit_content');
  const canDelete = canUserPerformAction(effectivePermission, 'manage_projects');
  const permSpec = TEAM_PERMISSION_SPECS[effectivePermission] || TEAM_PERMISSION_SPECS.view;
  const visibleProjectIds = new Set(projects.map((p) => p.id));

  const cycleStatus = (curr: JiraStatusCategory): JiraStatusCategory => {
    if (curr === 'todo') return 'inprogress';
    if (curr === 'inprogress') return 'done';
    return 'todo';
  };

  const baseScopedTasks = tasks.filter((t) => {
    if (mode === 'project-module' && project && t.projectId !== project.id) return false;
    if (mode === 'global-tasks' && visibleProjectIds.size > 0 && !visibleProjectIds.has(t.projectId)) {
      return false;
    }
    return true;
  });

  const phaseCounts = computeTaskPhaseCounts(baseScopedTasks, {
    searchQuery,
  });

  const filteredTasks = baseScopedTasks.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.key.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredRecords = records.filter((r) => {
    if (project && r.projectId !== project.id) return false;
    if (!project && visibleProjectIds.size > 0 && !visibleProjectIds.has(r.projectId)) {
      return false;
    }
    if (r.category !== moduleTitle) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.details.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateItem = () => {
    if (!canEdit) {
      showToast(`${permSpec.label}: Creating items is disabled for your permission level.`, 'warn');
      return;
    }
    if (!newTitle.trim()) return;
    if (isTasksBoard) {
      const nextNum = 101 + tasks.length;
      const targetProj = project || projects[0];
      const newTask: StudioTask = {
        id: `task-${Date.now()}`,
        key: `FS-${nextNum}`,
        title: newTitle.trim(),
        module: newModule,
        projectId: targetProj?.id || 'proj-1',
        assignee: newAssignee.trim() || 'Unassigned',
        priority: newPriority,
        status: newStatus,
        dueDate: new Date().toISOString().slice(0, 10),
        lastEditedBy: currentActorLabel,
      };
      onUpdateTasks([newTask, ...tasks]);
      if (onSaveActivityRecorderItem && targetProj) {
        const actRes = createActivityRecorderItem({
          userId: currentUserId,
          userName: currentUserName,
          projectId: targetProj.id,
          projectName: targetProj.name,
          description: newTask.title,
          taskKey: newTask.key,
          linkedTaskId: newTask.id,
          module: newTask.module,
          priority: newTask.priority,
          dueDate: newTask.dueDate,
          initialStatus: mapTaskStatusToActivityStatus(newTask.status),
        });
        if (actRes.valid && actRes.item) {
          onSaveActivityRecorderItem(actRes.item);
        }
      }
      showToast(`Created task ${newTask.key}`, 'success');
    } else {
      const newRec: ModuleRecord = {
        id: `rec-${Date.now()}`,
        projectId: project?.id || 'proj-1',
        category: moduleTitle,
        title: newTitle.trim(),
        subtitle:
          newSubtitle.trim() || `${moduleTitle} entry for ${project?.name || 'Project'}`,
        details: newDetails.trim() || 'Added today',
        status: newStatus,
        updatedAt: 'Just now',
        lastEditedBy: currentActorLabel,
      };
      onUpdateRecords([newRec, ...records]);
      showToast(`Added "${newRec.title}" to ${moduleTitle}`, 'success');
    }
    setNewTitle('');
    setNewSubtitle('');
    setNewDetails('');
    setNewStatus('todo');
    setAddModalOpen(false);
  };

  const renderStatusBadge = (
    status: JiraStatusCategory,
    onClick: () => void
  ) => {
    const token = JIRA_PALETTE.status[status];
    return (
      <button
        type="button"
        onClick={() => {
          if (!canEdit) {
            showToast('View Only permission: Status changes are disabled.', 'warn');
            return;
          }
          onClick();
        }}
        title={
          canEdit
            ? 'Click to cycle phase (Pre-Production → Production → Post-Production)'
            : 'View Only permission'
        }
        className={`inline-flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold px-2.5 py-1 rounded uppercase tracking-wider border transition-transform shrink-0 ${
          canEdit ? 'active:scale-95 cursor-pointer' : 'opacity-80 cursor-not-allowed'
        }`}
        style={{
          background: token.bg,
          color: token.text,
          borderColor: token.border,
        }}
      >
        {status === 'todo' && <CircleDot className="w-3 h-3" />}
        {status === 'inprogress' && <Clock className="w-3 h-3" />}
        {status === 'done' && <CheckCircle2 className="w-3 h-3" />}
        <span>{token.label}</span>
      </button>
    );
  };

  return (
    <div className="fs-anim-view flex flex-col h-full w-full overflow-hidden bg-[var(--bg)]">
      {/* Top Header — Single-row h-14 on Mobile (Teams-style) & Full Header on Desktop */}
      <div className="h-14 bg-[var(--bg-mid)] border-b border-[var(--border)] flex items-center justify-between px-3 sm:px-6 gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          {onToggleMainNav && (
            <button
              type="button"
              data-testid="btn-toggle-main-nav"
              onClick={onToggleMainNav}
              title={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
              aria-label={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
              className={`hidden md:flex w-8 h-8 rounded-lg border items-center justify-center transition-colors cursor-pointer shrink-0 ${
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
          )}
          <button
            type="button"
            onClick={onBack}
            className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--txt-2)] hover:border-[#0052CC] hover:text-[#0052CC] cursor-pointer shrink-0"
            aria-label="Back"
            title="Back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="hidden sm:block text-[10.5px] sm:text-[11px] font-semibold text-[var(--txt-3)] truncate">
              {mode === 'global-tasks'
                ? 'Film Studio Workspace / All Projects Board'
                : project
                  ? `${project.name} / ${moduleTitle}`
                  : 'Film Studio Workspace / Board'}
            </div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-[var(--txt)] truncate">
                {mode === 'global-tasks' ? (
                  <>
                    <span className="sm:hidden">Production Tasks</span>
                    <span className="hidden sm:inline">
                      Production Tasks &amp; Workflow Board
                    </span>
                  </>
                ) : (
                  moduleTitle
                )}
              </h2>
              <span
                className="hidden sm:inline-block text-[10px] font-extrabold px-2 py-0.5 rounded uppercase shrink-0"
                style={{ backgroundColor: permSpec.bg, color: permSpec.text }}
              >
                {permSpec.label}
              </span>
            </div>
            <div className="sm:hidden text-[11px] font-medium text-[var(--txt-3)] truncate tabular-nums">
              {isTasksBoard
                ? `${filteredTasks.length} task${filteredTasks.length === 1 ? '' : 's'}`
                : `${filteredRecords.length} item${filteredRecords.length === 1 ? '' : 's'}`}{' '}
              &middot; {project ? project.name : 'All Projects'}
            </div>
          </div>
        </div>

        <div className="ml-auto flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
          {/* Desktop Search (hidden on mobile; mobile has dedicated search below 4-tab bar like Chats) */}
          <div className="hidden md:flex items-center gap-2 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1.5">
            <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${moduleTitle.toLowerCase()}…`}
              className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-36 lg:w-44"
            />
          </div>

          {mode === 'project-module' && (
            <button
              type="button"
              data-testid="module-mobile-search-btn"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label={`Toggle search ${moduleTitle}`}
              className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${
                mobileSearchOpen || searchQuery.trim().length > 0
                  ? 'bg-[#DEEBFF] border-[#B3D4FF] text-[#0052CC]'
                  : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt-2)]'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {canEdit ? (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className={`fs-plus-pop ${
                isTasksBoard && onSaveActivityRecorderItem ? 'hidden md:flex' : 'flex'
              } items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-semibold text-white bg-[#0052CC] hover:bg-[#0747A6] transition-colors cursor-pointer whitespace-nowrap shrink-0`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                Add {isTasksBoard ? 'Task' : 'Entry'}
              </span>
              <span className="sm:hidden">
                {isTasksBoard ? 'Task' : 'Entry'}
              </span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#DFE1E6] text-[#172B4D] text-[10.5px] font-bold shrink-0">
              <Lock className="w-3 h-3" />
              <span>View Only</span>
            </span>
          )}
        </div>
      </div>

      {/* ── MOBILE 4-TAB SEGMENTED SWITCHER & SEARCH BAR (Only when not delegated to ActivitiesRecorderPanel) ── */}
      {!(isTasksBoard && onSaveActivityRecorderItem) && (
      <div
        data-testid="tasks-mobile-Controls"
        className="md:hidden bg-[var(--bg-mid)] border-b border-[var(--border)] shrink-0"
      >
        <div className="p-2 grid grid-cols-4 gap-1 border-b border-[var(--border-divider)]">
          {(
            [
              {
                id: 'all',
                label: 'All',
                count: isTasksBoard ? phaseCounts.all : filteredRecords.length,
                icon: CheckCircle2,
              },
              {
                id: 'todo',
                label: 'Pre-Prod',
                count: isTasksBoard
                  ? phaseCounts.todo
                  : records.filter((r) => r.category === moduleTitle && r.status === 'todo').length,
                icon: CircleDot,
              },
              {
                id: 'inprogress',
                label: 'Production',
                count: isTasksBoard
                  ? phaseCounts.inprogress
                  : records.filter((r) => r.category === moduleTitle && r.status === 'inprogress').length,
                icon: Clock,
              },
              {
                id: 'done',
                label: 'Post-Prod',
                count: isTasksBoard
                  ? phaseCounts.done
                  : records.filter((r) => r.category === moduleTitle && r.status === 'done').length,
                icon: CheckCircle2,
              },
            ] as const
          ).map((tab) => {
            const IconComp = tab.icon;
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`tasks-mobile-tab-${tab.id}`}
                onClick={() => setStatusFilter(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer fs-btn-pop ${
                  isActive
                    ? 'bg-[#0052CC] text-white shadow-2xs'
                    : 'text-[var(--txt-2)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="flex items-center gap-1">
                  <IconComp className="w-3.5 h-3.5" />
                  <span
                    className={`px-1 rounded-full text-[9px] tabular-nums ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--txt-2)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </div>
                <span className="mt-0.5 truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {(mode === 'global-tasks' ||
          mobileSearchOpen ||
          searchQuery.trim().length > 0) && (
          <div className="p-2.5 border-t border-[var(--border-divider)]">
            <div className="flex items-center gap-2 bg-[var(--bg-input)] border border-[var(--border)] focus-within:border-[#2684FF] rounded-lg px-2.5 py-1.5">
              <Search className="w-3.5 h-3.5 text-[var(--txt-3)] shrink-0" />
              <input
                type="text"
                aria-label={`Search ${moduleTitle}`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${moduleTitle.toLowerCase()} by title, key, or assignee…`}
                className="bg-transparent border-none outline-none text-xs text-[var(--txt)] w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      )}

      {/* ── DESKTOP 3-PHASE STATUS FILTER BAR (for non-task module records) ── */}
      {!(isTasksBoard && onSaveActivityRecorderItem) && (
        <div className="hidden md:flex bg-[var(--bg-mid)] border-b border-[var(--border)] px-3 sm:px-6 py-2 items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`text-[11px] sm:text-xs font-semibold px-2.5 sm:px-3 py-1 rounded-md cursor-pointer transition-colors ${
                statusFilter === 'all'
                  ? 'bg-[#172B4D] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--txt-2)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              All Phases
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('todo')}
              className="text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 rounded-md cursor-pointer border transition-all"
              style={{
                background: '#DFE1E6',
                color: '#172B4D',
                borderColor: statusFilter === 'todo' ? '#172B4D' : '#C1C7D0',
              }}
            >
              Pre-Production
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inprogress')}
              className="text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 rounded-md cursor-pointer border transition-all"
              style={{
                background: '#DEEBFF',
                color: '#0052CC',
                borderColor: statusFilter === 'inprogress' ? '#0052CC' : '#B3D4FF',
              }}
            >
              Production
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('done')}
              className="text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 rounded-md cursor-pointer border transition-all"
              style={{
                background: '#E3FCEF',
                color: '#006644',
                borderColor: statusFilter === 'done' ? '#006644' : '#ABF5D1',
              }}
            >
              Post-Production
            </button>

            {(statusFilter !== 'all' || searchQuery.trim().length > 0) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FFEBE6] text-[#BF2600] border border-[#FFBDAD] text-[11px] sm:text-xs font-bold hover:bg-[#FFBDAD]/40 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>

          <div className="text-[11px] text-[var(--txt-3)] hidden md:block">
            Click any badge to transition between{' '}
            <strong className="text-[var(--txt)]">Pre-Production</strong>,{' '}
            <strong className="text-[#0052CC]">Production</strong>, and{' '}
            <strong className="text-[#006644]">Post-Production</strong>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-5">
        {isTasksBoard && onSaveActivityRecorderItem ? (
          <ActivitiesRecorderPanel
            isMasterAdmin={isMasterAdmin}
            isGuestUser={isGuestUser}
            activitiesScope={activitiesScope}
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            projects={projects}
            teamUsers={teamUsers}
            activityRecorders={activityRecorders}
            tasks={tasks}
            screenplaysByProject={screenplaysByProject}
            moduleRecords={records}
            onSaveActivityRecorderItem={onSaveActivityRecorderItem}
            onDeleteActivityRecorderItem={onDeleteActivityRecorderItem}
            onNavigateToLinkedAsset={onNavigateToLinkedAsset}
            isFullPageHub={true}
            scopedProjectId={mode === 'project-module' && project ? project.id : undefined}
            showToast={showToast}
          />
        ) : isTasksBoard ? (
          <>
            {/* ── MOBILE SINGLE-COLUMN TASK LIST (< lg) ── */}
            <div
              data-testid="mobile-tasks-single-list"
              className="lg:hidden flex flex-col gap-2.5"
            >
              {filteredTasks.length === 0 ? (
                <div className="bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-xl p-6 text-center text-xs text-[var(--txt-3)]">
                  No tasks match this phase filter. Tap <strong>+ Task</strong> to add one.
                </div>
              ) : (
                filteredTasks.map((task) => {
                  const proj = projects.find((p) => p.id === task.projectId);
                  return (
                    <div
                      key={task.id}
                      className="fs-card-hover fs-anim-item bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl p-3 shadow-2xs transition-colors flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="text-[11px] font-mono font-bold text-[#0052CC] px-1.5 py-0.5 rounded bg-[#DEEBFF]/60 shrink-0">
                            {task.key}
                          </span>
                          <span className="text-[11px] font-semibold text-[var(--txt-3)] truncate">
                            {proj?.name || 'Studio'} &middot; {task.module}
                          </span>
                        </div>
                        <div className="ml-auto flex items-center justify-end gap-1.5 shrink-0">
                          {renderStatusBadge(task.status, () => {
                            const next = cycleStatus(task.status);
                            onUpdateTasks(
                              tasks.map((item) =>
                                item.id === task.id
                                  ? {
                                      ...item,
                                      status: next,
                                      lastEditedBy: currentActorLabel,
                                    }
                                  : item
                              )
                            );
                            showToast(
                              `${task.key} moved to ${JIRA_PALETTE.status[next].label}`,
                              'success'
                            );
                          })}
                          {(canDelete || canEdit) && (
                            <div className="md:hidden shrink-0">
                              <MobileThreeDotMenu
                                size="sm"
                                title={task.key}
                                subtitle={task.title}
                                ariaLabel={`Options for ${task.key}`}
                                items={[
                                  {
                                    id: 'advance-status',
                                    label: 'Advance Status Phase',
                                    icon: <Clock className="w-4 h-4 text-[#0052CC]" />,
                                    tone: 'primary',
                                    hidden: !canEdit,
                                    onClick: () => {
                                      const next = cycleStatus(task.status);
                                      onUpdateTasks(
                                        tasks.map((item) =>
                                          item.id === task.id
                                            ? {
                                                ...item,
                                                status: next,
                                                lastEditedBy: currentActorLabel,
                                              }
                                            : item
                                        )
                                      );
                                      showToast(
                                        `${task.key} moved to ${JIRA_PALETTE.status[next].label}`,
                                        'success'
                                      );
                                    },
                                  },
                                  {
                                    id: 'delete',
                                    label: 'Delete Task',
                                    icon: <Trash2 className="w-4 h-4" />,
                                    tone: 'danger',
                                    hidden: !canDelete && !canEdit,
                                    onClick: () => {
                                      if (!canEdit) return;
                                      onUpdateTasks(
                                        tasks.filter((item) => item.id !== task.id)
                                      );
                                      showToast(`Deleted ${task.key}`, 'warn');
                                    },
                                  },
                                ]}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-sm font-semibold text-[var(--txt)] leading-snug">
                        {task.title}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--txt-3)] pt-1.5 border-t border-[var(--border-lt)]">
                        <span className="truncate">
                          Assignee:{' '}
                          <strong className="text-[var(--txt-2)]">
                            {task.assignee}
                          </strong>
                        </span>
                        {(canDelete || canEdit) && (
                          <button
                            type="button"
                            aria-label={`Delete ${task.key}`}
                            onClick={() => {
                              if (!canEdit) return;
                              onUpdateTasks(
                                tasks.filter((item) => item.id !== task.id)
                              );
                              showToast(`Deleted ${task.key}`, 'warn');
                            }}
                            className="hidden md:inline-flex text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer shrink-0 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {task.lastEditedBy && (
                        <div className="flex items-center gap-1 text-[10.5px] text-[var(--txt-3)]">
                          <UserCheck className="w-3 h-3 text-[#0052CC]" />
                          <span>Last edited by {task.lastEditedBy}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* ── DESKTOP 3-COLUMN PRODUCTION KANBAN BOARD (lg:grid — 100% Untouched) ── */}
            <div className="hidden lg:grid lg:grid-cols-3 gap-5">
              {(['todo', 'inprogress', 'done'] as JiraStatusCategory[]).map((cat) => {
                const token = JIRA_PALETTE.status[cat];
                const colTasks = filteredTasks.filter((t) => t.status === cat);
                return (
                  <div
                    key={cat}
                    className="bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl p-3.5 sm:p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
                      <span
                        className="text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider border"
                        style={{
                          background: token.bg,
                          color: token.text,
                          borderColor: token.border,
                        }}
                      >
                        {token.label}
                      </span>
                      <span className="text-xs font-bold text-[var(--txt-2)] tabular-nums">
                        {colTasks.length} {colTasks.length === 1 ? 'task' : 'tasks'}
                      </span>
                    </div>

                    {colTasks.length === 0 ? (
                      <div className="text-xs text-[var(--txt-3)] text-center py-8 border border-dashed border-[var(--border)] rounded-lg">
                        No tasks in {token.label}
                      </div>
                    ) : (
                      colTasks.map((task) => {
                        const proj = projects.find((p) => p.id === task.projectId);
                        return (
                          <div
                            key={task.id}
                            className="fs-card-hover fs-anim-item bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-lg p-3.5 shadow-2xs transition-colors flex flex-col gap-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[11px] font-mono font-bold text-[#0052CC]">
                                {task.key}
                              </span>
                              {renderStatusBadge(task.status, () => {
                                const next = cycleStatus(task.status);
                                onUpdateTasks(
                                  tasks.map((item) =>
                                    item.id === task.id
                                      ? {
                                          ...item,
                                          status: next,
                                          lastEditedBy: currentActorLabel,
                                        }
                                      : item
                                  )
                                );
                                showToast(
                                  `${task.key} moved to ${JIRA_PALETTE.status[next].label}`,
                                  'success'
                                );
                              })}
                            </div>

                            <div className="text-sm font-semibold text-[var(--txt)] leading-snug">
                              {task.title}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-xs text-[var(--txt-3)] pt-1 border-t border-[var(--border-lt)]">
                              <span className="truncate">
                                {proj?.name || 'Studio'} &middot; {task.module} &middot;{' '}
                                <strong className="text-[var(--txt-2)]">
                                  {task.assignee}
                                </strong>
                              </span>
                              {(canDelete || canEdit) && (
                                <button
                                  type="button"
                                  aria-label={`Delete ${task.key}`}
                                  onClick={() => {
                                    if (!canEdit) return;
                                    onUpdateTasks(
                                      tasks.filter((item) => item.id !== task.id)
                                    );
                                    showToast(`Deleted ${task.key}`, 'warn');
                                  }}
                                  className="text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {task.lastEditedBy && (
                              <div className="flex items-center gap-1 text-[10.5px] text-[var(--txt-3)]">
                                <UserCheck className="w-3 h-3 text-[#0052CC]" />
                                <span>Last edited by {task.lastEditedBy}</span>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          /* Module Records Table / Cards */
          <div className="max-w-5xl mx-auto space-y-3">
            {filteredRecords.length === 0 ? (
              <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-8 sm:p-12 text-center">
                <div className="font-display text-base font-bold text-[var(--txt)] mb-1">
                  No {moduleTitle} entries yet
                </div>
                <p className="text-xs text-[var(--txt-3)] mb-4">
                  Add your first {moduleTitle.toLowerCase()} record for{' '}
                  {project?.name || 'this project'}.
                </p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(true)}
                    className="px-4 py-2 rounded-lg bg-[#0052CC] text-white text-xs font-semibold hover:bg-[#0747A6] cursor-pointer"
                  >
                    + Add {moduleTitle} Entry
                  </button>
                )}
              </div>
            ) : (
              filteredRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="fs-card-hover fs-anim-item bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#2684FF] rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[var(--txt)]">{rec.title}</div>
                    <div className="text-xs text-[var(--txt-2)] mt-0.5">{rec.subtitle}</div>
                    <div className="text-[11px] text-[var(--txt-3)] mt-1 flex items-center gap-2 flex-wrap">
                      <span>
                        {rec.details} &middot; {rec.updatedAt}
                      </span>
                      {rec.lastEditedBy && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] text-[#0052CC] font-semibold">
                          &bull; Edited by {rec.lastEditedBy}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {renderStatusBadge(rec.status, () => {
                      const next = cycleStatus(rec.status);
                      onUpdateRecords(
                        records.map((r) =>
                          r.id === rec.id
                            ? { ...r, status: next, lastEditedBy: currentActorLabel }
                            : r
                        )
                      );
                      showToast(
                        `"${rec.title}" set to ${JIRA_PALETTE.status[next].label}`,
                        'success'
                      );
                    })}
                    {canEdit && (
                      <button
                        type="button"
                        aria-label={`Delete ${rec.title}`}
                        onClick={() => {
                          onUpdateRecords(records.filter((r) => r.id !== rec.id));
                          showToast(`Removed "${rec.title}"`, 'warn');
                        }}
                        className="p-2 rounded-lg border border-[var(--border)] text-[var(--txt-3)] hover:text-[#DE350B] hover:border-[#DE350B] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Add Modal */}
      {addModalOpen && (
        <div
          className="fs-anim-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
        >
          <div className="fs-anim-modal bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-5 sm:p-6 w-full max-w-md shadow-2xl">
            <h3 className="font-display text-lg font-bold text-[var(--txt)] mb-1">
              Add {isTasksBoard ? 'Production Task' : `${moduleTitle} Entry`}
            </h3>
            <p className="text-xs text-[var(--txt-3)] mb-4">
              Track progression across Pre-Production, Production &amp; Post-Production
            </p>

            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={
                    isTasksBoard
                      ? 'e.g. Lock stunt coordinator schedule'
                      : `e.g. New ${moduleTitle} item`
                  }
                  className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                />
              </div>

              {isTasksBoard ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                      Module
                    </label>
                    <select
                      value={newModule}
                      onChange={(e) =>
                        setNewModule(e.target.value as StudioTask['module'])
                      }
                      className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    >
                      <option value="Write">Write</option>
                      <option value="Breakdown">Breakdown</option>
                      <option value="Visualize">Visualize</option>
                      <option value="Plan">Plan</option>
                      <option value="Shoot">Shoot</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                      Assignee (Team Users)
                    </label>
                    <input
                      type="text"
                      list="studio-team-assignees"
                      value={newAssignee}
                      onChange={(e) => setNewAssignee(e.target.value)}
                      placeholder="Select or type assignee…"
                      className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    />
                    <datalist id="studio-team-assignees">
                      <option value="Dhinakaran (Master Admin)" />
                      {teamUsers.map((u) => (
                        <option
                          key={u.userId}
                          value={`${u.displayName} (${u.role} • ${u.userId})`}
                        />
                      ))}
                    </datalist>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                      Description / Metadata
                    </label>
                    <input
                      type="text"
                      value={newSubtitle}
                      onChange={(e) => setNewSubtitle(e.target.value)}
                      placeholder="Cast, department, camera lens, or location notes"
                      className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                      Technical Details
                    </label>
                    <input
                      type="text"
                      value={newDetails}
                      onChange={(e) => setNewDetails(e.target.value)}
                      placeholder="e.g. Stage A · 3 2/8 pgs"
                      className="w-full bg-[var(--bg-input)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--txt)] outline-none focus:border-[#2684FF]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--txt-2)] mb-1">
                  Production Phase
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['todo', 'inprogress', 'done'] as JiraStatusCategory[]).map((cat) => {
                    const token = JIRA_PALETTE.status[cat];
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNewStatus(cat)}
                        className="py-2 px-1.5 rounded-lg text-[10.5px] font-bold uppercase tracking-wider border cursor-pointer transition-all truncate"
                        style={{
                          background: token.bg,
                          color: token.text,
                          borderColor: newStatus === cat ? token.text : token.border,
                          boxShadow:
                            newStatus === cat ? `0 0 0 2px ${token.border}` : 'none',
                        }}
                      >
                        {token.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="fs-btn-pop px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--txt-2)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateItem}
                className="fs-btn-pop flex-1 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-sm font-semibold cursor-pointer"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
