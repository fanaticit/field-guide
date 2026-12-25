// ─────────────────────────────────────────────────────────────
// runs.ts — Speed run boards: times, grades, places and names.
// ─────────────────────────────────────────────────────────────

export type RunMode = 'arena' | 'apex';
export type RunControls = 'touch' | 'controller' | 'keyboard';
export type Grade = 'S' | 'A' | 'B' | 'C';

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
  adventurer_ids: string[];
  note: string | null;
  monster: { name: string; icon: string | null } | null;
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
}

export const MODE_LABEL: Record<RunMode, string> = { arena: 'Arena', apex: 'Apex Challenge' };
export const VARIANTS: Record<RunMode, { id: string; label: string }[]> = {
  arena: [
    { id: 'solo', label: 'Solo' },
    { id: 'squad', label: 'Squad' },
  ],
  apex: [
    { id: 'normal', label: 'Normal' },
    { id: 'veteran', label: 'Veteran' },
    { id: 'apex', label: 'Apex' },
  ],
};
export const CONTROLS: { id: RunControls; label: string }[] = [
  { id: 'touch', label: 'Touch' },
  { id: 'controller', label: 'Controller' },
  { id: 'keyboard', label: 'Keyboard & mouse' },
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

/** Arena: "21 Dec – 28 Dec". The week turns over at 05:00 game time, which is Sunday evening in UTC. */
export function weekLabel(board: RunBoard): string {
  const shift = (iso: string) => new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(0, 10);
  return `${dayMonth(shift(board.starts_at))} – ${dayMonth(shift(board.ends_at))}`;
}

export const variantLabel = (b: Pick<RunBoard, 'mode' | 'variant'>) =>
  VARIANTS[b.mode].find((v) => v.id === b.variant)?.label ?? b.variant;

/** "Arena Solo" · "Apex Challenge: Veteran" */
export const boardLabel = (b: RunBoard) =>
  b.mode === 'arena' ? `Arena ${variantLabel(b)}` : `${MODE_LABEL.apex}: ${variantLabel(b)}`;

/** When the board ran: "21 Dec – 28 Dec" · "Season 1" */
export const boardPeriod = (b: RunBoard) => (b.mode === 'arena' ? weekLabel(b) : `Season ${b.season}`);

/** Opens the run on its board */
export const runPath = (run: Pick<Run, 'board_id' | 'id' | 'co_op'>) =>
  `/speed-runs?board=${run.board_id}${run.co_op ? '&coop=1' : ''}&run=${run.id}`;

/** Each hunter's best run, fastest first, with places (equal times share a place). */
export function rankRuns(runs: Run[]): { run: Run; place: number }[] {
  const best = new Map<string, Run>();
  for (const r of runs) {
    const b = best.get(r.author_id);
    if (!r.hidden && (!b || r.time_ms < b.time_ms)) best.set(r.author_id, r);
  }
  const sorted = [...best.values()].sort((a, b) => a.time_ms - b.time_ms || a.created_at.localeCompare(b.created_at));
  return sorted.map((run) => ({ run, place: sorted.findIndex((r) => r.time_ms === run.time_ms) + 1 }));
}

export const ordinal = (n: number) => {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

/** Opens a run's armour on the Armour page */
export const armourPath = (armour: string) => `/armory/armour?${armour}`;

/** The adventurers in a run, the one played first */
export function runParty(run: Run): { adventurerId: string; build: BuildRef | null; played: boolean }[] {
  return [
    { adventurerId: run.adventurer_id, build: run.build, played: true },
    { adventurerId: run.support_1_id, build: run.support_1_build, played: false },
    { adventurerId: run.support_2_id, build: run.support_2_build, played: false },
    { adventurerId: run.support_3_id, build: run.support_3_build, played: false },
  ].flatMap((m) => (m.adventurerId ? [{ ...m, adventurerId: m.adventurerId }] : []));
}
