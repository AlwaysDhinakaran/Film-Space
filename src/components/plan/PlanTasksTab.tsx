import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Plus,
  Search,
  LayoutGrid,
  List,
  Sparkles,
  CheckCircle2,
  Clock,
  CircleDot,
  Trash2,
  Calendar,
  User,
  ExternalLink,
  Layers,
  X,
  Download,
} from 'lucide-react';
import type {
  JiraStatusCategory,
  Project,
  StudioTask,
  TeamUserAccount,
} from '../../utils/studioLogic';
import type { ProjectBreakdownDocument } from '../../utils/breakdownLogic';
import {
  PREPROD_TASK_TEMPLATES,
  buildBreakdownTasksForProject,
  buildTemplateTasksForProject,
  toIsoDateString,
} from '../../utils/planLogic';
import { buildProjectTasksCsv } from '../../utils/backupStructure';
import { MobileThreeDotMenu } from './MobileThreeDotMenu';
import { MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface PlanTasksTabProps {
  project: Project;
  tasks: StudioTask[];
  breakdowns: ProjectBreakdownDocument[];
  teamUsers: TeamUserAccount[];
  canCreate?: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
  actorLabel: string;
  onAddTasks: (newTasks: StudioTask[]) => void;
  onUpdateTask: (updated: StudioTask) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenFullTasksHub?: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const STAGES: Array<'All' | StudioTask['module']> = [
  'All',
  'Write',
  'Breakdown',
  'Visualize',
  'Plan',
  'Shoot',
];

const COLUMNS: Array<{
  id: JiraStatusCategory;
  label: string;
  badgeBg: string;
  badgeText: string;
  dotColor: string;
}> = [
  {
    id: 'todo',
    label: 'To Do',
    badgeBg: '#F4F5F7',
    badgeText: '#42526E',
    dotColor: '#6B778C',
  },
  {
    id: 'inprogress',
    label: 'In Progress',
    badgeBg: '#DEEBFF',
    badgeText: '#0052CC',
    dotColor: '#0052CC',
  },
  {
    id: 'done',
    label: 'Done',
    badgeBg: '#E3FCEF',
    badgeText: '#006644',
    dotColor: '#00875A',
  },
];

export const PlanTasksTab: React.FC<PlanTasksTabProps> = ({
  project,
  tasks,
  breakdowns,
  teamUsers,
  canCreate: canCreateProp,
  canEdit,
  canDelete,
  canExport,
  actorLabel,
  onAddTasks,
  onUpdateTask,
  onDeleteTask,
  onOpenFullTasksHub,
  showToast,
}) => {
  const canCreate = canCreateProp ?? canEdit;
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [stageFilter, setStageFilter] = useState<'All' | StudioTask['module']>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | StudioTask['priority']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [templatesOpen, setTemplatesOpen] = useState(false);

  // Add Task Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newModule, setNewModule] = useState<StudioTask['module']>('Plan');
  const [newPriority, setNewPriority] = useState<StudioTask['priority']>('Medium');
  const [newAssignee, setNewAssignee] = useState(
    teamUsers[0]?.displayName || actorLabel || 'Unassigned'
  );
  const [newDueDate, setNewDueDate] = useState(toIsoDateString(new Date()));
  const [newDescription, setNewDescription] = useState('');

  const todayIso = toIsoDateString(new Date());

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === project.id),
    [tasks, project.id]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projectTasks.filter((t) => {
      if (stageFilter !== 'All' && t.module !== stageFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.key.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
      );
    });
  }, [projectTasks, stageFilter, priorityFilter, searchQuery]);

  const counts = useMemo(() => {
    const todo = projectTasks.filter((t) => t.status === 'todo').length;
    const inprogress = projectTasks.filter((t) => t.status === 'inprogress').length;
    const done = projectTasks.filter((t) => t.status === 'done').length;
    const overdue = projectTasks.filter(
      (t) => t.status !== 'done' && t.dueDate && t.dueDate < todayIso
    ).length;
    return { todo, inprogress, done, overdue };
  }, [projectTasks, todayIso]);

  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (stageFilter !== 'All') c += 1;
    if (priorityFilter !== 'All') c += 1;
    if (searchQuery.trim().length > 0) c += 1;
    return c;
  }, [stageFilter, priorityFilter, searchQuery]);

  const cycleStatus = (task: StudioTask) => {
    if (!canEdit) {
      showToast('Read-only permission: Cannot update task status.', 'warn');
      return;
    }
    const nextStatus: JiraStatusCategory =
      task.status === 'todo'
        ? 'inprogress'
        : task.status === 'inprogress'
        ? 'done'
        : 'todo';
    onUpdateTask({ ...task, status: nextStatus, lastEditedBy: actorLabel });
  };

  const handleApplyTemplate = (templateId: string) => {
    if (!canEdit) return;
    const created = buildTemplateTasksForProject({
      templateId,
      project,
      existingTasks: tasks,
      defaultAssignee: teamUsers[0]?.displayName || actorLabel || 'Producer',
      actorLabel,
    });
    if (created.length === 0) {
      showToast('All tasks from this checklist pack already exist on this project.', 'warn');
      return;
    }
    onAddTasks(created);
    setTemplatesOpen(false);
    showToast(`Added ${created.length} pre-production checklist task${created.length === 1 ? '' : 's'}!`, 'success');
  };

  const handleAutoFromBreakdown = () => {
    if (!canEdit) return;
    if (breakdowns.length === 0) {
      showToast('Create a Script Breakdown first to generate element tasks.', 'warn');
      return;
    }
    const created = buildBreakdownTasksForProject({
      breakdowns,
      project,
      existingTasks: tasks,
      actorLabel,
    });
    if (created.length === 0) {
      showToast('No pending Breakdown elements need new tasks.', 'warn');
      return;
    }
    onAddTasks(created);
    showToast(`Generated ${created.length} task${created.length === 1 ? '' : 's'} from pending Breakdown elements!`, 'success');
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!newTitle.trim()) {
      showToast('Please enter a task title.', 'warn');
      return;
    }
    const prefix = (project.initials || 'PRJ').toUpperCase();
    const task: StudioTask = {
      id: `task-plan-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      key: `${prefix}-${projectTasks.length + 1}`,
      title: newTitle.trim(),
      module: newModule,
      projectId: project.id,
      assignee: newAssignee.trim() || 'Unassigned',
      priority: newPriority,
      status: 'todo',
      dueDate: newDueDate || todayIso,
      description: newDescription.trim() || undefined,
      lastEditedBy: actorLabel,
    };
    onAddTasks([task]);
    setNewTitle('');
    setNewDescription('');
    setAddModalOpen(false);
    showToast(`Created task ${task.key}`, 'success');
  };

  const handleExportCsv = () => {
    if (!canExport) {
      showToast('Guest Read-Only Mode: Exporting is disabled.', 'warn');
      return;
    }
    const csv = buildProjectTasksCsv(project, tasks);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.replace(/[^\w\-]+/g, '_')}_Tasks.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Project Tasks CSV', 'success');
  };

  const renderTaskCard = (task: StudioTask) => {
    const isOverdue = task.status !== 'done' && task.dueDate && task.dueDate < todayIso;
    const priorityStyles =
      task.priority === 'High'
        ? 'bg-[#FFEBE6] text-[#BF2600] border-[#FFBDAD]'
        : task.priority === 'Low'
        ? 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]'
        : 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]';

    return (
      <div
        key={task.id}
        className="bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#B3D4FF] rounded-xl p-3 space-y-2 transition-colors"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-mono text-[10.5px] font-bold text-[#0052CC]">
              {task.key}
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-input)] text-[var(--txt-2)] border border-[var(--border)]">
              {task.module}
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${priorityStyles}`}>
              {task.priority}
            </span>
          </div>
          {(canEdit || canDelete) && (
            <>
              <div className="md:hidden shrink-0">
                <MobileThreeDotMenu
                  size="sm"
                  testId={`plan-task-card-menu-${task.id}`}
                  title={task.key}
                  subtitle={task.title}
                  ariaLabel={`Options for task ${task.key}`}
                  items={[
                    {
                      id: 'cycle-status',
                      label:
                        task.status === 'todo'
                          ? 'Start Task (In Progress)'
                          : task.status === 'inprogress'
                          ? 'Mark Task Done'
                          : 'Reopen Task (To Do)',
                      icon:
                        task.status === 'todo' ? (
                          <CircleDot className="w-4 h-4 text-[#0052CC]" />
                        ) : task.status === 'inprogress' ? (
                          <CheckCircle2 className="w-4 h-4 text-[#006644]" />
                        ) : (
                          <Clock className="w-4 h-4 text-[#42526E]" />
                        ),
                      tone: 'primary',
                      hidden: !canEdit,
                      onClick: () => cycleStatus(task),
                    },
                    {
                      id: 'delete',
                      label: 'Delete Task',
                      icon: <Trash2 className="w-4 h-4" />,
                      tone: 'danger',
                      hidden: !canDelete,
                      onClick: () => onDeleteTask(task.id),
                    },
                  ]}
                />
              </div>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label={`Delete task ${task.key}`}
                  className="hidden md:inline-flex p-1 rounded hover:bg-[#FFEBE6] text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
        </div>

        <div
          className={`text-xs font-bold leading-snug ${
            task.status === 'done'
              ? 'line-through text-[var(--txt-3)]'
              : 'text-[var(--txt)]'
          }`}
        >
          {task.title}
        </div>

        {task.description && (
          <p className="text-[11px] text-[var(--txt-3)] line-clamp-2">
            {task.description}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)] text-[11px] text-[var(--txt-3)] flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
              <User className="w-3 h-3 shrink-0" />
              {task.assignee || 'Unassigned'}
            </span>
            {task.dueDate && (
              <span
                className={`inline-flex items-center gap-1 font-mono ${
                  isOverdue ? 'text-[#DE350B] font-bold' : ''
                }`}
              >
                <Calendar className="w-3 h-3 shrink-0" />
                {task.dueDate}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => cycleStatus(task)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--bg-input)] hover:bg-[#DEEBFF] text-[10.5px] font-bold text-[#0052CC] cursor-pointer"
          >
            {task.status === 'todo' && <CircleDot className="w-3 h-3" />}
            {task.status === 'inprogress' && <Clock className="w-3 h-3" />}
            {task.status === 'done' && (
              <CheckCircle2
                key={`done-chk-${task.id}`}
                className="w-3 h-3 text-[#00875A] fs-check-pop"
              />
            )}
            <span>
              {task.status === 'todo'
                ? 'Start'
                : task.status === 'inprogress'
                ? 'Complete'
                : 'Reopen'}
            </span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4" data-testid="plan-tasks-tab">
      {/* Top KPI + Actions Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 sm:p-3.5">
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap min-w-0 flex-1">
            <div>
              <div className="text-[10.5px] sm:text-[11px] uppercase tracking-wider font-bold text-[var(--txt-3)]">
                Project Tasks
              </div>
              <div className="text-sm sm:text-base font-extrabold text-[var(--txt)]">
                {projectTasks.length} Task{projectTasks.length === 1 ? '' : 's'}
              </div>
            </div>
            <div className="h-7 w-px bg-[var(--border)] hidden sm:block" />
            <div className="hidden sm:flex items-center gap-3 text-xs text-[var(--txt-2)] flex-wrap">
              <span>
                <strong>{counts.todo}</strong> To Do
              </span>
              <span>
                <strong className="text-[#0052CC]">{counts.inprogress}</strong> In Progress
              </span>
              <span>
                <strong className="text-[#006644]">{counts.done}</strong> Done
              </span>
              {counts.overdue > 0 && (
                <span className="text-[#DE350B] font-bold">
                  {counts.overdue} Overdue
                </span>
              )}
            </div>
          </div>

          {/* Mobile Major CTA + Three-Dot Menu (< md) */}
          <div className="ml-auto flex md:hidden items-center justify-end gap-1.5 shrink-0">
            {canCreate && (
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </button>
            )}
            <MobileThreeDotMenu
              testId="tasks-mobile-top-menu"
              title="Project Tasks Options"
              subtitle={`${counts.todo} To Do · ${counts.inprogress} In Progress · ${counts.done} Done`}
              ariaLabel="Project Tasks options"
              badgeCount={activeFilterCount}
              headerSlot={
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]">
                      Filters
                    </span>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setStageFilter('All');
                          setPriorityFilter('All');
                          setSearchQuery('');
                        }}
                        className="text-[11px] font-bold text-[#DE350B] hover:underline cursor-pointer"
                      >
                        Clear All ({activeFilterCount})
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={stageFilter}
                      onChange={(e) =>
                        setStageFilter(e.target.value as 'All' | StudioTask['module'])
                      }
                      aria-label="Mobile filter project tasks by stage"
                      className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st === 'All' ? 'All Stages' : st}
                        </option>
                      ))}
                    </select>
                    <select
                      value={priorityFilter}
                      onChange={(e) =>
                        setPriorityFilter(e.target.value as 'All' | StudioTask['priority'])
                      }
                      aria-label="Mobile filter project tasks by priority"
                      className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                    >
                      <option value="All">All Priorities</option>
                      <option value="High">High Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="Low">Low Priority</option>
                    </select>
                  </div>
                </div>
              }
              items={[
                {
                  id: 'view-board',
                  label: 'Board View (Kanban)',
                  icon: <LayoutGrid className="w-4 h-4 text-[#0052CC]" />,
                  active: viewMode === 'board',
                  onClick: () => setViewMode('board'),
                },
                {
                  id: 'view-list',
                  label: 'List View',
                  icon: <List className="w-4 h-4 text-[#0052CC]" />,
                  active: viewMode === 'list',
                  onClick: () => setViewMode('list'),
                },
                {
                  id: 'checklists',
                  label: 'Pre-Prod Checklists',
                  icon: <Layers className="w-4 h-4 text-[#0052CC]" />,
                  tone: 'primary',
                  active: templatesOpen,
                  separatorBefore: true,
                  hidden: !canCreate,
                  onClick: () => setTemplatesOpen((v) => !v),
                },
                {
                  id: 'from-breakdown',
                  label: 'Generate from Breakdown',
                  icon: <Sparkles className="w-4 h-4 text-[var(--txt-2)]" />,
                  hidden: !canCreate,
                  onClick: handleAutoFromBreakdown,
                },
                {
                  id: 'export-csv',
                  label: 'Export Tasks CSV',
                  icon: <Download className="w-4 h-4 text-[var(--txt-2)]" />,
                  separatorBefore: canCreate,
                  hidden: !canExport,
                  onClick: handleExportCsv,
                },
                {
                  id: 'full-hub',
                  label: 'Open Full Tasks Hub',
                  icon: <ExternalLink className="w-4 h-4 text-[var(--txt-2)]" />,
                  hidden: !onOpenFullTasksHub,
                  onClick: () => onOpenFullTasksHub?.(),
                },
              ]}
            />
          </div>
        </div>

        {/* Desktop md+ Full Action Bar (Unchanged) */}
        <div className="hidden md:flex items-center gap-2 flex-wrap">
          {canCreate && (
            <>
              <button
                type="button"
                onClick={() => setTemplatesOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B3D4FF] bg-[#DEEBFF]/70 hover:bg-[#DEEBFF] text-[#0052CC] text-xs font-bold cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Pre-Prod Checklists</span>
              </button>
              <button
                type="button"
                onClick={handleAutoFromBreakdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] hover:text-[#0052CC] text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>From Breakdown</span>
              </button>
            </>
          )}
          {canExport && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          )}
          {onOpenFullTasksHub && (
            <button
              type="button"
              onClick={onOpenFullTasksHub}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] text-xs font-semibold cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Full Tasks Hub</span>
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Pre-Prod Checklist Templates Picker */}
      {templatesOpen && canCreate && (
        <div
          data-testid="preprod-templates-drawer"
          className="bg-[#F4F8FF] border border-[#B3D4FF] rounded-xl p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-[#172B4D]">
              1-Click Pre-Production Checklist Packs
            </div>
            <button
              type="button"
              onClick={() => setTemplatesOpen(false)}
              aria-label="Close templates"
              className="p-1 rounded text-[#5E6C84] hover:text-[#172B4D] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {PREPROD_TASK_TEMPLATES.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => handleApplyTemplate(pack.id)}
                className="text-left p-3 rounded-lg bg-white border border-[#DFE1E6] hover:border-[#0052CC] transition-colors cursor-pointer space-y-1"
              >
                <div className="text-xs font-bold text-[#0052CC]">{pack.name}</div>
                <div className="text-[11px] text-[#5E6C84] leading-snug">
                  {pack.description}
                </div>
                <div className="text-[10px] font-bold text-[#006644] pt-0.5">
                  + {pack.items.length} tasks
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search, Stage Filters & View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 flex-wrap">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-[var(--txt-3)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks by title, key, or assignee..."
              aria-label="Search project tasks"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs text-[var(--txt)] focus:outline-none focus:border-[#0052CC]"
            />
          </div>
          <select
            value={stageFilter}
            onChange={(e) =>
              setStageFilter(e.target.value as 'All' | StudioTask['module'])
            }
            aria-label="Filter tasks by stage"
            className="hidden md:block px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
          >
            {STAGES.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? 'All Stages' : st}
              </option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as 'All' | StudioTask['priority'])
            }
            aria-label="Filter tasks by priority"
            className="hidden md:block px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>
        </div>

        <div className="hidden md:inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-card)] p-0.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
              viewMode === 'board'
                ? 'bg-[#0052CC] text-white'
                : 'text-[var(--txt-2)]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#0052CC] text-white'
                : 'text-[var(--txt-2)]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
        </div>
      </div>

      {/* Board or List Content */}
      {filteredTasks.length === 0 ? (
        <div className="bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-xl p-8 text-center space-y-2">
          <CheckSquare className="w-9 h-9 text-[var(--txt-3)] mx-auto" />
          <div className="text-sm font-bold text-[var(--txt)]">
            No tasks match your filter
          </div>
          <p className="text-xs text-[var(--txt-3)]">
            Use <strong>Pre-Prod Checklists</strong> or <strong>Add Task</strong> to start planning {project.name}.
          </p>
        </div>
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            return (
              <div
                key={col.id}
                className="bg-[var(--bg-input)] border border-[var(--border)] rounded-xl p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: col.dotColor }}
                    />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--txt)]">
                      {col.label}
                    </span>
                  </div>
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded"
                    style={{ background: col.badgeBg, color: col.badgeText }}
                  >
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {colTasks.length === 0 ? (
                    <div className="text-[11px] text-[var(--txt-3)] text-center py-4 border border-dashed border-[var(--border)] rounded-lg">
                      No tasks in {col.label}
                    </div>
                  ) : (
                    colTasks.map(renderTaskCard)
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredTasks.map(renderTaskCard)}
        </div>
      )}

      {/* Add Task Modal */}
      {addModalOpen && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateTask}
            className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
              <h3 className="text-sm font-extrabold text-[var(--txt)]">
                Add Project Task
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close task dialog"
                className="p-1.5 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-bold text-[var(--txt-2)]">Task Title *</span>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Confirm soundstage power generator booking"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Stage</span>
                  <select
                    value={newModule}
                    onChange={(e) =>
                      setNewModule(e.target.value as StudioTask['module'])
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  >
                    <option value="Write">Write</option>
                    <option value="Breakdown">Breakdown</option>
                    <option value="Visualize">Visualize</option>
                    <option value="Plan">Plan</option>
                    <option value="Shoot">Shoot</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Priority</span>
                  <select
                    value={newPriority}
                    onChange={(e) =>
                      setNewPriority(e.target.value as StudioTask['priority'])
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Due Date</span>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-bold text-[var(--txt-2)]">Assignee</span>
                <input
                  type="text"
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                  placeholder="Department or crew member"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-[var(--txt-2)]">Notes</span>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Optional details or links..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-semibold text-[var(--txt-2)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                Create Task
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
