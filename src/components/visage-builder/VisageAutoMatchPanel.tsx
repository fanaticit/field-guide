// ─────────────────────────────────────────────────────────────
// VisageAutoMatchPanel — "Match My Cards" panel on /gallery/set.
// Only shown when opened via the "Match My Cards" button (or auto-opened
// when a set already has saved matched cards from My Cards).
// Supports Match My Cards -> Re-Match (clears & re-searches for a better
// match), Clear (unsets assigned cards), Target Attributes weights (incl.
// Base Card Attributes), + Challenge on missing slots, /armory/armour/-style
// stat icons, and Visage_Power.png next to Total Set Benefit & Power.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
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
import { COMPARE_QUALITY, shortEffect } from '../../lib/visageCompare';
import { POWER_ELEMENTS, toPowerElement, type ElementName, type WearerElement } from '../../lib/visagePower';
import {
  WEIGHT_PRESETS,
  elementFromPresetId,
  elementPresetId,
  elementWeights,
} from '../../lib/visageWeights';
import {
  VISAGE_BUILD_SLOTS,
  VISAGE_POINT_CAP,
  countAssignedMyCards,
  getFilledCount,
  resolveVisageTargetWeights,
  slotLabel,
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
import { ELEMENT_ICON_SRC } from '../ElementIcon';
import VisageStatIcon from './VisageStatIcon';
import { cn } from '../../lib/utils';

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

const totalShare = (w: Record<string, number>) =>
  Object.values(w).reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0);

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
  onChangeTargetWeights: (next: VisageTargetWeights | null) => void;
  onApplyMatched: (nextLoadout: VisageLoadout, matchedCardIds: VisageMatchedCardIds) => void;
  /** Optional one-click save when editing an owned personal set */
  onSaveAssigned?: (nextLoadout: VisageLoadout, matchedCardIds: VisageMatchedCardIds) => Promise<void>;
  onClearAssigned: () => void;
  isSaving?: boolean;
  isDirty?: boolean;
  isCommunityView?: boolean;
  challenges: HunterChallenge[];
  challengeActions: VisageChallengeActions;
  onRequireLogin: () => void;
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
  onChangeTargetWeights,
  onApplyMatched,
  onSaveAssigned,
  onClearAssigned,
  isSaving = false,
  isDirty = false,
  isCommunityView = false,
  challenges,
  challengeActions,
  onRequireLogin,
}: Props) {
  const { calc, baseEffects, resketchDataset, isLoading: loadingCalc } = useVisageCalculatorEngine();

  const [showSliders, setShowSliders] = useState(false);
  const [filterPrefs, setFilterPrefs] = useState<MatchFilterPrefs>(() =>
    typeof window === 'undefined' ? { exactPoints: false, lockedOnly: false } : loadFilterPrefs(),
  );
  const [undoSnapshot, setUndoSnapshot] = useState<{
    loadout: VisageLoadout;
    matchedCardIds: VisageMatchedCardIds;
  } | null>(null);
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
  const activePresetElement = elementFromPresetId(resolvedWeights.presetId);
  const targetPowerEl = useMemo<ElementName | null>(
    () => toPowerElement(targetElement),
    [targetElement],
  );

  const { resketchEffects, baseOnlyEffects } = useMemo(() => {
    const pool = resketchDataset[COMPARE_QUALITY]?.pool ?? [];
    const resketch = Array.from(new Set(pool.map((p) => p.effect)));
    const resketchSet = new Set(resketch);

    const baseSet = new Set<string>();
    for (const bp of baseEffects) {
      for (const e of bp.effects) {
        if (e.effect && !resketchSet.has(e.effect)) baseSet.add(e.effect);
      }
    }
    for (const k of Object.keys(activeShares)) {
      if (!resketchSet.has(k)) baseSet.add(k);
    }

    return {
      resketchEffects: resketch,
      baseOnlyEffects: Array.from(baseSet).sort((a, b) => a.localeCompare(b)),
    };
  }, [resketchDataset, baseEffects, activeShares]);

  const activeAimLabel = useMemo(() => {
    if (resolvedWeights.presetId === 'custom') return 'Custom Weights';
    if (activePresetElement) return `${activePresetElement} Attack`;
    return WEIGHT_PRESETS.find((p) => p.id === resolvedWeights.presetId)?.label ?? 'Physical Attack';
  }, [resolvedWeights.presetId, activePresetElement]);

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
    wearerElement,
    hasHuntingMaster,
  ]);

  // Display saved assigned cards when assigned; otherwise show the live best-match preview
  const displayedResult = assignedSummary ?? bestMatch;

  // Check if Re-Match would find a strictly better set than the currently assigned cards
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

  const applyPreset = (presetId: string) => {
    const el = elementFromPresetId(presetId);
    const weights = el
      ? elementWeights(el)
      : { ...(WEIGHT_PRESETS.find((p) => p.id === presetId)?.weights ?? WEIGHT_PRESETS[0].weights) };
    onChangeTargetWeights({ presetId, weights });
  };

  const setStatShare = (eff: string, val: number) => {
    const nextWeights = { ...activeShares, [eff]: val };
    if (val <= 0) delete nextWeights[eff];
    onChangeTargetWeights({ presetId: 'custom', weights: nextWeights });
  };

  const snapshotCurrent = () => ({
    loadout: {
      core: { ...loadout.core },
      2: { ...loadout[2] },
      3: { ...loadout[3] },
      4: { ...loadout[4] },
      5: { ...loadout[5] },
    },
    matchedCardIds: { ...assignedCardIds },
  });

  /** Match My Cards (initial match) OR Re-Match (clears current selection & finds best match from My Cards). */
  const handleMatchOrRematch = () => {
    if (!bestMatch) return;
    const isRematch = assignedCount > 0;
    const nextIds = extractMatchedIds(bestMatch);
    const sameSelection = VISAGE_BUILD_SLOTS.every(
      (s) =>
        bestMatch.resultingLoadout[s].visage?.id === loadout[s].visage?.id &&
        bestMatch.resultingLoadout[s].ink === loadout[s].ink &&
        (nextIds[s] ?? null) === (assignedCardIds[s] ?? null),
    );

    if (isRematch) {
      // Explicitly clear the current selection before applying the newly searched match
      setUndoSnapshot(snapshotCurrent());
      onClearAssigned();
      onApplyMatched(bestMatch.resultingLoadout, nextIds);
      setStatusMessage(
        sameSelection
          ? 'Re-checked My Cards — your assigned cards are already the strongest match!'
          : `Re-matched! Updated to your best ${bestMatch.matchedCount}/${bestMatch.requiredCount} cards from My Cards.`,
      );
    } else {
      setUndoSnapshot(snapshotCurrent());
      onApplyMatched(bestMatch.resultingLoadout, nextIds);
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
    onApplyMatched(undoSnapshot.loadout, undoSnapshot.matchedCardIds);
    setUndoSnapshot(null);
    setStatusMessage(null);
  };

  const handleSaveCurrent = async () => {
    if (!onSaveAssigned || !displayedResult) return;
    await onSaveAssigned(loadout, assignedCardIds);
    setStatusMessage('Saved matched My Cards to your Visage Set!');
  };

  const customTotal = totalShare(activeShares);
  const canRunMatch = Boolean(isSignedIn && myCards.length > 0 && filledCount > 0 && bestMatch);

  return (
    <section className="mho-panel p-2.5 sm:p-3 shadow-md space-y-3 border border-mh-gold-400/40 animate-in fade-in duration-150">
      {/* ── Panel Header: Title + Match My Cards / Re-Match + Clear + Save + Close ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          {assignedCount > 0 ? (
            <img
              src={ASSIGNED_RING_ICON}
              alt="My Cards Linked"
              title={`${assignedCount} cards linked from My Cards`}
              className="w-6 h-6 object-contain shrink-0 drop-shadow"
            />
          ) : (
            <Sparkles size={16} className="text-mh-gold-400 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
                Match My Cards
              </h2>
              {assignedCount > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  {assignedCount}/{filledCount || 5} linked
                </span>
              ) : (
                <span className="rounded-md border border-white/10 bg-black/35 px-1.5 py-0.5 text-[10px] font-semibold text-mh-slate-300">
                  {isSignedIn ? `${myCards.length} in My Cards` : 'Sign in required'}
                </span>
              )}
              <span className="hidden sm:inline-flex rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                Aim: {activeAimLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls: Match My Cards / Re-Match, Clear, Undo, Save, Close */}
        <div className="flex items-center gap-1.5 flex-wrap shrink-0 ml-auto">
          {/* Primary Match My Cards -> Re-Match button */}
          <button
            type="button"
            disabled={!canRunMatch}
            onClick={handleMatchOrRematch}
            title={
              assignedCount > 0
                ? 'Clear current selection and search My Cards for a better match'
                : 'Auto-match the best cards from My Cards for this set'
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-mh-gold-500 hover:bg-mh-gold-400 px-2.5 py-1 text-xs font-bold text-black shadow transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {assignedCount > 0 ? <RefreshCw size={12} /> : <Sparkles size={13} />}
            <span>{assignedCount > 0 ? 'Re-Match' : 'Match My Cards'}</span>
          </button>

          {/* Clear button right next to Match My Cards / Re-Match: unsets assigned cards from the set */}
          <button
            type="button"
            disabled={assignedCount === 0 || isCommunityView}
            onClick={handleClearSelection}
            title="Unset assigned My Cards from this set"
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-mh-slate-200 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-200 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Clear</span>
          </button>

          {undoSnapshot && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-xs font-bold text-mh-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Undo last Match / Clear action"
            >
              <Undo2 size={12} />
              <span className="hidden sm:inline">Undo</span>
            </button>
          )}

          {!isCommunityView && onSaveAssigned && assignedCount > 0 && isDirty && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveCurrent()}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 px-2.5 py-1 text-xs font-bold text-emerald-200 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
              title="Save assigned My Cards onto this set"
            >
              {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              <span>Save Set</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Hide Match My Cards"
            title="Hide Match My Cards"
            className="rounded-lg p-1 text-mh-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ── 1. "What stats are you aiming for?" (synced with set's Target Attributes) ── */}
      <div className="rounded-xl border border-white/10 bg-black/30 p-2.5 sm:p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-mh-slate-200">What stats are you aiming for?</span>
            <span className="text-[10px] text-mh-slate-400">
              (Saved with set &amp; shared with community)
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {targetWeights && (
              <button
                type="button"
                onClick={() => onChangeTargetWeights(null)}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                title="Reset to automatic default based on the set's target element"
              >
                <RotateCcw size={10} />
                <span>Default</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSliders((s) => !s)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              <Sliders size={12} />
              <span>{showSliders ? 'Hide Sliders' : 'Customize Weights'}</span>
            </button>
          </div>
        </div>

        {/* Playstyle Presets + Single-Element Focus Icons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {WEIGHT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer',
                resolvedWeights.presetId === preset.id
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                  : 'bg-white/5 border-white/10 text-mh-slate-400 hover:text-white',
              )}
            >
              {preset.label}
            </button>
          ))}

          <div className="h-4 w-px bg-white/10 mx-0.5 hidden sm:block" />

          <div className="flex items-center gap-1 flex-wrap">
            {POWER_ELEMENTS.map((el) => {
              const id = elementPresetId(el);
              const active = resolvedWeights.presetId === id;
              return (
                <button
                  key={el}
                  type="button"
                  onClick={() => applyPreset(id)}
                  title={`${el} focus (${el} Attack 85%, Damage 5%, Defense 5%, Physical Attack 5%)`}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all cursor-pointer',
                    active
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                      : 'bg-white/5 border-white/10 text-mh-slate-400 hover:text-white hover:border-white/25',
                  )}
                >
                  <img
                    src={ELEMENT_ICON_SRC[el.toLowerCase()]}
                    alt={el}
                    className="h-3.5 w-3.5 object-contain"
                  />
                  <span>{el}</span>
                </button>
              );
            })}
          </div>
        </div>

        {activePresetElement && (
          <p className="text-[11px] text-amber-200/85 leading-snug">
            Weighted for {activePresetElement}: {activePresetElement} Attack 85%, Damage 5%, Defense 5%, Physical Attack 5%.
          </p>
        )}

        {/* Custom Weight Sliders (Resketch & Base + Base-Only Attributes) */}
        {showSliders && (
          <div className="p-2.5 rounded-xl bg-black/45 border border-white/10 space-y-2 animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
              <span className="text-mh-slate-400">
                Split 100% across the stats you want (0% = not counted).
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeTargetWeights({ presetId: 'custom', weights: {} })}
                  disabled={customTotal === 0}
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                >
                  Zero all
                </button>
                <span
                  className={cn(
                    'font-mono font-bold px-2 py-0.5 rounded',
                    customTotal === 100
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300',
                  )}
                >
                  {customTotal}% / 100%
                </span>
              </div>
            </div>

            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={cn('h-full transition-all', customTotal === 100 ? 'bg-emerald-400' : 'bg-amber-400')}
                style={{ width: `${Math.min(100, customTotal)}%` }}
              />
            </div>

            {loadingCalc ? (
              <p className="text-xs text-mh-slate-400 py-1">Loading stat list…</p>
            ) : (
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 block">
                    Resketch &amp; Base Attributes
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    {resketchEffects.map((eff) => {
                      const current = activeShares[eff] ?? 0;
                      const maxForThis = Math.max(0, 100 - (customTotal - current));
                      return (
                        <div
                          key={eff}
                          className={cn(
                            'flex items-center justify-between gap-2 p-1.5 rounded-lg',
                            current > 0 ? 'bg-amber-500/10' : 'bg-white/5',
                          )}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <VisageStatIcon effect={eff} size={22} box={15} />
                            <span className={cn('truncate text-[11px]', current > 0 ? 'text-white font-semibold' : 'text-mh-slate-400')}>
                              {eff}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setStatShare(eff, 0)}
                              disabled={current === 0}
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                            >
                              0
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={maxForThis}
                              step={5}
                              value={Math.min(current, maxForThis)}
                              onChange={(e) => setStatShare(eff, Number(e.target.value))}
                              className="w-16 sm:w-20 accent-amber-400 cursor-pointer"
                            />
                            <span className="w-8 text-right font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                              {current}%
                            </span>
                            <button
                              type="button"
                              onClick={() => setStatShare(eff, maxForThis)}
                              disabled={current >= maxForThis}
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                            >
                              Max
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {baseOnlyEffects.length > 0 && (
                  <div className="space-y-1 pt-2 border-t border-white/10">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300/90 block">
                      Base Card Attributes
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {baseOnlyEffects.map((eff) => {
                        const current = activeShares[eff] ?? 0;
                        const maxForThis = Math.max(0, 100 - (customTotal - current));
                        return (
                          <div
                            key={eff}
                            className={cn(
                              'flex items-center justify-between gap-2 p-1.5 rounded-lg',
                              current > 0 ? 'bg-sky-500/15' : 'bg-white/5',
                            )}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <VisageStatIcon effect={eff} size={22} box={15} />
                              <span className={cn('truncate text-[11px]', current > 0 ? 'text-white font-semibold' : 'text-mh-slate-400')}>
                                {eff}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => setStatShare(eff, 0)}
                                disabled={current === 0}
                                className="px-1.5 py-0.5 rounded text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                              >
                                0
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={maxForThis}
                                step={5}
                                value={Math.min(current, maxForThis)}
                                onChange={(e) => setStatShare(eff, Number(e.target.value))}
                                className="w-16 sm:w-20 accent-sky-400 cursor-pointer"
                              />
                              <span className="w-8 text-right font-mono text-[10px] font-bold text-sky-300 tabular-nums">
                                {current}%
                              </span>
                              <button
                                type="button"
                                onClick={() => setStatShare(eff, maxForThis)}
                                disabled={current >= maxForThis}
                                className="px-1.5 py-0.5 rounded text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                              >
                                Max
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Matching Constraints Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/5 text-[11px]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-mh-slate-400 font-semibold">Support slots:</span>
            <div className="inline-flex rounded-md border border-white/10 bg-black/40 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setFilterPrefs((p) => ({ ...p, exactPoints: false }))}
                className={cn(
                  'px-2 py-0.5 rounded cursor-pointer transition-colors',
                  !filterPrefs.exactPoints ? 'bg-amber-400 text-black' : 'text-mh-slate-400 hover:text-white',
                )}
                title="Match each support slot's Ink using any point split that stays within the 12-point cap"
              >
                Same Ink · ≤{VISAGE_POINT_CAP} pts
              </button>
              <button
                type="button"
                onClick={() => setFilterPrefs((p) => ({ ...p, exactPoints: true }))}
                className={cn(
                  'px-2 py-0.5 rounded cursor-pointer transition-colors',
                  filterPrefs.exactPoints ? 'bg-amber-400 text-black' : 'text-mh-slate-400 hover:text-white',
                )}
                title="Match each support slot's exact Ink AND exact point cost"
              >
                Exact slot points
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-1.5 text-mh-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filterPrefs.lockedOnly}
              onChange={(e) => setFilterPrefs((p) => ({ ...p, lockedOnly: e.target.checked }))}
              className="accent-amber-400 rounded cursor-pointer"
            />
            <Lock size={11} className="text-amber-300" />
            <span>Locked cards only</span>
          </label>
        </div>
      </div>

      {/* ── 2. Empty / Sign-in / Blueprint-needed states ── */}
      {!isSignedIn ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-amber-100">
            Sign in to load your saved Superior cards from <strong>My Cards</strong> and match this set.
          </p>
          <button
            type="button"
            onClick={onRequireLogin}
            className="btn-mho-gold !px-3 !py-1 !text-xs cursor-pointer"
          >
            Sign In
          </button>
        </div>
      ) : myCards.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-black/30 p-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-mh-slate-300">
            You don&apos;t have any saved cards in <strong>My Cards</strong> yet. Scan or save your Superior cards first so Match My Cards can pick the best ones.
          </p>
          <Link to="/gallery/my-cards" className="btn-mho-gold !px-3 !py-1 !text-xs inline-flex items-center gap-1">
            <span>Open My Cards</span>
            <ExternalLink size={11} />
          </Link>
        </div>
      ) : filledCount === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-black/25 p-3 text-xs text-mh-slate-300">
          Add a <strong>Core</strong> card (and support Ink placeholders) to your set first, or open an existing Visage Set, then click <strong>Match My Cards</strong> to pick your best copies.
        </div>
      ) : displayedResult ? (
        /* ── 3. Matched Set Results & Total Benefit Breakdown ── */
        <div className="space-y-2.5">
          {/* Status / Better Match Banner */}
          {statusMessage && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200">
              <span>{statusMessage}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-emerald-300 hover:text-white cursor-pointer"
                aria-label="Dismiss notice"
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
                  A stronger match is available in <strong>My Cards</strong> for your current Target Attributes!
                </span>
              </span>
              <button
                type="button"
                onClick={handleMatchOrRematch}
                className="inline-flex items-center gap-1 rounded-md bg-amber-400 hover:bg-amber-300 px-2 py-0.5 text-[11px] font-bold text-black cursor-pointer"
              >
                <RefreshCw size={11} />
                <span>Re-Match Now</span>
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
                      ? `Linked ${displayedResult.matchedCount}/${displayedResult.requiredCount} cards from My Cards`
                      : `Linked ${displayedResult.matchedCount}/${displayedResult.requiredCount} cards · ${displayedResult.missingSlots.length} missing`
                    : displayedResult.missingSlots.length === 0
                      ? `Best match ready: ${displayedResult.matchedCount}/${displayedResult.requiredCount} cards in My Cards`
                      : `Preview: ${displayedResult.matchedCount}/${displayedResult.requiredCount} cards found · ${displayedResult.missingSlots.length} missing`}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-mh-slate-300">
                  <span>
                    Points: <strong className="text-amber-300">{displayedResult.totalPoints}/{VISAGE_POINT_CAP}</strong>
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <img src={POWER_ICON} alt="" draggable={false} className="w-3.5 h-3.5 object-contain shrink-0" />
                    <span>Power:</span>
                    <strong className="text-sky-300">{Math.round(displayedResult.totalPower).toLocaleString()}</strong>
                  </span>
                </div>
              </div>
            </div>

            {assignedCount === 0 && (
              <span className="text-[11px] text-amber-200/90 font-semibold">
                Click <strong>Match My Cards</strong> above to link these cards
              </span>
            )}
          </div>

          {/* Two-Column Results: Left = Cards to Equip / Missing (+ Challenge); Right = Total Set Benefit */}
          <div className="grid gap-3 lg:grid-cols-2 items-start">
            {/* ── Left: Cards to Equip from My Cards (Slot by Slot) ── */}
            <div className="rounded-xl border border-white/10 bg-black/30 p-2.5 sm:p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-mh-gold-300">
                  {assignedCount > 0 ? 'Linked Cards from My Cards' : 'Recommended Cards from My Cards'}
                </h3>
                <Link
                  to="/gallery/my-cards"
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-400 hover:text-sky-300"
                >
                  <span>My Cards</span>
                  <ExternalLink size={10} />
                </Link>
              </div>

              <div className="space-y-1.5">
                {displayedResult.slots
                  .filter((s) => s.blueprintVisage !== null)
                  .map((item) => {
                    const ink = item.matched?.ink ?? item.blueprintInk ?? 'flames';
                    const inkCfg = getInkConfig(ink);
                    const isCore = item.slot === 'core';

                    if (item.missing || !item.matched) {
                      const placeholderCard = item.blueprintVisage!;
                      const existingChallenge = getVisageChallenge(challenges, placeholderCard.id, ink);
                      return (
                        <div
                          key={item.slot}
                          className="rounded-xl border border-dashed border-amber-500/50 bg-amber-500/5 p-2 flex items-start gap-2.5"
                        >
                          <div className="w-9 h-9 rounded-lg border border-amber-500/30 bg-black/50 flex items-center justify-center shrink-0">
                            {isCore ? (
                              <VisageIcon
                                visage={placeholderCard}
                                rarity={DEFAULT_VISAGE_RARITY}
                                className="opacity-55 grayscale"
                              />
                            ) : (
                              <InkIconComponent iconName={inkCfg.iconName} size={18} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={cn(
                                  'text-[10px] font-black uppercase px-1.5 py-0.2 rounded',
                                  isCore ? 'bg-amber-400 text-black' : 'bg-white/10 text-mh-slate-300',
                                )}
                              >
                                {slotLabel(item.slot)}
                              </span>
                              <span className="text-xs font-bold text-amber-200">Missing from My Cards</span>
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-bold border',
                                  inkCfg.bg,
                                  inkCfg.border,
                                  inkCfg.text,
                                )}
                              >
                                <InkIconComponent iconName={inkCfg.iconName} size={10} />
                                {inkCfg.shortName}
                              </span>
                            </div>
                            <p className="text-[11px] text-amber-100/85 leading-snug">{item.note}</p>

                            {/* + Challenge buttons (with project picker, matching the rest of the site) */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <VisageChallengeButton
                                card={placeholderCard}
                                ink={ink}
                                challenge={existingChallenge}
                                actions={challengeActions}
                                label="Challenge"
                              />
                              {!isCore && (
                                <VisageInkRollButton
                                  ink={ink}
                                  points={item.blueprintPoints}
                                  variant="standard"
                                  onRequireLogin={onRequireLogin}
                                  label={`Roll ${item.blueprintPoints}pt ${inkCfg.shortName}`}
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
                          <span className="absolute -top-1 -right-1 rounded bg-black/90 border border-amber-400/40 px-1 text-[9px] font-black text-amber-300">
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
                                {slotLabel(item.slot)}
                              </span>
                              <span className="text-xs font-bold text-white truncate">{m.visage.name}</span>
                              <span className="rounded bg-black/50 border border-white/10 px-1.5 py-0.2 font-mono text-[10px] font-bold text-amber-200">
                                Lv.{m.row.level}
                              </span>
                              {m.row.is_locked && (
                                <span title="Locked in My Cards">
                                  <Lock size={11} className="text-amber-400 shrink-0" />
                                </span>
                              )}
                            </div>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-bold border shrink-0',
                                inkCfg.bg,
                                inkCfg.border,
                                inkCfg.text,
                              )}
                            >
                              <InkIconComponent iconName={inkCfg.iconName} size={10} />
                              {inkCfg.shortName}
                            </span>
                          </div>

                          {item.swapped && item.blueprintVisage && (
                            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300">
                              <ArrowRightLeft size={10} />
                              <span>
                                Replaces {item.blueprintVisage.name} ({item.blueprintPoints}pt) for better stats
                              </span>
                            </div>
                          )}

                          {m.row.notes && (
                            <p className="text-[10px] italic text-mh-slate-400 truncate" title={m.row.notes}>
                              Note: {m.row.notes}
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
                                  )}
                                >
                                  <VisageStatIcon effect={b.effect} size={16} box={12} />
                                  <span>
                                    {shortEffect(b.effect)}{' '}
                                    {b.atLevel ? (b.atLevel.startsWith('+') ? b.atLevel : `+${b.atLevel}`) : b.tier ? `T${b.tier}` : ''}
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
                                    {shortEffect(sl.effect)} {formatAttributeValue(sl.value, sl.isPercent)}
                                  </span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[10px] text-mh-slate-500">
                              No unlocked resketch slots at Lv.{m.row.level}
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
                  <span>Total Set Benefit</span>
                </h3>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-sky-300">
                  <img
                    src={POWER_ICON}
                    alt=""
                    draggable={false}
                    className="w-4 h-4 object-contain shrink-0 drop-shadow"
                  />
                  <span>Power {Math.round(displayedResult.totalPower).toLocaleString()}</span>
                </span>
              </div>

              {/* A. Core Inherent Effect */}
              {displayedResult.coreCardName && (
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-2 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                      ⭐ Core Effect · {displayedResult.coreCardName}
                    </span>
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.2 text-[9px] font-bold',
                        displayedResult.coreOwned
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300',
                      )}
                    >
                      {displayedResult.coreOwned ? 'In My Cards' : 'Needed'}
                    </span>
                  </div>
                  <p className="text-[11px] text-mh-slate-100 leading-snug">
                    {displayedResult.coreEffect || 'No core effect listed.'}
                  </p>
                </div>
              )}

              {/* B. Active Ink Set Bonuses */}
              {displayedResult.activeBonuses.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 block">
                    Ink Set Bonuses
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
                              <span>{bonus.name}</span>
                            </span>
                            <span className="font-mono text-[10px] font-bold text-mh-slate-300">
                              {bonus.count} pc{bonus.count === 1 ? '' : 's'}
                            </span>
                          </div>
                          {activeTiers.length > 0 ? (
                            <div className="space-y-0.5">
                              {activeTiers.map((t) => (
                                <p key={t.pieces} className="text-[11px] text-mh-slate-100 leading-snug">
                                  <span className="font-display font-bold text-mh-gold-300 mr-1">
                                    [{t.pieces}pc]
                                  </span>
                                  {t.description}
                                </p>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[10px] text-mh-slate-500">
                              No tier threshold active yet ({bonus.count} card{bonus.count === 1 ? '' : 's'}).
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* C. Total Combined Card Attributes from My Cards */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                    Total Card Attributes (Base + Rolls)
                  </span>
                  {displayedResult.missingSlots.length > 0 && (
                    <span className="text-[10px] text-amber-300/90">
                      From {displayedResult.matchedCount} matched card{displayedResult.matchedCount === 1 ? '' : 's'}
                    </span>
                  )}
                </div>

                {displayedResult.totalAttributes.length === 0 ? (
                  <p className="text-xs text-mh-slate-500 italic">
                    No base or resketch attributes recorded on the matched cards yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {displayedResult.totalAttributes.map((attr) => (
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
                            title={attr.effect}
                          >
                            {shortEffect(attr.effect)}
                          </div>
                          {(attr.baseTotal > 0 || attr.rollTotal > 0) && (
                            <div className="text-[9px] text-mh-slate-400 tabular-nums">
                              {attr.baseTotal > 0 && `Base ${formatAttributeValue(attr.baseTotal, attr.isPercent)}`}
                              {attr.baseTotal > 0 && attr.rollTotal > 0 && ' · '}
                              {attr.rollTotal > 0 && `Rolls ${formatAttributeValue(attr.rollTotal, attr.isPercent)}`}
                            </div>
                          )}
                        </div>
                        <span
                          className={cn(
                            'font-mono text-xs font-black shrink-0 tabular-nums',
                            attr.aimed ? 'text-amber-300' : 'text-white',
                          )}
                        >
                          {formatAttributeValue(attr.total, attr.isPercent)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
