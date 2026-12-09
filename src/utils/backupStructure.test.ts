import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrganizedWorkspaceManifest,
  buildTeamChatsReadableSummary,
  DRIVE_WORKSPACE_BACKUP_FILENAME,
  reconcileDriveWorkspaceWithProjectFolders,
  reconstructProjectFromFolderFiles,
  reconstructWorkspacePayloadFromProjectBundles,
  shouldBlockEmptyDriveWorkspaceBackup,
  stripTeamChatsFromWorkspacePayload,
  WORKSPACE_BACKUP_FOLDERS,
} from './backupStructure';
import type { WorkspaceBackupPayload } from '../services/googleDriveSync';
import {
  buildCleanedTeamChatArchive,
  buildFirestoreRollingChatRelayRecord,
  buildProjectSummaryText,
  DEFAULT_TEAM_GROUPS,
  extractAndMergeChatRelayFromModuleRecords,
  extractTeamChatsArchiveFromBackupJson,
  getVisibleChatChannelsForUser,
  markChannelMessagesSeen,
  normalizeTeamChatChannel,
  normalizeTeamChatMessage,
  packageTeamChatBackupArchive,
  restoreTeamChatArchive,
  seedDefaultTeamChatArchive,
  summarizeTeamChatArchiveContents,
  type TeamChatChannel,
  type TeamChatMessage,
  type TeamGroupRecord,
} from './studioLogic';

function createBasePayload(): WorkspaceBackupPayload {
  return {
    schemaVersion: '2.0',
    syncedAt: '2026-12-07T10:00:00.000Z',
    studioName: 'Film Studio Pro',
    defaultMargin: 'normal',
    draftEdgeShadow: true,
    projects: [
      {
        id: 'proj-1',
        name: 'Midnight Express',
        type: 'Feature Film',
        initials: 'ME',
        color: '#0052CC',
        locked: false,
        pwd: '',
        scenes: 24,
        status: 'Active',
      },
    ],
    screenplaysByProject: {
      'proj-1': [],
    },
    tasks: [],
    activityRecorders: [
      {
        id: 'rec-1',
        userId: 'MASTER-01',
        userName: 'Master Admin',
        userBadgeLabel: 'Master Admin',
        projectId: 'proj-1',
        projectName: 'Midnight Express',
        description: 'Stage 2 shoot log',
        solution: 'Wrapped on schedule',
        completedLinks: [],
        startTimeMs: 1796630400000,
        startTimeIso: '2026-12-07T06:00:00.000Z',
        status: 'completed',
        updatedAtMs: 1796644800000,
      },
    ],
    moduleRecords: [
      {
        id: 'mod-doc-1',
        projectId: 'proj-1',
        category: 'Docs',
        title: 'Director Pitch Deck',
        subtitle: 'Visual tone guide',
        status: 'inprogress',
        updatedAt: '2026-12-07',
        details: 'Lighting references and palette.',
      },
    ],
    deletedModuleRecordIds: ['mod-deleted-1'],
    pendingDriveTrashIds: ['drive-trash-1'],
    bin: [],
  };
}

test('buildOrganizedWorkspaceManifest is strictly workspace-only and never emits Team Chats files or chat records', () => {
  const payload: WorkspaceBackupPayload = {
    ...createBasePayload(),
    moduleRecords: [
      ...(createBasePayload().moduleRecords || []),
      {
        id: 'mod-team-chats-live-relay',
        projectId: 'GLOBAL',
        category: 'Team Chats',
        title: 'Live Chat Relay',
        subtitle: 'Relay',
        status: 'inprogress',
        updatedAt: '2026-12-07',
        details: '{}',
      },
    ],
    teamChatsArchive: {
      schemaVersion: '1.0',
      exportedAt: '2026-12-07T10:00:00.000Z',
      rollingCloudLimitPerChannel: 500,
      channels: [
        {
          id: 'ch-general',
          name: 'General Studio',
          type: 'announcement',
          description: 'General',
          memberIds: ['ALL'],
          color: '#0052CC',
          createdBy: 'MASTER-01',
          createdAt: 1796100000000,
          updatedAt: 1796640000000,
        },
      ],
      messagesByChannel: {
        'ch-general': [
          {
            id: 'msg-1',
            channelId: 'ch-general',
            senderId: 'MASTER-01',
            senderName: 'Master Admin',
            senderRole: 'Master Admin',
            text: 'Call sheet locked for tomorrow',
            createdAt: 1796643900000,
            mentions: [],
            referenceTags: [],
            reactions: {},
            seenBy: ['MASTER-01'],
          },
        ],
      },
    },
  };

  const entries = buildOrganizedWorkspaceManifest(payload);

  const workspaceFile = entries.find(
    (entry) =>
      entry.folderSegments[0] === WORKSPACE_BACKUP_FOLDERS.workspaceBackups &&
      entry.fileName === DRIVE_WORKSPACE_BACKUP_FILENAME
  );
  assert.ok(workspaceFile, 'Expected master workspace sync JSON file in manifest');

  const parsedWorkspace = JSON.parse(workspaceFile.content) as WorkspaceBackupPayload;
  assert.equal(parsedWorkspace.projects.length, 1);
  assert.equal(parsedWorkspace.activityRecorders?.length, 1);
  assert.deepEqual(parsedWorkspace.deletedModuleRecordIds, ['mod-deleted-1']);
  assert.deepEqual(parsedWorkspace.pendingDriveTrashIds, ['drive-trash-1']);
  assert.equal(parsedWorkspace.teamChatsArchive, undefined);
  assert.equal(
    parsedWorkspace.moduleRecords?.some(
      (r) => r.id === 'mod-team-chats-live-relay' || r.category === 'Team Chats'
    ),
    false,
    'Workspace sync JSON must not contain Team Chats relay records'
  );
  assert.equal(parsedWorkspace.moduleRecords?.length, 1);

  const chatEntries = entries.filter(
    (entry) => entry.folderSegments[0] === WORKSPACE_BACKUP_FOLDERS.teamChats
  );
  assert.equal(
    chatEntries.length,
    0,
    'Drive & Cloud Sync manifest must never emit Team Chats folder entries'
  );
});

test('stripTeamChatsFromWorkspacePayload removes chat archive and relay records while preserving workspace records', () => {
  const base = createBasePayload();
  const stripped = stripTeamChatsFromWorkspacePayload({
    ...base,
    moduleRecords: [
      ...(base.moduleRecords || []),
      {
        id: 'mod-team-chats-live-relay-v1',
        projectId: 'GLOBAL',
        category: 'Team Chats',
        title: 'Relay v1',
        subtitle: '',
        status: 'inprogress',
        updatedAt: '2026-12-07',
        details: '{}',
      },
    ],
    teamChatsArchive: {
      schemaVersion: '1.0',
      exportedAt: '2026-12-07T10:00:00.000Z',
      rollingCloudLimitPerChannel: 500,
      channels: [],
      messagesByChannel: {},
    },
  });

  assert.equal(stripped.teamChatsArchive, undefined);
  assert.equal(stripped.moduleRecords?.length, 1);
  assert.equal(stripped.moduleRecords?.[0].id, 'mod-doc-1');
});

test('shouldBlockEmptyDriveWorkspaceBackup blocks 0-project local sync when Drive has projects', () => {
  const nonEmpty = createBasePayload();
  const empty: WorkspaceBackupPayload = {
    ...nonEmpty,
    projects: [],
    screenplaysByProject: {},
    tasks: [],
    moduleRecords: [],
  };

  assert.equal(shouldBlockEmptyDriveWorkspaceBackup(empty, nonEmpty), true);
  assert.equal(shouldBlockEmptyDriveWorkspaceBackup(nonEmpty, nonEmpty), false);
  assert.equal(shouldBlockEmptyDriveWorkspaceBackup(empty, empty), false);
  assert.equal(shouldBlockEmptyDriveWorkspaceBackup(empty, null), false);
});

test('reconstructWorkspacePayloadFromProjectBundles recovers projects and screenplays from project_workspace.json when master sync is empty', () => {
  const emptyMaster: WorkspaceBackupPayload = {
    ...createBasePayload(),
    projects: [],
    screenplaysByProject: {},
    tasks: [],
    moduleRecords: [],
    syncedAt: '2026-12-07T08:00:00.000Z',
  };

  const reconstructed = reconstructWorkspacePayloadFromProjectBundles(
    [
      {
        savedAt: '2026-12-07T09:30:00.000Z',
        project: createBasePayload().projects[0],
        screenplays: [
          {
            id: 101,
            name: 'Midnight Express — Shooting Draft',
            version: 'Version 2',
            versionIdx: 1,
            versionNumber: 2,
            margin: 'normal',
            locked: false,
            pwd: null,
            nextId: 3,
            createdAt: 1796640000000,
            updatedAt: 1796645000000,
            lines: [
              { id: 1, type: 'scene', text: 'INT. TRAIN STATION - NIGHT' },
              { id: 2, type: 'action', text: 'Steam curls across the empty platform.' },
            ],
          },
        ],
        tasks: [
          {
            id: 'task-1',
            key: 'ME-1',
            projectId: 'proj-1',
            title: 'Lock station permit',
            module: 'Plan',
            status: 'inprogress',
            priority: 'High',
            assignee: 'Line Producer',
            dueDate: '2026-12-15',
            description: 'Confirm night shoot clearance',
          },
        ],
        moduleRecords: [
          ...(createBasePayload().moduleRecords || []),
          {
            id: 'mod-team-chats-live-relay',
            projectId: 'GLOBAL',
            category: 'Team Chats',
            title: 'Should Be Filtered',
            subtitle: '',
            status: 'inprogress',
            updatedAt: '2026-12-07',
            details: '{}',
          },
        ],
      },
    ],
    emptyMaster
  );

  assert.equal(reconstructed.projects.length, 1);
  assert.equal(reconstructed.projects[0].name, 'Midnight Express');
  assert.equal(reconstructed.screenplaysByProject['proj-1']?.length, 1);
  assert.equal(
    reconstructed.screenplaysByProject['proj-1']?.[0].name,
    'Midnight Express — Shooting Draft'
  );
  assert.equal(reconstructed.tasks.length, 1);
  assert.equal(reconstructed.moduleRecords?.length, 1);
  assert.equal(reconstructed.syncedAt, '2026-12-07T09:30:00.000Z');
  assert.equal(reconstructed.teamChatsArchive, undefined);
});

test('reconcileDriveWorkspaceWithProjectFolders restores ONLY the 1 real Drive project and drops 4 stale sample projects from master sync JSON', () => {
  const stale4ProjectMaster: WorkspaceBackupPayload = {
    ...createBasePayload(),
    projects: [
      { id: 'proj-1', name: 'Crimson Horizon', type: 'Feature Film', initials: 'CH', color: '#0052CC', locked: false, pwd: '', scenes: 10, status: 'Active' },
      { id: 'proj-2', name: 'Midnight Protocol', type: 'Short Film', initials: 'MP', color: '#00875A', locked: false, pwd: '', scenes: 6, status: 'Pre-Prod' },
      { id: 'proj-3', name: 'The Green Hour', type: 'Documentary', initials: 'GH', color: '#6554C0', locked: false, pwd: '', scenes: 8, status: 'Post-Prod' },
      { id: 'proj-4', name: 'Solaris Archive', type: 'Web Series', initials: 'SA', color: '#FF8B00', locked: false, pwd: '', scenes: 12, status: 'Wrapped' },
    ],
    screenplaysByProject: {
      'proj-1': [
        {
          id: 1,
          name: 'Crimson Script',
          version: 'Version 1',
          versionIdx: 0,
          versionNumber: 1,
          margin: 'normal',
          locked: false,
          pwd: null,
          nextId: 2,
          createdAt: 1700000000000,
          updatedAt: 1700000000000,
          lines: [{ id: 1, type: 'scene', text: 'EXT. DESERT - DAY' }],
        },
      ],
    },
    tasks: [
      {
        id: 'stale-task-1',
        key: 'CH-1',
        projectId: 'proj-1',
        title: 'Stale sample task',
        module: 'Plan',
        status: 'todo',
        priority: 'Low',
        assignee: 'Producer',
        dueDate: '2026-12-20',
      },
    ],
  };

  const realProject = {
    id: 'proj-user-real-1',
    name: 'My Real Cinema Project',
    type: 'Feature Film',
    initials: 'MR',
    color: '#0052CC',
    locked: false,
    pwd: '',
    scenes: 18,
    status: 'Active' as const,
  };

  const result = reconcileDriveWorkspaceWithProjectFolders({
    folderScans: [
      {
        folderName: 'My Real Cinema Project',
        modifiedTime: '2026-12-07T11:00:00.000Z',
        bundle: {
          savedAt: '2026-12-07T11:00:00.000Z',
          project: realProject,
          screenplays: [
            {
              id: 9001,
              name: 'My Real Screenplay',
              version: 'Version 1',
              versionIdx: 0,
              versionNumber: 1,
              margin: 'normal',
              locked: false,
              pwd: null,
              nextId: 3,
              createdAt: 1796640000000,
              updatedAt: 1796646000000,
              lines: [
                { id: 1, type: 'scene', text: 'INT. STUDIO STAGE - NIGHT' },
                { id: 2, type: 'action', text: 'The camera dollies in slowly.' },
              ],
            },
          ],
          tasks: [],
          moduleRecords: [],
        },
      },
    ],
    masterSyncPayload: stale4ProjectMaster,
  });

  assert.equal(result.usedProjectFolders, true);
  assert.deepEqual(result.detectedProjectNames, ['My Real Cinema Project']);
  assert.equal(result.payload?.projects.length, 1);
  assert.equal(result.payload?.projects[0].id, 'proj-user-real-1');
  assert.equal(result.payload?.screenplaysByProject['proj-user-real-1']?.length, 1);
  assert.equal(result.payload?.screenplaysByProject['proj-1'], undefined);
  assert.equal(result.payload?.tasks.length, 0);
});

test('reconstructProjectFromFolderFiles and reconcileDriveWorkspaceWithProjectFolders recover project from Project_Summary.txt + Screenplays/*.fountain without duplicating .txt', () => {
  const summaryText = buildProjectSummaryText({
    id: 'proj-x',
    name: 'Neon Monsoon',
    type: 'Feature Film',
    initials: 'NM',
    color: '#00875A',
    locked: false,
    pwd: '',
    scenes: 15,
    status: 'Active',
  });

  const fountainContent = [
    'Title: Neon Monsoon Draft 1',
    '',
    'INT. CHENNAI ROOFTOP - NIGHT',
    '',
    'Rain hammers against the tin awning.',
    '',
    'ARJUN',
    'We roll in five minutes.',
  ].join('\n');

  const direct = reconstructProjectFromFolderFiles({
    folderName: 'Neon Monsoon',
    modifiedTime: '2026-12-07T11:30:00.000Z',
    summaryText,
    screenplayFiles: [
      { fileName: 'Neon_Monsoon_Draft_1.fountain', content: fountainContent },
      { fileName: 'Neon_Monsoon_Draft_1.txt', content: fountainContent },
    ],
  });

  assert.ok(direct);
  assert.equal(direct.project?.name, 'Neon Monsoon');
  assert.equal(direct.screenplays?.length, 1, 'Should deduplicate .fountain and .txt pair');
  assert.ok(
    direct.screenplays?.[0].lines.some((l) => l.text.includes('CHENNAI ROOFTOP'))
  );

  const reconciled = reconcileDriveWorkspaceWithProjectFolders({
    folderScans: [
      {
        folderName: 'Neon Monsoon',
        modifiedTime: '2026-12-07T11:30:00.000Z',
        summaryText,
        screenplayFiles: [
          { fileName: 'Neon_Monsoon_Draft_1.fountain', content: fountainContent },
          { fileName: 'Neon_Monsoon_Draft_1.txt', content: fountainContent },
        ],
      },
    ],
    masterSyncPayload: createBasePayload(),
  });

  assert.equal(reconciled.usedProjectFolders, true);
  assert.deepEqual(reconciled.detectedProjectNames, ['Neon Monsoon']);
  assert.equal(reconciled.payload?.projects.length, 1);
  const pid = reconciled.payload!.projects[0].id;
  assert.equal(reconciled.payload?.screenplaysByProject[pid]?.length, 1);
});

test('reconcileDriveWorkspaceWithProjectFolders enriches matching project records from masterSyncPayload without resurrecting deleted projects', () => {
  const base = createBasePayload();
  const masterWithExtraRecord: WorkspaceBackupPayload = {
    ...base,
    projects: [
      ...base.projects,
      { id: 'proj-deleted', name: 'Old Sample Film', type: 'Short Film', initials: 'OS', color: '#DE350B', locked: false, pwd: '', scenes: 4, status: 'Wrapped' },
    ],
    tasks: [
      {
        id: 'task-keep',
        key: 'ME-2',
        projectId: 'proj-1',
        title: 'Keep this task',
        module: 'Plan',
        status: 'inprogress',
        priority: 'High',
        assignee: 'Producer',
        dueDate: '2026-12-18',
      },
      {
        id: 'task-drop',
        key: 'OS-1',
        projectId: 'proj-deleted',
        title: 'Drop deleted project task',
        module: 'Plan',
        status: 'todo',
        priority: 'Low',
        assignee: 'Producer',
        dueDate: '2026-12-19',
      },
    ],
  };

  const reconciled = reconcileDriveWorkspaceWithProjectFolders({
    folderScans: [
      {
        folderName: 'Midnight Express',
        bundle: {
          project: base.projects[0],
          screenplays: [],
          tasks: [],
          moduleRecords: [],
        },
      },
    ],
    masterSyncPayload: masterWithExtraRecord,
  });

  assert.equal(reconciled.payload?.projects.length, 1);
  assert.equal(reconciled.payload?.projects[0].id, 'proj-1');
  assert.equal(reconciled.payload?.tasks.length, 1);
  assert.equal(reconciled.payload?.tasks[0].id, 'task-keep');
  assert.equal(reconciled.payload?.moduleRecords.length, 1);
  assert.equal(reconciled.payload?.moduleRecords[0].id, 'mod-doc-1');
});

test('Chats backup & restore package preserves chatSettings, teamGroups (departments), custom group chats, department channels, DMs, and per-channel policies across cleanup', () => {
  const customDepartments: TeamGroupRecord[] = [
    {
      id: 'grp-vfx',
      name: 'VFX & CGI Department',
      description: 'Compositing, 3D assets, and virtual production plates.',
      defaultAccessKey: 'FS-VFX-2026',
      projectIds: ['proj-1'],
      defaultPermission: 'edit',
      updatedAtIso: '2026-12-07T10:00:00.000Z',
    },
    {
      id: 'grp-sound',
      name: 'Sound & Foley Unit',
      description: 'Location audio, ADR, and Dolby Atmos mix.',
      defaultAccessKey: 'FS-SOUND-2026',
      projectIds: ['proj-1'],
      defaultPermission: 'comment',
      updatedAtIso: '2026-12-07T10:05:00.000Z',
    },
  ];

  const baseSeed = seedDefaultTeamChatArchive(
    createBasePayload().projects,
    customDepartments,
    1765000000000
  );

  const configuredArchive = packageTeamChatBackupArchive(
    {
      ...baseSeed,
      rollingCloudLimitPerChannel: 50,
      autoBackupEvery24h: false,
      chatSettings: {
        rollingCloudLimitPerChannel: 50,
        autoBackupEvery24h: false,
        includeDepartmentChannels: true,
        includeProjectChannels: true,
        includeGroupChatsAndDms: true,
        defaultAnnouncementOnly: true,
        allowGuestReadByDefault: true,
      },
      channels: [
        ...baseSeed.channels.map((ch) =>
          ch.id === 'chan-group-grp-vfx'
            ? {
                ...ch,
                isAnnouncementOnly: true,
                allowGuestRead: true,
                frozen: true,
                pinnedByUsers: ['MASTER-01'],
                mutedByUsers: ['FS-USR-02'],
                updatedAt: 1765000050000,
              }
            : ch
        ),
        {
          id: 'chan-custom-stunt-group',
          name: 'stunt-rigging-group',
          description: 'Custom group chat for rooftop wire-rigging crew.',
          type: 'custom',
          memberIds: ['MASTER-01', 'FS-USR-01', 'FS-USR-03'],
          color: '#00875A',
          isAnnouncementOnly: false,
          allowGuestRead: true,
          frozen: false,
          pinnedByUsers: ['MASTER-01', 'FS-USR-01'],
          mutedByUsers: [],
          createdBy: 'Dhinakaran (MASTER-01)',
          createdAt: 1765000010000,
          updatedAt: 1765000060000,
        },
        {
          id: 'chan-dm-master-ganesh',
          name: 'Dhinakaran ↔ Ganesh',
          description: 'Direct message thread',
          type: 'dm',
          memberIds: ['MASTER-01', 'FS-USR-01'],
          dmParticipantIds: ['MASTER-01', 'FS-USR-01'],
          dmParticipantNames: ['Dhinakaran', 'Ganesh'],
          color: '#0052CC',
          createdBy: 'Dhinakaran (MASTER-01)',
          createdAt: 1765000020000,
          updatedAt: 1765000070000,
        },
      ],
      messagesByChannel: {
        ...baseSeed.messagesByChannel,
        'chan-custom-stunt-group': [
          {
            id: 'msg-stunt-1',
            channelId: 'chan-custom-stunt-group',
            senderId: 'MASTER-01',
            senderName: 'Dhinakaran (MASTER-01)',
            senderRole: 'Master Admin',
            text: 'Wire rig inspection scheduled for 06:00 AM.',
            createdAt: 1765000030000,
            mentions: ['@All'],
            referenceTags: [],
            reactions: {},
            seenBy: ['MASTER-01'],
          },
        ],
      },
    },
    customDepartments
  );

  // Verify summary breakdown
  const summaryBefore = summarizeTeamChatArchiveContents(configuredArchive);
  assert.equal(summaryBefore.announcementChannels, 1);
  assert.equal(summaryBefore.projectChannels, 1);
  assert.equal(summaryBefore.departmentChannels, 2);
  assert.equal(summaryBefore.customGroupChannels, 1);
  assert.equal(summaryBefore.dmChannels, 1);
  assert.equal(summaryBefore.departmentGroupsCount, 2);
  assert.equal(summaryBefore.totalChannels, 6);

  // Serialize to JSON and extract back
  const exportedJsonString = JSON.stringify(configuredArchive, null, 2);
  const extracted = extractTeamChatsArchiveFromBackupJson(JSON.parse(exportedJsonString));
  assert.ok(extracted);
  assert.equal(extracted.rollingCloudLimitPerChannel, 50);
  assert.equal(extracted.autoBackupEvery24h, false);
  assert.equal(extracted.chatSettings?.rollingCloudLimitPerChannel, 50);
  assert.equal(extracted.chatSettings?.autoBackupEvery24h, false);
  assert.equal(extracted.chatSettings?.defaultAnnouncementOnly, true);
  assert.equal(extracted.teamGroups?.length, 2);
  assert.ok(extracted.teamGroups?.some((g) => g.id === 'grp-vfx' && g.name === 'VFX & CGI Department'));

  // Simulate Full Chats Cleanup wipe (0 messages, custom group & DM tombstoned, departments reset)
  const wipedAfterCleanup = buildCleanedTeamChatArchive(
    configuredArchive,
    [],
    [],
    1765000100000,
    'full-chats'
  );
  assert.equal(wipedAfterCleanup.channels.length, 1); // Only studio-announcements left

  // Restore from backup and verify all channels, departments, custom group chats, DMs, and settings are recovered
  const restored = restoreTeamChatArchive(wipedAfterCleanup, extracted, 1765000200000);
  const summaryRestored = summarizeTeamChatArchiveContents(restored);
  assert.equal(summaryRestored.totalChannels, 6);
  assert.equal(summaryRestored.departmentChannels, 2);
  assert.equal(summaryRestored.customGroupChannels, 1);
  assert.equal(summaryRestored.dmChannels, 1);
  assert.equal(summaryRestored.departmentGroupsCount, 2);
  assert.equal(restored.rollingCloudLimitPerChannel, 50);
  assert.equal(restored.autoBackupEvery24h, false);
  assert.equal(restored.chatSettings?.rollingCloudLimitPerChannel, 50);

  const restoredVfxDept = restored.channels.find((c) => c.id === 'chan-group-grp-vfx');
  assert.ok(restoredVfxDept);
  assert.equal(restoredVfxDept.type, 'department');
  assert.equal(restoredVfxDept.groupId, 'grp-vfx');
  assert.equal(restoredVfxDept.isAnnouncementOnly, true);
  assert.equal(restoredVfxDept.allowGuestRead, true);
  assert.equal(restoredVfxDept.frozen, true);
  assert.deepEqual(restoredVfxDept.pinnedByUsers, ['MASTER-01']);

  const restoredGroupChat = restored.channels.find((c) => c.id === 'chan-custom-stunt-group');
  assert.ok(restoredGroupChat);
  assert.equal(restoredGroupChat.type, 'custom');
  assert.deepEqual(restoredGroupChat.memberIds, ['MASTER-01', 'FS-USR-01', 'FS-USR-03']);
  assert.equal(restored.messagesByChannel['chan-custom-stunt-group']?.length, 1);

  // Verify readable summary includes Chat Settings, Departments, Group Chats, and Flags
  const readable = buildTeamChatsReadableSummary(restored);
  assert.ok(readable.includes('CHAT SETTINGS & POLICIES'));
  assert.ok(readable.includes('50 msgs/channel'));
  assert.ok(readable.includes('STUDIO DEPARTMENTS & TEAM GROUPS'));
  assert.ok(readable.includes('VFX & CGI Department'));
  assert.ok(readable.includes('[Department Channel] vfx-cgi-department'));
  assert.ok(readable.includes('[Custom Group Chat] stunt-rigging-group'));
  assert.ok(readable.includes('Announcement-Only'));
});

test('Opening a DM user chat: markChannelMessagesSeen, packageTeamChatBackupArchive, and relay round-trip are 100% idempotent and crash-safe on partial messages', () => {
  const seed = seedDefaultTeamChatArchive(createBasePayload().projects, DEFAULT_TEAM_GROUPS, 1765000000000);
  const partialDmChannel = normalizeTeamChatChannel({
    id: 'chan-dm-FS-USR-01-MASTER-01',
    name: 'Dhinakaran (MASTER-01) ↔ Ganesh (FS-USR-01)',
    description: 'Direct Message',
    type: 'dm',
    memberIds: ['MASTER-01', 'FS-USR-01'],
    color: '#00875A',
    isAnnouncementOnly: false,
    allowGuestRead: false,
    createdBy: 'Dhinakaran (MASTER-01)',
    createdAt: 1765000000000,
    updatedAt: 1765000000000,
  } as TeamChatChannel);

  // Even when dmParticipantIds was omitted on input, normalizeTeamChatChannel infers it from memberIds
  assert.deepEqual(partialDmChannel.dmParticipantIds, ['MASTER-01', 'FS-USR-01']);

  const malformedMsg = normalizeTeamChatMessage(
    {
      id: 'msg-dm-1',
      channelId: 'chan-dm-FS-USR-01-MASTER-01',
      senderId: 'MASTER-01',
      senderName: 'Dhinakaran (MASTER-01)',
      senderRole: 'Master Admin',
      text: 'Hello @User(Ganesh)',
      createdAt: 1765000001000,
      mentions: ['@User(Ganesh)', null as unknown as string],
      // Malformed referenceTag missing label and non-array reaction entry
      referenceTags: [{ id: 'ref-1', kind: 'scene', projectId: 'proj-1', projectName: 'Crimson Horizon' } as any],
      reactions: { '👍': ['Dhinakaran (MASTER-01)'], '🔥': 'corrupt' as any },
      // seenBy already contains viewer but seenByTimestamps is missing viewer
      seenBy: ['Dhinakaran (MASTER-01)', 'Ganesh (FS-USR-01)', 123 as any],
      seenByTimestamps: { 'Dhinakaran (MASTER-01)': '2026-12-07T10:00:01.000Z' },
    } as TeamChatMessage,
    partialDmChannel.id
  );

  assert.equal(malformedMsg.referenceTags?.[0].label, 'Crimson Horizon');
  assert.deepEqual(malformedMsg.reactions, { '👍': ['Dhinakaran (MASTER-01)'] });
  assert.deepEqual(malformedMsg.seenBy, ['Dhinakaran (MASTER-01)', 'Ganesh (FS-USR-01)']);

  const archiveWithDm = packageTeamChatBackupArchive(
    {
      ...seed,
      channels: [...seed.channels, partialDmChannel],
      messagesByChannel: {
        ...seed.messagesByChannel,
        [partialDmChannel.id]: [malformedMsg],
      },
    },
    DEFAULT_TEAM_GROUPS
  );

  // Both Master and FS-USR-01 see the DM channel
  const visibleToGanesh = getVisibleChatChannelsForUser(archiveWithDm, {
    isMasterAdmin: false,
    userId: 'FS-USR-01',
    visibleProjectIds: ['proj-1'],
  });
  assert.ok(visibleToGanesh.some((c) => c.id === partialDmChannel.id));

  // First call to markChannelMessagesSeen populates seenByTimestamps['Ganesh (FS-USR-01)']
  const afterSeen1 = markChannelMessagesSeen(
    archiveWithDm,
    partialDmChannel.id,
    'Ganesh (FS-USR-01)',
    1765000005000
  );
  assert.ok(
    afterSeen1.messagesByChannel[partialDmChannel.id][0].seenByTimestamps?.['Ganesh (FS-USR-01)']
  );

  // Second call to markChannelMessagesSeen returns the exact same reference (no infinite loop!)
  const afterSeen2 = markChannelMessagesSeen(
    afterSeen1,
    partialDmChannel.id,
    'Ganesh (FS-USR-01)',
    1765000006000
  );
  assert.equal(afterSeen2, afterSeen1);

  // Packaging with DEFAULT_TEAM_GROUPS (which has no updatedAtIso) and merging with relay is 100% deterministic
  const packaged1 = packageTeamChatBackupArchive(afterSeen1, DEFAULT_TEAM_GROUPS);
  const relayRecord = buildFirestoreRollingChatRelayRecord(packaged1);
  const mergedFromRelay = extractAndMergeChatRelayFromModuleRecords(packaged1, [relayRecord]);
  assert.equal(JSON.stringify(mergedFromRelay), JSON.stringify(packaged1));
});


