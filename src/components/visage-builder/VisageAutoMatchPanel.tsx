// ─────────────────────────────────────────────────────────────
// VisageAutoMatchPanel — "Auto Match with My Cards" on /gallery/set.
// Mirrors /armory/armour/'s Auto Builder + /gallery/check/'s
// "What stats are you aiming for?" (synced with the set's saved
// Target Attributes), adds + Challenge buttons on missing cards,
// shows /armory/armour/-style stat & element icons, and saves
// assigned My Cards IDs onto personal sets.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Undo2,
  Unlink,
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
  evaluateSavedCard,
  formatAttributeValue,
  type AutoMatchResult,
} from '../../lib/visageAutoMatch';
import { statMaxFor } from '../../lib/visageWeights';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import VisageIcon from '../visage/VisageIcon';
import { ELEMENT_ICON_SRC } from '../ElementIcon';
import VisageStatIcon from './VisageStatIcon';
import { cn } from '../../lib/utils';

const OPTS_STORAGE_KEY = 'visage-automatch-options-v1';
const ASSIGNED_RING_ICON = '/img/ui/RoleAmulet_Ring_Enabled.png';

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
  onOpenChange: (open: boolean) => void;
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
  /** Optional one-click assign + persist to Supabase when editing an already-saved personal set */
  onApplyAndSave?: (nextLoadout: VisageLoadout, matchedCardIds: VisageMatchedCardIds) => Promise<void>;
  onClearAssigned: () => void;
  isSaving?: boolean;
  isCommunityView?: boolean;
  challenges: HunterChallenge[];
  challengeActions: VisageChallengeActions;
  onRequireLogin: () => void;
}

export default function VisageAutoMatchPanel({
  open,
  onOpenChange,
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
  onApplyAndSave,
  onClearAssigned,
  isSaving = false,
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
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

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

  const myCardsById = useMemo(() => new Map(myCards.map((c) => [c.id, c])), [myCards]);
  const liveCardIds = useMemo(() => new Set(myCards.map((c) => c.id)), [myCards]);
  const assignedCount = useMemo(
    () => countAssignedMyCards(assignedCardIds, isSignedIn ? liveCardIds : null),
    [assignedCardIds, isSignedIn, liveCardIds],
  );

  // Compute live attribute summary for currently ASSIGNED My Cards (shown as /armory/armour/-style stat icons even when collapsed!)
  const assignedStatIcons = useMemo(() => {
    if (assignedCount === 0) return [];
    const visagesById = new Map(visages.map((v) => [v.id, v]));
    const pool = resketchDataset[COMPARE_QUALITY]?.pool ?? [];
    const statMax = statMaxFor(pool);
    const percentEffects = new Set(
      pool.filter((e) => e.values.some((v) => String(v).includes('%'))).map((e) => e.effect),
    );
    const topShare = Math.max(0, ...Object.values(activeShares));
    const totals = new Map<string, { effect: string; total: number; isPercent: boolean; aimed: boolean }>();

    for (const slot of VISAGE_BUILD_SLOTS) {
      const id = assignedCardIds[slot];
      if (!id) continue;
      const row = myCardsById.get(id);
      if (!row) continue;
      const visage = visagesById.get(row.visage_id);
      if (!visage) continue;
      const ev = evaluateSavedCard(row, visage, {
        calc,
        resketch: resketchDataset,
        shares: activeShares,
        wearerElement,
        statMax,
        percentEffects,
        topShare,
      });
      for (const b of ev.base) {
        if (b.valueNum === null || b.valueNum === 0) continue;
        const key = `${b.effect}::${b.isPercent ? '%' : 'flat'}`;
        const cur = totals.get(key) ?? {
          effect: b.effect,
          total: 0,
          isPercent: b.isPercent,
          aimed: (activeShares[b.effect] ?? 0) > 0,
        };
        cur.total += b.valueNum;
        totals.set(key, cur);
      }
      for (const sl of ev.activeSlots) {
        if (sl.value === 0) continue;
        const key = `${sl.effect}::${sl.isPercent ? '%' : 'flat'}`;
        const cur = totals.get(key) ?? {
          effect: sl.effect,
          total: 0,
          isPercent: sl.isPercent,
          aimed: (activeShares[sl.effect] ?? 0) > 0,
        };
        cur.total += sl.value;
        totals.set(key, cur);
      }
    }

    return Array.from(totals.values()).sort(
      (a, b) => Number(b.aimed) - Number(a.aimed) || b.total - a.total || a.effect.localeCompare(b.effect),
    );
  }, [assignedCount, assignedCardIds, myCardsById, visages, calc, resketchDataset, activeShares, wearerElement]);

  // Run the branch-and-bound optimizer whenever the panel is open
  const result: AutoMatchResult | null = useMemo(() => {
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

  const proposedMatchedIds = useMemo<VisageMatchedCardIds>(() => {
    if (!result) return {};
    const ids: VisageMatchedCardIds = {};
    for (const item of result.slots) {
      if (item.matched) ids[item.slot] = item.matched.row.id;
    }
    return ids;
  }, [result]);

  const hasChangesToApply = useMemo(() => {
    if (!result) return false;
    return VISAGE_BUILD_SLOTS.some(
      (s) =>
        result.resultingLoadout[s].visage?.id !== loadout[s].visage?.id ||
        result.resultingLoadout[s].ink !== loadout[s].ink ||
        (proposedMatchedIds[s] ?? null) !== (assignedCardIds[s] ?? null),
    );
  }, [result, loadout, proposedMatchedIds, assignedCardIds]);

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

  const handleApply = () => {
    if (!result) return;
    setUndoSnapshot(snapshotCurrent());
    onApplyMatched(result.resultingLoadout, proposedMatchedIds);
    setAppliedNotice(
      result.missingSlots.length === 0
        ? `Assigned ${result.matchedCount}/${result.requiredCount} cards from My Cards! Click Save to keep them on this set.`
        : `Assigned ${result.matchedCount} matched cards (kept placeholders on ${result.missingSlots.length} missing slot${result.missingSlots.length > 1 ? 's' : ''}). Click Save to keep them.`,
    );
  };

  const handleApplyAndSave = async () => {
    if (!result || !onApplyAndSave) return;
    setUndoSnapshot(snapshotCurrent());
    await onApplyAndSave(result.resultingLoadout, proposedMatchedIds);
    setAppliedNotice(
      `Saved ${result.matchedCount}/${result.requiredCount} assigned My Cards directly to this set!`,
    );
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    onApplyMatched(undoSnapshot.loadout, undoSnapshot.matchedCardIds);
    setUndoSnapshot(null);
    setAppliedNotice(null);
  };

  const customTotal = totalShare(activeShares);

  return (
    <section className="mho-panel p-2.5 sm:p-3 shadow-md space-y-2.5 border border-mh-gold-400/30">
      {/* ── Compact Header Row (mirrors /armory/armour/ Auto Build + Assigned Stat Icons) ── */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {assignedCount > 0 ? (
            <img
              src={ASSIGNED_RING_ICON}
              alt="My Cards Assigned"
              title={`${assignedCount} cards assigned from My Cards`}
              className="w-6 h-6 object-contain shrink-0 drop-shadow"
            />
          ) : (
            <Sparkles size={15} className="text-mh-gold-400 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
                Auto Match with My Cards
              </h2>
              {assignedCount > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  {assignedCount}/5 assigned
                </span>
              ) : (
                <span className="rounded-md border border-white/10 bg-black/35 px-1.5 py-0.5 text-[10px] font-semibold text-mh-slate-300">
                  {isSignedIn ? `${myCards.length} saved` : 'Sign in required'}
                </span>
              )}
              <span className="hidden sm:inline-flex rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                Aim: {activeAimLabel}
              </span>
            </div>
            {!open && assignedStatIcons.length === 0 && (
              <p className="text-[11px] text-mh-slate-400 truncate">
                Keeps your Core card and swaps support placeholders for your strongest matching Ink cards from My Cards.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {assignedCount > 0 && !isCommunityView && (
            <button
              type="button"
              onClick={() => {
                onClearAssigned();
                setAppliedNotice(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-semibold text-mh-slate-300 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-200 cursor-pointer"
              title="Unassign My Cards from this set"
            >
              <Unlink size={11} />
              <span className="hidden sm:inline">Unassign</span>
            </button>
          )}
          {undoSnapshot && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-mh-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Restore your set before Auto Match applied"
            >
              <Undo2 size={12} />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenChange(!open)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer shadow',
              open
                ? 'border border-mh-gold-400/60 bg-mh-gold-500/20 text-mh-gold-300 hover:bg-mh-gold-500/30'
                : 'bg-mh-gold-500 text-black hover:bg-mh-gold-400',
            )}
          >
            <Sparkles size={13} />
            <span>{open ? 'Hide Auto Match' : 'Auto Match'}</span>
            <ChevronDown size={13} className={cn('transition-transform', open && 'rotate-180')} />
          </button>
        </div>
      </div>

      {/* ── Compact /armory/armour/-style Stat & Element Icon Strip for Assigned My Cards ── */}
      {assignedStatIcons.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 mr-0.5">
            From My Cards:
          </span>
          {assignedStatIcons.map((st) => (
            <span
              key={`${st.effect}-${st.isPercent ? 'pct' : 'flat'}`}
              title={`${st.effect}: ${formatAttributeValue(st.total, st.isPercent)}`}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px]',
                st.aimed
                  ? 'border-amber-400/45 bg-amber-500/10 text-amber-100'
                  : 'border-white/10 bg-black/35 text-mh-slate-200',
              )}
            >
              <VisageStatIcon effect={st.effect} size={22} box={15} />
              <span className="hidden sm:inline truncate max-w-[110px] text-[10px] text-mh-slate-300">
                {shortEffect(st.effect)}
              </span>
              <span className={cn('font-mono text-[11px] font-bold tabular-nums', st.aimed ? 'text-amber-300' : 'text-white')}>
                {formatAttributeValue(st.total, st.isPercent)}
              </span>
            </span>
          ))}
        </div>
      )}

      {/* ── Expanded Auto Match Workspace ── */}
      {open && (
        <div className="space-y-3 pt-2 border-t border-white/10 animate-in fade-in duration-150">
          {/* 1. "What stats are you aiming for?" (synced with set's Target Attributes) */}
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

            {/* Custom Weight Sliders (0–100% split with /armory/armour/-style stat icons) */}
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

          {/* 2. Empty / Sign-in / Blueprint-needed states */}
          {!isSignedIn ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-amber-100">
                Sign in to load your saved Superior cards from <strong>My Cards</strong> and auto-match this set.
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
                You don&apos;t have any saved cards in <strong>My Cards</strong> yet. Scan or save your Superior cards first so Auto Match can pick the best ones.
              </p>
              <Link to="/gallery/my-cards" className="btn-mho-gold !px-3 !py-1 !text-xs inline-flex items-center gap-1">
                <span>Open My Cards</span>
                <ExternalLink size={11} />
              </Link>
            </div>
          ) : filledCount === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-black/25 p-3 text-xs text-mh-slate-300">
              Add a <strong>Core</strong> card (and support Ink placeholders) to your set first, or open an existing Visage Set, then Auto Match will find the highest-stat combination from your <strong>My Cards</strong>.
            </div>
          ) : result ? (
            /* 3. Matched Set Results & Total Benefit Breakdown */
            <div className="space-y-3">
              {/* Top Result Summary & Apply/Save Bar */}
              <div
                className={cn(
                  'rounded-xl border p-2.5 flex flex-wrap items-center justify-between gap-2',
                  result.missingSlots.length === 0
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-amber-500/40 bg-amber-500/10',
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {result.missingSlots.length === 0 ? (
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle size={16} className="text-amber-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">
                      {result.missingSlots.length === 0
                        ? `Complete match! Found your best ${result.matchedCount}/${result.requiredCount} cards in My Cards`
                        : `Matched ${result.matchedCount}/${result.requiredCount} slots from My Cards · ${result.missingSlots.length} missing`}
                    </p>
                    <p className="text-[11px] text-mh-slate-300">
                      Points: <strong className="text-amber-300">{result.totalPoints}/{VISAGE_POINT_CAP}</strong>
                      {' · '}
                      Total Visage Power: <strong className="text-sky-300">{Math.round(result.totalPower).toLocaleString()}</strong>
                      {' · '}
                      Evaluated {result.consideredCards} card{result.consideredCards === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  {hasChangesToApply ? (
                    <>
                      <button
                        type="button"
                        onClick={handleApply}
                        className="btn-mho-panel !border-amber-400/50 !text-amber-200 hover:!text-white !px-2.5 !py-1.5 !text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles size={12} />
                        <span>Assign to Set</span>
                      </button>
                      {onApplyAndSave && !isCommunityView && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleApplyAndSave()}
                          className="btn-mho-gold !px-3 !py-1.5 !text-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                          {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                          <span>Assign &amp; Save Set</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                      <CheckCircle2 size={12} />
                      <span>Assigned to this set</span>
                    </span>
                  )}
                </div>
              </div>

              {appliedNotice && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200">
                  <span>{appliedNotice}</span>
                  <button
                    type="button"
                    onClick={() => setAppliedNotice(null)}
                    className="text-emerald-300 hover:text-white cursor-pointer"
                    aria-label="Dismiss notice"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}

              {/* Two-Column Results: Left = Cards to Equip / Missing (+ Challenge); Right = Total Set Benefit */}
              <div className="grid gap-3 lg:grid-cols-2 items-start">
                {/* ── Left: Cards to Equip from My Cards (Slot by Slot) ── */}
                <div className="rounded-xl border border-white/10 bg-black/30 p-2.5 sm:p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-mh-gold-300">
                      Cards to Equip from My Cards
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
                    {result.slots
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
                                      isCore
                                        ? 'bg-amber-400 text-black'
                                        : 'bg-white/10 text-mh-slate-300',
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
                              isCore
                                ? 'border-mh-gold-400/50 bg-amber-500/10'
                                : 'border-white/10 bg-white/[0.03]',
                            )}
                          >
                            {/* Visage Portrait */}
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

                            {/* Details */}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                  <span
                                    className={cn(
                                      'text-[9px] font-black uppercase px-1.5 py-0.2 rounded',
                                      isCore
                                        ? 'bg-amber-400 text-black'
                                        : 'bg-white/10 text-mh-slate-300',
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

                              {/* Base Effects with icons */}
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

                              {/* Unlocked Resketch Rolls with icons */}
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

                {/* ── Right: Total Set Benefit (Core + Ink Set Bonuses + /armory/armour/-style Stat Tiles) ── */}
                <div className="rounded-xl border border-white/10 bg-black/30 p-2.5 sm:p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-mh-gold-300">
                      Total Set Benefit
                    </h3>
                    <span className="font-mono text-[10px] font-bold text-sky-300">
                      Power {Math.round(result.totalPower).toLocaleString()}
                    </span>
                  </div>

                  {/* A. Core Inherent Effect */}
                  {result.coreCardName && (
                    <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-2 space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                          ⭐ Core Effect · {result.coreCardName}
                        </span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.2 text-[9px] font-bold',
                            result.coreOwned
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300',
                          )}
                        >
                          {result.coreOwned ? 'In My Cards' : 'Needed'}
                        </span>
                      </div>
                      <p className="text-[11px] text-mh-slate-100 leading-snug">
                        {result.coreEffect || 'No core effect listed.'}
                      </p>
                    </div>
                  )}

                  {/* B. Active Ink Set Bonuses */}
                  {result.activeBonuses.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 block">
                        Ink Set Bonuses
                      </span>
                      <div className="space-y-1.5">
                        {result.activeBonuses.map((bonus) => {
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

                  {/* C. Total Combined Card Attributes from My Cards (with /armory/armour/-style Stat Icons!) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                        Total Card Attributes (Base + Rolls)
                      </span>
                      {result.missingSlots.length > 0 && (
                        <span className="text-[10px] text-amber-300/90">
                          From {result.matchedCount} matched card{result.matchedCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>

                    {result.totalAttributes.length === 0 ? (
                      <p className="text-xs text-mh-slate-500 italic">
                        No base or resketch attributes recorded on the matched cards yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {result.totalAttributes.map((attr) => (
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
        </div>
      )}
    </section>
  );
}
