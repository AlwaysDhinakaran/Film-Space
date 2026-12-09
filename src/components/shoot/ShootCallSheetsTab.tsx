import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  CloudSun,
  Eye,
  FileText,
  Film,
  HeartPulse,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Printer,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Project } from '../../utils/studioLogic';
import type { ProjectBreakdownDocument } from '../../utils/breakdownLogic';
import type { PlanContactItem } from '../../utils/planLogic';
import {
  CALL_SHEET_STATUSES,
  DEFAULT_DEPARTMENT_NOTES,
  PERSON_CALL_STATUSES,
  buildCallSheetChatSummary,
  buildCallSheetFromStripboardDay,
  buildCallSheetPrintHtml,
  buildGoogleMapsDirectionsUrl,
  formatEighthsLabel,
  type CallSheetPersonCall,
  type CallSheetSceneRow,
  type CallSheetStatus,
  type PersonCallStatus,
  type ShootCallSheet,
  type ShootLocationItem,
  type ShootUnitName,
} from '../../utils/shootLogic';
import { printHtmlViaHiddenIframe } from '../BreakdownSubViews';
import { MobileThreeDotMenu } from '../plan/MobileThreeDotMenu';
import { MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface ShootCallSheetsTabProps {
  project: Project;
  callSheets: ShootCallSheet[];
  breakdowns: ProjectBreakdownDocument[];
  contacts: PlanContactItem[];
  locations: ShootLocationItem[];
  canCreate?: boolean;
  canEdit: boolean;
  canDelete?: boolean;
  canExport: boolean;
  actorLabel: string;
  onSaveCallSheet: (sheet: ShootCallSheet) => void;
  onDeleteCallSheet: (sheetId: string) => void;
  onSyncCallSheetToCalendar?: (sheet: ShootCallSheet) => void;
  onShareToTeamChat?: (title: string, summaryText: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const STATUS_BADGE: Record<CallSheetStatus, string> = {
  Draft: 'bg-[#F4F5F7] text-[#42526E] border-[#DFE1E6]',
  Ready: 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]',
  Distributed: 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]',
  Wrapped: 'bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]',
};

const PERSON_STATUS_STYLE: Record<PersonCallStatus, string> = {
  Pending: 'bg-[#F4F5F7] text-[#5E6C84] border-[#DFE1E6]',
  Notified: 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]',
  Confirmed: 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]',
  'On Set': 'bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]',
};

export const ShootCallSheetsTab: React.FC<ShootCallSheetsTabProps> = ({
  project,
  callSheets,
  breakdowns,
  contacts,
  locations,
  canCreate,
  canEdit,
  canDelete,
  canExport,
  actorLabel,
  onSaveCallSheet,
  onDeleteCallSheet,
  onSyncCallSheetToCalendar,
  onShareToTeamChat,
  showToast,
}) => {
  const canCreateAllowed = canCreate ?? canEdit;
  const canDeleteAllowed = canDelete ?? canEdit;
  const [selectedId, setSelectedId] = useState<string>(callSheets[0]?.id || '');
  const [showPrintPreview, setShowPrintPreview] = useState<boolean>(false);
  const [stripboardModalOpen, setStripboardModalOpen] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [activeEditorSection, setActiveEditorSection] = useState<
    'overview' | 'scenes' | 'cast-crew' | 'departments'
  >('overview');

  // Create Call Sheet popup modal state (never auto-inserts dummy records)
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string>('');
  const [createDraft, setCreateDraft] = useState<{
    title: string;
    dayNumber: number;
    shootDate: string;
    unit: ShootUnitName;
    status: CallSheetStatus;
    generalCrewCall: string;
    shootCall: string;
    estWrap: string;
    primaryLocationName: string;
    primaryLocationAddress: string;
    basecampParking: string;
    nearestHospital: string;
    weatherSummary: string;
  }>({
    title: '',
    dayNumber: 1,
    shootDate: new Date().toISOString().slice(0, 10),
    unit: 'Main Unit',
    status: 'Draft',
    generalCrewCall: '',
    shootCall: '',
    estWrap: '',
    primaryLocationName: '',
    primaryLocationAddress: '',
    basecampParking: '',
    nearestHospital: '',
    weatherSummary: '',
  });

  // Add person quick form
  const [newPersonTarget, setNewPersonTarget] = useState<'cast' | 'crew' | null>(null);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonRole, setNewPersonRole] = useState('');
  const [newPersonDept, setNewPersonDept] = useState('Direction');
  const [newPersonPhone, setNewPersonPhone] = useState('');
  const [newPersonCallTime, setNewPersonCallTime] = useState('06:30 AM');

  // Add scene quick form
  const [addSceneOpen, setAddSceneOpen] = useState(false);
  const [newSceneNum, setNewSceneNum] = useState('');
  const [newSceneHeading, setNewSceneHeading] = useState('');
  const [newSceneLocation, setNewSceneLocation] = useState('');
  const [newSceneCast, setNewSceneCast] = useState('');

  const activeSheet = useMemo(() => {
    if (!callSheets.length) return null;
    return callSheets.find((c) => c.id === selectedId) || callSheets[0];
  }, [callSheets, selectedId]);

  const primaryBreakdown = breakdowns[0] || null;
  const availableStripboardDays = useMemo(() => {
    if (!primaryBreakdown) return [];
    return primaryBreakdown.shootDays || [];
  }, [primaryBreakdown]);

  const updateActiveSheet = (patch: Partial<ShootCallSheet>) => {
    if (!activeSheet || !canEdit) return;
    onSaveCallSheet({
      ...activeSheet,
      ...patch,
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    });
  };

  const handleCreateBlankCallSheet = () => {
    const nextDay =
      callSheets.reduce((max, s) => Math.max(max, s.dayNumber), 0) + 1;
    setCreateError('');
    setCreateDraft({
      title: '',
      dayNumber: nextDay,
      shootDate: new Date().toISOString().slice(0, 10),
      unit: 'Main Unit',
      status: 'Draft',
      generalCrewCall: '',
      shootCall: '',
      estWrap: '',
      primaryLocationName: '',
      primaryLocationAddress: '',
      basecampParking: '',
      nearestHospital: '',
      weatherSummary: '',
    });
    setCreateModalOpen(true);
  };

  const handleSubmitCreateCallSheet = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanTitle = createDraft.title.trim();
    if (!cleanTitle) {
      setCreateError('Please enter a Call Sheet title before creating.');
      return;
    }
    const sheet: ShootCallSheet = {
      id: `shoot-cs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: project.id,
      dayNumber: Math.max(1, Number(createDraft.dayNumber) || 1),
      title: cleanTitle,
      shootDate: createDraft.shootDate.trim(),
      status: createDraft.status,
      unit: createDraft.unit,
      generalCrewCall: createDraft.generalCrewCall.trim(),
      shootCall: createDraft.shootCall.trim(),
      breakfastTime: '',
      lunchTime: '',
      estWrap: createDraft.estWrap.trim(),
      sunrise: '',
      sunset: '',
      weatherSummary: createDraft.weatherSummary.trim(),
      primaryLocationName: createDraft.primaryLocationName.trim(),
      primaryLocationAddress: createDraft.primaryLocationAddress.trim(),
      basecampParking: createDraft.basecampParking.trim(),
      nearestHospital: createDraft.nearestHospital.trim(),
      safetyNotes: '',
      advanceScheduleNote: '',
      scenes: [],
      castCalls: [],
      crewCalls: [],
      departmentNotes: { ...DEFAULT_DEPARTMENT_NOTES },
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    };
    onSaveCallSheet(sheet);
    setSelectedId(sheet.id);
    setCreateModalOpen(false);
    setCreateError('');
    showToast(`Created "${sheet.title}"`, 'success');
  };

  const handleGenerateFromStripboard = (dayId: string) => {
    if (!primaryBreakdown) return;
    const shootDay = primaryBreakdown.shootDays.find((d) => d.id === dayId);
    if (!shootDay) return;
    const generated = buildCallSheetFromStripboardDay({
      project,
      breakdownDoc: primaryBreakdown,
      shootDay,
      contacts,
      locations,
      actorLabel,
    });
    onSaveCallSheet(generated);
    setSelectedId(generated.id);
    setStripboardModalOpen(false);
    showToast(
      `Generated ${generated.title} with ${generated.scenes.length} scene(s) & ${generated.castCalls.length + generated.crewCalls.length} contact(s).`,
      'success'
    );
  };

  const handleSyncContactsToSheet = () => {
    if (!activeSheet || !canEdit) return;
    const existingIds = new Set([
      ...activeSheet.castCalls.map((c) => c.contactId).filter(Boolean),
      ...activeSheet.crewCalls.map((c) => c.contactId).filter(Boolean),
    ]);
    const existingNames = new Set([
      ...activeSheet.castCalls.map((c) => c.name.trim().toLowerCase()),
      ...activeSheet.crewCalls.map((c) => c.name.trim().toLowerCase()),
    ]);

    const addedCast: CallSheetPersonCall[] = [];
    const addedCrew: CallSheetPersonCall[] = [];

    for (const c of contacts) {
      if (existingIds.has(c.id) || existingNames.has(c.name.trim().toLowerCase())) {
        continue;
      }
      if (c.department === 'Cast') {
        addedCast.push({
          id: `call-cast-${c.id}-${Date.now()}`,
          contactId: c.id,
          name: c.characterName ? `${c.name} (${c.characterName})` : c.name,
          role: c.role || 'Cast',
          department: c.department,
          phone: c.phone,
          email: c.email,
          pickupTime: '06:00 AM',
          hmuTime: '06:45 AM',
          onSetTime: activeSheet.shootCall || '07:30 AM',
          status: 'Pending',
        });
      } else {
        addedCrew.push({
          id: `call-crew-${c.id}-${Date.now()}`,
          contactId: c.id,
          name: c.name,
          role: c.role || c.department,
          department: c.department,
          phone: c.phone,
          email: c.email,
          onSetTime: activeSheet.generalCrewCall || '06:30 AM',
          status: 'Pending',
        });
      }
    }

    if (addedCast.length === 0 && addedCrew.length === 0) {
      showToast('All Project Contacts are already on this Call Sheet.', 'warn');
      return;
    }

    updateActiveSheet({
      castCalls: [...activeSheet.castCalls, ...addedCast],
      crewCalls: [...activeSheet.crewCalls, ...addedCrew],
    });
    showToast(
      `Synced ${addedCast.length} cast & ${addedCrew.length} crew from Project Contacts.`,
      'success'
    );
  };

  const cyclePersonStatus = (
    group: 'cast' | 'crew',
    personId: string
  ) => {
    if (!activeSheet || !canEdit) return;
    const key = group === 'cast' ? 'castCalls' : 'crewCalls';
    const nextList = activeSheet[key].map((p) => {
      if (p.id !== personId) return p;
      const idx = PERSON_CALL_STATUSES.indexOf(p.status);
      const nextStatus = PERSON_CALL_STATUSES[(idx + 1) % PERSON_CALL_STATUSES.length];
      return { ...p, status: nextStatus };
    });
    updateActiveSheet({ [key]: nextList } as Partial<ShootCallSheet>);
  };

  const handleAddPerson = () => {
    if (!activeSheet || !newPersonTarget || !newPersonName.trim()) return;
    const entry: CallSheetPersonCall = {
      id: `call-${newPersonTarget}-${Date.now()}`,
      name: newPersonName.trim(),
      role: newPersonRole.trim() || (newPersonTarget === 'cast' ? 'Cast' : 'Crew'),
      department: newPersonTarget === 'cast' ? 'Cast' : newPersonDept.trim() || 'Production',
      phone: newPersonPhone.trim() || undefined,
      pickupTime: newPersonTarget === 'cast' ? '06:00 AM' : undefined,
      hmuTime: newPersonTarget === 'cast' ? '06:45 AM' : undefined,
      onSetTime: newPersonCallTime.trim() || activeSheet.generalCrewCall,
      status: 'Pending',
    };
    if (newPersonTarget === 'cast') {
      updateActiveSheet({ castCalls: [...activeSheet.castCalls, entry] });
    } else {
      updateActiveSheet({ crewCalls: [...activeSheet.crewCalls, entry] });
    }
    setNewPersonName('');
    setNewPersonRole('');
    setNewPersonPhone('');
    setNewPersonTarget(null);
    showToast(`Added ${entry.name} to call times.`, 'success');
  };

  const handleAddSceneRow = () => {
    if (!activeSheet || !newSceneNum.trim()) return;
    const row: CallSheetSceneRow = {
      id: `cs-sc-${Date.now()}`,
      sceneNumber: newSceneNum.trim(),
      heading: newSceneHeading.trim() || `INT. ${newSceneLocation.trim() || 'SET'} - DAY`,
      intExt: newSceneHeading.trim().toUpperCase().startsWith('EXT') ? 'EXT' : 'INT',
      timeOfDay: /NIGHT/i.test(newSceneHeading) ? 'NIGHT' : 'DAY',
      location: newSceneLocation.trim() || activeSheet.primaryLocationName || 'Stage A',
      pageEighths: 8,
      castNames: newSceneCast
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      estMinutes: 45,
    };
    updateActiveSheet({ scenes: [...activeSheet.scenes, row] });
    setNewSceneNum('');
    setNewSceneHeading('');
    setNewSceneLocation('');
    setNewSceneCast('');
    setAddSceneOpen(false);
    showToast(`Added Scene ${row.sceneNumber} to Call Sheet.`, 'success');
  };

  const handlePrintPdf = () => {
    if (!activeSheet) return;
    printHtmlViaHiddenIframe(buildCallSheetPrintHtml(project, activeSheet));
    showToast(`Prepared Print / PDF for ${activeSheet.title}.`, 'success');
  };

  const handleShareChat = () => {
    if (!activeSheet || !onShareToTeamChat) return;
    onShareToTeamChat(
      activeSheet.title,
      buildCallSheetChatSummary(project, activeSheet)
    );
  };

  const keyCrewForPocketCard = useMemo(() => {
    if (!activeSheet) return [];
    const withPhones = [...activeSheet.crewCalls, ...activeSheet.castCalls].filter(
      (p) => p.phone && p.phone.trim()
    );
    return withPhones.slice(0, 3);
  }, [activeSheet]);

  const totalCheckedIn = useMemo(() => {
    if (!activeSheet) return { onSet: 0, total: 0 };
    const all = [...activeSheet.castCalls, ...activeSheet.crewCalls];
    return {
      onSet: all.filter((p) => p.status === 'On Set' || p.status === 'Confirmed').length,
      total: all.length,
    };
  }, [activeSheet]);

  return (
    <div
      data-testid="shoot-call-sheets-tab"
      className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[var(--bg-page)]"
    >
      {/* Top Action Bar (Desktop full controls · Mobile single-row CTA + ⋮) */}
      <div className="px-3 sm:px-5 py-2.5 bg-[var(--bg-card)] border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {/* Mobile Day Picker Select */}
          <div className="lg:hidden min-w-0 max-w-[195px]">
            {callSheets.length > 0 ? (
              <div className="relative">
                <select
                  aria-label="Select Call Sheet"
                  value={activeSheet?.id || ''}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full appearance-none pl-2.5 pr-7 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)] truncate"
                >
                  {callSheets.map((cs) => (
                    <option key={cs.id} value={cs.id}>
                      Day {cs.dayNumber}: {cs.shootDate || cs.title}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--txt-3)] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
              </div>
            ) : (
              <span className="text-xs font-bold text-[var(--txt-2)]">Call Sheets</span>
            )}
          </div>

          {/* Desktop Heading & Summary */}
          <div className="hidden lg:flex items-center gap-2 min-w-0">
            <span className="text-xs font-extrabold text-[var(--txt)]">
              Call Sheets ({callSheets.length})
            </span>
            {activeSheet && (
              <span
                className={`text-[10.5px] font-bold px-2 py-0.5 rounded border ${STATUS_BADGE[activeSheet.status]}`}
              >
                {activeSheet.status}
              </span>
            )}
            {totalCheckedIn.total > 0 && (
              <span className="text-[11px] font-semibold text-[#006644] bg-[#E3FCEF] border border-[#ABF5D1] px-2 py-0.5 rounded">
                Roll-Call: {totalCheckedIn.onSet}/{totalCheckedIn.total} Confirmed/On Set
              </span>
            )}
          </div>
        </div>

        {/* Mobile Single Primary CTA + Three-Dot Overflow Menu */}
        <div className="ml-auto flex lg:hidden items-center justify-end gap-1.5 shrink-0">
          {canCreateAllowed && (
            <button
              type="button"
              data-testid="mobile-new-call-sheet-btn"
              onClick={handleCreateBlankCallSheet}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#006644] hover:bg-[#005238] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Call Sheet</span>
            </button>
          )}
          <MobileThreeDotMenu
            size="sm"
            title="Call Sheet Actions"
            subtitle={activeSheet ? activeSheet.title : 'No call sheet selected'}
            ariaLabel="Call Sheet Actions Menu"
            items={[
              {
                id: 'gen-stripboard',
                label: 'Generate from Stripboard Day',
                icon: <Sparkles className="w-4 h-4 text-[#006644]" />,
                hidden: !canCreateAllowed || availableStripboardDays.length === 0,
                onClick: () => setStripboardModalOpen(true),
              },
              {
                id: 'sync-contacts',
                label: 'Pull Cast & Crew from Contacts',
                icon: <Users className="w-4 h-4 text-[#0052CC]" />,
                hidden: !canEdit || !activeSheet,
                onClick: handleSyncContactsToSheet,
              },
              {
                id: 'print-pdf',
                label: 'Print / Export Call Sheet PDF',
                icon: <Printer className="w-4 h-4 text-[#006644]" />,
                hidden: !canExport || !activeSheet,
                onClick: handlePrintPdf,
              },
              {
                id: 'share-chat',
                label: 'Share Call Sheet to Team Chats',
                icon: <MessageSquare className="w-4 h-4 text-[#0052CC]" />,
                hidden: !activeSheet || !onShareToTeamChat,
                onClick: handleShareChat,
              },
              {
                id: 'sync-cal',
                label: 'Sync Shoot Day to Calendar',
                icon: <Calendar className="w-4 h-4 text-[#006644]" />,
                hidden: !canEdit || !activeSheet || !onSyncCallSheetToCalendar,
                onClick: () => activeSheet && onSyncCallSheetToCalendar?.(activeSheet),
              },
              {
                id: 'preview-toggle',
                label: showPrintPreview ? 'Exit Print Preview' : 'Live Print Preview',
                icon: <Eye className="w-4 h-4 text-[var(--txt-2)]" />,
                hidden: !activeSheet,
                onClick: () => setShowPrintPreview((v) => !v),
              },
            ]}
          />
        </div>

        {/* Desktop Full Action Bar */}
        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          {canCreateAllowed && availableStripboardDays.length > 0 && (
            <button
              type="button"
              data-testid="generate-stripboard-callsheet-btn"
              onClick={() => setStripboardModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#E3FCEF] border border-[#ABF5D1] hover:bg-[#D3F9E8] text-[#006644] text-xs font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>From Stripboard</span>
            </button>
          )}
          {canEdit && activeSheet && (
            <button
              type="button"
              onClick={handleSyncContactsToSheet}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#006644] text-[var(--txt-2)] text-xs font-semibold cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#006644]" />
              <span>Sync Contacts</span>
            </button>
          )}
          {activeSheet && (
            <button
              type="button"
              data-testid="toggle-callsheet-preview-btn"
              onClick={() => setShowPrintPreview((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                showPrintPreview
                  ? 'bg-[#006644] text-white border-[#006644]'
                  : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--txt-2)] hover:border-[#006644]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showPrintPreview ? 'Hide Preview' : 'Print Preview'}</span>
            </button>
          )}
          {canExport && activeSheet && (
            <button
              type="button"
              data-testid="export-callsheet-pdf-btn"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#006644] text-[var(--txt-2)] text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#006644]" />
              <span>Export PDF</span>
            </button>
          )}
          {activeSheet && onShareToTeamChat && (
            <button
              type="button"
              data-testid="share-callsheet-chat-btn"
              onClick={handleShareChat}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#0052CC] text-[var(--txt-2)] text-xs font-semibold cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#0052CC]" />
              <span>Share to Chat</span>
            </button>
          )}
          {canCreateAllowed && (
            <button
              type="button"
              data-testid="new-call-sheet-btn"
              onClick={handleCreateBlankCallSheet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#006644] hover:bg-[#005238] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Call Sheet</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Master-Detail Split Layout */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop Left Rail: Shoot Days / Call Sheets List */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[var(--bg-card)] border-r border-[var(--border)] overflow-y-auto p-3 gap-2">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--txt-3)] px-1">
            Shoot Days
          </div>
          {callSheets.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-[var(--border)] text-center text-xs text-[var(--txt-3)]">
              No Call Sheets yet. Generate one from Stripboard or create a new day.
            </div>
          ) : (
            callSheets.map((cs) => {
              const isSelected = activeSheet?.id === cs.id;
              return (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => setSelectedId(cs.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#E3FCEF]/60 border-[#006644]'
                      : 'bg-[var(--bg-input)]/40 border-[var(--border)] hover:border-[#006644]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-extrabold text-[#006644]">
                      DAY {String(cs.dayNumber).padStart(2, '0')}
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${STATUS_BADGE[cs.status]}`}
                    >
                      {cs.status}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[var(--txt)] truncate mt-1">
                    {cs.title}
                  </div>
                  <div className="text-[10.5px] text-[var(--txt-3)] mt-1 flex items-center justify-between">
                    <span>{cs.shootDate || 'Date TBD'}</span>
                    <span className="font-mono font-semibold text-[var(--txt-2)]">
                      {cs.generalCrewCall}
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--txt-3)] mt-0.5 truncate">
                    {cs.scenes.length} scenes · {cs.castCalls.length + cs.crewCalls.length} people
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Center Editor / Mobile Pocket View */}
        <div className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-5 space-y-4">
          {!activeSheet ? (
            <div className="max-w-lg mx-auto my-10 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E3FCEF] text-[#006644] flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-[var(--txt)]">
                No Call Sheets Created Yet
              </h3>
              <p className="text-xs text-[var(--txt-3)] leading-relaxed">
                Generate a Call Sheet directly from your Stripboard shoot days or start a fresh daily sheet with crew call times, weather, hospital info, and department notes.
              </p>
              {canCreateAllowed && (
                <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
                  {availableStripboardDays.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setStripboardModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E3FCEF] border border-[#ABF5D1] text-[#006644] text-xs font-bold cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate from Stripboard
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCreateBlankCallSheet}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#006644] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Call Sheet
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* ── MOBILE POCKET CALL SHEET SUMMARY CARD (< 1024px) ── */}
              <div
                data-testid="mobile-callsheet-pocket-card"
                className="lg:hidden rounded-2xl bg-[#006644] text-white p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                      Day {activeSheet.dayNumber} · {activeSheet.shootDate || 'Date TBD'} · {activeSheet.unit}
                    </div>
                    <div className="text-sm font-extrabold truncate mt-0.5">
                      {activeSheet.title}
                    </div>
                  </div>
                  <div className="text-right shrink-0 bg-white/15 rounded-xl px-2.5 py-1.5">
                    <div className="text-[9px] uppercase tracking-wider text-white/80">
                      Crew Call
                    </div>
                    <div className="text-base font-black leading-tight">
                      {activeSheet.generalCrewCall}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px] bg-black/15 rounded-xl p-2.5">
                  <div>
                    <div className="text-white/70 text-[9.5px]">Shoot Call</div>
                    <div className="font-bold">{activeSheet.shootCall}</div>
                  </div>
                  <div>
                    <div className="text-white/70 text-[9.5px]">Lunch</div>
                    <div className="font-bold">{activeSheet.lunchTime}</div>
                  </div>
                  <div>
                    <div className="text-white/70 text-[9.5px]">Est. Wrap</div>
                    <div className="font-bold">{activeSheet.estWrap}</div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#ABF5D1]" />
                      <span className="truncate font-semibold">
                        {activeSheet.primaryLocationName || 'Location TBD'}
                      </span>
                    </div>
                    {(activeSheet.primaryLocationAddress || activeSheet.primaryLocationName) && (
                      <a
                        href={buildGoogleMapsDirectionsUrl(
                          activeSheet.primaryLocationAddress || activeSheet.primaryLocationName
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white text-[#006644] text-[10.5px] font-extrabold shrink-0"
                      >
                        <MapPin className="w-3 h-3" />
                        Maps
                      </a>
                    )}
                  </div>
                  {activeSheet.weatherSummary && (
                    <div className="flex items-center gap-1.5 text-[11px] text-white/90">
                      <CloudSun className="w-3.5 h-3.5 shrink-0 text-[#ABF5D1]" />
                      <span className="truncate">{activeSheet.weatherSummary}</span>
                    </div>
                  )}
                  {activeSheet.nearestHospital && (
                    <div className="flex items-center gap-1.5 text-[11px] text-white/90">
                      <HeartPulse className="w-3.5 h-3.5 shrink-0 text-[#FFBDAD]" />
                      <span className="truncate">{activeSheet.nearestHospital}</span>
                    </div>
                  )}
                </div>

                {keyCrewForPocketCard.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-white/15">
                    {keyCrewForPocketCard.map((p) => (
                      <a
                        key={p.id}
                        href={`tel:${(p.phone || '').replace(/[^\d+]/g, '')}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10.5px] font-bold"
                      >
                        <Phone className="w-3 h-3" />
                        <span className="truncate max-w-[115px]">{p.role || p.name}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Section Pill Switcher (keeps both Desktop & Mobile fast to navigate) */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="grid grid-cols-4 sm:inline-flex items-center gap-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-1 w-full sm:w-auto">
                  {[
                    { id: 'overview', label: 'Logistics & Times', shortLabel: 'Logistics' },
                    {
                      id: 'scenes',
                      label: `Scenes (${activeSheet.scenes.length})`,
                      shortLabel: `Scenes (${activeSheet.scenes.length})`,
                    },
                    {
                      id: 'cast-crew',
                      label: `Cast & Crew (${activeSheet.castCalls.length + activeSheet.crewCalls.length})`,
                      shortLabel: `People (${activeSheet.castCalls.length + activeSheet.crewCalls.length})`,
                    },
                    { id: 'departments', label: 'Dept Notes', shortLabel: 'Notes' },
                  ].map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setActiveEditorSection(sec.id as any)}
                      className={`px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-colors text-center truncate ${
                        activeEditorSection === sec.id
                          ? 'bg-[#006644] text-white'
                          : 'text-[var(--txt-2)] hover:bg-[var(--bg-input)]'
                      }`}
                    >
                      <span className="hidden sm:inline">{sec.label}</span>
                      <span className="sm:hidden">{sec.shortLabel}</span>
                    </button>
                  ))}
                </div>

                {(canEdit || canDeleteAllowed) && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    {canEdit && onSyncCallSheetToCalendar && (
                      <button
                        type="button"
                        onClick={() => onSyncCallSheetToCalendar(activeSheet)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-[#006644] text-xs font-semibold text-[var(--txt-2)] cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#006644]" />
                        <span>Sync Calendar</span>
                      </button>
                    )}
                    {canDeleteAllowed && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeSheet.id)}
                        aria-label="Delete Call Sheet"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-[#BF2600] text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* SECTION 1: LOGISTICS & CALL TIMES */}
              {activeEditorSection === 'overview' && (
                <div className="space-y-4">
                  <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label className="block text-[10.5px] font-bold uppercase text-[var(--txt-3)] mb-1">
                          Call Sheet Title
                        </label>
                        <input
                          type="text"
                          value={activeSheet.title}
                          disabled={!canEdit}
                          onChange={(e) => updateActiveSheet({ title: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10.5px] font-bold uppercase text-[var(--txt-3)] mb-1">
                          Day #
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={activeSheet.dayNumber}
                          disabled={!canEdit}
                          onChange={(e) =>
                            updateActiveSheet({
                              dayNumber: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono font-bold text-[var(--txt)]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[10.5px] font-bold uppercase text-[var(--txt-3)] mb-1">
                          Shoot Date
                        </label>
                        <input
                          type="date"
                          value={activeSheet.shootDate}
                          disabled={!canEdit}
                          onChange={(e) => updateActiveSheet({ shootDate: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10.5px] font-bold uppercase text-[var(--txt-3)] mb-1">
                          Status
                        </label>
                        <select
                          value={activeSheet.status}
                          disabled={!canEdit}
                          onChange={(e) =>
                            updateActiveSheet({ status: e.target.value as CallSheetStatus })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-bold text-[var(--txt)]"
                        >
                          {CALL_SHEET_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Key Production Times Grid */}
                    <div
                      className={`grid gap-2.5 pt-2 border-t border-[var(--border)] ${
                        showPrintPreview
                          ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                          : 'grid-cols-2 sm:grid-cols-4 xl:grid-cols-7'
                      }`}
                    >
                      {[
                        { label: 'Crew Call', key: 'generalCrewCall' as const },
                        { label: 'Shoot Call', key: 'shootCall' as const },
                        { label: 'Breakfast', key: 'breakfastTime' as const },
                        { label: 'Lunch', key: 'lunchTime' as const },
                        { label: 'Est. Wrap', key: 'estWrap' as const },
                        { label: 'Sunrise', key: 'sunrise' as const },
                        { label: 'Sunset', key: 'sunset' as const },
                      ].map((f) => (
                        <div key={f.key}>
                          <label className="block text-[10px] font-bold uppercase text-[var(--txt-3)] mb-1">
                            {f.label}
                          </label>
                          <input
                            type="text"
                            value={activeSheet[f.key]}
                            disabled={!canEdit}
                            onChange={(e) => updateActiveSheet({ [f.key]: e.target.value })}
                            className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono font-bold text-[var(--txt)]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Location, Weather, Safety & Advance Schedule */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#006644] flex items-center gap-1.5 min-w-0">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Location &amp; Basecamp</span>
                        </h4>
                        {(activeSheet.primaryLocationAddress || activeSheet.primaryLocationName) && (
                          <a
                            href={buildGoogleMapsDirectionsUrl(
                              activeSheet.primaryLocationAddress ||
                                activeSheet.primaryLocationName
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-bold text-[#0052CC] hover:underline whitespace-nowrap shrink-0"
                          >
                            Open in Maps ↗
                          </a>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder="Primary Location Name (e.g. Pinnacle Studios Stage A)"
                        value={activeSheet.primaryLocationName}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateActiveSheet({ primaryLocationName: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                      />
                      <input
                        type="text"
                        placeholder="Full Street Address / GPS Coordinates"
                        value={activeSheet.primaryLocationAddress}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateActiveSheet({ primaryLocationAddress: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                      <input
                        type="text"
                        placeholder="Crew Parking & Basecamp Notes"
                        value={activeSheet.basecampParking}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateActiveSheet({ basecampParking: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                    </div>

                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 space-y-2.5">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#006644] flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Weather, Hospital &amp; Safety
                      </h4>
                      <input
                        type="text"
                        placeholder="Weather Forecast (e.g. Clear · 29°C · 5% Rain)"
                        value={activeSheet.weatherSummary}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateActiveSheet({ weatherSummary: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                      <input
                        type="text"
                        placeholder="Nearest Emergency Hospital & Phone"
                        value={activeSheet.nearestHospital}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateActiveSheet({ nearestHospital: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                      />
                      <textarea
                        rows={2}
                        placeholder="On-set safety rules, hazards & advance schedule preview..."
                        value={activeSheet.safetyNotes}
                        disabled={!canEdit}
                        onChange={(e) => updateActiveSheet({ safetyNotes: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] resize-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 2: SCENES SCHEDULE */}
              {activeEditorSection === 'scenes' && (
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Film className="w-4 h-4 text-[#006644]" />
                      <span className="text-xs font-extrabold text-[var(--txt)]">
                        Shooting Schedule ({activeSheet.scenes.length} Scenes ·{' '}
                        {formatEighthsLabel(
                          activeSheet.scenes.reduce((s, r) => s + (r.pageEighths || 0), 0)
                        )}
                        )
                      </span>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setAddSceneOpen((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E3FCEF] border border-[#ABF5D1] text-[#006644] text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Scene
                      </button>
                    )}
                  </div>

                  {addSceneOpen && canEdit && (
                    <div className="p-3 bg-[var(--bg-input)] border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        placeholder="Sc #"
                        value={newSceneNum}
                        onChange={(e) => setNewSceneNum(e.target.value)}
                        className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-mono font-bold"
                      />
                      <input
                        type="text"
                        placeholder="Scene Heading (e.g. INT. BRIDGE - NIGHT)"
                        value={newSceneHeading}
                        onChange={(e) => setNewSceneHeading(e.target.value)}
                        className="sm:col-span-4 px-2 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Location"
                        value={newSceneLocation}
                        onChange={(e) => setNewSceneLocation(e.target.value)}
                        className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Cast (comma sep.)"
                        value={newSceneCast}
                        onChange={(e) => setNewSceneCast(e.target.value)}
                        className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleAddSceneRow}
                        className="sm:col-span-1 px-2 py-1.5 rounded-lg bg-[#006644] text-white text-xs font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  {activeSheet.scenes.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[var(--txt-3)]">
                      No scenes added yet. Use <strong>From Stripboard</strong> or{' '}
                      <strong>Add Scene</strong> to build today&apos;s shoot order.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--border)]">
                      {activeSheet.scenes.map((sc) => (
                        <div
                          key={sc.id}
                          className="p-3 flex items-start justify-between gap-3 hover:bg-[var(--bg-input)]/40"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="px-2 py-1 rounded-lg bg-[#E3FCEF] text-[#006644] font-mono text-xs font-extrabold shrink-0">
                              Sc {sc.sceneNumber}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[var(--txt)]">
                                {sc.heading}
                              </div>
                              <div className="text-[11px] text-[var(--txt-3)] mt-0.5 flex items-center gap-2 flex-wrap">
                                <span>{sc.location}</span>
                                <span>· {formatEighthsLabel(sc.pageEighths)}</span>
                                <span>· {sc.estMinutes} min</span>
                                {sc.castNames.length > 0 && (
                                  <span className="text-[#0052CC] font-semibold">
                                    Cast: {sc.castNames.join(', ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {canEdit && (
                            <button
                              type="button"
                              aria-label={`Remove scene ${sc.sceneNumber}`}
                              onClick={() =>
                                updateActiveSheet({
                                  scenes: activeSheet.scenes.filter((r) => r.id !== sc.id),
                                })
                              }
                              className="p-1 text-[var(--txt-3)] hover:text-[#BF2600] cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SECTION 3: CAST & CREW CALL TIMES + ROLL CALL */}
              {activeEditorSection === 'cast-crew' && (
                <div className="space-y-4">
                  {/* Add Person Quick Form */}
                  {newPersonTarget && canEdit && (
                    <div className="bg-[var(--bg-card)] border border-[#006644] rounded-xl p-3 space-y-2">
                      <div className="text-xs font-extrabold text-[#006644]">
                        Add {newPersonTarget === 'cast' ? 'Cast' : 'Crew'} Call Time
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                        <input
                          type="text"
                          placeholder="Name"
                          value={newPersonName}
                          onChange={(e) => setNewPersonName(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Role / Character"
                          value={newPersonRole}
                          onChange={(e) => setNewPersonRole(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Phone"
                          value={newPersonPhone}
                          onChange={(e) => setNewPersonPhone(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Call Time (e.g. 06:30 AM)"
                          value={newPersonCallTime}
                          onChange={(e) => setNewPersonCallTime(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleAddPerson}
                            className="flex-1 py-1.5 rounded-lg bg-[#006644] text-white text-xs font-bold cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewPersonTarget(null)}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {(['cast', 'crew'] as const).map((group) => {
                    const list =
                      group === 'cast' ? activeSheet.castCalls : activeSheet.crewCalls;
                    return (
                      <div
                        key={group}
                        className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden"
                      >
                        <div className="px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--txt)]">
                            {group === 'cast' ? 'Cast Calls' : 'Crew Calls'} ({list.length})
                          </span>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setNewPersonTarget(group)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E3FCEF] text-[#006644] text-[11px] font-bold cursor-pointer"
                            >
                              <UserPlus className="w-3 h-3" />
                              Add {group === 'cast' ? 'Cast' : 'Crew'}
                            </button>
                          )}
                        </div>
                        {list.length === 0 ? (
                          <div className="p-4 text-center text-xs text-[var(--txt-3)]">
                            No {group} calls listed yet. Click <strong>Sync Contacts</strong> to pull from Plan → Project Contacts.
                          </div>
                        ) : (
                          <div className="divide-y divide-[var(--border)]">
                            {list.map((p) => (
                              <div
                                key={p.id}
                                className="px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-[var(--txt)]">
                                    {p.name}
                                  </div>
                                  <div className="text-[11px] text-[var(--txt-3)] flex items-center gap-2 flex-wrap">
                                    <span>
                                      {p.role} · {p.department}
                                    </span>
                                    {p.phone && (
                                      <a
                                        href={`tel:${p.phone.replace(/[^\d+]/g, '')}`}
                                        className="text-[#0052CC] font-semibold inline-flex items-center gap-0.5 hover:underline"
                                      >
                                        <Phone className="w-2.5 h-2.5" />
                                        {p.phone}
                                      </a>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[var(--txt)] bg-[var(--bg-input)] border border-[var(--border)] px-2 py-0.5 rounded">
                                    <Clock className="w-3 h-3 text-[#006644]" />
                                    {p.onSetTime}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!canEdit}
                                    onClick={() => cyclePersonStatus(group, p.id)}
                                    className={`text-[10.5px] font-bold px-2 py-0.5 rounded border cursor-pointer disabled:cursor-default ${PERSON_STATUS_STYLE[p.status]}`}
                                    title="Click to cycle Roll-Call status"
                                  >
                                    {p.status}
                                  </button>
                                  {canEdit && (
                                    <button
                                      type="button"
                                      aria-label={`Remove ${p.name}`}
                                      onClick={() =>
                                        updateActiveSheet(
                                          group === 'cast'
                                            ? {
                                                castCalls: activeSheet.castCalls.filter(
                                                  (x) => x.id !== p.id
                                                ),
                                              }
                                            : {
                                                crewCalls: activeSheet.crewCalls.filter(
                                                  (x) => x.id !== p.id
                                                ),
                                              }
                                        )
                                      }
                                      className="p-1 text-[var(--txt-3)] hover:text-[#BF2600] cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SECTION 4: DEPARTMENT NOTES & ADVANCE SCHEDULE */}
              {activeEditorSection === 'departments' && (
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { key: 'camera' as const, label: 'Camera Department' },
                      { key: 'lightingGrip' as const, label: 'Lighting & Grip (G&E)' },
                      { key: 'artSet' as const, label: 'Art, Props & Set Dressing' },
                      { key: 'wardrobeMakeup' as const, label: 'Wardrobe, Hair & Makeup' },
                      { key: 'sound' as const, label: 'Sound Department' },
                      { key: 'transportCatering' as const, label: 'Transport, Batta & Catering' },
                    ].map((dept) => (
                      <div key={dept.key}>
                        <label className="block text-[10.5px] font-bold uppercase text-[var(--txt-3)] mb-1">
                          {dept.label}
                        </label>
                        <textarea
                          rows={2}
                          disabled={!canEdit}
                          value={activeSheet.departmentNotes[dept.key]}
                          onChange={(e) =>
                            updateActiveSheet({
                              departmentNotes: {
                                ...activeSheet.departmentNotes,
                                [dept.key]: e.target.value,
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)] resize-none"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[var(--border)]">
                    <label className="block text-[10.5px] font-bold uppercase text-[var(--txt-3)] mb-1">
                      Advance Schedule (Next Day Preview)
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={activeSheet.advanceScheduleNote}
                      onChange={(e) =>
                        updateActiveSheet({ advanceScheduleNote: e.target.value })
                      }
                      placeholder="e.g. Day 02 — Scenes 14, 15 at Harbour Pier (Night Shift)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Desktop Live Print Preview Pane (Toggleable) */}
        {showPrintPreview && activeSheet && (
          <div
            data-testid="callsheet-print-preview-pane"
            className="hidden xl:flex w-[440px] shrink-0 flex-col bg-white border-l border-[var(--border)] overflow-hidden"
          >
            <div className="px-3 py-2 bg-[#F4F5F7] border-b border-[var(--border)] flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-[#172B4D] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#006644]" />
                Live Call Sheet Print Preview
              </span>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#006644] text-white text-[10.5px] font-bold cursor-pointer"
              >
                <Printer className="w-3 h-3" />
                Print / PDF
              </button>
            </div>
            <iframe
              title="Call Sheet Print Preview"
              srcDoc={buildCallSheetPrintHtml(project, activeSheet)}
              className="flex-1 w-full border-0 bg-white"
            />
          </div>
        )}
      </div>

      {/* Create Call Sheet Popup Modal */}
      {createModalOpen && (
        <ModalPortal>
        <div
          data-testid="create-callsheet-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Create Call Sheet"
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmitCreateCallSheet}
            className="fs-sheet-mobile w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#006644]" />
                <h3 className="text-sm font-extrabold text-[var(--txt)]">
                  Create New Call Sheet
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                aria-label="Close create call sheet modal"
                className="p-1 rounded-lg text-[var(--txt-3)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto">
              {createError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-lg bg-[#FFEBE6] border border-[#FFBDAD] text-xs font-bold text-[#BF2600]"
                >
                  {createError}
                </div>
              )}

              <div>
                <label
                  htmlFor="create-cs-title"
                  className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                >
                  Call Sheet Title <span className="text-[#BF2600]">*</span>
                </label>
                <input
                  id="create-cs-title"
                  type="text"
                  autoFocus
                  value={createDraft.title}
                  onChange={(e) => {
                    setCreateDraft((p) => ({ ...p, title: e.target.value }));
                    if (createError) setCreateError('');
                  }}
                  placeholder={`e.g. Call Sheet #${String(createDraft.dayNumber).padStart(2, '0')} — Harbor Night`}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-semibold text-[var(--txt)]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label
                    htmlFor="create-cs-day"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Day #
                  </label>
                  <input
                    id="create-cs-day"
                    type="number"
                    min={1}
                    value={createDraft.dayNumber}
                    onChange={(e) =>
                      setCreateDraft((p) => ({
                        ...p,
                        dayNumber: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-cs-date"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Shoot Date
                  </label>
                  <input
                    id="create-cs-date"
                    type="date"
                    value={createDraft.shootDate}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, shootDate: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-cs-unit"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Unit
                  </label>
                  <select
                    id="create-cs-unit"
                    value={createDraft.unit}
                    onChange={(e) =>
                      setCreateDraft((p) => ({
                        ...p,
                        unit: e.target.value as ShootUnitName,
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="Main Unit">Main Unit</option>
                    <option value="2nd Unit">2nd Unit</option>
                    <option value="Splinter Unit">Splinter Unit</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="create-cs-status"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="create-cs-status"
                    value={createDraft.status}
                    onChange={(e) =>
                      setCreateDraft((p) => ({
                        ...p,
                        status: e.target.value as CallSheetStatus,
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    {CALL_SHEET_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="create-cs-crewcall"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Crew Call
                  </label>
                  <input
                    id="create-cs-crewcall"
                    type="text"
                    value={createDraft.generalCrewCall}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, generalCrewCall: e.target.value }))
                    }
                    placeholder="06:30 AM"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-cs-shootcall"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Shoot Call
                  </label>
                  <input
                    id="create-cs-shootcall"
                    type="text"
                    value={createDraft.shootCall}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, shootCall: e.target.value }))
                    }
                    placeholder="07:30 AM"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-cs-wrap"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Est. Wrap
                  </label>
                  <input
                    id="create-cs-wrap"
                    type="text"
                    value={createDraft.estWrap}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, estWrap: e.target.value }))
                    }
                    placeholder="06:30 PM"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs font-mono text-[var(--txt)]"
                  />
                </div>
              </div>

              {locations.length > 0 && (
                <div>
                  <label
                    htmlFor="create-cs-loc-pick"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Pick from Project Locations (Optional)
                  </label>
                  <select
                    id="create-cs-loc-pick"
                    value=""
                    onChange={(e) => {
                      const loc = locations.find((l) => l.id === e.target.value);
                      if (loc) {
                        setCreateDraft((p) => ({
                          ...p,
                          primaryLocationName: loc.name,
                          primaryLocationAddress: loc.address,
                          basecampParking: loc.parkingBasecamp,
                        }));
                      }
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  >
                    <option value="">Select a saved location to fill...</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                        {loc.address ? ` — ${loc.address}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="create-cs-loc-name"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Primary Location
                  </label>
                  <input
                    id="create-cs-loc-name"
                    type="text"
                    value={createDraft.primaryLocationName}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, primaryLocationName: e.target.value }))
                    }
                    placeholder="e.g. Marina Harbor Pier"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-cs-loc-addr"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Location Address
                  </label>
                  <input
                    id="create-cs-loc-addr"
                    type="text"
                    value={createDraft.primaryLocationAddress}
                    onChange={(e) =>
                      setCreateDraft((p) => ({
                        ...p,
                        primaryLocationAddress: e.target.value,
                      }))
                    }
                    placeholder="Street address or GPS pin"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="create-cs-weather"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Weather Forecast
                  </label>
                  <input
                    id="create-cs-weather"
                    type="text"
                    value={createDraft.weatherSummary}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, weatherSummary: e.target.value }))
                    }
                    placeholder="e.g. Clear · 28°C"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-cs-hospital"
                    className="block text-[11px] font-bold text-[var(--txt-2)] mb-1"
                  >
                    Nearest Hospital
                  </label>
                  <input
                    id="create-cs-hospital"
                    type="text"
                    value={createDraft.nearestHospital}
                    onChange={(e) =>
                      setCreateDraft((p) => ({ ...p, nearestHospital: e.target.value }))
                    }
                    placeholder="Hospital name & address"
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-xs text-[var(--txt)]"
                  />
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-bold text-[var(--txt-2)] hover:bg-[var(--bg-input)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#006644] hover:bg-[#005237] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Call Sheet
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Generate from Stripboard Modal */}
      {stripboardModalOpen && (
        <ModalPortal>
        <div
          data-testid="stripboard-callsheet-modal"
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStripboardModalOpen(false);
          }}
        >
          <div className="fs-sheet-mobile w-full max-w-md bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <MobileSheetHandle />
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--txt)]">
                  Generate Call Sheet from Stripboard
                </h3>
                <p className="text-[11px] text-[var(--txt-3)]">
                  Pre-fills scenes, dates, location logistics, and cast/crew contacts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStripboardModalOpen(false)}
                className="text-xs font-bold text-[var(--txt-3)] hover:text-[var(--txt)] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="p-3 max-h-80 overflow-y-auto space-y-2">
              {availableStripboardDays.map((day) => (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => handleGenerateFromStripboard(day.id)}
                  className="w-full text-left p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border)] hover:border-[#006644] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#006644]">
                      {day.label}
                    </span>
                    <span className="text-[11px] text-[var(--txt-3)]">
                      {day.shootDate || 'Date TBD'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--txt-2)] mt-1">
                    {day.sceneIds.length} scene(s)
                    {day.locationHeader ? ` · ${day.locationHeader}` : ''}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Confirm Delete Call Sheet Modal (No window.confirm!) */}
      {confirmDeleteId && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteId(null);
          }}
        >
          <div className="fs-sheet-mobile w-full max-w-sm bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl p-5 shadow-2xl space-y-4">
            <MobileSheetHandle />
            <h3 className="text-sm font-extrabold text-[var(--txt)]">
              Delete Call Sheet?
            </h3>
            <p className="text-xs text-[var(--txt-3)]">
              This will permanently remove this Call Sheet from {project.name}.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCallSheet(confirmDeleteId);
                  setConfirmDeleteId(null);
                  showToast('Deleted Call Sheet.', 'success');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#BF2600] text-white text-xs font-bold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
