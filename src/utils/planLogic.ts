import type {
  JiraStatusCategory,
  ModuleRecord,
  Project,
  StudioTask,
  TeamUserAccount,
} from './studioLogic';
import {
  formatPageEighths,
  getBreakdownCategorySpec,
  type ProjectBreakdownDocument,
} from './breakdownLogic';

export const PLAN_SUBMODULE_TITLES = [
  'Project Contacts',
  'Tasks',
  'Calendars',
  'Media Library',
] as const;

export type PlanSubModuleTitle = (typeof PLAN_SUBMODULE_TITLES)[number];
export type PlanTabId = 'contacts' | 'tasks' | 'calendars' | 'media';

export function mapSubModuleTitleToPlanTab(title: string): PlanTabId {
  const t = String(title || '').trim().toLowerCase();
  if (t === 'tasks') return 'tasks';
  if (t === 'calendars' || t === 'calendar') return 'calendars';
  if (t === 'media library' || t === 'media') return 'media';
  return 'contacts';
}

export function mapPlanTabToSubModuleTitle(tab: PlanTabId): PlanSubModuleTitle {
  switch (tab) {
    case 'tasks':
      return 'Tasks';
    case 'calendars':
      return 'Calendars';
    case 'media':
      return 'Media Library';
    case 'contacts':
    default:
      return 'Project Contacts';
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. PROJECT CONTACTS MODEL & HELPERS
 * ═══════════════════════════════════════════════════════════════════════════ */

export const CONTACT_DEPARTMENTS = [
  'Cast',
  'Production',
  'Direction',
  'Camera & Grip',
  'Art & Wardrobe',
  'Sound',
  'Post & VFX',
  'Vendors & Rentals',
] as const;

export type ContactDepartment = (typeof CONTACT_DEPARTMENTS)[number];

export const CONTACT_AVAILABILITY_OPTIONS = [
  'Confirmed',
  'On Hold',
  'Pending Deal Memo',
  'Unavailable',
] as const;

export type ContactAvailability = (typeof CONTACT_AVAILABILITY_OPTIONS)[number];

export interface PlanContactItem {
  id: string;
  projectId: string;
  name: string;
  role: string;
  department: ContactDepartment;
  characterName?: string;
  agencyOrCompany?: string;
  phone: string;
  email: string;
  availability: ContactAvailability;
  unavailableDates?: string[]; // YYYY-MM-DD list
  dayRate?: string;
  callTimeNote?: string;
  emergencyContact?: string;
  dietaryNotes?: string;
  wardrobeSizes?: string;
  notes?: string;
  linkedTeamUserId?: string;
  source?: 'manual' | 'breakdown_cast' | 'studio_team' | 'legacy';
  updatedAt: string;
  lastEditedBy?: string;
}

const CONTACT_PAYLOAD_MARKER = 'PLAN_CONTACT_V1';
const CALENDAR_PAYLOAD_MARKER = 'PLAN_CALENDAR_V1';
const MEDIA_PAYLOAD_MARKER = 'PLAN_MEDIA_V1';

function inferDepartmentFromText(text: string): ContactDepartment {
  const t = text.toLowerCase();
  if (/cast|actor|actress|lead|talent|character|stunt/i.test(t)) return 'Cast';
  if (/director of photography|cinematograph|camera|gaffer|grip|focus|dit|drone/i.test(t))
    return 'Camera & Grip';
  if (/director|1st ad|2nd ad|script sup|writer/i.test(t)) return 'Direction';
  if (/art|production design|prop|wardrobe|costume|makeup|hair/i.test(t))
    return 'Art & Wardrobe';
  if (/sound|boom|audio|composer|music|foley/i.test(t)) return 'Sound';
  if (/editor|vfx|colorist|post|di|grade/i.test(t)) return 'Post & VFX';
  if (/vendor|rental|catering|transport|studio|location manager|agency/i.test(t))
    return 'Vendors & Rentals';
  return 'Production';
}

function mapAvailabilityToStatus(avail: ContactAvailability): JiraStatusCategory {
  if (avail === 'Confirmed') return 'done';
  if (avail === 'On Hold' || avail === 'Pending Deal Memo') return 'inprogress';
  return 'todo';
}

export function serializeContactToModuleRecord(
  contact: PlanContactItem,
  actorLabel?: string
): ModuleRecord {
  const subtitleParts = [
    contact.department,
    contact.characterName ? `as ${contact.characterName}` : '',
    contact.email || '',
    contact.phone || '',
  ].filter(Boolean);

  return {
    id: contact.id,
    projectId: contact.projectId,
    category: 'Project Contacts',
    title: contact.role ? `${contact.name} — ${contact.role}` : contact.name,
    subtitle: subtitleParts.join(' · ') || contact.department,
    details: JSON.stringify({
      __planType: CONTACT_PAYLOAD_MARKER,
      ...contact,
    }),
    status: mapAvailabilityToStatus(contact.availability),
    updatedAt: contact.updatedAt || new Date().toLocaleDateString(),
    lastEditedBy: actorLabel || contact.lastEditedBy,
  };
}

export function parseContactsFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): PlanContactItem[] {
  return records
    .filter((r) => r && r.projectId === projectId && r.category === 'Project Contacts')
    .map((r): PlanContactItem => {
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__planType === CONTACT_PAYLOAD_MARKER) {
          return {
            id: r.id,
            projectId,
            name: String(parsed.name || r.title || 'Unnamed Contact'),
            role: String(parsed.role || ''),
            department: CONTACT_DEPARTMENTS.includes(parsed.department)
              ? parsed.department
              : 'Production',
            characterName: parsed.characterName ? String(parsed.characterName) : undefined,
            agencyOrCompany: parsed.agencyOrCompany ? String(parsed.agencyOrCompany) : undefined,
            phone: String(parsed.phone || ''),
            email: String(parsed.email || ''),
            availability: CONTACT_AVAILABILITY_OPTIONS.includes(parsed.availability)
              ? parsed.availability
              : 'Confirmed',
            unavailableDates: Array.isArray(parsed.unavailableDates)
              ? parsed.unavailableDates.map(String)
              : [],
            dayRate: parsed.dayRate ? String(parsed.dayRate) : undefined,
            callTimeNote: parsed.callTimeNote ? String(parsed.callTimeNote) : undefined,
            emergencyContact: parsed.emergencyContact ? String(parsed.emergencyContact) : undefined,
            dietaryNotes: parsed.dietaryNotes ? String(parsed.dietaryNotes) : undefined,
            wardrobeSizes: parsed.wardrobeSizes ? String(parsed.wardrobeSizes) : undefined,
            notes: parsed.notes ? String(parsed.notes) : undefined,
            linkedTeamUserId: parsed.linkedTeamUserId ? String(parsed.linkedTeamUserId) : undefined,
            source: parsed.source || 'manual',
            updatedAt: r.updatedAt || 'Active',
            lastEditedBy: r.lastEditedBy,
          };
        }
      } catch {
        // Legacy plain-text seed record fallback
      }

      const [rawName, rawRole] = String(r.title || '').split(/\s+[—–-]\s+/);
      const emailMatch = `${r.subtitle} ${r.details}`.match(
        /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
      );
      const phoneMatch = `${r.subtitle} ${r.details}`.match(/(\+?\d[\d\s\-()]{7,}\d)/);
      const availability: ContactAvailability =
        r.status === 'done'
          ? 'Confirmed'
          : r.status === 'inprogress'
          ? 'On Hold'
          : 'Pending Deal Memo';

      return {
        id: r.id,
        projectId,
        name: (rawName || r.title || 'Contact').trim(),
        role: (rawRole || 'Crew Member').trim(),
        department: inferDepartmentFromText(`${r.title} ${r.subtitle}`),
        phone: phoneMatch ? phoneMatch[1].trim() : '',
        email: emailMatch ? emailMatch[0].trim() : '',
        availability,
        unavailableDates: [],
        callTimeNote: r.details || '',
        notes: r.details || '',
        source: 'legacy',
        updatedAt: r.updatedAt || 'Active',
        lastEditedBy: r.lastEditedBy,
      };
    });
}

/**
 * Extracts unique Cast characters from Script Breakdown docs and builds PlanContactItems
 * without duplicating characters/names already present in `existingContacts`.
 */
export function importCastFromBreakdowns(
  breakdowns: ProjectBreakdownDocument[],
  existingContacts: PlanContactItem[],
  projectId: string,
  actorLabel: string
): PlanContactItem[] {
  const existingKeys = new Set<string>();
  existingContacts.forEach((c) => {
    if (c.characterName) existingKeys.add(c.characterName.trim().toLowerCase());
    if (c.department === 'Cast' && c.name) existingKeys.add(c.name.trim().toLowerCase());
  });

  const created: PlanContactItem[] = [];
  const addedKeys = new Set<string>();

  for (const bd of breakdowns) {
    for (const scene of bd.scenes || []) {
      for (const el of scene.elements || []) {
        if (el.category !== 'cast') continue;
        const cleanChar = String(el.name || '').trim();
        if (!cleanChar) continue;
        const key = cleanChar.toLowerCase();
        if (existingKeys.has(key) || addedKeys.has(key)) continue;
        addedKeys.add(key);

        created.push({
          id: `contact-cast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          projectId,
          name: cleanChar,
          role: 'Cast / Actor (TBD)',
          department: 'Cast',
          characterName: cleanChar,
          phone: '',
          email: '',
          availability: 'Pending Deal Memo',
          unavailableDates: [],
          notes: `Imported from Script Breakdown "${bd.screenplayName}". Assign actor name, phone, and wardrobe sizes.`,
          source: 'breakdown_cast',
          updatedAt: new Date().toLocaleDateString(),
          lastEditedBy: actorLabel,
        });
      }
    }
  }

  return created;
}

/**
 * Imports active studio team members into Project Contacts without duplicating existing contacts.
 */
export function importTeamUsersToContacts(
  teamUsers: TeamUserAccount[],
  existingContacts: PlanContactItem[],
  projectId: string,
  actorLabel: string
): PlanContactItem[] {
  const existingUserIds = new Set(
    existingContacts.map((c) => c.linkedTeamUserId).filter(Boolean)
  );
  const existingEmails = new Set(
    existingContacts
      .map((c) => c.email.trim().toLowerCase())
      .filter(Boolean)
  );
  const existingNames = new Set(
    existingContacts.map((c) => c.name.trim().toLowerCase()).filter(Boolean)
  );

  const created: PlanContactItem[] = [];
  for (const user of teamUsers) {
    if (user.status !== 'active') continue;
    if (existingUserIds.has(user.userId)) continue;
    if (user.email && existingEmails.has(user.email.trim().toLowerCase())) continue;
    if (existingNames.has(user.displayName.trim().toLowerCase())) continue;

    created.push({
      id: `contact-team-${user.userId}-${Date.now().toString(36)}`,
      projectId,
      name: user.displayName,
      role: user.role || 'Team Member',
      department: inferDepartmentFromText(user.role || ''),
      phone: '',
      email: user.email || '',
      availability: 'Confirmed',
      unavailableDates: [],
      linkedTeamUserId: user.userId,
      notes: `Imported from Studio Team (${user.userId}).`,
      source: 'studio_team',
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    });
  }
  return created;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. CALENDARS MODEL, CROSS-MODULE SYNC & CONFLICT DETECTION
 * ═══════════════════════════════════════════════════════════════════════════ */

export const CALENDAR_EVENT_TYPES = [
  'Pre-Prod Milestone',
  'Table Read',
  'Casting & Audition',
  'Location Scout',
  'Rehearsal',
  'Camera & Tech Test',
  'Equipment Pickup',
  'Shoot Day',
  'Wrap & Delivery',
] as const;

export type CalendarEventType = (typeof CALENDAR_EVENT_TYPES)[number];

export interface PlanCalendarEvent {
  id: string;
  projectId: string;
  title: string;
  eventType: CalendarEventType;
  date: string; // YYYY-MM-DD
  endDate?: string; // optional YYYY-MM-DD
  startTime?: string; // e.g. '09:00'
  endTime?: string; // e.g. '17:00'
  location?: string;
  assignedContactIds: string[];
  linkedScenes?: string[];
  notes?: string;
  status: JiraStatusCategory;
  updatedAt: string;
  lastEditedBy?: string;
}

export interface CalendarDisplayEvent {
  id: string;
  source: 'custom' | 'stripboard' | 'task';
  title: string;
  subtitle: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  location?: string;
  categoryLabel: string;
  color: string;
  bgColor: string;
  borderColor: string;
  assignedContactIds: string[];
  assignedNames: string[];
  notes?: string;
  priority?: 'High' | 'Medium' | 'Low';
  status?: JiraStatusCategory;
  customEvent?: PlanCalendarEvent;
  stripboardDayNumber?: number;
  taskId?: string;
}

export interface CalendarConflictWarning {
  id: string;
  date: string;
  contactId: string;
  contactName: string;
  reason: 'double_booked' | 'unavailable_status' | 'unavailable_date';
  eventTitles: string[];
  message: string;
}

export interface CalendarLayerToggles {
  customMilestones: boolean;
  stripboardShootDays: boolean;
  taskDeadlines: boolean;
}

export function getCalendarEventColor(eventType: CalendarEventType): {
  color: string;
  bgColor: string;
  borderColor: string;
} {
  switch (eventType) {
    case 'Shoot Day':
      return { color: '#006644', bgColor: '#E3FCEF', borderColor: '#ABF5D1' };
    case 'Location Scout':
    case 'Camera & Tech Test':
      return { color: '#0052CC', bgColor: '#DEEBFF', borderColor: '#B3D4FF' };
    case 'Casting & Audition':
    case 'Table Read':
    case 'Rehearsal':
      return { color: '#403294', bgColor: '#EAE6FF', borderColor: '#C0B6F2' };
    case 'Equipment Pickup':
      return { color: '#974F0C', bgColor: '#FFFAE6', borderColor: '#FFE380' };
    case 'Wrap & Delivery':
      return { color: '#BF2600', bgColor: '#FFEBE6', borderColor: '#FFBDAD' };
    case 'Pre-Prod Milestone':
    default:
      return { color: '#0747A6', bgColor: '#E9F2FF', borderColor: '#CCE0FF' };
  }
}

export function toIsoDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isValidIsoDate(val?: string): boolean {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val.trim()));
}

export function serializeCalendarEventToModuleRecord(
  ev: PlanCalendarEvent,
  actorLabel?: string
): ModuleRecord {
  const subtitleParts = [
    ev.date,
    ev.startTime ? `${ev.startTime}${ev.endTime ? `–${ev.endTime}` : ''}` : '',
    ev.location || '',
  ].filter(Boolean);

  return {
    id: ev.id,
    projectId: ev.projectId,
    category: 'Calendars',
    title: ev.title,
    subtitle: subtitleParts.join(' · ') || ev.eventType,
    details: JSON.stringify({
      __planType: CALENDAR_PAYLOAD_MARKER,
      ...ev,
    }),
    status: ev.status || 'todo',
    updatedAt: ev.updatedAt || new Date().toLocaleDateString(),
    lastEditedBy: actorLabel || ev.lastEditedBy,
  };
}

export function parseCalendarEventsFromModuleRecords(
  records: ModuleRecord[],
  projectId: string,
  fallbackDateIso: string = toIsoDateString(new Date())
): PlanCalendarEvent[] {
  return records
    .filter((r) => r && r.projectId === projectId && r.category === 'Calendars')
    .map((r): PlanCalendarEvent => {
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__planType === CALENDAR_PAYLOAD_MARKER) {
          return {
            id: r.id,
            projectId,
            title: String(parsed.title || r.title || 'Production Event'),
            eventType: CALENDAR_EVENT_TYPES.includes(parsed.eventType)
              ? parsed.eventType
              : 'Pre-Prod Milestone',
            date: isValidIsoDate(parsed.date) ? parsed.date : fallbackDateIso,
            endDate: isValidIsoDate(parsed.endDate) ? parsed.endDate : undefined,
            startTime: parsed.startTime ? String(parsed.startTime) : undefined,
            endTime: parsed.endTime ? String(parsed.endTime) : undefined,
            location: parsed.location ? String(parsed.location) : undefined,
            assignedContactIds: Array.isArray(parsed.assignedContactIds)
              ? parsed.assignedContactIds.map(String)
              : [],
            linkedScenes: Array.isArray(parsed.linkedScenes)
              ? parsed.linkedScenes.map(String)
              : [],
            notes: parsed.notes ? String(parsed.notes) : undefined,
            status: parsed.status || r.status || 'todo',
            updatedAt: r.updatedAt || 'Synced',
            lastEditedBy: r.lastEditedBy,
          };
        }
      } catch {
        // Legacy plain-text seed record fallback
      }

      const isoMatch = `${r.subtitle} ${r.details}`.match(/\b(\d{4}-\d{2}-\d{2})\b/);
      return {
        id: r.id,
        projectId,
        title: r.title || 'Production Milestone',
        eventType: /shoot|principal/i.test(r.title) ? 'Shoot Day' : 'Pre-Prod Milestone',
        date: isoMatch ? isoMatch[1] : fallbackDateIso,
        location: r.subtitle || '',
        assignedContactIds: [],
        linkedScenes: [],
        notes: r.details || '',
        status: r.status || 'inprogress',
        updatedAt: r.updatedAt || 'Synced',
        lastEditedBy: r.lastEditedBy,
      };
    });
}

function addDaysToIso(baseIso: string, daysOffset: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + daysOffset);
  return toIsoDateString(dt);
}

/**
 * Merges Custom Calendar Events + Stripboard Shoot Days + Project Task Deadlines
 * and detects Cast/Crew scheduling conflicts.
 */
export function buildMergedCalendarItems(params: {
  customEvents: PlanCalendarEvent[];
  breakdowns: ProjectBreakdownDocument[];
  tasks: StudioTask[];
  contacts: PlanContactItem[];
  layers: CalendarLayerToggles;
  anchorTodayIso?: string;
}): {
  items: CalendarDisplayEvent[];
  conflicts: CalendarConflictWarning[];
} {
  const {
    customEvents,
    breakdowns,
    tasks,
    contacts,
    layers,
    anchorTodayIso = toIsoDateString(new Date()),
  } = params;

  const contactMap = new Map<string, PlanContactItem>();
  contacts.forEach((c) => contactMap.set(c.id, c));

  const items: CalendarDisplayEvent[] = [];

  // 1. Custom Milestones & Pre-Prod Events
  if (layers.customMilestones) {
    for (const ev of customEvents) {
      const palette = getCalendarEventColor(ev.eventType);
      const assignedNames = (ev.assignedContactIds || [])
        .map((cid) => contactMap.get(cid)?.name)
        .filter((n): n is string => Boolean(n));

      items.push({
        id: ev.id,
        source: 'custom',
        title: ev.title,
        subtitle: [
          ev.eventType,
          ev.startTime ? `${ev.startTime}${ev.endTime ? `–${ev.endTime}` : ''}` : '',
          ev.location || '',
        ]
          .filter(Boolean)
          .join(' · '),
        date: ev.date,
        startTime: ev.startTime,
        endTime: ev.endTime,
        location: ev.location,
        categoryLabel: ev.eventType,
        color: palette.color,
        bgColor: palette.bgColor,
        borderColor: palette.borderColor,
        assignedContactIds: ev.assignedContactIds || [],
        assignedNames,
        notes: ev.notes,
        status: ev.status,
        customEvent: ev,
      });
    }
  }

  // 2. Stripboard Shoot Days (auto-pulled from Breakdown)
  if (layers.stripboardShootDays) {
    for (const bd of breakdowns) {
      const sceneMap = new Map((bd.scenes || []).map((s) => [s.id, s]));
      (bd.shootDays || []).forEach((day, idx) => {
        const dayScenes = (day.sceneIds || [])
          .map((sid) => sceneMap.get(sid))
          .filter((s): s is NonNullable<typeof s> => Boolean(s));
        const totalEighths = dayScenes.reduce((acc, s) => acc + (s.pageEighths || 1), 0);
        const primaryLoc =
          day.locationHeader ||
          dayScenes[0]?.location ||
          'Location TBD';
        const dateIso = isValidIsoDate(day.shootDate)
          ? day.shootDate!
          : addDaysToIso(anchorTodayIso, idx + 1);

        // Match cast characters on this shoot day against Project Contacts for conflict detection
        const castNamesOnDay = new Set<string>();
        dayScenes.forEach((sc) => {
          (sc.elements || []).forEach((el) => {
            if (el.category === 'cast' && el.name) {
              castNamesOnDay.add(el.name.trim().toLowerCase());
            }
          });
        });
        const matchedContacts = contacts.filter(
          (c) =>
            c.department === 'Cast' &&
            ((c.characterName && castNamesOnDay.has(c.characterName.trim().toLowerCase())) ||
              castNamesOnDay.has(c.name.trim().toLowerCase()))
        );

        items.push({
          id: `stripboard-${bd.id}-${day.id}`,
          source: 'stripboard',
          title: `Shoot Day ${day.dayNumber}${day.label && day.label !== `Day ${day.dayNumber}` ? ` · ${day.label}` : ''}`,
          subtitle: `${dayScenes.length} scene${dayScenes.length === 1 ? '' : 's'} (${formatPageEighths(totalEighths)} pgs) · ${primaryLoc}`,
          date: dateIso,
          startTime: '07:00',
          location: primaryLoc,
          categoryLabel: 'Stripboard Shoot Day',
          color: '#006644',
          bgColor: '#E3FCEF',
          borderColor: '#57D9A3',
          assignedContactIds: matchedContacts.map((c) => c.id),
          assignedNames: matchedContacts.map((c) => c.name),
          notes: `Synced from "${bd.screenplayName}" Stripboard. Scenes: ${dayScenes.map((s) => `Sc ${s.sceneNumber}`).join(', ') || 'None assigned yet'}.`,
          stripboardDayNumber: day.dayNumber,
        });
      });
    }
  }

  // 3. Project Task Deadlines (auto-pulled from Tasks)
  if (layers.taskDeadlines) {
    for (const task of tasks) {
      if (!isValidIsoDate(task.dueDate)) continue;
      const isDone = task.status === 'done';
      items.push({
        id: `task-cal-${task.id}`,
        source: 'task',
        title: `${task.key}: ${task.title}`,
        subtitle: `${task.module} · ${task.priority} Priority · ${task.assignee || 'Unassigned'}`,
        date: task.dueDate,
        categoryLabel: isDone ? 'Completed Task' : 'Task Deadline',
        color: isDone ? '#42526E' : task.priority === 'High' ? '#BF2600' : '#974F0C',
        bgColor: isDone ? '#F4F5F7' : task.priority === 'High' ? '#FFEBE6' : '#FFFAE6',
        borderColor: isDone ? '#DFE1E6' : task.priority === 'High' ? '#FFBDAD' : '#FFE380',
        assignedContactIds: [],
        assignedNames: task.assignee ? [task.assignee] : [],
        notes: task.description,
        priority: task.priority,
        status: task.status,
        taskId: task.id,
      });
    }
  }

  // Sort chronologically by date, then startTime, then title
  items.sort((a, b) => {
    const dCmp = a.date.localeCompare(b.date);
    if (dCmp !== 0) return dCmp;
    const tCmp = (a.startTime || '99:99').localeCompare(b.startTime || '99:99');
    if (tCmp !== 0) return tCmp;
    return a.title.localeCompare(b.title);
  });

  // 4. Conflict detection across contacts & dates
  const conflicts: CalendarConflictWarning[] = [];
  const bookingsByDateAndContact = new Map<string, CalendarDisplayEvent[]>();

  for (const item of items) {
    for (const contactId of item.assignedContactIds) {
      const contact = contactMap.get(contactId);
      if (!contact) continue;

      if (contact.availability === 'Unavailable') {
        conflicts.push({
          id: `conflict-unavail-${item.date}-${contactId}-${item.id}`,
          date: item.date,
          contactId,
          contactName: contact.name,
          reason: 'unavailable_status',
          eventTitles: [item.title],
          message: `${contact.name} is marked Unavailable but scheduled for "${item.title}" on ${item.date}.`,
        });
      } else if ((contact.unavailableDates || []).includes(item.date)) {
        conflicts.push({
          id: `conflict-date-${item.date}-${contactId}-${item.id}`,
          date: item.date,
          contactId,
          contactName: contact.name,
          reason: 'unavailable_date',
          eventTitles: [item.title],
          message: `${contact.name} has ${item.date} blocked as unavailable ("${item.title}").`,
        });
      }

      const key = `${item.date}::${contactId}`;
      const list = bookingsByDateAndContact.get(key) || [];
      list.push(item);
      bookingsByDateAndContact.set(key, list);
    }
  }

  bookingsByDateAndContact.forEach((events, key) => {
    if (events.length < 2) return;
    const [date, contactId] = key.split('::');
    const contact = contactMap.get(contactId);
    const titles = events.map((e) => e.title);
    conflicts.push({
      id: `conflict-double-${date}-${contactId}`,
      date,
      contactId,
      contactName: contact?.name || 'Contact',
      reason: 'double_booked',
      eventTitles: titles,
      message: `${contact?.name || 'Contact'} is double-booked on ${date}: ${titles.join(' & ')}.`,
    });
  });

  return { items, conflicts };
}

/**
 * Generates a 42-day (6-week) calendar grid starting on Sunday for a given year and 0-based month.
 */
export function getMonthGridDays(
  year: number,
  monthIndex: number
): Array<{ iso: string; dayNumber: number; inCurrentMonth: boolean }> {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startDow = firstOfMonth.getDay(); // 0=Sun
  const startDate = new Date(year, monthIndex, 1 - startDow);
  const cells: Array<{ iso: string; dayNumber: number; inCurrentMonth: boolean }> = [];

  for (let i = 0; i < 42; i++) {
    const dt = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );
    cells.push({
      iso: toIsoDateString(dt),
      dayNumber: dt.getDate(),
      inCurrentMonth: dt.getMonth() === monthIndex,
    });
  }
  return cells;
}

/**
 * Generates the 7 days (Sun–Sat) of the week containing `anchorIsoDate`.
 */
export function getWeekDays(
  anchorIsoDate: string
): Array<{ iso: string; dayNumber: number; weekdayShort: string }> {
  const [y, m, d] = anchorIsoDate.split('-').map(Number);
  const anchor = new Date(y, (m || 1) - 1, d || 1);
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - anchor.getDay());
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return {
      iso: toIsoDateString(dt),
      dayNumber: dt.getDate(),
      weekdayShort: names[dt.getDay()],
    };
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. MEDIA LIBRARY MODEL & HELPERS
 * ═══════════════════════════════════════════════════════════════════════════ */

export const MEDIA_CATEGORIES = [
  'Location Scouts',
  'Casting & Wardrobe',
  'Props & Set Design',
  'Contracts & Releases',
  'Audio / Music Refs',
  'Mood & Stills',
  'General Files',
] as const;

export type MediaCategory = (typeof MEDIA_CATEGORIES)[number];

export const MEDIA_APPROVAL_STATUSES = [
  'Draft',
  'In Review',
  'Approved',
  'Final',
] as const;

export type MediaApprovalStatus = (typeof MEDIA_APPROVAL_STATUSES)[number];

export type MediaAssetKind = 'image' | 'video_link' | 'document_link' | 'audio_link';

export interface PlanMediaAsset {
  id: string;
  projectId: string;
  title: string;
  category: MediaCategory;
  kind: MediaAssetKind;
  /** Data URL (preview thumbnail / small file) or external Google Drive / YouTube / Vimeo / Dropbox URL */
  url: string;
  thumbnailUrl?: string;
  fileMeta?: string; // e.g. 'JPEG · 1920x1080' or 'Google Drive Link'
  linkedScenes: string[];
  tags: string[];
  approvalStatus: MediaApprovalStatus;
  notes?: string;
  updatedAt: string;
  lastEditedBy?: string;
  /** File Explorer & Google Drive extensions (100% backward-compatible) */
  folderPath?: string; // e.g. 'Location Scouts/Warehouse'
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  fileType?:
    | 'image'
    | 'video'
    | 'audio'
    | 'pdf'
    | 'document'
    | 'spreadsheet'
    | 'script'
    | 'archive'
    | 'link'
    | 'other';
  starred?: boolean;
  storageProvider?: 'google-drive' | 'local-vault' | 'external-link';
  driveFileId?: string;
  driveFolderId?: string;
  driveWebViewLink?: string;
  localVaultKey?: string;
  updatedAtIso?: string;
}

function mapApprovalToStatus(approval: MediaApprovalStatus): JiraStatusCategory {
  if (approval === 'Approved' || approval === 'Final') return 'done';
  if (approval === 'In Review') return 'inprogress';
  return 'todo';
}

export function detectMediaAssetKind(url: string, title = ''): MediaAssetKind {
  const combined = `${url} ${title}`.toLowerCase();
  if (url.startsWith('data:image/') || /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(combined)) {
    return 'image';
  }
  if (/youtube\.com|youtu\.be|vimeo\.com|\.(mp4|mov|webm|mkv)(\?|$)/i.test(combined)) {
    return 'video_link';
  }
  if (/soundcloud\.com|spotify\.com|\.(mp3|wav|m4a|aac|flac)(\?|$)/i.test(combined)) {
    return 'audio_link';
  }
  return 'document_link';
}

export function serializeMediaAssetToModuleRecord(
  asset: PlanMediaAsset,
  actorLabel?: string
): ModuleRecord {
  const subtitleParts = [
    asset.category,
    asset.approvalStatus,
    asset.linkedScenes.length ? `Sc ${asset.linkedScenes.join(', ')}` : '',
    asset.fileMeta || '',
  ].filter(Boolean);

  return {
    id: asset.id,
    projectId: asset.projectId,
    category: 'Media Library',
    title: asset.title,
    subtitle: subtitleParts.join(' · ') || asset.category,
    details: JSON.stringify({
      __planType: MEDIA_PAYLOAD_MARKER,
      ...asset,
    }),
    status: mapApprovalToStatus(asset.approvalStatus),
    updatedAt: asset.updatedAt || new Date().toLocaleDateString(),
    lastEditedBy: actorLabel || asset.lastEditedBy,
  };
}

export function parseMediaAssetsFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): PlanMediaAsset[] {
  return records
    .filter((r) => {
      if (!r || r.projectId !== projectId || r.category !== 'Media Library') return false;
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__planType === 'plan_media_folder_v1') return false;
      } catch {
        // Not JSON; keep as legacy asset
      }
      return true;
    })
    .map((r): PlanMediaAsset => {
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__planType === MEDIA_PAYLOAD_MARKER) {
          return {
            id: r.id,
            projectId,
            title: String(parsed.title || r.title || 'Untitled Asset'),
            category: MEDIA_CATEGORIES.includes(parsed.category)
              ? parsed.category
              : 'General Files',
            kind: parsed.kind || detectMediaAssetKind(parsed.url || '', parsed.title || r.title),
            url: String(parsed.url || ''),
            thumbnailUrl: parsed.thumbnailUrl ? String(parsed.thumbnailUrl) : undefined,
            fileMeta: parsed.fileMeta ? String(parsed.fileMeta) : undefined,
            linkedScenes: Array.isArray(parsed.linkedScenes)
              ? parsed.linkedScenes.map(String)
              : [],
            tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
            approvalStatus: MEDIA_APPROVAL_STATUSES.includes(parsed.approvalStatus)
              ? parsed.approvalStatus
              : 'Draft',
            notes: parsed.notes ? String(parsed.notes) : undefined,
            updatedAt: r.updatedAt || 'Today',
            lastEditedBy: r.lastEditedBy,
            folderPath:
              typeof parsed.folderPath === 'string' ? parsed.folderPath : undefined,
            fileName: parsed.fileName ? String(parsed.fileName) : undefined,
            mimeType: parsed.mimeType ? String(parsed.mimeType) : undefined,
            fileSizeBytes:
              typeof parsed.fileSizeBytes === 'number' ? parsed.fileSizeBytes : undefined,
            fileType: parsed.fileType || undefined,
            starred: Boolean(parsed.starred),
            storageProvider: parsed.storageProvider || undefined,
            driveFileId: parsed.driveFileId ? String(parsed.driveFileId) : undefined,
            driveFolderId: parsed.driveFolderId ? String(parsed.driveFolderId) : undefined,
            driveWebViewLink: parsed.driveWebViewLink
              ? String(parsed.driveWebViewLink)
              : undefined,
            localVaultKey: parsed.localVaultKey ? String(parsed.localVaultKey) : undefined,
            updatedAtIso: parsed.updatedAtIso ? String(parsed.updatedAtIso) : undefined,
          };
        }
      } catch {
        // Legacy seed record fallback
      }

      const approvalStatus: MediaApprovalStatus =
        r.status === 'done'
          ? 'Approved'
          : r.status === 'inprogress'
          ? 'In Review'
          : 'Draft';

      return {
        id: r.id,
        projectId,
        title: r.title || 'Media File',
        category: /vfx|previs|mood|still/i.test(`${r.title} ${r.subtitle}`)
          ? 'Mood & Stills'
          : /location|scout/i.test(`${r.title} ${r.subtitle}`)
          ? 'Location Scouts'
          : /cast|wardrobe|costume/i.test(`${r.title} ${r.subtitle}`)
          ? 'Casting & Wardrobe'
          : 'General Files',
        kind: detectMediaAssetKind('', r.title),
        url: '',
        fileMeta: r.subtitle || '',
        linkedScenes: [],
        tags: [],
        approvalStatus,
        notes: r.details || '',
        updatedAt: r.updatedAt || 'Synced',
        lastEditedBy: r.lastEditedBy,
      };
    });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 4. PRE-PRODUCTION TASK TEMPLATES & BREAKDOWN AUTO-GENERATOR
 * ═══════════════════════════════════════════════════════════════════════════ */

export interface PreProdTaskTemplatePack {
  id: string;
  name: string;
  description: string;
  items: Array<{
    title: string;
    module: StudioTask['module'];
    priority: StudioTask['priority'];
    offsetDays: number;
    description: string;
  }>;
}

export const PREPROD_TASK_TEMPLATES: PreProdTaskTemplatePack[] = [
  {
    id: 'preprod-essentials',
    name: 'Pre-Prod Essentials',
    description: 'Core producer lock checklist before principal photography',
    items: [
      {
        title: 'Lock shooting script & distribute revision draft',
        module: 'Write',
        priority: 'High',
        offsetDays: 2,
        description: 'Confirm locked scene numbers and distribute latest draft to HODs.',
      },
      {
        title: 'Finalize stripboard shooting schedule & day-out-of-days',
        module: 'Breakdown',
        priority: 'High',
        offsetDays: 4,
        description: 'Confirm shoot day sequence, turnaround hours, and cast holds.',
      },
      {
        title: 'Complete master crew & cast contact sheet with emergency details',
        module: 'Plan',
        priority: 'Medium',
        offsetDays: 5,
        description: 'Verify phone numbers, deal memos, and dietary requirements.',
      },
      {
        title: 'Sign off safety & production insurance binders',
        module: 'Plan',
        priority: 'High',
        offsetDays: 6,
        description: 'Confirm permits, liability coverage, and on-set medic details.',
      },
    ],
  },
  {
    id: 'casting-rehearsals',
    name: 'Casting & Rehearsals',
    description: 'Principal cast lock, wardrobe fittings, and table read',
    items: [
      {
        title: 'Finalize principal cast callbacks & deal memos',
        module: 'Plan',
        priority: 'High',
        offsetDays: 3,
        description: 'Confirm dates, day rates, and availability holds in Project Contacts.',
      },
      {
        title: 'Schedule full-cast table read & director blocking notes',
        module: 'Plan',
        priority: 'Medium',
        offsetDays: 5,
        description: 'Add Table Read event to Production Calendar and share sides.',
      },
      {
        title: 'Complete wardrobe & HMU look tests for lead characters',
        module: 'Visualize',
        priority: 'Medium',
        offsetDays: 7,
        description: 'Upload approved reference photos to Media Library -> Casting & Wardrobe.',
      },
    ],
  },
  {
    id: 'location-scouting',
    name: 'Location Scouting',
    description: 'Scout photos, tech recce, power/parking, and film permits',
    items: [
      {
        title: 'Upload location scout photos & sun-path notes to Media Library',
        module: 'Plan',
        priority: 'High',
        offsetDays: 3,
        description: 'Tag each scout photo with its matching scene numbers.',
      },
      {
        title: 'Conduct HOD technical scout (Director, DP, Sound, Gaffer)',
        module: 'Plan',
        priority: 'High',
        offsetDays: 5,
        description: 'Confirm generator access, basecamp parking, and audio floor.',
      },
      {
        title: 'Secure signed location releases & municipal shooting permits',
        module: 'Shoot',
        priority: 'High',
        offsetDays: 7,
        description: 'Archive signed PDFs in Media Library -> Contracts & Releases.',
      },
    ],
  },
  {
    id: 'camera-gear-prep',
    name: 'Camera & Gear Prep',
    description: 'Lens tests, grip/lighting packages, and DIT workflow',
    items: [
      {
        title: 'Review Shot List lens & rig requirements with rental house',
        module: 'Visualize',
        priority: 'High',
        offsetDays: 4,
        description: 'Cross-check anamorphic/prime lens list, dollies, and special rigs.',
      },
      {
        title: 'Run camera, LUT & sound timecode checkout test day',
        module: 'Plan',
        priority: 'High',
        offsetDays: 6,
        description: 'Verify camera mags, wireless focus, and dual-backup DIT drives.',
      },
      {
        title: 'Confirm equipment truck pickup & return schedule on Calendar',
        module: 'Shoot',
        priority: 'Medium',
        offsetDays: 7,
        description: 'Add Equipment Pickup milestone and assign rental vendor contact.',
      },
    ],
  },
  {
    id: 'wrap-delivery',
    name: 'Wrap & Delivery',
    description: 'Daily backups, gear returns, and post handoff checklist',
    items: [
      {
        title: 'Verify LTO / dual-drive camera & sound dailies checksums',
        module: 'Shoot',
        priority: 'High',
        offsetDays: 10,
        description: 'Confirm 3-2-1 backup integrity before wiping media cards.',
      },
      {
        title: 'Return all rented camera, lighting, wardrobe & prop items',
        module: 'Plan',
        priority: 'Medium',
        offsetDays: 12,
        description: 'Collect vendor check-in receipts and close loss/damage reports.',
      },
      {
        title: 'Sync final organized workspace backup to Google Drive',
        module: 'Plan',
        priority: 'Medium',
        offsetDays: 14,
        description: 'Archive locked scripts, breakdowns, contacts, and media index.',
      },
    ],
  },
];

export function buildTemplateTasksForProject(params: {
  templateId: string;
  project: Project;
  existingTasks: StudioTask[];
  defaultAssignee: string;
  actorLabel: string;
  anchorDateIso?: string;
}): StudioTask[] {
  const {
    templateId,
    project,
    existingTasks,
    defaultAssignee,
    actorLabel,
    anchorDateIso = toIsoDateString(new Date()),
  } = params;

  const pack = PREPROD_TASK_TEMPLATES.find((p) => p.id === templateId);
  if (!pack) return [];

  const existingTitles = new Set(
    existingTasks
      .filter((t) => t.projectId === project.id)
      .map((t) => t.title.trim().toLowerCase())
  );

  const prefix = (project.initials || 'PRJ').toUpperCase();
  let seq = existingTasks.filter((t) => t.projectId === project.id).length + 1;

  const created: StudioTask[] = [];
  for (const item of pack.items) {
    if (existingTitles.has(item.title.trim().toLowerCase())) continue;
    created.push({
      id: `task-tpl-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 5)}`,
      key: `${prefix}-${seq}`,
      title: item.title,
      module: item.module,
      projectId: project.id,
      assignee: defaultAssignee || 'Unassigned',
      priority: item.priority,
      status: 'todo',
      dueDate: addDaysToIso(anchorDateIso, item.offsetDays),
      description: item.description,
      lastEditedBy: actorLabel,
    });
    seq += 1;
  }

  return created;
}

/**
 * Auto-creates pre-production tasks for unready Breakdown elements (Props, Wardrobe, Stunts, SFX, Vehicles, etc.)
 * without duplicating tasks already present on the project.
 */
export function buildBreakdownTasksForProject(params: {
  breakdowns: ProjectBreakdownDocument[];
  project: Project;
  existingTasks: StudioTask[];
  actorLabel: string;
  anchorDateIso?: string;
}): StudioTask[] {
  const {
    breakdowns,
    project,
    existingTasks,
    actorLabel,
    anchorDateIso = toIsoDateString(new Date()),
  } = params;

  const existingTitles = new Set(
    existingTasks
      .filter((t) => t.projectId === project.id)
      .map((t) => t.title.trim().toLowerCase())
  );

  const prefix = (project.initials || 'PRJ').toUpperCase();
  let seq = existingTasks.filter((t) => t.projectId === project.id).length + 1;

  const seenElementKeys = new Set<string>();
  const created: StudioTask[] = [];

  for (const bd of breakdowns) {
    const metaByKey = bd.elementMetaByKey || {};
    for (const sc of bd.scenes || []) {
      for (const el of sc.elements || []) {
        const dedupKey = `${el.category}::${el.name.trim().toLowerCase()}`;
        const upperKey = `${el.category}::${el.name.trim().toUpperCase()}`;
        const meta = metaByKey[dedupKey] || metaByKey[upperKey];
        if (meta?.readiness === 'Confirmed' || meta?.readiness === 'On Set') continue;
        const spec = getBreakdownCategorySpec(el.category);
        if (seenElementKeys.has(dedupKey)) continue;
        seenElementKeys.add(dedupKey);

        const title = `[${spec.shortLabel}] Prepare "${el.name}"`;
        if (existingTitles.has(title.toLowerCase())) continue;

        created.push({
          id: `task-bd-plan-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 5)}`,
          key: `${prefix}-${seq}`,
          title,
          module: 'Breakdown',
          projectId: project.id,
          assignee: meta?.owner || spec.department,
          priority:
            el.category === 'stunts' || el.category === 'sfx' || el.category === 'vehicles'
              ? 'High'
              : 'Medium',
          status: meta?.readiness === 'Sourcing' ? 'inprogress' : 'todo',
          dueDate: addDaysToIso(anchorDateIso, 4),
          description: `Auto-generated from "${bd.screenplayName}" (Sc ${sc.sceneNumber} · ${spec.label}).${el.note || meta?.note ? ` Note: ${el.note || meta?.note}` : ''}`,
          lastEditedBy: actorLabel,
        });
        seq += 1;
      }
    }
  }

  return created;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 5. EXPORT BUILDERS (CSV, PRINTABLE PDF HTML, .ICS CALENDAR, MEDIA INDEX)
 * ═══════════════════════════════════════════════════════════════════════════ */

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildContactsCsv(contacts: PlanContactItem[]): string {
  const header = [
    'Name',
    'Role',
    'Department',
    'Character',
    'Availability',
    'Phone',
    'Email',
    'Day Rate',
    'Agency / Company',
    'Emergency Contact',
    'Dietary / Allergies',
    'Wardrobe Sizes',
    'Notes',
  ];
  const rows = [header.map(escapeCsv).join(',')];
  for (const c of contacts) {
    rows.push(
      [
        c.name,
        c.role,
        c.department,
        c.characterName || '',
        c.availability,
        c.phone,
        c.email,
        c.dayRate || '',
        c.agencyOrCompany || '',
        c.emergencyContact || '',
        c.dietaryNotes || '',
        c.wardrobeSizes || '',
        c.notes || '',
      ]
        .map(escapeCsv)
        .join(',')
    );
  }
  return rows.join('\n');
}

export function buildContactsPrintHtml(
  project: Project,
  contacts: PlanContactItem[]
): string {
  const grouped = new Map<ContactDepartment, PlanContactItem[]>();
  CONTACT_DEPARTMENTS.forEach((dept) => grouped.set(dept, []));
  contacts.forEach((c) => {
    const list = grouped.get(c.department) || [];
    list.push(c);
    grouped.set(c.department, list);
  });

  const sectionsHtml = CONTACT_DEPARTMENTS.map((dept) => {
    const list = grouped.get(dept) || [];
    if (list.length === 0) return '';
    const rows = list
      .map(
        (c) => `
      <tr>
        <td><strong>${escapeHtml(c.name)}</strong>${c.characterName ? `<br/><span class="muted">Character: ${escapeHtml(c.characterName)}</span>` : ''}</td>
        <td>${escapeHtml(c.role)}</td>
        <td>${escapeHtml(c.phone || '—')}</td>
        <td>${escapeHtml(c.email || '—')}</td>
        <td><span class="badge">${escapeHtml(c.availability)}</span></td>
        <td>${escapeHtml([c.dietaryNotes ? `Diet: ${c.dietaryNotes}` : '', c.emergencyContact ? `ICE: ${c.emergencyContact}` : '', c.notes || ''].filter(Boolean).join(' · ') || '—')}</td>
      </tr>`
      )
      .join('');
    return `
      <h3>${escapeHtml(dept)} (${list.length})</h3>
      <table>
        <thead>
          <tr><th>Name</th><th>Role</th><th>Phone</th><th>Email</th><th>Status</th><th>Notes</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(project.name)} — Crew &amp; Cast Contact Sheet</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #172B4D; margin: 28px; font-size: 12px; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0052CC; padding-bottom: 10px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 20px; }
    h3 { margin: 18px 0 6px; font-size: 13px; color: #0052CC; text-transform: uppercase; letter-spacing: 0.05em; }
    .muted { color: #5E6C84; font-size: 11px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { border: 1px solid #DFE1E6; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #F4F5F7; font-size: 11px; text-transform: uppercase; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; background: #DEEBFF; color: #0052CC; font-weight: 700; font-size: 10px; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${escapeHtml(project.name)} — Crew &amp; Cast Contact Sheet</h1>
      <div class="muted">${escapeHtml(project.type)} · ${contacts.length} Contacts</div>
    </div>
    <div class="muted">Generated ${escapeHtml(new Date().toLocaleDateString())}</div>
  </header>
  ${sectionsHtml || '<p>No contacts recorded yet.</p>'}
</body>
</html>`;
}

function escapeIcsText(text: string): string {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Generates an RFC 5545 .ics calendar file compatible with Google Calendar, Apple Calendar, and Outlook.
 */
export function buildCalendarIcs(
  project: Project,
  events: CalendarDisplayEvent[]
): string {
  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Film Studio Workspace//Production Calendar//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcsText(`${project.name} — Production Calendar`)}`,
  ];

  for (const ev of events) {
    if (!isValidIsoDate(ev.date)) continue;
    const dateCompact = ev.date.replace(/-/g, '');
    const nextDateCompact = addDaysToIso(ev.date, 1).replace(/-/g, '');
    const uid = `${ev.id.replace(/[^a-zA-Z0-9_-]/g, '')}@filmstudio.local`;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${nowStamp}`);
    if (ev.startTime && /^\d{2}:\d{2}$/.test(ev.startTime)) {
      const startCompact = `${dateCompact}T${ev.startTime.replace(':', '')}00`;
      const endCompact =
        ev.endTime && /^\d{2}:\d{2}$/.test(ev.endTime)
          ? `${dateCompact}T${ev.endTime.replace(':', '')}00`
          : `${dateCompact}T${String(Math.min(23, Number(ev.startTime.slice(0, 2)) + 2)).padStart(2, '0')}${ev.startTime.slice(3, 5)}00`;
      lines.push(`DTSTART:${startCompact}`);
      lines.push(`DTEND:${endCompact}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${dateCompact}`);
      lines.push(`DTEND;VALUE=DATE:${nextDateCompact}`);
    }
    lines.push(`SUMMARY:${escapeIcsText(`[${project.initials || 'FS'}] ${ev.title}`)}`);
    if (ev.location) {
      lines.push(`LOCATION:${escapeIcsText(ev.location)}`);
    }
    const descParts = [
      `Category: ${ev.categoryLabel}`,
      ev.subtitle,
      ev.assignedNames.length ? `Assigned: ${ev.assignedNames.join(', ')}` : '',
      ev.notes || '',
    ].filter(Boolean);
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildCalendarPrintHtml(
  project: Project,
  events: CalendarDisplayEvent[]
): string {
  const rows = events
    .map(
      (ev) => `
    <tr>
      <td style="white-space:nowrap;"><strong>${escapeHtml(ev.date)}</strong>${ev.startTime ? `<br/><span class="muted">${escapeHtml(ev.startTime)}${ev.endTime ? `–${escapeHtml(ev.endTime)}` : ''}</span>` : ''}</td>
      <td><span class="badge" style="background:${ev.bgColor};color:${ev.color};border:1px solid ${ev.borderColor};">${escapeHtml(ev.categoryLabel)}</span></td>
      <td><strong>${escapeHtml(ev.title)}</strong><div class="muted">${escapeHtml(ev.subtitle)}</div></td>
      <td>${escapeHtml(ev.location || '—')}</td>
      <td>${escapeHtml(ev.assignedNames.join(', ') || '—')}</td>
    </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(project.name)} — Production Calendar</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #172B4D; margin: 28px; font-size: 12px; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0052CC; padding-bottom: 10px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 20px; }
    .muted { color: #5E6C84; font-size: 11px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #DFE1E6; padding: 7px 9px; text-align: left; vertical-align: top; }
    th { background: #F4F5F7; font-size: 11px; text-transform: uppercase; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-weight: 700; font-size: 10px; white-space: nowrap; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${escapeHtml(project.name)} — Production Calendar</h1>
      <div class="muted">${escapeHtml(project.type)} · ${events.length} Scheduled Items</div>
    </div>
    <div class="muted">Generated ${escapeHtml(new Date().toLocaleDateString())}</div>
  </header>
  <table>
    <thead><tr><th>Date / Time</th><th>Layer</th><th>Event</th><th>Location</th><th>Cast / Crew</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5">No calendar items scheduled yet.</td></tr>'}</tbody>
  </table>
</body>
</html>`;
}

export function buildMediaLibraryIndexText(
  project: Project,
  assets: PlanMediaAsset[]
): string {
  const lines: string[] = [
    '========================================================================',
    `PROJECT: ${project.name.toUpperCase()} — MEDIA LIBRARY INDEX`,
    `Assets : ${assets.length}`,
    '========================================================================',
    '',
  ];
  for (const a of assets) {
    lines.push(`[${a.category}] ${a.title} (${a.approvalStatus})`);
    if (a.linkedScenes.length) lines.push(`  Scenes : Sc ${a.linkedScenes.join(', ')}`);
    if (a.tags.length) lines.push(`  Tags   : ${a.tags.join(', ')}`);
    if (a.fileMeta) lines.push(`  Meta   : ${a.fileMeta}`);
    if (a.url && !a.url.startsWith('data:')) lines.push(`  Link   : ${a.url}`);
    else if (a.url.startsWith('data:')) lines.push(`  Image  : Embedded in project_workspace.json`);
    if (a.notes) lines.push(`  Notes  : ${a.notes}`);
    lines.push('');
  }
  return lines.join('\n');
}
