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

export interface VisageSlotEntry {
  visage: DBVisage | null;
  ink: string | null;
}

export type VisageLoadout = Record<VisageBuildSlot, VisageSlotEntry>;

export function emptyLoadout(): VisageLoadout {
  return {
    core: { visage: null, ink: null },
    2: { visage: null, ink: null },
    3: { visage: null, ink: null },
    4: { visage: null, ink: null },
    5: { visage: null, ink: null },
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
  return VISAGE_BUILD_SLOTS.reduce((sum, s) => sum + (loadout[s].visage?.points ?? 0), 0);
}

export function getFilledCount(loadout: VisageLoadout): number {
  return VISAGE_BUILD_SLOTS.filter((s) => loadout[s].visage).length;
}

/** Count of equipped cards per (normalised) ink. With Hunting Master I, the Core card counts as 2. */
export function getInkCounts(
  loadout: VisageLoadout,
  options?: { hasHuntingMaster?: boolean },
): Record<string, number> {
  const hasHuntingMaster = Boolean(options?.hasHuntingMaster);
  const counts: Record<string, number> = {};
  for (const s of VISAGE_BUILD_SLOTS) {
    const { visage, ink } = loadout[s];
    const n = normalizeInk(ink);
    if (visage && n) {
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
  const current = loadout[slot].visage?.points ?? 0;
  return getTotalPoints(loadout) - current + card.points <= VISAGE_POINT_CAP;
}

export function firstEmptySlot(loadout: VisageLoadout, includeCore = true): VisageBuildSlot | null {
  for (const s of VISAGE_BUILD_SLOTS) {
    if (!includeCore && s === 'core') continue;
    if (!loadout[s].visage) return s;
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
  visage: DBVisage;
  ink: string;
  needed: number;
  owned: number;
}

export interface Buildability {
  buildable: boolean;
  missing: MissingCard[];
}

/**
 * Check whether a user can assemble the loadout from their collection.
 * Using the same card+ink twice requires quantity >= 2. Any rarity counts.
 */
export function getBuildability(
  loadout: VisageLoadout,
  collectionMap: Record<string, CardCollectionEntry>,
): Buildability {
  const need = new Map<string, { visage: DBVisage; ink: string; needed: number }>();
  for (const s of VISAGE_BUILD_SLOTS) {
    const { visage, ink } = loadout[s];
    const n = normalizeInk(ink);
    if (!visage || !n) continue;
    const key = `${visage.id}:${n}`;
    const e = need.get(key);
    if (e) e.needed++;
    else need.set(key, { visage, ink: n, needed: 1 });
  }

  const missing: MissingCard[] = [];
  for (const [key, req] of need) {
    const owned = collectionMap[key]?.quantity ?? 0;
    if (owned < req.needed) missing.push({ ...req, owned });
  }
  return { buildable: missing.length === 0, missing };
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
  total_points: number;
  upvotes: number;
  downvotes: number;
  is_published: boolean;
  source_build_id?: string | null;
  target_adventurer_id?: string | null;
  target_element?: string | null;
  target_weights?: VisageTargetWeights | null;
  matched_card_ids?: VisageMatchedCardIds | null;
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

export function rowToLoadout(row: VisageBuildRow, visagesById: Map<string, DBVisage>): VisageLoadout {
  const l = emptyLoadout();
  for (const s of VISAGE_BUILD_SLOTS) {
    const id = row[ID_COL[s]] as string | null;
    const visage = id ? visagesById.get(id) ?? null : null;
    const ink = normalizeInk(row[INK_COL[s]] as string | null) ?? normalizeInk(visage?.ink_types?.[0]);
    l[s] = { visage, ink: visage ? ink : null };
  }
  return l;
}

export function loadoutToColumns(loadout: VisageLoadout) {
  const cols: Record<string, string | number | null> = {};
  for (const s of VISAGE_BUILD_SLOTS) {
    cols[ID_COL[s]] = loadout[s].visage?.id ?? null;
    cols[INK_COL[s]] = loadout[s].visage ? normalizeInk(loadout[s].ink) : null;
  }
  cols.total_points = getTotalPoints(loadout);
  return cols;
}

/**
 * Returns a normalized canonical signature for a loadout based on
 * (Core visage + ink) and the multiset of slots 2-5 (visages + inks).
 */
export function getLoadoutSignature(loadout: VisageLoadout): string {
  const coreKey = `${loadout.core.visage?.id ?? 'none'}:${normalizeInk(loadout.core.ink) ?? 'none'}`;
  const secondaryKeys = ([2, 3, 4, 5] as VisageBuildSlot[])
    .map((s) => `${loadout[s].visage?.id ?? 'none'}:${normalizeInk(loadout[s].ink) ?? 'none'}`)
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
    .map((s) => {
      const v = loadout[s].visage;
      if (!v) return 'empty:0';
      return `${normalizeInk(loadout[s].ink ?? v.ink_types?.[0]) ?? 'none'}:${v.points}`;
    })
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

