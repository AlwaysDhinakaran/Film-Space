import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceBackupRestoreStep,
  buildInitialBackupRestoreState,
  completeBackupRestoreState,
  computeBackupRestorePercent,
  failBackupRestoreState,
  runAnimatedBackupRestoreFlow,
  type BackupRestoreOperationKind,
  type BackupRestoreProgressState,
} from './backupProgressLogic';

test('buildInitialBackupRestoreState starts step 0 running with non-zero initial progress', () => {
  const kinds: BackupRestoreOperationKind[] = [
    'backup-drive-chats',
    'backup-json-chats',
    'restore-drive-chats',
    'restore-json-chats',
    'restore-snapshot-chats',
    'backup-drive-workspace',
    'restore-drive-workspace',
    'backup-json-workspace',
    'restore-json-workspace',
    'media-push-drive',
  ];

  for (const kind of kinds) {
    const state = buildInitialBackupRestoreState(kind);
    assert.equal(state.phase, 'running');
    assert.equal(state.steps.length, 3);
    assert.equal(state.steps[0].status, 'running');
    assert.equal(state.steps[1].status, 'pending');
    assert.equal(state.steps[2].status, 'pending');
    assert.ok(state.percent >= 14 && state.percent <= 30, `Expected 14..30 for ${kind}, got ${state.percent}`);
  }
});

test('advanceBackupRestoreStep progresses strictly monotonically toward 100%', () => {
  const s0 = buildInitialBackupRestoreState('backup-json-chats');
  const s1 = advanceBackupRestoreStep(s0, 1, { previousStepDetail: '5 channels ready' });
  const s2 = advanceBackupRestoreStep(s1, 2, { activeStepDetail: 'Writing file' });
  const done = completeBackupRestoreState(s2, 'Exported 5 channels (12 messages).', '10:15:00 AM');

  assert.equal(s1.steps[0].status, 'completed');
  assert.equal(s1.steps[0].detail, '5 channels ready');
  assert.equal(s1.steps[1].status, 'running');
  assert.equal(s1.steps[2].status, 'pending');
  assert.ok(s1.percent > s0.percent);

  assert.equal(s2.steps[0].status, 'completed');
  assert.equal(s2.steps[1].status, 'completed');
  assert.equal(s2.steps[2].status, 'running');
  assert.equal(s2.steps[2].detail, 'Writing file');
  assert.ok(s2.percent > s1.percent);

  assert.equal(done.phase, 'completed');
  assert.equal(done.percent, 100);
  assert.ok(done.steps.every((s) => s.status === 'completed'));
  assert.equal(done.summary, 'Exported 5 channels (12 messages).');
  assert.equal(done.completedAt, '10:15:00 AM');
});

test('failBackupRestoreState marks active step as error and stops below 100%', () => {
  const s0 = buildInitialBackupRestoreState('restore-json-chats');
  const s1 = advanceBackupRestoreStep(s0, 1);
  const failed = failBackupRestoreState(s1, 'Invalid backup JSON file', '10:20:00 AM');

  assert.equal(failed.phase, 'error');
  assert.equal(failed.steps[0].status, 'completed');
  assert.equal(failed.steps[1].status, 'error');
  assert.equal(failed.steps[1].detail, 'Invalid backup JSON file');
  assert.equal(failed.steps[2].status, 'pending');
  assert.ok(failed.percent > 0 && failed.percent < 100);
  assert.equal(failed.summary, 'Invalid backup JSON file');
});

test('computeBackupRestorePercent handles completed and empty steps cleanly', () => {
  assert.equal(computeBackupRestorePercent([], 'completed'), 100);
  assert.equal(computeBackupRestorePercent([], 'running'), 15);
  assert.equal(computeBackupRestorePercent([], 'error'), 0);
});

test('runAnimatedBackupRestoreFlow emits full 4-frame progression from running to 100% completed', async () => {
  const history: BackupRestoreProgressState[] = [];
  const finalState = await runAnimatedBackupRestoreFlow({
    kind: 'restore-snapshot-chats',
    stepDelayMs: 0,
    onStateChange: (next) => history.push(next),
    execute: async () => ({
      ok: true,
      message: 'Restored 5 channels (14 messages) from pre-cleanup snapshot.',
    }),
  });

  assert.equal(history.length, 4);
  assert.equal(history[0].phase, 'running');
  assert.equal(history[0].steps[0].status, 'running');
  assert.equal(history[1].phase, 'running');
  assert.equal(history[1].steps[1].status, 'running');
  assert.equal(history[2].phase, 'running');
  assert.equal(history[2].steps[2].status, 'running');
  assert.equal(history[3].phase, 'completed');
  assert.equal(history[3].percent, 100);
  assert.equal(finalState.phase, 'completed');
  assert.equal(finalState.summary, 'Restored 5 channels (14 messages) from pre-cleanup snapshot.');
});

test('runAnimatedBackupRestoreFlow transitions cleanly to error state on failed result or exception', async () => {
  const errHistory: BackupRestoreProgressState[] = [];
  const failedResult = await runAnimatedBackupRestoreFlow({
    kind: 'backup-drive-workspace',
    stepDelayMs: 0,
    onStateChange: (next) => errHistory.push(next),
    execute: async () => ({
      ok: false,
      message: 'Please sign in with Google Drive first.',
    }),
  });

  assert.equal(failedResult.phase, 'error');
  assert.equal(failedResult.summary, 'Please sign in with Google Drive first.');
  assert.equal(errHistory[errHistory.length - 1].phase, 'error');

  const thrownResult = await runAnimatedBackupRestoreFlow({
    kind: 'restore-drive-chats',
    stepDelayMs: 0,
    onStateChange: () => {},
    execute: async () => {
      throw new Error('Network offline');
    },
  });

  assert.equal(thrownResult.phase, 'error');
  assert.equal(thrownResult.summary, 'Network offline');
});
