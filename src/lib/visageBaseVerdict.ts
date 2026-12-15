// ─────────────────────────────────────────────────────────────
// Base effect verdict — "Must Keep", "High-Tier Base", "Decent Base", "Weak Base Roll" or
// "Fixed Elder Base" from the tiers a card's base effects rolled. Base effects can never be
// resketched, so this says whether the copy is worth spending brushes on.
// Shared by Check My Card and the Scan a card summary.
// ─────────────────────────────────────────────────────────────
import { baseTierRarity } from './visageCalc';

export type BaseVerdictKind = 'fixed' | 'must_keep' | 'high' | 'low' | 'mid';

export interface BaseVerdict {
  kind: BaseVerdictKind;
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

/** `base`: each filled base effect's tier and the highest tier its pool can roll. */
export function getBaseVerdict(base: Array<{ tier: number; maxTier: number }>, brush: string): BaseVerdict | null {
  if (base.length === 0) return null;
  const fixed = base.every((b) => b.maxTier <= 1);
  const allSuperior = !fixed && base.every((b) => baseTierRarity(b.tier, b.maxTier) === 'Superior');
  const allHigh = base.every((b) => b.tier >= b.maxTier - 1);
  const anyLow = base.some((b) => b.tier === 1);
  const kind: BaseVerdictKind = fixed ? 'fixed' : allSuperior ? 'must_keep' : allHigh ? 'high' : anyLow ? 'low' : 'mid';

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
    must_keep: 'Must Keep — Max-Tier Base Roll',
    high: 'High-Tier Base (Worth Upgrading & Sketching)',
    low: 'Weak Base Roll',
    mid: 'Decent Base',
  }[kind];

  const body = {
    fixed:
      "Elder visages always roll the same base values, so there's nothing better to farm for. This card's quality comes down to its resketch slots.",
    must_keep: `Every base effect rolled the highest (Superior) tier for this pool. Base effects can't be changed, so keep this copy — you can always resketch the slots later with ${brush}es.`,
    high: `Your base effects rolled in the top tiers for this pool. This copy is a good home for your ${brush}es.`,
    low: `At least one base effect is Tier 1 — 40% of drops roll this low. Base effects can't be resketched, so if another copy is likely to drop, consider waiting before spending ${brush}es on this one.`,
    mid: `Middle-tier base rolls. Usable, but a higher-tier copy would be a better long-term home for your ${brush}es.`,
  }[kind];

  return { kind, style, badgeStyle, shortLabel, title, body };
}
