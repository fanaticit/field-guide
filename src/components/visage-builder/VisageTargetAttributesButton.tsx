// ─────────────────────────────────────────────────────────────
// VisageTargetAttributesButton — "Target Attributes" button placed
// right next to the Adventurer & Element pickers on Visage Sets.
// Opens the "What stats are you aiming for?" presets & custom 0–100%
// weight sliders, saving directly onto the Visage Set.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, Sliders, X } from 'lucide-react';
import { useVisageCalculatorEngine } from '../../hooks/useVisageCalculatorData';
import { COMPARE_QUALITY } from '../../lib/visageCompare';
import { POWER_ELEMENTS, toPowerElement } from '../../lib/visagePower';
import {
  WEIGHT_PRESETS,
  elementFromPresetId,
  elementPresetId,
  elementWeights,
} from '../../lib/visageWeights';
import {
  defaultTargetWeightsForElement,
  resolveVisageTargetWeights,
  type VisageTargetWeights,
} from '../../lib/visageBuild';
import { ELEMENT_ICON_SRC } from '../ElementIcon';
import VisageStatIcon from './VisageStatIcon';
import { cn } from '../../lib/utils';

const totalShare = (w: Record<string, number>) =>
  Object.values(w).reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0);

interface Props {
  targetWeights: VisageTargetWeights | null;
  targetElement: string | null;
  onChange: (next: VisageTargetWeights | null) => void;
  disabled?: boolean;
  compact?: boolean;
}

export default function VisageTargetAttributesButton({
  targetWeights,
  targetElement,
  onChange,
  disabled = false,
  compact = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const { baseEffects, resketchDataset, isLoading: loadingCalc } = useVisageCalculatorEngine();

  const resolved = useMemo(
    () => resolveVisageTargetWeights(targetWeights, targetElement),
    [targetWeights, targetElement],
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
    for (const k of Object.keys(resolved.weights)) {
      if (!resketchSet.has(k)) baseSet.add(k);
    }

    return {
      resketchEffects: resketch,
      baseOnlyEffects: Array.from(baseSet).sort((a, b) => a.localeCompare(b)),
    };
  }, [resketchDataset, baseEffects, resolved.weights]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const activePresetElement = elementFromPresetId(resolved.presetId);
  const targetPowerEl = toPowerElement(targetElement);
  const isCustomOrExplicit = Boolean(targetWeights);

  const shortSummary = useMemo(() => {
    if (resolved.presetId === 'custom') {
      const top = Object.entries(resolved.weights)
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1]);
      if (top.length === 0) return 'Custom (0%)';
      return `${top[0][0].replace(' Attack', '')} ${top[0][1]}%${top.length > 1 ? '+' : ''}`;
    }
    if (activePresetElement) return `${activePresetElement} 85%`;
    const found = WEIGHT_PRESETS.find((p) => p.id === resolved.presetId);
    return found ? found.label.replace(' (incl. Defense)', '') : 'Physical';
  }, [resolved, activePresetElement]);

  const applyPreset = (presetId: string) => {
    const el = elementFromPresetId(presetId);
    const weights = el
      ? elementWeights(el)
      : { ...(WEIGHT_PRESETS.find((p) => p.id === presetId)?.weights ?? WEIGHT_PRESETS[0].weights) };
    onChange({ presetId, weights });
  };

  const setStatShare = (eff: string, val: number) => {
    const nextWeights = { ...resolved.weights, [eff]: val };
    if (val <= 0) delete nextWeights[eff];
    onChange({ presetId: 'custom', weights: nextWeights });
  };

  const handleResetDefault = () => {
    onChange(null);
  };

  const sum = totalShare(resolved.weights);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        title={`Target Attributes ("What stats are you aiming for?"): ${shortSummary}`}
        className={cn(
          'flex items-center gap-1.5 rounded-lg border transition-all cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed',
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
          isCustomOrExplicit
            ? 'border-amber-500/50 bg-amber-500/10 text-amber-100 hover:border-amber-400'
            : 'border-[var(--border-subtle)] bg-black/30 text-mh-slate-300 hover:border-white/30 hover:text-white',
        )}
      >
        <Sliders size={12} className={isCustomOrExplicit ? 'text-amber-300 shrink-0' : 'text-mh-slate-400 shrink-0'} />
        <span className="font-semibold whitespace-nowrap">Target Attributes</span>
        <span className="hidden sm:inline rounded bg-black/40 border border-white/10 px-1.5 py-0.2 text-[10px] font-bold text-amber-300">
          {shortSummary}
        </span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150"
            onMouseDown={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Target Attributes"
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-mh-gold-500/40 bg-[#141824] p-4 sm:p-5 shadow-2xl space-y-3.5 text-white"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-400/40 shrink-0">
                    <Sliders size={16} />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Target Attributes
                    </h3>
                    <p className="text-xs text-mh-slate-400">
                      What stats are you aiming for? Saved with this set and shared with the community.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="p-1 rounded-lg text-mh-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Presets + Single-Element Quick Picks */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-mh-slate-300">Presets &amp; Element Focus</span>
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                    title="Reset to automatic default based on the set's target element"
                  >
                    <RotateCcw size={11} />
                    <span>
                      Reset to Default ({targetPowerEl ? `${targetPowerEl} 85%` : 'Physical'})
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {WEIGHT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer',
                        resolved.presetId === preset.id
                          ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                          : 'bg-white/5 border-white/10 text-mh-slate-400 hover:text-white',
                      )}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {POWER_ELEMENTS.map((el) => {
                    const id = elementPresetId(el);
                    const active = resolved.presetId === id;
                    return (
                      <button
                        key={el}
                        type="button"
                        onClick={() => applyPreset(id)}
                        title={`${el} Attack 85%, Damage 5%, Defense 5%, Physical Attack 5%`}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer',
                          active
                            ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                            : 'bg-white/5 border-white/10 text-mh-slate-400 hover:text-white hover:border-white/25',
                        )}
                      >
                        <img src={ELEMENT_ICON_SRC[el.toLowerCase()]} alt={el} className="h-4 w-4 object-contain" />
                        <span>{el}</span>
                      </button>
                    );
                  })}
                </div>

                {activePresetElement && (
                  <p className="text-[11px] text-amber-200/90 leading-snug">
                    Default {activePresetElement} weights: {activePresetElement} Attack 85%, Damage 5%, Defense 5%, Physical Attack 5%.
                  </p>
                )}
              </div>

              {/* Custom 0–100% Weight Sliders */}
              <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                  <span className="text-mh-slate-400">
                    Split 100% across the attributes you want (0% = ignored).
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChange({ presetId: 'custom', weights: {} })}
                      disabled={sum === 0}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                    >
                      Zero all
                    </button>
                    <span
                      className={cn(
                        'font-mono font-bold px-2 py-0.5 rounded',
                        sum === 100 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300',
                      )}
                    >
                      {sum}% / 100%
                    </span>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={cn('h-full transition-all', sum === 100 ? 'bg-emerald-400' : 'bg-amber-400')}
                    style={{ width: `${Math.min(100, sum)}%` }}
                  />
                </div>

                {loadingCalc ? (
                  <p className="text-xs text-mh-slate-400 py-2">Loading attribute list…</p>
                ) : (
                  <div className="space-y-3">
                    {/* Resketch & Base Attributes */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 block">
                        Resketch &amp; Base Attributes
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        {resketchEffects.map((eff) => {
                          const current = resolved.weights[eff] ?? 0;
                          const maxForThis = Math.max(0, 100 - (sum - current));
                          return (
                            <div
                              key={eff}
                              className={cn(
                                'flex items-center justify-between gap-2 p-1.5 rounded-lg border',
                                current > 0
                                  ? 'bg-amber-500/10 border-amber-500/30'
                                  : 'bg-white/5 border-transparent',
                              )}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <VisageStatIcon effect={eff} size={22} box={16} />
                                <span
                                  className={cn(
                                    'truncate text-[11px]',
                                    current > 0 ? 'text-white font-semibold' : 'text-mh-slate-400',
                                  )}
                                  title={eff}
                                >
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
                                  className="w-16 accent-amber-400 cursor-pointer"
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

                    {/* Base-Only Attributes (Affinity, HP, Ultimate Charge Rate, etc.) */}
                    {baseOnlyEffects.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-white/10">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300/90 block">
                          Base Card Attributes
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                          {baseOnlyEffects.map((eff) => {
                            const current = resolved.weights[eff] ?? 0;
                            const maxForThis = Math.max(0, 100 - (sum - current));
                            return (
                              <div
                                key={eff}
                                className={cn(
                                  'flex items-center justify-between gap-2 p-1.5 rounded-lg border',
                                  current > 0
                                    ? 'bg-sky-500/15 border-sky-400/40'
                                    : 'bg-white/5 border-transparent',
                                )}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <VisageStatIcon effect={eff} size={22} box={16} />
                                  <span
                                    className={cn(
                                      'truncate text-[11px]',
                                      current > 0 ? 'text-white font-semibold' : 'text-mh-slate-400',
                                    )}
                                    title={eff}
                                  >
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
                                    className="w-16 accent-sky-400 cursor-pointer"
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

              {/* Footer */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-mh-slate-400">
                  Default: {defaultTargetWeightsForElement(targetElement).presetId.startsWith('element:')
                    ? `${targetPowerEl} 85%, Damage 5%, Defense 5%, Physical 5%`
                    : 'Physical Attack preset'}
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-mho-gold !px-4 !py-1.5 !text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
