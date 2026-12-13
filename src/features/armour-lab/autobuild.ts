// ─────────────────────────────────────────────────────────────
// Auto Build — picks the armour that reaches the wanted skills, in
// priority order, at the hunter's rarity.
//
// Strict priority: the first goal is pushed as high as it can go, then
// the second without lowering the first, and so on. Each goal counts up
// to its own level (a chip's Lv, or the skill's max for weapon focus).
//
// How it stays fast: only pieces that carry a goal skill (or belong to a
// set whose bonus is a goal skill) are considered. Pieces that give the
// same goal levels and the same useful set are grouped (they're
// interchangeable for the goals), weaker pieces are dropped, and a
// depth-first search with an optimistic bound skips hopeless branches.
//
// Every grouped combination that ties with the best is kept, so the page
// can offer equally good options. A slot that adds nothing is left free.
// ─────────────────────────────────────────────────────────────
import {
  LAB_SLOTS,
  clampRarity,
  computeBuild,
  skillsAt,
  stepAt,
  type BuildResult,
  type LabBuild,
  type LabData,
  type LabPiece,
  type LabSlot,
} from './logic';

export interface AutoGoal {
  key: string;
  level: number;
  /** 'mine' = the hunter's own skills, 'focus' = added by the weapon focus */
  source: 'mine' | 'focus';
}

export interface AutoOption {
  build: LabBuild;
  result: BuildResult;
  /** Level reached for each goal (capped at the goal), in goal order */
  reached: number[];
  /** Slots that add nothing to the goals: wear anything there */
  freeSlots: LabSlot[];
}

export interface AutoBuildOutcome {
  goals: AutoGoal[];
  /** Best options, most useful first (at most `maxOptions`) */
  options: AutoOption[];
  /** How many equally good ways were found in total (can be > options.length) */
  ties: number;
  /** True when the search stopped early; the result is still the best it found */
  truncated: boolean;
}

interface Candidate {
  /** Goal levels this group adds, in goal order */
  vec: number[];
  /** Set whose bonus is a goal skill, else null */
  setKey: string | null;
  pieces: LabPiece[];
}

const NODE_LIMIT = 400_000;
const TIE_LIMIT = 300;

function compareVec(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/** Number of skill levels a piece gives at this rarity, for picking the nicest stand-in */
function pieceRichness(piece: LabPiece, rarity: number): number {
  return Object.values(skillsAt(piece, rarity)).reduce((n, v) => n + v, 0);
}

export function autoBuild(
  data: LabData,
  rawGoals: AutoGoal[],
  myRarity: number,
  { maxOptions = 3 }: { maxOptions?: number } = {},
): AutoBuildOutcome {
  // One goal per skill, first mention wins (the hunter's own skills come first).
  const seen = new Set<string>();
  const goals = rawGoals.filter((g) => g.level > 0 && data.skills.has(g.key) && !seen.has(g.key) && seen.add(g.key));
  const empty: AutoBuildOutcome = { goals, options: [], ties: 0, truncated: false };
  if (goals.length === 0) return empty;

  const goalIndex = new Map(goals.map((g, i) => [g.key, i]));
  const caps = goals.map((g) => Math.min(g.level, data.skills.get(g.key)?.maxLevel ?? g.level));

  // Sets whose bonus is a goal skill
  const bonusSets = new Map<string, { pieces: number; goal: number; level: number }>();
  for (const set of data.sets) {
    const b = set.setBonus;
    if (b && goalIndex.has(b.skillKey)) bonusSets.set(set.key, { pieces: b.pieces, goal: goalIndex.get(b.skillKey)!, level: b.level });
  }

  // Candidates per slot, grouped by what they give the goals
  const perSlot: Candidate[][] = LAB_SLOTS.map(({ id }) => {
    const groups = new Map<string, Candidate>();
    for (const piece of data.pieces) {
      if (piece.slot !== id || piece.comingSoon || piece.rarity > myRarity) continue;
      const own = skillsAt(piece, myRarity);
      const vec = goals.map((g) => own[g.key] ?? 0);
      const setKey = bonusSets.has(piece.setKey) ? piece.setKey : null;
      if (!setKey && vec.every((v) => v === 0)) continue;
      const sig = `${vec.join(',')}|${setKey ?? ''}`;
      const g = groups.get(sig);
      if (g) g.pieces.push(piece);
      else groups.set(sig, { vec, setKey, pieces: [piece] });
    }
    // Drop groups another group beats on every goal (only safe without a useful set)
    const list = [...groups.values()];
    return list.filter(
      (c) =>
        c.setKey !== null ||
        !list.some((o) => o !== c && o.vec.every((v, i) => v >= c.vec[i]) && o.vec.some((v, i) => v > c.vec[i])),
    );
  });

  // Most each remaining slot could add, per goal (for the optimistic bound)
  const bestFrom: number[][] = LAB_SLOTS.map(() => goals.map(() => 0));
  for (let s = LAB_SLOTS.length - 1; s >= 0; s--) {
    for (let i = 0; i < goals.length; i++) {
      const here = Math.max(0, ...perSlot[s].map((c) => c.vec[i]));
      bestFrom[s][i] = here + (s + 1 < LAB_SLOTS.length ? bestFrom[s + 1][i] : 0);
    }
  }
  const maxBonus = goals.map(() => 0);
  for (const b of bonusSets.values()) maxBonus[b.goal] += b.level;

  const score = (totals: number[], counts: Map<string, number>) => {
    const t = [...totals];
    for (const [setKey, n] of counts) {
      const b = bonusSets.get(setKey)!;
      if (n >= b.pieces) t[b.goal] += b.level;
    }
    return t.map((v, i) => Math.min(v, caps[i]));
  };

  let best: number[] | null = null;
  let ties: (Candidate | null)[][] = [];
  let tieCount = 0;
  let nodes = 0;
  let truncated = false;
  const pick: (Candidate | null)[] = [];
  const totals = goals.map(() => 0);
  const counts = new Map<string, number>();

  const visit = (slot: number) => {
    if (++nodes > NODE_LIMIT) {
      truncated = true;
      return;
    }
    if (slot === LAB_SLOTS.length) {
      const v = score(totals, counts);
      const cmp = best ? compareVec(v, best) : 1;
      if (cmp > 0) {
        best = v;
        ties = [[...pick]];
        tieCount = 1;
      } else if (cmp === 0) {
        tieCount++;
        if (ties.length < TIE_LIMIT) ties.push([...pick]);
      }
      return;
    }
    if (best) {
      const optimistic = totals.map((v, i) => Math.min(v + bestFrom[slot][i] + maxBonus[i], caps[i]));
      if (compareVec(optimistic, best) < 0) return;
    }
    // Strongest candidates first so a good answer is found early
    const options = [...perSlot[slot]].sort((a, b) => compareVec(b.vec, a.vec));
    for (const c of options) {
      pick.push(c);
      c.vec.forEach((v, i) => (totals[i] += v));
      if (c.setKey) counts.set(c.setKey, (counts.get(c.setKey) ?? 0) + 1);
      visit(slot + 1);
      if (c.setKey) counts.set(c.setKey, counts.get(c.setKey)! - 1);
      c.vec.forEach((v, i) => (totals[i] -= v));
      pick.pop();
      if (truncated) return;
    }
    pick.push(null); // leave the slot free
    visit(slot + 1);
    pick.pop();
  };
  visit(0);

  if (!best || (best as number[]).every((v) => v === 0)) return { ...empty, truncated };

  // Turn each grouped combination into a real build, using the nicest piece of each group.
  const built = new Map<string, AutoOption>();
  for (const combo of ties) {
    const build: LabBuild = {};
    const freeSlots: LabSlot[] = [];
    const inCombo = new Map<string, number>();
    for (const c of combo) if (c?.setKey) inCombo.set(c.setKey, (inCombo.get(c.setKey) ?? 0) + 1);
    combo.forEach((c, i) => {
      const slot = LAB_SLOTS[i].id;
      // A set piece that gives no goal skill and doesn't complete its bonus adds nothing
      const idle = c && c.vec.every((v) => v === 0) && (!c.setKey || (inCombo.get(c.setKey) ?? 0) < bonusSets.get(c.setKey)!.pieces);
      if (!c || idle) {
        freeSlots.push(slot);
        return;
      }
      const piece = [...c.pieces].sort(
        (a, b) =>
          pieceRichness(b, myRarity) - pieceRichness(a, myRarity) ||
          (stepAt(b, myRarity).defence ?? 0) - (stepAt(a, myRarity).defence ?? 0) ||
          clampRarity(b, myRarity) - clampRarity(a, myRarity) ||
          a.setName.localeCompare(b.setName),
      )[0];
      build[slot] = { pieceId: piece.id, rarity: null };
    });
    const result = computeBuild(data, build, myRarity);
    const reached = goals.map((g, i) => Math.min(result.skillLevel[g.key] ?? 0, caps[i]));
    const key = LAB_SLOTS.map((s) => build[s.id]?.pieceId ?? '').join('.');
    if (!built.has(key)) built.set(key, { build, result, reached, freeSlots });
  }

  // Most useful first: more free slots, then more extra skill levels, then defence.
  const extra = (o: AutoOption) => o.result.skills.reduce((n, s) => n + s.level, 0);
  const ranked = [...built.values()]
    .filter((o) => compareVec(o.reached, best!) === 0)
    .sort(
      (a, b) =>
        b.freeSlots.length - a.freeSlots.length ||
        extra(b) - extra(a) ||
        b.result.defence - a.result.defence,
    );

    // Exact when every tie was kept; otherwise a lower bound on the ways found
  const total = tieCount > ties.length ? tieCount : ranked.length;
  return { goals, options: ranked.slice(0, maxOptions), ties: total, truncated };
}

/** The slots where two builds use different pieces */
export function changedSlots(a: LabBuild, b: LabBuild): LabSlot[] {
  return LAB_SLOTS.filter((s) => (a[s.id]?.pieceId ?? '') !== (b[s.id]?.pieceId ?? '')).map((s) => s.id);
}
