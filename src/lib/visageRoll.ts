// ─────────────────────────────────────────────────────────────
// Visage roll goals — the base effects a hunter wants on a new copy of a card.
//
// A Superior card has 2 base effect slots, each rolled from the card's base effect
// pool (visages.base_effect_pools.superior → visage_base_effects). For Radiant
// Odogaron that pool is Affinity / Ultimate Charge Rate, so the goals are
// 2× Affinity, 2× Ultimate Charge Rate, or one of each.
// ─────────────────────────────────────────────────────────────
import type { DBVisage, DBVisageBaseEffect } from '../data/schemas/visage';

/** Base effect slots on a Superior card. */
export const SUPERIOR_BASE_SLOTS = 2;

export interface RollEffectOption {
  effect: string;
  /** Chance of one base slot rolling this effect (0-1) */
  chance: number;
  /** Lowest and highest value it can show: Tier 1 at Lv 1 → best tier at Lv 10 */
  minValue: string | null;
  maxValue: string | null;
  maxTier: number;
}

export interface RollGoal {
  /** The wanted effect for each base slot, sorted so the same goal always reads the same */
  effects: string[];
  label: string;
  shortLabel: string;
  /** Chance a new copy rolls these effects (slots rolled independently) */
  chance: number;
}

const SHORT_NAMES: Record<string, string> = {
  'Ultimate Charge Rate': 'Ult. Charge',
  'Elemental damage': 'Element',
};

export const shortEffectName = (effect: string) => SHORT_NAMES[effect] ?? effect;

const pctNum = (v: string | null | undefined) => {
  const n = parseFloat(String(v ?? '').replace('%', ''));
  return Number.isFinite(n) ? n : 0;
};

/** Superior base effect pool for a card. */
export function superiorPoolId(card: Pick<DBVisage, 'base_effect_pools'>): number | null {
  const id = card.base_effect_pools?.superior;
  return typeof id === 'number' && id > 0 ? id : null;
}

/** The effects a Superior copy of this card can roll on a base slot. */
export function rollEffectOptions(poolId: number | null, rows: DBVisageBaseEffect[]): RollEffectOption[] {
  if (!poolId) return [];
  const entries = rows.filter((r) => r.pool_id === poolId);
  const byEffect = new Map<string, DBVisageBaseEffect[]>();
  for (const r of entries) byEffect.set(r.effect, [...(byEffect.get(r.effect) ?? []), r]);

  // Chance per slot: the effect's own chance, or its share of the overall chances as a fallback
  const totalOverall = entries.reduce((s, r) => s + pctNum(r.overall_chance), 0);
  const options: RollEffectOption[] = [];
  for (const [effect, list] of byEffect) {
    const sorted = [...list].sort((a, b) => a.tier - b.tier);
    const own = pctNum(sorted[0].effect_chance) / 100;
    const share = totalOverall > 0 ? list.reduce((s, r) => s + pctNum(r.overall_chance), 0) / totalOverall : 0;
    const top = sorted[sorted.length - 1];
    options.push({
      effect,
      chance: own > 0 ? own : share,
      minValue: sorted[0].values_by_level?.[0] ?? null,
      maxValue: top.values_by_level?.[top.values_by_level.length - 1] ?? null,
      maxTier: top.tier,
    });
  }
  return options.sort((a, b) => b.chance - a.chance || a.effect.localeCompare(b.effect));
}

const goalKey = (effects: string[]) => [...effects].sort().join('|');

/** Every combination of wanted effects for the base slots: doubles first, then mixes. */
export function rollGoals(options: RollEffectOption[], slots = SUPERIOR_BASE_SLOTS): RollGoal[] {
  if (options.length === 0 || slots !== 2) {
    // Only Superior (2 slots) goals are offered; one-slot pools just ask for that effect
    return options.map((o) => ({ effects: [o.effect], label: o.effect, shortLabel: shortEffectName(o.effect), chance: o.chance }));
  }
  const doubles: RollGoal[] = options.map((o) => ({
    effects: [o.effect, o.effect],
    label: `2× ${o.effect}`,
    shortLabel: `2× ${shortEffectName(o.effect)}`,
    chance: o.chance * o.chance,
  }));
  const mixes: RollGoal[] = [];
  for (let i = 0; i < options.length; i += 1) {
    for (let j = i + 1; j < options.length; j += 1) {
      const a = options[i];
      const b = options[j];
      mixes.push({
        effects: [a.effect, b.effect].sort(),
        label: `${a.effect} + ${b.effect}`,
        shortLabel: `${shortEffectName(a.effect)} + ${shortEffectName(b.effect)}`,
        chance: 2 * a.chance * b.chance,
      });
    }
  }
  return [...doubles, ...mixes];
}

/** Index (1-based) of the goal matching these effects, or undefined. */
export function rollGoalIndex(goals: RollGoal[], effects: string[] | null | undefined): number | undefined {
  if (!effects?.length) return undefined;
  const key = goalKey(effects);
  const i = goals.findIndex((g) => goalKey(g.effects) === key);
  return i >= 0 ? i + 1 : undefined;
}

/** "2× Affinity" / "Affinity + Ultimate Charge Rate" for stored effects. */
export function describeRollEffects(effects: string[] | null | undefined, short = false): string {
  if (!effects?.length) return 'Any base effects';
  const name = short ? shortEffectName : (e: string) => e;
  if (effects.length === 1) return short ? `${name(effects[0])} (either)` : `${name(effects[0])} on either slot`;
  if (effects.length === 2 && effects[0] === effects[1]) return `2× ${name(effects[0])}`;
  return effects.map(name).join(' + ');
}

export const formatChance = (p: number) =>
  p >= 0.1 ? `${Math.round(p * 100)}%` : `${(p * 100).toFixed(1)}%`;

// ── Ink set goals ────────────────────────────────────────────
// One effect wanted on every card of an ink set (or of its 3-point cards, …): either
// on both base slots or on at least one. Cards whose pool can't roll it are left out.

export interface InkRollGoal {
  effect: string;
  /** true: both base slots; false: at least one */
  both: boolean;
  effects: string[];
  label: string;
}

/** Goals for a group of cards: each effect any of them can roll, as 2× and as "either slot". */
export function inkRollGoals(effectNames: string[]): InkRollGoal[] {
  const sorted = [...new Set(effectNames)].sort((a, b) => a.localeCompare(b));
  return [
    ...sorted.map((e) => ({ effect: e, both: true, effects: [e, e], label: `2× ${shortEffectName(e)}` })),
    ...sorted.map((e) => ({ effect: e, both: false, effects: [e], label: `${shortEffectName(e)} (either slot)` })),
  ];
}

/** Chance one new copy rolls the goal, given that effect's chance per slot. */
export function inkRollChance(perSlot: number, both: boolean): number {
  return both ? perSlot * perSlot : 1 - (1 - perSlot) * (1 - perSlot);
}
