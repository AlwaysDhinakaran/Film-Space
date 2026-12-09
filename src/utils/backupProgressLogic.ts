export type BackupRestoreOperationKind =
  | 'backup-drive-chats'
  | 'backup-json-chats'
  | 'restore-drive-chats'
  | 'restore-json-chats'
  | 'restore-snapshot-chats'
  | 'backup-drive-workspace'
  | 'restore-drive-workspace'
  | 'backup-json-workspace'
  | 'restore-json-workspace'
  | 'media-push-drive';

export type BackupRestoreStepStatus = 'pending' | 'running' | 'completed' | 'error';

export type BackupRestorePhase = 'running' | 'completed' | 'error';

export interface BackupRestoreStep {
  id: string;
  label: string;
  status: BackupRestoreStepStatus;
  detail?: string;
}

export interface BackupRestoreProgressState {
  operationId: string;
  kind: BackupRestoreOperationKind;
  direction: 'backup' | 'restore';
  title: string;
  subtitle?: string;
  phase: BackupRestorePhase;
  percent: number;
  steps: BackupRestoreStep[];
  summary?: string;
  completedAt?: string;
}

interface OperationTemplate {
  direction: 'backup' | 'restore';
  defaultTitle: string;
  defaultSubtitle: string;
  steps: Array<{ id: string; label: string }>;
}

const OPERATION_TEMPLATES: Record<BackupRestoreOperationKind, OperationTemplate> = {
  'backup-drive-chats': {
    direction: 'backup',
    defaultTitle: 'Backing Up Team Chats to Google Drive',
    defaultSubtitle: 'My Drive / Film Studio Workspace / Team Chats',
    steps: [
      { id: 'collect', label: 'Collecting settings, channels, departments & group chats' },
      { id: 'upload', label: 'Uploading chat package to Google Drive' },
      { id: 'verify', label: 'Verifying Drive sync timestamp' },
    ],
  },
  'backup-json-chats': {
    direction: 'backup',
    defaultTitle: 'Exporting Team Chats Backup (.JSON)',
    defaultSubtitle: 'Chat settings, channels, departments, group chats & messages',
    steps: [
      { id: 'collect', label: 'Preparing settings, channels, departments & group chats' },
      { id: 'package', label: 'Packaging .JSON backup archive' },
      { id: 'download', label: 'Saving download to device' },
    ],
  },
  'restore-drive-chats': {
    direction: 'restore',
    defaultTitle: 'Restoring Team Chats from Google Drive',
    defaultSubtitle: 'Lossless merge of settings, channels, departments & group chats',
    steps: [
      { id: 'download', label: 'Downloading Drive chat archive' },
      { id: 'merge', label: 'Merging settings, channels, departments & messages' },
      { id: 'sync', label: 'Syncing restored chats across devices' },
    ],
  },
  'restore-json-chats': {
    direction: 'restore',
    defaultTitle: 'Restoring Team Chats from .JSON File',
    defaultSubtitle: 'Validating and merging local backup file',
    steps: [
      { id: 'read', label: 'Reading & validating .JSON file' },
      { id: 'merge', label: 'Restoring settings, channels, departments & group chats' },
      { id: 'sync', label: 'Syncing restored archive' },
    ],
  },
  'restore-snapshot-chats': {
    direction: 'restore',
    defaultTitle: 'Restoring Pre-Cleanup Chat Snapshot',
    defaultSubtitle: 'Recovering local pre-cleanup safety archive',
    steps: [
      { id: 'load', label: 'Loading local recovery snapshot' },
      { id: 'merge', label: 'Restoring settings, channels, departments & group chats' },
      { id: 'sync', label: 'Syncing restored chats across devices' },
    ],
  },
  'backup-drive-workspace': {
    direction: 'backup',
    defaultTitle: 'Syncing Workspace to Google Drive',
    defaultSubtitle: 'Projects, screenplays, production records & tasks',
    steps: [
      { id: 'collect', label: 'Packaging projects & workspace data' },
      { id: 'upload', label: 'Syncing project folders to Google Drive' },
      { id: 'verify', label: 'Verifying cloud backup index' },
    ],
  },
  'restore-drive-workspace': {
    direction: 'restore',
    defaultTitle: 'Restoring Workspace from Google Drive',
    defaultSubtitle: 'Projects, screenplays, production records & tasks',
    steps: [
      { id: 'download', label: 'Downloading cloud workspace backup' },
      { id: 'verify-projects', label: 'Validating projects & screenplays' },
      { id: 'apply', label: 'Applying restored workspace state' },
    ],
  },
  'backup-json-workspace': {
    direction: 'backup',
    defaultTitle: 'Saving Workspace Backup (.JSON)',
    defaultSubtitle: 'Offline studio workspace snapshot file',
    steps: [
      { id: 'collect', label: 'Collecting projects, screenplays & tasks' },
      { id: 'package', label: 'Building workspace .JSON archive' },
      { id: 'download', label: 'Saving backup file to computer' },
    ],
  },
  'restore-json-workspace': {
    direction: 'restore',
    defaultTitle: 'Restoring Workspace from Backup File',
    defaultSubtitle: 'Importing workspace .JSON snapshot',
    steps: [
      { id: 'read', label: 'Reading & validating workspace .JSON' },
      { id: 'restore', label: 'Restoring projects, scripts & tasks' },
      { id: 'apply', label: 'Updating active workspace' },
    ],
  },
  'media-push-drive': {
    direction: 'backup',
    defaultTitle: 'Pushing Pending Media to Google Drive',
    defaultSubtitle: '12-hour Media Library cloud backup',
    steps: [
      { id: 'scan', label: 'Scanning pending project media' },
      { id: 'upload', label: 'Uploading media files to Drive' },
      { id: 'verify', label: 'Updating backup status ledger' },
    ],
  },
};

export function getBackupRestoreTemplate(kind: BackupRestoreOperationKind): OperationTemplate {
  return OPERATION_TEMPLATES[kind];
}

export function computeBackupRestorePercent(
  steps: BackupRestoreStep[],
  phase: BackupRestorePhase
): number {
  if (phase === 'completed') return 100;
  if (!Array.isArray(steps) || steps.length === 0) {
    return phase === 'error' ? 0 : 15;
  }
  const completedCount = steps.filter((s) => s.status === 'completed').length;
  const runningCount = steps.filter((s) => s.status === 'running').length;
  const errorCount = steps.filter((s) => s.status === 'error').length;

  if (phase === 'error' || errorCount > 0) {
    const raw = Math.round(((completedCount + 0.35) / steps.length) * 100);
    return Math.max(12, Math.min(95, raw));
  }

  // Give the active running step ~52% of its slice so progress moves smoothly
  // (for 3 steps: step 0 running = 18%, step 1 running = 52%, step 2 running = 85%, done = 100%)
  const weighted = completedCount + (runningCount > 0 ? 0.54 : 0);
  const pct = Math.round((weighted / steps.length) * 100);
  return Math.max(14, Math.min(94, pct));
}

export function buildInitialBackupRestoreState(
  kind: BackupRestoreOperationKind,
  overrides?: {
    title?: string;
    subtitle?: string;
    operationId?: string;
  }
): BackupRestoreProgressState {
  const tpl = getBackupRestoreTemplate(kind);
  const steps: BackupRestoreStep[] = tpl.steps.map((s, idx) => ({
    id: s.id,
    label: s.label,
    status: idx === 0 ? 'running' : 'pending',
  }));
  return {
    operationId:
      overrides?.operationId ||
      `op-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    direction: tpl.direction,
    title: overrides?.title || tpl.defaultTitle,
    subtitle: overrides?.subtitle || tpl.defaultSubtitle,
    phase: 'running',
    percent: computeBackupRestorePercent(steps, 'running'),
    steps,
  };
}

export function advanceBackupRestoreStep(
  state: BackupRestoreProgressState,
  activeStepIndex: number,
  options?: {
    previousStepDetail?: string;
    activeStepDetail?: string;
  }
): BackupRestoreProgressState {
  const clampedIndex = Math.max(0, Math.min(state.steps.length - 1, activeStepIndex));
  const nextSteps: BackupRestoreStep[] = state.steps.map((step, idx) => {
    if (idx < clampedIndex) {
      return {
        ...step,
        status: 'completed',
        detail:
          idx === clampedIndex - 1 && options?.previousStepDetail !== undefined
            ? options.previousStepDetail
            : step.detail,
      };
    }
    if (idx === clampedIndex) {
      return {
        ...step,
        status: 'running',
        detail:
          options?.activeStepDetail !== undefined
            ? options.activeStepDetail
            : step.detail,
      };
    }
    return {
      ...step,
      status: 'pending',
    };
  });

  return {
    ...state,
    phase: 'running',
    steps: nextSteps,
    percent: computeBackupRestorePercent(nextSteps, 'running'),
  };
}

export function completeBackupRestoreState(
  state: BackupRestoreProgressState,
  summary: string,
  completedAt?: string
): BackupRestoreProgressState {
  const doneSteps: BackupRestoreStep[] = state.steps.map((step) => ({
    ...step,
    status: 'completed',
  }));
  return {
    ...state,
    phase: 'completed',
    percent: 100,
    steps: doneSteps,
    summary,
    completedAt: completedAt || new Date().toLocaleTimeString(),
  };
}

export function failBackupRestoreState(
  state: BackupRestoreProgressState,
  errorMessage: string,
  completedAt?: string
): BackupRestoreProgressState {
  const runningIdx = state.steps.findIndex((s) => s.status === 'running');
  const targetIdx =
    runningIdx >= 0
      ? runningIdx
      : Math.max(
          0,
          state.steps.findIndex((s) => s.status !== 'completed')
        );
  const failedSteps: BackupRestoreStep[] = state.steps.map((step, idx) => {
    if (idx === targetIdx) {
      return {
        ...step,
        status: 'error',
        detail: errorMessage,
      };
    }
    return step;
  });

  return {
    ...state,
    phase: 'error',
    steps: failedSteps,
    percent: computeBackupRestorePercent(failedSteps, 'error'),
    summary: errorMessage,
    completedAt: completedAt || new Date().toLocaleTimeString(),
  };
}

export interface AnimatedBackupRestoreFlowResult {
  ok: boolean;
  message: string;
  step1Detail?: string;
  step2Detail?: string;
}

const waitStepDelay = (ms: number): Promise<void> =>
  ms <= 0
    ? Promise.resolve()
    : new Promise((resolve) => {
        setTimeout(resolve, ms);
      });

/**
 * Drives a smooth 3-step visual progress & completion sequence for any
 * Backup or Restore action (both instant local .JSON / snapshot operations
 * and async Google Drive cloud operations).
 */
export async function runAnimatedBackupRestoreFlow(options: {
  kind: BackupRestoreOperationKind;
  title?: string;
  subtitle?: string;
  onStateChange: (state: BackupRestoreProgressState) => void;
  execute: () =>
    | Promise<AnimatedBackupRestoreFlowResult>
    | AnimatedBackupRestoreFlowResult;
  stepDelayMs?: number;
}): Promise<BackupRestoreProgressState> {
  const delayMs = options.stepDelayMs ?? 220;
  let current = buildInitialBackupRestoreState(options.kind, {
    title: options.title,
    subtitle: options.subtitle,
  });
  options.onStateChange(current);

  await waitStepDelay(delayMs);

  current = advanceBackupRestoreStep(current, 1);
  options.onStateChange(current);

  let result: AnimatedBackupRestoreFlowResult;
  try {
    const [execResult] = await Promise.all([
      Promise.resolve().then(() => options.execute()),
      waitStepDelay(delayMs),
    ]);
    result = execResult;
  } catch (err: any) {
    const errMsg =
      (err && typeof err.message === 'string' && err.message.trim()) ||
      'Operation failed unexpectedly.';
    current = failBackupRestoreState(current, errMsg);
    options.onStateChange(current);
    return current;
  }

  if (!result || !result.ok) {
    const errMsg = result?.message || 'Operation did not complete.';
    current = failBackupRestoreState(current, errMsg);
    options.onStateChange(current);
    return current;
  }

  if (current.steps.length >= 3) {
    current = advanceBackupRestoreStep(current, 2, {
      previousStepDetail: result.step1Detail,
      activeStepDetail: result.step2Detail,
    });
    options.onStateChange(current);
    await waitStepDelay(delayMs);
  }

  current = completeBackupRestoreState(current, result.message);
  options.onStateChange(current);
  return current;
}

