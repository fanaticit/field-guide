import { msg } from '../i18n/translate';
// ─────────────────────────────────────────────────────────────
// runs.ts — Speed run boards: times, grades, places and names.
// ─────────────────────────────────────────────────────────────

export type RunMode = 'extreme' | 'arena' | 'apex' | 'monster' | 'radiant';
export type RunControls = 'touch' | 'controller' | 'keyboard';
export type Grade = 'S' | 'A' | 'B' | 'C';

export interface BoardMonster {
  name: string;
  icon: string | null;
  weaknesses: string[] | null;
  is_spoiler: boolean | null;
  sort_order?: number | null;
}

export interface RunBoard {
  id: string;
  mode: RunMode;
  season: number;
  week: number | null;
  variant: string;
  starts_at: string;
  ends_at: string;
  s_ms: number;
  a_ms: number;
  b_ms: number;
  limit_ms: number;
  /** Arena: who hunters can play. Radiant Hunt: who earns bonus coins. */
  adventurer_ids: string[];
  note: string | null;
  monster_id: string | null;
  monster: BoardMonster | null;
  /** The second fight of a Monster Challenge tier */
  monster_2_id: string | null;
  monster_2: BoardMonster | null;
}

export interface BuildRef {
  id: string;
  title: string;
}

export interface Run {
  id: string;
  board_id: string;
  author_id: string;
  time_ms: number;
  video_url: string;
  adventurer_id: string | null;
  support_1_id: string | null;
  support_2_id: string | null;
  support_3_id: string | null;
  /** Second squad (Monster Challenge) */
  s2_adventurer_id: string | null;
  s2_armour: string | null;
  s2_support_1_id: string | null;
  s2_support_2_id: string | null;
  s2_support_3_id: string | null;
  /** Radiant Hunt: difficulty 1-10 and how many Advanced Challenges (0-3). 0 elsewhere. */
  difficulty: number;
  modifiers: number;
  co_op: boolean;
  controls: RunControls | null;
  hunting_power: number | null;
  tips: string | null;
  hidden: boolean;
  created_at: string;
  author: { username: string; profile_image_at: string | null } | null;
  build: BuildRef | null;
  /** Five armour pieces as an Armour page link query (p=…&o=…&r=…) */
  armour: string | null;
  support_1_build: BuildRef | null;
  support_2_build: BuildRef | null;
  support_3_build: BuildRef | null;
  s2_build: BuildRef | null;
  s2_support_1_build: BuildRef | null;
  s2_support_2_build: BuildRef | null;
  s2_support_3_build: BuildRef | null;
}

interface ModeInfo {
  label: string;
  /** How a run is made up: 0 = the game picks everything, 1 or 2 squads of the hunter's own */
  squads: 0 | 1 | 2;
  /** How often new boards come: weeks and cycles are named by date, seasons by number. Hunts never change, and have a board per monster. */
  period: 'week' | 'cycle' | 'season' | 'hunt';
  /** Solo and co-op runs are ranked apart */
  coOp?: boolean;
  /** The type a visitor sees first, when it isn't the first one below */
  startOn?: string;
  /** What the types below are called */
  typeLabel: string;
  /** Types in one period; a mode with one type shows no choice */
  variants: { id: string; label: string; full?: string }[];
}

export const MODES: Record<RunMode, ModeInfo> = {
  extreme: {
    label: msg('Extreme Free Hunt'),
    squads: 1,
    period: 'hunt',
    coOp: true,
    typeLabel: 'Level',
    variants: [
      { id: 'lv16', label: msg('Level 16') },
      { id: 'lv15', label: msg('Level 15') },
    ],
  },
  arena: {
    label: msg('Arena'),
    squads: 0,
    period: 'week',
    typeLabel: 'Arena type',
    variants: [
      { id: 'solo', label: msg('Solo') },
      { id: 'squad', label: 'Squad' },
    ],
  },
  radiant: { label: msg('Radiant Hunt'), squads: 1, period: 'week', typeLabel: 'Type', variants: [{ id: 'solo', label: msg('Weekly hunt') }] },
  monster: {
    label: msg('Monster Challenge'),
    squads: 2,
    period: 'cycle',
    typeLabel: 'Master tier',
    variants: [1, 2, 3, 4].map((t) => ({ id: `master-${t}`, label: `Tier ${t}`, full: `Master Tier ${t}` })),
  },
  apex: {
    label: msg('Apex Challenge'),
    squads: 1,
    period: 'season',
    coOp: true,
    startOn: 'apex',
    typeLabel: 'Difficulty',
    variants: [
      { id: 'normal', label: 'Normal' },
      { id: 'veteran', label: 'Veteran' },
      { id: 'apex', label: 'Apex' },
    ],
  },
};
export const MODE_IDS = Object.keys(MODES) as RunMode[];
export const PERIOD_LABEL = { week: 'Week', cycle: 'Cycle', season: 'Season', hunt: 'Monster' };
/** Hunts have one board per monster, which never closes */
export const isHunt = (mode: RunMode) => MODES[mode].period === 'hunt';
/** Radiant Hunt ranks by difficulty first, and shows no S/A/B rank */
export const MAX_DIFFICULTY = 10;
export const CONTROLS: { id: RunControls; label: string }[] = [
  { id: 'touch', label: 'Touch' },
  { id: 'controller', label: 'Controller' },
  { id: 'keyboard', label: msg('Keyboard & mouse') },
];

/** "3:21.45"; hundredths are left out when the hunter didn't give them */
export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const hundredths = Math.floor((ms % 1000) / 10);
  const base = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return hundredths ? `${base}.${String(hundredths).padStart(2, '0')}` : base;
}

/**
 * Reads a time typed any of the ways hunters write them: 3:21, 3:21.45,
 * 3'21"45, 3m21s, or only digits (321 = 3:21, 32145 = 3:21.45), so a phone's
 * number pad is enough.
 */
export function parseTime(text: string): number | null {
  const t = text.trim();
  if (!t || /[^\d\s:.,'"′″’”msMS]/.test(t)) return null;
  let parts = t.match(/\d+/g) ?? [];
  if (parts.length === 1) {
    const d = parts[0];
    if (d.length === 3 || d.length === 4) parts = [d.slice(0, -2), d.slice(-2)];
    else if (d.length === 5 || d.length === 6) parts = [d.slice(0, -4), d.slice(-4, -2), d.slice(-2)];
    else return null;
  }
  if (parts.length > 3) return null;
  const [m = '', s = '', f = '0'] = parts;
  if (!m || !s || m.length > 2 || s.length > 2 || f.length > 3 || Number(s) > 59) return null;
  return (Number(m) * 60 + Number(s)) * 1000 + Number(f.padEnd(3, '0'));
}

export function gradeOf(board: Pick<RunBoard, 's_ms' | 'a_ms' | 'b_ms'>, ms: number): Grade {
  return ms <= board.s_ms ? 'S' : ms <= board.a_ms ? 'A' : ms <= board.b_ms ? 'B' : 'C';
}

const dayMonth = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** "21 Dec – 28 Dec". Weeks turn over on Monday 05:00 UTC, Monster Challenge cycles on Sunday 20:00 UTC (already Monday in game). */
export function weekLabel(board: RunBoard): string {
  const shift = (iso: string) => new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(0, 10);
  return `${dayMonth(shift(board.starts_at))} – ${dayMonth(shift(board.ends_at))}`;
}

const variantOf = (b: Pick<RunBoard, 'mode' | 'variant'>) => MODES[b.mode].variants.find((v) => v.id === b.variant);

/** "Arena Solo" · "Apex Challenge: Veteran" · "Monster Challenge: Master Tier 2" · "Radiant Hunt" · "Extreme Free Hunt" */
export function boardLabel(b: Pick<RunBoard, 'mode' | 'variant'>): string {
  const { label, variants } = MODES[b.mode];
  if (variants.length === 1 || isHunt(b.mode)) return label;
  const v = variantOf(b);
  return b.mode === 'arena' ? `${label} ${v?.label ?? b.variant}` : `${label}: ${v?.full ?? v?.label ?? b.variant}`;
}

/** When the board ran: "21 Dec – 28 Dec" · "Season 1". A hunt has its level instead: "Level 16" */
export const boardPeriod = (b: RunBoard) =>
  isHunt(b.mode) ? (variantOf(b)?.label ?? b.variant) : b.week !== null ? weekLabel(b) : `Season ${b.season}`;

export const isLive = (b: RunBoard) => Date.parse(b.ends_at) > Date.now();

export const samePeriod = (a: RunBoard, b: RunBoard) =>
  a.mode === b.mode && (isHunt(a.mode) ? a.monster_id === b.monster_id : a.season === b.season && a.week === b.week);

/** One board for each week, cycle, season or hunt of a mode, in the order given */
export function periodsOf(boards: RunBoard[], mode: RunMode): RunBoard[] {
  const mine = boards.filter((b) => b.mode === mode);
  return mine.filter((b, i) => mine.findIndex((x) => samePeriod(x, b)) === i);
}

/** The types that a board's week, cycle or season has */
export const typesOf = (boards: RunBoard[], board: RunBoard) =>
  MODES[board.mode].variants.filter((v) => boards.some((b) => samePeriod(b, board) && b.variant === v.id));

/** The board of one type in the same week, cycle or season as `period`, or `period` itself if it has none */
export const boardOfType = (boards: RunBoard[], period: RunBoard, variant: string) =>
  boards.find((b) => samePeriod(b, period) && b.variant === variant) ?? period;

/** "Rathian" · "Radiant Barroth, then Barroth" */
export const boardMonsters = (b: RunBoard) =>
  [b.monster?.name ?? 'Unknown monster', b.monster_2?.name].filter(Boolean).join(', then ');

/** Where a mode opens: its newest week, cycle or season, on the type it starts on */
export function firstBoard(boards: RunBoard[], mode: RunMode): RunBoard | undefined {
  const newest = boards.find((b) => b.mode === mode); // newest first, then in order of type
  return newest && boardOfType(boards, newest, MODES[mode].startOn ?? newest.variant);
}

/** Names one board in a sentence: "Arena Solo, 21 Dec – 28 Dec" · "Extreme Free Hunt: Zinogre, co-op" */
export const boardName = (b: RunBoard, coOp: boolean) =>
  [isHunt(b.mode) ? `${boardLabel(b)}: ${boardMonsters(b)}` : boardLabel(b), coOp && 'co-op', !isHunt(b.mode) && boardPeriod(b)].filter(Boolean).join(', ');

/** Opens the run on its board */
export const runPath = (run: Pick<Run, 'board_id' | 'id' | 'co_op'>) =>
  `/speed-runs?board=${run.board_id}${run.co_op ? '&coop=1' : ''}&run=${run.id}`;

type Result = Pick<Run, 'time_ms' | 'difficulty' | 'modifiers'>;
/** Better results first: higher difficulty, more Advanced Challenges, then the quicker time */
export const compareResults = (a: Result, b: Result) =>
  b.difficulty - a.difficulty || b.modifiers - a.modifiers || a.time_ms - b.time_ms;

/** Each hunter's best run, best first, with places (equal results share a place). */
export function rankRuns(runs: Run[]): { run: Run; place: number }[] {
  const best = new Map<string, Run>();
  for (const r of runs) {
    const b = best.get(r.author_id);
    if (!r.hidden && (!b || compareResults(r, b) < 0)) best.set(r.author_id, r);
  }
  const sorted = [...best.values()].sort((a, b) => compareResults(a, b) || a.created_at.localeCompare(b.created_at));
  return sorted.map((run) => ({ run, place: sorted.findIndex((r) => compareResults(r, run) === 0) + 1 }));
}

export const ordinal = (n: number) => {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

export interface LinkedGear {
  kind: 'build' | 'armour';
  path: string;
}
/** What each adventurer the hunter played is linked to: a shared build, or armour */
export const linkedGear = (r: Run): LinkedGear[] =>
  runSquads(r).flatMap(({ members, armour }): LinkedGear[] => {
    const build = members.find((m) => m.played)?.build;
    if (build) return [{ kind: 'build', path: `/armory/planner/${build.id}` }];
    return armour ? [{ kind: 'armour', path: armourPath(armour) }] : [];
  });

/** Opens a run's armour on the Armour page */
export const armourPath = (armour: string) => `/armory/armour?${armour}`;

export interface PartyMember {
  adventurerId: string;
  build: BuildRef | null;
  /** The one the hunter controlled */
  played: boolean;
}
export interface RunSquad {
  members: PartyMember[];
  armour: string | null;
}

/** The squads in a run, the adventurer played first in each. One for most modes, two for Monster Challenge. */
export function runSquads(r: Run): RunSquad[] {
  const squad = (armour: string | null, members: [string | null, BuildRef | null][]): RunSquad => ({
    armour,
    members: members.flatMap(([adventurerId, build], i) => (adventurerId ? [{ adventurerId, build, played: i === 0 }] : [])),
  });
  return [
    squad(r.armour, [
      [r.adventurer_id, r.build],
      [r.support_1_id, r.support_1_build],
      [r.support_2_id, r.support_2_build],
      [r.support_3_id, r.support_3_build],
    ]),
    squad(r.s2_armour, [
      [r.s2_adventurer_id, r.s2_build],
      [r.s2_support_1_id, r.s2_support_1_build],
      [r.s2_support_2_id, r.s2_support_2_build],
      [r.s2_support_3_id, r.s2_support_3_build],
    ]),
  ].filter((s) => s.members.length);
}
