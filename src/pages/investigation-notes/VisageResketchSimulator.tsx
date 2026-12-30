// ─────────────────────────────────────────────────────────────
// VisageResketchSimulator — Interactive Upgrade, Sketch & Resketch
// Playground inside "Resketch Slots & Reroll Evaluation".
// Uses exact pool odds & exact brush/Zenny costs to simulate building
// and rerolling the active card, tracking total resources spent.
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Dices,
  Sparkles,
  ArrowUpCircle,
  FastForward,
  Check,
  X,
  RotateCcw,
  History,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  Undo2,
  Coins,
  Flame,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { type VisageCalcEngine, type RollRarity } from '../../lib/visageCalc';
import { visagePower, type WearerElement } from '../../lib/visagePower';
import {
  UPGRADE_TO_MAX_COSTS,
  SLOT_UNLOCK_LEVELS,
  computeUpgradeSpend,
  formatResketchValue,
  rollSingleSlot,
  rollSlotSet,
  scoreSlotSet,
  rollUntilBetter,
  type SimQuality,
  type SimSlotValue,
  type SimulatedRollSlot,
} from '../../lib/visageSimulator';
import { BRUSH_CONFIG, ZENNY_ICON, getRarityTheme } from './VisageCardChecker';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const MAX_AUTO_ROLLS = 50;
const MAX_HISTORY_ENTRIES = 25;
const SIM_STORAGE_KEY = 'mho_visage_sim_spend_v1';

interface SavedSimSpend {
  sig: string;
  hasSimulated: boolean;
  simStartLevel: number | null;
  simPeakLevel: number | null;
  upgradeLevelsGained: number;
  slotsSketchedCount: number;
  resketchCount: number;
  keptCount: number;
  brushesSpent: number;
  resketchZennySpent: number;
  superiorHits: number;
  epicHits: number;
  peakScore: number | null;
  rollHistory: RollLogEntry[];
}

function readSavedSimSpend(sig: string): SavedSimSpend | null {
  try {
    const raw = localStorage.getItem(SIM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSimSpend;
    if (!parsed || parsed.sig !== sig || !parsed.hasSimulated) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSavedSimSpend(data: SavedSimSpend) {
  try {
    localStorage.setItem(SIM_STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore storage errors */
  }
}

function clearSavedSimSpend() {
  try {
    localStorage.removeItem(SIM_STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
}

interface PendingResketch {
  attemptNumber: number;
  batchAttempts: number;
  foundBetterInBatch: boolean | null;
  batchBrushes: number;
  batchZenny: number;
  slots: SimulatedRollSlot[];
  newScore: number | null;
  oldScore: number | null;
  newPower: number;
  oldPower: number;
}

interface RollLogEntry {
  id: number;
  kind: 'sketch' | 'resketch';
  label: string;
  outcome: 'applied' | 'kept' | 'skipped';
  score: number | null;
  delta: number | null;
  brushes: number;
  zenny: number;
  superiorCount: number;
  epicCount: number;
  summary: string;
}

export interface VisageResketchSimulatorProps {
  calc: VisageCalcEngine | null;
  cardId: string;
  cardQuality: SimQuality;
  cardLevel: number;
  unlockedResketchCount: number;
  resketchSlots: SimSlotValue[];
  scoreWeights: Record<string, number>;
  customWeights: Record<string, number>;
  wearerElement: WearerElement;
  currentPower: number;
  currentScore: number | null;
  chanceBetterPerResketch: number | null;
  canScore: boolean;
  resetSignal: number;
  isHighlighted?: boolean;
  onApplyLevelAndSlots: (nextLevel: number, nextSlots: SimSlotValue[], flashedSlots?: number[]) => void;
  onClearCard: () => void;
}

const fmtScore = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const fmtChance = (p: number) => {
  const pctVal = p * 100;
  if (pctVal < 0.1) return `${pctVal.toFixed(2)}%`;
  if (pctVal < 1) return `${pctVal.toFixed(2)}%`;
  return `${pctVal.toFixed(1)}%`;
};

const pluralizeBrush = (name: string, count: number) => (count === 1 ? name : `${name}es`);

export default function VisageResketchSimulator({
  calc,
  cardId,
  cardQuality,
  cardLevel,
  unlockedResketchCount,
  resketchSlots,
  scoreWeights,
  customWeights,
  wearerElement,
  currentPower,
  currentScore,
  chanceBetterPerResketch,
  canScore,
  resetSignal,
  isHighlighted = false,
  onApplyLevelAndSlots,
  onClearCard,
}: VisageResketchSimulatorProps) {
  const t = useT();
  const cardSig = `${cardId}:${cardQuality}`;
  const cardHasProgress = cardLevel > 1 || resketchSlots.some((s) => Boolean(s?.effect) && s?.value !== '');
  const initialSaved = useMemo(
    () => (cardId && cardHasProgress ? readSavedSimSpend(cardSig) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [hasSimulated, setHasSimulated] = useState(initialSaved?.hasSimulated ?? false);
  const [snapshot, setSnapshot] = useState<{ level: number; slots: SimSlotValue[] } | null>(null);
  const [simStartLevel, setSimStartLevel] = useState<number | null>(initialSaved?.simStartLevel ?? null);
  const [simPeakLevel, setSimPeakLevel] = useState<number | null>(initialSaved?.simPeakLevel ?? null);
  const [upgradeLevelsGained, setUpgradeLevelsGained] = useState(initialSaved?.upgradeLevelsGained ?? 0);
  const [slotsSketchedCount, setSlotsSketchedCount] = useState(initialSaved?.slotsSketchedCount ?? 0);
  const [resketchCount, setResketchCount] = useState(initialSaved?.resketchCount ?? 0);
  const [keptCount, setKeptCount] = useState(initialSaved?.keptCount ?? 0);
  const [brushesSpent, setBrushesSpent] = useState(initialSaved?.brushesSpent ?? 0);
  const [resketchZennySpent, setResketchZennySpent] = useState(initialSaved?.resketchZennySpent ?? 0);
  const [superiorHits, setSuperiorHits] = useState(initialSaved?.superiorHits ?? 0);
  const [epicHits, setEpicHits] = useState(initialSaved?.epicHits ?? 0);
  const [peakScore, setPeakScore] = useState<number | null>(initialSaved?.peakScore ?? null);
  const [pendingRoll, setPendingRoll] = useState<PendingResketch | null>(null);
  const [rollHistory, setRollHistory] = useState<RollLogEntry[]>(initialSaved?.rollHistory ?? []);
  const [showHistory, setShowHistory] = useState(false);
  const [isRolling, setIsRolling] = useState(false);

  const rollTimerRef = useRef<number | null>(null);
  const nextLogIdRef = useRef((initialSaved?.rollHistory?.[0]?.id ?? 0) + 1);
  const prevResetSignalRef = useRef(resetSignal);

  const resetSimulatorState = () => {
    if (rollTimerRef.current !== null) {
      window.clearTimeout(rollTimerRef.current);
      rollTimerRef.current = null;
    }
    clearSavedSimSpend();
    setHasSimulated(false);
    setSnapshot(null);
    setSimStartLevel(null);
    setSimPeakLevel(null);
    setUpgradeLevelsGained(0);
    setSlotsSketchedCount(0);
    setResketchCount(0);
    setKeptCount(0);
    setBrushesSpent(0);
    setResketchZennySpent(0);
    setSuperiorHits(0);
    setEpicHits(0);
    setPeakScore(null);
    setPendingRoll(null);
    setRollHistory([]);
    setShowHistory(false);
    setIsRolling(false);
  };

  // Reset only when parent increments resetSignal (Clear, Reset Slots, Scan Apply, Quality change)
  useEffect(() => {
    if (resetSignal !== prevResetSignalRef.current) {
      prevResetSignalRef.current = resetSignal;
      resetSimulatorState();
    }
  }, [resetSignal]);

  // Persist running total in localStorage while simulating so page reloads keep the tally until Clear
  useEffect(() => {
    if (!hasSimulated || !cardId) return;
    writeSavedSimSpend({
      sig: cardSig,
      hasSimulated,
      simStartLevel,
      simPeakLevel,
      upgradeLevelsGained,
      slotsSketchedCount,
      resketchCount,
      keptCount,
      brushesSpent,
      resketchZennySpent,
      superiorHits,
      epicHits,
      peakScore,
      rollHistory,
    });
  }, [
    cardId,
    cardSig,
    hasSimulated,
    simStartLevel,
    simPeakLevel,
    upgradeLevelsGained,
    slotsSketchedCount,
    resketchCount,
    keptCount,
    brushesSpent,
    resketchZennySpent,
    superiorHits,
    epicHits,
    peakScore,
    rollHistory,
  ]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
    };
  }, []);

  // Dismiss pending roll if user manually changes level to a different unlocked slot count
  useEffect(() => {
    if (pendingRoll && pendingRoll.slots.length !== unlockedResketchCount) {
      setPendingRoll(null);
    }
  }, [pendingRoll, unlockedResketchCount]);

  // Cached exact probability outcomes for current card quality
  const outcomePool = useMemo(() => {
    if (!calc) return [];
    try {
      return calc.outcomes(cardQuality);
    } catch {
      return [];
    }
  }, [calc, cardQuality]);

  // Cost per resketch at current unlocked slot count
  const perResketchCost = useMemo(() => {
    if (!calc || unlockedResketchCount === 0) {
      return { item: BRUSH_CONFIG[cardQuality].name, count: 0, zenny: 0 };
    }
    return calc.costPerResketch(cardQuality, unlockedResketchCount);
  }, [calc, cardQuality, unlockedResketchCount]);

  // Inspect unlocked slots to determine next upgrade/sketch action
  const firstEmptyUnlockedIdx = useMemo(() => {
    for (let i = 0; i < unlockedResketchCount; i++) {
      if (!resketchSlots[i]?.effect || resketchSlots[i]?.value === '') return i;
    }
    return -1;
  }, [resketchSlots, unlockedResketchCount]);

  const emptyTotalCount = useMemo(
    () => resketchSlots.filter((s) => !s?.effect || s?.value === '').length,
    [resketchSlots],
  );

  const allUnlockedFilled = unlockedResketchCount > 0 && firstEmptyUnlockedIdx === -1;
  const canUpgradeNext = cardLevel < 10;
  const nextUnlockLevel =
    unlockedResketchCount < 5 ? SLOT_UNLOCK_LEVELS[unlockedResketchCount] : 10;
  const canSketchStep = firstEmptyUnlockedIdx !== -1 || canUpgradeNext;
  const canMaxAndSketchAll = cardLevel < 10 || emptyTotalCount > 0;

  const canAutoRollBetter =
    Boolean(calc) &&
    allUnlockedFilled &&
    canScore &&
    (chanceBetterPerResketch === null || chanceBetterPerResketch > 0);

  const captureSnapshotIfNeeded = () => {
    if (!hasSimulated) {
      const hasExistingCardState =
        cardLevel > 1 || resketchSlots.some((s) => Boolean(s?.effect) || s?.value !== '');
      if (hasExistingCardState) {
        setSnapshot({
          level: cardLevel,
          slots: resketchSlots.map((s) => ({ ...s })),
        });
      }
      setHasSimulated(true);
    }
  };

  const triggerRollPulse = () => {
    if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
    setIsRolling(true);
    rollTimerRef.current = window.setTimeout(() => {
      setIsRolling(false);
      rollTimerRef.current = null;
    }, 180);
  };

  const pushLog = (entry: Omit<RollLogEntry, 'id'>) => {
    const id = nextLogIdRef.current++;
    setRollHistory((prev) => [{ ...entry, id }, ...prev].slice(0, MAX_HISTORY_ENTRIES));
  };

  const recordPendingAsSkipped = (pending: PendingResketch) => {
    const sup = pending.slots.filter((s) => s.rollQuality === 'Superior').length;
    const epi = pending.slots.filter((s) => s.rollQuality === 'Epic').length;
    pushLog({
      kind: 'resketch',
      label:
        pending.batchAttempts > 1
          ? `Resketch #${pending.attemptNumber} (${pending.batchAttempts}× batch)`
          : `Resketch #${pending.attemptNumber}`,
      outcome: 'skipped',
      score: pending.newScore,
      delta:
        pending.newScore !== null && pending.oldScore !== null
          ? pending.newScore - pending.oldScore
          : null,
      brushes: pending.batchBrushes,
      zenny: pending.batchZenny,
      superiorCount: sup,
      epicCount: epi,
      summary: pending.slots
        .map((s) => `${s.effect.replace(' Attack', ' Atk').replace(msg('Elemental Critical Damage'), 'Elem Crit')} +${formatResketchValue(s.effect, s.value)}`)
        .join(', '),
    });
  };

  // ── Action 1: Upgrade & Sketch 1 slot (or sketch next empty unlocked slot) ──
  const handleUpgradeAndSketchOne = () => {
    if (outcomePool.length === 0 || !canSketchStep) return;
    if (pendingRoll) {
      recordPendingAsSkipped(pendingRoll);
      setPendingRoll(null);
    }
    captureSnapshotIfNeeded();

    const nextSlots = resketchSlots.map((s) => ({ ...s }));
    let targetLevel = cardLevel;
    let targetIdx: number;

    if (firstEmptyUnlockedIdx !== -1) {
      targetIdx = firstEmptyUnlockedIdx;
    } else {
      targetLevel = nextUnlockLevel;
      targetIdx = unlockedResketchCount; // newly unlocked slot
      const gained = Math.max(0, targetLevel - cardLevel);
      setSimStartLevel((prev) => (prev === null ? cardLevel : Math.min(prev, cardLevel)));
      setSimPeakLevel((prev) => (prev === null ? targetLevel : Math.max(prev, targetLevel)));
      setUpgradeLevelsGained((prev) => Math.min(9, prev + gained));
    }

    const rolled = rollSingleSlot(outcomePool);
    nextSlots[targetIdx] = { effect: rolled.effect, value: rolled.value };

    if (rolled.rollQuality === 'Superior') setSuperiorHits((c) => c + 1);
    else if (rolled.rollQuality === 'Epic') setEpicHits((c) => c + 1);
    setSlotsSketchedCount((c) => c + 1);

    const newUnlocked =
      targetLevel < 2 ? 0 : targetLevel < 4 ? 1 : targetLevel < 6 ? 2 : targetLevel < 8 ? 3 : targetLevel < 10 ? 4 : 5;
    const oldN = Math.max(1, unlockedResketchCount);
    const newN = Math.max(1, newUnlocked);
    const adjustedWeights: Record<string, number> =
      oldN === newN
        ? scoreWeights
        : Object.fromEntries(Object.entries(scoreWeights).map(([k, v]) => [k, (v * oldN) / newN]));
    const score = canScore ? scoreSlotSet(nextSlots.slice(0, newUnlocked), adjustedWeights) : null;
    if (score !== null) {
      setPeakScore((prev) => (prev === null ? score : Math.max(prev, score)));
    }

    pushLog({
      kind: 'sketch',
      label:
        targetLevel > cardLevel
          ? `Lv. ${targetLevel} · Slot #${targetIdx + 1}`
          : `Sketched Slot #${targetIdx + 1}`,
      outcome: 'applied',
      score,
      delta: null,
      brushes: 0,
      zenny: 0,
      superiorCount: rolled.rollQuality === 'Superior' ? 1 : 0,
      epicCount: rolled.rollQuality === 'Epic' ? 1 : 0,
      summary: `${rolled.effect} +${formatResketchValue(rolled.effect, rolled.value)} (${rolled.rollQuality})`,
    });

    triggerRollPulse();
    onApplyLevelAndSlots(targetLevel, nextSlots, [targetIdx]);
  };

  // ── Action 2: Upgrade to Lv. 10 & Sketch all empty slots ──
  const handleMaxAndSketchAll = () => {
    if (outcomePool.length === 0 || !canMaxAndSketchAll) return;
    if (pendingRoll) {
      recordPendingAsSkipped(pendingRoll);
      setPendingRoll(null);
    }
    captureSnapshotIfNeeded();

    const targetLevel = 10;
    if (targetLevel > cardLevel) {
      const gained = targetLevel - cardLevel;
      setSimStartLevel((prev) => (prev === null ? cardLevel : Math.min(prev, cardLevel)));
      setSimPeakLevel((prev) => (prev === null ? targetLevel : Math.max(prev, targetLevel)));
      setUpgradeLevelsGained((prev) => Math.min(9, prev + gained));
    }

    const nextSlots = resketchSlots.map((s) => ({ ...s }));
    const flashed: number[] = [];
    let sup = 0;
    let epi = 0;
    const rolledSummary: string[] = [];

    for (let i = 0; i < 5; i++) {
      if (!nextSlots[i]?.effect || nextSlots[i]?.value === '') {
        const rolled = rollSingleSlot(outcomePool);
        nextSlots[i] = { effect: rolled.effect, value: rolled.value };
        flashed.push(i);
        if (rolled.rollQuality === 'Superior') sup += 1;
        else if (rolled.rollQuality === 'Epic') epi += 1;
        rolledSummary.push(
          `#${i + 1} ${rolled.effect.replace(' Attack', ' Atk').replace(msg('Elemental Critical Damage'), 'Elem Crit')} +${formatResketchValue(rolled.effect, rolled.value)}`,
        );
      }
    }

    if (sup > 0) setSuperiorHits((c) => c + sup);
    if (epi > 0) setEpicHits((c) => c + epi);
    setSlotsSketchedCount((c) => c + flashed.length);

    const oldN = Math.max(1, unlockedResketchCount);
    const adjustedWeights: Record<string, number> =
      oldN === 5
        ? scoreWeights
        : Object.fromEntries(Object.entries(scoreWeights).map(([k, v]) => [k, (v * oldN) / 5]));
    const score = canScore ? scoreSlotSet(nextSlots.slice(0, 5), adjustedWeights) : null;
    if (score !== null) {
      setPeakScore((prev) => (prev === null ? score : Math.max(prev, score)));
    }

    pushLog({
      kind: 'sketch',
      label:
        cardLevel < 10
          ? `Lv. ${cardLevel} → 10 (${flashed.length} slot${flashed.length === 1 ? '' : 's'})`
          : `Sketched ${flashed.length} slot${flashed.length === 1 ? '' : 's'}`,
      outcome: 'applied',
      score,
      delta: null,
      brushes: 0,
      zenny: 0,
      superiorCount: sup,
      epicCount: epi,
      summary: rolledSummary.join(', '),
    });

    triggerRollPulse();
    onApplyLevelAndSlots(targetLevel, nextSlots, flashed);
  };

  // ── Action 3: Single Resketch ──
  const handleSingleResketch = () => {
    if (!calc || outcomePool.length === 0 || !allUnlockedFilled) return;
    if (pendingRoll) {
      recordPendingAsSkipped(pendingRoll);
    }
    captureSnapshotIfNeeded();

    const rolled = rollSlotSet(outcomePool, unlockedResketchCount);
    const nextAttempt = resketchCount + 1;
    const sup = rolled.filter((s) => s.rollQuality === 'Superior').length;
    const epi = rolled.filter((s) => s.rollQuality === 'Epic').length;

    const oldScore = canScore ? (currentScore ?? scoreSlotSet(resketchSlots.slice(0, unlockedResketchCount), scoreWeights)) : null;
    const newScore = canScore ? scoreSlotSet(rolled, scoreWeights) : null;
    const newPower = visagePower(
      {
        quality: cardQuality,
        level: cardLevel,
        randomEffects: rolled.map((s) => ({ effect: s.effect, value: s.value })),
      },
      wearerElement,
    ).power;

    setResketchCount(nextAttempt);
    setBrushesSpent((c) => c + perResketchCost.count);
    setResketchZennySpent((c) => c + perResketchCost.zenny);
    if (sup > 0) setSuperiorHits((c) => c + sup);
    if (epi > 0) setEpicHits((c) => c + epi);
    if (newScore !== null) {
      setPeakScore((prev) => (prev === null ? Math.max(oldScore ?? 0, newScore) : Math.max(prev, newScore)));
    }

    setPendingRoll({
      attemptNumber: nextAttempt,
      batchAttempts: 1,
      foundBetterInBatch: null,
      batchBrushes: perResketchCost.count,
      batchZenny: perResketchCost.zenny,
      slots: rolled,
      newScore,
      oldScore,
      newPower,
      oldPower: currentPower,
    });
    triggerRollPulse();
  };

  // ── Action 4: Roll Until Better (up to MAX_AUTO_ROLLS attempts) ──
  const handleRollUntilBetter = () => {
    if (!calc || !canAutoRollBetter) return;
    if (pendingRoll) {
      recordPendingAsSkipped(pendingRoll);
    }
    captureSnapshotIfNeeded();

    const oldScore =
      currentScore ?? scoreSlotSet(resketchSlots.slice(0, unlockedResketchCount), scoreWeights);

    const result = rollUntilBetter({
      calc,
      quality: cardQuality,
      unlockedSlots: unlockedResketchCount,
      currentScore: oldScore,
      scoreWeights,
      maxAttempts: MAX_AUTO_ROLLS,
    });

    const nextAttempt = resketchCount + result.attempts;
    const newPower = visagePower(
      {
        quality: cardQuality,
        level: cardLevel,
        randomEffects: result.chosenRoll.map((s) => ({ effect: s.effect, value: s.value })),
      },
      wearerElement,
    ).power;

    setResketchCount(nextAttempt);
    setBrushesSpent((c) => c + result.brushesSpent);
    setResketchZennySpent((c) => c + result.zennySpent);
    if (result.superiorHits > 0) setSuperiorHits((c) => c + result.superiorHits);
    if (result.epicHits > 0) setEpicHits((c) => c + result.epicHits);
    setPeakScore((prev) =>
      prev === null ? Math.max(oldScore, result.chosenScore) : Math.max(prev, result.chosenScore),
    );

    setPendingRoll({
      attemptNumber: nextAttempt,
      batchAttempts: result.attempts,
      foundBetterInBatch: result.foundBetter,
      batchBrushes: result.brushesSpent,
      batchZenny: result.zennySpent,
      slots: result.chosenRoll,
      newScore: result.chosenScore,
      oldScore,
      newPower,
      oldPower: currentPower,
    });
    triggerRollPulse();
  };

  // ── Keep New Roll ──
  const handleKeepNew = () => {
    if (!pendingRoll) return;
    const nextSlots = resketchSlots.map((s) => ({ ...s }));
    const flashed: number[] = [];
    pendingRoll.slots.forEach((rolled, idx) => {
      nextSlots[idx] = { effect: rolled.effect, value: rolled.value };
      flashed.push(idx);
    });

    const sup = pendingRoll.slots.filter((s) => s.rollQuality === 'Superior').length;
    const epi = pendingRoll.slots.filter((s) => s.rollQuality === 'Epic').length;
    pushLog({
      kind: 'resketch',
      label:
        pendingRoll.batchAttempts > 1
          ? `Resketch #${pendingRoll.attemptNumber} (${pendingRoll.batchAttempts}× batch)`
          : `Resketch #${pendingRoll.attemptNumber}`,
      outcome: 'kept',
      score: pendingRoll.newScore,
      delta:
        pendingRoll.newScore !== null && pendingRoll.oldScore !== null
          ? pendingRoll.newScore - pendingRoll.oldScore
          : null,
      brushes: pendingRoll.batchBrushes,
      zenny: pendingRoll.batchZenny,
      superiorCount: sup,
      epicCount: epi,
      summary: pendingRoll.slots
        .map((s) => `${s.effect.replace(' Attack', ' Atk').replace(msg('Elemental Critical Damage'), 'Elem Crit')} +${formatResketchValue(s.effect, s.value)}`)
        .join(', '),
    });

    setKeptCount((c) => c + 1);
    setPendingRoll(null);
    onApplyLevelAndSlots(cardLevel, nextSlots, flashed);
  };

  // ── Keep Current (Discard New Roll) ──
  const handleKeepCurrent = () => {
    if (!pendingRoll) return;
    recordPendingAsSkipped(pendingRoll);
    setPendingRoll(null);
  };

  // ── Restore Pre-Simulation Card ──
  const handleRestoreSnapshot = () => {
    if (!snapshot) return;
    const restored = snapshot;
    resetSimulatorState();
    onApplyLevelAndSlots(restored.level, restored.slots);
  };

  // Running upgrade cost calculation (exact at Lv. 1 → Lv. 10, clearly marked estimate for partial levels)
  const fullUpgradeCost = UPGRADE_TO_MAX_COSTS[cardQuality];
  const upgradeSpend = computeUpgradeSpend(cardQuality, upgradeLevelsGained, simStartLevel, simPeakLevel);
  const combinedTotalZenny = resketchZennySpent + upgradeSpend.zenny;
  const zennyPrefix = !upgradeSpend.isExact && upgradeSpend.zenny > 0 ? '~' : '';
  const expPrefix = !upgradeSpend.isExact && upgradeSpend.exp > 0 ? '~' : '';

  const brushCfg = BRUSH_CONFIG[cardQuality];

  const livePendingOldScore = useMemo(() => {
    if (!pendingRoll || !canScore) return null;
    return currentScore ?? scoreSlotSet(resketchSlots.slice(0, unlockedResketchCount), scoreWeights);
  }, [pendingRoll, canScore, currentScore, resketchSlots, unlockedResketchCount, scoreWeights]);

  const livePendingNewScore = useMemo(() => {
    if (!pendingRoll || !canScore) return null;
    return scoreSlotSet(pendingRoll.slots, scoreWeights);
  }, [pendingRoll, canScore, scoreWeights]);

  const livePendingNewPower = useMemo(() => {
    if (!pendingRoll) return currentPower;
    return visagePower(
      {
        quality: cardQuality,
        level: cardLevel,
        randomEffects: pendingRoll.slots.map((s) => ({ effect: s.effect, value: s.value })),
      },
      wearerElement,
    ).power;
  }, [pendingRoll, cardQuality, cardLevel, wearerElement, currentPower]);

  if (!calc || outcomePool.length === 0) return null;

  const pendingScoreDelta =
    pendingRoll && livePendingNewScore !== null && livePendingOldScore !== null
      ? livePendingNewScore - livePendingOldScore
      : null;
  const pendingPowerDelta = pendingRoll ? livePendingNewPower - currentPower : 0;
  const pendingIsBetter = pendingScoreDelta !== null && pendingScoreDelta > 1e-6;
  const pendingIsSame = pendingScoreDelta !== null && Math.abs(pendingScoreDelta) <= 1e-6;
  const pendingSuperiorCount = pendingRoll
    ? pendingRoll.slots.filter((s) => s.rollQuality === 'Superior').length
    : 0;
  const pendingEpicCount = pendingRoll
    ? pendingRoll.slots.filter((s) => s.rollQuality === 'Epic').length
    : 0;

  return (
    <div
      id="visage-resketch-simulator"
      className={cn(
        'scroll-mt-24 rounded-2xl border bg-gradient-to-br from-mh-slate-900/90 via-black/45 to-amber-950/20 p-3.5 sm:p-4 space-y-3.5 shadow-lg transition-all duration-300',
        isHighlighted
          ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_28px_rgba(245,158,11,0.35)]'
          : 'border-amber-500/25',
      )}
    >
      {/* ── Header Row ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300">
            <Dices size={14} className={cn(isRolling && 'animate-spin')} />
          </div>
          <h3 className="font-display text-xs sm:text-sm font-bold tracking-wide uppercase text-amber-200">
            {t('Upgrade & Resketch Simulator')}
          </h3>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-mh-slate-400">
            {t('Exact odds · 89% Rare / 10% Epic / 1% Superior')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {snapshot && (
            <button
              type="button"
              onClick={handleRestoreSnapshot}
              title={t('Revert card back to how it was before simulating')}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-semibold text-mh-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <Undo2 size={11} />
              <span>{t('Restore Card')}</span>
            </button>
          )}
          {hasSimulated && (
            <button
              type="button"
              onClick={onClearCard}
              title={t('Clear this card and reset running total')}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-[11px] font-semibold text-red-300 hover:text-red-200 transition-colors cursor-pointer"
            >
              <RotateCcw size={11} />
              <span>{t('Clear Card')}</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Always-Visible Running Total Resources Spent ── */}
      <div
        className={cn(
          'rounded-xl border p-3 space-y-2 transition-colors',
          hasSimulated
            ? 'bg-black/50 border-amber-500/30'
            : 'bg-black/30 border-white/10',
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">
            <Coins size={13} />
            <span>{t('Running Total Spent')}</span>
            {!upgradeSpend.isExact && upgradeSpend.zenny > 0 && (
              <span
                className="text-[9px] font-mono font-normal normal-case tracking-normal text-mh-slate-400"
                title={t('Full Lv. 1→10 upgrade is exact ({value} Zenny · {value2} EXP). Partial level upgrades are proportionally estimated.', { value: fullUpgradeCost.zenny.toLocaleString(), value2: fullUpgradeCost.exp.toLocaleString() })}
              >
                {t('(partial upgrade est.)')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
            {superiorHits > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-300 font-bold">
                {superiorHits}{t('× Superior (1%)')}
              </span>
            )}
            {epicHits > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 font-bold">
                {epicHits}{t('× Epic (10%)')}
              </span>
            )}
            {peakScore !== null && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                {t('Best Seen:')}{' '}{t(fmtScore(peakScore))}
              </span>
            )}
            {!hasSimulated && (
              <span className="text-mh-slate-500">{t('Updates as you upgrade, sketch & resketch')}</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {/* Brushes Spent */}
          <div className="p-2 rounded-lg bg-white/[0.04] border border-white/10 space-y-0.5">
            <span className="text-[10px] text-mh-slate-400 uppercase font-semibold block truncate">
              {t(pluralizeBrush(brushCfg.name, brushesSpent))}
            </span>
            <div className="flex items-center gap-1.5 font-mono text-sm sm:text-base font-black text-amber-300">
              <img src={brushCfg.icon} alt={t(brushCfg.name)} className="w-4 h-4 object-contain shrink-0" />
              <span>{t(brushesSpent.toLocaleString())}</span>
            </div>
          </div>

          {/* Total Zenny Spent (Upgrade + Resketch) */}
          <div className="p-2 rounded-lg bg-white/[0.04] border border-white/10 space-y-0.5">
            <span className="text-[10px] text-mh-slate-400 uppercase font-semibold block">
              {t('Total Zenny')}
            </span>
            <div className="flex items-center gap-1.5 font-mono text-sm sm:text-base font-black text-white">
              <img src={ZENNY_ICON} alt={t('Zenny')} className="w-4 h-4 object-contain shrink-0" />
              <span>
                {t(zennyPrefix)}
                {t(combinedTotalZenny.toLocaleString())}
              </span>
            </div>
            {(upgradeSpend.zenny > 0 || resketchZennySpent > 0) && (
              <span className="text-[9px] font-mono text-mh-slate-400 block truncate">
                {upgradeSpend.zenny > 0 && resketchZennySpent > 0
                  ? t('{zennyPrefix}{value} upg + {value2} roll', { zennyPrefix, value: upgradeSpend.zenny.toLocaleString(), value2: resketchZennySpent.toLocaleString() })
                  : upgradeSpend.zenny > 0
                    ? `${upgradeSpend.isExact ? 'Lv.1→10 exact' : `Lv.${simStartLevel}→${simPeakLevel} est.`}`
                    : 'Resketches'}
              </span>
            )}
          </div>

          {/* Upgrade EXP Spent */}
          <div className="p-2 rounded-lg bg-white/[0.04] border border-white/10 space-y-0.5">
            <span className="text-[10px] text-mh-slate-400 uppercase font-semibold block">
              {t('Upgrade EXP')}
            </span>
            <div className="font-mono text-sm sm:text-base font-black text-sky-300">
              {t(expPrefix)}
              {t(upgradeSpend.exp.toLocaleString())}
            </div>
            <span className="text-[9px] font-mono text-mh-slate-400 block truncate">
              {upgradeLevelsGained > 0 && simStartLevel !== null && simPeakLevel !== null
                ? t('Lv.{simStartLevel} → Lv.{simPeakLevel}', { simStartLevel, simPeakLevel })
                : t('Lv.1→10: {value} EXP', { value: fullUpgradeCost.exp.toLocaleString() })}
            </span>
          </div>

          {/* Resketch Attempts & Sketched Slots */}
          <div className="p-2 rounded-lg bg-white/[0.04] border border-white/10 space-y-0.5">
            <span className="text-[10px] text-mh-slate-400 uppercase font-semibold block">
              {t('Rolls Taken')}
            </span>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-sm sm:text-base font-black text-white">{resketchCount}</span>
              <span className="text-[10px] text-mh-slate-400">({keptCount}{' '}{t('kept)')}</span>
            </div>
            {slotsSketchedCount > 0 && (
              <span className="text-[9px] font-mono text-mh-slate-400 block">
                +{slotsSketchedCount}{' '}{t('initial sketch')}{slotsSketchedCount === 1 ? '' : 'es'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Action Controls ── */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Step-by-step Upgrade & Sketch */}
        {canSketchStep && (
          <button
            type="button"
            onClick={handleUpgradeAndSketchOne}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/50 text-sky-200 hover:text-white text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-sm"
          >
            <ArrowUpCircle size={14} className="text-sky-300 shrink-0" />
            <span>
              {firstEmptyUnlockedIdx !== -1
                ? t('Sketch Slot #{value}', { value: firstEmptyUnlockedIdx + 1 })
                : t('Upgrade to Lv. {nextUnlockLevel} & Sketch Slot #{value}', { nextUnlockLevel, value: unlockedResketchCount + 1 })}
            </span>
          </button>
        )}

        {/* Max Lv. 10 & Sketch All */}
        {canMaxAndSketchAll && (
          <button
            type="button"
            onClick={handleMaxAndSketchAll}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/50 text-purple-200 hover:text-white text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-sm"
          >
            <Sparkles size={14} className="text-purple-300 shrink-0" />
            <span>
              {cardLevel < 10
                ? t('Max Lv. 10 & Sketch All')
                : t('Sketch Remaining ({emptyTotalCount})', { emptyTotalCount })}
            </span>
          </button>
        )}

        {/* Primary Resketch Button */}
        <button
          type="button"
          onClick={handleSingleResketch}
          disabled={!allUnlockedFilled}
          title={
            allUnlockedFilled
              ? t('Reroll all {unlockedResketchCount} unlocked slot{value} ({count}× {item} + {value2} Zenny)', { unlockedResketchCount, value: unlockedResketchCount > 1 ? 's' : '', count: perResketchCost.count, item: perResketchCost.item, value2: perResketchCost.zenny.toLocaleString() })
              : t('Upgrade and sketch all unlocked slots first to resketch')
          }
          className={cn(
            'flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer',
            allUnlockedFilled
              ? 'bg-gradient-to-r from-amber-500/25 to-yellow-500/20 hover:from-amber-500/35 hover:to-yellow-500/30 border-amber-400/70 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.2)]'
              : 'bg-white/5 border-white/10 text-mh-slate-500 opacity-50 cursor-not-allowed',
          )}
        >
          <Dices size={15} className={cn('text-amber-300 shrink-0', isRolling && 'animate-spin')} />
          <span>{t('Resketch')}</span>
          {unlockedResketchCount > 0 && (
            <span className="flex items-center gap-1.5 pl-1.5 ml-0.5 border-l border-amber-300/30 font-mono text-[11px] text-amber-200">
              <span className="flex items-center gap-0.5">
                <img src={brushCfg.icon} alt="" className="w-3.5 h-3.5 object-contain" />
                {perResketchCost.count}
              </span>
              <span className="flex items-center gap-0.5 text-amber-300/90">
                <img src={ZENNY_ICON} alt="" className="w-3 h-3 object-contain" />
                {t(perResketchCost.zenny.toLocaleString())}
              </span>
            </span>
          )}
        </button>

        {/* Secondary: Roll Until Better */}
        {allUnlockedFilled && (
          <button
            type="button"
            onClick={handleRollUntilBetter}
            disabled={!canAutoRollBetter}
            title={
              !canScore
                ? t('Pick a weight preset first to score rolls')
                : chanceBetterPerResketch !== null && chanceBetterPerResketch <= 0
                  ? t('Your current set is already at maximum score for these weights')
                  : t('Automatically resketch (up to {MAX_AUTO_ROLLS} attempts) until a roll beats your current score', { MAX_AUTO_ROLLS })
            }
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer',
              canAutoRollBetter
                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/50 text-emerald-200 hover:text-white'
                : 'bg-white/5 border-white/10 text-mh-slate-500 opacity-50 cursor-not-allowed',
            )}
          >
            <FastForward size={13} className="text-emerald-300 shrink-0" />
            <span>{t('Roll Until Better')}</span>
            <span className="text-[10px] font-mono opacity-75">(≤{MAX_AUTO_ROLLS})</span>
          </button>
        )}
      </div>

      {!hasSimulated && (
        <p className="text-[11px] text-mh-slate-400 leading-relaxed">
          {t('Test your luck before spending real materials: upgrade the card to unlock & sketch random attributes, then resketch to see what rolls you get and how many')}{' '}{t(pluralizeBrush(brushCfg.name, 2))}{' '}{t('& Zenny it takes.')}
        </p>
      )}

      {/* ── Pending Resketch Comparison Tray (Keep Current vs Keep New) ── */}
      {pendingRoll && (
        <div
          className={cn(
            'rounded-xl border p-3.5 space-y-3 transition-all duration-200 animate-in fade-in zoom-in-95',
            pendingSuperiorCount > 0
              ? 'bg-gradient-to-br from-amber-950/60 via-mh-slate-900/90 to-amber-900/30 border-amber-400/70 shadow-[0_0_24px_rgba(245,158,11,0.22)]'
              : pendingIsBetter
                ? 'bg-gradient-to-br from-emerald-950/50 via-mh-slate-900/90 to-emerald-900/20 border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.16)]'
                : 'bg-black/50 border-white/15',
          )}
        >
          {/* Comparison Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-display font-bold uppercase tracking-wide text-white">
                {pendingRoll.batchAttempts > 1
                  ? pendingRoll.foundBetterInBatch
                    ? t('Better Roll Found in {batchAttempts} Attempt{value}!', { batchAttempts: pendingRoll.batchAttempts, value: pendingRoll.batchAttempts > 1 ? 's' : '' })
                    : t('Best Roll from {batchAttempts} Attempts', { batchAttempts: pendingRoll.batchAttempts })
                  : t('Resketch Roll #{attemptNumber}', { attemptNumber: pendingRoll.attemptNumber })}
              </span>

              {pendingScoreDelta !== null && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[11px] font-bold border',
                    pendingIsBetter
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : pendingIsSame
                        ? 'bg-white/10 border-white/20 text-mh-slate-200'
                        : 'bg-rose-500/15 border-rose-400/40 text-rose-300',
                  )}
                >
                  {pendingIsBetter ? (
                    <TrendingUp size={12} />
                  ) : !pendingIsSame ? (
                    <TrendingDown size={12} />
                  ) : null}
                  {pendingScoreDelta >= 0 ? '+' : ''}
                  {t(fmtScore(pendingScoreDelta))}{' '}{t('pts')}
                </span>
              )}

              {pendingPowerDelta !== 0 && (
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-md font-mono text-[11px] font-bold border',
                    pendingPowerDelta > 0
                      ? 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                      : 'bg-white/5 border-white/15 text-mh-slate-400',
                  )}
                >
                  {t('Power')}{' '}{pendingPowerDelta > 0 ? '+' : ''}
                  {pendingPowerDelta}
                </span>
              )}

              {pendingSuperiorCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 font-mono text-[10px] font-black uppercase shadow-[0_0_10px_rgba(251,191,36,0.5)]">
                  <Sparkles size={10} />
                  {pendingSuperiorCount}{t('× Superior (1%)')}
                </span>
              )}

              {pendingEpicCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/30 border border-purple-400/50 text-purple-200 font-mono text-[10px] font-bold uppercase">
                  {pendingEpicCount}{t('× Epic (10%)')}
                </span>
              )}
            </div>

            {pendingRoll.batchAttempts > 1 && (
              <span className="text-[10px] font-mono text-mh-slate-300">
                {t('Batch cost:')}{' '}{t(pendingRoll.batchBrushes.toLocaleString())} {t(pluralizeBrush(brushCfg.name, pendingRoll.batchBrushes))} ·{' '}
                {t(pendingRoll.batchZenny.toLocaleString())}{' '}{t('Zenny')}
              </span>
            )}
          </div>

          {pendingRoll.batchAttempts > 1 && pendingRoll.foundBetterInBatch === false && (
            <p className="text-[11px] text-amber-200/90 leading-snug">
              {t('None of the')}{' '}{pendingRoll.batchAttempts}{' '}{t('rolls beat your current set score (')}{t(fmtScore(pendingRoll.oldScore ?? 0))}{t('). Showing the highest-scoring roll from that batch below.')}
            </p>
          )}

          {/* Side-by-side Current vs New Slots */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Current Set */}
            <div className="rounded-xl bg-black/40 border border-white/10 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] border-b border-white/10 pb-1.5">
                <span className="font-bold text-mh-slate-300 uppercase tracking-wider">{t('Current Card')}</span>
                <div className="flex items-center gap-2 font-mono">
                  {livePendingOldScore !== null && (
                    <span className="text-white font-bold">{t(fmtScore(livePendingOldScore))} / 100</span>
                  )}
                  <span className="text-mh-slate-400">{t('Pwr')}{' '}{currentPower}</span>
                </div>
              </div>
              <div className="space-y-1">
                {resketchSlots.slice(0, unlockedResketchCount).map((slot, idx) => {
                  const desc =
                    slot.effect && slot.value !== ''
                      ? calc.describeSlot(cardQuality, slot.effect, slot.value)
                      : null;
                  const rq = (desc?.rollQuality as RollRarity | undefined) ?? null;
                  const theme = getRarityTheme(rq);
                  const counted = (customWeights[slot.effect] ?? 0) > 0;
                  return (
                    <div
                      key={idx}
                      className={cn(
                        'flex items-center justify-between gap-2 px-2 py-1 rounded-lg border text-[11px]',
                        theme.bg,
                        theme.border,
                        !counted && canScore && 'opacity-55',
                      )}
                    >
                      <span className="truncate font-semibold text-white">
                        <span className="text-mh-slate-500 font-mono mr-1.5">#{idx + 1}</span>
                        {t(slot.effect)}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono">
                        <span className={cn('font-bold', theme.text)}>
                          +{slot.value !== '' ? t(formatResketchValue(slot.effect, slot.value)) : '—'}
                        </span>
                        {rq && (
                          <span className={cn('text-[9px] px-1 py-0.2 rounded uppercase', theme.badge)}>
                            {t(rq[0])}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* New Rolled Set */}
            <div
              className={cn(
                'rounded-xl border p-2.5 space-y-2',
                pendingIsBetter
                  ? 'bg-emerald-950/35 border-emerald-400/50'
                  : 'bg-black/40 border-amber-500/30',
              )}
            >
              <div className="flex items-center justify-between text-[11px] border-b border-white/10 pb-1.5">
                <span className={cn('font-bold uppercase tracking-wider', pendingIsBetter ? 'text-emerald-300' : 'text-amber-300')}>
                  {t('New Roll #')}{pendingRoll.attemptNumber}
                </span>
                <div className="flex items-center gap-2 font-mono">
                  {livePendingNewScore !== null && (
                    <span className={cn('font-bold', pendingIsBetter ? 'text-emerald-300' : 'text-white')}>
                      {t(fmtScore(livePendingNewScore))} / 100
                    </span>
                  )}
                  <span className="text-mh-slate-300">{t('Pwr')}{' '}{livePendingNewPower}</span>
                </div>
              </div>
              <div className="space-y-1">
                {pendingRoll.slots.map((slot, idx) => {
                  const theme = getRarityTheme(slot.rollQuality);
                  const counted = (customWeights[slot.effect] ?? 0) > 0;
                  return (
                    <div
                      key={idx}
                      title={t('{effect} +{value} ({rollQuality} roll · {value2} exact slot chance)', { effect: slot.effect, value: formatResketchValue(slot.effect, slot.value), rollQuality: slot.rollQuality, value2: fmtChance(slot.probability) })}
                      className={cn(
                        'flex items-center justify-between gap-2 px-2 py-1 rounded-lg border text-[11px]',
                        theme.bg,
                        theme.border,
                        slot.rollQuality === 'Superior' && theme.glow,
                        !counted && canScore && 'opacity-60',
                      )}
                    >
                      <span className="truncate font-semibold text-white">
                        <span className="text-mh-slate-500 font-mono mr-1.5">#{idx + 1}</span>
                        {t(slot.effect)}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono">
                        <span className={cn('font-bold', theme.text)}>
                          +{t(formatResketchValue(slot.effect, slot.value))}
                        </span>
                        <span className={cn('text-[9px] px-1.5 py-0.2 rounded uppercase', theme.badge)}>
                          {t(slot.rollQuality)}
                        </span>
                        <span className="text-[9px] text-mh-slate-400 hidden sm:inline">
                          {t(fmtChance(slot.probability))}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Keep New / Keep Current / Resketch Again */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[10px] text-mh-slate-400">
              {t('Just like in-game, the brushes & Zenny are already spent either way.')}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleKeepCurrent}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-mh-slate-200 hover:text-white transition-colors cursor-pointer"
              >
                <X size={13} />
                <span>{t('Keep Current')}</span>
              </button>
              <button
                type="button"
                onClick={handleKeepNew}
                className={cn(
                  'flex items-center gap-1 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer',
                  pendingIsBetter
                    ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-300 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.4)]'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-100',
                )}
              >
                <Check size={14} strokeWidth={2.5} />
                <span>{t('Keep New Roll')}</span>
              </button>
              <button
                type="button"
                onClick={handleSingleResketch}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-xs font-bold text-amber-200 hover:text-white transition-colors cursor-pointer"
                title={t('Discard this roll and resketch again immediately')}
              >
                <Dices size={13} />
                <span>{t('Resketch Again')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Collapsible Roll History ── */}
      {rollHistory.length > 0 && (
        <div className="rounded-xl bg-black/40 border border-white/10 px-3 py-2">
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            className="flex items-center justify-between w-full text-[11px] font-semibold text-mh-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <History size={12} />
              <span>{t('Recent Simulated Rolls (')}{rollHistory.length})</span>
            </span>
            <ChevronDown
              size={13}
              className={cn('transition-transform duration-200', showHistory && 'rotate-180')}
            />
          </button>

          {showHistory && (
            <div className="mt-2 max-h-44 overflow-y-auto space-y-1 pr-1">
              {rollHistory.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-2 py-1 rounded-lg bg-white/[0.03] border border-white/5 text-[10px]"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono font-bold text-white shrink-0">{t(entry.label)}</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.2 rounded font-mono uppercase text-[9px] font-bold shrink-0',
                        entry.outcome === 'kept'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : entry.outcome === 'applied'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-white/10 text-mh-slate-400',
                      )}
                    >
                      {entry.outcome === 'applied' ? 'Sketched' : entry.outcome === 'kept' ? 'Kept' : 'Skipped'}
                    </span>
                    {entry.superiorCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-amber-300 font-bold shrink-0">
                        <Flame size={10} />
                        {entry.superiorCount}S
                      </span>
                    )}
                    <span className="text-mh-slate-400 truncate">{t(entry.summary)}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono shrink-0">
                    {entry.score !== null && (
                      <span className="text-white font-bold">{t(fmtScore(entry.score))}</span>
                    )}
                    {entry.delta !== null && (
                      <span className={cn(entry.delta > 0 ? 'text-emerald-300' : entry.delta < 0 ? 'text-rose-300' : 'text-mh-slate-400')}>
                        ({entry.delta >= 0 ? '+' : ''}
                        {t(fmtScore(entry.delta))})
                      </span>
                    )}
                    {entry.brushes > 0 && (
                      <span className="text-amber-300/80">
                        -{entry.brushes}b
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
