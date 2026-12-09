import {
  buildDocExportContent,
  buildFountainText,
  buildProjectDataBundle,
  buildProjectSummaryText,
  buildTeamChatAdminSettings,
  buildTxtExport,
  extractShotListFromRecords,
  getInitials,
  parseExportFile,
  parseLookbooksFromModuleRecords,
  parseScreenplayImport,
  summarizeTeamChatArchiveContents,
  type ModuleRecord,
  type Project,
  type ProjectLookbook,
  type ProjectShotList,
  type ScreenplayDoc,
  type StudioTask,
  type TeamChatBackupArchive,
} from './studioLogic';
import {
  buildDoodCsv,
  buildShootingSchedulePdfHtml,
  parseBreakdownsFromModuleRecords,
} from './breakdownLogic';
import {
  buildCalendarIcs,
  buildContactsCsv,
  buildMediaLibraryIndexText,
  buildMergedCalendarItems,
  parseCalendarEventsFromModuleRecords,
  parseContactsFromModuleRecords,
  parseMediaAssetsFromModuleRecords,
} from './planLogic';
import type { WorkspaceBackupPayload } from '../services/googleDriveSync';

export const DRIVE_ROOT_FOLDER_NAME = 'Film Studio Workspace';
export const DRIVE_WORKSPACE_BACKUP_FILENAME = 'film_studio_workspace_sync.json';
export const DRIVE_CHATS_BACKUP_FILENAME = 'film_studio_team_chats_backup.json';
export const DRIVE_CHATS_READABLE_FILENAME = 'Team_Chats_Readable_Summary.txt';

export const WORKSPACE_BACKUP_FOLDERS = {
  root: DRIVE_ROOT_FOLDER_NAME,
  workspaceBackups: 'Workspace Backups',
  teamChats: 'Team Chats',
  projects: 'Projects',
} as const;

export const PROJECT_SUBFOLDERS = {
  screenplays: 'Screenplays',
  docs: 'Docs & Pitch',
  breakdown: 'Breakdown & Stripboard',
  visualize: 'Visualize',
  planAndShoot: 'Plan & Shoot',
  mediaLibrary: 'Media Library',
} as const;

export interface BackupFileEntry {
  /** Subfolder path segments relative to the backup root (or project root for project-scoped builders). */
  folderSegments: string[];
  fileName: string;
  mimeType: string;
  content: string;
  category: 'workspace_backup' | 'team_chats' | 'project';
}

const BREAKDOWN_MODULE_CATEGORIES = new Set([
  'Script Breakdowns',
  'Stripboards',
  'Elements',
  'Reports',
  'Sides',
]);

const VISUALIZE_MODULE_CATEGORIES = new Set([
  'Shot Lists',
  'Storyboards',
  'Lookbooks',
  'Moodboards',
]);

const PLAN_AND_SHOOT_CATEGORIES = new Set([
  'Call Sheets',
  'Locations',
  'Contacts',
  'Schedule',
  'Calendar',
  'Shooting Schedule',
  'Crew & Cast',
  'Equipment',
  'Budget',
  'Production Notes',
  'Tasks',
]);

/**
 * Produces a clean human-readable folder name safe across Google Drive, Windows, macOS, and Linux.
 */
export function sanitizeFolderName(raw: string, fallback = 'Untitled'): string {
  const cleaned = String(raw || '')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '');
  return cleaned ? cleaned.slice(0, 80) : fallback;
}

/**
 * Produces a filesystem-safe file stem (no extension).
 */
export function sanitizeFileStem(raw: string, fallback = 'File'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^\w\-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
  return cleaned ? cleaned.slice(0, 80) : fallback;
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Identifies legacy unorganized Film Studio files previously saved directly in
 * `My Drive / Film Studio Workspace/` so auto-cleanup removes ONLY Film Studio
 * legacy flat files and never touches unrelated user files.
 */
export function isLegacyFilmStudioRootFile(fileName: string): boolean {
  const trimmed = String(fileName || '').trim();
  if (!trimmed) return false;
  if (trimmed === DRIVE_WORKSPACE_BACKUP_FILENAME) return true;
  if (trimmed === DRIVE_CHATS_BACKUP_FILENAME) return true;
  if (trimmed === DRIVE_CHATS_READABLE_FILENAME) return true;
  if (/_Summary\.txt$/i.test(trimmed)) return true;
  if (/\.fountain$/i.test(trimmed)) return true;
  return false;
}

/**
 * Builds a clean human-readable text archive of all Team Chats settings, departments, channels, group chats & DMs.
 */
export function buildTeamChatsReadableSummary(archive: TeamChatBackupArchive): string {
  const channels = Array.isArray(archive?.channels) ? archive.channels : [];
  const teamGroups = Array.isArray(archive?.teamGroups) ? archive.teamGroups : [];
  const settings = buildTeamChatAdminSettings(archive);
  const summary = summarizeTeamChatArchiveContents(archive, teamGroups);
  const messagesByChannel = archive?.messagesByChannel || {};
  const lines: string[] = [
    '========================================================================',
    'FILM STUDIO — TEAM CHATS READABLE ARCHIVE',
    `Exported At       : ${archive.exportedAt || new Date().toISOString()}`,
    `Channels          : ${summary.totalChannels} (${summary.announcementChannels} Announcement, ${summary.projectChannels} Project, ${summary.departmentChannels} Department, ${summary.customGroupChannels} Custom Group Chats, ${summary.dmChannels} DMs)`,
    `Department Groups : ${summary.departmentGroupsCount}`,
    `Total Messages    : ${summary.totalMessages}`,
    '========================================================================',
    '',
    'CHAT SETTINGS & POLICIES',
    `  Rolling Cloud Relay Limit : ${settings.rollingCloudLimitPerChannel} msgs/channel`,
    `  24h Google Drive Backup   : ${settings.autoBackupEvery24h ? 'Enabled' : 'Disabled'}`,
    `  Include Departments/Groups: ${settings.includeDepartmentChannels ? 'Yes' : 'No'} | Projects: ${settings.includeProjectChannels ? 'Yes' : 'No'} | Custom Group Chats & DMs: ${settings.includeGroupChatsAndDms ? 'Yes' : 'No'}`,
    '',
  ];

  if (teamGroups.length > 0) {
    lines.push('STUDIO DEPARTMENTS & TEAM GROUPS');
    for (const grp of teamGroups) {
      lines.push(
        `  - [${grp.id}] ${grp.name} (${grp.defaultPermission.toUpperCase()})${
          grp.description ? ` — ${grp.description}` : ''
        }`
      );
    }
    lines.push('');
  }

  if (channels.length === 0) {
    lines.push('No channels or messages recorded yet.');
    return lines.join('\n');
  }

  for (const ch of channels) {
    const msgs = Array.isArray(messagesByChannel[ch.id]) ? messagesByChannel[ch.id] : [];
    const kindLabel =
      ch.type === 'dm'
        ? 'Direct Message'
        : ch.type === 'project'
        ? 'Project Channel'
        : ch.type === 'department'
        ? 'Department Channel'
        : ch.type === 'custom'
        ? 'Custom Group Chat'
        : ch.type === 'announcement'
        ? 'Announcement'
        : 'Team Channel';
    const policyFlags: string[] = [];
    if (ch.isAnnouncementOnly) policyFlags.push('Announcement-Only');
    if (ch.allowGuestRead) policyFlags.push('Guest-Readable');
    if (ch.frozen) policyFlags.push('Frozen/Locked');
    if (ch.groupId) policyFlags.push(`Dept: ${ch.groupId}`);
    if (ch.projectId) policyFlags.push(`Project: ${ch.projectName || ch.projectId}`);
    const membersLabel =
      Array.isArray(ch.memberIds) && ch.memberIds.includes('ALL')
        ? 'All Studio Crew'
        : `${(ch.memberIds || []).length} members (${(ch.memberIds || []).join(', ')})`;

    lines.push(`------------------------------------------------------------------------`);
    lines.push(`[${kindLabel}] ${ch.name} (${msgs.length} messages)`);
    lines.push(
      `Settings   : Members: ${membersLabel}${
        policyFlags.length > 0 ? ` | Flags: ${policyFlags.join(', ')}` : ''
      }`
    );
    if (ch.description) {
      lines.push(`Description: ${ch.description}`);
    }
    lines.push(`------------------------------------------------------------------------`);
    if (msgs.length === 0) {
      lines.push('  (No messages)');
    } else {
      for (const m of msgs) {
        const ts = m.createdAt ? new Date(m.createdAt).toLocaleString() : '';
        const sender = m.senderName || 'Team Member';
        const role = m.senderRole ? ` (${m.senderRole})` : '';
        const body = String(m.text || '').replace(/\r?\n/g, '\n    ');
        lines.push(`  [${ts}] ${sender}${role}: ${body}`);
        if (m.poll && m.poll.question) {
          const opts = (m.poll.options || [])
            .map((o) => `${o.text} (${(o.voterIds || []).length})`)
            .join(' | ');
          lines.push(`    [Poll] ${m.poll.question} -> ${opts}`);
        }
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Builds a clean CSV checklist of tasks belonging to a project.
 */
export function buildProjectTasksCsv(project: Project, tasks: StudioTask[]): string {
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const header = ['Key', 'Title', 'Stage', 'Status', 'Priority', 'Assignee', 'Due Date', 'Description'];
  const rows = [header.map(escapeCsvCell).join(',')];
  for (const t of projectTasks) {
    rows.push(
      [
        t.key,
        t.title,
        t.module,
        t.status,
        t.priority,
        t.assignee,
        t.dueDate,
        t.description || '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return rows.join('\n');
}

/**
 * Builds a clean CSV table for a ProjectShotList.
 */
export function buildShotListCsv(shotList: ProjectShotList): string {
  const header = [
    'Scene',
    'Slugline',
    'Shot #',
    'Shot Size',
    'Angle',
    'Movement / Rig',
    'Lens',
    'FPS',
    'Focus',
    'Characters',
    'Action / Description',
    'Camera Unit',
    'Est. Setup',
    'Shoot Date',
  ];
  const rows = [header.map(escapeCsvCell).join(',')];
  for (const sc of shotList.scenes || []) {
    for (const sh of sc.shots || []) {
      rows.push(
        [
          `Sc ${sc.sceneNumber}`,
          sc.slugline,
          sh.shotIdentifier || `${sc.sceneNumber}.${sh.shotIndex}`,
          sh.shotSize || '',
          sh.cameraAngle || '',
          sh.movementRig || '',
          sh.customLens || sh.lens || '',
          sh.customFps || sh.fps || '',
          sh.focus || '',
          (sh.characters || []).join('; '),
          sh.actionDescription || sh.originalScreenplayText || '',
          sh.cameraUnit || '',
          sh.estSetupTime || '',
          sc.shootDate || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }
  return rows.join('\n');
}

/**
 * Builds a clean human-readable summary of a ProjectLookbook.
 */
export function buildLookbookReadableText(lb: ProjectLookbook): string {
  const lines: string[] = [
    '========================================================================',
    `LOOKBOOK: ${lb.title}`,
    `PROJECT : ${lb.projectName}`,
    `STATUS  : ${lb.status} | ASPECT: ${lb.aspectRatio} | PALETTE: ${lb.primaryPaletteName}`,
    '========================================================================',
    '',
  ];
  if (lb.tagline) lines.push(`Tagline: ${lb.tagline}`);
  if (lb.visualStatement) {
    lines.push('', 'Visual Statement:', lb.visualStatement);
  }
  if (lb.primarySwatches?.length) {
    lines.push('', `Color Swatches: ${lb.primarySwatches.join(', ')}`);
  }
  if (lb.items?.length) {
    lines.push('', `Visual References (${lb.items.length}):`);
    lb.items.forEach((item, idx) => {
      const scenesLabel = item.linkedSceneNumbers?.length
        ? ` (Sc ${item.linkedSceneNumbers.join(', ')})`
        : '';
      lines.push(`  ${idx + 1}. [${item.sectionId}] ${item.title}${scenesLabel}`);
      if (item.subtitle) lines.push(`     ${item.subtitle}`);
      if (item.notes) lines.push(`     Notes: ${item.notes}`);
    });
  }
  return lines.join('\n');
}

/**
 * Builds a clean summary text for general Plan & Shoot module records (Call Sheets, Locations, Contacts, etc.).
 */
export function buildPlanAndShootRecordsText(project: Project, records: ModuleRecord[]): string {
  const lines: string[] = [
    '========================================================================',
    `PROJECT: ${project.name.toUpperCase()} — PLAN & SHOOT RECORDS`,
    `Records Count: ${records.length}`,
    '========================================================================',
    '',
  ];
  for (const r of records) {
    lines.push(`[${r.category}] ${r.title}`);
    if (r.subtitle) lines.push(`  Summary : ${r.subtitle}`);
    if (r.status) lines.push(`  Status  : ${r.status}`);
    if (r.lastEditedBy) lines.push(`  Updated : ${r.updatedAt} by ${r.lastEditedBy}`);
    else if (r.updatedAt) lines.push(`  Updated : ${r.updatedAt}`);
    if (r.details) {
      const cleaned = r.details.trim().startsWith('{') ? '(Structured record stored in project_workspace.json)' : r.details;
      lines.push(`  Details : ${cleaned}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

/**
 * Deduplicates filenames within the same folder path so no two files collide.
 */
function deduplicateBackupEntries(entries: BackupFileEntry[]): BackupFileEntry[] {
  const usedKeys = new Set<string>();
  return entries.map((entry) => {
    const dirKey = entry.folderSegments.join('/').toLowerCase();
    let candidateName = entry.fileName;
    let counter = 2;
    while (usedKeys.has(`${dirKey}/${candidateName.toLowerCase()}`)) {
      const dotIdx = entry.fileName.lastIndexOf('.');
      if (dotIdx > 0) {
        candidateName = `${entry.fileName.slice(0, dotIdx)}_${counter}${entry.fileName.slice(dotIdx)}`;
      } else {
        candidateName = `${entry.fileName}_${counter}`;
      }
      counter += 1;
    }
    usedKeys.add(`${dirKey}/${candidateName.toLowerCase()}`);
    return { ...entry, fileName: candidateName };
  });
}

/**
 * Builds the clean organized file list for a single project (relative to that project's folder).
 * Never duplicates screenplays into the project root; only emits stage subfolders that contain data.
 */
export function buildProjectBackupFiles(params: {
  project: Project;
  screenplays: ScreenplayDoc[];
  tasks: StudioTask[];
  moduleRecords: ModuleRecord[];
  includeWorkspaceJson?: boolean;
}): BackupFileEntry[] {
  const {
    project,
    screenplays,
    tasks,
    moduleRecords,
    includeWorkspaceJson = true,
  } = params;

  const entries: BackupFileEntry[] = [];

  // 1. Project root metadata
  entries.push({
    folderSegments: [],
    fileName: 'Project_Summary.txt',
    mimeType: 'text/plain',
    content: buildProjectSummaryText(project),
    category: 'project',
  });

  if (includeWorkspaceJson) {
    const bundle = buildProjectDataBundle(project, screenplays, tasks, moduleRecords);
    entries.push({
      folderSegments: [],
      fileName: 'project_workspace.json',
      mimeType: 'application/json',
      content: JSON.stringify(bundle, null, 2),
      category: 'project',
    });
  }

  // 2. Screenplays/
  for (const sp of screenplays) {
    const safeScript = sanitizeFileStem(sp.name, `Screenplay_${sp.id}`);
    const versionLabel = `Version ${sp.versionNumber || 1}`;
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.screenplays],
      fileName: `${safeScript}.fountain`,
      mimeType: 'text/plain',
      content: buildFountainText(sp.name, versionLabel, sp.lines),
      category: 'project',
    });
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.screenplays],
      fileName: `${safeScript}.txt`,
      mimeType: 'text/plain',
      content: buildTxtExport(sp.name, versionLabel, sp.lines),
      category: 'project',
    });
  }

  const projRecords = moduleRecords.filter((r) => r.projectId === project.id);

  // 3. Docs & Pitch/
  const docRecords = projRecords.filter((r) => r.category === 'Docs');
  for (const docRec of docRecords) {
    const exported = buildDocExportContent(docRec, project.name, 'txt');
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.docs],
      fileName: exported.fileName,
      mimeType: 'text/plain',
      content: exported.content,
      category: 'project',
    });
  }

  // 4. Breakdown & Stripboard/
  const breakdowns = parseBreakdownsFromModuleRecords(projRecords, project.id);
  for (const bd of breakdowns) {
    const stem = sanitizeFileStem(bd.screenplayName, 'Breakdown');
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.breakdown],
      fileName: `${stem}_DOOD_Matrix.csv`,
      mimeType: 'text/csv',
      content: buildDoodCsv(bd, 'all'),
      category: 'project',
    });
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.breakdown],
      fileName: `${stem}_Shooting_Schedule.html`,
      mimeType: 'text/html',
      content: buildShootingSchedulePdfHtml(bd, project),
      category: 'project',
    });
  }

  // 5. Visualize/ (Shot Lists & Lookbooks)
  const shotLists = extractShotListFromRecords(projRecords, project.id);
  for (const sl of shotLists) {
    const stem = sanitizeFileStem(sl.screenplayName, 'Shot_List');
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.visualize],
      fileName: `${stem}_Shot_List.csv`,
      mimeType: 'text/csv',
      content: buildShotListCsv(sl),
      category: 'project',
    });
  }

  const lookbooks = parseLookbooksFromModuleRecords(projRecords, project.id);
  for (const lb of lookbooks) {
    const stem = sanitizeFileStem(lb.title, 'Lookbook');
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.visualize],
      fileName: `${stem}_Lookbook.txt`,
      mimeType: 'text/plain',
      content: buildLookbookReadableText(lb),
      category: 'project',
    });
  }

  // 6. Plan & Shoot/ (Contacts CSV, Tasks CSV, Production Calendar .ics, Media Index, and other Shoot records)
  const projContacts = parseContactsFromModuleRecords(projRecords, project.id);
  if (projContacts.length > 0) {
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.planAndShoot],
      fileName: 'Project_Contacts.csv',
      mimeType: 'text/csv',
      content: buildContactsCsv(projContacts),
      category: 'project',
    });
  }

  const projTasks = tasks.filter((t) => t.projectId === project.id);
  if (projTasks.length > 0) {
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.planAndShoot],
      fileName: 'Tasks_Checklist.csv',
      mimeType: 'text/csv',
      content: buildProjectTasksCsv(project, tasks),
      category: 'project',
    });
  }

  const customCalEvents = parseCalendarEventsFromModuleRecords(projRecords, project.id);
  const { items: mergedCalendarItems } = buildMergedCalendarItems({
    customEvents: customCalEvents,
    breakdowns,
    tasks: projTasks,
    contacts: projContacts,
    layers: {
      customMilestones: true,
      stripboardShootDays: true,
      taskDeadlines: true,
    },
  });
  if (mergedCalendarItems.length > 0) {
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.planAndShoot],
      fileName: 'Production_Calendar.ics',
      mimeType: 'text/calendar',
      content: buildCalendarIcs(project, mergedCalendarItems),
      category: 'project',
    });
  }

  const projMediaAssets = parseMediaAssetsFromModuleRecords(projRecords, project.id);
  if (projMediaAssets.length > 0) {
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.mediaLibrary],
      fileName: 'Media_Library_Index.txt',
      mimeType: 'text/plain',
      content: buildMediaLibraryIndexText(project, projMediaAssets),
      category: 'project',
    });
  }

  const otherPlanShootRecords = projRecords.filter(
    (r) =>
      r.category !== 'Docs' &&
      r.category !== 'Team Chats' &&
      r.category !== 'Project Contacts' &&
      r.category !== 'Calendars' &&
      r.category !== 'Media Library' &&
      !BREAKDOWN_MODULE_CATEGORIES.has(r.category) &&
      !VISUALIZE_MODULE_CATEGORIES.has(r.category) &&
      (PLAN_AND_SHOOT_CATEGORIES.has(r.category) || Boolean(r.category))
  );
  if (otherPlanShootRecords.length > 0) {
    entries.push({
      folderSegments: [PROJECT_SUBFOLDERS.planAndShoot],
      fileName: 'Plan_and_Shoot_Records.txt',
      mimeType: 'text/plain',
      content: buildPlanAndShootRecordsText(project, otherPlanShootRecords),
      category: 'project',
    });
  }

  return deduplicateBackupEntries(entries);
}

const CHAT_RELAY_RECORD_IDS = new Set([
  'mod-team-chats-live-relay',
  'mod-team-chats-live-relay-v1',
]);

/**
 * Strips Team Chats archive and live chat relay records so Drive & Cloud Sync
 * remains strictly workspace-only (Projects, Screenplays, Docs, Breakdown,
 * Visualize, Plan, Shoot, Tasks, Activity Recorders, and Media Library).
 */
export function stripTeamChatsFromWorkspacePayload(
  payload: WorkspaceBackupPayload
): WorkspaceBackupPayload {
  const { teamChatsArchive: _ignoredChats, ...rest } = payload;
  return {
    ...rest,
    moduleRecords: Array.isArray(payload.moduleRecords)
      ? payload.moduleRecords.filter(
          (r) =>
            r &&
            !CHAT_RELAY_RECORD_IDS.has(String(r.id || '')) &&
            r.category !== 'Team Chats'
        )
      : [],
  };
}

/**
 * Prevents an empty local workspace (e.g., right after Full Cleanup with 0 projects)
 * from overwriting a non-empty workspace backup in Google Drive.
 */
export function shouldBlockEmptyDriveWorkspaceBackup(
  localPayload: WorkspaceBackupPayload,
  existingDrivePayload?: WorkspaceBackupPayload | null
): boolean {
  const localProjectCount = Array.isArray(localPayload?.projects)
    ? localPayload.projects.length
    : 0;
  const driveProjectCount = Array.isArray(existingDrivePayload?.projects)
    ? existingDrivePayload.projects.length
    : 0;
  return localProjectCount === 0 && driveProjectCount > 0;
}

export interface DiscoveredProjectWorkspaceBundle {
  project?: Project;
  screenplays?: ScreenplayDoc[];
  tasks?: StudioTask[];
  moduleRecords?: ModuleRecord[];
  savedAt?: string;
}

/**
 * Reconstructs a full, restorable WorkspaceBackupPayload from per-project
 * `Projects/<Project Name>/project_workspace.json` bundles discovered in Google Drive
 * whenever `film_studio_workspace_sync.json` is empty (`0 projects`) or missing.
 */
export function reconstructWorkspacePayloadFromProjectBundles(
  bundles: DiscoveredProjectWorkspaceBundle[],
  basePayload?: Partial<WorkspaceBackupPayload> | null
): WorkspaceBackupPayload {
  const projectsById = new Map<string, Project>();
  const screenplaysByProject: Record<string, ScreenplayDoc[]> = {};
  const tasksById = new Map<string, StudioTask>();
  const moduleRecordsById = new Map<string, ModuleRecord>();

  if (basePayload && Array.isArray(basePayload.projects)) {
    for (const p of basePayload.projects) {
      if (p && p.id) projectsById.set(p.id, p);
    }
  }
  if (basePayload && basePayload.screenplaysByProject) {
    for (const [pid, list] of Object.entries(basePayload.screenplaysByProject)) {
      if (Array.isArray(list)) {
        screenplaysByProject[pid] = [...list];
      }
    }
  }
  if (basePayload && Array.isArray(basePayload.tasks)) {
    for (const t of basePayload.tasks) {
      if (t && t.id) tasksById.set(t.id, t);
    }
  }
  if (basePayload && Array.isArray(basePayload.moduleRecords)) {
    for (const r of basePayload.moduleRecords) {
      if (
        r &&
        r.id &&
        !CHAT_RELAY_RECORD_IDS.has(String(r.id)) &&
        r.category !== 'Team Chats'
      ) {
        moduleRecordsById.set(r.id, r);
      }
    }
  }

  let latestSavedAt = basePayload?.syncedAt || '';

  for (const bundle of bundles || []) {
    if (!bundle || !bundle.project || !bundle.project.id) continue;
    const proj = bundle.project;
    projectsById.set(proj.id, proj);

    if (bundle.savedAt && (!latestSavedAt || bundle.savedAt > latestSavedAt)) {
      latestSavedAt = bundle.savedAt;
    }

    if (Array.isArray(bundle.screenplays)) {
      const existing = screenplaysByProject[proj.id] || [];
      const spById = new Map<number, ScreenplayDoc>();
      for (const sp of existing) {
        if (sp && typeof sp.id === 'number') spById.set(sp.id, sp);
      }
      for (const sp of bundle.screenplays) {
        if (sp && typeof sp.id === 'number') {
          const prev = spById.get(sp.id);
          if (!prev || Number(sp.updatedAt || 0) >= Number(prev.updatedAt || 0)) {
            spById.set(sp.id, sp);
          }
        }
      }
      screenplaysByProject[proj.id] = Array.from(spById.values());
    }

    if (Array.isArray(bundle.tasks)) {
      for (const t of bundle.tasks) {
        if (t && t.id) tasksById.set(t.id, t);
      }
    }

    if (Array.isArray(bundle.moduleRecords)) {
      for (const r of bundle.moduleRecords) {
        if (
          r &&
          r.id &&
          !CHAT_RELAY_RECORD_IDS.has(String(r.id)) &&
          r.category !== 'Team Chats'
        ) {
          moduleRecordsById.set(r.id, r);
        }
      }
    }
  }

  return {
    schemaVersion: basePayload?.schemaVersion || '2.0',
    syncedAt: latestSavedAt || new Date().toISOString(),
    studioName: basePayload?.studioName || 'Film Studio Production',
    defaultMargin: basePayload?.defaultMargin || 'normal',
    draftEdgeShadow:
      typeof basePayload?.draftEdgeShadow === 'boolean'
        ? basePayload.draftEdgeShadow
        : true,
    projects: Array.from(projectsById.values()),
    screenplaysByProject,
    tasks: Array.from(tasksById.values()),
    moduleRecords: Array.from(moduleRecordsById.values()),
    deletedModuleRecordIds: Array.isArray(basePayload?.deletedModuleRecordIds)
      ? basePayload.deletedModuleRecordIds
      : [],
    pendingDriveTrashIds: Array.isArray(basePayload?.pendingDriveTrashIds)
      ? basePayload.pendingDriveTrashIds
      : [],
    activityRecorders: Array.isArray(basePayload?.activityRecorders)
      ? basePayload.activityRecorders
      : [],
    bin: Array.isArray(basePayload?.bin) ? basePayload.bin : [],
  };
}

export interface DriveProjectFolderScreenplayFile {
  fileName: string;
  content: string;
  modifiedTime?: string;
}

export interface DriveProjectFolderScanResult {
  folderName: string;
  folderId?: string;
  modifiedTime?: string;
  bundle?: DiscoveredProjectWorkspaceBundle | null;
  summaryText?: string | null;
  screenplayFiles?: DriveProjectFolderScreenplayFile[];
}

function stablePositiveHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0) || 1001;
}

function normalizeFolderMatchKey(raw: string): string {
  return sanitizeFolderName(raw, '').toLowerCase();
}

function parseFolderScreenplayFilesToDocs(
  folderName: string,
  screenplayFiles: DriveProjectFolderScreenplayFile[] = []
): ScreenplayDoc[] {
  if (!Array.isArray(screenplayFiles) || screenplayFiles.length === 0) return [];

  // Deduplicate by stem, preferring .fountain > .json > .fdx > .txt so exported pairs
  // (`Script.fountain` + `Script.txt`) never create duplicate screenplays.
  const priority = (fileName: string): number => {
    const lower = fileName.toLowerCase();
    if (lower.endsWith('.fountain')) return 4;
    if (lower.endsWith('.json')) return 3;
    if (lower.endsWith('.fdx')) return 2;
    if (lower.endsWith('.txt')) return 1;
    return 0;
  };

  const byStem = new Map<string, DriveProjectFolderScreenplayFile>();
  for (const f of screenplayFiles) {
    if (!f || !f.fileName || !f.content || !f.content.trim()) continue;
    if (priority(f.fileName) === 0) continue;
    const stem = f.fileName.replace(/\.[^.]+$/, '').trim().toLowerCase();
    if (!stem) continue;
    const prev = byStem.get(stem);
    if (!prev || priority(f.fileName) > priority(prev.fileName)) {
      byStem.set(stem, f);
    }
  }

  const docs: ScreenplayDoc[] = [];
  for (const [stem, file] of byStem.entries()) {
    try {
      const parsed = parseScreenplayImport(file.content, file.fileName);
      if (!parsed || !Array.isArray(parsed.lines) || parsed.lines.length === 0) continue;
      const cleanFallbackTitle = file.fileName
        .replace(/\.[^.]+$/, '')
        .replace(/_/g, ' ')
        .trim();
      const title = (parsed.title || cleanFallbackTitle || 'Recovered Screenplay').trim();
      const modMs = file.modifiedTime ? Date.parse(file.modifiedTime) : NaN;
      const ts = Number.isFinite(modMs) ? modMs : Date.now();
      const maxLineId = parsed.lines.reduce(
        (max, line) => Math.max(max, Number(line.id || 0)),
        parsed.lines.length
      );
      const versionNumber = parsed.versionNumber || 1;
      docs.push({
        id: 100000 + (stablePositiveHash(`${folderName}::${stem}`) % 899999),
        name: title,
        version: `Version ${versionNumber}`,
        versionIdx: typeof parsed.versionIdx === 'number' ? parsed.versionIdx : 0,
        versionNumber,
        margin: parsed.margin === 'narrow' ? 'narrow' : 'normal',
        locked: false,
        pwd: null,
        lines: parsed.lines,
        nextId: maxLineId + 1,
        createdAt: ts,
        updatedAt: ts,
        ...(parsed.outline ? { outline: parsed.outline } : {}),
        ...(parsed.scratchpad ? { scratchpad: parsed.scratchpad } : {}),
        ...(typeof parsed.sceneNumbersLocked === 'boolean'
          ? { sceneNumbersLocked: parsed.sceneNumbersLocked }
          : {}),
        ...(Array.isArray(parsed.comments) ? { comments: parsed.comments } : {}),
      });
    } catch {
      // Skip unparseable individual screenplay files
    }
  }

  return docs;
}

/**
 * Reconstructs a full project bundle from a Drive `Projects/<Project Name>/` folder
 * when `project_workspace.json` is absent, using `Project_Summary.txt` + `Screenplays/*`.
 */
export function reconstructProjectFromFolderFiles(
  scan: DriveProjectFolderScanResult
): DiscoveredProjectWorkspaceBundle | null {
  const folderName = sanitizeFolderName(scan.folderName, '').trim();
  if (!folderName) return null;

  const parsedSummary =
    scan.summaryText && scan.summaryText.trim()
      ? parseExportFile(scan.summaryText)
      : null;
  const screenplays = parseFolderScreenplayFilesToDocs(
    folderName,
    scan.screenplayFiles || []
  );

  // If the folder is completely empty (no summary, no screenplays, no bundle), skip it
  if (!parsedSummary && screenplays.length === 0) {
    return null;
  }

  const projectName = (parsedSummary?.name || folderName).trim();
  const totalScenesFromScripts = screenplays.reduce(
    (acc, sp) => acc + sp.lines.filter((l) => l.type === 'scene').length,
    0
  );
  const slug = sanitizeFileStem(projectName, 'project').toLowerCase();
  const project: Project = {
    id: `proj-drive-${slug}-${stablePositiveHash(projectName) % 10000}`,
    name: projectName,
    type: parsedSummary?.type || 'Feature Film',
    initials: parsedSummary?.initials || getInitials(projectName),
    color: parsedSummary?.color || '#0052CC',
    locked: Boolean(parsedSummary?.locked),
    pwd: '',
    scenes: Math.max(parsedSummary?.scenes || 0, totalScenesFromScripts),
    status: parsedSummary?.status || 'Active',
    storageLocation:
      parsedSummary?.storageLocation ||
      `${DRIVE_ROOT_FOLDER_NAME}/${WORKSPACE_BACKUP_FOLDERS.projects}/${folderName}`,
  };

  return {
    project,
    screenplays,
    tasks: [],
    moduleRecords: [],
    savedAt: scan.modifiedTime || new Date().toISOString(),
  };
}

function mergeScreenplayListsPreferringNewer(
  primaryList: ScreenplayDoc[] = [],
  secondaryList: ScreenplayDoc[] = []
): ScreenplayDoc[] {
  const byId = new Map<number, ScreenplayDoc>();
  const nameKeyToId = new Map<string, number>();

  for (const sp of primaryList) {
    if (!sp || typeof sp.id !== 'number') continue;
    byId.set(sp.id, sp);
    const nk = String(sp.name || '').trim().toLowerCase();
    if (nk) nameKeyToId.set(nk, sp.id);
  }

  for (const sp of secondaryList) {
    if (!sp || typeof sp.id !== 'number') continue;
    const nk = String(sp.name || '').trim().toLowerCase();
    const existingById = byId.get(sp.id);
    if (existingById) {
      const incTs = Number(sp.updatedAt || sp.createdAt || 0);
      const curTs = Number(existingById.updatedAt || existingById.createdAt || 0);
      if (incTs > curTs) {
        byId.set(sp.id, sp);
      }
      continue;
    }
    if (nk && nameKeyToId.has(nk)) {
      const matchedId = nameKeyToId.get(nk)!;
      const matched = byId.get(matchedId);
      if (matched) {
        const incTs = Number(sp.updatedAt || sp.createdAt || 0);
        const curTs = Number(matched.updatedAt || matched.createdAt || 0);
        if (incTs > curTs && sp.lines.length >= matched.lines.length) {
          byId.set(matchedId, { ...sp, id: matchedId });
        }
      }
      continue;
    }
    byId.set(sp.id, sp);
    if (nk) nameKeyToId.set(nk, sp.id);
  }

  return Array.from(byId.values());
}

/**
 * Reconciles Google Drive `Projects/<Project Name>/` folders (primary source of truth)
 * with the scoped `Workspace Backups/film_studio_workspace_sync.json` file:
 * - Whenever 1+ valid project folders exist in `Projects/`, ONLY those projects are kept
 *   (stale/deleted sample projects in an older `film_studio_workspace_sync.json` are NEVER resurrected).
 * - Each folder's data is enriched with matching tasks, screenplays, and module records from
 *   `masterSyncPayload` ONLY for that same project, preventing any data loss.
 * - Falls back to `masterSyncPayload` only when `Projects/` has 0 recoverable project folders.
 * - Always strips Team Chats so Drive & Cloud Sync stays strictly workspace-only.
 */
export function reconcileDriveWorkspaceWithProjectFolders(params: {
  folderScans: DriveProjectFolderScanResult[];
  masterSyncPayload?: WorkspaceBackupPayload | null;
}): {
  payload: WorkspaceBackupPayload | null;
  usedProjectFolders: boolean;
  detectedProjectNames: string[];
} {
  const cleanMaster = params.masterSyncPayload
    ? stripTeamChatsFromWorkspacePayload(params.masterSyncPayload)
    : null;
  const masterProjects = Array.isArray(cleanMaster?.projects)
    ? cleanMaster!.projects
    : [];

  const resolvedBundles: DiscoveredProjectWorkspaceBundle[] = [];

  for (const scan of params.folderScans || []) {
    if (!scan) continue;
    const folderMatchKey = normalizeFolderMatchKey(scan.folderName);

    let baseBundle: DiscoveredProjectWorkspaceBundle | null =
      scan.bundle && scan.bundle.project && scan.bundle.project.id
        ? {
            ...scan.bundle,
            savedAt: scan.bundle.savedAt || scan.modifiedTime,
          }
        : null;

    const folderParsedScripts = parseFolderScreenplayFilesToDocs(
      scan.folderName,
      scan.screenplayFiles || []
    );

    // Find matching project in masterSyncPayload (by project.id or sanitized folder name)
    const masterMatchProject = masterProjects.find((mp) => {
      if (!mp || !mp.id) return false;
      if (baseBundle?.project?.id && mp.id === baseBundle.project.id) return true;
      return normalizeFolderMatchKey(mp.name) === folderMatchKey;
    });

    if (!baseBundle) {
      if (masterMatchProject) {
        const pid = masterMatchProject.id;
        const masterScripts = cleanMaster?.screenplaysByProject?.[pid] || [];
        const masterTasks = (cleanMaster?.tasks || []).filter(
          (t) => t && t.projectId === pid
        );
        const masterRecords = (cleanMaster?.moduleRecords || []).filter(
          (r) =>
            r &&
            r.projectId === pid &&
            !CHAT_RELAY_RECORD_IDS.has(String(r.id || '')) &&
            r.category !== 'Team Chats'
        );
        baseBundle = {
          project: masterMatchProject,
          screenplays: mergeScreenplayListsPreferringNewer(
            masterScripts,
            folderParsedScripts
          ),
          tasks: masterTasks,
          moduleRecords: masterRecords,
          savedAt: scan.modifiedTime || cleanMaster?.syncedAt,
        };
      } else {
        baseBundle = reconstructProjectFromFolderFiles(scan);
      }
    } else {
      // Folder already has project_workspace.json — also ensure any extra scripts from Screenplays/
      // or matching project records in masterSyncPayload are preserved without duplicating or losing newer edits
      const pid = baseBundle.project!.id;
      let mergedScripts = mergeScreenplayListsPreferringNewer(
        Array.isArray(baseBundle.screenplays) ? baseBundle.screenplays : [],
        folderParsedScripts
      );
      const taskMap = new Map<string, StudioTask>();
      for (const t of Array.isArray(baseBundle.tasks) ? baseBundle.tasks : []) {
        if (t && t.id) taskMap.set(t.id, t);
      }
      const recMap = new Map<string, ModuleRecord>();
      for (const r of Array.isArray(baseBundle.moduleRecords)
        ? baseBundle.moduleRecords
        : []) {
        if (
          r &&
          r.id &&
          !CHAT_RELAY_RECORD_IDS.has(String(r.id)) &&
          r.category !== 'Team Chats'
        ) {
          recMap.set(r.id, r);
        }
      }

      if (masterMatchProject && cleanMaster) {
        const mPid = masterMatchProject.id;
        mergedScripts = mergeScreenplayListsPreferringNewer(
          mergedScripts,
          cleanMaster.screenplaysByProject?.[mPid] || []
        );
        for (const t of cleanMaster.tasks || []) {
          if (t && t.id && t.projectId === mPid && !taskMap.has(t.id)) {
            taskMap.set(t.id, { ...t, projectId: pid });
          }
        }
        for (const r of cleanMaster.moduleRecords || []) {
          if (
            r &&
            r.id &&
            r.projectId === mPid &&
            !recMap.has(r.id) &&
            !CHAT_RELAY_RECORD_IDS.has(String(r.id)) &&
            r.category !== 'Team Chats'
          ) {
            recMap.set(r.id, { ...r, projectId: pid });
          }
        }
      }

      baseBundle = {
        ...baseBundle,
        screenplays: mergedScripts,
        tasks: Array.from(taskMap.values()),
        moduleRecords: Array.from(recMap.values()),
      };
    }

    if (baseBundle && baseBundle.project && baseBundle.project.id) {
      resolvedBundles.push(baseBundle);
    }
  }

  if (resolvedBundles.length > 0) {
    const keptProjectIds = new Set<string>(
      resolvedBundles.map((b) => String(b.project!.id))
    );
    const baseWorkspacePrefs: Partial<WorkspaceBackupPayload> = {
      schemaVersion: cleanMaster?.schemaVersion || '2.0',
      syncedAt: cleanMaster?.syncedAt || '',
      studioName: cleanMaster?.studioName || 'Film Studio Production',
      defaultMargin: cleanMaster?.defaultMargin || 'normal',
      draftEdgeShadow:
        typeof cleanMaster?.draftEdgeShadow === 'boolean'
          ? cleanMaster.draftEdgeShadow
          : true,
      // Explicitly pass empty projects/screenplays/tasks/moduleRecords so ONLY the active Drive Projects/
      // folders are reconstructed — never resurrecting deleted/stale projects from masterSyncPayload.
      projects: [],
      screenplaysByProject: {},
      tasks: [],
      moduleRecords: [],
      deletedModuleRecordIds: Array.isArray(cleanMaster?.deletedModuleRecordIds)
        ? cleanMaster!.deletedModuleRecordIds
        : [],
      pendingDriveTrashIds: Array.isArray(cleanMaster?.pendingDriveTrashIds)
        ? cleanMaster!.pendingDriveTrashIds
        : [],
      activityRecorders: Array.isArray(cleanMaster?.activityRecorders)
        ? cleanMaster!.activityRecorders.filter(
            (rec) => !rec.projectId || keptProjectIds.has(String(rec.projectId))
          )
        : [],
      bin: Array.isArray(cleanMaster?.bin) ? cleanMaster!.bin : [],
    };

    const reconstructed = stripTeamChatsFromWorkspacePayload(
      reconstructWorkspacePayloadFromProjectBundles(
        resolvedBundles,
        baseWorkspacePrefs
      )
    );
    return {
      payload: reconstructed,
      usedProjectFolders: true,
      detectedProjectNames: reconstructed.projects.map((p) => p.name),
    };
  }

  // Fallback: Projects/ folder had 0 project subfolders -> use scoped master sync file if available
  if (cleanMaster) {
    return {
      payload: cleanMaster,
      usedProjectFolders: false,
      detectedProjectNames: (cleanMaster.projects || []).map((p) => p.name),
    };
  }

  return {
    payload: null,
    usedProjectFolders: false,
    detectedProjectNames: [],
  };
}

/**
 * Builds the workspace-only organized manifest for Google Drive or workspace ZIP exports:
 *   Workspace Backups/
 *     film_studio_workspace_sync.json
 *   Projects/
 *     <Project Name>/
 *       Project_Summary.txt
 *       project_workspace.json
 *       Screenplays/
 *       Docs & Pitch/
 *       Breakdown & Stripboard/
 *       Visualize/
 *       Plan & Shoot/
 *       Media Library/
 *
 * Team Chats backup/restore is handled strictly separately under Chats Configuration.
 */
export function buildOrganizedWorkspaceManifest(
  payload: WorkspaceBackupPayload
): BackupFileEntry[] {
  const workspaceOnlyPayload = stripTeamChatsFromWorkspacePayload(payload);
  const entries: BackupFileEntry[] = [];

  // 1. Workspace Backups/ (strictly workspace data only — never Team Chats)
  entries.push({
    folderSegments: [WORKSPACE_BACKUP_FOLDERS.workspaceBackups],
    fileName: DRIVE_WORKSPACE_BACKUP_FILENAME,
    mimeType: 'application/json',
    content: JSON.stringify(workspaceOnlyPayload, null, 2),
    category: 'workspace_backup',
  });

  // 2. Projects/<Project Name>/...
  const usedProjectFolderNames = new Set<string>();
  for (const proj of workspaceOnlyPayload.projects || []) {
    let projFolderName = sanitizeFolderName(proj.name, `Project ${proj.id}`);
    let suffix = 2;
    while (usedProjectFolderNames.has(projFolderName.toLowerCase())) {
      projFolderName = `${sanitizeFolderName(proj.name, 'Project')} (${suffix})`;
      suffix += 1;
    }
    usedProjectFolderNames.add(projFolderName.toLowerCase());

    const projScripts = workspaceOnlyPayload.screenplaysByProject?.[proj.id] || [];
    const projFiles = buildProjectBackupFiles({
      project: proj,
      screenplays: projScripts,
      tasks: workspaceOnlyPayload.tasks || [],
      moduleRecords: workspaceOnlyPayload.moduleRecords || [],
      includeWorkspaceJson: true,
    });

    for (const file of projFiles) {
      entries.push({
        ...file,
        folderSegments: [
          WORKSPACE_BACKUP_FOLDERS.projects,
          projFolderName,
          ...file.folderSegments,
        ],
      });
    }
  }

  return deduplicateBackupEntries(entries);
}

/**
 * Computes folder counts & summary metrics for UI preview and toast reporting.
 */
export function computeOrganizedBackupStats(manifest: BackupFileEntry[]): {
  totalFiles: number;
  uniqueFolders: string[];
  projectFolders: string[];
} {
  const folderSet = new Set<string>();
  const projFolderSet = new Set<string>();
  for (const entry of manifest) {
    if (entry.folderSegments.length > 0) {
      folderSet.add(entry.folderSegments.join(' / '));
    }
    if (
      entry.folderSegments[0] === WORKSPACE_BACKUP_FOLDERS.projects &&
      entry.folderSegments[1]
    ) {
      projFolderSet.add(entry.folderSegments[1]);
    }
  }
  return {
    totalFiles: manifest.length,
    uniqueFolders: Array.from(folderSet),
    projectFolders: Array.from(projFolderSet),
  };
}
