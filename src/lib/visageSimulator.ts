// ─────────────────────────────────────────────────────────────
// Visage Resketch & Upgrade Simulator — pure sampling & cost helpers
// Uses the exact slot probability pool from visageCalc (outcomes) and
// exact game data upgrade/resketch costs (game version 1.0.9+).
// ─────────────────────────────────────────────────────────────

import { type Outcome, type RollRarity, type VisageCalcEngine } from './visageCalc';

export type SimQuality = 'Rare' | 'Epic' | 'Superior';

export interface SimSlotValue {
  effect: string;
  value: number | '';
}

export interface SimulatedRollSlot {
  effect: string;
  value: number;
  rollQuality: RollRarity;
  /** Exact probability of landing on this effect + rollQuality + value in one slot. */
  probability: number;
}

export interface UpgradeMaxCost {
  zenny: number;
  exp: number;
}

export interface RunningUpgradeCost {
  zenny: number;
  exp: number;
  /** True when zero levels were upgraded or full Lv. 1 → Lv. 10 exact game data applies. */
  isExact: boolean;
}

/**
 * Exact total Lv. 1 → Lv. 10 upgrade costs from import/MHO_visages.json.
 * Identical across every monster of a given card quality.
 */
export const UPGRADE_TO_MAX_COSTS: Record<SimQuality, UpgradeMaxCost> = {
  Rare: { zenny: 21530, exp: 8000 },
  Epic: { zenny: 86120, exp: 32000 },
  Superior: { zenny: 215300, exp: 80000 },
};

/**
 * Compute running upgrade Zenny & EXP for levels upgraded in the simulator.
 * Full Lv. 1 → Lv. 10 uses exact game-data totals; partial level spans use
 * a clearly-marked proportional estimate across the 9 level-up steps.
 */
export function computeUpgradeSpend(
  quality: SimQuality,
  levelsGained: number,
  startLevel: number | null,
  peakLevel: number | null,
): RunningUpgradeCost {
  const clamped = Math.max(0, Math.min(9, levelsGained));
  if (clamped === 0) return { zenny: 0, exp: 0, isExact: true };
  const full = UPGRADE_TO_MAX_COSTS[quality];
  if (startLevel === 1 && peakLevel === 10 && clamped === 9) {
    return { zenny: full.zenny, exp: full.exp, isExact: true };
  }
  return {
    zenny: Math.round((full.zenny * clamped) / 9),
    exp: Math.round((full.exp * clamped) / 9),
    isExact: false,
  };
}

/** Slot unlock levels: Slot 1 = Lv. 2, Slot 2 = Lv. 4, ..., Slot 5 = Lv. 10. */
export const SLOT_UNLOCK_LEVELS = [2, 4, 6, 8, 10] as const;

export function unlockedSlotsForLevel(level: number): number {
  if (level < 2) return 0;
  if (level < 4) return 1;
  if (level < 6) return 2;
  if (level < 8) return 3;
  if (level < 10) return 4;
  return 5;
}

/** Format a resketch effect value for display (adds % for percentage effects). */
export function formatResketchValue(effect: string, value: number): string {
  const isPct = effect === 'Damage' || effect === 'Elemental Critical Damage';
  if (isPct) {
    return `${value.toFixed(2)}%`;
  }
  return String(value);
}

/**
 * Sample a single slot outcome according to the exact probability distribution
 * returned by `calc.outcomes(quality)`.
 */
export function rollSingleSlot(pool: Outcome[], rng: () => number = Math.random): SimulatedRollSlot {
  if (pool.length === 0) {
    throw new Error('Cannot roll from an empty resketch outcome pool');
  }
  const totalP = pool.reduce((sum, o) => sum + o.p, 0);
  let target = rng() * totalP;
  let chosen = pool[pool.length - 1];
  for (const o of pool) {
    target -= o.p;
    if (target <= 0) {
      chosen = o;
      break;
    }
  }
  // Sum probability of identical (effect, rollQuality, value) rows (e.g. Rare Defense 2/2/3)
  const exactP =
    pool
      .filter(
        (o) =>
          o.effect === chosen.effect &&
          o.rollQuality === chosen.rollQuality &&
          Math.abs(o.value - chosen.value) < 1e-6,
      )
      .reduce((sum, o) => sum + o.p, 0) / totalP;

  return {
    effect: chosen.effect,
    value: chosen.value,
    rollQuality: chosen.rollQuality as RollRarity,
    probability: exactP,
  };
}

/** Roll `count` independent resketch slots. */
export function rollSlotSet(
  pool: Outcome[],
  count: number,
  rng: () => number = Math.random,
): SimulatedRollSlot[] {
  return Array.from({ length: count }, () => rollSingleSlot(pool, rng));
}

/**
 * Exact set score matching `visageCalc.ts` (`analyseCard` and `setScoreDistribution`)
 * so simulated roll comparisons agree to the last decimal.
 */
export function scoreSlotSet(
  slots: Array<{ effect: string; value: number | '' }>,
  scoreWeights: Record<string, number>,
): number {
  const r4 = (x: number) => Math.round(x * 1e4) / 1e4;
  return slots.reduce((sum, slot) => {
    if (!slot.effect || slot.value === '') return sum;
    return r4(sum + r4((scoreWeights[slot.effect] || 0) * slot.value));
  }, 0);
}

export interface RollUntilBetterResult {
  attempts: number;
  foundBetter: boolean;
  /** The winning roll if foundBetter, otherwise the highest-scoring roll seen in the batch. */
  chosenRoll: SimulatedRollSlot[];
  chosenScore: number;
  brushesSpent: number;
  zennySpent: number;
  superiorHits: number;
  epicHits: number;
}

/**
 * Simulates consecutive resketch attempts (up to `maxAttempts`) until a roll
 * beats `currentScore`. Every attempt pays the exact brush + Zenny cost.
 */
export function rollUntilBetter(params: {
  calc: VisageCalcEngine;
  quality: SimQuality;
  unlockedSlots: number;
  currentScore: number;
  scoreWeights: Record<string, number>;
  maxAttempts?: number;
  rng?: () => number;
}): RollUntilBetterResult {
  const {
    calc,
    quality,
    unlockedSlots,
    currentScore,
    scoreWeights,
    maxAttempts = 50,
    rng = Math.random,
  } = params;

  const pool = calc.outcomes(quality);
  const perCost = calc.costPerResketch(quality, unlockedSlots);

  let attempts = 0;
  let superiorHits = 0;
  let epicHits = 0;
  let bestRoll: SimulatedRollSlot[] = [];
  let bestScore = -1;
  let foundBetter = false;

  while (attempts < maxAttempts) {
    attempts += 1;
    const roll = rollSlotSet(pool, unlockedSlots, rng);
    for (const s of roll) {
      if (s.rollQuality === 'Superior') superiorHits += 1;
      else if (s.rollQuality === 'Epic') epicHits += 1;
    }
    const score = scoreSlotSet(roll, scoreWeights);
    if (score > bestScore) {
      bestScore = score;
      bestRoll = roll;
    }
    if (score > currentScore + 1e-6) {
      foundBetter = true;
      break;
    }
  }

  return {
    attempts,
    foundBetter,
    chosenRoll: bestRoll,
    chosenScore: bestScore,
    brushesSpent: perCost.count * attempts,
    zennySpent: perCost.zenny * attempts,
    superiorHits,
    epicHits,
  };
}
