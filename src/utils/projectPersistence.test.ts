import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_SEED_PROJECT_IDS,
  mergeProjectLists,
  buildCompactLocalWorkspacePayload,
  shouldAutoHydrateFromDriveBackup,
  type Project,
  type ModuleRecord,
} from './studioLogic';

const makeProject = (id: string, name: string, extra: Partial<Project> = {}): Project => ({
  id,
  name,
  type: 'Feature Film',
  initials: name.slice(0, 2).toUpperCase(),
  color: '#0052CC',
  locked: false,
  pwd: '',
  scenes: 12,
  status: 'Active',
  ...extra,
});

test('mergeProjectLists enforces deletedProjectIds tombstones so deleted/demo projects never resurrect', () => {
  const realProject = makeProject('proj-1796000000000', 'My Real Movie');
  const demo1 = makeProject('proj-1', 'Crimson Horizon');
  const demo2 = makeProject('proj-2', 'Midnight Protocol');

  // Even if another tab/device sends back deleted demo projects, tombstones prune them out
  const merged = mergeProjectLists(
    [demo1, realProject],
    [demo1, demo2, realProject],
    [...DEMO_SEED_PROJECT_IDS]
  );

  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, 'proj-1796000000000');
  assert.equal(merged[0].name, 'My Real Movie');
});

test('mergeProjectLists allows restoring a project once its ID is removed from deletedProjectIds', () => {
  const realProject = makeProject('proj-999', 'Restored Feature');
  const blocked = mergeProjectLists([], [realProject], ['proj-999']);
  assert.equal(blocked.length, 0);

  const restored = mergeProjectLists([], [realProject], []);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].id, 'proj-999');
});

test('buildCompactLocalWorkspacePayload preserves real projects and strips bulky chat/base64 payloads on quota fallback', () => {
  const hugeDataUrl = `data:image/png;base64,${'A'.repeat(40_000)}`;
  const realProject = makeProject('proj-real-1', 'Real Film', {
    thumbnailUrl: hugeDataUrl,
  });
  const records: ModuleRecord[] = [
    {
      id: 'mod-team-chats-live-relay',
      projectId: 'global',
      category: 'Team Chats',
      title: 'Relay',
      subtitle: '',
      details: '{"huge":"relay"}',
      status: 'inprogress',
      updatedAt: '2026-12-09',
    },
    {
      id: 'mod-1',
      projectId: 'proj-real-1',
      category: 'Breakdown',
      title: 'Scene 1',
      subtitle: '',
      details: `Notes with embedded ${hugeDataUrl}`,
      status: 'inprogress',
      updatedAt: '2026-12-09',
    },
  ];

  const compact = buildCompactLocalWorkspacePayload(
    {
      projects: [realProject],
      moduleRecords: records,
      teamChatsArchive: { channels: [{ id: 'chan-1' }] },
      deletedProjectIds: [...DEMO_SEED_PROJECT_IDS],
    },
    { stripInlineThumbnails: true }
  );

  assert.equal(compact.projects.length, 1);
  assert.equal(compact.projects[0].id, 'proj-real-1');
  assert.equal(compact.projects[0].thumbnailUrl, undefined);
  assert.equal('teamChatsArchive' in compact, false);
  assert.equal(compact.moduleRecords.length, 1);
  assert.equal(compact.moduleRecords[0].id, 'mod-1');
  assert.equal(compact.moduleRecords[0].details.includes('data:image/png;base64,'), false);
  assert.deepEqual(compact.deletedProjectIds, [...DEMO_SEED_PROJECT_IDS]);
});

test('shouldAutoHydrateFromDriveBackup hydrates real Drive project when local workspace is empty', () => {
  const driveProject = makeProject('proj-drive-1', 'My Drive Feature');
  const decision = shouldAutoHydrateFromDriveBackup({
    currentProjects: [],
    drivePayload: {
      projects: [driveProject],
      syncedAt: '2026-12-08T18:00:00.000Z',
    },
    cleanupTimestamps: {},
  });

  assert.equal(decision.shouldHydrate, true);
  assert.equal(decision.reason, 'hydrate-empty-workspace-from-drive');
});

test('shouldAutoHydrateFromDriveBackup does NOT overwrite when user already has local projects or ran a newer cleanup', () => {
  const localProject = makeProject('proj-local-1', 'Active Local Film');
  const driveProject = makeProject('proj-drive-1', 'Older Drive Film');

  const hasLocal = shouldAutoHydrateFromDriveBackup({
    currentProjects: [localProject],
    drivePayload: {
      projects: [driveProject],
      syncedAt: '2026-12-08T18:00:00.000Z',
    },
    cleanupTimestamps: {},
  });
  assert.equal(hasLocal.shouldHydrate, false);
  assert.equal(hasLocal.reason, 'local-projects-present');

  const newerCleanup = shouldAutoHydrateFromDriveBackup({
    currentProjects: [],
    drivePayload: {
      projects: [driveProject],
      syncedAt: '2026-12-08T18:00:00.000Z',
    },
    cleanupTimestamps: {
      projects: Date.parse('2026-12-09T01:00:00.000Z'),
    },
  });
  assert.equal(newerCleanup.shouldHydrate, false);
  assert.equal(newerCleanup.reason, 'local-cleanup-newer-than-drive');
});
