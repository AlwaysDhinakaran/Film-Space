import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HardDrive,
  MessageSquare,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Project } from '../../utils/studioLogic';
import {
  DPR_APPROVAL_STATUSES,
  buildDprChatSummary,
  buildDprPrintHtml,
  compileDprFromDayData,
  formatEighthsLabel,
  type DitTransferStatus,
  type DprApprovalStatus,
  type ShootCallSheet,
  type ShootDailyProductionReport,
  type ShootOnSetDayLog,
  type ShootUnitName,
} from '../../utils/shootLogic';
import { printHtmlViaHiddenIframe } from '../BreakdownSubViews';
import { MobileThreeDotMenu } from '../plan/MobileThreeDotMenu';
import { MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface ShootDprTabProps {
  project: Project;
  dprs: ShootDailyProductionReport[];
  callSheets: ShootCallSheet[];
  onSetLogs: ShootOnSetDayLog[];
  canCreate?: boolean;
  canEdit: boolean;
  canDelete?: boolean;
  canExport: boolean;
  actorLabel: string;
  onSaveDpr: (dpr: ShootDailyProductionReport) => void;
  onDeleteDpr: (dprId: string) => void;
  onShareToTeamChat?: (title: string, summaryText: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const APPROVAL_BADGE: Record<DprApprovalStatus, string> = {
  Draft: 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]',
  Reviewed: 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]',
  'Signed Off': 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]',
};

const DIT_STATUS_OPTIONS: readonly DitTransferStatus[] = [
  'Pending',
  'In Progress',
  'Verified',
];

export const ShootDprTab: React.FC<ShootDprTabProps> = ({
  project,
  dprs,
  callSheets,
  onSetLogs,
  canCreate,
  canEdit,
  canDelete,
  canExport,
  actorLabel,
  onSaveDpr,
  onDeleteDpr,
  onShareToTeamChat,
  showToast,
}) => {
  const canCreateAllowed = canCreate ?? canEdit;
  const canDeleteAllowed = canDelete ?? canEdit;
  const [selectedDprId, setSelectedDprId] = useState<string>(dprs[0]?.id || '');
  const [compileModalOpen, setCompileModalOpen] = useState(false);
  const [compileError, setCompileError] = useState('');
  const [compileTitle, setCompileTitle] = useState('');
  const [compileDayNumber, setCompileDayNumber] = useState<number>(1);
  const [compileShootDate, setCompileShootDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [compileUnit, setCompileUnit] = useState<ShootUnitName>('Main Unit');
  const [compileAutoFill, setCompileAutoFill] = useState<boolean>(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeDpr = useMemo(() => {
    if (dprs.length === 0) return null;
    return dprs.find((d) => d.id === selectedDprId) || dprs[0];
  }, [dprs, selectedDprId]);

  const availableDayNumbers = useMemo(() => {
    const nums = new Set<number>();
    callSheets.forEach((c) => nums.add(c.dayNumber));
    onSetLogs.forEach((l) => nums.add(l.dayNumber));
    dprs.forEach((d) => nums.add(d.dayNumber));
    if (nums.size === 0) nums.add(1);
    return Array.from(nums).sort((a, b) => a - b);
  }, [callSheets, onSetLogs, dprs]);

  const updateActiveDpr = (patch: Partial<ShootDailyProductionReport>) => {
    if (!activeDpr || !canEdit) return;
    const next: ShootDailyProductionReport = {
      ...activeDpr,
      ...patch,
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    };
    if (patch.approvalStatus === 'Signed Off' && !next.signedOffBy) {
      next.signedOffBy = actorLabel;
    }
    onSaveDpr(next);
  };

  const openCompileModal = () => {
    const nextDay =
      availableDayNumbers.find((n) => !dprs.some((d) => d.dayNumber === n)) ||
      (dprs.length > 0 ? Math.max(...dprs.map((d) => d.dayNumber)) + 1 : 1);
    const matchingSheet = callSheets.find((c) => c.dayNumber === nextDay);
    const matchingLog = onSetLogs.find((l) => l.dayNumber === nextDay);
    setCompileError('');
    setCompileTitle('');
    setCompileDayNumber(nextDay);
    setCompileShootDate(
      matchingSheet?.shootDate ||
        matchingLog?.shootDate ||
        new Date().toISOString().slice(0, 10)
    );
    setCompileUnit(matchingSheet?.unit || 'Main Unit');
    setCompileAutoFill(Boolean(matchingSheet || matchingLog));
    setCompileModalOpen(true);
  };

  const handleCompileForDay = (dayNum: number, existingTarget?: ShootDailyProductionReport) => {
    const matchingSheet = callSheets.find((c) => c.dayNumber === dayNum);
    const matchingLog = onSetLogs.find((l) => l.dayNumber === dayNum);
    const existing = existingTarget || dprs.find((d) => d.dayNumber === dayNum);

    const compiled = compileDprFromDayData({
      projectId: project.id,
      dayNumber: dayNum,
      callSheet: matchingSheet,
      onSetLog: matchingLog,
      existingDpr: existing,
      actorLabel,
    });

    onSaveDpr(compiled);
    setSelectedDprId(compiled.id);
    setCompileModalOpen(false);
    showToast(
      `Synced ${compiled.title} (${compiled.shotsCompleted}/${compiled.shotsScheduled} shots · ${compiled.totalTakes} takes).`,
      'success'
    );
  };

  const handleSubmitCreateDpr = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanTitle = compileTitle.trim();
    if (!cleanTitle) {
      setCompileError('Please enter a Report Title before creating.');
      return;
    }
    const dayNum = Math.max(1, Number(compileDayNumber) || 1);
    const matchingSheet = callSheets.find((c) => c.dayNumber === dayNum);
    const matchingLog = onSetLogs.find((l) => l.dayNumber === dayNum);

    const created: ShootDailyProductionReport = compileAutoFill
      ? {
          ...compileDprFromDayData({
            projectId: project.id,
            dayNumber: dayNum,
            callSheet: matchingSheet,
            onSetLog: matchingLog,
            actorLabel,
          }),
          title: cleanTitle,
          shootDate: compileShootDate.trim() || new Date().toISOString().slice(0, 10),
          unit: compileUnit,
        }
      : {
          id: `shoot-dpr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          projectId: project.id,
          dayNumber: dayNum,
          shootDate: compileShootDate.trim() || new Date().toISOString().slice(0, 10),
          title: cleanTitle,
          unit: compileUnit,
          approvalStatus: 'Draft',
          crewCall: '',
          firstShot: '',
          mealOut: '',
          mealIn: '',
          cameraWrap: '',
          basecampWrap: '',
          scenesScheduled: 0,
          scenesShot: 0,
          pagesScheduledEighths: 0,
          pagesShotEighths: 0,
          shotsScheduled: 0,
          shotsCompleted: 0,
          setupsCompleted: 0,
          pickupsNeeded: 0,
          totalTakes: 0,
          circleTakes: 0,
          cameraRolls: '',
          soundRolls: '',
          ditTransferStatus: 'Pending',
          delaysOvertime: '',
          safetyIncidents: '',
          equipmentIssues: '',
          producerNotes: '',
          updatedAt: new Date().toLocaleDateString(),
          lastEditedBy: actorLabel,
        };

    onSaveDpr(created);
    setSelectedDprId(created.id);
    setCompileModalOpen(false);
    setCompileError('');
    showToast(`Created "${created.title}".`, 'success');
  };

  const handleExportPdf = () => {
    if (!activeDpr) return;
    if (!canExport) {
      showToast('Export is restricted for your permission level.', 'warn');
      return;
    }
    const html = buildDprPrintHtml(project, activeDpr);
    printHtmlViaHiddenIframe(html);
    showToast('Prepared Daily Production Report for print / PDF.', 'success');
  };

  const handleShareWrap = () => {
    if (!activeDpr || !onShareToTeamChat) return;
    const summary = buildDprChatSummary(project, activeDpr);
    onShareToTeamChat(`Daily Wrap Report — Day ${activeDpr.dayNumber}`, summary);
  };

  return (
    <div className="w-full space-y-4" data-testid="shoot-dpr-tab">
      {dprs.length === 0 ? (
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#E3FCEF] text-[#006644] flex items-center justify-center mx-auto mb-3">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[var(--txt)]">
            Daily Production Reports (DPR &amp; Wrap)
          </h2>
          <p className="text-xs sm:text-sm text-[var(--txt-3)] mt-1.5 max-w-md mx-auto">
            Auto-compile daily wrap metrics directly from your Call Sheet and On-Set Log—scenes
            shot, pages completed, setups, pickups, camera/sound rolls, DIT status, and producer
            sign-off.
          </p>
          {canCreateAllowed && (
            <button
              type="button"
              onClick={openCompileModal}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#006644] hover:bg-[#005237] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Auto-Compile DPR from Shoot Day
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-4 items-start">
          {/* Desktop Left Rail */}
          <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl overflow-hidden">
            <div className="px-3.5 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold text-[var(--txt)]">Wrap Reports</div>
                <div className="text-[11px] text-[var(--txt-3)]">
                  {dprs.length} {dprs.length === 1 ? 'report' : 'reports'}
                </div>
              </div>
              {canCreateAllowed && (
                <button
                  type="button"
                  onClick={openCompileModal}
                  aria-label="Compile new Daily Production Report"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Compile
                </button>
              )}
            </div>

            <div className="p-2 space-y-1.5 max-h-[65vh] overflow-y-auto">
              {dprs.map((item) => {
                const selected = activeDpr?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedDprId(item.id)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#E3FCEF]/70 border-[#006644]/50 text-[var(--txt)]'
                        : 'bg-transparent border-transparent hover:bg-[var(--bg-input)] text-[var(--txt-2)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold truncate">
                        Day {String(item.dayNumber).padStart(2, '0')} DPR
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${
                          APPROVAL_BADGE[item.approvalStatus]
                        }`}
                      >
                        {item.approvalStatus}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--txt-3)] mt-1 flex items-center justify-between">
                      <span>{item.shootDate || 'Date TBD'}</span>
                      <span>
                        {item.shotsCompleted}/{item.shotsScheduled} shots
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main DPR Form */}
          {activeDpr && (
            <div className="flex-1 min-w-0 w-full space-y-4">
              {/* Top Header & Actions */}
              <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-3 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-nowrap sm:flex-wrap">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {/* Mobile DPR Picker */}
                    <div className="lg:hidden flex-1 min-w-0">
                      <label htmlFor="mobile-dpr-select" className="sr-only">
                        Select Daily Production Report
                      </label>
                      <select
                        id="mobile-dpr-select"
                        value={activeDpr.id}
                        onChange={(e) => setSelectedDprId(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] truncate"
                      >
                        {dprs.map((d) => (
                          <option key={d.id} value={d.id}>
                            Day {d.dayNumber} DPR · {d.approvalStatus}
                          </option>
                        ))}
                      </select>
                    </div>
                    {/* Desktop Title */}
                    <div className="hidden lg:block min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm sm:text-base font-extrabold text-[var(--txt)] truncate">
                          {activeDpr.title}
                        </h2>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                            APPROVAL_BADGE[activeDpr.approvalStatus]
                          }`}
                        >
                          {activeDpr.approvalStatus}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--txt-3)]">
                        Day {activeDpr.dayNumber} · {activeDpr.shootDate} · {activeDpr.unit}
                        {activeDpr.signedOffBy ? ` · Signed off by ${activeDpr.signedOffBy}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Desktop Actions */}
                  <div className="hidden sm:flex items-center gap-2 shrink-0 flex-wrap">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleCompileForDay(activeDpr.dayNumber, activeDpr)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#006644]" />
                        Re-Sync Day Stats
                      </button>
                    )}
                    {canExport && (
                      <button
                        type="button"
                        onClick={handleExportPdf}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#006644]" />
                        Export PDF
                      </button>
                    )}
                    {onShareToTeamChat && (
                      <button
                        type="button"
                        onClick={handleShareWrap}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Share Wrap
                      </button>
                    )}
                    {canDeleteAllowed && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeDpr.id)}
                        aria-label={`Delete ${activeDpr.title}`}
                        className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--txt-3)] hover:text-[#BF2600] hover:bg-[#FFEBE6]/50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Mobile Actions */}
                  <div className="ml-auto flex sm:hidden items-center justify-end gap-1.5 shrink-0">
                    {canCreateAllowed && (
                      <button
                        type="button"
                        onClick={openCompileModal}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#006644] text-white text-xs font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Compile
                      </button>
                    )}
                    <MobileThreeDotMenu
                      title="DPR Actions"
                      ariaLabel="DPR Actions"
                      items={[
                        {
                          id: 'resync-dpr',
                          label: 'Re-Sync from Call Sheet & On-Set Log',
                          icon: <RefreshCw className="w-4 h-4 text-[#006644]" />,
                          hidden: !canEdit,
                          onClick: () => handleCompileForDay(activeDpr.dayNumber, activeDpr),
                        },
                        {
                          id: 'export-dpr',
                          label: 'Print / Export DPR PDF',
                          icon: <Printer className="w-4 h-4 text-[#006644]" />,
                          hidden: !canExport,
                          onClick: handleExportPdf,
                        },
                        {
                          id: 'share-dpr',
                          label: 'Share Wrap Summary to Team Chat',
                          icon: <MessageSquare className="w-4 h-4 text-[#006644]" />,
                          hidden: !onShareToTeamChat,
                          onClick: handleShareWrap,
                        },
                        {
                          id: 'delete-dpr',
                          label: 'Delete DPR',
                          icon: <Trash2 className="w-4 h-4 text-[#BF2600]" />,
                          tone: 'danger',
                          hidden: !canDeleteAllowed,
                          separatorBefore: true,
                          onClick: () => setConfirmDeleteId(activeDpr.id),
                        },
                      ]}
                    />
                  </div>
                </div>

                {/* Approval Workflow Selector */}
                <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[var(--border)]">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--txt-3)]">
                    Wrap Approval Status
                  </span>
                  <div className="flex items-center gap-1.5">
                    {DPR_APPROVAL_STATUSES.map((status) => {
                      const isCurrent = activeDpr.approvalStatus === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => updateActiveDpr({ approvalStatus: status })}
                          className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
                            isCurrent
                              ? APPROVAL_BADGE[status] + ' ring-1 ring-current'
                              : 'bg-[var(--bg-input)] text-[var(--txt-3)] border-transparent hover:border-[var(--border)]'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[var(--txt-3)]">
                    Scenes Shot
                  </div>
                  <div className="text-lg font-extrabold text-[#006644] mt-0.5">
                    {activeDpr.scenesShot} / {activeDpr.scenesScheduled}
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)]">
                    Pages: {formatEighthsLabel(activeDpr.pagesShotEighths)} /{' '}
                    {formatEighthsLabel(activeDpr.pagesScheduledEighths)}
                  </div>
                </div>

                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[var(--txt-3)]">
                    Shots &amp; Setups
                  </div>
                  <div className="text-lg font-extrabold text-[var(--txt)] mt-0.5">
                    {activeDpr.shotsCompleted} / {activeDpr.shotsScheduled}
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)]">
                    Setups: {activeDpr.setupsCompleted} · Pickups:{' '}
                    <span className={activeDpr.pickupsNeeded > 0 ? 'text-[#BF2600] font-bold' : ''}>
                      {activeDpr.pickupsNeeded}
                    </span>
                  </div>
                </div>

                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[var(--txt-3)]">
                    Takes &amp; Circle Takes
                  </div>
                  <div className="text-lg font-extrabold text-[var(--txt)] mt-0.5">
                    {activeDpr.totalTakes}{' '}
                    <span className="text-xs font-bold text-[#974F0C]">
                      ({activeDpr.circleTakes} ★)
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)]">
                    From Day {activeDpr.dayNumber} Take Log
                  </div>
                </div>

                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[var(--txt-3)]">
                    DIT Data Transfer
                  </div>
                  <div className="text-lg font-extrabold text-[#0052CC] mt-0.5">
                    {activeDpr.ditTransferStatus}
                  </div>
                  <div className="text-[11px] text-[var(--txt-3)] truncate">
                    Cam: {activeDpr.cameraRolls || '—'}
                  </div>
                </div>
              </div>

              {/* Editable Structured Sections */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {/* 1. Production Timings */}
                <section className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--txt)]">
                    <Clock className="w-4 h-4 text-[#006644]" />
                    <span>Day Timings &amp; Unit</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Shoot Date
                      </label>
                      <input
                        type="date"
                        disabled={!canEdit}
                        value={activeDpr.shootDate}
                        onChange={(e) => updateActiveDpr({ shootDate: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Unit
                      </label>
                      <select
                        disabled={!canEdit}
                        value={activeDpr.unit}
                        onChange={(e) =>
                          updateActiveDpr({ unit: e.target.value as ShootUnitName })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      >
                        <option value="Main Unit">Main Unit</option>
                        <option value="2nd Unit">2nd Unit</option>
                        <option value="Splinter Unit">Splinter Unit</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Crew Call
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={activeDpr.crewCall}
                        onChange={(e) => updateActiveDpr({ crewCall: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        First Shot
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={activeDpr.firstShot}
                        onChange={(e) => updateActiveDpr({ firstShot: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Meal Out
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={activeDpr.mealOut}
                        onChange={(e) => updateActiveDpr({ mealOut: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Meal In
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={activeDpr.mealIn}
                        onChange={(e) => updateActiveDpr({ mealIn: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Camera Wrap
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={activeDpr.cameraWrap}
                        onChange={(e) => updateActiveDpr({ cameraWrap: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Basecamp Wrap
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={activeDpr.basecampWrap}
                        onChange={(e) => updateActiveDpr({ basecampWrap: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>
                  </div>
                </section>

                {/* 2. Camera/Sound Rolls & DIT Handoff */}
                <section className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--txt)]">
                    <HardDrive className="w-4 h-4 text-[#006644]" />
                    <span>Rolls, Coverage &amp; DIT Handoff</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Camera Rolls
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={activeDpr.cameraRolls}
                        onChange={(e) => updateActiveDpr({ cameraRolls: e.target.value })}
                        placeholder="A001, A002, B001"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                        Sound Rolls
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={activeDpr.soundRolls}
                        onChange={(e) => updateActiveDpr({ soundRolls: e.target.value })}
                        placeholder="S001, S002"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] font-bold text-[var(--txt-3)] mb-1.5">
                      DIT Checksum / Offload Status
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DIT_STATUS_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => updateActiveDpr({ ditTransferStatus: opt })}
                          className={`py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
                            activeDpr.ditTransferStatus === opt
                              ? 'bg-[#006644] text-white border-[#006644]'
                              : 'bg-[var(--bg-input)] text-[var(--txt-2)] border-[var(--border)]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--txt-3)] mb-1">
                        Scenes Shot
                      </label>
                      <input
                        type="number"
                        min={0}
                        disabled={!canEdit}
                        value={activeDpr.scenesShot}
                        onChange={(e) =>
                          updateActiveDpr({
                            scenesShot: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--txt-3)] mb-1">
                        Shots Done
                      </label>
                      <input
                        type="number"
                        min={0}
                        disabled={!canEdit}
                        value={activeDpr.shotsCompleted}
                        onChange={(e) =>
                          updateActiveDpr({
                            shotsCompleted: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--txt-3)] mb-1">
                        Setups
                      </label>
                      <input
                        type="number"
                        min={0}
                        disabled={!canEdit}
                        value={activeDpr.setupsCompleted}
                        onChange={(e) =>
                          updateActiveDpr({
                            setupsCompleted: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--txt-3)] mb-1">
                        Pickups
                      </label>
                      <input
                        type="number"
                        min={0}
                        disabled={!canEdit}
                        value={activeDpr.pickupsNeeded}
                        onChange={(e) =>
                          updateActiveDpr({
                            pickupsNeeded: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                      />
                    </div>
                  </div>
                </section>

                {/* 3. Delays, Safety & Equipment */}
                <section className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--txt)]">
                    <ShieldAlert className="w-4 h-4 text-[#006644]" />
                    <span>Delays, Safety &amp; Equipment Log</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                      Delays &amp; Overtime
                    </label>
                    <textarea
                      rows={2}
                      disabled={!canEdit}
                      value={activeDpr.delaysOvertime}
                      onChange={(e) => updateActiveDpr({ delaysOvertime: e.target.value })}
                      placeholder="Weather hold, traffic delay, meal penalty, OT approval..."
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                      Safety / Medical Incidents
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={activeDpr.safetyIncidents}
                      onChange={(e) => updateActiveDpr({ safetyIncidents: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                      Equipment Issues / Loss &amp; Damage
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={activeDpr.equipmentIssues}
                      onChange={(e) => updateActiveDpr({ equipmentIssues: e.target.value })}
                      placeholder="None reported"
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                  </div>
                </section>

                {/* 4. Producer / 1st AD Wrap Notes & Sign-Off */}
                <section className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--txt)]">
                    <CheckCircle2 className="w-4 h-4 text-[#006644]" />
                    <span>Producer &amp; 1st AD Wrap Notes</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                      Wrap Summary &amp; Next-Day Handoff
                    </label>
                    <textarea
                      rows={4}
                      disabled={!canEdit}
                      value={activeDpr.producerNotes}
                      onChange={(e) => updateActiveDpr({ producerNotes: e.target.value })}
                      placeholder="Overall pace, carry-over shots for tomorrow, transport or catering feedback..."
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--txt-3)] mb-1">
                      Signed Off By (Producer / UPM / 1st AD)
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={activeDpr.signedOffBy || ''}
                      onChange={(e) => updateActiveDpr({ signedOffBy: e.target.value })}
                      placeholder={actorLabel}
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Daily Production Report */}
      {compileModalOpen && (
        <ModalPortal>
        <div
          data-testid="create-dpr-modal"
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create Daily Production Report"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCompileModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmitCreateDpr}
            className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#006644]" />
                <h3 className="text-sm font-extrabold text-[var(--txt)]">
                  Create Daily Production Report
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCompileModalOpen(false)}
                aria-label="Close compile modal"
                className="p-1 rounded-lg text-[var(--txt-3)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              {compileError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-bold text-[#BF2600]"
                >
                  {compileError}
                </div>
              )}

              <div>
                <label
                  htmlFor="dpr-create-title"
                  className="block text-xs font-bold text-[var(--txt-2)] mb-1"
                >
                  Report Title <span className="text-[#BF2600]">*</span>
                </label>
                <input
                  id="dpr-create-title"
                  type="text"
                  autoFocus
                  value={compileTitle}
                  onChange={(e) => {
                    setCompileTitle(e.target.value);
                    if (compileError) setCompileError('');
                  }}
                  placeholder={`e.g. Daily Production Report — Day ${String(compileDayNumber).padStart(2, '0')}`}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="dpr-compile-day"
                    className="block text-xs font-bold text-[var(--txt-2)] mb-1"
                  >
                    Day #
                  </label>
                  <input
                    id="dpr-compile-day"
                    type="number"
                    min={1}
                    value={compileDayNumber}
                    onChange={(e) =>
                      setCompileDayNumber(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="dpr-create-date"
                    className="block text-xs font-bold text-[var(--txt-2)] mb-1"
                  >
                    Shoot Date
                  </label>
                  <input
                    id="dpr-create-date"
                    type="date"
                    value={compileShootDate}
                    onChange={(e) => setCompileShootDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="dpr-create-unit"
                    className="block text-xs font-bold text-[var(--txt-2)] mb-1"
                  >
                    Unit
                  </label>
                  <select
                    id="dpr-create-unit"
                    value={compileUnit}
                    onChange={(e) => setCompileUnit(e.target.value as ShootUnitName)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="Main Unit">Main Unit</option>
                    <option value="2nd Unit">2nd Unit</option>
                    <option value="Splinter Unit">Splinter Unit</option>
                  </select>
                </div>
              </div>

              {availableDayNumbers.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {availableDayNumbers.map((dNum) => (
                    <button
                      key={dNum}
                      type="button"
                      onClick={() => setCompileDayNumber(dNum)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        compileDayNumber === dNum
                          ? 'bg-[#006644] text-white border-[#006644]'
                          : 'bg-[var(--bg-input)] text-[var(--txt-2)] border-[var(--border)]'
                      }`}
                    >
                      Day {dNum}
                    </button>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-[var(--txt-2)] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={compileAutoFill}
                  onChange={(e) => setCompileAutoFill(e.target.checked)}
                  className="rounded border-[var(--border)] accent-[#006644]"
                />
                <span>
                  Auto-fill metrics from Day {compileDayNumber} Call Sheet &amp; On-Set Log
                </span>
              </label>
            </div>
            <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCompileModalOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create DPR
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Modal: Confirm Delete DPR */}
      {confirmDeleteId && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete DPR"
        >
          <div className="fs-sheet-mobile w-full max-w-sm bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 shadow-2xl space-y-3">
            <MobileSheetHandle />
            <div className="flex items-center gap-2 text-[#BF2600]">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-extrabold">Delete Wrap Report?</h3>
            </div>
            <p className="text-xs text-[var(--txt-2)]">
              This permanently removes this Daily Production Report. Your Call Sheets and On-Set
              Logs remain untouched.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteDpr(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#BF2600] text-white text-xs font-bold cursor-pointer"
              >
                Delete DPR
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
