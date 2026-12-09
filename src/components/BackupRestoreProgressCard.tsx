import React from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  DownloadCloud,
  RefreshCw,
  UploadCloud,
  X,
} from 'lucide-react';
import type { BackupRestoreProgressState } from '../utils/backupProgressLogic';

interface BackupRestoreProgressCardProps {
  state: BackupRestoreProgressState;
  onDismiss?: () => void;
  testId?: string;
  /** Optional explicit darkMode override (for modals not relying solely on CSS vars). */
  darkMode?: boolean;
  /** Stacks step rows vertically inside narrower modals so step labels never truncate. */
  compact?: boolean;
}

export const BackupRestoreProgressCard: React.FC<BackupRestoreProgressCardProps> = ({
  state,
  onDismiss,
  testId = 'backup-restore-progress-card',
  darkMode,
  compact = false,
}) => {
  const isRunning = state.phase === 'running';
  const isCompleted = state.phase === 'completed';
  const isError = state.phase === 'error';

  const statusPillLabel = isRunning
    ? state.direction === 'backup'
      ? 'Backing Up…'
      : 'Restoring…'
    : isCompleted
    ? state.direction === 'backup'
      ? 'Backup Complete'
      : 'Restore Complete'
    : state.direction === 'backup'
    ? 'Backup Failed'
    : 'Restore Failed';

  const containerStyle =
    darkMode !== undefined
      ? isCompleted
        ? darkMode
          ? 'bg-[#0D2818]/90 border-[#238636]/65 text-[#F0F6FC]'
          : 'bg-[#F0FBF6] border-[#79F2C0] text-[#172B4D]'
        : isError
        ? darkMode
          ? 'bg-[#3D1414]/85 border-[#F85149]/55 text-[#F0F6FC]'
          : 'bg-[#FFF5F3] border-[#FFBDAD] text-[#172B4D]'
        : darkMode
        ? 'bg-[#0C2D6B]/35 border-[#388BFF]/55 text-[#F0F6FC]'
        : 'bg-[#F4F8FF] border-[#B3D4FF] text-[#172B4D]'
      : isCompleted
      ? 'bg-[#00875A]/[0.08] border-[#00875A]/40 text-[var(--txt)]'
      : isError
      ? 'bg-[#DE350B]/[0.08] border-[#DE350B]/40 text-[var(--txt)]'
      : 'bg-[#0052CC]/[0.07] border-[#0052CC]/35 text-[var(--txt)]';

  const mutedTextClass =
    darkMode !== undefined
      ? darkMode
        ? 'text-[#8B949E]'
        : 'text-[#5E6C84]'
      : 'text-[var(--txt-3)]';

  const stepCardBase =
    darkMode !== undefined
      ? darkMode
        ? 'bg-[#0D1117]/80 border-[#30363D]'
        : 'bg-white/90 border-[#DFE1E6]'
      : 'bg-[var(--bg-card)] border-[var(--border)]';

  const trackBgClass =
    darkMode !== undefined
      ? darkMode
        ? 'bg-[#21262D]'
        : 'bg-[#DFE1E6]'
      : 'bg-[var(--border)]';

  const barFillClass = isCompleted
    ? 'bg-[#00875A]'
    : isError
    ? 'bg-[#DE350B]'
    : 'bg-gradient-to-r from-[#0052CC] via-[#2684FF] to-[#0052CC]';

  return (
    <div
      key={state.operationId}
      role="status"
      aria-live="polite"
      data-testid={testId}
      data-phase={state.phase}
      data-percent={state.percent}
      data-kind={state.kind}
      className={`rounded-xl border p-3.5 space-y-3 shadow-xs transition-colors duration-300 fs-backup-card-enter ${containerStyle}`}
    >
      {/* Header row: animated icon, title, live status badge, percent & dismiss */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-300 ${
              isCompleted
                ? 'bg-[#00875A] text-white fs-backup-complete-pop fs-backup-complete-ring'
                : isError
                ? 'bg-[#DE350B] text-white fs-backup-complete-pop'
                : 'bg-[#0052CC] text-white'
            }`}
          >
            {isRunning && <RefreshCw className="w-4 h-4 animate-spin" />}
            {isCompleted && <CheckCircle2 className="w-4 h-4" />}
            {isError && <AlertTriangle className="w-4 h-4" />}
          </div>

          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-1.5">
              <span className="text-xs font-extrabold leading-snug truncate">
                {state.title}
              </span>
              <span
                data-testid={`${testId}-badge`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
                  isCompleted
                    ? 'bg-[#00875A]/15 text-[#00875A] border border-[#00875A]/30 fs-backup-complete-pop'
                    : isError
                    ? 'bg-[#DE350B]/15 text-[#DE350B] border border-[#DE350B]/30'
                    : 'bg-[#0052CC]/15 text-[#2684FF] border border-[#0052CC]/30'
                }`}
              >
                {isRunning &&
                  (state.direction === 'backup' ? (
                    <UploadCloud className="w-3 h-3" />
                  ) : (
                    <DownloadCloud className="w-3 h-3" />
                  ))}
                {isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
                <span>{statusPillLabel}</span>
              </span>
            </div>
            {state.subtitle && (
              <p className={`text-[11px] truncate mt-0.5 ${mutedTextClass}`}>
                {state.subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <div
              data-testid={`${testId}-percent`}
              className={`text-sm font-extrabold tabular-nums leading-none ${
                isCompleted
                  ? 'text-[#00875A]'
                  : isError
                  ? 'text-[#DE350B]'
                  : 'text-[#2684FF]'
              }`}
            >
              {state.percent}%
            </div>
            {state.completedAt && !isRunning && (
              <div className={`text-[10px] font-mono mt-0.5 ${mutedTextClass}`}>
                {state.completedAt}
              </div>
            )}
          </div>

          {onDismiss && !isRunning && (
            <button
              type="button"
              aria-label="Dismiss progress panel"
              data-testid={`${testId}-dismiss`}
              onClick={onDismiss}
              className={`p-1 rounded-lg transition-colors cursor-pointer ${
                darkMode !== undefined
                  ? darkMode
                    ? 'text-[#8B949E] hover:text-[#F0F6FC] hover:bg-[#21262D]'
                    : 'text-[#5E6C84] hover:text-[#172B4D] hover:bg-black/5'
                  : 'text-[var(--txt-3)] hover:text-[var(--txt)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Animated Progress Track + Shimmer Bar */}
      <div
        role="progressbar"
        aria-label={state.title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={state.percent}
        className={`relative h-2.5 w-full rounded-full overflow-hidden ${trackBgClass}`}
      >
        <div
          className={`relative h-full rounded-full transition-[width,background-color] duration-500 ease-out overflow-hidden ${barFillClass}`}
          style={{ width: `${Math.max(4, Math.min(100, state.percent))}%` }}
        >
          {isRunning && (
            <div className="absolute inset-0 fs-backup-progress-shimmer pointer-events-none" />
          )}
        </div>
      </div>

      {/* Live 3-Step Checklist */}
      <div
        className={
          compact ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-1 sm:grid-cols-3 gap-2'
        }
      >
        {state.steps.map((step, index) => {
          const stepDone = step.status === 'completed';
          const stepRunning = step.status === 'running';
          const stepError = step.status === 'error';

          return (
            <div
              key={step.id}
              data-testid={`${testId}-step-${step.id}`}
              data-step-status={step.status}
              className={`px-2.5 py-2 rounded-lg border flex items-center gap-2 text-[11px] transition-colors duration-200 ${stepCardBase} ${
                stepRunning
                  ? 'border-[#2684FF]/60 shadow-2xs'
                  : stepDone
                  ? 'border-[#00875A]/35'
                  : stepError
                  ? 'border-[#DE350B]/45'
                  : 'opacity-75'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                  stepDone
                    ? 'bg-[#00875A] text-white fs-backup-complete-pop'
                    : stepRunning
                    ? 'bg-[#0052CC]/15 text-[#2684FF]'
                    : stepError
                    ? 'bg-[#DE350B] text-white'
                    : 'bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt-3)]'
                }`}
              >
                {stepDone ? (
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                ) : stepRunning ? (
                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                ) : stepError ? (
                  <AlertTriangle className="w-2.5 h-2.5" />
                ) : (
                  <span className="text-[9px] font-bold">{index + 1}</span>
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div
                  className={`font-bold leading-snug ${
                    stepDone
                      ? 'text-[#00875A]'
                      : stepError
                      ? 'text-[#DE350B]'
                      : ''
                  }`}
                >
                  {step.label}
                </div>
                {step.detail && (
                  <div className={`text-[10px] leading-snug ${mutedTextClass}`}>
                    {step.detail}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Completion or Error Summary Banner */}
      {state.summary && !isRunning && (
        <div
          data-testid={`${testId}-summary`}
          className={`px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center gap-2 border ${
            isCompleted
              ? 'bg-[#00875A]/12 border-[#00875A]/30 text-[#00875A]'
              : 'bg-[#DE350B]/12 border-[#DE350B]/30 text-[#DE350B]'
          }`}
        >
          {isCompleted ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 fs-backup-complete-pop" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="leading-snug">{state.summary}</span>
        </div>
      )}
    </div>
  );
};
