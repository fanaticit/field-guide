// ─────────────────────────────────────────────────────────────
// VisageTargetAttributesButton — "Target Attributes" button placed
// right next to Adventurer & Element pickers on Visage Sets.
// Opens the modal with separate Base Card (100%, on top) and
// Resketch (100%, below) target editors saved directly on the set.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sliders, X } from 'lucide-react';
import { WEIGHT_PRESETS, elementFromPresetId } from '../../lib/visageWeights';
import {
  resolveVisageTargetWeights,
  type VisageTargetWeights,
} from '../../lib/visageBuild';
import VisageTargetWeightsEditor from './VisageTargetWeightsEditor';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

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
  const t = useT();
  const [open, setOpen] = useState(false);

  const resolved = useMemo(
    () => resolveVisageTargetWeights(targetWeights, targetElement),
    [targetWeights, targetElement],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const activePresetElement = elementFromPresetId(resolved.presetId);
  const isCustomOrExplicit = Boolean(targetWeights);

  const shortSummary = useMemo(() => {
    if (resolved.presetId === 'custom') {
      const top = Object.entries(resolved.weights)
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1]);
      if (top.length === 0) return 'Custom';
      return `${top[0][0].replace(' Attack', '')} ${top[0][1]}%${top.length > 1 ? '+' : ''}`;
    }
    if (activePresetElement) return `${activePresetElement} 85%`;
    const found = WEIGHT_PRESETS.find((p) => p.id === resolved.presetId);
    return found ? found.label.replace(' (incl. Defense)', '') : 'Physical';
  }, [resolved, activePresetElement]);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        title={t('Target Attributes (Base 100% + Resketch 100%): {shortSummary}', { shortSummary })}
        className={cn(
          'flex items-center gap-1.5 rounded-lg border transition-all cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed',
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
          isCustomOrExplicit
            ? 'border-amber-500/50 bg-amber-500/10 text-amber-100 hover:border-amber-400'
            : 'border-[var(--border-subtle)] bg-black/30 text-mh-slate-300 hover:border-white/30 hover:text-white',
        )}
      >
        <Sliders size={12} className={isCustomOrExplicit ? 'text-amber-300 shrink-0' : 'text-mh-slate-400 shrink-0'} />
        <span className="font-semibold whitespace-nowrap">{t('Target Attributes')}</span>
        <span className="hidden sm:inline rounded bg-black/40 border border-white/10 px-1.5 py-0.2 text-[10px] font-bold text-amber-300">
          {t(shortSummary)}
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
              aria-label={t('Target Attributes')}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-mh-gold-500/40 bg-[#141824] p-4 sm:p-5 shadow-2xl space-y-4 text-white"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-400/40 shrink-0">
                    <Sliders size={16} />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      {t('Target Attributes')}
                    </h3>
                    <p className="text-xs text-mh-slate-400">
                      {t('Set separate 100% preferences for permanent Base Card rolls and Resketch slots.')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t('Close')}
                  className="p-1 rounded-lg text-mh-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <VisageTargetWeightsEditor
                targetWeights={targetWeights}
                targetElement={targetElement}
                onChange={onChange}
              />

              {/* Footer */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-mho-gold !px-4 !py-1.5 !text-xs cursor-pointer"
                >
                  {t('Done')}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
