import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clapperboard,
  Film,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { Project, ProjectShotList } from '../../utils/studioLogic';
import type { ProjectBreakdownDocument } from '../../utils/breakdownLogic';
import {
  ON_SET_SHOT_STATUSES,
  buildOnSetDayLogFromProject,
  computeOnSetProgressStats,
  type OnSetShotStatus,
  type OnSetShotTrackerItem,
  type OnSetTakeLog,
  type ShootCallSheet,
  type ShootOnSetDayLog,
} from '../../utils/shootLogic';
import { MobileThreeDotMenu } from '../plan/MobileThreeDotMenu';
import { MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface ShootOnSetLogTabProps {
  project: Project;
  dayLogs: ShootOnSetDayLog[];
  callSheets: ShootCallSheet[];
  shotLists: ProjectShotList[];
  breakdowns: ProjectBreakdownDocument[];
  canCreate?: boolean;
  canEdit: boolean;
  canDelete?: boolean;
  actorLabel: string;
  onSaveDayLog: (log: ShootOnSetDayLog) => void;
  onDeleteDayLog: (logId: string) => void;
  onSyncShotStatusToShotList?: (
    sourceShotListId: string,
    sourceShotId: string,
    newStatus: OnSetShotStatus
  ) => void;
  onSaveContinuityPhoto?: (params: {
    file: File;
    sceneNumber: string;
    shotNumber: string;
    label: string;
  }) => Promise<{ assetId: string; previewUrl: string } | null>;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const SHOT_STATUS_STYLE: Record<OnSetShotStatus, string> = {
  Pending: 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]',
  'In Progress': 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]',
  Shot: 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]',
  'Pickup Needed': 'bg-[#FFEBE6] text-[#BF2600] border-[#FFBDAD]',
};

const SHOT_STATUS_SHORT: Record<OnSetShotStatus, string> = {
  Pending: 'Pending',
  'In Progress': 'Rolling',
  Shot: 'Shot',
  'Pickup Needed': 'Pickup',
};

export const ShootOnSetLogTab: React.FC<ShootOnSetLogTabProps> = ({
  project,
  dayLogs,
  callSheets,
  shotLists,
  breakdowns,
  canCreate,
  canEdit,
  canDelete,
  actorLabel,
  onSaveDayLog,
  onDeleteDayLog,
  onSyncShotStatusToShotList,
  onSaveContinuityPhoto,
  showToast,
}) => {
  const canCreateAllowed = canCreate ?? canEdit;
  const canDeleteAllowed = canDelete ?? canEdit;
  const [selectedLogId, setSelectedLogId] = useState<string>(dayLogs[0]?.id || '');
  const [mobilePane, setMobilePane] = useState<'shots' | 'takes'>('shots');
  const [shotStatusFilter, setShotStatusFilter] = useState<'ALL' | OnSetShotStatus>('ALL');
  const [takeSceneFilter, setTakeSceneFilter] = useState<string>('ALL');
  const [circleTakesOnly, setCircleTakesOnly] = useState<boolean>(false);

  // Modals
  const [createDayModalOpen, setCreateDayModalOpen] = useState(false);
  const [createDayError, setCreateDayError] = useState('');
  const [newDayTitle, setNewDayTitle] = useState('');
  const [newDayNumber, setNewDayNumber] = useState<number>(
    dayLogs.length > 0 ? Math.max(...dayLogs.map((l) => l.dayNumber)) + 1 : 1
  );
  const [newDayDate, setNewDayDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [newDayCallSheetId, setNewDayCallSheetId] = useState<string>('');
  const [newDayPullShots, setNewDayPullShots] = useState<boolean>(false);

  const [addShotOpen, setAddShotOpen] = useState(false);
  const [addShotError, setAddShotError] = useState('');
  const [shotDraft, setShotDraft] = useState({
    sceneNumber: '',
    shotNumber: '',
    heading: '',
    description: '',
    lens: '',
    note: '',
  });

  const [logTakeModalOpen, setLogTakeModalOpen] = useState(false);
  const [takeDraft, setTakeDraft] = useState({
    slate: '1A',
    sceneNumber: '1',
    shotNumber: '1A',
    takeNumber: 1,
    lens: '35mm',
    cameraRoll: 'A001',
    soundRoll: 'S001',
    durationLabel: '00:42',
    circleTake: false,
    continuityNote: '',
    photoAssetId: undefined as string | undefined,
    photoUrl: undefined as string | undefined,
  });

  const [uploadingPhotoKey, setUploadingPhotoKey] = useState<string | null>(null);
  const [confirmDeleteLogId, setConfirmDeleteLogId] = useState<string | null>(null);

  const activeLog = useMemo(() => {
    if (dayLogs.length === 0) return null;
    return dayLogs.find((l) => l.id === selectedLogId) || dayLogs[0];
  }, [dayLogs, selectedLogId]);

  const stats = useMemo(() => computeOnSetProgressStats(activeLog), [activeLog]);

  const filteredShots = useMemo(() => {
    const items = activeLog?.shotItems || [];
    if (shotStatusFilter === 'ALL') return items;
    return items.filter((s) => s.status === shotStatusFilter);
  }, [activeLog, shotStatusFilter]);

  const availableTakeScenes = useMemo(() => {
    const set = new Set<string>();
    (activeLog?.takes || []).forEach((t) => {
      if (t.sceneNumber) set.add(t.sceneNumber);
    });
    (activeLog?.shotItems || []).forEach((s) => {
      if (s.sceneNumber) set.add(s.sceneNumber);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [activeLog]);

  const filteredTakes = useMemo(() => {
    return (activeLog?.takes || []).filter((t) => {
      if (circleTakesOnly && !t.circleTake) return false;
      if (takeSceneFilter !== 'ALL' && t.sceneNumber !== takeSceneFilter) return false;
      return true;
    });
  }, [activeLog, circleTakesOnly, takeSceneFilter]);

  const persistLog = (updated: ShootOnSetDayLog) => {
    onSaveDayLog({
      ...updated,
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    });
  };

  const handleCreateDayLog = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanTitle = newDayTitle.trim();
    if (!cleanTitle) {
      setCreateDayError('Please enter a Day Log title before creating.');
      return;
    }
    const chosenSheet = callSheets.find((c) => c.id === newDayCallSheetId);
    const dayNum = Math.max(1, Number(newDayNumber) || 1);
    const shootDate = newDayDate.trim() || new Date().toISOString().slice(0, 10);

    const created: ShootOnSetDayLog = newDayPullShots
      ? {
          ...buildOnSetDayLogFromProject({
            projectId: project.id,
            dayNumber: dayNum,
            shootDate,
            callSheet: chosenSheet,
            shotLists,
            breakdownDoc: breakdowns[0],
            actorLabel,
          }),
          title: cleanTitle,
        }
      : {
          id: `shoot-onset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          projectId: project.id,
          dayNumber: dayNum,
          title: cleanTitle,
          shootDate,
          callSheetId: chosenSheet?.id,
          shotItems: [],
          takes: [],
          updatedAt: new Date().toLocaleDateString(),
          lastEditedBy: actorLabel,
        };

    onSaveDayLog(created);
    setSelectedLogId(created.id);
    setCreateDayModalOpen(false);
    setCreateDayError('');
    showToast(
      `Created "${created.title}"${
        created.shotItems.length > 0 ? ` with ${created.shotItems.length} shot(s)` : ''
      }.`,
      'success'
    );
  };

  const handleSyncShotsFromProject = () => {
    if (!activeLog) return;
    const matchedSheet =
      callSheets.find((c) => c.id === activeLog.callSheetId) ||
      callSheets.find((c) => c.dayNumber === activeLog.dayNumber);
    const generated = buildOnSetDayLogFromProject({
      projectId: project.id,
      dayNumber: activeLog.dayNumber,
      shootDate: activeLog.shootDate,
      callSheet: matchedSheet,
      shotLists,
      breakdownDoc: breakdowns[0],
      actorLabel,
    });

    const existingKeys = new Set(
      activeLog.shotItems.map(
        (s) =>
          s.sourceShotId || `${s.sceneNumber.trim().toLowerCase()}::${s.shotNumber.trim().toLowerCase()}`
      )
    );
    const additions = generated.shotItems.filter((item) => {
      const k =
        item.sourceShotId ||
        `${item.sceneNumber.trim().toLowerCase()}::${item.shotNumber.trim().toLowerCase()}`;
      return !existingKeys.has(k);
    });

    if (additions.length === 0) {
      showToast('All matching Shot List & Call Sheet setups are already in this day log.', 'warn');
      return;
    }

    persistLog({
      ...activeLog,
      shotItems: [...activeLog.shotItems, ...additions],
    });
    showToast(`Pulled ${additions.length} additional shot(s) into ${activeLog.title}.`, 'success');
  };

  const handleUpdateShotStatus = (shot: OnSetShotTrackerItem, status: OnSetShotStatus) => {
    if (!activeLog || !canEdit) return;
    persistLog({
      ...activeLog,
      shotItems: activeLog.shotItems.map((s) => (s.id === shot.id ? { ...s, status } : s)),
    });
    if (shot.sourceShotListId && shot.sourceShotId && onSyncShotStatusToShotList) {
      onSyncShotStatusToShotList(shot.sourceShotListId, shot.sourceShotId, status);
    }
  };

  const handleUpdateShotNote = (shotId: string, note: string) => {
    if (!activeLog || !canEdit) return;
    persistLog({
      ...activeLog,
      shotItems: activeLog.shotItems.map((s) => (s.id === shotId ? { ...s, note } : s)),
    });
  };

  const handleDeleteShot = (shotId: string) => {
    if (!activeLog || !canEdit) return;
    persistLog({
      ...activeLog,
      shotItems: activeLog.shotItems.filter((s) => s.id !== shotId),
    });
    showToast('Removed shot from day log.', 'warn');
  };

  const openAddShotModal = () => {
    setAddShotError('');
    setShotDraft({
      sceneNumber: '',
      shotNumber: '',
      heading: '',
      description: '',
      lens: '',
      note: '',
    });
    setAddShotOpen(true);
  };

  const handleAddCustomShot = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeLog || !canEdit) return;
    const scNum = shotDraft.sceneNumber.trim();
    const shNum = shotDraft.shotNumber.trim();
    const desc = shotDraft.description.trim();
    if (!scNum || !shNum || !desc) {
      setAddShotError('Please enter Scene #, Shot #, and Shot Description.');
      return;
    }
    const newItem: OnSetShotTrackerItem = {
      id: `onset-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sceneNumber: scNum,
      shotNumber: shNum,
      heading: shotDraft.heading.trim(),
      description: desc,
      lens: shotDraft.lens.trim(),
      status: 'Pending',
      note: shotDraft.note.trim(),
    };
    persistLog({
      ...activeLog,
      shotItems: [...activeLog.shotItems, newItem],
    });
    setAddShotOpen(false);
    setAddShotError('');
    showToast(`Added Shot ${shNum} (Sc ${scNum}).`, 'success');
  };

  const handleUploadShotPhoto = async (
    shot: OnSetShotTrackerItem,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeLog || !onSaveContinuityPhoto) return;
    setUploadingPhotoKey(shot.id);
    try {
      const result = await onSaveContinuityPhoto({
        file,
        sceneNumber: shot.sceneNumber,
        shotNumber: shot.shotNumber,
        label: `Continuity — Sc ${shot.sceneNumber} Shot ${shot.shotNumber}`,
      });
      if (result) {
        persistLog({
          ...activeLog,
          shotItems: activeLog.shotItems.map((s) =>
            s.id === shot.id
              ? {
                  ...s,
                  continuityPhotoAssetId: result.assetId,
                  continuityPhotoUrl: result.previewUrl,
                }
              : s
          ),
        });
      }
    } finally {
      setUploadingPhotoKey(null);
    }
  };

  const openLogTakeModal = (presetShot?: OnSetShotTrackerItem) => {
    const lastTake = activeLog?.takes[0];
    const sceneNumber = presetShot?.sceneNumber || lastTake?.sceneNumber || '1';
    const shotNumber = presetShot?.shotNumber || lastTake?.shotNumber || '1A';
    const matchingTakes = (activeLog?.takes || []).filter(
      (t) => t.sceneNumber === sceneNumber && t.shotNumber === shotNumber
    );
    const nextTakeNumber =
      matchingTakes.length > 0
        ? Math.max(...matchingTakes.map((t) => t.takeNumber)) + 1
        : 1;

    setTakeDraft({
      slate: `${shotNumber}`,
      sceneNumber,
      shotNumber,
      takeNumber: nextTakeNumber,
      lens: presetShot?.lens || lastTake?.lens || '35mm',
      cameraRoll: lastTake?.cameraRoll || 'A001',
      soundRoll: lastTake?.soundRoll || 'S001',
      durationLabel: '00:45',
      circleTake: false,
      continuityNote: '',
      photoAssetId: undefined,
      photoUrl: undefined,
    });
    setLogTakeModalOpen(true);
  };

  const handleUploadTakeDraftPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onSaveContinuityPhoto) return;
    setUploadingPhotoKey('take-draft');
    try {
      const result = await onSaveContinuityPhoto({
        file,
        sceneNumber: takeDraft.sceneNumber || '1',
        shotNumber: takeDraft.shotNumber || '1A',
        label: `Continuity — Slate ${takeDraft.slate} Take ${takeDraft.takeNumber}`,
      });
      if (result) {
        setTakeDraft((prev) => ({
          ...prev,
          photoAssetId: result.assetId,
          photoUrl: result.previewUrl,
        }));
      }
    } finally {
      setUploadingPhotoKey(null);
    }
  };

  const handleSaveNewTake = () => {
    if (!activeLog || !canEdit) return;
    const slateClean = takeDraft.slate.trim() || `${takeDraft.shotNumber || '1A'}`;
    const newTake: OnSetTakeLog = {
      id: `take-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      slate: slateClean,
      sceneNumber: takeDraft.sceneNumber.trim() || '1',
      shotNumber: takeDraft.shotNumber.trim() || slateClean,
      takeNumber: Math.max(1, Number(takeDraft.takeNumber) || 1),
      lens: takeDraft.lens.trim() || '35mm',
      cameraRoll: takeDraft.cameraRoll.trim() || 'A001',
      soundRoll: takeDraft.soundRoll.trim() || 'S001',
      circleTake: takeDraft.circleTake,
      durationLabel: takeDraft.durationLabel.trim() || undefined,
      continuityNote: takeDraft.continuityNote.trim(),
      photoAssetId: takeDraft.photoAssetId,
      photoUrl: takeDraft.photoUrl,
      loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      loggedBy: actorLabel,
    };

    persistLog({
      ...activeLog,
      takes: [newTake, ...activeLog.takes],
    });
    setLogTakeModalOpen(false);
    showToast(
      `Logged Slate ${newTake.slate} · Take ${newTake.takeNumber}${newTake.circleTake ? ' (★ Circle Take)' : ''}.`,
      'success'
    );
  };

  const handleToggleCircleTake = (takeId: string) => {
    if (!activeLog || !canEdit) return;
    persistLog({
      ...activeLog,
      takes: activeLog.takes.map((t) =>
        t.id === takeId ? { ...t, circleTake: !t.circleTake } : t
      ),
    });
  };

  const handleDeleteTake = (takeId: string) => {
    if (!activeLog || !canEdit) return;
    persistLog({
      ...activeLog,
      takes: activeLog.takes.filter((t) => t.id !== takeId),
    });
    showToast('Deleted take log entry.', 'warn');
  };

  const openCreateDayModal = () => {
    const nextDay =
      dayLogs.length > 0 ? Math.max(...dayLogs.map((l) => l.dayNumber)) + 1 : 1;
    setCreateDayError('');
    setNewDayTitle('');
    setNewDayNumber(nextDay);
    setNewDayCallSheetId('');
    setNewDayPullShots(false);
    setNewDayDate(new Date().toISOString().slice(0, 10));
    setCreateDayModalOpen(true);
  };

  return (
    <div className="w-full space-y-4" data-testid="shoot-onset-tab">
      {/* Empty State */}
      {dayLogs.length === 0 ? (
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#E3FCEF] text-[#006644] flex items-center justify-center mx-auto mb-3">
            <Clapperboard className="w-6 h-6" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[var(--txt)]">
            Start Today&apos;s On-Set Log &amp; Continuity Sheet
          </h2>
          <p className="text-xs sm:text-sm text-[var(--txt-3)] mt-1.5 max-w-md mx-auto">
            Pull shots automatically from your Call Sheet &amp; Shot Lists, check off setups live on
            set, log takes with Camera/Sound rolls, and snap continuity photos directly to the Media
            Library.
          </p>
          {canCreateAllowed && (
            <button
              type="button"
              onClick={openCreateDayModal}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#006644] hover:bg-[#005237] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Day On-Set Log
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-4 items-start">
          {/* Desktop Left Rail: Shoot Day Logs */}
          <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl overflow-hidden">
            <div className="px-3.5 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold text-[var(--txt)]">Shoot Days</div>
                <div className="text-[11px] text-[var(--txt-3)]">
                  {dayLogs.length} {dayLogs.length === 1 ? 'log' : 'logs'}
                </div>
              </div>
              {canCreateAllowed && (
                <button
                  type="button"
                  onClick={openCreateDayModal}
                  aria-label="New On-Set Day Log"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Day
                </button>
              )}
            </div>
            <div className="p-2 space-y-1.5 max-h-[65vh] overflow-y-auto">
              {dayLogs.map((log) => {
                const st = computeOnSetProgressStats(log);
                const selected = activeLog?.id === log.id;
                return (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => setSelectedLogId(log.id)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#E3FCEF]/70 border-[#006644]/50 text-[var(--txt)]'
                        : 'bg-transparent border-transparent hover:bg-[var(--bg-input)] text-[var(--txt-2)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold truncate">{log.title}</span>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] text-[#006644]">
                        {st.completionPct}%
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--txt-3)] mt-1 flex items-center justify-between">
                      <span>{log.shootDate || 'Date TBD'}</span>
                      <span>
                        {st.shotCount}/{st.totalShots} shots · {st.circleTakes} ★
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main Workspace */}
          {activeLog && (
            <div className="flex-1 min-w-0 w-full space-y-4">
              {/* Top Action & Day Picker Bar */}
              <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-3 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-nowrap sm:flex-wrap">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {/* Mobile Day Dropdown */}
                    <div className="lg:hidden flex-1 min-w-0">
                      <label htmlFor="mobile-onset-day-select" className="sr-only">
                        Select Shoot Day Log
                      </label>
                      <select
                        id="mobile-onset-day-select"
                        value={activeLog.id}
                        onChange={(e) => setSelectedLogId(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] truncate"
                      >
                        {dayLogs.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title} ({l.shootDate || 'Date TBD'})
                          </option>
                        ))}
                      </select>
                    </div>
                    {/* Desktop Title */}
                    <div className="hidden lg:block min-w-0">
                      <h2 className="text-sm sm:text-base font-extrabold text-[var(--txt)] truncate">
                        {activeLog.title}
                      </h2>
                      <p className="text-xs text-[var(--txt-3)]">
                        Day {activeLog.dayNumber} · {activeLog.shootDate || 'Date TBD'} · 2-way
                        synced with Shot Lists
                      </p>
                    </div>
                  </div>

                  {/* Desktop Actions */}
                  <div className="hidden sm:flex items-center gap-2 shrink-0">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={handleSyncShotsFromProject}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#006644]" />
                        Pull Shots
                      </button>
                    )}
                    {canCreateAllowed && (
                      <button
                        type="button"
                        onClick={() => openLogTakeModal()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Log Take
                      </button>
                    )}
                    {canDeleteAllowed && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteLogId(activeLog.id)}
                        aria-label={`Delete ${activeLog.title}`}
                        className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--txt-3)] hover:text-[#BF2600] hover:bg-[#FFEBE6]/50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Mobile Compact Actions: Primary "+ Take" + Three-dot overflow */}
                  <div className="ml-auto flex sm:hidden items-center justify-end gap-1.5 shrink-0">
                    {canCreateAllowed && (
                      <button
                        type="button"
                        onClick={() => openLogTakeModal()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#006644] text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Take
                      </button>
                    )}
                    <MobileThreeDotMenu
                      title="On-Set Log Actions"
                      ariaLabel="On-Set Log Actions"
                      items={[
                        {
                          id: 'new-day',
                          label: 'New Shoot Day Log',
                          icon: <Plus className="w-4 h-4 text-[#006644]" />,
                          hidden: !canCreateAllowed,
                          onClick: openCreateDayModal,
                        },
                        {
                          id: 'pull-shots',
                          label: 'Pull Shots from Call Sheet / Shot List',
                          icon: <RefreshCw className="w-4 h-4 text-[#006644]" />,
                          hidden: !canEdit,
                          onClick: handleSyncShotsFromProject,
                        },
                        {
                          id: 'add-shot',
                          label: 'Add Custom Shot Setup',
                          icon: <Film className="w-4 h-4 text-[#006644]" />,
                          hidden: !canCreateAllowed,
                          onClick: () => {
                            setMobilePane('shots');
                            openAddShotModal();
                          },
                        },
                        {
                          id: 'delete-day',
                          label: 'Delete Day Log',
                          icon: <Trash2 className="w-4 h-4 text-[#BF2600]" />,
                          tone: 'danger',
                          hidden: !canDeleteAllowed,
                          separatorBefore: true,
                          onClick: () => setConfirmDeleteLogId(activeLog.id),
                        },
                      ]}
                    />
                  </div>
                </div>

                {/* Live Progress Bar & KPIs */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--txt)]">
                      Day Progress: {stats.shotCount} / {stats.totalShots} Shots Completed
                    </span>
                    <span className="font-mono font-extrabold text-[#006644]">
                      {stats.completionPct}%
                    </span>
                  </div>
                  <div
                    className="w-full h-2.5 rounded-full bg-[var(--bg-input)] overflow-hidden"
                    role="progressbar"
                    aria-valuenow={stats.completionPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Shoot day shot completion progress"
                  >
                    <div
                      className="h-full bg-[#006644] transition-all duration-300"
                      style={{ width: `${stats.completionPct}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                    <div className="px-2.5 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                      <div className="text-[10px] font-bold uppercase text-[var(--txt-3)]">
                        Shot
                      </div>
                      <div className="text-sm font-extrabold text-[#006644]">
                        {stats.shotCount}
                      </div>
                    </div>
                    <div className="px-2.5 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                      <div className="text-[10px] font-bold uppercase text-[var(--txt-3)]">
                        In Progress
                      </div>
                      <div className="text-sm font-extrabold text-[#0052CC]">
                        {stats.inProgressCount}
                      </div>
                    </div>
                    <div className="px-2.5 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                      <div className="text-[10px] font-bold uppercase text-[var(--txt-3)]">
                        Pickups
                      </div>
                      <div className="text-sm font-extrabold text-[#BF2600]">
                        {stats.pickupCount}
                      </div>
                    </div>
                    <div className="px-2.5 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                      <div className="text-[10px] font-bold uppercase text-[var(--txt-3)]">
                        Total Takes
                      </div>
                      <div className="text-sm font-extrabold text-[var(--txt)]">
                        {stats.totalTakes}
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1 px-2.5 py-2 rounded-xl bg-[#FFFAE6]/70 border border-[#FFE380]">
                      <div className="text-[10px] font-bold uppercase text-[#974F0C]">
                        ★ Circle Takes
                      </div>
                      <div className="text-sm font-extrabold text-[#974F0C]">
                        {stats.circleTakes}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Segmented Switcher (Shots vs Takes) */}
              <div
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] xl:hidden"
                role="tablist"
                aria-label="On-Set Log View Switcher"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobilePane === 'shots'}
                  onClick={() => setMobilePane('shots')}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    mobilePane === 'shots'
                      ? 'bg-[#006644] text-white'
                      : 'text-[var(--txt-2)] hover:bg-[var(--bg-input)]'
                  }`}
                >
                  Shot Tracker ({activeLog.shotItems.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobilePane === 'takes'}
                  onClick={() => setMobilePane('takes')}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    mobilePane === 'takes'
                      ? 'bg-[#006644] text-white'
                      : 'text-[var(--txt-2)] hover:bg-[var(--bg-input)]'
                  }`}
                >
                  Take &amp; Slate Log ({activeLog.takes.length})
                </button>
              </div>

              {/* Main 2-Column Split on Desktop / Segmented on Mobile */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                {/* LEFT COLUMN: Scene & Shot Tracker */}
                <section
                  aria-label="Scene and Shot Tracker"
                  className={`xl:col-span-7 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl overflow-hidden ${
                    mobilePane === 'shots' ? 'block' : 'hidden xl:block'
                  }`}
                >
                  <div className="px-3.5 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-[var(--txt)]">
                        Scene &amp; Shot Tracker
                      </h3>
                      <p className="text-[11px] text-[var(--txt-3)]">
                        Tap status to update progress &amp; sync back to Shot Lists
                      </p>
                    </div>
                    {canCreateAllowed && (
                      <button
                        type="button"
                        onClick={openAddShotModal}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--txt)] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#006644]" />
                        Add Shot
                      </button>
                    )}
                  </div>

                  {/* Filter Strip */}
                  <div className="px-3.5 py-2 border-b border-[var(--border)] flex items-center gap-1.5 flex-wrap bg-[var(--bg-input)]/40">
                    {(['ALL', ...ON_SET_SHOT_STATUSES] as const).map((statusOpt) => {
                      const active = shotStatusFilter === statusOpt;
                      return (
                        <button
                          key={statusOpt}
                          type="button"
                          onClick={() => setShotStatusFilter(statusOpt)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#006644] text-white border-[#006644]'
                              : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          {statusOpt === 'ALL' ? `All (${activeLog.shotItems.length})` : statusOpt}
                        </button>
                      );
                    })}
                  </div>

                  {/* Shot Cards */}
                  <div className="divide-y divide-[var(--border)]">
                    {filteredShots.length === 0 ? (
                      <div className="p-8 text-center text-xs text-[var(--txt-3)]">
                        No shots match this filter. Click &ldquo;Pull Shots&rdquo; or &ldquo;Add
                        Shot&rdquo; to populate today&apos;s setups.
                      </div>
                    ) : (
                      filteredShots.map((shot) => (
                        <div
                          key={shot.id}
                          className="p-3.5 space-y-2.5 hover:bg-[var(--bg-input)]/30 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#006644]/10 text-[#006644] text-[11px] font-extrabold font-mono">
                                  Sc {shot.sceneNumber} · {shot.shotNumber}
                                </span>
                                {shot.lens && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-input)] text-[var(--txt-2)] border border-[var(--border)]">
                                    {shot.lens}
                                  </span>
                                )}
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                    SHOT_STATUS_STYLE[shot.status]
                                  }`}
                                >
                                  {shot.status}
                                </span>
                              </div>
                              <div className="text-xs font-bold text-[var(--txt)] mt-1">
                                {shot.description}
                              </div>
                              {shot.heading && (
                                <div className="text-[11px] text-[var(--txt-3)] truncate">
                                  {shot.heading}
                                </div>
                              )}
                            </div>

                            {shot.continuityPhotoUrl && (
                              <img
                                src={shot.continuityPhotoUrl}
                                alt={`Continuity frame for Scene ${shot.sceneNumber} Shot ${shot.shotNumber}`}
                                className="w-14 h-14 rounded-lg object-cover border border-[var(--border)] shrink-0"
                              />
                            )}
                          </div>

                          {/* Tap-friendly Status Buttons */}
                          <div className="grid grid-cols-4 gap-1.5">
                            {ON_SET_SHOT_STATUSES.map((st) => {
                              const isCurrent = shot.status === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={!canEdit}
                                  onClick={() => handleUpdateShotStatus(shot, st)}
                                  aria-label={`Set Scene ${shot.sceneNumber} Shot ${shot.shotNumber} to ${st}`}
                                  className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
                                    isCurrent
                                      ? SHOT_STATUS_STYLE[st] + ' ring-1 ring-current'
                                      : 'bg-[var(--bg-input)] text-[var(--txt-3)] border-transparent hover:border-[var(--border)]'
                                  }`}
                                >
                                  {SHOT_STATUS_SHORT[st]}
                                </button>
                              );
                            })}
                          </div>

                          {/* Quick Row: Continuity Note + Photo Upload + Log Take */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <input
                              type="text"
                              value={shot.note || ''}
                              disabled={!canEdit}
                              onChange={(e) => handleUpdateShotNote(shot.id, e.target.value)}
                              placeholder="Continuity / wardrobe / blocking note..."
                              aria-label={`Note for Scene ${shot.sceneNumber} Shot ${shot.shotNumber}`}
                              className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                            />
                            {canEdit && onSaveContinuityPhoto && (
                              <label
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[11px] font-bold text-[var(--txt-2)] cursor-pointer shrink-0"
                                title="Snap or upload continuity photo to Media Library"
                              >
                                <Camera className="w-3.5 h-3.5 text-[#006644]" />
                                <span>
                                  {uploadingPhotoKey === shot.id ? 'Saving...' : 'Photo'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  capture="environment"
                                  className="hidden"
                                  onChange={(e) => handleUploadShotPhoto(shot, e)}
                                />
                              </label>
                            )}
                            {canCreateAllowed && (
                              <button
                                type="button"
                                onClick={() => openLogTakeModal(shot)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E3FCEF] hover:bg-[#ABF5D1]/70 text-[#006644] text-[11px] font-bold cursor-pointer shrink-0"
                              >
                                <Clapperboard className="w-3.5 h-3.5" />
                                Log Take
                              </button>
                            )}
                            {canDeleteAllowed && (
                              <button
                                type="button"
                                onClick={() => handleDeleteShot(shot.id)}
                                aria-label={`Remove Scene ${shot.sceneNumber} Shot ${shot.shotNumber}`}
                                className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[#BF2600] hover:bg-[#FFEBE6]/50 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {/* RIGHT COLUMN: Script Supervisor Take & Slate Logger */}
                <section
                  aria-label="Take and Slate Logger"
                  className={`xl:col-span-5 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl overflow-hidden ${
                    mobilePane === 'takes' ? 'block' : 'hidden xl:block'
                  }`}
                >
                  <div className="px-3.5 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-[var(--txt)]">
                        Take &amp; Slate Log
                      </h3>
                      <p className="text-[11px] text-[var(--txt-3)]">
                        Camera/Sound rolls &amp; ★ Circle Takes for Editorial
                      </p>
                    </div>
                    {canCreateAllowed && (
                      <button
                        type="button"
                        onClick={() => openLogTakeModal()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Log Take
                      </button>
                    )}
                  </div>

                  {/* Take Filters */}
                  <div className="px-3.5 py-2 border-b border-[var(--border)] bg-[var(--bg-input)]/40 flex items-center gap-2 flex-wrap">
                    <select
                      aria-label="Filter takes by scene"
                      value={takeSceneFilter}
                      onChange={(e) => setTakeSceneFilter(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                    >
                      <option value="ALL">All Scenes</option>
                      {availableTakeScenes.map((sc) => (
                        <option key={sc} value={sc}>
                          Scene {sc}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setCircleTakesOnly((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        circleTakesOnly
                          ? 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]'
                          : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)]'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          circleTakesOnly ? 'fill-[#FFAB00] text-[#FFAB00]' : ''
                        }`}
                      />
                      Circle Takes ({stats.circleTakes})
                    </button>
                  </div>

                  {/* Take List */}
                  <div className="divide-y divide-[var(--border)] max-h-[65vh] overflow-y-auto">
                    {filteredTakes.length === 0 ? (
                      <div className="p-8 text-center text-xs text-[var(--txt-3)]">
                        No takes logged yet. Tap &ldquo;Log Take&rdquo; to record Slate, Lens,
                        Camera/Sound Rolls, and ★ Circle Takes.
                      </div>
                    ) : (
                      filteredTakes.map((take) => (
                        <div key={take.id} className="p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="px-2 py-0.5 rounded bg-[#172B4D] text-white text-[11px] font-mono font-extrabold">
                                  Slate {take.slate} · T{take.takeNumber}
                                </span>
                                <span className="text-[11px] font-bold text-[var(--txt-2)]">
                                  Sc {take.sceneNumber} / {take.shotNumber}
                                </span>
                                {take.durationLabel && (
                                  <span className="text-[10px] font-mono text-[var(--txt-3)]">
                                    {take.durationLabel}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--txt-3)] mt-1 flex items-center gap-2 flex-wrap font-mono">
                                <span>Lens: {take.lens || '—'}</span>
                                <span>·</span>
                                <span>Cam: {take.cameraRoll || '—'}</span>
                                <span>·</span>
                                <span>Snd: {take.soundRoll || '—'}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={!canEdit}
                                onClick={() => handleToggleCircleTake(take.id)}
                                aria-label={
                                  take.circleTake
                                    ? `Unmark Slate ${take.slate} Take ${take.takeNumber} as Circle Take`
                                    : `Mark Slate ${take.slate} Take ${take.takeNumber} as Circle Take`
                                }
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer disabled:opacity-60 ${
                                  take.circleTake
                                    ? 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]'
                                    : 'bg-[var(--bg-input)] text-[var(--txt-3)] border-[var(--border)]'
                                }`}
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    take.circleTake ? 'fill-[#FFAB00] text-[#FFAB00]' : ''
                                  }`}
                                />
                                {take.circleTake ? 'Circle' : 'Mark'}
                              </button>
                              {canDeleteAllowed && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTake(take.id)}
                                  aria-label={`Delete Slate ${take.slate} Take ${take.takeNumber}`}
                                  className="p-1.5 rounded-lg text-[var(--txt-3)] hover:text-[#BF2600] hover:bg-[#FFEBE6]/50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {take.continuityNote && (
                            <p className="text-xs text-[var(--txt-2)] bg-[var(--bg-input)]/70 rounded-lg px-2.5 py-1.5">
                              {take.continuityNote}
                            </p>
                          )}

                          {take.photoUrl && (
                            <div className="flex items-center gap-2">
                              <img
                                src={take.photoUrl}
                                alt={`Continuity photo for Slate ${take.slate} Take ${take.takeNumber}`}
                                className="w-16 h-12 rounded-lg object-cover border border-[var(--border)]"
                              />
                              <span className="text-[11px] text-[#006644] font-semibold inline-flex items-center gap-1">
                                <ImageIcon className="w-3.5 h-3.5" />
                                Saved to Media Library
                              </span>
                            </div>
                          )}

                          <div className="text-[10px] text-[var(--txt-3)] flex items-center justify-between">
                            <span>Logged {take.loggedAt}</span>
                            {take.loggedBy && <span>{take.loggedBy}</span>}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Create New Shoot Day Log */}
      {createDayModalOpen && (
        <ModalPortal>
        <div
          data-testid="create-onset-day-modal"
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create On-Set Day Log"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateDayModalOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateDayLog}
            className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-[#006644]" />
                <h3 className="text-sm font-extrabold text-[var(--txt)]">
                  Create On-Set Day Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateDayModalOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-[var(--txt-3)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              {createDayError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-bold text-[#BF2600]"
                >
                  {createDayError}
                </div>
              )}

              <div>
                <label
                  htmlFor="onset-day-title"
                  className="block text-xs font-bold text-[var(--txt-2)] mb-1"
                >
                  Day Log Title <span className="text-[#BF2600]">*</span>
                </label>
                <input
                  id="onset-day-title"
                  type="text"
                  autoFocus
                  value={newDayTitle}
                  onChange={(e) => {
                    setNewDayTitle(e.target.value);
                    if (createDayError) setCreateDayError('');
                  }}
                  placeholder={`e.g. Day ${String(newDayNumber).padStart(2, '0')} On-Set Log`}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="onset-day-num"
                    className="block text-xs font-bold text-[var(--txt-2)] mb-1"
                  >
                    Shoot Day #
                  </label>
                  <input
                    id="onset-day-num"
                    type="number"
                    min={1}
                    value={newDayNumber}
                    onChange={(e) => setNewDayNumber(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="onset-day-date"
                    className="block text-xs font-bold text-[var(--txt-2)] mb-1"
                  >
                    Shoot Date
                  </label>
                  <input
                    id="onset-day-date"
                    type="date"
                    value={newDayDate}
                    onChange={(e) => setNewDayDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
              </div>

              {callSheets.length > 0 && (
                <div>
                  <label
                    htmlFor="onset-link-callsheet"
                    className="block text-xs font-bold text-[var(--txt-2)] mb-1"
                  >
                    Link to Call Sheet (Optional)
                  </label>
                  <select
                    id="onset-link-callsheet"
                    value={newDayCallSheetId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setNewDayCallSheetId(id);
                      const cs = callSheets.find((c) => c.id === id);
                      if (cs) {
                        setNewDayNumber(cs.dayNumber);
                        if (cs.shootDate) setNewDayDate(cs.shootDate);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                  >
                    <option value="">None (blank day log)</option>
                    {callSheets.map((cs) => (
                      <option key={cs.id} value={cs.id}>
                        Day {cs.dayNumber} — {cs.title} ({cs.shootDate || 'Date TBD'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-[var(--txt-2)] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={newDayPullShots}
                  onChange={(e) => setNewDayPullShots(e.target.checked)}
                  className="rounded border-[var(--border)] accent-[#006644]"
                />
                <span>Also import existing shots from Shot Lists / linked Call Sheet</span>
              </label>
            </div>
            <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateDayModalOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Day Log
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Modal: Add Shot Setup */}
      {addShotOpen && canEdit && (
        <ModalPortal>
        <div
          data-testid="create-onset-shot-modal"
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Shot Setup"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddShotOpen(false);
          }}
        >
          <form
            onSubmit={handleAddCustomShot}
            className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-[#006644]" />
                <h3 className="text-sm font-extrabold text-[var(--txt)]">
                  Add Shot Setup
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddShotOpen(false)}
                aria-label="Close add shot modal"
                className="p-1 rounded-lg text-[var(--txt-3)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              {addShotError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-bold text-[#BF2600]"
                >
                  {addShotError}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="add-shot-scene"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Scene # <span className="text-[#BF2600]">*</span>
                  </label>
                  <input
                    id="add-shot-scene"
                    type="text"
                    autoFocus
                    value={shotDraft.sceneNumber}
                    onChange={(e) => {
                      setShotDraft((p) => ({ ...p, sceneNumber: e.target.value }));
                      if (addShotError) setAddShotError('');
                    }}
                    placeholder="e.g. 14"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="add-shot-num"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Shot # <span className="text-[#BF2600]">*</span>
                  </label>
                  <input
                    id="add-shot-num"
                    type="text"
                    value={shotDraft.shotNumber}
                    onChange={(e) => {
                      setShotDraft((p) => ({ ...p, shotNumber: e.target.value }));
                      if (addShotError) setAddShotError('');
                    }}
                    placeholder="e.g. 14A"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="add-shot-lens"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Lens
                  </label>
                  <input
                    id="add-shot-lens"
                    type="text"
                    value={shotDraft.lens}
                    onChange={(e) => setShotDraft((p) => ({ ...p, lens: e.target.value }))}
                    placeholder="e.g. 35mm"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="add-shot-desc"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Shot Description <span className="text-[#BF2600]">*</span>
                </label>
                <input
                  id="add-shot-desc"
                  type="text"
                  value={shotDraft.description}
                  onChange={(e) => {
                    setShotDraft((p) => ({ ...p, description: e.target.value }));
                    if (addShotError) setAddShotError('');
                  }}
                  placeholder="e.g. Wide dolly tracking in on pier"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                />
              </div>

              <div>
                <label
                  htmlFor="add-shot-heading"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Scene Heading
                </label>
                <input
                  id="add-shot-heading"
                  type="text"
                  value={shotDraft.heading}
                  onChange={(e) => setShotDraft((p) => ({ ...p, heading: e.target.value }))}
                  placeholder="e.g. EXT. HARBOR PIER - NIGHT"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                />
              </div>

              <div>
                <label
                  htmlFor="add-shot-note"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Continuity / Blocking Note
                </label>
                <input
                  id="add-shot-note"
                  type="text"
                  value={shotDraft.note}
                  onChange={(e) => setShotDraft((p) => ({ ...p, note: e.target.value }))}
                  placeholder="Optional prop, lighting, or blocking note"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                />
              </div>
            </div>
            <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddShotOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Shot
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Modal: Log New Take */}
      {logTakeModalOpen && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Log Take and Slate"
        >
          <div className="fs-sheet-mobile w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-[#006644]" />
                <h3 className="text-sm font-extrabold text-[var(--txt)]">Log Take &amp; Slate</h3>
              </div>
              <button
                type="button"
                onClick={() => setLogTakeModalOpen(false)}
                aria-label="Close take logger"
                className="p-1 rounded-lg text-[var(--txt-3)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label
                    htmlFor="take-slate"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Slate
                  </label>
                  <input
                    id="take-slate"
                    type="text"
                    value={takeDraft.slate}
                    onChange={(e) => setTakeDraft((p) => ({ ...p, slate: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="take-scene"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Scene #
                  </label>
                  <input
                    id="take-scene"
                    type="text"
                    value={takeDraft.sceneNumber}
                    onChange={(e) =>
                      setTakeDraft((p) => ({ ...p, sceneNumber: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="take-shot"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Shot #
                  </label>
                  <input
                    id="take-shot"
                    type="text"
                    value={takeDraft.shotNumber}
                    onChange={(e) => setTakeDraft((p) => ({ ...p, shotNumber: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="take-num"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Take #
                  </label>
                  <input
                    id="take-num"
                    type="number"
                    min={1}
                    value={takeDraft.takeNumber}
                    onChange={(e) =>
                      setTakeDraft((p) => ({
                        ...p,
                        takeNumber: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label
                    htmlFor="take-lens"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Lens
                  </label>
                  <input
                    id="take-lens"
                    type="text"
                    value={takeDraft.lens}
                    onChange={(e) => setTakeDraft((p) => ({ ...p, lens: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    placeholder="50mm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="take-cam-roll"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Camera Roll
                  </label>
                  <input
                    id="take-cam-roll"
                    type="text"
                    value={takeDraft.cameraRoll}
                    onChange={(e) =>
                      setTakeDraft((p) => ({ ...p, cameraRoll: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                    placeholder="A001"
                  />
                </div>
                <div>
                  <label
                    htmlFor="take-sound-roll"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Sound Roll
                  </label>
                  <input
                    id="take-sound-roll"
                    type="text"
                    value={takeDraft.soundRoll}
                    onChange={(e) => setTakeDraft((p) => ({ ...p, soundRoll: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                    placeholder="S001"
                  />
                </div>
                <div>
                  <label
                    htmlFor="take-duration"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Duration
                  </label>
                  <input
                    id="take-duration"
                    type="text"
                    value={takeDraft.durationLabel}
                    onChange={(e) =>
                      setTakeDraft((p) => ({ ...p, durationLabel: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                    placeholder="00:45"
                  />
                </div>
              </div>

              {/* Circle Take Toggle + Continuity Photo */}
              <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => setTakeDraft((p) => ({ ...p, circleTake: !p.circleTake }))}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    takeDraft.circleTake
                      ? 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]'
                      : 'bg-[var(--bg-input)] text-[var(--txt-2)] border-[var(--border)]'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${
                      takeDraft.circleTake ? 'fill-[#FFAB00] text-[#FFAB00]' : ''
                    }`}
                  />
                  {takeDraft.circleTake ? '★ Marked as Circle Take (Print)' : 'Mark as Circle Take'}
                </button>

                {onSaveContinuityPhoto && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--txt)] cursor-pointer">
                    <Camera className="w-4 h-4 text-[#006644]" />
                    <span>
                      {uploadingPhotoKey === 'take-draft'
                        ? 'Uploading...'
                        : takeDraft.photoUrl
                        ? 'Photo Attached ✓'
                        : 'Snap Continuity Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={handleUploadTakeDraftPhoto}
                    />
                  </label>
                )}
              </div>

              {takeDraft.photoUrl && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border)]">
                  <img
                    src={takeDraft.photoUrl}
                    alt="Attached continuity frame"
                    className="w-16 h-12 rounded-lg object-cover"
                  />
                  <div className="text-xs text-[#006644] font-semibold">
                    Continuity frame saved to Project Media Library
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="take-note"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Script Supervisor / Continuity Notes
                </label>
                <textarea
                  id="take-note"
                  rows={3}
                  value={takeDraft.continuityNote}
                  onChange={(e) =>
                    setTakeDraft((p) => ({ ...p, continuityNote: e.target.value }))
                  }
                  placeholder="Performance note, eye-line match, prop position, audio buzz..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                />
              </div>
            </div>

            <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLogTakeModalOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNewTake}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Save Take
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Modal: Confirm Delete Day Log */}
      {confirmDeleteLogId && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete day log"
        >
          <div className="fs-sheet-mobile w-full max-w-sm bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 shadow-2xl space-y-3">
            <MobileSheetHandle />
            <div className="flex items-center gap-2 text-[#BF2600]">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-extrabold">Delete On-Set Day Log?</h3>
            </div>
            <p className="text-xs text-[var(--txt-2)]">
              This removes the day&apos;s tracked shots and take logs from this shoot log. Continuity
              photos already saved in Media Library remain safe.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteLogId(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteDayLog(confirmDeleteLogId);
                  setConfirmDeleteLogId(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#BF2600] text-white text-xs font-bold cursor-pointer"
              >
                Delete Log
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
