// ─────────────────────────────────────────────────────────────
// visageCleanup — "Lock, keep or meld?" for the cards being compared.
//
// The hunter's routine in the game:
//   • LOCK the really good visages: the ones worth levelling and resketching.
//   • ASSIGN cards that help a current build to that adventurer, left at Lv 1.
//   • VISAGE MELD → QUICK ADD takes everything that isn't locked or assigned.
// So each card gets one action, with the reason and anything to watch out for.
// A card in an adventurer's active set still gets its real advice (usually Meld, once a
// better card replaces it); being assigned is shown beside it, since Quick Add skips it.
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
  /** The adventurer's active set it's assigned to, e.g. "Mina’s set" (null: none) */
  assigned: string | null;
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

export function cleanupAdvice(input: CleanupInput): CleanupAdvice {
  return { ...cardAdvice(input), assigned: input.inSet };
}

/** What to do with the card itself, whether or not it's assigned */
function cardAdvice({ stats, analysis, locked, inSet, bestCopy }: CleanupInput): Omit<CleanupAdvice, 'assigned'> {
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
  // Not worth keeping for itself. In a set it stays assigned (Quick Add skips it) until a
  // better card replaces it, then it's melded.
  const base = kind === null ? 'Base effects not known' : analysis.verdict?.shortLabel ?? 'Low base';
  return {
    action: 'meld',
    reason: inSet ? `${base}: meld it once a better card replaces it` : `${base}, not in a set`,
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
