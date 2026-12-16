// ─────────────────────────────────────────────────────────────
// Base effect verdict — "Must Keep", "High-Tier Base", "Decent Base", "Weak Base Roll" or
// "Fixed Elder Base" from the tiers a card's base effects rolled. Base effects can never be
// resketched, so this says whether the copy is worth spending brushes on.
//
// Two base effects of the same kind (e.g. 2× Affinity) are prized above two different ones,
// so a card whose two base effects differ drops one step (Must Keep → High-Tier → Decent →
// Weak) and says why.
// Shared by Check My Card and the Scan a card summary.
// ─────────────────────────────────────────────────────────────
import { baseTierRarity } from './visageCalc';

export type BaseVerdictKind = 'fixed' | 'must_keep' | 'high' | 'low' | 'mid';

export interface BaseVerdict {
  kind: BaseVerdictKind;
  /** Two base effects: true = the same effect, false = different (dropped a step); null = one effect / fixed */
  matching: boolean | null;
  style: string;
  badgeStyle: string;
  shortLabel: string;
  title: string;
  body: string;
}

/** The brush that resketches each card quality */
export const BRUSH_NAMES = {
  Superior: 'Radiant Brush',
  Epic: 'Unusual Brush',
  Rare: 'Pure Brush',
} as const;

const STEP_DOWN: Record<BaseVerdictKind, BaseVerdictKind> = {
  fixed: 'fixed',
  must_keep: 'high',
  high: 'mid',
  mid: 'low',
  low: 'low',
};

/** `base`: each filled base effect, its tier and the highest tier its pool can roll. */
export function getBaseVerdict(
  base: Array<{ effect: string; tier: number; maxTier: number }>,
  brush: string,
): BaseVerdict | null {
  if (base.length === 0) return null;
  const fixed = base.every((b) => b.maxTier <= 1);
  const allSuperior = !fixed && base.every((b) => baseTierRarity(b.tier, b.maxTier) === 'Superior');
  const allHigh = base.every((b) => b.tier >= b.maxTier - 1);
  const anyLow = base.some((b) => b.tier === 1);
  const byTier: BaseVerdictKind = fixed ? 'fixed' : allSuperior ? 'must_keep' : allHigh ? 'high' : anyLow ? 'low' : 'mid';

  // Same effect on both slots is what players hunt for; different effects drop a step
  const matching = !fixed && base.length >= 2 ? base.every((b) => b.effect === base[0].effect) : null;
  const kind = matching === false ? STEP_DOWN[byTier] : byTier;
  const dropped = matching === false && kind !== byTier;
  const effectNames = [...new Set(base.map((b) => b.effect))].join(' and ');

  const style = {
    fixed: 'bg-amber-500/10 border-amber-500/40 text-amber-100',
    must_keep:
      'bg-gradient-to-r from-amber-950/60 to-amber-900/40 border-amber-400/70 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.22)]',
    high: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200',
    low: 'bg-amber-500/15 border-amber-500/40 text-amber-200',
    mid: 'bg-blue-500/15 border-blue-500/40 text-blue-200',
  }[kind];

  const badgeStyle = {
    fixed: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    must_keep: 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.45)]',
    high: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    low: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    mid: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  }[kind];

  const shortLabel = {
    fixed: 'Fixed Elder Base',
    must_keep: 'Must Keep',
    high: 'High-Tier Base',
    low: 'Weak Base Roll',
    mid: 'Decent Base',
  }[kind];

  const title = {
    fixed: 'Fixed Elder Base Effects',
    must_keep: matching ? 'Must Keep — Max-Tier, Matching Base Effects' : 'Must Keep — Max-Tier Base Roll',
    high: dropped ? 'Good Base Rolls, Mixed Effects' : matching ? 'High-Tier Matching Base (Worth Upgrading & Sketching)' : 'High-Tier Base (Worth Upgrading & Sketching)',
    low: dropped ? 'Mixed Base Effects' : 'Weak Base Roll',
    mid: dropped ? 'Good Rolls, Mixed Effects' : 'Decent Base',
  }[kind];

  const tierBody = {
    fixed:
      "Elder visages always roll the same base values, so there's nothing better to farm for. This card's quality comes down to its resketch slots.",
    must_keep: `Every base effect rolled the highest (Superior) tier for this pool. Base effects can't be changed, so keep this copy — you can always resketch the slots later with ${brush}es.`,
    high: `Your base effects rolled in the top tiers for this pool. This copy is a good home for your ${brush}es.`,
    low: `At least one base effect is Tier 1 — 40% of drops roll this low. Base effects can't be resketched, so if another copy is likely to drop, consider waiting before spending ${brush}es on this one.`,
    mid: `Middle-tier base rolls. Usable, but a higher-tier copy would be a better long-term home for your ${brush}es.`,
  };

  let body: string;
  if (dropped) {
    // Rated on its tiers, then one step down for the mixed effects
    const tierWords = {
      must_keep: 'Both base effects rolled the highest tier',
      high: 'Both base effects rolled in the top tiers',
      mid: 'These are middle-tier base rolls',
      low: 'At least one base effect is Tier 1',
      fixed: '',
    }[byTier];
    body = `${tierWords}, but they're different effects (${effectNames}). Cards with both base effects the same (e.g. 2× ${base[0].effect}) are prized higher, so this copy ranks one step lower. ${
      kind === 'high'
        ? `Still a good home for your ${brush}es if a matching copy is unlikely.`
        : kind === 'mid'
          ? `Usable, but a matching copy would be a better long-term home for your ${brush}es.`
          : `If another copy is likely to drop, consider waiting before spending ${brush}es on this one.`
    }`;
  } else if (matching === false) {
    // Already Weak: no lower step, but still say the effects differ
    body = `${tierBody[kind]} The two base effects also differ (${effectNames}); matching ones are prized higher.`;
  } else if (matching && kind !== 'low') {
    body = `${tierBody[kind]} Both slots rolled ${base[0].effect}, the matching pair players hunt for.`;
  } else {
    body = tierBody[kind];
  }

  return { kind, matching, style, badgeStyle, shortLabel: dropped ? { must_keep: 'Must Keep', high: 'High-Tier · Mixed', mid: 'Decent · Mixed', low: 'Mixed Base', fixed: shortLabel }[kind] : matching && kind !== 'low' ? `${shortLabel} · Matching` : shortLabel, title, body };
}
