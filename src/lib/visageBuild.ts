// ─────────────────────────────────────────────────────────────
// visageBuild — pure helpers for Visage loadouts (Core + 4 slots).
// Shared by the Visage Builder, the Visage Builds browser and
// (later) the Build Planner so all of them do identical maths.
// ─────────────────────────────────────────────────────────────
import { getInkConfig, type DBVisage } from '../data/schemas/visage';
export type { DBVisage };
import type { DBSkill, SetBonusTier } from '../hooks/useAdminSkills';
import type { CardCollectionEntry, VisageSet } from '../hooks/useVisageSets';
import { toPowerElement } from './visagePower';
import {
  BASE_WEIGHT_PRESETS,
  WEIGHT_PRESETS,
  elementFromPresetId,
  elementPresetId,
  elementWeights,
} from './visageWeights';

export const VISAGE_POINT_CAP = 12;
export const HUNTING_MASTER_EXCEPTION = 'hunting_master_1' as const;

export const VISAGE_TARGET_ELEMENTS = ['fire', 'water', 'thunder', 'ice', 'dragon', 'raw'] as const;
export type VisageTargetElement = (typeof VISAGE_TARGET_ELEMENTS)[number];

export function normalizeTargetElement(raw: string | null | undefined): VisageTargetElement | null {
  if (!raw) return null;
  const k = raw.toLowerCase().trim();
  if (k === 'fire' || k === 'water' || k === 'thunder' || k === 'ice' || k === 'dragon' || k === 'raw') return k;
  if (k === 'non-elemental' || k === 'non-element' || k === 'physical') return 'raw';
  return null;
}

export type VisageBuildSlot = 'core' | 2 | 3 | 4 | 5;
export const VISAGE_BUILD_SLOTS: VisageBuildSlot[] = ['core', 2, 3, 4, 5];

/** Saved "What stats are you aiming for?" configuration stored on a Visage Set (in `target_weights` JSONB). */
export interface VisageTargetWeights {
  /** Resketch attributes preset id & 100% split */
  presetId: string;
  weights: Record<string, number>;
  /** Base card attributes preset id & separate 100% split */
  basePresetId?: string;
  baseWeights?: Record<string, number>;
}

/** Fully resolved target weights with both Base (100%) and Resketch (100%) budgets populated. */
export interface ResolvedVisageTargetWeights {
  presetId: string;
  weights: Record<string, number>;
  basePresetId: string;
  baseWeights: Record<string, number>;
}

/** Per-slot mapping of assigned `user_visage_cards.id` UUIDs on a personal Visage Set. */
export type VisageMatchedCardIds = Partial<Record<VisageBuildSlot, string>>;

/** Default base-card weights: Elemental 90 / Affinity 10 for elemental sets, or 2× Affinity for physical/neutral. */
export function defaultBaseWeightsForElement(targetElement: string | null | undefined): {
  basePresetId: string;
  baseWeights: Record<string, number>;
} {
  const powerEl = toPowerElement(targetElement);
  const preset = powerEl ? BASE_WEIGHT_PRESETS[0] : BASE_WEIGHT_PRESETS[2];
  return { basePresetId: preset.id, baseWeights: { ...preset.weights } };
}

/** Default stat weights for a set's target element (Element 85%, Damage/Defense/Physical 5% each) or Physical preset. */
export function defaultTargetWeightsForElement(targetElement: string | null | undefined): ResolvedVisageTargetWeights {
  const powerEl = toPowerElement(targetElement);
  const baseDef = defaultBaseWeightsForElement(targetElement);
  if (powerEl) {
    return {
      presetId: elementPresetId(powerEl),
      weights: elementWeights(powerEl),
      ...baseDef,
    };
  }
  return {
    presetId: WEIGHT_PRESETS[0].id,
    weights: { ...WEIGHT_PRESETS[0].weights },
    ...baseDef,
  };
}

/** Resolve effective target weights (separate Base 100% + Resketch 100%) from saved DB/store value. */
export function resolveVisageTargetWeights(
  saved: VisageTargetWeights | null | undefined,
  targetElement: string | null | undefined,
): ResolvedVisageTargetWeights {
  const defaults = defaultTargetWeightsForElement(targetElement);

  // 1. Resolve Resketch 100% weights
  let presetId = defaults.presetId;
  let weights = defaults.weights;
  if (saved && saved.weights && typeof saved.weights === 'object') {
    const presetEl = saved.presetId ? elementFromPresetId(saved.presetId) : null;
    if (saved.presetId === 'custom') {
      presetId = 'custom';
      weights = { ...saved.weights };
    } else if (presetEl) {
      presetId = saved.presetId;
      weights = elementWeights(presetEl);
    } else {
      const preset = WEIGHT_PRESETS.find((p) => p.id === saved.presetId);
      if (preset) {
        presetId = preset.id;
        weights = { ...preset.weights };
      } else if (Object.keys(saved.weights).length > 0) {
        presetId = 'custom';
        weights = { ...saved.weights };
      }
    }
  }

  // 2. Resolve Base Card 100% weights (independent of Resketch)
  let basePresetId = defaults.basePresetId;
  let baseWeights = defaults.baseWeights;
  if (saved && saved.baseWeights && typeof saved.baseWeights === 'object') {
    if (saved.basePresetId === 'custom') {
      basePresetId = 'custom';
      baseWeights = { ...saved.baseWeights };
    } else {
      const basePreset = BASE_WEIGHT_PRESETS.find((p) => p.id === saved.basePresetId);
      if (basePreset) {
        basePresetId = basePreset.id;
        baseWeights = { ...basePreset.weights };
      } else if (Object.keys(saved.baseWeights).length > 0) {
        basePresetId = 'custom';
        baseWeights = { ...saved.baseWeights };
      }
    }
  }

  return { presetId, weights, basePresetId, baseWeights };
}

/** Normalize raw JSONB `matched_card_ids` from Supabase into a clean slot map. */
export function normalizeMatchedCardIds(raw: unknown): VisageMatchedCardIds {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const out: VisageMatchedCardIds = {};
  for (const slot of VISAGE_BUILD_SLOTS) {
    const val = obj[String(slot)];
    if (typeof val === 'string' && val.trim().length > 0) {
      out[slot] = val.trim();
    }
  }
  return out;
}

/** Count how many slots have an assigned card UUID from My Cards (optionally checking against live My Cards IDs). */
export function countAssignedMyCards(
  matched: VisageMatchedCardIds | null | undefined,
  liveIds?: Set<string> | null,
): number {
  if (!matched) return 0;
  let n = 0;
  for (const slot of VISAGE_BUILD_SLOTS) {
    const id = matched[slot];
    if (!id) continue;
    if (liveIds && !liveIds.has(id)) continue;
    n += 1;
  }
  return n;
}

/**
 * One slot of a set. The Core slot holds a card (its core effect matters); slots 2–5 of a
 * planned set only need a card of the right ink and point cost, so they hold `ink` + `points`
 * with no card (`visage` null). A loadout of actual cards (e.g. matched from My Cards, or a
 * planner build) can still have a card in any slot.
 */
export interface VisageSlotEntry {
  visage: DBVisage | null;
  ink: string | null;
  /** Point cost when the slot holds no card (slots 2–5 of a planned set) */
  points?: number | null;
}

export type VisageLoadout = Record<VisageBuildSlot, VisageSlotEntry>;

export function emptyLoadout(): VisageLoadout {
  return {
    core: { visage: null, ink: null, points: null },
    2: { visage: null, ink: null, points: null },
    3: { visage: null, ink: null, points: null },
    4: { visage: null, ink: null, points: null },
    5: { visage: null, ink: null, points: null },
  };
}

/** The point costs a card can have */
export const VISAGE_POINT_VALUES = [1, 3, 4] as const;

/** The slot's ink (its own, or its card's first ink) */
export function slotInk(e: VisageSlotEntry): string | null {
  return normalizeInk(e.ink ?? e.visage?.ink_types?.[0]);
}

/** The slot's point cost (its card's, or the planned points) */
export function slotPoints(e: VisageSlotEntry): number {
  return e.visage?.points ?? e.points ?? 0;
}

/** The slot holds a card, or a planned ink + points */
export function isSlotFilled(e: VisageSlotEntry): boolean {
  return Boolean(e.visage) || Boolean(e.ink && e.points);
}

/** A support slot (2–5) as planned: just the ink and points of a card */
export function supportEntry(ink: string | null | undefined, points: number | null | undefined): VisageSlotEntry {
  const n = normalizeInk(ink);
  return n && points ? { visage: null, ink: n, points } : { visage: null, ink: null, points: null };
}

/** A planned set: the Core keeps its card, slots 2–5 keep only ink + points */
export function toPlannedLoadout(l: VisageLoadout): VisageLoadout {
  return {
    core: l.core.visage ? { visage: l.core.visage, ink: slotInk(l.core), points: null } : { visage: null, ink: null, points: null },
    2: supportEntry(slotInk(l[2]), slotPoints(l[2]) || null),
    3: supportEntry(slotInk(l[3]), slotPoints(l[3]) || null),
    4: supportEntry(slotInk(l[4]), slotPoints(l[4]) || null),
    5: supportEntry(slotInk(l[5]), slotPoints(l[5]) || null),
  };
}

/** Canonical ink id (strips ink_of_ / "Ink of ", maps fire → flames and ice → frost). */
export function normalizeInk(ink: string | null | undefined): string | null {
  if (!ink) return null;
  const k = ink
    .toLowerCase()
    .trim()
    .replace(/^ink[_\s]+of[_\s]+/, '')
    .replace(/['’]/g, '')
    .replace(/\s+/g, '_');
  if (k === 'fire') return 'flames';
  if (k === 'ice') return 'frost';
  return k || null;
}

/**
 * Look up a set bonus skill's sorted thresholds for an ink id using live
 * `public.skills` rows (where `is_set_bonus = true`).
 */
export function resolveInkThresholds(ink: string | null | undefined, setBonusSkills: DBSkill[]): SetBonusTier[] {
  if (!ink || setBonusSkills.length === 0) return [];
  const raw = ink.toLowerCase();
  const norm = raw.replace(/^ink_of_/, '');
  const canonical = norm === 'fire' ? 'flames' : norm === 'ice' ? 'frost' : norm;
  const targetName = getInkConfig(canonical).name.toLowerCase();

  const skill = setBonusSkills.find((s) => {
    const sid = s.id.toLowerCase();
    const sname = s.name.toLowerCase();
    return (
      sid === `ink_of_${canonical}` ||
      sid === `ink_of_${norm}` ||
      sid === raw ||
      sid === norm ||
      sid === canonical ||
      sname === targetName
    );
  });

  if (!skill?.set_thresholds?.length) return [];
  return [...skill.set_thresholds].sort((a, b) => a.pieces - b.pieces);
}

export function slotLabel(slot: VisageBuildSlot): string {
  return slot === 'core' ? 'Core' : `Slot ${slot}`;
}

export function getTotalPoints(loadout: VisageLoadout): number {
  return VISAGE_BUILD_SLOTS.reduce((sum, s) => sum + slotPoints(loadout[s]), 0);
}

export function getFilledCount(loadout: VisageLoadout): number {
  return VISAGE_BUILD_SLOTS.filter((s) => isSlotFilled(loadout[s])).length;
}

/** Count of equipped cards per (normalised) ink. With Hunting Master I, the Core card counts as 2. */
export function getInkCounts(
  loadout: VisageLoadout,
  options?: { hasHuntingMaster?: boolean },
): Record<string, number> {
  const hasHuntingMaster = Boolean(options?.hasHuntingMaster);
  const counts: Record<string, number> = {};
  for (const s of VISAGE_BUILD_SLOTS) {
    const n = slotInk(loadout[s]);
    if (isSlotFilled(loadout[s]) && n) {
      const weight = s === 'core' && hasHuntingMaster ? 2 : 1;
      counts[n] = (counts[n] || 0) + weight;
    }
  }
  return counts;
}

/** Visage ids that appear more than once (same-name set effects don't stack). */
export function getDuplicateIds(loadout: VisageLoadout): string[] {
  const c: Record<string, number> = {};
  for (const s of VISAGE_BUILD_SLOTS) {
    const id = loadout[s].visage?.id;
    if (id) c[id] = (c[id] || 0) + 1;
  }
  return Object.keys(c).filter((id) => c[id] > 1);
}

/** Would putting `card` into `slot` stay within the point cap? */
export function canPlaceCard(loadout: VisageLoadout, card: DBVisage, slot: VisageBuildSlot): boolean {
  if (card.is_spoiler || card.status === 'not_in_game') return false;
  return canPlacePoints(loadout, slot, card.points);
}

/** Would `points` in `slot` stay within the point cap? */
export function canPlacePoints(loadout: VisageLoadout, slot: VisageBuildSlot, points: number): boolean {
  return getTotalPoints(loadout) - slotPoints(loadout[slot]) + points <= VISAGE_POINT_CAP;
}

type SupportSlotNo = 2 | 3 | 4 | 5;
interface StockCard {
  id: string;
  monster_id?: string | null;
  name: string;
  points: number;
  ink_types: string[];
  is_spoiler?: boolean | null;
  status?: string | null;
}

/** The point costs each ink has cards for in the game (normalised ink → points, low to high) */
export function pointsByInk(cards: StockCard[]): Map<string, number[]> {
  const out = new Map<string, Set<number>>();
  for (const v of cards) {
    if (v.is_spoiler || v.status === 'not_in_game') continue;
    for (const it of v.ink_types) {
      const ink = normalizeInk(it);
      if (!ink) continue;
      if (!out.has(ink)) out.set(ink, new Set());
      out.get(ink)!.add(v.points);
    }
  }
  return new Map([...out].map(([ink, pts]) => [ink, [...pts].sort((a, b) => a - b)]));
}

/**
 * How many different cards of `ink` there are at each point cost, for the slots 2–5 auto-fill:
 * from the whole game, or only cards the hunter owns (`owns`). The Core card's monster is left out,
 * and so is one card per support slot already holding that ink and point cost.
 */
export function supportStock(
  cards: StockCard[],
  ink: string,
  opts: { core?: StockCard | null; usedPoints?: number[]; owns?: (card: StockCard, cardInk: string) => boolean },
): Map<number, number> {
  const target = normalizeInk(ink);
  const monsterKey = (v: StockCard) => v.monster_id || v.name.toLowerCase();
  const coreKey = opts.core ? monsterKey(opts.core) : null;
  const seen = new Map<number, Set<string>>();
  for (const v of cards) {
    if (v.is_spoiler || v.status === 'not_in_game') continue;
    if (coreKey && monsterKey(v) === coreKey) continue;
    const cardInk = v.ink_types.find((it) => normalizeInk(it) === target);
    if (!cardInk) continue;
    if (opts.owns && !opts.owns(v, cardInk)) continue;
    if (!seen.has(v.points)) seen.set(v.points, new Set());
    seen.get(v.points)!.add(monsterKey(v));
  }
  const stock = new Map([...seen].map(([p, set]) => [p, set.size]));
  for (const p of opts.usedPoints ?? []) stock.set(p, Math.max(0, (stock.get(p) ?? 0) - 1));
  return stock;
}

/**
 * Auto-fill for slots 2–5: only the EMPTY slots get filled, each with the highest point cost
 * that still leaves room for the empty slots after it (within the 12-point cap), limited to the
 * cards in `stock` (point cost → how many cards).
 */
export function autoFillSupport(
  emptySlots: SupportSlotNo[],
  budget: number,
  stock: Map<number, number>,
): { slot: SupportSlotNo; points: number }[] {
  const left = new Map(stock);
  const picks: { slot: SupportSlotNo; points: number }[] = [];
  let room = budget;
  emptySlots.forEach((slot, i) => {
    const options = [...left].filter(([, n]) => n > 0).map(([p]) => p).sort((a, b) => b - a);
    if (options.length === 0) return;
    const cheapest = options[options.length - 1];
    const remainingAfter = emptySlots.length - 1 - i;
    const pick =
      options.find((p) => p <= room - remainingAfter * cheapest) ??
      options.find((p) => p <= room);
    if (pick === undefined) return;
    picks.push({ slot, points: pick });
    left.set(pick, (left.get(pick) ?? 0) - 1);
    room -= pick;
  });
  return picks;
}

export function firstEmptySlot(loadout: VisageLoadout, includeCore = true): VisageBuildSlot | null {
  for (const s of VISAGE_BUILD_SLOTS) {
    if (!includeCore && s === 'core') continue;
    if (!isSlotFilled(loadout[s])) return s;
  }
  return null;
}

export interface ActiveSetBonus {
  ink: string;
  name: string;
  count: number;
  isCoreInk: boolean;
  thresholds: SetBonusTier[];
  achieved: SetBonusTier[];
  next: SetBonusTier | null;
}

/** Resolve ink counts against DB set thresholds. Sorted by count desc. */
export function getActiveSetBonuses(
  loadout: VisageLoadout,
  sets: VisageSet[],
  options?: { hasHuntingMaster?: boolean },
): ActiveSetBonus[] {
  const hasHuntingMaster = Boolean(options?.hasHuntingMaster);
  const coreInk = loadout.core.visage
    ? normalizeInk(loadout.core.ink ?? loadout.core.visage.ink_types?.[0])
    : null;
  const counts = getInkCounts(loadout, { hasHuntingMaster });
  return Object.entries(counts)
    .map(([ink, count]) => {
      const set = sets.find((s) => s.id === ink);
      const isCoreInk = Boolean(coreInk && ink === coreInk);
      const thresholds = [...(set?.thresholds ?? [])].sort((a, b) => a.pieces - b.pieces);
      return {
        ink,
        name: set?.name ?? ink,
        count,
        isCoreInk,
        thresholds,
        achieved: thresholds.filter((t) => count >= t.pieces),
        next: thresholds.find((t) => t.pieces > count) ?? null,
      };
    })
    .sort((a, b) => b.count - a.count);
}

export interface MissingCard {
  /** The Core card (null: a support slot that needs any card of `ink` and `points`) */
  visage: DBVisage | null;
  ink: string;
  points: number;
  needed: number;
  owned: number;
}

export interface Buildability {
  buildable: boolean;
  missing: MissingCard[];
}

/**
 * Check whether a user can assemble the loadout from their collection. The Core needs that
 * exact card; slots 2–5 need any card of their ink and points (a different monster each).
 * Using the same card+ink twice requires quantity >= 2. Any rarity counts.
 */
export function getBuildability(
  loadout: VisageLoadout,
  collectionMap: Record<string, CardCollectionEntry>,
  visagesById?: Map<string, DBVisage>,
): Buildability {
  const missing: MissingCard[] = [];
  const core = loadout.core;
  const coreInk = slotInk(core);
  if (core.visage && coreInk) {
    const owned = collectionMap[`${core.visage.id}:${coreInk}`]?.quantity ?? 0;
    if (owned < 1) missing.push({ visage: core.visage, ink: coreInk, points: core.visage.points, needed: 1, owned });
  }

  // Support slots: count the owned cards (other than the Core card) of each ink + points
  const need = new Map<string, { ink: string; points: number; needed: number }>();
  for (const s of [2, 3, 4, 5] as const) {
    const e = loadout[s];
    const ink = slotInk(e);
    const pts = slotPoints(e);
    if (!isSlotFilled(e) || !ink || !pts) continue;
    if (e.visage) {
      // An actual card in a support slot (e.g. a planner build): that card is needed
      const owned = collectionMap[`${e.visage.id}:${ink}`]?.quantity ?? 0;
      if (owned < 1) missing.push({ visage: e.visage, ink, points: pts, needed: 1, owned });
      continue;
    }
    const key = `${ink}:${pts}`;
    const req = need.get(key);
    if (req) req.needed += 1;
    else need.set(key, { ink, points: pts, needed: 1 });
  }
  if (need.size > 0) {
    const ownedBy = new Map<string, number>();
    for (const [key, entry] of Object.entries(collectionMap)) {
      if (!entry || (entry.quantity ?? 0) < 1) continue;
      const [visageId, ink] = key.split(':');
      if (core.visage && visageId === core.visage.id) continue;
      const v = visagesById?.get(visageId);
      if (!v || v.is_spoiler || v.status === 'not_in_game') continue;
      const k = `${normalizeInk(ink)}:${v.points}`;
      ownedBy.set(k, (ownedBy.get(k) ?? 0) + 1);
    }
    for (const [key, req] of need) {
      const owned = ownedBy.get(key) ?? 0;
      if (owned < req.needed) missing.push({ visage: null, ink: req.ink, points: req.points, needed: req.needed, owned });
    }
  }
  return { buildable: missing.length === 0, missing };
}

/** "Gajau" for a missing Core card, "3-pt Frost card" for a support slot */
export function missingLabel(m: Pick<MissingCard, 'visage' | 'ink' | 'points'>): string {
  return m.visage ? m.visage.name.replace(/^Visage:\s*/, '') : `${m.points}-pt ${getInkConfig(m.ink).shortName} card`;
}

/** Key of a missing card (matches slotMissingKey) */
export function missingKeyOf(m: Pick<MissingCard, 'visage' | 'ink' | 'points'>): string {
  return m.visage ? `${m.visage.id}:${m.ink}` : `ink:${m.ink}:${m.points}`;
}

/** Key to look a slot up in a set of missingKeyOf keys */
export function slotMissingKey(e: VisageSlotEntry): string | null {
  const ink = slotInk(e);
  if (!isSlotFilled(e) || !ink) return null;
  return e.visage ? `${e.visage.id}:${ink}` : `ink:${ink}:${slotPoints(e)}`;
}

export function ownsCardInk(
  collectionMap: Record<string, CardCollectionEntry>,
  visageId: string,
  ink: string | null | undefined,
): boolean {
  const n = normalizeInk(ink);
  return Boolean(n && collectionMap[`${visageId}:${n}`]);
}

// ── DB row ⇄ loadout ────────────────────────────────────────

export interface VisageBuildRow {
  id: string;
  author_id: string;
  title: string;
  description: string | null;
  core_visage_id: string | null;
  visage_2_id: string | null;
  visage_3_id: string | null;
  visage_4_id: string | null;
  visage_5_id: string | null;
  core_ink_type: string | null;
  visage_2_ink_type: string | null;
  visage_3_ink_type: string | null;
  visage_4_ink_type: string | null;
  visage_5_ink_type: string | null;
  /** Slots 2–5 of a set are ink + points (the card columns above stay empty) */
  visage_2_points?: number | null;
  visage_3_points?: number | null;
  visage_4_points?: number | null;
  visage_5_points?: number | null;
  total_points: number;
  upvotes: number;
  downvotes: number;
  is_published: boolean;
  source_build_id?: string | null;
  target_adventurer_id?: string | null;
  target_element?: string | null;
  target_weights?: VisageTargetWeights | null;
  matched_card_ids?: VisageMatchedCardIds | null;
  /** The adventurer's active set: its matched My Cards copies can't be in another active set */
  is_active?: boolean;
  build_exceptions?: string[] | null;
  created_at: string;
  updated_at: string;
  author?: { username: string | null } | null;
}

const EXCEPTIONS_COMMENT_RE = /(?:\r?\n\r?\n)?<!--\s*exceptions:(.*?)\s*-->/;

/** Strip any hidden metadata comments (e.g. fallback `<!-- exceptions:... -->`) from a set description. */
export function stripVisageDescriptionMeta(description: string | null | undefined): string {
  if (!description) return '';
  return description.replace(EXCEPTIONS_COMMENT_RE, '').trim();
}

/** Append fallback `<!-- exceptions:... -->` marker to description when the DB column isn't available yet. */
export function appendVisageDescriptionExceptions(
  description: string | null | undefined,
  exceptions: string[],
): string | null {
  const clean = stripVisageDescriptionMeta(description);
  if (!exceptions || exceptions.length === 0) return clean || null;
  const marker = `<!-- exceptions:${JSON.stringify(exceptions)} -->`;
  return clean ? `${clean}\n\n${marker}` : marker;
}

export function getRowBuildExceptions(
  row: Pick<VisageBuildRow, 'build_exceptions' | 'description'>,
): string[] {
  const raw = row.build_exceptions as unknown;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.filter((x): x is string => typeof x === 'string');
  }
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      /* ignore malformed JSON */
    }
  }
  if (row.description) {
    const match = row.description.match(EXCEPTIONS_COMMENT_RE);
    if (match?.[1]) {
      try {
        const parsed = JSON.parse(match[1]);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string');
        }
      } catch {
        /* ignore malformed comment */
      }
    }
  }
  return [];
}

const ID_COL: Record<VisageBuildSlot, keyof VisageBuildRow> = {
  core: 'core_visage_id',
  2: 'visage_2_id',
  3: 'visage_3_id',
  4: 'visage_4_id',
  5: 'visage_5_id',
};
const INK_COL: Record<VisageBuildSlot, keyof VisageBuildRow> = {
  core: 'core_ink_type',
  2: 'visage_2_ink_type',
  3: 'visage_3_ink_type',
  4: 'visage_4_ink_type',
  5: 'visage_5_ink_type',
};
const POINTS_COL: Record<2 | 3 | 4 | 5, keyof VisageBuildRow> = {
  2: 'visage_2_points',
  3: 'visage_3_points',
  4: 'visage_4_points',
  5: 'visage_5_points',
};

/** A saved set: the Core card, and slots 2–5 as ink + points (a card still saved there counts as its ink + points) */
export function rowToLoadout(row: VisageBuildRow, visagesById: Map<string, DBVisage>): VisageLoadout {
  const l = emptyLoadout();
  const coreId = row.core_visage_id;
  const core = coreId ? visagesById.get(coreId) ?? null : null;
  l.core = core
    ? { visage: core, ink: normalizeInk(row.core_ink_type) ?? normalizeInk(core.ink_types?.[0]), points: null }
    : { visage: null, ink: null, points: null };
  for (const s of [2, 3, 4, 5] as const) {
    const id = row[ID_COL[s]] as string | null;
    const card = id ? visagesById.get(id) ?? null : null;
    const ink = normalizeInk(row[INK_COL[s]] as string | null) ?? normalizeInk(card?.ink_types?.[0]);
    const points = (row[POINTS_COL[s]] as number | null | undefined) ?? card?.points ?? null;
    l[s] = supportEntry(ink, points);
  }
  return l;
}

export function loadoutToColumns(loadout: VisageLoadout) {
  const cols: Record<string, string | number | null> = {};
  const planned = toPlannedLoadout(loadout);
  cols.core_visage_id = planned.core.visage?.id ?? null;
  cols.core_ink_type = planned.core.visage ? slotInk(planned.core) : null;
  for (const s of [2, 3, 4, 5] as const) {
    const e = planned[s];
    cols[ID_COL[s]] = null;
    cols[INK_COL[s]] = isSlotFilled(e) ? slotInk(e) : null;
    cols[POINTS_COL[s]] = isSlotFilled(e) ? slotPoints(e) : null;
  }
  cols.total_points = getTotalPoints(planned);
  return cols;
}

/**
 * Returns a normalized canonical signature for a loadout based on
 * (Core visage + ink) and the multiset of slots 2-5 (visages + inks).
 */
export function getLoadoutSignature(loadout: VisageLoadout): string {
  const coreKey = `${loadout.core.visage?.id ?? 'none'}:${slotInk(loadout.core) ?? 'none'}`;
  const secondaryKeys = ([2, 3, 4, 5] as VisageBuildSlot[])
    .map((s) => (isSlotFilled(loadout[s]) ? `${slotInk(loadout[s]) ?? 'none'}:${slotPoints(loadout[s])}` : 'empty:0'))
    .sort()
    .join('|');
  return `${coreKey}#${secondaryKeys}`;
}

/**
 * Combination signature for Community duplicate checks:
 * Core card + Ink + Points, plus the sorted multiset of support slots' (Ink + Points)
 * regardless of which specific monsters fill slots 2–5.
 */
export function getSetCombinationSignature(loadout: VisageLoadout): string {
  const coreVisage = loadout.core.visage;
  const coreKey = `${coreVisage?.id ?? 'none'}:${normalizeInk(loadout.core.ink) ?? 'none'}:${coreVisage?.points ?? 0}`;
  const supportKeys = ([2, 3, 4, 5] as VisageBuildSlot[])
    .map((s) => (isSlotFilled(loadout[s]) ? `${slotInk(loadout[s]) ?? 'none'}:${slotPoints(loadout[s])}` : 'empty:0'))
    .sort()
    .join('|');
  return `${coreKey}#${supportKeys}`;
}

/** Canonical string comparing target adventurer, target element, and resolved Base + Resketch target weights. */
export function canonicalTargetAttributesKey(
  targetAdventurerId: string | null | undefined,
  targetElement: string | null | undefined,
  targetWeights: VisageTargetWeights | null | undefined,
): string {
  const resolved = resolveVisageTargetWeights(targetWeights, targetElement);
  const normWeights = (w: Record<string, number>) =>
    Object.entries(w)
      .filter(([, v]) => Number(v) > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${Math.round(Number(v))}`)
      .join(',');
  return [
    targetAdventurerId || '',
    normalizeTargetElement(targetElement) || '',
    normWeights(resolved.baseWeights),
    normWeights(resolved.weights),
  ].join('|');
}

export type CommunityDuplicateStatus =
  | 'none'
  | 'combo_warning'
  | 'can_update_own'
  | 'title_taken_other'
  | 'exact_duplicate';

export interface CommunityDuplicateCheckResult {
  status: CommunityDuplicateStatus;
  /** Matching community set (exact duplicate, same-title set to update, or same Ink+Points combo). */
  match: VisageBuildRow | null;
  /** Also tracks a same-combination match even if there is no title conflict. */
  comboMatch: VisageBuildRow | null;
  /** Human-readable summary of what differs when status === 'can_update_own'. */
  changedFields: string[];
}

/**
 * Evaluate a draft Community share against all existing published Community sets:
 *  - Same title + same notes + same target attributes (and same loadout/mastery, or owned by another user) → exact_duplicate (BLOCK)
 *  - Same title (owned by current user) with different notes, target attributes, cards, or Proof of Mastery → can_update_own (ASK TO UPDATE)
 *  - Same title (owned by another user) with different notes/targets → title_taken_other (WARN/RENAME)
 *  - Different title, same 5-card Ink + Points combination (even with different support monsters) → combo_warning (WARN, ALLOW)
 */
export function checkCommunityShareDuplicate(params: {
  title: string;
  description: string;
  targetAdventurerId: string | null;
  targetElement: string | null;
  targetWeights: VisageTargetWeights | null;
  loadout: VisageLoadout;
  buildExceptions: string[];
  communityBuilds: VisageBuildRow[];
  visagesById: Map<string, DBVisage>;
  currentUserId?: string | null;
}): CommunityDuplicateCheckResult {
  const {
    title,
    description,
    targetAdventurerId,
    targetElement,
    targetWeights,
    loadout,
    buildExceptions,
    communityBuilds,
    visagesById,
    currentUserId,
  } = params;

  const normTitle = title.trim().toLowerCase();
  const normDesc = stripVisageDescriptionMeta(description).trim().toLowerCase();
  const draftTargetKey = canonicalTargetAttributesKey(targetAdventurerId, targetElement, targetWeights);
  const draftComboSig = getSetCombinationSignature(loadout);
  const draftExactSig = getLoadoutSignature(loadout);
  const draftFilled = getFilledCount(loadout);
  const draftExceptionsKey = [...buildExceptions].sort().join(',');

  let sameTitleRow: VisageBuildRow | null = null;
  let comboMatch: VisageBuildRow | null = null;

  for (const row of communityBuilds) {
    if (!row.is_published) continue;
    const rowTitle = row.title.trim().toLowerCase();
    const rowLoadout = rowToLoadout(row, visagesById);

    if (!sameTitleRow && normTitle && rowTitle === normTitle) {
      sameTitleRow = row;
    }

    if (
      !comboMatch &&
      draftFilled >= 2 &&
      getFilledCount(rowLoadout) === draftFilled &&
      getSetCombinationSignature(rowLoadout) === draftComboSig
    ) {
      comboMatch = row;
    }
  }

  if (sameTitleRow) {
    const rowDesc = stripVisageDescriptionMeta(sameTitleRow.description).trim().toLowerCase();
    const rowTargetKey = canonicalTargetAttributesKey(
      sameTitleRow.target_adventurer_id,
      sameTitleRow.target_element,
      sameTitleRow.target_weights,
    );
    const rowLoadout = rowToLoadout(sameTitleRow, visagesById);
    const rowExactSig = getLoadoutSignature(rowLoadout);
    const rowExceptionsKey = [...getRowBuildExceptions(sameTitleRow)].sort().join(',');

    const sameDesc = rowDesc === normDesc;
    const sameTargets = rowTargetKey === draftTargetKey;
    const sameCards = rowExactSig === draftExactSig;
    const sameExceptions = rowExceptionsKey === draftExceptionsKey;
    const isOwnCommunitySet = Boolean(currentUserId && sameTitleRow.author_id === currentUserId);

    if (sameDesc && sameTargets && (!isOwnCommunitySet || (sameCards && sameExceptions))) {
      return {
        status: 'exact_duplicate',
        match: sameTitleRow,
        comboMatch,
        changedFields: [],
      };
    }

    if (isOwnCommunitySet) {
      const changedFields: string[] = [];
      if (!sameDesc) changedFields.push('notes');
      if (!sameTargets) changedFields.push('target attributes');
      if (!sameCards) changedFields.push('cards');
      if (!sameExceptions) changedFields.push('Proof of Mastery');
      return {
        status: 'can_update_own',
        match: sameTitleRow,
        comboMatch,
        changedFields,
      };
    }

    return {
      status: 'title_taken_other',
      match: sameTitleRow,
      comboMatch,
      changedFields: [],
    };
  }

  if (comboMatch) {
    return {
      status: 'combo_warning',
      match: comboMatch,
      comboMatch,
      changedFields: [],
    };
  }

  return {
    status: 'none',
    match: null,
    comboMatch: null,
    changedFields: [],
  };
}

/**
 * Search a list of builds for an exact matching card & ink combination.
 */
export function findDuplicateBuild(
  loadout: VisageLoadout,
  allBuilds: VisageBuildRow[],
  visagesById: Map<string, DBVisage>,
  excludeBuildId?: string | null,
): VisageBuildRow | null {
  const filledCount = getFilledCount(loadout);
  // Only check if at least 2 cards are present
  if (filledCount < 2) return null;

  const targetSig = getLoadoutSignature(loadout);
  for (const row of allBuilds) {
    if (excludeBuildId && row.id === excludeBuildId) continue;
    const rowLoadout = rowToLoadout(row, visagesById);
    if (getFilledCount(rowLoadout) !== filledCount) continue;
    if (getLoadoutSignature(rowLoadout) === targetSig) {
      return row;
    }
  }
  return null;
}

