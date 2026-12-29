import { msg } from '../../i18n/translate';
// ─────────────────────────────────────────────────────────────
// objectivesLogic.ts — Rules engine for the Seasonal › Objectives page.
//
// Works out which held Anonymous Requests can be cleared in the same hunt:
//   • Free Hunts: same monster at the chosen difficulty → one hunt
//     (Hunt + Capture → just capture it). Never combined with Field quests.
//   • Field quests share a hunt when every rule agrees:
//       species  — same species, or one side is "any Radiant" (no species)
//       region   — same region, or one is any region
//       weapon   — same class, or one is any weapon (melee + ranged never)
//       radiant  — radiant monsters can't be captured, so a Radiant quest
//                  never shares a hunt with a Capture quest
//       capture  — a capture counts as a hunt, so Hunt + Capture combine
// Every rule is pairwise, so a group is valid when all its pairs are. With
// at most 10 quests every subset is checked to find the fewest hunts.
// Pure functions — no React, no Supabase.
// ─────────────────────────────────────────────────────────────

export const MAX_HELD = 10;
export const SEASON = 'S1';

/**
 * Last day of the current season (server date, YYYY-MM-DD). Season-limited rewards
 * end with it. Season 1 runs 24 Dec 2026 – 18 Feb 2027 (ends 19:59 UTC, from the game's
 * season table), so we count whole days. Update this when a new season starts (null hides the countdown).
 */
export const SEASON_END: { date: string; label: string } | null = { date: '2027-02-18', label: msg('18 Feb 2027') };

/** Whole days from today until the season's last day: 0 on the last day, negative once it has ended. */
export function seasonDaysLeft(now: number = Date.now()): number | null {
  if (!SEASON_END) return null;
  const [y, m, d] = SEASON_END.date.split('-').map(Number);
  const today = new Date(now);
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.round((Date.UTC(y, m - 1, d) - todayUtc) / 86_400_000);
}

/** e.g. "15 days left", "Last day", "Ended" */
export function seasonEndText(days: number): string {
  if (days < 0) return 'Ended';
  if (days === 0) return 'Last day';
  return `${days} day${days === 1 ? '' : 's'} left`;
}

/** In the order the game unlocks them */
export const REGIONS = ['Giantwood Locale', 'Searing Plains', 'Rotfall Abyss', 'Grand Archipelago', 'Magma Lake'] as const;
export const SPECIES_ORDER = ['fanged_wyvern', 'bird_wyvern', 'brute_wyvern', 'flying_wyvern', 'piscine_wyvern'] as const;
export const DIFFICULTIES = [1, 2, 3, 4, 5, 6] as const;
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

export interface AnonQuest {
  id: string;
  season: string;
  title: string;
  client: string | null;
  objective: string;
  mode: 'free_hunt' | 'field';
  action: 'hunt' | 'capture';
  monster_id: string | null;
  species: string | null;
  is_radiant: boolean;
  difficulty: number | null;
  region: string | null;
  weapon: 'any' | 'melee' | 'ranged';
  story: string | null;
  sort_order: number;
}

export interface MonsterLite {
  id: string;
  name: string;
  species: string | null;
  tier: string | null;
  is_radiant: boolean;
  parent_id: string | null;
  icon: string | null;
  sort_order: number | null;
}

/** What the hunter holds. Free Hunts follow the page's difficulty, so they store the monster, not a quest id. */
export type HeldEntry =
  | { uid: string; kind: 'free_hunt'; monsterId: string; action: 'hunt' | 'capture'; addedAt: number }
  | { uid: string; kind: 'field'; questId: string; addedAt: number };

export interface Resolved {
  uid: string;
  entry: HeldEntry;
  /** The quest at the current difficulty (missing if that monster has no quest at this difficulty) */
  quest: AnonQuest | null;
  monster: MonsterLite | null;
  /** Identical quests share this key */
  dupKey: string;
  label: string;
  /** Requirements used by the rules engine */
  req: Requirement;
}

export interface Requirement {
  mode: 'free_hunt' | 'field';
  monsterId: string | null;
  species: string | null;
  radiant: boolean;
  capture: boolean;
  region: string | null;
  weapon: 'any' | 'melee' | 'ranged';
}

export interface HuntGroup {
  /** A, B, C … */
  letter: string;
  items: Resolved[];
  plan: string;
  /** Monsters that satisfy every quest in the group */
  targets: MonsterLite[];
  hasDuplicate: boolean;
}

// ── Labels ─────────────────────────────────────────────────────

export function speciesLabel(s: string | null | undefined): string {
  if (!s) return 'monster';
  return s
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function weaponLabel(w: string): string {
  return w === 'melee' ? 'a melee weapon' : w === 'ranged' ? 'a ranged weapon' : 'any weapon';
}

/** Short label for a field quest, e.g. "Capture · Fanged Wyvern · Giantwood Locale" */
export function fieldQuestLabel(q: AnonQuest): string {
  const verb = q.action === 'capture' ? 'Capture' : 'Hunt';
  const target = q.is_radiant ? (q.species ? `Radiant ${speciesLabel(q.species)}` : 'a Radiant') : `a ${speciesLabel(q.species)}`;
  const where = q.region ? `in ${q.region}` : 'in the field';
  const weapon = q.weapon !== 'any' ? ` with ${weaponLabel(q.weapon)}` : '';
  return `${verb} ${target} ${where}${weapon}`;
}

// ── Lookups ────────────────────────────────────────────────────

export interface QuestIndex {
  quests: AnonQuest[];
  byId: Map<string, AnonQuest>;
  /** `${monsterId}|${action}|${difficulty}` → quest */
  freeHunt: Map<string, AnonQuest>;
  monsters: Map<string, MonsterLite>;
  /** Monsters that have Free Hunts, in family order (radiants next to their base) */
  roster: MonsterLite[];
  field: AnonQuest[];
}

export function familyRoot(m: MonsterLite, monsters: Map<string, MonsterLite>): MonsterLite {
  let cur = m;
  for (let i = 0; i < 4 && cur.parent_id; i++) {
    const p = monsters.get(cur.parent_id);
    if (!p) break;
    cur = p;
  }
  return cur;
}

export function monsterSortKey(m: MonsterLite, monsters: Map<string, MonsterLite>): [number, number, number] {
  const root = familyRoot(m, monsters);
  // Radiants sit right after their base monster
  return [root.sort_order ?? 9999, m.is_radiant ? 1 : 0, m.sort_order ?? 9999];
}

export function compareMonsters(a: MonsterLite, b: MonsterLite, monsters: Map<string, MonsterLite>): number {
  const ka = monsterSortKey(a, monsters);
  const kb = monsterSortKey(b, monsters);
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
  return a.name.localeCompare(b.name);
}

export function buildIndex(quests: AnonQuest[], monsterList: MonsterLite[]): QuestIndex {
  // The quest list knows each Free Hunt monster's species and radiant flag; use it where the
  // monsters table has none (some radiants were imported without a species).
  const fromQuests = new Map<string, { species: string | null; radiant: boolean }>();
  for (const q of quests) if (q.mode === 'free_hunt' && q.monster_id) fromQuests.set(q.monster_id, { species: q.species, radiant: q.is_radiant });
  const monsters = new Map(
    monsterList.map((m) => {
      const f = fromQuests.get(m.id);
      return [m.id, f ? { ...m, species: m.species ?? f.species, is_radiant: m.is_radiant || f.radiant } : m];
    }),
  );
  const byId = new Map(quests.map((q) => [q.id, q]));
  const freeHunt = new Map<string, AnonQuest>();
  const rosterIds = new Set<string>();
  for (const q of quests) {
    if (q.mode === 'free_hunt' && q.monster_id && q.difficulty) {
      freeHunt.set(`${q.monster_id}|${q.action}|${q.difficulty}`, q);
      rosterIds.add(q.monster_id);
    }
  }
  const roster = [...rosterIds]
    .map((id) => monsters.get(id))
    .filter((m): m is MonsterLite => Boolean(m))
    .sort((a, b) => compareMonsters(a, b, monsters));
  const field = quests.filter((q) => q.mode === 'field');
  return { quests, byId, freeHunt, monsters, roster, field };
}

// ── Resolve held entries ───────────────────────────────────────

export function resolveHeld(held: HeldEntry[], idx: QuestIndex, difficulty: number): Resolved[] {
  return held.map((entry) => {
    if (entry.kind === 'free_hunt') {
      const quest = idx.freeHunt.get(`${entry.monsterId}|${entry.action}|${difficulty}`) ?? null;
      const monster = idx.monsters.get(entry.monsterId) ?? null;
      const name = monster?.name ?? 'Unknown monster';
      return {
        uid: entry.uid,
        entry,
        quest,
        monster,
        dupKey: `fh|${entry.monsterId}|${entry.action}`,
        label: `${entry.action === 'capture' ? 'Capture' : 'Hunt'} ${name}`,
        req: {
          mode: 'free_hunt',
          monsterId: entry.monsterId,
          species: monster?.species ?? null,
          radiant: monster?.is_radiant ?? false,
          capture: entry.action === 'capture',
          region: null,
          weapon: 'any',
        },
      };
    }
    const quest = idx.byId.get(entry.questId) ?? null;
    return {
      uid: entry.uid,
      entry,
      quest,
      monster: null,
      dupKey: `f|${entry.questId}`,
      label: quest ? fieldQuestLabel(quest) : `Quest ${entry.questId}`,
      req: {
        mode: 'field',
        monsterId: null,
        species: quest?.species ?? null,
        radiant: quest?.is_radiant ?? false,
        capture: quest?.action === 'capture',
        region: quest?.region ?? null,
        weapon: quest?.weapon ?? 'any',
      },
    };
  });
}

// ── Rules ──────────────────────────────────────────────────────

export function compatible(a: Requirement, b: Requirement): boolean {
  if (a.mode !== b.mode) return false;
  if (a.mode === 'free_hunt') return a.monsterId === b.monsterId;
  if (a.species && b.species && a.species !== b.species) return false;
  if (a.region && b.region && a.region !== b.region) return false;
  if (a.weapon !== 'any' && b.weapon !== 'any' && a.weapon !== b.weapon) return false;
  // Radiant monsters can't be captured
  if ((a.radiant || b.radiant) && (a.capture || b.capture)) return false;
  return true;
}

/** Merge requirements of a (valid) group into the single hunt that clears them all */
export function mergeRequirements(reqs: Requirement[]): Requirement {
  const r: Requirement = { mode: reqs[0].mode, monsterId: null, species: null, radiant: false, capture: false, region: null, weapon: 'any' };
  for (const x of reqs) {
    r.monsterId = r.monsterId ?? x.monsterId;
    r.species = r.species ?? x.species;
    r.region = r.region ?? x.region;
    if (x.weapon !== 'any') r.weapon = x.weapon;
    r.radiant ||= x.radiant;
    r.capture ||= x.capture;
  }
  return r;
}

/**
 * Fewest hunts that clear every quest (minimum clique cover).
 * n ≤ ~12, so a subset DP is instant. Returns index groups.
 */
export function minimumHunts(reqs: Requirement[]): number[][] {
  const n = reqs.length;
  if (n === 0) return [];
  if (n > 14) {
    // Safety net: greedy for unexpectedly long lists
    const groups: number[][] = [];
    for (let i = 0; i < n; i++) {
      const g = groups.find((gr) => gr.every((j) => compatible(reqs[i], reqs[j])));
      if (g) g.push(i);
      else groups.push([i]);
    }
    return groups;
  }
  const full = (1 << n) - 1;
  const adj = reqs.map((a, i) => reqs.reduce((m, b, j) => (i !== j && compatible(a, b) ? m | (1 << j) : m), 0));
  const valid = new Uint8Array(1 << n);
  valid[0] = 1;
  for (let mask = 1; mask <= full; mask++) {
    const low = mask & -mask;
    const i = 31 - Math.clz32(low);
    const rest = mask ^ low;
    valid[mask] = valid[rest] && (rest & adj[i]) === rest ? 1 : 0;
  }
  const best = new Int16Array(1 << n).fill(-1);
  const pick = new Int32Array(1 << n);
  best[0] = 0;
  for (let mask = 1; mask <= full; mask++) {
    const low = mask & -mask;
    let bestVal = 1e4;
    let bestSub = low;
    // Every valid sub-group containing the lowest quest; larger groups first on ties
    for (let sub = mask; sub; sub = (sub - 1) & mask) {
      if (!(sub & low) || !valid[sub]) continue;
      const v = best[mask ^ sub] + 1;
      if (v < bestVal || (v === bestVal && popcount(sub) > popcount(bestSub))) {
        bestVal = v;
        bestSub = sub;
      }
    }
    best[mask] = bestVal;
    pick[mask] = bestSub;
  }
  const groups: number[][] = [];
  let mask = full;
  while (mask) {
    const sub = pick[mask];
    const g: number[] = [];
    for (let i = 0; i < n; i++) if (sub & (1 << i)) g.push(i);
    groups.push(g);
    mask ^= sub;
  }
  return groups;
}

function popcount(x: number): number {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

// ── Plans ──────────────────────────────────────────────────────

export function planText(req: Requirement, idx: QuestIndex, difficulty: number): string {
  const verb = req.capture ? 'Capture' : 'Hunt';
  if (req.mode === 'free_hunt') {
    const m = req.monsterId ? idx.monsters.get(req.monsterId) : null;
    return `${verb} ${m?.name ?? 'the monster'} in a Free Hunt (Difficulty ${ROMAN[difficulty]})`;
  }
  const target = req.radiant
    ? req.species
      ? `a Radiant ${speciesLabel(req.species)}`
      : 'any Radiant monster'
    : req.species
      ? `a ${speciesLabel(req.species)}`
      : 'any large monster';
  const where = req.region ? `in ${req.region}` : 'in the field (any region)';
  const weapon = req.weapon !== 'any' ? ` using ${weaponLabel(req.weapon)}` : '';
  return `${verb} ${target} ${where}${weapon}`;
}

/** Monsters (from the season's roster) that satisfy a merged field requirement */
export function targetsFor(req: Requirement, idx: QuestIndex): MonsterLite[] {
  if (req.mode === 'free_hunt') {
    const m = req.monsterId ? idx.monsters.get(req.monsterId) : null;
    return m ? [m] : [];
  }
  return idx.roster.filter(
    (m) =>
      (!req.species || m.species === req.species) &&
      (!req.radiant || m.is_radiant) &&
      // Radiants can't be captured
      (!req.capture || !m.is_radiant),
  );
}

// ── Grouping & ordering ────────────────────────────────────────

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function regionRank(r: string | null): number {
  if (!r) return 0;
  const i = (REGIONS as readonly string[]).indexOf(r);
  return i === -1 ? REGIONS.length + 1 : i + 1;
}

function itemSort(a: Resolved, b: Resolved, idx: QuestIndex): number {
  if (a.req.mode !== b.req.mode) return a.req.mode === 'free_hunt' ? -1 : 1;
  if (a.req.mode === 'free_hunt') {
    if (a.monster && b.monster && a.monster.id !== b.monster.id) return compareMonsters(a.monster, b.monster, idx.monsters);
    return Number(b.req.capture) - Number(a.req.capture);
  }
  const r = regionRank(a.req.region) - regionRank(b.req.region);
  if (r) return r;
  return (a.quest?.sort_order ?? 0) - (b.quest?.sort_order ?? 0);
}

export function buildGroups(items: Resolved[], idx: QuestIndex, difficulty: number): HuntGroup[] {
  // Free Hunts whose monster has no quest at this difficulty still group by monster
  const raw = minimumHunts(items.map((i) => i.req)).map((g) => g.map((i) => items[i]).sort((a, b) => itemSort(a, b, idx)));
  const dupCount = countDuplicates(items);
  const groups = raw.map((g) => {
    const merged = mergeRequirements(g.map((x) => x.req));
    return {
      letter: '',
      items: g,
      plan: planText(merged, idx, difficulty),
      targets: targetsFor(merged, idx),
      hasDuplicate: g.some((x) => (dupCount.get(x.dupKey) ?? 0) > 1),
    };
  });
  groups.sort((a, b) => {
    if (a.hasDuplicate !== b.hasDuplicate) return a.hasDuplicate ? -1 : 1;
    if (a.items.length !== b.items.length) return b.items.length - a.items.length;
    return itemSort(a.items[0], b.items[0], idx);
  });
  groups.forEach((g, i) => (g.letter = LETTERS[i] ?? String(i + 1)));
  return groups;
}

export function countDuplicates(items: Resolved[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const i of items) m.set(i.dupKey, (m.get(i.dupKey) ?? 0) + 1);
  return m;
}

export interface AreaSection {
  id: string;
  label: string;
  items: Resolved[];
}

/** "By area": Free Hunts (monster order), then Field by region (any region first) */
export function buildAreas(items: Resolved[], idx: QuestIndex): AreaSection[] {
  const sorted = [...items].sort((a, b) => itemSort(a, b, idx));
  const sections: AreaSection[] = [
    { id: 'free_hunt', label: msg('Free Hunts'), items: sorted.filter((i) => i.req.mode === 'free_hunt') },
    { id: 'any', label: msg('Field · Any region'), items: sorted.filter((i) => i.req.mode === 'field' && !i.req.region) },
    ...REGIONS.map((r) => ({ id: r, label: `Field · ${r}`, items: sorted.filter((i) => i.req.mode === 'field' && i.req.region === r) })),
  ];
  return sections.filter((s) => s.items.length > 0);
}
