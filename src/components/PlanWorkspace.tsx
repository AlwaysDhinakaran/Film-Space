import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  CheckSquare,
  Calendar,
  Image as ImageIcon,
  Lock,
  Flag,
} from 'lucide-react';
import {
  canUserPerformAction,
  type EffectiveUserAccessProfile,
  type ModuleRecord,
  type Project,
  type StudioTask,
  type TeamPermissionLevel,
  type TeamUserAccount,
} from '../utils/studioLogic';
import { parseBreakdownsFromModuleRecords } from '../utils/breakdownLogic';
import {
  mapPlanTabToSubModuleTitle,
  parseCalendarEventsFromModuleRecords,
  parseContactsFromModuleRecords,
  parseMediaAssetsFromModuleRecords,
  serializeCalendarEventToModuleRecord,
  serializeContactToModuleRecord,
  serializeMediaAssetToModuleRecord,
  type PlanCalendarEvent,
  type PlanContactItem,
  type PlanMediaAsset,
  type PlanTabId,
} from '../utils/planLogic';
import {
  parseMediaFoldersFromModuleRecords,
  serializeMediaFolderToModuleRecord,
  type MediaAutoBackupState,
  type MediaFolderRecord,
} from '../utils/mediaExplorerLogic';
import { PlanContactsTab } from './plan/PlanContactsTab';
import { PlanTasksTab } from './plan/PlanTasksTab';
import { PlanCalendarsTab } from './plan/PlanCalendarsTab';
import { PlanMediaLibraryTab } from './plan/PlanMediaLibraryTab';
import { useSlidingTabIndicator } from './MotionPrimitives';

interface PlanWorkspaceProps {
  project: Project;
  initialTab: PlanTabId;
  records: ModuleRecord[];
  onUpdateRecords: (
    updater: ModuleRecord[] | ((prev: ModuleRecord[]) => ModuleRecord[])
  ) => void;
  deletedModuleRecordIds?: string[];
  onDeleteModuleRecords?: (
    recordIds: string[],
    driveFileIdsToTrash?: string[],
    opts?: { skipTombstone?: boolean }
  ) => void;
  pendingDriveTrashIds?: string[];
  onQueueDriveTrash?: (driveFileIds: string[]) => void;
  onClearQueuedDriveTrash?: (driveFileIds: string[]) => void;
  mediaAutoBackupState?: MediaAutoBackupState;
  totalPendingMediaAllProjects?: number;
  onToggleMediaAutoBackup?: (enabled: boolean) => void;
  onRunMediaAutoBackupNow?: () => Promise<void | { ok: boolean; message: string }>;
  onMarkMediaBackupCompleted?: (summary: {
    uploadedCount: number;
    trashedCount: number;
    missingLocalCount?: number;
  }) => void;
  onOpenDriveSettings?: () => void;
  tasks: StudioTask[];
  onUpdateTasks: (
    updater: StudioTask[] | ((prev: StudioTask[]) => StudioTask[])
  ) => void;
  teamUsers: TeamUserAccount[];
  effectivePermission: TeamPermissionLevel;
  effectiveAccess?: EffectiveUserAccessProfile;
  canExportOrCopy: boolean;
  projectFrozen?: boolean;
  currentActorLabel: string;
  mainNavOpen: boolean;
  onToggleMainNav: () => void;
  onBack: () => void;
  onOpenSubModule: (subModuleTitle: string) => void;
  onOpenFullTasksHub?: () => void;
  onShareToTeamChat?: (title: string, summaryText: string) => void;
  onMessageContactInChat?: (contact: PlanContactItem) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
  onLogAuditEvent?: (action: string, details: string) => void;
}

export const PlanWorkspace: React.FC<PlanWorkspaceProps> = ({
  project,
  initialTab,
  records,
  onUpdateRecords,
  deletedModuleRecordIds = [],
  onDeleteModuleRecords,
  pendingDriveTrashIds = [],
  onQueueDriveTrash,
  onClearQueuedDriveTrash,
  mediaAutoBackupState,
  totalPendingMediaAllProjects,
  onToggleMediaAutoBackup,
  onRunMediaAutoBackupNow,
  onMarkMediaBackupCompleted,
  onOpenDriveSettings,
  tasks,
  onUpdateTasks,
  teamUsers,
  effectivePermission,
  effectiveAccess,
  canExportOrCopy,
  projectFrozen = false,
  currentActorLabel,
  mainNavOpen,
  onToggleMainNav,
  onBack,
  onOpenSubModule,
  onOpenFullTasksHub,
  onShareToTeamChat,
  onMessageContactInChat,
  showToast,
  onLogAuditEvent,
}) => {
  const [activeTab, setActiveTab] = useState<PlanTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const canCreateContacts =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_contacts', 'create')
      : canUserPerformAction(effectivePermission, 'edit_content'));
  const canEditContacts =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_contacts', 'edit')
      : canUserPerformAction(effectivePermission, 'edit_content'));
  const canDeleteContacts =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_contacts', 'deleteTemp') ||
        effectiveAccess.canSubModule('plan_contacts', 'deletePerm')
      : canUserPerformAction(effectivePermission, 'manage_projects'));
  const canExportContacts = effectiveAccess
    ? effectiveAccess.canSubModule('plan_contacts', 'export')
    : canExportOrCopy;
  const canCopyContacts = effectiveAccess
    ? effectiveAccess.canSubModule('plan_contacts', 'clipboardCopy')
    : canExportOrCopy;

  const canCreateTasks =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_tasks', 'create')
      : canUserPerformAction(effectivePermission, 'edit_tasks'));
  const canEditTasks =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_tasks', 'edit')
      : canUserPerformAction(effectivePermission, 'edit_tasks'));
  const canDeleteTasks =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_tasks', 'deleteTemp') ||
        effectiveAccess.canSubModule('plan_tasks', 'deletePerm')
      : canUserPerformAction(effectivePermission, 'manage_projects'));
  const canExportTasks = effectiveAccess
    ? effectiveAccess.canSubModule('plan_tasks', 'export')
    : canExportOrCopy;

  const canCreateCalendars =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_calendars', 'create')
      : canUserPerformAction(effectivePermission, 'edit_content'));
  const canEditCalendars =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_calendars', 'edit')
      : canUserPerformAction(effectivePermission, 'edit_content'));
  const canDeleteCalendars =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canSubModule('plan_calendars', 'deleteTemp') ||
        effectiveAccess.canSubModule('plan_calendars', 'deletePerm')
      : canUserPerformAction(effectivePermission, 'manage_projects'));
  const canExportCalendars = effectiveAccess
    ? effectiveAccess.canSubModule('plan_calendars', 'export')
    : canExportOrCopy;

  // Media Library: Upload is STRICTLY Master Admin Only!
  // All other Media Library permissions strictly reflect the role's checked boxes.
  const canUploadMedia =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canMediaLibrary('upload')
      : canUserPerformAction(effectivePermission, 'edit_content'));
  const canDownloadMedia = effectiveAccess
    ? effectiveAccess.canMediaLibrary('download')
    : canExportOrCopy;
  const canDeleteMediaTemp =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canMediaLibrary('deleteTemp')
      : canUserPerformAction(effectivePermission, 'manage_projects'));
  const canDeleteMediaPerm =
    !projectFrozen &&
    (effectiveAccess
      ? effectiveAccess.canMediaLibrary('deletePerm')
      : canUserPerformAction(effectivePermission, 'manage_projects'));
  const canCopyMediaClipboard = effectiveAccess
    ? effectiveAccess.capabilities.canCopyClipboard
    : canExportOrCopy;

  const canShareChatAllowed =
    effectiveAccess
      ? effectiveAccess.canChatAccess() &&
        effectiveAccess.capabilities.canShareToChat &&
        effectiveAccess.chatAccess !== 'read_only'
      : true;
  const maskContactPii = Boolean(effectiveAccess?.maskContactPii);

  const breakdowns = useMemo(
    () => parseBreakdownsFromModuleRecords(records, project.id),
    [records, project.id]
  );

  const contacts = useMemo(
    () => parseContactsFromModuleRecords(records, project.id),
    [records, project.id]
  );

  const calendarEvents = useMemo(
    () => parseCalendarEventsFromModuleRecords(records, project.id),
    [records, project.id]
  );

  const mediaAssets = useMemo(
    () => parseMediaAssetsFromModuleRecords(records, project.id),
    [records, project.id]
  );

  const mediaFolders = useMemo(
    () => parseMediaFoldersFromModuleRecords(records, project.id),
    [records, project.id]
  );

  const projectTasksCount = useMemo(
    () => tasks.filter((t) => t.projectId === project.id).length,
    [tasks, project.id]
  );

  const handleTabSwitch = (tab: PlanTabId) => {
    setActiveTab(tab);
    onOpenSubModule(mapPlanTabToSubModuleTitle(tab));
  };

  const upsertRecord = (record: ModuleRecord) => {
    onUpdateRecords((prev) => {
      const idx = prev.findIndex((r) => r.id === record.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = record;
        return next;
      }
      return [record, ...prev];
    });
  };

  const upsertManyRecords = (newRecords: ModuleRecord[]) => {
    if (newRecords.length === 0) return;
    onUpdateRecords((prev) => {
      const map = new Map(prev.map((r) => [r.id, r]));
      newRecords.forEach((r) => map.set(r.id, r));
      return [...newRecords, ...prev.filter((r) => !newRecords.some((n) => n.id === r.id))];
    });
  };

  const removeRecord = (recordId: string, driveFileIdsToTrash?: string[]) => {
    if (onDeleteModuleRecords) {
      onDeleteModuleRecords([recordId], driveFileIdsToTrash);
    } else {
      onUpdateRecords((prev) => prev.filter((r) => r.id !== recordId));
    }
  };

  const removeManyRecords = (
    recordIds: string[],
    driveFileIdsToTrash?: string[],
    opts?: { skipTombstone?: boolean }
  ) => {
    if (recordIds.length === 0) return;
    if (onDeleteModuleRecords) {
      onDeleteModuleRecords(recordIds, driveFileIdsToTrash, opts);
    } else {
      const idSet = new Set(recordIds);
      onUpdateRecords((prev) => prev.filter((r) => !idSet.has(r.id)));
    }
  };

  const handleSaveContact = (contact: PlanContactItem) => {
    upsertRecord(serializeContactToModuleRecord(contact, currentActorLabel));
    onLogAuditEvent?.(
      'Updated Project Contact',
      `${contact.name} (${contact.role} · ${contact.department})`
    );
  };

  const handleSaveManyContacts = (items: PlanContactItem[]) => {
    upsertManyRecords(
      items.map((c) => serializeContactToModuleRecord(c, currentActorLabel))
    );
    onLogAuditEvent?.(
      'Imported Project Contacts',
      `Added ${items.length} contact(s) to ${project.name}`
    );
  };

  const handleDeleteContact = (contactId: string) => {
    const target = contacts.find((c) => c.id === contactId);
    removeRecord(contactId);
    showToast(`Removed ${target?.name || 'contact'}`, 'warn');
  };

  const handleSaveEvent = (ev: PlanCalendarEvent) => {
    upsertRecord(serializeCalendarEventToModuleRecord(ev, currentActorLabel));
    onLogAuditEvent?.(
      'Updated Production Calendar',
      `${ev.title} on ${ev.date} (${ev.eventType})`
    );
  };

  const handleDeleteEvent = (eventId: string) => {
    const target = calendarEvents.find((e) => e.id === eventId);
    removeRecord(eventId);
    showToast(`Deleted "${target?.title || 'event'}"`, 'warn');
  };

  const handleSaveAsset = (asset: PlanMediaAsset) => {
    upsertRecord(serializeMediaAssetToModuleRecord(asset, currentActorLabel));
    onLogAuditEvent?.(
      'Updated Media Library',
      `${asset.title} [${asset.folderPath || asset.category}] (${asset.approvalStatus})`
    );
  };

  const handleSaveManyAssets = (items: PlanMediaAsset[]) => {
    if (items.length === 0) return;
    upsertManyRecords(
      items.map((a) => serializeMediaAssetToModuleRecord(a, currentActorLabel))
    );
    onLogAuditEvent?.(
      'Updated Media Library Files',
      `Saved ${items.length} file(s) in ${project.name} Media Library`
    );
  };

  const handleDeleteAsset = (
    assetId: string,
    opts?: { silent?: boolean; queueDriveFileId?: string }
  ) => {
    const target = mediaAssets.find((a) => a.id === assetId);
    removeRecord(assetId, opts?.queueDriveFileId ? [opts.queueDriveFileId] : undefined);
    if (!opts?.silent) {
      showToast(`Removed "${target?.title || 'file'}" from Media Library`, 'warn');
    }
  };

  const handleDeleteManyAssets = (
    assetIds: string[],
    opts?: { silent?: boolean; queueDriveFileIds?: string[]; skipTombstone?: boolean }
  ) => {
    if (assetIds.length === 0) return;
    removeManyRecords(assetIds, opts?.queueDriveFileIds, {
      skipTombstone: opts?.skipTombstone,
    });
    if (!opts?.silent) {
      showToast(`Removed ${assetIds.length} file(s) from Media Library`, 'warn');
    }
  };

  const handleSaveFolder = (folder: MediaFolderRecord) => {
    upsertRecord(serializeMediaFolderToModuleRecord(folder, currentActorLabel));
    onLogAuditEvent?.('Updated Media Folder', `${folder.path} in ${project.name}`);
  };

  const handleSaveManyFolders = (items: MediaFolderRecord[]) => {
    if (items.length === 0) return;
    upsertManyRecords(
      items.map((f) => serializeMediaFolderToModuleRecord(f, currentActorLabel))
    );
  };

  const handleDeleteFolderRecords = (folderIds: string[], queueDriveFolderIds?: string[]) => {
    if (folderIds.length === 0) return;
    removeManyRecords(folderIds, queueDriveFolderIds);
  };

  const allTabs: Array<{
    id: PlanTabId;
    label: string;
    shortLabel: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    {
      id: 'contacts',
      label: 'Project Contacts',
      shortLabel: 'Contacts',
      count: contacts.length,
      icon: Users,
      visible: effectiveAccess
        ? effectiveAccess.canSubModule('plan_contacts', 'view')
        : true,
    },
    {
      id: 'tasks',
      label: 'Tasks',
      shortLabel: 'Tasks',
      count: projectTasksCount,
      icon: CheckSquare,
      visible: effectiveAccess
        ? effectiveAccess.canSubModule('plan_tasks', 'view')
        : true,
    },
    {
      id: 'calendars',
      label: 'Calendars',
      shortLabel: 'Calendar',
      count: calendarEvents.length + breakdowns.reduce((acc, b) => acc + (b.shootDays?.length || 0), 0),
      icon: Calendar,
      visible: effectiveAccess
        ? effectiveAccess.canSubModule('plan_calendars', 'view')
        : true,
    },
    {
      id: 'media',
      label: 'Media Library',
      shortLabel: 'Media',
      count: mediaAssets.length,
      icon: ImageIcon,
      visible: effectiveAccess
        ? effectiveAccess.canMediaLibrary('view')
        : true,
    },
  ];

  const tabs = allTabs.filter((t) => t.visible);
  const visibleTabIdsKey = tabs.map((t) => t.id).join(',');
  const planTabIndicator = useSlidingTabIndicator(activeTab, [visibleTabIdsKey]);

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((t) => t.id === activeTab)) {
      setActiveTab(tabs[0].id);
    }
  }, [visibleTabIdsKey, activeTab]);

  return (
    <div
      data-testid="plan-workspace-suite"
      className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[var(--bg)]"
    >
      {/* Unified Plan Suite Header */}
      <header className="bg-[var(--bg-card)] border-b border-[var(--border)] px-3 sm:px-5 pt-2.5 sm:pt-3 shrink-0">
        <div className="flex items-center justify-between gap-2 pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onToggleMainNav}
              aria-label={mainNavOpen ? 'Close Navigation Sidebar' : 'Open Navigation Sidebar'}
              className="hidden md:inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] cursor-pointer shrink-0"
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
              aria-label="Back to Project"
              className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt-2)] cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-lg bg-[#0052CC] text-white flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-[var(--txt)] truncate">
                  {project.name} · Plan Suite
                </h1>
                {projectFrozen && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFEBE6] text-[#BF2600] shrink-0">
                    <Lock className="w-3 h-3" />
                    Frozen
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--txt-3)] truncate">
                Pre-production Contacts, Tasks, Production Calendar &amp; Media Library
              </p>
            </div>
          </div>
        </div>

        {/* Shared 4-Tab Bar (Desktop & Mobile Responsive) */}
        <nav
          ref={planTabIndicator.containerRef}
          aria-label="Plan Workspace Tabs"
          data-testid="plan-suite-tabbar"
          className="relative grid grid-cols-4 sm:flex sm:items-center sm:gap-2 -mb-px"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={planTabIndicator.registerTab(tab.id)}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabSwitch(tab.id)}
                className={`inline-flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 px-1 sm:px-4 py-2.5 text-[11px] sm:text-xs font-bold border-b-2 whitespace-nowrap transition-colors cursor-pointer min-w-0 ${
                  isActive
                    ? 'border-transparent text-[#0052CC]'
                    : 'border-transparent text-[var(--txt-3)] hover:text-[var(--txt)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline-block" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span
                  className={`text-[9.5px] sm:text-[10px] font-mono px-1 sm:px-1.5 py-0.5 rounded shrink-0 ${
                    isActive
                      ? 'bg-[#DEEBFF] text-[#0052CC]'
                      : 'bg-[var(--bg-input)] text-[var(--txt-3)]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
          {planTabIndicator.indicator.visible && (
            <span
              aria-hidden="true"
              className={`fs-tab-indicator absolute bottom-0 left-0 h-[2px] rounded-full bg-[#0052CC] ${
                planTabIndicator.hasInitialized ? 'fs-tab-indicator-animated' : ''
              }`}
              style={{
                width: `${planTabIndicator.indicator.width}px`,
                transform: `translate3d(${planTabIndicator.indicator.x}px, 0, 0)`,
              }}
            />
          )}
        </nav>
      </header>

      {/* Active Tab Content — Full Width Edge-to-Edge (No Empty Left/Right Gutters) */}
      {activeTab === 'media' && tabs.some((t) => t.id === 'media') ? (
        <div key="plan-tab-media" className="fs-anim-view flex-1 min-h-0 flex flex-col overflow-hidden pb-16 md:pb-0">
          <PlanMediaLibraryTab
            project={project}
            assets={mediaAssets}
            customFolders={mediaFolders}
            canUpload={canUploadMedia}
            canCreate={canUploadMedia}
            canEdit={canUploadMedia}
            canDownload={canDownloadMedia}
            canDeleteTemp={canDeleteMediaTemp}
            canDeletePerm={canDeleteMediaPerm}
            canDelete={canDeleteMediaTemp || canDeleteMediaPerm}
            canExport={canDownloadMedia}
            canCopyClipboard={canCopyMediaClipboard}
            actorLabel={currentActorLabel}
            onSaveAsset={handleSaveAsset}
            onSaveManyAssets={handleSaveManyAssets}
            onDeleteAsset={handleDeleteAsset}
            onDeleteManyAssets={handleDeleteManyAssets}
            onSaveFolder={handleSaveFolder}
            onSaveManyFolders={handleSaveManyFolders}
            onDeleteFolderRecords={handleDeleteFolderRecords}
            deletedModuleRecordIds={deletedModuleRecordIds}
            pendingDriveTrashIds={pendingDriveTrashIds}
            onQueueDriveTrash={onQueueDriveTrash}
            onClearQueuedDriveTrash={onClearQueuedDriveTrash}
            mediaAutoBackupState={mediaAutoBackupState}
            totalPendingMediaAllProjects={totalPendingMediaAllProjects}
            onToggleMediaAutoBackup={onToggleMediaAutoBackup}
            onRunMediaAutoBackupNow={onRunMediaAutoBackupNow}
            onMarkMediaBackupCompleted={onMarkMediaBackupCompleted}
            onOpenDriveSettings={onOpenDriveSettings}
            onShareAssetToChat={
              onShareToTeamChat && canShareChatAllowed
                ? (asset) => {
                    const summary = [
                      `Folder: ${asset.folderPath || asset.category} (${asset.approvalStatus})`,
                      asset.linkedScenes.length
                        ? `Scenes: Sc ${asset.linkedScenes.join(', ')}`
                        : '',
                      asset.driveWebViewLink
                        ? `Google Drive: ${asset.driveWebViewLink}`
                        : asset.url && !asset.url.startsWith('data:')
                        ? `Link: ${asset.url}`
                        : '',
                      asset.notes ? `Notes: ${asset.notes}` : '',
                    ]
                      .filter(Boolean)
                      .join('\n');
                    onShareToTeamChat(
                      `Media Library: ${asset.title}`,
                      summary || `Shared "${asset.title}" from ${project.name} Media Library.`
                    );
                  }
                : undefined
            }
            showToast={showToast}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-3 sm:py-4 pb-24 md:pb-8">
          <div key={`plan-tab-${activeTab}`} className="fs-anim-view w-full">
            {activeTab === 'contacts' && tabs.some((t) => t.id === 'contacts') && (
              <PlanContactsTab
                project={project}
                contacts={contacts}
                breakdowns={breakdowns}
                teamUsers={teamUsers}
                canCreate={canCreateContacts && !maskContactPii}
                canEdit={canEditContacts && !maskContactPii}
                canDelete={canDeleteContacts && !maskContactPii}
                canExport={canExportContacts && !maskContactPii}
                canCopyClipboard={canCopyContacts && !maskContactPii}
                maskContactPii={maskContactPii}
                actorLabel={currentActorLabel}
                onSaveContact={handleSaveContact}
                onSaveManyContacts={handleSaveManyContacts}
                onDeleteContact={handleDeleteContact}
                onMessageInTeamChat={canShareChatAllowed ? onMessageContactInChat : undefined}
                showToast={showToast}
              />
            )}

            {activeTab === 'tasks' && tabs.some((t) => t.id === 'tasks') && (
              <PlanTasksTab
                project={project}
                tasks={tasks}
                breakdowns={breakdowns}
                teamUsers={teamUsers}
                canCreate={canCreateTasks}
                canEdit={canEditTasks}
                canDelete={canDeleteTasks}
                canExport={canExportTasks}
                actorLabel={currentActorLabel}
                onAddTasks={(newTasks) => {
                  onUpdateTasks((prev) => [...newTasks, ...prev]);
                  onLogAuditEvent?.(
                    'Added Project Tasks',
                    `Added ${newTasks.length} task(s) in Plan Suite`
                  );
                }}
                onUpdateTask={(updated) => {
                  onUpdateTasks((prev) =>
                    prev.map((t) => (t.id === updated.id ? updated : t))
                  );
                }}
                onDeleteTask={(taskId) => {
                  onUpdateTasks((prev) => prev.filter((t) => t.id !== taskId));
                  showToast('Deleted task', 'warn');
                }}
                onOpenFullTasksHub={onOpenFullTasksHub}
                showToast={showToast}
              />
            )}

            {activeTab === 'calendars' && tabs.some((t) => t.id === 'calendars') && (
              <PlanCalendarsTab
                project={project}
                customEvents={calendarEvents}
                breakdowns={breakdowns}
                tasks={tasks}
                contacts={contacts}
                canCreate={canCreateCalendars}
                canEdit={canEditCalendars}
                canDelete={canDeleteCalendars}
                canExport={canExportCalendars}
                actorLabel={currentActorLabel}
                onSaveEvent={handleSaveEvent}
                onDeleteEvent={handleDeleteEvent}
                onOpenStripboard={() => onOpenSubModule('Stripboards')}
                onOpenTasksTab={() => handleTabSwitch('tasks')}
                showToast={showToast}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
