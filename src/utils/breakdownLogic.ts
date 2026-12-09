import type {
  JiraStatusCategory,
  ModuleRecord,
  Project,
  ScreenplayDoc,
  ScreenplayLine,
  ProjectShotList,
} from './studioLogic';

export type BreakdownWorkspaceTab =
  | 'breakdown'
  | 'stripboard'
  | 'elements'
  | 'reports'
  | 'sides';

export const BREAKDOWN_SUBMODULE_TITLES = [
  'Script Breakdowns',
  'Stripboards',
  'Elements',
  'Reports',
  'Sides',
] as const;

export function mapSubModuleTitleToBreakdownTab(title: string): BreakdownWorkspaceTab {
  switch (title) {
    case 'Stripboards':
      return 'stripboard';
    case 'Elements':
      return 'elements';
    case 'Reports':
      return 'reports';
    case 'Sides':
      return 'sides';
    default:
      return 'breakdown';
  }
}

export type BreakdownCategoryId =
  | 'cast'
  | 'extras'
  | 'stunts'
  | 'props'
  | 'vehicles'
  | 'wardrobe'
  | 'makeup'
  | 'sfx'
  | 'vfx'
  | 'set_dressing'
  | 'sound'
  | 'equipment'
  | 'animals'
  | 'notes';

export interface BreakdownCategorySpec {
  id: BreakdownCategoryId;
  label: string;
  shortLabel: string;
  department: string;
  hex: string;
  bgLight: string;
  textLight: string;
  borderLight: string;
  bgDark: string;
  textDark: string;
  borderDark: string;
}

/**
 * 14 Industry-Standard Film Script Breakdown Categories & Colors
 */
export const BREAKDOWN_CATEGORIES: readonly BreakdownCategorySpec[] = [
  {
    id: 'cast',
    label: 'Cast Members',
    shortLabel: 'Cast',
    department: 'Casting / Direction',
    hex: '#DC2626',
    bgLight: '#FEE2E2',
    textLight: '#991B1B',
    borderLight: '#FCA5A5',
    bgDark: 'rgba(220,38,38,0.22)',
    textDark: '#FCA5A5',
    borderDark: 'rgba(248,113,113,0.45)',
  },
  {
    id: 'extras',
    label: 'Background / Extras',
    shortLabel: 'Extras',
    department: '2nd AD / Casting',
    hex: '#16A34A',
    bgLight: '#DCFCE7',
    textLight: '#166534',
    borderLight: '#86EFAC',
    bgDark: 'rgba(22,163,74,0.22)',
    textDark: '#86EFAC',
    borderDark: 'rgba(74,222,128,0.45)',
  },
  {
    id: 'stunts',
    label: 'Stunts',
    shortLabel: 'Stunts',
    department: 'Stunt Dept',
    hex: '#EA580C',
    bgLight: '#FFEDD5',
    textLight: '#9A3412',
    borderLight: '#FDBA74',
    bgDark: 'rgba(234,88,12,0.22)',
    textDark: '#FDBA74',
    borderDark: 'rgba(251,146,60,0.45)',
  },
  {
    id: 'props',
    label: 'Props',
    shortLabel: 'Props',
    department: 'Art / Props',
    hex: '#9333EA',
    bgLight: '#F3E8FF',
    textLight: '#6B21A8',
    borderLight: '#D8B4FE',
    bgDark: 'rgba(147,51,234,0.24)',
    textDark: '#D8B4FE',
    borderDark: 'rgba(192,132,252,0.45)',
  },
  {
    id: 'vehicles',
    label: 'Vehicles / Picture Cars',
    shortLabel: 'Vehicles',
    department: 'Transport / Picture Vehicles',
    hex: '#DB2777',
    bgLight: '#FCE7F3',
    textLight: '#9D174D',
    borderLight: '#F9A8D4',
    bgDark: 'rgba(219,39,119,0.22)',
    textDark: '#F9A8D4',
    borderDark: 'rgba(244,114,182,0.45)',
  },
  {
    id: 'wardrobe',
    label: 'Wardrobe / Costumes',
    shortLabel: 'Wardrobe',
    department: 'Costume Dept',
    hex: '#CA8A04',
    bgLight: '#FEF9C3',
    textLight: '#854D0E',
    borderLight: '#FDE047',
    bgDark: 'rgba(202,138,4,0.24)',
    textDark: '#FDE047',
    borderDark: 'rgba(250,204,21,0.45)',
  },
  {
    id: 'makeup',
    label: 'Makeup & Hair',
    shortLabel: 'Makeup',
    department: 'Hair & Makeup',
    hex: '#92400E',
    bgLight: '#FEF3C7',
    textLight: '#78350F',
    borderLight: '#FCD34D',
    bgDark: 'rgba(180,83,9,0.26)',
    textDark: '#FCD34D',
    borderDark: 'rgba(245,158,11,0.45)',
  },
  {
    id: 'sfx',
    label: 'Special Effects (SFX)',
    shortLabel: 'SFX',
    department: 'Practical SFX',
    hex: '#2563EB',
    bgLight: '#DBEAFE',
    textLight: '#1E40AF',
    borderLight: '#93C5FD',
    bgDark: 'rgba(37,99,235,0.24)',
    textDark: '#93C5FD',
    borderDark: 'rgba(96,165,250,0.45)',
  },
  {
    id: 'vfx',
    label: 'Visual Effects (VFX)',
    shortLabel: 'VFX',
    department: 'VFX Supervisor',
    hex: '#0891B2',
    bgLight: '#CFFAFE',
    textLight: '#155E75',
    borderLight: '#67E8F9',
    bgDark: 'rgba(8,145,178,0.24)',
    textDark: '#67E8F9',
    borderDark: 'rgba(34,211,238,0.45)',
  },
  {
    id: 'set_dressing',
    label: 'Set Dressing',
    shortLabel: 'Set Dress',
    department: 'Art Direction',
    hex: '#0D9488',
    bgLight: '#CCFBF1',
    textLight: '#115E59',
    borderLight: '#5EEAD4',
    bgDark: 'rgba(13,148,136,0.24)',
    textDark: '#5EEAD4',
    borderDark: 'rgba(45,212,191,0.45)',
  },
  {
    id: 'sound',
    label: 'Sound / Music',
    shortLabel: 'Sound',
    department: 'Sound / Playback',
    hex: '#475569',
    bgLight: '#F1F5F9',
    textLight: '#334155',
    borderLight: '#CBD5E1',
    bgDark: 'rgba(100,116,139,0.28)',
    textDark: '#CBD5E1',
    borderDark: 'rgba(148,163,184,0.45)',
  },
  {
    id: 'equipment',
    label: 'Special Equipment',
    shortLabel: 'Equip',
    department: 'Camera / Grip / Electric',
    hex: '#D97706',
    bgLight: '#FEF3C7',
    textLight: '#92400E',
    borderLight: '#FBBF24',
    bgDark: 'rgba(217,119,6,0.24)',
    textDark: '#FBBF24',
    borderDark: 'rgba(245,158,11,0.45)',
  },
  {
    id: 'animals',
    label: 'Animals / Livestock',
    shortLabel: 'Animals',
    department: 'Animal Wrangler',
    hex: '#65A30D',
    bgLight: '#ECFCCB',
    textLight: '#3F6212',
    borderLight: '#BEF264',
    bgDark: 'rgba(101,163,13,0.24)',
    textDark: '#BEF264',
    borderDark: 'rgba(163,230,53,0.45)',
  },
  {
    id: 'notes',
    label: 'Production Notes / Permits',
    shortLabel: 'Notes',
    department: 'Production Office',
    hex: '#4F46E5',
    bgLight: '#E0E7FF',
    textLight: '#3730A3',
    borderLight: '#A5B4FC',
    bgDark: 'rgba(79,70,229,0.24)',
    textDark: '#A5B4FC',
    borderDark: 'rgba(129,140,248,0.45)',
  },
] as const;

export function getBreakdownCategorySpec(id: BreakdownCategoryId): BreakdownCategorySpec {
  return (
    BREAKDOWN_CATEGORIES.find((c) => c.id === id) ||
    BREAKDOWN_CATEGORIES[BREAKDOWN_CATEGORIES.length - 1]
  );
}

export type SceneIntExt = 'INT' | 'EXT' | 'INT/EXT' | 'OTHER';
export type SceneTimeOfDay = 'DAY' | 'NIGHT' | 'DAWN' | 'DUSK' | 'OTHER';
export type BreakdownSceneStatus = 'Draft' | 'Tagged' | 'Locked' | 'Shot';
export type BreakdownElementReadiness = 'Needed' | 'Sourcing' | 'Confirmed' | 'On Set';

export interface BreakdownElementTag {
  id: string;
  name: string;
  category: BreakdownCategoryId;
  quantity: number;
  note?: string;
  matchedText?: string;
  autoDetected?: boolean;
  castId?: number;
}

export interface BreakdownElementMasterMeta {
  key: string; // `${category}::${normalizedName}`
  readiness: BreakdownElementReadiness;
  owner?: string;
  note?: string;
  castId?: number;
  linkedTaskId?: string;
}

export interface BreakdownSceneSheet {
  id: string;
  sceneNumber: string;
  heading: string;
  intExt: SceneIntExt;
  location: string;
  timeOfDay: SceneTimeOfDay;
  synopsis: string;
  pageEighths: number; // Film eighths: 8 = 1 full page, 11 = 1 3/8 pgs
  estShootMinutes: number;
  scriptDay: string;
  unit: 'Main Unit' | '2nd Unit' | 'Splinter Unit';
  status: BreakdownSceneStatus;
  elements: BreakdownElementTag[];
  lines: ScreenplayLine[];
  scheduleNotes?: string;
  omitted?: boolean;
}

export interface StripboardShootDay {
  id: string;
  dayNumber: number;
  label: string;
  shootDate?: string;
  locationHeader?: string;
  notes?: string;
  sceneIds: string[];
}

export interface ProjectBreakdownDocument {
  id: string;
  projectId: string;
  projectName: string;
  screenplayId: number;
  screenplayName: string;
  title: string;
  scenes: BreakdownSceneSheet[];
  shootDays: StripboardShootDay[];
  unscheduledSceneIds: string[];
  castIdMap: Record<string, number>; // normalized UPPERCASE cast name -> Cast ID #
  elementMetaByKey: Record<string, BreakdownElementMasterMeta>;
  targetPagesPerDayEighths: number; // default 48 (= 6 pages)
  lastSyncedAt: number;
  updatedAt: number;
  lastEditedBy: string;
}

export interface StripColorSpec {
  key: string;
  label: string;
  stripBgLight: string;
  stripBorderLight: string;
  stripTextLight: string;
  accentBarHex: string;
  stripBgDark: string;
  stripBorderDark: string;
  stripTextDark: string;
}

/**
 * Authentic Hollywood / Indian Film Stripboard Color Standards:
 * INT DAY = White, EXT DAY = Yellow, INT NIGHT = Blue, EXT NIGHT = Green, DAWN/DUSK = Peach/Amber
 */
export function getStripColorSpec(
  intExt: SceneIntExt,
  timeOfDay: SceneTimeOfDay
): StripColorSpec {
  if (timeOfDay === 'DAWN' || timeOfDay === 'DUSK') {
    return {
      key: 'MAGIC',
      label: `${intExt} · ${timeOfDay}`,
      stripBgLight: '#FFF7ED',
      stripBorderLight: '#FDBA74',
      stripTextLight: '#7C2D12',
      accentBarHex: '#F97316',
      stripBgDark: 'rgba(249,115,22,0.16)',
      stripBorderDark: 'rgba(251,146,60,0.45)',
      stripTextDark: '#FED7AA',
    };
  }
  if (intExt === 'EXT' && timeOfDay === 'NIGHT') {
    return {
      key: 'EXT_NIGHT',
      label: 'EXT · NIGHT',
      stripBgLight: '#ECFDF5',
      stripBorderLight: '#6EE7B7',
      stripTextLight: '#065F46',
      accentBarHex: '#10B981',
      stripBgDark: 'rgba(16,185,129,0.16)',
      stripBorderDark: 'rgba(52,211,153,0.45)',
      stripTextDark: '#A7F3D0',
    };
  }
  if ((intExt === 'INT' || intExt === 'INT/EXT') && timeOfDay === 'NIGHT') {
    return {
      key: 'INT_NIGHT',
      label: `${intExt} · NIGHT`,
      stripBgLight: '#EFF6FF',
      stripBorderLight: '#93C5FD',
      stripTextLight: '#1E3A8A',
      accentBarHex: '#2563EB',
      stripBgDark: 'rgba(37,99,235,0.18)',
      stripBorderDark: 'rgba(96,165,250,0.45)',
      stripTextDark: '#BFDBFE',
    };
  }
  if (intExt === 'EXT') {
    return {
      key: 'EXT_DAY',
      label: 'EXT · DAY',
      stripBgLight: '#FEFCE8',
      stripBorderLight: '#FDE047',
      stripTextLight: '#713F12',
      accentBarHex: '#EAB308',
      stripBgDark: 'rgba(234,179,8,0.16)',
      stripBorderDark: 'rgba(250,204,21,0.45)',
      stripTextDark: '#FEF08A',
    };
  }
  return {
    key: 'INT_DAY',
    label: `${intExt === 'OTHER' ? 'INT' : intExt} · DAY`,
    stripBgLight: '#FFFFFF',
    stripBorderLight: '#CBD5E1',
    stripTextLight: '#172B4D',
    accentBarHex: '#64748B',
    stripBgDark: '#1C2128',
    stripBorderDark: '#3B434E',
    stripTextDark: '#F0F6FC',
  };
}

export function normalizeElementKey(category: BreakdownCategoryId, name: string): string {
  return `${category}::${(name || '').trim().toLowerCase().replace(/\s+/g, ' ')}`;
}

export function cleanCharacterNameForBreakdown(raw: string): string {
  return (raw || '')
    .replace(/\((V\.O\.|O\.S\.|O\.C\.|CONT'D|CONT’D|PRE-LAP|FILTERED|OFF|ON PHONE)\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses a screenplay slugline (English or Tamil mixed) into INT/EXT, Location, and Time of Day.
 */
export function parseSceneHeadingMeta(headingText: string): {
  intExt: SceneIntExt;
  location: string;
  timeOfDay: SceneTimeOfDay;
} {
  const raw = (headingText || '').trim();
  const upper = raw.toUpperCase();

  let intExt: SceneIntExt = 'OTHER';
  let remainder = raw;

  const ieMatch = raw.match(/^\s*(INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\/E\.?|INT\.?|EXT\.?)\s*[-.:]?\s*/i);
  if (ieMatch) {
    const token = ieMatch[1].toUpperCase();
    if (token.includes('/') || token.startsWith('I/E')) {
      intExt = 'INT/EXT';
    } else if (token.startsWith('EXT')) {
      intExt = 'EXT';
    } else {
      intExt = 'INT';
    }
    remainder = raw.slice(ieMatch[0].length).trim();
  } else if (upper.includes('உள்') && upper.includes('வெளி')) {
    intExt = 'INT/EXT';
  } else if (upper.includes('வெளி')) {
    intExt = 'EXT';
  } else if (upper.includes('உள்')) {
    intExt = 'INT';
  }

  let timeOfDay: SceneTimeOfDay = 'DAY';
  const parts = remainder.split(/\s+[-–—]\s+/);
  let location = remainder;

  if (parts.length >= 2) {
    const tail = parts[parts.length - 1].trim().toUpperCase();
    location = parts.slice(0, -1).join(' - ').trim();
    if (/(NIGHT|MIDNIGHT|LATE NIGHT|EVENING|SPACE|DARK|இரவு)/i.test(tail)) {
      timeOfDay = 'NIGHT';
    } else if (/(DAWN|SUNRISE|EARLY MORNING|அதிகாலை)/i.test(tail)) {
      timeOfDay = 'DAWN';
    } else if (/(DUSK|SUNSET|TWILIGHT|MAGIC HOUR|மாலை)/i.test(tail)) {
      timeOfDay = 'DUSK';
    } else if (/(DAY|MORNING|AFTERNOON|NOON|CONTINUOUS|LATER|SAME|பகல்)/i.test(tail)) {
      timeOfDay = 'DAY';
    } else {
      timeOfDay = 'DAY';
    }
  } else {
    if (/(NIGHT|MIDNIGHT|SPACE|இரவு)/i.test(upper)) timeOfDay = 'NIGHT';
    else if (/(DAWN|SUNRISE|அதிகாலை)/i.test(upper)) timeOfDay = 'DAWN';
    else if (/(DUSK|SUNSET|மாலை)/i.test(upper)) timeOfDay = 'DUSK';
  }

  return {
    intExt,
    location: location || raw || 'UNTITLED LOCATION',
    timeOfDay,
  };
}

/**
 * Estimates film script page length in standard 1/8ths (55 lines ~= 1 page = 8 eighths).
 */
export function estimateSceneEighths(lines: ScreenplayLine[]): number {
  let visualLines = 0;
  for (const line of lines || []) {
    const txt = (line.text || '').trim();
    if (!txt) continue;
    const charsPerLine = line.type === 'dialogue' ? 35 : line.type === 'parenthetical' ? 24 : 58;
    const wrapped = Math.max(1, Math.ceil(txt.length / charsPerLine));
    const spacing = line.type === 'scene' ? 2 : line.type === 'character' ? 1 : 0.6;
    visualLines += wrapped + spacing;
  }
  const rawEighths = Math.round((visualLines / 52) * 8);
  return Math.max(1, rawEighths);
}

/**
 * Formats film eighths cleanly (e.g. 4 -> "4/8 pg", 8 -> "1 pg", 11 -> "1 3/8 pgs").
 */
export function formatPageEighths(eighths: number): string {
  const safe = Math.max(0, Math.round(eighths || 0));
  if (safe === 0) return '0/8 pg';
  const whole = Math.floor(safe / 8);
  const rem = safe % 8;
  if (whole === 0) return `${rem}/8 pg`;
  if (rem === 0) return whole === 1 ? '1 pg' : `${whole} pgs`;
  return `${whole} ${rem}/8 pgs`;
}

export function formatShootMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes || 0));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Parses a ScreenplayDoc into a structured ProjectBreakdownDocument or non-destructively re-syncs
 * an existing breakdown while preserving manual element tags, readiness statuses, and stripboard schedule.
 */
export function buildOrSyncBreakdownFromScreenplay(
  existingDoc: ProjectBreakdownDocument | null,
  params: {
    project: Project;
    screenplay: ScreenplayDoc;
    actorLabel?: string;
    nowMs?: number;
  }
): ProjectBreakdownDocument {
  const nowMs = params.nowMs ?? Date.now();
  const lines = params.screenplay.lines || [];

  // Group lines into scenes
  interface RawSceneBlock {
    sceneNumber: string;
    heading: string;
    lines: ScreenplayLine[];
  }
  const blocks: RawSceneBlock[] = [];
  let current: RawSceneBlock | null = null;
  let autoSceneCounter = 0;

  for (const line of lines) {
    if (line.type === 'scene') {
      autoSceneCounter += 1;
      const num = (line.lockedSceneNumber || '').trim() || String(autoSceneCounter);
      current = {
        sceneNumber: num,
        heading: (line.text || '').trim() || `SCENE ${num}`,
        lines: [line],
      };
      blocks.push(current);
    } else {
      if (!current) {
        autoSceneCounter += 1;
        current = {
          sceneNumber: String(autoSceneCounter),
          heading: 'INT. OPENING SEQUENCE - DAY',
          lines: [],
        };
        blocks.push(current);
      }
      current.lines.push(line);
    }
  }

  // Fallback if screenplay is completely empty
  if (blocks.length === 0) {
    blocks.push({
      sceneNumber: '1',
      heading: 'INT. STUDIO STAGE - DAY',
      lines: [],
    });
  }

  const nextCastIdMap: Record<string, number> = { ...(existingDoc?.castIdMap || {}) };
  let maxCastId = Object.values(nextCastIdMap).reduce((m, v) => Math.max(m, v), 0);

  const assignCastId = (name: string): number => {
    const key = name.trim().toUpperCase();
    if (!nextCastIdMap[key]) {
      maxCastId += 1;
      nextCastIdMap[key] = maxCastId;
    }
    return nextCastIdMap[key];
  };

  const existingBySceneNum = new Map<string, BreakdownSceneSheet>();
  const existingByHeading = new Map<string, BreakdownSceneSheet>();
  (existingDoc?.scenes || []).forEach((sc) => {
    existingBySceneNum.set(sc.sceneNumber, sc);
    existingByHeading.set(sc.heading.trim().toUpperCase(), sc);
  });

  const nextElementMeta: Record<string, BreakdownElementMasterMeta> = {
    ...(existingDoc?.elementMetaByKey || {}),
  };

  const nextScenes: BreakdownSceneSheet[] = blocks.map((blk, idx) => {
    const meta = parseSceneHeadingMeta(blk.heading);
    const prevScene =
      existingBySceneNum.get(blk.sceneNumber) ||
      existingByHeading.get(blk.heading.trim().toUpperCase());

    const sceneId =
      prevScene?.id || `bd-sc-${params.screenplay.id}-${blk.sceneNumber}-${idx + 1}`;
    const pageEighths = estimateSceneEighths(blk.lines);

    // Build synopsis from first non-empty descriptive line (action, shot, or dialogue)
    const firstAction =
      blk.lines.find(
        (l) =>
          (l.type === 'action' || l.type === 'none') &&
          (l.text || '').trim().length > 0
      ) ||
      blk.lines.find(
        (l) => l.type !== 'scene' && l.type !== 'character' && (l.text || '').trim().length > 0
      );
    const autoSynopsis = firstAction
      ? firstAction.text.trim().slice(0, 140)
      : `Scene ${blk.sceneNumber} at ${meta.location}`;

    // Auto-detect cast from character lines
    const detectedCastNames = new Set<string>();
    blk.lines.forEach((l) => {
      if (l.type === 'character') {
        const clean = cleanCharacterNameForBreakdown(l.text);
        if (clean.length >= 2) detectedCastNames.add(clean);
      }
    });

    // Preserve existing manual/tagged elements
    const preservedElements: BreakdownElementTag[] = prevScene ? [...prevScene.elements] : [];
    const existingKeys = new Set(
      preservedElements.map((el) => normalizeElementKey(el.category, el.name))
    );

    detectedCastNames.forEach((castName) => {
      const key = normalizeElementKey('cast', castName);
      const castId = assignCastId(castName);
      if (!existingKeys.has(key)) {
        preservedElements.push({
          id: `el-cast-${sceneId}-${castId}`,
          name: castName,
          category: 'cast',
          quantity: 1,
          autoDetected: true,
          castId,
        });
        existingKeys.add(key);
      } else {
        // Ensure castId is updated
        const target = preservedElements.find(
          (el) => normalizeElementKey(el.category, el.name) === key
        );
        if (target && !target.castId) target.castId = castId;
      }
      if (!nextElementMeta[key]) {
        nextElementMeta[key] = {
          key,
          readiness: 'Confirmed',
          castId,
        };
      } else if (!nextElementMeta[key].castId) {
        nextElementMeta[key] = { ...nextElementMeta[key], castId };
      }
    });

    return {
      id: sceneId,
      sceneNumber: blk.sceneNumber,
      heading: blk.heading,
      intExt: meta.intExt,
      location: meta.location,
      timeOfDay: meta.timeOfDay,
      synopsis: prevScene?.synopsis || autoSynopsis,
      pageEighths,
      estShootMinutes:
        prevScene?.estShootMinutes || Math.max(30, Math.round((pageEighths / 8) * 90)),
      scriptDay: prevScene?.scriptDay || 'Day 1',
      unit: prevScene?.unit || 'Main Unit',
      status:
        prevScene?.status ||
        (preservedElements.length > 0 ? 'Tagged' : 'Draft'),
      elements: preservedElements,
      lines: blk.lines,
      scheduleNotes: prevScene?.scheduleNotes,
      omitted: prevScene?.omitted,
    };
  });

  // Preserve or seed Stripboard Shoot Days
  const validSceneIdSet = new Set(nextScenes.map((s) => s.id));
  let shootDays: StripboardShootDay[] = [];
  let unscheduledSceneIds: string[] = [];

  if (existingDoc && existingDoc.shootDays.length > 0) {
    const alreadyPlaced = new Set<string>();
    shootDays = existingDoc.shootDays.map((d, idx) => {
      const kept = d.sceneIds.filter((sid) => {
        if (!validSceneIdSet.has(sid) || alreadyPlaced.has(sid)) return false;
        alreadyPlaced.add(sid);
        return true;
      });
      return { ...d, dayNumber: idx + 1, sceneIds: kept };
    });

    // Keep explicitly unscheduled scenes + append brand-new synced scenes to unscheduled tray
    const keptUnscheduled = (existingDoc.unscheduledSceneIds || []).filter((sid) => {
      if (!validSceneIdSet.has(sid) || alreadyPlaced.has(sid)) return false;
      alreadyPlaced.add(sid);
      return true;
    });
    const brandNew = nextScenes
      .map((s) => s.id)
      .filter((sid) => !alreadyPlaced.has(sid));
    unscheduledSceneIds = [...keptUnscheduled, ...brandNew];
  } else {
    // Auto-seed balanced Shoot Days (~4-5 pages or 3-4 scenes per day) for immediate visual stripboard!
    const dayBuckets: string[][] = [[]];
    let currentEighths = 0;
    for (const sc of nextScenes) {
      if (
        dayBuckets[dayBuckets.length - 1].length >= 4 ||
        (currentEighths + sc.pageEighths > 36 && dayBuckets[dayBuckets.length - 1].length > 0)
      ) {
        dayBuckets.push([]);
        currentEighths = 0;
      }
      dayBuckets[dayBuckets.length - 1].push(sc.id);
      currentEighths += sc.pageEighths;
    }

    shootDays = dayBuckets.map((sceneIds, idx) => ({
      id: `shoot-day-${idx + 1}-${nowMs}`,
      dayNumber: idx + 1,
      label: `Shoot Day ${idx + 1}`,
      sceneIds,
    }));
    unscheduledSceneIds = [];
  }

  return {
    id: existingDoc?.id || `bd-${params.project.id}-sp-${params.screenplay.id}`,
    projectId: params.project.id,
    projectName: params.project.name,
    screenplayId: params.screenplay.id,
    screenplayName: params.screenplay.name,
    title: existingDoc?.title || `${params.screenplay.name} — Breakdown & Stripboard`,
    scenes: nextScenes,
    shootDays,
    unscheduledSceneIds,
    castIdMap: nextCastIdMap,
    elementMetaByKey: nextElementMeta,
    targetPagesPerDayEighths: existingDoc?.targetPagesPerDayEighths || 48,
    lastSyncedAt: nowMs,
    updatedAt: nowMs,
    lastEditedBy: params.actorLabel || existingDoc?.lastEditedBy || 'Master Admin',
  };
}

/**
 * Adds a tagged breakdown element to the active scene (or to all scenes containing the matched text).
 */
export function addBreakdownElementToScene(
  doc: ProjectBreakdownDocument,
  sceneId: string,
  input: {
    name: string;
    category: BreakdownCategoryId;
    quantity?: number;
    note?: string;
    matchedText?: string;
    tagInAllMatchingScenes?: boolean;
    actorLabel?: string;
  },
  nowMs = Date.now()
): ProjectBreakdownDocument {
  const cleanName = (input.name || '').trim();
  if (!cleanName) return doc;

  const key = normalizeElementKey(input.category, cleanName);
  const nextCastIdMap = { ...doc.castIdMap };
  let castId: number | undefined;
  if (input.category === 'cast') {
    const upper = cleanName.toUpperCase();
    if (!nextCastIdMap[upper]) {
      const maxId = Object.values(nextCastIdMap).reduce((m, v) => Math.max(m, v), 0);
      nextCastIdMap[upper] = maxId + 1;
    }
    castId = nextCastIdMap[upper];
  }

  const searchNeedle = (input.matchedText || cleanName).trim().toLowerCase();

  const nextScenes = doc.scenes.map((sc) => {
    const isTarget =
      sc.id === sceneId ||
      (Boolean(input.tagInAllMatchingScenes) &&
        searchNeedle.length >= 2 &&
        (sc.heading.toLowerCase().includes(searchNeedle) ||
          sc.lines.some((l) => (l.text || '').toLowerCase().includes(searchNeedle))));
    if (!isTarget) return sc;

    const alreadyIdx = sc.elements.findIndex(
      (el) => normalizeElementKey(el.category, el.name) === key
    );
    if (alreadyIdx >= 0) {
      const updated = [...sc.elements];
      updated[alreadyIdx] = {
        ...updated[alreadyIdx],
        quantity: input.quantity ?? updated[alreadyIdx].quantity,
        note: input.note !== undefined ? input.note : updated[alreadyIdx].note,
        matchedText: input.matchedText || updated[alreadyIdx].matchedText,
        castId: castId ?? updated[alreadyIdx].castId,
      };
      return {
        ...sc,
        status: sc.status === 'Draft' ? 'Tagged' : sc.status,
        elements: updated,
      };
    }

    const newEl: BreakdownElementTag = {
      id: `el-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      category: input.category,
      quantity: Math.max(1, input.quantity ?? 1),
      note: input.note?.trim() || undefined,
      matchedText: input.matchedText?.trim() || undefined,
      castId,
    };

    return {
      ...sc,
      status: sc.status === 'Draft' ? 'Tagged' : sc.status,
      elements: [...sc.elements, newEl],
    };
  });

  const nextMeta = { ...doc.elementMetaByKey };
  if (!nextMeta[key]) {
    nextMeta[key] = {
      key,
      readiness: 'Needed',
      castId,
      note: input.note?.trim() || undefined,
    };
  }

  return {
    ...doc,
    scenes: nextScenes,
    castIdMap: nextCastIdMap,
    elementMetaByKey: nextMeta,
    updatedAt: nowMs,
    lastEditedBy: input.actorLabel || doc.lastEditedBy,
  };
}

export function removeBreakdownElementFromScene(
  doc: ProjectBreakdownDocument,
  sceneId: string,
  elementId: string,
  actorLabel?: string,
  nowMs = Date.now()
): ProjectBreakdownDocument {
  return {
    ...doc,
    scenes: doc.scenes.map((sc) =>
      sc.id === sceneId
        ? { ...sc, elements: sc.elements.filter((el) => el.id !== elementId) }
        : sc
    ),
    updatedAt: nowMs,
    lastEditedBy: actorLabel || doc.lastEditedBy,
  };
}

export function updateBreakdownSceneMeta(
  doc: ProjectBreakdownDocument,
  sceneId: string,
  patch: Partial<
    Pick<
      BreakdownSceneSheet,
      | 'synopsis'
      | 'estShootMinutes'
      | 'scriptDay'
      | 'unit'
      | 'status'
      | 'scheduleNotes'
      | 'intExt'
      | 'location'
      | 'timeOfDay'
      | 'omitted'
    >
  >,
  actorLabel?: string,
  nowMs = Date.now()
): ProjectBreakdownDocument {
  return {
    ...doc,
    scenes: doc.scenes.map((sc) => (sc.id === sceneId ? { ...sc, ...patch } : sc)),
    updatedAt: nowMs,
    lastEditedBy: actorLabel || doc.lastEditedBy,
  };
}

export function updateMasterElementMeta(
  doc: ProjectBreakdownDocument,
  category: BreakdownCategoryId,
  name: string,
  patch: Partial<Omit<BreakdownElementMasterMeta, 'key'>>,
  actorLabel?: string,
  nowMs = Date.now()
): ProjectBreakdownDocument {
  const key = normalizeElementKey(category, name);
  const existing = doc.elementMetaByKey[key] || {
    key,
    readiness: 'Needed' as BreakdownElementReadiness,
  };
  return {
    ...doc,
    elementMetaByKey: {
      ...doc.elementMetaByKey,
      [key]: { ...existing, ...patch, key },
    },
    updatedAt: nowMs,
    lastEditedBy: actorLabel || doc.lastEditedBy,
  };
}

/**
 * Stripboard Management: Add, Update, Delete Shoot Days & Move Strips
 */
export function addStripboardShootDay(
  doc: ProjectBreakdownDocument,
  input?: { label?: string; shootDate?: string; locationHeader?: string; actorLabel?: string },
  nowMs = Date.now()
): ProjectBreakdownDocument {
  const nextNum = doc.shootDays.length + 1;
  const newDay: StripboardShootDay = {
    id: `shoot-day-${nextNum}-${nowMs}-${Math.random().toString(36).slice(2, 5)}`,
    dayNumber: nextNum,
    label: input?.label?.trim() || `Shoot Day ${nextNum}`,
    shootDate: input?.shootDate || '',
    locationHeader: input?.locationHeader || '',
    sceneIds: [],
  };
  return {
    ...doc,
    shootDays: [...doc.shootDays, newDay],
    updatedAt: nowMs,
    lastEditedBy: input?.actorLabel || doc.lastEditedBy,
  };
}

export function updateStripboardShootDay(
  doc: ProjectBreakdownDocument,
  dayId: string,
  patch: Partial<Pick<StripboardShootDay, 'label' | 'shootDate' | 'locationHeader' | 'notes'>>,
  actorLabel?: string,
  nowMs = Date.now()
): ProjectBreakdownDocument {
  return {
    ...doc,
    shootDays: doc.shootDays.map((d) => (d.id === dayId ? { ...d, ...patch } : d)),
    updatedAt: nowMs,
    lastEditedBy: actorLabel || doc.lastEditedBy,
  };
}

export function deleteStripboardShootDay(
  doc: ProjectBreakdownDocument,
  dayId: string,
  actorLabel?: string,
  nowMs = Date.now()
): ProjectBreakdownDocument {
  const target = doc.shootDays.find((d) => d.id === dayId);
  if (!target) return doc;
  const remaining = doc.shootDays
    .filter((d) => d.id !== dayId)
    .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
  return {
    ...doc,
    shootDays: remaining,
    unscheduledSceneIds: [...doc.unscheduledSceneIds, ...target.sceneIds],
    updatedAt: nowMs,
    lastEditedBy: actorLabel || doc.lastEditedBy,
  };
}

/**
 * Moves a scene strip to a target Shoot Day (or 'unscheduled' boneyard) at an optional index.
 */
export function moveSceneStrip(
  doc: ProjectBreakdownDocument,
  sceneId: string,
  targetDayId: string | 'unscheduled',
  targetIndex?: number,
  actorLabel?: string,
  nowMs = Date.now()
): ProjectBreakdownDocument {
  const cleanedDays = doc.shootDays.map((d) => ({
    ...d,
    sceneIds: d.sceneIds.filter((sid) => sid !== sceneId),
  }));
  const cleanedUnscheduled = doc.unscheduledSceneIds.filter((sid) => sid !== sceneId);

  if (targetDayId === 'unscheduled') {
    const idx =
      targetIndex !== undefined
        ? Math.max(0, Math.min(cleanedUnscheduled.length, targetIndex))
        : cleanedUnscheduled.length;
    cleanedUnscheduled.splice(idx, 0, sceneId);
  } else {
    const dayIdx = cleanedDays.findIndex((d) => d.id === targetDayId);
    if (dayIdx === -1) return doc;
    const list = [...cleanedDays[dayIdx].sceneIds];
    const idx =
      targetIndex !== undefined
        ? Math.max(0, Math.min(list.length, targetIndex))
        : list.length;
    list.splice(idx, 0, sceneId);
    cleanedDays[dayIdx] = { ...cleanedDays[dayIdx], sceneIds: list };
  }

  return {
    ...doc,
    shootDays: cleanedDays,
    unscheduledSceneIds: cleanedUnscheduled,
    updatedAt: nowMs,
    lastEditedBy: actorLabel || doc.lastEditedBy,
  };
}

export type StripboardSortStrategy =
  | 'location'
  | 'int_ext_time'
  | 'cast'
  | 'script_order';

/**
 * Auto-sorts scheduled scenes across Shoot Days to optimize company moves, lighting setups, or cast days.
 */
export function autoSortStripboardScenes(
  doc: ProjectBreakdownDocument,
  strategy: StripboardSortStrategy,
  actorLabel?: string,
  nowMs = Date.now()
): ProjectBreakdownDocument {
  const sceneMap = new Map(doc.scenes.map((s) => [s.id, s]));
  const scriptOrderIndex = new Map(doc.scenes.map((s, idx) => [s.id, idx]));

  const scheduledIds = doc.shootDays.flatMap((d) => d.sceneIds);
  const pool =
    scheduledIds.length > 0
      ? scheduledIds
      : doc.scenes.map((s) => s.id);

  const sorted = [...pool].sort((aId, bId) => {
    const a = sceneMap.get(aId);
    const b = sceneMap.get(bId);
    if (!a || !b) return 0;

    if (strategy === 'location') {
      const locCmp = a.location.localeCompare(b.location);
      if (locCmp !== 0) return locCmp;
      const todCmp = a.timeOfDay.localeCompare(b.timeOfDay);
      if (todCmp !== 0) return todCmp;
    } else if (strategy === 'int_ext_time') {
      const ieOrder = (ie: SceneIntExt) =>
        ie === 'EXT' ? 0 : ie === 'INT/EXT' ? 1 : ie === 'INT' ? 2 : 3;
      const todOrder = (t: SceneTimeOfDay) =>
        t === 'DAY' ? 0 : t === 'DAWN' ? 1 : t === 'DUSK' ? 2 : t === 'NIGHT' ? 3 : 4;
      const k1 = ieOrder(a.intExt) * 10 + todOrder(a.timeOfDay);
      const k2 = ieOrder(b.intExt) * 10 + todOrder(b.timeOfDay);
      if (k1 !== k2) return k1 - k2;
      const locCmp = a.location.localeCompare(b.location);
      if (locCmp !== 0) return locCmp;
    } else if (strategy === 'cast') {
      const aLead = a.elements
        .filter((e) => e.category === 'cast')
        .map((e) => e.castId ?? 999)
        .sort((x, y) => x - y)[0] ?? 999;
      const bLead = b.elements
        .filter((e) => e.category === 'cast')
        .map((e) => e.castId ?? 999)
        .sort((x, y) => x - y)[0] ?? 999;
      if (aLead !== bLead) return aLead - bLead;
    }

    return (scriptOrderIndex.get(aId) ?? 0) - (scriptOrderIndex.get(bId) ?? 0);
  });

  // Re-pack cleanly across Shoot Days respecting targetPagesPerDayEighths (or keeping day count balanced)
  const maxPerDayEighths = Math.max(24, doc.targetPagesPerDayEighths || 48);
  const buckets: string[][] = [[]];
  let currEighths = 0;

  for (const sid of sorted) {
    const sc = sceneMap.get(sid);
    const e = sc?.pageEighths || 4;
    if (
      buckets[buckets.length - 1].length > 0 &&
      (currEighths + e > maxPerDayEighths || buckets[buckets.length - 1].length >= 6)
    ) {
      buckets.push([]);
      currEighths = 0;
    }
    buckets[buckets.length - 1].push(sid);
    currEighths += e;
  }

  const nextDays: StripboardShootDay[] = buckets.map((sceneIds, idx) => {
    const prev = doc.shootDays[idx];
    const uniqueLocs = Array.from(
      new Set(
        sceneIds
          .map((id) => sceneMap.get(id)?.location)
          .filter((l): l is string => Boolean(l))
      )
    );
    return {
      id: prev?.id || `shoot-day-${idx + 1}-${nowMs}`,
      dayNumber: idx + 1,
      label: prev?.label || `Shoot Day ${idx + 1}`,
      shootDate: prev?.shootDate || '',
      locationHeader: uniqueLocs.slice(0, 2).join(' · '),
      notes: prev?.notes,
      sceneIds,
    };
  });

  const scheduledSet = new Set(sorted);
  const nextUnscheduled = doc.unscheduledSceneIds.filter((sid) => !scheduledSet.has(sid));

  return {
    ...doc,
    shootDays: nextDays,
    unscheduledSceneIds: nextUnscheduled,
    updatedAt: nowMs,
    lastEditedBy: actorLabel || doc.lastEditedBy,
  };
}

export interface ShootDaySummaryStats {
  sceneCount: number;
  totalEighths: number;
  totalEstMinutes: number;
  uniqueLocations: string[];
  castIds: number[];
  warnings: string[];
}

export function computeShootDaySummary(
  doc: ProjectBreakdownDocument,
  day: StripboardShootDay
): ShootDaySummaryStats {
  const sceneMap = new Map(doc.scenes.map((s) => [s.id, s]));
  let totalEighths = 0;
  let totalEstMinutes = 0;
  const locSet = new Set<string>();
  const castIdSet = new Set<number>();
  const times = new Set<SceneTimeOfDay>();

  for (const sid of day.sceneIds) {
    const sc = sceneMap.get(sid);
    if (!sc) continue;
    totalEighths += sc.pageEighths;
    totalEstMinutes += sc.estShootMinutes;
    if (sc.location) locSet.add(sc.location);
    times.add(sc.timeOfDay);
    sc.elements.forEach((el) => {
      if (el.category === 'cast' && el.castId) castIdSet.add(el.castId);
    });
  }

  const warnings: string[] = [];
  if (totalEighths > (doc.targetPagesPerDayEighths || 48)) {
    warnings.push(
      `Heavy page load (${formatPageEighths(totalEighths)} > ${formatPageEighths(
        doc.targetPagesPerDayEighths || 48
      )})`
    );
  }
  if (locSet.size >= 3) {
    warnings.push(`${locSet.size} company moves / locations`);
  }
  if (times.has('DAY') && times.has('NIGHT')) {
    warnings.push('Split Day + Night shift');
  }

  return {
    sceneCount: day.sceneIds.length,
    totalEighths,
    totalEstMinutes,
    uniqueLocations: Array.from(locSet),
    castIds: Array.from(castIdSet).sort((a, b) => a - b),
    warnings,
  };
}

export interface AggregatedMasterElement {
  key: string;
  name: string;
  category: BreakdownCategoryId;
  castId?: number;
  totalQuantity: number;
  sceneIds: string[];
  sceneNumbers: string[];
  shootDayNumbers: number[];
  readiness: BreakdownElementReadiness;
  owner?: string;
  note?: string;
  linkedTaskId?: string;
}

/**
 * Aggregates every tagged element across all scenes, linking scene numbers & scheduled shoot days.
 */
export function aggregateMasterElements(
  doc: ProjectBreakdownDocument
): AggregatedMasterElement[] {
  const sceneToDayNum = new Map<string, number>();
  doc.shootDays.forEach((d) => {
    d.sceneIds.forEach((sid) => sceneToDayNum.set(sid, d.dayNumber));
  });

  const map = new Map<string, AggregatedMasterElement>();

  for (const sc of doc.scenes) {
    for (const el of sc.elements) {
      const key = normalizeElementKey(el.category, el.name);
      const existing = map.get(key);
      const dayNum = sceneToDayNum.get(sc.id);
      const meta = doc.elementMetaByKey[key];

      if (!existing) {
        map.set(key, {
          key,
          name: el.name,
          category: el.category,
          castId: el.castId ?? meta?.castId,
          totalQuantity: Math.max(1, el.quantity || 1),
          sceneIds: [sc.id],
          sceneNumbers: [sc.sceneNumber],
          shootDayNumbers: dayNum ? [dayNum] : [],
          readiness: meta?.readiness || (el.category === 'cast' ? 'Confirmed' : 'Needed'),
          owner: meta?.owner,
          note: meta?.note || el.note,
          linkedTaskId: meta?.linkedTaskId,
        });
      } else {
        existing.totalQuantity = Math.max(existing.totalQuantity, el.quantity || 1);
        if (!existing.sceneIds.includes(sc.id)) {
          existing.sceneIds.push(sc.id);
          existing.sceneNumbers.push(sc.sceneNumber);
        }
        if (dayNum && !existing.shootDayNumbers.includes(dayNum)) {
          existing.shootDayNumbers.push(dayNum);
          existing.shootDayNumbers.sort((a, b) => a - b);
        }
        if (!existing.note && el.note) existing.note = el.note;
      }
    }
  }

  const catOrder = new Map(BREAKDOWN_CATEGORIES.map((c, idx) => [c.id, idx]));

  return Array.from(map.values()).sort((a, b) => {
    const cCmp = (catOrder.get(a.category) ?? 99) - (catOrder.get(b.category) ?? 99);
    if (cCmp !== 0) return cCmp;
    if (a.category === 'cast' && b.category === 'cast') {
      return (a.castId ?? 999) - (b.castId ?? 999);
    }
    return a.name.localeCompare(b.name);
  });
}

export type DoodCellCode = '' | 'SW' | 'W' | 'H' | 'WF' | 'SWF';

export interface DoodMatrixRow {
  key: string;
  name: string;
  category: BreakdownCategoryId;
  castId?: number;
  cellsByDayId: Record<string, DoodCellCode>;
  workDays: number;
  holdDays: number;
  totalDaysSpan: number;
}

/**
 * Computes industry-standard Day Out of Days (DOOD) Matrix:
 * SW (Start-Work), W (Work), H (Hold), WF (Work-Finish), SWF (Start-Work-Finish single day).
 */
export function computeDayOutOfDaysMatrix(
  doc: ProjectBreakdownDocument,
  categoryFilter: BreakdownCategoryId | 'all' = 'cast'
): DoodMatrixRow[] {
  const master = aggregateMasterElements(doc).filter((el) =>
    categoryFilter === 'all' ? true : el.category === categoryFilter
  );
  const sceneMap = new Map(doc.scenes.map((s) => [s.id, s]));

  return master.map((el) => {
    const workDayIndices: number[] = [];

    doc.shootDays.forEach((day, idx) => {
      const worksToday = day.sceneIds.some((sid) => {
        const sc = sceneMap.get(sid);
        if (!sc) return false;
        return sc.elements.some(
          (tag) => normalizeElementKey(tag.category, tag.name) === el.key
        );
      });
      if (worksToday) workDayIndices.push(idx);
    });

    const cellsByDayId: Record<string, DoodCellCode> = {};
    const firstIdx = workDayIndices.length > 0 ? workDayIndices[0] : -1;
    const lastIdx =
      workDayIndices.length > 0 ? workDayIndices[workDayIndices.length - 1] : -1;
    const workSet = new Set(workDayIndices);

    let holdDays = 0;

    doc.shootDays.forEach((day, idx) => {
      if (workSet.has(idx)) {
        if (firstIdx === lastIdx) {
          cellsByDayId[day.id] = 'SWF';
        } else if (idx === firstIdx) {
          cellsByDayId[day.id] = 'SW';
        } else if (idx === lastIdx) {
          cellsByDayId[day.id] = 'WF';
        } else {
          cellsByDayId[day.id] = 'W';
        }
      } else if (firstIdx !== -1 && idx > firstIdx && idx < lastIdx) {
        cellsByDayId[day.id] = 'H';
        holdDays += 1;
      } else {
        cellsByDayId[day.id] = '';
      }
    });

    return {
      key: el.key,
      name: el.name,
      category: el.category,
      castId: el.castId,
      cellsByDayId,
      workDays: workDayIndices.length,
      holdDays,
      totalDaysSpan: firstIdx === -1 ? 0 : lastIdx - firstIdx + 1,
    };
  });
}

/**
 * Counts shots per scene from the project's Shot Lists for live 2-way link display.
 */
export function countShotsBySceneNumber(
  shotList: ProjectShotList | null | undefined
): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!shotList) return counts;
  (shotList.scenes || []).forEach((sc) => {
    const key = String(sc.sceneNumber || '').trim();
    if (!key) return;
    counts[key] = (counts[key] || 0) + (sc.shots || []).length;
  });
  return counts;
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Exports DOOD Matrix as UTF-8 BOM CSV string (full Tamil / Unicode Excel support).
 */
export function buildDoodCsv(
  doc: ProjectBreakdownDocument,
  categoryFilter: BreakdownCategoryId | 'all' = 'cast'
): string {
  const rows = computeDayOutOfDaysMatrix(doc, categoryFilter);
  const headers = [
    'ID',
    'Element / Cast Name',
    'Category',
    ...doc.shootDays.map((d) => `Day ${d.dayNumber}${d.shootDate ? ` (${d.shootDate})` : ''}`),
    'Work Days',
    'Hold Days',
    'Total Span',
  ];

  const lines = [headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(',')];
  for (const r of rows) {
    const vals = [
      r.castId ? `#${r.castId}` : '',
      r.name,
      getBreakdownCategorySpec(r.category).shortLabel,
      ...doc.shootDays.map((d) => r.cellsByDayId[d.id] || ''),
      String(r.workDays),
      String(r.holdDays),
      String(r.totalDaysSpan),
    ];
    lines.push(vals.map((v) => `"${v.replace(/"/g, '""')}"`).join(','));
  }
  return `\uFEFF${lines.join('\n')}`;
}

/**
 * Exports Department Breakdown Checklist as UTF-8 BOM CSV string.
 */
export function buildDepartmentSheetCsv(
  doc: ProjectBreakdownDocument,
  categoryFilter: BreakdownCategoryId | 'all' = 'all'
): string {
  const elements = aggregateMasterElements(doc).filter((e) =>
    categoryFilter === 'all' ? true : e.category === categoryFilter
  );
  const headers = ['Element', 'Category', 'Qty', 'Scenes', 'Shoot Days', 'Status', 'Notes'];
  const lines = [headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(',')];
  for (const el of elements) {
    const spec = getBreakdownCategorySpec(el.category);
    const vals = [
      el.name,
      spec.shortLabel,
      String(el.totalQuantity),
      el.sceneNumbers.map((n) => `Sc ${n}`).join(', '),
      el.shootDayNumbers.map((d) => `Day ${d}`).join(', ') || 'Unscheduled',
      el.readiness,
      el.note || '',
    ];
    lines.push(vals.map((v) => `"${v.replace(/"/g, '""')}"`).join(','));
  }
  return `\uFEFF${lines.join('\n')}`;
}

/**
 * Exports Shooting Schedule as UTF-8 BOM CSV string.
 */
export function buildShootingScheduleCsv(doc: ProjectBreakdownDocument): string {
  const sceneMap = new Map(doc.scenes.map((s) => [s.id, s]));
  const headers = [
    'Shoot Day',
    'Shoot Date',
    'Scene #',
    'INT / EXT',
    'Set / Location',
    'Day / Night',
    'Pages',
    'Cast',
    'Est. Time',
    'Synopsis',
  ];
  const lines = [headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(',')];
  for (const day of doc.shootDays) {
    for (const sid of day.sceneIds) {
      const sc = sceneMap.get(sid);
      if (!sc) continue;
      const castNames = sc.elements
        .filter((e) => e.category === 'cast')
        .map((e) => (e.castId ? `#${e.castId} ${e.name}` : e.name))
        .join(', ');
      const vals = [
        day.label,
        day.shootDate || '',
        `Sc ${sc.sceneNumber}`,
        sc.intExt,
        sc.location,
        sc.timeOfDay,
        formatPageEighths(sc.pageEighths),
        castNames,
        formatShootMinutes(sc.estShootMinutes),
        sc.synopsis || '',
      ];
      lines.push(vals.map((v) => `"${v.replace(/"/g, '""')}"`).join(','));
    }
  }
  return `\uFEFF${lines.join('\n')}`;
}

/**
 * Builds print-ready HTML for the Color-Coded Shooting Schedule (Stripboard).
 */
export function buildShootingSchedulePdfHtml(
  doc: ProjectBreakdownDocument,
  project: Project
): string {
  const sceneMap = new Map(doc.scenes.map((s) => [s.id, s]));
  const totalEighths = doc.scenes.reduce((sum, s) => sum + s.pageEighths, 0);

  const daySections = doc.shootDays
    .map((day) => {
      const stats = computeShootDaySummary(doc, day);
      const rows = day.sceneIds
        .map((sid) => {
          const sc = sceneMap.get(sid);
          if (!sc) return '';
          const color = getStripColorSpec(sc.intExt, sc.timeOfDay);
          const castBadges = sc.elements
            .filter((e) => e.category === 'cast')
            .map((e) => (e.castId ? `#${e.castId} ${e.name}` : e.name))
            .join(', ');
          return `
            <tr style="background:${color.stripBgLight};color:${color.stripTextLight};">
              <td style="border-left:5px solid ${color.accentBarHex};font-weight:700;padding:8px 10px;">Sc ${escapeHtml(sc.sceneNumber)}</td>
              <td style="padding:8px 10px;font-weight:700;">${escapeHtml(sc.intExt)}</td>
              <td style="padding:8px 10px;">
                <div style="font-weight:700;">${escapeHtml(sc.location)}</div>
                <div style="font-size:11px;opacity:0.85;">${escapeHtml(sc.synopsis)}</div>
              </td>
              <td style="padding:8px 10px;font-weight:700;">${escapeHtml(sc.timeOfDay)}</td>
              <td style="padding:8px 10px;">${escapeHtml(formatPageEighths(sc.pageEighths))}</td>
              <td style="padding:8px 10px;font-size:11px;">${escapeHtml(castBadges || '—')}</td>
              <td style="padding:8px 10px;font-size:11px;">${escapeHtml(formatShootMinutes(sc.estShootMinutes))}</td>
            </tr>
          `;
        })
        .join('');

      return `
        <div style="margin-bottom:20px;page-break-inside:avoid;">
          <div style="background:#172B4D;color:#FFFFFF;padding:8px 12px;border-radius:6px 6px 0 0;display:flex;justify-content:space-between;align-items:center;">
            <strong>${escapeHtml(day.label)}${day.shootDate ? ` · ${escapeHtml(day.shootDate)}` : ''}${day.locationHeader ? ` — ${escapeHtml(day.locationHeader)}` : ''}</strong>
            <span style="font-size:12px;">${stats.sceneCount} Scenes · ${escapeHtml(formatPageEighths(stats.totalEighths))} · Est. ${escapeHtml(formatShootMinutes(stats.totalEstMinutes))}</span>
          </div>
          <table style="width:100%;border-collapse:collapse;border:1px solid #CBD5E1;font-size:12px;">
            <thead>
              <tr style="background:#F4F5F7;color:#42526E;text-align:left;font-size:11px;">
                <th style="padding:6px 10px;border-bottom:1px solid #CBD5E1;">Scene</th>
                <th style="padding:6px 10px;border-bottom:1px solid #CBD5E1;">I/E</th>
                <th style="padding:6px 10px;border-bottom:1px solid #CBD5E1;">Set / Synopsis</th>
                <th style="padding:6px 10px;border-bottom:1px solid #CBD5E1;">D/N</th>
                <th style="padding:6px 10px;border-bottom:1px solid #CBD5E1;">Pages</th>
                <th style="padding:6px 10px;border-bottom:1px solid #CBD5E1;">Cast</th>
                <th style="padding:6px 10px;border-bottom:1px solid #CBD5E1;">Est.</th>
              </tr>
            </thead>
            <tbody>${rows || '<tr><td colspan="7" style="padding:10px;color:#6B778C;">No scenes scheduled for this day.</td></tr>'}</tbody>
          </table>
        </div>
      `;
    })
    .join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(project.name)} — Shooting Schedule (Stripboard)</title>
<style>body{font-family:'Noto Sans Tamil','Latha','Nirmala UI',Inter,system-ui,sans-serif;color:#172B4D;margin:24px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}@media print{body{margin:10mm;}}</style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0052CC;padding-bottom:12px;margin-bottom:18px;">
    <div>
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#0052CC;text-transform:uppercase;">Film Studio · Stripboard Shooting Schedule</div>
      <h1 style="margin:4px 0 0;font-size:22px;">${escapeHtml(project.name)}</h1>
      <div style="font-size:12px;color:#5E6C84;margin-top:2px;">Script: ${escapeHtml(doc.screenplayName)}</div>
    </div>
    <div style="text-align:right;font-size:12px;color:#42526E;">
      <div><strong>${doc.shootDays.length}</strong> Shoot Days · <strong>${doc.scenes.length}</strong> Scenes</div>
      <div>Total Script: <strong>${escapeHtml(formatPageEighths(totalEighths))}</strong></div>
    </div>
  </div>
  ${daySections}
</body>
</html>`;
}

/**
 * Builds print-ready HTML for the Day Out of Days (DOOD) Report.
 */
export function buildDoodReportPdfHtml(
  doc: ProjectBreakdownDocument,
  project: Project,
  categoryFilter: BreakdownCategoryId | 'all' = 'cast'
): string {
  const rows = computeDayOutOfDaysMatrix(doc, categoryFilter);
  const titleLabel =
    categoryFilter === 'all'
      ? 'All Production Elements'
      : getBreakdownCategorySpec(categoryFilter).label;

  const headCols = doc.shootDays
    .map(
      (d) =>
        `<th style="padding:6px 8px;border:1px solid #CBD5E1;text-align:center;">D${d.dayNumber}</th>`
    )
    .join('');

  const bodyRows = rows
    .map((r) => {
      const cells = doc.shootDays
        .map((d) => {
          const code = r.cellsByDayId[d.id] || '';
          const bg =
            code === 'SW' || code === 'SWF'
              ? '#DCFCE7'
              : code === 'WF'
              ? '#FEE2E2'
              : code === 'W'
              ? '#DBEAFE'
              : code === 'H'
              ? '#FEF9C3'
              : '#FFFFFF';
          return `<td style="padding:6px 8px;border:1px solid #CBD5E1;text-align:center;font-weight:700;background:${bg};">${code}</td>`;
        })
        .join('');
      return `
        <tr>
          <td style="padding:6px 8px;border:1px solid #CBD5E1;font-weight:700;">${r.castId ? `#${r.castId} ` : ''}${escapeHtml(r.name)}</td>
          ${cells}
          <td style="padding:6px 8px;border:1px solid #CBD5E1;text-align:center;font-weight:700;">${r.workDays}</td>
          <td style="padding:6px 8px;border:1px solid #CBD5E1;text-align:center;">${r.holdDays}</td>
          <td style="padding:6px 8px;border:1px solid #CBD5E1;text-align:center;">${r.totalDaysSpan}</td>
        </tr>
      `;
    })
    .join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(project.name)} — Day Out of Days (DOOD)</title>
<style>body{font-family:'Noto Sans Tamil','Latha','Nirmala UI',Inter,system-ui,sans-serif;color:#172B4D;margin:24px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}@media print{body{margin:10mm;}}</style>
</head>
<body>
  <h1 style="margin:0 0 4px;font-size:20px;">${escapeHtml(project.name)} — Day Out of Days (DOOD)</h1>
  <div style="font-size:12px;color:#5E6C84;margin-bottom:14px;">Category: ${escapeHtml(titleLabel)} · Legend: SW = Start/Work, W = Work, H = Hold, WF = Work/Finish, SWF = Single Day</div>
  <table style="width:100%;border-collapse:collapse;font-size:12px;">
    <thead>
      <tr style="background:#F4F5F7;">
        <th style="padding:6px 8px;border:1px solid #CBD5E1;text-align:left;">Name</th>
        ${headCols}
        <th style="padding:6px 8px;border:1px solid #CBD5E1;">Work</th>
        <th style="padding:6px 8px;border:1px solid #CBD5E1;">Hold</th>
        <th style="padding:6px 8px;border:1px solid #CBD5E1;">Span</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  </table>
</body>
</html>`;
}

/**
 * Builds print-ready HTML for a Department Breakdown Checklist Report.
 */
export function buildDepartmentSheetPdfHtml(
  doc: ProjectBreakdownDocument,
  project: Project,
  categoryFilter: BreakdownCategoryId | 'all' = 'all'
): string {
  const elements = aggregateMasterElements(doc).filter((e) =>
    categoryFilter === 'all' ? true : e.category === categoryFilter
  );
  const specLabel =
    categoryFilter === 'all'
      ? 'All Departments'
      : `${getBreakdownCategorySpec(categoryFilter).label} (${getBreakdownCategorySpec(categoryFilter).department})`;

  const rows = elements
    .map((el) => {
      const spec = getBreakdownCategorySpec(el.category);
      return `
        <tr>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;font-weight:700;">${escapeHtml(el.name)}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;"><span style="background:${spec.bgLight};color:${spec.textLight};padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700;">${escapeHtml(spec.shortLabel)}</span></td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;text-align:center;">${el.totalQuantity}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;">${escapeHtml(el.sceneNumbers.map((n) => `Sc ${n}`).join(', '))}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;">${escapeHtml(el.shootDayNumbers.map((d) => `Day ${d}`).join(', ') || 'Unscheduled')}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;font-weight:700;">${escapeHtml(el.readiness)}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;font-size:11px;">${escapeHtml(el.note || '—')}</td>
        </tr>
      `;
    })
    .join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(project.name)} — Department Breakdown Sheet</title>
<style>body{font-family:'Noto Sans Tamil','Latha','Nirmala UI',Inter,system-ui,sans-serif;color:#172B4D;margin:24px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}@media print{body{margin:10mm;}}</style>
</head>
<body>
  <h1 style="margin:0 0 4px;font-size:20px;">${escapeHtml(project.name)} — Department Breakdown Checklist</h1>
  <div style="font-size:12px;color:#5E6C84;margin-bottom:14px;">Filter: ${escapeHtml(specLabel)} · ${elements.length} Elements</div>
  <table style="width:100%;border-collapse:collapse;font-size:12px;">
    <thead>
      <tr style="background:#F4F5F7;text-align:left;">
        <th style="padding:7px 10px;border:1px solid #CBD5E1;">Element</th>
        <th style="padding:7px 10px;border:1px solid #CBD5E1;">Category</th>
        <th style="padding:7px 10px;border:1px solid #CBD5E1;text-align:center;">Qty</th>
        <th style="padding:7px 10px;border:1px solid #CBD5E1;">Scenes</th>
        <th style="padding:7px 10px;border:1px solid #CBD5E1;">Shoot Days</th>
        <th style="padding:7px 10px;border:1px solid #CBD5E1;">Status</th>
        <th style="padding:7px 10px;border:1px solid #CBD5E1;">Notes</th>
      </tr>
    </thead>
    <tbody>${rows || '<tr><td colspan="7" style="padding:10px;">No elements tagged in this category.</td></tr>'}</tbody>
  </table>
</body>
</html>`;
}

/**
 * Builds Printable Actor / Shoot-Day Sides HTML with optional Cover Sheet & Omit markers.
 */
export function buildShootSidesPdfHtml(
  doc: ProjectBreakdownDocument,
  project: Project,
  options: {
    title: string;
    subtitle?: string;
    sceneIds: string[];
    includeCoverSheet?: boolean;
    halfPageFormat?: boolean;
  }
): { html: string; sceneCount: number; totalEighths: number } {
  const sceneMap = new Map(doc.scenes.map((s) => [s.id, s]));
  const selectedScenes = options.sceneIds
    .map((id) => sceneMap.get(id))
    .filter((s): s is BreakdownSceneSheet => Boolean(s));

  const totalEighths = selectedScenes.reduce((sum, s) => sum + s.pageEighths, 0);
  const castNeeded = Array.from(
    new Set(
      selectedScenes.flatMap((s) =>
        s.elements.filter((e) => e.category === 'cast').map((e) => e.name)
      )
    )
  );

  const coverHtml = options.includeCoverSheet
    ? `
    <div style="border:2px solid #172B4D;border-radius:8px;padding:18px;margin-bottom:24px;page-break-after:always;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.1em;color:#0052CC;text-transform:uppercase;">PRODUCTION SIDES COVER SHEET</div>
      <h1 style="margin:6px 0 4px;font-size:22px;">${escapeHtml(project.name)}</h1>
      <div style="font-size:14px;font-weight:700;color:#172B4D;">${escapeHtml(options.title)}</div>
      ${options.subtitle ? `<div style="font-size:12px;color:#5E6C84;margin-top:2px;">${escapeHtml(options.subtitle)}</div>` : ''}
      <div style="margin-top:14px;display:flex;gap:18px;font-size:12px;">
        <div><strong>Scenes:</strong> ${selectedScenes.length}</div>
        <div><strong>Pages:</strong> ${escapeHtml(formatPageEighths(totalEighths))}</div>
        <div><strong>Cast:</strong> ${escapeHtml(castNeeded.join(', ') || 'None tagged')}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:12px;">
        <thead>
          <tr style="background:#F4F5F7;text-align:left;">
            <th style="padding:6px 8px;border:1px solid #CBD5E1;">Scene</th>
            <th style="padding:6px 8px;border:1px solid #CBD5E1;">Heading</th>
            <th style="padding:6px 8px;border:1px solid #CBD5E1;">Pages</th>
          </tr>
        </thead>
        <tbody>
          ${selectedScenes
            .map(
              (sc) => `<tr>
              <td style="padding:6px 8px;border:1px solid #CBD5E1;font-weight:700;">Sc ${escapeHtml(sc.sceneNumber)}</td>
              <td style="padding:6px 8px;border:1px solid #CBD5E1;">${escapeHtml(sc.heading)}</td>
              <td style="padding:6px 8px;border:1px solid #CBD5E1;">${escapeHtml(formatPageEighths(sc.pageEighths))}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`
    : '';

  const scriptHtml = selectedScenes
    .map((sc) => {
      const renderedLines = (sc.lines || [])
        .map((line) => {
          const safe = escapeHtml(line.text || '');
          if (line.type === 'scene') {
            return `<div style="font-weight:700;text-transform:uppercase;margin:16px 0 8px;border-bottom:1px solid #CBD5E1;padding-bottom:3px;">${escapeHtml(sc.sceneNumber)}. ${safe}</div>`;
          }
          if (line.type === 'character') {
            return `<div style="text-align:center;font-weight:700;text-transform:uppercase;margin:10px 0 2px;">${safe}</div>`;
          }
          if (line.type === 'parenthetical') {
            return `<div style="text-align:center;font-style:italic;margin:0 0 2px;">${safe}</div>`;
          }
          if (line.type === 'dialogue') {
            return `<div style="max-width:72%;margin:0 auto 6px;line-height:1.45;">${safe}</div>`;
          }
          if (line.type === 'transition') {
            return `<div style="text-align:right;font-weight:700;text-transform:uppercase;margin:8px 0;">${safe}</div>`;
          }
          return `<div style="margin:0 0 8px;line-height:1.5;">${safe}</div>`;
        })
        .join('');

      return `<section style="margin-bottom:24px;${sc.omitted ? 'opacity:0.45;text-decoration:line-through;' : ''}">${renderedLines}</section>`;
    })
    .join('');

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(project.name)} — ${escapeHtml(options.title)}</title>
<style>
  body { font-family: 'Courier Prime', 'Courier New', monospace; color: #111827; margin: 24px auto; max-width: ${options.halfPageFormat ? '5.5in' : '8.2in'}; font-size: ${options.halfPageFormat ? '11pt' : '12pt'}; }
  @media print { body { margin: 10mm auto; } }
</style>
</head>
<body>
  ${coverHtml}
  ${scriptHtml || '<p>No scenes selected for sides.</p>'}
</body>
</html>`;

  return { html, sceneCount: selectedScenes.length, totalEighths };
}

/**
 * Serializes ProjectBreakdownDocument into a ModuleRecord for unified Firestore / LocalStorage / Drive persistence.
 */
export function serializeBreakdownToModuleRecord(
  doc: ProjectBreakdownDocument,
  existingRecordId?: string
): ModuleRecord {
  const taggedCount = doc.scenes.filter((s) => s.elements.length > 0).length;
  const totalCount = doc.scenes.length;
  const status: JiraStatusCategory =
    totalCount > 0 && taggedCount === totalCount
      ? 'done'
      : taggedCount > 0 || doc.shootDays.length > 0
      ? 'inprogress'
      : 'todo';

  return {
    id: existingRecordId || `rec-breakdown-${doc.id}`,
    projectId: doc.projectId,
    category: 'Script Breakdowns',
    title: doc.title,
    subtitle: `${doc.scenes.length} Scenes · ${doc.shootDays.length} Shoot Days · ${taggedCount}/${totalCount} Tagged`,
    details: JSON.stringify(doc),
    status,
    updatedAt: new Date(doc.updatedAt || Date.now()).toISOString().slice(0, 10),
    lastEditedBy: doc.lastEditedBy || 'Master Admin',
  };
}

/**
 * Parses all ProjectBreakdownDocument objects stored in ModuleRecord[] for a given project.
 */
export function parseBreakdownsFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): ProjectBreakdownDocument[] {
  const docs: ProjectBreakdownDocument[] = [];
  for (const rec of records || []) {
    if (rec.projectId !== projectId || rec.category !== 'Script Breakdowns') continue;
    if (!rec.details || !rec.details.trim().startsWith('{')) continue;
    try {
      const parsed = JSON.parse(rec.details) as ProjectBreakdownDocument;
      if (parsed && parsed.id && Array.isArray(parsed.scenes)) {
        docs.push(parsed);
      }
    } catch {
      // Ignore plain-text legacy breakdown records safely
    }
  }
  return docs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}
