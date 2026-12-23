// ─────────────────────────────────────────────────────────────
// visageCleanup — "Lock, keep or meld?" for the cards being compared.
//
// The hunter's routine in the game:
//   • LOCK the really good visages: the ones worth levelling and resketching.
//   • ASSIGN cards that help a current build to that adventurer, left at Lv 1.
//   • VISAGE MELD → QUICK ADD takes everything that isn't locked or assigned.
// So each card gets one action, with the reason and anything to watch out for.
// ─────────────────────────────────────────────────────────────
import type { CardStats } from './visageCompare';
import type { CardAnalysis } from './visageCompare';

export type CleanupAction = 'lock' | 'keep' | 'meld';

export interface CleanupAdvice {
  action: CleanupAction;
  /** Why, in a few words */
  reason: string;
  /** Something to do before Quick Add (null: nothing) */
  warning: string | null;
}

export interface CleanupInput {
  stats: CardStats;
  analysis: CardAnalysis;
  /** Locked in My Cards / the game (null: not known, e.g. a scan not saved yet) */
  locked: boolean | null;
  /** The adventurer's active set this exact copy is in, e.g. "Mina’s set" (null: none) */
  inSet: string | null;
  /** The best copy of this card among those being compared */
  bestCopy: boolean;
}

export function cleanupAdvice({ stats, analysis, locked, inSet, bestCopy }: CleanupInput): CleanupAdvice {
  const kind = analysis.verdict?.kind ?? null;
  const highTier = kind === 'must_keep' || kind === 'high';

  // Worth investing in: high-tier base effects can never be rolled again
  if (highTier) {
    return {
      action: 'lock',
      reason: `${analysis.verdict!.shortLabel}: worth levelling`,
      warning: locked ? null : 'Lock it in the game so Quick Add skips it',
    };
  }
  // Brushes or pigment already spent on it
  if (stats.level > 1) {
    return {
      action: 'lock',
      reason: `Levelled to Lv ${stats.level}`,
      warning: locked ? null : 'Lock it, or Quick Add melds it and the levels are lost',
    };
  }
  // Elder cards have fixed base effects: keep the best copy
  if (kind === 'fixed' && bestCopy) {
    return { action: 'lock', reason: 'Best copy of a fixed-base card', warning: locked ? null : 'Lock it in the game so Quick Add skips it' };
  }
  // Helps a current build: assigned, left at Lv 1, swapped out later
  if (inSet) {
    return {
      action: 'keep',
      reason: `In ${inSet}`,
      warning: 'Assign it to that adventurer in the game so Quick Add skips it',
    };
  }
  return {
    action: 'meld',
    reason: kind === null ? 'Base effects not known' : `${analysis.verdict?.shortLabel ?? 'Low base'}, not in a set`,
    warning: null,
  };
}

/** The suggested action, as an instruction (a card that is already locked: "Keep it locked") */
export const CLEANUP_LABEL: Record<CleanupAction, string> = { lock: 'Lock it', keep: 'Assign it', meld: 'Meld it' };

export const cleanupLabel = (action: CleanupAction, locked: boolean | null) =>
  action === 'lock' && locked ? 'Keep it locked' : CLEANUP_LABEL[action];

export const CLEANUP_STYLE: Record<CleanupAction, string> = {
  lock: 'border-amber-400/70 bg-amber-500/20 text-amber-100',
  keep: 'border-sky-400/60 bg-sky-500/15 text-sky-100',
  meld: 'border-white/20 bg-white/5 text-mh-slate-300',
};
