import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Download,
  Printer,
  MapPin,
  Clock,
  Users,
  Edit3,
  Trash2,
  X,
  ExternalLink,
  Layers,
} from 'lucide-react';
import type { Project, StudioTask } from '../../utils/studioLogic';
import type { ProjectBreakdownDocument } from '../../utils/breakdownLogic';
import {
  CALENDAR_EVENT_TYPES,
  buildCalendarIcs,
  buildCalendarPrintHtml,
  buildMergedCalendarItems,
  getMonthGridDays,
  getWeekDays,
  toIsoDateString,
  type CalendarDisplayEvent,
  type CalendarEventType,
  type CalendarLayerToggles,
  type PlanCalendarEvent,
  type PlanContactItem,
} from '../../utils/planLogic';
import { MobileThreeDotMenu } from './MobileThreeDotMenu';
import { MobileSheetHandle, ModalPortal } from '../MotionPrimitives';

interface PlanCalendarsTabProps {
  project: Project;
  customEvents: PlanCalendarEvent[];
  breakdowns: ProjectBreakdownDocument[];
  tasks: StudioTask[];
  contacts: PlanContactItem[];
  canCreate?: boolean;
  canEdit: boolean;
  canDelete?: boolean;
  canExport: boolean;
  actorLabel: string;
  onSaveEvent: (ev: PlanCalendarEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  onOpenStripboard?: () => void;
  onOpenTasksTab?: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warn') => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function printHtmlViaHiddenFrame(html: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => document.body.removeChild(iframe), 1000);
      }
    }, 250);
  }
}

export const PlanCalendarsTab: React.FC<PlanCalendarsTabProps> = ({
  project,
  customEvents,
  breakdowns,
  tasks,
  contacts,
  canCreate: canCreateProp,
  canEdit,
  canDelete: canDeleteProp,
  canExport,
  actorLabel,
  onSaveEvent,
  onDeleteEvent,
  onOpenStripboard,
  onOpenTasksTab,
  showToast,
}) => {
  const canCreate = canCreateProp ?? canEdit;
  const canDelete = canDeleteProp ?? canEdit;
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toIsoDateString(today), [today]);

  const [viewMode, setViewMode] = useState<'month' | 'week' | 'agenda'>('month');
  const [cursorYear, setCursorYear] = useState(today.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(today.getMonth());
  const [selectedDateIso, setSelectedDateIso] = useState(todayIso);
  const [layers, setLayers] = useState<CalendarLayerToggles>({
    customMilestones: true,
    stripboardShootDays: true,
    taskDeadlines: true,
  });

  // Add / Edit Event Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<CalendarEventType>('Pre-Prod Milestone');
  const [date, setDate] = useState(todayIso);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [location, setLocation] = useState('');
  const [assignedContactIds, setAssignedContactIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === project.id),
    [tasks, project.id]
  );

  const { items: displayEvents, conflicts } = useMemo(
    () =>
      buildMergedCalendarItems({
        customEvents,
        breakdowns,
        tasks: projectTasks,
        contacts,
        layers,
        anchorTodayIso: todayIso,
      }),
    [customEvents, breakdowns, projectTasks, contacts, layers, todayIso]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarDisplayEvent[]>();
    displayEvents.forEach((ev) => {
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    });
    return map;
  }, [displayEvents]);

  const monthCells = useMemo(
    () => getMonthGridDays(cursorYear, cursorMonth),
    [cursorYear, cursorMonth]
  );

  const weekDays = useMemo(() => getWeekDays(selectedDateIso), [selectedDateIso]);

  const goPrevMonth = () => {
    if (cursorMonth === 0) {
      setCursorYear((y) => y - 1);
      setCursorMonth(11);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (cursorMonth === 11) {
      setCursorYear((y) => y + 1);
      setCursorMonth(0);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const jumpToday = () => {
    setCursorYear(today.getFullYear());
    setCursorMonth(today.getMonth());
    setSelectedDateIso(todayIso);
  };

  const openAddModal = (presetDate?: string) => {
    setEditingId(null);
    setTitle('');
    setEventType('Pre-Prod Milestone');
    setDate(presetDate || selectedDateIso || todayIso);
    setStartTime('09:00');
    setEndTime('17:00');
    setLocation('');
    setAssignedContactIds([]);
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (ev: PlanCalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setEventType(ev.eventType);
    setDate(ev.date);
    setStartTime(ev.startTime || '');
    setEndTime(ev.endTime || '');
    setLocation(ev.location || '');
    setAssignedContactIds(ev.assignedContactIds || []);
    setNotes(ev.notes || '');
    setModalOpen(true);
  };

  const toggleContactAssign = (contactId: string) => {
    setAssignedContactIds((prev) =>
      prev.includes(contactId) ? prev.filter((id) => id !== contactId) : [...prev, contactId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      showToast('Read-only permission: Cannot edit calendar events.', 'warn');
      return;
    }
    if (!title.trim()) {
      showToast('Please enter an event title.', 'warn');
      return;
    }
    const ev: PlanCalendarEvent = {
      id: editingId || `cal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: project.id,
      title: title.trim(),
      eventType,
      date: date || todayIso,
      startTime: startTime.trim() || undefined,
      endTime: endTime.trim() || undefined,
      location: location.trim() || undefined,
      assignedContactIds,
      notes: notes.trim() || undefined,
      status: 'todo',
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    };
    onSaveEvent(ev);
    setSelectedDateIso(ev.date);
    const [y, m] = ev.date.split('-').map(Number);
    if (y && m) {
      setCursorYear(y);
      setCursorMonth(m - 1);
    }
    setModalOpen(false);
    showToast(editingId ? `Updated "${ev.title}"` : `Added "${ev.title}" to Production Calendar`, 'success');
  };

  const handleExportIcs = () => {
    if (!canExport) {
      showToast('Guest Read-Only Mode: Exporting is disabled.', 'warn');
      return;
    }
    const ics = buildCalendarIcs(project, displayEvents);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.replace(/[^\w\-]+/g, '_')}_Calendar.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported .ics calendar (ready for Google/Apple Calendar)', 'success');
  };

  const handlePrintPdf = () => {
    if (!canExport) {
      showToast('Guest Read-Only Mode: Printing is disabled.', 'warn');
      return;
    }
    printHtmlViaHiddenFrame(buildCalendarPrintHtml(project, displayEvents));
  };

  const selectedDayEvents = eventsByDate.get(selectedDateIso) || [];

  const renderEventRowCard = (ev: CalendarDisplayEvent) => (
    <div
      key={ev.id}
      className="bg-[var(--bg-card)] border rounded-xl p-3 space-y-1.5"
      style={{ borderColor: ev.borderColor }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded border"
              style={{
                background: ev.bgColor,
                color: ev.color,
                borderColor: ev.borderColor,
              }}
            >
              {ev.categoryLabel}
            </span>
            <span className="font-mono text-[11px] font-bold text-[var(--txt-3)]">
              {ev.date}
            </span>
            {ev.startTime && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--txt-3)]">
                <Clock className="w-3 h-3" />
                {ev.startTime}
                {ev.endTime ? `–${ev.endTime}` : ''}
              </span>
            )}
          </div>
          <div className="text-xs font-extrabold text-[var(--txt)]">{ev.title}</div>
          <div className="text-[11px] text-[var(--txt-2)]">{ev.subtitle}</div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {ev.source === 'stripboard' && onOpenStripboard && (
            <button
              type="button"
              onClick={onOpenStripboard}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E3FCEF] text-[#006644] text-[10.5px] font-bold cursor-pointer"
            >
              <ExternalLink className="w-3 h-3" />
              Stripboard
            </button>
          )}
          {ev.source === 'task' && onOpenTasksTab && (
            <button
              type="button"
              onClick={onOpenTasksTab}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#DEEBFF] text-[#0052CC] text-[10.5px] font-bold cursor-pointer"
            >
              <ExternalLink className="w-3 h-3" />
              Task
            </button>
          )}
          {ev.source === 'custom' && ev.customEvent && (canEdit || canDelete) && (
            <>
              <div className="sm:hidden shrink-0">
                <MobileThreeDotMenu
                  size="sm"
                  title={ev.title}
                  subtitle={`${ev.date}${ev.startTime ? ` · ${ev.startTime}` : ''}`}
                  ariaLabel={`Options for ${ev.title}`}
                  items={[
                    {
                      id: 'edit',
                      label: 'Edit Event',
                      icon: <Edit3 className="w-4 h-4 text-[#0052CC]" />,
                      hidden: !canEdit,
                      onClick: () => openEditModal(ev.customEvent!),
                    },
                    {
                      id: 'delete',
                      label: 'Delete Event',
                      icon: <Trash2 className="w-4 h-4" />,
                      tone: 'danger',
                      hidden: !canDelete,
                      onClick: () => onDeleteEvent(ev.id),
                    },
                  ]}
                />
              </div>
              <div className="hidden sm:flex items-center gap-1">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openEditModal(ev.customEvent!)}
                    aria-label={`Edit ${ev.title}`}
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => onDeleteEvent(ev.id)}
                    aria-label={`Delete ${ev.title}`}
                    className="p-1.5 rounded-lg hover:bg-[#FFEBE6] text-[var(--txt-3)] hover:text-[#DE350B] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {(ev.location || ev.assignedNames.length > 0 || ev.notes) && (
        <div className="pt-1.5 border-t border-[var(--border)] flex flex-wrap items-center gap-3 text-[11px] text-[var(--txt-3)]">
          {ev.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              {ev.location}
            </span>
          )}
          {ev.assignedNames.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Users className="w-3 h-3 shrink-0" />
              {ev.assignedNames.join(', ')}
            </span>
          )}
          {ev.notes && <span className="w-full text-[11px]">{ev.notes}</span>}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4" data-testid="plan-calendars-tab">
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 sm:p-3.5">
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt)] cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm font-extrabold text-[var(--txt)] sm:min-w-[140px] text-center truncate px-1">
              {MONTH_NAMES[cursorMonth]} {cursorYear}
            </div>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-[var(--txt)] cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={jumpToday}
              className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-xs font-bold text-[var(--txt-2)] cursor-pointer"
            >
              Today
            </button>
          </div>

          {/* Mobile Major CTA + Three-Dot Menu */}
          <div className="ml-auto flex sm:hidden items-center justify-end gap-1.5 shrink-0">
            {canCreate && (
              <button
                type="button"
                onClick={() => openAddModal(selectedDateIso)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Event</span>
              </button>
            )}
            <MobileThreeDotMenu
              testId="calendars-mobile-top-menu"
              title="Calendar Options"
              subtitle={`${MONTH_NAMES[cursorMonth]} ${cursorYear}`}
              ariaLabel="Calendar options"
              items={[
                {
                  id: 'today',
                  label: 'Jump to Today',
                  icon: <CalendarIcon className="w-4 h-4 text-[#0052CC]" />,
                  tone: 'primary',
                  onClick: jumpToday,
                },
                {
                  id: 'export-ics',
                  label: 'Export .ics Calendar',
                  icon: <Download className="w-4 h-4 text-[var(--txt-2)]" />,
                  separatorBefore: true,
                  hidden: !canExport,
                  onClick: handleExportIcs,
                },
                {
                  id: 'print-pdf',
                  label: 'Print Calendar PDF',
                  icon: <Printer className="w-4 h-4 text-[var(--txt-2)]" />,
                  hidden: !canExport,
                  onClick: handlePrintPdf,
                },
              ]}
            />
          </div>
        </div>

        {/* Desktop sm+ Full Action Bar (Unchanged) */}
        <div className="hidden sm:flex items-center gap-2 flex-wrap">
          {/* Desktop view switcher */}
          <div className="hidden md:inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-input)] p-0.5">
            {(['month', 'week', 'agenda'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold capitalize cursor-pointer ${
                  viewMode === m ? 'bg-[#0052CC] text-white' : 'text-[var(--txt-2)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {canExport && (
            <>
              <button
                type="button"
                onClick={handleExportIcs}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-xs font-semibold text-[var(--txt-2)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export .ics</span>
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] hover:border-[#0052CC] text-xs font-semibold text-[var(--txt-2)] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print PDF</span>
              </button>
            </>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={() => openAddModal(selectedDateIso)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Event</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync Layer Toggles */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap sm:flex-wrap overflow-x-auto pb-0.5 text-[11px] sm:text-xs">
        <span className="inline-flex items-center gap-1 font-bold text-[var(--txt-3)] shrink-0">
          <Layers className="w-3.5 h-3.5" />
          Layers:
        </span>
        <button
          type="button"
          onClick={() =>
            setLayers((prev) => ({
              ...prev,
              stripboardShootDays: !prev.stripboardShootDays,
            }))
          }
          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
            layers.stripboardShootDays
              ? 'bg-[#E3FCEF] text-[#006644] border-[#57D9A3]'
              : 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)]'
          }`}
        >
          Shoot Days ({displayEvents.filter((e) => e.source === 'stripboard').length})
        </button>
        <button
          type="button"
          onClick={() =>
            setLayers((prev) => ({
              ...prev,
              customMilestones: !prev.customMilestones,
            }))
          }
          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
            layers.customMilestones
              ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
              : 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)]'
          }`}
        >
          Milestones ({displayEvents.filter((e) => e.source === 'custom').length})
        </button>
        <button
          type="button"
          onClick={() =>
            setLayers((prev) => ({
              ...prev,
              taskDeadlines: !prev.taskDeadlines,
            }))
          }
          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
            layers.taskDeadlines
              ? 'bg-[#FFFAE6] text-[#974F0C] border-[#FFE380]'
              : 'bg-[var(--bg-card)] text-[var(--txt-3)] border-[var(--border)]'
          }`}
        >
          Task Deadlines ({displayEvents.filter((e) => e.source === 'task').length})
        </button>
      </div>

      {/* Conflict Alert Banner */}
      {conflicts.length > 0 && (
        <div
          data-testid="calendar-conflicts-banner"
          className="bg-[#FFEBE6] border border-[#FFBDAD] rounded-xl p-3 text-xs text-[#BF2600] space-y-1"
        >
          <div className="flex items-center gap-1.5 font-extrabold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {conflicts.length} Cast/Crew Scheduling Conflict{conflicts.length === 1 ? '' : 's'} Detected
            </span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
            {conflicts.slice(0, 5).map((c) => (
              <li key={c.id}>{c.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* MOBILE VIEW: Compact Mini-Month + Agenda-First List (< 768px) */}
      <div className="md:hidden space-y-3">
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-2.5">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[var(--txt-3)] pb-1">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w.slice(0, 2)}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((cell) => {
              const cellEvents = eventsByDate.get(cell.iso) || [];
              const isSelected = cell.iso === selectedDateIso;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDateIso(cell.iso)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    isSelected
                      ? 'bg-[#0052CC] text-white'
                      : isToday
                      ? 'bg-[#DEEBFF] text-[#0052CC]'
                      : cell.inCurrentMonth
                      ? 'text-[var(--txt)] hover:bg-[var(--bg-input)]'
                      : 'text-[var(--txt-3)] opacity-45'
                  }`}
                >
                  <span>{cell.dayNumber}</span>
                  {cellEvents.length > 0 && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                        isSelected ? 'bg-white' : 'bg-[#00875A]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-[var(--txt)] uppercase tracking-wider">
              Agenda · {selectedDateIso} ({selectedDayEvents.length})
            </h3>
            {canEdit && (
              <button
                type="button"
                onClick={() => openAddModal(selectedDateIso)}
                className="text-xs font-bold text-[#0052CC] cursor-pointer"
              >
                + Add on this date
              </button>
            )}
          </div>
          {selectedDayEvents.length > 0 ? (
            selectedDayEvents.map(renderEventRowCard)
          ) : (
            <div className="bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-xl p-4 text-center text-xs text-[var(--txt-3)]">
              No events on {selectedDateIso}. Tap any highlighted day above or view upcoming items below.
            </div>
          )}

          {displayEvents.length > 0 && (
            <div className="pt-2 space-y-2">
              <h3 className="text-xs font-extrabold text-[var(--txt-2)] uppercase tracking-wider">
                All Scheduled Items ({displayEvents.length})
              </h3>
              {displayEvents.map(renderEventRowCard)}
            </div>
          )}
        </div>
      </div>

      {/* DESKTOP VIEW: Month Grid / Week View / Agenda Timeline (>= 768px) */}
      <div className="hidden md:block">
        {viewMode === 'month' && (
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
            <div className="xl:col-span-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden">
              <div className="grid grid-cols-7 bg-[var(--bg-input)] border-b border-[var(--border)]">
                {WEEKDAYS.map((w) => (
                  <div
                    key={w}
                    className="py-2 text-center text-[11px] font-extrabold uppercase tracking-wider text-[var(--txt-3)]"
                  >
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {monthCells.map((cell) => {
                  const cellEvents = eventsByDate.get(cell.iso) || [];
                  const isSelected = cell.iso === selectedDateIso;
                  const isToday = cell.iso === todayIso;
                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[104px] border-r border-b border-[var(--border)] p-1.5 flex flex-col gap-1 transition-colors ${
                        isSelected
                          ? 'bg-[#DEEBFF]/35'
                          : cell.inCurrentMonth
                          ? 'bg-[var(--bg-card)]'
                          : 'bg-[var(--bg-input)]/50 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setSelectedDateIso(cell.iso)}
                          className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center cursor-pointer ${
                            isToday
                              ? 'bg-[#0052CC] text-white'
                              : isSelected
                              ? 'bg-[#DEEBFF] text-[#0052CC]'
                              : 'text-[var(--txt-2)] hover:bg-[var(--bg-input)]'
                          }`}
                        >
                          {cell.dayNumber}
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openAddModal(cell.iso)}
                            aria-label={`Add event on ${cell.iso}`}
                            className="p-0.5 rounded hover:bg-[#DEEBFF] text-[var(--txt-3)] hover:text-[#0052CC] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      <div className="space-y-1 overflow-hidden">
                        {cellEvents.slice(0, 3).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedDateIso(cell.iso)}
                            className="w-full text-left px-1.5 py-0.5 rounded text-[10.5px] font-bold truncate border cursor-pointer"
                            style={{
                              background: ev.bgColor,
                              color: ev.color,
                              borderColor: ev.borderColor,
                            }}
                            title={`${ev.title} — ${ev.subtitle}`}
                          >
                            {ev.title}
                          </button>
                        ))}
                        {cellEvents.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setSelectedDateIso(cell.iso)}
                            className="text-[10px] font-bold text-[#0052CC] px-1 cursor-pointer"
                          >
                            +{cellEvents.length - 3} more
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Day Inspector Panel */}
            <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--txt-3)]">
                    Selected Day
                  </div>
                  <div className="text-sm font-extrabold text-[var(--txt)] font-mono">
                    {selectedDateIso}
                  </div>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openAddModal(selectedDateIso)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DEEBFF] text-[#0052CC] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                )}
              </div>

              {selectedDayEvents.length === 0 ? (
                <div className="text-xs text-[var(--txt-3)] py-6 text-center space-y-1">
                  <CalendarIcon className="w-7 h-7 mx-auto opacity-50" />
                  <div>No events on {selectedDateIso}</div>
                </div>
              ) : (
                <div className="space-y-2">{selectedDayEvents.map(renderEventRowCard)}</div>
              )}
            </div>
          </div>
        )}

        {viewMode === 'week' && (
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day) => {
              const dayEvents = eventsByDate.get(day.iso) || [];
              const isToday = day.iso === todayIso;
              return (
                <div
                  key={day.iso}
                  className={`bg-[var(--bg-card)] border rounded-xl p-2.5 min-h-[280px] space-y-2 ${
                    isToday ? 'border-[#0052CC]' : 'border-[var(--border)]'
                  }`}
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-[var(--border)]">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[var(--txt-3)]">
                        {day.weekdayShort}
                      </div>
                      <div className="text-sm font-extrabold text-[var(--txt)]">
                        {day.dayNumber}
                      </div>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openAddModal(day.iso)}
                        aria-label={`Add event on ${day.iso}`}
                        className="p-1 rounded hover:bg-[#DEEBFF] text-[#0052CC] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-2 rounded-lg border text-[11px] space-y-0.5"
                        style={{
                          background: ev.bgColor,
                          color: ev.color,
                          borderColor: ev.borderColor,
                        }}
                      >
                        <div className="font-bold leading-tight">{ev.title}</div>
                        <div className="text-[10px] opacity-85">{ev.startTime || ev.categoryLabel}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {viewMode === 'agenda' && (
          <div className="space-y-2">
            {displayEvents.length === 0 ? (
              <div className="bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-xl p-8 text-center text-xs text-[var(--txt-3)]">
                No scheduled events yet. Add a Pre-Prod milestone or enable Stripboard / Task layers.
              </div>
            ) : (
              displayEvents.map(renderEventRowCard)
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Calendar Event Modal */}
      {modalOpen && (
        <ModalPortal>
        <div
          className="fs-anim-backdrop fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="fs-sheet-mobile bg-[var(--bg-card)] border border-[var(--border)] rounded-t-3xl md:rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
          >
            <MobileSheetHandle />
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
              <h3 className="text-sm font-extrabold text-[var(--txt)]">
                {editingId ? 'Edit Calendar Event' : 'Add Production Event'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close event dialog"
                className="p-1.5 rounded-lg hover:bg-[var(--bg-input)] text-[var(--txt-3)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-bold text-[var(--txt-2)]">Event Title *</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Full Cast Table Read / HOD Tech Scout"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Event Type</span>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as CalendarEventType)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  >
                    {CALENDAR_EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Date *</span>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">Start Time</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--txt-2)]">End Time</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-bold text-[var(--txt-2)]">Location / Venue</span>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Soundstage A / Rental House / Zoom"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                />
              </label>

              {contacts.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-bold text-[var(--txt-2)] block">
                    Assign Cast / Crew (checks scheduling conflicts)
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)]">
                    {contacts.map((c) => {
                      const active = assignedContactIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleContactAssign(c.id)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                            active
                              ? 'bg-[#0052CC] text-white border-[#0052CC]'
                              : 'bg-[var(--bg-card)] text-[var(--txt-2)] border-[var(--border)]'
                          }`}
                        >
                          {c.name} ({c.department})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <label className="block space-y-1">
                <span className="font-bold text-[var(--txt-2)]">Notes</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Agenda, call notes, parking, or gear list..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border)] text-[var(--txt)]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-xs font-semibold text-[var(--txt-2)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer"
              >
                {editingId ? 'Save Event' : 'Add to Calendar'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
