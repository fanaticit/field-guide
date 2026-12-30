// ─────────────────────────────────────────────────────────────
// VisageAutoMatchPanel — "Match My Cards" panel on /gallery/set.
// Only shown when opened via the "Match My Cards" button (or auto-opened
// when a set already has saved matched cards from My Cards).
// Layout:
//   • Top: Header with Match My Cards / Re-Match, Clear, Undo, Save Set, Close
//   • Middle: Linked/Recommended Cards from My Cards (+ Challenge on missing)
//             beside Total Set Benefit (Core Effect → Total Attributes incl.
//             Ink Set Bonuses → Ink Set Bonuses)
//   • Bottom: Single-line summary of active Target Attributes (%) + compact
//             support-slot matching options.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { Link } from '../../i18n/router';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRightLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import {
  DEFAULT_VISAGE_RARITY,
  VISAGE_RARITY_CONFIG,
  getInkConfig,
  type DBVisage,
  type VisageRarity,
} from '../../data/schemas/visage';
import type { SavedVisageCardRow } from '../../hooks/useMyVisageCards';
import type { VisageSet } from '../../hooks/useVisageSets';
import { useVisageCalculatorEngine } from '../../hooks/useVisageCalculatorData';
import { getVisageChallenge, type HunterChallenge } from '../../hooks/useHunterChallenges';
import type { VisageChallengeActions } from '../../pages/investigation-notes/useVisageChallengeActions';
import { VisageChallengeButton } from '../../pages/investigation-notes/VisageChallengeButton';
import { VisageInkRollButton } from '../../pages/investigation-notes/VisageInkRollChallenge';
import type { RollRarity } from '../../lib/visageCalc';
import { shortEffect } from '../../lib/visageCompare';
import { toPowerElement, type ElementName, type WearerElement } from '../../lib/visagePower';
import { elementFromPresetId } from '../../lib/visageWeights';
import {
  VISAGE_BUILD_SLOTS,
  VISAGE_POINT_CAP,
  countAssignedMyCards,
  getFilledCount,
  resolveVisageTargetWeights,
  slotLabel,
  type VisageBuildSlot,
  type VisageLoadout,
  type VisageMatchedCardIds,
  type VisageTargetWeights,
} from '../../lib/visageBuild';
import {
  autoMatchVisageSet,
  formatAttributeValue,
  summarizeAssignedCards,
  type AutoMatchResult,
} from '../../lib/visageAutoMatch';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import VisageIcon from '../visage/VisageIcon';
import VisageStatIcon from './VisageStatIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const OPTS_STORAGE_KEY = 'visage-automatch-options-v1';
const ASSIGNED_RING_ICON = '/img/ui/RoleAmulet_Ring_Enabled.png';
const POWER_ICON = '/img/ui/Visage_Power.png';

interface MatchFilterPrefs {
  exactPoints: boolean;
  lockedOnly: boolean;
}

function loadFilterPrefs(): MatchFilterPrefs {
  try {
    const raw = localStorage.getItem(OPTS_STORAGE_KEY);
    if (!raw) return { exactPoints: false, lockedOnly: false };
    const parsed = JSON.parse(raw) as Partial<MatchFilterPrefs>;
    return { exactPoints: Boolean(parsed.exactPoints), lockedOnly: Boolean(parsed.lockedOnly) };
  } catch {
    return { exactPoints: false, lockedOnly: false };
  }
}

const rollRarityBadge = (r: RollRarity | null) =>
  r
    ? VISAGE_RARITY_CONFIG[r.toLowerCase() as VisageRarity].badgeClass
    : 'border-white/15 bg-white/5 text-mh-slate-300';

interface Props {
  open: boolean;
  onClose: () => void;
  loadout: VisageLoadout;
  sets: VisageSet[];
  visages: DBVisage[];
  myCards: SavedVisageCardRow[];
  isSignedIn: boolean;
  hasHuntingMaster: boolean;
  targetElement: string | null;
  targetWeights: VisageTargetWeights | null;
  assignedCardIds: VisageMatchedCardIds;
  onApplyMatched: (matchedCardIds: VisageMatchedCardIds) => void;
  /** Unlink a single slot's assigned My Card (without touching the blueprint) */
  onUnlinkSlot?: (slot: VisageBuildSlot) => void;
  /** Optional one-click save when editing an owned personal set */
  onSaveAssigned?: (matchedCardIds: VisageMatchedCardIds) => Promise<void>;
  onClearAssigned: () => void;
  isSaving?: boolean;
  isDirty?: boolean;
  isCommunityView?: boolean;
  challenges: HunterChallenge[];
  challengeActions: VisageChallengeActions;
  onRequireLogin: () => void;
  /** Tap an empty slot: show its ink in the cards below and scroll there */
  onFocusSlot?: (slot: VisageBuildSlot) => void;
}

export default function VisageAutoMatchPanel({
  open,
  onClose,
  loadout,
  sets,
  visages,
  myCards,
  isSignedIn,
  hasHuntingMaster,
  targetElement,
  targetWeights,
  assignedCardIds,
  onApplyMatched,
  onUnlinkSlot,
  onSaveAssigned,
  onClearAssigned,
  isSaving = false,
  isDirty = false,
  isCommunityView = false,
  challenges,
  challengeActions,
  onRequireLogin,
  onFocusSlot,
}: Props) {
  const tx = useT();
  const { calc, resketchDataset } = useVisageCalculatorEngine();

  const [filterPrefs, setFilterPrefs] = useState<MatchFilterPrefs>(() =>
    typeof window === 'undefined' ? { exactPoints: false, lockedOnly: false } : loadFilterPrefs(),
  );
  const [undoSnapshot, setUndoSnapshot] = useState<VisageMatchedCardIds | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(OPTS_STORAGE_KEY, JSON.stringify(filterPrefs));
    } catch {
      /* ignore */
    }
  }, [filterPrefs]);

  const resolvedWeights = useMemo(
    () => resolveVisageTargetWeights(targetWeights, targetElement),
    [targetWeights, targetElement],
  );
  const activeShares = resolvedWeights.weights;
  const activeBaseShares = resolvedWeights.baseWeights;
  const activePresetElement = elementFromPresetId(resolvedWeights.presetId);
  const targetPowerEl = useMemo<ElementName | null>(
    () => toPowerElement(targetElement),
    [targetElement],
  );

  const activeBaseEntries = useMemo(
    () =>
      Object.entries(activeBaseShares)
        .filter(([, pct]) => pct > 0)
        .sort((a, b) => b[1] - a[1]),
    [activeBaseShares],
  );

  const activeResketchEntries = useMemo(
    () =>
      Object.entries(activeShares)
        .filter(([, pct]) => pct > 0)
        .sort((a, b) => b[1] - a[1]),
    [activeShares],
  );

  const wearerElement: WearerElement = activePresetElement ?? targetPowerEl ?? null;
  const filledCount = getFilledCount(loadout);

  const liveCardIds = useMemo(() => new Set(myCards.map((c) => c.id)), [myCards]);
  const assignedCount = useMemo(
    () => countAssignedMyCards(assignedCardIds, isSignedIn ? liveCardIds : null),
    [assignedCardIds, isSignedIn, liveCardIds],
  );

  // Compute the optimal match from My Cards whenever the panel is open
  const bestMatch: AutoMatchResult | null = useMemo(() => {
    if (!open || filledCount === 0 || !isSignedIn || myCards.length === 0) return null;
    return autoMatchVisageSet({
      blueprint: loadout,
      myCards,
      visages,
      sets,
      calc,
      resketch: resketchDataset,
      shares: activeShares,
      baseShares: activeBaseShares,
      wearerElement,
      options: {
        exactPoints: filterPrefs.exactPoints,
        lockedOnly: filterPrefs.lockedOnly,
        hasHuntingMaster,
      },
    });
  }, [
    open,
    filledCount,
    isSignedIn,
    myCards,
    loadout,
    visages,
    sets,
    calc,
    resketchDataset,
    activeShares,
    activeBaseShares,
    wearerElement,
    filterPrefs.exactPoints,
    filterPrefs.lockedOnly,
    hasHuntingMaster,
  ]);

  // Summarize the currently assigned cards when the set already has saved My Cards linked
  const assignedSummary: AutoMatchResult | null = useMemo(() => {
    if (!open || filledCount === 0 || !isSignedIn || assignedCount === 0) return null;
    return summarizeAssignedCards({
      loadout,
      assignedCardIds,
      myCards,
      visages,
      sets,
      calc,
      resketch: resketchDataset,
      shares: activeShares,
      baseShares: activeBaseShares,
      wearerElement,
      hasHuntingMaster,
    });
  }, [
    open,
    filledCount,
    isSignedIn,
    assignedCount,
    loadout,
    assignedCardIds,
    myCards,
    visages,
    sets,
    calc,
    resketchDataset,
    activeShares,
    activeBaseShares,
    wearerElement,
    hasHuntingMaster,
  ]);

  const displayedResult = assignedSummary ?? bestMatch;

  const hasBetterMatchAvailable = useMemo(() => {
    if (!assignedSummary || !bestMatch) return false;
    if (bestMatch.matchedCount > assignedSummary.matchedCount) return true;
    if (
      bestMatch.matchedCount === assignedSummary.matchedCount &&
      bestMatch.totalMatchScore > assignedSummary.totalMatchScore + 0.25
    ) {
      return true;
    }
    return false;
  }, [assignedSummary, bestMatch]);

  // Only show the panel when opened!
  if (!open) return null;

  const extractMatchedIds = (res: AutoMatchResult): VisageMatchedCardIds => {
    const ids: VisageMatchedCardIds = {};
    for (const item of res.slots) {
      if (item.matched) ids[item.slot] = item.matched.row.id;
    }
    return ids;
  };

  const snapshotCurrent = (): VisageMatchedCardIds => ({ ...assignedCardIds });

  /** Match My Cards (initial match) OR Re-Match (clears current selection & searches My Cards for a better match). */
  const handleMatchOrRematch = () => {
    if (!bestMatch) return;
    const isRematch = assignedCount > 0;
    const nextIds = extractMatchedIds(bestMatch);
    const sameSelection = VISAGE_BUILD_SLOTS.every(
      (s) => (nextIds[s] ?? null) === (assignedCardIds[s] ?? null),
    );

    setUndoSnapshot(snapshotCurrent());
    if (isRematch) {
      onApplyMatched(nextIds);
      setStatusMessage(
        sameSelection
          ? 'Re-checked My Cards — your assigned cards are already the strongest match!'
          : `Re-matched! Updated to your best ${bestMatch.matchedCount}/${bestMatch.requiredCount} cards from My Cards.`,
      );
    } else {
      onApplyMatched(nextIds);
      setStatusMessage(
        bestMatch.missingSlots.length === 0
          ? `Matched & assigned ${bestMatch.matchedCount}/${bestMatch.requiredCount} cards from My Cards! Click Save to keep them.`
          : `Matched ${bestMatch.matchedCount}/${bestMatch.requiredCount} cards from My Cards (${bestMatch.missingSlots.length} missing).`,
      );
    }
  };

  const handleClearSelection = () => {
    if (assignedCount === 0) return;
    setUndoSnapshot(snapshotCurrent());
    onClearAssigned();
    setStatusMessage('Cleared assigned My Cards from this set.');
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    onApplyMatched(undoSnapshot);
    setUndoSnapshot(null);
    setStatusMessage(null);
  };

  const handleSaveCurrent = async () => {
    if (!onSaveAssigned || !displayedResult) return;
    await onSaveAssigned(assignedCardIds);
    setStatusMessage('Saved matched My Cards to your Visage Set!');
  };

  const canRunMatch = Boolean(isSignedIn && myCards.length > 0 && filledCount > 0 && bestMatch);

  return (
    <section className="mho-panel p-2.5 sm:p-3 shadow-md space-y-3 border border-mh-gold-400/40 animate-in fade-in duration-150">
      {/* ── Panel Header: Title + Match My Cards / Re-Match + Clear + Undo + Save + Close ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          {assignedCount > 0 ? (
            <img
              src={ASSIGNED_RING_ICON}
              alt={tx('My Cards Linked')}
              title={tx('{assignedCount} cards linked from My Cards', { assignedCount })}
              className="w-6 h-6 object-contain shrink-0 drop-shadow"
            />
          ) : (
            <Sparkles size={16} className="text-mh-gold-400 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
                {tx('Match My Cards')}
              </h2>
              {assignedCount > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  {assignedCount}/{filledCount || 5}{' '}{tx('linked')}
                </span>
              ) : (
                <span className="rounded-md border border-white/10 bg-black/35 px-1.5 py-0.5 text-[10px] font-semibold text-mh-slate-300">
                  {isSignedIn ? tx('{count} in My Cards', { count: myCards.length }) : tx('Sign in required')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 flex-wrap shrink-0 ml-auto">
          <button
            type="button"
            disabled={!canRunMatch}
            onClick={handleMatchOrRematch}
            title={
              assignedCount > 0
                ? tx('Clear current selection and search My Cards for a better match')
                : tx('Auto-match the best cards from My Cards for this set')
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-mh-gold-500 hover:bg-mh-gold-400 px-2.5 py-1 text-xs font-bold text-black shadow transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {assignedCount > 0 ? <RefreshCw size={12} /> : <Sparkles size={13} />}
            <span>{assignedCount > 0 ? 'Re-Match' : tx('Auto Match')}</span>
          </button>

          <button
            type="button"
            disabled={assignedCount === 0 || isCommunityView}
            onClick={handleClearSelection}
            title={tx('Unset assigned My Cards from this set')}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-mh-slate-200 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-200 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>{tx('Clear')}</span>
          </button>

          {undoSnapshot && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-xs font-bold text-mh-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
              title={tx('Undo last Match / Clear action')}
            >
              <Undo2 size={12} />
              <span className="hidden sm:inline">{tx('Undo')}</span>
            </button>
          )}

          {!isCommunityView && onSaveAssigned && assignedCount > 0 && isDirty && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveCurrent()}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 px-2.5 py-1 text-xs font-bold text-emerald-200 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
              title={tx('Save assigned My Cards onto this set')}
            >
              {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              <span>{tx('Save Set')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label={tx('Hide Match My Cards')}
            title={tx('Exit Match My Cards and return to full builder')}
            className="rounded-lg p-1 text-mh-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ── 1. Matched Results & Total Set Benefit (immediately on top!) ── */}
      {!isSignedIn ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-amber-100">
            {tx('Sign in to load your saved Superior cards from')}{' '}<strong>{tx('My Cards')}</strong>{' '}{tx('and match this set.')}
          </p>
          <button
            type="button"
            onClick={onRequireLogin}
            className="btn-mho-gold !px-3 !py-1 !text-xs cursor-pointer"
          >
            {tx('Sign In')}
          </button>
        </div>
      ) : myCards.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-black/30 p-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-mh-slate-300">
            {tx('You don\'t have any saved cards in')}{' '}<strong>{tx('My Cards')}</strong>{' '}{tx('yet. Scan or save your Superior cards first so Match My Cards can pick the best ones.')}
          </p>
          <Link to="/gallery/my-cards" className="btn-mho-gold !px-3 !py-1 !text-xs inline-flex items-center gap-1">
            <span>{tx('Open My Cards')}</span>
            <ExternalLink size={11} />
          </Link>
        </div>
      ) : filledCount === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-black/25 p-3 text-xs text-mh-slate-300">
          {tx('Add a')}{' '}<strong>{tx('Core')}</strong>{' '}{tx('card (and support Ink placeholders) to your set first, or open an existing Visage Set, then click')}{' '}<strong>{tx('Auto Match')}</strong>{' '}{tx('to pick your best copies.')}
        </div>
      ) : displayedResult ? (
        <div className="space-y-2.5">
          {statusMessage && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200">
              <span>{tx(statusMessage)}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-emerald-300 hover:text-white cursor-pointer"
                aria-label={tx('Dismiss notice')}
              >
                <X size={13} />
              </button>
            </div>
          )}

          {hasBetterMatchAvailable && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs text-amber-100">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={13} className="text-amber-300 shrink-0" />
                <span>
                  {tx('A stronger match is available in')}{' '}<strong>{tx('My Cards')}</strong>{' '}{tx('for your current Target Attributes!')}
                </span>
              </span>
              <button
                type="button"
                onClick={handleMatchOrRematch}
                className="inline-flex items-center gap-1 rounded-md bg-amber-400 hover:bg-amber-300 px-2 py-0.5 text-[11px] font-bold text-black cursor-pointer"
              >
                <RefreshCw size={11} />
                <span>{tx('Re-Match Now')}</span>
              </button>
            </div>
          )}

          {/* Top Summary Strip */}
          <div
            className={cn(
              'rounded-xl border p-2.5 flex flex-wrap items-center justify-between gap-2',
              displayedResult.missingSlots.length === 0
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-amber-500/40 bg-amber-500/10',
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              {displayedResult.missingSlots.length === 0 ? (
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle size={16} className="text-amber-400 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">
                  {assignedCount > 0
                    ? displayedResult.missingSlots.length === 0
                      ? tx('Linked {matchedCount}/{requiredCount} cards from My Cards', { matchedCount: displayedResult.matchedCount, requiredCount: displayedResult.requiredCount })
                      : tx('Linked {matchedCount}/{requiredCount} cards · {count} missing', { matchedCount: displayedResult.matchedCount, requiredCount: displayedResult.requiredCount, count: displayedResult.missingSlots.length })
                    : displayedResult.missingSlots.length === 0
                      ? tx('Best match ready: {matchedCount}/{requiredCount} cards in My Cards', { matchedCount: displayedResult.matchedCount, requiredCount: displayedResult.requiredCount })
                      : tx('Preview: {matchedCount}/{requiredCount} cards found · {count} missing', { matchedCount: displayedResult.matchedCount, requiredCount: displayedResult.requiredCount, count: displayedResult.missingSlots.length })}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-mh-slate-300">
                  <span>
                    {tx('Points:')}{' '}<strong className="text-amber-300">{displayedResult.totalPoints}/{VISAGE_POINT_CAP}</strong>
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <img src={POWER_ICON} alt="" draggable={false} className="w-3.5 h-3.5 object-contain shrink-0" />
                    <span>{tx('Power:')}</span>
                    <strong className="text-sky-300">{tx(Math.round(displayedResult.totalPower).toLocaleString())}</strong>
                  </span>
                </div>
              </div>
            </div>

            {assignedCount === 0 && (
              <span className="text-[11px] text-amber-200/90 font-semibold">
                {tx('Click')}{' '}<strong>{tx('Auto Match')}</strong>{' '}{tx('above to link these cards')}
              </span>
            )}
          </div>

          {/* Two-Column Results: Left = Cards to Equip / Missing (+ Challenge); Right = Total Set Benefit */}
          <div className="grid gap-3 lg:grid-cols-2 items-start">
            {/* ── Left: Cards to Equip from My Cards (Slot by Slot) ── */}
            <div className="rounded-xl border border-white/10 bg-black/30 p-2.5 sm:p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-mh-gold-300">
                  {assignedCount > 0 ? tx('Linked Cards from My Cards') : tx('Recommended Cards from My Cards')}
                </h3>
                <Link
                  to="/gallery/my-cards"
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-400 hover:text-sky-300"
                >
                  <span>{tx('My Cards')}</span>
                  <ExternalLink size={10} />
                </Link>
              </div>

              <div className="space-y-1.5">
                {displayedResult.slots
                  .filter((s) => s.blueprintInk !== null || s.matched !== null)
                  .map((item) => {
                    const ink = item.matched?.ink ?? item.blueprintInk ?? 'flames';
                    const inkCfg = getInkConfig(ink);
                    const isCore = item.slot === 'core';

                    if (item.missing || !item.matched) {
                      // The Core needs its card; slots 2–5 any card of the ink and points
                      const placeholderCard = item.blueprintVisage;
                      const existingChallenge = placeholderCard ? getVisageChallenge(challenges, placeholderCard.id, ink) : undefined;
                      return (
                        <div
                          key={item.slot}
                          data-missing-slot={String(item.slot)}
                          onClick={(e) => {
                            // Tapping the slot (not one of its buttons) finds a card for it below
                            if (!onFocusSlot || (e.target as HTMLElement).closest('button, a')) return;
                            onFocusSlot(item.slot);
                          }}
                          title={onFocusSlot ? tx('Find a card for {value} in My Cards below', { value: slotLabel(item.slot) }) : undefined}
                          className={cn(
                            'rounded-xl border border-dashed border-amber-500/50 bg-amber-500/5 p-2 flex items-start gap-2.5',
                            onFocusSlot && 'cursor-pointer hover:border-amber-400 hover:bg-amber-500/10 transition-colors',
                          )}
                        >
                          <div className="relative w-10 h-10 rounded-lg border border-amber-500/40 bg-black/50 flex items-center justify-center shrink-0">
                            {isCore && placeholderCard ? (
                              <VisageIcon
                                visage={placeholderCard}
                                rarity={DEFAULT_VISAGE_RARITY}
                                className="opacity-55 grayscale"
                              />
                            ) : (
                              <InkIconComponent iconName={inkCfg.iconName} size={20} />
                            )}
                            <span
                              title={tx('Requires {blueprintPoints} point{value}', { blueprintPoints: item.blueprintPoints, value: item.blueprintPoints === 1 ? '' : 's' })}
                              className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-md bg-amber-400 text-slate-950 border border-black/80 font-display text-[11px] font-black leading-none flex items-center justify-center shadow"
                            >
                              {item.blueprintPoints}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={cn(
                                  'text-[10px] font-black uppercase px-1.5 py-0.2 rounded',
                                  isCore ? 'bg-amber-400 text-black' : 'bg-white/10 text-mh-slate-300',
                                )}
                              >
                                {tx(slotLabel(item.slot))}
                              </span>
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold border',
                                  inkCfg.bg,
                                  inkCfg.border,
                                  inkCfg.text,
                                )}
                              >
                                <InkIconComponent iconName={inkCfg.iconName} size={11} />
                                {tx(inkCfg.shortName)}
                              </span>
                              <span className="inline-flex items-center rounded-md border border-amber-400/70 bg-amber-500/20 px-2 py-0.5 font-display text-xs font-black text-amber-200 tabular-nums shadow-sm">
                                {item.blueprintPoints} {item.blueprintPoints === 1 ? 'pt' : 'pts'}
                              </span>
                              <span className="text-[11px] font-bold text-amber-200/90">{tx('Missing')}</span>
                            </div>
                            <p className="text-[11px] text-amber-100/85 leading-snug">{tx(item.note)}</p>

                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {onFocusSlot && (
                                <button
                                  type="button"
                                  onClick={() => onFocusSlot(item.slot)}
                                  data-find-below=""
                                  className="inline-flex items-center gap-1 rounded-md border border-mh-gold-400/60 bg-mh-gold-500/15 px-2 py-0.5 text-[11px] font-bold text-mh-gold-200 hover:bg-mh-gold-500/25"
                                >
                                  <ArrowDown size={11} />{' '}{tx('Find in My Cards')}
                                </button>
                              )}
                              {placeholderCard && (
                                <VisageChallengeButton
                                  card={placeholderCard}
                                  ink={ink}
                                  challenge={existingChallenge}
                                  actions={challengeActions}
                                  label={tx('Challenge')}
                                />
                              )}
                              {!isCore && (
                                <VisageInkRollButton
                                  ink={ink}
                                  points={item.blueprintPoints}
                                  variant="standard"
                                  onRequireLogin={onRequireLogin}
                                  label={tx('Roll {blueprintPoints}pt {shortName}', { blueprintPoints: item.blueprintPoints, shortName: inkCfg.shortName })}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const m = item.matched;
                    return (
                      <div
                        key={item.slot}
                        className={cn(
                          'rounded-xl border p-2 flex items-start gap-2.5',
                          isCore ? 'border-mh-gold-400/50 bg-amber-500/10' : 'border-white/10 bg-white/[0.03]',
                        )}
                      >
                        <div className="relative w-10 h-10 shrink-0">
                          <VisageIcon
                            visage={m.visage}
                            rarity="superior"
                            className="rounded-lg border border-amber-400/40"
                          />
                          <span
                            title={tx('{points} point{value}', { points: m.visage.points, value: m.visage.points === 1 ? '' : 's' })}
                            className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-md bg-amber-400 text-slate-950 border border-black/80 font-display text-[11px] font-black leading-none flex items-center justify-center shadow"
                          >
                            {m.visage.points}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                              <span
                                className={cn(
                                  'text-[9px] font-black uppercase px-1.5 py-0.2 rounded',
                                  isCore ? 'bg-amber-400 text-black' : 'bg-white/10 text-mh-slate-300',
                                )}
                              >
                                {tx(slotLabel(item.slot))}
                              </span>
                              <span className="text-xs font-bold text-white truncate">{tx(m.visage.name)}</span>
                              <span className="rounded bg-black/50 border border-white/10 px-1.5 py-0.2 font-mono text-[10px] font-bold text-amber-200">
                                {tx('Lv.')}{m.row.level}
                              </span>
                              {m.row.is_locked && (
                                <span title={tx('Locked in My Cards')}>
                                  <Lock size={11} className="text-amber-400 shrink-0" />
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="inline-flex items-center rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.2 font-display text-[11px] font-black text-amber-200 tabular-nums shrink-0">
                                {m.visage.points}{tx('pt')}
                              </span>
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-bold border shrink-0',
                                  inkCfg.bg,
                                  inkCfg.border,
                                  inkCfg.text,
                                )}
                              >
                                <InkIconComponent iconName={inkCfg.iconName} size={10} />
                                {tx(inkCfg.shortName)}
                              </span>
                              {!isCommunityView && assignedCardIds[item.slot] && onUnlinkSlot && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUndoSnapshot(snapshotCurrent());
                                    onUnlinkSlot(item.slot);
                                  }}
                                  title={tx('Unlink {name} from {value}', { name: m.visage.name, value: slotLabel(item.slot) })}
                                  aria-label={tx('Unlink {value}', { value: slotLabel(item.slot) })}
                                  className="p-0.5 rounded text-mh-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
                                >
                                  <X size={12} />
                                </button>
                              )}
                            </div>
                          </div>

                          {(item.inkMismatch || item.pointsMismatch) && item.blueprintInk ? (
                            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300 flex-wrap">
                              <AlertTriangle size={10} className="shrink-0" />
                              <span>
                                {tx('Placeholder for')}{' '}{item.blueprintVisage ? `${item.blueprintVisage.name} ` : 'a '}({item.blueprintPoints}{tx('pt')}{' '}
                                {tx(getInkConfig(item.blueprintInk).shortName)}{item.blueprintVisage ? '' : tx(' card')})
                              </span>
                            </div>
                          ) : item.swapped && item.blueprintVisage ? (
                            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300">
                              <ArrowRightLeft size={10} />
                              <span>
                                {assignedSummary
                                  ? tx('In place of {name} ({blueprintPoints}pt)', { name: item.blueprintVisage.name, blueprintPoints: item.blueprintPoints })
                                  : tx('Replaces {name} ({blueprintPoints}pt) for better stats', { name: item.blueprintVisage.name, blueprintPoints: item.blueprintPoints })}
                              </span>
                            </div>
                          ) : !item.blueprintInk ? (
                            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                              <AlertTriangle size={10} className="shrink-0" />
                              <span>{tx('Manual placeholder from My Cards')}</span>
                            </div>
                          ) : null}

                          {/* A stand-in for the planned card: offer a challenge to get the real one
                              (shows "Searching" when there already is one) */}
                          {(() => {
                            if (isCommunityView || !item.blueprintInk) return null;
                            const bp = item.blueprintVisage;
                            const bpInk = item.blueprintInk;
                            const standIn = isCore ? item.swapped : Boolean(item.inkMismatch || item.pointsMismatch);
                            if (!standIn) return null;
                            if (isCore && bp) {
                              const ownsPlanned = myCards.some((r) => r.visage_id === bp.id && (r.ink_type === bpInk || getInkConfig(r.ink_type).id === getInkConfig(bpInk).id));
                              if (ownsPlanned) return null;
                            }
                            const bpInkCfg = getInkConfig(bpInk);
                            return (
                              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/5 px-1.5 py-1" data-replacement-challenge="">
                                <span className="text-[10px] text-amber-100/90">
                                  {tx('Want the planned')}{' '}{isCore && bp ? tx(bp.name.replace(/^Visage:\s*/, '')) : tx('{blueprintPoints}pt {shortName} card', { blueprintPoints: item.blueprintPoints, shortName: bpInkCfg.shortName })}?
                                </span>
                                {/* The Core: a challenge for that card. Slots 2–5: any card of the ink and points */}
                                {isCore && bp ? (
                                  <VisageChallengeButton
                                    card={bp}
                                    ink={bpInk}
                                    challenge={getVisageChallenge(challenges, bp.id, bpInk)}
                                    actions={challengeActions}
                                    label={tx('Challenge')}
                                  />
                                ) : (
                                  <VisageInkRollButton
                                    ink={bpInk}
                                    points={item.blueprintPoints}
                                    variant="standard"
                                    onRequireLogin={onRequireLogin}
                                    label={tx('Roll {blueprintPoints}pt {shortName}', { blueprintPoints: item.blueprintPoints, shortName: bpInkCfg.shortName })}
                                  />
                                )}
                              </div>
                            );
                          })()}

                          {m.row.notes && (
                            <p className="text-[10px] italic text-mh-slate-400 truncate" title={tx(m.row.notes)}>
                              {tx('Note:')}{' '}{tx(m.row.notes)}
                            </p>
                          )}

                          {m.base.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {m.base.map((b, idx) => (
                                <span
                                  key={idx}
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded border px-1.5 py-0.2 text-[10px] font-semibold',
                                    rollRarityBadge(b.rarity),
                                    b.aimed && 'ring-1 ring-sky-400/75',
                                  )}
                                >
                                  <VisageStatIcon effect={b.effect} size={16} box={12} />
                                  <span>
                                    {tx(shortEffect(b.effect))}{' '}
                                    {b.atLevel ? (b.atLevel.startsWith('+') ? tx(b.atLevel) : `+${b.atLevel}`) : b.tier ? `T${b.tier}` : ''}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}

                          {m.activeSlots.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {m.activeSlots.map((sl, idx) => (
                                <span
                                  key={idx}
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded border px-1.5 py-0.2 text-[10px] font-semibold',
                                    rollRarityBadge(sl.rarity),
                                    sl.aimed && 'ring-1 ring-amber-400/70',
                                  )}
                                >
                                  <VisageStatIcon effect={sl.effect} size={16} box={12} />
                                  <span>
                                    {tx(shortEffect(sl.effect))} {tx(formatAttributeValue(sl.value, sl.isPercent))}
                                  </span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[10px] text-mh-slate-500">
                              {tx('No unlocked resketch slots at Lv.')}{m.row.level}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* ── Right: Total Set Benefit (with Visage_Power.png + /armory/armour/-style Stat Tiles) ── */}
            <div className="rounded-xl border border-white/10 bg-black/30 p-2.5 sm:p-3 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                <h3 className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-mh-gold-300">
                  <img
                    src={POWER_ICON}
                    alt=""
                    draggable={false}
                    className="w-4 h-4 object-contain shrink-0 drop-shadow"
                  />
                  <span>{tx('Total Set Benefit')}</span>
                </h3>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-sky-300">
                  <img
                    src={POWER_ICON}
                    alt=""
                    draggable={false}
                    className="w-4 h-4 object-contain shrink-0 drop-shadow"
                  />
                  <span>{tx('Power')}{' '}{tx(Math.round(displayedResult.totalPower).toLocaleString())}</span>
                </span>
              </div>

              {displayedResult.coreCardName && (
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-2 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                      {tx('⭐ Core Effect ·')}{' '}{tx(displayedResult.coreCardName)}
                    </span>
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.2 text-[9px] font-bold',
                        displayedResult.coreOwned
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300',
                      )}
                    >
                      {displayedResult.coreOwned ? tx('In My Cards') : 'Needed'}
                    </span>
                  </div>
                  <p className="text-[11px] text-mh-slate-100 leading-snug">
                    {tx(displayedResult.coreEffect || tx('No core effect listed.'))}
                  </p>
                </div>
              )}

              {/* ── Total Card Attributes (includes active Ink Set Bonuses) ── */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                    {tx('Total Attributes (Cards + Set Bonuses)')}
                  </span>
                  <div className="flex items-center gap-2 text-[10px]">
                    {displayedResult.totalAttributes.some((a) => a.setBonusConditional > 0) && (
                      <span className="text-sky-300/85" title={tx('Includes conditional or stacked Ink Set Bonuses when triggered')}>
                        {tx('~ conditional')}
                      </span>
                    )}
                    {displayedResult.missingSlots.length > 0 && (
                      <span className="text-amber-300/90">
                        {displayedResult.matchedCount}{' '}{tx('matched card')}{displayedResult.matchedCount === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                </div>

                {displayedResult.totalAttributes.length === 0 ? (
                  <p className="text-xs text-mh-slate-500 italic">
                    {tx('No card attributes or active Ink set bonuses recorded yet.')}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {displayedResult.totalAttributes.map((attr) => {
                      const breakdownParts: string[] = [];
                      if (attr.baseTotal > 0) {
                        breakdownParts.push(`Base ${formatAttributeValue(attr.baseTotal, attr.isPercent)}`);
                      }
                      if (attr.rollTotal > 0) {
                        breakdownParts.push(`Rolls ${formatAttributeValue(attr.rollTotal, attr.isPercent)}`);
                      }
                      if (attr.setBonusTotal > 0 && attr.setBonusConditional > 0) {
                        breakdownParts.push(
                          `Set ${formatAttributeValue(attr.setBonusTotal, attr.isPercent)} (~${formatAttributeValue(attr.setBonusConditional, attr.isPercent)})`,
                        );
                      } else if (attr.setBonusTotal > 0) {
                        breakdownParts.push(`Set ${formatAttributeValue(attr.setBonusTotal, attr.isPercent)}`);
                      } else if (attr.setBonusConditional > 0) {
                        breakdownParts.push(`Set ~${formatAttributeValue(attr.setBonusConditional, attr.isPercent)}`);
                      }

                      return (
                        <div
                          key={`${attr.effect}-${attr.isPercent ? 'pct' : 'flat'}`}
                          className={cn(
                            'rounded-lg border px-2 py-1.5 flex items-center gap-2',
                            attr.aimed
                              ? 'border-amber-400/45 bg-amber-500/10'
                              : 'border-white/10 bg-white/[0.03]',
                          )}
                        >
                          <VisageStatIcon effect={attr.effect} size={28} box={18} />
                          <div className="min-w-0 flex-1">
                            <div
                              className={cn(
                                'text-[11px] font-bold truncate',
                                attr.aimed ? 'text-amber-100' : 'text-mh-slate-200',
                              )}
                              title={tx(attr.effect)}
                            >
                              {tx(shortEffect(attr.effect))}
                            </div>
                            {breakdownParts.length > 0 && (
                              <div className="text-[9px] text-mh-slate-400 tabular-nums truncate" title={tx(breakdownParts.join(' · '))}>
                                {tx(breakdownParts.join(' · '))}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0 leading-tight">
                            {attr.total > 0 ? (
                              <>
                                <div
                                  className={cn(
                                    'font-mono text-xs font-black tabular-nums',
                                    attr.aimed ? 'text-amber-300' : 'text-white',
                                  )}
                                >
                                  {tx(formatAttributeValue(attr.total, attr.isPercent))}
                                </div>
                                {attr.setBonusConditional > 0 && (
                                  <div
                                    className="font-mono text-[10px] font-bold text-sky-300 tabular-nums"
                                    title={tx('Up to this total when conditional Ink Set Bonus is active')}
                                  >
                                    ~{tx(formatAttributeValue(attr.totalUpTo, attr.isPercent))}
                                  </div>
                                )}
                              </>
                            ) : (
                              <div
                                className="font-mono text-xs font-black text-sky-300 tabular-nums"
                                title={tx('Conditional Ink Set Bonus')}
                              >
                                ~{tx(formatAttributeValue(attr.setBonusConditional, attr.isPercent))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ── Ink Set Bonuses (placed underneath Total Attributes) ── */}
              {displayedResult.activeBonuses.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 block">
                    {tx('Ink Set Bonuses')}
                  </span>
                  <div className="space-y-1.5">
                    {displayedResult.activeBonuses.map((bonus) => {
                      const cfg = getInkConfig(bonus.ink);
                      const activeTiers = bonus.achieved;
                      return (
                        <div
                          key={bonus.ink}
                          className="rounded-lg border border-white/10 bg-black/40 p-2 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className={cn('inline-flex items-center gap-1.5 text-xs font-bold', cfg.text)}>
                              <InkIconComponent iconName={cfg.iconName} size={13} />
                              <span>{tx(bonus.name)}</span>
                            </span>
                            <span className="font-mono text-[10px] font-bold text-mh-slate-300">
                              {bonus.count}{' '}{tx('pc')}{bonus.count === 1 ? '' : 's'}
                            </span>
                          </div>
                          {activeTiers.length > 0 ? (
                            <div className="space-y-0.5">
                              {activeTiers.map((t) => (
                                <p key={t.pieces} className="text-[11px] text-mh-slate-100 leading-snug">
                                  <span className="font-display font-bold text-mh-gold-300 mr-1">
                                    [{t.pieces}{tx('pc]')}
                                  </span>
                                  {tx(t.description)}
                                </p>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[10px] text-mh-slate-500">
                              {tx('No tier threshold active yet (')}{bonus.count}{' '}{tx('card')}{bonus.count === 1 ? '' : 's'}).
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* ── 2. BOTTOM: Compact Single-Line Target Attributes Summary + Matching Constraints ── */}
      <div className="rounded-xl border border-white/10 bg-black/30 px-2.5 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px]">
        {/* One-line target attributes & percentages (edit via Target Attributes button above) */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          {activeBaseEntries.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">{tx('Base:')}</span>
              {activeBaseEntries.map(([stat, pct]) => (
                <span key={`base-${stat}`} className="inline-flex items-center gap-1 text-mh-slate-100 whitespace-nowrap">
                  <VisageStatIcon effect={stat} size={15} box={12} />
                  <span>{tx(shortEffect(stat))}</span>
                  <strong className="font-mono text-sky-300 tabular-nums">{pct}%</strong>
                </span>
              ))}
            </span>
          )}

          {activeBaseEntries.length > 0 && activeResketchEntries.length > 0 && (
            <span className="text-white/20 select-none">|</span>
          )}

          {activeResketchEntries.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">{tx('Rolls:')}</span>
              {activeResketchEntries.map(([stat, pct]) => (
                <span key={`roll-${stat}`} className="inline-flex items-center gap-1 text-mh-slate-100 whitespace-nowrap">
                  <VisageStatIcon effect={stat} size={15} box={12} />
                  <span>{tx(shortEffect(stat))}</span>
                  <strong className="font-mono text-amber-300 tabular-nums">{pct}%</strong>
                </span>
              ))}
            </span>
          )}
        </div>

        {/* Compact Support Slot & Locked Filter */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 ml-auto">
          <div className="inline-flex rounded-md border border-white/10 bg-black/40 p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setFilterPrefs((p) => ({ ...p, exactPoints: false }))}
              className={cn(
                'px-2 py-0.5 rounded cursor-pointer transition-colors',
                !filterPrefs.exactPoints ? 'bg-amber-400 text-black' : 'text-mh-slate-400 hover:text-white',
              )}
              title={tx('Match each support slot\'s Ink using any point split that stays within the 12-point cap')}
            >
              {tx('Same Ink · ≤')}{VISAGE_POINT_CAP}{' '}{tx('pts')}
            </button>
            <button
              type="button"
              onClick={() => setFilterPrefs((p) => ({ ...p, exactPoints: true }))}
              className={cn(
                'px-2 py-0.5 rounded cursor-pointer transition-colors',
                filterPrefs.exactPoints ? 'bg-amber-400 text-black' : 'text-mh-slate-400 hover:text-white',
              )}
              title={tx('Match each support slot\'s exact Ink AND exact point cost')}
            >
              {tx('Exact slot points')}
            </button>
          </div>

          <label className="inline-flex items-center gap-1 text-[10px] text-mh-slate-300 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={filterPrefs.lockedOnly}
              onChange={(e) => setFilterPrefs((p) => ({ ...p, lockedOnly: e.target.checked }))}
              className="accent-amber-400 rounded cursor-pointer"
            />
            <Lock size={10} className="text-amber-300" />
            <span>{tx('Locked only')}</span>
          </label>
        </div>
      </div>
    </section>
  );
}
