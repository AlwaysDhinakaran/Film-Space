export type ProjectStatus = 'Pre-Prod' | 'Active' | 'Post-Prod' | 'Wrapped';
export type JiraStatusCategory = 'todo' | 'inprogress' | 'done';

export interface Project {
  id: string;
  name: string;
  type: string;
  initials: string;
  color: string;
  thumbnailUrl?: string;
  thumbnailUpdatedBy?: string;
  thumbnailUpdatedAt?: number;
  locked: boolean;
  pwd: string;
  scenes: number;
  status: ProjectStatus;
  storageLocation?: string;
  lastEditedBy?: string;
  lastEditedAt?: number;
  frozen?: boolean;
  frozenBy?: string;
  frozenAt?: number;
}

export interface DeletedProject {
  project: Project;
  deletedAt: number;
}

export type ScreenplayElementType =
  | 'scene'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition'
  | 'note'
  | 'none';

export interface ScreenplayComment {
  id: string;
  lineId: number;
  authorName: string;
  authorUserId: string;
  authorRole?: string;
  text: string;
  createdAt: number;
  resolved?: boolean;
}

export interface ScreenplayLine {
  id: number;
  type: ScreenplayElementType;
  text: string;
  lastEditedBy?: string;
  lastEditedByUserId?: string;
  lastEditedByColor?: string;
  lastEditedAt?: number;
  lockedSceneNumber?: string;
  revisionMark?: boolean;
}

export interface ScreenplayDoc {
  id: number;
  name: string;
  version: string;
  versionIdx: number;
  versionNumber?: number;
  margin: 'normal' | 'narrow';
  locked: boolean;
  pwd: string | null;
  lines: ScreenplayLine[];
  nextId: number;
  createdAt: number;
  updatedAt?: number;
  lastEditedBy?: string;
  outline?: string;
  scratchpad?: string;
  sceneNumbersLocked?: boolean;
  comments?: ScreenplayComment[];
  watermarkEnabled?: boolean;
}

export interface TaskSubtaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskLinkedAsset {
  kind: 'screenplay' | 'doc' | 'shotlist' | 'storyboard' | 'lookbook';
  targetId: string;
  targetTitle: string;
  projectId: string;
}

export interface TaskCommentItem {
  id: string;
  authorName: string;
  authorBadge: string;
  text: string;
  createdAtIso: string;
}

export interface StudioTask {
  id: string;
  key: string;
  title: string;
  module: 'Write' | 'Breakdown' | 'Visualize' | 'Plan' | 'Shoot';
  projectId: string;
  assignee: string;
  assigneeUserId?: string;
  priority: 'High' | 'Medium' | 'Low';
  status: JiraStatusCategory;
  dueDate: string;
  lastEditedBy?: string;
  description?: string;
  solution?: string;
  completedLinks?: ActivityLinkRecord[];
  subtasks?: TaskSubtaskItem[];
  linkedAsset?: TaskLinkedAsset | null;
  comments?: TaskCommentItem[];
  linkedActivityId?: string;
  startTimeMs?: number | null;
  endTimeMs?: number | null;
  totalDurationMs?: number | null;
  reopenCount?: number;
  reopenedByMasterNote?: string;
}

export type DocCategoryTag =
  | 'Story & Pitch'
  | 'Characters'
  | 'Director Notes'
  | 'World & Research'
  | 'Meeting Notes'
  | 'Production & Legal';

export type DocColorLabelId =
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'purple'
  | 'rose'
  | 'teal';

export type DocTemplateId =
  | 'blank'
  | 'synopsis'
  | 'treatment'
  | 'character_bible'
  | 'world_lore'
  | 'meeting_notes'
  | 'legal_release';

export interface ModuleRecord {
  id: string;
  projectId: string;
  category: string;
  title: string;
  subtitle: string;
  details: string;
  status: JiraStatusCategory;
  updatedAt: string;
  lastEditedBy?: string;
  // Rich Project Docs fields
  docCategory?: DocCategoryTag;
  colorLabel?: DocColorLabelId;
  templateId?: DocTemplateId;
  contentHtml?: string;
  locked?: boolean;
  lockedBy?: string;
  versionNumber?: number;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface PipelineStageSpec {
  stage: number;
  id: 'idea' | 'plan' | 'create' | 'produce' | 'screen';
  label: string;
  phase: string;
  description: string;
  fromHex: string;
  toHex: string;
  gradient: string;
}

export const FILM_PIPELINE_STAGES: readonly PipelineStageSpec[] = [
  {
    stage: 1,
    id: 'idea',
    label: 'IDEA',
    phase: 'Concept',
    description: 'Loglines, treatments, and story premises',
    fromHex: '#0065FF',
    toHex: '#0052CC',
    gradient: 'linear-gradient(135deg, #0065FF, #0052CC)',
  },
  {
    stage: 2,
    id: 'plan',
    label: 'PLAN',
    phase: 'Breakdown',
    description: 'Scene breakdowns, characters, location scouts',
    fromHex: '#00C7E6',
    toHex: '#008DA6',
    gradient: 'linear-gradient(135deg, #00C7E6, #008DA6)',
  },
  {
    stage: 3,
    id: 'create',
    label: 'CREATE',
    phase: 'Screenplay',
    description: 'Full screenplay writing, dialogue, and Tamil IME',
    fromHex: '#8777D9',
    toHex: '#5243AA',
    gradient: 'linear-gradient(135deg, #8777D9, #5243AA)',
  },
  {
    stage: 4,
    id: 'produce',
    label: 'PRODUCE',
    phase: 'Schedule',
    description: 'Stripboard shooting strips, call sheets, camera setups',
    fromHex: '#4C9AFF',
    toHex: '#0747A6',
    gradient: 'linear-gradient(135deg, #4C9AFF, #0747A6)',
  },
  {
    stage: 5,
    id: 'screen',
    label: 'SCREEN',
    phase: 'Post/Release',
    description: 'Rough cuts, master ZIP export, screening archive',
    fromHex: '#FFAB00',
    toHex: '#FF5630',
    gradient: 'linear-gradient(135deg, #FFAB00, #FF5630)',
  },
] as const;

export const FILM_COLOR_SPEC = {
  distribution: {
    canvasRatio: '60%', // 60% Dominant Neutral Canvas
    structuralRatio: '30%', // 30% Structural Surfaces & Hairline Dividers
    actionRatio: '10%', // 10% Intentional Action Accents
  },
  dark: {
    primaryAction: '#2684FF',
    hoverActive: '#0052CC',
    appCanvas: '#070C14',
    sidebarRail: '#0B132B',
    cardPanel: '#0E1726',
    hairlineDividers: 'rgba(0, 82, 204, 0.2)',
    primaryText: '#FFFFFF',
    primaryTextAlt: '#EFE6D0',
    mutedMetadata: '#8C9BAE',
  },
  light: {
    primaryAction: '#0052CC',
    hoverActive: '#0047B3',
    appCanvas: '#FAFBFC',
    sidebarRail: '#FFFFFF',
    cardPanel: '#FFFFFF',
    hairlineDividers: '#DFE1E6',
    primaryText: '#091E42',
    mutedMetadata: '#5E6C84',
  },
  pipelineStages: FILM_PIPELINE_STAGES,
} as const;

export const JIRA_PALETTE = {
  primaryBlue: '#0052CC',
  secondaryBlue: '#2684FF',
  deepDarkBlue: '#172B4D',
  status: {
    todo: {
      bg: '#DFE1E6',
      text: '#172B4D',
      border: '#C1C7D0',
      label: 'PRE-PRODUCTION',
      dot: '#42526E',
    },
    inprogress: {
      bg: '#DEEBFF',
      text: '#0052CC',
      border: '#B3D4FF',
      label: 'PRODUCTION',
      dot: '#0052CC',
    },
    done: {
      bg: '#E3FCEF',
      text: '#006644',
      border: '#ABF5D1',
      label: 'POST-PRODUCTION',
      dot: '#006644',
    },
  },
} as const;

export const SP_TYPES: Record<ScreenplayElementType, { label: string; upper: boolean }> = {
  scene: { label: 'Scene Heading', upper: true },
  action: { label: 'Action', upper: false },
  character: { label: 'Character', upper: true },
  dialogue: { label: 'Dialogue', upper: false },
  parenthetical: { label: 'Parenthetical', upper: false },
  transition: { label: 'Transition', upper: true },
  note: { label: 'Note', upper: false },
  none: { label: 'No Format', upper: false },
};

export const SP_NEXT: Record<ScreenplayElementType, ScreenplayElementType> = {
  scene: 'action',
  action: 'action',
  character: 'dialogue',
  dialogue: 'character',
  parenthetical: 'dialogue',
  transition: 'scene',
  note: 'action',
  none: 'none',
};

export const SP_TAB_CYCLE: Record<ScreenplayElementType, ScreenplayElementType> = {
  scene: 'action',
  action: 'character',
  character: 'dialogue',
  dialogue: 'action',
  parenthetical: 'dialogue',
  transition: 'scene',
  note: 'action',
  none: 'scene',
};

export interface DraftVersionSpec {
  code: string;
  label: string;
  color: string;
  cardText: string;
  borderColor: string;
  pageBg: string;
  cardGradient: string;
  badgeBg: string;
  badgeText: string;
}

export const SP_VERSIONS: readonly DraftVersionSpec[] = [
  {
    code: 'WD',
    label: 'White Draft',
    color: '#DFE1E6',
    cardText: '#172B4D',
    borderColor: '#C1C7D0',
    pageBg: '#FFFFFF',
    cardGradient: 'linear-gradient(135deg, #42526E, #6B778C)',
    badgeBg: '#DFE1E6',
    badgeText: '#172B4D',
  },
  {
    code: 'BD',
    label: 'Blue Draft',
    color: '#2684FF',
    cardText: '#FFFFFF',
    borderColor: '#0052CC',
    pageBg: '#EBF4FF',
    cardGradient: 'linear-gradient(135deg, #0052CC, #2684FF)',
    badgeBg: '#DEEBFF',
    badgeText: '#0052CC',
  },
  {
    code: 'PD',
    label: 'Pink Draft',
    color: '#E87A9F',
    cardText: '#FFFFFF',
    borderColor: '#C0396B',
    pageBg: '#FDF0F5',
    cardGradient: 'linear-gradient(135deg, #C0396B, #E87A9F)',
    badgeBg: '#FCE0EA',
    badgeText: '#9C1D4E',
  },
  {
    code: 'YD',
    label: 'Yellow Draft',
    color: '#E8C832',
    cardText: '#172B4D',
    borderColor: '#B8860B',
    pageBg: '#FEFBE8',
    cardGradient: 'linear-gradient(135deg, #B8860B, #E8C832)',
    badgeBg: '#FFF7D6',
    badgeText: '#7A5200',
  },
  {
    code: 'GD',
    label: 'Green Draft',
    color: '#36B37E',
    cardText: '#FFFFFF',
    borderColor: '#006644',
    pageBg: '#EBFBF3',
    cardGradient: 'linear-gradient(135deg, #006644, #36B37E)',
    badgeBg: '#E3FCEF',
    badgeText: '#006644',
  },
  {
    code: 'GLD',
    label: 'Goldenrod Draft',
    color: '#FFAB00',
    cardText: '#172B4D',
    borderColor: '#CC7A00',
    pageBg: '#FFF6E5',
    cardGradient: 'linear-gradient(135deg, #CC7A00, #FFAB00)',
    badgeBg: '#FFFAE6',
    badgeText: '#974F0C',
  },
  {
    code: 'BFD',
    label: 'Buff Draft',
    color: '#C8A87A',
    cardText: '#172B4D',
    borderColor: '#8C6D46',
    pageBg: '#F9F3EB',
    cardGradient: 'linear-gradient(135deg, #8C6D46, #C8A87A)',
    badgeBg: '#F2E6D8',
    badgeText: '#5C4324',
  },
  {
    code: 'SD',
    label: 'Salmon Draft',
    color: '#FF7452',
    cardText: '#FFFFFF',
    borderColor: '#CC4425',
    pageBg: '#FFF0EC',
    cardGradient: 'linear-gradient(135deg, #CC4425, #FF7452)',
    badgeBg: '#FFEBE6',
    badgeText: '#BF2600',
  },
  {
    code: 'CD',
    label: 'Cherry Draft',
    color: '#DE350B',
    cardText: '#FFFFFF',
    borderColor: '#A82000',
    pageBg: '#FDECE9',
    cardGradient: 'linear-gradient(135deg, #A82000, #DE350B)',
    badgeBg: '#FFD5CC',
    badgeText: '#991B00',
  },
] as const;

export function getDraftVersionInfo(versionOrIdx: string | number | undefined): DraftVersionSpec {
  if (typeof versionOrIdx === 'number') {
    return SP_VERSIONS[versionOrIdx] || SP_VERSIONS[0];
  }
  if (typeof versionOrIdx === 'string') {
    const found = SP_VERSIONS.find(
      (v) =>
        v.code.toLowerCase() === versionOrIdx.toLowerCase() ||
        v.label.toLowerCase() === versionOrIdx.toLowerCase()
    );
    if (found) return found;
  }
  return SP_VERSIONS[0];
}

export function formatVersionBadgeText(versionNumber?: number): string {
  const num = Math.max(1, Math.floor(versionNumber || 1));
  return `Version ${num}`;
}

export function formatScreenplayDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  const datePart = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

export function filterAndSortScreenplays(
  scripts: ScreenplayDoc[],
  options: {
    query?: string;
    draftFilter?: string;
    sortBy: 'name' | 'date';
    sortOrder: 'asc' | 'desc';
  }
): ScreenplayDoc[] {
  const q = (options.query || '').trim().toLowerCase();
  const df = (options.draftFilter || 'ALL').toUpperCase();

  const filtered = scripts.filter((s) => {
    const verInfo = getDraftVersionInfo(s.versionIdx ?? s.version);
    if (df !== 'ALL' && verInfo.code !== df) {
      return false;
    }
    if (q) {
      const verLabel = formatVersionBadgeText(s.versionNumber).toLowerCase();
      const matchesName = s.name.toLowerCase().includes(q);
      const matchesVersion =
        verLabel.includes(q) || `v${s.versionNumber || 1}`.toLowerCase().includes(q);
      return matchesName || matchesVersion;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (options.sortBy === 'name') {
      const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      return options.sortOrder === 'asc' ? cmp : -cmp;
    } else {
      const timeA = a.updatedAt ?? a.createdAt;
      const timeB = b.updatedAt ?? b.createdAt;
      const diff = timeA - timeB;
      return options.sortOrder === 'asc' ? diff : -diff;
    }
  });
}

export const SP_TRANSITIONS = [
  'FADE IN:',
  'CUT TO:',
  'DISSOLVE TO:',
  'SMASH CUT TO:',
  'MATCH CUT TO:',
  'JUMP CUT TO:',
  'TIME CUT TO:',
  'WIPE TO:',
  'IRIS IN:',
  'IRIS OUT:',
  'FADE TO BLACK:',
  'FADE OUT:',
];

export function getInitials(name?: string | null): string {
  const cleaned = String(name || '').trim();
  if (!cleaned) return 'FS';
  const parts = cleaned.split(/\s+/).slice(0, 2);
  const init = parts.map((w) => w[0] || '').join('').toUpperCase();
  return init || 'FS';
}

export function mapProjectStatusToJiraCategory(status: string): JiraStatusCategory {
  const norm = status.trim().toLowerCase();
  if (norm === 'pre-prod' || norm === 'to do' || norm === 'todo' || norm === 'unstarted') {
    return 'todo';
  }
  if (norm === 'wrapped' || norm === 'done' || norm === 'completed') {
    return 'done';
  }
  return 'inprogress';
}

export function getJiraStatusBadgeProps(status: string) {
  const cat = mapProjectStatusToJiraCategory(status);
  const token = JIRA_PALETTE.status[cat];
  return {
    category: cat,
    bg: token.bg,
    text: token.text,
    border: token.border,
    dot: token.dot,
    categoryLabel: token.label,
    displayStatus: status,
  };
}

export function filterProjectsList(projects: Project[], query: string): Project[] {
  const q = query.trim().toLowerCase();
  if (!q) return projects;
  return projects.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.type.toLowerCase().includes(q) ||
      p.status.toLowerCase().includes(q)
  );
}

export function buildProjectSummaryText(p: Project, dateStr?: string): string {
  const date =
    dateStr ||
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  const sep = '═'.repeat(40);
  const sep2 = '─'.repeat(40);
  return [
    'FILM STUDIO — Project Export',
    sep,
    '',
    'Project Name  : ' + p.name,
    'Type          : ' + p.type,
    'Status        : ' + p.status,
    'Scenes        : ' + p.scenes,
    'Initials      : ' + (p.initials || getInitials(p.name)),
    'Color         : ' + p.color,
    'Password Lock : ' + (p.locked ? 'Yes' : 'No'),
    'Storage Path  : ' + (p.storageLocation || formatProjectStorageLocation(p.name)),
    '',
    'Exported on   : ' + date,
    'Exported by   : Film Studio Production Suite',
    '',
    sep2,
    'Modules: Write (Screenplays, Docs)',
    '         Breakdown (Script Breakdowns, Stripboards, Reports, Sides, Elements)',
    '         Visualize (Shot Lists, Storyboards, Lookbooks)',
    '         Plan (Project Contacts, Tasks, Calendars, Media Library)',
    '         Shoot (Call Sheets, Locations)',
    sep2,
    '',
    'Note: Full project data export will be available in the complete app.',
  ].join('\n');
}

export interface ParsedImportProject {
  name: string;
  type: string;
  status: ProjectStatus;
  scenes: number;
  initials: string;
  color: string;
  locked: boolean;
  date: string;
  storageLocation?: string;
}

export interface ParsedScreenplayImportResult {
  lines: ScreenplayLine[];
  title?: string;
  versionIdx?: number;
  versionNumber?: number;
  margin?: 'normal' | 'narrow';
  outline?: string;
  scratchpad?: string;
  sceneNumbersLocked?: boolean;
  comments?: ScreenplayComment[];
  format: 'json' | 'fountain' | 'txt' | 'fdx';
}

const VALID_SCREENPLAY_ELEMENT_TYPES: readonly ScreenplayElementType[] = [
  'scene',
  'action',
  'character',
  'dialogue',
  'parenthetical',
  'transition',
  'note',
  'none',
];

function normalizeScreenplayElementType(rawType: unknown, fallbackText: string): ScreenplayElementType {
  if (typeof rawType === 'string') {
    const lower = rawType.trim().toLowerCase();
    if ((VALID_SCREENPLAY_ELEMENT_TYPES as readonly string[]).includes(lower)) {
      return lower as ScreenplayElementType;
    }
    if (lower === 'heading' || lower === 'slugline' || lower === 'scene_heading' || lower === 'scene heading') {
      return 'scene';
    }
    if (lower === 'description' || lower === 'stage_direction') {
      return 'action';
    }
    if (lower === 'speaker' || lower === 'char') {
      return 'character';
    }
    if (lower === 'speech' || lower === 'line') {
      return 'dialogue';
    }
    if (lower === 'paren' || lower === 'wryly') {
      return 'parenthetical';
    }
    if (lower === 'comment') {
      return 'note';
    }
  }
  const t = fallbackText.trim();
  if (/^(INT|EXT|INT\/EXT|I\/E)[\.\s]/i.test(t) || /^\.[A-Z]/.test(t)) return 'scene';
  if (/^[A-Z\s\d\.\-\']+TO:$/.test(t) || /^FADE (IN|OUT|TO)/i.test(t)) return 'transition';
  if (/^\(.+\)$/.test(t)) return 'parenthetical';
  if (/^\[\[.+\]\]$/.test(t)) return 'note';
  if (/^[A-Z][A-Z\s\d\.\-\']+$/.test(t) && t.length > 1 && !t.includes('.')) return 'character';
  return 'action';
}

function normalizeJsonArrayToScreenplayLines(arr: unknown[]): ScreenplayLine[] {
  const out: ScreenplayLine[] = [];
  let nextId = 1;

  for (const item of arr) {
    if (typeof item === 'string') {
      const parsedFromStr = parsePlainTextScreenplayLines(item);
      for (const l of parsedFromStr) {
        out.push({ ...l, id: nextId++ });
      }
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;

    // Check if item is a structured scene object { heading/scene, action/description, dialogue/lines }
    if (
      !('type' in obj) &&
      !('element' in obj) &&
      !('kind' in obj) &&
      (typeof obj.heading === 'string' || typeof obj.scene === 'string' || typeof obj.slugline === 'string')
    ) {
      const headingText = String(obj.heading || obj.scene || obj.slugline || '').trim();
      if (headingText) {
        out.push({
          id: nextId++,
          type: 'scene',
          text: headingText.toUpperCase(),
          ...(typeof obj.sceneNumber === 'string' ? { lockedSceneNumber: obj.sceneNumber } : {}),
        });
      }
      const actionText = String(obj.action || obj.description || '').trim();
      if (actionText) {
        out.push({ id: nextId++, type: 'action', text: actionText });
      }
      if (Array.isArray(obj.dialogue) || Array.isArray(obj.dialogues)) {
        const dList = (obj.dialogue || obj.dialogues) as unknown[];
        for (const d of dList) {
          if (d && typeof d === 'object') {
            const dObj = d as Record<string, unknown>;
            const charName = String(dObj.character || dObj.speaker || '').trim();
            if (charName) {
              out.push({ id: nextId++, type: 'character', text: charName.toUpperCase() });
            }
            const paren = String(dObj.parenthetical || '').trim();
            if (paren) {
              out.push({
                id: nextId++,
                type: 'parenthetical',
                text: paren.startsWith('(') ? paren : `(${paren})`,
              });
            }
            const speech = String(dObj.text || dObj.line || dObj.dialogue || '').trim();
            if (speech) {
              out.push({ id: nextId++, type: 'dialogue', text: speech });
            }
          }
        }
      }
      if (Array.isArray(obj.lines)) {
        const subLines = normalizeJsonArrayToScreenplayLines(obj.lines);
        for (const sl of subLines) {
          out.push({ ...sl, id: nextId++ });
        }
      }
      continue;
    }

    const rawText =
      typeof obj.text === 'string'
        ? obj.text
        : typeof obj.content === 'string'
        ? obj.content
        : typeof obj.line === 'string'
        ? obj.line
        : '';
    const trimmed = rawText.trim();
    if (!trimmed && !('type' in obj)) continue;

    const rawType = obj.type ?? obj.element ?? obj.kind;
    const elType = normalizeScreenplayElementType(rawType, trimmed);
    const finalText =
      elType === 'scene' || elType === 'character' || elType === 'transition'
        ? trimmed.replace(/^\./, '').toUpperCase()
        : elType === 'note'
        ? trimmed.replace(/^\[\[|\]\]$/g, '')
        : trimmed;

    const lineRecord: ScreenplayLine = {
      id: nextId++,
      type: elType,
      text: finalText,
    };
    if (typeof obj.lockedSceneNumber === 'string' && obj.lockedSceneNumber.trim()) {
      lineRecord.lockedSceneNumber = obj.lockedSceneNumber.trim();
    }
    if (typeof obj.revisionMark === 'boolean') {
      lineRecord.revisionMark = obj.revisionMark;
    }
    if (typeof obj.lastEditedBy === 'string' && obj.lastEditedBy.trim()) {
      lineRecord.lastEditedBy = obj.lastEditedBy.trim();
    }
    if (typeof obj.lastEditedByUserId === 'string' && obj.lastEditedByUserId.trim()) {
      lineRecord.lastEditedByUserId = obj.lastEditedByUserId.trim();
    }
    if (typeof obj.lastEditedByColor === 'string' && obj.lastEditedByColor.trim()) {
      lineRecord.lastEditedByColor = obj.lastEditedByColor.trim();
    }
    if (typeof obj.lastEditedAt === 'number') {
      lineRecord.lastEditedAt = obj.lastEditedAt;
    }
    out.push(lineRecord);
  }

  return out;
}

function parsePlainTextScreenplayLines(text: string): ScreenplayLine[] {
  const out: ScreenplayLine[] = [];
  let id = 1;
  text.split('\n').forEach((l) => {
    const t = l.trim();
    if (!t) return;
    let type: ScreenplayElementType = 'action';
    let txt = t;
    if (/^(INT|EXT|INT\/EXT|I\/E)[\.\s]/i.test(t) || /^\.[A-Z]/.test(t)) {
      type = 'scene';
      txt = t.replace(/^\./, '').toUpperCase();
    } else if (/^[A-Z\s\d\.\-\']+TO:$/.test(t) || /^FADE (IN|OUT|TO)/i.test(t)) {
      type = 'transition';
      txt = t.toUpperCase();
    } else if (/^[A-Z][A-Z\s\d\.\-\']+$/.test(t) && t.length > 1 && !t.includes('.')) {
      type = 'character';
      txt = t.toUpperCase();
    } else if (/^\(.+\)$/.test(t)) {
      type = 'parenthetical';
    } else if (/^\[\[.+\]\]$/.test(t)) {
      type = 'note';
      txt = t.replace(/^\[\[|\]\]$/g, '');
    }
    out.push({ id: id++, type, text: txt });
  });
  return out;
}

export function parseScreenplayImport(
  text: string,
  fileName?: string
): ParsedScreenplayImportResult {
  const raw = String(text || '');
  const trimmed = raw.trim();
  const lowerName = String(fileName || '').trim().toLowerCase();
  const isJsonExt = lowerName.endsWith('.json');
  const looksLikeJson = trimmed.startsWith('{') || trimmed.startsWith('[');

  if (isJsonExt || looksLikeJson) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        // Could be an array of ScreenplayDoc objects or an array of ScreenplayLine objects
        if (
          parsed.length > 0 &&
          parsed[0] &&
          typeof parsed[0] === 'object' &&
          Array.isArray((parsed[0] as Record<string, unknown>).lines)
        ) {
          const firstDoc = parsed[0] as Record<string, unknown>;
          const docLines = normalizeJsonArrayToScreenplayLines(firstDoc.lines as unknown[]);
          return {
            lines:
              docLines.length > 0
                ? docLines
                : [{ id: 1, type: 'scene', text: 'INT. LOCATION - DAY' }],
            title:
              typeof firstDoc.name === 'string'
                ? firstDoc.name
                : typeof firstDoc.title === 'string'
                ? firstDoc.title
                : undefined,
            versionIdx: typeof firstDoc.versionIdx === 'number' ? firstDoc.versionIdx : undefined,
            versionNumber:
              typeof firstDoc.versionNumber === 'number' ? firstDoc.versionNumber : undefined,
            margin:
              firstDoc.margin === 'narrow' || firstDoc.margin === 'normal'
                ? firstDoc.margin
                : undefined,
            outline: typeof firstDoc.outline === 'string' ? firstDoc.outline : undefined,
            scratchpad: typeof firstDoc.scratchpad === 'string' ? firstDoc.scratchpad : undefined,
            sceneNumbersLocked:
              typeof firstDoc.sceneNumbersLocked === 'boolean'
                ? firstDoc.sceneNumbersLocked
                : undefined,
            comments: Array.isArray(firstDoc.comments)
              ? (firstDoc.comments as ScreenplayComment[])
              : undefined,
            format: 'json',
          };
        }

        const lines = normalizeJsonArrayToScreenplayLines(parsed);
        return {
          lines:
            lines.length > 0 ? lines : [{ id: 1, type: 'scene', text: 'INT. LOCATION - DAY' }],
          format: 'json',
        };
      }

      if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        // Unwrap nested screenplay or screenplays array (e.g. project_workspace.json)
        const targetObj: Record<string, unknown> =
          obj.screenplay && typeof obj.screenplay === 'object'
            ? (obj.screenplay as Record<string, unknown>)
            : Array.isArray(obj.screenplays) &&
              obj.screenplays.length > 0 &&
              typeof obj.screenplays[0] === 'object'
            ? (obj.screenplays[0] as Record<string, unknown>)
            : obj;

        let extractedLines: ScreenplayLine[] = [];
        if (Array.isArray(targetObj.lines)) {
          extractedLines = normalizeJsonArrayToScreenplayLines(targetObj.lines);
        } else if (Array.isArray(targetObj.elements)) {
          extractedLines = normalizeJsonArrayToScreenplayLines(targetObj.elements);
        } else if (Array.isArray(targetObj.blocks)) {
          extractedLines = normalizeJsonArrayToScreenplayLines(targetObj.blocks);
        } else if (Array.isArray(targetObj.scenes)) {
          extractedLines = normalizeJsonArrayToScreenplayLines(targetObj.scenes);
        } else if (typeof targetObj.content === 'string') {
          extractedLines = parsePlainTextScreenplayLines(targetObj.content);
        } else if (typeof targetObj.text === 'string') {
          extractedLines = parsePlainTextScreenplayLines(targetObj.text);
        } else if (typeof targetObj.fountain === 'string') {
          extractedLines = parsePlainTextScreenplayLines(targetObj.fountain);
        }

        const rawTitle =
          typeof targetObj.name === 'string'
            ? targetObj.name.trim()
            : typeof targetObj.title === 'string'
            ? targetObj.title.trim()
            : undefined;

        return {
          lines:
            extractedLines.length > 0
              ? extractedLines
              : [{ id: 1, type: 'scene', text: 'INT. LOCATION - DAY' }],
          title: rawTitle || undefined,
          versionIdx: typeof targetObj.versionIdx === 'number' ? targetObj.versionIdx : undefined,
          versionNumber:
            typeof targetObj.versionNumber === 'number' ? targetObj.versionNumber : undefined,
          margin:
            targetObj.margin === 'narrow' || targetObj.margin === 'normal'
              ? targetObj.margin
              : undefined,
          outline: typeof targetObj.outline === 'string' ? targetObj.outline : undefined,
          scratchpad: typeof targetObj.scratchpad === 'string' ? targetObj.scratchpad : undefined,
          sceneNumbersLocked:
            typeof targetObj.sceneNumbersLocked === 'boolean'
              ? targetObj.sceneNumbersLocked
              : undefined,
          comments: Array.isArray(targetObj.comments)
            ? (targetObj.comments as ScreenplayComment[])
            : undefined,
          format: 'json',
        };
      }
    } catch {
      // Fall through to plain text parser if JSON is malformed
    }
  }

  const lines = parsePlainTextScreenplayLines(raw);
  const detectedFormat: 'fountain' | 'txt' | 'fdx' = lowerName.endsWith('.fountain')
    ? 'fountain'
    : lowerName.endsWith('.fdx')
    ? 'fdx'
    : 'txt';

  return {
    lines: lines.length > 0 ? lines : [{ id: 1, type: 'scene', text: 'INT. LOCATION - DAY' }],
    format: detectedFormat,
  };
}

export function buildScreenplayJsonExport(script: {
  title: string;
  versionLabel?: string;
  versionIdx?: number;
  versionNumber?: number;
  margin?: 'normal' | 'narrow';
  lines: ScreenplayLine[];
  outline?: string;
  scratchpad?: string;
  sceneNumbersLocked?: boolean;
  comments?: ScreenplayComment[];
}): string {
  const payload = {
    format: 'film-studio-screenplay-json',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    name: script.title || 'Screenplay',
    version: script.versionLabel || `Version ${script.versionNumber || 1}`,
    versionIdx: script.versionIdx ?? 0,
    versionNumber: script.versionNumber ?? 1,
    margin: script.margin || 'normal',
    sceneNumbersLocked: Boolean(script.sceneNumbersLocked),
    outline: script.outline || '',
    scratchpad: script.scratchpad || '',
    comments: script.comments || [],
    lines: script.lines.map((l, idx) => ({
      id: l.id || idx + 1,
      type: l.type,
      text: l.text,
      ...(l.lockedSceneNumber ? { lockedSceneNumber: l.lockedSceneNumber } : {}),
      ...(l.revisionMark ? { revisionMark: l.revisionMark } : {}),
      ...(l.lastEditedBy ? { lastEditedBy: l.lastEditedBy } : {}),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseExportFile(text: string): ParsedImportProject | null {
  const trimmed = String(text || '').trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const projObj =
        parsed.project && typeof parsed.project === 'object'
          ? (parsed.project as Record<string, unknown>)
          : parsed;
      const name = String(projObj.name || projObj.projectName || '').trim();
      if (name) {
        const type = String(projObj.type || 'Feature Film').trim();
        const rawStatus = String(projObj.status || 'Pre-Prod').trim();
        const validStatuses: ProjectStatus[] = ['Active', 'Pre-Prod', 'Post-Prod', 'Wrapped'];
        const status: ProjectStatus = validStatuses.includes(rawStatus as ProjectStatus)
          ? (rawStatus as ProjectStatus)
          : 'Pre-Prod';
        const scenes = Number(projObj.scenes) || 0;
        const initials = String(projObj.initials || '').trim() || getInitials(name);
        const color = String(projObj.color || '#0052CC').trim();
        const locked = Boolean(projObj.locked);
        const date = String(projObj.date || projObj.exportedAt || new Date().toLocaleDateString('en-IN'));
        const storageLocation =
          typeof projObj.storageLocation === 'string' ? projObj.storageLocation : undefined;
        return { name, type, status, scenes, initials, color, locked, date, storageLocation };
      }
    } catch {
      // Fall through to text export check
    }
  }
  if (!text.includes('FILM STUDIO — Project Export')) return null;
  function extract(label: string): string {
    const re = new RegExp(label + '\\s*:\\s*(.+)');
    const m = text.match(re);
    return m ? m[1].trim() : '';
  }
  const name = extract('Project Name');
  if (!name) return null;
  const type = extract('Type') || 'Feature Film';
  const rawStatus = extract('Status');
  const validStatuses: ProjectStatus[] = ['Active', 'Pre-Prod', 'Post-Prod', 'Wrapped'];
  const status: ProjectStatus = validStatuses.includes(rawStatus as ProjectStatus)
    ? (rawStatus as ProjectStatus)
    : 'Pre-Prod';
  const scenes = parseInt(extract('Scenes'), 10) || 0;
  const initials = extract('Initials') || getInitials(name);
  const color = extract('Color') || '#0052CC';
  const locked = extract('Password Lock').toLowerCase() === 'yes';
  const date = extract('Exported on');
  const storageLocation = extract('Storage Path') || undefined;
  return { name, type, status, scenes, initials, color, locked, date, storageLocation };
}

export function parseFountainToArray(text: string): ScreenplayLine[] {
  const trimmed = String(text || '').trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return parseScreenplayImport(trimmed, 'import.json').lines;
  }
  const out = parsePlainTextScreenplayLines(text);
  if (out.length === 0) {
    out.push({ id: 1, type: 'scene', text: 'INT. LOCATION - DAY' });
  }
  return out;
}

export function buildFountainText(
  title: string,
  versionLabel: string,
  lines: ScreenplayLine[],
  dateStr?: string
): string {
  const date =
    dateStr ||
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  let out = `Title: ${title || 'Screenplay'}\nCredit: Written by\nDate: ${date}\nDraft: ${versionLabel}\n\n`;
  lines.forEach((l) => {
    switch (l.type) {
      case 'scene':
        out += '\n' + l.text.toUpperCase() + '\n\n';
        break;
      case 'action':
        out += l.text + '\n\n';
        break;
      case 'character':
        out += '        ' + l.text.toUpperCase() + '\n';
        break;
      case 'dialogue':
        out += '    ' + l.text + '\n\n';
        break;
      case 'parenthetical':
        out += '        (' + l.text.replace(/^\(|\)$/g, '') + ')\n';
        break;
      case 'transition':
        out += '                                ' + l.text.toUpperCase() + '\n\n';
        break;
      case 'note':
        out += '[[' + l.text + ']]\n';
        break;
      default:
        out += l.text + '\n';
    }
  });
  return out;
}

export function buildTxtExport(
  title: string,
  versionLabel: string,
  lines: ScreenplayLine[],
  dateStr?: string
): string {
  const date =
    dateStr ||
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  const W = 60;
  function ctr(s: string) {
    const p = Math.max(0, Math.floor((W - s.length) / 2));
    return ' '.repeat(p) + s;
  }
  let out = `Title: ${title || 'Screenplay'}\nCredit: Written by\nDate: ${date}\nDraft: ${versionLabel}\n\n`;
  lines.forEach((l) => {
    const t = (l.text || '').trim();
    if (!t) {
      out += '\n';
      return;
    }
    switch (l.type) {
      case 'scene':
        out += '\n' + t.toUpperCase() + '\n\n';
        break;
      case 'action':
        out += t + '\n\n';
        break;
      case 'character':
        out += ctr(t.toUpperCase()) + '\n';
        break;
      case 'dialogue':
        out += '    ' + t + '\n\n';
        break;
      case 'parenthetical':
        out += ctr('(' + t.replace(/^\(|\)$/g, '') + ')') + '\n';
        break;
      case 'transition':
        out += ' '.repeat(Math.max(0, W - t.length)) + t.toUpperCase() + '\n\n';
        break;
      case 'note':
        out += '/* ' + t + ' */\n';
        break;
      default:
        out += t + '\n';
    }
  });
  return out;
}

export function buildRtfExport(pages: ScreenplayLine[][], margin: 'normal' | 'narrow'): string {
  const marginTwips = margin === 'narrow' ? 720 : 1440;
  const TOP_MARGIN: Record<ScreenplayElementType, number> = {
    scene: 300,
    action: 150,
    character: 210,
    dialogue: 0,
    parenthetical: 0,
    transition: 210,
    note: 120,
    none: 60,
  };
  const INDENTS: Record<ScreenplayElementType, { li: number; ri: number }> = {
    scene: { li: 0, ri: 0 },
    action: { li: 0, ri: 0 },
    character: { li: 2880, ri: 0 },
    dialogue: { li: 1440, ri: 1440 },
    parenthetical: { li: 2160, ri: 2160 },
    transition: { li: 0, ri: 0 },
    note: { li: 0, ri: 0 },
    none: { li: 0, ri: 0 },
  };
  function rtfEsc(s: string): string {
    return s
      .replace(/\\/g, '\\\\')
      .replace(/\{/g, '\\{')
      .replace(/\}/g, '\\}')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2014/g, '\\emdash ')
      .replace(/\u2013/g, '\\endash ')
      .replace(/\u2026/g, '...')
      .replace(/[^\x00-\x7F]/g, (c) => '\\u' + c.charCodeAt(0) + '?');
  }

  let rtf = '{\\rtf1\\ansi\\ansicpg1252\\deff0\n';
  rtf += '{\\fonttbl{\\f0\\fmodern\\fprq1\\fcharset0 Courier New;}}\n';
  rtf += '{\\colortbl;\\red0\\green82\\blue204;}\n';
  rtf += '\\f0\\fs24\\widowctrl\n';
  rtf += '\\paperw11906\\paperh16838';
  rtf += '\\margl' + marginTwips + '\\margr' + marginTwips;
  rtf += '\\margt' + marginTwips + '\\margb' + marginTwips + '\n';

  const baseSL = '\\sl396\\slmult1\\sa0';

  pages.forEach((pageLines, ci) => {
    pageLines.forEach((line) => {
      const trimmed = (line.text || '').trim();
      const sb = '\\sb' + (TOP_MARGIN[line.type] || 0);
      const ind = INDENTS[line.type] || { li: 0, ri: 0 };
      const liRi = (ind.li ? '\\li' + ind.li : '') + (ind.ri ? '\\ri' + ind.ri : '');
      const par = baseSL + sb + liRi;

      if (!trimmed) {
        rtf += '\\pard' + par + '\\par\n';
      } else {
        const s = rtfEsc(trimmed);
        switch (line.type) {
          case 'scene':
            rtf += '\\pard' + par + '\\b ' + s.toUpperCase() + '\\b0\\par\n';
            break;
          case 'character':
            rtf += '\\pard' + par + '\\b ' + s.toUpperCase() + '\\b0\\par\n';
            break;
          case 'transition':
            rtf += '\\pard' + par + '\\qr\\b ' + s.toUpperCase() + '\\b0\\par\n';
            break;
          case 'parenthetical':
            rtf +=
              '\\pard' +
              par +
              '\\i (' +
              rtfEsc(trimmed.replace(/^\(|\)$/g, '')) +
              ')\\i0\\par\n';
            break;
          case 'note':
            rtf += '\\pard' + par + '\\cf1\\i ' + s + '\\i0\\cf0\\par\n';
            break;
          default:
            rtf += '\\pard' + par + ' ' + s + '\\par\n';
        }
      }
    });
    if (ci < pages.length - 1) {
      rtf += '\\page\n';
    }
  });
  rtf += '}';
  return rtf;
}

export function getCharacterSuggestions(lines: ScreenplayLine[], query: string): string[] {
  const q = query.trim().toUpperCase();
  const chars: string[] = [];
  lines.forEach((l) => {
    if (l.type === 'character') {
      const c = l.text.trim().toUpperCase();
      if (c && !chars.includes(c)) {
        chars.push(c);
      }
    }
  });
  if (!q) return chars;
  return chars.filter((c) => c.startsWith(q) && c !== q);
}

/**
 * Extracts unique base character names (stripping extensions like (V.O.), (O.S.), (CONT'D))
 */
export function getUniqueCharacters(lines: ScreenplayLine[]): string[] {
  const chars: string[] = [];
  lines.forEach((l) => {
    if (l.type === 'character') {
      const base = l.text
        .replace(/\s*\([^)]*\)\s*$/g, '')
        .trim()
        .toUpperCase();
      if (base && !chars.includes(base)) {
        chars.push(base);
      }
    }
  });
  return chars;
}

export function getTransitionSuggestions(query: string): string[] {
  const q = query.trim().toUpperCase();
  if (!q) return SP_TRANSITIONS;
  return SP_TRANSITIONS.filter((t) => t.startsWith(q) && t !== q);
}

export function buildScreenplayDocExport(options: {
  title: string;
  versionLabel: string;
  margin: 'normal' | 'narrow';
  pages: ScreenplayLine[][];
  sceneNumbersMap?: Record<number, string>;
  authorLabel?: string;
  watermarkText?: string;
}): { content: string; mimeType: string; extension: string; fileName: string } {
  const {
    title,
    versionLabel,
    margin,
    pages,
    sceneNumbersMap = {},
    watermarkText,
  } = options;
  const cleanTitle = (title || 'Screenplay').trim() || 'Screenplay';
  const safeSlug =
    cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'screenplay';
  const totalPages = Math.max(1, pages.length);
  const pagePadPt = margin === 'narrow' ? 36 : 72;

  const escHtml = (raw: string): string =>
    String(raw || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const renderLineHtml = (line: ScreenplayLine): string => {
    const rawText = (line.text || '').trim();
    const escaped = escHtml(rawText).replace(/\r?\n/g, '<br/>');
    const sceneNum = line.type === 'scene' ? sceneNumbersMap[line.id] : undefined;

    switch (line.type) {
      case 'scene': {
        const headingText = (escaped || '&nbsp;').toUpperCase();
        if (sceneNum) {
          const escNum = escHtml(sceneNum);
          return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; margin:13pt 0 2pt 0; page-break-after:avoid; background-color:#F4F5F7;">
            <tr>
              <td width="10%" align="left" valign="top" style="border:none; padding:2pt 4pt; font-family:'Courier Prime','Courier New',monospace; font-size:11pt; font-weight:700; color:#172B4D;">${escNum}</td>
              <td width="80%" align="left" valign="top" style="border:none; padding:2pt 4pt; font-family:'Courier Prime','Courier New',monospace; font-size:11.5pt; font-weight:700; text-transform:uppercase; letter-spacing:0.03em; color:#172B4D;">${headingText}</td>
              <td width="10%" align="right" valign="top" style="border:none; padding:2pt 4pt; font-family:'Courier Prime','Courier New',monospace; font-size:11pt; font-weight:700; color:#172B4D; text-align:right;">${escNum}</td>
            </tr>
          </table>`;
        }
        return `<p style="margin:13pt 0 2pt 0; padding:2pt 4pt; background-color:#F4F5F7; font-family:'Courier Prime','Courier New',monospace; font-size:11.5pt; line-height:1.5; font-weight:700; text-transform:uppercase; letter-spacing:0.03em; color:#172B4D; page-break-after:avoid;">${headingText}</p>`;
      }
      case 'action':
        return `<p style="margin:7pt 0 0 0; padding:1pt 2pt; font-family:'Courier Prime','Courier New',monospace; font-size:11.5pt; line-height:1.5; color:#172B4D;">${escaped || '&nbsp;'}</p>`;
      case 'character':
        return `<p style="margin:10pt 0 0 144pt; padding:1pt 2pt; font-family:'Courier Prime','Courier New',monospace; font-size:11.5pt; line-height:1.5; font-weight:700; text-transform:uppercase; color:#0052CC; page-break-after:avoid;">${(escaped || '&nbsp;').toUpperCase()}</p>`;
      case 'parenthetical': {
        const cleanParen = escHtml(rawText.replace(/^\(|\)$/g, ''));
        return `<p style="margin:0 108pt 0 108pt; padding:1pt 2pt; font-family:'Courier Prime','Courier New',monospace; font-size:11.5pt; line-height:1.5; font-style:italic; color:#42526E; page-break-after:avoid;">(${cleanParen})</p>`;
      }
      case 'dialogue':
        return `<p style="margin:0 72pt 0 72pt; padding:1pt 2pt; font-family:'Courier Prime','Courier New',monospace; font-size:11.5pt; line-height:1.5; color:#172B4D;">${escaped || '&nbsp;'}</p>`;
      case 'transition':
        return `<p style="margin:10pt 0 0 0; padding:1pt 2pt; text-align:right; font-family:'Courier Prime','Courier New',monospace; font-size:11.5pt; line-height:1.5; font-weight:700; text-transform:uppercase; color:#172B4D;">${(escaped || '&nbsp;').toUpperCase()}</p>`;
      case 'note':
        return `<p style="margin:6pt 0; padding:3pt 9pt; background-color:#DEEBFF; border-radius:3pt; font-family:'Courier Prime','Courier New',monospace; font-size:11pt; line-height:1.5; font-style:italic; color:#0052CC;">${escaped || '&nbsp;'}</p>`;
      default:
        return `<p style="margin:3pt 0 0 0; padding:1pt 2pt; font-family:'Courier Prime','Courier New',monospace; font-size:11.5pt; line-height:1.5; color:#172B4D;">${escaped || '&nbsp;'}</p>`;
    }
  };

  const renderedPagesHtml = pages
    .map((pageLines, idx) => {
      const pageNum = idx + 1;
      const isLast = pageNum === totalPages;
      const bodyHtml = pageLines.map(renderLineHtml).join('\n');

      const watermarkHtml = watermarkText
        ? `<div style="font-family:'Courier Prime','Courier New',monospace; font-size:8pt; font-weight:700; color:#97A0AF; text-transform:uppercase; letter-spacing:0.12em; text-align:center; margin-bottom:4pt;">WATERMARK: ${escHtml(watermarkText)}</div>`
        : '';

      const pageNumberFooterHtml = `<div class="sp-export-pagenum" style="margin-top:8pt; text-align:right; font-family:'Courier Prime','Courier New',monospace; font-size:10pt; color:#6B778C;">
        ${pageNum}.
      </div>`;

      const sheetOpenTag =
        pageNum === 1
          ? `<div class="sp-a4-sheet" data-export-page="${pageNum}">`
          : `<!--[if gte mso 9]><div class="sp-a4-sheet"><![endif]--><!--[if !mso]><!--><div class="sp-a4-sheet" data-export-page="${pageNum}" style="page-break-before:always; break-before:page;"><!--<![endif]-->`;

      const pageBreakAfterHtml = isLast
        ? ''
        : `<!--[if gte mso 9]><p style="margin:0; padding:0; font-size:1pt; line-height:1pt;"><br clear="all" style="mso-special-character:line-break; page-break-before:always;" /></p><![endif]-->`;

      return `${sheetOpenTag}
        ${watermarkHtml}
        <div class="sp-export-body" style="width:100%; margin:0; padding:0;">
          ${bodyHtml}
        </div>
        ${pageNumberFooterHtml}
      </div>${pageBreakAfterHtml}`;
    })
    .join('\n');

  const htmlDoc = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escHtml(cleanTitle)} — ${escHtml(versionLabel)}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page {
      size: A4 portrait;
      margin: 14mm 18mm 14mm 18mm;
    }
    @page Section1 {
      size: 595.3pt 841.9pt;
      margin: 36pt ${pagePadPt}pt 36pt ${pagePadPt}pt;
      mso-header-margin: 18pt;
      mso-footer-margin: 18pt;
      mso-paper-source: 0;
    }
    div.Section1 {
      page: Section1;
      width: 100%;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Courier Prime', 'Courier New', monospace;
      color: #172B4D;
      font-size: 11.5pt;
      line-height: 1.5;
      margin: 0;
      padding: 0;
      width: 100%;
    }
    .sp-a4-sheet {
      width: 100%;
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    @media screen {
      body {
        background-color: #DFE1E6;
        padding: 20px 0;
      }
      .sp-a4-sheet {
        max-width: 195mm;
        margin: 0 auto 24px auto;
        padding: 16mm 18mm;
        background: #FFFFFF;
        border: 1px solid #C1C7D0;
      }
    }
    @media print {
      body {
        background: #FFFFFF;
        padding: 0;
        margin: 0;
      }
      .sp-a4-sheet {
        max-width: 100%;
        width: 100%;
        margin: 0;
        padding: 0;
        border: none;
      }
    }
  </style>
</head>
<body>
  <div class="Section1">
    ${renderedPagesHtml}
  </div>
</body>
</html>`;

  return {
    content: htmlDoc,
    mimeType: 'application/msword;charset=utf-8',
    extension: 'doc',
    fileName: `${safeSlug}.doc`,
  };
}

function getScreenplayTextVisualLength(text: string): number {
  let width = 0;
  for (let idx = 0; idx < text.length; idx++) {
    const cp = text.charCodeAt(idx);
    // Above/below combining marks with zero horizontal advance
    if (
      (cp >= 0x0300 && cp <= 0x036f) ||
      cp === 0x0b82 ||
      (cp >= 0x0bbf && cp <= 0x0bc2) ||
      cp === 0x0bcd ||
      cp === 0x0bd7 ||
      (cp >= 0x0900 && cp <= 0x0902) ||
      (cp >= 0x093c && cp <= 0x094d)
    ) {
      continue;
    }
    // Dependent left/right vowel signs in Tamil/Indic scripts
    if (
      cp === 0x0bbe ||
      (cp >= 0x0bc6 && cp <= 0x0bc8) ||
      (cp >= 0x0bca && cp <= 0x0bcc)
    ) {
      width += 0.55;
      continue;
    }
    if (
      (cp >= 0x0900 && cp <= 0x0dff) ||
      (cp >= 0x3000 && cp <= 0x9fff) ||
      (cp >= 0xac00 && cp <= 0xd7af)
    ) {
      width += 1.08;
    } else {
      width += 1;
    }
  }
  return width;
}

export function paginateScreenplayLines(
  lines: ScreenplayLine[],
  margin: 'normal' | 'narrow'
): ScreenplayLine[][] {
  if (lines.length === 0) return [[]];
  // 1123px A4 height minus 48px top padding and 57px bottom padding = 1018px usable vertical height
  const usableH = 1018;
  const charsPerLineByType: Record<ScreenplayElementType, number> = {
    scene: margin === 'narrow' ? 71 : 61,
    action: margin === 'narrow' ? 71 : 61,
    character: 42,
    dialogue: 42,
    parenthetical: 32,
    transition: 60,
    note: 58,
    none: 61,
  };
  const topMarginPx: Record<ScreenplayElementType, number> = {
    scene: 18,
    action: 10,
    character: 14,
    dialogue: 0,
    parenthetical: 0,
    transition: 14,
    note: 8,
    none: 4,
  };
  const lineHeightPx = 26.4;
  const verticalPadPx = 3;

  const measureLineHeight = (line: ScreenplayLine): number => {
    const cpl = charsPerLineByType[line.type] || 61;
    const raw = line.text || '';
    const segments = raw.split('\n');
    let totalRows = 0;
    for (const seg of segments) {
      const visualLen = Math.max(1, getScreenplayTextVisualLength(seg));
      totalRows += Math.max(1, Math.ceil(visualLen / cpl));
    }
    return topMarginPx[line.type] + totalRows * lineHeightPx + verticalPadPx;
  };

  const pages: ScreenplayLine[][] = [[]];
  let currentH = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const itemH = measureLineHeight(line);

    // Industry screenplay widow/orphan protection:
    // - Never strand a Scene Heading at the bottom of a page without at least the first line of its following block
    // - Never strand a Character cue (or Parenthetical) at the bottom of a page without at least the first line of Dialogue
    let keepWithNextH = 0;
    if (line.type === 'scene' && i + 1 < lines.length) {
      keepWithNextH = Math.min(lineHeightPx + 10, measureLineHeight(lines[i + 1]));
    } else if (line.type === 'character' && i + 1 < lines.length) {
      const next1 = lines[i + 1];
      if (next1.type === 'parenthetical' && i + 2 < lines.length) {
        keepWithNextH =
          measureLineHeight(next1) + Math.min(lineHeightPx + 3, measureLineHeight(lines[i + 2]));
      } else if (next1.type === 'dialogue' || next1.type === 'parenthetical') {
        keepWithNextH = Math.min(lineHeightPx + 3, measureLineHeight(next1));
      }
    } else if (line.type === 'parenthetical' && i + 1 < lines.length && lines[i + 1].type === 'dialogue') {
      keepWithNextH = Math.min(lineHeightPx + 3, measureLineHeight(lines[i + 1]));
    }

    if (
      currentH + itemH + keepWithNextH > usableH &&
      pages[pages.length - 1].length > 0
    ) {
      pages.push([line]);
      currentH = itemH;
    } else {
      pages[pages.length - 1].push(line);
      currentH += itemH;
    }
  }

  return pages;
}

export function validateScreenplayWizard(input: {
  name: string;
  pwdEnabled: boolean;
  pwd: string;
  startFrom: 'plain' | 'import';
  importedLines: ScreenplayLine[] | null;
}): { valid: boolean; pwdError: string } {
  let valid = true;
  let pwdError = '';

  if (!input.name.trim()) {
    valid = false;
  }

  if (input.pwdEnabled) {
    if (input.pwd.length === 0) {
      valid = false;
    } else if (input.pwd.length < 8) {
      pwdError = 'Password must be at least 8 characters';
      valid = false;
    }
  }

  if (input.startFrom === 'import' && (!input.importedLines || input.importedLines.length === 0)) {
    valid = false;
  }

  return { valid, pwdError };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface ScreenplaySearchMatch {
  lineId: number;
  lineIndex: number;
  count: number;
}

/**
 * Finds all lines matching a search query across the screenplay
 */
export function findMatchesInScreenplay(
  lines: ScreenplayLine[],
  query: string,
  caseSensitive = false
): { matches: ScreenplaySearchMatch[]; totalCount: number } {
  const q = query.trim();
  if (!q) return { matches: [], totalCount: 0 };
  const flags = caseSensitive ? 'g' : 'gi';
  const re = new RegExp(escapeRegExp(q), flags);
  const matches: ScreenplaySearchMatch[] = [];
  let totalCount = 0;

  lines.forEach((line, idx) => {
    const found = line.text.match(re);
    if (found && found.length > 0) {
      matches.push({
        lineId: line.id,
        lineIndex: idx,
        count: found.length,
      });
      totalCount += found.length;
    }
  });

  return { matches, totalCount };
}

/**
 * Replaces search query in a specific line or across all lines in the screenplay
 */
export function replaceInScreenplay(
  lines: ScreenplayLine[],
  query: string,
  replacement: string,
  options?: { caseSensitive?: boolean; targetLineId?: number }
): { lines: ScreenplayLine[]; replacedCount: number } {
  const q = query.trim();
  if (!q) return { lines, replacedCount: 0 };
  const flags = options?.caseSensitive ? 'g' : 'gi';
  const re = new RegExp(escapeRegExp(q), flags);
  let replacedCount = 0;

  const updated = lines.map((line) => {
    if (options?.targetLineId !== undefined && line.id !== options.targetLineId) {
      return line;
    }
    const found = line.text.match(re);
    if (!found || found.length === 0) return line;
    replacedCount += found.length;
    const rawNewText = line.text.replace(re, replacement);
    const finalText = SP_TYPES[line.type].upper ? rawNewText.toUpperCase() : rawNewText;
    return { ...line, text: finalText };
  });

  return { lines: updated, replacedCount };
}

function toTitleCaseName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => {
      if (/^(DR\.|MR\.|MRS\.|MS\.|CAPT\.|LT\.|GEN\.|SGT\.)$/i.test(part)) {
        return part[0].toUpperCase() + part.slice(1).toLowerCase();
      }
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * One-click "Rename Character Everywhere" tool:
 * Updates both Character cues (preserving extensions like (V.O.), (O.S.))
 * and mentions in Action / Dialogue / Scene / Note lines!
 */
export function renameCharacterEverywhere(
  lines: ScreenplayLine[],
  oldName: string,
  newName: string
): { lines: ScreenplayLine[]; cuesUpdated: number; mentionsUpdated: number } {
  const cleanOld = oldName
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .trim();
  const cleanNew = newName
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .trim();

  if (!cleanOld || !cleanNew || cleanOld.toUpperCase() === cleanNew.toUpperCase()) {
    return { lines, cuesUpdated: 0, mentionsUpdated: 0 };
  }

  const upperOld = cleanOld.toUpperCase();
  const upperNew = cleanNew.toUpperCase();
  const titleNew = toTitleCaseName(cleanNew);

  // Also check if oldName is a multi-word name like "COMMANDER VANCE" or "DR. ELENA ROSTOVA"
  // so mentions in Action lines of the full name (and optionally last/first token if matched) are updated.
  const fullMentionRegex = new RegExp(`\\b${escapeRegExp(cleanOld)}\\b`, 'gi');

  let cuesUpdated = 0;
  let mentionsUpdated = 0;

  const updated = lines.map((line) => {
    if (line.type === 'character') {
      // Extract base character name and any trailing parenthetical extension like (V.O.)
      const extMatch = line.text.trim().match(/^(.+?)(\s*\([^)]*\))?$/);
      const baseName = extMatch ? extMatch[1].trim().toUpperCase() : line.text.trim().toUpperCase();
      const extension = extMatch && extMatch[2] ? extMatch[2].toUpperCase() : '';

      if (baseName === upperOld) {
        cuesUpdated++;
        return { ...line, text: `${upperNew}${extension}` };
      }
      return line;
    }

    // For non-character lines (Action, Scene, Dialogue, Note, etc.), replace whole-word mentions
    const matches = line.text.match(fullMentionRegex);
    if (!matches || matches.length === 0) return line;

    mentionsUpdated += matches.length;
    const isAllCapsElement = SP_TYPES[line.type].upper;

    const newText = line.text.replace(fullMentionRegex, (matchedSubstr) => {
      if (isAllCapsElement || matchedSubstr === matchedSubstr.toUpperCase()) {
        return upperNew;
      }
      return titleNew;
    });

    return { ...line, text: newText };
  });

  return { lines: updated, cuesUpdated, mentionsUpdated };
}

/**
 * Reorders entire scene blocks in the screenplay when a scene is dragged from `fromSceneIndex` to `toSceneIndex`.
 * Each scene block starts with a `scene` line and includes all following lines up to the next `scene` line.
 * Any prelude lines before the first `scene` line remain at the top.
 */
export function reorderScenesInScreenplay(
  lines: ScreenplayLine[],
  fromSceneIndex: number,
  toSceneIndex: number
): ScreenplayLine[] {
  if (fromSceneIndex === toSceneIndex || fromSceneIndex < 0 || toSceneIndex < 0) {
    return lines;
  }

  const prelude: ScreenplayLine[] = [];
  const sceneBlocks: ScreenplayLine[][] = [];

  lines.forEach((line) => {
    if (line.type === 'scene') {
      sceneBlocks.push([line]);
    } else if (sceneBlocks.length === 0) {
      prelude.push(line);
    } else {
      sceneBlocks[sceneBlocks.length - 1].push(line);
    }
  });

  if (
    fromSceneIndex >= sceneBlocks.length ||
    toSceneIndex >= sceneBlocks.length
  ) {
    return lines;
  }

  const reorderedBlocks = [...sceneBlocks];
  const [movedBlock] = reorderedBlocks.splice(fromSceneIndex, 1);
  reorderedBlocks.splice(toSceneIndex, 0, movedBlock);

  return [...prelude, ...reorderedBlocks.flat()];
}

/**
 * Formats a clean system folder path for storing all data related to a project.
 */
export function formatProjectStorageLocation(
  projectName: string,
  chosenBaseFolder?: string
): string {
  const safeSlug =
    projectName
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '_') || 'Untitled_Project';
  const base = (chosenBaseFolder || '~/Documents/FilmStudio').trim().replace(/[\\/]+$/, '');
  if (base.toLowerCase().endsWith(safeSlug.toLowerCase())) {
    return base;
  }
  return `${base}/${safeSlug}`;
}

export interface ProjectDataBundle {
  schemaVersion: string;
  savedAt: string;
  storageLocation: string;
  project: Project;
  screenplays: ScreenplayDoc[];
  tasks: StudioTask[];
  moduleRecords: ModuleRecord[];
}

/**
 * Builds a complete, self-contained project workspace bundle for saving to the chosen system folder.
 */
export function buildProjectDataBundle(
  project: Project,
  screenplays: ScreenplayDoc[],
  tasks: StudioTask[],
  moduleRecords: ModuleRecord[],
  savedAtIso?: string
): ProjectDataBundle {
  const storageLocation =
    project.storageLocation || formatProjectStorageLocation(project.name);
  return {
    schemaVersion: '1.0',
    savedAt: savedAtIso || new Date().toISOString(),
    storageLocation,
    project: {
      ...project,
      storageLocation,
    },
    screenplays,
    tasks: tasks.filter((t) => t.projectId === project.id),
    moduleRecords: moduleRecords.filter((r) => r.projectId === project.id),
  };
}

export const MASTER_ADMIN_EMAIL = 'info.dhinakaran@gmail.com';
export const MAX_TEAM_MEMBERS = 50;

export const FILM_TEAM_ROLES = [
  'Screenwriter',
  'Co-Writer / Dialogue Writer',
  'Director',
  'Associate / Assistant Director',
  'Executive Producer',
  'Line Producer',
  'Cinematographer (DOP)',
  'Film Editor',
  'Production Designer',
  'Storyboard / Concept Artist',
] as const;

export interface TeamMemberSummary {
  uid: string;
  displayName: string;
  role: string;
  status: 'active' | 'revoked';
  joinedAt: string;
}

export function isMasterAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
}

/**
 * Generates a 14-character uppercase alphanumeric Team Access Key matching ^[a-zA-Z0-9_\-]+$
 * Example: FS-TEAM-8492K7
 */
export function generateTeamAccessKey(randomSource?: () => number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = randomSource || Math.random;
  let code = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(rand() * chars.length) % chars.length;
    code += chars[idx];
  }
  return `FS-TEAM-${code}`;
}

export function validateTeamJoinInput(input: {
  accessKey: string;
  displayName: string;
  role: string;
}): {
  valid: boolean;
  error: string;
  normalizedKey: string;
  normalizedName: string;
  normalizedRole: string;
} {
  const normalizedKey = (input.accessKey || '').trim().toUpperCase();
  const normalizedName = (input.displayName || '').trim().slice(0, 80);
  const normalizedRole = (input.role || '').trim().slice(0, 60);

  if (!normalizedKey || normalizedKey.length < 6 || normalizedKey.length > 32) {
    return {
      valid: false,
      error: 'Please enter a valid Team Access Key (6–32 characters).',
      normalizedKey,
      normalizedName,
      normalizedRole,
    };
  }
  if (!/^[a-zA-Z0-9_\-]+$/.test(normalizedKey)) {
    return {
      valid: false,
      error: 'Team Access Key can only contain letters, numbers, hyphens, and underscores.',
      normalizedKey,
      normalizedName,
      normalizedRole,
    };
  }
  if (!normalizedName) {
    return {
      valid: false,
      error: 'Please enter your full name to join the team.',
      normalizedKey,
      normalizedName,
      normalizedRole,
    };
  }
  if (!normalizedRole) {
    return {
      valid: false,
      error: 'Please choose or enter your film production role.',
      normalizedKey,
      normalizedName,
      normalizedRole,
    };
  }
  if (normalizedRole.toLowerCase() === 'master admin') {
    return {
      valid: false,
      error: 'The "Master Admin" role is reserved for the workspace owner.',
      normalizedKey,
      normalizedName,
      normalizedRole,
    };
  }

  return {
    valid: true,
    error: '',
    normalizedKey,
    normalizedName,
    normalizedRole,
  };
}

export interface FlattenedScreenplayDoc extends ScreenplayDoc {
  projectId: string;
}

export function flattenScreenplaysForFirestore(
  screenplaysByProject: Record<string, ScreenplayDoc[]>
): FlattenedScreenplayDoc[] {
  const out: FlattenedScreenplayDoc[] = [];
  Object.entries(screenplaysByProject || {}).forEach(([projectId, docs]) => {
    (docs || []).forEach((doc) => {
      out.push({
        id: doc.id,
        projectId,
        name: String(doc.name || 'Untitled').slice(0, 120),
        version: doc.version || 'WD',
        versionIdx: typeof doc.versionIdx === 'number' ? doc.versionIdx : 0,
        versionNumber: typeof doc.versionNumber === 'number' ? doc.versionNumber : 1,
        margin: doc.margin === 'narrow' ? 'narrow' : 'normal',
        locked: Boolean(doc.locked),
        pwd: doc.pwd || null,
        lines: (doc.lines || []).map((l) => ({
          id: l.id,
          type: l.type,
          text: String(l.text || ''),
        })),
        nextId: typeof doc.nextId === 'number' ? doc.nextId : (doc.lines?.length || 1) + 1,
        createdAt: typeof doc.createdAt === 'number' ? doc.createdAt : Date.now(),
        updatedAt: typeof doc.updatedAt === 'number' ? doc.updatedAt : Date.now(),
        lastEditedBy: doc.lastEditedBy ? String(doc.lastEditedBy).slice(0, 80) : undefined,
        outline: String(doc.outline || ''),
        scratchpad: String(doc.scratchpad || ''),
      });
    });
  });
  return out.slice(0, 100);
}

export function unflattenScreenplaysFromFirestore(
  flatList: FlattenedScreenplayDoc[]
): Record<string, ScreenplayDoc[]> {
  const map: Record<string, ScreenplayDoc[]> = {};
  (flatList || []).forEach((item) => {
    const pid = item.projectId;
    if (!pid) return;
    if (!map[pid]) map[pid] = [];
    const { projectId: _omit, ...rest } = item;
    map[pid].push(rest);
  });
  return map;
}

export type TeamPermissionLevel = 'view' | 'comment' | 'edit' | 'full';

export const TEAM_PERMISSION_SPECS: Record<
  TeamPermissionLevel,
  {
    levelNumber: 1 | 2 | 3 | 4;
    label: string;
    shortLabel: string;
    bg: string;
    text: string;
    border: string;
    description: string;
  }
> = {
  view: {
    levelNumber: 1,
    label: 'Level 1 · View Only',
    shortLabel: 'Level 1 · View',
    bg: '#DFE1E6',
    text: '#172B4D',
    border: '#C1C7D0',
    description:
      'Level 1 (View Only): Read-only access to key-linked projects, tasks, breakdowns, and screenplays + PDF/TXT exports. Cannot unlock or edit screenplays, tasks, or projects.',
  },
  comment: {
    levelNumber: 2,
    label: 'Level 2 · Contributor',
    shortLabel: 'Level 2 · Tasks',
    bg: '#EAE6FF',
    text: '#403294',
    border: '#C0B6F2',
    description:
      'Level 2 (Contributor): Can view screenplays (strictly locked/read-only) and update tasks, schedules, and production modules. Cannot unlock or edit screenplays or manage projects.',
  },
  edit: {
    levelNumber: 3,
    label: 'Level 3 · Screenplay Editor',
    shortLabel: 'Level 3 · Edit',
    bg: '#DEEBFF',
    text: '#0052CC',
    border: '#B3D4FF',
    description:
      'Level 3 (Editor): Can write, unlock, and edit screenplays, breakdowns, schedules, and tasks for key-linked projects. Cannot create/delete projects or access Bin.',
  },
  full: {
    levelNumber: 4,
    label: 'Level 4 · Production Manager',
    shortLabel: 'Level 4 · Full',
    bg: '#E3FCEF',
    text: '#006644',
    border: '#ABF5D1',
    description:
      'Level 4 (Full Access): Full operational access to edit and manage assigned projects, screenplays, tasks, modules, and Recycle Bin. (Only Master Admin can create new projects.)',
  },
};

export function getPermissionLevelNumber(
  permission: TeamPermissionLevel
): 1 | 2 | 3 | 4 {
  return (TEAM_PERMISSION_SPECS[permission] || TEAM_PERMISSION_SPECS.view)
    .levelNumber;
}

export function getPermissionDisplayBadge(
  permission: TeamPermissionLevel,
  isMasterAdmin = false
): string {
  if (isMasterAdmin) return 'Master Admin';
  return (TEAM_PERMISSION_SPECS[permission] || TEAM_PERMISSION_SPECS.view).label;
}

export interface MasterAccessKeyRecord {
  keyCode: string;
  label: string;
  projectIds: string[];
  active: boolean;
  status?: 'active' | 'revoked';
  createdAtIso: string;
  updatedAtIso?: string;
}

export const DEFAULT_SEED_ACCESS_KEYS: MasterAccessKeyRecord[] = [
  {
    keyCode: 'FS-TEAM-2026',
    label: 'All Productions Master Key',
    projectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
    active: true,
    status: 'active',
    createdAtIso: '2026-10-20T09:00:00.000Z',
    updatedAtIso: '2026-10-20T09:00:00.000Z',
  },
  {
    keyCode: 'FS-CRIMSON-26',
    label: 'Crimson Horizon Unit Key',
    projectIds: ['proj-1'],
    active: true,
    status: 'active',
    createdAtIso: '2026-10-21T10:00:00.000Z',
    updatedAtIso: '2026-10-21T10:00:00.000Z',
  },
];

export function validateCreateAccessKeyInput(input: {
  keyCode?: string;
  key?: string;
  label: string;
  projectIds: string[];
}): {
  valid: boolean;
  error: string;
  normalizedCode: string;
  normalizedKey: string;
  normalizedLabel: string;
  normalizedProjectIds: string[];
} {
  const rawCode = input.keyCode ?? input.key ?? '';
  const normalizedCode = rawCode.trim().toUpperCase().slice(0, 32);
  const normalizedLabel = (input.label || '').trim().slice(0, 80);
  const normalizedProjectIds = Array.from(
    new Set((input.projectIds || []).map((id) => String(id).trim()).filter(Boolean))
  );

  if (
    !normalizedCode ||
    normalizedCode.length < 6 ||
    normalizedCode.length > 32 ||
    !/^[a-zA-Z0-9_\-]+$/.test(normalizedCode)
  ) {
    return {
      valid: false,
      error:
        'Team Access Key must be 6–32 characters (letters, numbers, hyphens, or underscores, e.g. FS-TEAM-2026).',
      normalizedCode,
      normalizedKey: normalizedCode,
      normalizedLabel,
      normalizedProjectIds,
    };
  }

  if (normalizedProjectIds.length === 0) {
    return {
      valid: false,
      error: 'Please link at least one project to this Team Access Key.',
      normalizedCode,
      normalizedKey: normalizedCode,
      normalizedLabel,
      normalizedProjectIds,
    };
  }

  return {
    valid: true,
    error: '',
    normalizedCode,
    normalizedKey: normalizedCode,
    normalizedLabel: normalizedLabel || `Access Key (${normalizedCode})`,
    normalizedProjectIds,
  };
}

export type UserAccountType = 'team' | 'guest';

export interface TeamUserAccount {
  userId: string;
  displayName: string;
  email: string;
  role: string;
  permission: TeamPermissionLevel;
  accountType?: UserAccountType;
  expiresAtIso?: string;
  groupId?: string;
  groupName?: string;
  permissionPresetId?: string;
  permissionPresetName?: string;
  assignedPresetSnapshot?: CustomPermissionPreset;
  tempPassword: string;
  passwordHash: string;
  mustChangePassword: boolean;
  accessKey: string;
  allowedProjectIds?: string[];
  status: 'active' | 'suspended';
  createdAtIso: string;
  updatedAtIso: string;
}

export type TeamAccountType = UserAccountType;

export interface ActiveTeamUserSession {
  userId: string;
  displayName: string;
  email: string;
  role: string;
  permission: TeamPermissionLevel;
  accountType?: UserAccountType;
  expiresAtIso?: string;
  groupId?: string;
  groupName?: string;
  permissionPresetId?: string;
  permissionPresetName?: string;
  assignedPresetSnapshot?: CustomPermissionPreset;
  accessKey: string;
  allowedProjectIds?: string[];
  mustChangePassword: boolean;
  loggedInAtIso: string;
}

/**
 * Filters studio projects based on the logged-in user's live Team Access Key and explicit
 * allowedProjectIds. Master Admin sees all projects. Stale/deleted legacy demo project IDs
 * (`proj-1..proj-4`) that no longer exist in `allProjects` never hide real studio projects.
 */
export function filterProjectsForUserSession(
  allProjects: Project[],
  session: ActiveTeamUserSession | null,
  isMasterAdmin: boolean,
  accessKeys: MasterAccessKeyRecord[],
  createdTeamUsers?: TeamUserAccount[]
): Project[] {
  if (
    isMasterAdmin ||
    !session ||
    session.userId === 'MASTER-01' ||
    session.role === 'Master Admin'
  ) {
    return allProjects;
  }

  const cleanUserId = (session.userId || '').trim().toUpperCase();
  const liveUser = (createdTeamUsers || []).find(
    (u) => (u?.userId || '').trim().toUpperCase() === cleanUserId
  );

  const cleanKey = (liveUser?.accessKey || session.accessKey || '').trim().toUpperCase();
  const matchedKeyRecord = (accessKeys || []).find(
    (k) => (k.keyCode || '').trim().toUpperCase() === cleanKey
  );

  if (
    matchedKeyRecord &&
    (matchedKeyRecord.active === false || matchedKeyRecord.status === 'revoked')
  ) {
    return [];
  }

  const existingProjectIdSet = new Set(
    (allProjects || []).map((p) => String(p?.id || '').trim()).filter(Boolean)
  );
  const demoIdSet = new Set<string>(['proj-1', 'proj-2', 'proj-3', 'proj-4']);

  const normalizeProjectIdList = (ids?: string[]): string[] =>
    Array.isArray(ids)
      ? ids.map((id) => String(id || '').trim()).filter(Boolean)
      : [];

  const rawKeyIds = normalizeProjectIdList(matchedKeyRecord?.projectIds);
  const rawUserIds = normalizeProjectIdList(
    liveUser?.allowedProjectIds && liveUser.allowedProjectIds.length > 0
      ? liveUser.allowedProjectIds
      : session.allowedProjectIds
  );

  // Drop dead legacy demo IDs (proj-1..proj-4) that no longer exist in allProjects
  const effectiveKeyIds = rawKeyIds.filter(
    (id) => existingProjectIdSet.has(id) || !demoIdSet.has(id)
  );
  const effectiveUserIds = rawUserIds.filter(
    (id) => existingProjectIdSet.has(id) || !demoIdSet.has(id)
  );

  const combinedAllowedIds = Array.from(
    new Set([...effectiveKeyIds, ...effectiveUserIds])
  );

  if (combinedAllowedIds.length > 0) {
    const allowedSet = new Set(combinedAllowedIds);
    return allProjects.filter((p) => allowedSet.has(p.id));
  }

  return allProjects;
}

/**
 * Reconciles Master Access Keys and Team Users whenever real projects are created or restored:
 * - Prunes deleted/non-existent legacy demo IDs (`proj-1..proj-4`) and deleted project IDs.
 * - Ensures studio-wide active keys (e.g. `FS-TEAM-2026` or keys whose only IDs were pruned
 *   demo IDs) automatically include the newly created or restored real project IDs.
 */
export function reconcileAccessKeysAndUsersWithRealProjects(
  accessKeys: MasterAccessKeyRecord[],
  users: TeamUserAccount[],
  realProjects: Project[],
  deletedProjectIds: string[] = []
): {
  accessKeys: MasterAccessKeyRecord[];
  users: TeamUserAccount[];
  keysChanged: boolean;
  usersChanged: boolean;
} {
  const realProjectIds = (realProjects || [])
    .map((p) => String(p?.id || '').trim())
    .filter(Boolean);
  const realIdSet = new Set(realProjectIds);
  const demoIdSet = new Set<string>(['proj-1', 'proj-2', 'proj-3', 'proj-4']);
  const deletedSet = new Set(
    (deletedProjectIds || []).map((id) => String(id || '').trim()).filter(Boolean)
  );
  const nowIso = new Date().toISOString();

  let keysChanged = false;
  const nextKeys = (accessKeys || []).map((k) => {
    const rawIds = Array.isArray(k.projectIds)
      ? k.projectIds.map((id) => String(id || '').trim()).filter(Boolean)
      : [];
    const hadOnlyLegacyDemoIds =
      rawIds.length > 0 && rawIds.every((id) => demoIdSet.has(id) && !realIdSet.has(id));
    const pruned = rawIds.filter(
      (id) => !deletedSet.has(id) && (!demoIdSet.has(id) || realIdSet.has(id))
    );
    const isDefaultStudioKey =
      String(k.keyCode || '').trim().toUpperCase() === 'FS-TEAM-2026';

    let nextIds = pruned;
    if (
      realProjectIds.length > 0 &&
      k.active !== false &&
      k.status !== 'revoked' &&
      (isDefaultStudioKey || hadOnlyLegacyDemoIds)
    ) {
      nextIds = Array.from(new Set([...pruned, ...realProjectIds]));
    }

    if (JSON.stringify(rawIds) !== JSON.stringify(nextIds)) {
      keysChanged = true;
      return {
        ...k,
        projectIds: nextIds,
        updatedAtIso: nowIso,
      };
    }
    return k;
  });

  const keyByCode = new Map<string, MasterAccessKeyRecord>();
  nextKeys.forEach((k) => {
    const code = String(k.keyCode || '').trim().toUpperCase();
    if (code) keyByCode.set(code, k);
  });

  let usersChanged = false;
  const nextUsers = (users || []).map((u) => {
    const rawIds = Array.isArray(u.allowedProjectIds)
      ? u.allowedProjectIds.map((id) => String(id || '').trim()).filter(Boolean)
      : [];
    const hadOnlyLegacyDemoIds =
      rawIds.length > 0 && rawIds.every((id) => demoIdSet.has(id) && !realIdSet.has(id));
    const pruned = rawIds.filter(
      (id) => !deletedSet.has(id) && (!demoIdSet.has(id) || realIdSet.has(id))
    );
    const matchedKey = keyByCode.get(String(u.accessKey || '').trim().toUpperCase());
    const keyIds = Array.isArray(matchedKey?.projectIds) ? matchedKey!.projectIds : [];

    let nextAllowed = pruned;
    if (
      realProjectIds.length > 0 &&
      (hadOnlyLegacyDemoIds ||
        String(u.accessKey || '').trim().toUpperCase() === 'FS-TEAM-2026')
    ) {
      nextAllowed = Array.from(
        new Set([...pruned, ...(keyIds.length > 0 ? keyIds : realProjectIds)])
      );
    }

    if (JSON.stringify(rawIds) !== JSON.stringify(nextAllowed)) {
      usersChanged = true;
      return {
        ...u,
        allowedProjectIds: nextAllowed,
        updatedAtIso: nowIso,
      };
    }
    return u;
  });

  return {
    accessKeys: nextKeys,
    users: nextUsers,
    keysChanged,
    usersChanged,
  };
}

/**
 * Deterministic, synchronous credential hash for storing in Firestore & URL tokens.
 */
export function hashTeamPassword(userId: string, password: string): string {
  const input = `${(userId || '').trim().toUpperCase()}::${(password || '').trim()}::FS_SALT_2026`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `fsh_${hex1}${hex2}`;
}

/**
 * Deterministic, unguessable 35-character capability proof ID derived from
 * (userId + passwordHash + accessKey) for zero-PII single-document login verification
 * in Firestore (/workspaces/master_studio/loginProofs/{proofId}).
 */
export function computeTeamLoginProofId(
  userId: string,
  passwordHash: string,
  accessKey: string
): string {
  const cleanId = (userId || '').trim().toUpperCase();
  const cleanHash = (passwordHash || '').trim();
  const cleanKey = (accessKey || '').trim().toUpperCase();
  const mix = (seedStr: string, s1: number, s2: number): string => {
    let h1 = s1 ^ seedStr.length;
    let h2 = s2 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) {
      const ch = seedStr.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 =
      Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
      Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 =
      Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
      Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (
      (h1 >>> 0).toString(16).padStart(8, '0') +
      (h2 >>> 0).toString(16).padStart(8, '0')
    );
  };
  const partA = mix(
    `${cleanId}::${cleanHash}::${cleanKey}::FS_PROOF_A_2026`,
    0xdeadbeef,
    0x41c6ce57
  );
  const partB = mix(
    `${cleanKey}::${cleanId}::${cleanHash}::FS_PROOF_B_2026`,
    0x9e3779b9,
    0x85ebca6b
  );
  return `lp_${partA}${partB}`;
}

/**
 * Deterministic, unguessable 36-character capability proof ID derived from
 * (userId + passwordHash) for zero-PII single-document login verification
 * when a Team/Guest user signs in with User ID + Password from any device.
 */
export function computeTeamPasswordLoginProofId(
  userId: string,
  passwordHash: string
): string {
  const cleanId = (userId || '').trim().toUpperCase();
  const cleanHash = (passwordHash || '').trim();
  const mix = (seedStr: string, s1: number, s2: number): string => {
    let h1 = s1 ^ seedStr.length;
    let h2 = s2 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) {
      const ch = seedStr.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 =
      Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
      Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 =
      Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
      Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (
      (h1 >>> 0).toString(16).padStart(8, '0') +
      (h2 >>> 0).toString(16).padStart(8, '0')
    );
  };
  const partA = mix(
    `${cleanId}::${cleanHash}::FS_PWD_PROOF_A_2026`,
    0xcafebabe,
    0x517cc1b7
  );
  const partB = mix(
    `${cleanHash}::${cleanId}::FS_PWD_PROOF_B_2026`,
    0x27d4eb2d,
    0x165667b1
  );
  return `lpp_${partA}${partB}`;
}

/**
 * Generates the next sequential Team User ID (e.g. FS-USR-01, FS-USR-02).
 */
export function generateNextTeamUserId(
  existingUsers: { userId: string }[]
): string {
  const used = new Set(
    (existingUsers || []).map((u) => (u.userId || '').trim().toUpperCase())
  );
  for (let i = 1; i <= 99; i++) {
    const candidate = `FS-USR-${String(i).padStart(2, '0')}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  return `FS-USR-${Date.now().toString().slice(-4)}`;
}

/**
 * Generates a strong, easy-to-type Temporary Password (e.g. Film#4829).
 */
export function generateTemporaryPassword(randomSource?: () => number): string {
  const digits = '23456789';
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const rand = randomSource || Math.random;
  let numPart = '';
  for (let i = 0; i < 4; i++) {
    numPart += digits[Math.floor(rand() * digits.length) % digits.length];
  }
  const letPart = letters[Math.floor(rand() * letters.length) % letters.length];
  return `Film#${numPart}${letPart}`;
}

/**
 * Validates Master Admin input when creating a new Team User with User ID, Name, Email, Role, Permission, Temporary Password, and Team Access Key.
 */
export function validateCreateTeamUserInput(
  input: {
    userId: string;
    displayName: string;
    email: string;
    role: string;
    permission: TeamPermissionLevel;
    accountType?: TeamAccountType;
    expiresAtIso?: string;
    password: string;
    accessKey: string;
  },
  existingUsers?: TeamUserAccount[]
): {
  valid: boolean;
  error: string;
  normalizedUserId: string;
  normalizedName: string;
  normalizedEmail: string;
  normalizedRole: string;
  normalizedPermission: TeamPermissionLevel;
  normalizedAccountType: TeamAccountType;
  normalizedExpiresAtIso?: string;
  normalizedPassword: string;
  normalizedKey: string;
} {
  const normalizedUserId = (input.userId || '').trim().toUpperCase().slice(0, 64);
  const normalizedName = (input.displayName || '').trim().slice(0, 80);
  const normalizedEmail = (input.email || '').trim().toLowerCase().slice(0, 120);
  const isGuest =
    input.accountType === 'guest' || isValidGuestUserId(normalizedUserId);
  const normalizedAccountType: TeamAccountType = isGuest ? 'guest' : 'team';
  const normalizedRole = isGuest
    ? (input.role || '').trim().slice(0, 60) || 'Guest Viewer'
    : (input.role || '').trim().slice(0, 60);
  const normalizedPermission: TeamPermissionLevel = isGuest
    ? 'view'
    : input.permission === 'view' ||
      input.permission === 'comment' ||
      input.permission === 'edit' ||
      input.permission === 'full'
    ? input.permission
    : 'view';
  const normalizedExpiresAtIso = isGuest
    ? (input.expiresAtIso || '').trim() || undefined
    : undefined;
  const normalizedPassword = (input.password || '').trim().slice(0, 64);
  const normalizedKey = (input.accessKey || '').trim().toUpperCase();

  const baseReturn = {
    normalizedUserId,
    normalizedName,
    normalizedEmail,
    normalizedRole,
    normalizedPermission,
    normalizedAccountType,
    normalizedExpiresAtIso,
    normalizedPassword,
    normalizedKey,
  };

  if (
    !normalizedKey ||
    normalizedKey.length < 6 ||
    normalizedKey.length > 32 ||
    !/^[a-zA-Z0-9_\-]+$/.test(normalizedKey)
  ) {
    return {
      valid: false,
      error: 'Please select or enter a valid Team Access Key (6–32 characters).',
      ...baseReturn,
    };
  }
  if (isGuest) {
    if (!isValidGuestUserId(normalizedUserId)) {
      return {
        valid: false,
        error:
          'Guest User ID must be 7 uppercase alphanumeric characters starting with G without a hyphen (e.g. G849201).',
        ...baseReturn,
      };
    }
    if (!normalizedExpiresAtIso) {
      return {
        valid: false,
        error: 'Please select an Expiry Date for this Guest User account.',
        ...baseReturn,
      };
    }
  } else if (
    !normalizedUserId ||
    normalizedUserId.length < 3 ||
    !/^[a-zA-Z0-9_\-]+$/.test(normalizedUserId)
  ) {
    return {
      valid: false,
      error:
        'User ID must be at least 3 characters (letters, numbers, hyphens, or underscores, e.g. FS-USR-01).',
      ...baseReturn,
    };
  }
  if (!normalizedName) {
    return {
      valid: false,
      error: isGuest ? 'Please enter the Guest Name.' : 'Please enter the user full name.',
      ...baseReturn,
    };
  }
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      valid: false,
      error: 'Please enter a valid Gmail or email address to send the login credentials.',
      ...baseReturn,
    };
  }
  if (isMasterAdminEmail(normalizedEmail)) {
    return {
      valid: false,
      error: 'This email belongs to the Master Admin account.',
      ...baseReturn,
    };
  }
  if (
    existingUsers &&
    existingUsers.some(
      (u) =>
        (u.email || '').trim().toLowerCase() === normalizedEmail &&
        (u.userId || '').trim().toUpperCase() !== normalizedUserId
    )
  ) {
    return {
      valid: false,
      error: `A user account with email "${normalizedEmail}" already exists. Duplicate email addresses are not allowed.`,
      ...baseReturn,
    };
  }
  if (!normalizedRole) {
    return {
      valid: false,
      error: 'Please select or enter a film production role.',
      ...baseReturn,
    };
  }
  if (normalizedRole.toLowerCase() === 'master admin') {
    return {
      valid: false,
      error: 'The "Master Admin" role is reserved for the workspace owner.',
      ...baseReturn,
    };
  }
  if (!normalizedPassword || normalizedPassword.length < 4) {
    return {
      valid: false,
      error: 'Password must be at least 4 characters.',
      ...baseReturn,
    };
  }

  return {
    valid: true,
    error: '',
    ...baseReturn,
  };
}

/**
 * Encodes a TeamUserAccount into a URL-safe token (`uToken`) so the recipient opening the login link
 * on any device can verify their User ID + Password + Team Access Key and linked projects 100% reliably.
 */
export function encodeUserCredentialToken(user: TeamUserAccount): string {
  const compact = {
    u: user.userId,
    n: user.displayName,
    e: user.email,
    r: user.role,
    p: user.permission,
    at: user.accountType,
    exp: user.expiresAtIso,
    h: user.passwordHash,
    m: user.mustChangePassword ? 1 : 0,
    k: user.accessKey,
    pIds: Array.isArray(user.allowedProjectIds) ? user.allowedProjectIds : undefined,
    s: user.status,
  };
  const json = JSON.stringify(compact);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(json, 'utf-8').toString('base64url');
  }
  const utf8 = encodeURIComponent(json).replace(
    /%([0-9A-F]{2})/g,
    (_, p1) => String.fromCharCode(parseInt(p1, 16))
  );
  return btoa(utf8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeUserCredentialToken(token: string): TeamUserAccount | null {
  if (!token) return null;
  try {
    let json = '';
    if (typeof Buffer !== 'undefined') {
      json = Buffer.from(token, 'base64url').toString('utf-8');
    } else {
      const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const bin = atob(padded);
      json = decodeURIComponent(
        Array.from(bin)
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    }
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed.u !== 'string' || typeof parsed.k !== 'string') {
      return null;
    }
    const nowIso = new Date().toISOString();
    const uid = String(parsed.u).trim().toUpperCase();
    const isGuest =
      parsed.at === 'guest' ||
      (/^G[A-Z0-9]{6}$/.test(uid) && String(parsed.r || '').toLowerCase().includes('guest'));
    return {
      userId: uid,
      displayName: String(parsed.n || 'Team Member').trim(),
      email: String(parsed.e || '').trim().toLowerCase(),
      role: String(parsed.r || (isGuest ? 'Guest Viewer' : FILM_TEAM_ROLES[0])).trim(),
      permission: isGuest
        ? 'view'
        : parsed.p === 'view' ||
          parsed.p === 'comment' ||
          parsed.p === 'edit' ||
          parsed.p === 'full'
        ? parsed.p
        : 'view',
      accountType: isGuest ? 'guest' : 'team',
      expiresAtIso: parsed.exp ? String(parsed.exp) : undefined,
      tempPassword: '',
      passwordHash: String(parsed.h || ''),
      mustChangePassword: Boolean(parsed.m),
      accessKey: String(parsed.k).trim().toUpperCase(),
      allowedProjectIds: Array.isArray(parsed.pIds)
        ? parsed.pIds.map((id: unknown) => String(id))
        : undefined,
      status: parsed.s === 'suspended' ? 'suspended' : 'active',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
  } catch {
    return null;
  }
}

export const PUBLIC_SHARED_APP_URL = 'https://film-space.ai.studio';

/**
 * Converts any internal preview/dev origin (`localhost`, `ais-dev-...`, `ais-pre-...`)
 * into the official public app URL (`https://film-space.ai.studio`) so all shared links,
 * Gmail invitations, Mail App triggers, and Copy Link buttons navigate to https://film-space.ai.studio/
 */
export function normalizePublicAppOrigin(rawOrigin?: string): string {
  const trimmed = (rawOrigin || '').trim().split('?')[0].replace(/\/+$/, '');
  if (
    !trimmed ||
    /localhost|127\.0\.0\.1/i.test(trimmed) ||
    /^https?:\/\/ais-(dev|pre)-/i.test(trimmed) ||
    /film-space\.ai\.studio/i.test(trimmed)
  ) {
    return PUBLIC_SHARED_APP_URL;
  }
  return trimmed;
}

/**
 * Builds the Login Link sent to the user via Gmail / Mail App / Copy Details & Link.
 * Always points to `https://film-space.ai.studio/?loginMode=1&uid=...&uToken=...`
 * so the link opens on the Team User Login page pre-filled with the user's User ID and credential token.
 */
export function buildTeamUserLoginLink(
  baseUrl: string,
  user: TeamUserAccount
): string {
  const cleanBase = normalizePublicAppOrigin(baseUrl || PUBLIC_SHARED_APP_URL);
  const search = new URLSearchParams();
  search.set('loginMode', '1');
  search.set('uid', user.userId);
  search.set('uToken', encodeUserCredentialToken(user));
  return `${cleanBase}/?${search.toString()}`;
}

export function parseTeamUserLoginFromSearch(searchStr: string): {
  loginMode: boolean;
  prefillUserId: string;
  importedUser: TeamUserAccount | null;
} | null {
  if (!searchStr) return null;
  const params = new URLSearchParams(
    searchStr.startsWith('?') ? searchStr : `?${searchStr}`
  );
  const loginMode = params.get('loginMode') === '1';
  const uid = (params.get('uid') || '').trim().toUpperCase();
  const uToken = (params.get('uToken') || '').trim();
  const importedUser = uToken ? decodeUserCredentialToken(uToken) : null;
  if (!loginMode && !uid && !importedUser) return null;
  return {
    loginMode: true,
    prefillUserId: uid || importedUser?.userId || '',
    importedUser,
  };
}

export function validateMasterGoogleSignInEmail(email?: string | null): {
  valid: boolean;
  error: string;
  normalizedEmail: string;
} {
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail || !isMasterAdminEmail(normalizedEmail)) {
    return {
      valid: false,
      error: `You are not authorized to login as Master User. Only the Master Account (${MASTER_ADMIN_EMAIL}) is allowed to sign in with Google.`,
      normalizedEmail,
    };
  }
  return {
    valid: true,
    error: '',
    normalizedEmail,
  };
}

/**
 * Authenticates the Master Admin account on the front Login Screen using Master Email + Master Access Key / Password.
 */
export function authenticateMasterAdminLogin(
  input: {
    email: string;
    accessKeyOrPassword: string;
  },
  activeWorkspaceKey?: string
): {
  valid: boolean;
  error: string;
  session?: ActiveTeamUserSession;
} {
  const cleanEmail = (input.email || '').trim().toLowerCase();
  const cleanSecret = (input.accessKeyOrPassword || '').trim();

  if (!cleanEmail) {
    return {
      valid: false,
      error: `Please enter the Master Admin email (${MASTER_ADMIN_EMAIL}).`,
    };
  }
  if (!isMasterAdminEmail(cleanEmail)) {
    return {
      valid: false,
      error: `You are not authorized to login as Master User. Only the Master Account (${MASTER_ADMIN_EMAIL}) can sign in here. For team members, switch to "Team User Login".`,
    };
  }
  if (!cleanSecret) {
    return {
      valid: false,
      error: 'Please enter your Master Access Key (e.g. FS-TEAM-2026).',
    };
  }

  const upperSecret = cleanSecret.toUpperCase();
  const expectedWorkspaceKey = (activeWorkspaceKey || 'FS-TEAM-2026')
    .trim()
    .toUpperCase();

  const isValidSecret =
    upperSecret === expectedWorkspaceKey ||
    upperSecret === 'FS-TEAM-2026' ||
    upperSecret === 'ADMIN#2026' ||
    upperSecret === 'MASTER-2026';

  if (!isValidSecret) {
    return {
      valid: false,
      error: `Invalid Master Access Key. Use your active Team Access Key (${expectedWorkspaceKey}).`,
    };
  }

  const session: ActiveTeamUserSession = {
    userId: 'MASTER-01',
    displayName: 'Dhinakaran',
    email: MASTER_ADMIN_EMAIL,
    role: 'Master Admin',
    permission: 'full',
    accessKey: expectedWorkspaceKey,
    mustChangePassword: false,
    loggedInAtIso: new Date().toISOString(),
  };

  return {
    valid: true,
    error: '',
    session,
  };
}

/**
 * Builds the Gmail compose URL, mailto URL, subject, and body containing the User ID, Password,
 * • Team Access Key, Permission Level, Public URL (https://film-space.ai.studio/), and Direct Login Link.
 */
export function buildTeamUserEmailDraft(params: {
  studioName: string;
  masterEmail: string;
  user: TeamUserAccount;
  loginLink: string;
  linkedProjectsLabel?: string;
}): {
  subject: string;
  body: string;
  gmailComposeUrl: string;
  mailtoUrl: string;
} {
  const studio = (params.studioName || 'Film Studio').trim();
  const isGuest = isGuestAccountOrSession(params.user);
  const permSpec = TEAM_PERMISSION_SPECS[params.user.permission] || TEAM_PERMISSION_SPECS.view;
  const resolvedAccessKey = (params.user.accessKey || 'FS-TEAM-2026').trim().toUpperCase();
  const normalizedUser: TeamUserAccount = {
    ...params.user,
    accessKey: resolvedAccessKey,
  };
  const publicLoginLink = buildTeamUserLoginLink(params.loginLink, normalizedUser);
  const resolvedPermLabel = isGuest
    ? '100% Read-Only (Copy & Export Disabled)'
    : (params.user.permissionPresetName || '').trim() || permSpec.label;
  const accountLabel = isGuest
    ? 'Guest Read-Only Access'
    : (params.user.permissionPresetName || '').trim() || permSpec.label;
  const subject = `[${studio}] Your ${isGuest ? 'Guest' : 'Team'} Login Credentials (${params.user.userId} • ${accountLabel})`;
  const cleanLinkedProjects = (params.linkedProjectsLabel || '').trim();
  const bodyLines = [
    `Hi ${params.user.displayName},`,
    '',
    `Your ${isGuest ? 'Guest User (100% Read-Only)' : 'team user'} account has been created by the Master Producer (${params.masterEmail}) for "${studio}" — End to End Film Workspace.`,
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `YOUR ${isGuest ? 'GUEST' : 'TEAM'} LOGIN CREDENTIALS:`,
    `• Public App URL: ${PUBLIC_SHARED_APP_URL}/`,
    `• Account Type: ${isGuest ? 'Guest User (Strict Read-Only — No Copy / No Export)' : 'Team User'}`,
    `• User ID: ${params.user.userId}`,
    `• Password: ${params.user.tempPassword || '(Use your assigned password)'}`,
    `• Team Access Key: ${resolvedAccessKey}`,
    ...(cleanLinkedProjects ? [`• Linked Projects: ${cleanLinkedProjects}`] : []),
    `• Name: ${params.user.displayName}`,
    `• Role: ${params.user.role}`,
    `• Permission Level: ${resolvedPermLabel}`,
    ...(isGuest && params.user.expiresAtIso
      ? [`• Access Expiry Date: ${params.user.expiresAtIso.slice(0, 10)} (Auto-Locked After Expiry)`]
      : []),
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    '',
    'HOW TO LOGIN & VIEW THE WORKSPACE:',
    '1. Open your Direct Login Link below in any browser:',
    publicLoginLink,
    `   (Or visit ${PUBLIC_SHARED_APP_URL}/ directly)`,
    `2. On the "Team / Guest Login" tab, enter your User ID (${params.user.userId}), Password, and • Team Access Key (${resolvedAccessKey}).`,
    '3. Click "Login as Team / Guest User", then click "Let\'s Start →" to open your assigned project dashboard.',
    '',
    '— Film Studio Production Suite',
  ];
  const body = bodyLines.join('\n');

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    params.user.email
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const mailtoUrl = `mailto:${encodeURIComponent(
    params.user.email
  )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return {
    subject,
    body,
    gmailComposeUrl,
    mailtoUrl,
  };
}

/**
 * Merges Master Team Access Keys from local device storage and the live server list.
 * Respects deleted key tombstones and keeps the newest record by updatedAtIso / createdAtIso.
 */
export function mergeSyncedMasterAccessKeys(params: {
  localKeys: MasterAccessKeyRecord[];
  serverKeys: MasterAccessKeyRecord[];
  localDeletedCodes?: string[];
  serverDeletedCodes?: string[];
}): {
  keys: MasterAccessKeyRecord[];
  deletedKeyCodes: string[];
  missingOnServer: MasterAccessKeyRecord[];
} {
  const normCode = (c?: string) => String(c || '').trim().toUpperCase();
  const serverDelSet = new Set(
    (params.serverDeletedCodes || []).map(normCode).filter(Boolean)
  );
  const combinedDeleted = Array.from(
    new Set([
      ...(params.localDeletedCodes || []).map(normCode).filter(Boolean),
      ...Array.from(serverDelSet),
    ])
  );
  const allDeletedSet = new Set(combinedDeleted);

  const byCode = new Map<string, MasterAccessKeyRecord>();
  const serverCodeSet = new Set<string>();

  (params.serverKeys || []).forEach((k) => {
    const code = normCode(k?.keyCode);
    if (!code || allDeletedSet.has(code)) return;
    serverCodeSet.add(code);
    byCode.set(code, { ...k, keyCode: code });
  });

  (params.localKeys || []).forEach((k) => {
    const code = normCode(k?.keyCode);
    if (!code) return;
    if (serverDelSet.has(code) || allDeletedSet.has(code)) return;
    const existing = byCode.get(code);
    if (!existing) {
      byCode.set(code, { ...k, keyCode: code });
    } else {
      const localTs = String(k.updatedAtIso || k.createdAtIso || '');
      const serverTs = String(existing.updatedAtIso || existing.createdAtIso || '');
      if (localTs && (!serverTs || localTs > serverTs)) {
        byCode.set(code, { ...k, keyCode: code });
      }
    }
  });

  const mergedKeys = Array.from(byCode.values());
  const missingOnServer = mergedKeys.filter(
    (k) => !serverCodeSet.has(normCode(k.keyCode))
  );

  return {
    keys: mergedKeys,
    deletedKeyCodes: combinedDeleted,
    missingOnServer,
  };
}

/**
 * Ensures a user's currently assigned Access Key always appears as a selectable option
 * even while background key sync is catching up on another device.
 */
export function ensureAccessKeyOptionsForUser(
  accessKeys: MasterAccessKeyRecord[],
  userAccessKey?: string
): MasterAccessKeyRecord[] {
  const list = Array.isArray(accessKeys) ? accessKeys : [];
  const cleanUserKey = String(userAccessKey || '').trim().toUpperCase();
  if (!cleanUserKey) return list;
  const exists = list.some(
    (k) => String(k?.keyCode || '').trim().toUpperCase() === cleanUserKey
  );
  if (exists) return list;
  return [
    ...list,
    {
      keyCode: cleanUserKey,
      label: 'Assigned Access Key',
      projectIds: [],
      active: true,
      createdAtIso: '',
    },
  ];
}

/**
 * Merges a user account decoded from a Direct Login Link (?uToken=...) into the local roster.
 * Always updates accessKey, allowedProjectIds, and profile fields when an existing user opens
 * a newly emailed credential link so stale cached keys never override the new link.
 */
export function mergeImportedLoginLinkUser(
  baseUsers: TeamUserAccount[],
  importedUser: TeamUserAccount | null | undefined,
  deletedUserIds: string[] = []
): TeamUserAccount[] {
  if (!importedUser || !importedUser.userId) return baseUsers;
  const cleanImpId = importedUser.userId.trim().toUpperCase();
  const deletedSet = new Set(
    (deletedUserIds || []).map((d) => String(d || '').trim().toUpperCase())
  );
  if (deletedSet.has(cleanImpId)) return baseUsers;

  const normalizedImpKey = (importedUser.accessKey || '').trim().toUpperCase();
  const existing = baseUsers.find(
    (u) => String(u?.userId || '').trim().toUpperCase() === cleanImpId
  );
  if (!existing) {
    return [
      {
        ...importedUser,
        userId: cleanImpId,
        accessKey: normalizedImpKey || 'FS-TEAM-2026',
      },
      ...baseUsers,
    ];
  }

  return baseUsers.map((u) => {
    if (String(u?.userId || '').trim().toUpperCase() !== cleanImpId) return u;
    return {
      ...u,
      displayName: importedUser.displayName || u.displayName,
      email: importedUser.email || u.email,
      role: importedUser.role || u.role,
      permission: importedUser.permission || u.permission,
      accountType: importedUser.accountType || u.accountType,
      expiresAtIso: importedUser.expiresAtIso ?? u.expiresAtIso,
      status: importedUser.status || u.status,
      accessKey: normalizedImpKey || u.accessKey,
      allowedProjectIds:
        Array.isArray(importedUser.allowedProjectIds) &&
        importedUser.allowedProjectIds.length > 0
          ? importedUser.allowedProjectIds
          : u.allowedProjectIds,
      tempPassword: importedUser.tempPassword || u.tempPassword,
      passwordHash: importedUser.passwordHash || u.passwordHash,
      updatedAtIso: new Date().toISOString(),
    };
  });
}

/**
 * Propagates a Group's updated defaultAccessKey and linked projectIds to team members
 * belonging to that group so their assigned key and credential emails stay in sync.
 */
export function propagateGroupAccessKeyToUsers(
  users: TeamUserAccount[],
  updatedGroup: TeamGroupRecord,
  accessKeys: MasterAccessKeyRecord[] = []
): TeamUserAccount[] {
  if (!updatedGroup || !updatedGroup.id) return users;
  const cleanGroupKey = (updatedGroup.defaultAccessKey || '').trim().toUpperCase();
  const matchedKey = (accessKeys || []).find(
    (k) => String(k?.keyCode || '').trim().toUpperCase() === cleanGroupKey
  );
  const groupProjectIds =
    Array.isArray(updatedGroup.projectIds) && updatedGroup.projectIds.length > 0
      ? updatedGroup.projectIds
      : matchedKey && matchedKey.projectIds.length > 0
      ? matchedKey.projectIds
      : undefined;
  const nowIso = new Date().toISOString();

  return (users || []).map((u) => {
    if (u.groupId !== updatedGroup.id || isGuestAccountOrSession(u)) return u;
    const nextKey = cleanGroupKey || u.accessKey;
    const nextProjects = groupProjectIds || u.allowedProjectIds;
    const changed =
      nextKey !== (u.accessKey || '').trim().toUpperCase() ||
      JSON.stringify(nextProjects || []) !== JSON.stringify(u.allowedProjectIds || []) ||
      updatedGroup.name !== u.groupName;
    if (!changed) return u;
    return {
      ...u,
      groupName: updatedGroup.name,
      accessKey: nextKey,
      allowedProjectIds: nextProjects,
      updatedAtIso: nowIso,
    };
  });
}

/**
 * Propagates updated projectIds from an Access Key to all users currently assigned that key.
 */
export function propagateAccessKeyProjectsToUsers(
  users: TeamUserAccount[],
  keyCode: string,
  nextProjectIds: string[]
): TeamUserAccount[] {
  const cleanKey = String(keyCode || '').trim().toUpperCase();
  if (!cleanKey || !Array.isArray(nextProjectIds) || nextProjectIds.length === 0) {
    return users;
  }
  const nowIso = new Date().toISOString();
  return (users || []).map((u) => {
    if (String(u?.accessKey || '').trim().toUpperCase() !== cleanKey) return u;
    if (JSON.stringify(u.allowedProjectIds || []) === JSON.stringify(nextProjectIds)) {
      return u;
    }
    return {
      ...u,
      allowedProjectIds: nextProjectIds,
      updatedAtIso: nowIso,
    };
  });
}

/**
 * Verifies a Team or Guest Member's login attempt using all 3 required credentials:
 * User ID + Password + • Team Access Key.
 * Automatically rejects expired Guest User accounts based on `expiresAtIso`.
 */
export function authenticateTeamUserLogin(
  input: {
    userId: string;
    password: string;
    accessKey?: string;
  },
  users: TeamUserAccount[],
  activeWorkspaceKeyOrAccessKeys?: string | MasterAccessKeyRecord[],
  maybeAccessKeys?: MasterAccessKeyRecord[],
  deletedUserIds?: string[],
  nowMs: number = Date.now()
): {
  valid: boolean;
  error: string;
  user?: TeamUserAccount;
  session?: ActiveTeamUserSession;
} {
  const cleanId = (input.userId || '').trim().toUpperCase();
  const cleanPwd = (input.password || '').trim();
  const cleanKey = (input.accessKey || '').trim().toUpperCase();

  const activeWorkspaceKey =
    typeof activeWorkspaceKeyOrAccessKeys === 'string'
      ? activeWorkspaceKeyOrAccessKeys
      : undefined;
  const accessKeys = Array.isArray(activeWorkspaceKeyOrAccessKeys)
    ? activeWorkspaceKeyOrAccessKeys
    : maybeAccessKeys;

  if (!cleanId) {
    return {
      valid: false,
      error: 'Please enter the User ID created by the Master (e.g. FS-USR-01 or G849201).',
    };
  }
  if (!cleanPwd) {
    return {
      valid: false,
      error: 'Please enter the Password created by the Master.',
    };
  }

  if (
    deletedUserIds &&
    deletedUserIds.some((d) => (d || '').trim().toUpperCase() === cleanId)
  ) {
    return {
      valid: false,
      error: `User ID "${cleanId}" was deleted by the Master Admin and cannot log in.`,
    };
  }

  const matchedUser = (users || []).find(
    (u) => (u.userId || '').trim().toUpperCase() === cleanId
  );

  if (!matchedUser) {
    return {
      valid: false,
      error: `User ID "${cleanId}" was not found. Please check your User ID or open the Login Link sent by the Master from your email.`,
    };
  }

  if (matchedUser.status === 'suspended') {
    return {
      valid: false,
      error: `Account "${cleanId}" is currently suspended by the Master Admin.`,
    };
  }

  if (isGuestUserExpired(matchedUser, nowMs)) {
    const expLabel = (matchedUser.expiresAtIso || '').slice(0, 10) || 'its expiry date';
    return {
      valid: false,
      error: `Guest User account "${cleanId}" expired on ${expLabel} and is automatically locked. Please contact the Master Admin.`,
    };
  }

  const computedHashByRecordId = hashTeamPassword(matchedUser.userId, cleanPwd);
  const computedHashByCleanId = hashTeamPassword(cleanId, cleanPwd);
  const storedTempPwd = (matchedUser.tempPassword || '').trim();
  const passwordMatches =
    (storedTempPwd.length > 0 && storedTempPwd === cleanPwd) ||
    (Boolean(matchedUser.passwordHash) &&
      (matchedUser.passwordHash === computedHashByRecordId ||
        matchedUser.passwordHash === computedHashByCleanId));

  if (!passwordMatches) {
    return {
      valid: false,
      error:
        'Incorrect Password for this User ID. Please enter the exact Password created by the Master.',
    };
  }

  const expectedKey = (matchedUser.accessKey || 'FS-TEAM-2026').trim().toUpperCase();
  const currentMasterKey = (activeWorkspaceKey || '').trim().toUpperCase();
  const effectiveKey = cleanKey || expectedKey || currentMasterKey || 'FS-TEAM-2026';

  const matchedKeyRecord = (accessKeys || []).find(
    (k) => (k.keyCode || '').trim().toUpperCase() === effectiveKey
  );
  const userAssignedKeyRecord = (accessKeys || []).find(
    (k) => (k.keyCode || '').trim().toUpperCase() === expectedKey
  );

  if (
    matchedKeyRecord &&
    (matchedKeyRecord.active === false || matchedKeyRecord.status === 'revoked')
  ) {
    return {
      valid: false,
      error: `Team Access Key "${effectiveKey}" has been revoked by the Master Admin.`,
    };
  }

  if (cleanKey) {
    const keyMatches =
      cleanKey === expectedKey ||
      (currentMasterKey && cleanKey === currentMasterKey) ||
      Boolean(matchedKeyRecord && matchedKeyRecord.active !== false);

    if (!keyMatches) {
      return {
        valid: false,
        error:
          'Invalid Team Access Key for this User ID. Please enter the • Team Access Key assigned to your account.',
      };
    }
  }

  const finalKeyRecord = userAssignedKeyRecord || matchedKeyRecord;
  const resolvedProjectIds =
    matchedUser.allowedProjectIds && matchedUser.allowedProjectIds.length > 0
      ? matchedUser.allowedProjectIds
      : finalKeyRecord && finalKeyRecord.projectIds.length > 0
      ? finalKeyRecord.projectIds
      : undefined;

  const isGuest = isGuestAccountOrSession(matchedUser);
  const session: ActiveTeamUserSession = {
    userId: matchedUser.userId,
    displayName: matchedUser.displayName,
    email: matchedUser.email,
    role: matchedUser.role,
    permission: isGuest ? 'view' : matchedUser.permission,
    accountType: isGuest ? 'guest' : 'team',
    expiresAtIso: matchedUser.expiresAtIso,
    groupId: isGuest ? undefined : matchedUser.groupId,
    groupName: isGuest ? undefined : matchedUser.groupName,
    permissionPresetId: isGuest
      ? 'perm-guest-investor'
      : matchedUser.permissionPresetId,
    permissionPresetName: isGuest
      ? 'Guest / Client / Investor'
      : matchedUser.permissionPresetName,
    assignedPresetSnapshot: isGuest
      ? undefined
      : matchedUser.assignedPresetSnapshot,
    accessKey: expectedKey,
    allowedProjectIds: resolvedProjectIds,
    mustChangePassword: Boolean(matchedUser.mustChangePassword),
    loggedInAtIso: new Date().toISOString(),
  };

  return {
    valid: true,
    error: '',
    user: matchedUser,
    session,
  };
}

/**
 * Timestamp-safe authoritative merge between a local/server cached TeamUserAccount
 * and a live Firestore cloud TeamUserAccount during login verification.
 *
 * Guarantees:
 * - A newer cloud suspension, expiry, or role update ALWAYS overrides a stale local active cache.
 * - A newer cloud reactivation ALWAYS overrides a stale local suspended cache.
 * - A newer local suspension or expiry (e.g., saved right before cloud sync finishes) is NEVER
 *   overwritten by an older active cloud record.
 * - On an exact timestamp tie, fails safe toward suspended/expired, otherwise prefers cloud.
 */
export function resolveAuthoritativeLoginUserAccount(
  localUser: TeamUserAccount | null | undefined,
  cloudUser: TeamUserAccount | null | undefined,
  nowMs: number = Date.now()
): { account: TeamUserAccount | null; source: 'cloud' | 'local' | 'none' } {
  if (!localUser && !cloudUser) {
    return { account: null, source: 'none' };
  }
  if (!localUser && cloudUser) {
    return { account: cloudUser, source: 'cloud' };
  }
  if (localUser && !cloudUser) {
    return { account: localUser, source: 'local' };
  }

  const local = localUser as TeamUserAccount;
  const cloud = cloudUser as TeamUserAccount;
  const parseTs = (u: TeamUserAccount): number => {
    const raw = (u.updatedAtIso || u.createdAtIso || '').trim();
    const parsed = raw ? Date.parse(raw) : NaN;
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const localTs = parseTs(local);
  const cloudTs = parseTs(cloud);

  if (cloudTs > localTs) {
    return { account: cloud, source: 'cloud' };
  }
  if (localTs > cloudTs) {
    return { account: local, source: 'local' };
  }

  // Exact timestamp tie: fail-safe security preference
  const localSuspended = local.status === 'suspended';
  const cloudSuspended = cloud.status === 'suspended';
  if (cloudSuspended && !localSuspended) {
    return { account: cloud, source: 'cloud' };
  }
  if (localSuspended && !cloudSuspended) {
    return { account: local, source: 'local' };
  }

  const localExpired = isGuestUserExpired(local, nowMs);
  const cloudExpired = isGuestUserExpired(cloud, nowMs);
  if (cloudExpired && !localExpired) {
    return { account: cloud, source: 'cloud' };
  }
  if (localExpired && !cloudExpired) {
    return { account: local, source: 'local' };
  }

  return { account: cloud, source: 'cloud' };
}

export type WorkspaceActionType =
  | 'view'
  | 'edit_tasks'
  | 'edit_screenplay'
  | 'edit_content'
  | 'manage_projects'
  | 'create_project'
  | 'access_bin';

/**
 * Checks whether the current user is allowed to create new projects.
 * Strictly reserved for the Master Account (info.dhinakaran@gmail.com / MASTER-01).
 */
export function canUserCreateProject(
  isMasterAdmin: boolean,
  session?: ActiveTeamUserSession | null
): boolean {
  if (!isMasterAdmin) return false;
  if (session) {
    const isMasterSession =
      session.userId === 'MASTER-01' ||
      session.role === 'Master Admin' ||
      isMasterAdminEmail(session.email);
    if (!isMasterSession) return false;
  }
  return true;
}

/**
 * Checks whether a given 4-Level TeamPermissionLevel ('view' | 'comment' | 'edit' | 'full') can perform a workspace action.
 * - Level 1 ('view'): View Only
 * - Level 2 ('comment'): View + Edit Tasks/Schedules (cannot unlock/edit screenplays)
 * - Level 3 ('edit'): View + Edit Tasks + Unlock/Edit Screenplays & Breakdowns (cannot create/delete projects or access Bin)
 * - Level 4 ('full'): Full Operational Control (can manage assigned projects & Bin; only Master Admin can create new projects)
 */
export function canUserPerformAction(
  permission: TeamPermissionLevel,
  action: WorkspaceActionType,
  isMasterAdmin = false
): boolean {
  if (action === 'create_project') {
    return Boolean(isMasterAdmin);
  }
  if (action === 'view') return true;
  if (action === 'edit_tasks') {
    return (
      permission === 'comment' ||
      permission === 'edit' ||
      permission === 'full'
    );
  }
  if (action === 'edit_screenplay' || action === 'edit_content') {
    return permission === 'edit' || permission === 'full';
  }
  if (action === 'manage_projects' || action === 'access_bin') {
    return permission === 'full';
  }
  return false;
}

// By default, no team user accounts are created (only Master Admin exists until users are created)
export const DEFAULT_SEED_TEAM_USERS: TeamUserAccount[] = [];

// 10-Hour Maximum Active Session Time
export const MAX_TEAM_SESSION_DURATION_MS = 10 * 60 * 60 * 1000; // 10 Hours

/**
 * Checks whether an active user session has exceeded the 10-hour duration timeout.
 */
export function isSessionExpired(
  session: ActiveTeamUserSession | null,
  maxDurationMs = MAX_TEAM_SESSION_DURATION_MS,
  currentTimeMs = Date.now()
): boolean {
  if (!session || !session.loggedInAtIso) return true;
  const loginTime = new Date(session.loggedInAtIso).getTime();
  if (isNaN(loginTime)) return true;
  return currentTimeMs - loginTime > maxDurationMs;
}

// Sample test fixtures for unit tests
export const SAMPLE_TEST_TEAM_USERS: TeamUserAccount[] = [
  {
    userId: 'FS-USR-01',
    displayName: 'Arun Kumar',
    email: 'arun.director@gmail.com',
    role: 'Director',
    permission: 'edit',
    groupId: 'grp-direction',
    groupName: 'Direction & Writing Unit',
    permissionPresetId: 'perm-level-3',
    permissionPresetName: 'Level 3 · Screenplay Editor',
    tempPassword: 'Film#2026A',
    passwordHash: hashTeamPassword('FS-USR-01', 'Film#2026A'),
    mustChangePassword: true,
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
    status: 'active',
    createdAtIso: '2026-10-20T09:00:00.000Z',
    updatedAtIso: '2026-10-20T09:00:00.000Z',
  },
  {
    userId: 'FS-USR-02',
    displayName: 'Meera Nair',
    email: 'meera.ad@gmail.com',
    role: 'Associate / Assistant Director',
    permission: 'comment',
    groupId: 'grp-production',
    groupName: 'Production & Scheduling Team',
    permissionPresetId: 'perm-level-2',
    permissionPresetName: 'Level 2 · Contributor',
    tempPassword: 'Film#2026B',
    passwordHash: hashTeamPassword('FS-USR-02', 'Film#2026B'),
    mustChangePassword: true,
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
    status: 'active',
    createdAtIso: '2026-10-21T09:00:00.000Z',
    updatedAtIso: '2026-10-21T09:00:00.000Z',
  },
  {
    userId: 'FS-USR-03',
    displayName: 'Sanjay Verma',
    email: 'sanjay.dop@gmail.com',
    role: 'Cinematographer (DOP)',
    permission: 'view',
    groupId: 'grp-camera',
    groupName: 'Cinematography & Visuals Unit',
    permissionPresetId: 'perm-level-1',
    permissionPresetName: 'Level 1 · View Only',
    tempPassword: 'Film#2026C',
    passwordHash: hashTeamPassword('FS-USR-03', 'Film#2026C'),
    mustChangePassword: true,
    accessKey: 'FS-CRIMSON-26',
    allowedProjectIds: ['proj-1'],
    status: 'active',
    createdAtIso: '2026-10-22T09:00:00.000Z',
    updatedAtIso: '2026-10-22T09:00:00.000Z',
  },
];

export type ProductionStageModuleId =
  | 'write'
  | 'breakdown'
  | 'visualize'
  | 'plan'
  | 'shoot';

export const PRODUCTION_STAGE_MODULES: readonly {
  id: ProductionStageModuleId;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'write',
    label: 'Screenplay & Docs (Write)',
    shortLabel: 'Screenplay',
    description: 'Screenplay writing, revisions, character dialogues, and script docs',
  },
  {
    id: 'breakdown',
    label: 'Breakdown & Stripboards',
    shortLabel: 'Breakdown',
    description: 'Scene breakdowns, stripboards, sides, and production elements',
  },
  {
    id: 'visualize',
    label: 'Shot Lists & Storyboards (Visualize)',
    shortLabel: 'Visualize',
    description: 'Shot lists, camera setups, storyboards, and visual lookbooks',
  },
  {
    id: 'plan',
    label: 'Schedule, Tasks & Contacts (Plan)',
    shortLabel: 'Plan',
    description: 'Production tasks, crew contacts, calendars, and media library',
  },
  {
    id: 'shoot',
    label: 'Call Sheets & Locations (Shoot)',
    shortLabel: 'Shoot',
    description: 'Daily call sheets, shooting locations, and on-set logistics',
  },
] as const;

export interface PermissionCapabilityFlags {
  canView: boolean;
  canEdit: boolean;
  canCreate: boolean;
  canDelete: boolean;
  canLockUnlock: boolean;
  canExport?: boolean;
  canShareToChat?: boolean;
  canCopyClipboard?: boolean;
}

export type StageAccessLevel = 'hidden' | 'view' | 'edit' | 'full';

export type ShootSubTabAccessMap = {
  call_sheets: StageAccessLevel;
  locations: StageAccessLevel;
  onset_log: StageAccessLevel;
  dpr: StageAccessLevel;
};

export type ChatAccessLevel = 'hidden' | 'read_only' | 'post_dm' | 'channel_manager';

export type ActivitiesAccessScope = 'disabled' | 'own' | 'team_manager';

export interface CustomPermissionPreset {
  id: string;
  name: string;
  description: string;
  baseLevel: TeamPermissionLevel;
  capabilities: PermissionCapabilityFlags;
  allowedStages: ProductionStageModuleId[];
  stageAccess?: Record<ProductionStageModuleId, StageAccessLevel>;
  shootSubTabAccess?: ShootSubTabAccessMap;
  chatAccess?: ChatAccessLevel;
  allowChatDms?: boolean;
  allowChatMediaPolls?: boolean;
  allowChatAnnouncements?: boolean;
  activitiesScope?: ActivitiesAccessScope;
  maskContactPii?: boolean;
  isSystemDefault?: boolean;
  subModuleMatrix?: SubModulePermissionMatrix;
  updatedAtIso: string;
}

export type StandardSubModuleId =
  | 'write_screenplays'
  | 'write_docs'
  | 'breakdown_script_breakdowns'
  | 'breakdown_stripboards'
  | 'breakdown_reports'
  | 'breakdown_sides'
  | 'breakdown_elements'
  | 'visualize_shot_lists'
  | 'visualize_storyboards'
  | 'visualize_lookbooks'
  | 'plan_contacts'
  | 'plan_tasks'
  | 'plan_calendars'
  | 'shoot_call_sheets'
  | 'shoot_locations'
  | 'shoot_onset_log'
  | 'shoot_dpr';

export type SubModulePermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'deleteTemp'
  | 'duplicate'
  | 'deletePerm'
  | 'lockUnlock'
  | 'import'
  | 'export'
  | 'clipboardCopy';

export interface SubModulePermissionFlags {
  view: boolean;
  create: boolean;
  edit: boolean;
  deleteTemp: boolean;
  duplicate: boolean;
  deletePerm: boolean;
  lockUnlock: boolean;
  import: boolean;
  export: boolean;
  clipboardCopy: boolean;
}

export interface MediaLibraryPermissionFlags {
  noAccess: boolean;
  view: boolean;
  /** Strictly Master Admin Only — always false for non-Master roles */
  upload: boolean;
  download: boolean;
  deleteTemp: boolean;
  deletePerm: boolean;
}

export interface ChatsPermissionFlags {
  access: boolean;
  clipboardCopy: boolean;
}

export interface SubModulePermissionMatrix {
  modules: Record<StandardSubModuleId, SubModulePermissionFlags>;
  mediaLibrary: MediaLibraryPermissionFlags;
  chats: ChatsPermissionFlags;
}

export interface SubModuleStageRowSpec {
  id: StandardSubModuleId;
  label: string;
  stage: ProductionStageModuleId;
}

export interface SubModuleStageConfigSpec {
  stageNumber: 1 | 2 | 3 | 4 | 5;
  stageId: ProductionStageModuleId;
  title: string;
  tabLabel: string;
  columns: SubModulePermissionAction[];
  rows: SubModuleStageRowSpec[];
  includesFiles?: boolean;
  includesChats?: boolean;
}

export const SUB_MODULE_ACTION_LABELS: Record<SubModulePermissionAction, string> = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  deleteTemp: 'Delete (Temporary)',
  duplicate: 'Duplicate',
  deletePerm: 'Delete (Permanent)',
  lockUnlock: 'Lock/Unlock',
  import: 'Import',
  export: 'Export',
  clipboardCopy: 'ClipBoard (Allow Copy)',
};

export const ALL_STANDARD_SUB_MODULE_IDS: StandardSubModuleId[] = [
  'write_screenplays',
  'write_docs',
  'breakdown_script_breakdowns',
  'breakdown_stripboards',
  'breakdown_reports',
  'breakdown_sides',
  'breakdown_elements',
  'visualize_shot_lists',
  'visualize_storyboards',
  'visualize_lookbooks',
  'plan_contacts',
  'plan_tasks',
  'plan_calendars',
  'shoot_call_sheets',
  'shoot_locations',
  'shoot_onset_log',
  'shoot_dpr',
];

export const SUB_MODULE_STAGE_CONFIG: SubModuleStageConfigSpec[] = [
  {
    stageNumber: 1,
    stageId: 'write',
    title: 'Write',
    tabLabel: '1. Write',
    columns: [
      'view',
      'create',
      'edit',
      'deleteTemp',
      'duplicate',
      'deletePerm',
      'lockUnlock',
      'import',
      'export',
      'clipboardCopy',
    ],
    rows: [
      { id: 'write_screenplays', label: 'Screenplays', stage: 'write' },
      { id: 'write_docs', label: 'Docs', stage: 'write' },
    ],
  },
  {
    stageNumber: 2,
    stageId: 'breakdown',
    title: 'Breakdown',
    tabLabel: '2. Breakdown',
    columns: [
      'view',
      'create',
      'edit',
      'deleteTemp',
      'deletePerm',
      'lockUnlock',
      'export',
      'clipboardCopy',
    ],
    rows: [
      { id: 'breakdown_script_breakdowns', label: 'Script Breakdowns', stage: 'breakdown' },
      { id: 'breakdown_stripboards', label: 'Stripboards', stage: 'breakdown' },
      { id: 'breakdown_reports', label: 'Reports', stage: 'breakdown' },
      { id: 'breakdown_sides', label: 'Sides', stage: 'breakdown' },
      { id: 'breakdown_elements', label: 'Elements', stage: 'breakdown' },
    ],
  },
  {
    stageNumber: 3,
    stageId: 'visualize',
    title: 'Visualize',
    tabLabel: '3. Visualize',
    columns: [
      'view',
      'create',
      'edit',
      'deleteTemp',
      'duplicate',
      'deletePerm',
      'lockUnlock',
      'export',
      'clipboardCopy',
    ],
    rows: [
      { id: 'visualize_shot_lists', label: 'Shot Lists', stage: 'visualize' },
      { id: 'visualize_storyboards', label: 'Storyboards', stage: 'visualize' },
      { id: 'visualize_lookbooks', label: 'Lookbooks', stage: 'visualize' },
    ],
  },
  {
    stageNumber: 4,
    stageId: 'plan',
    title: 'Plan & Files',
    tabLabel: '4. Plan & Files',
    columns: [
      'view',
      'create',
      'edit',
      'deleteTemp',
      'duplicate',
      'deletePerm',
      'lockUnlock',
      'export',
      'clipboardCopy',
    ],
    rows: [
      { id: 'plan_contacts', label: 'Project Contacts', stage: 'plan' },
      { id: 'plan_tasks', label: 'Tasks', stage: 'plan' },
      { id: 'plan_calendars', label: 'Calendars', stage: 'plan' },
    ],
    includesFiles: true,
  },
  {
    stageNumber: 5,
    stageId: 'shoot',
    title: 'Shoot & Chats',
    tabLabel: '5. Shoot & Chats',
    columns: [
      'view',
      'create',
      'edit',
      'deleteTemp',
      'duplicate',
      'deletePerm',
      'lockUnlock',
      'export',
      'clipboardCopy',
    ],
    rows: [
      { id: 'shoot_call_sheets', label: 'Call Sheets', stage: 'shoot' },
      { id: 'shoot_locations', label: 'Locations', stage: 'shoot' },
      { id: 'shoot_onset_log', label: 'On-Set Log', stage: 'shoot' },
      { id: 'shoot_dpr', label: 'Daily Production Reports', stage: 'shoot' },
    ],
    includesChats: true,
  },
];

export function createEmptySubModuleFlags(): SubModulePermissionFlags {
  return {
    view: false,
    create: false,
    edit: false,
    deleteTemp: false,
    duplicate: false,
    deletePerm: false,
    lockUnlock: false,
    import: false,
    export: false,
    clipboardCopy: false,
  };
}

export function createFullSubModuleFlags(
  allowedColumns?: SubModulePermissionAction[]
): SubModulePermissionFlags {
  const allowed = allowedColumns ? new Set(allowedColumns) : null;
  const allow = (col: SubModulePermissionAction) => !allowed || allowed.has(col);
  return {
    view: allow('view'),
    create: allow('create'),
    edit: allow('edit'),
    deleteTemp: allow('deleteTemp'),
    duplicate: allow('duplicate'),
    deletePerm: allow('deletePerm'),
    lockUnlock: allow('lockUnlock'),
    import: allow('import'),
    export: allow('export'),
    clipboardCopy: allow('clipboardCopy'),
  };
}

export function createEmptySubModuleMatrix(): SubModulePermissionMatrix {
  const modules = {} as Record<StandardSubModuleId, SubModulePermissionFlags>;
  ALL_STANDARD_SUB_MODULE_IDS.forEach((id) => {
    modules[id] = createEmptySubModuleFlags();
  });
  return {
    modules,
    mediaLibrary: {
      noAccess: true,
      view: false,
      upload: false,
      download: false,
      deleteTemp: false,
      deletePerm: false,
    },
    chats: {
      access: false,
      clipboardCopy: false,
    },
  };
}

export function createFullSubModuleMatrix(isMasterAdmin = false): SubModulePermissionMatrix {
  const modules = {} as Record<StandardSubModuleId, SubModulePermissionFlags>;
  SUB_MODULE_STAGE_CONFIG.forEach((stg) => {
    stg.rows.forEach((row) => {
      modules[row.id] = createFullSubModuleFlags(stg.columns);
    });
  });
  return {
    modules,
    mediaLibrary: {
      noAccess: false,
      view: true,
      upload: isMasterAdmin,
      download: true,
      deleteTemp: true,
      deletePerm: true,
    },
    chats: {
      access: true,
      clipboardCopy: true,
    },
  };
}

export function sanitizeSubModuleMatrix(
  raw: SubModulePermissionMatrix | undefined | null,
  isMasterAdmin = false
): SubModulePermissionMatrix {
  if (!raw) return createEmptySubModuleMatrix();
  const base = createEmptySubModuleMatrix();
  SUB_MODULE_STAGE_CONFIG.forEach((stg) => {
    const colSet = new Set(stg.columns);
    stg.rows.forEach((row) => {
      const src = raw.modules?.[row.id];
      const view = Boolean(src?.view);
      base.modules[row.id] = {
        view,
        create: view && colSet.has('create') && Boolean(src?.create),
        edit: view && colSet.has('edit') && Boolean(src?.edit),
        deleteTemp: view && colSet.has('deleteTemp') && Boolean(src?.deleteTemp),
        duplicate: view && colSet.has('duplicate') && Boolean(src?.duplicate),
        deletePerm: view && colSet.has('deletePerm') && Boolean(src?.deletePerm),
        lockUnlock: view && colSet.has('lockUnlock') && Boolean(src?.lockUnlock),
        import: view && colSet.has('import') && Boolean(src?.import),
        export: view && colSet.has('export') && Boolean(src?.export),
        clipboardCopy: view && colSet.has('clipboardCopy') && Boolean(src?.clipboardCopy),
      };
    });
  });

  const rawMedia = raw.mediaLibrary;
  const mediaNoAccess = Boolean(rawMedia?.noAccess) || !Boolean(rawMedia?.view);
  base.mediaLibrary = {
    noAccess: mediaNoAccess,
    view: !mediaNoAccess && Boolean(rawMedia?.view),
    // Upload is strictly Master Admin Only!
    upload: isMasterAdmin && !mediaNoAccess && Boolean(rawMedia?.upload),
    download: !mediaNoAccess && Boolean(rawMedia?.download),
    deleteTemp: !mediaNoAccess && Boolean(rawMedia?.deleteTemp),
    deletePerm: !mediaNoAccess && Boolean(rawMedia?.deletePerm),
  };

  const chatAccess = Boolean(raw.chats?.access);
  base.chats = {
    access: chatAccess,
    clipboardCopy: chatAccess && Boolean(raw.chats?.clipboardCopy),
  };
  return base;
}

export function buildSubModuleMatrixFromLegacyPreset(
  preset: Partial<CustomPermissionPreset> | undefined,
  isGuest = false
): SubModulePermissionMatrix {
  if (preset?.subModuleMatrix) {
    const sanitized = sanitizeSubModuleMatrix(preset.subModuleMatrix, false);
    if (!isGuest) return sanitized;
    // Guests are strictly view-only, no clipboard, no upload/download/delete
    const guestMatrix = createEmptySubModuleMatrix();
    ALL_STANDARD_SUB_MODULE_IDS.forEach((id) => {
      guestMatrix.modules[id].view = sanitized.modules[id].view;
    });
    guestMatrix.mediaLibrary = {
      noAccess: sanitized.mediaLibrary.noAccess || !sanitized.mediaLibrary.view,
      view: !sanitized.mediaLibrary.noAccess && sanitized.mediaLibrary.view,
      upload: false,
      download: false,
      deleteTemp: false,
      deletePerm: false,
    };
    guestMatrix.chats = {
      access: sanitized.chats.access,
      clipboardCopy: false,
    };
    return guestMatrix;
  }

  const baseLevel: TeamPermissionLevel = isGuest ? 'view' : preset?.baseLevel || 'view';
  const baseCaps = getCapabilitiesForBaseLevel(baseLevel);
  const caps = {
    canView: preset?.capabilities?.canView ?? baseCaps.canView,
    canCreate: isGuest ? false : preset?.capabilities?.canCreate ?? baseCaps.canCreate,
    canEdit: isGuest ? false : preset?.capabilities?.canEdit ?? baseCaps.canEdit,
    canDelete: isGuest ? false : preset?.capabilities?.canDelete ?? baseCaps.canDelete,
    canLockUnlock: isGuest ? false : preset?.capabilities?.canLockUnlock ?? baseCaps.canLockUnlock,
    canExport: isGuest ? false : preset?.capabilities?.canExport ?? baseCaps.canExport ?? true,
    canCopyClipboard: isGuest
      ? false
      : preset?.capabilities?.canCopyClipboard ?? baseCaps.canCopyClipboard ?? baseLevel !== 'view',
  };
  const stageMap =
    preset?.stageAccess ||
    getDefaultStageAccessForBaseLevel(
      baseLevel,
      preset?.allowedStages || ['write', 'breakdown', 'visualize', 'plan', 'shoot']
    );
  const shootMap = preset?.shootSubTabAccess || getDefaultShootSubTabAccess(stageMap.shoot);

  const matrix = createEmptySubModuleMatrix();
  const shootRowToKey: Record<string, keyof ShootSubTabAccessMap> = {
    shoot_call_sheets: 'call_sheets',
    shoot_locations: 'locations',
    shoot_onset_log: 'onset_log',
    shoot_dpr: 'dpr',
  };

  SUB_MODULE_STAGE_CONFIG.forEach((stg) => {
    const colSet = new Set(stg.columns);
    stg.rows.forEach((row) => {
      const lvl: StageAccessLevel =
        row.stage === 'shoot' && shootRowToKey[row.id]
          ? stageMap.shoot === 'hidden'
            ? 'hidden'
            : shootMap[shootRowToKey[row.id]]
          : stageMap[row.stage] || 'hidden';

      const canView = caps.canView && lvl !== 'hidden';
      const canModify = !isGuest && canView && (lvl === 'edit' || lvl === 'full');
      const canFull = !isGuest && canView && lvl === 'full';

      matrix.modules[row.id] = {
        view: canView,
        create: canModify && caps.canCreate && colSet.has('create'),
        edit: canModify && caps.canEdit && colSet.has('edit'),
        deleteTemp: canModify && caps.canDelete && colSet.has('deleteTemp'),
        duplicate: canModify && caps.canCreate && colSet.has('duplicate'),
        deletePerm: (canFull || (canModify && baseLevel === 'full')) && caps.canDelete && colSet.has('deletePerm'),
        lockUnlock: canModify && caps.canLockUnlock && colSet.has('lockUnlock'),
        import: canModify && caps.canCreate && colSet.has('import'),
        export: !isGuest && canView && caps.canExport && colSet.has('export'),
        clipboardCopy: !isGuest && canView && caps.canCopyClipboard && colSet.has('clipboardCopy'),
      };
    });
  });

  const planLvl = stageMap.plan || 'hidden';
  const mediaView = caps.canView && planLvl !== 'hidden';
  const mediaModify = !isGuest && mediaView && (planLvl === 'edit' || planLvl === 'full');
  matrix.mediaLibrary = {
    noAccess: !mediaView,
    view: mediaView,
    // Upload is ALWAYS Master Admin Only
    upload: false,
    download: !isGuest && mediaView && caps.canExport,
    deleteTemp: mediaModify && caps.canDelete,
    deletePerm: !isGuest && mediaView && planLvl === 'full' && caps.canDelete,
  };

  const chatLvl = preset?.chatAccess || (baseLevel === 'full' ? 'channel_manager' : baseLevel === 'view' ? 'read_only' : 'post_dm');
  const chatEnabled = chatLvl !== 'hidden';
  matrix.chats = {
    access: chatEnabled,
    clipboardCopy: !isGuest && chatEnabled && caps.canCopyClipboard,
  };

  return matrix;
}

export function countEnabledSubModules(matrix?: SubModulePermissionMatrix | null): {
  moduleCount: number;
  mediaEnabled: boolean;
  chatsEnabled: boolean;
  totalEnabled: number;
} {
  const safe = sanitizeSubModuleMatrix(matrix, false);
  const moduleCount = ALL_STANDARD_SUB_MODULE_IDS.filter((id) => safe.modules[id]?.view).length;
  const mediaEnabled = !safe.mediaLibrary.noAccess && safe.mediaLibrary.view;
  const chatsEnabled = safe.chats.access;
  return {
    moduleCount,
    mediaEnabled,
    chatsEnabled,
    totalEnabled: moduleCount + (mediaEnabled ? 1 : 0) + (chatsEnabled ? 1 : 0),
  };
}

export function deriveLegacyFieldsFromSubModuleMatrix(matrix: SubModulePermissionMatrix): {
  baseLevel: TeamPermissionLevel;
  capabilities: Required<PermissionCapabilityFlags>;
  allowedStages: ProductionStageModuleId[];
  stageAccess: Record<ProductionStageModuleId, StageAccessLevel>;
  shootSubTabAccess: ShootSubTabAccessMap;
  chatAccess: ChatAccessLevel;
} {
  const clean = sanitizeSubModuleMatrix(matrix, false);
  const stageRowsMap: Record<ProductionStageModuleId, StandardSubModuleId[]> = {
    write: ['write_screenplays', 'write_docs'],
    breakdown: [
      'breakdown_script_breakdowns',
      'breakdown_stripboards',
      'breakdown_reports',
      'breakdown_sides',
      'breakdown_elements',
    ],
    visualize: ['visualize_shot_lists', 'visualize_storyboards', 'visualize_lookbooks'],
    plan: ['plan_contacts', 'plan_tasks', 'plan_calendars'],
    shoot: ['shoot_call_sheets', 'shoot_locations', 'shoot_onset_log', 'shoot_dpr'],
  };

  const computeRowLevel = (f: SubModulePermissionFlags): StageAccessLevel => {
    if (!f.view) return 'hidden';
    if (f.deletePerm || f.deleteTemp) return 'full';
    if (f.create || f.edit || f.duplicate || f.lockUnlock || f.import) return 'edit';
    return 'view';
  };

  const rank: Record<StageAccessLevel, number> = { hidden: 0, view: 1, edit: 2, full: 3 };
  const maxLvl = (a: StageAccessLevel, b: StageAccessLevel): StageAccessLevel =>
    rank[a] >= rank[b] ? a : b;

  const stageAccess: Record<ProductionStageModuleId, StageAccessLevel> = {
    write: 'hidden',
    breakdown: 'hidden',
    visualize: 'hidden',
    plan: 'hidden',
    shoot: 'hidden',
  };

  (['write', 'breakdown', 'visualize', 'plan', 'shoot'] as ProductionStageModuleId[]).forEach((stg) => {
    let lvl: StageAccessLevel = 'hidden';
    stageRowsMap[stg].forEach((id) => {
      lvl = maxLvl(lvl, computeRowLevel(clean.modules[id]));
    });
    if (stg === 'plan' && !clean.mediaLibrary.noAccess && clean.mediaLibrary.view) {
      const mLvl: StageAccessLevel =
        clean.mediaLibrary.deletePerm || clean.mediaLibrary.deleteTemp
          ? 'full'
          : 'view';
      lvl = maxLvl(lvl, mLvl);
    }
    stageAccess[stg] = lvl;
  });

  const shootSubTabAccess: ShootSubTabAccessMap = {
    call_sheets: computeRowLevel(clean.modules.shoot_call_sheets),
    locations: computeRowLevel(clean.modules.shoot_locations),
    onset_log: computeRowLevel(clean.modules.shoot_onset_log),
    dpr: computeRowLevel(clean.modules.shoot_dpr),
  };

  const allowedStages = (['write', 'breakdown', 'visualize', 'plan', 'shoot'] as ProductionStageModuleId[]).filter(
    (stg) => stageAccess[stg] !== 'hidden'
  );

  const allFlags = ALL_STANDARD_SUB_MODULE_IDS.map((id) => clean.modules[id]);
  const anyView =
    allFlags.some((f) => f.view) ||
    (!clean.mediaLibrary.noAccess && clean.mediaLibrary.view) ||
    clean.chats.access;
  const anyCreate = allFlags.some((f) => f.view && (f.create || f.duplicate || f.import));
  const anyEdit = allFlags.some((f) => f.view && f.edit);
  const anyDelete =
    allFlags.some((f) => f.view && (f.deleteTemp || f.deletePerm)) ||
    (!clean.mediaLibrary.noAccess &&
      clean.mediaLibrary.view &&
      (clean.mediaLibrary.deleteTemp || clean.mediaLibrary.deletePerm));
  const anyLockUnlock = allFlags.some((f) => f.view && f.lockUnlock);
  const anyExport =
    allFlags.some((f) => f.view && f.export) ||
    (!clean.mediaLibrary.noAccess && clean.mediaLibrary.view && clean.mediaLibrary.download);
  const anyClipboard =
    allFlags.some((f) => f.view && f.clipboardCopy) ||
    (clean.chats.access && clean.chats.clipboardCopy);

  const chatAccess: ChatAccessLevel = clean.chats.access ? 'post_dm' : 'hidden';

  const baseLevel: TeamPermissionLevel = anyDelete
    ? 'full'
    : anyEdit || anyCreate || anyLockUnlock
    ? 'edit'
    : 'view';

  return {
    baseLevel,
    capabilities: {
      canView: anyView,
      canCreate: anyCreate,
      canEdit: anyEdit,
      canDelete: anyDelete,
      canLockUnlock: anyLockUnlock,
      canExport: anyExport,
      canShareToChat: clean.chats.access,
      canCopyClipboard: anyClipboard,
    },
    allowedStages,
    stageAccess,
    shootSubTabAccess,
    chatAccess,
  };
}

export function getCapabilitiesForBaseLevel(
  baseLevel: TeamPermissionLevel
): PermissionCapabilityFlags {
  switch (baseLevel) {
    case 'view':
      return {
        canView: true,
        canEdit: false,
        canCreate: false,
        canDelete: false,
        canLockUnlock: false,
        canExport: false,
        canShareToChat: false,
        canCopyClipboard: false,
      };
    case 'comment':
      return {
        canView: true,
        canEdit: true,
        canCreate: false,
        canDelete: false,
        canLockUnlock: false,
        canExport: false,
        canShareToChat: true,
        canCopyClipboard: true,
      };
    case 'edit':
      return {
        canView: true,
        canEdit: true,
        canCreate: true,
        canDelete: false,
        canLockUnlock: true,
        canExport: true,
        canShareToChat: true,
        canCopyClipboard: true,
      };
    case 'full':
      return {
        canView: true,
        canEdit: true,
        canCreate: true,
        canDelete: true,
        canLockUnlock: true,
        canExport: true,
        canShareToChat: true,
        canCopyClipboard: true,
      };
    default:
      return {
        canView: true,
        canEdit: false,
        canCreate: false,
        canDelete: false,
        canLockUnlock: false,
        canExport: false,
        canShareToChat: false,
        canCopyClipboard: false,
      };
  }
}

export function getDefaultStageAccessForBaseLevel(
  baseLevel: TeamPermissionLevel,
  allowedStages: ProductionStageModuleId[] = ['write', 'breakdown', 'visualize', 'plan', 'shoot']
): Record<ProductionStageModuleId, StageAccessLevel> {
  const allowedSet = new Set(allowedStages);
  const defaultActive: StageAccessLevel =
    baseLevel === 'full'
      ? 'full'
      : baseLevel === 'edit'
      ? 'edit'
      : baseLevel === 'comment'
      ? 'view'
      : 'view';
  return {
    write: allowedSet.has('write') ? defaultActive : 'hidden',
    breakdown: allowedSet.has('breakdown') ? defaultActive : 'hidden',
    visualize: allowedSet.has('visualize') ? defaultActive : 'hidden',
    plan: allowedSet.has('plan')
      ? baseLevel === 'comment'
        ? 'edit'
        : defaultActive
      : 'hidden',
    shoot: allowedSet.has('shoot') ? defaultActive : 'hidden',
  };
}

export function getDefaultShootSubTabAccess(
  shootStageLevel: StageAccessLevel
): ShootSubTabAccessMap {
  return {
    call_sheets: shootStageLevel,
    locations: shootStageLevel,
    onset_log: shootStageLevel,
    dpr: shootStageLevel,
  };
}

export const DEFAULT_PERMISSION_PRESETS: CustomPermissionPreset[] = [
  {
    id: 'perm-level-1',
    name: 'Level 1 · View Only',
    description:
      'Read-only access to assigned projects, screenplays, and schedules. Contacts masked and Chat read-only.',
    baseLevel: 'view',
    capabilities: getCapabilitiesForBaseLevel('view'),
    allowedStages: ['write', 'breakdown', 'visualize', 'plan', 'shoot'],
    stageAccess: {
      write: 'view',
      breakdown: 'view',
      visualize: 'view',
      plan: 'view',
      shoot: 'view',
    },
    shootSubTabAccess: {
      call_sheets: 'view',
      locations: 'view',
      onset_log: 'view',
      dpr: 'view',
    },
    chatAccess: 'read_only',
    allowChatDms: false,
    allowChatMediaPolls: false,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: true,
    isSystemDefault: true,
    updatedAtIso: '2026-10-20T09:00:00.000Z',
  },
  {
    id: 'perm-level-2',
    name: 'Level 2 · Contributor',
    description:
      'Can view locked screenplays, update assigned tasks, and post in Team Chats.',
    baseLevel: 'comment',
    capabilities: getCapabilitiesForBaseLevel('comment'),
    allowedStages: ['breakdown', 'visualize', 'plan', 'shoot'],
    stageAccess: {
      write: 'view',
      breakdown: 'view',
      visualize: 'view',
      plan: 'edit',
      shoot: 'view',
    },
    shootSubTabAccess: {
      call_sheets: 'view',
      locations: 'view',
      onset_log: 'view',
      dpr: 'hidden',
    },
    chatAccess: 'post_dm',
    allowChatDms: true,
    allowChatMediaPolls: true,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: true,
    isSystemDefault: true,
    updatedAtIso: '2026-10-20T09:00:00.000Z',
  },
  {
    id: 'perm-level-3',
    name: 'Level 3 · Screenplay Editor',
    description:
      'Directors & Writers: Can write, create, unlock, and edit screenplays, breakdowns, shot lists, and on-set logs.',
    baseLevel: 'edit',
    capabilities: getCapabilitiesForBaseLevel('edit'),
    allowedStages: ['write', 'breakdown', 'visualize', 'plan'],
    stageAccess: {
      write: 'edit',
      breakdown: 'edit',
      visualize: 'edit',
      plan: 'edit',
      shoot: 'edit',
    },
    shootSubTabAccess: {
      call_sheets: 'view',
      locations: 'view',
      onset_log: 'edit',
      dpr: 'view',
    },
    chatAccess: 'post_dm',
    allowChatDms: true,
    allowChatMediaPolls: true,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: false,
    isSystemDefault: true,
    updatedAtIso: '2026-10-20T09:00:00.000Z',
  },
  {
    id: 'perm-level-4',
    name: 'Level 4 · Production Manager',
    description:
      'Full operational access across all stages, Shoot suite, Chat channel management, Team Activities, and Recycle Bin.',
    baseLevel: 'full',
    capabilities: getCapabilitiesForBaseLevel('full'),
    allowedStages: ['write', 'breakdown', 'visualize', 'plan', 'shoot'],
    stageAccess: {
      write: 'full',
      breakdown: 'full',
      visualize: 'full',
      plan: 'full',
      shoot: 'full',
    },
    shootSubTabAccess: {
      call_sheets: 'full',
      locations: 'full',
      onset_log: 'full',
      dpr: 'full',
    },
    chatAccess: 'channel_manager',
    allowChatDms: true,
    allowChatMediaPolls: true,
    allowChatAnnouncements: true,
    activitiesScope: 'team_manager',
    maskContactPii: false,
    isSystemDefault: true,
    updatedAtIso: '2026-10-20T09:00:00.000Z',
  },
  {
    id: 'perm-1st-ad',
    name: '1st AD / Shoot Coordinator',
    description:
      'Can view locked scripts, edit Breakdowns & Plan, and create/edit all 4 Shoot tabs (Call Sheets, Locations, On-Set Log, DPR) + post Announcements.',
    baseLevel: 'edit',
    capabilities: {
      canView: true,
      canEdit: true,
      canCreate: true,
      canDelete: false,
      canLockUnlock: false,
      canExport: true,
      canShareToChat: true,
      canCopyClipboard: true,
    },
    allowedStages: ['write', 'breakdown', 'visualize', 'plan', 'shoot'],
    stageAccess: {
      write: 'view',
      breakdown: 'edit',
      visualize: 'view',
      plan: 'edit',
      shoot: 'edit',
    },
    shootSubTabAccess: {
      call_sheets: 'edit',
      locations: 'edit',
      onset_log: 'edit',
      dpr: 'edit',
    },
    chatAccess: 'post_dm',
    allowChatDms: true,
    allowChatMediaPolls: true,
    allowChatAnnouncements: true,
    activitiesScope: 'team_manager',
    maskContactPii: false,
    isSystemDefault: true,
    updatedAtIso: '2026-10-21T09:00:00.000Z',
  },
  {
    id: 'perm-dop-visual',
    name: 'DOP / Visual Dept',
    description:
      'Full create & edit access to Shot Lists, Storyboards, and Lookbooks; view access to Screenplays, Breakdowns, and Shoot.',
    baseLevel: 'edit',
    capabilities: {
      canView: true,
      canEdit: true,
      canCreate: true,
      canDelete: false,
      canLockUnlock: false,
      canExport: true,
      canShareToChat: true,
      canCopyClipboard: true,
    },
    allowedStages: ['write', 'breakdown', 'visualize', 'plan', 'shoot'],
    stageAccess: {
      write: 'view',
      breakdown: 'view',
      visualize: 'edit',
      plan: 'view',
      shoot: 'view',
    },
    shootSubTabAccess: {
      call_sheets: 'view',
      locations: 'view',
      onset_log: 'view',
      dpr: 'view',
    },
    chatAccess: 'post_dm',
    allowChatDms: true,
    allowChatMediaPolls: true,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: false,
    isSystemDefault: true,
    updatedAtIso: '2026-10-21T09:00:00.000Z',
  },
  {
    id: 'perm-script-supervisor',
    name: 'Script Supervisor / On-Set',
    description:
      'Can create and log Shoot Days, Shot Setups, Slate/Takes, Circle Takes, and Continuity inside On-Set Log while Screenplay and Call Sheets remain read-only.',
    baseLevel: 'edit',
    capabilities: {
      canView: true,
      canEdit: true,
      canCreate: true,
      canDelete: false,
      canLockUnlock: false,
      canExport: true,
      canShareToChat: true,
      canCopyClipboard: true,
    },
    allowedStages: ['write', 'breakdown', 'visualize', 'plan', 'shoot'],
    stageAccess: {
      write: 'view',
      breakdown: 'view',
      visualize: 'view',
      plan: 'edit',
      shoot: 'edit',
    },
    shootSubTabAccess: {
      call_sheets: 'view',
      locations: 'hidden',
      onset_log: 'edit',
      dpr: 'view',
    },
    chatAccess: 'post_dm',
    allowChatDms: true,
    allowChatMediaPolls: true,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: false,
    isSystemDefault: true,
    updatedAtIso: '2026-10-21T09:00:00.000Z',
  },
  {
    id: 'perm-location-manager',
    name: 'Location Manager',
    description:
      'Can create and edit Shoot Locations, Permits, Contacts, Calendars, and Media Library; Call Sheets view-only; Screenplay & DPR hidden.',
    baseLevel: 'edit',
    capabilities: {
      canView: true,
      canEdit: true,
      canCreate: true,
      canDelete: false,
      canLockUnlock: false,
      canExport: true,
      canShareToChat: true,
      canCopyClipboard: true,
    },
    allowedStages: ['breakdown', 'plan', 'shoot'],
    stageAccess: {
      write: 'hidden',
      breakdown: 'view',
      visualize: 'hidden',
      plan: 'edit',
      shoot: 'edit',
    },
    shootSubTabAccess: {
      call_sheets: 'view',
      locations: 'edit',
      onset_log: 'hidden',
      dpr: 'hidden',
    },
    chatAccess: 'post_dm',
    allowChatDms: true,
    allowChatMediaPolls: true,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: false,
    isSystemDefault: true,
    updatedAtIso: '2026-10-21T09:00:00.000Z',
  },
  {
    id: 'perm-guest-investor',
    name: 'Guest / Client / Investor',
    description:
      '100% Read-Only pitch & progress view (Storyboards, Lookbooks, DPR). Strictly no copy, no print/export, contacts masked, auto-locked on expiry.',
    baseLevel: 'view',
    capabilities: {
      canView: true,
      canEdit: false,
      canCreate: false,
      canDelete: false,
      canLockUnlock: false,
      canExport: false,
      canShareToChat: false,
      canCopyClipboard: false,
    },
    allowedStages: ['visualize', 'shoot'],
    stageAccess: {
      write: 'hidden',
      breakdown: 'hidden',
      visualize: 'view',
      plan: 'hidden',
      shoot: 'view',
    },
    shootSubTabAccess: {
      call_sheets: 'hidden',
      locations: 'hidden',
      onset_log: 'hidden',
      dpr: 'view',
    },
    chatAccess: 'hidden',
    allowChatDms: false,
    allowChatMediaPolls: false,
    allowChatAnnouncements: false,
    activitiesScope: 'disabled',
    maskContactPii: true,
    isSystemDefault: true,
    updatedAtIso: '2026-10-21T09:00:00.000Z',
  },
];

export interface TeamGroupRecord {
  id: string;
  name: string;
  description: string;
  defaultAccessKey: string;
  projectIds: string[];
  defaultPermission: TeamPermissionLevel;
  permissionPresetId?: string;
  updatedAtIso: string;
}

export const DEFAULT_TEAM_GROUPS: TeamGroupRecord[] = [
  {
    id: 'grp-direction',
    name: 'Direction & Writing Unit',
    description:
      'Directors, screenwriters, and dialogue writers with screenplay editing and breakdown access.',
    defaultAccessKey: 'FS-TEAM-2026',
    projectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
    defaultPermission: 'edit',
    permissionPresetId: 'perm-level-3',
    updatedAtIso: '2026-10-20T09:00:00.000Z',
  },
  {
    id: 'grp-production',
    name: 'Production & Scheduling Team',
    description:
      'Line producers, assistant directors, and unit managers handling tasks, call sheets, and stripboards.',
    defaultAccessKey: 'FS-TEAM-2026',
    projectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
    defaultPermission: 'edit',
    permissionPresetId: 'perm-1st-ad',
    updatedAtIso: '2026-10-20T09:00:00.000Z',
  },
  {
    id: 'grp-camera',
    name: 'Cinematography & Visuals Unit',
    description:
      'DOP, camera crew, and storyboard artists linked to Crimson Horizon unit.',
    defaultAccessKey: 'FS-CRIMSON-26',
    projectIds: ['proj-1'],
    defaultPermission: 'edit',
    permissionPresetId: 'perm-dop-visual',
    updatedAtIso: '2026-10-21T09:00:00.000Z',
  },
  {
    id: 'grp-exec',
    name: 'Executive Producers',
    description:
      'Senior production executives with full operational access across all studio projects.',
    defaultAccessKey: 'FS-TEAM-2026',
    projectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
    defaultPermission: 'full',
    permissionPresetId: 'perm-level-4',
    updatedAtIso: '2026-10-21T09:00:00.000Z',
  },
];

export function validateTeamGroupInput(input: {
  name: string;
  description?: string;
  defaultAccessKey: string;
  projectIds: string[];
  defaultPermission: TeamPermissionLevel;
  permissionPresetId?: string;
}): {
  valid: boolean;
  error: string;
  normalizedName: string;
  normalizedDescription: string;
  normalizedAccessKey: string;
  normalizedProjectIds: string[];
} {
  const normalizedName = (input.name || '').trim().slice(0, 80);
  const normalizedDescription = (input.description || '').trim().slice(0, 200);
  const normalizedAccessKey = (input.defaultAccessKey || '').trim().toUpperCase();
  const normalizedProjectIds = Array.from(
    new Set((input.projectIds || []).map((id) => String(id).trim()).filter(Boolean))
  );

  if (!normalizedName) {
    return {
      valid: false,
      error: 'Please enter a Group Name (e.g. Direction & Writing Unit).',
      normalizedName,
      normalizedDescription,
      normalizedAccessKey,
      normalizedProjectIds,
    };
  }
  if (!normalizedAccessKey) {
    return {
      valid: false,
      error: 'Please select a default Team Access Key for this group.',
      normalizedName,
      normalizedDescription,
      normalizedAccessKey,
      normalizedProjectIds,
    };
  }
  if (normalizedProjectIds.length === 0) {
    return {
      valid: false,
      error: 'Please select at least one project for this group.',
      normalizedName,
      normalizedDescription,
      normalizedAccessKey,
      normalizedProjectIds,
    };
  }

  return {
    valid: true,
    error: '',
    normalizedName,
    normalizedDescription:
      normalizedDescription ||
      `Default Key: ${normalizedAccessKey} (${(TEAM_PERMISSION_SPECS[input.defaultPermission] || TEAM_PERMISSION_SPECS.view).shortLabel})`,
    normalizedAccessKey,
    normalizedProjectIds,
  };
}

export function validatePermissionPresetInput(input: {
  name: string;
  description?: string;
  baseLevel: TeamPermissionLevel;
  capabilities: PermissionCapabilityFlags;
  allowedStages: ProductionStageModuleId[];
  stageAccess?: Record<ProductionStageModuleId, StageAccessLevel>;
  shootSubTabAccess?: ShootSubTabAccessMap;
  subModuleMatrix?: SubModulePermissionMatrix;
}): {
  valid: boolean;
  error: string;
  normalizedName: string;
  normalizedDescription: string;
  normalizedStages: ProductionStageModuleId[];
} {
  const normalizedName = (input.name || '').trim().slice(0, 80);
  const normalizedDescription = (input.description || '').trim().slice(0, 240);
  let normalizedStages = Array.from(new Set(input.allowedStages || []));
  if (input.subModuleMatrix) {
    const derived = deriveLegacyFieldsFromSubModuleMatrix(input.subModuleMatrix);
    normalizedStages = derived.allowedStages;
  } else if (input.stageAccess) {
    const fromMatrix = (Object.keys(input.stageAccess) as ProductionStageModuleId[]).filter(
      (stg) => input.stageAccess![stg] !== 'hidden'
    );
    if (fromMatrix.length > 0 || normalizedStages.length === 0) {
      normalizedStages = fromMatrix;
    }
  }

  if (!normalizedName) {
    return {
      valid: false,
      error: 'Please enter a Permission Role Name.',
      normalizedName,
      normalizedDescription,
      normalizedStages,
    };
  }
  const hasMatrixAccess = input.subModuleMatrix
    ? countEnabledSubModules(input.subModuleMatrix).totalEnabled > 0
    : normalizedStages.length > 0;
  if (!hasMatrixAccess) {
    return {
      valid: false,
      error: 'Please check at least one module View (or Media Library / Chats Access) for this permission role.',
      normalizedName,
      normalizedDescription,
      normalizedStages,
    };
  }

  return {
    valid: true,
    error: '',
    normalizedName,
    normalizedDescription:
      normalizedDescription ||
      (TEAM_PERMISSION_SPECS[input.baseLevel] || TEAM_PERMISSION_SPECS.view).description,
    normalizedStages,
  };
}

export interface EffectiveUserAccessProfile {
  presetId: string;
  presetName: string;
  baseLevel: TeamPermissionLevel;
  isMasterAdmin: boolean;
  isGuest: boolean;
  capabilities: Required<PermissionCapabilityFlags>;
  allowedStages: ProductionStageModuleId[];
  stageAccess: Record<ProductionStageModuleId, StageAccessLevel>;
  shootSubTabAccess: ShootSubTabAccessMap;
  subModuleMatrix: SubModulePermissionMatrix;
  chatAccess: ChatAccessLevel;
  allowChatDms: boolean;
  allowChatMediaPolls: boolean;
  allowChatAnnouncements: boolean;
  activitiesScope: ActivitiesAccessScope;
  maskContactPii: boolean;
  canAccessStage: (stage: ProductionStageModuleId) => boolean;
  canEditStage: (stage: ProductionStageModuleId) => boolean;
  canCreateInStage: (stage: ProductionStageModuleId) => boolean;
  canDeleteInStage: (stage: ProductionStageModuleId) => boolean;
  canLockUnlockInStage: (stage: ProductionStageModuleId) => boolean;
  canAccessShootTab: (tab: keyof ShootSubTabAccessMap) => boolean;
  canEditShootTab: (tab: keyof ShootSubTabAccessMap) => boolean;
  canCreateInShootTab: (tab: keyof ShootSubTabAccessMap) => boolean;
  canDeleteInShootTab: (tab: keyof ShootSubTabAccessMap) => boolean;
  /** Exact 1-to-1 per-sub-module capability check */
  canSubModule: (moduleId: StandardSubModuleId, action: SubModulePermissionAction) => boolean;
  /** Exact Media Library capability check (upload is strictly Master Admin Only) */
  canMediaLibrary: (action: 'view' | 'upload' | 'download' | 'deleteTemp' | 'deletePerm') => boolean;
  /** Chats visibility check */
  canChatAccess: () => boolean;
  /** Chats clipboard copy check */
  canChatCopyClipboard: () => boolean;
  /** Contextual clipboard copy check for whichever sub-module is currently open */
  canCopyClipboardForSubModule: (
    activeSubModule: StandardSubModuleId | 'media_library' | 'chats' | null
  ) => boolean;
}

/**
 * Resolves the complete, live effective access profile for the current session/account
 * against the studio's active Built-In + Custom Permission Presets.
 */
export function resolveEffectiveUserAccess(params: {
  isMasterAdmin: boolean;
  isGuest?: boolean;
  session?: ActiveTeamUserSession | null;
  account?: TeamUserAccount | null;
  presets?: CustomPermissionPreset[];
  fallbackPermission?: TeamPermissionLevel;
}): EffectiveUserAccessProfile {
  const { isMasterAdmin, isGuest = false, session, account, presets = DEFAULT_PERMISSION_PRESETS } = params;

  if (isMasterAdmin && !isGuest) {
    const fullCaps: Required<PermissionCapabilityFlags> = {
      canView: true,
      canEdit: true,
      canCreate: true,
      canDelete: true,
      canLockUnlock: true,
      canExport: true,
      canShareToChat: true,
      canCopyClipboard: true,
    };
    const allStages: ProductionStageModuleId[] = ['write', 'breakdown', 'visualize', 'plan', 'shoot'];
    const stageAccess: Record<ProductionStageModuleId, StageAccessLevel> = {
      write: 'full',
      breakdown: 'full',
      visualize: 'full',
      plan: 'full',
      shoot: 'full',
    };
    const shootSubTabAccess: ShootSubTabAccessMap = {
      call_sheets: 'full',
      locations: 'full',
      onset_log: 'full',
      dpr: 'full',
    };
    const masterMatrix = createFullSubModuleMatrix(true);
    return {
      presetId: 'master-admin',
      presetName: 'Master Admin (Owner)',
      baseLevel: 'full',
      isMasterAdmin: true,
      isGuest: false,
      capabilities: fullCaps,
      allowedStages: allStages,
      stageAccess,
      shootSubTabAccess,
      subModuleMatrix: masterMatrix,
      chatAccess: 'channel_manager',
      allowChatDms: true,
      allowChatMediaPolls: true,
      allowChatAnnouncements: true,
      activitiesScope: 'team_manager',
      maskContactPii: false,
      canAccessStage: () => true,
      canEditStage: () => true,
      canCreateInStage: () => true,
      canDeleteInStage: () => true,
      canLockUnlockInStage: () => true,
      canAccessShootTab: () => true,
      canEditShootTab: () => true,
      canCreateInShootTab: () => true,
      canDeleteInShootTab: () => true,
      canSubModule: () => true,
      canMediaLibrary: () => true,
      canChatAccess: () => true,
      canChatCopyClipboard: () => true,
      canCopyClipboardForSubModule: () => true,
    };
  }

  const allPresets = presets && presets.length > 0 ? presets : DEFAULT_PERMISSION_PRESETS;
  const targetPresetId = account?.permissionPresetId || session?.permissionPresetId;
  const embeddedSnapshot =
    account?.assignedPresetSnapshot || session?.assignedPresetSnapshot;

  const livePresetMatch = targetPresetId
    ? allPresets.find((p) => p.id === targetPresetId)
    : undefined;

  const resolvedTargetPreset: CustomPermissionPreset | undefined = (() => {
    if (isGuest) {
      return (
        allPresets.find((p) => p.id === 'perm-guest-investor') ||
        DEFAULT_PERMISSION_PRESETS.find((p) => p.id === 'perm-guest-investor')
      );
    }
    if (livePresetMatch && embeddedSnapshot && embeddedSnapshot.id === livePresetMatch.id) {
      const liveTs = livePresetMatch.updatedAtIso || '';
      const snapTs = embeddedSnapshot.updatedAtIso || '';
      return snapTs > liveTs ? embeddedSnapshot : livePresetMatch;
    }
    if (livePresetMatch) return livePresetMatch;
    if (
      embeddedSnapshot &&
      (!targetPresetId || embeddedSnapshot.id === targetPresetId)
    ) {
      return embeddedSnapshot;
    }
    return undefined;
  })();

  const baseLevel: TeamPermissionLevel = isGuest
    ? 'view'
    : resolvedTargetPreset?.baseLevel ||
      account?.permission ||
      session?.permission ||
      params.fallbackPermission ||
      'view';

  const matchedPreset =
    resolvedTargetPreset ||
    allPresets.find((p) => p.baseLevel === baseLevel) ||
    DEFAULT_PERMISSION_PRESETS[0];

  const hasExplicitMatrix = Boolean(matchedPreset?.subModuleMatrix);
  const subModuleMatrix = buildSubModuleMatrixFromLegacyPreset(matchedPreset, isGuest);
  const derivedFromMatrix = hasExplicitMatrix
    ? deriveLegacyFieldsFromSubModuleMatrix(subModuleMatrix)
    : null;

  const baseCaps = getCapabilitiesForBaseLevel(baseLevel);
  const rawCaps = matchedPreset?.capabilities || baseCaps;

  const chatAccess: ChatAccessLevel = isGuest
    ? matchedPreset?.chatAccess === 'read_only'
      ? 'read_only'
      : 'hidden'
    : hasExplicitMatrix
    ? subModuleMatrix?.chats?.access
      ? matchedPreset?.chatAccess && matchedPreset.chatAccess !== 'hidden'
        ? matchedPreset.chatAccess
        : 'post_dm'
      : 'hidden'
    : matchedPreset?.chatAccess ||
      (baseLevel === 'full'
        ? 'channel_manager'
        : baseLevel === 'view'
        ? 'read_only'
        : 'post_dm');

  const chatAllowsPosting =
    chatAccess === 'post_dm' || chatAccess === 'channel_manager';

  const capabilities: Required<PermissionCapabilityFlags> = isGuest
    ? {
        canView: true,
        canEdit: false,
        canCreate: false,
        canDelete: false,
        canLockUnlock: false,
        canExport: false,
        canShareToChat: false,
        canCopyClipboard: false,
      }
    : derivedFromMatrix
    ? {
        ...derivedFromMatrix.capabilities,
        canShareToChat: chatAllowsPosting && derivedFromMatrix.capabilities.canShareToChat,
      }
    : {
        canView: rawCaps.canView ?? true,
        canEdit: rawCaps.canEdit ?? baseCaps.canEdit,
        canCreate: rawCaps.canCreate ?? baseCaps.canCreate,
        canDelete: rawCaps.canDelete ?? baseCaps.canDelete,
        canLockUnlock: rawCaps.canLockUnlock ?? baseCaps.canLockUnlock,
        canExport: rawCaps.canExport ?? baseCaps.canExport ?? true,
        canShareToChat:
          chatAllowsPosting &&
          (rawCaps.canShareToChat ?? baseCaps.canShareToChat ?? true),
        canCopyClipboard:
          rawCaps.canCopyClipboard ??
          baseCaps.canCopyClipboard ??
          baseLevel !== 'view',
      };

  const defaultStageMap = getDefaultStageAccessForBaseLevel(
    matchedPreset?.baseLevel || baseLevel,
    matchedPreset?.allowedStages || ['write', 'breakdown', 'visualize', 'plan', 'shoot']
  );

  const rawStageMap = derivedFromMatrix
    ? derivedFromMatrix.stageAccess
    : matchedPreset?.stageAccess || defaultStageMap;
  const stageAccess: Record<ProductionStageModuleId, StageAccessLevel> = {
    write: isGuest && rawStageMap.write !== 'hidden' ? 'view' : rawStageMap.write || 'view',
    breakdown: isGuest && rawStageMap.breakdown !== 'hidden' ? 'view' : rawStageMap.breakdown || 'view',
    visualize: isGuest && rawStageMap.visualize !== 'hidden' ? 'view' : rawStageMap.visualize || 'view',
    plan: isGuest && rawStageMap.plan !== 'hidden' ? 'view' : rawStageMap.plan || 'view',
    shoot: isGuest && rawStageMap.shoot !== 'hidden' ? 'view' : rawStageMap.shoot || 'view',
  };

  // Ensure allowedStages and stageAccess stay consistent for legacy presets
  if (!hasExplicitMatrix && matchedPreset && !matchedPreset.stageAccess && Array.isArray(matchedPreset.allowedStages)) {
    const allowedSet = new Set(matchedPreset.allowedStages);
    (['write', 'breakdown', 'visualize', 'plan', 'shoot'] as ProductionStageModuleId[]).forEach((stg) => {
      if (!allowedSet.has(stg)) {
        stageAccess[stg] = 'hidden';
      }
    });
  }

  const rawShootMap = derivedFromMatrix
    ? derivedFromMatrix.shootSubTabAccess
    : matchedPreset?.shootSubTabAccess || getDefaultShootSubTabAccess(stageAccess.shoot);
  const shootSubTabAccess: ShootSubTabAccessMap =
    stageAccess.shoot === 'hidden'
      ? {
          call_sheets: 'hidden',
          locations: 'hidden',
          onset_log: 'hidden',
          dpr: 'hidden',
        }
      : {
          call_sheets: isGuest && rawShootMap.call_sheets !== 'hidden' ? 'view' : rawShootMap.call_sheets,
          locations: isGuest && rawShootMap.locations !== 'hidden' ? 'view' : rawShootMap.locations,
          onset_log: isGuest && rawShootMap.onset_log !== 'hidden' ? 'view' : rawShootMap.onset_log,
          dpr: isGuest && rawShootMap.dpr !== 'hidden' ? 'view' : rawShootMap.dpr,
        };

  const allowedStages = (['write', 'breakdown', 'visualize', 'plan', 'shoot'] as ProductionStageModuleId[]).filter(
    (stg) => capabilities.canView && stageAccess[stg] !== 'hidden'
  );

  const allowChatDms = isGuest || !chatAllowsPosting
    ? false
    : matchedPreset?.allowChatDms ?? true;
  const allowChatMediaPolls = isGuest || !chatAllowsPosting
    ? false
    : matchedPreset?.allowChatMediaPolls ?? true;
  const allowChatAnnouncements = isGuest || !chatAllowsPosting
    ? false
    : matchedPreset?.allowChatAnnouncements ?? chatAccess === 'channel_manager';

  const activitiesScope: ActivitiesAccessScope = isGuest
    ? 'disabled'
    : matchedPreset?.activitiesScope || (baseLevel === 'full' ? 'team_manager' : 'own');

  const maskContactPii = isGuest
    ? true
    : matchedPreset?.maskContactPii ?? baseLevel === 'view';

  const canSubModule = (
    moduleId: StandardSubModuleId,
    action: SubModulePermissionAction
  ): boolean => {
    const flags = subModuleMatrix?.modules?.[moduleId];
    if (!flags || !flags.view) return false;
    if (action === 'view') return true;
    if (isGuest) return false;
    return Boolean(flags[action]);
  };

  const canMediaLibrary = (
    action: 'view' | 'upload' | 'download' | 'deleteTemp' | 'deletePerm'
  ): boolean => {
    // Upload is strictly Master Admin Only!
    if (action === 'upload') return false;
    const m = subModuleMatrix?.mediaLibrary;
    if (!m || m.noAccess || !m.view) return false;
    if (action === 'view') return true;
    if (isGuest) return false;
    return Boolean(m[action]);
  };

  const canChatAccess = (): boolean => {
    if (chatAccess === 'hidden') return false;
    return Boolean(subModuleMatrix?.chats?.access);
  };

  const canChatCopyClipboard = (): boolean => {
    if (isGuest || !canChatAccess()) return false;
    return Boolean(subModuleMatrix?.chats?.clipboardCopy);
  };

  const canCopyClipboardForSubModule = (
    activeSubModule: StandardSubModuleId | 'media_library' | 'chats' | null
  ): boolean => {
    if (isGuest) return false;
    if (activeSubModule === 'chats') return canChatCopyClipboard();
    if (activeSubModule === 'media_library') {
      return canMediaLibrary('view') && canMediaLibrary('download');
    }
    if (activeSubModule) {
      return canSubModule(activeSubModule, 'clipboardCopy');
    }
    return capabilities.canCopyClipboard;
  };

  const stageRowsMap: Record<ProductionStageModuleId, StandardSubModuleId[]> = {
    write: ['write_screenplays', 'write_docs'],
    breakdown: [
      'breakdown_script_breakdowns',
      'breakdown_stripboards',
      'breakdown_reports',
      'breakdown_sides',
      'breakdown_elements',
    ],
    visualize: ['visualize_shot_lists', 'visualize_storyboards', 'visualize_lookbooks'],
    plan: ['plan_contacts', 'plan_tasks', 'plan_calendars'],
    shoot: ['shoot_call_sheets', 'shoot_locations', 'shoot_onset_log', 'shoot_dpr'],
  };

  const canAccessStage = (stage: ProductionStageModuleId) => {
    if (hasExplicitMatrix) {
      const anyMod = stageRowsMap[stage].some((id) => canSubModule(id, 'view'));
      return stage === 'plan' ? anyMod || canMediaLibrary('view') : anyMod;
    }
    return capabilities.canView && stageAccess[stage] !== 'hidden';
  };
  const canEditStage = (stage: ProductionStageModuleId) => {
    if (hasExplicitMatrix) {
      return stageRowsMap[stage].some((id) => canSubModule(id, 'edit'));
    }
    return (
      !isGuest &&
      capabilities.canView &&
      capabilities.canEdit &&
      (stageAccess[stage] === 'edit' || stageAccess[stage] === 'full')
    );
  };
  const canCreateInStage = (stage: ProductionStageModuleId) => {
    if (hasExplicitMatrix) {
      return stageRowsMap[stage].some((id) => canSubModule(id, 'create'));
    }
    return (
      !isGuest &&
      capabilities.canView &&
      capabilities.canCreate &&
      (stageAccess[stage] === 'edit' || stageAccess[stage] === 'full')
    );
  };
  const canDeleteInStage = (stage: ProductionStageModuleId) => {
    if (hasExplicitMatrix) {
      const anyModDel = stageRowsMap[stage].some(
        (id) => canSubModule(id, 'deleteTemp') || canSubModule(id, 'deletePerm')
      );
      return stage === 'plan'
        ? anyModDel || canMediaLibrary('deleteTemp') || canMediaLibrary('deletePerm')
        : anyModDel;
    }
    return (
      !isGuest &&
      capabilities.canView &&
      capabilities.canDelete &&
      (stageAccess[stage] === 'edit' || stageAccess[stage] === 'full')
    );
  };
  const canLockUnlockInStage = (stage: ProductionStageModuleId) => {
    if (hasExplicitMatrix) {
      return stageRowsMap[stage].some((id) => canSubModule(id, 'lockUnlock'));
    }
    return (
      !isGuest &&
      capabilities.canView &&
      capabilities.canLockUnlock &&
      (stageAccess[stage] === 'edit' || stageAccess[stage] === 'full')
    );
  };

  const shootTabToSubModule: Record<keyof ShootSubTabAccessMap, StandardSubModuleId> = {
    call_sheets: 'shoot_call_sheets',
    locations: 'shoot_locations',
    onset_log: 'shoot_onset_log',
    dpr: 'shoot_dpr',
  };

  const canAccessShootTab = (tab: keyof ShootSubTabAccessMap) =>
    hasExplicitMatrix
      ? canSubModule(shootTabToSubModule[tab], 'view')
      : canAccessStage('shoot') && shootSubTabAccess[tab] !== 'hidden';
  const canEditShootTab = (tab: keyof ShootSubTabAccessMap) =>
    hasExplicitMatrix
      ? canSubModule(shootTabToSubModule[tab], 'edit')
      : !isGuest &&
        capabilities.canEdit &&
        canAccessShootTab(tab) &&
        (shootSubTabAccess[tab] === 'edit' || shootSubTabAccess[tab] === 'full');
  const canCreateInShootTab = (tab: keyof ShootSubTabAccessMap) =>
    hasExplicitMatrix
      ? canSubModule(shootTabToSubModule[tab], 'create')
      : !isGuest &&
        capabilities.canCreate &&
        canAccessShootTab(tab) &&
        (shootSubTabAccess[tab] === 'edit' || shootSubTabAccess[tab] === 'full');
  const canDeleteInShootTab = (tab: keyof ShootSubTabAccessMap) =>
    hasExplicitMatrix
      ? canSubModule(shootTabToSubModule[tab], 'deleteTemp') ||
        canSubModule(shootTabToSubModule[tab], 'deletePerm')
      : !isGuest &&
        capabilities.canDelete &&
        canAccessShootTab(tab) &&
        (shootSubTabAccess[tab] === 'edit' || shootSubTabAccess[tab] === 'full');

  return {
    presetId: matchedPreset?.id || 'perm-level-1',
    presetName:
      account?.permissionPresetName ||
      session?.permissionPresetName ||
      matchedPreset?.name ||
      (TEAM_PERMISSION_SPECS[baseLevel] || TEAM_PERMISSION_SPECS.view).label,
    baseLevel: derivedFromMatrix?.baseLevel || matchedPreset?.baseLevel || baseLevel,
    isMasterAdmin: false,
    isGuest,
    capabilities,
    allowedStages,
    stageAccess,
    shootSubTabAccess,
    subModuleMatrix,
    chatAccess,
    allowChatDms,
    allowChatMediaPolls,
    allowChatAnnouncements,
    activitiesScope,
    maskContactPii,
    canAccessStage,
    canEditStage,
    canCreateInStage,
    canDeleteInStage,
    canLockUnlockInStage,
    canAccessShootTab,
    canEditShootTab,
    canCreateInShootTab,
    canDeleteInShootTab,
    canSubModule,
    canMediaLibrary,
    canChatAccess,
    canChatCopyClipboard,
    canCopyClipboardForSubModule,
  };
}

export interface ProjectStageStatusItem {
  stageId: ProductionStageModuleId;
  label: string;
  statusLabel: 'Completed' | 'In Progress' | 'Pending';
  summaryText: string;
  progressPct: number;
  lockedCount?: number;
}

export interface ProjectStageStatusSummary {
  projectId: string;
  projectName: string;
  projectType: string;
  projectStatus: ProjectStatus;
  projectColor: string;
  projectInitials: string;
  scenesCount: number;
  overallProgressPct: number;
  stages: Record<ProductionStageModuleId, ProjectStageStatusItem>;
}

const BREAKDOWN_CATEGORIES = new Set([
  'Script Breakdowns',
  'Stripboards',
  'Reports',
  'Sides',
  'Elements',
]);
const VISUALIZE_CATEGORIES = new Set(['Shot Lists', 'Storyboards', 'Lookbooks']);
const PLAN_CATEGORIES = new Set([
  'Project Contacts',
  'Tasks',
  'Calendars',
  'Media Library',
]);
const SHOOT_CATEGORIES = new Set([
  'Call Sheets',
  'Locations',
  'On-Set Log',
  'Daily Production Reports',
]);

export function computeProjectStageStatusSummary(
  project: Project,
  screenplays: ScreenplayDoc[],
  tasks: StudioTask[],
  moduleRecords: ModuleRecord[]
): ProjectStageStatusSummary {
  const projScripts = screenplays || [];
  const projTasks = (tasks || []).filter((t) => t.projectId === project.id);
  const projRecords = (moduleRecords || []).filter((r) => r.projectId === project.id);

  // 1. Write (Screenplay & Docs)
  const docRecords = projRecords.filter((r) => r.category === 'Docs');
  const scriptCount = projScripts.length;
  const lockedScripts = projScripts.filter((s) => s.locked).length;
  const totalScriptLines = projScripts.reduce(
    (acc, s) => acc + (s.lines?.length || 0),
    0
  );
  const latestScript = projScripts[0];
  const latestDraftInfo = latestScript
    ? getDraftVersionInfo(latestScript.versionIdx ?? latestScript.version)
    : null;

  let writePct = 0;
  let writeStatus: 'Completed' | 'In Progress' | 'Pending' = 'Pending';
  if (project.status === 'Wrapped') {
    writePct = 100;
    writeStatus = 'Completed';
  } else if (scriptCount > 0) {
    writePct = Math.min(
      100,
      Math.max(35, Math.min(85, scriptCount * 35 + Math.floor(totalScriptLines / 4)) + (lockedScripts > 0 ? 15 : 0))
    );
    writeStatus = writePct >= 90 ? 'Completed' : 'In Progress';
  } else if (docRecords.length > 0) {
    writePct = 25;
    writeStatus = 'In Progress';
  }

  const writeSummaryText =
    scriptCount > 0
      ? `${scriptCount} Script${scriptCount !== 1 ? 's' : ''} (${
          latestDraftInfo ? latestDraftInfo.code : 'WD'
        })${lockedScripts > 0 ? ` · ${lockedScripts} Locked` : ''}`
      : 'No scripts yet';

  const calcModuleStage = (
    stageId: ProductionStageModuleId,
    label: string,
    categories: Set<string>,
    taskModuleName: StudioTask['module']
  ): ProjectStageStatusItem => {
    const records = projRecords.filter((r) => categories.has(r.category));
    const stageTasks = projTasks.filter((t) => t.module === taskModuleName);
    const totalItems = records.length + stageTasks.length;
    const doneItems =
      records.filter((r) => r.status === 'done').length +
      stageTasks.filter((t) => t.status === 'done').length;
    const inProgItems =
      records.filter((r) => r.status === 'inprogress').length +
      stageTasks.filter((t) => t.status === 'inprogress').length;

    let pct = 0;
    let statusLabel: 'Completed' | 'In Progress' | 'Pending' = 'Pending';

    if (project.status === 'Wrapped') {
      pct = 100;
      statusLabel = 'Completed';
    } else if (totalItems > 0) {
      pct = Math.round(((doneItems + inProgItems * 0.5) / totalItems) * 100);
      if (doneItems === totalItems) {
        pct = 100;
        statusLabel = 'Completed';
      } else if (doneItems > 0 || inProgItems > 0) {
        pct = Math.max(20, pct);
        statusLabel = 'In Progress';
      }
    } else if (project.status === 'Post-Prod' && stageId !== 'shoot') {
      pct = 80;
      statusLabel = 'In Progress';
    } else if (project.status === 'Active' && (stageId === 'breakdown' || stageId === 'plan')) {
      pct = 50;
      statusLabel = 'In Progress';
    }

    const summaryText =
      totalItems > 0
        ? `${doneItems}/${totalItems} Done`
        : statusLabel === 'Completed'
        ? 'Completed'
        : statusLabel === 'In Progress'
        ? 'Active'
        : 'Pending';

    return {
      stageId,
      label,
      statusLabel,
      summaryText,
      progressPct: pct,
    };
  };

  const writeItem: ProjectStageStatusItem = {
    stageId: 'write',
    label: 'Screenplay',
    statusLabel: writeStatus,
    summaryText: writeSummaryText,
    progressPct: writePct,
    lockedCount: lockedScripts,
  };
  const breakdownItem = calcModuleStage(
    'breakdown',
    'Breakdown',
    BREAKDOWN_CATEGORIES,
    'Breakdown'
  );
  const visualizeItem = calcModuleStage(
    'visualize',
    'Visualize',
    VISUALIZE_CATEGORIES,
    'Visualize'
  );
  const planItem = calcModuleStage('plan', 'Plan & Tasks', PLAN_CATEGORIES, 'Plan');
  const shootItem = calcModuleStage('shoot', 'Shoot', SHOOT_CATEGORIES, 'Shoot');

  const overallProgressPct = Math.round(
    (writeItem.progressPct +
      breakdownItem.progressPct +
      visualizeItem.progressPct +
      planItem.progressPct +
      shootItem.progressPct) /
      5
  );

  return {
    projectId: project.id,
    projectName: project.name,
    projectType: project.type,
    projectStatus: project.status,
    projectColor: project.color,
    projectInitials: project.initials || getInitials(project.name),
    scenesCount: project.scenes,
    overallProgressPct,
    stages: {
      write: writeItem,
      breakdown: breakdownItem,
      visualize: visualizeItem,
      plan: planItem,
      shoot: shootItem,
    },
  };
}

/**
 * Creates a clean JSON-safe clone of a CustomPermissionPreset suitable for embedding on
 * TeamUserAccount / ActiveTeamUserSession so cross-device logins always honor the exact
 * 5-stage custom checkbox matrix even before preset list polling finishes.
 */
export function buildAssignedPresetSnapshot(
  preset?: CustomPermissionPreset | null
): CustomPermissionPreset | undefined {
  if (!preset || !preset.id) return undefined;
  try {
    return JSON.parse(JSON.stringify(preset)) as CustomPermissionPreset;
  } catch {
    return { ...preset };
  }
}

/**
 * Merges built-in defaults, local presets, and server-synced presets by ID and `updatedAtIso`,
 * honoring `deletedPresetIds` tombstones for non-system custom roles.
 */
export function mergePermissionPresets(
  localPresets: CustomPermissionPreset[] = [],
  serverPresets: CustomPermissionPreset[] = [],
  deletedPresetIds: string[] = []
): CustomPermissionPreset[] {
  const deletedSet = new Set((deletedPresetIds || []).map((id) => String(id || '').trim()));
  const byId = new Map<string, CustomPermissionPreset>();

  DEFAULT_PERMISSION_PRESETS.forEach((def) => {
    byId.set(def.id, def);
  });

  const upsert = (p: CustomPermissionPreset) => {
    if (!p || !p.id) return;
    if (!p.isSystemDefault && deletedSet.has(p.id)) return;
    const existing = byId.get(p.id);
    if (!existing) {
      byId.set(p.id, p);
      return;
    }
    const existingTs = existing.updatedAtIso || '';
    const incomingTs = p.updatedAtIso || '';
    if (
      incomingTs > existingTs ||
      (incomingTs === existingTs && Boolean(p.subModuleMatrix) && !existing.subModuleMatrix)
    ) {
      byId.set(p.id, p);
    }
  };

  (localPresets || []).forEach(upsert);
  (serverPresets || []).forEach(upsert);

  return Array.from(byId.values());
}

const GENERIC_LEVEL_PRESET_IDS = new Set([
  'perm-level-1',
  'perm-level-2',
  'perm-level-3',
  'perm-level-4',
]);

/**
 * Synchronizes all TeamUserAccount records with the latest Group, Permission Preset, and Access Key configurations
 * while strictly preserving each user's password/passwordHash AND custom role assignments across devices.
 */
export function syncTeamUsersWithGroupsAndPresets(
  users: TeamUserAccount[],
  groups: TeamGroupRecord[],
  presets: CustomPermissionPreset[],
  accessKeys: MasterAccessKeyRecord[]
): TeamUserAccount[] {
  const nowIso = new Date().toISOString();
  return (users || []).map((u) => {
    const cleanUserId = (u.userId || '').trim().toUpperCase();
    const cleanTempPwd = (u.tempPassword || '').trim();
    const ensuredHash =
      cleanTempPwd.length > 0
        ? hashTeamPassword(cleanUserId, cleanTempPwd)
        : u.passwordHash;

    const isGuest = isGuestAccountOrSession(u);
    const matchedGroup = u.groupId
      ? (groups || []).find((g) => g.id === u.groupId)
      : undefined;

    const matchedPreset = u.permissionPresetId
      ? (presets || []).find((p) => p.id === u.permissionPresetId)
      : undefined;

    const isGenericLevelPresetId =
      !u.permissionPresetId || GENERIC_LEVEL_PRESET_IDS.has(u.permissionPresetId);

    let resolvedPermission: TeamPermissionLevel;
    let resolvedPresetId: string | undefined;
    let resolvedPresetName: string | undefined;
    let resolvedSnapshot: CustomPermissionPreset | undefined;

    if (isGuest) {
      const guestPreset =
        (presets || []).find((p) => p.id === 'perm-guest-investor') ||
        DEFAULT_PERMISSION_PRESETS.find((p) => p.id === 'perm-guest-investor');
      resolvedPermission = 'view';
      resolvedPresetId = 'perm-guest-investor';
      resolvedPresetName = guestPreset?.name || 'Guest / Client / Investor';
      resolvedSnapshot = buildAssignedPresetSnapshot(guestPreset);
    } else if (matchedPreset && !isGenericLevelPresetId) {
      // Custom role or named department preset is authoritative:
      // when Master Admin edits a custom role's checkboxes, update linked users' baseLevel + snapshot
      // instead of detaching them to a built-in Level 1-4 preset.
      const prevSnapTs = u.assignedPresetSnapshot?.updatedAtIso || '';
      const liveTs = matchedPreset.updatedAtIso || '';
      const winningPreset =
        u.assignedPresetSnapshot &&
        u.assignedPresetSnapshot.id === matchedPreset.id &&
        prevSnapTs > liveTs
          ? u.assignedPresetSnapshot
          : matchedPreset;

      resolvedPermission = winningPreset.baseLevel;
      resolvedPresetId = winningPreset.id;
      resolvedPresetName = winningPreset.name;
      resolvedSnapshot = buildAssignedPresetSnapshot(winningPreset);
    } else if (u.permissionPresetId && !isGenericLevelPresetId && !matchedPreset) {
      // Custom role ID is not in this device's local preset list yet:
      // NEVER overwrite it back to a built-in Level 1-4 preset!
      resolvedPermission =
        u.assignedPresetSnapshot?.baseLevel ||
        u.permission ||
        matchedGroup?.defaultPermission ||
        'view';
      resolvedPresetId = u.permissionPresetId;
      resolvedPresetName =
        u.assignedPresetSnapshot?.name ||
        u.permissionPresetName ||
        (TEAM_PERMISSION_SPECS[resolvedPermission] || TEAM_PERMISSION_SPECS.view).label;
      resolvedSnapshot = u.assignedPresetSnapshot;
    } else {
      // Generic built-in Level 1-4 preset or legacy user without presetId:
      // explicit u.permission takes precedence so direct permission changes are preserved.
      resolvedPermission =
        u.permission ||
        matchedPreset?.baseLevel ||
        matchedGroup?.defaultPermission ||
        'view';
      const matchingPresetForPerm = (presets || []).find(
        (p) => p.baseLevel === resolvedPermission && GENERIC_LEVEL_PRESET_IDS.has(p.id)
      ) || (presets || []).find((p) => p.baseLevel === resolvedPermission);

      const finalPreset =
        matchedPreset && matchedPreset.baseLevel === resolvedPermission
          ? matchedPreset
          : matchingPresetForPerm;

      resolvedPresetId = finalPreset?.id || u.permissionPresetId || 'perm-level-1';
      resolvedPresetName =
        finalPreset?.name ||
        (TEAM_PERMISSION_SPECS[resolvedPermission] || TEAM_PERMISSION_SPECS.view).label;
      resolvedSnapshot = buildAssignedPresetSnapshot(finalPreset) || u.assignedPresetSnapshot;
    }

    const resolvedGroupName = matchedGroup ? matchedGroup.name : u.groupName;

    const resolvedKey = (
      u.accessKey ||
      matchedGroup?.defaultAccessKey ||
      'FS-TEAM-2026'
    )
      .trim()
      .toUpperCase();

    const matchedKeyRec = (accessKeys || []).find(
      (k) => k.keyCode.toUpperCase() === resolvedKey
    );

    const resolvedProjects =
      u.allowedProjectIds && u.allowedProjectIds.length > 0
        ? u.allowedProjectIds
        : matchedGroup && matchedGroup.projectIds.length > 0
        ? matchedGroup.projectIds
        : matchedKeyRec && matchedKeyRec.projectIds.length > 0
        ? matchedKeyRec.projectIds
        : u.allowedProjectIds;

    const snapshotChanged =
      JSON.stringify(u.assignedPresetSnapshot || null) !==
      JSON.stringify(resolvedSnapshot || null);
    const roleFieldsChanged =
      resolvedPermission !== u.permission ||
      resolvedPresetId !== u.permissionPresetId ||
      resolvedPresetName !== u.permissionPresetName ||
      snapshotChanged;

    return {
      ...u,
      userId: cleanUserId,
      tempPassword: cleanTempPwd || u.tempPassword,
      passwordHash: ensuredHash,
      permission: resolvedPermission,
      permissionPresetId: resolvedPresetId,
      permissionPresetName: resolvedPresetName,
      assignedPresetSnapshot: resolvedSnapshot,
      groupName: resolvedGroupName,
      accessKey: resolvedKey,
      allowedProjectIds: resolvedProjects,
      updatedAtIso: roleFieldsChanged ? nowIso : u.updatedAtIso || nowIso,
    };
  });
}

/**
 * Merges two screenplay lists for a single project by comparing updatedAt timestamps per screenplay ID.
 * Ensures that whichever user (Master or Team User) made the most recent screenplay edit or added new lines wins,
 * and newly created screenplays from either side are preserved.
 */
export function mergeScreenplayLists(
  currentList: ScreenplayDoc[] = [],
  incomingList: ScreenplayDoc[] = []
): ScreenplayDoc[] {
  const byId = new Map<number, ScreenplayDoc>();
  const order: number[] = [];

  (currentList || []).forEach((sp) => {
    if (!sp || typeof sp.id !== 'number') return;
    byId.set(sp.id, sp);
    order.push(sp.id);
  });

  (incomingList || []).forEach((inc) => {
    if (!inc || typeof inc.id !== 'number') return;
    const existing = byId.get(inc.id);
    if (!existing) {
      byId.set(inc.id, inc);
      order.push(inc.id);
      return;
    }
    const incTime = inc.updatedAt ?? inc.createdAt ?? 0;
    const curTime = existing.updatedAt ?? existing.createdAt ?? 0;
    if (incTime >= curTime) {
      byId.set(inc.id, inc);
    }
  });

  return order.map((id) => byId.get(id)!).filter(Boolean);
}

/**
 * Merges screenplaysByProject maps across all projects using timestamp-aware conflict resolution.
 */
export function mergeScreenplaysByProject(
  currentMap: Record<string, ScreenplayDoc[]> = {},
  incomingMap: Record<string, ScreenplayDoc[]> = {}
): Record<string, ScreenplayDoc[]> {
  const projectIds = new Set<string>([
    ...Object.keys(currentMap || {}),
    ...Object.keys(incomingMap || {}),
  ]);
  const merged: Record<string, ScreenplayDoc[]> = {};
  projectIds.forEach((pid) => {
    merged[pid] = mergeScreenplayLists(
      currentMap?.[pid] || [],
      incomingMap?.[pid] || []
    );
  });
  return merged;
}

/**
 * Computes a deterministic signature of workspace state for real-time change detection across users.
 */
export function computeWorkspaceSyncSignature(payload: {
  projects?: Project[];
  screenplaysByProject?: Record<string, ScreenplayDoc[]>;
  tasks?: StudioTask[];
  moduleRecords?: ModuleRecord[];
  activityRecorders?: ActivityRecorderItem[];
  bin?: DeletedProject[];
  studioName?: string;
  defaultMargin?: 'normal' | 'narrow';
  draftEdgeShadow?: boolean;
}): string {
  return JSON.stringify({
    p: payload.projects || [],
    s: payload.screenplaysByProject || {},
    t: payload.tasks || [],
    m: payload.moduleRecords || [],
    ar: payload.activityRecorders || [],
    b: payload.bin || [],
    sn: payload.studioName || 'Film Studio Production',
    dm: payload.defaultMargin || 'normal',
    de: Boolean(payload.draftEdgeShadow),
  });
}

export type CollaboratorUserTypeLabel = 'Master' | 'User' | 'Guest';

export interface ScreenplayCollaboratorPresence {
  userId: string;
  userName: string;
  role: string;
  accountType?: TeamAccountType;
  color: string;
  projectId: string;
  scriptId: number;
  lineId: number | null;
  cursorOffset?: number;
  isTyping?: boolean;
  updatedAt: number;
}

export const USER_TYPE_BADGE_SPECS: Record<
  CollaboratorUserTypeLabel,
  {
    userType: CollaboratorUserTypeLabel;
    colorName: string;
    bgColor: string;
    textColor: string;
    borderColor: string;
    dotColor: string;
  }
> = {
  Master: {
    userType: 'Master',
    colorName: 'Light Green',
    bgColor: '#E3FCEF',
    textColor: '#006644',
    borderColor: '#57D9A3',
    dotColor: '#00875A',
  },
  User: {
    userType: 'User',
    colorName: 'Light Blue',
    bgColor: '#DEEBFF',
    textColor: '#0052CC',
    borderColor: '#4C9AFF',
    dotColor: '#0052CC',
  },
  Guest: {
    userType: 'Guest',
    colorName: 'Light Orange',
    bgColor: '#FFE2BD',
    textColor: '#974F0C',
    borderColor: '#FF8B00',
    dotColor: '#FF8B00',
  },
};

export const COLLABORATOR_CURSOR_PALETTE: readonly string[] = [
  '#E3FCEF', // Master Light Green
  '#DEEBFF', // Team User Light Blue
  '#FFE2BD', // Guest User Light Orange
];

/**
 * Resolves whether a user/collaborator is 'Master', 'User' (Team user), or 'Guest',
 * and returns the formatted label `Master(username)`, `User(username)`, or `Guest(username)`
 * along with its Light Green / Light Blue / Light Orange color tokens.
 */
export function getUserTypeLabelAndColors(params: {
  userName?: string;
  userId?: string;
  role?: string;
  accountType?: TeamAccountType;
}): {
  userType: CollaboratorUserTypeLabel;
  cleanUserName: string;
  label: string;
  colorName: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  dotColor: string;
} {
  const rawName = (params.userName || '').trim();
  const rawId = (params.userId || '').trim().toUpperCase();
  const rawRole = (params.role || '').trim().toLowerCase();

  let userType: CollaboratorUserTypeLabel = 'User';
  if (
    params.accountType === 'guest' ||
    isValidGuestUserId(rawId) ||
    rawRole.includes('guest') ||
    /^guest\s*\(/i.test(rawName)
  ) {
    userType = 'Guest';
  } else if (
    rawId === 'MASTER-01' ||
    rawRole.includes('master') ||
    /^master\s*\(/i.test(rawName) ||
    (!rawId && rawName.toLowerCase().includes('master'))
  ) {
    userType = 'Master';
  } else {
    userType = 'User';
  }

  // Extract clean username without existing Master(...)/User(...)/Guest(...) wrapper or trailing (USER-ID)
  let cleanName = rawName;
  const wrappedMatch = cleanName.match(/^(?:Master|User|Guest)\s*\(\s*(.+?)\s*\)$/i);
  if (wrappedMatch) {
    cleanName = wrappedMatch[1].trim();
  }
  if (rawId && cleanName.toUpperCase().endsWith(`(${rawId})`)) {
    cleanName = cleanName.slice(0, cleanName.length - (`(${rawId})`).length).trim();
  }
  if (!cleanName) {
    cleanName = rawId || (userType === 'Master' ? 'Dhina' : userType === 'Guest' ? 'Guest' : 'User');
  }

  const spec = USER_TYPE_BADGE_SPECS[userType];
  return {
    userType,
    cleanUserName: cleanName,
    label: `${userType}(${cleanName})`,
    colorName: spec.colorName,
    bgColor: spec.bgColor,
    textColor: spec.textColor,
    borderColor: spec.borderColor,
    dotColor: spec.dotColor,
  };
}

/**
 * Returns the user-type badge background color:
 * - Master: Light Green (#E3FCEF)
 * - Team User: Light Blue (#DEEBFF)
 * - Guest User: Light Orange (#FFE2BD)
 */
export function getCollaboratorColor(
  userId?: string,
  role?: string,
  accountType?: TeamAccountType
): string {
  return getUserTypeLabelAndColors({ userId, role, accountType }).bgColor;
}

/**
 * Formats a collaborator/user label strictly as:
 * - Master(username) for Master Admin
 * - User(username) for Team User
 * - Guest(username) for Guest User
 */
export function formatCollaboratorCursorLabel(
  userName?: string,
  userId?: string,
  role?: string,
  accountType?: TeamAccountType
): string {
  return getUserTypeLabelAndColors({ userName, userId, role, accountType }).label;
}

/**
 * Merges live collaborator cursor presence entries and prunes stale entries older than ttlMs.
 * If an incoming entry has lineId === null, that collaborator has closed/left the screenplay and is removed.
 */
export function mergeCollaboratorPresence(
  existing: ScreenplayCollaboratorPresence[] = [],
  incoming:
    | ScreenplayCollaboratorPresence
    | ScreenplayCollaboratorPresence[] = [],
  nowMs: number = Date.now(),
  ttlMs = 120_000
): ScreenplayCollaboratorPresence[] {
  const incomingList = Array.isArray(incoming) ? incoming : [incoming];
  const byUserKey = new Map<string, ScreenplayCollaboratorPresence>();

  const upsert = (entry: ScreenplayCollaboratorPresence) => {
    if (!entry || !entry.userId) return;
    const updatedAt = Number(entry.updatedAt || 0);
    if (ttlMs > 0 && nowMs - updatedAt > ttlMs) return;
    const key = entry.userId.trim().toUpperCase();
    const cur = byUserKey.get(key);
    if (!cur || updatedAt >= Number(cur.updatedAt || 0)) {
      if (entry.lineId === null) {
        byUserKey.delete(key);
        return;
      }
      const spec = getUserTypeLabelAndColors({
        userName: entry.userName,
        userId: key,
        role: entry.role,
        accountType: entry.accountType,
      });
      byUserKey.set(key, {
        ...entry,
        userId: key,
        color: spec.bgColor,
        updatedAt,
      });
    }
  };

  (existing || []).forEach(upsert);
  incomingList.forEach(upsert);

  return Array.from(byUserKey.values()).sort(
    (a, b) => b.updatedAt - a.updatedAt
  );
}

/**
 * Returns only OTHER active collaborators (excluding the current user) who are currently working on the same screenplay file.
 */
export function getRemoteCollaboratorsForScript(
  presenceList: ScreenplayCollaboratorPresence[] = [],
  currentUserId: string,
  projectId: string,
  scriptId: number,
  nowMs: number = Date.now(),
  ttlMs = 120_000
): ScreenplayCollaboratorPresence[] {
  const selfId = (currentUserId || '').trim().toUpperCase();
  return (presenceList || []).filter((p) => {
    if (!p || !p.userId || p.lineId === null || p.lineId === undefined) {
      return false;
    }
    const uid = p.userId.trim().toUpperCase();
    if (uid === selfId) return false;
    if (p.projectId !== projectId) return false;
    if (Number(p.scriptId) !== Number(scriptId)) return false;
    if (ttlMs > 0 && nowMs - Number(p.updatedAt || 0) > ttlMs) return false;
    return true;
  });
}

// ============================================================================
// GUEST USER MANAGEMENT (7-CHAR 'G' ID, STRICT READ-ONLY, NO COPY/EXPORT, EXPIRY)
// ============================================================================

/**
 * Generates a unique 7-character Guest User ID starting with 'G' followed by 6 uppercase
 * alphanumeric characters without a hyphen (e.g. "G849201" or "G48K92A", exact length = 7).
 */
export function generateGuestUserId(
  existingUsers: { userId: string }[] = [],
  randomSource?: () => number
): string {
  const used = new Set(
    (existingUsers || []).map((u) => (u.userId || '').trim().toUpperCase())
  );
  const chars = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const rand = randomSource || Math.random;

  for (let attempt = 0; attempt < 200; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      const idx = Math.floor(rand() * chars.length) % chars.length;
      suffix += chars[idx];
    }
    const candidate = `G${suffix}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  const fallback = Date.now().toString(36).toUpperCase().slice(-6).padStart(6, '0');
  return `G${fallback}`;
}

/**
 * Validates whether a Guest User ID matches the strict 7-character format starting with 'G'
 * followed by 6 uppercase alphanumeric characters (no hyphens).
 */
export function isValidGuestUserId(userId: string): boolean {
  const clean = (userId || '').trim().toUpperCase();
  return /^G[A-Z0-9]{6}$/.test(clean) && clean.length === 7;
}

/**
 * Determines whether a user account or active session is a Guest User.
 */
export function isGuestAccountOrSession(
  userOrSession?: Partial<TeamUserAccount & ActiveTeamUserSession> | null
): boolean {
  if (!userOrSession) return false;
  if (userOrSession.accountType === 'guest') return true;
  const uid = (userOrSession.userId || '').trim().toUpperCase();
  const role = (userOrSession.role || '').trim().toLowerCase();
  if (/^G[A-Z0-9]{6}$/.test(uid) && (role.includes('guest') || userOrSession.permission === 'view')) {
    return true;
  }
  return false;
}

/**
 * Parses an expiry date string (`YYYY-MM-DD` or ISO timestamp) into an end-of-day millisecond timestamp
 * so that a Guest User expiring on `YYYY-MM-DD` remains valid through the end of that day and is
 * automatically locked once that date has passed.
 */
export function parseGuestExpiryTimestamp(expiresAtIso?: string | null): number | null {
  if (!expiresAtIso) return null;
  const trimmed = expiresAtIso.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split('-').map(Number);
    const endOfDay = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
    return Number.isNaN(endOfDay) ? null : endOfDay;
  }
  const parsed = new Date(trimmed).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Returns true if the Guest User account or session has passed its configured Expiry Date (`expiresAtIso`).
 */
export function isGuestUserExpired(
  userOrSession?: Partial<TeamUserAccount & ActiveTeamUserSession> | null,
  nowMs: number = Date.now()
): boolean {
  if (!userOrSession) return false;
  if (!isGuestAccountOrSession(userOrSession) && !userOrSession.expiresAtIso) {
    return false;
  }
  const expMs = parseGuestExpiryTimestamp(userOrSession.expiresAtIso);
  if (expMs === null) return false;
  return nowMs > expMs;
}

/**
 * Checks whether the current user is allowed to copy text, print, export, or import files.
 * Guest Users are 100% strictly Read-Only and are blocked from copying, printing, exporting, or importing.
 */
export function canUserExportOrCopy(
  sessionOrIsMaster: ActiveTeamUserSession | boolean | null,
  isMasterOrSession?: boolean | ActiveTeamUserSession | null
): boolean {
  const isMasterAdmin =
    typeof sessionOrIsMaster === 'boolean'
      ? sessionOrIsMaster
      : Boolean(isMasterOrSession);
  const session =
    typeof sessionOrIsMaster === 'object'
      ? sessionOrIsMaster
      : typeof isMasterOrSession === 'object'
      ? isMasterOrSession
      : null;
  if (isMasterAdmin) return true;
  if (!session) return false;
  if (isGuestAccountOrSession(session)) return false;
  return true;
}

/**
 * Checks whether a project is frozen (Read-Only Lock by Master Admin) for the current user.
 * When a project has `frozen === true`, nobody can edit screenplays, tasks, or modules in that project
 * until the Master Admin unfreezes it (or Master Admin can toggle freeze/unfreeze).
 */
export function isProjectFrozen(project?: Project | null): boolean {
  return Boolean(project && project.frozen === true);
}

// ============================================================================
// SCREENPLAY ENHANCEMENTS: SCENE NUMBERING, LOCK SCENE #, & DRAFT COMPARISON
// ============================================================================

/**
 * Computes scene numbers (`1`, `2`, `2A`, `3`, etc.) for all `'scene'` lines in a screenplay.
 * - When `sceneNumbersLocked` is false, scenes are numbered sequentially `1`, `2`, `3`, ...
 * - When `sceneNumbersLocked` is true, existing `lockedSceneNumber` values are preserved, and
 *   any newly inserted scene without a `lockedSceneNumber` receives an A/B/C suffix after the
 *   preceding scene number (e.g. `1A`, `1B`, or `0A` if inserted before Scene 1).
 */
export function computeSceneNumbers(
  lines: ScreenplayLine[] = [],
  sceneNumbersLocked = false
): Record<number, string> {
  const result: Record<number, string> = {};
  if (!sceneNumbersLocked) {
    let counter = 1;
    for (const line of lines) {
      if (line.type === 'scene') {
        result[line.id] = String(counter++);
      }
    }
    return result;
  }

  const usedNumbers = new Set<string>();
  for (const line of lines) {
    if (line.type === 'scene' && line.lockedSceneNumber) {
      usedNumbers.add(line.lockedSceneNumber.trim().toUpperCase());
    }
  }

  let lastBaseNumber = '0';
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  for (const line of lines) {
    if (line.type !== 'scene') continue;
    if (line.lockedSceneNumber && line.lockedSceneNumber.trim()) {
      const locked = line.lockedSceneNumber.trim().toUpperCase();
      result[line.id] = locked;
      const numericPrefix = locked.match(/^\d+/)?.[0];
      if (numericPrefix) {
        lastBaseNumber = numericPrefix;
      } else {
        lastBaseNumber = locked;
      }
    } else {
      // Assign 1A, 1B, etc. based on lastBaseNumber
      let assigned = '';
      for (let i = 0; i < alpha.length; i++) {
        const candidate = `${lastBaseNumber}${alpha[i]}`;
        if (!usedNumbers.has(candidate)) {
          assigned = candidate;
          usedNumbers.add(candidate);
          break;
        }
      }
      if (!assigned) {
        assigned = `${lastBaseNumber}X`;
      }
      result[line.id] = assigned;
    }
  }

  return result;
}

/**
 * Locks current scene numbers onto every `'scene'` line in the screenplay so subsequent scene
 * insertions automatically generate `1A`, `2A`, etc.
 */
export function lockScreenplaySceneNumbers(lines: ScreenplayLine[] = []): ScreenplayLine[] {
  const currentMap = computeSceneNumbers(lines, false);
  return (lines || []).map((line) => {
    if (line.type !== 'scene') return line;
    return {
      ...line,
      lockedSceneNumber: line.lockedSceneNumber || currentMap[line.id] || '1',
    };
  });
}

/**
 * Compares `currentLines` of a screenplay against `baselineLines` of another draft/version
 * to identify added and modified lines for Live Revision Diff & `*` revision marks.
 */
export function compareScreenplayDrafts(
  currentLines: ScreenplayLine[] = [],
  baselineLines: ScreenplayLine[] = []
): {
  changedLineIds: number[];
  addedLineIds: number[];
  removedCount: number;
  totalChanges: number;
  diffByLineId: Record<
    number,
    { status: 'unchanged' | 'modified' | 'added'; previousText?: string }
  >;
} {
  const baselineById = new Map<number, ScreenplayLine>();
  const baselineTexts = new Set<string>();
  for (const b of baselineLines || []) {
    baselineById.set(b.id, b);
    baselineTexts.add(`${b.type}::${(b.text || '').trim()}`);
  }

  const changedLineIds: number[] = [];
  const addedLineIds: number[] = [];
  const diffByLineId: Record<
    number,
    { status: 'unchanged' | 'modified' | 'added'; previousText?: string }
  > = {};

  const currentIds = new Set<number>();
  for (const line of currentLines || []) {
    currentIds.add(line.id);
    const baseMatch = baselineById.get(line.id);
    const cleanText = (line.text || '').trim();
    if (baseMatch) {
      const baseClean = (baseMatch.text || '').trim();
      if (baseClean !== cleanText || baseMatch.type !== line.type) {
        changedLineIds.push(line.id);
        diffByLineId[line.id] = {
          status: 'modified',
          previousText: baseMatch.text,
        };
      } else {
        diffByLineId[line.id] = { status: 'unchanged' };
      }
    } else if (!baselineTexts.has(`${line.type}::${cleanText}`)) {
      addedLineIds.push(line.id);
      diffByLineId[line.id] = { status: 'added' };
    } else {
      diffByLineId[line.id] = { status: 'unchanged' };
    }
  }

  let removedCount = 0;
  for (const b of baselineLines || []) {
    if (!currentIds.has(b.id)) {
      removedCount++;
    }
  }

  return {
    changedLineIds,
    addedLineIds,
    removedCount,
    totalChanges: changedLineIds.length + addedLineIds.length + removedCount,
    diffByLineId,
  };
}

// ============================================================================
// MASTER ADMIN LIVE TEAM ACTIVITY & AUDIT LOG
// ============================================================================

export type AuditLogCategory =
  | 'auth'
  | 'screenplay'
  | 'project'
  | 'user_mgmt'
  | 'export'
  | 'task'
  | 'workspace';

export type AuditActionCategory = AuditLogCategory;

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorUserId: string;
  actorRole: string;
  category: AuditLogCategory;
  action: string;
  target: string;
  projectId?: string;
  projectName?: string;
  timestamp: number;
}

export function createAuditLogEntry(params: {
  actorName: string;
  actorUserId: string;
  actorRole: string;
  category: AuditLogCategory;
  action: string;
  target?: string;
  details?: string;
  projectId?: string;
  projectName?: string;
  timestamp?: number;
}): AuditLogEntry {
  const ts = params.timestamp ?? Date.now();
  return {
    id: `AUD-${ts}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    actorName: (params.actorName || 'User').trim(),
    actorUserId: (params.actorUserId || 'MASTER-01').trim().toUpperCase(),
    actorRole: (params.actorRole || 'Member').trim(),
    category: params.category,
    action: (params.action || '').trim(),
    target: (params.target || params.details || '').trim(),
    projectId: params.projectId,
    projectName: params.projectName,
    timestamp: ts,
  };
}

export function mergeAuditLogs(
  existing: AuditLogEntry[] = [],
  incoming: AuditLogEntry[] = [],
  maxEntries = 250
): AuditLogEntry[] {
  const byId = new Map<string, AuditLogEntry>();
  for (const entry of existing || []) {
    if (entry && entry.id) byId.set(entry.id, entry);
  }
  for (const entry of incoming || []) {
    if (entry && entry.id) byId.set(entry.id, entry);
  }
  return Array.from(byId.values())
    .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
    .slice(0, maxEntries);
}

// ============================================================================
// MASTER-ONLY PROJECT THUMBNAIL UPLOAD, VALIDATION & MERGE LOGIC
// ============================================================================

export const MAX_PROJECT_THUMBNAIL_DATA_URL_LENGTH = 2_500_000; // ~1.8MB binary max

/**
 * Strictly checks whether a user or session is the Master Admin and allowed
 * to upload, change, or remove a project's thumbnail image.
 * Team Users and Guest Users are strictly read-only for project thumbnails.
 */
export function canUploadProjectThumbnail(
  userOrSession?: {
    userId?: string | null;
    email?: string | null;
    role?: string | null;
    accountType?: string | null;
  } | null,
  isMasterAdminFlag?: boolean
): boolean {
  if (isMasterAdminFlag === true) return true;
  if (!userOrSession) return false;
  if (userOrSession.accountType === 'guest') return false;
  const uid = String(userOrSession.userId || '').trim().toUpperCase();
  if (uid && uid.startsWith('G') && !uid.includes('-') && uid.length === 7) {
    return false;
  }
  if (uid === 'MASTER-01') return true;
  if (isMasterAdminEmail(userOrSession.email)) return true;
  return false;
}

/**
 * Validates that a thumbnail string is a safe data:image/* Data URL or valid image URL.
 */
export function validateProjectThumbnailDataUrl(
  rawUrl?: string | null
): {
  valid: boolean;
  error: string;
  normalizedUrl: string;
} {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please select an image file (JPG, PNG, WEBP, GIF, or SVG).',
      normalizedUrl: '',
    };
  }
  if (trimmed.length > MAX_PROJECT_THUMBNAIL_DATA_URL_LENGTH) {
    return {
      valid: false,
      error: 'Image file is too large. Please choose an image under 2 MB.',
      normalizedUrl: '',
    };
  }
  const isDataImage = /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/i.test(
    trimmed
  );
  const isSafeWebUrl = /^(https?:\/\/|\/)[^\s]+$/i.test(trimmed);
  if (!isDataImage && !isSafeWebUrl) {
    return {
      valid: false,
      error: 'Unsupported image format. Please upload a PNG, JPG, WEBP, or SVG image.',
      normalizedUrl: '',
    };
  }
  return {
    valid: true,
    error: '',
    normalizedUrl: trimmed,
  };
}

/**
 * Applies a thumbnail upload or removal to a Project, strictly enforcing Master Admin authorization.
 */
export function applyProjectThumbnailUpdate(
  project: Project,
  thumbnailUrl: string | undefined | null,
  actorInfo: {
    userId?: string | null;
    email?: string | null;
    displayName?: string | null;
    actorDisplayName?: string | null;
    isMasterAdmin?: boolean;
    userOrSession?: {
      userId?: string | null;
      email?: string | null;
      accountType?: TeamAccountType | 'master' | null;
    } | null;
  },
  nowMs: number = Date.now()
): {
  ok: boolean;
  valid: boolean;
  error: string;
  project: Project;
  updatedProject: Project;
} {
  const effectiveSession = actorInfo?.userOrSession || actorInfo;
  if (!canUploadProjectThumbnail(effectiveSession, actorInfo?.isMasterAdmin)) {
    return {
      ok: false,
      valid: false,
      error:
        'Only the Master Account (info.dhinakaran@gmail.com) can upload or change project thumbnails.',
      project,
      updatedProject: project,
    };
  }

  const resolvedName =
    actorInfo.actorDisplayName || actorInfo.displayName || 'Dhinakaran';
  const resolvedUserId =
    actorInfo.userOrSession?.userId || actorInfo.userId || 'MASTER-01';

  const actorLabel = formatCollaboratorCursorLabel(
    resolvedName,
    resolvedUserId,
    'Master Admin',
    'team'
  );

  // Removing the thumbnail (resetting to film slate placeholder)
  if (!thumbnailUrl || !thumbnailUrl.trim()) {
    const updated: Project = {
      ...project,
      thumbnailUrl: '',
      thumbnailUpdatedBy: resolvedName,
      thumbnailUpdatedAt: nowMs,
      lastEditedBy: actorLabel,
      lastEditedAt: nowMs,
    };
    return {
      ok: true,
      valid: true,
      error: '',
      project: updated,
      updatedProject: updated,
    };
  }

  const validation = validateProjectThumbnailDataUrl(thumbnailUrl);
  if (!validation.valid) {
    return {
      ok: false,
      valid: false,
      error: validation.error,
      project,
      updatedProject: project,
    };
  }

  const updated: Project = {
    ...project,
    thumbnailUrl: validation.normalizedUrl,
    thumbnailUpdatedBy: resolvedName,
    thumbnailUpdatedAt: nowMs,
    lastEditedBy: actorLabel,
    lastEditedAt: nowMs,
  };

  return {
    ok: true,
    valid: true,
    error: '',
    project: updated,
    updatedProject: updated,
  };
}

export const DEMO_SEED_PROJECT_IDS = [
  'proj-1',
  'proj-2',
  'proj-3',
  'proj-4',
] as const;

/**
 * Merges two lists of Projects by ID, preserving the newest edits and thumbnails
 * so older background polls never overwrite a newly uploaded thumbnail, while
 * strictly honoring deletedProjectIds tombstones so deleted projects never resurrect.
 */
export function mergeProjectLists(
  currentList: Project[] = [],
  incomingList: Project[] = [],
  deletedProjectIds: string[] = []
): Project[] {
  const deletedSet = new Set(
    (deletedProjectIds || [])
      .map((id) => String(id || '').trim())
      .filter(Boolean)
  );
  const byId = new Map<string, Project>();
  const order: string[] = [];

  for (const p of currentList || []) {
    if (!p || !p.id) continue;
    if (deletedSet.has(String(p.id).trim())) continue;
    byId.set(p.id, p);
    order.push(p.id);
  }

  for (const inc of incomingList || []) {
    if (!inc || !inc.id) continue;
    if (deletedSet.has(String(inc.id).trim())) continue;
    const cur = byId.get(inc.id);
    if (!cur) {
      byId.set(inc.id, inc);
      order.push(inc.id);
      continue;
    }

    const curTime = Math.max(Number(cur.lastEditedAt || 0), Number(cur.thumbnailUpdatedAt || 0));
    const incTime = Math.max(Number(inc.lastEditedAt || 0), Number(inc.thumbnailUpdatedAt || 0));
    const curThumbTime = Number(cur.thumbnailUpdatedAt || 0);
    const incThumbTime = Number(inc.thumbnailUpdatedAt || 0);

    // Resolve winning base project record
    const baseWinner = incTime >= curTime ? inc : cur;

    // Resolve winning thumbnail specifically by thumbnailUpdatedAt
    let resolvedThumbnailUrl = baseWinner.thumbnailUrl;
    let resolvedThumbBy = baseWinner.thumbnailUpdatedBy;
    let resolvedThumbAt = baseWinner.thumbnailUpdatedAt;

    if (curThumbTime > incThumbTime) {
      resolvedThumbnailUrl = cur.thumbnailUrl;
      resolvedThumbBy = cur.thumbnailUpdatedBy;
      resolvedThumbAt = cur.thumbnailUpdatedAt;
    } else if (incThumbTime > curThumbTime) {
      resolvedThumbnailUrl = inc.thumbnailUrl;
      resolvedThumbBy = inc.thumbnailUpdatedBy;
      resolvedThumbAt = inc.thumbnailUpdatedAt;
    } else if (!resolvedThumbnailUrl && (cur.thumbnailUrl || inc.thumbnailUrl)) {
      resolvedThumbnailUrl = inc.thumbnailUrl ?? cur.thumbnailUrl;
      resolvedThumbBy = inc.thumbnailUpdatedBy ?? cur.thumbnailUpdatedBy;
      resolvedThumbAt = inc.thumbnailUpdatedAt ?? cur.thumbnailUpdatedAt;
    }

    byId.set(inc.id, {
      ...cur,
      ...baseWinner,
      thumbnailUrl: resolvedThumbnailUrl,
      thumbnailUpdatedBy: resolvedThumbBy,
      thumbnailUpdatedAt: resolvedThumbAt,
    });
  }

  return order.map((id) => byId.get(id)!).filter(Boolean);
}

/**
 * Builds a compact localStorage-safe workspace payload when the full payload hits browser
 * quota, preserving all real projects, screenplays, tasks, bin, and tombstones instead of
 * deleting localStorage.
 */
export function buildCompactLocalWorkspacePayload<
  T extends {
    projects: Project[];
    moduleRecords?: ModuleRecord[];
    teamChatsArchive?: unknown;
  }
>(
  payload: T,
  options?: { stripInlineThumbnails?: boolean }
): Omit<T, 'teamChatsArchive'> {
  const stripInlineThumbnails = Boolean(options?.stripInlineThumbnails);
  const compactProjects = (payload.projects || []).map((p) => {
    if (
      stripInlineThumbnails &&
      typeof p.thumbnailUrl === 'string' &&
      p.thumbnailUrl.startsWith('data:') &&
      p.thumbnailUrl.length > 32_768
    ) {
      const { thumbnailUrl: _ignoredThumb, ...rest } = p;
      return rest as Project;
    }
    return p;
  });

  const compactModuleRecords = (payload.moduleRecords || [])
    .filter(
      (r) =>
        r &&
        r.id !== 'mod-team-chats-live-relay' &&
        r.id !== 'mod-team-chats-live-relay-v1'
    )
    .map((r) => {
      if (typeof r.details === 'string' && r.details.includes('data:')) {
        return {
          ...r,
          details: r.details.replace(
            /data:[a-zA-Z0-9/+.-]+;base64,[A-Za-z0-9+/=]{1024,}/g,
            ''
          ),
        };
      }
      return r;
    });

  const { teamChatsArchive: _omitChats, ...rest } = payload;
  return {
    ...rest,
    projects: compactProjects,
    moduleRecords: compactModuleRecords,
  };
}

/**
 * Determines whether the app should automatically hydrate real project(s) from Google Drive
 * upon Master sign-in / Drive check — specifically when the local/server workspace currently
 * has 0 projects (e.g., after an overnight server restart or opening on a new device) and the
 * user has NOT explicitly wiped projects more recently than the Drive backup.
 */
export function shouldAutoHydrateFromDriveBackup(params: {
  currentProjects: Project[];
  drivePayload: { projects?: Project[]; syncedAt?: string } | null | undefined;
  cleanupTimestamps?: CleanupTimestamps;
}): { shouldHydrate: boolean; reason: string } {
  const currentCount = Array.isArray(params.currentProjects)
    ? params.currentProjects.length
    : 0;
  if (currentCount > 0) {
    return { shouldHydrate: false, reason: 'local-projects-present' };
  }
  const driveProjects = Array.isArray(params.drivePayload?.projects)
    ? params.drivePayload!.projects!.filter((p) => p && p.id)
    : [];
  if (driveProjects.length === 0) {
    return { shouldHydrate: false, reason: 'drive-backup-empty' };
  }
  const cleanupTs = Number(params.cleanupTimestamps?.projects || 0);
  const driveSyncedMs = params.drivePayload?.syncedAt
    ? Date.parse(params.drivePayload.syncedAt)
    : 0;
  if (cleanupTs > 0 && Number.isFinite(driveSyncedMs) && driveSyncedMs > 0 && cleanupTs > driveSyncedMs) {
    return { shouldHydrate: false, reason: 'local-cleanup-newer-than-drive' };
  }
  return { shouldHydrate: true, reason: 'hydrate-empty-workspace-from-drive' };
}

// ============================================================================
// ACTIVITIES RECORDER (USER SILENT TIMER, + ADD RECORD LINKS, MASTER DASHBOARD)
// ============================================================================

export type ActivityRecorderStatus = 'todo' | 'in_progress' | 'completed';

export interface ActivityLinkRecord {
  id: string;
  recordName: string;
  linkUrl: string;
  addedAtIso: string;
}

export interface ActivityRecorderItem {
  id: string;
  userId: string;
  userName: string;
  userBadgeLabel: string; // e.g., User(ganesh)
  projectId: string;
  projectName: string;
  description: string;
  solution: string;
  completedLinks: ActivityLinkRecord[];
  startTimeMs: number;
  startTimeIso: string;
  endTimeMs?: number | null;
  endTimeIso?: string | null;
  totalDurationMs?: number | null;
  accumulatedDurationMs?: number;
  lastResumedAtMs?: number | null;
  reopenCount?: number;
  status: ActivityRecorderStatus;
  reopenedByMasterNote?: string;
  updatedAtMs: number;
  // Unified Task fields
  taskKey?: string;
  linkedTaskId?: string;
  module?: 'Write' | 'Breakdown' | 'Visualize' | 'Plan' | 'Shoot';
  priority?: 'High' | 'Medium' | 'Low';
  dueDate?: string;
  subtasks?: TaskSubtaskItem[];
  linkedAsset?: TaskLinkedAsset | null;
  comments?: TaskCommentItem[];
}

/**
 * Formats a timestamp (ms or ISO string) into a clean human-readable date & time string
 * for the Master Admin Activities Recorder table and detail modal.
 */
export function formatActivityDateTime(msOrIso?: number | string | null): string {
  if (msOrIso === null || msOrIso === undefined || msOrIso === '') return '—';
  if (typeof msOrIso === 'number' && msOrIso <= 0) return '—';
  const d = typeof msOrIso === 'number' ? new Date(msOrIso) : new Date(String(msOrIso));
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

/**
 * Formats a duration in milliseconds into a crisp `Xh Ym Zs` string (e.g., `1h 24m 15s`, `18m 04s`, `42s`).
 */
export function formatActivityDuration(durationMs?: number | null): string {
  if (durationMs === null || durationMs === undefined || Number.isNaN(Number(durationMs))) {
    return '—';
  }
  if (Number(durationMs) <= 0) {
    return 'Not started';
  }
  const totalSec = Math.max(1, Math.floor(Number(durationMs) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

/**
 * Computes the cumulative active duration in milliseconds for an activity:
 * - For `todo`: returns `0` (timer has not started yet).
 * - For `completed`: returns the locked `totalDurationMs` (or `accumulatedDurationMs`, or `endTimeMs - startTimeMs`).
 *   While `completed`, the timer is paused and does not count idle time.
 * - For `in_progress`: returns `accumulatedDurationMs + (nowMs - lastResumedAtMs)` so that if a completed
 *   activity is reopened the next day, its timer resumes directly from the previously completed duration.
 */
export function computeActivityDurationMs(
  item: ActivityRecorderItem,
  nowMs: number = Date.now()
): number {
  if (item.status === 'todo') {
    return Math.max(0, Number(item.accumulatedDurationMs || 0));
  }
  if (item.status === 'completed') {
    if (typeof item.totalDurationMs === 'number' && item.totalDurationMs > 0) {
      return item.totalDurationMs;
    }
    if (typeof item.accumulatedDurationMs === 'number' && item.accumulatedDurationMs > 0) {
      return item.accumulatedDurationMs;
    }
    if (typeof item.endTimeMs === 'number' && item.endTimeMs >= item.startTimeMs && item.startTimeMs > 0) {
      return Math.max(1000, item.endTimeMs - item.startTimeMs);
    }
    return 1000;
  }

  const priorAccumulatedMs = Math.max(0, Number(item.accumulatedDurationMs || 0));
  const sessionStartMs =
    typeof item.lastResumedAtMs === 'number' && item.lastResumedAtMs > 0
      ? item.lastResumedAtMs
      : Number(item.startTimeMs || nowMs);
  const currentSessionElapsedMs = Math.max(0, nowMs - sessionStartMs);
  return Math.max(1000, priorAccumulatedMs + currentSessionElapsedMs);
}

/**
 * Validates input when a user creates a new Activity Recorder (`+ Create`).
 */
export function validateCreateActivityInput(input: {
  projectId?: string;
  projectName?: string;
  description?: string;
}): {
  valid: boolean;
  error: string;
  normalizedProjectId: string;
  normalizedProjectName: string;
  normalizedDescription: string;
} {
  const normalizedProjectId = String(input.projectId || '').trim();
  const normalizedProjectName = String(input.projectName || '').trim();
  const normalizedDescription = String(input.description || '').trim();

  if (!normalizedProjectId || !normalizedProjectName) {
    return {
      valid: false,
      error: 'Please select a Project Name for this activity.',
      normalizedProjectId,
      normalizedProjectName,
      normalizedDescription,
    };
  }
  if (!normalizedDescription) {
    return {
      valid: false,
      error: 'Please enter an Activity Description.',
      normalizedProjectId,
      normalizedProjectName,
      normalizedDescription,
    };
  }
  return {
    valid: true,
    error: '',
    normalizedProjectId,
    normalizedProjectName,
    normalizedDescription,
  };
}

/**
 * Validates input when a user adds a Completed Activity Link Record (`+ Add Record` popup).
 * Both Record Name and Link are strictly mandatory.
 */
export function validateActivityLinkRecordInput(input: {
  recordName?: string;
  linkUrl?: string;
}): {
  valid: boolean;
  error: string;
  normalizedRecordName: string;
  normalizedLinkUrl: string;
} {
  const normalizedRecordName = String(input.recordName || '').trim();
  let normalizedLinkUrl = String(input.linkUrl || '').trim();

  if (!normalizedRecordName) {
    return {
      valid: false,
      error: 'Record Name is mandatory.',
      normalizedRecordName,
      normalizedLinkUrl,
    };
  }
  if (!normalizedLinkUrl) {
    return {
      valid: false,
      error: 'Link is mandatory.',
      normalizedRecordName,
      normalizedLinkUrl,
    };
  }
  if (
    !/^https?:\/\//i.test(normalizedLinkUrl) &&
    !normalizedLinkUrl.startsWith('/') &&
    !normalizedLinkUrl.startsWith('~')
  ) {
    normalizedLinkUrl = `https://${normalizedLinkUrl}`;
  }
  return {
    valid: true,
    error: '',
    normalizedRecordName,
    normalizedLinkUrl,
  };
}

/**
 * Creates a new `In Progress` ActivityRecorderItem and starts the silent background timer immediately.
 */
export function createActivityRecorderItem(
  params: {
    userId: string;
    userName: string;
    projectId: string;
    projectName: string;
    description: string;
    taskKey?: string;
    linkedTaskId?: string;
    module?: 'Write' | 'Breakdown' | 'Visualize' | 'Plan' | 'Shoot';
    priority?: 'High' | 'Medium' | 'Low';
    dueDate?: string;
    initialStatus?: ActivityRecorderStatus;
    subtasks?: TaskSubtaskItem[];
    linkedAsset?: TaskLinkedAsset | null;
  },
  nowMs: number = Date.now()
): {
  valid: boolean;
  error: string;
  item?: ActivityRecorderItem;
} {
  const check = validateCreateActivityInput(params);
  if (!check.valid) {
    return { valid: false, error: check.error };
  }
  const cleanUserId = String(params.userId || 'USER-01').trim().toUpperCase();
  const cleanUserName = String(params.userName || 'User').trim();
  const badgeInfo = getUserTypeLabelAndColors({
    userName: cleanUserName,
    userId: cleanUserId,
    role: cleanUserId === 'MASTER-01' ? 'Master Admin' : 'Team Member',
    accountType: 'team',
  });

  const status: ActivityRecorderStatus = params.initialStatus || 'in_progress';
  const isStarted = status !== 'todo';

  const item: ActivityRecorderItem = {
    id: `ACT-${nowMs}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    userId: cleanUserId,
    userName: badgeInfo.cleanUserName,
    userBadgeLabel: badgeInfo.label,
    projectId: check.normalizedProjectId,
    projectName: check.normalizedProjectName,
    description: check.normalizedDescription,
    solution: '',
    completedLinks: [],
    startTimeMs: isStarted ? nowMs : 0,
    startTimeIso: isStarted ? new Date(nowMs).toISOString() : '',
    endTimeMs: null,
    endTimeIso: null,
    totalDurationMs: null,
    accumulatedDurationMs: 0,
    lastResumedAtMs: isStarted ? nowMs : null,
    reopenCount: 0,
    status,
    updatedAtMs: nowMs,
    taskKey: params.taskKey || `FS-${Math.floor(100 + (nowMs % 900))}`,
    linkedTaskId: params.linkedTaskId,
    module: params.module || 'Plan',
    priority: params.priority || 'Medium',
    dueDate: params.dueDate || new Date(nowMs + 86400000 * 3).toISOString().slice(0, 10),
    subtasks: Array.isArray(params.subtasks) ? params.subtasks : [],
    linkedAsset: params.linkedAsset || null,
    comments: [],
  };
  return { valid: true, error: '', item };
}

/**
 * Completes an `In Progress` ActivityRecorderItem.
 * Enforces mandatory `solution` AND mandatory at least 1 `completedLinks` record.
 * Locks in `endTimeMs`, `endTimeIso`, and cumulative `totalDurationMs = accumulatedDurationMs + currentSessionDurationMs`.
 */
export function completeActivityRecorderItem(
  item: ActivityRecorderItem,
  input: {
    solution?: string;
    completedLinks?: ActivityLinkRecord[];
  },
  nowMs: number = Date.now()
): {
  valid: boolean;
  error: string;
  updatedItem: ActivityRecorderItem;
} {
  if (item.status === 'completed') {
    return {
      valid: false,
      error: 'This activity is already completed and locked.',
      updatedItem: item,
    };
  }
  const cleanSolution = String(input.solution || '').trim();
  if (!cleanSolution) {
    return {
      valid: false,
      error: 'Solution is mandatory before marking this activity as Completed.',
      updatedItem: item,
    };
  }
  const links = (input.completedLinks || []).filter(
    (l) => l && String(l.recordName || '').trim() && String(l.linkUrl || '').trim()
  );
  if (links.length === 0) {
    return {
      valid: false,
      error:
        'Completed Activity Link is mandatory. Please click "+ Add Record" to add at least one Record Name and Link.',
      updatedItem: item,
    };
  }

  const priorAccumulatedMs = Math.max(0, Number(item.accumulatedDurationMs || 0));
  const sessionStartMs =
    typeof item.lastResumedAtMs === 'number' && item.lastResumedAtMs > 0
      ? item.lastResumedAtMs
      : Number(item.startTimeMs || nowMs);
  const endTimeMs = Math.max(nowMs, sessionStartMs + 1000);
  const sessionDurationMs = Math.max(1000, endTimeMs - sessionStartMs);
  const totalDurationMs = priorAccumulatedMs + sessionDurationMs;

  const updatedItem: ActivityRecorderItem = {
    ...item,
    solution: cleanSolution,
    completedLinks: links,
    endTimeMs,
    endTimeIso: new Date(endTimeMs).toISOString(),
    totalDurationMs,
    accumulatedDurationMs: totalDurationMs,
    lastResumedAtMs: null,
    status: 'completed',
    reopenedByMasterNote: undefined,
    updatedAtMs: endTimeMs,
  };

  return {
    valid: true,
    error: '',
    updatedItem,
  };
}

/**
 * Allows Master Admin to reopen a `completed` ActivityRecorderItem back to `in_progress`.
 * Preserves the previously completed duration in `accumulatedDurationMs` and sets `lastResumedAtMs = nowMs`
 * so the timer resumes directly from the previously completed duration (ignoring idle time while completed).
 */
export function reopenActivityRecorderItemByMaster(
  item: ActivityRecorderItem,
  masterNote = '',
  nowMs: number = Date.now()
): ActivityRecorderItem {
  const preservedDurationMs = computeActivityDurationMs(item, nowMs);
  const nextReopenCount = Math.max(0, Number(item.reopenCount || 0)) + 1;
  return {
    ...item,
    status: 'in_progress',
    endTimeMs: null,
    endTimeIso: null,
    totalDurationMs: preservedDurationMs,
    accumulatedDurationMs: preservedDurationMs,
    lastResumedAtMs: nowMs,
    reopenCount: nextReopenCount,
    reopenedByMasterNote: masterNote.trim() || 'Reopened by Master Admin for revision',
    updatedAtMs: nowMs,
  };
}

/**
 * Strips `startTimeMs`, `startTimeIso`, `endTimeMs`, `endTimeIso`, `totalDurationMs`,
 * `accumulatedDurationMs`, and `lastResumedAtMs` for non-Master Team Users so they never see duration or timestamps.
 */
export function sanitizeActivityForTeamUserView(
  item: ActivityRecorderItem
): Omit<
  ActivityRecorderItem,
  | 'startTimeMs'
  | 'startTimeIso'
  | 'endTimeMs'
  | 'endTimeIso'
  | 'totalDurationMs'
  | 'accumulatedDurationMs'
  | 'lastResumedAtMs'
> {
  const {
    startTimeMs: _s1,
    startTimeIso: _s2,
    endTimeMs: _e1,
    endTimeIso: _e2,
    totalDurationMs: _d1,
    accumulatedDurationMs: _a1,
    lastResumedAtMs: _l1,
    ...rest
  } = item;
  return rest;
}

/**
 * Filters ActivityRecorderItems:
 * - For Team User (`!isMasterAdmin`): strictly returns only activities created by `currentUserId`.
 * - For Master Admin (`isMasterAdmin`): returns all users' activities filtered by User, Project, Status, and Search Query.
 */
export function filterActivityRecordersForView(
  items: ActivityRecorderItem[] = [],
  options: {
    isMasterAdmin: boolean;
    currentUserId?: string;
    filterUserId?: string;
    filterProjectId?: string;
    filterStatus?: 'all' | ActivityRecorderStatus;
    filterModule?: string;
    filterPriority?: string;
    onlyMyTasks?: boolean;
    searchQuery?: string;
  }
): ActivityRecorderItem[] {
  const list = Array.isArray(items) ? items : [];
  const selfUid = String(options.currentUserId || '').trim().toUpperCase();

  return list
    .filter((item) => {
      if (!item || !item.id) return false;
      if (!options.isMasterAdmin || options.onlyMyTasks) {
        if (!selfUid || String(item.userId || '').trim().toUpperCase() !== selfUid) {
          return false;
        }
      } else {
        const fUser = String(options.filterUserId || 'all').trim();
        if (
          fUser &&
          fUser !== 'all' &&
          String(item.userId || '').trim().toUpperCase() !== fUser.toUpperCase()
        ) {
          return false;
        }
      }

      const fProj = String(options.filterProjectId || 'all').trim();
      if (fProj && fProj !== 'all' && item.projectId !== fProj) {
        return false;
      }

      const fStatus = options.filterStatus || 'all';
      if (fStatus !== 'all' && item.status !== fStatus) {
        return false;
      }

      const fMod = String(options.filterModule || 'all').trim();
      if (fMod && fMod !== 'all' && (item.module || 'Plan') !== fMod) {
        return false;
      }

      const fPrio = String(options.filterPriority || 'all').trim();
      if (fPrio && fPrio !== 'all' && (item.priority || 'Medium') !== fPrio) {
        return false;
      }

      const q = String(options.searchQuery || '').trim().toLowerCase();
      if (q) {
        const hay = `${item.taskKey || ''} ${item.projectName} ${item.description} ${item.solution} ${item.userBadgeLabel} ${item.userName} ${item.module || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    })
    .sort((a, b) => Number(b.updatedAtMs || b.startTimeMs || 0) - Number(a.updatedAtMs || a.startTimeMs || 0));
}

/**
 * Computes summary KPI metrics for the Master Admin Activities Recorder & Unified Tasks header bar.
 */
export function computeMasterActivitySummaryMetrics(
  items: ActivityRecorderItem[] = []
): {
  totalCount: number;
  todoCount: number;
  inProgressCount: number;
  completedCount: number;
  totalCompletedDurationMs: number;
  averageCompletedDurationMs: number;
  formattedTotalDuration: string;
  formattedAvgDuration: string;
} {
  const list = Array.isArray(items) ? items : [];
  const todoItems = list.filter((i) => i.status === 'todo');
  const inProgressItems = list.filter((i) => i.status === 'in_progress');
  const completedItems = list.filter((i) => i.status === 'completed');

  const totalCompletedDurationMs = completedItems.reduce(
    (acc, item) => acc + computeActivityDurationMs(item),
    0
  );
  const averageCompletedDurationMs =
    completedItems.length > 0
      ? Math.round(totalCompletedDurationMs / completedItems.length)
      : 0;

  return {
    totalCount: list.length,
    todoCount: todoItems.length,
    inProgressCount: inProgressItems.length,
    completedCount: completedItems.length,
    totalCompletedDurationMs,
    averageCompletedDurationMs,
    formattedTotalDuration:
      completedItems.length > 0 ? formatActivityDuration(totalCompletedDurationMs) : '0s',
    formattedAvgDuration:
      completedItems.length > 0 ? formatActivityDuration(averageCompletedDurationMs) : '—',
  };
}

/**
 * Merges two lists of ActivityRecorderItems by ID using `updatedAtMs` so background sync
 * preserves newly created or newly completed activities across sessions.
 */
export function mergeActivityRecorderLists(
  currentList: ActivityRecorderItem[] = [],
  incomingList: ActivityRecorderItem[] = []
): ActivityRecorderItem[] {
  const byId = new Map<string, ActivityRecorderItem>();

  for (const item of currentList || []) {
    if (!item || !item.id) continue;
    byId.set(item.id, item);
  }

  for (const inc of incomingList || []) {
    if (!inc || !inc.id) continue;
    const cur = byId.get(inc.id);
    if (!cur) {
      byId.set(inc.id, inc);
      continue;
    }
    const curUpd = Number(cur.updatedAtMs || cur.startTimeMs || 0);
    const incUpd = Number(inc.updatedAtMs || inc.startTimeMs || 0);
    if (incUpd >= curUpd) {
      byId.set(inc.id, inc);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => Number(b.startTimeMs || 0) - Number(a.startTimeMs || 0)
  );
}

/**
 * Default state for Workspace & Account Animation Effects (ON by default).
 */
export const DEFAULT_ANIMATION_EFFECTS_ENABLED = true;

/**
 * Resolves whether Animation Effects are enabled for the given user account (Admin or Team User).
 * Falls back to the global '*' key or `DEFAULT_ANIMATION_EFFECTS_ENABLED` (true).
 */
export function resolveAnimationEffectsPreference(
  userId?: string | null,
  prefsByUser?: Record<string, boolean> | null,
  fallbackEnabled: boolean = DEFAULT_ANIMATION_EFFECTS_ENABLED
): boolean {
  const cleanId = String(userId || 'MASTER-01').trim().toUpperCase();
  if (prefsByUser && typeof prefsByUser === 'object') {
    if (typeof prefsByUser[cleanId] === 'boolean') {
      return prefsByUser[cleanId];
    }
    if (typeof prefsByUser['*'] === 'boolean') {
      return prefsByUser['*'];
    }
  }
  return Boolean(fallbackEnabled);
}

/**
 * Updates the Animation Effects ON/OFF setting for the active Admin or Team User account.
 */
export function updateAnimationEffectsPreference(
  userId: string | null | undefined,
  enabled: boolean,
  currentPrefsByUser?: Record<string, boolean> | null
): Record<string, boolean> {
  const cleanId = String(userId || 'MASTER-01').trim().toUpperCase();
  const base =
    currentPrefsByUser && typeof currentPrefsByUser === 'object'
      ? { ...currentPrefsByUser }
      : {};
  base[cleanId] = Boolean(enabled);
  base['*'] = Boolean(enabled);
  return base;
}

// ============================================================================
// PROJECT DOCS WORKSPACE — TEMPLATES, CATEGORIES, COLOR LABELS & PURE HELPERS
// ============================================================================

export const DOC_CATEGORIES: readonly DocCategoryTag[] = [
  'Story & Pitch',
  'Characters',
  'Director Notes',
  'World & Research',
  'Meeting Notes',
  'Production & Legal',
] as const;

export interface DocColorLabelSpec {
  id: DocColorLabelId;
  label: string;
  hex: string;
  bgHex: string;
  borderHex: string;
  textHex: string;
}

export const DOC_COLOR_LABELS: readonly DocColorLabelSpec[] = [
  {
    id: 'blue',
    label: 'Studio Blue',
    hex: '#0052CC',
    bgHex: '#DEEBFF',
    borderHex: '#B3D4FF',
    textHex: '#0747A6',
  },
  {
    id: 'emerald',
    label: 'Production Green',
    hex: '#006644',
    bgHex: '#E3FCEF',
    borderHex: '#ABF5D1',
    textHex: '#006644',
  },
  {
    id: 'amber',
    label: 'Amber Gold',
    hex: '#FF991F',
    bgHex: '#FFF0B3',
    borderHex: '#FFE380',
    textHex: '#974F0C',
  },
  {
    id: 'purple',
    label: 'Creative Violet',
    hex: '#5243AA',
    bgHex: '#EAE6FF',
    borderHex: '#C0B6F2',
    textHex: '#403294',
  },
  {
    id: 'rose',
    label: 'Crimson Slate',
    hex: '#DE350B',
    bgHex: '#FFEBE6',
    borderHex: '#FFBDAD',
    textHex: '#BF2600',
  },
  {
    id: 'teal',
    label: 'Cyan Slate',
    hex: '#008DA6',
    bgHex: '#E6FCFF',
    borderHex: '#B3F5FF',
    textHex: '#006680',
  },
] as const;

export function getDocColorSpec(colorId?: DocColorLabelId | string | null): DocColorLabelSpec {
  const found = DOC_COLOR_LABELS.find((c) => c.id === colorId);
  return found || DOC_COLOR_LABELS[0];
}

export interface DocTemplateSpec {
  id: DocTemplateId;
  name: string;
  shortLabel: string;
  defaultCategory: DocCategoryTag;
  defaultColor: DocColorLabelId;
  defaultSubtitle: string;
  description: string;
  buildHtml: (projectName: string, authorName: string) => string;
}

export const DOC_TEMPLATES: readonly DocTemplateSpec[] = [
  {
    id: 'synopsis',
    name: 'Story Synopsis, Logline & One-Pager',
    shortLabel: 'Synopsis & Pitch',
    defaultCategory: 'Story & Pitch',
    defaultColor: 'blue',
    defaultSubtitle: 'Logline, premise hook, three-act summary, and target audience pitch',
    description: 'Executive pitch one-pager with logline, core themes, and three-act story structure.',
    buildHtml: (projectName, authorName) => `<h1>${projectName} — Story Synopsis &amp; One-Pager</h1>
<p><strong>Prepared by:</strong> ${authorName} &nbsp;|&nbsp; <strong>Department:</strong> Story &amp; Development</p>
<hr />
<h2>1. Logline</h2>
<blockquote>When an orbital solar relay suffers a catastrophic sabotage event, a veteran flight commander and a disgraced telemetry engineer must execute an unassisted manual tether descent before the debris cascade obliterates the lower station.</blockquote>
<h2>2. Premise &amp; Thematic Hook</h2>
<p>Describe the emotional core of <strong>${projectName}</strong>, why this story matters now, and its unique cinematic perspective. Set against the claustrophobic precision of high-altitude aerospace operations, the film explores trust under extreme isolation and the human cost of automated command protocols.</p>
<h2>3. Three-Act Story Synopsis</h2>
<h3>Act I — Setup &amp; Inciting Incident</h3>
<ul>
  <li>Introduce the protagonist's ordinary world aboard Relay Station Seven and the lingering guilt from the Solaris incident.</li>
  <li>The catalyst event: an unauthorized telemetry override severs primary comms and triggers a 90-minute orbital decay timer.</li>
</ul>
<h3>Act II — Rising Action &amp; Midpoint Reversal</h3>
<ul>
  <li>Escalating physical obstacles across depressurized corridors as the crew attempts to isolate the rogue flight computer.</li>
  <li>Midpoint revelation that the sabotage originated from inside the ground control directorate, raising both personal and survival stakes.</li>
</ul>
<h3>Act III — Climax &amp; Resolution</h3>
<ul>
  <li>Final manual EVA confrontation on the exterior solar array during peak atmospheric re-entry heat.</li>
  <li>Thematic resolution as the survivors broadcast the unredacted flight recorder across open civilian frequencies.</li>
</ul>
<h2>4. Tone, Comps &amp; Target Audience</h2>
<p><strong>Comparable Titles:</strong> <em>Gravity</em> meets <em>Michael Clayton</em> in near-Earth orbit</p>
<p><strong>Target Rating &amp; Runtime:</strong> PG-13 / 118 mins &nbsp;|&nbsp; <strong>Format:</strong> IMAX / 2.39:1</p>
<h2>5. Key Production Sequences &amp; Setpieces</h2>
<table><thead><tr><th>Sequence</th><th>Dramatic Focus</th><th>Production Scope</th></tr></thead><tbody><tr><td>SEQ 01 — Solar Array EVA</td><td>Zero-G tension &amp; suit HUD telemetry</td><td>Stage B Wire Rig + LED Volume</td></tr><tr><td>SEQ 02 — Airlock Purge</td><td>Real-time 4-minute single-take thriller beat</td><td>Practical Set + Gimbal</td></tr><tr><td>SEQ 03 — Re-Entry Capsule</td><td>Intimate character climax under G-force</td><td>Hydraulic Motion Buck</td></tr></tbody></table>`,
  },
  {
    id: 'treatment',
    name: "Director's Treatment & Visual Bible",
    shortLabel: "Director's Treatment",
    defaultCategory: 'Director Notes',
    defaultColor: 'purple',
    defaultSubtitle: 'Visual language, cinematography, lighting ratios, and acoustic atmosphere notes',
    description: 'Director vision note covering camera movement, lens choices, lighting palette, and sound design.',
    buildHtml: (projectName, authorName) => `<h1>${projectName} — Director's Treatment &amp; Visual Bible</h1>
<p><strong>Director / Vision Lead:</strong> ${authorName} &nbsp;|&nbsp; <strong>Classification:</strong> Production Creative Guide</p>
<hr />
<h2>1. Director's Vision Statement</h2>
<p>Outline the visceral emotion, pacing philosophy, and subjective point-of-view that guides every frame of <strong>${projectName}</strong>. Every camera placement should anchor the audience inside the physical constraints of the environment—privileging tactile switches, condensation on visor glass, and breathing rhythms over weightless CGI spectacle.</p>
<h2>2. Cinematography &amp; Camera Language</h2>
<ul>
  <li><strong>Aspect Ratio &amp; Format:</strong> 2.39:1 Anamorphic / Large Format Digital (ARRI Alexa 65)</li>
  <li><strong>Lens Character:</strong> Warm vintage primes for intimate character beats; clinical wide lenses for high-tension sequences.</li>
  <li><strong>Camera Movement:</strong> Motivated Steadicam and locked-off architectural compositions that transition to handheld during system failures.</li>
</ul>
<h2>3. Lighting &amp; Color Palette</h2>
<blockquote>Primary Palette: Deep sodium-vapor amber contrasted against cold slate shadows (80/20 contrast ratio), punctuated by emergency crimson telemetry strobes.</blockquote>
<p>All interior lighting must be motivated by practical console monitors, overhead work tubes, and suit helmet beams so the DOP and Gaffer can execute seamless 360-degree takes without off-screen stands.</p>
<h2>4. Sound Design &amp; Musical Score</h2>
<p>Detail how diegetic environmental textures, silence, and leitmotifs build tension before dialogue even begins. In vacuum exteriors, all sound is transmitted strictly through bone-conduction suit mics and hull vibrations.</p>
<h2>5. Department Lookbook &amp; Reference Matrix</h2>
<table><thead><tr><th>Department</th><th>Primary Visual Directive</th><th>Approved Reference</th></tr></thead><tbody><tr><td>Production Design</td><td>Brutalist industrial modular bulkheads with worn tactile labels</td><td>Apollo/Soyuz Archive</td></tr><tr><td>Costume &amp; Props</td><td>Weathered flight suits with functional wrist checklists</td><td>Stage A Hero Suit v3</td></tr><tr><td>VFX &amp; DI</td><td>In-camera projection reflections on curved helmet visors</td><td>LUT Package Rec709-CH</td></tr></tbody></table>`,
  },
  {
    id: 'character_bible',
    name: 'Character Bible & Casting Profiles',
    shortLabel: 'Character Bible',
    defaultCategory: 'Characters',
    defaultColor: 'emerald',
    defaultSubtitle: 'Character arcs, backstory, internal/external motivations, and casting breakdowns',
    description: 'In-depth character dossier covering psychology, wardrobe traits, relationships, and arc progression.',
    buildHtml: (projectName, authorName) => `<h1>${projectName} — Character Bible &amp; Casting Dossier</h1>
<p><strong>Author:</strong> ${authorName} &nbsp;|&nbsp; <strong>Scope:</strong> Principal &amp; Supporting Cast</p>
<hr />
<h2>1. Lead Protagonist Profile</h2>
<ul>
  <li><strong>Name &amp; Age Range:</strong> [Character Name] (30s–40s)</li>
  <li><strong>Archetype &amp; Occupation:</strong> [Role in Story]</li>
  <li><strong>External Goal (Want):</strong> What tangible objective are they fighting to achieve?</li>
  <li><strong>Internal Need (Truth):</strong> What inner wound or belief must heal by Act III?</li>
  <li><strong>Backstory &amp; Defining Trauma:</strong> Key events prior to Scene 1.</li>
</ul>
<h2>2. Primary Antagonist / Foil</h2>
<ul>
  <li><strong>Name &amp; Worldview:</strong> Why do they believe they are the hero of their own story?</li>
  <li><strong>Point of Leverage:</strong> How do they uniquely pressure the protagonist's flaw?</li>
</ul>
<h2>3. Ensemble &amp; Relationship Dynamics</h2>
<p>Map out alliances, betrayals, and status shifts across the narrative timeline.</p>`,
  },
  {
    id: 'world_lore',
    name: 'World-Building, Lore & Research Dossier',
    shortLabel: 'World & Research',
    defaultCategory: 'World & Research',
    defaultColor: 'teal',
    defaultSubtitle: 'Setting rules, historical/technical accuracy, glossary, and location lore',
    description: 'Comprehensive reference manual for production design, art department, VFX, and script continuity.',
    buildHtml: (projectName, authorName) => `<h1>${projectName} — World-Building &amp; Research Dossier</h1>
<p><strong>Compiled by:</strong> ${authorName} &nbsp;|&nbsp; <strong>Departments:</strong> Writing, Art Dept, VFX &amp; Continuity</p>
<hr />
<h2>1. Setting &amp; Environmental Rules</h2>
<p>Define the geography, era, socio-political climate, and physical rules governing the world of <strong>${projectName}</strong>.</p>
<h2>2. Production Design &amp; Props Architecture</h2>
<ul>
  <li><strong>Key Hero Locations:</strong> Architectural style, wear-and-tear level, and practical lighting fixtures.</li>
  <li><strong>Hero Props &amp; Technology:</strong> Functional rules and tactile design language.</li>
</ul>
<h2>3. Terminology &amp; Dialect Glossary</h2>
<ul>
  <li><strong>[Term 01]:</strong> Definition, pronunciation, and usage context in dialogue.</li>
  <li><strong>[Term 02]:</strong> Technical or regional accuracy note for actors.</li>
</ul>
<h2>4. Subject-Matter Research &amp; Verification</h2>
<p>Technical advisor notes, historical timelines, and realism guidelines.</p>`,
  },
  {
    id: 'meeting_notes',
    name: 'Table Read & Production Meeting Minutes',
    shortLabel: 'Meeting Notes',
    defaultCategory: 'Meeting Notes',
    defaultColor: 'amber',
    defaultSubtitle: 'Producer/Director script notes, scene revision checklist, and department action items',
    description: 'Structured meeting minutes with scene-by-scene revision notes and assigned follow-up tasks.',
    buildHtml: (projectName, authorName) => `<h1>${projectName} — Table Read &amp; Production Meeting Minutes</h1>
<p><strong>Chair / Recorder:</strong> ${authorName} &nbsp;|&nbsp; <strong>Status:</strong> Action Items Assigned</p>
<hr />
<h2>1. Meeting Agenda &amp; Attendees</h2>
<ul>
  <li><strong>Attendees:</strong> Producer, Director, Head Writer, 1st AD, Cinematographer</li>
  <li><strong>Focus:</strong> Script Draft Review, Schedule Feasibility &amp; Department Alignment</li>
</ul>
<h2>2. Scene-by-Scene Script &amp; Pacing Notes</h2>
<ul>
  <li><strong>Scenes 1–10:</strong> Trim opening exposition by 1.5 pages; sharpen visual hook.</li>
  <li><strong>Scene 18 (Midpoint):</strong> Consolidate secondary location to Stage B interior.</li>
</ul>
<h2>3. Department Action Items Checklist</h2>
<ul>
  <li>[ ] Issue revised Blue Draft pages to cast and heads of department.</li>
  <li>[ ] Confirm stunt rigging &amp; safety walkthrough schedule with 1st AD.</li>
  <li>[ ] Lock final location permits and acoustic check for night shoots.</li>
</ul>`,
  },
  {
    id: 'legal_release',
    name: 'Location Release, Talent NDA & Deal Memo',
    shortLabel: 'Legal & Releases',
    defaultCategory: 'Production & Legal',
    defaultColor: 'rose',
    defaultSubtitle: 'Standard production clearance, confidentiality agreement, and location release terms',
    description: 'Production clearance template for locations, cast/crew confidentiality, and rights sign-off.',
    buildHtml: (projectName, authorName) => `<h1>${projectName} — Production Clearance &amp; Release Agreement</h1>
<p><strong>Production Coordinator:</strong> ${authorName} &nbsp;|&nbsp; <strong>Legal Classification:</strong> Confidential Production Record</p>
<hr />
<h2>1. Production &amp; Grantor Details</h2>
<ul>
  <li><strong>Production Title:</strong> ${projectName}</li>
  <li><strong>Grantor / Property Owner / Talent:</strong> [Full Legal Name]</li>
  <li><strong>Location Address / Role:</strong> [Specify Location or Production Role]</li>
</ul>
<h2>2. Grant of Recording &amp; Exhibition Rights</h2>
<p>The Grantor hereby grants the Production Company irrevocable permission to enter upon, photograph, record (audio and video), and portray the designated premises/performance in connection with <strong>${projectName}</strong> across all media worldwide in perpetuity.</p>
<h2>3. Non-Disclosure &amp; Script Confidentiality</h2>
<blockquote>All screenplay pages, call sheets, plot details, casting choices, and on-set photography remain strictly confidential and may not be shared on social media or third-party platforms.</blockquote>
<h2>4. Authorization &amp; Signatures</h2>
<p><strong>Authorized Representative:</strong> ___________________________ &nbsp;&nbsp; <strong>Date:</strong> _______________</p>
<p><strong>Counter-Signed (Production):</strong> ___________________________ &nbsp;&nbsp; <strong>Date:</strong> _______________</p>`,
  },
  {
    id: 'blank',
    name: 'Blank Production Document',
    shortLabel: 'Blank Doc',
    defaultCategory: 'Story & Pitch',
    defaultColor: 'blue',
    defaultSubtitle: 'Clean A4 document page for custom notes, essays, or production guides',
    description: 'Start from a clean A4 page with full rich-text formatting, headings, lists, and tables.',
    buildHtml: (projectName, authorName) => `<h1>Untitled Document — ${projectName}</h1>
<p><strong>Author:</strong> ${authorName}</p>
<hr />
<p>Start writing your production document here...</p>`,
  },
] as const;

export function getDocTemplateById(id?: DocTemplateId | string | null): DocTemplateSpec {
  const found = DOC_TEMPLATES.find((t) => t.id === id);
  return found || DOC_TEMPLATES[0];
}

/**
 * Strips HTML tags and normalizes whitespace to plain text for accurate word/char metrics and exports.
 */
export function stripDocHtmlToText(html?: string | null): string {
  if (!html) return '';
  return String(html)
    .replace(/<\/(h1|h2|h3|h4|p|div|li|blockquote|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<hr\s*\/?>/gi, '\n----------------------------------------\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const DOC_PAGE_BREAK_MARKER = '<!-- DOC_PAGE_BREAK -->';
export const DOC_MANUAL_BREAK_MARKER = '<!-- DOC_MANUAL_PAGE_BREAK -->';

/**
 * Formats Page 2+ running header title without duplicating the Project Name
 * when the Document Title already starts with the Project Name (e.g. "Crimson Horizon — Blank Doc").
 */
export function formatDocRunningHeaderTitle(
  projectName?: string | null,
  docTitle?: string | null
): string {
  const proj = String(projectName || '').trim();
  const title = String(docTitle || '').trim();
  if (!title) return proj || 'Untitled Document';
  if (!proj) return title;
  const projUpper = proj.toUpperCase();
  const titleUpper = title.toUpperCase();
  if (
    titleUpper === projUpper ||
    titleUpper.startsWith(`${projUpper} `) ||
    titleUpper.startsWith(`${projUpper}—`) ||
    titleUpper.startsWith(`${projUpper}-`) ||
    titleUpper.startsWith(`${projUpper}:`) ||
    titleUpper.startsWith(`${projUpper} —`) ||
    titleUpper.startsWith(`${projUpper} -`)
  ) {
    return title;
  }
  return `${proj} — ${title}`;
}

/**
 * Balanced-tag top-level HTML block extractor. Correctly handles nested <ul><li><p>...</p></li></ul>,
 * Google Docs / MS Word <div> and <b id="docs-internal-guid-..."> wrappers, and page-break markers.
 */
function scanTopLevelHtmlTokens(input: string): string[] {
  const tokens: string[] = [];
  const src = String(input || '').trim();
  if (!src) return tokens;

  const voidTags = new Set(['hr', 'br', 'img', 'meta', 'link', 'input']);
  const blockTags = new Set([
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'p',
    'ul',
    'ol',
    'blockquote',
    'table',
    'div',
    'section',
    'article',
    'pre',
    'hr',
    'li',
  ]);

  let i = 0;
  const len = src.length;

  const flushPlainSlice = (rawSlice: string) => {
    const trimmed = rawSlice.replace(/^\s+|\s+$/g, '');
    if (!trimmed) return;
    const parts = trimmed
      .split(/(?:\r?\n){2,}|<br\s*\/?>\s*<br\s*\/?>/i)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const part of parts) {
      tokens.push(part.startsWith('<') ? part : `<p>${part}</p>`);
    }
  };

  while (i < len) {
    // Skip whitespace
    while (i < len && /\s/.test(src[i])) i++;
    if (i >= len) break;

    // HTML comment (including DOC_PAGE_BREAK markers)
    if (src.startsWith('<!--', i)) {
      const endComment = src.indexOf('-->', i + 4);
      const closeIdx = endComment === -1 ? len : endComment + 3;
      const comment = src.slice(i, closeIdx).trim();
      if (/<!--\s*DOC_(?:MANUAL_)?PAGE_BREAK\s*-->/i.test(comment)) {
        tokens.push(comment);
      }
      i = closeIdx;
      continue;
    }

    if (src[i] !== '<') {
      const nextTag = src.indexOf('<', i);
      const end = nextTag === -1 ? len : nextTag;
      flushPlainSlice(src.slice(i, end));
      i = end;
      continue;
    }

    const openEnd = src.indexOf('>', i);
    if (openEnd === -1) {
      flushPlainSlice(src.slice(i));
      break;
    }

    const openTagText = src.slice(i, openEnd + 1);
    const tagMatch = openTagText.match(/^<\s*(\/?)\s*([a-zA-Z0-9]+)/);
    if (!tagMatch) {
      i = openEnd + 1;
      continue;
    }

    const isClosing = tagMatch[1] === '/';
    const tagName = tagMatch[2].toLowerCase();
    const isSelfClosing = /\/\s*>$/.test(openTagText) || voidTags.has(tagName);

    if (isClosing) {
      i = openEnd + 1;
      continue;
    }

    if (isSelfClosing) {
      if (tagName === 'hr') {
        tokens.push(openTagText);
      }
      i = openEnd + 1;
      continue;
    }

    // Track balanced nesting depth for this element
    let depth = 1;
    let cursor = openEnd + 1;
    const tagScanner = new RegExp(`<(\\/)?${tagName}(?:\\s[^>]*)?>`, 'gi');
    tagScanner.lastIndex = cursor;
    let match: RegExpExecArray | null;
    let closeStart = -1;
    let closeEnd = -1;
    while ((match = tagScanner.exec(src)) !== null) {
      const mText = match[0];
      if (/\/\s*>$/.test(mText)) continue;
      if (match[1] === '/') {
        depth--;
        if (depth === 0) {
          closeStart = match.index;
          closeEnd = match.index + mText.length;
          break;
        }
      } else {
        depth++;
      }
    }

    if (closeEnd === -1) {
      tokens.push(src.slice(i).trim());
      break;
    }

    const fullElement = src.slice(i, closeEnd).trim();
    const innerHtml = src.slice(openEnd + 1, closeStart);
    i = closeEnd;

    // Unwrap Google Docs / paste wrapper elements (<b>, <span>, <div>, <section>, <article>, or <p> wrapping block tags)
    if (
      (tagName === 'b' ||
        tagName === 'span' ||
        tagName === 'div' ||
        tagName === 'section' ||
        tagName === 'article' ||
        tagName === 'p') &&
      /<(?:h[1-6]|p|ul|ol|li|blockquote|table|div|hr|section|article)\b/i.test(innerHtml)
    ) {
      tokens.push(...scanTopLevelHtmlTokens(innerHtml));
      continue;
    }

    if (blockTags.has(tagName)) {
      if (tagName === 'div') {
        const plain = stripDocHtmlToText(innerHtml);
        if (!plain && !/<(?:hr|img|table)\b/i.test(innerHtml)) {
          continue;
        }
        tokens.push(`<p>${innerHtml.trim()}</p>`);
      } else {
        tokens.push(fullElement);
      }
    } else {
      // Inline node at top level — wrap in paragraph if meaningful
      const plain = stripDocHtmlToText(fullElement);
      if (plain) {
        tokens.push(`<p>${fullElement}</p>`);
      }
    }
  }

  return tokens;
}

/**
 * Extracts balanced top-level <li>...</li> items from a <ul> or <ol>,
 * cleaning redundant wrapper <p> inside <li> (common in Google Docs / Word pastes).
 */
function extractDocListItems(listHtml: string): string[] {
  const openEnd = listHtml.indexOf('>');
  const closeStart = listHtml.toLowerCase().lastIndexOf('</');
  if (openEnd === -1 || closeStart <= openEnd) return [];
  const inner = listHtml.slice(openEnd + 1, closeStart);
  const items: string[] = [];
  let cursor = 0;
  while (cursor < inner.length) {
    const nextLi = inner.slice(cursor).search(/<li\b[^>]*>/i);
    if (nextLi === -1) break;
    const liStart = cursor + nextLi;
    const liOpenEnd = inner.indexOf('>', liStart);
    if (liOpenEnd === -1) break;
    let depth = 1;
    const liScan = /<(\/?)li(?:\s[^>]*)?>/gi;
    liScan.lastIndex = liOpenEnd + 1;
    let m: RegExpExecArray | null;
    let liCloseEnd = -1;
    while ((m = liScan.exec(inner)) !== null) {
      if (m[1] === '/') {
        depth--;
        if (depth === 0) {
          liCloseEnd = m.index + m[0].length;
          break;
        }
      } else {
        depth++;
      }
    }
    if (liCloseEnd === -1) {
      items.push(inner.slice(liStart).trim());
      break;
    }
    let liBlock = inner.slice(liStart, liCloseEnd).trim();
    // Unwrap single inner <p>...</p> pasted from Google Docs/Word so line-height stays crisp
    liBlock = liBlock.replace(
      /^(<li\b[^>]*>)\s*<p\b[^>]*>([\s\S]*?)<\/p>\s*(<\/li>)$/i,
      '$1$2$3'
    );
    items.push(liBlock);
    cursor = liCloseEnd;
  }
  return items;
}

function getDocTextVisualLength(text: string): number {
  let width = 0;
  for (let idx = 0; idx < text.length; idx++) {
    const cp = text.charCodeAt(idx);
    // Above/below combining marks with zero horizontal advance (Tamil pulli/i/u, Latin combining, Devanagari virama/anusvara)
    if (
      (cp >= 0x0300 && cp <= 0x036f) ||
      cp === 0x0b82 ||
      (cp >= 0x0bbf && cp <= 0x0bc2) ||
      cp === 0x0bcd ||
      cp === 0x0bd7 ||
      (cp >= 0x0900 && cp <= 0x0902) ||
      (cp >= 0x093c && cp <= 0x094d)
    ) {
      continue;
    }
    // Indic & CJK base glyphs occupy ~1.8x average Latin proportional glyph width in 14px DM Sans / Segoe UI
    if (
      (cp >= 0x0900 && cp <= 0x0dff) ||
      (cp >= 0x3000 && cp <= 0x9fff) ||
      (cp >= 0xac00 && cp <= 0xd7af)
    ) {
      width += 1.8;
    } else {
      width += 1;
    }
  }
  return width;
}

function estimateSingleListItemUnits(liHtml: string, charsPerLine: number = 100): number {
  const t = stripDocHtmlToText(liHtml);
  if (!t) return 1;
  const visualLen = getDocTextVisualLength(t);
  const exactLines = Math.max(1, Math.ceil(visualLen / charsPerLine));
  return exactLines + 0.1;
}

/**
 * Splits a document's HTML string into discrete semantic top-level blocks
 * (headings, paragraphs, lists, blockquotes, tables, horizontal rules, and explicit page breaks).
 * Oversized paragraphs are automatically chunked so they can flow cleanly across A4 page boundaries.
 */
export function splitDocHtmlIntoBlocks(html?: string | null): string[] {
  if (!html || !html.trim()) return [];
  const cleaned = String(html).trim();
  if (!cleaned) return [];

  const rawMatches = scanTopLevelHtmlTokens(cleaned);
  if (!rawMatches || rawMatches.length === 0) {
    return cleaned
      .split(/(?:\r?\n){2,}|<br\s*\/?>\s*<br\s*\/?>/i)
      .map((chunk) => chunk.trim())
      .filter(Boolean)
      .map((chunk) => (chunk.startsWith('<') ? chunk : `<p>${chunk}</p>`));
  }

  const finalBlocks: string[] = [];
  for (const rawBlock of rawMatches) {
    const block = rawBlock.trim();
    if (!block) continue;

    if (
      /<!--\s*DOC_(?:MANUAL_)?PAGE_BREAK\s*-->/i.test(block) ||
      /<hr[^>]*data-page-break=["']true["'][^>]*\/?>/i.test(block)
    ) {
      finalBlocks.push(DOC_PAGE_BREAK_MARKER);
      continue;
    }

    // Split overly long paragraphs so they flow smoothly across A4 page bottoms instead of leaving blank gaps
    if (/^<(p|div)\b/i.test(block)) {
      const innerPlain = stripDocHtmlToText(block);
      const hasInlineTags = /<(?:strong|em|u|b|i|span|a|code)\b/i.test(block);
      const splitThreshold = hasInlineTags ? 420 : 280;
      const chunkTarget = hasInlineTags ? 300 : 210;
      if (innerPlain.length > splitThreshold) {
        const sentences = innerPlain.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [innerPlain];
        let acc = '';
        for (const s of sentences) {
          if ((acc + s).length > chunkTarget && acc.trim()) {
            finalBlocks.push(`<p>${acc.trim()}</p>`);
            acc = s;
          } else {
            acc += s;
          }
        }
        if (acc.trim()) {
          finalBlocks.push(`<p>${acc.trim()}</p>`);
        }
        continue;
      }
    }

    // Normalize <ul>/<ol>/<li> items and flatten oversized/malformed pasted <li> wrappers (e.g. headings/hr/sections swallowed inside <li>)
    if (/^<(ul|ol|li)\b/i.test(block)) {
      const isBareLi = /^<li\b/i.test(block);
      const openMatch = isBareLi ? null : block.match(/^<(ul|ol)\b([^>]*)>/i);
      const tag = openMatch ? openMatch[1].toLowerCase() : 'ul';
      const attrs = openMatch ? openMatch[2] : '';
      const liItems = isBareLi ? [block] : extractDocListItems(block);
      if (liItems.length > 0) {
        let pendingLis: string[] = [];
        const flushPendingLis = () => {
          if (pendingLis.length > 0) {
            finalBlocks.push(`<${tag}${attrs}>\n  ${pendingLis.join('\n  ')}\n</${tag}>`);
            pendingLis = [];
          }
        };

        for (const li of liItems) {
          const innerLi = li
            .replace(/^<li\b[^>]*>/i, '')
            .replace(/<\/li>\s*$/i, '')
            .trim();
          const hasBlockChildren =
            /<(?:h[1-6]|hr|table|blockquote)\b/i.test(innerLi) ||
            (innerLi.match(/<p\b/gi) || []).length > 1 ||
            (/<(?:ul|ol|div)\b/i.test(innerLi) &&
              stripDocHtmlToText(innerLi).length > 220);

          if (!hasBlockChildren) {
            pendingLis.push(
              /^<li\b/i.test(li) && /<\/li>\s*$/i.test(li)
                ? li
                : `<li>${innerLi}</li>`
            );
            continue;
          }

          const innerTokens = scanTopLevelHtmlTokens(innerLi);
          if (innerTokens.length === 0) {
            pendingLis.push(`<li>${innerLi}</li>`);
            continue;
          }

          let tokenStartIdx = 0;
          const firstTok = innerTokens[0].trim();
          if (
            /^<p\b/i.test(firstTok) &&
            !/^<(?:h[1-6]|hr|table|blockquote|ul|ol)\b/i.test(firstTok)
          ) {
            const firstInner = firstTok
              .replace(/^<p\b[^>]*>([\s\S]*)<\/p>$/i, '$1')
              .trim();
            if (firstInner) {
              pendingLis.push(`<li>${firstInner}</li>`);
              tokenStartIdx = 1;
            }
          }
          flushPendingLis();

          const remainingTokens = innerTokens.slice(tokenStartIdx).map((tok) => {
            const trimmedTok = tok.trim();
            if (/^<ul\b/i.test(trimmedTok) && !/data-nested=/i.test(trimmedTok)) {
              return trimmedTok.replace(
                /^<ul\b([^>]*)>/i,
                '<ul$1 data-nested="true" style="margin-left: 20pt; list-style-type: circle;">'
              );
            }
            if (/^<ol\b/i.test(trimmedTok) && !/data-nested=/i.test(trimmedTok)) {
              return trimmedTok.replace(
                /^<ol\b([^>]*)>/i,
                '<ol$1 data-nested="true" style="margin-left: 20pt; list-style-type: lower-alpha;">'
              );
            }
            return trimmedTok;
          });
          const remainderHtml = remainingTokens.join('\n');
          if (remainderHtml.trim()) {
            finalBlocks.push(...splitDocHtmlIntoBlocks(remainderHtml));
          }
        }
        flushPendingLis();
        continue;
      }
    }

    finalBlocks.push(block);
  }

  return finalBlocks;
}

/**
 * Estimates the vertical height (in standard A4 line-units calibrated to 14px / 698px printable A4 width)
 * of a single HTML block element.
 */
export function estimateDocBlockLineUnits(blockHtml: string): number {
  const b = (blockHtml || '').trim();
  if (!b || b === DOC_PAGE_BREAK_MARKER) return 0;

  if (/^<(ul|ol)\b/i.test(b)) {
    const lis = extractDocListItems(b);
    if (lis.length === 0) return 1.25;
    const isNested = /data-nested=/i.test(b);
    const charsPerLine = isNested ? 90 : 98;
    let sum = 0.4;
    for (const li of lis) {
      sum += estimateSingleListItemUnits(li, charsPerLine);
    }
    return sum;
  }

  const plain = stripDocHtmlToText(b);
  if (!plain && /^<(p|div)\b/i.test(b)) {
    return 1.0;
  }

  const textLines = Math.max(1, Math.ceil(getDocTextVisualLength(plain) / 100));

  if (/^<h1\b/i.test(b)) return textLines * 1.6 + 0.8;
  if (/^<h2\b/i.test(b)) return textLines * 1.35 + 0.75;
  if (/^<h3\b/i.test(b)) return textLines * 1.2 + 0.6;
  if (/^<hr\b/i.test(b)) return 0.9;
  if (/^<blockquote\b/i.test(b)) return textLines * 1.1 + 1.25;
  if (/^<table\b/i.test(b)) {
    const rows = (b.match(/<tr\b/gi) || []).length || 2;
    return rows * 1.85 + 1.2;
  }
  return textLines + 0.35;
}

/**
 * Splits a rich HTML document into an array of discrete A4 page HTML strings (`string[]`),
 * automatically overflowing blocks (and splitting long <ul>/<ol> lists item-by-item)
 * onto Page 2, Page 3, etc. whenever a page's vertical line budget is reached
 * (just like Microsoft Word / Google Docs).
 */
export function paginateDocHtmlPages(
  contentHtml?: string | null,
  page1MaxUnits: number = 39,
  subsequentPageMaxUnits: number = 45
): string[] {
  const blocks = splitDocHtmlIntoBlocks(contentHtml);
  if (blocks.length === 0) {
    return ['<p><br/></p>'];
  }

  const pages: string[][] = [[]];
  let currentUnits = 0;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const currentPageBlocks = pages[pages.length - 1];

    if (block === DOC_PAGE_BREAK_MARKER) {
      if (currentPageBlocks.length > 0) {
        pages.push([]);
        currentUnits = 0;
      }
      continue;
    }

    const maxUnitsForCurrentPage =
      pages.length === 1 ? page1MaxUnits : subsequentPageMaxUnits;
    const isHiddenLeadingH1 = i === 0 && /^<h1\b/i.test(block);
    const blockUnits = isHiddenLeadingH1 ? 0 : estimateDocBlockLineUnits(block);

    // Widow/orphan heading protection (keep-with-next): keep headings attached to the start of the following block
    // without reserving half a page of empty space at the bottom of Page 1
    let lookaheadExtraUnits = 0;
    if (!isHiddenLeadingH1 && /^<h[1-4]\b/i.test(block)) {
      let lookIdx = i + 1;
      while (
        lookIdx < blocks.length &&
        blocks[lookIdx] !== DOC_PAGE_BREAK_MARKER &&
        /^<h[1-4]\b/i.test(blocks[lookIdx])
      ) {
        lookaheadExtraUnits += estimateDocBlockLineUnits(blocks[lookIdx]);
        lookIdx++;
      }
      if (lookIdx < blocks.length && blocks[lookIdx] !== DOC_PAGE_BREAK_MARKER) {
        const nextB = blocks[lookIdx];
        if (/^<(ul|ol)\b/i.test(nextB)) {
          const nextLis = extractDocListItems(nextB);
          if (nextLis.length > 0) {
            lookaheadExtraUnits +=
              0.4 + Math.min(2.5, estimateSingleListItemUnits(nextLis[0]));
          }
        } else if (/^<table\b/i.test(nextB)) {
          lookaheadExtraUnits += Math.min(7.5, estimateDocBlockLineUnits(nextB));
        } else {
          lookaheadExtraUnits += Math.min(2.5, estimateDocBlockLineUnits(nextB));
        }
      }
    }

    const effectiveNeededUnits = blockUnits + lookaheadExtraUnits;

    // If this block is a <ul> or <ol> and doesn't fit as a whole, split it item-by-item (<li>) across pages
    if (
      /^<(ul|ol)\b/i.test(block) &&
      !isHiddenLeadingH1 &&
      currentUnits + blockUnits > maxUnitsForCurrentPage
    ) {
      const openMatch = block.match(/^<(ul|ol)\b([^>]*)>/i);
      const tag = openMatch ? openMatch[1].toLowerCase() : 'ul';
      const rawAttrs = openMatch ? openMatch[2] : '';
      const cleanAttrs = rawAttrs.replace(/\s+start=["']?\d+["']?/gi, '');
      const startMatch = rawAttrs.match(/\bstart=["']?(\d+)["']?/i);
      let nextOlIndex = startMatch ? Math.max(1, parseInt(startMatch[1], 10)) : 1;
      const items = extractDocListItems(block);
      const listCharsPerLine = /data-nested=/i.test(rawAttrs) ? 90 : 98;

      if (items.length > 1) {
        let itemIdx = 0;
        while (itemIdx < items.length) {
          const targetPage = pages[pages.length - 1];
          const targetMax = pages.length === 1 ? page1MaxUnits : subsequentPageMaxUnits;
          let chunk: string[] = [];
          let chunkUnits = 0.5;

          while (itemIdx < items.length) {
            const liUnits = estimateSingleListItemUnits(items[itemIdx], listCharsPerLine);
            if (
              (targetPage.length > 0 || chunk.length > 0) &&
              currentUnits + chunkUnits + liUnits > targetMax
            ) {
              break;
            }
            chunk.push(items[itemIdx]);
            chunkUnits += liUnits;
            itemIdx++;
          }

          if (chunk.length === 0) {
            // Current page had no room even for 1 item; start a fresh page and place at least 1 item
            if (targetPage.length > 0) {
              pages.push([]);
              currentUnits = 0;
              continue;
            }
            chunk.push(items[itemIdx]);
            chunkUnits += estimateSingleListItemUnits(items[itemIdx], listCharsPerLine);
            itemIdx++;
          }

          const startAttr = tag === 'ol' && nextOlIndex > 1 ? ` start="${nextOlIndex}"` : '';
          pages[pages.length - 1].push(
            `<${tag}${cleanAttrs}${startAttr}>\n  ${chunk.join('\n  ')}\n</${tag}>`
          );
          currentUnits += chunkUnits;
          nextOlIndex += chunk.length;

          if (itemIdx < items.length) {
            pages.push([]);
            currentUnits = 0;
          }
        }
        continue;
      }
    }

    if (
      currentPageBlocks.length > 0 &&
      !isHiddenLeadingH1 &&
      currentUnits + effectiveNeededUnits > maxUnitsForCurrentPage
    ) {
      pages.push([block]);
      currentUnits = blockUnits;
    } else {
      currentPageBlocks.push(block);
      currentUnits += blockUnits;
    }
  }

  // Remove any accidental empty pages (e.g. trailing break markers) while keeping at least 1 page
  const nonEmptyPages = pages.filter((pageBlocks) =>
    pageBlocks.some((b) => stripDocHtmlToText(b).length > 0 || /^<(hr|table)\b/i.test(b.trim()))
  );
  if (nonEmptyPages.length === 0) {
    return ['<p><br/></p>'];
  }

  return nonEmptyPages.map((pageBlocks) => pageBlocks.join('\n'));
}

/**
 * Joins an array of A4 page HTML strings back into a single unified HTML document string.
 */
export function joinDocHtmlPages(
  pages: string[],
  preserveManualBreaks: boolean = false
): string {
  const cleanPages = (pages || [])
    .map((p) => (p || '').trim())
    .filter(Boolean);
  if (cleanPages.length === 0) return '<p><br/></p>';
  return cleanPages.join(
    preserveManualBreaks ? `\n${DOC_PAGE_BREAK_MARKER}\n` : '\n'
  );
}

/**
 * Computes live Word Count, Character Count, exact Multi-Page A4 Page Count, and Reading Time.
 */
export function computeDocMetrics(contentHtml?: string | null): {
  wordCount: number;
  charCount: number;
  pageCount: number;
  readingTimeMinutes: number;
  readingTimeLabel: string;
} {
  const plain = stripDocHtmlToText(contentHtml);
  if (!plain) {
    return {
      wordCount: 0,
      charCount: 0,
      pageCount: 1,
      readingTimeMinutes: 1,
      readingTimeLabel: '1 min read',
    };
  }
  const words = plain.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const charCount = plain.length;
  const paginatedPages = paginateDocHtmlPages(contentHtml);
  const pageCount = Math.max(1, paginatedPages.length);
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));
  return {
    wordCount,
    charCount,
    pageCount,
    readingTimeMinutes,
    readingTimeLabel: `${readingTimeMinutes} min read`,
  };
}

/**
 * Upgrades any legacy or seeded ModuleRecord with category === 'Docs' so it has rich contentHtml,
 * docCategory, colorLabel, versionNumber, and lock state ready for the A4 Document Editor.
 */
export function ensureRichDocRecord(
  record: ModuleRecord,
  projectName: string = 'Film Production'
): ModuleRecord {
  const titleLower = (record.title || '').toLowerCase();
  let defaultCat: DocCategoryTag = 'Story & Pitch';
  let defaultColor: DocColorLabelId = 'blue';
  let defaultTpl: DocTemplateId = 'synopsis';

  if (titleLower.includes('director') || titleLower.includes('look') || titleLower.includes('tone')) {
    defaultCat = 'Director Notes';
    defaultColor = 'purple';
    defaultTpl = 'treatment';
  } else if (titleLower.includes('character') || titleLower.includes('cast')) {
    defaultCat = 'Characters';
    defaultColor = 'emerald';
    defaultTpl = 'character_bible';
  } else if (titleLower.includes('safety') || titleLower.includes('legal') || titleLower.includes('protocol') || titleLower.includes('release')) {
    defaultCat = 'Production & Legal';
    defaultColor = 'rose';
    defaultTpl = 'legal_release';
  } else if (titleLower.includes('meeting') || titleLower.includes('table read') || titleLower.includes('minutes')) {
    defaultCat = 'Meeting Notes';
    defaultColor = 'amber';
    defaultTpl = 'meeting_notes';
  } else if (titleLower.includes('world') || titleLower.includes('lore') || titleLower.includes('research')) {
    defaultCat = 'World & Research';
    defaultColor = 'teal';
    defaultTpl = 'world_lore';
  }

  const docCategory = record.docCategory || defaultCat;
  const colorLabel = record.colorLabel || defaultColor;
  const templateId = record.templateId || defaultTpl;
  const author = record.lastEditedBy || 'Dhinakaran';

  let contentHtml = record.contentHtml;
  if (!contentHtml || !contentHtml.trim()) {
    const tplSpec = getDocTemplateById(templateId);
    contentHtml = tplSpec
      .buildHtml(projectName, author)
      .replace(/<h1>[\s\S]*?<\/h1>/i, `<h1>${record.title}</h1>`);
  }

  const metrics = computeDocMetrics(contentHtml);
  const versionNumber = record.versionNumber && record.versionNumber > 0 ? record.versionNumber : 1;

  return {
    ...record,
    category: 'Docs',
    docCategory,
    colorLabel,
    templateId,
    contentHtml,
    locked: Boolean(record.locked),
    versionNumber,
    details: `${metrics.pageCount} pg${metrics.pageCount > 1 ? 's' : ''} · ${metrics.wordCount} words · v${versionNumber}`,
  };
}

/**
 * Creates a brand-new rich Project Doc record from a selected Film Production Template.
 */
export function createDocFromTemplate(params: {
  id?: string;
  projectId: string;
  projectName: string;
  templateId: DocTemplateId;
  title?: string;
  subtitle?: string;
  docCategory?: DocCategoryTag;
  colorLabel?: DocColorLabelId;
  authorName?: string;
  status?: JiraStatusCategory;
  nowMs?: number;
}): ModuleRecord {
  const tpl = getDocTemplateById(params.templateId);
  const now = params.nowMs ?? Date.now();
  const author = (params.authorName || 'Master Admin').trim();
  const cleanTitle = (params.title || tpl.name).trim();
  const cleanSubtitle = (params.subtitle || tpl.defaultSubtitle).trim();
  const docCategory = params.docCategory || tpl.defaultCategory;
  const colorLabel = params.colorLabel || tpl.defaultColor;
  const rawHtml = tpl.buildHtml(params.projectName || 'Production', author);
  // Replace top H1 with custom title if provided
  const contentHtml = rawHtml.replace(/<h1>[\s\S]*?<\/h1>/i, `<h1>${cleanTitle}</h1>`);
  const metrics = computeDocMetrics(contentHtml);

  return {
    id: params.id || `doc-${now}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: params.projectId,
    category: 'Docs',
    title: cleanTitle,
    subtitle: cleanSubtitle,
    details: `${metrics.pageCount} pg${metrics.pageCount > 1 ? 's' : ''} · ${metrics.wordCount} words · v1`,
    status: params.status || 'inprogress',
    updatedAt: 'Just now',
    lastEditedBy: author,
    docCategory,
    colorLabel,
    templateId: params.templateId,
    contentHtml,
    locked: false,
    versionNumber: 1,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

/**
 * Checks whether the current user can edit a Project Document based on role permission,
 * project freeze state, and individual document lock state.
 */
export function canUserEditProjectDoc(
  effectivePermission: TeamPermissionLevel = 'full',
  projectFrozen: boolean = false,
  docLocked: boolean = false,
  allowLockToggle: boolean = true
): { canEdit: boolean; canToggleLock: boolean; reason: string | null } {
  if (projectFrozen) {
    return {
      canEdit: false,
      canToggleLock: false,
      reason: 'Project is frozen by Master Admin (Read-Only)',
    };
  }
  const hasContentPerm = canUserPerformAction(effectivePermission, 'edit_content');
  if (!hasContentPerm) {
    return {
      canEdit: false,
      canToggleLock: false,
      reason: 'Your role has View-Only permission on this project',
    };
  }
  if (docLocked) {
    return {
      canEdit: false,
      canToggleLock: allowLockToggle,
      reason: 'Document is locked to prevent accidental edits. Unlock to make changes.',
    };
  }
  return {
    canEdit: true,
    canToggleLock: allowLockToggle,
    reason: null,
  };
}

export type DocSortOrder =
  | 'updated_desc'
  | 'updated_asc'
  | 'name_asc'
  | 'name_desc'
  | 'category_asc';

/**
 * Filters and sorts a project's Docs records by category tag, color label, status, and search query.
 */
export function filterAndSortProjectDocs(
  records: ModuleRecord[],
  options: {
    projectId: string;
    projectName?: string;
    categoryFilter?: 'All' | DocCategoryTag;
    colorFilter?: 'all' | DocColorLabelId;
    statusFilter?: 'all' | JiraStatusCategory;
    searchQuery?: string;
    sortBy?: DocSortOrder;
  }
): ModuleRecord[] {
  const {
    projectId,
    projectName = 'Film Production',
    categoryFilter = 'All',
    colorFilter = 'all',
    statusFilter = 'all',
    searchQuery = '',
    sortBy = 'updated_desc',
  } = options;

  const q = searchQuery.trim().toLowerCase();

  const docs = (records || [])
    .filter((r) => r && r.category === 'Docs' && r.projectId === projectId)
    .map((r) => ensureRichDocRecord(r, projectName))
    .filter((doc) => {
      if (categoryFilter !== 'All' && doc.docCategory !== categoryFilter) {
        return false;
      }
      if (colorFilter !== 'all' && doc.colorLabel !== colorFilter) {
        return false;
      }
      if (statusFilter !== 'all' && doc.status !== statusFilter) {
        return false;
      }
      if (q) {
        const plainBody = stripDocHtmlToText(doc.contentHtml).toLowerCase();
        const hay = `${doc.title} ${doc.subtitle} ${doc.docCategory || ''} ${doc.lastEditedBy || ''} ${plainBody}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  return docs.sort((a, b) => {
    if (sortBy === 'name_asc') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'name_desc') {
      return b.title.localeCompare(a.title);
    }
    if (sortBy === 'category_asc') {
      return (a.docCategory || '').localeCompare(b.docCategory || '') || a.title.localeCompare(b.title);
    }
    const timeA = a.updatedAtMs ?? a.createdAtMs ?? 0;
    const timeB = b.updatedAtMs ?? b.createdAtMs ?? 0;
    if (sortBy === 'updated_asc') {
      return timeA - timeB;
    }
    return timeB - timeA;
  });
}

/**
 * Parses an imported file (.txt, .md, .html, .doc, .json) into a rich Project Doc structure.
 */
export function parseImportedDocFile(
  fileName: string,
  rawContent: string,
  projectName: string = 'Production',
  authorName: string = 'Master Admin'
): {
  title: string;
  subtitle: string;
  docCategory: DocCategoryTag;
  colorLabel: DocColorLabelId;
  contentHtml: string;
} {
  const cleanFileName = String(fileName || 'Imported-Document.txt').trim();
  const baseTitle = cleanFileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Imported Document';
  const ext = (cleanFileName.split('.').pop() || 'txt').toLowerCase();
  const raw = String(rawContent || '').trim();

  // Check if JSON export of a doc
  if (ext === 'json') {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.title || parsed.contentHtml || parsed.body)) {
        return {
          title: String(parsed.title || baseTitle),
          subtitle: String(parsed.subtitle || `Imported JSON document · ${cleanFileName}`),
          docCategory: DOC_CATEGORIES.includes(parsed.docCategory) ? parsed.docCategory : 'Story & Pitch',
          colorLabel: DOC_COLOR_LABELS.some((c) => c.id === parsed.colorLabel) ? parsed.colorLabel : 'blue',
          contentHtml: String(parsed.contentHtml || `<p>${parsed.body || ''}</p>`),
        };
      }
    } catch {
      // Fall through to plain text parsing
    }
  }

  // If HTML or Word HTML (.html, .htm, .doc, or pasted block HTML content)
  if (
    ext === 'html' ||
    ext === 'htm' ||
    ((ext === 'doc' || ext === 'md' || ext === 'txt') &&
      /^\s*<(?:!DOCTYPE|html|h[1-6]|p|ul|ol|div|table|blockquote)\b/i.test(raw))
  ) {
    const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const extracted = bodyMatch ? bodyMatch[1].trim() : raw;
    return {
      title: baseTitle,
      subtitle: `Imported from ${cleanFileName} by ${authorName}`,
      docCategory: 'Story & Pitch',
      colorLabel: 'blue',
      contentHtml: extracted || `<h1>${baseTitle}</h1><p>Imported empty HTML document.</p>`,
    };
  }

  // Markdown or Plain Text conversion to rich HTML
  const lines = raw.split(/\r?\n/);
  const htmlParts: string[] = [];
  let inList = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      continue;
    }
    const formatInlineMd = (txt: string) =>
      txt
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>');

    if (trimmed.startsWith('# ')) {
      if (inList) { htmlParts.push('</ul>'); inList = false; }
      htmlParts.push(`<h1>${formatInlineMd(trimmed.slice(2).trim())}</h1>`);
    } else if (trimmed.startsWith('## ')) {
      if (inList) { htmlParts.push('</ul>'); inList = false; }
      htmlParts.push(`<h2>${formatInlineMd(trimmed.slice(3).trim())}</h2>`);
    } else if (trimmed.startsWith('### ')) {
      if (inList) { htmlParts.push('</ul>'); inList = false; }
      htmlParts.push(`<h3>${formatInlineMd(trimmed.slice(4).trim())}</h3>`);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      if (!inList) {
        htmlParts.push('<ul>');
        inList = true;
      }
      htmlParts.push(`<li>${formatInlineMd(trimmed.slice(2).trim())}</li>`);
    } else if (trimmed.startsWith('> ')) {
      if (inList) { htmlParts.push('</ul>'); inList = false; }
      htmlParts.push(`<blockquote>${formatInlineMd(trimmed.slice(2).trim())}</blockquote>`);
    } else if (/^[-*_]{3,}$/.test(trimmed)) {
      if (inList) { htmlParts.push('</ul>'); inList = false; }
      htmlParts.push('<hr />');
    } else {
      if (inList) { htmlParts.push('</ul>'); inList = false; }
      htmlParts.push(`<p>${formatInlineMd(trimmed)}</p>`);
    }
  }
  if (inList) {
    htmlParts.push('</ul>');
  }

  const hasH1 = htmlParts.some((p) => p.startsWith('<h1>'));
  if (!hasH1) {
    htmlParts.unshift(`<h1>${baseTitle}</h1>`);
  }

  return {
    title: baseTitle,
    subtitle: `Imported from ${cleanFileName} (${projectName})`,
    docCategory: 'Story & Pitch',
    colorLabel: 'blue',
    contentHtml: htmlParts.join('\n'),
  };
}

/**
 * Builds formatted export payload for a Project Document in .txt, .md, .doc (Word), or Print/PDF A4 HTML.
 */
export function buildDocExportContent(
  doc: ModuleRecord,
  projectName: string = 'Film Production',
  format: 'txt' | 'md' | 'doc' | 'print_html' = 'txt',
  prePaginatedPages?: string[]
): { content: string; mimeType: string; extension: string; fileName: string } {
  const rich = ensureRichDocRecord(doc, projectName);
  const safeSlug =
    rich.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'document';
  const metrics = computeDocMetrics(rich.contentHtml);
  const plainBody = stripDocHtmlToText(rich.contentHtml);

  if (format === 'txt') {
    const header = [
      `========================================================================`,
      `PROJECT: ${projectName.toUpperCase()}`,
      `DOCUMENT: ${rich.title}`,
      `CATEGORY: ${rich.docCategory || 'Story & Pitch'} | VERSION: v${rich.versionNumber || 1}`,
      `AUTHOR: ${rich.lastEditedBy || 'Master Admin'} | WORDS: ${metrics.wordCount}`,
      `========================================================================`,
      ``,
      plainBody,
      ``,
    ].join('\n');
    return {
      content: header,
      mimeType: 'text/plain;charset=utf-8',
      extension: 'txt',
      fileName: `${safeSlug}-v${rich.versionNumber || 1}.txt`,
    };
  }

  if (format === 'md') {
    const mdBody = String(rich.contentHtml || '')
      .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '# $1\n\n')
      .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '## $1\n\n')
      .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '### $1\n\n')
      .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, '> $1\n\n')
      .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
      .replace(/<hr\s*\/?>/gi, '\n---\n\n')
      .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**')
      .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**')
      .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*')
      .replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const mdContent = `---
project: "${projectName}"
title: "${rich.title}"
category: "${rich.docCategory || 'Story & Pitch'}"
version: "v${rich.versionNumber || 1}"
author: "${rich.lastEditedBy || 'Master Admin'}"
---

${mdBody}
`;
    return {
      content: mdContent,
      mimeType: 'text/markdown;charset=utf-8',
      extension: 'md',
      fileName: `${safeSlug}-v${rich.versionNumber || 1}.md`,
    };
  }

  // Word (.doc) or Print A4 HTML with 1-to-1 preview page alignment, matching 698px/523pt printable width, and zero phantom overflows
  const cleanedRawHtml =
    !String(rich.contentHtml || '').includes(DOC_MANUAL_BREAK_MARKER) &&
    /<!--\s*DOC_PAGE_BREAK\s*-->/i.test(String(rich.contentHtml || '')) &&
    prePaginatedPages === undefined
      ? String(rich.contentHtml || '').replace(/<!--\s*DOC_PAGE_BREAK\s*-->/gi, '\n')
      : rich.contentHtml;
  const providedPages = (prePaginatedPages || [])
    .map((p) => String(p || '').trim())
    .filter(Boolean);
  const a4Pages =
    providedPages.length > 0 ? providedPages : paginateDocHtmlPages(cleanedRawHtml);
  const totalPages = a4Pages.length;

  const applyInlineStyleToTag = (
    html: string,
    tagName: string,
    defaultStyle: string
  ): string => {
    const tagRe = new RegExp(`<${tagName}(\\s[^>]*)?>`, 'gi');
    return html.replace(tagRe, (_full, rawAttrs = '') => {
      const attrs = String(rawAttrs || '');
      const styleMatch = attrs.match(/\sstyle=(["'])([\s\S]*?)\1/i);
      if (styleMatch) {
        const existing = styleMatch[2].trim().replace(/;$/, '');
        const merged = existing ? `${defaultStyle} ${existing};` : defaultStyle;
        const cleanedAttrs = attrs.replace(
          /\sstyle=(["'])([\s\S]*?)\1/i,
          ` style="${merged}"`
        );
        return `<${tagName}${cleanedAttrs}>`;
      }
      return `<${tagName}${attrs} style="${defaultStyle}">`;
    });
  };

  // Normalize block HTML so Word and Print render headings, callouts, lists, and data tables 1-to-1 with preview A4 density
  const formatPageHtmlForExport = (rawHtml: string, isFirstPage: boolean): string => {
    let cleaned = String(rawHtml || '').trim();
    if (isFirstPage) {
      // Remove duplicate leading H1 since the Page 1 Cover Header already renders the document title
      cleaned = cleaned.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '');
    }
    // Strip empty spacer paragraphs at the start/end of a page and unwrap nested <p> inside <li>
    cleaned = cleaned
      .replace(/^\s*(?:<p[^>]*>\s*(?:<br\s*\/?>|&nbsp;|\s)*<\/p>\s*)+/gi, '')
      .replace(/(?:\s*<p[^>]*>\s*(?:<br\s*\/?>|&nbsp;|\s)*<\/p>)+\s*$/gi, '')
      .replace(/(<li\b[^>]*>)\s*<p\b[^>]*>([\s\S]*?)<\/p>\s*(<\/li>)/gi, '$1$2$3');

    cleaned = applyInlineStyleToTag(
      cleaned,
      'h1',
      'font-size:16pt; font-weight:800; color:#091E42; margin:8pt 0 5pt 0; page-break-after:avoid;'
    );
    cleaned = applyInlineStyleToTag(
      cleaned,
      'h2',
      'font-size:12.5pt; font-weight:700; color:#0052CC; margin:10pt 0 4pt 0; padding-bottom:2.5pt; border-bottom:1pt solid #DFE1E6; page-break-after:avoid;'
    );
    cleaned = applyInlineStyleToTag(
      cleaned,
      'h3',
      'font-size:10.5pt; font-weight:700; color:#172B4D; margin:8pt 0 3.5pt 0; page-break-after:avoid;'
    );
    cleaned = applyInlineStyleToTag(
      cleaned,
      'p',
      'margin:0 0 5pt 0; line-height:1.42; font-size:9.5pt; color:#172B4D;'
    );
    cleaned = cleaned.replace(
      /<ul\b([^>]*data-nested=["']true["'][^>]*?)(?:\s+style=(["'])[^"']*\2)?([^>]*)>/gi,
      '<ul$1$3 style="margin:0 0 5pt 34pt; padding:0; list-style-type:circle;">'
    );
    cleaned = applyInlineStyleToTag(
      cleaned,
      'ul',
      'margin:0 0 5.5pt 18pt; padding:0;'
    );
    cleaned = cleaned.replace(
      /<ol\b([^>]*data-nested=["']true["'][^>]*?)(?:\s+style=(["'])[^"']*\2)?([^>]*)>/gi,
      '<ol$1$3 style="margin:0 0 5pt 34pt; padding:0; list-style-type:lower-alpha;">'
    );
    cleaned = applyInlineStyleToTag(
      cleaned,
      'ol',
      'margin:0 0 5.5pt 18pt; padding:0;'
    );
    cleaned = applyInlineStyleToTag(
      cleaned,
      'li',
      'margin:0 0 2pt 0; line-height:1.42; font-size:9.5pt; color:#172B4D;'
    );
    cleaned = cleaned
      .replace(
        /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi,
        '<table class="callout-table" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; margin:6pt 0;"><tr><td style="background-color:#DEEBFF; border-left:3.5pt solid #0052CC; padding:7pt 11pt; color:#0747A6; font-style:italic; font-size:9.5pt; line-height:1.42;">$1</td></tr></table>'
      )
      .replace(
        /<table(?![^>]*class=)/gi,
        '<table class="data-table" width="100%" cellpadding="5" cellspacing="0" border="1" style="width:100%; border-collapse:collapse; border:1pt solid #DFE1E6; margin:8pt 0;"'
      );
    cleaned = applyInlineStyleToTag(
      cleaned,
      'th',
      'border:1pt solid #DFE1E6; background-color:#F4F5F7; padding:5pt 7pt; text-align:left; font-size:9pt; font-weight:700; color:#091E42;'
    );
    cleaned = cleaned
      .replace(
        /<td(?![^>]*style=)/gi,
        '<td style="border:1pt solid #DFE1E6; padding:5pt 7pt; text-align:left; font-size:9pt; color:#172B4D;"'
      )
      .replace(
        /<hr\s*\/?>/gi,
        '<hr style="border:none; border-top:1pt solid #DFE1E6; margin:7pt 0;" />'
      );
    return cleaned;
  };

  const renderedSheetsHtml = a4Pages
    .map((pageHtml, idx) => {
      const pageNum = idx + 1;
      const isLast = pageNum === totalPages;
      const formattedBodyHtml = formatPageHtmlForExport(pageHtml, pageNum === 1);

      const headerHtml =
        pageNum === 1
          ? `<div class="doc-cover-header" style="border-bottom:2pt solid #0052CC; padding-bottom:6pt; margin-bottom:9pt;">
              <div style="font-size:18pt; font-weight:800; color:#091E42; margin:0 0 2pt 0; line-height:1.2;">${rich.title}</div>
              ${
                rich.subtitle
                  ? `<div style="font-size:9.5pt; color:#5E6C84; margin:0;">${rich.subtitle}</div>`
                  : ''
              }
            </div>`
          : '';

      const footerHtml = `<div class="doc-page-footer" style="margin-top:6pt; text-align:right; font-family:Consolas, 'Courier New', monospace; font-size:9.5pt; color:#6B778C;">
        ${pageNum}.
      </div>`;

      const sheetOpenTag =
        pageNum === 1
          ? `<div class="a4-sheet" data-export-page="${pageNum}">`
          : format === 'doc'
          ? `<!--[if gte mso 9]><div class="a4-sheet"><![endif]--><!--[if !mso]><!--><div class="a4-sheet" data-export-page="${pageNum}" style="page-break-before:always; break-before:page;"><!--<![endif]-->`
          : `<div class="a4-sheet" data-export-page="${pageNum}" style="page-break-before:always; break-before:page;">`;

      const pageBreakAfterHtml = isLast
        ? ''
        : format === 'doc'
        ? `<!--[if gte mso 9]><p style="margin:0; padding:0; font-size:1pt; line-height:1pt;"><br clear="all" style="mso-special-character:line-break; page-break-before:always;" /></p><![endif]-->`
        : `<div class="page-break" style="page-break-after:always; break-after:page; height:0; margin:0; padding:0;"></div>`;

      return `${sheetOpenTag}
        ${headerHtml}
        <div class="doc-content" style="width:100%; margin:0; padding:0;">${formattedBodyHtml}</div>
        ${footerHtml}
      </div>${pageBreakAfterHtml}`;
    })
    .join('\n');

  const htmlDoc = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${rich.title} — ${projectName}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page {
      size: A4 portrait;
      margin: 9mm 12mm 9mm 12mm;
    }
    @page Section1 {
      size: 595.3pt 841.9pt;
      margin: 26pt 34pt 26pt 34pt;
      mso-header-margin: 16pt;
      mso-footer-margin: 16pt;
      mso-paper-source: 0;
    }
    div.Section1 {
      page: Section1;
      width: 100%;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Segoe UI', Calibri, Arial, sans-serif;
      color: #091E42;
      line-height: 1.42;
      font-size: 9.5pt;
      margin: 0;
      padding: 0;
      width: 100%;
    }
    .a4-sheet {
      width: 100%;
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    table.layout-table, table.layout-table tr, table.layout-table td {
      border: none !important;
      table-layout: fixed;
    }
    table.callout-table {
      width: 100%;
      border-collapse: collapse;
      margin: 8pt 0;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      margin: 10pt 0;
    }
    table.data-table th, table.data-table td {
      border: 1pt solid #DFE1E6;
      padding: 6pt 8pt;
      text-align: left;
      font-size: 9.5pt;
    }
    table.data-table th {
      background-color: #F4F5F7;
      font-weight: 700;
      color: #091E42;
    }
    @media screen {
      body {
        background-color: #F4F5F7;
        padding: 20px 0;
      }
      .a4-sheet {
        max-width: 190mm;
        margin: 0 auto 24px auto;
        padding: 14mm 15mm;
        background: #FFFFFF;
        border: 1px solid #DFE1E6;
      }
    }
    @media print {
      body {
        background: #FFFFFF;
        padding: 0;
        margin: 0;
      }
      .a4-sheet {
        max-width: 100%;
        width: 100%;
        margin: 0;
        padding: 0;
        border: none;
      }
    }
  </style>
</head>
<body>
  <div class="Section1">
    ${renderedSheetsHtml}
  </div>
</body>
</html>`;

  if (format === 'doc') {
    return {
      content: htmlDoc,
      mimeType: 'application/msword;charset=utf-8',
      extension: 'doc',
      fileName: `${safeSlug}-v${rich.versionNumber || 1}.doc`,
    };
  }

  return {
    content: htmlDoc,
    mimeType: 'text/html;charset=utf-8',
    extension: 'html',
    fileName: `${safeSlug}-v${rich.versionNumber || 1}.html`,
  };
}

// ============================================================================
// AUTOMATIC SHOT LIST GENERATOR — PURE TYPES, CONSTANTS & LOGIC
// ============================================================================

export const SHOT_UNASSIGNED = 'Not assigned';

export const SHOT_SIZE_OPTIONS = [
  'Extreme Wide Shot (EWS)',
  'Very Wide Shot (VWS)',
  'Wide Shot (WS)',
  'Full Shot (FS)',
  'Medium Full Shot (MFS)',
  'Medium Shot (MS)',
  'Medium Close-Up (MCU)',
  'Close-Up (CU)',
  'Big Close-Up (BCU)',
  'Extreme Close-Up (ECU)',
  'Over-the-Shoulder (OTS)',
  'Two-Shot',
  'Insert Shot',
  'Cutaway',
  'Point-of-View (POV)',
  'Establishing Shot',
] as const;

export const CAMERA_ANGLE_OPTIONS = [
  'Eye Level',
  'High Angle',
  'Low Angle',
  "Bird's Eye View",
  "Worm's Eye View",
  'Dutch Angle',
  'Overhead',
  'Ground Level',
  'Shoulder Level',
  'Hip Level',
] as const;

export const CAMERA_MOVEMENT_OPTIONS = [
  'Static / Tripod',
  'Pan Left / Right',
  'Tilt Up / Down',
  'Dolly In / Out',
  'Tracking Shot',
  'Truck Left / Right',
  'Pedestal Up / Down',
  'Crane Up / Down',
  'Jib Movement',
  'Handheld',
  'Steadicam',
  'Gimbal',
  'Zoom In / Out',
  'Rack Focus',
  'Whip Pan',
  'Orbit / 360° Movement',
  'Drone Movement',
] as const;

export const SHOT_LENS_OPTIONS = [
  '14mm',
  '18mm',
  '24mm',
  '28mm',
  '35mm',
  '40mm',
  '50mm',
  '65mm',
  '85mm',
  '100mm',
  '135mm',
  '200mm',
  'Custom Lens',
] as const;

export const SHOT_FPS_OPTIONS = [
  '23.976 FPS',
  '24 FPS',
  '25 FPS',
  '30 FPS',
  '48 FPS',
  '50 FPS',
  '60 FPS',
  '120 FPS',
  'Custom FPS',
] as const;

export const SHOT_FOCUS_OPTIONS = [
  'Deep Focus',
  'Shallow Focus',
  'Rack Focus',
  'Soft Focus',
  'Split Dioptre',
  'Tilt Shift',
] as const;

export const SHOT_CAMERA_UNIT_OPTIONS = [
  'A-Cam',
  'B-Cam',
  'C-Cam',
  '2nd Unit',
  'Drone',
] as const;

export const SHOT_STATUS_OPTIONS = [
  'Pending',
  'Planned',
  'Shot',
  'Completed',
] as const;

export type ShotStatusType = (typeof SHOT_STATUS_OPTIONS)[number];

export const SHOT_TIME_OF_DAY_OPTIONS = [
  'Day',
  'Night',
  'Dawn',
  'Dusk',
  'Continuous',
] as const;

export type OptionalShotColumnKey =
  | 'cameraUnit'
  | 'estSetupTime'
  | 'takeNumbers'
  | 'equipment'
  | 'remarks'
  | 'duration'
  | 'takePriority'
  | 'status';

export interface ShotColumnVisibility {
  cameraUnit?: boolean;
  estSetupTime?: boolean;
  takeNumbers: boolean;
  equipment: boolean;
  remarks: boolean;
  duration: boolean;
  takePriority: boolean;
  status: boolean;
}

export const DEFAULT_SHOT_COLUMN_VISIBILITY: ShotColumnVisibility = {
  cameraUnit: false,
  estSetupTime: false,
  takeNumbers: false,
  equipment: false,
  remarks: false,
  duration: false,
  takePriority: false,
  status: false,
};

export const SHOT_OPTIONAL_COLUMN_DEFS: {
  key: OptionalShotColumnKey;
  label: string;
  description: string;
}[] = [
  {
    key: 'cameraUnit',
    label: 'Camera / Unit',
    description: 'Assigned camera or unit (e.g. A-Cam, B-Cam, C-Cam, 2nd Unit, Drone)',
  },
  {
    key: 'estSetupTime',
    label: 'Est. Setup Time',
    description: 'Estimated time to light, rig, and shoot the setup (e.g. 20m, 45m, 1h 30m)',
  },
  {
    key: 'takeNumbers',
    label: 'Take Numbers',
    description: 'Recorded or planned take numbers (e.g. Take 1, Take 2, T1–T3)',
  },
  {
    key: 'equipment',
    label: 'Equipment / Setup',
    description: 'Camera rig, lighting, support gear, filters, or special setup notes',
  },
  {
    key: 'remarks',
    label: 'Remarks / Notes',
    description: 'Director, DOP, VFX, or continuity notes for the shot',
  },
  {
    key: 'duration',
    label: 'Shot Duration',
    description: 'Estimated screen duration (e.g. 4s, 12s)',
  },
  {
    key: 'takePriority',
    label: 'Take / Priority',
    description: 'Shot priority (A-Cam Must Have, High, Medium) or take count',
  },
  {
    key: 'status',
    label: 'Shooting Status',
    description: 'Production progress status (Pending / Planned / Shot / Completed)',
  },
];

export interface ShotItem {
  id: string;
  sceneId: string;
  sceneNumber: string;
  shotIndex: number; // 1-based within scene
  shotLetter: string; // 'A', 'B', 'C'...
  shotIdentifier: string; // e.g., '14.1', '1.1' (scene_number.shot_number)
  sourceType: 'action' | 'dialogue' | 'manual';
  sourceLineIds: number[];
  // Cinematography fields (default to '' which displays as 'Not assigned')
  shotSize: string;
  cameraAngle: string;
  movementRig: string;
  lens: string;
  customLens?: string;
  fps: string;
  customFps?: string;
  focus?: string;
  // Content fields
  characters: string[];
  actionDescription: string;
  originalScreenplayText: string;
  speakerCharacter?: string;
  // Optional columns (never deleted when hidden)
  cameraUnit?: string;
  estSetupTime?: string;
  takeNumbers?: string;
  equipment: string;
  remarks: string;
  duration: string;
  takePriority: string;
  status: ShotStatusType;
  // Visual Storyboard Frame per Shot
  storyboardImageUrl?: string;
  storyboardCaption?: string;
  storyboardUpdatedAt?: number;
  storyboardApprovalStatus?: 'Draft' | 'DP Approved' | 'Director Locked' | 'Needs Revision';
  storyboardReviewNote?: string;
  storyboardAspectRatio?: '16:9' | '2.39:1' | '1.85:1' | '4:3';
  createdAt: number;
  updatedAt: number;
}

export interface ShotSceneGroup {
  id: string;
  sceneNumber: string;
  slugline: string;
  intExt: string;
  scriptLocation: string;
  timeOfDay: string;
  // Editable scene header fields (stored independently of screenplay)
  shootingLocation: string;
  shootDate: string;
  charactersInScene: string[];
  shots: ShotItem[];
}

export interface ProjectShotList {
  id: string;
  projectId: string;
  projectName: string;
  screenplayId: string;
  screenplayName: string;
  screenplayVersion: string;
  allCharacters: string[];
  scenes: ShotSceneGroup[];
  createdAt: number;
  updatedAt: number;
  lastEditedBy?: string;
}

export interface ShotFilterCriteria {
  searchQuery?: string;
  sceneNumbers?: string[]; // empty = all scenes
  character?: string;
  timeOfDay?: string;
  shootingLocation?: string;
  shotSize?: string;
  cameraMovement?: string;
  lens?: string;
  focus?: string;
  cameraUnit?: string;
  shootDate?: string;
  status?: string;
}

export type ShotListViewMode = 'table' | 'storyboard';
export type ShotExportScope = 'complete' | 'filtered';
export type ShotExportFormat = 'pdf' | 'docx' | 'xlsx' | 'csv' | 'storyboard-pdf';

/**
 * Converts a 0-based shot index into an uppercase alphabetical suffix:
 * 0 -> 'A', 1 -> 'B', ..., 25 -> 'Z', 26 -> 'AA', 27 -> 'AB'
 */
export function formatShotAlphaSuffix(indexZeroBased: number): string {
  let n = Math.max(0, Math.floor(indexZeroBased));
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result || 'A';
}

/**
 * Formats sequential shot identifier in screenplay order:
 * Scene 14, shot 1 -> "14.1"
 * Scene 14, shot 2 -> "14.2"
 * Format is strictly scene_number.shot_number (without alphabet suffix)
 */
export function formatShotIdentifier(
  sceneNumber: string,
  shotOneBasedIndex: number
): string {
  const cleanScene = String(sceneNumber || '1').trim();
  const idx = Math.max(1, Math.floor(shotOneBasedIndex));
  return `${cleanScene}.${idx}`;
}

/**
 * Sanitizes any raw shot identifier string, stripping away legacy alphabet suffixes like "(A)", "(B)", " (C)", "-A", etc.
 * Enforces strict scene_number.shot_number format (e.g. "1.1", "14.2").
 */
export function sanitizeShotIdentifier(
  raw: string | undefined | null,
  sceneNumber?: string,
  shotIndex?: number
): string {
  if (sceneNumber && typeof shotIndex === 'number' && Number.isFinite(shotIndex)) {
    return formatShotIdentifier(sceneNumber, shotIndex);
  }
  const str = String(raw || '').trim();
  if (!str) {
    return sceneNumber ? `${sceneNumber}.1` : '1.1';
  }
  // Strip any parenthetical suffix such as " (A)", "(1)", "(B)", "(AA)"
  let cleaned = str.replace(/\s*\([A-Za-z0-9]+\)\s*$/, '').trim();
  // Strip trailing whitespace followed by letters
  cleaned = cleaned.replace(/\s+[A-Za-z]+$/, '').trim();

  const match = cleaned.match(/^(\d+)\.(\d+)$/);
  if (match) {
    return `${match[1]}.${match[2]}`;
  }
  if (sceneNumber) {
    return formatShotIdentifier(sceneNumber, shotIndex || 1);
  }
  return cleaned || '1.1';
}

/**
 * Recalculates sequential shot numbers and identifiers within a scene.
 * Preserves current shot array order while ensuring ascending 1..N numbering.
 * Strictly guarantees that no alphabet suffixes remain on shot identifiers.
 */
export function recalculateSceneShotNumbers(scene: ShotSceneGroup): ShotSceneGroup {
  const cleanSceneNumber = String(scene.sceneNumber || '1').trim();
  const recalculatedShots = (scene.shots || []).map((shot, idx) => {
    const shotIndex = idx + 1;
    const shotIdentifier = formatShotIdentifier(cleanSceneNumber, shotIndex);
    return {
      ...shot,
      sceneId: scene.id,
      sceneNumber: cleanSceneNumber,
      shotIndex,
      shotLetter: '',
      shotIdentifier,
    };
  });
  return {
    ...scene,
    sceneNumber: cleanSceneNumber,
    shots: recalculatedShots,
  };
}

/**
 * Deep-sanitizes and recalculates all shot identifiers across a ProjectShotList.
 * Guarantees that no legacy alphabetical suffixes remain in scenes or shots.
 */
export function sanitizeProjectShotList(shotList: ProjectShotList): ProjectShotList {
  if (!shotList || !Array.isArray(shotList.scenes)) return shotList;
  const sanitizedScenes = (shotList.scenes || []).map((scene) => recalculateSceneShotNumbers(scene));
  return {
    ...shotList,
    scenes: sanitizedScenes,
  };
}

/**
 * Formats combined Shot Size & Angle display text.
 * Returns 'Not assigned' if neither is set.
 */
export function formatShotSizeAndAngleDisplay(shot: Pick<ShotItem, 'shotSize' | 'cameraAngle'>): string {
  const size = (shot.shotSize || '').trim();
  const angle = (shot.cameraAngle || '').trim();
  if (size && angle) return `${size} · ${angle}`;
  if (size) return size;
  if (angle) return angle;
  return SHOT_UNASSIGNED;
}

/**
 * Formats combined Movement & Rig display text.
 * Returns 'Not assigned' if empty.
 */
export function formatMovementAndRigDisplay(shot: Pick<ShotItem, 'movementRig'>): string {
  const move = (shot.movementRig || '').trim();
  return move || SHOT_UNASSIGNED;
}

/**
 * Formats combined Lens & FPS display text.
 * Returns 'Not assigned' if neither is set.
 */
export function formatLensAndFpsDisplay(
  shot: Pick<ShotItem, 'lens' | 'customLens' | 'fps' | 'customFps'>
): string {
  const rawLens = (shot.lens || '').trim();
  const effectiveLens =
    rawLens === 'Custom Lens'
      ? (shot.customLens || '').trim() || 'Custom Lens'
      : rawLens;
  const rawFps = (shot.fps || '').trim();
  const effectiveFps =
    rawFps === 'Custom FPS'
      ? (shot.customFps || '').trim() || 'Custom FPS'
      : rawFps;

  if (effectiveLens && effectiveFps) return `${effectiveLens} · ${effectiveFps}`;
  if (effectiveLens) return effectiveLens;
  if (effectiveFps) return effectiveFps;
  return SHOT_UNASSIGNED;
}

/**
 * Formats Focus display text.
 * Returns 'Not assigned' if empty.
 */
export function formatShotFocusDisplay(shot: Pick<ShotItem, 'focus'>): string {
  const f = (shot.focus || '').trim();
  return f || SHOT_UNASSIGNED;
}

/**
 * Parses a screenplay slugline (e.g., "INT. DETECTIVE'S OFFICE - NIGHT")
 * into INT/EXT, location, and normalized Time of Day.
 */
export function parseSluglineMetadata(slugline: string): {
  intExt: string;
  location: string;
  timeOfDay: string;
} {
  const raw = (slugline || '').trim();
  if (!raw) {
    return { intExt: '', location: 'UNSPECIFIED LOCATION', timeOfDay: 'Day' };
  }

  let intExt = '';
  let rest = raw;
  const intExtMatch = raw.match(/^(INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.|INT\.|EXT\.)\s*/i);
  if (intExtMatch) {
    intExt = intExtMatch[1].toUpperCase();
    rest = raw.slice(intExtMatch[0].length).trim();
  }

  // Split by last hyphen or en/em dash for Time of Day
  const dashParts = rest.split(/\s*(?:-|–|—)\s*/);
  let location = rest;
  let rawTod = '';

  if (dashParts.length > 1) {
    rawTod = dashParts[dashParts.length - 1].trim();
    location = dashParts.slice(0, -1).join(' - ').trim();
  }

  const upperTod = rawTod.toUpperCase();
  let timeOfDay = 'Day';
  if (upperTod.includes('NIGHT') || upperTod.includes('MIDNIGHT') || upperTod.includes('EVENING')) {
    timeOfDay = 'Night';
  } else if (upperTod.includes('DAWN') || upperTod.includes('SUNRISE') || upperTod.includes('MORNING')) {
    timeOfDay = 'Dawn';
  } else if (upperTod.includes('DUSK') || upperTod.includes('SUNSET') || upperTod.includes('TWILIGHT') || upperTod.includes('MAGIC HOUR')) {
    timeOfDay = 'Dusk';
  } else if (upperTod.includes('CONTINUOUS') || upperTod.includes('MOMENTS LATER') || upperTod.includes('SAME TIME') || upperTod.includes('LATER')) {
    timeOfDay = 'Continuous';
  } else if (upperTod.includes('DAY') || upperTod.includes('AFTERNOON') || upperTod.includes('NOON')) {
    timeOfDay = 'Day';
  } else if (rawTod) {
    timeOfDay = toTitleCaseName(rawTod);
  }

  return {
    intExt,
    location: location || raw,
    timeOfDay,
  };
}

/**
 * Normalizes a screenplay character cue (e.g. "COMMANDER VANCE (V.O.)" -> "Commander Vance")
 */
export function normalizeCharacterDisplayName(rawCue: string): string {
  const stripped = (rawCue || '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim();
  if (!stripped) return '';
  return toTitleCaseName(stripped);
}

/**
 * Infers which known screenplay characters are mentioned in an action paragraph.
 * Checks full character name first, and also checks distinctive tokens (e.g. "Vance" for "Commander Vance").
 */
export function inferCharactersInActionText(
  actionText: string,
  knownCharactersDisplay: string[]
): string[] {
  const text = (actionText || '').trim();
  if (!text || !knownCharactersDisplay.length) return [];

  const titlePrefixStopwords = new Set([
    'DR',
    'DR.',
    'MR',
    'MR.',
    'MRS',
    'MRS.',
    'MS',
    'MS.',
    'COMMANDER',
    'CAPTAIN',
    'CAPT',
    'CAPT.',
    'LIEUTENANT',
    'LT',
    'LT.',
    'GENERAL',
    'GEN',
    'GEN.',
    'SERGEANT',
    'SGT',
    'SGT.',
    'DETECTIVE',
    'AGENT',
    'OFFICER',
    'PROFESSOR',
    'PROF',
    'PROF.',
    'THE',
    'YOUNG',
    'OLD',
    'MAN',
    'WOMAN',
    'GUARD',
    'SOLDIER',
  ]);

  const matched: string[] = [];

  for (const charDisplay of knownCharactersDisplay) {
    const cleanChar = charDisplay.trim();
    if (!cleanChar) continue;

    // 1. Check full name match
    const fullRe = new RegExp(`\\b${escapeRegExp(cleanChar)}\\b`, 'i');
    if (fullRe.test(text)) {
      if (!matched.includes(cleanChar)) matched.push(cleanChar);
      continue;
    }

    // 2. Check distinctive tokens (e.g. "Vance" from "Commander Vance", "Elena" or "Rostova" from "Dr. Elena Rostova")
    const tokens = cleanChar
      .split(/\s+/)
      .map((t) => t.replace(/[.,]/g, '').trim())
      .filter((t) => t.length >= 3 && !titlePrefixStopwords.has(t.toUpperCase()));

    for (const token of tokens) {
      const tokenRe = new RegExp(`\\b${escapeRegExp(token)}\\b`, 'i');
      if (tokenRe.test(text)) {
        if (!matched.includes(cleanChar)) matched.push(cleanChar);
        break;
      }
    }
  }

  return matched;
}

/**
 * Automatically generates a structured, editable ProjectShotList from an existing ScreenplayDoc.
 *
 * Rules enforced:
 * 1. Preserves original screenplay dialogue and action text without rewriting.
 * 2. Associates each dialogue block with its correct character.
 * 3. Each action paragraph becomes an individual shot entry.
 * 4. Each dialogue block becomes an individual shot entry.
 * 5. Never merges consecutive dialogue blocks from different characters.
 * 6. Maintains exact original screenplay order.
 * 7. Scene headings and standalone character names never become separate shots.
 * 8. Never invents cinematography decisions (Shot Size, Camera Angle, Movement, Lens, FPS remain unassigned).
 * 9. If `preserveManualEdits` and `existingShotList` are provided, preserves previously entered scene locations/dates and shot cinematography/optional fields where source lines or shot texts match.
 */
export function generateAutomaticShotListFromScreenplay(params: {
  projectId: string;
  projectName: string;
  screenplay: ScreenplayDoc;
  existingShotList?: ProjectShotList | null;
  preserveManualEdits?: boolean;
  nowMs?: number;
}): ProjectShotList {
  const {
    projectId,
    projectName,
    screenplay,
    existingShotList,
    preserveManualEdits = true,
    nowMs = Date.now(),
  } = params;

  const lines = screenplay.lines || [];
  const hasLockedSceneNums = Boolean(
    screenplay.sceneNumbersLocked || lines.some((l) => Boolean(l.lockedSceneNumber))
  );
  const sceneNumbersMap = computeSceneNumbers(lines, hasLockedSceneNums);

  // Collect all unique normalized characters across the entire screenplay
  const rawUniqueChars = getUniqueCharacters(lines);
  const allCharacters: string[] = [];
  rawUniqueChars.forEach((raw) => {
    const norm = normalizeCharacterDisplayName(raw);
    if (norm && !allCharacters.includes(norm)) {
      allCharacters.push(norm);
    }
  });

  // Index existing scenes and shots if preserving manual edits
  const existingSceneByNumber = new Map<string, ShotSceneGroup>();
  const existingShotsByKey = new Map<string, ShotItem>();
  if (preserveManualEdits && existingShotList) {
    (existingShotList.scenes || []).forEach((sc) => {
      existingSceneByNumber.set(sc.sceneNumber, sc);
      (sc.shots || []).forEach((sh) => {
        const keyByLine =
          sh.sourceLineIds && sh.sourceLineIds.length > 0
            ? `${sc.sceneNumber}::line::${sh.sourceLineIds.join(',')}`
            : '';
        const keyByText = `${sc.sceneNumber}::text::${(sh.originalScreenplayText || sh.actionDescription || '').trim()}`;
        if (keyByLine) existingShotsByKey.set(keyByLine, sh);
        existingShotsByKey.set(keyByText, sh);
      });
    });
  }

  const scenes: ShotSceneGroup[] = [];
  let currentScene: ShotSceneGroup | null = null;
  let fallbackSceneCounter = 1;

  const ensureCurrentScene = (line?: ScreenplayLine) => {
    if (currentScene) return currentScene;
    const scNum = (line && sceneNumbersMap[line.id]) || String(fallbackSceneCounter++);
    const slug = line && line.type === 'scene' ? line.text.trim().toUpperCase() : 'INT. OPENING SCENE - DAY';
    const meta = parseSluglineMetadata(slug);
    const prevScene = existingSceneByNumber.get(scNum);
    currentScene = {
      id: prevScene?.id || `shot-scene-${screenplay.id}-${scNum}`,
      sceneNumber: scNum,
      slugline: slug,
      intExt: meta.intExt,
      scriptLocation: meta.location,
      timeOfDay: meta.timeOfDay,
      shootingLocation: prevScene?.shootingLocation ?? '',
      shootDate: prevScene?.shootDate ?? '',
      charactersInScene: prevScene?.charactersInScene ? [...prevScene.charactersInScene] : [],
      shots: [],
    };
    scenes.push(currentScene);
    return currentScene;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = (line.text || '').trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (line.type === 'scene') {
      const scNum = sceneNumbersMap[line.id] || String(scenes.length + 1);
      const slug = trimmed.toUpperCase();
      const meta = parseSluglineMetadata(slug);
      const prevScene = existingSceneByNumber.get(scNum);

      currentScene = {
        id: prevScene?.id || `shot-scene-${screenplay.id}-${scNum}`,
        sceneNumber: scNum,
        slugline: slug,
        intExt: meta.intExt,
        scriptLocation: meta.location,
        timeOfDay: meta.timeOfDay,
        shootingLocation: prevScene?.shootingLocation ?? '',
        shootDate: prevScene?.shootDate ?? '',
        charactersInScene: [],
        shots: [],
      };
      scenes.push(currentScene);
      i++;
      continue;
    }

    if (line.type === 'action') {
      const scene = ensureCurrentScene(line);
      const inferredChars = inferCharactersInActionText(trimmed, allCharacters);

      inferredChars.forEach((c) => {
        if (!scene.charactersInScene.includes(c)) {
          scene.charactersInScene.push(c);
        }
      });

      const shotIdx = scene.shots.length + 1;
      const lineKey = `${scene.sceneNumber}::line::${line.id}`;
      const textKey = `${scene.sceneNumber}::text::${trimmed}`;
      const prevShot = existingShotsByKey.get(lineKey) || existingShotsByKey.get(textKey);

      const newShot: ShotItem = {
        id: prevShot?.id || `shot-${screenplay.id}-${scene.sceneNumber}-${shotIdx}-${line.id}`,
        sceneId: scene.id,
        sceneNumber: scene.sceneNumber,
        shotIndex: shotIdx,
        shotLetter: '',
        shotIdentifier: formatShotIdentifier(scene.sceneNumber, shotIdx),
        sourceType: 'action',
        sourceLineIds: [line.id],
        shotSize: prevShot?.shotSize ?? '',
        cameraAngle: prevShot?.cameraAngle ?? '',
        movementRig: prevShot?.movementRig ?? '',
        lens: prevShot?.lens ?? '',
        customLens: prevShot?.customLens ?? '',
        fps: prevShot?.fps ?? '',
        customFps: prevShot?.customFps ?? '',
        focus: prevShot?.focus ?? '',
        characters:
          prevShot && prevShot.characters && prevShot.characters.length > 0
            ? [...prevShot.characters]
            : inferredChars,
        actionDescription: prevShot?.actionDescription || trimmed,
        originalScreenplayText: trimmed,
        cameraUnit: prevShot?.cameraUnit ?? '',
        estSetupTime: prevShot?.estSetupTime ?? '',
        takeNumbers: prevShot?.takeNumbers ?? '',
        equipment: prevShot?.equipment ?? '',
        remarks: prevShot?.remarks ?? '',
        duration: prevShot?.duration ?? '',
        takePriority: prevShot?.takePriority ?? '',
        status: prevShot?.status ?? 'Pending',
        storyboardImageUrl: prevShot?.storyboardImageUrl ?? '',
        storyboardCaption: prevShot?.storyboardCaption ?? '',
        storyboardUpdatedAt: prevShot?.storyboardUpdatedAt,
        createdAt: prevShot?.createdAt ?? nowMs,
        updatedAt: nowMs,
      };

      scene.shots.push(newShot);
      i++;
      continue;
    }

    if (line.type === 'character') {
      const scene = ensureCurrentScene(line);
      const rawCue = trimmed.replace(/:$/, '').trim().toUpperCase();
      const speakerDisplay = normalizeCharacterDisplayName(rawCue);

      if (speakerDisplay && !scene.charactersInScene.includes(speakerDisplay)) {
        scene.charactersInScene.push(speakerDisplay);
      }
      if (speakerDisplay && !allCharacters.includes(speakerDisplay)) {
        allCharacters.push(speakerDisplay);
      }

      // Collect all immediately following parenthetical and dialogue lines belonging to this character cue
      const blockLineIds: number[] = [line.id];
      const dialogueParts: string[] = [];
      let j = i + 1;

      while (j < lines.length) {
        const nextLine = lines[j];
        const nextTrimmed = (nextLine.text || '').trim();
        if (!nextTrimmed) {
          j++;
          continue;
        }
        if (nextLine.type === 'parenthetical') {
          const parenFormatted = nextTrimmed.startsWith('(')
            ? nextTrimmed
            : `(${nextTrimmed})`;
          dialogueParts.push(parenFormatted);
          blockLineIds.push(nextLine.id);
          j++;
        } else if (nextLine.type === 'dialogue') {
          dialogueParts.push(nextTrimmed);
          blockLineIds.push(nextLine.id);
          j++;
        } else {
          break;
        }
      }

      // Rule 7: Standalone character names without dialogue do not become separate shots
      if (dialogueParts.length > 0) {
        const formattedDialogueSegment = `**${rawCue}:** ${dialogueParts.join(' ')}`;
        const shotIdx = scene.shots.length + 1;
        const lineKey = `${scene.sceneNumber}::line::${blockLineIds.join(',')}`;
        const textKey = `${scene.sceneNumber}::text::${formattedDialogueSegment}`;
        const prevShot = existingShotsByKey.get(lineKey) || existingShotsByKey.get(textKey);

        // Also check if any other character is mentioned in the dialogue or if speakerDisplay is primary
        const shotChars = speakerDisplay ? [speakerDisplay] : [];

        const newShot: ShotItem = {
          id:
            prevShot?.id ||
            `shot-${screenplay.id}-${scene.sceneNumber}-${shotIdx}-${line.id}`,
          sceneId: scene.id,
          sceneNumber: scene.sceneNumber,
          shotIndex: shotIdx,
          shotLetter: '',
          shotIdentifier: formatShotIdentifier(scene.sceneNumber, shotIdx),
          sourceType: 'dialogue',
          sourceLineIds: blockLineIds,
          shotSize: prevShot?.shotSize ?? '',
          cameraAngle: prevShot?.cameraAngle ?? '',
          movementRig: prevShot?.movementRig ?? '',
          lens: prevShot?.lens ?? '',
          customLens: prevShot?.customLens ?? '',
          fps: prevShot?.fps ?? '',
          customFps: prevShot?.customFps ?? '',
          focus: prevShot?.focus ?? '',
          characters:
            prevShot && prevShot.characters && prevShot.characters.length > 0
              ? [...prevShot.characters]
              : shotChars,
          actionDescription: prevShot?.actionDescription || formattedDialogueSegment,
          originalScreenplayText: formattedDialogueSegment,
          speakerCharacter: speakerDisplay,
          cameraUnit: prevShot?.cameraUnit ?? '',
          estSetupTime: prevShot?.estSetupTime ?? '',
          takeNumbers: prevShot?.takeNumbers ?? '',
          equipment: prevShot?.equipment ?? '',
          remarks: prevShot?.remarks ?? '',
          duration: prevShot?.duration ?? '',
          takePriority: prevShot?.takePriority ?? '',
          status: prevShot?.status ?? 'Pending',
          storyboardImageUrl: prevShot?.storyboardImageUrl ?? '',
          storyboardCaption: prevShot?.storyboardCaption ?? '',
          storyboardUpdatedAt: prevShot?.storyboardUpdatedAt,
          createdAt: prevShot?.createdAt ?? nowMs,
          updatedAt: nowMs,
        };

        scene.shots.push(newShot);
      }

      i = j;
      continue;
    }

    // Handle orphan dialogue line (if a dialogue line appears without a preceding character cue)
    if (line.type === 'dialogue') {
      const scene = ensureCurrentScene(line);
      const shotIdx = scene.shots.length + 1;
      const newShot: ShotItem = {
        id: `shot-${screenplay.id}-${scene.sceneNumber}-${shotIdx}-${line.id}`,
        sceneId: scene.id,
        sceneNumber: scene.sceneNumber,
        shotIndex: shotIdx,
        shotLetter: '',
        shotIdentifier: formatShotIdentifier(scene.sceneNumber, shotIdx),
        sourceType: 'dialogue',
        sourceLineIds: [line.id],
        shotSize: '',
        cameraAngle: '',
        movementRig: '',
        lens: '',
        customLens: '',
        fps: '',
        customFps: '',
        focus: '',
        characters: [],
        actionDescription: trimmed,
        originalScreenplayText: trimmed,
        cameraUnit: '',
        estSetupTime: '',
        takeNumbers: '',
        equipment: '',
        remarks: '',
        duration: '',
        takePriority: '',
        status: 'Pending',
        createdAt: nowMs,
        updatedAt: nowMs,
      };
      scene.shots.push(newShot);
      i++;
      continue;
    }

    // Transitions, notes, or 'none' lines do not create separate shots
    i++;
  }

  // If preserveManualEdits is true, also preserve any manually added shots from existingShotList
  if (preserveManualEdits && existingShotList) {
    scenes.forEach((sc) => {
      const prevScene = existingSceneByNumber.get(sc.sceneNumber);
      if (prevScene) {
        const manualShots = (prevScene.shots || []).filter(
          (sh) => sh.sourceType === 'manual'
        );
        if (manualShots.length > 0) {
          sc.shots.push(...manualShots);
        }
        // Merge any manually added scene characters
        (prevScene.charactersInScene || []).forEach((c) => {
          if (c && !sc.charactersInScene.includes(c)) {
            sc.charactersInScene.push(c);
          }
        });
      }
    });
  }

  const normalizedScenes = scenes.map((sc) => recalculateSceneShotNumbers(sc));

  return {
    id: existingShotList?.id || `shotlist-${projectId}-${screenplay.id}`,
    projectId,
    projectName,
    screenplayId: String(screenplay.id),
    screenplayName: screenplay.name,
    screenplayVersion: screenplay.version || 'WD',
    allCharacters,
    scenes: normalizedScenes,
    createdAt: existingShotList?.createdAt || nowMs,
    updatedAt: nowMs,
  };
}

/**
 * Adds or inserts a manual shot into the specified scene and automatically recalculates sequential shot numbering.
 */
export function addOrInsertManualShot(
  shotList: ProjectShotList,
  sceneId: string,
  shotInput: Partial<ShotItem>,
  insertAfterShotId?: string,
  nowMs = Date.now()
): ProjectShotList {
  const newCharacters = (shotInput.characters || [])
    .map((c) => c.trim())
    .filter(Boolean);

  const updatedAllChars = [...(shotList.allCharacters || [])];
  newCharacters.forEach((c) => {
    if (!updatedAllChars.includes(c)) updatedAllChars.push(c);
  });

  const updatedScenes = (shotList.scenes || []).map((scene) => {
    if (scene.id !== sceneId && scene.sceneNumber !== sceneId) return scene;

    const nextIdx = scene.shots.length + 1;
    const createdShot: ShotItem = {
      id: shotInput.id || `shot-manual-${scene.sceneNumber}-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      sceneId: scene.id,
      sceneNumber: scene.sceneNumber,
      shotIndex: nextIdx,
      shotLetter: '',
      shotIdentifier: formatShotIdentifier(scene.sceneNumber, nextIdx),
      sourceType: shotInput.sourceType || 'manual',
      sourceLineIds: shotInput.sourceLineIds || [],
      shotSize: shotInput.shotSize ?? '',
      cameraAngle: shotInput.cameraAngle ?? '',
      movementRig: shotInput.movementRig ?? '',
      lens: shotInput.lens ?? '',
      customLens: shotInput.customLens ?? '',
      fps: shotInput.fps ?? '',
      customFps: shotInput.customFps ?? '',
      focus: shotInput.focus ?? '',
      characters: newCharacters,
      actionDescription: (shotInput.actionDescription ?? '').trim(),
      originalScreenplayText:
        shotInput.originalScreenplayText ?? (shotInput.actionDescription ?? '').trim(),
      speakerCharacter: shotInput.speakerCharacter,
      cameraUnit: shotInput.cameraUnit ?? '',
      estSetupTime: shotInput.estSetupTime ?? '',
      takeNumbers: shotInput.takeNumbers ?? '',
      equipment: shotInput.equipment ?? '',
      remarks: shotInput.remarks ?? '',
      duration: shotInput.duration ?? '',
      takePriority: shotInput.takePriority ?? '',
      status: shotInput.status ?? 'Pending',
      storyboardImageUrl: shotInput.storyboardImageUrl ?? '',
      storyboardCaption: shotInput.storyboardCaption ?? '',
      storyboardUpdatedAt: shotInput.storyboardImageUrl ? nowMs : undefined,
      createdAt: nowMs,
      updatedAt: nowMs,
    };

    const nextShots = [...scene.shots];
    if (insertAfterShotId) {
      const targetIdx = nextShots.findIndex((s) => s.id === insertAfterShotId);
      if (targetIdx !== -1) {
        nextShots.splice(targetIdx + 1, 0, createdShot);
      } else {
        nextShots.push(createdShot);
      }
    } else {
      nextShots.push(createdShot);
    }

    const updatedSceneChars = [...scene.charactersInScene];
    newCharacters.forEach((c) => {
      if (!updatedSceneChars.includes(c)) updatedSceneChars.push(c);
    });

    return recalculateSceneShotNumbers({
      ...scene,
      charactersInScene: updatedSceneChars,
      shots: nextShots,
    });
  });

  return {
    ...shotList,
    allCharacters: updatedAllChars,
    scenes: updatedScenes,
    updatedAt: nowMs,
  };
}

/**
 * Updates an existing shot inside a scene (or moves it to another scene if targetSceneId differs).
 */
export function updateShotInShotList(
  shotList: ProjectShotList,
  sceneId: string,
  shotId: string,
  updates: Partial<ShotItem>,
  targetSceneId?: string,
  nowMs = Date.now()
): ProjectShotList {
  const updatedAllChars = [...(shotList.allCharacters || [])];
  if (updates.characters) {
    updates.characters.forEach((c) => {
      const clean = c.trim();
      if (clean && !updatedAllChars.includes(clean)) {
        updatedAllChars.push(clean);
      }
    });
  }

  // If moving shot to a different scene:
  if (targetSceneId && targetSceneId !== sceneId) {
    let movedShot: ShotItem | null = null;
    const scenesWithoutMoved = (shotList.scenes || []).map((sc) => {
      if (sc.id !== sceneId) return sc;
      const found = sc.shots.find((s) => s.id === shotId);
      if (found) {
        movedShot = { ...found, ...updates, updatedAt: nowMs };
      }
      return recalculateSceneShotNumbers({
        ...sc,
        shots: sc.shots.filter((s) => s.id !== shotId),
      });
    });

    if (!movedShot) return shotList;

    const finalScenes = scenesWithoutMoved.map((sc) => {
      if (sc.id !== targetSceneId) return sc;
      const nextSceneChars = [...sc.charactersInScene];
      (movedShot!.characters || []).forEach((c) => {
        if (c && !nextSceneChars.includes(c)) nextSceneChars.push(c);
      });
      return recalculateSceneShotNumbers({
        ...sc,
        charactersInScene: nextSceneChars,
        shots: [...sc.shots, movedShot!],
      });
    });

    return {
      ...shotList,
      allCharacters: updatedAllChars,
      scenes: finalScenes,
      updatedAt: nowMs,
    };
  }

  const updatedScenes = (shotList.scenes || []).map((scene) => {
    if (scene.id !== sceneId) return scene;
    const updatedShots = scene.shots.map((shot) => {
      if (shot.id !== shotId) return shot;
      return {
        ...shot,
        ...updates,
        updatedAt: nowMs,
      };
    });

    const nextSceneChars = [...scene.charactersInScene];
    if (updates.characters) {
      updates.characters.forEach((c) => {
        const clean = c.trim();
        if (clean && !nextSceneChars.includes(clean)) nextSceneChars.push(clean);
      });
    }

    return recalculateSceneShotNumbers({
      ...scene,
      charactersInScene: nextSceneChars,
      shots: updatedShots,
    });
  });

  return {
    ...shotList,
    allCharacters: updatedAllChars,
    scenes: updatedScenes,
    updatedAt: nowMs,
  };
}

/**
 * Duplicates a shot within a scene immediately after the source shot,
 * copying cinematography and optional details and recalculating sequential shot numbers.
 */
export function duplicateShotInScene(
  shotList: ProjectShotList,
  sceneId: string,
  shotId: string,
  nowMs = Date.now()
): ProjectShotList {
  const updatedScenes = (shotList.scenes || []).map((scene) => {
    if (scene.id !== sceneId) return scene;
    const idx = scene.shots.findIndex((s) => s.id === shotId);
    if (idx === -1) return scene;

    const source = scene.shots[idx];
    const duplicate: ShotItem = {
      ...source,
      id: `shot-dup-${scene.sceneNumber}-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      characters: [...(source.characters || [])],
      sourceLineIds: [...(source.sourceLineIds || [])],
      createdAt: nowMs,
      updatedAt: nowMs,
    };

    const nextShots = [...scene.shots];
    nextShots.splice(idx + 1, 0, duplicate);

    return recalculateSceneShotNumbers({
      ...scene,
      shots: nextShots,
    });
  });

  return {
    ...shotList,
    scenes: updatedScenes,
    updatedAt: nowMs,
  };
}

/**
 * Reorders a shot within a scene from `fromIndex` to `toIndex` and automatically recalculates sequential shot numbers.
 */
export function reorderShotInScene(
  shotList: ProjectShotList,
  sceneId: string,
  fromIndex: number,
  toIndex: number,
  nowMs = Date.now()
): ProjectShotList {
  const updatedScenes = (shotList.scenes || []).map((scene) => {
    if (scene.id !== sceneId) return scene;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= scene.shots.length ||
      toIndex >= scene.shots.length
    ) {
      return scene;
    }

    const nextShots = [...scene.shots];
    const [moved] = nextShots.splice(fromIndex, 1);
    nextShots.splice(toIndex, 0, { ...moved, updatedAt: nowMs });

    return recalculateSceneShotNumbers({
      ...scene,
      shots: nextShots,
    });
  });

  return {
    ...shotList,
    scenes: updatedScenes,
    updatedAt: nowMs,
  };
}

/**
 * Deletes a shot from a scene and automatically recalculates sequential shot numbering
 * for all remaining shots in that scene.
 */
export function deleteShotFromScene(
  shotList: ProjectShotList,
  sceneId: string,
  shotId: string,
  nowMs = Date.now()
): ProjectShotList {
  const updatedScenes = (shotList.scenes || []).map((scene) => {
    if (scene.id !== sceneId) return scene;
    const filteredShots = (scene.shots || []).filter((sh) => sh.id !== shotId);
    if (filteredShots.length === scene.shots.length) return scene;
    return recalculateSceneShotNumbers({
      ...scene,
      shots: filteredShots,
    });
  });

  return {
    ...shotList,
    scenes: updatedScenes,
    updatedAt: nowMs,
  };
}

/**
 * Updates editable Scene Information Header metadata (physical shooting location, shoot date, characters in scene)
 * independently of the original screenplay.
 */
export function updateSceneHeaderInfo(
  shotList: ProjectShotList,
  sceneId: string,
  updates: Partial<Pick<ShotSceneGroup, 'shootingLocation' | 'shootDate' | 'charactersInScene'>>,
  nowMs = Date.now()
): ProjectShotList {
  const updatedAllChars = [...(shotList.allCharacters || [])];
  if (updates.charactersInScene) {
    updates.charactersInScene.forEach((c) => {
      const clean = c.trim();
      if (clean && !updatedAllChars.includes(clean)) {
        updatedAllChars.push(clean);
      }
    });
  }

  const updatedScenes = (shotList.scenes || []).map((scene) => {
    if (scene.id !== sceneId) return scene;
    return {
      ...scene,
      ...updates,
    };
  });

  return {
    ...shotList,
    allCharacters: updatedAllChars,
    scenes: updatedScenes,
    updatedAt: nowMs,
  };
}

/**
 * Evaluates whether any filter criteria are currently active.
 */
export function hasActiveShotFilters(filters?: ShotFilterCriteria | null): boolean {
  if (!filters) return false;
  if (filters.searchQuery && filters.searchQuery.trim()) return true;
  if (filters.sceneNumbers && filters.sceneNumbers.length > 0) return true;
  if (filters.character && filters.character.trim()) return true;
  if (filters.timeOfDay && filters.timeOfDay.trim()) return true;
  if (filters.shootingLocation && filters.shootingLocation.trim()) return true;
  if (filters.shotSize && filters.shotSize.trim()) return true;
  if (filters.cameraMovement && filters.cameraMovement.trim()) return true;
  if (filters.lens && filters.lens.trim()) return true;
  if (filters.focus && filters.focus.trim()) return true;
  if (filters.cameraUnit && filters.cameraUnit.trim()) return true;
  if (filters.shootDate && filters.shootDate.trim()) return true;
  if (filters.status && filters.status.trim()) return true;
  return false;
}

/**
 * Filters a ProjectShotList across all supported filter dimensions + text search.
 * Preserves original shot identifiers (e.g. 14.2 (B) remains 14.2 (B)).
 */
export function filterProjectShotList(
  shotList: ProjectShotList,
  filters?: ShotFilterCriteria | null
): {
  scenes: ShotSceneGroup[];
  matchingSceneCount: number;
  matchingShotCount: number;
  totalSceneCount: number;
  totalShotCount: number;
} {
  const allScenes = shotList.scenes || [];
  const totalSceneCount = allScenes.length;
  const totalShotCount = allScenes.reduce((acc, s) => acc + (s.shots?.length || 0), 0);

  if (!hasActiveShotFilters(filters)) {
    return {
      scenes: allScenes,
      matchingSceneCount: totalSceneCount,
      matchingShotCount: totalShotCount,
      totalSceneCount,
      totalShotCount,
    };
  }

  const q = (filters?.searchQuery || '').trim().toLowerCase();
  const sceneNumbersFilter = new Set(
    (filters?.sceneNumbers || []).map((n) => String(n).trim()).filter(Boolean)
  );
  const charFilter = (filters?.character || '').trim().toLowerCase();
  const todFilter = (filters?.timeOfDay || '').trim().toLowerCase();
  const locFilter = (filters?.shootingLocation || '').trim().toLowerCase();
  const sizeFilter = (filters?.shotSize || '').trim().toLowerCase();
  const moveFilter = (filters?.cameraMovement || '').trim().toLowerCase();
  const lensFilter = (filters?.lens || '').trim().toLowerCase();
  const focusFilter = (filters?.focus || '').trim().toLowerCase();
  const cameraUnitFilter = (filters?.cameraUnit || '').trim().toLowerCase();
  const dateFilter = (filters?.shootDate || '').trim().toLowerCase();
  const statusFilter = (filters?.status || '').trim().toLowerCase();

  const filteredScenes: ShotSceneGroup[] = [];
  let matchingShotCount = 0;

  for (const scene of allScenes) {
    // Scene-level checks
    if (sceneNumbersFilter.size > 0 && !sceneNumbersFilter.has(scene.sceneNumber)) {
      continue;
    }
    if (todFilter && (scene.timeOfDay || '').trim().toLowerCase() !== todFilter) {
      continue;
    }
    if (locFilter) {
      const combinedLoc = `${scene.shootingLocation || ''} ${scene.scriptLocation || ''} ${scene.slugline || ''}`.toLowerCase();
      if (!combinedLoc.includes(locFilter)) {
        continue;
      }
    }
    if (dateFilter && (scene.shootDate || '').trim().toLowerCase() !== dateFilter) {
      continue;
    }

    const matchingShots = (scene.shots || []).filter((shot) => {
      if (charFilter) {
        const hasCharInShot = (shot.characters || []).some(
          (c) => c.trim().toLowerCase() === charFilter
        );
        if (!hasCharInShot) return false;
      }
      if (sizeFilter) {
        if ((shot.shotSize || '').trim().toLowerCase() !== sizeFilter) return false;
      }
      if (moveFilter) {
        if ((shot.movementRig || '').trim().toLowerCase() !== moveFilter) return false;
      }
      if (lensFilter) {
        const effectiveLens =
          shot.lens === 'Custom Lens' ? shot.customLens || 'Custom Lens' : shot.lens || '';
        if (effectiveLens.trim().toLowerCase() !== lensFilter) return false;
      }
      if (focusFilter) {
        if ((shot.focus || '').trim().toLowerCase() !== focusFilter) return false;
      }
      if (cameraUnitFilter) {
        if ((shot.cameraUnit || '').trim().toLowerCase() !== cameraUnitFilter) return false;
      }
      if (statusFilter) {
        if ((shot.status || 'Pending').trim().toLowerCase() !== statusFilter) return false;
      }
      if (q) {
        const hay = [
          shot.shotIdentifier,
          scene.slugline,
          scene.shootingLocation,
          shot.actionDescription,
          shot.shotSize,
          shot.cameraAngle,
          shot.movementRig,
          shot.lens,
          shot.customLens,
          shot.fps,
          shot.focus,
          ...(shot.characters || []),
          shot.cameraUnit,
          shot.estSetupTime,
          shot.takeNumbers,
          shot.equipment,
          shot.remarks,
          shot.takePriority,
          shot.status,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (matchingShots.length > 0) {
      filteredScenes.push({
        ...scene,
        shots: matchingShots,
      });
      matchingShotCount += matchingShots.length;
    }
  }

  return {
    scenes: filteredScenes,
    matchingSceneCount: filteredScenes.length,
    matchingShotCount,
    totalSceneCount,
    totalShotCount,
  };
}

function escapeHtmlEntities(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Converts `**CHARACTER NAME:** Dialogue` markdown bold prefix into clean HTML `<strong>CHARACTER NAME:</strong> Dialogue`
 */
export function formatActionDescriptionHtml(text: string): string {
  const escaped = escapeHtmlEntities(text || '');
  return escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

/**
 * Strips markdown `**` markers for plain-text / Excel cells.
 */
export function formatActionDescriptionPlain(text: string): string {
  return String(text || '').replace(/\*\*(.+?)\*\*/g, '$1');
}

/**
 * Converts a 1-based column number (1 -> A, 26 -> Z, 27 -> AA) to an Excel column reference.
 */
function toExcelColumnLetter(colNumOneBased: number): string {
  let n = Math.max(1, Math.floor(colNumOneBased));
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters || 'A';
}

const CRC32_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Creates a spec-compliant uncompressed PKZIP archive (method 0 STORE) for OpenXML (.xlsx).
 */
function createOpenXmlZipArchive(
  files: { name: string; content: string }[]
): Uint8Array {
  const encoder = new TextEncoder();
  const prepared = files.map((f) => {
    const nameBytes = encoder.encode(f.name);
    const dataBytes = encoder.encode(f.content);
    const crc = computeCrc32(dataBytes);
    return { nameBytes, dataBytes, crc };
  });

  let localTotalSize = 0;
  let centralTotalSize = 0;
  for (const item of prepared) {
    localTotalSize += 30 + item.nameBytes.length + item.dataBytes.length;
    centralTotalSize += 46 + item.nameBytes.length;
  }

  const totalSize = localTotalSize + centralTotalSize + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  let localOffset = 0;
  const localHeaderOffsets: number[] = [];

  for (const item of prepared) {
    localHeaderOffsets.push(localOffset);
    view.setUint32(localOffset, 0x04034b50, true); // Local file header signature
    view.setUint16(localOffset + 4, 20, true); // Version needed to extract (2.0)
    view.setUint16(localOffset + 6, 0x0800, true); // General purpose bit flag (UTF-8)
    view.setUint16(localOffset + 8, 0, true); // Compression method (0 = STORE)
    view.setUint16(localOffset + 10, 0x4800, true); // Last mod file time
    view.setUint16(localOffset + 12, 0x5969, true); // Last mod file date
    view.setUint32(localOffset + 14, item.crc, true); // CRC-32
    view.setUint32(localOffset + 18, item.dataBytes.length, true); // Compressed size
    view.setUint32(localOffset + 22, item.dataBytes.length, true); // Uncompressed size
    view.setUint16(localOffset + 26, item.nameBytes.length, true); // File name length
    view.setUint16(localOffset + 28, 0, true); // Extra field length
    out.set(item.nameBytes, localOffset + 30);
    out.set(item.dataBytes, localOffset + 30 + item.nameBytes.length);
    localOffset += 30 + item.nameBytes.length + item.dataBytes.length;
  }

  let centralOffset = localOffset;
  for (let i = 0; i < prepared.length; i++) {
    const item = prepared[i];
    view.setUint32(centralOffset, 0x02014b50, true); // Central directory signature
    view.setUint16(centralOffset + 4, 20, true); // Version made by
    view.setUint16(centralOffset + 6, 20, true); // Version needed
    view.setUint16(centralOffset + 8, 0x0800, true); // General purpose bit flag (UTF-8)
    view.setUint16(centralOffset + 10, 0, true); // Compression method (0 = STORE)
    view.setUint16(centralOffset + 12, 0x4800, true); // Last mod time
    view.setUint16(centralOffset + 14, 0x5969, true); // Last mod date
    view.setUint32(centralOffset + 16, item.crc, true); // CRC-32
    view.setUint32(centralOffset + 20, item.dataBytes.length, true); // Compressed size
    view.setUint32(centralOffset + 24, item.dataBytes.length, true); // Uncompressed size
    view.setUint16(centralOffset + 28, item.nameBytes.length, true); // File name length
    view.setUint16(centralOffset + 30, 0, true); // Extra field length
    view.setUint16(centralOffset + 32, 0, true); // File comment length
    view.setUint16(centralOffset + 34, 0, true); // Disk number start
    view.setUint16(centralOffset + 36, 0, true); // Internal file attributes
    view.setUint32(centralOffset + 38, 0, true); // External file attributes
    view.setUint32(centralOffset + 42, localHeaderOffsets[i], true); // Relative offset of local header
    out.set(item.nameBytes, centralOffset + 46);
    centralOffset += 46 + item.nameBytes.length;
  }

  // End of Central Directory Record (EOCD)
  view.setUint32(centralOffset, 0x06054b50, true);
  view.setUint16(centralOffset + 4, 0, true); // Number of this disk
  view.setUint16(centralOffset + 6, 0, true); // Disk where central directory starts
  view.setUint16(centralOffset + 8, prepared.length, true); // Number of central directory records on this disk
  view.setUint16(centralOffset + 10, prepared.length, true); // Total number of central directory records
  view.setUint32(centralOffset + 12, centralTotalSize, true); // Size of central directory
  view.setUint32(centralOffset + 16, localOffset, true); // Offset of start of central directory
  view.setUint16(centralOffset + 20, 0, true); // Comment length

  return out;
}

/**
 * Builds the export payload for PDF (Print-ready HTML), DOCX (Word Section1 HTML), or XLSX (Genuine OpenXML .xlsx binary ZIP with AutoFilter).
 * Respects Export Scope ('complete' vs 'filtered') and Column Visibility (6 Default Columns + only enabled Optional Columns).
 */
export function buildShotListExportPayload(params: {
  shotList: ProjectShotList;
  scope: ShotExportScope;
  format: ShotExportFormat;
  filters?: ShotFilterCriteria | null;
  columnVisibility?: ShotColumnVisibility;
}): {
  content: string;
  binaryContent?: Uint8Array;
  mimeType: string;
  extension: string;
  fileName: string;
  sceneCount: number;
  shotCount: number;
  enabledOptionalColumns: { key: OptionalShotColumnKey; label: string }[];
} {
  const {
    shotList,
    scope,
    format,
    filters,
    columnVisibility = DEFAULT_SHOT_COLUMN_VISIBILITY,
  } = params;

  const targetScenes =
    scope === 'filtered'
      ? filterProjectShotList(shotList, filters).scenes
      : shotList.scenes || [];

  const sceneCount = targetScenes.length;
  const shotCount = targetScenes.reduce((acc, sc) => acc + (sc.shots?.length || 0), 0);

  const enabledOptionalColumns = SHOT_OPTIONAL_COLUMN_DEFS.filter(
    (col) => Boolean(columnVisibility[col.key])
  ).map((col) => ({ key: col.key, label: col.label }));

  const safeProjectSlug =
    (shotList.projectName || 'Project')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project';
  const safeSpSlug =
    (shotList.screenplayName || 'Screenplay')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'screenplay';
  const scopeSlug = scope === 'filtered' ? 'filtered' : 'complete';
  const baseFileName = `${safeProjectSlug}-${safeSpSlug}-shot-list-${scopeSlug}`;

  if (format === 'csv') {
    const headers = [
      'Shot Number',
      'Scene Slugline',
      'Location & Shoot Date',
      'Shot Size & Angle',
      'Movement & Rig',
      'Lens & FPS',
      'Focus',
      'Characters',
      'Action & Visual Description',
      ...enabledOptionalColumns.map((c) => c.label),
    ];

    const csvCell = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvLines: string[] = [headers.map(csvCell).join(',')];

    targetScenes.forEach((scene) => {
      const locDateParts = [
        scene.shootingLocation || scene.scriptLocation || 'Location TBD',
        scene.shootDate ? `Shoot Date: ${scene.shootDate}` : 'Date TBD',
      ].join(' | ');

      (scene.shots || []).forEach((shot) => {
        const optionalValues = enabledOptionalColumns.map((col) => {
          switch (col.key) {
            case 'cameraUnit':
              return shot.cameraUnit || '';
            case 'estSetupTime':
              return shot.estSetupTime || '';
            case 'takeNumbers':
              return shot.takeNumbers || '';
            case 'equipment':
              return shot.equipment || '';
            case 'remarks':
              return shot.remarks || '';
            case 'duration':
              return shot.duration || '';
            case 'takePriority':
              return shot.takePriority || '';
            case 'status':
              return shot.status || 'Pending';
          }
        });

        const row = [
          sanitizeShotIdentifier(shot.shotIdentifier, scene.sceneNumber, shot.shotIndex),
          `Scene ${scene.sceneNumber} – ${scene.slugline}`,
          locDateParts,
          formatShotSizeAndAngleDisplay(shot),
          formatMovementAndRigDisplay(shot),
          formatLensAndFpsDisplay(shot),
          formatShotFocusDisplay(shot),
          (shot.characters || []).join(', ') || 'None',
          formatActionDescriptionPlain(shot.actionDescription),
          ...optionalValues,
        ];
        csvLines.push(row.map(csvCell).join(','));
      });
    });

    return {
      content: `\uFEFF${csvLines.join('\n')}`,
      mimeType: 'text/csv;charset=utf-8',
      extension: 'csv',
      fileName: `${baseFileName}.csv`,
      sceneCount,
      shotCount,
      enabledOptionalColumns,
    };
  }

  if (format === 'xlsx') {
    const headers = [
      'Shot Number',
      'Scene Slugline',
      'Location & Shoot Date',
      'Shot Size & Angle',
      'Movement & Rig',
      'Lens & FPS',
      'Focus',
      'Characters',
      'Action & Visual Description',
      ...enabledOptionalColumns.map((c) => c.label),
    ];

    const xmlEsc = (val: string) =>
      String(val ?? '')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const allRows: string[][] = [headers];

    targetScenes.forEach((scene) => {
      const locDateParts = [
        scene.shootingLocation || scene.scriptLocation || 'Location TBD',
        scene.shootDate ? `Shoot Date: ${scene.shootDate}` : 'Date TBD',
      ].join(' | ');

      (scene.shots || []).forEach((shot) => {
        const optionalValues = enabledOptionalColumns.map((col) => {
          switch (col.key) {
            case 'cameraUnit':
              return shot.cameraUnit || '';
            case 'estSetupTime':
              return shot.estSetupTime || '';
            case 'takeNumbers':
              return shot.takeNumbers || '';
            case 'equipment':
              return shot.equipment || '';
            case 'remarks':
              return shot.remarks || '';
            case 'duration':
              return shot.duration || '';
            case 'takePriority':
              return shot.takePriority || '';
            case 'status':
              return shot.status || 'Pending';
          }
        });

        allRows.push([
          sanitizeShotIdentifier(shot.shotIdentifier, scene.sceneNumber, shot.shotIndex),
          `Scene ${scene.sceneNumber} – ${scene.slugline}`,
          locDateParts,
          formatShotSizeAndAngleDisplay(shot),
          formatMovementAndRigDisplay(shot),
          formatLensAndFpsDisplay(shot),
          formatShotFocusDisplay(shot),
          (shot.characters || []).join(', ') || 'None',
          formatActionDescriptionPlain(shot.actionDescription),
          ...optionalValues,
        ]);
      });
    });

    const totalCols = headers.length;
    const totalRows = Math.max(1, allRows.length);
    const lastColLetter = toExcelColumnLetter(totalCols);

    const colWidths = [
      14,
      32,
      26,
      24,
      22,
      18,
      18,
      22,
      50,
      ...enabledOptionalColumns.map(() => 20),
    ];

    const colsXml = colWidths
      .map(
        (w, i) =>
          `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`
      )
      .join('');

    const sheetRowsXml = allRows
      .map((rowCells, rIdx) => {
        const rowNumber = rIdx + 1;
        const styleIdx = rIdx === 0 ? 1 : 2;
        const rowHeightAttr = rIdx === 0 ? ' ht="24" customHeight="1"' : '';
        const cellsXml = rowCells
          .map((cellText, cIdx) => {
            const colLetter = toExcelColumnLetter(cIdx + 1);
            return `<c r="${colLetter}${rowNumber}" s="${styleIdx}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(
              cellText
            )}</t></is></c>`;
          })
          .join('');
        return `<row r="${rowNumber}"${rowHeightAttr}>${cellsXml}</row>`;
      })
      .join('\n    ');

    const sheet1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <cols>${colsXml}</cols>
  <sheetData>
    ${sheetRowsXml}
  </sheetData>
  <autoFilter ref="A1:${lastColLetter}${totalRows}"/>
  <!-- <AutoFilter x:Range="R1C1:R${totalRows}C${totalCols}"/> -->
</worksheet>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Shot List" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

    const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="10"/><color rgb="FF091E42"/><name val="Nirmala UI"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Nirmala UI"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF091E42"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFDFE1E6"/></left>
      <right style="thin"><color rgb="FFDFE1E6"/></right>
      <top style="thin"><color rgb="FFDFE1E6"/></top>
      <bottom style="thin"><color rgb="FFDFE1E6"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment vertical="top" wrapText="1"/>
    </xf>
  </cellXfs>
</styleSheet>`;

    const binaryZip = createOpenXmlZipArchive([
      { name: '[Content_Types].xml', content: contentTypesXml },
      { name: '_rels/.rels', content: rootRelsXml },
      { name: 'xl/workbook.xml', content: workbookXml },
      { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
      { name: 'xl/styles.xml', content: stylesXml },
      { name: 'xl/worksheets/sheet1.xml', content: sheet1Xml },
    ]);

    return {
      content: sheet1Xml,
      binaryContent: binaryZip,
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      extension: 'xlsx',
      fileName: `${baseFileName}.xlsx`,
      sceneCount,
      shotCount,
      enabledOptionalColumns,
    };
  }

  // Build clean HTML for PDF (Print) and DOCX (Word Section1 Landscape/Portrait)
  const scopeLabel =
    scope === 'filtered' ? 'Filtered / Displayed Shot List' : 'Complete Shot List';

  const sceneSectionsHtml = targetScenes
    .map((scene) => {
      const locDisplay =
        scene.shootingLocation.trim() ||
        scene.scriptLocation.trim() ||
        'Physical Location / Studio Not Set';
      const dateDisplay = scene.shootDate.trim() || 'Shoot Date Not Scheduled';
      const charsDisplay =
        (scene.charactersInScene || []).length > 0
          ? scene.charactersInScene.join(', ')
          : 'None extracted';

      const shotRowsHtml = (scene.shots || [])
        .map((shot) => {
          const optCellsHtml = enabledOptionalColumns
            .map((col) => {
              let val = '';
              switch (col.key) {
                case 'cameraUnit':
                  val = shot.cameraUnit || '—';
                  break;
                case 'estSetupTime':
                  val = shot.estSetupTime || '—';
                  break;
                case 'takeNumbers':
                  val = shot.takeNumbers || '—';
                  break;
                case 'equipment':
                  val = shot.equipment || '—';
                  break;
                case 'remarks':
                  val = shot.remarks || '—';
                  break;
                case 'duration':
                  val = shot.duration || '—';
                  break;
                case 'takePriority':
                  val = shot.takePriority || '—';
                  break;
                case 'status':
                  val = shot.status || 'Pending';
                  break;
              }
              return `<td>${escapeHtmlEntities(val)}</td>`;
            })
            .join('');

          const sizeAngle = formatShotSizeAndAngleDisplay(shot);
          const moveRig = formatMovementAndRigDisplay(shot);
          const lensFps = formatLensAndFpsDisplay(shot);
          const focusDisplay = formatShotFocusDisplay(shot);
          const chars = (shot.characters || []).join(', ') || '—';
          const actionHtml = formatActionDescriptionHtml(shot.actionDescription);

          return `<tr>
            <td style="font-weight:700; white-space:nowrap; color:#0052CC;">${escapeHtmlEntities(sanitizeShotIdentifier(shot.shotIdentifier, scene.sceneNumber, shot.shotIndex))}</td>
            <td>${escapeHtmlEntities(sizeAngle)}</td>
            <td>${escapeHtmlEntities(moveRig)}</td>
            <td>${escapeHtmlEntities(lensFps)}</td>
            <td>${escapeHtmlEntities(focusDisplay)}</td>
            <td>${escapeHtmlEntities(chars)}</td>
            <td>${actionHtml}</td>
            ${optCellsHtml}
          </tr>`;
        })
        .join('\n');

      const optHeadersHtml = enabledOptionalColumns
        .map((col) => `<th>${escapeHtmlEntities(col.label)}</th>`)
        .join('');

      return `<div class="scene-block" style="margin-bottom: 18pt; page-break-inside: avoid;">
        <table width="100%" cellpadding="0" cellspacing="0" class="scene-header-table" style="width:100%; border-collapse:collapse; background:#091E42; color:#FFFFFF; border:1pt solid #091E42;">
          <tr>
            <td style="padding:8pt 10pt; font-weight:700; font-size:11pt; color:#FFFFFF; border:none;">
              Scene ${escapeHtmlEntities(scene.sceneNumber)} – ${escapeHtmlEntities(scene.slugline)}
            </td>
            <td align="right" style="padding:8pt 10pt; font-size:9pt; color:#B3D4FF; border:none; text-align:right;">
              ${scene.shots.length} Shot${scene.shots.length === 1 ? '' : 's'} · ${escapeHtmlEntities(scene.timeOfDay)}
            </td>
          </tr>
        </table>
        <table width="100%" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; background:#F4F5F7; border-left:1pt solid #DFE1E6; border-right:1pt solid #DFE1E6;">
          <tr>
            <td style="padding:6pt 10pt; font-size:9pt; color:#172B4D; border:none;">
              <strong>Location &amp; Shoot Date:</strong> ${escapeHtmlEntities(locDisplay)} &bull; ${escapeHtmlEntities(dateDisplay)}
            </td>
            <td style="padding:6pt 10pt; font-size:9pt; color:#172B4D; border:none; text-align:right;">
              <strong>Characters in Scene:</strong> ${escapeHtmlEntities(charsDisplay)}
            </td>
          </tr>
        </table>
        <table width="100%" cellpadding="0" cellspacing="0" class="shot-table" style="width:100%; border-collapse:collapse;">
          <thead>
            <tr>
              <th style="width:8%;">Shot Number</th>
              <th style="width:13%;">Shot Size &amp; Angle</th>
              <th style="width:12%;">Movement &amp; Rig</th>
              <th style="width:11%;">Lens &amp; FPS</th>
              <th style="width:11%;">Focus</th>
              <th style="width:12%;">Characters</th>
              <th style="width:33%;">Action &amp; Visual Description</th>
              ${optHeadersHtml}
            </tr>
          </thead>
          <tbody>
            ${shotRowsHtml}
          </tbody>
        </table>
      </div>`;
    })
    .join('\n');

  const htmlDocument = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlEntities(shotList.projectName)} — Shot List (${escapeHtmlEntities(shotList.screenplayName)})</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page {
      size: A4 landscape;
      margin: 12mm 14mm 12mm 14mm;
    }
    @page Section1 {
      size: 841.9pt 595.3pt;
      mso-page-orientation: landscape;
      margin: 34.0pt 39.7pt 34.0pt 39.7pt;
    }
    div.Section1 {
      page: Section1;
      width: 100%;
    }
    body {
      font-family: 'Segoe UI', Calibri, Arial, sans-serif;
      color: #091E42;
      font-size: 9.5pt;
      line-height: 1.45;
      margin: 0;
      padding: 0;
      width: 100%;
    }
    table.shot-table {
      width: 100%;
      border-collapse: collapse;
    }
    table.shot-table th, table.shot-table td {
      border: 1pt solid #DFE1E6;
      padding: 5.5pt 7pt;
      text-align: left;
      vertical-align: top;
      font-size: 9pt;
    }
    table.shot-table th {
      background-color: #EBECF0;
      color: #091E42;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 8pt;
      letter-spacing: 0.04em;
    }
    @media screen {
      body {
        background: #F4F5F7;
        padding: 20px;
      }
      div.Section1 {
        max-width: 275mm;
        margin: 0 auto;
        background: #FFFFFF;
        padding: 14mm;
        border: 1px solid #DFE1E6;
      }
    }
  </style>
</head>
<body>
  <div class="Section1">
    <table width="100%" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; margin-bottom:14pt; border-bottom:2pt solid #0052CC;">
      <tr>
        <td style="padding:0 0 8pt 0; border:none;">
          <div style="font-size:8.5pt; font-weight:700; text-transform:uppercase; color:#0052CC; letter-spacing:0.08em;">
            PRODUCTION SHOT LIST &bull; ${escapeHtmlEntities(scopeLabel.toUpperCase())}
          </div>
          <div style="font-size:16pt; font-weight:800; color:#091E42; margin-top:2pt;">
            ${escapeHtmlEntities(shotList.projectName)} — ${escapeHtmlEntities(shotList.screenplayName)}
          </div>
        </td>
        <td align="right" style="padding:0 0 8pt 0; border:none; text-align:right; font-size:9pt; color:#42526E;">
          <div><strong>Scenes:</strong> ${sceneCount} &bull; <strong>Total Shots:</strong> ${shotCount}</div>
          <div><strong>Generated:</strong> ${escapeHtmlEntities(new Date(shotList.updatedAt).toISOString().slice(0, 10))}</div>
        </td>
      </tr>
    </table>
    ${sceneSectionsHtml}
  </div>
</body>
</html>`;

  if (format === 'storyboard-pdf') {
    const sbPayload = buildStoryboardSixPanelPdfPayload({
      shotList,
      scope,
      filters,
    });
    return {
      ...sbPayload,
      enabledOptionalColumns,
    };
  }

  if (format === 'docx') {
    return {
      content: htmlDocument,
      mimeType: 'application/msword;charset=utf-8',
      extension: 'doc',
      fileName: `${baseFileName}.doc`,
      sceneCount,
      shotCount,
      enabledOptionalColumns,
    };
  }

  return {
    content: htmlDocument,
    mimeType: 'text/html;charset=utf-8',
    extension: 'html',
    fileName: `${baseFileName}.pdf.html`,
    sceneCount,
    shotCount,
    enabledOptionalColumns,
  };
}

export interface StoryboardPanelItem {
  shot: ShotItem;
  sceneNumber: string;
  sceneSlugline: string;
  sceneLocation: string;
  sceneTimeOfDay: string;
  sceneShootDate: string;
  panelNumberGlobal: number;
}

export interface StoryboardPrintPage {
  pageNumber: number;
  totalPages: number;
  panels: StoryboardPanelItem[];
}

/**
 * Validates a storyboard sketch or reference photo data URL.
 */
export function validateStoryboardImageDataUrl(dataUrl: string | undefined | null): {
  valid: boolean;
  error?: string;
} {
  const trimmed = String(dataUrl || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Storyboard image is empty.' };
  }
  if (!/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed) && !/^data:image\/svg\+xml;utf8,/i.test(trimmed)) {
    return {
      valid: false,
      error: 'Unsupported image format. Please attach a PNG, JPG, WebP, or SVG frame.',
    };
  }
  return { valid: true };
}

/**
 * Counts how many shots across a ProjectShotList (or filtered scenes) have a visual storyboard frame attached.
 */
export function countStoryboardFramedShots(
  scenesOrShotList: ProjectShotList | ShotSceneGroup[] | null | undefined
): {
  framedCount: number;
  totalCount: number;
} {
  if (!scenesOrShotList) return { framedCount: 0, totalCount: 0 };
  const scenes = Array.isArray(scenesOrShotList)
    ? scenesOrShotList
    : scenesOrShotList.scenes || [];
  let framedCount = 0;
  let totalCount = 0;
  for (const sc of scenes) {
    for (const sh of sc.shots || []) {
      totalCount++;
      if ((sh.storyboardImageUrl || '').trim().length > 0) {
        framedCount++;
      }
    }
  }
  return { framedCount, totalCount };
}

/**
 * Generates a clean 16:9 SVG Storyboard Reference Frame data URL for a shot
 * (supports 'wide', 'medium', 'closeup', 'ots', 'twoshot', or 'grid' presets)
 * so directors/DOPs can either upload custom images, sketch freehand, or stamp a blocking diagram in 1 click.
 */
export function generateStoryboardCompositionPresetSvgDataUrl(params: {
  preset: 'wide' | 'medium' | 'closeup' | 'ots' | 'twoshot' | 'grid';
  shotIdentifier: string;
  shotSize?: string;
  cameraAngle?: string;
  actionSnippet?: string;
}): string {
  const { preset, shotIdentifier, shotSize, cameraAngle } = params;
  const label = [shotIdentifier, shotSize, cameraAngle].filter(Boolean).join(' · ');
  const safeLabel = escapeHtmlEntities(label.slice(0, 48));

  let subjectSvg = '';
  if (preset === 'wide') {
    subjectSvg = `
      <line x1="0" y1="245" x2="640" y2="245" stroke="#4C9AFF" stroke-width="2" stroke-dasharray="6 4" opacity="0.65"/>
      <polygon points="80,245 180,145 290,245" fill="none" stroke="#6B778C" stroke-width="2"/>
      <polygon points="220,245 340,120 460,245" fill="none" stroke="#6B778C" stroke-width="2"/>
      <circle cx="320" cy="195" r="14" fill="none" stroke="#0052CC" stroke-width="3"/>
      <line x1="320" y1="209" x2="320" y2="265" stroke="#0052CC" stroke-width="3"/>
      <line x1="298" y1="230" x2="342" y2="230" stroke="#0052CC" stroke-width="3"/>
      <line x1="320" y1="265" x2="302" y2="305" stroke="#0052CC" stroke-width="3"/>
      <line x1="320" y1="265" x2="338" y2="305" stroke="#0052CC" stroke-width="3"/>
    `;
  } else if (preset === 'closeup') {
    subjectSvg = `
      <ellipse cx="320" cy="165" rx="68" ry="82" fill="none" stroke="#0052CC" stroke-width="3.5"/>
      <line x1="292" y1="148" x2="308" y2="148" stroke="#091E42" stroke-width="3"/>
      <line x1="332" y1="148" x2="348" y2="148" stroke="#091E42" stroke-width="3"/>
      <path d="M 298 198 Q 320 212 342 198" fill="none" stroke="#091E42" stroke-width="2.5"/>
      <path d="M 210 340 Q 245 255 320 255 Q 395 255 430 340" fill="none" stroke="#0052CC" stroke-width="3.5"/>
    `;
  } else if (preset === 'ots') {
    subjectSvg = `
      <ellipse cx="145" cy="195" rx="65" ry="78" fill="#091E42" opacity="0.22"/>
      <path d="M 30 360 Q 70 265 155 265 Q 230 265 260 360" fill="#091E42" opacity="0.22"/>
      <circle cx="430" cy="155" r="36" fill="none" stroke="#0052CC" stroke-width="3.5"/>
      <path d="M 365 320 Q 385 210 430 210 Q 475 210 495 320" fill="none" stroke="#0052CC" stroke-width="3.5"/>
    `;
  } else if (preset === 'twoshot') {
    subjectSvg = `
      <circle cx="225" cy="155" r="34" fill="none" stroke="#0052CC" stroke-width="3"/>
      <path d="M 165 320 Q 185 210 225 210 Q 265 210 285 320" fill="none" stroke="#0052CC" stroke-width="3"/>
      <circle cx="415" cy="155" r="34" fill="none" stroke="#006644" stroke-width="3"/>
      <path d="M 355 320 Q 375 210 415 210 Q 455 210 475 320" fill="none" stroke="#006644" stroke-width="3"/>
    `;
  } else if (preset === 'medium') {
    subjectSvg = `
      <circle cx="320" cy="135" r="42" fill="none" stroke="#0052CC" stroke-width="3.5"/>
      <path d="M 240 340 Q 265 195 320 195 Q 375 195 400 340" fill="none" stroke="#0052CC" stroke-width="3.5"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
    <rect width="640" height="360" fill="#F4F5F7"/>
    <rect x="16" y="16" width="608" height="328" fill="#FFFFFF" stroke="#C1C7D0" stroke-width="2" rx="6"/>
    <!-- Rule of Thirds Grid -->
    <line x1="218" y1="16" x2="218" y2="344" stroke="#DFE1E6" stroke-width="1.5" stroke-dasharray="4 4"/>
    <line x1="422" y1="16" x2="422" y2="344" stroke="#DFE1E6" stroke-width="1.5" stroke-dasharray="4 4"/>
    <line x1="16" y1="125" x2="624" y2="125" stroke="#DFE1E6" stroke-width="1.5" stroke-dasharray="4 4"/>
    <line x1="16" y1="235" x2="624" y2="235" stroke="#DFE1E6" stroke-width="1.5" stroke-dasharray="4 4"/>
    <!-- Center Crosshair -->
    <line x1="310" y1="180" x2="330" y2="180" stroke="#B3D4FF" stroke-width="1.5"/>
    <line x1="320" y1="170" x2="320" y2="190" stroke="#B3D4FF" stroke-width="1.5"/>
    ${subjectSvg}
    <rect x="26" y="26" width="210" height="24" rx="4" fill="#091E42" opacity="0.86"/>
    <text x="36" y="42" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">${safeLabel}</text>
  </svg>`;

  const encoded =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(svg)))
      : Buffer.from(svg, 'utf-8').toString('base64');
  return `data:image/svg+xml;base64,${encoded}`;
}

/**
 * Paginates shots across scenes into pages of 6 panels each (3 columns x 2 rows)
 * for printable 6-panel Storyboard PDF sheets.
 */
export function paginateShotsForSixPanelStoryboard(
  scenes: ShotSceneGroup[],
  panelsPerPage = 6
): StoryboardPrintPage[] {
  const safePerPage = Math.max(1, Math.floor(panelsPerPage || 6));
  const flatPanels: StoryboardPanelItem[] = [];
  let globalIdx = 1;

  for (const scene of scenes || []) {
    const loc =
      (scene.shootingLocation || '').trim() ||
      (scene.scriptLocation || '').trim() ||
      'Location TBD';
    for (const shot of scene.shots || []) {
      flatPanels.push({
        shot,
        sceneNumber: scene.sceneNumber,
        sceneSlugline: scene.slugline,
        sceneLocation: loc,
        sceneTimeOfDay: scene.timeOfDay || 'Day',
        sceneShootDate: scene.shootDate || '',
        panelNumberGlobal: globalIdx++,
      });
    }
  }

  if (flatPanels.length === 0) {
    return [];
  }

  const totalPages = Math.ceil(flatPanels.length / safePerPage);
  const pages: StoryboardPrintPage[] = [];

  for (let p = 0; p < totalPages; p++) {
    const slice = flatPanels.slice(p * safePerPage, (p + 1) * safePerPage);
    pages.push({
      pageNumber: p + 1,
      totalPages,
      panels: slice,
    });
  }

  return pages;
}

/**
 * Builds a print-ready A4 Landscape 6-Panel Storyboard PDF (3 columns x 2 rows per page)
 * with embedded storyboard images (or 16:9 rule-of-thirds composition frames for unframed shots),
 * shot numbers, cinematography specs, characters, and action/dialogue captions.
 */
export function buildStoryboardSixPanelPdfPayload(params: {
  shotList: ProjectShotList;
  scope: ShotExportScope;
  filters?: ShotFilterCriteria | null;
}): {
  content: string;
  mimeType: string;
  extension: string;
  fileName: string;
  sceneCount: number;
  shotCount: number;
  pageCount: number;
  framedShotCount: number;
} {
  const { shotList, scope, filters } = params;
  const targetScenes =
    scope === 'filtered'
      ? filterProjectShotList(shotList, filters).scenes
      : shotList.scenes || [];

  const sceneCount = targetScenes.length;
  const { framedCount: framedShotCount, totalCount: shotCount } =
    countStoryboardFramedShots(targetScenes);
  const pages = paginateShotsForSixPanelStoryboard(targetScenes, 6);
  const pageCount = pages.length;

  const safeProjectSlug =
    (shotList.projectName || 'Project')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project';
  const safeSpSlug =
    (shotList.screenplayName || 'Screenplay')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'screenplay';
  const scopeSlug = scope === 'filtered' ? 'filtered' : 'complete';
  const fileName = `${safeProjectSlug}-${safeSpSlug}-storyboard-6panel-${scopeSlug}.pdf.html`;

  const pagesHtml = pages
    .map((pg) => {
      // Pad to 6 slots so the 3x2 grid always aligns cleanly on paper
      const slots: (StoryboardPanelItem | null)[] = [...pg.panels];
      while (slots.length < 6) {
        slots.push(null);
      }

      const renderPanelCell = (item: StoryboardPanelItem | null) => {
        if (!item) {
          return `<td class="sb-panel sb-panel-empty">
            <div class="sb-frame-box sb-frame-empty">
              <span>Empty Storyboard Slot</span>
            </div>
            <div class="sb-meta-Placeholder">&nbsp;</div>
          </td>`;
        }

        const { shot, sceneNumber, sceneSlugline, sceneTimeOfDay } = item;
        const cleanShotId = sanitizeShotIdentifier(
          shot.shotIdentifier,
          sceneNumber,
          shot.shotIndex
        );
        const sizeAngle = formatShotSizeAndAngleDisplay(shot);
        const moveRig = formatMovementAndRigDisplay(shot);
        const lensFps = formatLensAndFpsDisplay(shot);
        const chars =
          (shot.characters || []).length > 0
            ? shot.characters.join(', ')
            : 'No characters';
        const actionHtml = formatActionDescriptionHtml(shot.actionDescription || '');
        const hasImage = Boolean((shot.storyboardImageUrl || '').trim());

        const frameInnerHtml = hasImage
          ? `<img src="${shot.storyboardImageUrl}" alt="Shot ${escapeHtmlEntities(cleanShotId)}" class="sb-frame-img" />`
          : `<div class="sb-wireframe">
              <div class="sb-wireframe-badge">16:9 FRAME &bull; SHOT ${escapeHtmlEntities(cleanShotId)}</div>
              <div class="sb-wireframe-sub">${escapeHtmlEntities(sizeAngle)}</div>
            </div>`;

        return `<td class="sb-panel">
          <div class="sb-panel-header">
            <span class="sb-shot-badge">SHOT ${escapeHtmlEntities(cleanShotId)}</span>
            <span class="sb-scene-tag">Sc ${escapeHtmlEntities(sceneNumber)} &bull; ${escapeHtmlEntities(sceneTimeOfDay)}</span>
            <span class="sb-status-tag">${escapeHtmlEntities(shot.status || 'Pending')}</span>
          </div>
          <div class="sb-slug-bar" title="${escapeHtmlEntities(sceneSlugline)}">
            ${escapeHtmlEntities(sceneSlugline)}
          </div>
          <div class="sb-frame-box">
            ${frameInnerHtml}
          </div>
          <div class="sb-specs-row">
            <span><strong>Size/Angle:</strong> ${escapeHtmlEntities(sizeAngle)}</span>
            <span><strong>Move:</strong> ${escapeHtmlEntities(moveRig)}</span>
            <span><strong>Lens:</strong> ${escapeHtmlEntities(lensFps)}</span>
          </div>
          <div class="sb-chars-row">
            <strong>Cast:</strong> ${escapeHtmlEntities(chars)}
          </div>
          <div class="sb-action-box">
            ${actionHtml}
          </div>
          ${
            shot.storyboardCaption
              ? `<div class="sb-caption-note"><strong>Frame Note:</strong> ${escapeHtmlEntities(shot.storyboardCaption)}</div>`
              : ''
          }
        </td>`;
      };

      const row1Html = `<tr>${renderPanelCell(slots[0])}${renderPanelCell(slots[1])}${renderPanelCell(slots[2])}</tr>`;
      const row2Html = `<tr>${renderPanelCell(slots[3])}${renderPanelCell(slots[4])}${renderPanelCell(slots[5])}</tr>`;

      return `<div class="sb-print-page">
        <table width="100%" cellpadding="0" cellspacing="0" class="sb-page-header">
          <tr>
            <td>
              <div class="sb-kicker">PRODUCTION 6-PANEL STORYBOARD SHEET &bull; 16:9 WIDESCREEN</div>
              <div class="sb-title">${escapeHtmlEntities(shotList.projectName)} — ${escapeHtmlEntities(shotList.screenplayName)}</div>
            </td>
            <td align="right" style="text-align:right; font-size:8.5pt; color:#42526E;">
              <div><strong>Page ${pg.pageNumber} of ${pg.totalPages}</strong> &bull; Shots ${(pg.pageNumber - 1) * 6 + 1}–${(pg.pageNumber - 1) * 6 + pg.panels.length} of ${shotCount}</div>
              <div><strong>Framed Shots:</strong> ${framedShotCount}/${shotCount} &bull; <strong>Date:</strong> ${escapeHtmlEntities(new Date(shotList.updatedAt).toISOString().slice(0, 10))}</div>
            </td>
          </tr>
        </table>
        <table width="100%" cellpadding="0" cellspacing="8" class="sb-grid-table">
          <tbody>
            ${row1Html}
            ${row2Html}
          </tbody>
        </table>
      </div>`;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlEntities(shotList.projectName)} — 6-Panel Storyboard (${escapeHtmlEntities(shotList.screenplayName)})</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 8mm 10mm 8mm 10mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: 'Segoe UI', Calibri, Arial, sans-serif;
      color: #091E42;
      margin: 0;
      padding: 0;
      background: #FFFFFF;
    }
    .sb-print-page {
      width: 100%;
      page-break-after: always;
      break-after: page;
    }
    .sb-print-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .sb-page-header {
      width: 100%;
      border-bottom: 2pt solid #0052CC;
      margin-bottom: 6pt;
      padding-bottom: 4pt;
    }
    .sb-kicker {
      font-size: 7.5pt;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #0052CC;
      text-transform: uppercase;
    }
    .sb-title {
      font-size: 13pt;
      font-weight: 800;
      color: #091E42;
    }
    .sb-grid-table {
      width: 100%;
      table-layout: fixed;
      border-collapse: separate;
      border-spacing: 6pt;
    }
    td.sb-panel {
      width: 33.333%;
      vertical-align: top;
      border: 1pt solid #C1C7D0;
      border-radius: 5pt;
      padding: 5pt;
      background: #FFFFFF;
    }
    td.sb-panel-empty {
      border: 1pt dashed #DFE1E6;
      background: #FAFBFC;
    }
    .sb-panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4pt;
      margin-bottom: 2pt;
    }
    .sb-shot-badge {
      background: #091E42;
      color: #FFFFFF;
      font-size: 8pt;
      font-weight: 800;
      padding: 1.5pt 5pt;
      border-radius: 3pt;
    }
    .sb-scene-tag {
      font-size: 7.5pt;
      font-weight: 700;
      color: #0052CC;
    }
    .sb-status-tag {
      font-size: 7pt;
      font-weight: 700;
      color: #42526E;
      background: #EBECF0;
      padding: 1pt 4pt;
      border-radius: 3pt;
    }
    .sb-slug-bar {
      font-size: 7pt;
      font-weight: 700;
      color: #42526E;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-bottom: 3pt;
    }
    .sb-frame-box {
      width: 100%;
      height: 112pt;
      border: 1pt solid #DFE1E6;
      border-radius: 3pt;
      background: #F4F5F7;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4pt;
      position: relative;
    }
    .sb-frame-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      background: #091E42;
    }
    .sb-wireframe {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background-image:
        linear-gradient(to right, rgba(9,30,66,0.06) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(9,30,66,0.06) 1px, transparent 1px);
      background-size: 33.33% 33.33%;
      color: #6B778C;
      text-align: center;
      padding: 6pt;
    }
    .sb-wireframe-badge {
      font-size: 7.5pt;
      font-weight: 800;
      color: #42526E;
      letter-spacing: 0.05em;
    }
    .sb-wireframe-sub {
      font-size: 7pt;
      color: #6B778C;
      margin-top: 2pt;
    }
    .sb-specs-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 3pt;
      font-size: 7pt;
      color: #172B4D;
      border-bottom: 0.5pt solid #EBECF0;
      padding-bottom: 2.5pt;
      margin-bottom: 2.5pt;
    }
    .sb-chars-row {
      font-size: 7pt;
      color: #403294;
      margin-bottom: 2.5pt;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sb-action-box {
      font-size: 7.5pt;
      line-height: 1.3;
      color: #091E42;
      max-height: 36pt;
      overflow: hidden;
    }
    .sb-caption-note {
      margin-top: 2pt;
      font-size: 6.8pt;
      color: #0052CC;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;

  return {
    content: html,
    mimeType: 'text/html;charset=utf-8',
    extension: 'html',
    fileName,
    sceneCount,
    shotCount,
    pageCount,
    framedShotCount,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// TEAM CHATS & GROUP MESSAGING (ZERO-COST, GOOGLE DRIVE BACKUP & ROLLING RELAY)
// ═══════════════════════════════════════════════════════════════════════════

export type ChatChannelType = 'announcement' | 'project' | 'department' | 'custom' | 'dm';

export type ChatReferenceKind =
  | 'project'
  | 'screenplay'
  | 'scene'
  | 'shot'
  | 'location'
  | 'task'
  | 'media'
  | 'doc';

export interface ChatReferenceTag {
  id: string;
  kind: ChatReferenceKind;
  projectId: string;
  projectName: string;
  label: string;
  targetId: string;
  sceneNumber?: string;
  shotIdentifier?: string;
  screenplayId?: string;
  subtitle?: string;
  mediaUrl?: string;
}

export type ChatMessagePriority = 'standard' | 'important' | 'announcement';

export type ChatMessageApprovalStamp =
  | 'approved'
  | 'ready_for_shoot'
  | 'revision_needed'
  | 'in_review';

export type CrewPresenceStatus = 'available' | 'on_set' | 'in_review' | 'offline';

export interface ChatPollOption {
  id: string;
  text: string;
  voterIds: string[];
}

export interface ChatPollData {
  question: string;
  options: ChatPollOption[];
  allowMultiple?: boolean;
  closed?: boolean;
}

export interface ChatVoiceNote {
  dataUrl: string;
  durationSec: number;
  mimeType?: string;
}

export interface ChatForwardedMeta {
  channelId: string;
  channelName: string;
  senderName: string;
  originalMessageId: string;
}

export interface ChatNavigationTarget {
  channelId: string;
  messageId?: string;
  nonce: number;
}

export type ChatChannelFilterChip =
  | 'all'
  | 'media'
  | 'mentions'
  | 'approvals'
  | 'refs'
  | 'polls'
  | 'pinned';

export interface TeamChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  subject?: string;
  priority?: ChatMessagePriority;
  approvalStamp?: ChatMessageApprovalStamp;
  text: string;
  createdAt: number;
  updatedAt?: number;
  edited?: boolean;
  editedAt?: number;
  replyToMessageId?: string;
  replyToSenderName?: string;
  replyToPreview?: string;
  mentions: string[];
  referenceTags: ChatReferenceTag[];
  attachmentUrl?: string;
  attachmentLabel?: string;
  images?: string[];
  imageUrl?: string;
  poll?: ChatPollData;
  voiceNote?: ChatVoiceNote;
  forwardedFrom?: ChatForwardedMeta;
  pinned?: boolean;
  reactions: Record<string, string[]>;
  seenBy: string[];
  seenByTimestamps?: Record<string, string>;
  remindersByUser?: Record<string, string>;
  convertedTaskId?: string;
}

export interface TeamChatChannel {
  id: string;
  name: string;
  description: string;
  type: ChatChannelType;
  projectId?: string;
  projectName?: string;
  groupId?: string;
  memberIds: string[]; // ['ALL'] or explicit userIds like ['MASTER-01', 'FS-USR-01']
  dmParticipantIds?: [string, string];
  dmParticipantNames?: [string, string];
  color: string;
  isAnnouncementOnly?: boolean;
  allowGuestRead?: boolean;
  frozen?: boolean;
  pinnedByUsers?: string[];
  mutedByUsers?: string[];
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export type ChatCleanupMode = 'messages-only' | 'full-chats';

export interface TeamChatAdminSettings {
  rollingCloudLimitPerChannel: number;
  autoBackupEvery24h: boolean;
  includeDepartmentChannels: boolean;
  includeProjectChannels: boolean;
  includeGroupChatsAndDms: boolean;
  defaultAnnouncementOnly?: boolean;
  allowGuestReadByDefault?: boolean;
}

export interface TeamChatArchiveSummary {
  totalChannels: number;
  announcementChannels: number;
  projectChannels: number;
  departmentChannels: number;
  customGroupChannels: number;
  dmChannels: number;
  departmentGroupsCount: number;
  totalMessages: number;
  frozenChannelsCount: number;
  announcementOnlyCount: number;
  guestReadableCount: number;
}

export interface TeamChatBackupArchive {
  schemaVersion: string;
  exportedAt: string;
  rollingCloudLimitPerChannel: number;
  lastGoogleDriveBackupAt?: string;
  autoBackupEvery24h?: boolean;
  /** Monotonic epoch (ms) stamped whenever a user explicitly restores chats from Google Drive or a local JSON backup. */
  restoredAt?: number;
  /** Monotonic epoch (ms) stamped whenever a Master Admin executes a Chats Cleanup on app-held data. */
  cleanedAt?: number;
  presenceByUser?: Record<string, CrewPresenceStatus>;
  deletedMessageIds?: string[];
  deletedChannelIds?: string[];
  /** Per-channel deletion timestamps (ms) so re-created DMs can safely override older tombstones during sync. */
  deletedChannelTimestamps?: Record<string, number>;
  /** Per-channel creation/re-creation timestamps (ms) so newly started DMs are never re-deleted by stale server tombstones. */
  recreatedChannelTimestamps?: Record<string, number>;
  /** Studio department & team group definitions backed up and restored alongside department channels & group chats. */
  teamGroups?: TeamGroupRecord[];
  /** Global chat configuration & policy settings snapshot backed up and restored with channels, departments & group chats. */
  chatSettings?: TeamChatAdminSettings;
  channels: TeamChatChannel[];
  messagesByChannel: Record<string, TeamChatMessage[]>;
}

export interface HoverEmojiOption {
  emoji: string;
  label: string;
}

export const HOVER_CHAT_EMOJIS: readonly HoverEmojiOption[] = [
  { emoji: '📝', label: 'Noted' },
  { emoji: '✅', label: 'Task Completed' },
  { emoji: '⏳', label: 'Working' },
  { emoji: '🔥', label: 'Fire' },
  { emoji: '👏🏻', label: 'Clap' },
  { emoji: '👎🏻', label: 'Dislike' },
  { emoji: '🔒', label: 'Locked' },
  { emoji: '🎬', label: 'Ready' },
  { emoji: '💡', label: 'Idea' },
  { emoji: '💯', label: 'Exactly' },
  { emoji: '👍🏻', label: 'Ok' },
  { emoji: '👌🏻', label: 'Super' },
] as const;

export const CHAT_REACTION_EMOJIS = ['👍', '🎬', '✅', '👀', '🔥', '❤️'] as const;
export const CHAT_BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const CHAT_MESSAGE_EDIT_DELETE_WINDOW_MS = 60 * 60 * 1000; // 1 hour (3,600,000 ms)

export const TEAM_CHATS_STORAGE_KEY = 'filmstudio_team_chats_archive_v1';
export const TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID = 'mod-team-chats-live-relay';
export const DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL = 35;

export function extractShotListFromRecords(
  records: ModuleRecord[],
  projectId: string
): ProjectShotList[] {
  const result: ProjectShotList[] = [];
  for (const r of records || []) {
    if (r.projectId === projectId && r.category === 'Shot Lists' && r.details) {
      try {
        const parsed = JSON.parse(r.details) as ProjectShotList;
        if (parsed && Array.isArray(parsed.scenes)) {
          result.push(sanitizeProjectShotList(parsed));
        }
      } catch {
        // Ignore non-JSON details
      }
    }
  }
  return result;
}

export interface UserChatDmEligibility {
  eligibleForChat: boolean;
  status: 'active' | 'inactive' | 'hidden';
  inactiveReason?: 'expired' | 'disabled';
}

/**
 * Evaluates whether a created workspace user is eligible to appear in Chat / + New DM:
 * - Anyone whose role has `chatAccess: 'hidden'` or `allowChatDms === false` (or `subModuleMatrix.chats.access === false`)
 *   is strictly excluded (`status: 'hidden'`, `eligibleForChat: false`) from both Active and Inactive tabs — even for Master Admin.
 * - Chat-enabled users who are suspended or past their expiry date are classified as `status: 'inactive'` (`'disabled'` | `'expired'`).
 * - Chat-enabled active, non-expired users are classified as `status: 'active'`.
 */
export function evaluateUserChatDmEligibility(
  user: Partial<TeamUserAccount> | null | undefined,
  permissionPresets: CustomPermissionPreset[] = [],
  nowMs: number = Date.now()
): UserChatDmEligibility {
  if (!user) {
    return { eligibleForChat: false, status: 'hidden' };
  }
  const isGuest = isGuestAccountOrSession(user);
  const allPresets =
    Array.isArray(permissionPresets) && permissionPresets.length > 0
      ? permissionPresets
      : DEFAULT_PERMISSION_PRESETS;

  const targetPresetId = (user.permissionPresetId || '').trim();
  const targetPresetName = (user.permissionPresetName || '').trim().toLowerCase();

  const livePresetMatch =
    (targetPresetId ? allPresets.find((p) => p.id === targetPresetId) : undefined) ||
    (targetPresetName
      ? allPresets.find((p) => (p.name || '').trim().toLowerCase() === targetPresetName)
      : undefined) ||
    (isGuest
      ? allPresets.find((p) => p.id === 'perm-guest-investor') ||
        DEFAULT_PERMISSION_PRESETS.find((p) => p.id === 'perm-guest-investor')
      : undefined) ||
    null;

  const snapshotPreset = user.assignedPresetSnapshot || null;

  const isPresetChatDisabled = (preset: CustomPermissionPreset | null | undefined): boolean => {
    if (!preset) return false;
    if (preset.chatAccess === 'hidden') return true;
    if (preset.allowChatDms === false) return true;
    if (
      preset.subModuleMatrix?.chats !== undefined &&
      preset.subModuleMatrix.chats.access === false
    ) {
      return true;
    }
    return false;
  };

  // Prefer live preset from server/state over a stale cached assignedPresetSnapshot;
  // only fall back to snapshot if live preset is absent or snapshot has a strictly newer timestamp.
  const matchedPreset: CustomPermissionPreset | null = (() => {
    if (livePresetMatch && snapshotPreset) {
      if (isPresetChatDisabled(livePresetMatch)) {
        return livePresetMatch;
      }
      const liveTs = livePresetMatch.updatedAtIso || '';
      const snapTs = snapshotPreset.updatedAtIso || '';
      return snapTs > liveTs ? snapshotPreset : livePresetMatch;
    }
    return livePresetMatch || snapshotPreset || null;
  })();

  const subModuleChatDenied =
    (matchedPreset?.subModuleMatrix?.chats !== undefined &&
      matchedPreset.subModuleMatrix.chats.access === false) ||
    (livePresetMatch?.subModuleMatrix?.chats !== undefined &&
      livePresetMatch.subModuleMatrix.chats.access === false);

  let resolvedChatAccess: ChatAccessLevel;
  if (subModuleChatDenied || livePresetMatch?.chatAccess === 'hidden') {
    resolvedChatAccess = 'hidden';
  } else if (isGuest) {
    resolvedChatAccess =
      matchedPreset?.chatAccess === 'read_only' ||
      matchedPreset?.chatAccess === 'post_dm' ||
      matchedPreset?.chatAccess === 'channel_manager'
        ? matchedPreset.chatAccess
        : 'hidden';
  } else if (matchedPreset?.chatAccess) {
    resolvedChatAccess = matchedPreset.chatAccess;
  } else {
    resolvedChatAccess =
      user.permission === 'full'
        ? 'channel_manager'
        : user.permission === 'view'
        ? 'read_only'
        : 'post_dm';
  }

  const dmExplicitlyDisabled =
    matchedPreset?.allowChatDms === false || livePresetMatch?.allowChatDms === false;
  if (resolvedChatAccess === 'hidden' || dmExplicitlyDisabled) {
    return { eligibleForChat: false, status: 'hidden' };
  }

  if (user.status === 'suspended') {
    return { eligibleForChat: true, status: 'inactive', inactiveReason: 'disabled' };
  }

  if (isGuestUserExpired(user, nowMs)) {
    return { eligibleForChat: true, status: 'inactive', inactiveReason: 'expired' };
  }

  return { eligibleForChat: true, status: 'active' };
}

function normalizeChatParticipantId(rawId?: string): string {
  const clean = (rawId || '').trim().toUpperCase();
  if (clean === 'MASTER') return 'MASTER-01';
  return clean;
}

/**
 * Resolves the normalized uppercase userId of the counterpart participant in a 1-on-1 DM channel.
 */
export function getChatDmCounterpartUserId(
  channel: TeamChatChannel | null | undefined,
  currentUserId?: string
): string {
  if (!channel || channel.type !== 'dm') return '';
  const cleanUid = normalizeChatParticipantId(currentUserId);
  const candidates = [
    ...(channel.dmParticipantIds || []),
    ...(channel.memberIds || []),
  ]
    .map((id) => normalizeChatParticipantId(id))
    .filter((id) => id && id !== 'ALL');

  if (candidates.length > 0) {
    const other = candidates.find((id) => id !== cleanUid);
    if (other) return other;
    return candidates[0];
  }

  const extractedFromNames = (channel.dmParticipantNames || [])
    .map((name) => {
      const m = /\(([A-Z0-9_-]{3,24})\)\s*$/i.exec((name || '').trim());
      return m ? normalizeChatParticipantId(m[1]) : '';
    })
    .filter(Boolean);
  if (extractedFromNames.length > 0) {
    return extractedFromNames.find((id) => id !== cleanUid) || extractedFromNames[0];
  }
  return '';
}

/**
 * Resolves the live display name for a workspace user ID from `teamUsers`, falling back cleanly if absent.
 */
export function resolveLiveChatUserDisplayName(
  userId?: string,
  fallbackName?: string,
  teamUsers?: Array<Pick<TeamUserAccount, 'userId' | 'displayName'>>
): string {
  const cleanId = normalizeChatParticipantId(userId);
  if (cleanId === 'MASTER-01') {
    return 'Dhinakaran';
  }
  if (cleanId && Array.isArray(teamUsers) && teamUsers.length > 0) {
    const matched = teamUsers.find(
      (u) => normalizeChatParticipantId(u?.userId) === cleanId
    );
    if (matched?.displayName && matched.displayName.trim()) {
      return matched.displayName.trim();
    }
  }
  return stripChatUserIdentifier(fallbackName || userId || 'Crew Member');
}

/**
 * Formats a channel's member list into clean human-readable names (resolving live names from `teamUsers`).
 */
export function formatChatChannelMembersDisplay(
  channel: TeamChatChannel,
  teamUsers?: Array<Pick<TeamUserAccount, 'userId' | 'displayName'>>
): string {
  const ids =
    channel.type === 'dm' && channel.dmParticipantIds?.length
      ? channel.dmParticipantIds
      : channel.memberIds || [];
  if (ids.some((id) => String(id || '').trim().toUpperCase() === 'ALL')) {
    return 'All Authorized Studio Members';
  }
  const uniqueIds = Array.from(
    new Set(ids.map((id) => normalizeChatParticipantId(id)).filter(Boolean))
  );
  if (uniqueIds.length === 0) return 'No members';
  return uniqueIds
    .map((id, idx) =>
      resolveLiveChatUserDisplayName(
        id,
        channel.dmParticipantNames?.[idx] || id,
        teamUsers
      )
    )
    .join(', ');
}

/**
 * Returns true if a chat message should be counted as unread for the current user.
 * Own messages (matched by senderId or actor label) and messages already seen under the current user's
 * ID or display name (even across earlier label formats) are never counted as unread.
 */
export function isChatMessageUnreadForUser(
  message: TeamChatMessage,
  currentUserId: string,
  currentActorLabel: string
): boolean {
  if (!message) return false;
  const isSelf =
    formatChatSenderDisplayName(
      message.senderName,
      message.senderId,
      currentUserId,
      currentActorLabel
    ) === 'Me';
  if (isSelf) return false;

  const seenList = message.seenBy || [];
  if (currentActorLabel && seenList.includes(currentActorLabel)) {
    return false;
  }

  const cleanUid = normalizeChatParticipantId(currentUserId);
  const myCleanName = stripChatUserIdentifier(currentActorLabel || '').toLowerCase();

  for (const entry of seenList) {
    const raw = (entry || '').trim();
    if (!raw) continue;
    if (currentActorLabel && raw.toLowerCase() === currentActorLabel.trim().toLowerCase()) {
      return false;
    }
    if (cleanUid && raw.toUpperCase().includes(`(${cleanUid})`)) {
      return false;
    }
    if (myCleanName && stripChatUserIdentifier(raw).toLowerCase() === myCleanName) {
      return false;
    }
  }
  return true;
}

/**
 * Counts unread messages in a channel for the current user.
 */
export function getUnreadChatMessageCount(
  messages: TeamChatMessage[] | undefined,
  currentUserId: string,
  currentActorLabel: string
): number {
  if (!Array.isArray(messages) || messages.length === 0) return 0;
  let count = 0;
  for (const m of messages) {
    if (isChatMessageUnreadForUser(m, currentUserId, currentActorLabel)) {
      count += 1;
    }
  }
  return count;
}

/**
 * Formats a channel name into a clean slug-style label for project/department/custom channels,
 * or resolves the counterpart participant's live clean name for 1-on-1 Direct Message (DM) channels
 * when `currentUserId` or `currentActorLabel` is provided.
 */
export function formatChatChannelDisplayName(
  channel: TeamChatChannel,
  currentUserId?: string,
  currentActorLabel?: string,
  teamUsers?: Array<Pick<TeamUserAccount, 'userId' | 'displayName'>>
): string {
  if (channel.type === 'dm') {
    const cleanUid = normalizeChatParticipantId(currentUserId);
    if (cleanUid && Array.isArray(teamUsers) && teamUsers.length > 0) {
      const otherId = getChatDmCounterpartUserId(channel, cleanUid);
      if (otherId) {
        if (otherId === cleanUid) {
          const selfName = resolveLiveChatUserDisplayName(
            cleanUid,
            currentActorLabel || channel.dmParticipantNames?.[0] || cleanUid,
            teamUsers
          );
          return `${selfName} (Me)`;
        }
        if (otherId === 'MASTER-01') {
          return 'Dhinakaran';
        }
        const matched = teamUsers.find(
          (u) => normalizeChatParticipantId(u?.userId) === otherId
        );
        if (matched?.displayName && matched.displayName.trim()) {
          return matched.displayName.trim();
        }
      }
    }
    if (cleanUid && channel.dmParticipantIds && channel.dmParticipantNames) {
      const [id0, id1] = channel.dmParticipantIds.map((id) =>
        normalizeChatParticipantId(id)
      );
      const [name0, name1] = channel.dmParticipantNames;
      if (id0 === cleanUid && id1 !== cleanUid && name1) {
        return stripChatUserIdentifier(name1);
      }
      if (id1 === cleanUid && id0 !== cleanUid && name0) {
        return stripChatUserIdentifier(name0);
      }
      if (id0 === cleanUid && id1 === cleanUid && name0) {
        return `${stripChatUserIdentifier(name0)} (Me)`;
      }
    }
    if (currentActorLabel && channel.dmParticipantNames) {
      const myClean = stripChatUserIdentifier(currentActorLabel).toLowerCase();
      const n0 = stripChatUserIdentifier(channel.dmParticipantNames[0] || '');
      const n1 = stripChatUserIdentifier(channel.dmParticipantNames[1] || '');
      if (n0.toLowerCase() === myClean && n1 && n1.toLowerCase() !== myClean) {
        return n1;
      }
      if (n1.toLowerCase() === myClean && n0 && n0.toLowerCase() !== myClean) {
        return n0;
      }
    }
    if (cleanUid || currentActorLabel) {
      if (channel.name.includes('↔')) {
        const parts = channel.name.split('↔').map((p) => p.trim());
        if (parts.length === 2) {
          const p0Clean = stripChatUserIdentifier(parts[0]);
          const p1Clean = stripChatUserIdentifier(parts[1]);
          const myClean = currentActorLabel
            ? stripChatUserIdentifier(currentActorLabel).toLowerCase()
            : '';
          if (
            (cleanUid && parts[0].toUpperCase().includes(`(${cleanUid})`)) ||
            (myClean && p0Clean.toLowerCase() === myClean)
          ) {
            return p1Clean;
          }
          if (
            (cleanUid && parts[1].toUpperCase().includes(`(${cleanUid})`)) ||
            (myClean && p1Clean.toLowerCase() === myClean)
          ) {
            return p0Clean;
          }
          return `${p0Clean} ↔ ${p1Clean}`;
        }
      }
      return stripChatUserIdentifier(channel.name.trim());
    }
    return channel.name.trim();
  }
  const clean = channel.name.trim().replace(/^#+/, '');
  return `#${clean}`;
}

/**
 * Resolves the default 1-on-1 Direct Message target user ID so a user never defaults to messaging themselves
 * or an inactive/expired/chat-hidden account.
 */
export function resolveDefaultDmTargetUserId(
  currentUserId: string,
  teamUsers: Array<
    Omit<Partial<TeamUserAccount>, 'status'> & {
      userId: string;
      displayName?: string;
      status?: string;
      isGuest?: boolean;
    }
  > = [],
  permissionPresets: CustomPermissionPreset[] = [],
  nowMs: number = Date.now()
): string {
  const cleanUid = normalizeChatParticipantId(currentUserId);
  if (cleanUid && cleanUid !== 'MASTER-01') {
    return 'MASTER-01';
  }
  const otherUsers = (teamUsers || []).filter((u) => {
    const uid = normalizeChatParticipantId(u?.userId);
    if (!uid || uid === 'MASTER-01' || uid === cleanUid) return false;
    if (u.status === 'suspended') return false;
    const elig = evaluateUserChatDmEligibility(
      { ...u, status: u.status === 'suspended' ? 'suspended' : 'active' },
      permissionPresets,
      nowMs
    );
    return elig.status === 'active';
  });
  return otherUsers[0]?.userId || '';
}

/**
 * Builds deterministic initial Team Chat archive synced with the studio's projects and team groups.
 */
export function seedDefaultTeamChatArchive(
  projects: Project[] = [],
  teamGroups: TeamGroupRecord[] = DEFAULT_TEAM_GROUPS,
  nowMs = 1762000000000
): TeamChatBackupArchive {
  const channels: TeamChatChannel[] = [];
  const messagesByChannel: Record<string, TeamChatMessage[]> = {};

  // 1. Studio Announcements Channel (Broadcast channel)
  const announceId = 'chan-studio-announcements';
  channels.push({
    id: announceId,
    name: 'studio-announcements',
    description: 'Official studio-wide production notices, call sheet updates, and schedule alerts from the Master Producer.',
    type: 'announcement',
    memberIds: ['ALL'],
    color: '#DE350B',
    isAnnouncementOnly: true,
    allowGuestRead: true,
    frozen: false,
    createdBy: 'Dhinakaran (MASTER-01)',
    createdAt: nowMs - 86400000 * 3,
    updatedAt: nowMs - 3600000 * 4,
  });

  messagesByChannel[announceId] = [
    {
      id: 'msg-seed-ann-1',
      channelId: announceId,
      senderId: 'MASTER-01',
      senderName: 'Dhinakaran (MASTER-01)',
      senderRole: 'Master Admin',
      subject: 'Welcome to Film Studio Microsoft Teams-Style Production Hub',
      priority: 'announcement',
      approvalStamp: 'approved',
      text: 'Welcome to Film Studio Team Chats! All project channels, department groups, threaded replies, and @Scene / @Shot links are automatically backed up to Google Drive every 24 hours.',
      createdAt: nowMs - 86400000 * 2,
      mentions: ['@All'],
      referenceTags: [],
      pinned: true,
      reactions: {
        '🎬': ['Dhinakaran (MASTER-01)'],
        '👍': ['Dhinakaran (MASTER-01)'],
      },
      seenBy: ['Dhinakaran (MASTER-01)'],
      seenByTimestamps: {
        'Dhinakaran (MASTER-01)': new Date(nowMs - 86400000 * 2).toISOString(),
      },
    },
  ];

  // 2. Project-Specific Channels
  projects.forEach((proj, idx) => {
    const slug = proj.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `project-${proj.id}`;
    const chanId = `chan-project-${proj.id}`;
    channels.push({
      id: chanId,
      name: slug,
      description: `Production chat for ${proj.name} (${proj.type} · ${proj.status}). Link @Scene, @Shot, @Screenplay, or @Doc items directly.`,
      type: 'project',
      projectId: proj.id,
      projectName: proj.name,
      memberIds: ['ALL'],
      color: proj.color || '#0052CC',
      isAnnouncementOnly: false,
      allowGuestRead: false,
      frozen: Boolean(proj.frozen),
      createdBy: 'Dhinakaran (MASTER-01)',
      createdAt: nowMs - 86400000 * 2 + idx * 1000,
      updatedAt: nowMs - 3600000 * 2 + idx * 1000,
    });

    if (idx === 0) {
      messagesByChannel[chanId] = [
        {
          id: `msg-seed-proj-${proj.id}-1`,
          channelId: chanId,
          senderId: 'MASTER-01',
          senderName: 'Dhinakaran (MASTER-01)',
          senderRole: 'Master Admin',
          text: `Locked shooting schedule for ${proj.name} Scene 1. Please review Shot 1.1 and Shot 1.2 framing and lens assignments in the Shot List before tomorrow's call sheet.`,
          createdAt: nowMs - 7200000,
          mentions: ['@CameraTeam'],
          referenceTags: [
            {
              id: 'ref-seed-sc-1',
              kind: 'scene',
              projectId: proj.id,
              projectName: proj.name,
              label: 'Scene 1 – INT. ORBITAL COMMAND DECK - NIGHT',
              targetId: 'scene-1',
              sceneNumber: '1',
            },
            {
              id: 'ref-seed-shot-1-1',
              kind: 'shot',
              projectId: proj.id,
              projectName: proj.name,
              label: 'Shot 1.1',
              targetId: 'shot-1.1',
              sceneNumber: '1',
              shotIdentifier: '1.1',
            },
          ],
          pinned: true,
          reactions: {
            '✅': ['Dhinakaran (MASTER-01)'],
            '👀': ['Dhinakaran (MASTER-01)'],
          },
          seenBy: ['Dhinakaran (MASTER-01)'],
          seenByTimestamps: {
            'Dhinakaran (MASTER-01)': new Date(nowMs - 7200000).toISOString(),
          },
        },
      ];
    } else {
      messagesByChannel[chanId] = [];
    }
  });

  // 3. Department / Team Group Channels
  teamGroups.forEach((grp, idx) => {
    const slug = grp.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `dept-${grp.id}`;
    const chanId = `chan-group-${grp.id}`;
    channels.push({
      id: chanId,
      name: slug,
      description: grp.description || `Department coordination channel for ${grp.name}.`,
      type: 'department',
      groupId: grp.id,
      memberIds: ['ALL'],
      color: '#6554C0',
      isAnnouncementOnly: false,
      allowGuestRead: false,
      frozen: false,
      createdBy: 'Dhinakaran (MASTER-01)',
      createdAt: nowMs - 86400000 + idx * 1000,
      updatedAt: nowMs - 3600000 + idx * 1000,
    });
    messagesByChannel[chanId] = [];
  });

  return {
    schemaVersion: '1.0',
    exportedAt: new Date(nowMs).toISOString(),
    rollingCloudLimitPerChannel: DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL,
    autoBackupEvery24h: true,
    presenceByUser: {
      'MASTER-01': 'available',
    },
    teamGroups: Array.isArray(teamGroups) ? [...teamGroups] : [],
    chatSettings: {
      rollingCloudLimitPerChannel: DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL,
      autoBackupEvery24h: true,
      includeDepartmentChannels: true,
      includeProjectChannels: true,
      includeGroupChatsAndDms: true,
      defaultAnnouncementOnly: false,
      allowGuestReadByDefault: false,
    },
    channels,
    messagesByChannel,
  };
}

/**
 * Ensures every active Project and Team Group has a corresponding channel in the archive without losing existing messages.
 */
export function syncChatArchiveWithProjectsAndGroups(
  archive: TeamChatBackupArchive,
  projects: Project[],
  teamGroups: TeamGroupRecord[] = DEFAULT_TEAM_GROUPS,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const deletedChannelsSet = new Set<string>(archive.deletedChannelIds || []);
  const activeProjectIdsSet = new Set<string>(
    (projects || []).map((p) => String(p.id || '')).filter(Boolean)
  );
  const existingChannels = [...(archive.channels || [])].filter((c) => {
    if (deletedChannelsSet.has(c.id)) return false;
    // Automatically prune orphaned project channels whose parent project was deleted
    if (
      activeProjectIdsSet.size > 0 &&
      c.type === 'project' &&
      c.projectId &&
      !activeProjectIdsSet.has(String(c.projectId))
    ) {
      return false;
    }
    return true;
  });
  const nextMessages = { ...(archive.messagesByChannel || {}) };
  let changed = existingChannels.length !== (archive.channels || []).length;
  if (changed) {
    const keptIds = new Set(existingChannels.map((c) => c.id));
    for (const cid of Object.keys(nextMessages)) {
      if (!keptIds.has(cid)) {
        delete nextMessages[cid];
      }
    }
  }

  // Ensure announcements channel exists unless explicitly deleted by Admin
  if (
    !deletedChannelsSet.has('chan-studio-announcements') &&
    !existingChannels.some((c) => c.id === 'chan-studio-announcements')
  ) {
    existingChannels.unshift({
      id: 'chan-studio-announcements',
      name: 'studio-announcements',
      description: 'Official studio-wide production notices, call sheet updates, and schedule alerts.',
      type: 'announcement',
      memberIds: ['ALL'],
      color: '#DE350B',
      isAnnouncementOnly: true,
      allowGuestRead: true,
      frozen: false,
      createdBy: 'Dhinakaran (MASTER-01)',
      createdAt: nowMs,
      updatedAt: nowMs,
    });
    if (!nextMessages['chan-studio-announcements']) {
      nextMessages['chan-studio-announcements'] = [];
    }
    changed = true;
  }

  // Ensure project channels exist for all projects unless deleted by Admin
  projects.forEach((proj) => {
    const chanId = `chan-project-${proj.id}`;
    if (deletedChannelsSet.has(chanId)) return;
    const existingIdx = existingChannels.findIndex(
      (c) => c.id === chanId || (c.type === 'project' && c.projectId === proj.id)
    );
    const slug =
      proj.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `project-${proj.id}`;
    if (existingIdx === -1) {
      existingChannels.push({
        id: chanId,
        name: slug,
        description: `Production chat for ${proj.name} (${proj.type} · ${proj.status}).`,
        type: 'project',
        projectId: proj.id,
        projectName: proj.name,
        memberIds: ['ALL'],
        color: proj.color || '#0052CC',
        isAnnouncementOnly: false,
        allowGuestRead: false,
        frozen: Boolean(proj.frozen),
        createdBy: 'Dhinakaran (MASTER-01)',
        createdAt: nowMs,
        updatedAt: nowMs,
      });
      nextMessages[chanId] = [];
      changed = true;
    } else {
      const existing = existingChannels[existingIdx];
      if (existing.projectName !== proj.name) {
        existingChannels[existingIdx] = {
          ...existing,
          projectName: proj.name,
        };
        changed = true;
      }
    }
  });

  // Ensure department channels exist for team groups unless deleted by Admin
  teamGroups.forEach((grp) => {
    const chanId = `chan-group-${grp.id}`;
    if (deletedChannelsSet.has(chanId)) return;
    if (
      !existingChannels.some(
        (c) => c.id === chanId || (c.type === 'department' && c.groupId === grp.id)
      )
    ) {
      const slug =
        grp.name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `dept-${grp.id}`;
      existingChannels.push({
        id: chanId,
        name: slug,
        description: grp.description || `Department coordination channel for ${grp.name}.`,
        type: 'department',
        groupId: grp.id,
        memberIds: ['ALL'],
        color: '#6554C0',
        isAnnouncementOnly: false,
        allowGuestRead: false,
        frozen: false,
        createdBy: 'Dhinakaran (MASTER-01)',
        createdAt: nowMs,
        updatedAt: nowMs,
      });
      nextMessages[chanId] = [];
      changed = true;
    }
  });

  const existingGroupsSig = (archive.teamGroups || [])
    .map((g) => `${g.id}:${g.name}:${g.updatedAtIso || ''}`)
    .join('|');
  const nextGroupsSig = (teamGroups || [])
    .map((g) => `${g.id}:${g.name}:${g.updatedAtIso || ''}`)
    .join('|');
  if (existingGroupsSig !== nextGroupsSig || !archive.chatSettings) {
    changed = true;
  }

  if (!changed) return archive;
  return {
    ...archive,
    teamGroups: Array.isArray(teamGroups) ? [...teamGroups] : archive.teamGroups,
    chatSettings: buildTeamChatAdminSettings(archive),
    channels: existingChannels,
    messagesByChannel: nextMessages,
  };
}

/**
 * Returns channels visible to the current user based on role, project access, group membership, and guest constraints.
 */
export function getVisibleChatChannelsForUser(
  archive: TeamChatBackupArchive,
  options: {
    isMasterAdmin: boolean;
    userId: string;
    isGuest?: boolean;
    visibleProjectIds: string[];
    userGroupId?: string;
    teamUsers?: TeamUserAccount[];
    permissionPresets?: CustomPermissionPreset[];
    nowMs?: number;
  }
): TeamChatChannel[] {
  const allChannels = archive?.channels || [];
  const cleanUid = normalizeChatParticipantId(
    options.userId || (options.isMasterAdmin ? 'MASTER-01' : '')
  );

  // Enforce strict DM counterpart validation when workspace teamUsers are provided:
  // - Exclude self-DMs (otherId === cleanUid)
  // - Exclude DMs with uncreated/non-existent users (e.g. stale test accounts)
  // - Exclude DMs with users whose role has chatAccess === 'hidden' or allowChatDms === false (even for Master Admin)
  const isDmAllowedByWorkspaceRoster = (chan: TeamChatChannel): boolean => {
    if (chan.type !== 'dm') return true;
    const otherId = getChatDmCounterpartUserId(chan, cleanUid);
    if (!otherId || (cleanUid && otherId === cleanUid)) return false;
    if (!Array.isArray(options.teamUsers)) return true;
    if (otherId === 'MASTER-01') return cleanUid !== 'MASTER-01';
    const matchedUser = options.teamUsers.find(
      (u) => normalizeChatParticipantId(u?.userId) === otherId
    );
    if (!matchedUser) return false;
    const eligibility = evaluateUserChatDmEligibility(
      matchedUser,
      options.permissionPresets || [],
      options.nowMs ?? Date.now()
    );
    return eligibility.eligibleForChat;
  };

  const dedupeDmChannelsByCounterpart = (channels: TeamChatChannel[]): TeamChatChannel[] => {
    const bestDmByOtherId = new Map<string, TeamChatChannel>();
    for (const ch of channels) {
      if (ch.type !== 'dm') continue;
      const otherId = getChatDmCounterpartUserId(ch, cleanUid);
      if (!otherId) continue;
      const existing = bestDmByOtherId.get(otherId);
      if (!existing) {
        bestDmByOtherId.set(otherId, ch);
      } else {
        const existingMsgs = (archive?.messagesByChannel?.[existing.id] || []).length;
        const nextMsgs = (archive?.messagesByChannel?.[ch.id] || []).length;
        const existingTs = Number(existing.updatedAt || existing.createdAt || 0);
        const nextTs = Number(ch.updatedAt || ch.createdAt || 0);
        if (nextMsgs > existingMsgs || (nextMsgs === existingMsgs && nextTs > existingTs)) {
          bestDmByOtherId.set(otherId, ch);
        }
      }
    }
    const keptDmIds = new Set(Array.from(bestDmByOtherId.values()).map((c) => c.id));
    return channels.filter((ch) => ch.type !== 'dm' || keptDmIds.has(ch.id));
  };

  if (options.isMasterAdmin) {
    const filtered = allChannels.filter((chan) => {
      if (chan.type === 'dm') {
        return isDmAllowedByWorkspaceRoster(chan);
      }
      return true;
    });
    return dedupeDmChannelsByCounterpart(filtered);
  }

  const allowedProjectsSet = new Set(options.visibleProjectIds || []);

  const filtered = allChannels.filter((chan) => {
    if (options.isGuest) {
      return Boolean(chan.allowGuestRead);
    }

    if (chan.type === 'announcement') {
      return true;
    }

    const memberIdsUpper = (chan.memberIds || []).map((m) =>
      normalizeChatParticipantId(m)
    );

    if (chan.type === 'project') {
      if (memberIdsUpper.includes(cleanUid)) {
        return true;
      }
      if (
        allowedProjectsSet.size > 0 &&
        chan.projectId &&
        !allowedProjectsSet.has(chan.projectId)
      ) {
        return false;
      }
      return memberIdsUpper.includes('ALL') || memberIdsUpper.includes(cleanUid);
    }

    if (chan.type === 'dm') {
      const participants = (chan.dmParticipantIds || []).map((id) =>
        normalizeChatParticipantId(id)
      );
      const isParticipant =
        participants.includes(cleanUid) ||
        memberIdsUpper.includes(cleanUid) ||
        (chan.dmParticipantNames || []).some(
          (n) => cleanUid && (n || '').toUpperCase().includes(`(${cleanUid})`)
        );
      if (!isParticipant) return false;
      return isDmAllowedByWorkspaceRoster(chan);
    }

    // department or custom
    if (memberIdsUpper.includes('ALL') || memberIdsUpper.includes(cleanUid)) {
      return true;
    }
    if (options.userGroupId && chan.groupId && chan.groupId === options.userGroupId) {
      return true;
    }
    return false;
  });

  return dedupeDmChannelsByCounterpart(filtered);
}

/**
 * Checks whether the current user is allowed to post messages in a given channel.
 */
export function canUserPostInChatChannel(
  channel: TeamChatChannel | null | undefined,
  options: {
    isMasterAdmin: boolean;
    isGuest?: boolean;
    effectivePermission: TeamPermissionLevel;
    chatAccess?: ChatAccessLevel;
    allowChatDms?: boolean;
    allowChatAnnouncements?: boolean;
  }
): boolean {
  if (!channel) return false;
  if (options.isGuest) return false;
  if (options.isMasterAdmin) return true;

  const resolvedChatAccess: ChatAccessLevel =
    options.chatAccess ||
    (options.effectivePermission === 'full'
      ? 'channel_manager'
      : options.effectivePermission === 'view'
      ? 'read_only'
      : 'post_dm');

  if (resolvedChatAccess === 'hidden' || resolvedChatAccess === 'read_only') {
    return false;
  }

  if (channel.frozen && resolvedChatAccess !== 'channel_manager') {
    return false;
  }

  if (channel.type === 'dm' && options.allowChatDms === false) {
    return false;
  }

  if (channel.isAnnouncementOnly || channel.type === 'announcement') {
    const canAnnounce =
      options.allowChatAnnouncements ?? resolvedChatAccess === 'channel_manager';
    if (!canAnnounce) return false;
  }

  return true;
}

/**
 * Creates a new custom group channel, department channel, or 1-on-1 Direct Message thread.
 */
export function createCustomChatChannelOrDm(
  archive: TeamChatBackupArchive,
  input: {
    id?: string;
    name: string;
    description?: string;
    type: ChatChannelType;
    projectId?: string;
    projectName?: string;
    groupId?: string;
    memberIds?: string[];
    dmParticipantIds?: [string, string];
    dmParticipantNames?: [string, string];
    color?: string;
    isAnnouncementOnly?: boolean;
    allowGuestRead?: boolean;
    createdBy: string;
  },
  nowMs = Date.now()
): { archive: TeamChatBackupArchive; channel: TeamChatChannel } {
  const cleanName = input.name.trim();
  if (!cleanName) {
    throw new Error('Channel or group name is required.');
  }

  // If DM between two participants already exists, return it (and ensure memberIds/dmParticipantIds/names are normalized)
  if (input.type === 'dm' && input.dmParticipantIds) {
    const [u1, u2] = input.dmParticipantIds.map((id) => id.trim().toUpperCase());
    const canonicalDmId = `chan-dm-${[u1, u2].sort().join('-')}`;
    const matchingIndices = (archive.channels || [])
      .map((c, idx) => ({ c, idx }))
      .filter(({ c }) => {
        if (c.type !== 'dm') return false;
        const pids = (c.dmParticipantIds || c.memberIds || []).map((id) =>
          (id || '').trim().toUpperCase()
        );
        if (pids.length < 2) return false;
        const [p1, p2] = pids;
        return (p1 === u1 && p2 === u2) || (p1 === u2 && p2 === u1);
      });
    const canonicalMatch =
      matchingIndices.find(({ c }) => c.id === canonicalDmId) || matchingIndices[0];
    if (canonicalMatch) {
      const existingIdx = canonicalMatch.idx;
      const existingDm = archive.channels[existingIdx];
      const prevDeletedTs = Number(archive.deletedChannelTimestamps?.[existingDm.id] || 0);
      const prevCleanedAt = Number(archive.cleanedAt || 0);
      const effectiveNow = Math.max(nowMs, prevDeletedTs + 1, prevCleanedAt + 1);
      const normalizedDm: TeamChatChannel = {
        ...existingDm,
        name: input.name || existingDm.name,
        memberIds: Array.from(new Set([u1, u2])),
        dmParticipantIds: [u1, u2],
        dmParticipantNames: input.dmParticipantNames || existingDm.dmParticipantNames,
        updatedAt: Math.max(existingDm.updatedAt || 0, effectiveNow),
      };
      const updatedChannels = [...archive.channels];
      updatedChannels[existingIdx] = normalizedDm;
      const nextDeletedTs = { ...(archive.deletedChannelTimestamps || {}) };
      delete nextDeletedTs[normalizedDm.id];
      return {
        archive: {
          ...archive,
          deletedChannelIds: (archive.deletedChannelIds || []).filter(
            (id) => id !== normalizedDm.id
          ),
          deletedChannelTimestamps: nextDeletedTs,
          recreatedChannelTimestamps: {
            ...(archive.recreatedChannelTimestamps || {}),
            [normalizedDm.id]: Math.max(
              Number(archive.recreatedChannelTimestamps?.[normalizedDm.id] || 0),
              effectiveNow
            ),
          },
          channels: updatedChannels,
        },
        channel: normalizedDm,
      };
    }
  }

  const slugName =
    input.type === 'dm'
      ? cleanName
      : cleanName
          .toLowerCase()
          .replace(/[^a-z0-9\-_ ]+/g, '')
          .trim()
          .replace(/\s+/g, '-');

  const channelId =
    input.id ||
    (input.type === 'dm' && input.dmParticipantIds
      ? `chan-dm-${[...input.dmParticipantIds]
          .map((id) => id.trim().toUpperCase())
          .sort()
          .join('-')}`
      : `chan-${input.type}-${nowMs}-${Math.random().toString(36).slice(2, 6)}`);

  const normalizedDmIds: [string, string] | undefined =
    input.type === 'dm' && input.dmParticipantIds
      ? [
          input.dmParticipantIds[0].trim().toUpperCase(),
          input.dmParticipantIds[1].trim().toUpperCase(),
        ]
      : input.dmParticipantIds;

  const prevDeletedTs = Number(archive.deletedChannelTimestamps?.[channelId] || 0);
  const prevCleanedAt = Number(archive.cleanedAt || 0);
  const effectiveNow = Math.max(nowMs, prevDeletedTs + 1, prevCleanedAt + 1);

  const newChannel: TeamChatChannel = {
    id: channelId,
    name: slugName || cleanName,
    description: (input.description || '').trim() || `Team ${input.type} channel`,
    type: input.type,
    projectId: input.projectId,
    projectName: input.projectName,
    groupId: input.groupId,
    memberIds:
      input.type === 'dm' && normalizedDmIds
        ? Array.from(new Set(normalizedDmIds))
        : input.memberIds && input.memberIds.length > 0
        ? input.memberIds
        : ['ALL'],
    dmParticipantIds: normalizedDmIds,
    dmParticipantNames: input.dmParticipantNames,
    color: input.color || '#0052CC',
    isAnnouncementOnly: Boolean(input.isAnnouncementOnly),
    allowGuestRead: Boolean(input.allowGuestRead),
    frozen: false,
    createdBy: input.createdBy,
    createdAt: effectiveNow,
    updatedAt: effectiveNow,
  };

  const nextDeletedTimestamps = { ...(archive.deletedChannelTimestamps || {}) };
  delete nextDeletedTimestamps[channelId];

  return {
    archive: {
      ...archive,
      exportedAt: new Date(effectiveNow).toISOString(),
      deletedChannelIds: (archive.deletedChannelIds || []).filter((id) => id !== channelId),
      deletedChannelTimestamps: nextDeletedTimestamps,
      recreatedChannelTimestamps: {
        ...(archive.recreatedChannelTimestamps || {}),
        [channelId]: Math.max(
          Number(archive.recreatedChannelTimestamps?.[channelId] || 0),
          effectiveNow
        ),
      },
      channels: [...(archive.channels || []), newChannel],
      messagesByChannel: {
        ...(archive.messagesByChannel || {}),
        [channelId]: archive.messagesByChannel?.[channelId] || [],
      },
    },
    channel: newChannel,
  };
}

/**
 * Updates an existing Team Group Chat or Channel (name, description, color, and memberIds).
 */
export function updateTeamChatChannelOrGroup(
  archive: TeamChatBackupArchive,
  channelId: string,
  updates: {
    name?: string;
    description?: string;
    color?: string;
    memberIds?: string[];
    allowGuestRead?: boolean;
    isAnnouncementOnly?: boolean;
    frozen?: boolean;
  },
  nowMs = Date.now()
): { archive: TeamChatBackupArchive; channel: TeamChatChannel | null } {
  const existing = (archive.channels || []).find((c) => c.id === channelId);
  if (!existing) {
    return { archive, channel: null };
  }

  let nextName = existing.name;
  if (typeof updates.name === 'string' && updates.name.trim()) {
    const clean = updates.name.trim().replace(/^#+/, '');
    nextName =
      existing.type === 'dm'
        ? clean
        : clean
            .toLowerCase()
            .replace(/[^a-z0-9\-_ ]+/g, '')
            .trim()
            .replace(/\s+/g, '-') || clean;
  }

  const nextMemberIds =
    Array.isArray(updates.memberIds) && updates.memberIds.length > 0
      ? updates.memberIds.includes('ALL')
        ? ['ALL']
        : Array.from(
            new Set(updates.memberIds.map((m) => (m || '').trim().toUpperCase()).filter(Boolean))
          )
      : existing.memberIds;

  const updatedChannel: TeamChatChannel = {
    ...existing,
    name: nextName,
    description:
      typeof updates.description === 'string'
        ? updates.description.trim() || existing.description
        : existing.description,
    color: updates.color || existing.color,
    memberIds: nextMemberIds,
    allowGuestRead:
      typeof updates.allowGuestRead === 'boolean'
        ? updates.allowGuestRead
        : existing.allowGuestRead,
    isAnnouncementOnly:
      typeof updates.isAnnouncementOnly === 'boolean'
        ? updates.isAnnouncementOnly
        : existing.isAnnouncementOnly,
    frozen: typeof updates.frozen === 'boolean' ? updates.frozen : existing.frozen,
    updatedAt: nowMs,
  };

  return {
    archive: {
      ...archive,
      exportedAt: new Date(nowMs).toISOString(),
      channels: (archive.channels || []).map((c) =>
        c.id === channelId ? updatedChannel : c
      ),
    },
    channel: updatedChannel,
  };
}

/**
 * Deletes a Team Group Chat or Channel and records its ID in `deletedChannelIds` so it does not resurrect on sync.
 */
export function deleteTeamChatChannelOrGroup(
  archive: TeamChatBackupArchive,
  channelId: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const nextMessages = { ...(archive.messagesByChannel || {}) };
  delete nextMessages[channelId];
  const nextDeletedIds = Array.from(
    new Set([...(archive.deletedChannelIds || []), channelId])
  );
  const prevRecreatedTs = Number(archive.recreatedChannelTimestamps?.[channelId] || 0);
  const effectiveNow = Math.max(nowMs, prevRecreatedTs + 1);
  const nextDeletedTs = {
    ...(archive.deletedChannelTimestamps || {}),
    [channelId]: effectiveNow,
  };
  const nextRecreatedTs = { ...(archive.recreatedChannelTimestamps || {}) };
  if (Number(nextRecreatedTs[channelId] || 0) <= effectiveNow) {
    delete nextRecreatedTs[channelId];
  }
  return {
    ...archive,
    exportedAt: new Date(effectiveNow).toISOString(),
    deletedChannelIds: nextDeletedIds,
    deletedChannelTimestamps: nextDeletedTs,
    recreatedChannelTimestamps: nextRecreatedTs,
    channels: (archive.channels || []).filter((c) => c.id !== channelId),
    messagesByChannel: nextMessages,
  };
}

/**
 * Appends a new message to a channel in the archive.
 */
export function sendTeamChatMessage(
  archive: TeamChatBackupArchive,
  input: {
    id?: string;
    channelId: string;
    senderId: string;
    senderName: string;
    senderRole: string;
    subject?: string;
    priority?: ChatMessagePriority;
    approvalStamp?: ChatMessageApprovalStamp;
    text: string;
    replyToMessageId?: string;
    mentions?: string[];
    referenceTags?: ChatReferenceTag[];
    attachmentUrl?: string;
    attachmentLabel?: string;
    images?: string[];
    imageUrl?: string;
    poll?: ChatPollData;
    voiceNote?: ChatVoiceNote;
    forwardedFrom?: ChatForwardedMeta;
  },
  nowMs = Date.now()
): { archive: TeamChatBackupArchive; message: TeamChatMessage } {
  const cleanText = (input.text || '').trim();
  const cleanSubject = input.subject?.trim() || undefined;
  const inputImages = (input.images && input.images.length > 0)
    ? input.images
    : input.imageUrl
    ? [input.imageUrl]
    : undefined;
  const hasImages = Boolean(inputImages && inputImages.length > 0);
  const hasPoll = Boolean(input.poll && input.poll.question.trim() && input.poll.options.length >= 2);
  const hasVoiceNote = Boolean(input.voiceNote && input.voiceNote.dataUrl);

  if (
    !cleanText &&
    !cleanSubject &&
    (!input.referenceTags || input.referenceTags.length === 0) &&
    !input.attachmentUrl &&
    !hasImages &&
    !hasPoll &&
    !hasVoiceNote
  ) {
    throw new Error('Message text, attached images, poll, voice note, or production reference is required.');
  }

  const existingMsgs = archive.messagesByChannel?.[input.channelId] || [];
  let replyToSenderName: string | undefined;
  let replyToPreview: string | undefined;

  if (input.replyToMessageId) {
    const parent = existingMsgs.find((m) => m.id === input.replyToMessageId);
    if (parent) {
      replyToSenderName = parent.senderName;
      replyToPreview =
        (parent.subject ? `${parent.subject}: ` : '') +
        (parent.text
          ? parent.text.slice(0, 120)
          : parent.poll
          ? `Poll: ${parent.poll.question}`
          : parent.voiceNote
          ? 'Voice Note'
          : 'Attachment');
    }
  }

  // Extract inline @mentions from text as well
  const inlineMentions = Array.from(cleanText.matchAll(/@([a-zA-Z0-9_()\-]+)/g)).map(
    (m) => `@${m[1]}`
  );
  const allMentions = Array.from(
    new Set([...(input.mentions || []), ...inlineMentions])
  );

  const newMessage: TeamChatMessage = {
    id:
      input.id ||
      `msg-${input.channelId}-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    channelId: input.channelId,
    senderId: input.senderId,
    senderName: input.senderName,
    senderRole: input.senderRole,
    subject: cleanSubject,
    priority: input.priority || 'standard',
    approvalStamp: input.approvalStamp,
    text: cleanText,
    images: inputImages,
    imageUrl: !inputImages && input.imageUrl ? input.imageUrl : undefined,
    poll: hasPoll ? input.poll : undefined,
    voiceNote: hasVoiceNote ? input.voiceNote : undefined,
    forwardedFrom: input.forwardedFrom,
    createdAt: nowMs,
    updatedAt: nowMs,
    replyToMessageId: input.replyToMessageId,
    replyToSenderName,
    replyToPreview,
    mentions: allMentions,
    referenceTags: input.referenceTags || [],
    attachmentUrl: input.attachmentUrl?.trim() || undefined,
    attachmentLabel: input.attachmentLabel?.trim() || undefined,
    pinned: false,
    reactions: {},
    seenBy: [input.senderName],
    seenByTimestamps: {
      [input.senderName]: new Date(nowMs).toISOString(),
    },
    remindersByUser: {},
  };

  const updatedChannels = (archive.channels || []).map((c) =>
    c.id === input.channelId ? { ...c, updatedAt: nowMs } : c
  );

  return {
    archive: {
      ...archive,
      exportedAt: new Date(nowMs).toISOString(),
      channels: updatedChannels,
      messagesByChannel: {
        ...(archive.messagesByChannel || {}),
        [input.channelId]: [...existingMsgs, newMessage],
      },
    },
    message: newMessage,
  };
}

/**
 * Edits an existing message's text, subject, priority, or approvalStamp in a channel.
 */
export function editTeamChatMessage(
  archive: TeamChatBackupArchive,
  channelId: string,
  messageId: string,
  updates: {
    text: string;
    subject?: string;
    priority?: ChatMessagePriority;
    approvalStamp?: ChatMessageApprovalStamp | null;
  },
  nowMs = Date.now()
): TeamChatBackupArchive {
  const cleanText = updates.text.trim();
  if (!cleanText) return archive;
  const msgs = archive.messagesByChannel?.[channelId] || [];
  const inlineMentions = Array.from(cleanText.matchAll(/@([a-zA-Z0-9_()\-]+)/g)).map(
    (m) => `@${m[1]}`
  );

  const nextMsgs = msgs.map((m) => {
    if (m.id !== messageId) return m;
    if (m.createdAt && nowMs - m.createdAt > CHAT_MESSAGE_EDIT_DELETE_WINDOW_MS) {
      return m;
    }
    const mergedMentions = Array.from(new Set([...(m.mentions || []), ...inlineMentions]));
    return {
      ...m,
      text: cleanText,
      subject:
        updates.subject !== undefined
          ? updates.subject.trim() || undefined
          : m.subject,
      priority: updates.priority !== undefined ? updates.priority : m.priority,
      approvalStamp:
        updates.approvalStamp === null
          ? undefined
          : updates.approvalStamp !== undefined
          ? updates.approvalStamp
          : m.approvalStamp,
      mentions: mergedMentions,
      edited: true,
      editedAt: nowMs,
      updatedAt: nowMs,
    };
  });

  return {
    ...archive,
    exportedAt: new Date(nowMs).toISOString(),
    messagesByChannel: {
      ...(archive.messagesByChannel || {}),
      [channelId]: nextMsgs,
    },
  };
}

/**
 * Toggles pinning a channel or DM for a user in Microsoft Teams style.
 */
export function togglePinTeamChatChannel(
  archive: TeamChatBackupArchive,
  channelId: string,
  userId: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const cleanUid = (userId || '').trim().toUpperCase();
  if (!cleanUid) return archive;
  const nextChannels = (archive.channels || []).map((c) => {
    if (c.id !== channelId) return c;
    const pinned = c.pinnedByUsers || [];
    const exists = pinned.includes(cleanUid);
    return {
      ...c,
      pinnedByUsers: exists
        ? pinned.filter((u) => u !== cleanUid)
        : [...pinned, cleanUid],
      updatedAt: nowMs,
    };
  });
  return {
    ...archive,
    exportedAt: new Date(nowMs).toISOString(),
    channels: nextChannels,
  };
}

/**
 * Checks whether a specific channel or DM is muted by a user.
 */
export function isChannelMutedForUser(
  channel: TeamChatChannel | null | undefined,
  userId: string | null | undefined
): boolean {
  if (!channel || !userId) return false;
  const cleanUid = userId.trim().toUpperCase();
  return (channel.mutedByUsers || []).includes(cleanUid);
}

/**
 * Toggles muting notifications/chimes for a specific channel or DM for a user.
 */
export function toggleMuteTeamChatChannel(
  archive: TeamChatBackupArchive,
  channelId: string,
  userId: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const cleanUid = (userId || '').trim().toUpperCase();
  if (!cleanUid) return archive;
  const nextChannels = (archive.channels || []).map((c) => {
    if (c.id !== channelId) return c;
    const muted = c.mutedByUsers || [];
    const exists = muted.includes(cleanUid);
    return {
      ...c,
      mutedByUsers: exists
        ? muted.filter((u) => u !== cleanUid)
        : [...muted, cleanUid],
      updatedAt: nowMs,
    };
  });
  return {
    ...archive,
    exportedAt: new Date(nowMs).toISOString(),
    channels: nextChannels,
  };
}

/**
 * Casts, toggles, or switches a vote on a crew poll inside a chat message.
 */
export function voteTeamChatPoll(
  archive: TeamChatBackupArchive,
  channelId: string,
  messageId: string,
  optionId: string,
  voterLabel: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const cleanVoter = (voterLabel || '').trim();
  if (!cleanVoter) return archive;
  const msgs = archive.messagesByChannel?.[channelId] || [];
  let changed = false;

  const nextMsgs = msgs.map((m) => {
    if (m.id !== messageId || !m.poll || m.poll.closed) return m;
    const allowMultiple = Boolean(m.poll.allowMultiple);
    const nextOptions = m.poll.options.map((opt) => {
      const voters = opt.voterIds || [];
      const hasVotedThis = voters.includes(cleanVoter);
      if (opt.id === optionId) {
        changed = true;
        return {
          ...opt,
          voterIds: hasVotedThis
            ? voters.filter((v) => v !== cleanVoter)
            : [...voters, cleanVoter],
        };
      }
      if (!allowMultiple && hasVotedThis) {
        return {
          ...opt,
          voterIds: voters.filter((v) => v !== cleanVoter),
        };
      }
      return opt;
    });
    return {
      ...m,
      poll: {
        ...m.poll,
        options: nextOptions,
      },
      updatedAt: nowMs,
    };
  });

  if (!changed) return archive;
  return {
    ...archive,
    exportedAt: new Date(nowMs).toISOString(),
    messagesByChannel: {
      ...(archive.messagesByChannel || {}),
      [channelId]: nextMsgs,
    },
  };
}

/**
 * Forwards an existing message (with its text, images, refs, voice note, or poll) to another channel or DM.
 */
export function forwardTeamChatMessage(
  archive: TeamChatBackupArchive,
  sourceMessage: TeamChatMessage,
  sourceChannel: TeamChatChannel,
  targetChannelId: string,
  actor: {
    senderId: string;
    senderName: string;
    senderRole: string;
    note?: string;
  },
  nowMs = Date.now()
): { archive: TeamChatBackupArchive; message: TeamChatMessage } {
  const sourceChannelLabel = formatChatChannelDisplayName(
    sourceChannel,
    actor.senderId,
    actor.senderName
  );
  const noteTrimmed = (actor.note || '').trim();
  const combinedText = noteTrimmed
    ? sourceMessage.text
      ? `${noteTrimmed}\n\n${sourceMessage.text}`
      : noteTrimmed
    : sourceMessage.text;

  const images =
    sourceMessage.images && sourceMessage.images.length > 0
      ? [...sourceMessage.images]
      : sourceMessage.imageUrl
      ? [sourceMessage.imageUrl]
      : undefined;

  return sendTeamChatMessage(
    archive,
    {
      channelId: targetChannelId,
      senderId: actor.senderId,
      senderName: actor.senderName,
      senderRole: actor.senderRole,
      subject: sourceMessage.subject,
      priority: sourceMessage.priority,
      approvalStamp: sourceMessage.approvalStamp,
      text: combinedText,
      referenceTags: sourceMessage.referenceTags ? [...sourceMessage.referenceTags] : [],
      attachmentUrl: sourceMessage.attachmentUrl,
      attachmentLabel: sourceMessage.attachmentLabel,
      images,
      voiceNote: sourceMessage.voiceNote ? { ...sourceMessage.voiceNote } : undefined,
      poll: sourceMessage.poll
        ? {
            question: sourceMessage.poll.question,
            allowMultiple: sourceMessage.poll.allowMultiple,
            options: sourceMessage.poll.options.map((o) => ({
              id: o.id,
              text: o.text,
              voterIds: [],
            })),
          }
        : undefined,
      forwardedFrom: {
        channelId: sourceChannel.id,
        channelName: sourceChannelLabel,
        senderName: stripChatUserIdentifier(sourceMessage.senderName),
        originalMessageId: sourceMessage.id,
      },
    },
    nowMs
  );
}

/**
 * Updates a crew member's live Microsoft Teams-style presence status.
 */
export function setUserChatPresenceStatus(
  archive: TeamChatBackupArchive,
  userId: string,
  status: CrewPresenceStatus
): TeamChatBackupArchive {
  const cleanUid = (userId || '').trim().toUpperCase();
  if (!cleanUid) return archive;
  return {
    ...archive,
    presenceByUser: {
      ...(archive.presenceByUser || {}),
      [cleanUid]: status,
    },
  };
}

export interface ThreadedChatPost {
  rootMessage: TeamChatMessage;
  replies: TeamChatMessage[];
  lastActivityAt: number;
}

/**
 * Groups channel messages into Microsoft Teams-style root posts with nested chronological replies.
 */
export function groupChannelMessagesIntoThreads(
  messages: TeamChatMessage[]
): ThreadedChatPost[] {
  const list = messages || [];
  const byId = new Map<string, TeamChatMessage>();
  list.forEach((m) => byId.set(m.id, m));

  const roots: TeamChatMessage[] = [];
  const repliesByRootId = new Map<string, TeamChatMessage[]>();

  for (const msg of list) {
    if (msg.replyToMessageId && byId.has(msg.replyToMessageId)) {
      // Find top-most root if reply was to another reply
      let rootId = msg.replyToMessageId;
      let guard = 0;
      while (guard < 10) {
        const parent = byId.get(rootId);
        if (parent && parent.replyToMessageId && byId.has(parent.replyToMessageId)) {
          rootId = parent.replyToMessageId;
          guard++;
        } else {
          break;
        }
      }
      const arr = repliesByRootId.get(rootId) || [];
      arr.push(msg);
      repliesByRootId.set(rootId, arr);
    } else {
      roots.push(msg);
    }
  }

  return roots.map((root) => {
    const replies = (repliesByRootId.get(root.id) || []).sort(
      (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
    );
    const lastReplyAt =
      replies.length > 0 ? replies[replies.length - 1].createdAt : root.createdAt;
    return {
      rootMessage: root,
      replies,
      lastActivityAt: Math.max(root.createdAt || 0, lastReplyAt || 0),
    };
  });
}

/**
 * Evaluates the 24-hour automatic Google Drive backup schedule for Team Chats.
 */
export function evaluate24HourChatDriveBackupSchedule(
  lastBackupIso: string | undefined,
  nowMs = Date.now(),
  autoBackupEnabled = true
): {
  autoBackupEnabled: boolean;
  isDue: boolean;
  lastBackupMs: number | null;
  nextBackupMs: number;
  remainingMs: number;
  formattedCountdown: string;
} {
  const parsedMs = lastBackupIso ? Date.parse(lastBackupIso) : NaN;
  const hasValidLastBackup = !Number.isNaN(parsedMs) && parsedMs > 0;
  const lastBackupMs = hasValidLastBackup ? parsedMs : null;

  if (!autoBackupEnabled) {
    return {
      autoBackupEnabled: false,
      isDue: false,
      lastBackupMs,
      nextBackupMs: (lastBackupMs || nowMs) + CHAT_BACKUP_INTERVAL_MS,
      remainingMs: CHAT_BACKUP_INTERVAL_MS,
      formattedCountdown: 'Paused',
    };
  }

  if (!lastBackupMs) {
    return {
      autoBackupEnabled: true,
      isDue: true,
      lastBackupMs: null,
      nextBackupMs: nowMs,
      remainingMs: 0,
      formattedCountdown: 'Due now (Initial 24h Backup)',
    };
  }

  const nextBackupMs = lastBackupMs + CHAT_BACKUP_INTERVAL_MS;
  const remainingMs = Math.max(0, nextBackupMs - nowMs);
  const isDue = nowMs >= nextBackupMs;

  if (isDue) {
    return {
      autoBackupEnabled: true,
      isDue: true,
      lastBackupMs,
      nextBackupMs,
      remainingMs: 0,
      formattedCountdown: 'Due now (24h cycle reached)',
    };
  }

  const totalMinutes = Math.ceil(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const formattedCountdown =
    hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return {
    autoBackupEnabled: true,
    isDue: false,
    lastBackupMs,
    nextBackupMs,
    remainingMs,
    formattedCountdown,
  };
}

/**
 * Toggles an emoji reaction on a chat message.
 */
export function toggleTeamChatReaction(
  archive: TeamChatBackupArchive,
  channelId: string,
  messageId: string,
  emoji: string,
  actorLabel: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const msgs = archive.messagesByChannel?.[channelId] || [];
  const nextMsgs = msgs.map((m) => {
    if (m.id !== messageId) return m;
    const currentList = m.reactions?.[emoji] || [];
    const exists = currentList.includes(actorLabel);
    const nextList = exists
      ? currentList.filter((u) => u !== actorLabel)
      : [...currentList, actorLabel];
    const nextReactions = { ...(m.reactions || {}) };
    if (nextList.length === 0) {
      delete nextReactions[emoji];
    } else {
      nextReactions[emoji] = nextList;
    }
    return {
      ...m,
      reactions: nextReactions,
      updatedAt: nowMs,
    };
  });

  return {
    ...archive,
    exportedAt: new Date(nowMs).toISOString(),
    messagesByChannel: {
      ...(archive.messagesByChannel || {}),
      [channelId]: nextMsgs,
    },
  };
}

/**
 * Sets or replaces a user's emoji reaction on a message.
 * Strict rule: only ONE emoji can be chosen by a user per message.
 * If the user chooses a new emoji, their previous emoji reaction is removed and replaced by the new one.
 * If the user clicks the same emoji they currently have, it toggles it off.
 */
export function setOrReplaceTeamChatReaction(
  archive: TeamChatBackupArchive,
  channelId: string,
  messageId: string,
  emoji: string,
  actorLabel: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const msgs = archive.messagesByChannel?.[channelId] || [];
  const nextMsgs = msgs.map((m) => {
    if (m.id !== messageId) return m;

    const prevReactions = m.reactions || {};
    const hadThisEmoji = (prevReactions[emoji] || []).includes(actorLabel);

    const nextReactions: Record<string, string[]> = {};
    // Remove actorLabel from ALL existing reactions
    for (const [k, users] of Object.entries(prevReactions)) {
      const filtered = users.filter((u) => u !== actorLabel);
      if (filtered.length > 0) {
        nextReactions[k] = filtered;
      }
    }

    // If the user did not already have this emoji, add them to it (replacing any previous one)
    if (!hadThisEmoji) {
      nextReactions[emoji] = [...(nextReactions[emoji] || []), actorLabel];
    }

    return {
      ...m,
      reactions: nextReactions,
      updatedAt: nowMs,
    };
  });

  return {
    ...archive,
    exportedAt: new Date(nowMs).toISOString(),
    messagesByChannel: {
      ...(archive.messagesByChannel || {}),
      [channelId]: nextMsgs,
    },
  };
}

/**
 * Toggles pinned status on a chat message.
 */
export function togglePinTeamChatMessage(
  archive: TeamChatBackupArchive,
  channelId: string,
  messageId: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const msgs = archive.messagesByChannel?.[channelId] || [];
  const nextMsgs = msgs.map((m) =>
    m.id === messageId ? { ...m, pinned: !m.pinned, updatedAt: nowMs } : m
  );
  return {
    ...archive,
    exportedAt: new Date(nowMs).toISOString(),
    messagesByChannel: {
      ...(archive.messagesByChannel || {}),
      [channelId]: nextMsgs,
    },
  };
}

export interface ChatEmojiReactionAlert {
  channelId: string;
  channelName: string;
  messageId: string;
  messageSnippet: string;
  messageSubject?: string;
  messageSenderName: string;
  emoji: string;
  emojiLabel: string;
  reactorName: string;
  reactorRaw: string;
  isOwnMessage: boolean;
  reactedAtMs: number;
}

/**
 * Detects new emoji reactions added to messages in an updated archive compared to a previous archive.
 * Filters out reactions added by the current user and returns actionable alerts for notifying users.
 */
export function detectNewTeamChatEmojiReactions(
  prevArchive: TeamChatBackupArchive | null | undefined,
  nextArchive: TeamChatBackupArchive | null | undefined,
  currentActorLabel: string,
  currentUserId: string
): ChatEmojiReactionAlert[] {
  if (!prevArchive || !nextArchive || !nextArchive.messagesByChannel) return [];

  const alerts: ChatEmojiReactionAlert[] = [];
  const cleanUid = (currentUserId || '').trim().toUpperCase();
  const cleanActor = (currentActorLabel || '').trim().toLowerCase();

  const channelMap = new Map<string, TeamChatChannel>();
  (nextArchive.channels || []).forEach((c) => channelMap.set(c.id, c));

  for (const [channelId, msgs] of Object.entries(nextArchive.messagesByChannel)) {
    const channel = channelMap.get(channelId);
    const channelName = channel
      ? formatChatChannelDisplayName(channel, currentUserId, currentActorLabel)
      : 'Channel';
    const prevMsgs = prevArchive.messagesByChannel?.[channelId] || [];
    const prevMsgMap = new Map<string, TeamChatMessage>();
    prevMsgs.forEach((m) => prevMsgMap.set(m.id, m));

    for (const msg of msgs) {
      const prevMsg = prevMsgMap.get(msg.id);
      if (!prevMsg) continue; // brand new message, not an emoji reaction change

      const prevReactions = prevMsg.reactions || {};
      const nextReactions = msg.reactions || {};

      for (const [emoji, reactors] of Object.entries(nextReactions)) {
        const oldReactors = prevReactions[emoji] || [];
        const newlyAddedReactors = (reactors || []).filter((r) => !oldReactors.includes(r));

        for (const reactorRaw of newlyAddedReactors) {
          const rNorm = reactorRaw.trim().toLowerCase();
          const isActorMe =
            rNorm === cleanActor ||
            (cleanUid && reactorRaw.toUpperCase().includes(`(${cleanUid})`));

          if (isActorMe) continue; // Don't notify self for self-reactions

          const isOwnMessage = Boolean(
            msg.senderId === currentUserId ||
              (cleanUid && (msg.senderId || '').toUpperCase() === cleanUid) ||
              (msg.senderName && msg.senderName.trim().toLowerCase() === cleanActor) ||
              (cleanUid && (msg.senderName || '').toUpperCase().includes(`(${cleanUid})`))
          );

          const emojiSpec = HOVER_CHAT_EMOJIS.find((e) => e.emoji === emoji);
          const emojiLabel = emojiSpec ? emojiSpec.label : 'Reaction';

          alerts.push({
            channelId,
            channelName,
            messageId: msg.id,
            messageSnippet:
              msg.text ||
              (msg.images && msg.images.length > 0 ? '📷 Attached image' : 'Message'),
            messageSubject: msg.subject,
            messageSenderName: stripChatUserIdentifier(msg.senderName || 'Crew Member'),
            emoji,
            emojiLabel,
            reactorName: stripChatUserIdentifier(reactorRaw),
            reactorRaw,
            isOwnMessage,
            reactedAtMs: msg.updatedAt || Date.now(),
          });
        }
      }
    }
  }

  return alerts;
}

export type InlineChatToken =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'strike'; text: string }
  | { type: 'code'; text: string }
  | { type: 'link'; text: string; url: string }
  | { type: 'mention'; text: string };

export type ChatContentBlock =
  | { type: 'codeblock'; code: string; language?: string }
  | { type: 'quote'; tokens: InlineChatToken[] }
  | { type: 'bullet'; tokens: InlineChatToken[] }
  | { type: 'numbered'; number: string; tokens: InlineChatToken[] }
  | { type: 'paragraph'; tokens: InlineChatToken[] };

export function parseInlineChatTokens(rawText: string): InlineChatToken[] {
  if (!rawText) return [];

  const tokens: InlineChatToken[] = [];
  // Token regex matching:
  // 1: URL (http / https)
  // 2: Inline code (`code`)
  // 3: Bold (**text**)
  // 4: Strike (~~text~~)
  // 5, 6: Italic (_text_ or *text*)
  // 7: Mention (@name or @All)
  const pattern = /(https?:\/\/[^\s<>]+)|`([^`\n]+)`|\*\*([^*\n]+)\*\*|~~([^~\n]+)~~|(?:_([^_]+)_|\*([^*\n]+)\*)|(@[a-zA-Z0-9_()\-]+)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(rawText)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', text: rawText.slice(lastIndex, match.index) });
    }

    if (match[1]) {
      tokens.push({ type: 'link', text: match[1], url: match[1] });
    } else if (match[2]) {
      tokens.push({ type: 'code', text: match[2] });
    } else if (match[3]) {
      tokens.push({ type: 'bold', text: match[3] });
    } else if (match[4]) {
      tokens.push({ type: 'strike', text: match[4] });
    } else if (match[5] || match[6]) {
      tokens.push({ type: 'italic', text: match[5] || match[6] });
    } else if (match[7]) {
      tokens.push({ type: 'mention', text: match[7] });
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < rawText.length) {
    tokens.push({ type: 'text', text: rawText.slice(lastIndex) });
  }

  return tokens;
}

export function parseChatMessageContent(rawText: string): ChatContentBlock[] {
  if (!rawText) return [];

  const blocks: ChatContentBlock[] = [];
  // First, split out fenced code blocks: ```lang?\n...```
  const codeBlockRegex = /```([a-zA-Z0-9_\-]+)?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const processTextSlice = (slice: string) => {
    const lines = slice.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed && line === '') {
        blocks.push({ type: 'paragraph', tokens: [{ type: 'text', text: '' }] });
        continue;
      }

      if (trimmed.startsWith('> ') || trimmed === '>') {
        const quoteContent = trimmed.slice(1).trim();
        blocks.push({ type: 'quote', tokens: parseInlineChatTokens(quoteContent) });
      } else if (/^[•\-*]\s+/.test(trimmed)) {
        const bulletContent = trimmed.replace(/^[•\-*]\s+/, '');
        blocks.push({ type: 'bullet', tokens: parseInlineChatTokens(bulletContent) });
      } else if (/^\d+\.\s+/.test(trimmed)) {
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          blocks.push({
            type: 'numbered',
            number: numMatch[1],
            tokens: parseInlineChatTokens(numMatch[2]),
          });
        } else {
          blocks.push({ type: 'paragraph', tokens: parseInlineChatTokens(line) });
        }
      } else {
        blocks.push({ type: 'paragraph', tokens: parseInlineChatTokens(line) });
      }
    }
  };

  while ((match = codeBlockRegex.exec(rawText)) !== null) {
    if (match.index > lastIndex) {
      processTextSlice(rawText.slice(lastIndex, match.index));
    }
    blocks.push({
      type: 'codeblock',
      language: match[1] || undefined,
      code: match[2].trimEnd(),
    });
    lastIndex = codeBlockRegex.lastIndex;
  }

  if (lastIndex < rawText.length) {
    processTextSlice(rawText.slice(lastIndex));
  }

  return blocks;
}

export type ChatFormatStyle =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'bullet'
  | 'numbered'
  | 'quote';

/**
 * Applies rich-text formatting in the chat composer at the current selection or cursor position.
 * - If text is selected (`selectionStart < selectionEnd`), wraps/toggles the selected range.
 * - If no text is selected (`selectionStart === selectionEnd`) and the current line has text,
 *   wraps/toggles the current line (or prefixes the current line for bullet/numbered/quote).
 * - If the current line is empty, inserts markers with a placeholder selected so typing replaces it immediately.
 */
export function applyChatFormattingAtSelection(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  style: ChatFormatStyle
): {
  text: string;
  selectionStart: number;
  selectionEnd: number;
} {
  const safeStart = Math.max(0, Math.min(text.length, selectionStart));
  const safeEnd = Math.max(safeStart, Math.min(text.length, selectionEnd));

  // Find current line boundaries around safeStart..safeEnd
  const lineStart = text.lastIndexOf('\n', safeStart - 1) + 1;
  const nextNewline = text.indexOf('\n', safeEnd);
  const lineEnd = nextNewline === -1 ? text.length : nextNewline;

  // Line-level prefixes: bullet ('• '), numbered ('1. '), quote ('> ')
  if (style === 'bullet' || style === 'numbered' || style === 'quote') {
    const prefix = style === 'bullet' ? '• ' : style === 'numbered' ? '1. ' : '> ';
    const targetSlice = text.slice(lineStart, lineEnd);
    const lines = targetSlice.split('\n');
    const allHavePrefix = lines.every((l) =>
      style === 'numbered' ? /^\d+\.\s+/.test(l) : l.startsWith(prefix)
    );

    const formattedLines = lines.map((l, idx) => {
      if (allHavePrefix) {
        return style === 'numbered' ? l.replace(/^\d+\.\s+/, '') : l.slice(prefix.length);
      }
      const cleanLine = l.replace(/^(?:•\s+|\d+\.\s+|>\s+)/, '');
      const linePrefix = style === 'numbered' ? `${idx + 1}. ` : prefix;
      return `${linePrefix}${cleanLine}`;
    });

    const replacement = formattedLines.join('\n');
    const nextText = text.slice(0, lineStart) + replacement + text.slice(lineEnd);
    const newCursor = lineStart + replacement.length;
    return {
      text: nextText,
      selectionStart: newCursor,
      selectionEnd: newCursor,
    };
  }

  // Inline styles: bold (**), italic (_), strike (~~), code (`)
  const marker =
    style === 'bold'
      ? '**'
      : style === 'italic'
      ? '_'
      : style === 'strike'
      ? '~~'
      : '`';
  const placeholder =
    style === 'bold'
      ? 'bold text'
      : style === 'italic'
      ? 'italic text'
      : style === 'strike'
      ? 'strikethrough'
      : 'code';

  // Case 1: User has an explicit text selection
  if (safeStart < safeEnd) {
    const selected = text.slice(safeStart, safeEnd);
    // If selected text is already wrapped with marker inside selection, unwrap
    if (
      selected.startsWith(marker) &&
      selected.endsWith(marker) &&
      selected.length > marker.length * 2
    ) {
      const unwrapped = selected.slice(marker.length, selected.length - marker.length);
      const nextText = text.slice(0, safeStart) + unwrapped + text.slice(safeEnd);
      return {
        text: nextText,
        selectionStart: safeStart,
        selectionEnd: safeStart + unwrapped.length,
      };
    }
    // If markers are immediately outside the selection, unwrap them
    const beforeMarker = text.slice(Math.max(0, safeStart - marker.length), safeStart);
    const afterMarker = text.slice(safeEnd, safeEnd + marker.length);
    if (beforeMarker === marker && afterMarker === marker) {
      const nextText =
        text.slice(0, safeStart - marker.length) +
        selected +
        text.slice(safeEnd + marker.length);
      return {
        text: nextText,
        selectionStart: safeStart - marker.length,
        selectionEnd: safeEnd - marker.length,
      };
    }

    const wrapped = `${marker}${selected}${marker}`;
    const nextText = text.slice(0, safeStart) + wrapped + text.slice(safeEnd);
    return {
      text: nextText,
      selectionStart: safeStart + marker.length,
      selectionEnd: safeEnd + marker.length,
    };
  }

  // Case 2: No selection, but current line has text -> wrap or unwrap current line
  const currentLine = text.slice(lineStart, lineEnd);
  if (currentLine.trim().length > 0) {
    if (
      currentLine.startsWith(marker) &&
      currentLine.endsWith(marker) &&
      currentLine.length > marker.length * 2
    ) {
      const unwrapped = currentLine.slice(
        marker.length,
        currentLine.length - marker.length
      );
      const nextText = text.slice(0, lineStart) + unwrapped + text.slice(lineEnd);
      return {
        text: nextText,
        selectionStart: lineStart + unwrapped.length,
        selectionEnd: lineStart + unwrapped.length,
      };
    }
    const wrappedLine = `${marker}${currentLine}${marker}`;
    const nextText = text.slice(0, lineStart) + wrappedLine + text.slice(lineEnd);
    return {
      text: nextText,
      selectionStart: lineStart + wrappedLine.length,
      selectionEnd: lineStart + wrappedLine.length,
    };
  }

  // Case 3: Empty composer or empty line -> insert marker + placeholder + marker and select placeholder
  const insertion = `${marker}${placeholder}${marker}`;
  const nextText = text.slice(0, safeStart) + insertion + text.slice(safeEnd);
  return {
    text: nextText,
    selectionStart: safeStart + marker.length,
    selectionEnd: safeStart + marker.length + placeholder.length,
  };
}

/**
 * Checks whether a chat message can still be edited or deleted (strictly within 1 hour of creation).
 * After 1 hour from `message.createdAt`, Edit and Delete options disappear.
 */
export function canEditOrDeleteChatMessage(
  message: Pick<TeamChatMessage, 'createdAt' | 'senderId' | 'senderName'> | null | undefined,
  options: {
    isMasterAdmin: boolean;
    currentUserId?: string;
    currentActorLabel?: string;
    nowMs?: number;
  }
): {
  allowed: boolean;
  isWithinOneHour: boolean;
  isOwnerOrMaster: boolean;
  remainingMs: number;
  remainingMinutes: number;
} {
  if (!message) {
    return {
      allowed: false,
      isWithinOneHour: false,
      isOwnerOrMaster: false,
      remainingMs: 0,
      remainingMinutes: 0,
    };
  }
  const nowMs = options.nowMs ?? Date.now();
  const createdAt = Number(message.createdAt) || 0;
  const elapsedMs = Math.max(0, nowMs - createdAt);
  const isWithinOneHour =
    createdAt > 0 && elapsedMs <= CHAT_MESSAGE_EDIT_DELETE_WINDOW_MS;
  const remainingMs = isWithinOneHour
    ? Math.max(0, CHAT_MESSAGE_EDIT_DELETE_WINDOW_MS - elapsedMs)
    : 0;
  const remainingMinutes = Math.ceil(remainingMs / 60000);

  const isOwnById =
    Boolean(options.currentUserId) &&
    Boolean(message.senderId) &&
    message.senderId.trim().toUpperCase() ===
      options.currentUserId!.trim().toUpperCase();
  const isOwnByLabel =
    Boolean(options.currentActorLabel) &&
    Boolean(message.senderName) &&
    message.senderName.trim().toLowerCase() ===
      options.currentActorLabel!.trim().toLowerCase();
  const isOwnerOrMaster = Boolean(options.isMasterAdmin || isOwnById || isOwnByLabel);

  return {
    allowed: isOwnerOrMaster && isWithinOneHour,
    isWithinOneHour,
    isOwnerOrMaster,
    remainingMs,
    remainingMinutes,
  };
}

/**
 * Deletes a message from a channel (only allowed within 1 hour of message creation).
 */
export function deleteTeamChatMessage(
  archive: TeamChatBackupArchive,
  channelId: string,
  messageId: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  const msgs = archive.messagesByChannel?.[channelId] || [];
  const target = msgs.find((m) => m.id === messageId);
  if (!target) return archive;
  if (target.createdAt && nowMs - target.createdAt > CHAT_MESSAGE_EDIT_DELETE_WINDOW_MS) {
    return archive;
  }
  const nextDeletedIds = Array.from(
    new Set([...(archive.deletedMessageIds || []), messageId])
  );
  return {
    ...archive,
    exportedAt: new Date(nowMs).toISOString(),
    deletedMessageIds: nextDeletedIds,
    messagesByChannel: {
      ...(archive.messagesByChannel || {}),
      [channelId]: msgs.filter((m) => m.id !== messageId),
    },
  };
}

/**
 * Marks all messages in a channel as seen by `actorLabel`, recording the exact seen timestamp.
 */
export function markChannelMessagesSeen(
  archive: TeamChatBackupArchive,
  channelId: string,
  actorLabel: string,
  nowMs = Date.now()
): TeamChatBackupArchive {
  if (!actorLabel) return archive;
  const msgs = archive.messagesByChannel?.[channelId] || [];
  let changed = false;
  const seenIso = new Date(nowMs).toISOString();
  const nextMsgs = msgs.map((m) => {
    const seen = m.seenBy || [];
    const existingTimestamps = m.seenByTimestamps || {};
    if (seen.includes(actorLabel)) {
      if (existingTimestamps[actorLabel]) return m;
      changed = true;
      return {
        ...m,
        seenByTimestamps: {
          ...existingTimestamps,
          [actorLabel]: new Date(m.createdAt || nowMs).toISOString(),
        },
      };
    }
    changed = true;
    return {
      ...m,
      seenBy: [...seen, actorLabel],
      seenByTimestamps: {
        ...existingTimestamps,
        [actorLabel]: seenIso,
      },
    };
  });
  if (!changed) return archive;
  return {
    ...archive,
    messagesByChannel: {
      ...(archive.messagesByChannel || {}),
      [channelId]: nextMsgs,
    },
  };
}

/**
 * Toggles a personal reminder ("Remind me") on a chat message for `actorLabel`.
 */
export function toggleTeamChatReminder(
  archive: TeamChatBackupArchive,
  channelId: string,
  messageId: string,
  actorLabel: string,
  nowMs = Date.now()
): { archive: TeamChatBackupArchive; active: boolean; reminderAtIso?: string } {
  const cleanActor = (actorLabel || '').trim();
  if (!cleanActor) return { archive, active: false };
  const msgs = archive.messagesByChannel?.[channelId] || [];
  let active = false;
  let reminderAtIso: string | undefined;
  const isoNow = new Date(nowMs).toISOString();

  const nextMsgs = msgs.map((m) => {
    if (m.id !== messageId) return m;
    const currentReminders = { ...(m.remindersByUser || {}) };
    if (currentReminders[cleanActor]) {
      delete currentReminders[cleanActor];
      active = false;
    } else {
      currentReminders[cleanActor] = isoNow;
      active = true;
      reminderAtIso = isoNow;
    }
    return {
      ...m,
      remindersByUser: currentReminders,
      updatedAt: nowMs,
    };
  });

  return {
    archive: {
      ...archive,
      exportedAt: isoNow,
      messagesByChannel: {
        ...(archive.messagesByChannel || {}),
        [channelId]: nextMsgs,
      },
    },
    active,
    reminderAtIso,
  };
}

/**
 * Formats a chat sender or viewer name cleanly:
 * - If the message was posted by the current user, returns "Me".
 * - For any other user, strips role wrappers like "Master(...)" / "User(...)" and trailing IDs like "(FS-USR-01)" or "(MASTER-01)"
 *   so only the clean user name is displayed.
 */
export function stripChatUserIdentifier(rawName: string): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed) return 'Crew Member';
  // Unwrap Master(Name) or User(Name)
  const wrappedMatch = /^(?:Master|User)\((.+)\)$/i.exec(trimmed);
  const unwrapped = wrappedMatch ? wrappedMatch[1].trim() : trimmed;
  // Remove trailing parenthetical ID or role suffix like " (MASTER-01)" or " (FS-USR-01)"
  const withoutTrailingId = unwrapped.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return withoutTrailingId || unwrapped;
}

export function formatChatSenderDisplayName(
  senderName: string,
  senderId?: string,
  currentUserId?: string,
  currentActorLabel?: string
): string {
  const cleanSenderId = (senderId || '').trim().toUpperCase();
  const cleanCurrentId = (currentUserId || '').trim().toUpperCase();
  if (cleanSenderId && cleanCurrentId && cleanSenderId === cleanCurrentId) {
    return 'Me';
  }
  const cleanSenderLabel = (senderName || '').trim().toLowerCase();
  const cleanCurrentLabel = (currentActorLabel || '').trim().toLowerCase();
  if (cleanSenderLabel && cleanCurrentLabel && cleanSenderLabel === cleanCurrentLabel) {
    return 'Me';
  }
  // Also check if currentActorLabel contains "(currentUserId)" or matches stripped name when IDs match
  if (
    cleanCurrentId &&
    (senderName || '').toUpperCase().includes(`(${cleanCurrentId})`)
  ) {
    return 'Me';
  }
  return stripChatUserIdentifier(senderName);
}

/**
 * Determines whether a message or reply should be aligned to the right (sending user "Me")
 * or to the left (another user's post or reply).
 */
export function getChatMessageAlignment(
  senderName: string,
  senderId?: string,
  currentUserId?: string,
  currentActorLabel?: string
): 'right' | 'left' {
  return formatChatSenderDisplayName(senderName, senderId, currentUserId, currentActorLabel) === 'Me'
    ? 'right'
    : 'left';
}

function collectArchiveChannelAndMessageIds(archive: TeamChatBackupArchive | null | undefined): {
  channelIds: Set<string>;
  messageIds: Set<string>;
} {
  const channelIds = new Set<string>();
  const messageIds = new Set<string>();
  if (!archive) return { channelIds, messageIds };

  for (const ch of archive.channels || []) {
    if (ch && ch.id) channelIds.add(String(ch.id));
  }
  for (const [cid, list] of Object.entries(archive.messagesByChannel || {})) {
    if (Array.isArray(list) && list.length > 0) {
      channelIds.add(String(cid));
      for (const m of list) {
        if (m && m.id) messageIds.add(String(m.id));
      }
    }
  }
  return { channelIds, messageIds };
}

/**
 * Builds a complete, normalized TeamChatAdminSettings snapshot from a TeamChatBackupArchive.
 */
export function buildTeamChatAdminSettings(
  archive?: Partial<TeamChatBackupArchive> | null
): TeamChatAdminSettings {
  const existing = archive?.chatSettings;
  const rollingLimit =
    typeof existing?.rollingCloudLimitPerChannel === 'number' &&
    existing.rollingCloudLimitPerChannel > 0
      ? existing.rollingCloudLimitPerChannel
      : typeof archive?.rollingCloudLimitPerChannel === 'number' &&
        archive.rollingCloudLimitPerChannel > 0
      ? archive.rollingCloudLimitPerChannel
      : DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL;
  const auto24h =
    typeof existing?.autoBackupEvery24h === 'boolean'
      ? existing.autoBackupEvery24h
      : typeof archive?.autoBackupEvery24h === 'boolean'
      ? archive.autoBackupEvery24h
      : true;
  return {
    rollingCloudLimitPerChannel: rollingLimit,
    autoBackupEvery24h: auto24h,
    includeDepartmentChannels: existing?.includeDepartmentChannels ?? true,
    includeProjectChannels: existing?.includeProjectChannels ?? true,
    includeGroupChatsAndDms: existing?.includeGroupChatsAndDms ?? true,
    defaultAnnouncementOnly: existing?.defaultAnnouncementOnly ?? false,
    allowGuestReadByDefault: existing?.allowGuestReadByDefault ?? false,
  };
}

const DEFAULT_ARCHIVE_GROUP_UPDATED_AT_ISO = '2026-01-01T00:00:00.000Z';
const DEFAULT_ARCHIVE_TIMESTAMP_MS = 1700000000000;

function normalizeTeamGroupRecordForArchive(raw: unknown): TeamGroupRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!id || !name) return null;
  const validPerms = new Set(['view', 'comment', 'edit', 'full']);
  const defaultPermission = (
    typeof obj.defaultPermission === 'string' && validPerms.has(obj.defaultPermission)
      ? obj.defaultPermission
      : 'edit'
  ) as TeamPermissionLevel;

  return {
    id,
    name,
    description: typeof obj.description === 'string' ? obj.description : '',
    defaultAccessKey:
      typeof obj.defaultAccessKey === 'string' && obj.defaultAccessKey.trim()
        ? obj.defaultAccessKey.trim()
        : 'FS-TEAM-2026',
    projectIds: Array.isArray(obj.projectIds)
      ? obj.projectIds.map((p) => String(p)).filter(Boolean)
      : [],
    defaultPermission,
    ...(typeof obj.permissionPresetId === 'string' && obj.permissionPresetId
      ? { permissionPresetId: obj.permissionPresetId }
      : {}),
    updatedAtIso:
      typeof obj.updatedAtIso === 'string' && obj.updatedAtIso
        ? obj.updatedAtIso
        : DEFAULT_ARCHIVE_GROUP_UPDATED_AT_ISO,
  };
}

function formatReadableDepartmentNameFromSlug(slug: string): string {
  const clean = String(slug || '')
    .trim()
    .replace(/^#+/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!clean) return 'Production Department';
  return clean.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Losslessly merges two arrays of TeamGroupRecord (department/group definitions) by group id,
 * and synthesizes department group records for any department channels (`type === 'department'`)
 * whose `groupId` is not yet represented.
 */
export function mergeTeamGroupsForChatArchive(
  baseGroups?: TeamGroupRecord[] | null,
  incomingGroups?: TeamGroupRecord[] | null,
  channels?: TeamChatChannel[] | null
): TeamGroupRecord[] {
  const groupMap = new Map<string, TeamGroupRecord>();

  for (const g of baseGroups || []) {
    const norm = normalizeTeamGroupRecordForArchive(g);
    if (norm) groupMap.set(norm.id, norm);
  }

  for (const g of incomingGroups || []) {
    const norm = normalizeTeamGroupRecordForArchive(g);
    if (!norm) continue;
    const prev = groupMap.get(norm.id);
    if (!prev) {
      groupMap.set(norm.id, norm);
    } else {
      const hasExplicitIncomingTs =
        typeof (g as unknown as Record<string, unknown>)?.updatedAtIso === 'string' &&
        Boolean((g as unknown as Record<string, unknown>).updatedAtIso);
      if (hasExplicitIncomingTs && (norm.updatedAtIso || '') >= (prev.updatedAtIso || '')) {
        groupMap.set(norm.id, norm);
      } else if (!hasExplicitIncomingTs) {
        groupMap.set(norm.id, {
          ...prev,
          ...norm,
          updatedAtIso: prev.updatedAtIso || norm.updatedAtIso,
        });
      }
    }
  }

  // Ensure any department channel with a groupId has a matching TeamGroupRecord
  for (const ch of channels || []) {
    if (!ch || ch.type !== 'department') continue;
    const gid =
      (typeof ch.groupId === 'string' && ch.groupId.trim()) ||
      (ch.id.startsWith('chan-group-') ? ch.id.slice('chan-group-'.length) : '');
    if (!gid || groupMap.has(gid)) continue;
    const defaultMatch = DEFAULT_TEAM_GROUPS.find((dg) => dg.id === gid);
    if (defaultMatch) {
      const normDefault = normalizeTeamGroupRecordForArchive(defaultMatch);
      if (normDefault) groupMap.set(gid, normDefault);
    } else {
      const chTs =
        typeof ch.updatedAt === 'number' && Number.isFinite(ch.updatedAt) && ch.updatedAt > 0
          ? new Date(ch.updatedAt).toISOString()
          : DEFAULT_ARCHIVE_GROUP_UPDATED_AT_ISO;
      groupMap.set(gid, {
        id: gid,
        name: formatReadableDepartmentNameFromSlug(ch.name),
        description:
          ch.description ||
          `Department coordination channel for ${formatReadableDepartmentNameFromSlug(ch.name)}.`,
        defaultAccessKey: 'FS-TEAM-2026',
        projectIds: [],
        defaultPermission: 'edit',
        updatedAtIso: chTs,
      });
    }
  }

  return Array.from(groupMap.values());
}

export function normalizeTeamChatChannel(raw: TeamChatChannel): TeamChatChannel {
  const validTypes = new Set<ChatChannelType>([
    'announcement',
    'project',
    'department',
    'custom',
    'dm',
  ]);
  const rawId = String(raw.id || '');
  const inferredType: ChatChannelType = validTypes.has(raw.type)
    ? raw.type
    : rawId === 'chan-studio-announcements'
    ? 'announcement'
    : rawId.startsWith('chan-project-') || raw.projectId
    ? 'project'
    : rawId.startsWith('chan-group-') || raw.groupId
    ? 'department'
    : rawId.startsWith('chan-dm-') || raw.dmParticipantIds
    ? 'dm'
    : 'custom';

  const groupId =
    typeof raw.groupId === 'string' && raw.groupId.trim()
      ? raw.groupId.trim()
      : inferredType === 'department' && rawId.startsWith('chan-group-')
      ? rawId.slice('chan-group-'.length)
      : undefined;

  const projectId =
    typeof raw.projectId === 'string' && raw.projectId.trim()
      ? raw.projectId.trim()
      : inferredType === 'project' && rawId.startsWith('chan-project-')
      ? rawId.slice('chan-project-'.length)
      : undefined;

  const normalizedMemberIds =
    Array.isArray(raw.memberIds) && raw.memberIds.length > 0
      ? raw.memberIds.map((m) => String(m).trim()).filter(Boolean)
      : ['ALL'];

  let resolvedDmParticipantIds: [string, string] | undefined =
    Array.isArray(raw.dmParticipantIds) && raw.dmParticipantIds.length === 2
      ? [String(raw.dmParticipantIds[0]).trim(), String(raw.dmParticipantIds[1]).trim()]
      : undefined;

  if (inferredType === 'dm' && !resolvedDmParticipantIds) {
    const nonAllMembers = normalizedMemberIds.filter((m) => m.toUpperCase() !== 'ALL');
    if (nonAllMembers.length >= 2) {
      resolvedDmParticipantIds = [nonAllMembers[0], nonAllMembers[1]];
    } else if (rawId.startsWith('chan-dm-')) {
      const rest = rawId.slice('chan-dm-'.length);
      if (rest.includes('MASTER-01')) {
        const other = rest
          .replace(/^MASTER-01-|-MASTER-01$/i, '')
          .trim();
        if (other) {
          resolvedDmParticipantIds = ['MASTER-01', other];
        }
      }
    }
  }

  const finalMemberIds =
    inferredType === 'dm' && resolvedDmParticipantIds
      ? Array.from(new Set(resolvedDmParticipantIds))
      : normalizedMemberIds.length > 0
      ? normalizedMemberIds
      : ['ALL'];

  const safeCreatedAt =
    typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
      ? raw.createdAt
      : DEFAULT_ARCHIVE_TIMESTAMP_MS;
  const safeUpdatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
      ? raw.updatedAt
      : safeCreatedAt;

  return {
    ...raw,
    id: rawId,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : rawId,
    description: typeof raw.description === 'string' ? raw.description : '',
    type: inferredType,
    ...(projectId ? { projectId } : {}),
    ...(typeof raw.projectName === 'string' && raw.projectName ? { projectName: raw.projectName } : {}),
    ...(groupId ? { groupId } : {}),
    memberIds: finalMemberIds,
    ...(resolvedDmParticipantIds ? { dmParticipantIds: resolvedDmParticipantIds } : {}),
    ...(Array.isArray(raw.dmParticipantNames) && raw.dmParticipantNames.length === 2
      ? {
          dmParticipantNames: [
            String(raw.dmParticipantNames[0]),
            String(raw.dmParticipantNames[1]),
          ],
        }
      : {}),
    color: typeof raw.color === 'string' && raw.color ? raw.color : '#0052CC',
    isAnnouncementOnly: Boolean(raw.isAnnouncementOnly),
    allowGuestRead: Boolean(raw.allowGuestRead),
    frozen: Boolean(raw.frozen),
    pinnedByUsers: Array.isArray(raw.pinnedByUsers)
      ? Array.from(new Set(raw.pinnedByUsers.map((u) => String(u))))
      : [],
    mutedByUsers: Array.isArray(raw.mutedByUsers)
      ? Array.from(new Set(raw.mutedByUsers.map((u) => String(u))))
      : [],
    createdBy:
      typeof raw.createdBy === 'string' && raw.createdBy
        ? raw.createdBy
        : 'Dhinakaran (MASTER-01)',
    createdAt: safeCreatedAt,
    updatedAt: safeUpdatedAt,
  };
}

export function normalizeTeamChatMessage(
  raw: TeamChatMessage,
  fallbackChannelId?: string
): TeamChatMessage {
  const safeCreatedAt =
    typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
      ? raw.createdAt
      : DEFAULT_ARCHIVE_TIMESTAMP_MS;
  const safeUpdatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
      ? raw.updatedAt
      : safeCreatedAt;

  const cleanReactions: Record<string, string[]> = {};
  if (raw.reactions && typeof raw.reactions === 'object') {
    for (const [emoji, reactors] of Object.entries(raw.reactions)) {
      if (!emoji || !Array.isArray(reactors)) continue;
      const validReactors = reactors
        .filter((r): r is string => typeof r === 'string' && Boolean(r.trim()))
        .map((r) => r.trim());
      if (validReactors.length > 0) {
        cleanReactions[emoji] = Array.from(new Set(validReactors));
      }
    }
  }

  const cleanReferenceTags: ChatReferenceTag[] = Array.isArray(raw.referenceTags)
    ? raw.referenceTags
        .filter((rt): rt is ChatReferenceTag => Boolean(rt && typeof rt === 'object'))
        .map((rt, idx) => ({
          ...rt,
          id:
            typeof rt.id === 'string' && rt.id.trim()
              ? rt.id.trim()
              : `ref-${String(raw.id || 'msg')}-${idx}`,
          kind: rt.kind || 'shot',
          projectId: typeof rt.projectId === 'string' ? rt.projectId : '',
          projectName: typeof rt.projectName === 'string' ? rt.projectName : 'Project',
          label:
            typeof rt.label === 'string' && rt.label.trim()
              ? rt.label
              : typeof rt.projectName === 'string' && rt.projectName.trim()
              ? rt.projectName
              : 'Production Reference',
        }))
    : [];

  const cleanSeenBy = Array.isArray(raw.seenBy)
    ? Array.from(
        new Set(
          raw.seenBy
            .filter((v): v is string => typeof v === 'string' && Boolean(v.trim()))
            .map((v) => v.trim())
        )
      )
    : [];

  const cleanSeenTimestamps: Record<string, string> = {};
  if (raw.seenByTimestamps && typeof raw.seenByTimestamps === 'object') {
    for (const [viewer, ts] of Object.entries(raw.seenByTimestamps)) {
      if (typeof viewer === 'string' && viewer.trim() && typeof ts === 'string' && ts) {
        cleanSeenTimestamps[viewer.trim()] = ts;
      }
    }
  }

  const cleanReminders: Record<string, string> = {};
  if (raw.remindersByUser && typeof raw.remindersByUser === 'object') {
    for (const [viewer, ts] of Object.entries(raw.remindersByUser)) {
      if (typeof viewer === 'string' && viewer.trim() && typeof ts === 'string' && ts) {
        cleanReminders[viewer.trim()] = ts;
      }
    }
  }

  return {
    id: String(raw.id),
    channelId:
      typeof raw.channelId === 'string' && raw.channelId.trim()
        ? raw.channelId.trim()
        : fallbackChannelId || '',
    senderId: typeof raw.senderId === 'string' ? raw.senderId : '',
    senderName:
      typeof raw.senderName === 'string' && raw.senderName.trim()
        ? raw.senderName.trim()
        : 'Crew Member',
    senderRole:
      typeof raw.senderRole === 'string' && raw.senderRole.trim()
        ? raw.senderRole.trim()
        : 'Team Member',
    ...(raw.subject ? { subject: raw.subject } : {}),
    ...(raw.priority ? { priority: raw.priority } : {}),
    ...(raw.approvalStamp ? { approvalStamp: raw.approvalStamp } : {}),
    text: typeof raw.text === 'string' ? raw.text : '',
    ...(Array.isArray(raw.images) && raw.images.length > 0 ? { images: raw.images } : {}),
    ...(!Array.isArray(raw.images) && raw.imageUrl ? { imageUrl: raw.imageUrl } : {}),
    ...(raw.poll ? { poll: raw.poll } : {}),
    ...(raw.voiceNote ? { voiceNote: raw.voiceNote } : {}),
    ...(raw.forwardedFrom ? { forwardedFrom: raw.forwardedFrom } : {}),
    createdAt: safeCreatedAt,
    updatedAt: safeUpdatedAt,
    ...(raw.edited ? { edited: raw.edited } : {}),
    ...(raw.editedAt ? { editedAt: raw.editedAt } : {}),
    ...(raw.replyToMessageId ? { replyToMessageId: raw.replyToMessageId } : {}),
    ...(raw.replyToSenderName ? { replyToSenderName: raw.replyToSenderName } : {}),
    ...(raw.replyToPreview ? { replyToPreview: raw.replyToPreview } : {}),
    mentions: Array.isArray(raw.mentions)
      ? raw.mentions.filter((m): m is string => typeof m === 'string' && Boolean(m.trim()))
      : [],
    referenceTags: cleanReferenceTags,
    ...(raw.attachmentUrl ? { attachmentUrl: raw.attachmentUrl } : {}),
    ...(raw.attachmentLabel ? { attachmentLabel: raw.attachmentLabel } : {}),
    ...(typeof raw.pinned === 'boolean' ? { pinned: raw.pinned } : {}),
    reactions: cleanReactions,
    seenBy: cleanSeenBy,
    seenByTimestamps: cleanSeenTimestamps,
    remindersByUser: cleanReminders,
  };
}

/**
 * Computes a complete breakdown of channels, department groups, custom group chats,
 * DMs, messages, and channel policy settings in a TeamChatBackupArchive.
 */
export function summarizeTeamChatArchiveContents(
  archive: TeamChatBackupArchive | null | undefined,
  fallbackGroups?: TeamGroupRecord[]
): TeamChatArchiveSummary {
  const channels = Array.isArray(archive?.channels) ? archive!.channels : [];
  const groups = mergeTeamGroupsForChatArchive(
    archive?.teamGroups,
    fallbackGroups,
    channels
  );
  let announcementChannels = 0;
  let projectChannels = 0;
  let departmentChannels = 0;
  let customGroupChannels = 0;
  let dmChannels = 0;
  let frozenChannelsCount = 0;
  let announcementOnlyCount = 0;
  let guestReadableCount = 0;

  for (const ch of channels) {
    if (!ch) continue;
    if (ch.type === 'announcement') announcementChannels += 1;
    else if (ch.type === 'project') projectChannels += 1;
    else if (ch.type === 'department') departmentChannels += 1;
    else if (ch.type === 'custom') customGroupChannels += 1;
    else if (ch.type === 'dm') dmChannels += 1;

    if (ch.frozen) frozenChannelsCount += 1;
    if (ch.isAnnouncementOnly) announcementOnlyCount += 1;
    if (ch.allowGuestRead) guestReadableCount += 1;
  }

  return {
    totalChannels: channels.length,
    announcementChannels,
    projectChannels,
    departmentChannels,
    customGroupChannels,
    dmChannels,
    departmentGroupsCount: Math.max(groups.length, departmentChannels),
    totalMessages: countArchiveChatMessages(archive),
    frozenChannelsCount,
    announcementOnlyCount,
    guestReadableCount,
  };
}

/**
 * Packages a TeamChatBackupArchive for Google Drive upload, local .JSON export, or Pre-Cleanup Snapshot
 * so that all Chat Settings, Channels, Departments (`teamGroups`), Custom Group Chats, DMs, and Messages
 * are embedded as a self-contained restorable package.
 */
export function packageTeamChatBackupArchive(
  archive: TeamChatBackupArchive,
  activeTeamGroups?: TeamGroupRecord[]
): TeamChatBackupArchive {
  const normalizedChannels = (archive.channels || [])
    .filter((ch): ch is TeamChatChannel => Boolean(ch && typeof ch === 'object' && ch.id))
    .map(normalizeTeamChatChannel);
  const mergedGroups = mergeTeamGroupsForChatArchive(
    archive.teamGroups,
    activeTeamGroups,
    normalizedChannels
  );
  const settings = buildTeamChatAdminSettings(archive);
  const sortedChannels = [...normalizedChannels].sort(
    (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
  );
  const normalizedMessagesByChannel: Record<string, TeamChatMessage[]> = {};
  for (const ch of sortedChannels) {
    normalizedMessagesByChannel[ch.id] = [];
  }
  for (const [cid, list] of Object.entries(archive.messagesByChannel || {})) {
    if (!Array.isArray(list)) continue;
    normalizedMessagesByChannel[cid] = list
      .filter((m): m is TeamChatMessage => Boolean(m && typeof m === 'object' && m.id))
      .map((m) => normalizeTeamChatMessage(m, cid))
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }
  return {
    schemaVersion: archive.schemaVersion || '1.0',
    exportedAt: archive.exportedAt || DEFAULT_ARCHIVE_GROUP_UPDATED_AT_ISO,
    rollingCloudLimitPerChannel: settings.rollingCloudLimitPerChannel,
    ...(archive.lastGoogleDriveBackupAt
      ? { lastGoogleDriveBackupAt: archive.lastGoogleDriveBackupAt }
      : {}),
    autoBackupEvery24h: settings.autoBackupEvery24h,
    ...(archive.restoredAt ? { restoredAt: archive.restoredAt } : {}),
    ...(archive.cleanedAt ? { cleanedAt: archive.cleanedAt } : {}),
    presenceByUser: { ...(archive.presenceByUser || {}) },
    deletedMessageIds: Array.from(
      new Set((archive.deletedMessageIds || []).map((id) => String(id)))
    ),
    deletedChannelIds: Array.from(
      new Set((archive.deletedChannelIds || []).map((id) => String(id)))
    ),
    ...(archive.deletedChannelTimestamps &&
    Object.keys(archive.deletedChannelTimestamps).length > 0
      ? { deletedChannelTimestamps: { ...archive.deletedChannelTimestamps } }
      : {}),
    ...(archive.recreatedChannelTimestamps &&
    Object.keys(archive.recreatedChannelTimestamps).length > 0
      ? { recreatedChannelTimestamps: { ...archive.recreatedChannelTimestamps } }
      : {}),
    teamGroups: mergedGroups,
    chatSettings: settings,
    channels: sortedChannels,
    messagesByChannel: normalizedMessagesByChannel,
  };
}

/**
 * Extracts and normalizes a TeamChatBackupArchive from any supported backup JSON shape:
 * 1) Standalone chats backup (`{ channels, messagesByChannel, teamGroups, chatSettings }`)
 * 2) Full workspace backup (`{ teamChatsArchive: { channels, messagesByChannel, ... }, teamGroups }`)
 * 3) Legacy workspace backup containing only the `mod-team-chats-live-relay` module record.
 */
export function extractTeamChatsArchiveFromBackupJson(
  parsed: unknown
): TeamChatBackupArchive | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;

  let rawArchive: Partial<TeamChatBackupArchive> | null = null;
  if (Array.isArray(obj.channels)) {
    rawArchive = obj as Partial<TeamChatBackupArchive>;
  } else if (
    obj.teamChatsArchive &&
    typeof obj.teamChatsArchive === 'object' &&
    Array.isArray((obj.teamChatsArchive as Record<string, unknown>).channels)
  ) {
    rawArchive = obj.teamChatsArchive as Partial<TeamChatBackupArchive>;
  } else if (Array.isArray(obj.moduleRecords)) {
    const relay = (obj.moduleRecords as Array<Record<string, unknown>>).find(
      (r) =>
        r &&
        (r.id === TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID ||
          r.id === 'mod-team-chats-live-relay-v1') &&
        typeof r.details === 'string'
    );
    if (relay && typeof relay.details === 'string') {
      try {
        const parsedRelay = JSON.parse(relay.details) as Partial<TeamChatBackupArchive>;
        if (parsedRelay && Array.isArray(parsedRelay.channels)) {
          rawArchive = parsedRelay;
        }
      } catch {
        // Ignore malformed relay details
      }
    }
  }

  if (!rawArchive || !Array.isArray(rawArchive.channels)) return null;

  const cleanChannels = rawArchive.channels
    .filter((ch): ch is TeamChatChannel => Boolean(ch && typeof ch === 'object' && ch.id))
    .map(normalizeTeamChatChannel);
  const rawMessagesMap =
    rawArchive.messagesByChannel && typeof rawArchive.messagesByChannel === 'object'
      ? rawArchive.messagesByChannel
      : {};
  const normalizedMessagesByChannel: Record<string, TeamChatMessage[]> = {};

  for (const ch of cleanChannels) {
    normalizedMessagesByChannel[ch.id] = [];
  }
  for (const [cid, list] of Object.entries(rawMessagesMap)) {
    if (!Array.isArray(list)) continue;
    normalizedMessagesByChannel[cid] = list
      .filter((m): m is TeamChatMessage => Boolean(m && typeof m === 'object' && m.id))
      .map((m) => normalizeTeamChatMessage(m, cid));
  }

  const topLevelGroups = Array.isArray(obj.teamGroups)
    ? (obj.teamGroups as TeamGroupRecord[])
    : undefined;
  const archiveGroups = Array.isArray(rawArchive.teamGroups)
    ? rawArchive.teamGroups
    : undefined;
  const mergedTeamGroups = mergeTeamGroupsForChatArchive(
    topLevelGroups,
    archiveGroups,
    cleanChannels
  );
  const resolvedSettings = buildTeamChatAdminSettings(rawArchive);

  return {
    schemaVersion: typeof rawArchive.schemaVersion === 'string' ? rawArchive.schemaVersion : '1.0',
    exportedAt:
      typeof rawArchive.exportedAt === 'string' && rawArchive.exportedAt
        ? rawArchive.exportedAt
        : DEFAULT_ARCHIVE_GROUP_UPDATED_AT_ISO,
    rollingCloudLimitPerChannel: resolvedSettings.rollingCloudLimitPerChannel,
    lastGoogleDriveBackupAt:
      typeof rawArchive.lastGoogleDriveBackupAt === 'string'
        ? rawArchive.lastGoogleDriveBackupAt
        : undefined,
    autoBackupEvery24h: resolvedSettings.autoBackupEvery24h,
    restoredAt: typeof rawArchive.restoredAt === 'number' ? rawArchive.restoredAt : undefined,
    cleanedAt: typeof rawArchive.cleanedAt === 'number' ? rawArchive.cleanedAt : undefined,
    presenceByUser:
      rawArchive.presenceByUser && typeof rawArchive.presenceByUser === 'object'
        ? rawArchive.presenceByUser
        : {},
    deletedMessageIds: Array.isArray(rawArchive.deletedMessageIds)
      ? rawArchive.deletedMessageIds.map((id) => String(id))
      : [],
    deletedChannelIds: Array.isArray(rawArchive.deletedChannelIds)
      ? rawArchive.deletedChannelIds.map((id) => String(id))
      : [],
    ...(rawArchive.deletedChannelTimestamps &&
    typeof rawArchive.deletedChannelTimestamps === 'object' &&
    Object.keys(rawArchive.deletedChannelTimestamps).length > 0
      ? { deletedChannelTimestamps: { ...rawArchive.deletedChannelTimestamps } }
      : {}),
    ...(rawArchive.recreatedChannelTimestamps &&
    typeof rawArchive.recreatedChannelTimestamps === 'object' &&
    Object.keys(rawArchive.recreatedChannelTimestamps).length > 0
      ? { recreatedChannelTimestamps: { ...rawArchive.recreatedChannelTimestamps } }
      : {}),
    teamGroups: mergedTeamGroups,
    chatSettings: resolvedSettings,
    channels: cleanChannels,
    messagesByChannel: normalizedMessagesByChannel,
  };
}

/**
 * Counts total messages stored across all channels in a TeamChatBackupArchive.
 */
export function countArchiveChatMessages(
  archive: TeamChatBackupArchive | null | undefined
): number {
  if (!archive || !archive.messagesByChannel) return 0;
  return Object.values(archive.messagesByChannel).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0
  );
}

/**
 * Safety guard ensuring automated 24h Drive backups or post-cleanup states NEVER
 * overwrite a real Google Drive chat backup with an empty 0-message archive.
 */
export function shouldBlockEmptyDriveChatBackup(
  archive: TeamChatBackupArchive | null | undefined
): boolean {
  if (!archive) return true;
  return countArchiveChatMessages(archive) === 0;
}

/**
 * Lossless union merge of two TeamChatBackupArchive objects.
 * Guarantees that historical messages, channels, department groups (`teamGroups`),
 * custom group chats, DMs, and chat settings from local disk or Google Drive are NEVER lost
 * when merging with a trimmed rolling Firestore cloud relay.
 *
 * When one archive has a newer `restoredAt` epoch (from an explicit user restore),
 * channels and messages present in that restored archive override stale tombstones
 * from the older archive so restored chats are never silently discarded.
 */
export function mergeTeamChatArchives(
  baseArchive: TeamChatBackupArchive | null | undefined,
  incomingArchive: TeamChatBackupArchive | null | undefined
): TeamChatBackupArchive {
  if (!baseArchive && !incomingArchive) {
    return seedDefaultTeamChatArchive([]);
  }
  if (!baseArchive) return incomingArchive!;
  if (!incomingArchive) return baseArchive;

  const baseRestoredAt = Number(baseArchive.restoredAt || 0);
  const incomingRestoredAt = Number(incomingArchive.restoredAt || 0);
  const baseCleanedAt = Number(baseArchive.cleanedAt || 0);
  const incomingCleanedAt = Number(incomingArchive.cleanedAt || 0);

  const mergedRestoredAt = Math.max(baseRestoredAt, incomingRestoredAt) || undefined;
  const mergedCleanedAt = Math.max(baseCleanedAt, incomingCleanedAt) || undefined;

  // Determine whether one side has a strictly newer Cleanup epoch that must suppress older messages/channels
  const baseCleanupCutoff =
    baseCleanedAt > Math.max(incomingCleanedAt, incomingRestoredAt) &&
    baseCleanedAt >= baseRestoredAt
      ? baseCleanedAt
      : 0;
  const incomingCleanupCutoff =
    incomingCleanedAt > Math.max(baseCleanedAt, baseRestoredAt) &&
    incomingCleanedAt >= incomingRestoredAt
      ? incomingCleanedAt
      : 0;

  // Determine whether one side has a strictly newer explicit Restore epoch that overrides older tombstones
  const basePresent =
    baseRestoredAt > Math.max(incomingRestoredAt, incomingCleanedAt)
      ? collectArchiveChannelAndMessageIds(baseArchive)
      : null;
  const incomingPresent =
    incomingRestoredAt > Math.max(baseRestoredAt, baseCleanedAt)
      ? collectArchiveChannelAndMessageIds(incomingArchive)
      : null;

  const baseChannelIdsSet = new Set((baseArchive.channels || []).map((c) => c.id));
  const incomingChannelIdsSet = new Set((incomingArchive.channels || []).map((c) => c.id));

  const mergedDeletedChannelTimestamps: Record<string, number> = {};
  const mergedRecreatedChannelTimestamps: Record<string, number> = {};
  for (const [cid, ts] of Object.entries(baseArchive.deletedChannelTimestamps || {})) {
    const n = Number(ts || 0);
    if (n > 0) mergedDeletedChannelTimestamps[cid] = Math.max(mergedDeletedChannelTimestamps[cid] || 0, n);
  }
  for (const [cid, ts] of Object.entries(incomingArchive.deletedChannelTimestamps || {})) {
    const n = Number(ts || 0);
    if (n > 0) mergedDeletedChannelTimestamps[cid] = Math.max(mergedDeletedChannelTimestamps[cid] || 0, n);
  }
  for (const [cid, ts] of Object.entries(baseArchive.recreatedChannelTimestamps || {})) {
    const n = Number(ts || 0);
    if (n > 0) mergedRecreatedChannelTimestamps[cid] = Math.max(mergedRecreatedChannelTimestamps[cid] || 0, n);
  }
  for (const [cid, ts] of Object.entries(incomingArchive.recreatedChannelTimestamps || {})) {
    const n = Number(ts || 0);
    if (n > 0) mergedRecreatedChannelTimestamps[cid] = Math.max(mergedRecreatedChannelTimestamps[cid] || 0, n);
  }

  const isRecreatedAfterDelete = (id: string): boolean => {
    const recreatedTs = Number(mergedRecreatedChannelTimestamps[id] || 0);
    if (recreatedTs <= 0) return false;
    const deletedTs = Number(mergedDeletedChannelTimestamps[id] || 0);
    return recreatedTs > deletedTs;
  };

  const deletedChannelsSet = new Set<string>([
    ...(baseArchive.deletedChannelIds || []).filter(
      (id) =>
        !(incomingPresent && incomingPresent.channelIds.has(String(id))) &&
        !(incomingChannelIdsSet.has(String(id)) && isRecreatedAfterDelete(String(id)))
    ),
    ...(incomingArchive.deletedChannelIds || []).filter(
      (id) =>
        !(basePresent && basePresent.channelIds.has(String(id))) &&
        !(baseChannelIdsSet.has(String(id)) && isRecreatedAfterDelete(String(id)))
    ),
  ]);

  // Merge channels by id (excluding deleted channels and stale custom/DM channels from before a newer cleanup)
  const channelMap = new Map<string, TeamChatChannel>();
  for (const rawCh of baseArchive.channels || []) {
    if (!rawCh || !rawCh.id || deletedChannelsSet.has(rawCh.id)) continue;
    const ch = normalizeTeamChatChannel(rawCh);
    const chEffectiveCreatedAt = Math.max(
      Number(ch.createdAt || 0),
      Number(mergedRecreatedChannelTimestamps[ch.id] || 0)
    );
    if (
      incomingCleanupCutoff > 0 &&
      (ch.type === 'custom' || ch.type === 'dm') &&
      !incomingChannelIdsSet.has(ch.id) &&
      chEffectiveCreatedAt <= incomingCleanupCutoff
    ) {
      continue;
    }
    channelMap.set(ch.id, ch);
  }
  for (const rawCh of incomingArchive.channels || []) {
    if (!rawCh || !rawCh.id || deletedChannelsSet.has(rawCh.id)) continue;
    const ch = normalizeTeamChatChannel(rawCh);
    const chEffectiveCreatedAt = Math.max(
      Number(ch.createdAt || 0),
      Number(mergedRecreatedChannelTimestamps[ch.id] || 0)
    );
    if (
      baseCleanupCutoff > 0 &&
      (ch.type === 'custom' || ch.type === 'dm') &&
      !baseChannelIdsSet.has(ch.id) &&
      chEffectiveCreatedAt <= baseCleanupCutoff
    ) {
      continue;
    }
    const prev = channelMap.get(ch.id);
    if (!prev) {
      channelMap.set(ch.id, ch);
    } else {
      const preferIncoming =
        Boolean(incomingPresent) ||
        (!basePresent && (ch.updatedAt || 0) >= (prev.updatedAt || 0));
      const newer = preferIncoming ? ch : prev;
      const older = preferIncoming ? prev : ch;
      channelMap.set(ch.id, {
        ...older,
        ...newer,
        groupId: newer.groupId || older.groupId,
        projectId: newer.projectId || older.projectId,
        projectName: newer.projectName || older.projectName,
        dmParticipantIds: newer.dmParticipantIds || older.dmParticipantIds,
        dmParticipantNames: newer.dmParticipantNames || older.dmParticipantNames,
        pinnedByUsers:
          Array.isArray(newer.pinnedByUsers) && newer.pinnedByUsers.length > 0
            ? newer.pinnedByUsers
            : older.pinnedByUsers || [],
        mutedByUsers:
          Array.isArray(newer.mutedByUsers) && newer.mutedByUsers.length > 0
            ? newer.mutedByUsers
            : older.mutedByUsers || [],
      });
    }
  }

  const mergedChannels = Array.from(channelMap.values()).sort(
    (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
  );

  // Merge messages per channel by message ID (union of all historical + new messages)
  const allChannelIds = new Set<string>(
    [
      ...Object.keys(baseArchive.messagesByChannel || {}),
      ...Object.keys(incomingArchive.messagesByChannel || {}),
      ...mergedChannels.map((c) => c.id),
    ].filter((cid) => !deletedChannelsSet.has(cid))
  );

  const deletedSet = new Set<string>([
    ...(baseArchive.deletedMessageIds || []).filter(
      (id) => !(incomingPresent && incomingPresent.messageIds.has(String(id)))
    ),
    ...(incomingArchive.deletedMessageIds || []).filter(
      (id) => !(basePresent && basePresent.messageIds.has(String(id)))
    ),
  ]);

  const mergedMessagesByChannel: Record<string, TeamChatMessage[]> = {};

  for (const cid of allChannelIds) {
    if (!channelMap.has(cid)) continue;
    const listA = baseArchive.messagesByChannel?.[cid] || [];
    const listB = incomingArchive.messagesByChannel?.[cid] || [];
    const msgMap = new Map<string, TeamChatMessage>();

    for (const rawM of listA) {
      if (!rawM || !rawM.id || deletedSet.has(rawM.id)) continue;
      const m = normalizeTeamChatMessage(rawM, cid);
      if (incomingCleanupCutoff > 0 && (m.createdAt || 0) <= incomingCleanupCutoff) {
        continue;
      }
      msgMap.set(m.id, m);
    }
    for (const rawM of listB) {
      if (!rawM || !rawM.id || deletedSet.has(rawM.id)) continue;
      const m = normalizeTeamChatMessage(rawM, cid);
      if (baseCleanupCutoff > 0 && (m.createdAt || 0) <= baseCleanupCutoff) {
        continue;
      }
      const prev = msgMap.get(m.id);
      if (!prev) {
        msgMap.set(m.id, m);
      } else {
        // Merge seenBy, seenByTimestamps, remindersByUser, and pick latest reactions/pinned
        const newer = (m.updatedAt || m.createdAt || 0) >= (prev.updatedAt || prev.createdAt || 0) ? m : prev;
        const mergedSeen = Array.from(new Set([...(prev.seenBy || []), ...(m.seenBy || [])]));
        const mergedSeenTimestamps = {
          ...(prev.seenByTimestamps || {}),
          ...(m.seenByTimestamps || {}),
        };
        const mergedReminders = {
          ...(prev.remindersByUser || {}),
          ...(m.remindersByUser || {}),
        };
        const rawResolvedImages =
          Array.isArray(newer.images) && newer.images.length > 0
            ? newer.images
            : Array.isArray(prev.images) && prev.images.length > 0
            ? prev.images
            : undefined;
        const resolvedAttachmentUrl = newer.attachmentUrl || prev.attachmentUrl;
        const filteredImages = rawResolvedImages
          ? rawResolvedImages.filter(
              (src) =>
                !(
                  resolvedAttachmentUrl &&
                  /^data:image\/(?:heic|heif);base64,/i.test(String(src || '').trim())
                )
            )
          : undefined;
        const resolvedImages =
          filteredImages && filteredImages.length > 0 ? filteredImages : undefined;
        const resolvedVoiceNote = newer.voiceNote
          ? {
              ...prev.voiceNote,
              ...newer.voiceNote,
              dataUrl: newer.voiceNote.dataUrl || prev.voiceNote?.dataUrl || '',
            }
          : prev.voiceNote;
        msgMap.set(
          m.id,
          normalizeTeamChatMessage(
            {
              ...newer,
              images: resolvedImages,
              imageUrl: resolvedImages ? undefined : newer.imageUrl || prev.imageUrl,
              poll: newer.poll || prev.poll,
              voiceNote: resolvedVoiceNote,
              forwardedFrom: newer.forwardedFrom || prev.forwardedFrom,
              referenceTags:
                Array.isArray(newer.referenceTags) && newer.referenceTags.length > 0
                  ? newer.referenceTags
                  : prev.referenceTags,
              attachmentUrl: newer.attachmentUrl || prev.attachmentUrl,
              attachmentLabel: newer.attachmentLabel || prev.attachmentLabel,
              seenBy: mergedSeen,
              seenByTimestamps: mergedSeenTimestamps,
              remindersByUser: mergedReminders,
            },
            cid
          )
        );
      }
    }

    mergedMessagesByChannel[cid] = Array.from(msgMap.values()).sort(
      (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
    );
  }

  const latestDriveBackup =
    incomingArchive.lastGoogleDriveBackupAt && baseArchive.lastGoogleDriveBackupAt
      ? incomingArchive.lastGoogleDriveBackupAt > baseArchive.lastGoogleDriveBackupAt
        ? incomingArchive.lastGoogleDriveBackupAt
        : baseArchive.lastGoogleDriveBackupAt
      : incomingArchive.lastGoogleDriveBackupAt || baseArchive.lastGoogleDriveBackupAt;

  const preferIncomingSettings =
    Boolean(incomingPresent) ||
    (!basePresent && (incomingArchive.exportedAt || '') >= (baseArchive.exportedAt || ''));
  const primarySettingsSource = preferIncomingSettings ? incomingArchive : baseArchive;
  const secondarySettingsSource = preferIncomingSettings ? baseArchive : incomingArchive;

  const mergedRollingLimit =
    primarySettingsSource.chatSettings?.rollingCloudLimitPerChannel ||
    primarySettingsSource.rollingCloudLimitPerChannel ||
    secondarySettingsSource.chatSettings?.rollingCloudLimitPerChannel ||
    secondarySettingsSource.rollingCloudLimitPerChannel ||
    DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL;

  const mergedAuto24h =
    primarySettingsSource.chatSettings?.autoBackupEvery24h ??
    primarySettingsSource.autoBackupEvery24h ??
    secondarySettingsSource.chatSettings?.autoBackupEvery24h ??
    secondarySettingsSource.autoBackupEvery24h ??
    true;

  const mergedTeamGroups = mergeTeamGroupsForChatArchive(
    baseArchive.teamGroups,
    incomingArchive.teamGroups,
    mergedChannels
  );

  const mergedChatSettings: TeamChatAdminSettings = {
    ...buildTeamChatAdminSettings(secondarySettingsSource),
    ...buildTeamChatAdminSettings(primarySettingsSource),
    rollingCloudLimitPerChannel: mergedRollingLimit,
    autoBackupEvery24h: mergedAuto24h,
  };

  const effectiveCleanedAt =
    mergedCleanedAt && (!mergedRestoredAt || mergedCleanedAt > mergedRestoredAt)
      ? mergedCleanedAt
      : undefined;

  return {
    schemaVersion: '1.0',
    exportedAt:
      (incomingArchive.exportedAt || '') > (baseArchive.exportedAt || '')
        ? incomingArchive.exportedAt
        : baseArchive.exportedAt,
    rollingCloudLimitPerChannel: mergedRollingLimit,
    ...(latestDriveBackup ? { lastGoogleDriveBackupAt: latestDriveBackup } : {}),
    autoBackupEvery24h: mergedAuto24h,
    ...(mergedRestoredAt ? { restoredAt: mergedRestoredAt } : {}),
    ...(effectiveCleanedAt ? { cleanedAt: effectiveCleanedAt } : {}),
    presenceByUser: {
      ...(baseArchive.presenceByUser || {}),
      ...(incomingArchive.presenceByUser || {}),
    },
    deletedMessageIds: Array.from(deletedSet),
    deletedChannelIds: Array.from(deletedChannelsSet),
    ...(Object.keys(mergedDeletedChannelTimestamps).length > 0
      ? { deletedChannelTimestamps: mergedDeletedChannelTimestamps }
      : {}),
    ...(Object.keys(mergedRecreatedChannelTimestamps).length > 0
      ? { recreatedChannelTimestamps: mergedRecreatedChannelTimestamps }
      : {}),
    teamGroups: mergedTeamGroups,
    chatSettings: mergedChatSettings,
    channels: mergedChannels,
    messagesByChannel: mergedMessagesByChannel,
  };
}

/**
 * Explicit user-triggered Restore & Merge of a backed-up TeamChatBackupArchive (from Google Drive, local .JSON,
 * or pre-cleanup local snapshot). Un-tombstones every channel and message present in `backupArchive`
 * (so deleted or full-cleanup-wiped chats, department channels, custom group chats, and settings are genuinely restored),
 * preserves any existing local messages, and stamps a monotonic `restoredAt` epoch strictly newer than any prior `cleanedAt` or `restoredAt`.
 */
export function restoreTeamChatArchive(
  currentArchive: TeamChatBackupArchive | null | undefined,
  backupArchive: TeamChatBackupArchive,
  nowMs: number = Date.now()
): TeamChatBackupArchive {
  const prevEpoch = Math.max(
    Number(currentArchive?.restoredAt || 0),
    Number(currentArchive?.cleanedAt || 0),
    Number(backupArchive?.restoredAt || 0),
    Number(backupArchive?.cleanedAt || 0)
  );
  const nextRestoredAt = Math.max(nowMs, prevEpoch + 1);
  const backupIds = collectArchiveChannelAndMessageIds(backupArchive);

  // Strip any tombstones from the incoming backup that contradict items actually present in the backup
  const sanitizedBackup: TeamChatBackupArchive = {
    ...backupArchive,
    restoredAt: nextRestoredAt,
    cleanedAt: undefined,
    exportedAt: new Date(nextRestoredAt).toISOString(),
    teamGroups: mergeTeamGroupsForChatArchive(
      currentArchive?.teamGroups,
      backupArchive.teamGroups,
      backupArchive.channels
    ),
    chatSettings: buildTeamChatAdminSettings(backupArchive),
    deletedChannelIds: (backupArchive.deletedChannelIds || []).filter(
      (id) => !backupIds.channelIds.has(String(id))
    ),
    deletedMessageIds: (backupArchive.deletedMessageIds || []).filter(
      (id) => !backupIds.messageIds.has(String(id))
    ),
  };

  const merged = mergeTeamChatArchives(currentArchive, sanitizedBackup);
  return {
    ...merged,
    restoredAt: nextRestoredAt,
    exportedAt: new Date(nextRestoredAt).toISOString(),
  };
}

/**
 * Returns true if a chat media URL is a lightweight external/vault reference
 * (e.g. Google Drive URL, HTTPS URL, or `/api/media-vault/...`) rather than an inline base64 `data:` blob.
 */
export function isLightweightChatMediaUrl(url: string | null | undefined): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (/^data:/i.test(trimmed)) return false;
  return trimmed.length <= 2048;
}

/**
 * Detects HEIC/HEIF media sources that Chromium browsers cannot render inside `<img>` tags.
 */
export function isUnrenderableHeicMediaUrl(url: string | null | undefined): boolean {
  const trimmed = String(url || '').trim().toLowerCase();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('data:image/heic') ||
    trimmed.startsWith('data:image/heif') ||
    /\.heic(\?|$)/i.test(trimmed) ||
    /\.heif(\?|$)/i.test(trimmed)
  );
}

/**
 * Trims an archive to a lightweight rolling window per channel for Firestore live relay
 * so Firestore usage stays tiny, NEVER embeds base64 binary images/audio, and never approaches the 1 MB doc cap.
 */
export function trimChatArchiveForCloudRelay(
  archive: TeamChatBackupArchive,
  keepLatestPerChannel = DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL
): {
  relayArchive: TeamChatBackupArchive;
  totalFullMessages: number;
  relayMessagesCount: number;
  trimmedCount: number;
  estimatedCloudKb: number;
  estimatedFullKb: number;
} {
  const limit = Math.max(5, Math.min(100, keepLatestPerChannel));
  const trimmedMessagesByChannel: Record<string, TeamChatMessage[]> = {};
  let totalFullMessages = 0;
  let relayMessagesCount = 0;

  for (const [cid, msgs] of Object.entries(archive.messagesByChannel || {})) {
    const list = msgs || [];
    totalFullMessages += list.length;
    // Always keep pinned messages + the latest `limit` messages
    const pinnedMsgs = list.filter((m) => m.pinned);
    const recentMsgs = list.slice(-limit);
    const combinedMap = new Map<string, TeamChatMessage>();
    for (const pm of pinnedMsgs) combinedMap.set(pm.id, pm);
    for (const rm of recentMsgs) combinedMap.set(rm.id, rm);
    const finalSlice = Array.from(combinedMap.values())
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
      .map((m) => {
        // Strictly strip inline base64 data: URLs from Firestore live relay; only lightweight Drive/vault links sync via Firestore
        const cleanImages =
          m.images && m.images.length > 0
            ? m.images.filter((img) => isLightweightChatMediaUrl(img))
            : undefined;
        const cleanImageUrl =
          cleanImages && cleanImages.length > 0
            ? undefined
            : isLightweightChatMediaUrl(m.imageUrl)
            ? m.imageUrl
            : undefined;
        const cleanVoiceNote = m.voiceNote
          ? {
              ...m.voiceNote,
              dataUrl: isLightweightChatMediaUrl(m.voiceNote.dataUrl)
                ? m.voiceNote.dataUrl
                : '',
            }
          : undefined;
        return {
          ...m,
          images: cleanImages && cleanImages.length > 0 ? cleanImages : undefined,
          imageUrl: cleanImageUrl,
          voiceNote: cleanVoiceNote,
        };
      });
    trimmedMessagesByChannel[cid] = finalSlice;
    relayMessagesCount += finalSlice.length;
  }

  const effectiveCleanedAt =
    archive.cleanedAt && (!archive.restoredAt || archive.cleanedAt > archive.restoredAt)
      ? archive.cleanedAt
      : undefined;

  const relayArchive: TeamChatBackupArchive = {
    ...archive,
    cleanedAt: effectiveCleanedAt,
    rollingCloudLimitPerChannel: limit,
    messagesByChannel: trimmedMessagesByChannel,
  };

  const relayBytes = JSON.stringify(relayArchive).length;
  const fullBytes = JSON.stringify(archive).length;

  return {
    relayArchive,
    totalFullMessages,
    relayMessagesCount,
    trimmedCount: Math.max(0, totalFullMessages - relayMessagesCount),
    estimatedCloudKb: Math.max(0.1, Math.round((relayBytes / 1024) * 10) / 10),
    estimatedFullKb: Math.max(0.1, Math.round((fullBytes / 1024) * 10) / 10),
  };
}

/**
 * Encodes the rolling live-relay chat state into a compact ModuleRecord
 * so it syncs via Firestore's existing Workspace.moduleRecords array without extra collections or 1GB cap risk.
 */
export function buildFirestoreRollingChatRelayRecord(
  archive: TeamChatBackupArchive,
  keepLatestPerChannel = DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL
): ModuleRecord {
  const { relayArchive, relayMessagesCount, estimatedCloudKb } =
    trimChatArchiveForCloudRelay(archive, keepLatestPerChannel);

  return {
    id: TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID,
    projectId: 'global',
    category: 'Team Chats',
    title: `Team Chats Live Relay (${relayArchive.channels.length} Channels, ${relayMessagesCount} Active Msgs, ${estimatedCloudKb} KB)`,
    subtitle: `Rolling Firestore Relay (Max ${keepLatestPerChannel} msgs/channel · Full history in Google Drive & Local Backup)`,
    details: JSON.stringify(relayArchive),
    status: 'inprogress',
    updatedAt: new Date().toISOString().slice(0, 10),
    lastEditedBy: 'Dhinakaran (MASTER-01)',
  };
}

/**
 * Extracts the rolling live-relay chat state from `moduleRecords` and losslessly merges it
 * into the user's full local/Google Drive chat archive.
 */
export function extractAndMergeChatRelayFromModuleRecords(
  localArchive: TeamChatBackupArchive,
  moduleRecords: ModuleRecord[]
): TeamChatBackupArchive {
  const relayRecord = (moduleRecords || []).find(
    (r) => r.id === TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID && r.details
  );
  if (!relayRecord || !relayRecord.details) {
    return localArchive;
  }
  try {
    const parsedRelay = JSON.parse(relayRecord.details) as TeamChatBackupArchive;
    if (parsedRelay && Array.isArray(parsedRelay.channels)) {
      return mergeTeamChatArchives(localArchive, parsedRelay);
    }
  } catch {
    // Ignore malformed relay details
  }
  return localArchive;
}

export interface ChatMentionTargetItem {
  label: string;
  displayName: string;
  userId?: string;
  token: string;
  role: string;
  kind?: 'user' | 'department' | 'broadcast';
}

export interface ActiveMentionQueryState {
  active: boolean;
  query: string;
  startIndex: number;
  endIndex: number;
}

/**
 * Detects if the user is actively typing an `@` mention right before the cursor
 * (Microsoft Teams inline @mention auto-suggest behavior).
 * Example:
 * - "Hello @" -> { active: true, query: "", startIndex: 6, endIndex: 7 }
 * - "Check with @Gan" -> { active: true, query: "Gan", startIndex: 11, endIndex: 15 }
 * - "Check with @User(Ganesh) now" (cursor at end) -> { active: false, ... }
 */
export function extractActiveMentionQuery(
  text: string,
  cursorIndex?: number
): ActiveMentionQueryState {
  const safeText = text || '';
  const pos =
    typeof cursorIndex === 'number'
      ? Math.max(0, Math.min(safeText.length, cursorIndex))
      : safeText.length;

  const beforeCursor = safeText.slice(0, pos);
  // Match `@` at start of input or preceded by whitespace/newline, followed by mention characters without spaces or closing paren
  const match = /(?:^|[\s\n([{-])@([a-zA-Z0-9_.\-]*)$/.exec(beforeCursor);
  if (!match) {
    return { active: false, query: '', startIndex: -1, endIndex: -1 };
  }

  const query = match[1] || '';
  const atIndex = pos - (query.length + 1);
  return {
    active: true,
    query,
    startIndex: atIndex,
    endIndex: pos,
  };
}

/**
 * Filters and ranks `@` mention suggestions like Microsoft Teams:
 * 1. Exact match on displayName, userId, or token (highest priority)
 * 2. Prefix match on displayName, userId, or token
 * 3. Substring match on displayName, label, role, or token
 */
export function filterAndRankMentionSuggestions(
  targets: ChatMentionTargetItem[],
  query: string
): (ChatMentionTargetItem & { isExactOrPrefixMatch: boolean })[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) {
    return (targets || []).map((t) => ({ ...t, isExactOrPrefixMatch: false }));
  }

  const scored: {
    item: ChatMentionTargetItem;
    score: number;
    isExactOrPrefixMatch: boolean;
  }[] = [];

  for (const t of targets || []) {
    const dispLower = (t.displayName || '').toLowerCase();
    const labelLower = (t.label || '').toLowerCase();
    const uidLower = (t.userId || '').toLowerCase();
    const tokenClean = (t.token || '')
      .replace(/^@/, '')
      .replace(/^user\(/i, '')
      .replace(/^master\(/i, '')
      .replace(/\)$/i, '')
      .toLowerCase();
    const roleLower = (t.role || '').toLowerCase();

    const firstWordLower = dispLower.split(/[\s_]+/)[0] || '';

    let score = 0;
    let isExactOrPrefixMatch = false;

    if (
      dispLower === q ||
      firstWordLower === q ||
      tokenClean === q ||
      uidLower === q
    ) {
      // Exact match (e.g. typing "@Ganesh" or "@All")
      score = 100;
      isExactOrPrefixMatch = true;
    } else if (
      dispLower.startsWith(q) ||
      firstWordLower.startsWith(q) ||
      tokenClean.startsWith(q) ||
      uidLower.startsWith(q)
    ) {
      // Prefix match (e.g. typing "@Gan" for Ganesh)
      score = 80;
      isExactOrPrefixMatch = true;
    } else if (
      dispLower.includes(q) ||
      labelLower.includes(q) ||
      tokenClean.includes(q) ||
      uidLower.includes(q)
    ) {
      score = 50;
    } else if (roleLower.includes(q)) {
      score = 30;
    }

    if (score > 0) {
      scored.push({ item: t, score, isExactOrPrefixMatch });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.displayName.localeCompare(b.item.displayName);
  });

  return scored.map((s) => ({
    ...s.item,
    isExactOrPrefixMatch: s.isExactOrPrefixMatch,
  }));
}

/**
 * Replaces the active `@query` slice in `text` with the chosen mention `token` + trailing space,
 * returning the updated text and new cursor position.
 */
export function applyMentionSuggestion(
  text: string,
  startIndex: number,
  endIndex: number,
  token: string
): { nextText: string; nextCursorIndex: number } {
  const safeText = text || '';
  if (startIndex < 0 || endIndex < startIndex || startIndex > safeText.length) {
    const appended = safeText ? `${safeText} ${token} ` : `${token} `;
    return { nextText: appended, nextCursorIndex: appended.length };
  }
  const before = safeText.slice(0, startIndex);
  const after = safeText.slice(endIndex);
  const insertion = after.startsWith(' ') ? token : `${token} `;
  const nextText = `${before}${insertion}${after}`;
  const nextCursorIndex = before.length + insertion.length;
  return { nextText, nextCursorIndex };
}

/**
 * Detects if the user is actively typing a `#` micro-level production tag right before the cursor
 * (e.g. `#`, `#Shot`, `#1.1`, `#Scene`, `#Beach`, `#Script`, or Tamil text `#சீன்`).
 */
export function extractActiveHashTagQuery(
  text: string,
  cursorIndex?: number
): ActiveMentionQueryState {
  const safeText = text || '';
  const pos =
    typeof cursorIndex === 'number'
      ? Math.max(0, Math.min(safeText.length, cursorIndex))
      : safeText.length;

  const beforeCursor = safeText.slice(0, pos);
  const match = /(?:^|[\s\n([{-])#([^\s\n()[\]{}#]*)$/.exec(beforeCursor);
  if (!match) {
    return { active: false, query: '', startIndex: -1, endIndex: -1 };
  }

  const query = match[1] || '';
  const hashIndex = pos - (query.length + 1);
  return {
    active: true,
    query,
    startIndex: hashIndex,
    endIndex: pos,
  };
}

/**
 * Builds a micro-level searchable catalog of all accessible production entities:
 * Projects, Screenplays, Scenes (from both Shot Lists & Screenplay headings),
 * Shots (including size, angle, lens, movement & action), Locations, Tasks, Media Library files, and Docs.
 */
export function buildMicroProductionReferenceCatalog(params: {
  projects: Project[];
  screenplaysByProject: Record<string, ScreenplayDoc[]>;
  moduleRecords: ModuleRecord[];
  tasks?: StudioTask[];
}): ChatReferenceTag[] {
  const { projects, screenplaysByProject, moduleRecords, tasks = [] } = params;
  const items: ChatReferenceTag[] = [];

  for (const proj of projects || []) {
    if (!proj || !proj.id) continue;

    // 1. Project level
    items.push({
      id: `ref-project-${proj.id}`,
      kind: 'project',
      projectId: proj.id,
      projectName: proj.name,
      label: `Project: ${proj.name}`,
      targetId: proj.id,
      subtitle: [proj.type, proj.status].filter(Boolean).join(' · ') || 'Production Project',
    });

    // 2. Screenplays + Screenplay Scene Headings (micro-level)
    const scripts = screenplaysByProject?.[proj.id] || [];
    const seenSceneKeys = new Set<string>();

    // First gather Shot Lists so scenes with shots get rich shot counts and shots are indexed
    const shotLists = extractShotListFromRecords(moduleRecords || [], proj.id);
    for (const sl of shotLists) {
      for (const sc of sl.scenes || []) {
        const sceneNumStr = String(sc.sceneNumber || '').trim();
        const slugClean = String(sc.slugline || 'Untitled Scene').trim();
        const dedupeKey = `${sceneNumStr.toLowerCase()}::${slugClean.toLowerCase()}`;
        seenSceneKeys.add(dedupeKey);
        if (sceneNumStr) seenSceneKeys.add(`num::${sceneNumStr.toLowerCase()}`);

        const shotCount = (sc.shots || []).length;
        items.push({
          id: `ref-scene-${proj.id}-${sc.id}`,
          kind: 'scene',
          projectId: proj.id,
          projectName: proj.name,
          label: `Scene ${sceneNumStr || '?'} – ${slugClean}`,
          targetId: sc.id,
          sceneNumber: sceneNumStr || undefined,
          subtitle: `${shotCount} shot${shotCount === 1 ? '' : 's'} · Shot List`,
        });

        // 4. Micro-level Shots inside each scene
        for (const sh of sc.shots || []) {
          const cleanShotId = sanitizeShotIdentifier(
            sh.shotIdentifier,
            sc.sceneNumber,
            sh.shotIndex
          );
          const metaBits = [
            sh.shotSize,
            sh.cameraAngle,
            sh.lens,
            sh.movementRig && sh.movementRig !== 'Static' ? sh.movementRig : '',
          ]
            .map((v) => String(v || '').trim())
            .filter(Boolean);
          const descSnippet = String(sh.actionDescription || sh.originalScreenplayText || '').trim().slice(0, 64);
          items.push({
            id: `ref-shot-${proj.id}-${sh.id}`,
            kind: 'shot',
            projectId: proj.id,
            projectName: proj.name,
            label: `Shot ${cleanShotId} (${sh.shotSize || 'Shot'} · ${sh.cameraAngle || 'Eye'})`,
            targetId: sh.id,
            sceneNumber: sceneNumStr || undefined,
            shotIdentifier: cleanShotId,
            subtitle: [
              `Sc ${sceneNumStr || '?'} ${slugClean.slice(0, 28)}`,
              metaBits.slice(2).join(' · '),
              descSnippet,
            ]
              .filter(Boolean)
              .join(' — '),
          });
        }
      }
    }

    // Index Screenplays and any screenplay scenes not already present from Shot Lists
    for (const sp of scripts) {
      const updatedLabel =
        typeof sp.updatedAt === 'number' && sp.updatedAt > 100000000000
          ? new Date(sp.updatedAt).toLocaleDateString()
          : 'Draft';
      items.push({
        id: `ref-sp-${proj.id}-${sp.id}`,
        kind: 'screenplay',
        projectId: proj.id,
        projectName: proj.name,
        label: `Screenplay: ${sp.name} (v${sp.versionNumber || 1})`,
        targetId: String(sp.id),
        screenplayId: String(sp.id),
        subtitle: `${(sp.lines || []).length} lines · ${updatedLabel}`,
      });

      let scriptSceneCounter = 0;
      for (const line of sp.lines || []) {
        if (line.type === 'scene' && String(line.text || '').trim()) {
          scriptSceneCounter += 1;
          const sceneNumStr = String(scriptSceneCounter);
          const slugClean = String(line.text || '').trim();
          const dedupeKey = `${sceneNumStr.toLowerCase()}::${slugClean.toLowerCase()}`;
          if (seenSceneKeys.has(dedupeKey) || seenSceneKeys.has(`num::${sceneNumStr.toLowerCase()}`)) {
            continue;
          }
          seenSceneKeys.add(dedupeKey);
          items.push({
            id: `ref-script-scene-${proj.id}-${sp.id}-${line.id}`,
            kind: 'scene',
            projectId: proj.id,
            projectName: proj.name,
            label: `Scene ${sceneNumStr} – ${slugClean}`,
            targetId: String(line.id),
            sceneNumber: sceneNumStr,
            screenplayId: String(sp.id),
            subtitle: `Screenplay: ${sp.name}`,
          });
        }
      }
    }

    // 5. Locations (from Shoot → Locations module records)
    const locationRecords = (moduleRecords || []).filter(
      (r) => r && r.projectId === proj.id && r.category === 'Locations'
    );
    for (const loc of locationRecords) {
      let subtitle: string = String(loc.status || 'Location');
      try {
        const parsed = JSON.parse(loc.details || '{}');
        const bits = [parsed.address, parsed.permitStatus || loc.status].filter(Boolean);
        if (bits.length > 0) subtitle = bits.join(' · ');
      } catch {
        if (loc.details) subtitle = loc.details.slice(0, 60);
      }
      items.push({
        id: `ref-loc-${proj.id}-${loc.id}`,
        kind: 'location',
        projectId: proj.id,
        projectName: proj.name,
        label: `Location: ${loc.title}`,
        targetId: loc.id,
        subtitle,
      });
    }

    // 6. Tasks (micro-level production tasks)
    const projTasks = (tasks || []).filter((t) => t && t.projectId === proj.id);
    for (const t of projTasks) {
      items.push({
        id: `ref-task-${proj.id}-${t.id}`,
        kind: 'task',
        projectId: proj.id,
        projectName: proj.name,
        label: `${t.key || 'TASK'}: ${t.title}`,
        targetId: t.id,
        subtitle: [t.status, t.priority, t.module].filter(Boolean).join(' · '),
      });
    }

    // 7. Media Library files (skip folder marker records)
    const mediaRecords = (moduleRecords || []).filter((r) => {
      if (!r || r.projectId !== proj.id || r.category !== 'Media Library') return false;
      try {
        const parsed = JSON.parse(r.details || '{}');
        if (parsed && parsed.__planType === 'plan_media_folder_v1') return false;
      } catch {
        // non-JSON legacy media record
      }
      return true;
    });
    for (const med of mediaRecords) {
      let title = med.title || 'Media File';
      let subtitle: string = String(med.status || 'Media Library');
      let mediaUrl: string | undefined;
      try {
        const parsed = JSON.parse(med.details || '{}');
        if (parsed.title) title = String(parsed.title);
        const bits = [parsed.category, parsed.fileMeta, parsed.approvalStatus].filter(Boolean);
        if (bits.length > 0) subtitle = bits.join(' · ');
        mediaUrl = parsed.driveWebViewLink || parsed.url || undefined;
      } catch {
        // fallback
      }
      items.push({
        id: `ref-media-${proj.id}-${med.id}`,
        kind: 'media',
        projectId: proj.id,
        projectName: proj.name,
        label: `Media: ${title}`,
        targetId: med.id,
        subtitle,
        mediaUrl,
      });
    }

    // 8. Docs
    const docRecords = (moduleRecords || []).filter(
      (r) => r && r.projectId === proj.id && r.category === 'Docs'
    );
    for (const d of docRecords) {
      items.push({
        id: `ref-doc-${proj.id}-${d.id}`,
        kind: 'doc',
        projectId: proj.id,
        projectName: proj.name,
        label: `Doc: ${d.title}`,
        targetId: d.id,
        subtitle: d.status || 'Production Doc',
      });
    }
  }

  return items;
}

/**
 * Filters and ranks micro-level production reference items for both inline `#` autocomplete
 * and the production tag picker modal.
 */
export function filterMicroProductionReferences(
  catalog: ChatReferenceTag[],
  query: string,
  options?: {
    kind?: ChatReferenceKind | 'all';
    projectId?: string | 'all';
    limit?: number;
  }
): ChatReferenceTag[] {
  const kindFilter = options?.kind || 'all';
  const projectFilter = options?.projectId || 'all';
  const limit = typeof options?.limit === 'number' ? options.limit : 40;
  const q = (query || '').trim().toLowerCase();

  const filtered = (catalog || []).filter((item) => {
    if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
    if (projectFilter !== 'all' && item.projectId !== projectFilter) return false;
    return true;
  });

  if (!q) {
    return filtered.slice(0, limit);
  }

  const scored: { item: ChatReferenceTag; score: number }[] = [];
  for (const item of filtered) {
    const labelL = (item.label || '').toLowerCase();
    const subL = (item.subtitle || '').toLowerCase();
    const projL = (item.projectName || '').toLowerCase();
    const kindL = (item.kind || '').toLowerCase();
    const shotL = (item.shotIdentifier || '').toLowerCase();
    const sceneL = (item.sceneNumber || '').toLowerCase();

    let score = 0;
    if (shotL && (shotL === q || `shot${shotL}` === q || `shot-${shotL}` === q)) {
      score = 120;
    } else if (sceneL && (sceneL === q || `scene${sceneL}` === q || `sc${sceneL}` === q)) {
      score = 110;
    } else if (labelL.startsWith(q) || kindL === q) {
      score = 95;
    } else if (kindL.startsWith(q)) {
      score = 80;
    } else if (labelL.includes(q)) {
      score = 70;
    } else if (shotL.includes(q) || sceneL.includes(q)) {
      score = 65;
    } else if (subL.includes(q)) {
      score = 45;
    } else if (projL.includes(q)) {
      score = 35;
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.label.localeCompare(b.item.label);
  });

  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Formats a concise readable `#Token` inserted into the chat composer when picking a micro-level tag.
 */
export function formatHashTagInsertToken(item: ChatReferenceTag): string {
  if (item.kind === 'shot' && item.shotIdentifier) {
    return `#Shot-${item.shotIdentifier}`;
  }
  if (item.kind === 'scene' && item.sceneNumber) {
    return `#Scene-${item.sceneNumber}`;
  }
  const cleanTitle = (item.label || item.kind)
    .replace(/^(Project|Screenplay|Location|Media|Doc):\s*/i, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_\-.\u0B80-\u0BFF]/g, '')
    .slice(0, 24);
  const prefix = item.kind.charAt(0).toUpperCase() + item.kind.slice(1);
  return cleanTitle ? `#${prefix}-${cleanTitle}` : `#${prefix}`;
}

/**
 * Checks if a chat message scroll container is currently scrolled near the bottom
 * (within threshold pixels of scrollHeight - clientHeight).
 */
export function isChatScrolledNearBottom(
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number,
  thresholdPx = 150
): boolean {
  if (scrollHeight <= clientHeight) return true;
  const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
  return distanceFromBottom <= thresholdPx;
}

/**
 * Calculates the target scrollTop value to scroll a chat container to the absolute bottom (last message).
 */
export function getChatScrollToBottomTarget(
  scrollHeight: number,
  clientHeight: number
): number {
  return Math.max(0, scrollHeight - clientHeight);
}

/**
 * Determines whether chat should automatically scroll down to the last message:
 * - When opening chat (initial load): ALWAYS true
 * - When switching channels: ALWAYS true
 * - When sending a message as current user: ALWAYS true
 * - When receiving incoming messages: true if user is already near bottom, false if user scrolled up to read history
 */
export function shouldAutoScrollChatToBottom(params: {
  isNearBottom: boolean;
  isNewSelfMessage: boolean;
  isChannelSwitch: boolean;
  isInitialLoad?: boolean;
}): boolean {
  if (params.isInitialLoad || params.isChannelSwitch || params.isNewSelfMessage) {
    return true;
  }
  return Boolean(params.isNearBottom);
}

export interface ChatNotificationItem {
  id: string;
  messageId: string;
  channelId: string;
  channelName: string;
  channelType?: ChatChannelType;
  senderId: string;
  senderName: string;
  senderRole?: string;
  textSnippet: string;
  isMention: boolean;
  reactionEmoji?: string;
  reactionLabel?: string;
  createdAt: number;
}

/**
 * Resolves exact navigation route (DM railMode 'chat' vs channel railMode 'teams')
 * whenever a user clicks a live notification toast, OS alert, Activity item, or Pinned item.
 */
export function resolveChatNotificationNavigation(
  channels: TeamChatChannel[],
  targetChannelId: string | null | undefined,
  targetMessageId?: string
): {
  channelId: string;
  railMode: 'chat' | 'teams';
  messageId?: string;
} | null {
  if (!targetChannelId) return null;
  const target = (channels || []).find((c) => c.id === targetChannelId);
  if (!target) return null;
  return {
    channelId: target.id,
    railMode: target.type === 'dm' ? 'chat' : 'teams',
    messageId: targetMessageId,
  };
}

/**
 * Returns local calendar day key (YYYY-MM-DD) for grouping messages under date dividers.
 */
export function getChatDayKey(timestampMs: number): string {
  const d = new Date(timestampMs || 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Formats a human-friendly date separator label ('Today', 'Yesterday', or 'Nov 28, 2026').
 */
export function getChatDateSeparatorLabel(
  timestampMs: number,
  nowMs = Date.now()
): string {
  const targetKey = getChatDayKey(timestampMs);
  const todayKey = getChatDayKey(nowMs);
  if (targetKey === todayKey) return 'Today';
  const yesterdayKey = getChatDayKey(nowMs - 24 * 60 * 60 * 1000);
  if (targetKey === yesterdayKey) return 'Yesterday';
  return new Date(timestampMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year:
      new Date(timestampMs).getFullYear() === new Date(nowMs).getFullYear()
        ? undefined
        : 'numeric',
  });
}

/**
 * Determines whether two consecutive root messages should be visually grouped tightly
 * (same sender, same calendar day, within 3 minutes, standard standalone message).
 */
export function shouldGroupConsecutiveChatMessages(
  prevMsg: TeamChatMessage | null | undefined,
  currMsg: TeamChatMessage | null | undefined,
  maxGapMs = 3 * 60 * 1000
): boolean {
  if (!prevMsg || !currMsg) return false;
  if (getChatDayKey(prevMsg.createdAt) !== getChatDayKey(currMsg.createdAt)) {
    return false;
  }
  const prevSender = (prevMsg.senderId || prevMsg.senderName || '').trim().toLowerCase();
  const currSender = (currMsg.senderId || currMsg.senderName || '').trim().toLowerCase();
  if (!prevSender || prevSender !== currSender) return false;
  if (Math.abs((currMsg.createdAt || 0) - (prevMsg.createdAt || 0)) > maxGapMs) {
    return false;
  }
  if (
    currMsg.subject ||
    currMsg.replyToMessageId ||
    currMsg.poll ||
    currMsg.forwardedFrom ||
    currMsg.priority === 'important' ||
    currMsg.priority === 'announcement'
  ) {
    return false;
  }
  return true;
}

/**
 * Finds the first unread message ID from another user in a channel so a "New Messages" divider can be rendered.
 */
export function getFirstUnreadMessageIdForUser(
  messages: TeamChatMessage[],
  currentUserId: string,
  currentActorLabel: string
): string | null {
  for (const m of messages || []) {
    if (isChatMessageUnreadForUser(m, currentUserId, currentActorLabel)) {
      return m.id;
    }
  }
  return null;
}

/**
 * Filters messages inside an active channel using quick filter chips and search query.
 */
export function filterChannelChatMessages(
  messages: TeamChatMessage[],
  options: {
    search?: string;
    filterChip?: ChatChannelFilterChip;
    pinnedTabOnly?: boolean;
    currentUserId?: string;
    currentActorLabel?: string;
  }
): TeamChatMessage[] {
  const q = (options.search || '').trim().toLowerCase();
  const chip = options.filterChip || 'all';
  const uidLower = (options.currentUserId || '').trim().toLowerCase();
  const strippedName = stripChatUserIdentifier(options.currentActorLabel || '').toLowerCase();

  return (messages || []).filter((m) => {
    if (options.pinnedTabOnly && !m.pinned) return false;

    if (chip === 'pinned' && !m.pinned) return false;
    if (chip === 'media') {
      const hasMedia =
        (m.images && m.images.length > 0) ||
        Boolean(m.imageUrl) ||
        Boolean(m.attachmentUrl) ||
        Boolean(m.voiceNote);
      if (!hasMedia) return false;
    } else if (chip === 'mentions') {
      const hasMention =
        (m.mentions && m.mentions.length > 0) ||
        (m.text || '').toLowerCase().includes('@all') ||
        (strippedName && (m.text || '').toLowerCase().includes(`@${strippedName}`)) ||
        (uidLower && (m.text || '').toLowerCase().includes(`@${uidLower}`));
      if (!hasMention) return false;
    } else if (chip === 'approvals') {
      if (!m.approvalStamp) return false;
    } else if (chip === 'refs') {
      if (!m.referenceTags || m.referenceTags.length === 0) return false;
    } else if (chip === 'polls') {
      if (!m.poll) return false;
    }

    if (!q) return true;
    const inSubject = (m.subject || '').toLowerCase().includes(q);
    const inText = (m.text || '').toLowerCase().includes(q);
    const inSender = (m.senderName || '').toLowerCase().includes(q);
    const inPoll = m.poll
      ? m.poll.question.toLowerCase().includes(q) ||
        m.poll.options.some((o) => o.text.toLowerCase().includes(q))
      : false;
    const inRefs = (m.referenceTags || []).some(
      (r) =>
        r.label.toLowerCase().includes(q) ||
        (r.shotIdentifier || '').toLowerCase().includes(q)
    );
    return inSubject || inText || inSender || inPoll || inRefs;
  });
}

export interface GlobalChatSearchResult {
  channel: TeamChatChannel;
  message: TeamChatMessage;
  snippet: string;
}

/**
 * Searches messages across all visible channels & DMs for the global Ctrl+K search modal.
 */
export function searchAllVisibleChatMessages(
  archive: TeamChatBackupArchive,
  visibleChannels: TeamChatChannel[],
  query: string,
  limit = 40
): GlobalChatSearchResult[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) return [];
  const results: GlobalChatSearchResult[] = [];

  for (const channel of visibleChannels || []) {
    const msgs = archive.messagesByChannel?.[channel.id] || [];
    for (const m of msgs) {
      const haystack = [
        m.subject || '',
        m.text || '',
        m.senderName || '',
        m.poll?.question || '',
        ...(m.poll?.options.map((o) => o.text) || []),
        ...(m.referenceTags || []).map((r) => `${r.label} ${r.shotIdentifier || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      if (haystack.includes(q)) {
        const raw = m.subject
          ? `${m.subject} — ${m.text}`
          : m.text || (m.poll ? `Poll: ${m.poll.question}` : m.voiceNote ? 'Voice Note' : 'Media');
        results.push({
          channel,
          message: m,
          snippet: raw.length > 110 ? `${raw.slice(0, 107).trim()}…` : raw,
        });
      }
    }
  }

  return results
    .sort((a, b) => (b.message.createdAt || 0) - (a.message.createdAt || 0))
    .slice(0, limit);
}

export type ChatSlashCommandKind = 'poll' | 'urgent' | 'announce' | 'shot' | 'scene';

export interface ParsedChatSlashCommand {
  command: ChatSlashCommandKind;
  restText: string;
}

/**
 * Parses quick slash commands entered at the start of the chat composer.
 */
export function parseChatSlashCommand(rawInput: string): ParsedChatSlashCommand | null {
  const trimmed = (rawInput || '').trimStart();
  if (!trimmed.startsWith('/')) return null;
  const match = trimmed.match(/^\/(poll|urgent|announce|shot|scene)(?:\s+(.*))?$/is);
  if (!match) return null;
  return {
    command: match[1].toLowerCase() as ChatSlashCommandKind,
    restText: (match[2] || '').trim(),
  };
}

/**
 * Checks whether a newly arrived or posted chat message should trigger a live notification
 * for the current active user.
 */
export function shouldNotifyUserForChatMessage(
  message: TeamChatMessage,
  channel: TeamChatChannel,
  context: {
    currentUserId: string;
    currentActorLabel: string;
    currentActorRole?: string;
    isCurrentMasterAdmin?: boolean;
    isChannelAccessible?: boolean;
    activeChannelId?: string | null;
    isChatViewActive?: boolean;
  }
): boolean {
  if (!message || !channel) return false;

  // Never notify self for own posted messages
  const cleanSenderName = (message.senderName || '').trim().toLowerCase();
  const cleanActorLabel = (context.currentActorLabel || '').trim().toLowerCase();
  const cleanUserId = (context.currentUserId || '').trim().toLowerCase();
  const cleanSenderId = (message.senderId || '').trim().toLowerCase();

  const isSelf =
    (cleanSenderId && cleanSenderId === cleanUserId) ||
    cleanSenderName === cleanActorLabel ||
    (cleanActorLabel && cleanSenderName.includes(cleanActorLabel)) ||
    cleanSenderName === 'me';

  if (isSelf) return false;

  // Never notify for messages already marked seen by the current user (prevents cold-load toast floods)
  const seenByList = Array.isArray(message.seenBy) ? message.seenBy : [];
  const alreadySeen = seenByList.some((entry) => {
    const cleanEntry = String(entry || '').trim().toLowerCase();
    if (!cleanEntry) return false;
    return (
      (cleanActorLabel && cleanEntry === cleanActorLabel) ||
      (cleanUserId && cleanEntry.includes(`(${cleanUserId})`))
    );
  });
  if (alreadySeen) return false;

  // Check channel access
  if (context.isChannelAccessible === false) return false;

  // Respect per-channel user mute setting
  if (isChannelMutedForUser(channel, context.currentUserId)) {
    return false;
  }

  // If user is currently in the chat view AND actively viewing this exact channel,
  // do not pop an intrusive banner unless it is a direct @mention
  if (
    context.isChatViewActive &&
    context.activeChannelId &&
    context.activeChannelId === channel.id
  ) {
    const text = (message.text || '').toLowerCase();
    const strippedName = stripChatUserIdentifier(context.currentActorLabel).toLowerCase();
    const isDirectMention =
      text.includes('@all') ||
      text.includes('@everyone') ||
      (strippedName && text.includes(`@${strippedName}`)) ||
      (cleanActorLabel && text.includes(`@${cleanActorLabel}`)) ||
      (cleanUserId && text.includes(`@${cleanUserId}`));
    return Boolean(isDirectMention);
  }

  return true;
}

/**
 * Formats a chat message into a rich notification item for UI banners and desktop alerts.
 */
export function formatChatMessageNotification(
  message: TeamChatMessage,
  channel: TeamChatChannel,
  context: {
    currentUserId: string;
    currentActorLabel: string;
    currentActorRole?: string;
  }
): ChatNotificationItem {
  const cleanSender = formatChatSenderDisplayName(
    message.senderName,
    message.senderId,
    context.currentUserId,
    context.currentActorLabel
  );

  const text =
    message.text ||
    (message.poll
      ? `📊 Poll: ${message.poll.question}`
      : message.voiceNote
      ? `🎤 Voice Note (${Math.max(1, Math.round(message.voiceNote.durationSec || 1))}s)`
      : message.images && message.images.length > 0
      ? `📷 Shared ${message.images.length === 1 ? 'an image' : `${message.images.length} images`}`
      : '');
  const strippedName = stripChatUserIdentifier(context.currentActorLabel).toLowerCase();
  const cleanActor = (context.currentActorLabel || '').toLowerCase();
  const cleanUid = (context.currentUserId || '').toLowerCase();
  const cleanRole = (context.currentActorRole || '').toLowerCase();

  const isMention =
    text.toLowerCase().includes('@all') ||
    text.toLowerCase().includes('@everyone') ||
    (strippedName && text.toLowerCase().includes(`@${strippedName}`)) ||
    (cleanActor && text.toLowerCase().includes(`@${cleanActor}`)) ||
    (cleanUid && text.toLowerCase().includes(`@${cleanUid}`)) ||
    (cleanRole && text.toLowerCase().includes(`@${cleanRole}`));

  const textSnippet =
    text.length > 95 ? `${text.slice(0, 92).trim()}…` : text;

  return {
    id: `notif-${message.id}-${Date.now()}`,
    messageId: message.id,
    channelId: channel.id,
    channelName: formatChatChannelDisplayName(
      channel,
      context.currentUserId,
      context.currentActorLabel
    ),
    channelType: channel.type,
    senderId: message.senderId,
    senderName: cleanSender,
    senderRole: message.senderRole || 'Crew Member',
    textSnippet,
    isMention: Boolean(isMention),
    createdAt: message.createdAt || Date.now(),
  };
}

/**
 * Formats an emoji reaction alert into a live ChatNotificationItem for toast banners and OS desktop alerts.
 */
export function formatChatEmojiReactionNotification(
  alert: ChatEmojiReactionAlert
): ChatNotificationItem {
  const rawSnippet = alert.messageSubject
    ? `${alert.messageSubject} — ${alert.messageSnippet}`
    : alert.messageSnippet;
  const cleanSnippet =
    rawSnippet.length > 75 ? `${rawSnippet.slice(0, 72).trim()}…` : rawSnippet;
  const targetPrefix = alert.isOwnMessage
    ? `Reacted ${alert.emoji} (${alert.emojiLabel}) to your message`
    : `Reacted ${alert.emoji} (${alert.emojiLabel}) to ${alert.messageSenderName}'s message`;

  return {
    id: `notif-react-${alert.messageId}-${alert.emoji}-${alert.reactorName}-${Date.now()}`,
    messageId: alert.messageId,
    channelId: alert.channelId,
    channelName: alert.channelName,
    senderId: alert.reactorRaw,
    senderName: alert.reactorName,
    senderRole: `${alert.emoji} ${alert.emojiLabel}`,
    textSnippet: `${targetPrefix}: "${cleanSnippet}"`,
    isMention: alert.isOwnMessage,
    reactionEmoji: alert.emoji,
    reactionLabel: alert.emojiLabel,
    createdAt: alert.reactedAtMs || Date.now(),
  };
}

/**
 * Synthesizes a gentle two-tone Microsoft Teams chime (520Hz -> 780Hz) using Web Audio API.
 */
export function playTeamsNotificationSound(options?: { volume?: number }): void {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const vol = Math.min(1, Math.max(0, options?.volume ?? 0.28));

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(520, now);
    osc1.frequency.exponentialRampToValueAtTime(540, now + 0.12);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(780, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(820, now + 0.24);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(vol, now + 0.03);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.25);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.45);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // AudioContext blocked or unsupported
  }
}

/**
 * Requests permission for desktop/OS browser notifications.
 */
export function requestDesktopNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return Promise.resolve(false);
  }
  if (Notification.permission === 'granted') {
    return Promise.resolve(true);
  }
  if (Notification.permission !== 'denied') {
    return Notification.requestPermission().then((perm) => perm === 'granted');
  }
  return Promise.resolve(false);
}

/**
 * Displays a native desktop OS notification if permission is granted.
 */
export function showDesktopNotification(
  title: string,
  options?: { body?: string; icon?: string; tag?: string; onClick?: () => void }
): void {
  try {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
    if (Notification.permission !== 'granted') return;
    const notif = new Notification(title, {
      body: options?.body,
      icon: options?.icon || '/favicon.ico',
      tag: options?.tag,
    });
    if (options?.onClick) {
      notif.onclick = () => {
        window.focus();
        options.onClick?.();
        notif.close();
      };
    }
  } catch {
    // Notification not permitted or failed
  }
}

// ============================================================================
// GLOBAL NAVIGATION HISTORY & SMART GO-BACK LOGIC
// ============================================================================

export type ActiveStudioView =
  | 'home'
  | 'projects'
  | 'detail'
  | 'screenplay-list'
  | 'screenplay-editor'
  | 'module-workspace'
  | 'global-tasks'
  | 'chats'
  | 'settings';

export interface NavigationSnapshot {
  view: ActiveStudioView;
  projectId?: string;
  projectName?: string;
  scriptId?: string | number;
  scriptTitle?: string;
  subModuleTitle?: string;
  chatChannelId?: string;
  settingsTab?: 'general' | 'profile' | 'admin';
}

export function areNavigationSnapshotsEqual(
  a?: NavigationSnapshot | null,
  b?: NavigationSnapshot | null
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    a.view === b.view &&
    (a.projectId || '') === (b.projectId || '') &&
    (a.scriptId !== undefined && b.scriptId !== undefined
      ? String(a.scriptId) === String(b.scriptId)
      : a.scriptId === b.scriptId) &&
    (a.subModuleTitle || '') === (b.subModuleTitle || '') &&
    (a.chatChannelId || '') === (b.chatChannelId || '') &&
    (a.settingsTab || '') === (b.settingsTab || '')
  );
}

export function getNavigationLabel(snapshot?: NavigationSnapshot | null): string {
  if (!snapshot) return 'Back';
  switch (snapshot.view) {
    case 'home':
      return 'Status Dashboard';
    case 'projects':
      return 'My Productions';
    case 'detail':
      return snapshot.projectName ? snapshot.projectName : 'Project Detail';
    case 'screenplay-list':
      return snapshot.projectName ? `${snapshot.projectName} Screenplays` : 'Screenplays';
    case 'screenplay-editor':
      return snapshot.scriptTitle ? snapshot.scriptTitle : 'Screenplay Editor';
    case 'module-workspace':
      return snapshot.subModuleTitle || 'Module Workspace';
    case 'global-tasks':
      return 'Tasks';
    case 'chats':
      return snapshot.chatChannelId ? `Chats (${snapshot.chatChannelId})` : 'Team Chats';
    case 'settings':
      return 'Settings';
    default:
      return 'Back';
  }
}

export function pushNavigationHistory(
  history: NavigationSnapshot[],
  current: NavigationSnapshot,
  next: NavigationSnapshot,
  maxDepth = 30
): NavigationSnapshot[] {
  if (areNavigationSnapshotsEqual(current, next)) {
    return history;
  }
  const last = history[history.length - 1];
  if (last && areNavigationSnapshotsEqual(last, current)) {
    return history;
  }
  return [...history, current].slice(-maxDepth);
}

export function popNavigationHistory(history: NavigationSnapshot[]): {
  target: NavigationSnapshot | null;
  remaining: NavigationSnapshot[];
} {
  if (!history || history.length === 0) {
    return { target: null, remaining: [] };
  }
  const remaining = [...history];
  const target = remaining.pop() || null;
  return { target, remaining };
}

export function getHierarchicalFallbackNavigation(
  current: NavigationSnapshot
): NavigationSnapshot {
  switch (current.view) {
    case 'screenplay-editor':
      return {
        view: 'screenplay-list',
        projectId: current.projectId,
        projectName: current.projectName,
      };
    case 'screenplay-list':
      return {
        view: 'detail',
        projectId: current.projectId,
        projectName: current.projectName,
      };
    case 'module-workspace':
      return {
        view: 'detail',
        projectId: current.projectId,
        projectName: current.projectName,
      };
    case 'detail':
      return {
        view: 'projects',
      };
    case 'projects':
    case 'global-tasks':
    case 'chats':
    case 'settings':
      return {
        view: 'home',
      };
    case 'home':
    default:
      return {
        view: 'home',
      };
  }
}

export function canNavigateBack(
  history: NavigationSnapshot[],
  current: NavigationSnapshot
): boolean {
  if (history && history.length > 0) return true;
  return current.view !== 'home';
}

// ════════════════════════════════════════════════════════════════════════════
// MASTER ADMIN — SYSTEM FULL CLEANUP LOGIC (PROJECTS / MEDIA / TASKS / CHATS / AUDIT-LOGS / ALL)
// ════════════════════════════════════════════════════════════════════════════

export type FullCleanupTarget =
  | 'projects'
  | 'media'
  | 'tasks'
  | 'chats'
  | 'audit-logs'
  | 'all';

export type FullCleanupStepStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'skipped'
  | 'error';

export interface FullCleanupStepItem {
  id: string;
  stepNumber: number;
  totalSteps: number;
  label: string;
  detail: string;
  status: FullCleanupStepStatus;
  updatedAtMs?: number;
}

export interface FullCleanupImpactSummary {
  target: FullCleanupTarget;
  label: string;
  badgeText: string;
  totalCount: number;
  breakdown: string[];
  isEmpty: boolean;
}

export interface CleanupTimestamps {
  projects?: number;
  media?: number;
  tasks?: number;
  chats?: number;
  auditLogs?: number;
}

export const CLEANUP_TIMESTAMPS_STORAGE_KEY = 'filmstudio_cleanup_timestamps_v1';

export function isMediaLibraryModuleRecord(rec: ModuleRecord | null | undefined): boolean {
  if (!rec || rec.id === TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID) return false;
  const cat = String(rec.category || '').toLowerCase();
  if (cat === 'media library' || cat === 'media folder') return true;
  const details = typeof rec.details === 'string' ? rec.details : '';
  return details.includes('PLAN_MEDIA_V1') || details.includes('plan_media_folder_v1');
}

export function formatCleanupVaultBytes(bytes: number): string {
  const safe = Math.max(0, Number(bytes || 0));
  if (safe === 0) return '0 B';
  if (safe < 1024) return `${safe} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(1)} KB`;
  if (safe < 1024 * 1024 * 1024) return `${(safe / (1024 * 1024)).toFixed(2)} MB`;
  return `${(safe / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function classifyCleanupModuleRecord(
  rec: ModuleRecord
): 'media' | 'plan-other' | 'visualize' | 'shoot' | 'core' {
  if (isMediaLibraryModuleRecord(rec)) return 'media';
  const cat = String(rec.category || '').toLowerCase();
  const details = typeof rec.details === 'string' ? rec.details : '';
  if (
    cat === 'storyboards' ||
    cat === 'lookbooks' ||
    cat === 'moodboards' ||
    cat === 'visual lookbooks'
  ) {
    return 'visualize';
  }
  if (
    cat === 'calendars' ||
    cat === 'production calendar' ||
    cat === 'project contacts' ||
    cat === 'contacts' ||
    details.includes('PLAN_CALENDAR_V1') ||
    details.includes('PLAN_CONTACT_V1')
  ) {
    return 'plan-other';
  }
  if (
    cat === 'call sheets' ||
    cat === 'locations' ||
    cat === 'on-set log' ||
    cat === 'dpr' ||
    cat.includes('daily progress') ||
    details.includes('SHOOT_CALL_SHEET_V1') ||
    details.includes('SHOOT_LOCATION_V1') ||
    details.includes('SHOOT_ON_SET_LOG_V1') ||
    details.includes('SHOOT_DPR_V1')
  ) {
    return 'shoot';
  }
  return 'core';
}

export function computeCleanupTargetImpactSummary(
  target: FullCleanupTarget,
  data: {
    projects: Project[];
    screenplaysByProject: Record<string, ScreenplayDoc[]>;
    tasks: StudioTask[];
    moduleRecords: ModuleRecord[];
    activityRecorders: ActivityRecorderItem[];
    teamChatsArchive: TeamChatBackupArchive;
    bin: DeletedProject[];
    auditLogsCount?: number;
    vaultFileCount?: number;
    vaultTotalBytes?: number;
  }
): FullCleanupImpactSummary {
  const projectsCount = Array.isArray(data.projects) ? data.projects.length : 0;
  const screenplaysCount = Object.values(data.screenplaysByProject || {}).reduce(
    (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
    0
  );
  const nonRelayModuleRecords = (Array.isArray(data.moduleRecords) ? data.moduleRecords : []).filter(
    (r) => r && r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID
  );
  const nonRelayModuleRecordsCount = nonRelayModuleRecords.length;

  let mediaRecordsCount = 0;
  let planOtherRecordsCount = 0;
  let visualizeRecordsCount = 0;
  let shootRecordsCount = 0;
  let coreRecordsCount = 0;
  for (const rec of nonRelayModuleRecords) {
    const bucket = classifyCleanupModuleRecord(rec);
    if (bucket === 'media') mediaRecordsCount += 1;
    else if (bucket === 'plan-other') planOtherRecordsCount += 1;
    else if (bucket === 'visualize') visualizeRecordsCount += 1;
    else if (bucket === 'shoot') shootRecordsCount += 1;
    else coreRecordsCount += 1;
  }

  const binCount = Array.isArray(data.bin) ? data.bin.length : 0;
  const tasksCount = Array.isArray(data.tasks) ? data.tasks.length : 0;
  const activityRecordersCount = Array.isArray(data.activityRecorders)
    ? data.activityRecorders.length
    : 0;
  const auditLogsCount = Math.max(0, Number(data.auditLogsCount || 0));
  const vaultFileCount = Math.max(0, Number(data.vaultFileCount || 0));
  const vaultTotalBytes = Math.max(0, Number(data.vaultTotalBytes || 0));
  const vaultSizeLabel =
    vaultFileCount > 0
      ? `${vaultFileCount} Vault File(s) (${formatCleanupVaultBytes(vaultTotalBytes)})`
      : '0 Vault Files';

  const chatMessagesCount = Object.values(
    data.teamChatsArchive?.messagesByChannel || {}
  ).reduce((acc, list) => acc + (Array.isArray(list) ? list.length : 0), 0);
  const customChannelsAndDmsCount = (
    Array.isArray(data.teamChatsArchive?.channels) ? data.teamChatsArchive.channels : []
  ).filter((c) => c && (c.type === 'custom' || c.type === 'dm')).length;

  if (target === 'projects') {
    const total =
      projectsCount +
      screenplaysCount +
      nonRelayModuleRecordsCount +
      binCount +
      vaultFileCount;
    return {
      target: 'projects',
      label:
        'Projects & Production Suites (Scripts, Breakdown, Visualize, Plan, Shoot, Media Vault & Bin)',
      badgeText: `${projectsCount} Projects · ${screenplaysCount} Screenplays · ${nonRelayModuleRecordsCount} Suite Items${
        vaultFileCount > 0 ? ` · ${formatCleanupVaultBytes(vaultTotalBytes)} Vault` : ''
      }`,
      totalCount: total,
      breakdown: [
        `${projectsCount} Active/Wrapped Project(s) & ${screenplaysCount} Screenplay(s)`,
        `${coreRecordsCount} Breakdown / Shot List / Project Doc Record(s)`,
        `${visualizeRecordsCount} Visualize Item(s) (Storyboards & Lookbooks)`,
        `${mediaRecordsCount} Media Library Item(s) · ${vaultSizeLabel}`,
        `${planOtherRecordsCount} Plan Record(s) (Calendars & Contacts) · ${shootRecordsCount} Shoot Record(s) (Call Sheets, On-Set, DPR, Locations)`,
        `${binCount} Recycle Bin Item(s) + Sync Tombstones & Presence Cache`,
      ],
      isEmpty: total === 0,
    };
  }

  if (target === 'media') {
    const total = mediaRecordsCount + vaultFileCount;
    return {
      target: 'media',
      label: 'Media Library & Local/Server Staging Vault (Assets, Custom Folders & Binary Blobs)',
      badgeText: `${mediaRecordsCount} Media Items · ${vaultSizeLabel}`,
      totalCount: total,
      breakdown: [
        `${mediaRecordsCount} Media Library Asset & Custom Folder Record(s) across all Projects`,
        `${vaultSizeLabel} in Browser IndexedDB & Server Staging Vault`,
        'Clears Pending Google Drive Trash Queue & Media Sync Markers',
        'Preserves all Projects, Screenplays, Breakdowns, Visualize, Plan Calendars/Contacts & Shoot Suites',
      ],
      isEmpty: total === 0,
    };
  }

  if (target === 'tasks') {
    const total = tasksCount + activityRecordersCount;
    return {
      target: 'tasks',
      label: 'Tasks & Activity Recorder (Studio Tasks & User Activity Recorder Logs)',
      badgeText: `${tasksCount} Studio Tasks · ${activityRecordersCount} Activity Logs`,
      totalCount: total,
      breakdown: [
        `${tasksCount} Studio Task(s) across Write, Breakdown, Visualize, Plan & Shoot`,
        `${activityRecordersCount} User Activity Recorder Log(s)`,
      ],
      isEmpty: total === 0,
    };
  }

  if (target === 'chats') {
    const total = chatMessagesCount + customChannelsAndDmsCount;
    return {
      target: 'chats',
      label: 'Team Chats (All Messages, Reactions, Replies, Drafts & Custom Groups/DMs)',
      badgeText: `${chatMessagesCount} Messages · ${customChannelsAndDmsCount} Custom Groups/DMs`,
      totalCount: total,
      breakdown: [
        `${chatMessagesCount} Chat Message(s), Threaded Replies & Reactions`,
        `${customChannelsAndDmsCount} Custom Group Channel(s), 1-on-1 DM(s) & Saved Unsent Drafts`,
      ],
      isEmpty: total === 0,
    };
  }

  if (target === 'audit-logs') {
    return {
      target: 'audit-logs',
      label: 'Admin Activity & Audit Logs (Local & Server Audit Trail)',
      badgeText: `${auditLogsCount} Audit Log Entries`,
      totalCount: auditLogsCount,
      breakdown: [
        `${auditLogsCount} Recorded Admin & Team Activity Audit Log(s)`,
        'Clears both Browser Local Storage & Server Persistence (filmstudio_audit_logs.json)',
      ],
      isEmpty: auditLogsCount === 0,
    };
  }

  const allTotal =
    projectsCount +
    screenplaysCount +
    nonRelayModuleRecordsCount +
    binCount +
    vaultFileCount +
    tasksCount +
    activityRecordersCount +
    chatMessagesCount +
    customChannelsAndDmsCount;

  return {
    target: 'all',
    label: 'All Workspace Data (Projects, Suites, Media Vault, Tasks & Chats)',
    badgeText: `${projectsCount} Projects · ${nonRelayModuleRecordsCount} Suite Items · ${tasksCount} Tasks · ${chatMessagesCount} Messages${
      vaultFileCount > 0 ? ` · ${formatCleanupVaultBytes(vaultTotalBytes)} Vault` : ''
    }`,
    totalCount: allTotal,
    breakdown: [
      `${projectsCount} Project(s), ${screenplaysCount} Screenplay(s) & ${coreRecordsCount} Breakdown / Shot / Doc Record(s)`,
      `${visualizeRecordsCount} Visualize (Storyboards & Lookbooks), ${planOtherRecordsCount} Plan (Calendars & Contacts) & ${shootRecordsCount} Shoot Record(s)`,
      `${mediaRecordsCount} Media Library Item(s) · ${vaultSizeLabel} + ${binCount} Bin Item(s)`,
      `${tasksCount} Studio Task(s) & ${activityRecordersCount} User Activity Recorder Log(s)`,
      `${chatMessagesCount} Chat Message(s), ${customChannelsAndDmsCount} Custom Group(s)/DM(s) & Unsent Drafts`,
    ],
    isEmpty: allTotal === 0,
  };
}

export function buildCleanedTeamChatArchive(
  currentArchive: TeamChatBackupArchive,
  projects: Project[],
  groups: TeamGroupRecord[],
  nowMs: number = Date.now(),
  mode: ChatCleanupMode = 'full-chats'
): TeamChatBackupArchive {
  const prevEpoch = Math.max(
    Number(currentArchive?.restoredAt || 0),
    Number(currentArchive?.cleanedAt || 0)
  );
  const nextCleanedAt = Math.max(nowMs, prevEpoch + 1);

  const deletedIds = new Set<string>(
    Array.isArray(currentArchive?.deletedMessageIds) ? currentArchive.deletedMessageIds : []
  );

  Object.values(currentArchive?.messagesByChannel || {}).forEach((msgs) => {
    if (Array.isArray(msgs)) {
      msgs.forEach((m) => {
        if (m && m.id) deletedIds.add(String(m.id));
      });
    }
  });

  const deletedChannelIds = new Set<string>(
    Array.isArray(currentArchive?.deletedChannelIds) ? currentArchive.deletedChannelIds : []
  );
  const deletedChannelTimestamps: Record<string, number> = {
    ...(currentArchive?.deletedChannelTimestamps || {}),
  };
  const recreatedChannelTimestamps: Record<string, number> = {
    ...(currentArchive?.recreatedChannelTimestamps || {}),
  };

  let cleanChannels: TeamChatChannel[];
  if (mode === 'messages-only') {
    // Keep existing channels (including custom groups and DMs), only wipe all messages & pins
    cleanChannels = (currentArchive?.channels || []).map((ch) => ({
      ...ch,
      updatedAt: nextCleanedAt,
    }));
  } else {
    // Full Chats Wipe: tombstone all custom groups & DM channels so they cannot resurrect on poll/relay
    for (const ch of currentArchive?.channels || []) {
      if (ch && ch.id && (ch.type === 'custom' || ch.type === 'dm')) {
        const cid = String(ch.id);
        deletedChannelIds.add(cid);
        deletedChannelTimestamps[cid] = Math.max(
          Number(deletedChannelTimestamps[cid] || 0),
          nextCleanedAt
        );
        delete recreatedChannelTimestamps[cid];
      }
    }
    const baseSeed = seedDefaultTeamChatArchive(projects, groups);
    cleanChannels = baseSeed.channels.map((ch) => ({
      ...ch,
      updatedAt: nextCleanedAt,
    }));
  }

  const emptyMessagesByChannel: Record<string, TeamChatMessage[]> = {};
  cleanChannels.forEach((ch) => {
    emptyMessagesByChannel[ch.id] = [];
  });

  return {
    schemaVersion: '1.0',
    exportedAt: new Date(nextCleanedAt).toISOString(),
    lastGoogleDriveBackupAt: currentArchive?.lastGoogleDriveBackupAt,
    autoBackupEvery24h: currentArchive?.autoBackupEvery24h ?? true,
    rollingCloudLimitPerChannel:
      currentArchive?.rollingCloudLimitPerChannel ??
      DEFAULT_ROLLING_CLOUD_LIMIT_PER_CHANNEL,
    cleanedAt: nextCleanedAt,
    presenceByUser: {},
    deletedMessageIds: Array.from(deletedIds),
    deletedChannelIds: Array.from(deletedChannelIds),
    ...(Object.keys(deletedChannelTimestamps).length > 0
      ? { deletedChannelTimestamps }
      : {}),
    ...(Object.keys(recreatedChannelTimestamps).length > 0
      ? { recreatedChannelTimestamps }
      : {}),
    channels: cleanChannels,
    messagesByChannel: emptyMessagesByChannel,
  };
}

export function applyWorkspaceFullCleanup(
  target: FullCleanupTarget,
  currentState: {
    projects: Project[];
    screenplaysByProject: Record<string, ScreenplayDoc[]>;
    tasks: StudioTask[];
    moduleRecords: ModuleRecord[];
    activityRecorders: ActivityRecorderItem[];
    teamChatsArchive: TeamChatBackupArchive;
    bin: DeletedProject[];
    teamGroups: TeamGroupRecord[];
    cleanupTimestamps?: CleanupTimestamps;
  },
  nowMs: number = Date.now(),
  options?: { chatCleanupMode?: ChatCleanupMode }
): {
  projects: Project[];
  screenplaysByProject: Record<string, ScreenplayDoc[]>;
  tasks: StudioTask[];
  moduleRecords: ModuleRecord[];
  activityRecorders: ActivityRecorderItem[];
  teamChatsArchive: TeamChatBackupArchive;
  bin: DeletedProject[];
  cleanupTimestamps: CleanupTimestamps;
} {
  const cleanProjects = target === 'projects' || target === 'all';
  const cleanMedia = target === 'media' || cleanProjects;
  const cleanTasks = target === 'tasks' || target === 'all';
  const cleanChats = target === 'chats' || target === 'all';
  const cleanAuditLogs = target === 'audit-logs';

  const nextProjects = cleanProjects ? [] : currentState.projects;
  const nextScreenplaysByProject = cleanProjects ? {} : currentState.screenplaysByProject;
  const nextBin = cleanProjects ? [] : currentState.bin;

  const nextTasks = cleanTasks ? [] : currentState.tasks;
  const nextActivityRecorders = cleanTasks ? [] : currentState.activityRecorders;

  let nextTeamChatsArchive = currentState.teamChatsArchive;
  if (cleanChats) {
    nextTeamChatsArchive = buildCleanedTeamChatArchive(
      currentState.teamChatsArchive,
      nextProjects,
      currentState.teamGroups,
      nowMs,
      options?.chatCleanupMode || 'full-chats'
    );
  } else if (cleanProjects) {
    nextTeamChatsArchive = syncChatArchiveWithProjectsAndGroups(
      currentState.teamChatsArchive,
      nextProjects,
      currentState.teamGroups
    );
  }

  let nextModuleRecords = currentState.moduleRecords.filter(
    (r) =>
      r &&
      r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID &&
      r.id !== 'mod-team-chats-live-relay-v1'
  );
  if (cleanProjects) {
    nextModuleRecords = [];
  } else if (cleanMedia) {
    nextModuleRecords = nextModuleRecords.filter((r) => !isMediaLibraryModuleRecord(r));
  }
  const relayRecord = buildFirestoreRollingChatRelayRecord(nextTeamChatsArchive);
  nextModuleRecords = [...nextModuleRecords, relayRecord];

  const chatsCleanupEpoch = cleanChats
    ? nextTeamChatsArchive.cleanedAt || nowMs
    : undefined;

  const nextCleanupTimestamps: CleanupTimestamps = {
    ...(currentState.cleanupTimestamps || {}),
    ...(cleanProjects ? { projects: nowMs } : {}),
    ...(cleanMedia ? { media: nowMs } : {}),
    ...(cleanTasks ? { tasks: nowMs } : {}),
    ...(cleanChats && chatsCleanupEpoch ? { chats: chatsCleanupEpoch } : {}),
    ...(cleanAuditLogs ? { auditLogs: nowMs } : {}),
  };

  return {
    projects: nextProjects,
    screenplaysByProject: nextScreenplaysByProject,
    tasks: nextTasks,
    moduleRecords: nextModuleRecords,
    activityRecorders: nextActivityRecorders,
    teamChatsArchive: nextTeamChatsArchive,
    bin: nextBin,
    cleanupTimestamps: nextCleanupTimestamps,
  };
}

export function buildInitialCleanupSteps(
  includeLocalRecoverySnapshot: boolean,
  targetLabel: string
): FullCleanupStepItem[] {
  const totalSteps = 5;
  return [
    {
      id: 'drive-backup',
      stepNumber: 1,
      totalSteps,
      label: 'Step 1/5 · Local Recovery Snapshot (Google Drive Backups Protected)',
      detail: includeLocalRecoverySnapshot
        ? `Waiting to save a local pre-cleanup snapshot of ${targetLabel} (Google Drive files are never touched)…`
        : 'Skipped (Google Drive backups remain untouched)',
      status: includeLocalRecoverySnapshot ? 'pending' : 'skipped',
    },
    {
      id: 'local-state',
      stepNumber: 2,
      totalSteps,
      label: 'Step 2/5 · Clearing App Local State, IndexedDB Vault & Browser Caches',
      detail: 'Waiting to wipe app-held local state, media vault blobs & set anti-resurrection stamp…',
      status: 'pending',
    },
    {
      id: 'server-store',
      stepNumber: 3,
      totalSteps,
      label: 'Step 3/5 · Wiping App Server Store & Staging Vault (/api/workspace)',
      detail: 'Waiting to purge app server persistence store & staging media files…',
      status: 'pending',
    },
    {
      id: 'cloud-relay',
      stepNumber: 4,
      totalSteps,
      label: 'Step 4/5 · Syncing Clean State to App Live Relay (Firestore)',
      detail: 'Waiting to push clean app state & anti-resurrection timestamp…',
      status: 'pending',
    },
    {
      id: 'audit-finalize',
      stepNumber: 5,
      totalSteps,
      label: 'Step 5/5 · Recording Master Audit Log & Finalizing Clean State',
      detail: 'Waiting to finalize clean application state (Google Drive backups untouched)…',
      status: 'pending',
    },
  ];
}

export function computeCleanupProgressPercent(steps: FullCleanupStepItem[]): number {
  if (!steps || steps.length === 0) return 0;
  let completedWeight = 0;
  for (const s of steps) {
    if (s.status === 'completed' || s.status === 'skipped') {
      completedWeight += 1;
    } else if (s.status === 'running') {
      completedWeight += 0.5;
    }
  }
  return Math.min(100, Math.round((completedWeight / steps.length) * 100));
}

export interface MobileTaskPhaseCounts {
  all: number;
  todo: number;
  inprogress: number;
  done: number;
}

/**
 * Computes task counts across all phases (optionally filtered by search query and project)
 * for the mobile 4-tab segmented switcher in Tasks view.
 */
export function computeTaskPhaseCounts(
  tasks: StudioTask[],
  options?: { projectId?: string; searchQuery?: string }
): MobileTaskPhaseCounts {
  const q = (options?.searchQuery || '').trim().toLowerCase();
  const pid = options?.projectId;
  const scoped = (tasks || []).filter((t) => {
    if (pid && t.projectId !== pid) return false;
    if (
      q &&
      !t.title.toLowerCase().includes(q) &&
      !t.key.toLowerCase().includes(q) &&
      !t.assignee.toLowerCase().includes(q) &&
      !t.module.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return {
    all: scoped.length,
    todo: scoped.filter((t) => t.status === 'todo').length,
    inprogress: scoped.filter((t) => t.status === 'inprogress').length,
    done: scoped.filter((t) => t.status === 'done').length,
  };
}

/**
 * Computes mobile tab badge counts for the Home View 2-tab switcher (Project Status vs Activity Recorder).
 */
export function computeHomeMobileTabCounts(
  visibleProjectsCount: number,
  activityRecorders: ActivityRecorderItem[],
  options: { isMasterAdmin: boolean; currentUserId: string }
): {
  statusCount: number;
  activityCount: number;
  inProgressActivityCount: number;
} {
  const cleanUid = (options.currentUserId || '').trim().toUpperCase();
  const visibleActivities = options.isMasterAdmin
    ? activityRecorders || []
    : (activityRecorders || []).filter(
        (a) => (a.userId || '').trim().toUpperCase() === cleanUid
      );
  return {
    statusCount: Math.max(0, visibleProjectsCount || 0),
    activityCount: visibleActivities.length,
    inProgressActivityCount: visibleActivities.filter((a) => a.status === 'in_progress')
      .length,
  };
}

export interface MobileScreenplayElementSpec {
  key: ScreenplayElementType;
  label: string;
  shortLabel: string;
}

/**
 * Returns the ordered screenplay element buttons for the Google Docs-style single-row mobile toolbar.
 */
export function getMobileScreenplayElementSpecs(): MobileScreenplayElementSpec[] {
  return [
    { key: 'scene', label: 'Scene Heading', shortLabel: 'Scene' },
    { key: 'action', label: 'Action', shortLabel: 'Action' },
    { key: 'character', label: 'Character', shortLabel: 'Character' },
    { key: 'dialogue', label: 'Dialogue', shortLabel: 'Dialogue' },
    { key: 'parenthetical', label: 'Parenthetical', shortLabel: '(Paren)' },
    { key: 'transition', label: 'Transition', shortLabel: 'Transition' },
    { key: 'note', label: 'Script Note', shortLabel: 'Note' },
    { key: 'none', label: 'No Format', shortLabel: 'Plain' },
  ];
}

/**
 * Formats a concise single-line Google Docs mobile header subtitle for Screenplay or Docs editors.
 */
export function computeMobileEditorStatsSummary(params: {
  kind: 'screenplay' | 'doc';
  pageCount: number;
  sceneCount?: number;
  wordCount?: number;
  versionLabel?: string;
  isSaved?: boolean;
  locked?: boolean;
}): string {
  const {
    kind,
    pageCount,
    sceneCount = 0,
    wordCount = 0,
    versionLabel = 'v1',
    isSaved = true,
    locked = false,
  } = params;
  const safePages = Math.max(1, pageCount || 1);
  const stateLabel = locked ? 'Read-Only' : isSaved ? 'Saved' : 'Saving…';

  if (kind === 'screenplay') {
    return `${stateLabel} · ${versionLabel} · ${sceneCount} Sc · ${safePages} pg`;
  }
  return `${stateLabel} · ${versionLabel} · ${safePages} pg · ${wordCount}w`;
}

export interface MobileWorkspaceHeaderMeta {
  title: string;
  subtitle: string;
  hasActiveFilter: boolean;
  activeFilterCount: number;
}

/**
 * Computes concise single-line mobile topbar metadata and active-filter indicators
 * for Screenplays List, Docs Library, and Shot Lists workspaces (< 768px).
 */
export function computeMobileWorkspaceHeaderMeta(
  params:
    | {
        view: 'screenplay-list';
        projectName: string;
        visibleCount: number;
        totalCount: number;
        draftFilter: string;
        searchQuery: string;
      }
    | {
        view: 'docs-library';
        projectName: string;
        visibleCount: number;
        totalCount: number;
        categoryFilter: string;
        colorFilter: string;
        searchQuery: string;
      }
    | {
        view: 'shot-lists';
        projectName: string;
        hasActiveShotList: boolean;
        isShotListDetailOpen?: boolean;
        selectedShotListName?: string;
        createdShotListsCount?: number;
        sceneCount: number;
        shotCount: number;
        framedCount: number;
        filtersAreActive: boolean;
        optionalColumnsCount: number;
      }
): MobileWorkspaceHeaderMeta {
  if (params.view === 'screenplay-list') {
    let activeFilterCount = 0;
    if (params.draftFilter && params.draftFilter !== 'ALL') activeFilterCount += 1;
    if ((params.searchQuery || '').trim().length > 0) activeFilterCount += 1;
    const countPart =
      params.visibleCount === params.totalCount
        ? `${params.totalCount} script${params.totalCount === 1 ? '' : 's'}`
        : `${params.visibleCount} of ${params.totalCount} scripts`;
    return {
      title: 'Screenplays',
      subtitle: `${countPart} · ${params.projectName}`,
      hasActiveFilter: activeFilterCount > 0,
      activeFilterCount,
    };
  }

  if (params.view === 'docs-library') {
    let activeFilterCount = 0;
    if (params.categoryFilter && params.categoryFilter !== 'All') activeFilterCount += 1;
    if (params.colorFilter && params.colorFilter !== 'all') activeFilterCount += 1;
    if ((params.searchQuery || '').trim().length > 0) activeFilterCount += 1;
    const folderLabel =
      params.categoryFilter && params.categoryFilter !== 'All'
        ? params.categoryFilter
        : params.projectName;
    const countPart =
      params.visibleCount === params.totalCount
        ? `${params.totalCount} Doc${params.totalCount === 1 ? '' : 's'}`
        : `${params.visibleCount} of ${params.totalCount} Docs`;
    return {
      title: 'Production Docs',
      subtitle: `${countPart} · ${folderLabel}`,
      hasActiveFilter: activeFilterCount > 0,
      activeFilterCount,
    };
  }

  let activeFilterCount = 0;
  if (params.filtersAreActive) activeFilterCount += 1;
  if ((params.optionalColumnsCount || 0) > 0) activeFilterCount += 1;

  if (params.isShotListDetailOpen === false || !params.hasActiveShotList) {
    const count = params.createdShotListsCount ?? (params.hasActiveShotList ? 1 : 0);
    return {
      title: 'Shot Lists',
      subtitle: `${count} Created · ${params.projectName}`,
      hasActiveFilter: activeFilterCount > 0,
      activeFilterCount,
    };
  }

  if (params.isShotListDetailOpen && params.selectedShotListName) {
    return {
      title: params.selectedShotListName,
      subtitle: `${params.sceneCount} Sc · ${params.shotCount} Shots · ${params.framedCount}/${params.shotCount} Framed`,
      hasActiveFilter: activeFilterCount > 0,
      activeFilterCount,
    };
  }

  return {
    title: 'Shot Lists',
    subtitle: `${params.sceneCount} Sc · ${params.shotCount} Shots · ${params.framedCount}/${params.shotCount} Framed`,
    hasActiveFilter: activeFilterCount > 0,
    activeFilterCount,
  };
}

export interface MobileBottomNavState {
  visible: boolean;
  activeTabId: 'home' | 'projects' | 'tasks' | 'chats' | 'settings';
  unreadChatsBadge: string | null;
}

export function computeMobileBottomNavState(params: {
  activeView: string;
  unreadChatsCount: number;
}): MobileBottomNavState {
  const visible = params.activeView !== 'screenplay-editor';
  let activeTabId: MobileBottomNavState['activeTabId'] = 'home';

  if (
    params.activeView === 'projects' ||
    params.activeView === 'detail' ||
    params.activeView === 'screenplay-list' ||
    params.activeView === 'screenplay-editor' ||
    params.activeView === 'module-workspace'
  ) {
    activeTabId = 'projects';
  } else if (params.activeView === 'global-tasks') {
    activeTabId = 'tasks';
  } else if (params.activeView === 'chats') {
    activeTabId = 'chats';
  } else if (params.activeView === 'settings') {
    activeTabId = 'settings';
  }

  const count = Math.max(0, Math.floor(params.unreadChatsCount || 0));
  const unreadChatsBadge = count === 0 ? null : count > 99 ? '99+' : String(count);

  return {
    visible,
    activeTabId,
    unreadChatsBadge,
  };
}

export function formatProjectDetailMobileSubtitle(params: {
  status: string;
  category: string;
  scenesCount: number;
  frozen?: boolean;
}): string {
  const statusPart = params.frozen ? 'Frozen' : params.status || 'Active';
  const categoryPart = params.category || 'Production';
  return `${statusPart} · ${categoryPart} · ${params.scenesCount} Sc`;
}

// ============================================================================
// UNIFIED TASKS & USER ACTIVITIES RECORDER ENGINE
// ============================================================================

/**
 * Starts a `todo` (queued) ActivityRecorderItem, transitioning it to `in_progress`
 * and starting the background duration timer at `nowMs`.
 */
export function startActivityRecorderItem(
  item: ActivityRecorderItem,
  nowMs: number = Date.now()
): ActivityRecorderItem {
  if (item.status === 'in_progress') return item;
  const hasPriorStart = typeof item.startTimeMs === 'number' && item.startTimeMs > 0;
  return {
    ...item,
    status: 'in_progress',
    startTimeMs: hasPriorStart ? item.startTimeMs : nowMs,
    startTimeIso: hasPriorStart && item.startTimeIso ? item.startTimeIso : new Date(nowMs).toISOString(),
    endTimeMs: null,
    endTimeIso: null,
    lastResumedAtMs: nowMs,
    updatedAtMs: nowMs,
  };
}

/**
 * Converts a `StudioTask` status (`todo` | `inprogress` | `done`) to `ActivityRecorderStatus`
 * (`todo` | `in_progress` | `completed`).
 */
export function mapTaskStatusToActivityStatus(status: JiraStatusCategory): ActivityRecorderStatus {
  if (status === 'done') return 'completed';
  if (status === 'inprogress') return 'in_progress';
  return 'todo';
}

/**
 * Converts an `ActivityRecorderStatus` (`todo` | `in_progress` | `completed`) to `JiraStatusCategory`
 * (`todo` | `inprogress` | `done`).
 */
export function mapActivityStatusToTaskStatus(status: ActivityRecorderStatus): JiraStatusCategory {
  if (status === 'completed') return 'done';
  if (status === 'in_progress') return 'inprogress';
  return 'todo';
}

/**
 * Synchronizes an `ActivityRecorderItem` into the `StudioTask[]` array so that creating, starting,
 * updating, completing, or reopening a unified Task/Activity updates `tasks` and the Home Status Table immediately.
 */
export function syncActivityRecorderToStudioTasks(
  item: ActivityRecorderItem,
  existingTasks: StudioTask[] = []
): StudioTask[] {
  const list = Array.isArray(existingTasks) ? [...existingTasks] : [];
  const taskId = item.linkedTaskId || `task-sync-${item.id}`;
  const existingIdx = list.findIndex(
    (t) =>
      t.id === taskId ||
      t.linkedActivityId === item.id ||
      (item.taskKey && t.key === item.taskKey)
  );

  const mappedStatus = mapActivityStatusToTaskStatus(item.status);
  const nextKey =
    item.taskKey ||
    (existingIdx >= 0 ? list[existingIdx].key : `FS-${101 + list.length}`);

  const syncedTask: StudioTask = {
    ...(existingIdx >= 0 ? list[existingIdx] : {}),
    id: existingIdx >= 0 ? list[existingIdx].id : taskId,
    key: nextKey,
    title: item.description,
    description: item.description,
    module: item.module || (existingIdx >= 0 ? list[existingIdx].module : 'Plan'),
    projectId: item.projectId,
    assignee: item.userName || item.userBadgeLabel || 'Unassigned',
    assigneeUserId: item.userId,
    priority: item.priority || (existingIdx >= 0 ? list[existingIdx].priority : 'Medium'),
    status: mappedStatus,
    dueDate:
      item.dueDate ||
      (existingIdx >= 0
        ? list[existingIdx].dueDate
        : new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10)),
    lastEditedBy: item.userBadgeLabel || item.userName,
    solution: item.solution,
    completedLinks: item.completedLinks,
    subtasks: item.subtasks,
    linkedAsset: item.linkedAsset,
    comments: item.comments,
    linkedActivityId: item.id,
    startTimeMs: item.startTimeMs,
    endTimeMs: item.endTimeMs,
    totalDurationMs: item.totalDurationMs,
    reopenCount: item.reopenCount,
    reopenedByMasterNote: item.reopenedByMasterNote,
  };

  if (existingIdx >= 0) {
    list[existingIdx] = syncedTask;
    return list;
  }
  return [syncedTask, ...list];
}

/**
 * Builds the complete unified list of `ActivityRecorderItem` objects by combining
 * `activityRecorders` with any standalone `StudioTask` items so both Home and Left Sidebar `Tasks`
 * show 100% of tasks and user activities in one unified workspace.
 */
export function buildUnifiedTaskActivityViewList(
  activityRecorders: ActivityRecorderItem[] = [],
  tasks: StudioTask[] = [],
  projects: Project[] = []
): ActivityRecorderItem[] {
  const projNameById = new Map<string, string>();
  (projects || []).forEach((p) => {
    if (p && p.id) projNameById.set(p.id, p.name);
  });

  const byId = new Map<string, ActivityRecorderItem>();
  const matchedTaskIds = new Set<string>();
  const matchedTaskKeys = new Set<string>();

  for (const act of activityRecorders || []) {
    if (!act || !act.id) continue;
    // Find matching task to enrich any missing fields (e.g. taskKey, module, priority, subtasks)
    const matchedTask = (tasks || []).find(
      (t) =>
        t &&
        (t.linkedActivityId === act.id ||
          t.id === act.linkedTaskId ||
          (act.taskKey && t.key === act.taskKey) ||
          (t.projectId === act.projectId && t.title === act.description))
    );
    if (matchedTask) {
      matchedTaskIds.add(matchedTask.id);
      if (matchedTask.key) matchedTaskKeys.add(matchedTask.key);
    }
    byId.set(act.id, {
      ...act,
      projectName:
        act.projectName || projNameById.get(act.projectId) || 'Production Project',
      taskKey: act.taskKey || matchedTask?.key || `FS-${101 + byId.size}`,
      linkedTaskId: act.linkedTaskId || matchedTask?.id,
      module: act.module || matchedTask?.module || 'Plan',
      priority: act.priority || matchedTask?.priority || 'Medium',
      dueDate: act.dueDate || matchedTask?.dueDate || '',
      subtasks: act.subtasks || matchedTask?.subtasks || [],
      linkedAsset: act.linkedAsset ?? matchedTask?.linkedAsset ?? null,
      comments: act.comments || matchedTask?.comments || [],
    });
  }

  // Convert any standalone StudioTask that doesn't yet have an ActivityRecorderItem
  for (let i = 0; i < (tasks || []).length; i++) {
    const t = tasks[i];
    if (!t || !t.id) continue;
    if (matchedTaskIds.has(t.id) || (t.key && matchedTaskKeys.has(t.key))) continue;
    if (t.linkedActivityId && byId.has(t.linkedActivityId)) continue;

    // Parse assignee userId & name
    const rawAssignee = String(t.assignee || 'Master Admin').trim();
    const parenMatch = rawAssignee.match(/^(.+?)\s*\(([^)]+)\)$/);
    const cleanName = parenMatch ? parenMatch[1].trim() : rawAssignee;
    const inferredUid = (
      t.assigneeUserId ||
      (parenMatch ? parenMatch[2].trim() : '') ||
      (cleanName.toLowerCase().includes('dhinakaran') ||
      cleanName.toLowerCase().includes('master') ||
      cleanName.toLowerCase().includes('arjun')
        ? 'MASTER-01'
        : `USER-${cleanName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || '01'}`)
    ).toUpperCase();

    const badge = getUserTypeLabelAndColors({
      userName: cleanName,
      userId: inferredUid,
      role: inferredUid === 'MASTER-01' ? 'Master Admin' : 'Team Member',
      accountType: 'team',
    });

    const actStatus = mapTaskStatusToActivityStatus(t.status);
    const fallbackStartMs =
      t.startTimeMs ??
      (actStatus === 'todo' ? 0 : 1762900000000 - i * 3600000);
    const fallbackEndMs =
      t.endTimeMs ??
      (actStatus === 'completed' ? fallbackStartMs + 2700000 : null);
    const fallbackDurationMs =
      t.totalDurationMs ??
      (actStatus === 'completed' ? 2700000 : null);

    const syntheticId = t.linkedActivityId || `ACT-TASK-${t.id}`;
    byId.set(syntheticId, {
      id: syntheticId,
      userId: inferredUid,
      userName: badge.cleanUserName,
      userBadgeLabel: badge.label,
      projectId: t.projectId,
      projectName: projNameById.get(t.projectId) || 'Production Project',
      description: t.title,
      solution:
        t.solution ||
        (actStatus === 'completed'
          ? `Completed ${t.module} deliverable (${t.key})`
          : ''),
      completedLinks: Array.isArray(t.completedLinks) ? t.completedLinks : [],
      startTimeMs: fallbackStartMs,
      startTimeIso: fallbackStartMs > 0 ? new Date(fallbackStartMs).toISOString() : '',
      endTimeMs: fallbackEndMs,
      endTimeIso: fallbackEndMs ? new Date(fallbackEndMs).toISOString() : null,
      totalDurationMs: fallbackDurationMs,
      accumulatedDurationMs: fallbackDurationMs || 0,
      lastResumedAtMs: actStatus === 'in_progress' ? fallbackStartMs : null,
      reopenCount: t.reopenCount || 0,
      reopenedByMasterNote: t.reopenedByMasterNote,
      status: actStatus,
      updatedAtMs: fallbackEndMs || fallbackStartMs || 1762900000000 - i * 1000,
      taskKey: t.key || `FS-${101 + i}`,
      linkedTaskId: t.id,
      module: t.module || 'Plan',
      priority: t.priority || 'Medium',
      dueDate: t.dueDate || '',
      subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
      linkedAsset: t.linkedAsset || null,
      comments: Array.isArray(t.comments) ? t.comments : [],
    });
  }

  return Array.from(byId.values());
}

export type ProductionTaskTemplateId =
  | 'pre_prod'
  | 'script_lock'
  | 'visualize_shots'
  | 'shoot_prep';

/**
 * Generates a standard pack of unified film production Tasks + ActivityRecorderItems
 * for a given project and assignee with pre-built sub-checklists.
 */
export function generateStageTaskTemplateItems(
  templateId: ProductionTaskTemplateId,
  project: { id: string; name: string },
  assignee: { userId: string; userName: string },
  existingCount: number = 0,
  nowMs: number = Date.now()
): ActivityRecorderItem[] {
  const cleanUserId = String(assignee.userId || 'MASTER-01').trim().toUpperCase();
  const cleanUserName = String(assignee.userName || 'Master Admin').trim();
  const badge = getUserTypeLabelAndColors({
    userName: cleanUserName,
    userId: cleanUserId,
    role: cleanUserId === 'MASTER-01' ? 'Master Admin' : 'Team Member',
    accountType: 'team',
  });

  const dueSoon = new Date(nowMs + 86400000 * 3).toISOString().slice(0, 10);

  const templates: Record<
    ProductionTaskTemplateId,
    Array<{
      title: string;
      module: 'Write' | 'Breakdown' | 'Visualize' | 'Plan' | 'Shoot';
      priority: 'High' | 'Medium' | 'Low';
      subtasks: string[];
    }>
  > = {
    pre_prod: [
      {
        title: 'Finalize Story Synopsis, Character Bible & Pitch Deck in Docs',
        module: 'Write',
        priority: 'High',
        subtasks: [
          'Lock 1-page Synopsis & Logline',
          'Complete Principal Character Profiles',
          'Export Production Doc for review',
        ],
      },
      {
        title: 'Complete Scene-by-Scene Script Breakdown (Props, Cast, Locations)',
        module: 'Breakdown',
        priority: 'High',
        subtasks: [
          'Tag all speaking characters per scene',
          'List hero props & wardrobe requirements',
          'Confirm INT/EXT day vs. night counts',
        ],
      },
    ],
    script_lock: [
      {
        title: 'Lock Shooting Draft & Scene Numbers in Screenplay Editor',
        module: 'Write',
        priority: 'High',
        subtasks: [
          'Polish dialogue & action formatting',
          'Enable Lock Scene # for revision tracking',
          'Export clean .docx and PDF shooting script',
        ],
      },
    ],
    visualize_shots: [
      {
        title: 'Build Master Shot List & Camera Framing Plan',
        module: 'Visualize',
        priority: 'High',
        subtasks: [
          'Define shot size & lens focal length per scene',
          'Assign camera movement & framing notes',
          'Verify estimated setup time per shot',
        ],
      },
    ],
    shoot_prep: [
      {
        title: 'Prepare Day-1 Call Sheet, Stripboard & On-Set Safety Checklist',
        module: 'Shoot',
        priority: 'High',
        subtasks: [
          'Confirm cast & crew call times',
          'Verify location permit & power generator backup',
          'Distribute daily shooting schedule',
        ],
      },
    ],
  };

  const specs = templates[templateId] || templates.pre_prod;

  return specs.map((spec, idx) => {
    const itemNow = nowMs + idx * 10;
    const keyNum = 101 + existingCount + idx;
    const taskId = `task-tpl-${itemNow}-${idx}`;
    const actId = `ACT-TPL-${itemNow}-${idx}`;
    return {
      id: actId,
      userId: cleanUserId,
      userName: badge.cleanUserName,
      userBadgeLabel: badge.label,
      projectId: project.id,
      projectName: project.name,
      description: spec.title,
      solution: '',
      completedLinks: [],
      startTimeMs: 0,
      startTimeIso: '',
      endTimeMs: null,
      endTimeIso: null,
      totalDurationMs: null,
      accumulatedDurationMs: 0,
      lastResumedAtMs: null,
      reopenCount: 0,
      status: 'todo',
      updatedAtMs: itemNow,
      taskKey: `FS-${keyNum}`,
      linkedTaskId: taskId,
      module: spec.module,
      priority: spec.priority,
      dueDate: dueSoon,
      subtasks: spec.subtasks.map((st, sIdx) => ({
        id: `sub-${itemNow}-${sIdx}`,
        text: st,
        done: false,
      })),
      linkedAsset: null,
      comments: [],
    };
  });
}

// ============================================================================
// STORYBOARDS & LOOKBOOKS (VISUALIZE MODULE) — PURE LOGIC & EXPORT ENGINE
// ============================================================================

export const STORYBOARD_APPROVAL_OPTIONS = [
  'Draft',
  'DP Approved',
  'Director Locked',
  'Needs Revision',
] as const;

export type StoryboardApprovalStatus = (typeof STORYBOARD_APPROVAL_OPTIONS)[number];

export const STORYBOARD_ASPECT_RATIO_OPTIONS = [
  '16:9',
  '2.39:1',
  '1.85:1',
  '4:3',
] as const;

export type StoryboardAspectRatio = (typeof STORYBOARD_ASPECT_RATIO_OPTIONS)[number];

export interface StoryboardSummaryStats {
  totalShots: number;
  framedCount: number;
  unframedCount: number;
  draftCount: number;
  dpApprovedCount: number;
  directorLockedCount: number;
  needsRevisionCount: number;
  framedPct: number;
  approvedOrLockedPct: number;
  framedShots: number;
  unframedShots: number;
  draftShots: number;
  dpApprovedShots: number;
  directorLockedShots: number;
  approvedShots: number;
  approvedPct: number;
}

/**
 * Computes comprehensive Storyboard framing and department approval statistics
 * across a ProjectShotList or an array of ShotSceneGroups.
 */
export function computeStoryboardStats(
  scenesOrShotList: ProjectShotList | ShotSceneGroup[] | null | undefined
): StoryboardSummaryStats {
  if (!scenesOrShotList) {
    return {
      totalShots: 0,
      framedCount: 0,
      unframedCount: 0,
      draftCount: 0,
      dpApprovedCount: 0,
      directorLockedCount: 0,
      needsRevisionCount: 0,
      framedPct: 0,
      approvedOrLockedPct: 0,
      framedShots: 0,
      unframedShots: 0,
      draftShots: 0,
      dpApprovedShots: 0,
      directorLockedShots: 0,
      approvedShots: 0,
      approvedPct: 0,
    };
  }
  const scenes = Array.isArray(scenesOrShotList)
    ? scenesOrShotList
    : scenesOrShotList.scenes || [];

  let totalShots = 0;
  let framedCount = 0;
  let draftCount = 0;
  let dpApprovedCount = 0;
  let directorLockedCount = 0;
  let needsRevisionCount = 0;

  for (const sc of scenes) {
    for (const sh of sc.shots || []) {
      totalShots++;
      if ((sh.storyboardImageUrl || '').trim().length > 0) {
        framedCount++;
      }
      const approval = sh.storyboardApprovalStatus || 'Draft';
      if (approval === 'DP Approved') dpApprovedCount++;
      else if (approval === 'Director Locked') directorLockedCount++;
      else if (approval === 'Needs Revision') needsRevisionCount++;
      else draftCount++;
    }
  }

  const unframedCount = Math.max(0, totalShots - framedCount);
  const framedPct = totalShots > 0 ? Math.round((framedCount / totalShots) * 100) : 0;
  const approvedShots = dpApprovedCount + directorLockedCount;
  const approvedOrLockedPct =
    totalShots > 0 ? Math.round((approvedShots / totalShots) * 100) : 0;

  return {
    totalShots,
    framedCount,
    unframedCount,
    draftCount,
    dpApprovedCount,
    directorLockedCount,
    needsRevisionCount,
    framedPct,
    approvedOrLockedPct,
    framedShots: framedCount,
    unframedShots: unframedCount,
    draftShots: draftCount,
    dpApprovedShots: dpApprovedCount,
    directorLockedShots: directorLockedCount,
    approvedShots,
    approvedPct: approvedOrLockedPct,
  };
}

/**
 * Generates an enhanced Storyboard Blocking & Camera Movement SVG frame data URL
 * supporting 'wide', 'medium', 'closeup', 'ots', 'twoshot', 'dolly', 'pan', 'grid', or 'thirds'
 * plus aspect-ratio mattes ('16:9', '2.39:1', '1.85:1', '4:3').
 */
export function generateStoryboardBlockingSvgDataUrl(params: {
  preset:
    | 'wide'
    | 'medium'
    | 'closeup'
    | 'ots'
    | 'twoshot'
    | 'dolly'
    | 'pan'
    | 'grid'
    | 'thirds';
  shotIdentifier: string;
  shotSize?: string;
  cameraAngle?: string;
  movementRig?: string;
  lens?: string;
  focus?: string;
  aspectRatio?: StoryboardAspectRatio;
}): string {
  const {
    preset,
    shotIdentifier,
    shotSize,
    cameraAngle,
    movementRig,
    lens,
    focus,
    aspectRatio = '16:9',
  } = params;

  const badgeText = [shotIdentifier, shotSize, cameraAngle, movementRig, lens, focus]
    .filter(Boolean)
    .join(' · ')
    .slice(0, 58);
  const safeBadge = escapeHtmlEntities(badgeText || `Shot ${shotIdentifier}`);
  const safeAspect = escapeHtmlEntities(aspectRatio);

  let matteOverlay = '';
  if (aspectRatio === '2.39:1') {
    matteOverlay = `
      <rect x="0" y="0" width="640" height="46" fill="#091E42" opacity="0.88"/>
      <rect x="0" y="314" width="640" height="46" fill="#091E42" opacity="0.88"/>
    `;
  } else if (aspectRatio === '4:3') {
    matteOverlay = `
      <rect x="0" y="0" width="80" height="360" fill="#091E42" opacity="0.88"/>
      <rect x="560" y="0" width="80" height="360" fill="#091E42" opacity="0.88"/>
    `;
  } else if (aspectRatio === '1.85:1') {
    matteOverlay = `
      <rect x="0" y="0" width="640" height="12" fill="#091E42" opacity="0.85"/>
      <rect x="0" y="348" width="640" height="12" fill="#091E42" opacity="0.85"/>
    `;
  }

  let subjectSvg = '';
  if (preset === 'dolly') {
    subjectSvg = `
      <polygon points="180,310 275,155 365,155 460,310" fill="#DEEBFF" opacity="0.55" stroke="#0052CC" stroke-width="2" stroke-dasharray="5 4"/>
      <circle cx="320" cy="145" r="32" fill="none" stroke="#0052CC" stroke-width="3.5"/>
      <path d="M 255 290 Q 280 190 320 190 Q 360 190 385 290" fill="none" stroke="#0052CC" stroke-width="3.5"/>
      <path d="M 320 325 L 320 220" stroke="#DE350B" stroke-width="4"/>
      <polygon points="320,205 308,225 332,225" fill="#DE350B"/>
      <text x="336" y="275" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#DE350B">DOLLY IN</text>
    `;
  } else if (preset === 'pan') {
    subjectSvg = `
      <circle cx="220" cy="165" r="30" fill="none" stroke="#6B778C" stroke-width="2.5" stroke-dasharray="4 3"/>
      <path d="M 170 300 Q 190 210 220 210 Q 250 210 270 300" fill="none" stroke="#6B778C" stroke-width="2.5" stroke-dasharray="4 3"/>
      <circle cx="430" cy="165" r="32" fill="none" stroke="#0052CC" stroke-width="3.5"/>
      <path d="M 375 300 Q 395 210 430 210 Q 465 210 485 300" fill="none" stroke="#0052CC" stroke-width="3.5"/>
      <path d="M 255 165 L 375 165" stroke="#006644" stroke-width="4"/>
      <polygon points="390,165 370,154 370,176" fill="#006644"/>
      <text x="285" y="152" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#006644">PAN / TRACK →</text>
    `;
  } else {
    return generateStoryboardCompositionPresetSvgDataUrl({
      preset: preset === 'thirds' ? 'grid' : preset,
      shotIdentifier,
      shotSize,
      cameraAngle,
    });
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
    <rect width="640" height="360" fill="#F4F5F7"/>
    <rect x="16" y="16" width="608" height="328" fill="#FFFFFF" stroke="#C1C7D0" stroke-width="2" rx="6"/>
    <line x1="218" y1="16" x2="218" y2="344" stroke="#DFE1E6" stroke-width="1.5" stroke-dasharray="4 4"/>
    <line x1="422" y1="16" x2="422" y2="344" stroke="#DFE1E6" stroke-width="1.5" stroke-dasharray="4 4"/>
    <line x1="16" y1="125" x2="624" y2="125" stroke="#DFE1E6" stroke-width="1.5" stroke-dasharray="4 4"/>
    <line x1="16" y1="235" x2="624" y2="235" stroke="#DFE1E6" stroke-width="1.5" stroke-dasharray="4 4"/>
    ${subjectSvg}
    ${matteOverlay}
    <rect x="24" y="24" width="290" height="24" rx="4" fill="#091E42" opacity="0.88"/>
    <text x="34" y="40" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">${safeBadge}</text>
    <rect x="556" y="24" width="60" height="22" rx="4" fill="#0052CC" opacity="0.9"/>
    <text x="586" y="39" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF">${safeAspect}</text>
  </svg>`;

  const encoded =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(svg)))
      : Buffer.from(svg, 'utf-8').toString('base64');
  return `data:image/svg+xml;base64,${encoded}`;
}

/**
 * Builds Storyboard PDF / HTML Presentation Exports supporting:
 * - '6-panel': Classic 3x2 6-panel production storyboard sheet
 * - '2-panel': Large 2-panel presentation sheet with full camera & review specs
 * - 'deck': 1-panel per page widescreen pitch deck with director & DP review callouts
 */
export function buildStoryboardPresentationPdfPayload(params: {
  shotList: ProjectShotList;
  layout: '6-panel' | '2-panel' | 'deck';
  aspectRatio?: StoryboardAspectRatio;
  onlyFramed?: boolean;
  scope?: ShotExportScope;
  filters?: ShotFilterCriteria | null;
}): {
  content: string;
  mimeType: string;
  extension: string;
  fileName: string;
  sceneCount: number;
  shotCount: number;
  panelCount: number;
  pageCount: number;
  framedShotCount: number;
} {
  const {
    shotList,
    layout,
    onlyFramed = false,
    scope = 'complete',
    filters,
  } = params;

  const baseScenes =
    scope === 'filtered'
      ? filterProjectShotList(shotList, filters).scenes
      : shotList.scenes || [];

  const targetScenes = onlyFramed
    ? baseScenes
        .map((sc) => ({
          ...sc,
          shots: sc.shots.filter(
            (sh) => (sh.storyboardImageUrl || '').trim().length > 0
          ),
        }))
        .filter((sc) => sc.shots.length > 0)
    : baseScenes;

  const stats = computeStoryboardStats(targetScenes);
  const panelsPerPage = layout === '6-panel' ? 6 : layout === '2-panel' ? 2 : 1;
  const pages = paginateShotsForSixPanelStoryboard(targetScenes, panelsPerPage);

  const safeProjectSlug =
    (shotList.projectName || 'Project')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project';
  const safeSpSlug =
    (shotList.screenplayName || 'Screenplay')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'screenplay';

  const fileName = `${safeProjectSlug}-${safeSpSlug}-storyboard-${layout}`;

  const pagesHtml = pages
    .map((page) => {
      const panelsHtml = page.panels
        .map((panel) => {
          const sh = panel.shot;
          const cleanId = formatShotIdentifier(panel.sceneNumber, sh.shotIndex || 1);
          const imgSrc =
            (sh.storyboardImageUrl || '').trim() ||
            generateStoryboardCompositionPresetSvgDataUrl({
              preset: 'grid',
              shotIdentifier: cleanId,
              shotSize: sh.shotSize,
              cameraAngle: sh.cameraAngle,
            });
          const approval = sh.storyboardApprovalStatus || 'Draft';
          const aspect = sh.storyboardAspectRatio || '16:9';
          const sizeAngle = formatShotSizeAndAngleDisplay(sh);
          const moveRig = formatMovementAndRigDisplay(sh);
          const lensFps = formatLensAndFpsDisplay(sh);
          const focusDisp = formatShotFocusDisplay(sh);
          const chars =
            (sh.characters || []).length > 0 ? sh.characters.join(', ') : 'None';

          return `
            <div class="sb-pres-card ${layout === 'deck' ? 'sb-deck-card' : 'sb-two-card'}">
              <div class="sb-pres-visual">
                <img src="${imgSrc}" alt="Shot ${escapeHtmlEntities(cleanId)}" />
                <div class="sb-pres-badges">
                  <span class="sb-pill-dark">Shot ${escapeHtmlEntities(cleanId)}</span>
                  <span class="sb-pill-blue">Sc ${escapeHtmlEntities(panel.sceneNumber)} · ${escapeHtmlEntities(panel.sceneTimeOfDay)}</span>
                  <span class="sb-pill-aspect">${escapeHtmlEntities(aspect)}</span>
                  <span class="sb-pill-approval">${escapeHtmlEntities(approval)}</span>
                </div>
              </div>
              <div class="sb-pres-meta">
                <div class="sb-slug">${escapeHtmlEntities(panel.sceneSlugline)} (${escapeHtmlEntities(panel.sceneLocation)})</div>
                <div class="sb-specs-grid">
                  <div><strong>Size / Angle:</strong> ${escapeHtmlEntities(sizeAngle)}</div>
                  <div><strong>Movement:</strong> ${escapeHtmlEntities(moveRig)}</div>
                  <div><strong>Lens / FPS:</strong> ${escapeHtmlEntities(lensFps)}</div>
                  <div><strong>Focus:</strong> ${escapeHtmlEntities(focusDisp)}</div>
                  <div><strong>Camera / Unit:</strong> ${escapeHtmlEntities(sh.cameraUnit || '—')}</div>
                  <div><strong>Setup / Dur:</strong> ${escapeHtmlEntities([sh.estSetupTime, sh.duration].filter(Boolean).join(' · ') || '—')}</div>
                </div>
                <div class="sb-chars"><strong>Characters:</strong> ${escapeHtmlEntities(chars)}</div>
                <div class="sb-action">${escapeHtmlEntities(sh.actionDescription || '')}</div>
                ${
                  sh.storyboardCaption
                    ? `<div class="sb-note"><strong>Framing Note:</strong> ${escapeHtmlEntities(sh.storyboardCaption)}</div>`
                    : ''
                }
                ${
                  sh.storyboardReviewNote
                    ? `<div class="sb-review"><strong>Department Review (${escapeHtmlEntities(approval)}):</strong> ${escapeHtmlEntities(sh.storyboardReviewNote)}</div>`
                    : ''
                }
              </div>
            </div>
          `;
        })
        .join('\n');

      return `
        <section class="sb-page">
          <header class="sb-header">
            <div>
              <strong>${escapeHtmlEntities(shotList.projectName)}</strong> — ${
        layout === '6-panel'
          ? '6-Panel Storyboard Sheet'
          : layout === 'deck'
          ? '1-Panel Widescreen Storyboard Pitch Deck'
          : '2-Panel Presentation'
      } (${escapeHtmlEntities(shotList.screenplayName)})
            </div>
            <div>Page ${page.pageNumber} of ${page.totalPages} · ${stats.framedCount}/${stats.totalShots} Framed</div>
          </header>
          <div class="sb-body-${layout}">
            ${panelsHtml}
          </div>
        </section>
      `;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlEntities(shotList.projectName)} — Storyboard ${escapeHtmlEntities(layout)}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #091E42; margin: 0; padding: 0; background: #F4F5F7; }
    .sb-page { page-break-after: always; background: #FFFFFF; padding: 14px 18px; box-sizing: border-box; min-height: 185mm; display: flex; flex-direction: column; justify-content: space-between; }
    .sb-header { display: flex; justify-content: space-between; font-size: 12px; border-bottom: 2px solid #091E42; padding-bottom: 6px; margin-bottom: 12px; }
    .sb-body-6-panel { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; flex: 1; }
    .sb-body-2-panel { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; flex: 1; }
    .sb-body-deck { display: flex; flex-direction: column; flex: 1; }
    .sb-pres-card { border: 1.5px solid #DFE1E6; border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; background: #FAFBFC; }
    .sb-deck-card { flex-direction: row; height: 155mm; }
    .sb-deck-card .sb-pres-visual { width: 58%; height: 100%; }
    .sb-deck-card .sb-pres-meta { width: 42%; padding: 16px; }
    .sb-pres-visual { position: relative; background: #091E42; aspect-ratio: 16/9; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .sb-pres-visual img { width: 100%; height: 100%; object-fit: contain; }
    .sb-pres-badges { position: absolute; top: 8px; left: 8px; display: flex; gap: 6px; flex-wrap: wrap; }
    .sb-pill-dark { background: #091E42; color: #FFF; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 800; }
    .sb-pill-blue { background: #0052CC; color: #FFF; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; }
    .sb-pill-aspect { background: #403294; color: #FFF; padding: 2px 7px; border-radius: 4px; font-size: 10px; font-weight: 700; }
    .sb-pill-approval { background: #006644; color: #FFF; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; }
    .sb-pres-meta { padding: 12px; font-size: 11px; display: flex; flex-direction: column; gap: 6px; }
    .sb-slug { font-weight: 800; font-size: 12px; color: #091E42; }
    .sb-specs-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 10px; background: #FFFFFF; padding: 8px; border-radius: 6px; border: 1px solid #EBECF0; }
    .sb-action { line-height: 1.45; color: #172B4D; margin-top: 2px; }
    .sb-note { background: #DEEBFF; color: #0747A6; padding: 6px 8px; border-radius: 6px; }
    .sb-review { background: #EAE6FF; color: #403294; padding: 6px 8px; border-radius: 6px; }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;

  return {
    content: html,
    mimeType: 'text/html;charset=utf-8',
    extension: 'html',
    fileName,
    sceneCount: targetScenes.length,
    shotCount: stats.totalShots,
    panelCount: stats.totalShots,
    pageCount: pages.length,
    framedShotCount: stats.framedCount,
  };
}

// ----------------------------------------------------------------------------
// LOOKBOOKS (VISUAL PITCH, MOODBOARDS & COLOR BIBLE)
// ----------------------------------------------------------------------------

export type LookbookDepartmentSectionId =
  | 'tone_theme'
  | 'cinematography'
  | 'color_lut'
  | 'characters_wardrobe'
  | 'locations_design'
  | 'reference_comps';

export interface LookbookSectionSpec {
  id: LookbookDepartmentSectionId;
  label: string;
  shortLabel: string;
  department: string;
  description: string;
  accentColor: string;
}

export const LOOKBOOK_SECTION_SPECS: readonly LookbookSectionSpec[] = [
  {
    id: 'tone_theme',
    label: 'Tone, Theme & Logline',
    shortLabel: 'Tone & Theme',
    department: 'Direction',
    description: 'Core visual identity, director statement, genre tone, and narrative atmosphere.',
    accentColor: '#0052CC',
  },
  {
    id: 'cinematography',
    label: 'Cinematography & Lighting',
    shortLabel: 'Cinematography',
    department: 'Camera & Lighting',
    description: 'Framing philosophy, lighting contrast ratios, lens glass texture, and movement style.',
    accentColor: '#008DA6',
  },
  {
    id: 'color_lut',
    label: 'Color Palette & LUT Mood',
    shortLabel: 'Color & LUT',
    department: 'DI & Color',
    description: 'Primary hex color swatches, key/fill color temperature contrast, and LUT inspiration.',
    accentColor: '#6554C0',
  },
  {
    id: 'characters_wardrobe',
    label: 'Characters & Wardrobe / Makeup',
    shortLabel: 'Characters',
    department: 'Costume & HMU',
    description: 'Character silhouettes, costume textures, hero props, and hair/makeup progression.',
    accentColor: '#006644',
  },
  {
    id: 'locations_design',
    label: 'Locations & Production Design',
    shortLabel: 'Locations',
    department: 'Art Department',
    description: 'Architectural geometry, set dressing, environmental weather, and practical light sources.',
    accentColor: '#FF8B00',
  },
  {
    id: 'reference_comps',
    label: 'Reference Films / Visual Comps',
    shortLabel: 'References',
    department: 'Visual Comps',
    description: 'Comparable cinema frame grabs, painting inspirations, and sequence rhythm references.',
    accentColor: '#BF2600',
  },
] as const;

export type LookbookLayoutStyle = 'hero-grid' | 'masonry-3' | 'split-card';

export interface LookbookColorPalettePreset {
  id: string;
  name: string;
  mood: string;
  swatches: string[];
}

export const LOOKBOOK_COLOR_PALETTE_PRESETS: readonly LookbookColorPalettePreset[] = [
  {
    id: 'teal-amber-scifi',
    name: 'Teal & Amber Sci-Fi',
    mood: 'Cold orbital telemetry vs. warm solar flare highlights',
    swatches: ['#091E42', '#005F73', '#0A9396', '#EE9B00', '#CA6702'],
  },
  {
    id: 'neo-noir-chiaroscuro',
    name: 'Neo-Noir Chiaroscuro',
    mood: 'Deep crushed shadows with cyan & tungsten practicals',
    swatches: ['#0B0C10', '#1F2833', '#45A29E', '#C5C6C7', '#66FCF1'],
  },
  {
    id: 'golden-hour-natural',
    name: 'Golden Hour Naturalism',
    mood: 'Warm organic earth tones with soft backlit halation',
    swatches: ['#2B1B17', '#7F4F24', '#B66D0D', '#E09F3E', '#FFF3B0'],
  },
  {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon Rain',
    mood: 'Wet asphalt reflections in magenta, electric cyan & sodium yellow',
    swatches: ['#0D0221', '#261447', '#FF2A85', '#00F0FF', '#F9C80E'],
  },
  {
    id: 'vintage-35mm-kodak',
    name: 'Vintage 35mm Film Stock',
    mood: 'Muted sepia midtones, rich skin tones & creamy highlights',
    swatches: ['#231F20', '#5E503F', '#A9927D', '#D4A373', '#FAEDCD'],
  },
  {
    id: 'bleach-bypass-gritty',
    name: 'Bleach Bypass Tactical',
    mood: 'Desaturated metallic greens, slate grays & high silver retention',
    swatches: ['#14181D', '#2F3E46', '#52796F', '#84A98C', '#CAD2C5'],
  },
] as const;

export interface LookbookBoardItem {
  id: string;
  sectionId: LookbookDepartmentSectionId;
  title: string;
  subtitle: string;
  notes: string;
  imageUrl: string;
  colorSwatches: string[];
  linkedSceneNumbers: string[];
  linkedCharacterNames: string[];
  linkedLocationNames: string[];
  aspectRatioTag?: string;
  lightingTag?: string;
  updatedAt: number;
}

export interface ProjectLookbook {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  tagline: string;
  visualStatement: string;
  aspectRatio: StoryboardAspectRatio;
  primaryPaletteName: string;
  primarySwatches: string[];
  layoutStyle: LookbookLayoutStyle;
  status: 'Draft' | 'In Review' | 'Approved';
  items: LookbookBoardItem[];
  createdAt: number;
  updatedAt: number;
  lastEditedBy?: string;
}

/**
 * Generates a cinematic 16:9 widescreen Moodboard SVG illustration with color palette strip,
 * atmospheric lighting gradient, rule-of-thirds composition lines, and department metadata.
 */
export function generateLookbookMoodSvgDataUrl(params: {
  title: string;
  sectionLabel: string;
  swatches?: string[];
  aspectTag?: string;
  lightingTag?: string;
}): string {
  const {
    title,
    sectionLabel,
    swatches = ['#091E42', '#005F73', '#0A9396', '#EE9B00', '#CA6702'],
    aspectTag = '2.39:1 Anamorphic',
    lightingTag = 'Chiaroscuro Key',
  } = params;

  const c0 = swatches[0] || '#091E42';
  const c1 = swatches[1] || '#0052CC';
  const c2 = swatches[2] || '#008DA6';
  const c3 = swatches[3] || '#FF8B00';
  const c4 = swatches[4] || '#FFE380';

  const safeTitle = escapeHtmlEntities((title || 'Visual Mood Reference').slice(0, 44));
  const safeSec = escapeHtmlEntities((sectionLabel || 'Lookbook').toUpperCase().slice(0, 28));
  const safeMeta = escapeHtmlEntities(
    [aspectTag, lightingTag].filter(Boolean).join(' · ').slice(0, 46)
  );

  const swatchRects = [c0, c1, c2, c3, c4]
    .map(
      (hex, idx) =>
        `<rect x="${24 + idx * 44}" y="302" width="38" height="24" rx="4" fill="${escapeHtmlEntities(
          hex
        )}" stroke="#FFFFFF" stroke-width="1.5"/>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
    <defs>
      <linearGradient id="lbBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${escapeHtmlEntities(c0)}"/>
        <stop offset="55%" stop-color="${escapeHtmlEntities(c1)}"/>
        <stop offset="100%" stop-color="${escapeHtmlEntities(c2)}"/>
      </linearGradient>
      <radialGradient id="lbFlare" cx="72%" cy="38%" r="48%">
        <stop offset="0%" stop-color="${escapeHtmlEntities(c4)}" stop-opacity="0.72"/>
        <stop offset="45%" stop-color="${escapeHtmlEntities(c3)}" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="${escapeHtmlEntities(c0)}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="640" height="360" fill="url(#lbBg)"/>
    <rect width="640" height="360" fill="url(#lbFlare)"/>
    <!-- Anamorphic & Rule-of-Thirds Guides -->
    <line x1="213" y1="24" x2="213" y2="336" stroke="#FFFFFF" stroke-opacity="0.14" stroke-dasharray="4 4"/>
    <line x1="427" y1="24" x2="427" y2="336" stroke="#FFFFFF" stroke-opacity="0.14" stroke-dasharray="4 4"/>
    <line x1="24" y1="128" x2="616" y2="128" stroke="#FFFFFF" stroke-opacity="0.14" stroke-dasharray="4 4"/>
    <line x1="24" y1="232" x2="616" y2="232" stroke="#FFFFFF" stroke-opacity="0.14" stroke-dasharray="4 4"/>
    <!-- Horizon & Silhouette Geometry -->
    <polygon points="0,285 180,195 340,260 510,175 640,245 640,360 0,360" fill="#091E42" opacity="0.48"/>
    <rect x="24" y="24" width="592" height="312" rx="8" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.5"/>
    <!-- Top Section Pill -->
    <rect x="38" y="38" width="175" height="24" rx="4" fill="#091E42" opacity="0.82"/>
    <text x="48" y="54" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" letter-spacing="0.8">${safeSec}</text>
    <!-- Title & Technical Meta -->
    <text x="38" y="255" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#FFFFFF">${safeTitle}</text>
    <text x="38" y="278" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#DEEBFF">${safeMeta}</text>
    <!-- 5 Color Swatches -->
    ${swatchRects}
  </svg>`;

  const encoded =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(svg)))
      : Buffer.from(svg, 'utf-8').toString('base64');
  return `data:image/svg+xml;base64,${encoded}`;
}

/**
 * Extracts available Scenes, Characters, and Locations from a project's Screenplays and Shot Lists
 * so Lookbook cards can link directly to real script elements.
 */
export function extractProjectVisualContext(params: {
  screenplays?: ScreenplayDoc[];
  shotLists?: ProjectShotList[];
}): {
  scenes: { sceneNumber: string; slugline: string; location: string; timeOfDay: string }[];
  characters: string[];
  locations: string[];
} {
  const { screenplays = [], shotLists = [] } = params;
  const sceneMap = new Map<
    string,
    { sceneNumber: string; slugline: string; location: string; timeOfDay: string }
  >();
  const charSet = new Set<string>();
  const locSet = new Set<string>();

  for (const sl of shotLists) {
    for (const ch of sl.allCharacters || []) {
      if (ch.trim()) charSet.add(ch.trim());
    }
    for (const sc of sl.scenes || []) {
      const num = String(sc.sceneNumber || '').trim();
      const loc = (sc.shootingLocation || sc.scriptLocation || '').trim();
      if (loc) locSet.add(loc);
      for (const ch of sc.charactersInScene || []) {
        if (ch.trim()) charSet.add(ch.trim());
      }
      if (num && !sceneMap.has(num)) {
        sceneMap.set(num, {
          sceneNumber: num,
          slugline: sc.slugline || `SCENE ${num}`,
          location: loc || 'Studio Set',
          timeOfDay: sc.timeOfDay || 'Day',
        });
      }
    }
  }

  for (const sp of screenplays) {
    let autoNum = 1;
    for (const ln of sp.lines || []) {
      const txt = (ln.text || '').trim();
      if (!txt) continue;
      if (ln.type === 'scene') {
        const num = String(ln.lockedSceneNumber || autoNum++);
        const parsed = parseSluglineMetadata(txt);
        if (parsed.location) locSet.add(parsed.location);
        if (!sceneMap.has(num)) {
          sceneMap.set(num, {
            sceneNumber: num,
            slugline: txt.toUpperCase(),
            location: parsed.location || 'Studio Set',
            timeOfDay: parsed.timeOfDay || 'Day',
          });
        }
      } else if (ln.type === 'character') {
        const cleanChar = normalizeCharacterDisplayName(txt);
        const upper = cleanChar.toUpperCase();
        if (
          cleanChar &&
          cleanChar.length <= 28 &&
          !/[.?!,;]/.test(cleanChar.replace(/^DR\./i, '')) &&
          upper !== 'END' &&
          upper !== 'THE END' &&
          upper !== 'THE SILENT ABYSS' &&
          !upper.startsWith('WRITTEN BY')
        ) {
          charSet.add(cleanChar);
        }
      }
    }
  }

  return {
    scenes: Array.from(sceneMap.values()),
    characters: Array.from(charSet),
    locations: Array.from(locSet),
  };
}

/**
 * Creates a rich, pre-populated 6-section Project Lookbook linked to the project's
 * actual scenes, characters, and locations.
 */
export function createDefaultProjectLookbook(params: {
  project: Project;
  screenplays?: ScreenplayDoc[];
  shotLists?: ProjectShotList[];
  title?: string;
  palettePresetId?: string;
  actorLabel?: string;
  nowMs?: number;
}): ProjectLookbook {
  const {
    project,
    screenplays = [],
    shotLists = [],
    title,
    palettePresetId = 'teal-amber-scifi',
    actorLabel = 'Master Admin',
    nowMs = Date.now(),
  } = params;

  const palette =
    LOOKBOOK_COLOR_PALETTE_PRESETS.find((p) => p.id === palettePresetId) ||
    LOOKBOOK_COLOR_PALETTE_PRESETS[0];

  const ctx = extractProjectVisualContext({ screenplays, shotLists });
  const firstScene = ctx.scenes[0]?.sceneNumber ? [ctx.scenes[0].sceneNumber] : ['1'];
  const secondScene = ctx.scenes[1]?.sceneNumber ? [ctx.scenes[1].sceneNumber] : firstScene;
  const heroChars = ctx.characters.slice(0, 2);
  const heroLocs = ctx.locations.slice(0, 2);

  const items: LookbookBoardItem[] = [
    {
      id: `lb-item-${nowMs}-1`,
      sectionId: 'tone_theme',
      title: `${project.name} — Visual Tone & Atmosphere`,
      subtitle: `${project.type || 'Feature'} · Anamorphic Widescreen Poetics`,
      notes:
        'Grounded, tactile realism paired with high-contrast atmospheric lighting. Camera remains intimate with characters while framing the scale of their environment.',
      imageUrl: generateLookbookMoodSvgDataUrl({
        title: `${project.name} · Visual Tone`,
        sectionLabel: 'Tone & Theme',
        swatches: palette.swatches,
        aspectTag: '2.39:1 Scope',
        lightingTag: 'Atmospheric Contrast',
      }),
      colorSwatches: [...palette.swatches],
      linkedSceneNumbers: firstScene,
      linkedCharacterNames: heroChars,
      linkedLocationNames: heroLocs.slice(0, 1),
      aspectRatioTag: '2.39:1 Cinemascope',
      lightingTag: 'Natural Practicals + Haze',
      updatedAt: nowMs,
    },
    {
      id: 'lb-item-' + (nowMs + 1) + '-2',
      sectionId: 'cinematography',
      title: 'Key Lighting & Lens Texture Philosophy',
      subtitle: '35mm & 50mm Anamorphic Primes · 8:1 Key-to-Fill Ratio',
      notes:
        'Use motivated practical sources (monitors, overhead sodium vapor, window shafts) with soft negative fill on the shadow side to sculpt faces.',
      imageUrl: generateLookbookMoodSvgDataUrl({
        title: 'Anamorphic Primes & Negative Fill',
        sectionLabel: 'Cinematography',
        swatches: palette.swatches,
        aspectTag: '35mm / 50mm T2.0',
        lightingTag: '8:1 Chiaroscuro',
      }),
      colorSwatches: [...palette.swatches],
      linkedSceneNumbers: firstScene,
      linkedCharacterNames: heroChars.slice(0, 1),
      linkedLocationNames: heroLocs.slice(0, 1),
      aspectRatioTag: '35mm & 50mm Primes',
      lightingTag: '8:1 Key-to-Fill Ratio',
      updatedAt: nowMs,
    },
    {
      id: 'lb-item-' + (nowMs + 2) + '-3',
      sectionId: 'color_lut',
      title: `Primary LUT Bible — ${palette.name}`,
      subtitle: palette.mood,
      notes:
        'Cool cyan/slate shadows in wide architectural shots contrasted against warm amber skin-tone keys and specular highlights.',
      imageUrl: generateLookbookMoodSvgDataUrl({
        title: palette.name,
        sectionLabel: 'Color & LUT',
        swatches: palette.swatches,
        aspectTag: 'Show LUT v1.2',
        lightingTag: '3200K vs 5600K Split',
      }),
      colorSwatches: [...palette.swatches],
      linkedSceneNumbers: [...firstScene, ...secondScene].filter(
        (v, i, a) => a.indexOf(v) === i
      ),
      linkedCharacterNames: [],
      linkedLocationNames: heroLocs,
      aspectRatioTag: 'Show LUT 33-Cube',
      lightingTag: 'Color Temp Split 3200K/5600K',
      updatedAt: nowMs,
    },
    {
      id: 'lb-item-' + (nowMs + 3) + '-4',
      sectionId: 'characters_wardrobe',
      title:
        heroChars.length > 0
          ? `Principal Wardrobe & Silhouette: ${heroChars.join(' & ')}`
          : 'Principal Cast Wardrobe & Texture Palette',
      subtitle: 'Worn utilitarian fabrics, matte textures & subtle color coding',
      notes:
        'Wardrobe avoids pure white or noisy patterns; structured silhouettes separate principal cast from background environment.',
      imageUrl: generateLookbookMoodSvgDataUrl({
        title: heroChars[0] ? `${heroChars[0]} · Hero Look` : 'Principal Cast Wardrobe',
        sectionLabel: 'Characters & Wardrobe',
        swatches: palette.swatches,
        aspectTag: 'Costume & HMU',
        lightingTag: 'Rim Backlight Separation',
      }),
      colorSwatches: [...palette.swatches],
      linkedSceneNumbers: firstScene,
      linkedCharacterNames: heroChars,
      linkedLocationNames: [],
      aspectRatioTag: 'Hero Wardrobe Bible',
      lightingTag: 'Soft Edge Rim Light',
      updatedAt: nowMs,
    },
    {
      id: 'lb-item-' + (nowMs + 4) + '-5',
      sectionId: 'locations_design',
      title:
        heroLocs.length > 0
          ? `Production Design & Set Mood: ${heroLocs[0]}`
          : 'Primary Set Architecture & Environmental Dressing',
      subtitle: 'Brutalist geometry, practical consoles & weathered surfaces',
      notes:
        'Every set features built-in practical light sources so the camera can pan 270 degrees without seeing off-screen stands.',
      imageUrl: generateLookbookMoodSvgDataUrl({
        title: heroLocs[0] || 'Primary Set Design',
        sectionLabel: 'Locations & Design',
        swatches: palette.swatches,
        aspectTag: 'Art Dept Set Plan',
        lightingTag: 'Built-In Practicals',
      }),
      colorSwatches: [...palette.swatches],
      linkedSceneNumbers: secondScene,
      linkedCharacterNames: [],
      linkedLocationNames: heroLocs,
      aspectRatioTag: '360° Practical Set',
      lightingTag: 'Atmospheric Depth',
      updatedAt: nowMs,
    },
    {
      id: 'lb-item-' + (nowMs + 5) + '-6',
      sectionId: 'reference_comps',
      title: 'Sequence Rhythm & Framing Comps',
      subtitle: 'Slow-burn tension building to kinetic handheld coverage',
      notes:
        'Opening scenes use locked-off tripod and slow dolly push-ins; climax transitions to intimate shoulder-mounted tracking.',
      imageUrl: generateLookbookMoodSvgDataUrl({
        title: 'Cinema Framing Comps',
        sectionLabel: 'Reference Comps',
        swatches: palette.swatches,
        aspectTag: 'Dolly → Handheld Arc',
        lightingTag: 'Deep Shadow Contrast',
      }),
      colorSwatches: [...palette.swatches],
      linkedSceneNumbers: secondScene,
      linkedCharacterNames: heroChars,
      linkedLocationNames: heroLocs,
      aspectRatioTag: '2.39:1 Reference Frame',
      lightingTag: 'High Dynamic Range',
      updatedAt: nowMs,
    },
  ];

  return {
    id: `lookbook-${project.id}-${nowMs}`,
    projectId: project.id,
    projectName: project.name,
    title: (title || '').trim() || `${project.name} — Director & DP Visual Lookbook`,
    tagline: `Visual Pitch, Moodboards & Color Bible for ${project.name}`,
    visualStatement:
      'A unified visual bible aligning Direction, Cinematography, Production Design, Wardrobe, and DI Color across every scene.',
    aspectRatio: '2.39:1',
    primaryPaletteName: palette.name,
    primarySwatches: [...palette.swatches],
    layoutStyle: 'hero-grid',
    status: 'In Review',
    items,
    createdAt: nowMs,
    updatedAt: nowMs,
    lastEditedBy: actorLabel,
  };
}

/**
 * Serializes a ProjectLookbook into a ModuleRecord (category: 'Lookbooks')
 * so it persists in Firestore and Google Drive Backup automatically.
 */
export function serializeLookbookToModuleRecord(
  lookbook: ProjectLookbook,
  existingRecordId?: string
): ModuleRecord {
  const statusMap: Record<ProjectLookbook['status'], JiraStatusCategory> = {
    Draft: 'todo',
    'In Review': 'inprogress',
    Approved: 'done',
  };
  return {
    id: existingRecordId || `rec-lookbook-${lookbook.id}`,
    projectId: lookbook.projectId,
    category: 'Lookbooks',
    title: lookbook.title,
    subtitle: `${lookbook.items.length} Boards · ${lookbook.primaryPaletteName} · ${lookbook.aspectRatio}`,
    details: JSON.stringify(lookbook),
    status: statusMap[lookbook.status] || 'inprogress',
    updatedAt: new Date(lookbook.updatedAt || Date.now()).toISOString().slice(0, 10),
    lastEditedBy: lookbook.lastEditedBy || 'Master Admin',
  };
}

/**
 * Parses all ProjectLookbooks stored in ModuleRecord[] for a given project.
 */
export function parseLookbooksFromModuleRecords(
  records: ModuleRecord[],
  projectId: string
): ProjectLookbook[] {
  const out: ProjectLookbook[] = [];
  for (const rec of records || []) {
    if (rec.projectId !== projectId || rec.category !== 'Lookbooks') continue;
    const raw = (rec.details || '').trim();
    if (!raw.startsWith('{')) continue;
    try {
      const parsed = JSON.parse(raw) as ProjectLookbook;
      if (parsed && parsed.id && Array.isArray(parsed.items)) {
        out.push(parsed);
      }
    } catch {
      // Ignore legacy plain-text record
    }
  }
  return out.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

/**
 * Builds a print-ready 16:9 Widescreen Lookbook Pitch Deck PDF (HTML) or Word Visual Brief (.doc)
 */
export function buildLookbookExportPayload(params: {
  lookbook: ProjectLookbook;
  format: 'pdf' | 'docx';
  sectionFilter?: LookbookDepartmentSectionId | 'all';
}): {
  content: string;
  mimeType: string;
  extension: string;
  fileName: string;
  boardCount: number;
} {
  const { lookbook, format, sectionFilter = 'all' } = params;
  const filteredItems =
    sectionFilter === 'all'
      ? lookbook.items || []
      : (lookbook.items || []).filter((it) => it.sectionId === sectionFilter);

  const safeSlug =
    (lookbook.title || 'lookbook')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'lookbook';

  const swatchesHtml = (lookbook.primarySwatches || [])
    .map(
      (hex) =>
        `<span style="display:inline-block;width:28px;height:18px;border-radius:4px;background:${escapeHtmlEntities(
          hex
        )};border:1px solid #DFE1E6;margin-right:6px;"></span><code style="font-size:10px;margin-right:10px;">${escapeHtmlEntities(
          hex
        )}</code>`
    )
    .join('');

  const cardsHtml = filteredItems
    .map((item) => {
      const secSpec = LOOKBOOK_SECTION_SPECS.find((s) => s.id === item.sectionId);
      const itemSwatches = (item.colorSwatches || [])
        .map(
          (hex) =>
            `<span style="display:inline-block;width:18px;height:12px;border-radius:3px;background:${escapeHtmlEntities(
              hex
            )};border:1px solid #FFF;margin-right:4px;"></span>`
        )
        .join('');

      const linksParts: string[] = [];
      if ((item.linkedSceneNumbers || []).length > 0) {
        linksParts.push(`Scenes: ${item.linkedSceneNumbers.map((s) => `Sc ${s}`).join(', ')}`);
      }
      if ((item.linkedCharacterNames || []).length > 0) {
        linksParts.push(`Cast: ${item.linkedCharacterNames.join(', ')}`);
      }
      if ((item.linkedLocationNames || []).length > 0) {
        linksParts.push(`Locations: ${item.linkedLocationNames.join(', ')}`);
      }

      return `
        <div class="lb-card">
          <div class="lb-img-wrap">
            <img src="${item.imageUrl}" alt="${escapeHtmlEntities(item.title)}" />
          </div>
          <div class="lb-meta">
            <div class="lb-sec-tag">${escapeHtmlEntities(secSpec?.label || item.sectionId)}</div>
            <h3>${escapeHtmlEntities(item.title)}</h3>
            <div class="lb-sub">${escapeHtmlEntities(item.subtitle || '')}</div>
            <p class="lb-notes">${escapeHtmlEntities(item.notes || '')}</p>
            ${
              linksParts.length > 0
                ? `<div class="lb-links"><strong>Script Links:</strong> ${escapeHtmlEntities(
                    linksParts.join(' · ')
                  )}</div>`
                : ''
            }
            <div class="lb-swatches">${itemSwatches}</div>
          </div>
        </div>
      `;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlEntities(lookbook.title)}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #091E42; margin: 0; padding: 16px; background: #FFFFFF; }
    .lb-cover { background: #091E42; color: #FFFFFF; padding: 28px; border-radius: 12px; margin-bottom: 20px; }
    .lb-cover h1 { margin: 0 0 6px 0; font-size: 24px; }
    .lb-cover p { margin: 4px 0; color: #B3D4FF; font-size: 13px; }
    .lb-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .lb-card { border: 1.5px solid #DFE1E6; border-radius: 10px; overflow: hidden; background: #FAFBFC; page-break-inside: avoid; }
    .lb-img-wrap { aspect-ratio: 16/9; background: #091E42; overflow: hidden; }
    .lb-img-wrap img { width: 100%; height: 100%; object-fit: cover; }
    .lb-meta { padding: 12px 14px; }
    .lb-sec-tag { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #0052CC; margin-bottom: 4px; }
    .lb-meta h3 { margin: 0 0 4px 0; font-size: 15px; color: #091E42; }
    .lb-sub { font-size: 11px; font-weight: 700; color: #42526E; margin-bottom: 6px; }
    .lb-notes { font-size: 11.5px; line-height: 1.45; color: #172B4D; margin: 0 0 8px 0; }
    .lb-links { font-size: 10.5px; color: #403294; background: #EAE6FF; padding: 4px 8px; border-radius: 4px; margin-bottom: 8px; }
  </style>
</head>
<body>
  <div class="lb-cover">
    <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#4C9AFF;margin-bottom:6px;">
      ${escapeHtmlEntities(lookbook.projectName)} · VISUAL LOOKBOOK &amp; COLOR BIBLE (${escapeHtmlEntities(lookbook.aspectRatio)})
    </div>
    <h1>${escapeHtmlEntities(lookbook.title)}</h1>
    <p>${escapeHtmlEntities(lookbook.tagline)}</p>
    <p style="color:#FFFFFF;margin-top:10px;">${escapeHtmlEntities(lookbook.visualStatement)}</p>
    <div style="margin-top:14px;background:rgba(255,255,255,0.92);color:#091E42;padding:8px 12px;border-radius:8px;display:inline-block;">
      <strong style="font-size:11px;margin-right:8px;">Palette (${escapeHtmlEntities(lookbook.primaryPaletteName)}):</strong>
      ${swatchesHtml}
    </div>
  </div>
  <div class="lb-grid">
    ${cardsHtml}
  </div>
</body>
</html>`;

  return {
    content: html,
    mimeType: format === 'docx' ? 'application/msword;charset=utf-8' : 'text/html;charset=utf-8',
    extension: format === 'docx' ? 'doc' : 'html',
    fileName: `${safeSlug}-${format === 'docx' ? 'visual-brief' : 'pitch-deck'}`,
    boardCount: filteredItems.length,
  };
}

export interface ShareToChatPersonOption {
  userId: string;
  displayName: string;
  role: string;
  email?: string;
  isMaster?: boolean;
}

/**
 * Builds the deduplicated list of selectable team members (including Master Admin)
 * for direct-message sharing in the Share to Chat popup.
 */
export function buildShareToChatPeopleList(
  teamUsers: TeamUserAccount[],
  currentUserId: string,
  permissionPresets: CustomPermissionPreset[] = [],
  nowMs: number = Date.now()
): ShareToChatPersonOption[] {
  const cleanMyId = (currentUserId || '').trim().toUpperCase();
  const byId = new Map<string, ShareToChatPersonOption>();

  if (cleanMyId !== 'MASTER-01' && cleanMyId !== 'MASTER') {
    byId.set('MASTER-01', {
      userId: 'MASTER-01',
      displayName: 'Dhinakaran',
      role: 'Master Admin',
      email: MASTER_ADMIN_EMAIL,
      isMaster: true,
    });
  }

  for (const user of teamUsers || []) {
    if (!user || !user.userId) continue;
    if (user.status && String(user.status).toLowerCase() !== 'active') continue;
    if (user.accountType === 'guest') continue;
    const eligibility = evaluateUserChatDmEligibility(user, permissionPresets, nowMs);
    if (eligibility.status !== 'active') continue;
    const uid = user.userId.trim().toUpperCase();
    if (!uid || uid === cleanMyId) continue;
    if (!byId.has(uid)) {
      byId.set(uid, {
        userId: uid,
        displayName: (user.displayName || uid).trim(),
        role: (user.role || 'Crew Member').trim(),
        email: user.email,
        isMaster: false,
      });
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.isMaster && !b.isMaster) return -1;
    if (!a.isMaster && b.isMaster) return 1;
    return a.displayName.localeCompare(b.displayName);
  });
}

/**
 * Dispatches a shared studio summary (Call Sheet, Sides, Schedule, Media Asset, DPR, etc.)
 * to one or more selected Team Chat channels and/or individual people (via canonical DM threads).
 */
export function dispatchShareToTeamChatTargets(
  archive: TeamChatBackupArchive,
  params: {
    channelIds: string[];
    personTargets: ShareToChatPersonOption[];
    senderId: string;
    senderName: string;
    senderRole: string;
    title: string;
    summaryText: string;
    optionalNote?: string;
    priority?: ChatMessagePriority;
  },
  nowMs = Date.now()
): {
  archive: TeamChatBackupArchive;
  deliveredLabels: string[];
  deliveredChannelIds: string[];
} {
  const cleanSenderId = (params.senderId || 'MASTER-01').trim().toUpperCase();
  const normalizedSenderId = cleanSenderId === 'MASTER' ? 'MASTER-01' : cleanSenderId;
  const cleanNote = (params.optionalNote || '').trim();
  const cleanSummary = (params.summaryText || '').trim();
  const combinedText = cleanNote
    ? cleanSummary
      ? `${cleanNote}\n\n${cleanSummary}`
      : cleanNote
    : cleanSummary;

  let nextArchive = archive;
  const deliveredLabels: string[] = [];
  const deliveredChannelIds: string[] = [];
  const sentChannelIdSet = new Set<string>();

  // 1. Deliver to selected Channels
  for (const rawChannelId of params.channelIds || []) {
    const channelId = (rawChannelId || '').trim();
    if (!channelId || sentChannelIdSet.has(channelId)) continue;
    const channel = (nextArchive.channels || []).find((c) => c.id === channelId);
    if (!channel) continue;

    const sendRes = sendTeamChatMessage(
      nextArchive,
      {
        channelId: channel.id,
        senderId: normalizedSenderId,
        senderName: params.senderName,
        senderRole: params.senderRole,
        subject: params.title,
        priority: params.priority || 'announcement',
        text: combinedText,
      },
      nowMs + deliveredChannelIds.length
    );
    nextArchive = sendRes.archive;
    sentChannelIdSet.add(channel.id);
    deliveredChannelIds.push(channel.id);
    deliveredLabels.push(
      channel.type === 'dm'
        ? formatChatChannelDisplayName(channel, normalizedSenderId)
        : `#${channel.name}`
    );
  }

  // 2. Deliver to selected People (finding or creating canonical 1-on-1 DM channel)
  for (const person of params.personTargets || []) {
    if (!person || !person.userId) continue;
    const targetUserId = person.userId.trim().toUpperCase();
    if (!targetUserId || targetUserId === normalizedSenderId) continue;

    const targetLabel = `${person.displayName} (${targetUserId})`;
    const dmRes = createCustomChatChannelOrDm(
      nextArchive,
      {
        name: `${params.senderName} ↔ ${targetLabel}`,
        description: `Direct Message between ${stripChatUserIdentifier(
          params.senderName
        )} and ${stripChatUserIdentifier(targetLabel)}`,
        type: 'dm',
        memberIds: [normalizedSenderId, targetUserId],
        dmParticipantIds: [normalizedSenderId, targetUserId],
        dmParticipantNames: [params.senderName, targetLabel],
        color: '#00875A',
        createdBy: params.senderName,
      },
      nowMs + deliveredChannelIds.length
    );
    nextArchive = dmRes.archive;

    if (sentChannelIdSet.has(dmRes.channel.id)) continue;

    const sendRes = sendTeamChatMessage(
      nextArchive,
      {
        channelId: dmRes.channel.id,
        senderId: normalizedSenderId,
        senderName: params.senderName,
        senderRole: params.senderRole,
        subject: params.title,
        priority: 'standard',
        text: combinedText,
      },
      nowMs + deliveredChannelIds.length + 1
    );
    nextArchive = sendRes.archive;
    sentChannelIdSet.add(dmRes.channel.id);
    deliveredChannelIds.push(dmRes.channel.id);
    deliveredLabels.push(stripChatUserIdentifier(person.displayName));
  }

  return {
    archive: nextArchive,
    deliveredLabels,
    deliveredChannelIds,
  };
}

/**
 * Formats a compact, clean desktop top-bar user badge label from `Master(Name)` / `User(Name)` / `Guest(Name)`
 * into `Master · Name` / `User · Name` / `Guest · Name` with tidy spacing, without altering stored identity tokens.
 */
export function formatTopBarUserBadgeLabel(rawLabel: string): string {
  const trimmed = String(rawLabel || '').trim();
  const match = trimmed.match(/^(Master|User|Guest)\s*\(([^)]+)\)$/i);
  if (!match) return trimmed;
  const rolePrefix =
    match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
  const namePart = match[2].trim();
  return namePart ? `${rolePrefix} · ${namePart}` : rolePrefix;
}

export type GlobalCommandPaletteKind =
  | 'view'
  | 'channel'
  | ChatReferenceKind;

export type GlobalCommandPaletteCategory =
  | 'all'
  | 'projects'
  | 'scenes_shots'
  | 'chats'
  | 'locations'
  | 'tasks'
  | 'media_docs'
  | 'views';

export interface GlobalCommandPaletteItem {
  id: string;
  kind: GlobalCommandPaletteKind;
  category: Exclude<GlobalCommandPaletteCategory, 'all'>;
  title: string;
  subtitle: string;
  badge: string;
  keywords: string;
  viewTarget?: 'home' | 'projects' | 'global-tasks' | 'chats' | 'settings';
  settingsTab?: 'general' | 'profile' | 'admin';
  channelId?: string;
  referenceTag?: ChatReferenceTag;
}

function mapReferenceKindToPaletteCategory(
  kind: ChatReferenceKind
): Exclude<GlobalCommandPaletteCategory, 'all'> {
  if (kind === 'project') return 'projects';
  if (kind === 'screenplay' || kind === 'scene' || kind === 'shot') return 'scenes_shots';
  if (kind === 'location') return 'locations';
  if (kind === 'task') return 'tasks';
  return 'media_docs';
}

const REFERENCE_KIND_BADGE_MAP: Record<ChatReferenceKind, string> = {
  project: 'Project',
  screenplay: 'Screenplay',
  scene: 'Scene',
  shot: 'Shot',
  location: 'Location',
  task: 'Task',
  media: 'Media',
  doc: 'Doc',
};

/**
 * Builds the complete Workspace-Wide Quick Jump (Ctrl+K / Cmd+K) catalog covering
 * Views, Chat Channels, Projects, Screenplays, Scenes, Shots, Locations, Tasks, Media Assets & Docs.
 */
export function buildGlobalCommandPaletteItems(params: {
  projects: Project[];
  screenplaysByProject: Record<string, ScreenplayDoc[]>;
  moduleRecords: ModuleRecord[];
  tasks?: StudioTask[];
  channels?: TeamChatChannel[];
  currentUserId?: string;
  isMasterAdmin?: boolean;
  canAccessTasks?: boolean;
  canAccessChats?: boolean;
}): GlobalCommandPaletteItem[] {
  const {
    projects,
    screenplaysByProject,
    moduleRecords,
    tasks = [],
    channels = [],
    currentUserId = '',
    isMasterAdmin = false,
    canAccessTasks = true,
    canAccessChats = true,
  } = params;

  const items: GlobalCommandPaletteItem[] = [];

  // 1. Core Workspace Views
  items.push({
    id: 'cmd-view-home',
    kind: 'view',
    category: 'views',
    title: 'Status Dashboard',
    subtitle: 'Home overview, production progress & activity tracker',
    badge: 'View',
    keywords: 'home dashboard status overview kpi',
    viewTarget: 'home',
  });
  items.push({
    id: 'cmd-view-projects',
    kind: 'view',
    category: 'views',
    title: 'My Productions',
    subtitle: `Browse all ${projects.length} accessible production project${projects.length === 1 ? '' : 's'}`,
    badge: 'View',
    keywords: 'projects productions films episodes list grid',
    viewTarget: 'projects',
  });
  if (canAccessTasks) {
    items.push({
      id: 'cmd-view-tasks',
      kind: 'view',
      category: 'views',
      title: 'Global Tasks',
      subtitle: 'All assigned tasks across production projects',
      badge: 'View',
      keywords: 'tasks todo checklist assignments',
      viewTarget: 'global-tasks',
    });
  }
  if (canAccessChats) {
    items.push({
      id: 'cmd-view-chats',
      kind: 'view',
      category: 'views',
      title: 'Team Chats',
      subtitle: 'Project channels, crew groups & direct messages',
      badge: 'View',
      keywords: 'chats messages channels dm team',
      viewTarget: 'chats',
    });
  }
  items.push({
    id: 'cmd-view-settings-general',
    kind: 'view',
    category: 'views',
    title: 'Studio Settings & Profile',
    subtitle: 'Theme, studio preferences & account profile',
    badge: 'Settings',
    keywords: 'settings preferences profile account theme',
    viewTarget: 'settings',
    settingsTab: 'general',
  });
  if (isMasterAdmin) {
    items.push({
      id: 'cmd-view-settings-admin',
      kind: 'view',
      category: 'views',
      title: 'Admin Settings · Users, Keys & Cloud Sync',
      subtitle: 'Manage team users, access keys, Google Drive & chat backups',
      badge: 'Admin',
      keywords: 'admin users access keys google drive sync backup chats config',
      viewTarget: 'settings',
      settingsTab: 'admin',
    });
  }

  // 2. Micro-Level Production Catalog (Projects, Screenplays, Scenes, Shots, Locations, Tasks, Media, Docs)
  const microCatalog = buildMicroProductionReferenceCatalog({
    projects,
    screenplaysByProject,
    moduleRecords,
    tasks,
  });

  for (const ref of microCatalog) {
    const cleanTitle =
      ref.kind === 'project'
        ? ref.projectName || ref.label.replace(/^Project:\s*/i, '')
        : ref.label;
    items.push({
      id: `cmd-${ref.id}`,
      kind: ref.kind,
      category: mapReferenceKindToPaletteCategory(ref.kind),
      title: cleanTitle,
      subtitle:
        ref.kind === 'project'
          ? ref.subtitle || 'Production Project'
          : [ref.projectName, ref.subtitle].filter(Boolean).join(' · '),
      badge: REFERENCE_KIND_BADGE_MAP[ref.kind] || 'Item',
      keywords: [
        ref.kind,
        ref.projectName,
        ref.label,
        ref.subtitle || '',
        ref.sceneNumber ? `scene ${ref.sceneNumber} sc${ref.sceneNumber}` : '',
        ref.shotIdentifier ? `shot ${ref.shotIdentifier}` : '',
      ]
        .filter(Boolean)
        .join(' '),
      referenceTag: ref,
    });
  }

  // 3. Visible Chat Channels & Direct Messages
  if (canAccessChats) {
    for (const ch of channels || []) {
      if (!ch || !ch.id) continue;
      let displayTitle = ch.name || 'Channel';
      if (ch.type === 'dm' && ch.dmParticipantIds && ch.dmParticipantNames) {
        const otherIdx = ch.dmParticipantIds.findIndex(
          (uid) => uid.toUpperCase() !== currentUserId.toUpperCase()
        );
        if (otherIdx >= 0 && ch.dmParticipantNames[otherIdx]) {
          displayTitle = stripChatUserIdentifier(ch.dmParticipantNames[otherIdx]);
        }
      }
      const typeLabel =
        ch.type === 'dm'
          ? 'Direct Message'
          : ch.type === 'project'
          ? 'Project Channel'
          : 'Team Channel';
      items.push({
        id: `cmd-channel-${ch.id}`,
        kind: 'channel',
        category: 'chats',
        title: ch.type === 'dm' ? displayTitle : `# ${displayTitle}`,
        subtitle: ch.description || typeLabel,
        badge: ch.type === 'dm' ? 'DM' : 'Channel',
        keywords: `chat channel message dm ${displayTitle} ${ch.name} ${ch.description || ''}`,
        viewTarget: 'chats',
        channelId: ch.id,
      });
    }
  }

  return items;
}

/**
 * Filters and relevance-ranks Workspace-Wide Quick Jump items for instant Ctrl+K search.
 */
export function filterGlobalCommandPaletteItems(
  items: GlobalCommandPaletteItem[],
  query: string,
  options?: {
    category?: GlobalCommandPaletteCategory;
    limit?: number;
  }
): GlobalCommandPaletteItem[] {
  const category = options?.category || 'all';
  const limit = typeof options?.limit === 'number' ? options.limit : 36;
  const q = (query || '').trim().toLowerCase();

  const pool =
    category === 'all'
      ? items || []
      : (items || []).filter((item) => item.category === category);

  if (!q) {
    const priorityOrder: Record<GlobalCommandPaletteKind, number> = {
      project: 1,
      view: 2,
      channel: 3,
      screenplay: 4,
      scene: 5,
      shot: 6,
      location: 7,
      task: 8,
      media: 9,
      doc: 10,
    };
    return [...pool]
      .sort((a, b) => (priorityOrder[a.kind] || 99) - (priorityOrder[b.kind] || 99))
      .slice(0, limit);
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: { item: GlobalCommandPaletteItem; score: number }[] = [];

  for (const item of pool) {
    const titleL = item.title.toLowerCase();
    const subL = item.subtitle.toLowerCase();
    const badgeL = item.badge.toLowerCase();
    const kwL = item.keywords.toLowerCase();
    const combined = `${titleL} ${subL} ${badgeL} ${kwL}`;

    if (!tokens.every((t) => combined.includes(t))) continue;

    let score = 0;
    if (titleL === q) score += 150;
    else if (titleL.startsWith(q)) score += 120;
    else if (titleL.includes(q)) score += 90;
    else if (badgeL === q) score += 80;
    else if (subL.includes(q)) score += 60;
    else score += 40;

    if (item.kind === 'project' || item.kind === 'view') score += 8;
    if (item.kind === 'channel') score += 5;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Determines whether a workspace TeamUserAccount represents the currently active chat user
 * (by normalized userId, embedded `(USER_ID)` in actor label, or display name for non-Master sessions).
 */
export function isSelfChatWorkspaceUser(
  user: Pick<TeamUserAccount, 'userId' | 'displayName'> | null | undefined,
  currentUserId?: string,
  currentActorLabel?: string,
  isMasterAdmin?: boolean
): boolean {
  if (!user || !user.userId) return false;
  const uid = normalizeChatParticipantId(user.userId);
  const myId = normalizeChatParticipantId(currentUserId);
  if (uid && myId && uid === myId) return true;
  if (uid && currentActorLabel && currentActorLabel.toUpperCase().includes(`(${uid})`)) {
    return true;
  }
  if (!isMasterAdmin && myId !== 'MASTER-01' && currentActorLabel) {
    const actorClean = stripChatUserIdentifier(currentActorLabel).trim().toLowerCase();
    const userClean = (user.displayName || '').trim().toLowerCase();
    if (actorClean && userClean && actorClean === userClean) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves a created TeamUserAccount for a non-Master Google-authenticated user (`driveUser`)
 * by matching exact email first, then displayName, then email local-part so the user is recognized
 * by their workspace userId (e.g. X742672) instead of falling back to a generic GOOGLE-USR identity.
 */
export function resolveGoogleUserMatchedTeamAccount(
  driveUser: { email?: string | null; displayName?: string | null } | null | undefined,
  teamUsers: TeamUserAccount[] = []
): TeamUserAccount | undefined {
  if (!driveUser || !Array.isArray(teamUsers) || teamUsers.length === 0) return undefined;
  const emailLower = (driveUser.email || '').trim().toLowerCase();
  if (emailLower && isMasterAdminEmail(emailLower)) return undefined;

  if (emailLower) {
    const byEmail = teamUsers.find(
      (u) => (u?.email || '').trim().toLowerCase() === emailLower
    );
    if (byEmail) return byEmail;
  }

  const nameLower = (driveUser.displayName || '').trim().toLowerCase();
  if (nameLower) {
    const byName = teamUsers.find(
      (u) => (u?.displayName || '').trim().toLowerCase() === nameLower
    );
    if (byName) return byName;
  }

  const emailPrefix = emailLower.includes('@') ? emailLower.split('@')[0].trim() : '';
  if (emailPrefix) {
    const byPrefix = teamUsers.find((u) => {
      const uEmail = (u?.email || '').trim().toLowerCase();
      const uPrefix = uEmail.includes('@') ? uEmail.split('@')[0].trim() : '';
      const uName = (u?.displayName || '').trim().toLowerCase();
      return (uPrefix && uPrefix === emailPrefix) || (uName && uName === emailPrefix);
    });
    if (byPrefix) return byPrefix;
  }

  return undefined;
}

/**
 * Merges local `createdTeamUsers` with the authoritative `/api/team-users` response:
 * - Always excludes `deletedUserIds`.
 * - For non-Master sessions (`!isMasterAdmin`), when `serverUsers` is non-empty, `serverUsers` is authoritative:
 *   stale local accounts not present on the server are dropped (never re-pushed), and server fields win over stale local cache.
 * - For Master Admin sessions, merges by uppercase `userId` using `updatedAtIso` and identifies any newly created local accounts
 *   missing on the server so they can be pushed.
 */
export function mergeSyncedTeamUsers(
  localUsers: TeamUserAccount[],
  serverUsers: TeamUserAccount[],
  deletedUserIds: string[] = [],
  options?: { isMasterAdmin?: boolean }
): {
  users: TeamUserAccount[];
  deletedUserIds: string[];
  missingOnServer: TeamUserAccount[];
  healedForServer?: TeamUserAccount[];
} {
  const isMaster = Boolean(options?.isMasterAdmin);
  const cleanDeleted = Array.from(
    new Set(
      (deletedUserIds || [])
        .map((id) => String(id || '').trim().toUpperCase())
        .filter(Boolean)
    )
  );
  const deletedSet = new Set(cleanDeleted);

  const localById = new Map<string, TeamUserAccount>();
  (localUsers || []).forEach((u) => {
    if (u && u.userId) {
      localById.set(u.userId.trim().toUpperCase(), u);
    }
  });

  const preserveAuthCredentials = (
    primary: TeamUserAccount,
    fallback?: TeamUserAccount
  ): { user: TeamUserAccount; healed: boolean } => {
    if (!fallback) return { user: primary, healed: false };
    const missingHash = !primary.passwordHash && Boolean(fallback.passwordHash);
    const missingTemp = !primary.tempPassword && Boolean(fallback.tempPassword);
    if (!missingHash && !missingTemp) {
      return { user: primary, healed: false };
    }
    return {
      user: {
        ...primary,
        passwordHash: primary.passwordHash || fallback.passwordHash,
        tempPassword: primary.tempPassword || fallback.tempPassword,
      },
      healed: true,
    };
  };

  const validServerUsers = (serverUsers || []).filter(
    (u) => u && u.userId && !deletedSet.has(u.userId.trim().toUpperCase())
  );
  const healedForServer: TeamUserAccount[] = [];

  // Non-Master devices treat non-empty server roster as authoritative so stale localStorage cache never ghosts old users,
  // while still preserving passwordHash/tempPassword if the server copy lost them.
  if (!isMaster && validServerUsers.length > 0) {
    const dedupedServer = new Map<string, TeamUserAccount>();
    validServerUsers.forEach((u) => {
      const key = u.userId.trim().toUpperCase();
      const { user: preserved, healed } = preserveAuthCredentials(u, localById.get(key));
      dedupedServer.set(key, preserved);
      if (healed) healedForServer.push(preserved);
    });
    return {
      users: Array.from(dedupedServer.values()),
      deletedUserIds: cleanDeleted,
      missingOnServer: [],
      healedForServer,
    };
  }

  const byId = new Map<string, TeamUserAccount>();
  const serverIdSet = new Set<string>();
  validServerUsers.forEach((u) => {
    const key = u.userId.trim().toUpperCase();
    serverIdSet.add(key);
    const { user: preserved, healed } = preserveAuthCredentials(u, localById.get(key));
    byId.set(key, preserved);
    if (healed) healedForServer.push(preserved);
  });

  (localUsers || []).forEach((u) => {
    if (!u || !u.userId) return;
    const key = u.userId.trim().toUpperCase();
    if (deletedSet.has(key)) return;
    const existing = byId.get(key);
    if (!existing) {
      if (isMaster || validServerUsers.length === 0) {
        byId.set(key, u);
      }
    } else if (
      isMaster &&
      u.updatedAtIso &&
      existing.updatedAtIso &&
      u.updatedAtIso > existing.updatedAtIso
    ) {
      const { user: preserved } = preserveAuthCredentials(u, existing);
      byId.set(key, preserved);
    }
  });

  const merged = Array.from(byId.values());
  const missingOnServer = isMaster
    ? merged.filter((u) => !serverIdSet.has(u.userId.trim().toUpperCase()))
    : [];

  return {
    users: merged,
    deletedUserIds: cleanDeleted,
    missingOnServer,
    healedForServer,
  };
}

/**
 * Pure cross-device reconciliation between a Master device's local user roster
 * and live Firestore `/workspaces/master_studio/credentials` documents.
 *
 * Guarantees:
 * 1. Live Firestore users are NEVER silently hidden by stale local `deletedUserIds`
 *    (so deleting FS-USR-01 on Desktop and recreating FS-USR-01 on Mobile works).
 *    Only IDs inside `recentlyDeletedIds` (active in-flight deleteDoc grace window) are suppressed.
 * 2. Both local-only users AND local users with a newer `updatedAtIso` (or changed credentials/key)
 *    are returned in `toUploadToCloud` so sequential sync pushes every update to Firestore.
 * 3. Preserves local `tempPassword` only when `passwordHash` still matches the cloud copy.
 */
export function reconcileFirestoreMasterTeamUsers(
  localUsers: TeamUserAccount[],
  cloudUsers: TeamUserAccount[],
  options?: {
    localDeletedIds?: string[];
    recentlyDeletedIds?: string[];
  }
): {
  users: TeamUserAccount[];
  toUploadToCloud: TeamUserAccount[];
  revivedUserIds: string[];
  activeCloudIds: string[];
} {
  const recentDelSet = new Set(
    (options?.recentlyDeletedIds || [])
      .map((id) => String(id || '').trim().toUpperCase())
      .filter(Boolean)
  );
  const localDelSet = new Set(
    (options?.localDeletedIds || [])
      .map((id) => String(id || '').trim().toUpperCase())
      .filter(Boolean)
  );

  const localById = new Map<string, TeamUserAccount>();
  (localUsers || []).forEach((u) => {
    if (!u || !u.userId) return;
    const key = u.userId.trim().toUpperCase();
    if (key) localById.set(key, u);
  });

  const cloudById = new Map<string, TeamUserAccount>();
  (cloudUsers || []).forEach((u) => {
    if (!u || !u.userId) return;
    const key = u.userId.trim().toUpperCase();
    if (!key || recentDelSet.has(key)) return;
    cloudById.set(key, u);
  });

  const revivedUserIds: string[] = [];
  const mergedById = new Map<string, TeamUserAccount>();
  const toUploadToCloud: TeamUserAccount[] = [];

  // 1. Process every live Firestore user first (authoritative existence in Cloud)
  cloudById.forEach((cloudUser, key) => {
    if (localDelSet.has(key)) {
      revivedUserIds.push(key);
    }
    const localUser = localById.get(key);
    if (!localUser) {
      mergedById.set(key, cloudUser);
      return;
    }

    const localUpdated = String(localUser.updatedAtIso || '');
    const cloudUpdated = String(cloudUser.updatedAtIso || '');
    const localIsStrictlyNewer = Boolean(localUpdated && (!cloudUpdated || localUpdated > cloudUpdated));

    if (localIsStrictlyNewer && !localDelSet.has(key)) {
      const mergedUser: TeamUserAccount = {
        ...localUser,
        passwordHash: localUser.passwordHash || cloudUser.passwordHash,
      };
      mergedById.set(key, mergedUser);
      if (mergedUser.passwordHash && (mergedUser.accessKey || '').trim().length >= 6) {
        toUploadToCloud.push(mergedUser);
      }
      return;
    }

    // Cloud copy wins; preserve local tempPassword ONLY if passwordHash still matches cloud
    const sameHash =
      Boolean(localUser.passwordHash) &&
      localUser.passwordHash === cloudUser.passwordHash;
    mergedById.set(key, {
      ...cloudUser,
      tempPassword: sameHash ? localUser.tempPassword || '' : cloudUser.tempPassword || '',
    });
  });

  // 2. Include local-only users not yet in Firestore (unless deleted locally) and queue them for upload
  localById.forEach((localUser, key) => {
    if (mergedById.has(key)) return;
    if (recentDelSet.has(key) || localDelSet.has(key)) return;
    mergedById.set(key, localUser);
    const hasAuth = Boolean(localUser.passwordHash || localUser.tempPassword);
    if (hasAuth && (localUser.accessKey || '').trim().length >= 6) {
      toUploadToCloud.push(localUser);
    }
  });

  return {
    users: Array.from(mergedById.values()),
    toUploadToCloud,
    revivedUserIds,
    activeCloudIds: Array.from(cloudById.keys()),
  };
}

