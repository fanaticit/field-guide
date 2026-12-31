// ─────────────────────────────────────────────────────────────
// visageCompare — one copy of a Visage card with its rolls (CardStats), the
// compare list entries built from scans / the checker / My Cards, how each copy
// scores for the chosen stats and wearer, and how copies are grouped so only
// like is compared with like:
//   • Same card   — copies of one card in one ink (which copy to keep)
//   • Ink & cost  — every card of one ink and one point cost (they compete for
//                   the same place in a set)
// ─────────────────────────────────────────────────────────────
import type { DBVisage } from '../data/schemas/visage';
import type { ScanResult } from './visageScan';
import { baseTierRarity, type RollRarity, type VisageCalcEngine, type ResketchDataset } from './visageCalc';
import { getBaseVerdict, BRUSH_NAMES, type BaseVerdict, type BaseVerdictKind } from './visageBaseVerdict';
import { visagePower, type WearerElement } from './visagePower';
import { shareToScoreWeights, statMaxFor, unlockedSlotsAt } from './visageWeights';
import { msg } from '../i18n/translate';

export type CardQuality = 'Rare' | 'Epic' | 'Superior';

/**
 * Only Superior cards are compared and saved (Rare / Epic copies aren't worth keeping, and
 * Superior+ isn't in the game yet). Lower rarities are still read by the scan window and can
 * fill the checker, but never go into the compare list or My Cards.
 */
export const COMPARE_QUALITY: CardQuality = msg('Superior');

/** One copy of a card: everything needed to rate it. */
export interface CardStats {
  visageId: string;
  /** The card's own ink value (as listed in visage.ink_types) */
  ink: string;
  quality: CardQuality;
  level: number;
  /** tier null: a scan couldn't tell the tier */
  base: Array<{ effect: string; tier: number | null }>;
  slots: Array<{ effect: string; value: number }>;
}

export type CompareSource = 'scan' | 'checker' | 'saved';

/** One card in the compare list (kept on this device) */
export interface CompareEntry {
  id: string;
  addedAt: number;
  source: CompareSource;
  /** The My Cards row this copy is saved as, if any */
  savedId?: string | null;
  /** null: a scan couldn't tell which card it is */
  stats: CardStats | null;
  /** The reader wasn't sure of something (card, a tier or a slot) */
  needsCheck?: boolean;
  /** The scan this came from (for its details in the scan window) */
  scan?: ScanResult;
}

/** Some visages store the flames ink as 'fire', and the frost ink as 'ice'. */
export const normInk = (ink: string) => {
  const k = String(ink ?? '').toLowerCase();
  return k === 'fire' ? 'flames' : k === 'ice' ? 'frost' : k;
};

/** Same card, ink, quality, level and rolls (order of the rolls matters, as in game) */
export function sameStats(a: CardStats, b: CardStats): boolean {
  return (
    a.visageId === b.visageId &&
    normInk(a.ink) === normInk(b.ink) &&
    a.quality === b.quality &&
    a.level === b.level &&
    a.base.length === b.base.length &&
    a.base.every((x, i) => x.effect === b.base[i].effect && x.tier === b.base[i].tier) &&
    a.slots.length === b.slots.length &&
    a.slots.every((x, i) => x.effect === b.slots[i].effect && Math.abs(x.value - b.slots[i].value) < 1e-6)
  );
}

/** Turn a screenshot read into card stats (null when the card is unknown). */
export function scanToStats(r: ScanResult, visages: DBVisage[]): { stats: CardStats | null; needsCheck: boolean } {
  const needsCheck = !r.card || !r.cardSure || r.base.some((b) => b.tier === null) || r.slots.some((sl) => !sl.valid);
  const v = r.card ? visages.find((x) => x.id === r.card!.id) : undefined;
  if (!v) return { stats: null, needsCheck: true };
  const ink = r.ink ? v.ink_types.find((i) => normInk(i) === normInk(r.ink!)) ?? r.ink : v.ink_types[0] ?? '';
  return {
    stats: {
      visageId: v.id,
      ink,
      quality: r.quality,
      level: r.level ?? 1,
      base: r.base.slice(0, 2).map((b) => ({ effect: b.effect, tier: b.tier ?? null })),
      slots: r.slots.slice(0, 5).map((sl) => ({ effect: sl.effect, value: sl.value })),
    },
    needsCheck,
  };
}

// ── How each copy rates ─────────────────────────────────────

export interface CompareContext {
  visages: DBVisage[];
  calc: VisageCalcEngine | null;
  resketch: ResketchDataset;
  /** % shares of the stats wanted (as on Check my Card) */
  shares: Record<string, number>;
  wearerElement: WearerElement;
}

export interface CardAnalysis {
  visage: DBVisage | null;
  verdict: BaseVerdict | null;
  /**
   * Per base effect: colour band of its tier, the best tier it could have rolled, and its
   * value now and at Lv 10 (e.g. "1.28%"); values grow with the card's level, the tier never changes.
   */
  base: Array<{ rarity: RollRarity | null; maxTier: number | null; atLevel: string | null; level10: string | null }>;
  /** Per resketch slot: the roll's quality (colour band); null if the value isn't in the pool */
  slots: Array<RollRarity | null>;
  unlocked: number;
  /** 0–100 for the chosen stats (null: no slots yet, or no stat wanted) */
  slotScore: number | null;
  /** Share of possible resketch results this set beats (0–1) */
  beats: number | null;
  /** Chance one resketch beats this set (0–1) */
  chanceBetter: number | null;
  power: number;
}

/** Better base verdicts first (base effects can never change) */
export const VERDICT_RANK: Record<BaseVerdictKind, number> = { must_keep: 5, high: 4, fixed: 3, mid: 3, low: 2 };

export function analyseCompareCard(stats: CardStats, ctx: CompareContext): CardAnalysis {
  const visage = ctx.visages.find((v) => v.id === stats.visageId) ?? null;
  const poolId = visage?.base_effect_pools?.[stats.quality.toLowerCase() as 'rare' | 'epic' | 'superior'];

  const base = stats.base.map((b) => {
    const none = { rarity: null, maxTier: null, atLevel: null, level10: null };
    if (b.tier === null || !ctx.calc || !poolId) return none;
    const ev = ctx.calc.baseByTier(poolId, b.effect, b.tier, Math.min(10, stats.level));
    return ev
      ? { rarity: baseTierRarity(ev.tier, ev.maxTier), maxTier: ev.maxTier, atLevel: ev.atLevel ?? null, level10: ev.level10 ?? null }
      : none;
  });

  const known = stats.base
    .map((b, i) => ({ effect: b.effect, tier: b.tier, maxTier: base[i].maxTier }))
    .filter((b): b is { effect: string; tier: number; maxTier: number } => b.tier !== null && b.maxTier !== null);
  const verdict = known.length > 0 && known.length === stats.base.length ? getBaseVerdict(known, BRUSH_NAMES[stats.quality]) : null;

  const pool = ctx.resketch[stats.quality]?.pool ?? [];
  const slots = stats.slots.map((sl) => {
    for (const e of pool) {
      if (e.effect !== sl.effect) continue;
      if (e.values.some((v) => Math.abs(parseFloat(v) - sl.value) < 1e-4)) return e.roll_quality as RollRarity;
    }
    return null;
  });

  const unlocked = unlockedSlotsAt(stats.level);
  let slotScore: number | null = null;
  let beats: number | null = null;
  let chanceBetter: number | null = null;
  const counted = stats.slots.slice(0, unlocked);
  if (ctx.calc && unlocked > 0 && counted.length > 0) {
    const weights = shareToScoreWeights(ctx.shares, statMaxFor(pool), unlocked);
    if (Object.keys(weights).length > 0) {
      try {
        const r = ctx.calc.analyseCard({ quality: stats.quality, level: stats.level, unlockedSlots: unlocked, slots: counted, weights });
        slotScore = r.currentScore;
        beats = r.currentSetIsBetterThan;
        chanceBetter = r.chanceBetterPerResketch;
      } catch {
        /* unknown values: leave unscored */
      }
    }
  }

  const power = visagePower(
    { quality: stats.quality, level: stats.level, randomEffects: counted.map((sl) => ({ effect: sl.effect, value: sl.value })) },
    ctx.wearerElement,
  ).power;

  return { visage, verdict, base, slots, unlocked, slotScore, beats, chanceBetter, power };
}

/**
 * Sort key, best first. Base effects come first (they can never be resketched and a
 * matching pair ranks highest), then how good the slots are for the chosen stats,
 * then the level.
 */
export function rankKey(stats: CardStats, a: CardAnalysis): number[] {
  return [
    a.verdict ? VERDICT_RANK[a.verdict.kind] : 0,
    a.verdict?.matching ? 1 : 0,
    stats.base.reduce((n, b) => n + (b.tier ?? 0), 0),
    a.slotScore ?? -1,
    stats.level,
  ];
}

export function compareRank(x: number[], y: number[]): number {
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const d = (y[i] ?? 0) - (x[i] ?? 0);
    if (Math.abs(d) > 1e-9) return d;
  }
  return 0;
}

// ── Groups ──────────────────────────────────────────────────

export type CompareMode = 'card' | 'ink';

/**
 * How to open the Compare page (router state `{ focus }`): a mode and group, or `scan`
 * (the cards just scanned, shown together with their suggested action), plus a note.
 */
export interface CompareFocus {
  mode?: CompareMode;
  key?: string;
  scan?: string[];
  notice?: string;
}

/**
 * Where to open Compare for a set of cards just added: copies of one card → Same card;
 * one ink and cost → Same ink & cost; anything else (e.g. a quick scan of mixed cards to
 * check their base effects) → just those cards, each with its suggested action.
 */
export function focusForCards(entries: CompareEntry[], visages: DBVisage[]): CompareFocus {
  const cards = entries.filter((e) => e.stats);
  if (cards.length < 2) return {};
  const v0 = visages.find((v) => v.id === cards[0].stats!.visageId);
  const ink0 = normInk(cards[0].stats!.ink);
  const sameInk = cards.every((e) => normInk(e.stats!.ink) === ink0);
  if (sameInk && v0 && cards.every((e) => e.stats!.visageId === v0.id)) return { mode: 'card', key: `card:${v0.id}:${ink0}` };
  const points = (e: CompareEntry) => visages.find((v) => v.id === e.stats!.visageId)?.points;
  if (sameInk && v0 && cards.every((e) => points(e) === v0.points)) return { mode: 'ink', key: `ink:${ink0}:${v0.points}` };
  return { scan: cards.map((e) => e.id) };
}

export interface CompareGroup {
  key: string;
  mode: CompareMode;
  label: string;
  ink: string;
  /** Point cost (ink groups) */
  points?: number;
  visage?: DBVisage;
  entryIds: string[];
}

/**
 * Groups of cards that can be compared, by mode. Same card: two or more copies. Same ink
 * & cost: every ink and cost, even with one card, so a card alone at its cost (e.g. the
 * only 4 pt card) still gets its own group and its lock / keep / meld advice.
 */
export function buildGroups(entries: CompareEntry[], visages: DBVisage[], mode: CompareMode): CompareGroup[] {
  const map = new Map<string, CompareGroup>();
  for (const e of entries) {
    if (!e.stats) continue;
    const v = visages.find((x) => x.id === e.stats!.visageId);
    if (!v) continue;
    const ink = normInk(e.stats.ink);
    const key = mode === 'card' ? `card:${v.id}:${ink}` : `ink:${ink}:${v.points}`;
    let g = map.get(key);
    if (!g) {
      g = {
        key,
        mode,
        ink,
        label: mode === 'card' ? v.name.replace(/^Visage:\s*/, '') : `${v.points} pt${v.points === 1 ? '' : 's'}`,
        points: v.points,
        visage: mode === 'card' ? v : undefined,
        entryIds: [],
      };
      map.set(key, g);
    }
    g.entryIds.push(e.id);
  }
  return [...map.values()]
    .filter((g) => g.entryIds.length > 1 || mode === 'ink')
    .sort((a, b) => a.ink.localeCompare(b.ink) || (b.points ?? 0) - (a.points ?? 0) || a.label.localeCompare(b.label));
}

/** Short names for tight spaces */
export const shortEffect = (effect: string) =>
  effect
    .replace('Ultimate Charge Rate', 'Ult. Charge')
    .replace(msg('Elemental Critical Damage'), 'Elem. Crit Dmg')
    .replace('Elemental damage', 'Element Dmg');

/** "+120" / "+2.03%" as shown in game */
export const slotValueText = (effect: string, value: number) => `+${value}${/Damage$/.test(effect) ? '%' : ''}`;
