// ─────────────────────────────────────────────────────────────
// VisageTargetWeightsEditor — Shared "What stats are you aiming for?"
// editor with two independent 100% budgets saved together in
// `target_weights` JSONB:
//   1. Base Card Attributes (100%, ON TOP — permanent roll preference)
//   2. Resketch Attributes (100%, BELOW — resketch slot targets)
// Used by both VisageTargetAttributesButton (modal) and the bottom of
// VisageAutoMatchPanel ("Match My Cards").
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import { useVisageCalculatorEngine } from '../../hooks/useVisageCalculatorData';
import { COMPARE_QUALITY } from '../../lib/visageCompare';
import { POWER_ELEMENTS, toPowerElement } from '../../lib/visagePower';
import {
  BASE_WEIGHT_PRESETS,
  WEIGHT_PRESETS,
  elementFromPresetId,
  elementPresetId,
  elementWeights,
} from '../../lib/visageWeights';
import {
  resolveVisageTargetWeights,
  type VisageTargetWeights,
} from '../../lib/visageBuild';
import { ELEMENT_ICON_SRC } from '../ElementIcon';
import VisageStatIcon from './VisageStatIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const totalShare = (w: Record<string, number>) =>
  Object.values(w).reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0);

const FALLBACK_BASE_EFFECTS = ['Elemental damage', 'Affinity', 'Ultimate Charge Rate'];

interface Props {
  targetWeights: VisageTargetWeights | null;
  targetElement: string | null;
  onChange: (next: VisageTargetWeights | null) => void;
  /** When true, sliders start collapsed behind a "Customize Weights" button (used inline in Match My Cards). */
  collapsibleSliders?: boolean;
}

export default function VisageTargetWeightsEditor({
  targetWeights,
  targetElement,
  onChange,
  collapsibleSliders = false,
}: Props) {
  const t = useT();
  const { baseEffects, resketchDataset, isLoading: loadingCalc } = useVisageCalculatorEngine();
  const [slidersOpen, setSlidersOpen] = useState(!collapsibleSliders);

  const resolved = useMemo(
    () => resolveVisageTargetWeights(targetWeights, targetElement),
    [targetWeights, targetElement],
  );

  const { baseEffectList, resketchEffectList } = useMemo(() => {
    const baseSet = new Set<string>();
    for (const bp of baseEffects) {
      for (const e of bp.effects) {
        if (e.effect) baseSet.add(e.effect);
      }
    }
    if (baseSet.size === 0) {
      for (const f of FALLBACK_BASE_EFFECTS) baseSet.add(f);
    }
    for (const k of Object.keys(resolved.baseWeights)) baseSet.add(k);

    const pool = resketchDataset[COMPARE_QUALITY]?.pool ?? [];
    const resketch = Array.from(new Set(pool.map((p) => p.effect)));
    for (const k of Object.keys(resolved.weights)) {
      if (!resketch.includes(k)) resketch.push(k);
    }

    return {
      baseEffectList: Array.from(baseSet),
      resketchEffectList: resketch,
    };
  }, [baseEffects, resketchDataset, resolved.baseWeights, resolved.weights]);

  const activePresetElement = elementFromPresetId(resolved.presetId);
  const targetPowerEl = toPowerElement(targetElement);
  const baseSum = totalShare(resolved.baseWeights);
  const resketchSum = totalShare(resolved.weights);

  const updateWeights = (patch: Partial<VisageTargetWeights>) => {
    onChange({
      presetId: patch.presetId ?? resolved.presetId,
      weights: patch.weights ?? resolved.weights,
      basePresetId: patch.basePresetId ?? resolved.basePresetId,
      baseWeights: patch.baseWeights ?? resolved.baseWeights,
    });
  };

  const applyBasePreset = (basePresetId: string) => {
    const found = BASE_WEIGHT_PRESETS.find((p) => p.id === basePresetId);
    if (!found) return;
    updateWeights({ basePresetId: found.id, baseWeights: { ...found.weights } });
  };

  const setBaseShare = (eff: string, val: number) => {
    const next = { ...resolved.baseWeights, [eff]: val };
    if (val <= 0) delete next[eff];
    updateWeights({ basePresetId: 'custom', baseWeights: next });
  };

  const applyResketchPreset = (presetId: string) => {
    const el = elementFromPresetId(presetId);
    const weights = el
      ? elementWeights(el)
      : { ...(WEIGHT_PRESETS.find((p) => p.id === presetId)?.weights ?? WEIGHT_PRESETS[0].weights) };
    updateWeights({ presetId, weights });
  };

  const setResketchShare = (eff: string, val: number) => {
    const next = { ...resolved.weights, [eff]: val };
    if (val <= 0) delete next[eff];
    updateWeights({ presetId: 'custom', weights: next });
  };

  return (
    <div className="space-y-3">
      {/* Header controls row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-mh-slate-200">{t('What stats are you aiming for?')}</span>
          <span className="text-[10px] text-mh-slate-400">
            {t('(Saved with set & shared with community)')}
          </span>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {targetWeights && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
              title={t('Reset both Base and Resketch weights to automatic defaults for this set\'s target element')}
            >
              <RotateCcw size={11} />
              <span>{t('Reset Default (')}{targetPowerEl ? t(targetPowerEl) : 'Physical'})</span>
            </button>
          )}
          {collapsibleSliders && (
            <button
              type="button"
              onClick={() => setSlidersOpen((s) => !s)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              <Sliders size={12} />
              <span>{slidersOpen ? t('Hide Sliders') : t('Customize Sliders')}</span>
            </button>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          1. BASE CARD ATTRIBUTES (ON TOP — Separate 100% Budget)
         ═══════════════════════════════════════════════════════ */}
      <div className="rounded-xl border border-sky-400/30 bg-sky-950/20 p-2.5 sm:p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300 block">
              {t('1. Base Card Attributes (100% Preference)')}
            </span>
            <span className="text-[10px] text-mh-slate-400">
              {t('Permanent base rolls — used first when Auto Matching your cards from My Cards.')}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {slidersOpen && (
              <button
                type="button"
                onClick={() => updateWeights({ basePresetId: 'custom', baseWeights: {} })}
                disabled={baseSum === 0}
                className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              >
                {t('Zero all')}
              </button>
            )}
            <span
              className={cn(
                'font-mono text-[10px] font-bold px-2 py-0.5 rounded',
                baseSum === 100 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-sky-500/15 text-sky-300',
              )}
            >
              {baseSum}% / 100%
            </span>
          </div>
        </div>

        {/* Base Quick-Set Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {BASE_WEIGHT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyBasePreset(preset.id)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer',
                resolved.basePresetId === preset.id
                  ? 'bg-sky-500/25 border-sky-400/70 text-sky-100 shadow-[0_0_8px_rgba(56,189,248,0.2)]'
                  : 'bg-white/5 border-white/10 text-mh-slate-300 hover:text-white hover:border-white/25',
              )}
            >
              {t(preset.label)}
            </button>
          ))}
        </div>

        {/* Base Sliders */}
        {slidersOpen && (
          <div className="space-y-2 pt-1.5 border-t border-white/10">
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={cn('h-full transition-all', baseSum === 100 ? 'bg-emerald-400' : 'bg-sky-400')}
                style={{ width: `${Math.min(100, baseSum)}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {baseEffectList.map((eff) => {
                const current = resolved.baseWeights[eff] ?? 0;
                const maxForThis = Math.max(0, 100 - (baseSum - current));
                return (
                  <div
                    key={eff}
                    className={cn(
                      'flex items-center justify-between gap-2 p-1.5 rounded-lg border',
                      current > 0 ? 'bg-sky-500/15 border-sky-400/40' : 'bg-black/30 border-transparent',
                    )}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <VisageStatIcon effect={eff} size={22} box={16} />
                      <span
                        className={cn(
                          'truncate text-[11px]',
                          current > 0 ? 'text-white font-semibold' : 'text-mh-slate-400',
                        )}
                        title={t(eff)}
                      >
                        {t(eff)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setBaseShare(eff, 0)}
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
                        onChange={(e) => setBaseShare(eff, Number(e.target.value))}
                        className="w-16 accent-sky-400 cursor-pointer"
                      />
                      <span className="w-8 text-right font-mono text-[10px] font-bold text-sky-300 tabular-nums">
                        {current}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setBaseShare(eff, maxForThis)}
                        disabled={current >= maxForThis}
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      >
                        {t('Max')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════
          2. RESKETCH ATTRIBUTES (BELOW — Separate 100% Budget)
         ═══════════════════════════════════════════════════════ */}
      <div className="rounded-xl border border-amber-500/25 bg-black/35 p-2.5 sm:p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 block">
              {t('2. Resketch Slot Attributes (100% Preference)')}
            </span>
            <span className="text-[10px] text-mh-slate-400">
              {t('Unlocked resketch rolls — default is Element 85%, Damage 5%, Defense 5%, Physical 5%.')}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {slidersOpen && (
              <button
                type="button"
                onClick={() => updateWeights({ presetId: 'custom', weights: {} })}
                disabled={resketchSum === 0}
                className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              >
                {t('Zero all')}
              </button>
            )}
            <span
              className={cn(
                'font-mono text-[10px] font-bold px-2 py-0.5 rounded',
                resketchSum === 100 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300',
              )}
            >
              {resketchSum}% / 100%
            </span>
          </div>
        </div>

        {/* Resketch Playstyle Quick-Set Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {WEIGHT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyResketchPreset(preset.id)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer',
                resolved.presetId === preset.id
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                  : 'bg-white/5 border-white/10 text-mh-slate-300 hover:text-white hover:border-white/25',
              )}
            >
              {t(preset.label)}
            </button>
          ))}
        </div>

        {/* Single-Element Focus Quick-Sets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {POWER_ELEMENTS.map((el) => {
            const id = elementPresetId(el);
            const active = resolved.presetId === id;
            return (
              <button
                key={el}
                type="button"
                onClick={() => applyResketchPreset(id)}
                title={t('{el} Attack 85%, Damage 5%, Defense 5%, Physical Attack 5%', { el })}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                    : 'bg-white/5 border-white/10 text-mh-slate-300 hover:text-white hover:border-white/25',
                )}
              >
                <img src={ELEMENT_ICON_SRC[el.toLowerCase()]} alt={t(el)} className="h-3.5 w-3.5 object-contain" />
                <span>{t(el)}</span>
              </button>
            );
          })}
        </div>

        {activePresetElement && (
          <p className="text-[10px] text-amber-200/85 leading-snug">
            {t(activePresetElement)}{' '}{t('preset:')}{' '}{t(activePresetElement)}{' '}{t('Attack 85%, Damage 5%, Defense 5%, Physical Attack 5%.')}
          </p>
        )}

        {/* Resketch Sliders */}
        {slidersOpen && (
          <div className="space-y-2 pt-1.5 border-t border-white/10">
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={cn('h-full transition-all', resketchSum === 100 ? 'bg-emerald-400' : 'bg-amber-400')}
                style={{ width: `${Math.min(100, resketchSum)}%` }}
              />
            </div>

            {loadingCalc ? (
              <p className="text-xs text-mh-slate-400 py-1">{t('Loading attribute list…')}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {resketchEffectList.map((eff) => {
                  const current = resolved.weights[eff] ?? 0;
                  const maxForThis = Math.max(0, 100 - (resketchSum - current));
                  return (
                    <div
                      key={eff}
                      className={cn(
                        'flex items-center justify-between gap-2 p-1.5 rounded-lg border',
                        current > 0
                          ? 'bg-amber-500/10 border-amber-500/30'
                          : 'bg-black/30 border-transparent',
                      )}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <VisageStatIcon effect={eff} size={22} box={16} />
                        <span
                          className={cn(
                            'truncate text-[11px]',
                            current > 0 ? 'text-white font-semibold' : 'text-mh-slate-400',
                          )}
                          title={t(eff)}
                        >
                          {t(eff)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setResketchShare(eff, 0)}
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
                          onChange={(e) => setResketchShare(eff, Number(e.target.value))}
                          className="w-16 accent-amber-400 cursor-pointer"
                        />
                        <span className="w-8 text-right font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                          {current}%
                        </span>
                        <button
                          type="button"
                          onClick={() => setResketchShare(eff, maxForThis)}
                          disabled={current >= maxForThis}
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                        >
                          {t('Max')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
