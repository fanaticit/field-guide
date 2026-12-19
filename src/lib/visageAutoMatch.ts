// ─────────────────────────────────────────────────────────────
// visageAutoMatch — "Auto Match with My Cards" solver & benefit aggregator.
//
// Given a target Visage Set blueprint (Core + up to 4 support slots):
//   • Core slot must match the exact Visage card + Ink from My Cards.
//   • Support slots act as placeholders for Ink type & point budget (any monster
//     of that Ink that fits within the 12-point cap, or exact slot points when
//     `exactPoints` is enabled), never repeating the same monster twice.
//   • Ranks combinations by matched slots first, then by total aimed stat score
//     across unlocked resketch rolls + base effects using the "What stats are
//     you aiming for?" weights from Check my Card.
//   • Aggregates the full set benefit: Core effect, active Ink set bonuses,
//     combined card attributes (base effects at current level + unlocked rolls),
//     total Visage Power, and an actionable list of missing cards.
// ─────────────────────────────────────────────────────────────
import type { DBVisage } from '../data/schemas/visage';
import type { SavedVisageCardRow } from '../hooks/useMyVisageCards';
import type { VisageSet } from '../hooks/useVisageSets';
import {
  baseTierRarity,
  num as parseCalcNum,
  type ResketchDataset,
  type RollRarity,
  type VisageCalcEngine,
} from './visageCalc';
import { COMPARE_QUALITY, normInk } from './visageCompare';
import { visagePower, type WearerElement } from './visagePower';
import { statMaxFor, unlockedSlotsAt } from './visageWeights';
import {
  VISAGE_BUILD_SLOTS,
  VISAGE_POINT_CAP,
  getActiveSetBonuses,
  getTotalPoints,
  normalizeInk,
  type ActiveSetBonus,
  type VisageBuildSlot,
  type VisageLoadout,
  type VisageMatchedCardIds,
} from './visageBuild';

export interface AutoMatchOptions {
  /** When true, each support slot must match the exact point cost of the blueprint slot. */
  exactPoints: boolean;
  /** When true, only consider cards marked as Locked in My Cards. */
  lockedOnly: boolean;
  /** Whether Proof of Mastery — Hunting Master I is active on the set. */
  hasHuntingMaster: boolean;
}

export interface EvaluatedBaseRoll {
  effect: string;
  tier: number | null;
  maxTier: number | null;
  rarity: RollRarity | null;
  atLevel: string | null;
  valueNum: number | null;
  isPercent: boolean;
  aimed: boolean;
}

export interface EvaluatedSlotRoll {
  effect: string;
  value: number;
  isPercent: boolean;
  rarity: RollRarity | null;
  aimed: boolean;
}

export interface EvaluatedSavedCard {
  row: SavedVisageCardRow;
  visage: DBVisage;
  ink: string;
  monsterKey: string;
  unlocked: number;
  base: EvaluatedBaseRoll[];
  activeSlots: EvaluatedSlotRoll[];
  /** Weighted stat score for the user's aimed stat shares (scales with unlocked slots + base). */
  matchScore: number;
  /** Individual slot score portion (0..100 for 5 perfect top-stat rolls). */
  rollScore: number;
  /** Base effect score portion. */
  baseScore: number;
  power: number;
}

export interface MatchedSlotResult {
  slot: VisageBuildSlot;
  /** Original card in the blueprint for this slot (null if blueprint slot was empty). */
  blueprintVisage: DBVisage | null;
  blueprintInk: string | null;
  blueprintPoints: number;
  /** Matched copy from My Cards (null if slot was empty or user doesn't own a match). */
  matched: EvaluatedSavedCard | null;
  /** True when the blueprint had a card here, but no qualifying card exists in My Cards. */
  missing: boolean;
  /** True when a support slot was fulfilled by a different monster than the blueprint placeholder. */
  swapped: boolean;
  /** Human-readable explanation when missing or swapped. */
  note: string | null;
}

export interface AggregatedAttribute {
  effect: string;
  isPercent: boolean;
  total: number;
  baseTotal: number;
  rollTotal: number;
  /** How many cards/entries contributed to this stat. */
  sources: number;
  /** Whether this stat has >0% weight in the user's stat aims. */
  aimed: boolean;
  /** Share weight (0..100) from the user's aims. */
  aimShare: number;
}

export interface AutoMatchResult {
  /** Blueprint slot count that had a card to match (0..5). */
  requiredCount: number;
  /** How many of those blueprint slots were successfully filled from My Cards. */
  matchedCount: number;
  /** Per-slot breakdown in Core, 2, 3, 4, 5 order. */
  slots: MatchedSlotResult[];
  /** Only the slots that are still missing from My Cards. */
  missingSlots: MatchedSlotResult[];
  /** Resulting VisageLoadout (keeps blueprint cards on missing slots so the set stays intact if applied). */
  resultingLoadout: VisageLoadout;
  /** Total points of the resulting loadout. */
  totalPoints: number;
  /** Sum of matchScore across matched cards from My Cards. */
  totalMatchScore: number;
  /** Sum of Visage Power across matched cards from My Cards. */
  totalPower: number;
  /** Core inherent effect from the set's Core card (if any). */
  coreEffect: string | null;
  coreCardName: string | null;
  coreOwned: boolean;
  /** Active Ink set bonuses of the resulting loadout (including Hunting Master I if enabled). */
  activeBonuses: ActiveSetBonus[];
  /** Combined Base + Resketch attributes summed across all matched My Cards copies. */
  totalAttributes: AggregatedAttribute[];
  /** Number of My Cards considered after filters (e.g. lockedOnly). */
  consideredCards: number;
}

const monsterKeyOf = (v: DBVisage) => v.monster_id || v.name.toLowerCase().trim();

/** Format a summed stat cleanly ("+142" or "+12.5%"). */
export function formatAttributeValue(value: number, isPercent: boolean): string {
  const rounded = Math.round(value * 100) / 100;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return `+${text}${isPercent ? '%' : ''}`;
}

/**
 * Evaluate a single saved card from My Cards against the user's aimed stat shares.
 * Avoids expensive resketch probability DP so slider updates stay instantaneous (<1ms).
 */
export function evaluateSavedCard(
  row: SavedVisageCardRow,
  visage: DBVisage,
  ctx: {
    calc: VisageCalcEngine | null;
    resketch: ResketchDataset;
    /** Resketch attribute 100% shares */
    shares: Record<string, number>;
    /** Separate Base Card attribute 100% shares */
    baseShares?: Record<string, number>;
    wearerElement: WearerElement;
    statMax: Record<string, number>;
    percentEffects: Set<string>;
    topShare: number;
    topBaseShare?: number;
  },
): EvaluatedSavedCard {
  const quality = COMPARE_QUALITY;
  const poolId = visage.base_effect_pools?.superior;
  const pool = ctx.resketch[quality]?.pool ?? [];
  const ink = normalizeInk(row.ink_type) ?? normInk(row.ink_type);
  const unlocked = unlockedSlotsAt(row.level);

  const effectiveBaseShares = ctx.baseShares ?? ctx.shares;
  const effectiveTopBaseShare =
    ctx.topBaseShare ?? Math.max(0, ...Object.values(effectiveBaseShares));

  let baseScore = 0;
  const baseRows = Array.isArray(row.base) ? row.base : [];
  const base: EvaluatedBaseRoll[] = baseRows.map((b) => {
    const ev =
      b.tier !== null && ctx.calc && poolId
        ? ctx.calc.baseByTier(poolId, b.effect, b.tier, Math.min(10, Math.max(1, row.level)))
        : null;
    const atLevel = ev?.atLevel ?? null;
    const isPercent = Boolean(atLevel?.includes('%') || /Damage$|Rate$|Affinity|Crit/i.test(b.effect));
    const valueNum = atLevel !== null ? parseCalcNum(atLevel) : null;
    const rarity = ev ? baseTierRarity(ev.tier, ev.maxTier) : null;
    const share = effectiveBaseShares[b.effect] ?? 0;
    const aimed = share > 0;

    if (ev && ev.maxTier > 0) {
      const tierFrac = ev.maxTier <= 1 ? 1 : ev.tier / ev.maxTier;
      const bestLv10 = parseCalcNum(ev.bestPossibleLevel10);
      const levelFrac = valueNum !== null && bestLv10 > 0 ? Math.min(1, valueNum / bestLv10) : tierFrac;
      if (aimed && effectiveTopBaseShare > 0) {
        // 2 max-tier Lv10 matching base rolls of top aimed base stat = 100 pts
        baseScore += levelFrac * (share / effectiveTopBaseShare) * 50;
      } else {
        // Unweighted base effect acts as a small quality tie-breaker
        baseScore += tierFrac * 1.5;
      }
    } else if (aimed && effectiveTopBaseShare > 0) {
      // Fallback if tier wasn't scanned: still reward matching base effect preference
      baseScore += 0.65 * (share / effectiveTopBaseShare) * 50;
    }

    return {
      effect: b.effect,
      tier: b.tier,
      maxTier: ev?.maxTier ?? null,
      rarity,
      atLevel,
      valueNum: valueNum !== null && Number.isFinite(valueNum) ? valueNum : null,
      isPercent,
      aimed,
    };
  });

  // Synergy bonus when both base effects match the same aimed base stat (e.g. 2× Affinity / 2× Elemental damage)
  if (
    base.length >= 2 &&
    base[0].aimed &&
    base[0].effect === base[1].effect &&
    effectiveTopBaseShare > 0
  ) {
    const pairShare = effectiveBaseShares[base[0].effect] ?? 0;
    baseScore += (pairShare / effectiveTopBaseShare) * 6;
  }

  let rollScore = 0;
  const rawSlots = Array.isArray(row.slots) ? row.slots.slice(0, unlocked) : [];
  const activeSlots: EvaluatedSlotRoll[] = rawSlots.map((sl) => {
    let rarity: RollRarity | null = null;
    for (const e of pool) {
      if (e.effect !== sl.effect) continue;
      if (e.values.some((v) => Math.abs(parseFloat(v) - sl.value) < 1e-4)) {
        rarity = e.roll_quality as RollRarity;
        break;
      }
    }
    const share = ctx.shares[sl.effect] ?? 0;
    const aimed = share > 0;
    const maxVal = ctx.statMax[sl.effect] ?? 0;
    if (aimed && ctx.topShare > 0 && maxVal > 0) {
      // 5 perfect rolls of the top aimed stat = 100 pts; scales naturally with unlocked slots
      rollScore += (sl.value / maxVal) * (share / ctx.topShare) * 20;
    }
    return {
      effect: sl.effect,
      value: sl.value,
      isPercent: ctx.percentEffects.has(sl.effect) || /Damage$/i.test(sl.effect),
      rarity,
      aimed,
    };
  });

  const power = visagePower(
    {
      quality,
      level: row.level,
      randomEffects: activeSlots.map((sl) => ({ effect: sl.effect, value: sl.value })),
    },
    ctx.wearerElement,
  ).power;

  // Base attributes carry slight preference over resketch rolls (since base rolls are permanent)
  const matchScore = baseScore * 1.1 + rollScore + row.level * 0.05 + power * 0.0001;

  return {
    row,
    visage,
    ink,
    monsterKey: monsterKeyOf(visage),
    unlocked,
    base,
    activeSlots,
    matchScore,
    rollScore,
    baseScore,
    power,
  };
}

/**
 * Find the globally optimal combination of cards from My Cards for the given blueprint loadout.
 */
export function autoMatchVisageSet(params: {
  blueprint: VisageLoadout;
  myCards: SavedVisageCardRow[];
  visages: DBVisage[];
  sets: VisageSet[];
  calc: VisageCalcEngine | null;
  resketch: ResketchDataset;
  shares: Record<string, number>;
  baseShares?: Record<string, number>;
  wearerElement: WearerElement;
  options: AutoMatchOptions;
}): AutoMatchResult {
  const { blueprint, myCards, visages, sets, calc, resketch, shares, baseShares, wearerElement, options } = params;
  const visagesById = new Map(visages.map((v) => [v.id, v]));
  const pool = resketch[COMPARE_QUALITY]?.pool ?? [];
  const statMax = statMaxFor(pool);
  const percentEffects = new Set(
    pool.filter((e) => e.values.some((v) => String(v).includes('%'))).map((e) => e.effect),
  );
  const topShare = Math.max(0, ...Object.values(shares));
  const effectiveBaseShares = baseShares ?? shares;
  const topBaseShare = Math.max(0, ...Object.values(effectiveBaseShares));

  // 1. Evaluate all eligible saved cards in My Cards
  const filteredRows = options.lockedOnly ? myCards.filter((r) => r.is_locked) : myCards;
  const evaluated: EvaluatedSavedCard[] = [];
  for (const row of filteredRows) {
    const visage = visagesById.get(row.visage_id);
    if (!visage || visage.is_spoiler || visage.status === 'not_in_game') continue;
    evaluated.push(
      evaluateSavedCard(row, visage, {
        calc,
        resketch,
        shares,
        baseShares: effectiveBaseShares,
        wearerElement,
        statMax,
        percentEffects,
        topShare,
        topBaseShare,
      }),
    );
  }

  // 2. Match Core slot (exact card + exact Ink required)
  const coreEntry = blueprint.core;
  const coreVisage = coreEntry.visage;
  const coreInk = coreVisage ? normalizeInk(coreEntry.ink ?? coreVisage.ink_types?.[0]) : null;
  const coreMonsterKey = coreVisage ? monsterKeyOf(coreVisage) : null;
  const corePoints = coreVisage?.points ?? 0;

  let matchedCore: EvaluatedSavedCard | null = null;
  if (coreVisage && coreInk) {
    const coreCandidates = evaluated
      .filter((c) => c.visage.id === coreVisage.id && c.ink === coreInk)
      .sort((a, b) => b.matchScore - a.matchScore || b.power - a.power || b.row.level - a.row.level);
    matchedCore = coreCandidates[0] ?? null;
  }

  // 3. Collect filled support slots (Slots 2–5)
  interface SupportReq {
    slot: 2 | 3 | 4 | 5;
    blueprintVisage: DBVisage;
    requiredInk: string;
    requiredPoints: number;
  }
  const supportReqs: SupportReq[] = [];
  for (const slot of [2, 3, 4, 5] as const) {
    const entry = blueprint[slot];
    if (!entry.visage) continue;
    const ink = normalizeInk(entry.ink ?? entry.visage.ink_types?.[0]);
    if (!ink) continue;
    supportReqs.push({
      slot,
      blueprintVisage: entry.visage,
      requiredInk: ink,
      requiredPoints: entry.visage.points,
    });
  }

  // 4. Deduplicate support candidates by (monsterKey, ink), keeping only the single best copy
  //    (a Visage Set can never equip two copies of the same monster, and each monster has fixed points).
  const bestByMonsterInk = new Map<string, EvaluatedSavedCard>();
  for (const c of evaluated) {
    if (coreMonsterKey && c.monsterKey === coreMonsterKey) continue;
    const key = `${c.monsterKey}::${c.ink}`;
    const prev = bestByMonsterInk.get(key);
    if (
      !prev ||
      c.matchScore > prev.matchScore ||
      (Math.abs(c.matchScore - prev.matchScore) < 1e-6 && c.power > prev.power)
    ) {
      bestByMonsterInk.set(key, c);
    }
  }
  const uniqueSupportPool = Array.from(bestByMonsterInk.values());

  // Build candidate lists per support requirement (sorted highest score first)
  const candidatesPerReq: EvaluatedSavedCard[][] = supportReqs.map((req) =>
    uniqueSupportPool
      .filter(
        (c) =>
          c.ink === req.requiredInk &&
          (!options.exactPoints || c.visage.points === req.requiredPoints),
      )
      .sort(
        (a, b) =>
          b.matchScore - a.matchScore ||
          b.power - a.power ||
          b.row.level - a.row.level ||
          // Small preference for keeping the same monster on exact ties
          Number(b.visage.id === req.blueprintVisage.id) - Number(a.visage.id === req.blueprintVisage.id),
      ),
  );

  // Suffix upper bounds for fast branch-and-bound pruning
  const maxScoreFrom = new Array<number>(supportReqs.length + 1).fill(0);
  for (let i = supportReqs.length - 1; i >= 0; i--) {
    const top = candidatesPerReq[i][0]?.matchScore ?? 0;
    maxScoreFrom[i] = maxScoreFrom[i + 1] + top;
  }

  // Reserve Core's points from the 12-point budget so support slots always leave room for Core
  const initialBudget = Math.max(0, VISAGE_POINT_CAP - corePoints);

  let bestMatchedCount = -1;
  let bestScore = -Infinity;
  let bestPower = -Infinity;
  let bestSameMonsterCount = -1;
  let bestAssignment: Array<EvaluatedSavedCard | null> = new Array(supportReqs.length).fill(null);

  const currentAssignment: Array<EvaluatedSavedCard | null> = new Array(supportReqs.length).fill(null);
  const usedMonsters = new Set<string>();
  if (coreMonsterKey) usedMonsters.add(coreMonsterKey);

  // When a slot is left unmatched, reserve its blueprint points (so the final loadout still fits <= 12 pts)
  // unless even reserving it exceeds budget (then reserve 1pt minimum).
  function dfs(
    idx: number,
    budgetLeft: number,
    matchedCount: number,
    scoreSum: number,
    powerSum: number,
    sameMonsterCount: number,
  ) {
    const remainingSlots = supportReqs.length - idx;
    // Prune if even matching every remaining slot can't beat bestMatchedCount
    if (matchedCount + remainingSlots < bestMatchedCount) return;
    // Prune if we could only tie bestMatchedCount and upper-bound score is strictly worse
    if (
      matchedCount + remainingSlots === bestMatchedCount &&
      scoreSum + maxScoreFrom[idx] < bestScore - 1e-6
    ) {
      return;
    }

    if (idx === supportReqs.length) {
      const better =
        matchedCount > bestMatchedCount ||
        (matchedCount === bestMatchedCount && scoreSum > bestScore + 1e-6) ||
        (matchedCount === bestMatchedCount &&
          Math.abs(scoreSum - bestScore) <= 1e-6 &&
          powerSum > bestPower + 1e-6) ||
        (matchedCount === bestMatchedCount &&
          Math.abs(scoreSum - bestScore) <= 1e-6 &&
          Math.abs(powerSum - bestPower) <= 1e-6 &&
          sameMonsterCount > bestSameMonsterCount);

      if (better) {
        bestMatchedCount = matchedCount;
        bestScore = scoreSum;
        bestPower = powerSum;
        bestSameMonsterCount = sameMonsterCount;
        bestAssignment = [...currentAssignment];
      }
      return;
    }

    const req = supportReqs[idx];
    const cands = candidatesPerReq[idx];

    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      if (c.visage.points > budgetLeft) continue;
      if (usedMonsters.has(c.monsterKey)) continue;

      usedMonsters.add(c.monsterKey);
      currentAssignment[idx] = c;
      dfs(
        idx + 1,
        budgetLeft - c.visage.points,
        matchedCount + 1,
        scoreSum + c.matchScore,
        powerSum + c.power,
        sameMonsterCount + (c.visage.id === req.blueprintVisage.id ? 1 : 0),
      );
      currentAssignment[idx] = null;
      usedMonsters.delete(c.monsterKey);
    }

    // Fallback branch: leave this slot unmatched (reserve at least 1 pt or blueprint points if room)
    if (matchedCount + (remainingSlots - 1) >= bestMatchedCount) {
      const reservePts = Math.min(budgetLeft, req.requiredPoints);
      currentAssignment[idx] = null;
      dfs(idx + 1, budgetLeft - reservePts, matchedCount, scoreSum, powerSum, sameMonsterCount);
    }
  }

  dfs(0, initialBudget, 0, 0, 0, 0);

  // 5. Build slot-by-slot results and resulting VisageLoadout
  const reqIndexBySlot = new Map<VisageBuildSlot, number>();
  supportReqs.forEach((req, idx) => reqIndexBySlot.set(req.slot, idx));

  const resultingLoadout: VisageLoadout = {
    core: { visage: null, ink: null },
    2: { visage: null, ink: null },
    3: { visage: null, ink: null },
    4: { visage: null, ink: null },
    5: { visage: null, ink: null },
  };

  const slots: MatchedSlotResult[] = [];
  const matchedCards: EvaluatedSavedCard[] = [];

  // First pass to compute remaining point budget for missing support slot hints
  let matchedPointsSum = corePoints;
  for (let i = 0; i < supportReqs.length; i++) {
    const pick = bestAssignment[i];
    if (pick) matchedPointsSum += pick.visage.points;
  }
  const missingSupportCount = supportReqs.filter((_, i) => !bestAssignment[i]).length;
  const remainingPtsForMissing = Math.max(0, VISAGE_POINT_CAP - matchedPointsSum);

  for (const slot of VISAGE_BUILD_SLOTS) {
    const bp = blueprint[slot];
    const bpVisage = bp.visage;
    const bpInk = bpVisage ? normalizeInk(bp.ink ?? bpVisage.ink_types?.[0]) : null;
    const bpPoints = bpVisage?.points ?? 0;

    if (!bpVisage || !bpInk) {
      slots.push({
        slot,
        blueprintVisage: null,
        blueprintInk: null,
        blueprintPoints: 0,
        matched: null,
        missing: false,
        swapped: false,
        note: null,
      });
      continue;
    }

    if (slot === 'core') {
      resultingLoadout.core = { visage: bpVisage, ink: bpInk };
      if (matchedCore) {
        matchedCards.push(matchedCore);
        slots.push({
          slot: 'core',
          blueprintVisage: bpVisage,
          blueprintInk: bpInk,
          blueprintPoints: bpPoints,
          matched: matchedCore,
          missing: false,
          swapped: false,
          note: 'Exact Core match from My Cards',
        });
      } else {
        slots.push({
          slot: 'core',
          blueprintVisage: bpVisage,
          blueprintInk: bpInk,
          blueprintPoints: bpPoints,
          matched: null,
          missing: true,
          swapped: false,
          note: `Need exact Core card: ${bpVisage.name} (${bpPoints} pts)`,
        });
      }
      continue;
    }

    const rIdx = reqIndexBySlot.get(slot);
    const pick = rIdx !== undefined ? bestAssignment[rIdx] : null;
    if (pick) {
      matchedCards.push(pick);
      resultingLoadout[slot] = { visage: pick.visage, ink: pick.ink };
      const swapped = pick.visage.id !== bpVisage.id;
      slots.push({
        slot,
        blueprintVisage: bpVisage,
        blueprintInk: bpInk,
        blueprintPoints: bpPoints,
        matched: pick,
        missing: false,
        swapped,
        note: swapped
          ? `Swapped ${bpVisage.name} (${bpPoints}pt) → ${pick.visage.name} (${pick.visage.points}pt)`
          : 'Same card from My Cards',
      });
    } else {
      // Keep the blueprint placeholder on missing slots so Ink bonuses show what completing the set grants
      resultingLoadout[slot] = { visage: bpVisage, ink: bpInk };
      const maxPtsHint = options.exactPoints
        ? `${bpPoints} pts`
        : missingSupportCount <= 1
          ? `≤${Math.max(1, remainingPtsForMissing)} pts`
          : `≤${bpPoints} pts`;
      slots.push({
        slot,
        blueprintVisage: bpVisage,
        blueprintInk: bpInk,
        blueprintPoints: bpPoints,
        matched: null,
        missing: true,
        swapped: false,
        note: `Need any ${maxPtsHint} card of this Ink (unique monster)`,
      });
    }
  }

  // 6. Aggregate total attributes across all matched cards from My Cards (Base at current level + Active Resketch Slots)
  const attrMap = new Map<string, AggregatedAttribute>();
  const addAttr = (effect: string, value: number, isPercent: boolean, source: 'base' | 'roll') => {
    if (!Number.isFinite(value) || value === 0) return;
    const key = `${effect}::${isPercent ? '%' : 'flat'}`;
    let agg = attrMap.get(key);
    if (!agg) {
      const aimShare = Math.max(shares[effect] ?? 0, effectiveBaseShares[effect] ?? 0);
      agg = {
        effect,
        isPercent,
        total: 0,
        baseTotal: 0,
        rollTotal: 0,
        sources: 0,
        aimed: aimShare > 0,
        aimShare,
      };
      attrMap.set(key, agg);
    }
    agg.total += value;
    if (source === 'base') agg.baseTotal += value;
    else agg.rollTotal += value;
    agg.sources += 1;
  };

  for (const c of matchedCards) {
    for (const b of c.base) {
      if (b.valueNum !== null) addAttr(b.effect, b.valueNum, b.isPercent, 'base');
    }
    for (const sl of c.activeSlots) {
      addAttr(sl.effect, sl.value, sl.isPercent, 'roll');
    }
  }

  const totalAttributes = Array.from(attrMap.values()).sort(
    (a, b) =>
      Number(b.aimed) - Number(a.aimed) ||
      b.aimShare - a.aimShare ||
      b.total - a.total ||
      a.effect.localeCompare(b.effect),
  );

  const activeBonuses = getActiveSetBonuses(resultingLoadout, sets, {
    hasHuntingMaster: options.hasHuntingMaster,
  });

  const requiredCount = (coreVisage ? 1 : 0) + supportReqs.length;
  const matchedCount = matchedCards.length;

  return {
    requiredCount,
    matchedCount,
    slots,
    missingSlots: slots.filter((s) => s.missing),
    resultingLoadout,
    totalPoints: getTotalPoints(resultingLoadout),
    totalMatchScore: matchedCards.reduce((sum, c) => sum + c.matchScore, 0),
    totalPower: matchedCards.reduce((sum, c) => sum + c.power, 0),
    coreEffect: coreVisage?.core_effect ?? null,
    coreCardName: coreVisage?.name ?? null,
    coreOwned: Boolean(matchedCore),
    activeBonuses,
    totalAttributes,
    consideredCards: evaluated.length,
  };
}

/**
 * Summarize the cards currently assigned to a set via `matchedCardIds` so revisiting
 * a saved set immediately displays those exact cards and their combined Total Set Benefit.
 */
export function summarizeAssignedCards(params: {
  loadout: VisageLoadout;
  assignedCardIds: VisageMatchedCardIds;
  myCards: SavedVisageCardRow[];
  visages: DBVisage[];
  sets: VisageSet[];
  calc: VisageCalcEngine | null;
  resketch: ResketchDataset;
  shares: Record<string, number>;
  baseShares?: Record<string, number>;
  wearerElement: WearerElement;
  hasHuntingMaster: boolean;
}): AutoMatchResult {
  const {
    loadout,
    assignedCardIds,
    myCards,
    visages,
    sets,
    calc,
    resketch,
    shares,
    baseShares,
    wearerElement,
    hasHuntingMaster,
  } = params;
  const visagesById = new Map(visages.map((v) => [v.id, v]));
  const myCardsById = new Map(myCards.map((c) => [c.id, c]));
  const pool = resketch[COMPARE_QUALITY]?.pool ?? [];
  const statMax = statMaxFor(pool);
  const percentEffects = new Set(
    pool.filter((e) => e.values.some((v) => String(v).includes('%'))).map((e) => e.effect),
  );
  const topShare = Math.max(0, ...Object.values(shares));
  const effectiveBaseShares = baseShares ?? shares;
  const topBaseShare = Math.max(0, ...Object.values(effectiveBaseShares));

  const slots: MatchedSlotResult[] = [];
  const matchedCards: EvaluatedSavedCard[] = [];
  let requiredCount = 0;

  for (const slot of VISAGE_BUILD_SLOTS) {
    const bp = loadout[slot];
    const bpVisage = bp.visage;
    const bpInk = bpVisage ? normalizeInk(bp.ink ?? bpVisage.ink_types?.[0]) : null;
    const bpPoints = bpVisage?.points ?? 0;

    if (!bpVisage || !bpInk) {
      slots.push({
        slot,
        blueprintVisage: null,
        blueprintInk: null,
        blueprintPoints: 0,
        matched: null,
        missing: false,
        swapped: false,
        note: null,
      });
      continue;
    }

    requiredCount += 1;
    const assignedId = assignedCardIds[slot];
    const row = assignedId ? myCardsById.get(assignedId) : undefined;
    const assignedVisage = row ? visagesById.get(row.visage_id) : undefined;

    if (row && assignedVisage) {
      const evaluated = evaluateSavedCard(row, assignedVisage, {
        calc,
        resketch,
        shares,
        baseShares: effectiveBaseShares,
        wearerElement,
        statMax,
        percentEffects,
        topShare,
        topBaseShare,
      });
      matchedCards.push(evaluated);
      slots.push({
        slot,
        blueprintVisage: bpVisage,
        blueprintInk: bpInk,
        blueprintPoints: bpPoints,
        matched: evaluated,
        missing: false,
        swapped: false,
        note: 'Assigned from My Cards',
      });
    } else {
      slots.push({
        slot,
        blueprintVisage: bpVisage,
        blueprintInk: bpInk,
        blueprintPoints: bpPoints,
        matched: null,
        missing: true,
        swapped: false,
        note:
          slot === 'core'
            ? `Need exact Core card: ${bpVisage.name} (${bpPoints} pts)`
            : `No card assigned yet for this ${bpPoints}pt Ink slot`,
      });
    }
  }

  const attrMap = new Map<string, AggregatedAttribute>();
  const addAttr = (effect: string, value: number, isPercent: boolean, source: 'base' | 'roll') => {
    if (!Number.isFinite(value) || value === 0) return;
    const key = `${effect}::${isPercent ? '%' : 'flat'}`;
    let agg = attrMap.get(key);
    if (!agg) {
      const aimShare = Math.max(shares[effect] ?? 0, effectiveBaseShares[effect] ?? 0);
      agg = {
        effect,
        isPercent,
        total: 0,
        baseTotal: 0,
        rollTotal: 0,
        sources: 0,
        aimed: aimShare > 0,
        aimShare,
      };
      attrMap.set(key, agg);
    }
    agg.total += value;
    if (source === 'base') agg.baseTotal += value;
    else agg.rollTotal += value;
    agg.sources += 1;
  };

  for (const c of matchedCards) {
    for (const b of c.base) {
      if (b.valueNum !== null) addAttr(b.effect, b.valueNum, b.isPercent, 'base');
    }
    for (const sl of c.activeSlots) {
      addAttr(sl.effect, sl.value, sl.isPercent, 'roll');
    }
  }

  const totalAttributes = Array.from(attrMap.values()).sort(
    (a, b) =>
      Number(b.aimed) - Number(a.aimed) ||
      b.aimShare - a.aimShare ||
      b.total - a.total ||
      a.effect.localeCompare(b.effect),
  );

  const coreSlot = slots[0];
  return {
    requiredCount,
    matchedCount: matchedCards.length,
    slots,
    missingSlots: slots.filter((s) => s.missing),
    resultingLoadout: loadout,
    totalPoints: getTotalPoints(loadout),
    totalMatchScore: matchedCards.reduce((sum, c) => sum + c.matchScore, 0),
    totalPower: matchedCards.reduce((sum, c) => sum + c.power, 0),
    coreEffect: loadout.core.visage?.core_effect ?? null,
    coreCardName: loadout.core.visage?.name ?? null,
    coreOwned: Boolean(coreSlot?.matched),
    activeBonuses: getActiveSetBonuses(loadout, sets, { hasHuntingMaster }),
    totalAttributes,
    consideredCards: myCards.length,
  };
}
