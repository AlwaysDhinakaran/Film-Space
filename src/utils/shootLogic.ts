import type {
  JiraStatusCategory,
  ModuleRecord,
  Project,
  ProjectShotList,
} from './studioLogic';
import type {
  ProjectBreakdownDocument,
  StripboardShootDay,
} from './breakdownLogic';
import type { PlanContactItem } from './planLogic';

export type ShootTabId = 'call-sheets' | 'locations' | 'on-set-log' | 'dpr';

export const SHOOT_SUBMODULE_TITLES = [
  'Call Sheets',
  'Locations',
  'On-Set Log',
  'Daily Production Reports',
] as const;

export function mapSubModuleTitleToShootTab(title: string): ShootTabId {
  switch (title) {
    case 'Locations':
      return 'locations';
    case 'On-Set Log':
      return 'on-set-log';
    case 'Daily Production Reports':
      return 'dpr';
    case 'Call Sheets':
    default:
      return 'call-sheets';
  }
}

export function mapShootTabToSubModuleTitle(tab: ShootTabId): string {
  switch (tab) {
    case 'locations':
      return 'Locations';
    case 'on-set-log':
      return 'On-Set Log';
    case 'dpr':
      return 'Daily Production Reports';
    case 'call-sheets':
    default:
      return 'Call Sheets';
  }
}

const CALL_SHEET_MARKER = 'SHOOT_CALL_SHEET_V1';
const LOCATION_MARKER = 'SHOOT_LOCATION_V1';
const ON_SET_LOG_MARKER = 'SHOOT_ON_SET_LOG_V1';
const DPR_MARKER = 'SHOOT_DPR_V1';

export type CallSheetStatus = 'Draft' | 'Ready' | 'Distributed' | 'Wrapped';
export type ShootUnitName = 'Main Unit' | '2nd Unit' | 'Splinter Unit';
export type PersonCallStatus = 'Pending' | 'Notified' | 'Confirmed' | 'On Set';

export interface CallSheetSceneRow {
  id: string;
  sceneNumber: string;
  heading: string;
  intExt: string;
  timeOfDay: string;
  location: string;
  pageEighths: number;
  castNames: string[];
  estMinutes: number;
  notes?: string;
}

export interface CallSheetPersonCall {
  id: string;
  contactId?: string;
  name: string;
  role: string;
  department: string;
  phone?: string;
  email?: string;
  pickupTime?: string;
  hmuTime?: string;
  onSetTime: string;
  status: PersonCallStatus;
  notes?: string;
}

export interface CallSheetDepartmentNotes {
  camera: string;
  lightingGrip: string;
  artSet: string;
  wardrobeMakeup: string;
  sound: string;
  transportCatering: string;
}

export interface ShootCallSheet {
  id: string;
  projectId: string;
  dayNumber: number;
  title: string;
  shootDate: string; // YYYY-MM-DD
  status: CallSheetStatus;
  unit: ShootUnitName;
  generalCrewCall: string;
  shootCall: string;
  breakfastTime: string;
  lunchTime: string;
  estWrap: string;
  sunrise: string;
  sunset: string;
  weatherSummary: string;
  primaryLocationName: string;
  primaryLocationAddress: string;
  basecampParking: string;
  nearestHospital: string;
  safetyNotes: string;
  advanceScheduleNote: string;
  scenes: CallSheetSceneRow[];
  castCalls: CallSheetPersonCall[];
  crewCalls: CallSheetPersonCall[];
  departmentNotes: CallSheetDepartmentNotes;
  linkedBreakdownDayId?: string;
  updatedAt: string;
  lastEditedBy?: string;
}

export type LocationPermitStatus =
  | 'Scouting'
  | 'Hold'
  | 'Permit Pending'
  | 'Locked'
  | 'Wrapped';

export interface LocationTechScoutChecklist {
  electricity: boolean;
  soundChecked: boolean;
  sunPath: boolean;
  parkingVerified: boolean;
  washrooms: boolean;
  cellSignal: boolean;
}

export interface ShootLocationItem {
  id: string;
  projectId: string;
  name: string;
  address: string;
  mapsQuery: string;
  googleMapsUrl?: string;
  permitStatus: LocationPermitStatus;
  permitNumber?: string;
  permitExpiryDate?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  parkingBasecamp: string;
  powerAccess: string;
  soundNotes: string;
  generalNotes: string;
  linkedScenes: string[];
  linkedShootDays: number[];
  linkedMediaIds: string[];
  techScout: LocationTechScoutChecklist;
  updatedAt: string;
  lastEditedBy?: string;
}

export type OnSetShotStatus = 'Pending' | 'In Progress' | 'Shot' | 'Pickup Needed';

export interface OnSetShotTrackerItem {
  id: string;
  sceneNumber: string;
  shotNumber: string;
  heading: string;
  description: string;
  lens?: string;
  status: OnSetShotStatus;
  sourceShotListId?: string;
  sourceShotId?: string;
  continuityPhotoAssetId?: string;
  continuityPhotoUrl?: string;
  note?: string;
}

export interface OnSetTakeLog {
  id: string;
  slate: string;
  sceneNumber: string;
  shotNumber: string;
  takeNumber: number;
  lens: string;
  cameraRoll: string;
  soundRoll: string;
  circleTake: boolean;
  durationLabel?: string;
  continuityNote: string;
  photoAssetId?: string;
  photoUrl?: string;
  loggedAt: string;
  loggedBy?: string;
}

export interface ShootOnSetDayLog {
  id: string;
  projectId: string;
  dayNumber: number;
  title: string;
  shootDate: string;
  callSheetId?: string;
  shotItems: OnSetShotTrackerItem[];
  takes: OnSetTakeLog[];
  updatedAt: string;
  lastEditedBy?: string;
}

export type DprApprovalStatus = 'Draft' | 'Reviewed' | 'Signed Off';
export type DitTransferStatus = 'Pending' | 'In Progress' | 'Verified';

export interface ShootDailyProductionReport {
  id: string;
  projectId: string;
  dayNumber: number;
  shootDate: string;
  title: string;
  unit: ShootUnitName;
  approvalStatus: DprApprovalStatus;
  crewCall: string;
  firstShot: string;
  mealOut: string;
  mealIn: string;
  cameraWrap: string;
  basecampWrap: string;
  scenesScheduled: number;
  scenesShot: number;
  pagesScheduledEighths: number;
  pagesShotEighths: number;
  shotsScheduled: number;
  shotsCompleted: number;
  setupsCompleted: number;
  pickupsNeeded: number;
  totalTakes: number;
  circleTakes: number;
  cameraRolls: string;
  soundRolls: string;
  ditTransferStatus: DitTransferStatus;
  delaysOvertime: string;
  safetyIncidents: string;
  equipmentIssues: string;
  producerNotes: string;
  signedOffBy?: string;
  updatedAt: string;
  lastEditedBy?: string;
}

export const CALL_SHEET_STATUSES: readonly CallSheetStatus[] = [
  'Draft',
  'Ready',
  'Distributed',
  'Wrapped',
];

export const LOCATION_PERMIT_STATUSES: readonly LocationPermitStatus[] = [
  'Scouting',
  'Hold',
  'Permit Pending',
  'Locked',
  'Wrapped',
];

export const ON_SET_SHOT_STATUSES: readonly OnSetShotStatus[] = [
  'Pending',
  'In Progress',
  'Shot',
  'Pickup Needed',
];

export const DPR_APPROVAL_STATUSES: readonly DprApprovalStatus[] = [
  'Draft',
  'Reviewed',
  'Signed Off',
];

export const PERSON_CALL_STATUSES: readonly PersonCallStatus[] = [
  'Pending',
  'Notified',
  'Confirmed',
  'On Set',
];

export const DEFAULT_DEPARTMENT_NOTES: CallSheetDepartmentNotes = {
  camera: '',
  lightingGrip: '',
  artSet: '',
  wardrobeMakeup: '',
  sound: '',
  transportCatering: '',
};

export const DEFAULT_TECH_SCOUT: LocationTechScoutChecklist = {
  electricity: false,
  soundChecked: false,
  sunPath: false,
  parkingVerified: false,
  washrooms: false,
  cellSignal: false,
};

function mapCallSheetStatusToJira(status: CallSheetStatus): JiraStatusCategory {
  if (status === 'Distributed' || status === 'Wrapped') return 'done';
  if (status === 'Ready') return 'inprogress';
  return 'todo';
}

function mapPermitStatusToJira(status: LocationPermitStatus): JiraStatusCategory {
  if (status === 'Locked' || status === 'Wrapped') return 'done';
  if (status === 'Permit Pending' || status === 'Hold') return 'inprogress';
  return 'todo';
}

function mapDprStatusToJira(status: DprApprovalStatus): JiraStatusCategory {
  if (status === 'Signed Off') return 'done';
  if (status === 'Reviewed') return 'inprogress';
  return 'todo';
}

export function formatEighthsLabel(eighths: number): string {
  const safe = Math.max(0, Math.round(Number(eighths) || 0));
  const whole = Math.floor(safe / 8);
  const rem = safe % 8;
  if (whole === 0 && rem === 0) return '0 pgs';
  if (rem === 0) return `${whole} ${whole === 1 ? 'pg' : 'pgs'}`;
  if (whole === 0) return `${rem}/8 pg`;
  return `${whole} ${rem}/8 pgs`;
}

export function sanitizeExternalMapsUrl(raw?: string): string | undefined {
  const trimmed = (raw || '').trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function buildGoogleMapsDirectionsUrl(
  addressOrQuery: string,
  customGoogleMapsUrl?: string
): string {
  const safeCustom = sanitizeExternalMapsUrl(customGoogleMapsUrl);
  if (safeCustom) return safeCustom;
  const trimmed = (addressOrQuery || '').trim();
  if (!trimmed) return 'https://www.google.com/maps';
  const safeQueryUrl = sanitizeExternalMapsUrl(trimmed);
  if (safeQueryUrl) return safeQueryUrl;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

export function computeTechScoutScore(techScout?: Partial<LocationTechScoutChecklist>): {
  completed: number;
  total: number;
} {
  const s = { ...DEFAULT_TECH_SCOUT, ...(techScout || {}) };
  const values = [
    s.electricity,
    s.soundChecked,
    s.sunPath,
    s.parkingVerified,
    s.washrooms,
    s.cellSignal,
  ];
  return {
    completed: values.filter(Boolean).length,
    total: values.length,
  };
}

export function isPermitExpiringSoon(
  permitExpiryDate?: string,
  referenceDateMs = Date.now()
): 'expired' | 'soon' | 'ok' | 'none' {
  if (!permitExpiryDate || !permitExpiryDate.trim()) return 'none';
  const parsed = new Date(permitExpiryDate).getTime();
  if (isNaN(parsed)) return 'none';
  const diffDays = Math.ceil((parsed - referenceDateMs) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return 'expired';
  if (diffDays <= 7) return 'soon';
  return 'ok';
}

// ============================================================================
// 1. CALL SHEETS — PARSE & SERIALIZE (100% BACKWARD COMPATIBLE)
// ============================================================================

export function serializeCallSheetToModuleRecord(
  sheet: ShootCallSheet,
  actorLabel?: string
): ModuleRecord {
  const subtitleParts = [
    `Day ${sheet.dayNumber}`,
    sheet.shootDate || 'Date TBD',
    `Crew Call ${sheet.generalCrewCall || '06:30 AM'}`,
    sheet.primaryLocationName || '',
    sheet.status,
  ].filter(Boolean);

  return {
    id: sheet.id,
    projectId: sheet.projectId,
    category: 'Call Sheets',
    title: sheet.title || `Call Sheet #${String(sheet.dayNumber).padStart(2, '0')}`,
    subtitle: subtitleParts.join(' · '),
    details: JSON.stringify({
      __shootType: CALL_SHEET_MARKER,
      ...sheet,
    }),
    status: mapCallSheetStatusToJira(sheet.status),
    updatedAt: sheet.updatedAt || new Date().toLocaleDateString(),
    lastEditedBy: actorLabel || sheet.lastEditedBy,
  };
}

export function parseCallSheetsFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): ShootCallSheet[] {
  return (records || [])
    .filter((r) => r && r.projectId === projectId && r.category === 'Call Sheets')
    .map((r, index): ShootCallSheet => {
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__shootType === CALL_SHEET_MARKER) {
          return {
            id: r.id,
            projectId,
            dayNumber: Math.max(1, Number(parsed.dayNumber) || index + 1),
            title: String(parsed.title || r.title || `Call Sheet #${index + 1}`),
            shootDate: String(parsed.shootDate || ''),
            status: CALL_SHEET_STATUSES.includes(parsed.status) ? parsed.status : 'Draft',
            unit:
              parsed.unit === '2nd Unit' || parsed.unit === 'Splinter Unit'
                ? parsed.unit
                : 'Main Unit',
            generalCrewCall: String(parsed.generalCrewCall || '06:30 AM'),
            shootCall: String(parsed.shootCall || '07:30 AM'),
            breakfastTime: String(parsed.breakfastTime || '06:30 AM'),
            lunchTime: String(parsed.lunchTime || '01:00 PM'),
            estWrap: String(parsed.estWrap || '06:30 PM'),
            sunrise: String(parsed.sunrise || '06:05 AM'),
            sunset: String(parsed.sunset || '06:15 PM'),
            weatherSummary: String(parsed.weatherSummary || ''),
            primaryLocationName: String(parsed.primaryLocationName || ''),
            primaryLocationAddress: String(parsed.primaryLocationAddress || ''),
            basecampParking: String(parsed.basecampParking || ''),
            nearestHospital: String(parsed.nearestHospital || ''),
            safetyNotes: String(parsed.safetyNotes || ''),
            advanceScheduleNote: String(parsed.advanceScheduleNote || ''),
            scenes: Array.isArray(parsed.scenes) ? parsed.scenes : [],
            castCalls: Array.isArray(parsed.castCalls) ? parsed.castCalls : [],
            crewCalls: Array.isArray(parsed.crewCalls) ? parsed.crewCalls : [],
            departmentNotes: {
              ...DEFAULT_DEPARTMENT_NOTES,
              ...(parsed.departmentNotes || {}),
            },
            linkedBreakdownDayId: parsed.linkedBreakdownDayId
              ? String(parsed.linkedBreakdownDayId)
              : undefined,
            updatedAt: String(parsed.updatedAt || r.updatedAt || ''),
            lastEditedBy: parsed.lastEditedBy || r.lastEditedBy,
          };
        }
      } catch {
        // Legacy plain-text Call Sheet record (e.g., seed rec-17)
      }

      const dayMatch = r.title.match(/#0*(\d+)|Day\s*0*(\d+)/i);
      const dayNumber = dayMatch ? Number(dayMatch[1] || dayMatch[2]) || index + 1 : index + 1;
      const crewCallMatch = (r.subtitle || '').match(/Crew Call:\s*([^·]+)/i);
      const shootCallMatch = (r.subtitle || '').match(/Shooting Call:\s*([^·]+)/i);
      const subtitleSegments = (r.subtitle || '').split('·').map((s) => s.trim());
      const locCandidate =
        subtitleSegments.length >= 3 ? subtitleSegments[subtitleSegments.length - 1] : '';

      return {
        id: r.id,
        projectId,
        dayNumber,
        title: r.title || `Call Sheet #${String(dayNumber).padStart(2, '0')}`,
        shootDate: new Date().toISOString().slice(0, 10),
        status: r.status === 'done' ? 'Distributed' : r.status === 'inprogress' ? 'Ready' : 'Draft',
        unit: 'Main Unit',
        generalCrewCall: crewCallMatch ? crewCallMatch[1].trim() : '06:30 AM',
        shootCall: shootCallMatch ? shootCallMatch[1].trim() : '07:30 AM',
        breakfastTime: '06:30 AM',
        lunchTime: '01:00 PM',
        estWrap: '06:30 PM',
        sunrise: '06:05 AM',
        sunset: '06:15 PM',
        weatherSummary: (r.details || 'Clear · 28°C').replace(/^weather:\s*/i, '').trim() || 'Clear · 28°C',
        primaryLocationName: locCandidate,
        primaryLocationAddress: locCandidate,
        basecampParking: 'Production Basecamp Lot A',
        nearestHospital: 'Nearest Emergency Hospital (update before distribution)',
        safetyNotes: 'All crew must sign in at Basecamp AD desk. High-vis vests required near vehicles.',
        advanceScheduleNote: '',
        scenes: [],
        castCalls: [],
        crewCalls: [],
        departmentNotes: { ...DEFAULT_DEPARTMENT_NOTES },
        updatedAt: r.updatedAt || new Date().toLocaleDateString(),
        lastEditedBy: r.lastEditedBy,
      };
    })
    .sort((a, b) => a.dayNumber - b.dayNumber);
}

// ============================================================================
// 2. LOCATIONS — PARSE & SERIALIZE (100% BACKWARD COMPATIBLE)
// ============================================================================

export function serializeLocationToModuleRecord(
  loc: ShootLocationItem,
  actorLabel?: string
): ModuleRecord {
  const scout = computeTechScoutScore(loc.techScout);
  const subtitleParts = [
    loc.permitStatus,
    loc.address || 'Address TBD',
    loc.linkedScenes.length > 0 ? `Sc ${loc.linkedScenes.slice(0, 4).join(', ')}` : '',
    `Scout ${scout.completed}/${scout.total}`,
  ].filter(Boolean);

  return {
    id: loc.id,
    projectId: loc.projectId,
    category: 'Locations',
    title: loc.name || 'Untitled Location',
    subtitle: subtitleParts.join(' · '),
    details: JSON.stringify({
      __shootType: LOCATION_MARKER,
      ...loc,
    }),
    status: mapPermitStatusToJira(loc.permitStatus),
    updatedAt: loc.updatedAt || new Date().toLocaleDateString(),
    lastEditedBy: actorLabel || loc.lastEditedBy,
  };
}

export function parseLocationsFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): ShootLocationItem[] {
  return (records || [])
    .filter((r) => r && r.projectId === projectId && r.category === 'Locations')
    .map((r): ShootLocationItem => {
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__shootType === LOCATION_MARKER) {
          return {
            id: r.id,
            projectId,
            name: String(parsed.name || r.title || 'Untitled Location'),
            address: String(parsed.address || ''),
            mapsQuery: String(parsed.mapsQuery || parsed.address || parsed.name || ''),
            googleMapsUrl: parsed.googleMapsUrl
              ? String(parsed.googleMapsUrl)
              : undefined,
            permitStatus: LOCATION_PERMIT_STATUSES.includes(parsed.permitStatus)
              ? parsed.permitStatus
              : 'Scouting',
            permitNumber: parsed.permitNumber ? String(parsed.permitNumber) : undefined,
            permitExpiryDate: parsed.permitExpiryDate
              ? String(parsed.permitExpiryDate)
              : undefined,
            contactName: parsed.contactName ? String(parsed.contactName) : undefined,
            contactPhone: parsed.contactPhone ? String(parsed.contactPhone) : undefined,
            contactEmail: parsed.contactEmail ? String(parsed.contactEmail) : undefined,
            parkingBasecamp: String(parsed.parkingBasecamp || ''),
            powerAccess: String(parsed.powerAccess || ''),
            soundNotes: String(parsed.soundNotes || ''),
            generalNotes: String(parsed.generalNotes || ''),
            linkedScenes: Array.isArray(parsed.linkedScenes)
              ? parsed.linkedScenes.map(String)
              : [],
            linkedShootDays: Array.isArray(parsed.linkedShootDays)
              ? parsed.linkedShootDays.map(Number).filter((n: number) => !isNaN(n))
              : [],
            linkedMediaIds: Array.isArray(parsed.linkedMediaIds)
              ? parsed.linkedMediaIds.map(String)
              : [],
            techScout: {
              ...DEFAULT_TECH_SCOUT,
              ...(parsed.techScout || {}),
            },
            updatedAt: String(parsed.updatedAt || r.updatedAt || ''),
            lastEditedBy: parsed.lastEditedBy || r.lastEditedBy,
          };
        }
      } catch {
        // Legacy plain-text Location record (e.g., seed rec-18)
      }

      const permitMatch = (r.details || '').match(/Permit\s*#?([A-Za-z0-9-]+)/i);
      const parts = (r.subtitle || '').split('·').map((s) => s.trim());
      return {
        id: r.id,
        projectId,
        name: r.title || 'Untitled Location',
        address: parts[0] || '',
        mapsQuery: parts[0] || r.title || '',
        permitStatus:
          r.status === 'done'
            ? 'Locked'
            : r.status === 'inprogress'
            ? 'Permit Pending'
            : 'Scouting',
        permitNumber: permitMatch ? permitMatch[1] : undefined,
        parkingBasecamp: '',
        powerAccess: parts[1] || '',
        soundNotes: '',
        generalNotes: r.details || '',
        linkedScenes: [],
        linkedShootDays: [],
        linkedMediaIds: [],
        techScout: {
          ...DEFAULT_TECH_SCOUT,
          electricity: /power|hvac|generator/i.test(r.subtitle || ''),
        },
        updatedAt: r.updatedAt || new Date().toLocaleDateString(),
        lastEditedBy: r.lastEditedBy,
      };
    });
}

// ============================================================================
// 3. ON-SET LOG & CONTINUITY — PARSE & SERIALIZE
// ============================================================================

export function computeOnSetProgressStats(dayLog?: ShootOnSetDayLog | null): {
  totalShots: number;
  shotCount: number;
  inProgressCount: number;
  pickupCount: number;
  pendingCount: number;
  completionPct: number;
  totalTakes: number;
  circleTakes: number;
  uniqueScenesTotal: number;
  uniqueScenesCompleted: number;
} {
  const shots = dayLog?.shotItems || [];
  const takes = dayLog?.takes || [];
  const totalShots = shots.length;
  const shotCount = shots.filter((s) => s.status === 'Shot').length;
  const inProgressCount = shots.filter((s) => s.status === 'In Progress').length;
  const pickupCount = shots.filter((s) => s.status === 'Pickup Needed').length;
  const pendingCount = shots.filter((s) => s.status === 'Pending').length;
  const completionPct =
    totalShots > 0 ? Math.round((shotCount / totalShots) * 100) : 0;

  const sceneGroups = new Map<string, OnSetShotTrackerItem[]>();
  for (const item of shots) {
    const sc = (item.sceneNumber || '1').trim();
    if (!sceneGroups.has(sc)) sceneGroups.set(sc, []);
    sceneGroups.get(sc)!.push(item);
  }
  let uniqueScenesCompleted = 0;
  for (const list of sceneGroups.values()) {
    if (list.length > 0 && list.every((s) => s.status === 'Shot')) {
      uniqueScenesCompleted += 1;
    }
  }

  return {
    totalShots,
    shotCount,
    inProgressCount,
    pickupCount,
    pendingCount,
    completionPct,
    totalTakes: takes.length,
    circleTakes: takes.filter((t) => t.circleTake).length,
    uniqueScenesTotal: sceneGroups.size,
    uniqueScenesCompleted,
  };
}

export function serializeOnSetDayLogToModuleRecord(
  log: ShootOnSetDayLog,
  actorLabel?: string
): ModuleRecord {
  const stats = computeOnSetProgressStats(log);
  const status: JiraStatusCategory =
    stats.totalShots > 0 && stats.shotCount === stats.totalShots
      ? 'done'
      : stats.shotCount > 0 || stats.inProgressCount > 0 || stats.totalTakes > 0
      ? 'inprogress'
      : 'todo';

  return {
    id: log.id,
    projectId: log.projectId,
    category: 'On-Set Log',
    title: log.title || `Day ${log.dayNumber} On-Set Log`,
    subtitle: `Day ${log.dayNumber} · ${stats.shotCount}/${stats.totalShots} shots · ${stats.totalTakes} takes (${stats.circleTakes} ★)`,
    details: JSON.stringify({
      __shootType: ON_SET_LOG_MARKER,
      ...log,
    }),
    status,
    updatedAt: log.updatedAt || new Date().toLocaleDateString(),
    lastEditedBy: actorLabel || log.lastEditedBy,
  };
}

export function parseOnSetDayLogsFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): ShootOnSetDayLog[] {
  return (records || [])
    .filter((r) => r && r.projectId === projectId && r.category === 'On-Set Log')
    .map((r, index): ShootOnSetDayLog => {
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__shootType === ON_SET_LOG_MARKER) {
          return {
            id: r.id,
            projectId,
            dayNumber: Math.max(1, Number(parsed.dayNumber) || index + 1),
            title: String(parsed.title || r.title || `Day ${index + 1} On-Set Log`),
            shootDate: String(parsed.shootDate || ''),
            callSheetId: parsed.callSheetId ? String(parsed.callSheetId) : undefined,
            shotItems: Array.isArray(parsed.shotItems) ? parsed.shotItems : [],
            takes: Array.isArray(parsed.takes) ? parsed.takes : [],
            updatedAt: String(parsed.updatedAt || r.updatedAt || ''),
            lastEditedBy: parsed.lastEditedBy || r.lastEditedBy,
          };
        }
      } catch {
        // Ignore non-JSON fallback
      }
      return {
        id: r.id,
        projectId,
        dayNumber: index + 1,
        title: r.title || `Day ${index + 1} On-Set Log`,
        shootDate: new Date().toISOString().slice(0, 10),
        shotItems: [],
        takes: [],
        updatedAt: r.updatedAt || new Date().toLocaleDateString(),
        lastEditedBy: r.lastEditedBy,
      };
    })
    .sort((a, b) => a.dayNumber - b.dayNumber);
}

// ============================================================================
// 4. DAILY PRODUCTION REPORTS (DPR / WRAP) — PARSE & SERIALIZE
// ============================================================================

export function serializeDprToModuleRecord(
  dpr: ShootDailyProductionReport,
  actorLabel?: string
): ModuleRecord {
  const subtitleParts = [
    `Day ${dpr.dayNumber}`,
    dpr.shootDate || 'Date TBD',
    `${dpr.scenesShot}/${dpr.scenesScheduled} scenes`,
    `${dpr.shotsCompleted}/${dpr.shotsScheduled} shots`,
    dpr.approvalStatus,
  ].filter(Boolean);

  return {
    id: dpr.id,
    projectId: dpr.projectId,
    category: 'Daily Production Reports',
    title: dpr.title || `DPR — Day ${String(dpr.dayNumber).padStart(2, '0')}`,
    subtitle: subtitleParts.join(' · '),
    details: JSON.stringify({
      __shootType: DPR_MARKER,
      ...dpr,
    }),
    status: mapDprStatusToJira(dpr.approvalStatus),
    updatedAt: dpr.updatedAt || new Date().toLocaleDateString(),
    lastEditedBy: actorLabel || dpr.lastEditedBy,
  };
}

export function parseDprsFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): ShootDailyProductionReport[] {
  return (records || [])
    .filter(
      (r) =>
        r && r.projectId === projectId && r.category === 'Daily Production Reports'
    )
    .map((r, index): ShootDailyProductionReport => {
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__shootType === DPR_MARKER) {
          return {
            id: r.id,
            projectId,
            dayNumber: Math.max(1, Number(parsed.dayNumber) || index + 1),
            shootDate: String(parsed.shootDate || ''),
            title: String(parsed.title || r.title || `DPR — Day ${index + 1}`),
            unit:
              parsed.unit === '2nd Unit' || parsed.unit === 'Splinter Unit'
                ? parsed.unit
                : 'Main Unit',
            approvalStatus: DPR_APPROVAL_STATUSES.includes(parsed.approvalStatus)
              ? parsed.approvalStatus
              : 'Draft',
            crewCall: String(parsed.crewCall || '06:30 AM'),
            firstShot: String(parsed.firstShot || '07:45 AM'),
            mealOut: String(parsed.mealOut || '01:00 PM'),
            mealIn: String(parsed.mealIn || '01:45 PM'),
            cameraWrap: String(parsed.cameraWrap || '06:30 PM'),
            basecampWrap: String(parsed.basecampWrap || '07:00 PM'),
            scenesScheduled: Math.max(0, Number(parsed.scenesScheduled) || 0),
            scenesShot: Math.max(0, Number(parsed.scenesShot) || 0),
            pagesScheduledEighths: Math.max(
              0,
              Number(parsed.pagesScheduledEighths) || 0
            ),
            pagesShotEighths: Math.max(0, Number(parsed.pagesShotEighths) || 0),
            shotsScheduled: Math.max(0, Number(parsed.shotsScheduled) || 0),
            shotsCompleted: Math.max(0, Number(parsed.shotsCompleted) || 0),
            setupsCompleted: Math.max(0, Number(parsed.setupsCompleted) || 0),
            pickupsNeeded: Math.max(0, Number(parsed.pickupsNeeded) || 0),
            totalTakes: Math.max(0, Number(parsed.totalTakes) || 0),
            circleTakes: Math.max(0, Number(parsed.circleTakes) || 0),
            cameraRolls: String(parsed.cameraRolls || ''),
            soundRolls: String(parsed.soundRolls || ''),
            ditTransferStatus:
              parsed.ditTransferStatus === 'Verified' ||
              parsed.ditTransferStatus === 'In Progress'
                ? parsed.ditTransferStatus
                : 'Pending',
            delaysOvertime: String(parsed.delaysOvertime || ''),
            safetyIncidents: String(parsed.safetyIncidents || 'None reported'),
            equipmentIssues: String(parsed.equipmentIssues || ''),
            producerNotes: String(parsed.producerNotes || ''),
            signedOffBy: parsed.signedOffBy ? String(parsed.signedOffBy) : undefined,
            updatedAt: String(parsed.updatedAt || r.updatedAt || ''),
            lastEditedBy: parsed.lastEditedBy || r.lastEditedBy,
          };
        }
      } catch {
        // Fallback
      }
      return {
        id: r.id,
        projectId,
        dayNumber: index + 1,
        shootDate: new Date().toISOString().slice(0, 10),
        title: r.title || `DPR — Day ${index + 1}`,
        unit: 'Main Unit',
        approvalStatus: 'Draft',
        crewCall: '06:30 AM',
        firstShot: '07:45 AM',
        mealOut: '01:00 PM',
        mealIn: '01:45 PM',
        cameraWrap: '06:30 PM',
        basecampWrap: '07:00 PM',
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
        safetyIncidents: 'None reported',
        equipmentIssues: '',
        producerNotes: '',
        updatedAt: r.updatedAt || new Date().toLocaleDateString(),
        lastEditedBy: r.lastEditedBy,
      };
    })
    .sort((a, b) => a.dayNumber - b.dayNumber);
}

// ============================================================================
// 5. SMART CROSS-STAGE GENERATORS (STRIPBOARD, CONTACTS, SHOT LISTS, MEDIA)
// ============================================================================

export function buildCallSheetFromStripboardDay(params: {
  project: Project;
  breakdownDoc: ProjectBreakdownDocument;
  shootDay: StripboardShootDay;
  contacts: PlanContactItem[];
  locations: ShootLocationItem[];
  actorLabel: string;
}): ShootCallSheet {
  const { project, breakdownDoc, shootDay, contacts, locations, actorLabel } = params;
  const sceneMap = new Map(breakdownDoc.scenes.map((s) => [s.id, s]));
  const dayScenes = shootDay.sceneIds
    .map((id) => sceneMap.get(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const castNameSet = new Set<string>();
  const scenes: CallSheetSceneRow[] = dayScenes.map((sc) => {
    const castNames = sc.elements
      .filter((el) => el.category === 'cast')
      .map((el) => el.name);
    castNames.forEach((n) => castNameSet.add(n.trim().toLowerCase()));
    return {
      id: `cs-sc-${sc.id}`,
      sceneNumber: sc.sceneNumber,
      heading: sc.heading,
      intExt: sc.intExt,
      timeOfDay: sc.timeOfDay,
      location: sc.location,
      pageEighths: sc.pageEighths,
      castNames,
      estMinutes: sc.estShootMinutes,
      notes: sc.scheduleNotes || sc.synopsis.slice(0, 120),
    };
  });

  const primaryLocationName =
    shootDay.locationHeader ||
    dayScenes[0]?.location ||
    locations[0]?.name ||
    'Main Stage / Location TBD';

  const matchedLocation = locations.find(
    (loc) =>
      loc.name.trim().toLowerCase() === primaryLocationName.trim().toLowerCase() ||
      primaryLocationName.trim().toLowerCase().includes(loc.name.trim().toLowerCase())
  );

  // Pull matching Cast & Crew from Plan -> Project Contacts
  const castCalls: CallSheetPersonCall[] = [];
  const crewCalls: CallSheetPersonCall[] = [];

  for (const contact of contacts || []) {
    const isCastContact =
      contact.department === 'Cast' ||
      Boolean(
        contact.characterName &&
          castNameSet.has(contact.characterName.trim().toLowerCase())
      ) ||
      castNameSet.has(contact.name.trim().toLowerCase());

    if (isCastContact) {
      castCalls.push({
        id: `call-cast-${contact.id}`,
        contactId: contact.id,
        name: contact.characterName
          ? `${contact.name} (${contact.characterName})`
          : contact.name,
        role: contact.role || 'Cast',
        department: contact.department,
        phone: contact.phone,
        email: contact.email,
        pickupTime: '06:00 AM',
        hmuTime: '06:45 AM',
        onSetTime: '07:30 AM',
        status: 'Pending',
      });
    } else {
      crewCalls.push({
        id: `call-crew-${contact.id}`,
        contactId: contact.id,
        name: contact.name,
        role: contact.role || contact.department,
        department: contact.department,
        phone: contact.phone,
        email: contact.email,
        onSetTime: '06:30 AM',
        status: 'Pending',
      });
    }
  }

  // Add any breakdown cast not yet in Project Contacts so nothing is missed
  const existingCastLower = new Set(
    castCalls.map((c) => c.name.trim().toLowerCase())
  );
  for (const sc of scenes) {
    for (const cName of sc.castNames) {
      const lower = cName.trim().toLowerCase();
      const alreadyPresent = Array.from(existingCastLower).some((n) =>
        n.includes(lower)
      );
      if (lower && !alreadyPresent) {
        existingCastLower.add(lower);
        castCalls.push({
          id: `call-cast-bd-${lower.replace(/[^a-z0-9]/g, '')}-${shootDay.dayNumber}`,
          name: cName,
          role: 'Cast',
          department: 'Cast',
          pickupTime: '06:15 AM',
          hmuTime: '06:45 AM',
          onSetTime: '07:30 AM',
          status: 'Pending',
        });
      }
    }
  }

  const nextDay = breakdownDoc.shootDays.find(
    (d) => d.dayNumber === shootDay.dayNumber + 1
  );
  const advanceScheduleNote = nextDay
    ? `Next: ${nextDay.label}${nextDay.shootDate ? ` (${nextDay.shootDate})` : ''} — ${nextDay.sceneIds.length} scene(s)${nextDay.locationHeader ? ` at ${nextDay.locationHeader}` : ''}`
    : '';

  return {
    id: `shoot-cs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: project.id,
    dayNumber: shootDay.dayNumber,
    title: `Call Sheet #${String(shootDay.dayNumber).padStart(2, '0')} — ${shootDay.label}`,
    shootDate: shootDay.shootDate || new Date().toISOString().slice(0, 10),
    status: 'Draft',
    unit: dayScenes[0]?.unit || 'Main Unit',
    generalCrewCall: '06:30 AM',
    shootCall: '07:30 AM',
    breakfastTime: '06:30 AM',
    lunchTime: '01:00 PM',
    estWrap: '06:30 PM',
    sunrise: '06:05 AM',
    sunset: '06:15 PM',
    weatherSummary: 'Partly Cloudy · 28°C · 10% Rain',
    primaryLocationName,
    primaryLocationAddress: matchedLocation?.address || primaryLocationName,
    basecampParking:
      matchedLocation?.parkingBasecamp || 'Production Basecamp Parking Lot',
    nearestHospital: 'Nearest Emergency Hospital (confirm address before send)',
    safetyNotes:
      matchedLocation?.soundNotes ||
      'Sign in with 2nd AD at Basecamp. Keep fire lanes and camera trucks clear.',
    advanceScheduleNote,
    scenes,
    castCalls,
    crewCalls,
    departmentNotes: {
      camera: 'Check batteries, media cards & lens kit at call.',
      lightingGrip: matchedLocation?.powerAccess || 'Confirm genny placement with Location Manager.',
      artSet: 'Verify hero props & continuity dressings before camera call.',
      wardrobeMakeup: 'Talent HMU ready 15 mins prior to rehearsal.',
      sound: matchedLocation?.soundNotes || 'Sweep set for ambient noise before rolling.',
      transportCatering: 'Breakfast served at Crew Call; hot lunch at 6-hour mark.',
    },
    linkedBreakdownDayId: shootDay.id,
    updatedAt: new Date().toLocaleDateString(),
    lastEditedBy: actorLabel,
  };
}

export function extractLocationsFromBreakdowns(params: {
  breakdowns: ProjectBreakdownDocument[];
  existingLocations: ShootLocationItem[];
  projectId: string;
  actorLabel: string;
}): ShootLocationItem[] {
  const { breakdowns, existingLocations, projectId, actorLabel } = params;
  const existingNames = new Set(
    existingLocations.map((l) => l.name.trim().toLowerCase())
  );

  const grouped = new Map<
    string,
    { name: string; scenes: Set<string>; days: Set<number> }
  >();

  for (const doc of breakdowns || []) {
    const dayBySceneId = new Map<string, number>();
    for (const day of doc.shootDays || []) {
      for (const scId of day.sceneIds || []) {
        dayBySceneId.set(scId, day.dayNumber);
      }
    }

    for (const sc of doc.scenes || []) {
      const rawLoc = (sc.location || '').trim();
      if (!rawLoc || rawLoc.toUpperCase() === 'UNKNOWN') continue;
      const key = rawLoc.toLowerCase();
      if (existingNames.has(key)) continue;
      if (!grouped.has(key)) {
        grouped.set(key, { name: rawLoc, scenes: new Set(), days: new Set() });
      }
      const entry = grouped.get(key)!;
      if (sc.sceneNumber) entry.scenes.add(sc.sceneNumber);
      const dayNum = dayBySceneId.get(sc.id);
      if (dayNum) entry.days.add(dayNum);
    }
  }

  const created: ShootLocationItem[] = [];
  let idx = 0;
  for (const entry of grouped.values()) {
    idx += 1;
    created.push({
      id: `shoot-loc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      projectId,
      name: entry.name,
      address: '',
      mapsQuery: entry.name,
      permitStatus: 'Scouting',
      parkingBasecamp: '',
      powerAccess: '',
      soundNotes: '',
      generalNotes: 'Imported automatically from Script Breakdown.',
      linkedScenes: Array.from(entry.scenes),
      linkedShootDays: Array.from(entry.days).sort((a, b) => a - b),
      linkedMediaIds: [],
      techScout: { ...DEFAULT_TECH_SCOUT },
      updatedAt: new Date().toLocaleDateString(),
      lastEditedBy: actorLabel,
    });
  }
  return created;
}

export function buildOnSetDayLogFromProject(params: {
  projectId: string;
  dayNumber: number;
  shootDate: string;
  callSheet?: ShootCallSheet;
  shotLists: ProjectShotList[];
  breakdownDoc?: ProjectBreakdownDocument;
  actorLabel: string;
}): ShootOnSetDayLog {
  const {
    projectId,
    dayNumber,
    shootDate,
    callSheet,
    shotLists,
    breakdownDoc,
    actorLabel,
  } = params;

  const targetSceneNumbers = new Set<string>(
    (callSheet?.scenes || []).map((s) => s.sceneNumber.trim())
  );

  // If no call sheet scenes, check matching Stripboard day
  if (targetSceneNumbers.size === 0 && breakdownDoc) {
    const matchedDay = breakdownDoc.shootDays.find((d) => d.dayNumber === dayNumber);
    if (matchedDay) {
      const scMap = new Map(breakdownDoc.scenes.map((s) => [s.id, s]));
      matchedDay.sceneIds.forEach((id) => {
        const sc = scMap.get(id);
        if (sc?.sceneNumber) targetSceneNumbers.add(sc.sceneNumber.trim());
      });
    }
  }

  const shotItems: OnSetShotTrackerItem[] = [];

  for (const sl of shotLists || []) {
    for (const sc of sl.scenes || []) {
      const scNum = (sc.sceneNumber || '').trim();
      if (targetSceneNumbers.size > 0 && !targetSceneNumbers.has(scNum)) {
        continue;
      }
      for (const shot of sc.shots || []) {
        shotItems.push({
          id: `onset-shot-${sl.id}-${shot.id}`,
          sceneNumber: scNum || '1',
          shotNumber: shot.shotIdentifier || `${scNum || '1'}${shot.shotLetter || 'A'}`,
          heading: sc.slugline || `Scene ${scNum}`,
          description: shot.actionDescription || shot.shotSize || 'Shot setup',
          lens: shot.lens || '',
          status:
            shot.status === 'Completed' || shot.status === 'Shot'
              ? 'Shot'
              : 'Pending',
          sourceShotListId: sl.id,
          sourceShotId: shot.id,
          note: shot.remarks || '',
        });
      }
    }
  }

  // Fallback to Call Sheet scenes if no Shot List shots matched
  if (shotItems.length === 0 && callSheet && callSheet.scenes.length > 0) {
    callSheet.scenes.forEach((sc, idx) => {
      shotItems.push({
        id: `onset-sc-${sc.sceneNumber}-${idx}`,
        sceneNumber: sc.sceneNumber,
        shotNumber: `${sc.sceneNumber}A`,
        heading: sc.heading,
        description: `Master coverage — ${sc.location}`,
        lens: '35mm',
        status: 'Pending',
        note: sc.notes,
      });
    });
  }

  return {
    id: `shoot-onset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId,
    dayNumber,
    title: `Day ${String(dayNumber).padStart(2, '0')} On-Set Log`,
    shootDate: shootDate || new Date().toISOString().slice(0, 10),
    callSheetId: callSheet?.id,
    shotItems,
    takes: [],
    updatedAt: new Date().toLocaleDateString(),
    lastEditedBy: actorLabel,
  };
}

export function compileDprFromDayData(params: {
  projectId: string;
  dayNumber: number;
  callSheet?: ShootCallSheet;
  onSetLog?: ShootOnSetDayLog;
  existingDpr?: ShootDailyProductionReport;
  actorLabel: string;
}): ShootDailyProductionReport {
  const { projectId, dayNumber, callSheet, onSetLog, existingDpr, actorLabel } = params;
  const stats = computeOnSetProgressStats(onSetLog);

  const scenesScheduled =
    callSheet?.scenes.length ||
    stats.uniqueScenesTotal ||
    existingDpr?.scenesScheduled ||
    0;

  const scenesShot =
    stats.uniqueScenesCompleted || existingDpr?.scenesShot || 0;

  const pagesScheduledEighths =
    callSheet?.scenes.reduce((sum, sc) => sum + (Number(sc.pageEighths) || 0), 0) ||
    existingDpr?.pagesScheduledEighths ||
    0;

  // Estimate pages shot proportionally from completed scenes/shots
  let pagesShotEighths = existingDpr?.pagesShotEighths || 0;
  if (callSheet && callSheet.scenes.length > 0 && onSetLog && onSetLog.shotItems.length > 0) {
    const completedSceneNumbers = new Set<string>();
    const grouped = new Map<string, OnSetShotTrackerItem[]>();
    onSetLog.shotItems.forEach((s) => {
      const k = s.sceneNumber.trim();
      if (!grouped.has(k)) grouped.set(k, []);
      grouped.get(k)!.push(s);
    });
    for (const [k, items] of grouped.entries()) {
      if (items.length > 0 && items.every((i) => i.status === 'Shot')) {
        completedSceneNumbers.add(k);
      }
    }
    pagesShotEighths = callSheet.scenes
      .filter((sc) => completedSceneNumbers.has(sc.sceneNumber.trim()))
      .reduce((sum, sc) => sum + (Number(sc.pageEighths) || 0), 0);
  }

  const cameraRollsList = Array.from(
    new Set(
      (onSetLog?.takes || [])
        .map((t) => (t.cameraRoll || '').trim())
        .filter(Boolean)
    )
  );
  const soundRollsList = Array.from(
    new Set(
      (onSetLog?.takes || [])
        .map((t) => (t.soundRoll || '').trim())
        .filter(Boolean)
    )
  );

  return {
    id:
      existingDpr?.id ||
      `shoot-dpr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId,
    dayNumber,
    shootDate:
      callSheet?.shootDate ||
      onSetLog?.shootDate ||
      existingDpr?.shootDate ||
      new Date().toISOString().slice(0, 10),
    title:
      existingDpr?.title ||
      `Daily Production Report — Day ${String(dayNumber).padStart(2, '0')}`,
    unit: callSheet?.unit || existingDpr?.unit || 'Main Unit',
    approvalStatus: existingDpr?.approvalStatus || 'Draft',
    crewCall: callSheet?.generalCrewCall || existingDpr?.crewCall || '06:30 AM',
    firstShot: existingDpr?.firstShot || callSheet?.shootCall || '07:45 AM',
    mealOut: existingDpr?.mealOut || callSheet?.lunchTime || '01:00 PM',
    mealIn: existingDpr?.mealIn || '01:45 PM',
    cameraWrap: existingDpr?.cameraWrap || callSheet?.estWrap || '06:30 PM',
    basecampWrap: existingDpr?.basecampWrap || '07:00 PM',
    scenesScheduled,
    scenesShot,
    pagesScheduledEighths,
    pagesShotEighths,
    shotsScheduled: stats.totalShots || existingDpr?.shotsScheduled || 0,
    shotsCompleted: stats.shotCount || existingDpr?.shotsCompleted || 0,
    setupsCompleted: stats.shotCount || existingDpr?.setupsCompleted || 0,
    pickupsNeeded: stats.pickupCount,
    totalTakes: stats.totalTakes,
    circleTakes: stats.circleTakes,
    cameraRolls: cameraRollsList.join(', ') || existingDpr?.cameraRolls || '',
    soundRolls: soundRollsList.join(', ') || existingDpr?.soundRolls || '',
    ditTransferStatus: existingDpr?.ditTransferStatus || 'Pending',
    delaysOvertime: existingDpr?.delaysOvertime || '',
    safetyIncidents: existingDpr?.safetyIncidents || 'None reported',
    equipmentIssues: existingDpr?.equipmentIssues || '',
    producerNotes: existingDpr?.producerNotes || '',
    signedOffBy: existingDpr?.signedOffBy,
    updatedAt: new Date().toLocaleDateString(),
    lastEditedBy: actorLabel,
  };
}

// ============================================================================
// 6. PRINT / PDF & TEAM CHAT SUMMARY BUILDERS
// ============================================================================

function escHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildCallSheetPrintHtml(
  project: Project,
  sheet: ShootCallSheet
): string {
  const totalEighths = sheet.scenes.reduce((s, r) => s + (r.pageEighths || 0), 0);
  const sceneRows =
    sheet.scenes.length > 0
      ? sheet.scenes
          .map(
            (sc) => `
          <tr>
            <td style="font-weight:700;text-align:center;">${escHtml(sc.sceneNumber)}</td>
            <td><strong>${escHtml(sc.intExt)}. ${escHtml(sc.location)}</strong> — ${escHtml(sc.timeOfDay)}<div style="font-size:10px;color:#475569;margin-top:2px;">${escHtml(sc.heading)}${sc.notes ? ` · ${escHtml(sc.notes)}` : ''}</div></td>
            <td style="text-align:center;">${escHtml(formatEighthsLabel(sc.pageEighths))}</td>
            <td>${escHtml(sc.castNames.join(', ') || '—')}</td>
            <td style="text-align:center;">${sc.estMinutes || 30}m</td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:12px;">No scenes scheduled yet.</td></tr>`;

  const castRows =
    sheet.castCalls.length > 0
      ? sheet.castCalls
          .map(
            (c) => `
          <tr>
            <td style="font-weight:600;">${escHtml(c.name)}</td>
            <td>${escHtml(c.role)}</td>
            <td style="text-align:center;">${escHtml(c.pickupTime || '—')}</td>
            <td style="text-align:center;">${escHtml(c.hmuTime || '—')}</td>
            <td style="text-align:center;font-weight:700;">${escHtml(c.onSetTime)}</td>
            <td style="text-align:center;">${escHtml(c.status)}</td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:10px;">No cast calls added yet.</td></tr>`;

  const crewRows =
    sheet.crewCalls.length > 0
      ? sheet.crewCalls
          .map(
            (c) => `
          <tr>
            <td style="font-weight:600;">${escHtml(c.name)}</td>
            <td>${escHtml(c.role)}</td>
            <td>${escHtml(c.department)}</td>
            <td style="text-align:center;font-weight:700;">${escHtml(c.onSetTime)}</td>
            <td>${escHtml(c.phone || '—')}</td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:10px;">No crew calls added yet.</td></tr>`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(project.name)} — ${escHtml(sheet.title)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; font-size: 11px; margin: 0; padding: 12px; }
    .header { display: flex; justify-content: space-between; align-items: stretch; border: 2px solid #0f172a; margin-bottom: 10px; }
    .header-box { padding: 8px 10px; }
    .call-box { background: #006644; color: #fff; text-align: center; min-width: 145px; display: flex; flex-direction: column; justify-content: center; }
    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-bottom: 10px; }
    .card { border: 1px solid #cbd5e1; border-radius: 4px; padding: 7px 9px; }
    .card h4 { margin: 0 0 4px 0; font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: #006644; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th { background: #f1f5f9; text-align: left; font-size: 10px; text-transform: uppercase; padding: 5px 6px; border: 1px solid #cbd5e1; }
    td { padding: 5px 6px; border: 1px solid #cbd5e1; vertical-align: top; }
    .section-title { background: #0f172a; color: #fff; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; padding: 4px 8px; margin: 10px 0 0 0; }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-box" style="flex:1;">
      <div style="font-size:10px;font-weight:700;color:#006644;text-transform:uppercase;letter-spacing:.08em;">${escHtml(project.type)} · ${escHtml(sheet.unit)}</div>
      <div style="font-size:18px;font-weight:800;margin:2px 0;">${escHtml(project.name)}</div>
      <div style="font-size:12px;font-weight:600;color:#334155;">${escHtml(sheet.title)}</div>
      <div style="margin-top:4px;font-size:10.5px;color:#475569;">Date: <strong>${escHtml(sheet.shootDate || 'TBD')}</strong> · Day <strong>${sheet.dayNumber}</strong> · Status: <strong>${escHtml(sheet.status)}</strong></div>
    </div>
    <div class="header-box call-box">
      <div style="font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;opacity:.9;">General Crew Call</div>
      <div style="font-size:22px;font-weight:900;margin:2px 0;">${escHtml(sheet.generalCrewCall)}</div>
      <div style="font-size:10px;">Shoot Call: <strong>${escHtml(sheet.shootCall)}</strong></div>
      <div style="font-size:10px;">Est. Wrap: <strong>${escHtml(sheet.estWrap)}</strong></div>
    </div>
  </div>

  <div class="grid-3">
    <div class="card">
      <h4>Location &amp; Basecamp</h4>
      <div><strong>${escHtml(sheet.primaryLocationName || 'TBD')}</strong></div>
      <div>${escHtml(sheet.primaryLocationAddress || '')}</div>
      <div style="margin-top:4px;"><strong>Parking:</strong> ${escHtml(sheet.basecampParking || '—')}</div>
    </div>
    <div class="card">
      <h4>Weather &amp; Meals</h4>
      <div><strong>Weather:</strong> ${escHtml(sheet.weatherSummary || '—')}</div>
      <div><strong>Sunrise / Sunset:</strong> ${escHtml(sheet.sunrise)} / ${escHtml(sheet.sunset)}</div>
      <div style="margin-top:4px;"><strong>Breakfast:</strong> ${escHtml(sheet.breakfastTime)} · <strong>Lunch:</strong> ${escHtml(sheet.lunchTime)}</div>
    </div>
    <div class="card">
      <h4>Safety &amp; Emergency</h4>
      <div><strong>Nearest Hospital:</strong> ${escHtml(sheet.nearestHospital || '—')}</div>
      <div style="margin-top:4px;"><strong>Safety:</strong> ${escHtml(sheet.safetyNotes || '—')}</div>
    </div>
  </div>

  <div class="section-title">Shooting Schedule (${sheet.scenes.length} Scenes · ${escHtml(formatEighthsLabel(totalEighths))})</div>
  <table>
    <thead><tr><th style="width:48px;text-align:center;">Sc #</th><th>Set / Description</th><th style="width:72px;text-align:center;">Pages</th><th style="width:150px;">Cast</th><th style="width:55px;text-align:center;">Est.</th></tr></thead>
    <tbody>${sceneRows}</tbody>
  </table>

  <div class="section-title">Cast Call Times (${sheet.castCalls.length})</div>
  <table>
    <thead><tr><th>Artist / Character</th><th>Role</th><th style="text-align:center;">Pickup</th><th style="text-align:center;">HMU</th><th style="text-align:center;">On Set</th><th style="text-align:center;">Status</th></tr></thead>
    <tbody>${castRows}</tbody>
  </table>

  <div class="section-title">Crew Call Times (${sheet.crewCalls.length})</div>
  <table>
    <thead><tr><th>Name</th><th>Role</th><th>Department</th><th style="text-align:center;">Call Time</th><th>Phone</th></tr></thead>
    <tbody>${crewRows}</tbody>
  </table>

  <div class="section-title">Department Notes</div>
  <div class="grid-3" style="margin-top:6px;">
    <div class="card"><h4>Camera &amp; Sound</h4><div><strong>Cam:</strong> ${escHtml(sheet.departmentNotes.camera || '—')}</div><div><strong>Sound:</strong> ${escHtml(sheet.departmentNotes.sound || '—')}</div></div>
    <div class="card"><h4>Lighting, Grip &amp; Art</h4><div><strong>G&amp;E:</strong> ${escHtml(sheet.departmentNotes.lightingGrip || '—')}</div><div><strong>Art:</strong> ${escHtml(sheet.departmentNotes.artSet || '—')}</div></div>
    <div class="card"><h4>Wardrobe, Transport &amp; Advance</h4><div><strong>Wardrobe/HMU:</strong> ${escHtml(sheet.departmentNotes.wardrobeMakeup || '—')}</div><div><strong>Transport:</strong> ${escHtml(sheet.departmentNotes.transportCatering || '—')}</div>${sheet.advanceScheduleNote ? `<div style="margin-top:4px;"><strong>Advance:</strong> ${escHtml(sheet.advanceScheduleNote)}</div>` : ''}</div>
  </div>
</body>
</html>`;
}

export function buildDprPrintHtml(
  project: Project,
  dpr: ShootDailyProductionReport
): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(project.name)} — ${escHtml(dpr.title)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; font-size: 11.5px; margin: 0; padding: 14px; }
    .top { border: 2px solid #0f172a; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
    .box { border: 1px solid #cbd5e1; border-radius: 4px; padding: 8px 10px; }
    .label { font-size: 9.5px; text-transform: uppercase; letter-spacing: .06em; color: #006644; font-weight: 700; margin-bottom: 4px; }
    .val { font-size: 16px; font-weight: 800; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #f1f5f9; font-size: 10px; text-transform: uppercase; }
  </style>
</head>
<body>
  <div class="top">
    <div>
      <div style="font-size:10px;font-weight:700;color:#006644;text-transform:uppercase;">Daily Production Report · ${escHtml(dpr.unit)}</div>
      <div style="font-size:18px;font-weight:800;">${escHtml(project.name)} — Day ${dpr.dayNumber}</div>
      <div style="font-size:11px;color:#475569;">Date: <strong>${escHtml(dpr.shootDate)}</strong> · Approval: <strong>${escHtml(dpr.approvalStatus)}</strong>${dpr.signedOffBy ? ` (${escHtml(dpr.signedOffBy)})` : ''}</div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:10px;color:#475569;">Camera Wrap</div>
      <div style="font-size:20px;font-weight:900;color:#006644;">${escHtml(dpr.cameraWrap)}</div>
    </div>
  </div>

  <div class="grid">
    <div class="box"><div class="label">Scenes Shot</div><div class="val">${dpr.scenesShot} / ${dpr.scenesScheduled}</div><div style="font-size:10px;color:#475569;">Pages: ${escHtml(formatEighthsLabel(dpr.pagesShotEighths))} / ${escHtml(formatEighthsLabel(dpr.pagesScheduledEighths))}</div></div>
    <div class="box"><div class="label">Shots &amp; Setups</div><div class="val">${dpr.shotsCompleted} / ${dpr.shotsScheduled}</div><div style="font-size:10px;color:#475569;">Setups: ${dpr.setupsCompleted} · Pickups Needed: ${dpr.pickupsNeeded}</div></div>
    <div class="box"><div class="label">Takes &amp; DIT</div><div class="val">${dpr.totalTakes} Takes (${dpr.circleTakes} ★)</div><div style="font-size:10px;color:#475569;">DIT Transfer: ${escHtml(dpr.ditTransferStatus)}</div></div>
  </div>

  <table>
    <thead><tr><th>Crew Call</th><th>First Shot</th><th>Meal Out</th><th>Meal In</th><th>Camera Wrap</th><th>Basecamp Wrap</th></tr></thead>
    <tbody><tr><td>${escHtml(dpr.crewCall)}</td><td>${escHtml(dpr.firstShot)}</td><td>${escHtml(dpr.mealOut)}</td><td>${escHtml(dpr.mealIn)}</td><td>${escHtml(dpr.cameraWrap)}</td><td>${escHtml(dpr.basecampWrap)}</td></tr></tbody>
  </table>

  <table>
    <thead><tr><th style="width:50%;">Camera Rolls</th><th style="width:50%;">Sound Rolls</th></tr></thead>
    <tbody><tr><td>${escHtml(dpr.cameraRolls || '—')}</td><td>${escHtml(dpr.soundRolls || '—')}</td></tr></tbody>
  </table>

  <div class="box" style="margin-bottom:8px;"><div class="label">Delays &amp; Overtime</div><div>${escHtml(dpr.delaysOvertime || 'None')}</div></div>
  <div class="box" style="margin-bottom:8px;"><div class="label">Safety &amp; Equipment Issues</div><div><strong>Safety:</strong> ${escHtml(dpr.safetyIncidents || 'None reported')}</div><div style="margin-top:4px;"><strong>Equipment:</strong> ${escHtml(dpr.equipmentIssues || 'None reported')}</div></div>
  <div class="box"><div class="label">Producer / 1st AD Wrap Notes</div><div>${escHtml(dpr.producerNotes || '—')}</div></div>
</body>
</html>`;
}

export function buildCallSheetChatSummary(
  project: Project,
  sheet: ShootCallSheet
): string {
  const lines = [
    `📋 CALL SHEET — ${project.name} (${sheet.title})`,
    `📅 Date: ${sheet.shootDate || 'TBD'} · Unit: ${sheet.unit} · Status: ${sheet.status}`,
    `⏰ General Crew Call: ${sheet.generalCrewCall} · Shoot Call: ${sheet.shootCall} · Est. Wrap: ${sheet.estWrap}`,
    `📍 Location: ${sheet.primaryLocationName || 'TBD'}${sheet.primaryLocationAddress ? ` (${sheet.primaryLocationAddress})` : ''}`,
    `🎬 Scenes (${sheet.scenes.length}): ${sheet.scenes.map((s) => `Sc ${s.sceneNumber}`).join(', ') || 'TBD'}`,
    `👥 Calls: ${sheet.castCalls.length} Cast · ${sheet.crewCalls.length} Crew`,
  ];
  if (sheet.weatherSummary) lines.push(`🌤️ Weather: ${sheet.weatherSummary}`);
  if (sheet.nearestHospital) lines.push(`🏥 Nearest Hospital: ${sheet.nearestHospital}`);
  return lines.join('\n');
}

export function buildDprChatSummary(
  project: Project,
  dpr: ShootDailyProductionReport
): string {
  const lines = [
    `🎬 DAILY WRAP REPORT (DPR) — ${project.name} (Day ${dpr.dayNumber})`,
    `📅 Date: ${dpr.shootDate} · Status: ${dpr.approvalStatus}`,
    `⏰ Crew Call: ${dpr.crewCall} · First Shot: ${dpr.firstShot} · Camera Wrap: ${dpr.cameraWrap}`,
    `📊 Progress: ${dpr.scenesShot}/${dpr.scenesScheduled} Scenes · ${dpr.shotsCompleted}/${dpr.shotsScheduled} Shots · ${dpr.totalTakes} Takes (${dpr.circleTakes} ★ Circle)`,
    `💾 Rolls: Cam [${dpr.cameraRolls || '—'}] · Sound [${dpr.soundRolls || '—'}] · DIT: ${dpr.ditTransferStatus}`,
  ];
  if (dpr.pickupsNeeded > 0) {
    lines.push(`⚠️ Pickups Needed: ${dpr.pickupsNeeded}`);
  }
  if (dpr.producerNotes) {
    lines.push(`📝 Notes: ${dpr.producerNotes}`);
  }
  return lines.join('\n');
}
