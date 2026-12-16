// ─────────────────────────────────────────────────────────────
// Scan a card — the visitor drops / pastes / picks a screenshot of a visage card from the
// game; it is read on their device (visageScanOcr) and matched to the real card data
// (visageScan). They check what was read, then fill the checker with it.
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, Dices, ImageUp, Loader2, RotateCcw, ScanLine, ShieldCheck, X } from 'lucide-react';
import type { DBVisage } from '../../data/schemas/visage';
import { getInkConfig, VISAGE_RARITY_CONFIG, type VisageRarity } from '../../data/schemas/visage';
import { useVisageBaseEffects, useVisageResketchPool } from '../../hooks/useVisageCalculatorData';
import { useAdminSkills } from '../../hooks/useAdminSkills';
import { parseVisageScan, mergeOcrLines, type ScanResult } from '../../lib/visageScan';
import { readScreenshot, releaseScanReader } from '../../lib/visageScanOcr';
import VisageIcon from '../../components/visage/VisageIcon';
import BaseVerdictBanner from '../../components/visage/BaseVerdictBanner';
import { getBaseVerdict, BRUSH_NAMES } from '../../lib/visageBaseVerdict';
import { InkIconComponent } from './VisageCard';
import { cn } from '../../lib/utils';

/** What the checker is filled with. */
export interface ScanApply {
  card: DBVisage;
  /** The card's own ink value */
  ink: string | null;
  quality: 'Rare' | 'Epic' | 'Superior';
  level: number | null;
  base: Array<{ effect: string; tier: number | '' }>;
  slots: Array<{ effect: string; value: number }>;
}

/** How a resketch compares with the scanned slots (worked out by the checker) */
export interface ScanResketchOdds {
  /** Chance one resketch beats the current slots (0-1) */
  chanceBetter: number;
  /** Resketches needed on average to beat it */
  attempts: number;
  brush: string;
  /** Which stat weights it was judged with, e.g. "Physical Attack" */
  weightsLabel: string;
}

type Phase = 'pick' | 'reading' | 'result' | 'error';

const normInk = (ink: string) => {
  const k = ink.toLowerCase();
  return k === 'fire' ? 'flames' : k === 'ice' ? 'frost' : k;
};

export function ScanCardButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Read a card from a game screenshot"
      className={cn(
        'w-full flex items-center justify-center gap-2 rounded-xl border border-mh-gold-500/50 bg-mh-gold-500/10 px-3 py-2 text-xs font-bold text-mh-gold-300 hover:bg-mh-gold-500/20 hover:text-mh-gold-200 transition-colors',
        className,
      )}
    >
      <ScanLine size={15} />
      Scan a card from a screenshot
    </button>
  );
}

export default function VisageScanModal({
  open,
  onClose,
  visages,
  onApply,
  analyse,
}: {
  open: boolean;
  onClose: () => void;
  visages: DBVisage[];
  onApply: (scan: ScanApply) => void;
  /** Resketch odds for the scanned card, when its slots were read */
  analyse?: (scan: ScanApply) => ScanResketchOdds | null;
}) {
  const { data: baseEffects = [] } = useVisageBaseEffects();
  const { data: resketchPool = [] } = useVisageResketchPool();
  const { data: setSkills = [] } = useAdminSkills({ isSetBonus: true, isActive: true });
  // Ink → its set bonus texts, so the ink can be told from "[ 2-Piece Set ] …" lines
  const inkBonuses = useMemo(() => {
    const out: Record<string, string> = {};
    for (const sk of setSkills) {
      const m = sk.name.match(/ink of\s+(\w+)/i);
      const ink = m ? normInk(m[1]) : /tempest/i.test(sk.name) ? 'kushala_daoras_tempest' : null;
      if (ink) out[ink] = (sk.set_thresholds ?? []).map((t) => t.description ?? '').join(' ');
    }
    return out;
  }, [setSkills]);
  const [phase, setPhase] = useState<Phase>('pick');
  const [stage, setStage] = useState<'loading' | 'reading'>('loading');
  const [progress, setProgress] = useState(0);
  const [pass, setPass] = useState<1 | 2>(1);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setPhase('pick');
    setResult(null);
    setError(null);
    setProgress(0);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
  }, []);

  const close = useCallback(() => {
    if (phase === 'reading') return;
    reset();
    onClose();
  }, [phase, reset, onClose]);

  // Free the reader when the window closes
  useEffect(() => {
    if (!open) void releaseScanReader();
  }, [open]);

  const scan = useCallback(
    async (file: File | Blob) => {
      if (!file.type.startsWith('image/')) {
        setError('That isn’t an image. Use a screenshot (PNG or JPG).');
        setPhase('error');
        return;
      }
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(file);
      });
      setPhase('reading');
      setError(null);
      setStage('loading');
      setProgress(0);
      setPass(1);
      try {
        const onProgress = (s: 'loading' | 'reading', p: number) => {
          setStage(s);
          setProgress(p);
        };
        const data = {
          visages: visages.map((v) => ({ id: v.id, name: v.name, ink_types: v.ink_types, base_effect_pools: v.base_effect_pools ?? null })),
          baseEffects,
          resketchPool,
          inkBonuses,
        };
        const first = await readScreenshot(file, onProgress, 'light');
        let r = parseVisageScan(first.lines, first.width, data);
        // Anything unsure: read again tuned for text on gold (e.g. the card popup's title) and combine
        const unsure =
          !r.card || !r.cardSure || !r.inkSure || r.base.length === 0 || r.base.some((b) => b.tier === null) || r.slots.some((s) => !s.valid);
        if (unsure) {
          setPass(2);
          const second = await readScreenshot(file, onProgress, 'gold');
          r = parseVisageScan(mergeOcrLines(first.lines, second.lines), first.width, data);
        }
        setResult(r);
        setPhase('result');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Couldn’t read that screenshot.');
        setPhase('error');
      }
    },
    [visages, baseEffects, resketchPool, inkBonuses],
  );

  // Paste a screenshot straight in (Ctrl/Cmd + V)
  useEffect(() => {
    if (!open || phase === 'reading') return;
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
      const file = item?.getAsFile();
      if (file) {
        e.preventDefault();
        void scan(file);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, phase, scan, close]);

  // Base effect verdict, once the card and every base effect were read and matched
  const verdict = useMemo(() => {
    if (!result?.card || result.base.length === 0 || result.base.some((b) => b.tier === null)) return null;
    const v = visages.find((x) => x.id === result.card!.id);
    const poolId = v?.base_effect_pools?.[result.quality.toLowerCase() as 'rare' | 'epic' | 'superior'];
    if (!poolId) return null;
    return getBaseVerdict(
      result.base.map((b) => ({
        effect: b.effect,
        tier: b.tier!,
        maxTier: Math.max(b.tier!, ...baseEffects.filter((e) => e.pool_id === poolId && e.effect === b.effect).map((e) => e.tier)),
      })),
      BRUSH_NAMES[result.quality],
    );
  }, [result, visages, baseEffects]);

  // What "Fill in the checker" would set (also used for the resketch odds)
  const scanApply = useMemo<ScanApply | null>(() => {
    if (!result?.card) return null;
    const v = visages.find((x) => x.id === result.card!.id);
    if (!v) return null;
    const ink = result.ink ? v.ink_types.find((i) => normInk(i) === result.ink) ?? result.ink : null;
    return {
      card: v,
      ink,
      quality: result.quality,
      level: result.level,
      base: result.base.map((b) => ({ effect: b.effect, tier: b.tier ?? '' })),
      slots: result.slots.map((s) => ({ effect: s.effect, value: s.value })),
    };
  }, [result, visages]);

  // Chance of a better resketch, once slots were read (and all of them check out)
  const odds = useMemo(() => {
    if (!scanApply || !analyse || !result || result.slots.length === 0 || result.slots.some((s) => !s.valid)) return null;
    try {
      return analyse(scanApply);
    } catch {
      return null;
    }
  }, [scanApply, analyse, result]);

  if (!open) return null;

  const card = result?.card ? visages.find((v) => v.id === result.card!.id) ?? null : null;
  const cardInk = card && result?.ink ? card.ink_types.find((i) => normInk(i) === result.ink) ?? result.ink : result?.ink ?? null;
  const inkCfg = cardInk ? getInkConfig(cardInk) : null;
  const rarity = (result?.quality.toLowerCase() ?? 'superior') as VisageRarity;

  const apply = () => {
    if (!scanApply) return;
    onApply(scanApply);
    reset();
    onClose();
  };

  const pct = Math.round(progress * 100);

  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scan a card"
        onDragOver={(e) => {
          e.preventDefault();
          if (phase !== 'reading') setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f && phase !== 'reading') void scan(f);
        }}
        className="mho-panel-deep relative w-full max-w-2xl max-h-[92vh] overflow-y-auto p-4 sm:p-5 space-y-4 text-white shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <ScanLine size={22} className="mt-0.5 shrink-0 text-mh-gold-400" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold">Scan a card</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-300/90">
              <ShieldCheck size={12} /> Read on your device: the screenshot is never uploaded.
            </p>
          </div>
          <button type="button" onClick={close} disabled={phase === 'reading'} className="text-[var(--text-secondary)] hover:text-white disabled:opacity-40" title="Close">
            <X size={18} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void scan(f);
          }}
        />

        {(phase === 'pick' || phase === 'error') && (
          <>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={cn(
                'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors',
                dragging ? 'border-mh-gold-400 bg-mh-gold-500/10' : 'border-white/20 bg-black/30 hover:border-mh-gold-500/60 hover:bg-black/40',
              )}
            >
              <ImageUp size={28} className="text-mh-gold-400" />
              <span className="text-sm font-bold">Choose a screenshot</span>
              <span className="text-[11px] text-[var(--text-secondary)]">…or drop it here, or paste it (Ctrl/⌘ + V)</span>
            </button>

            {error && (
              <p className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            {/* How to get the best result */}
            <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">For the best result</p>
              <img
                src="/images/scan/scan-example-upgrade.webp"
                alt="Example: the card's Upgrade screen in the game"
                loading="lazy"
                className="w-full rounded-lg border border-white/10"
              />
              <ol className="list-decimal space-y-1 pl-4 text-[11px] text-mh-slate-300">
                <li>
                  In the game open <strong className="text-white">Visage</strong>, tap the card, then{' '}
                  <strong className="text-white">Upgrade</strong>: it shows the name, level and every effect clearly. The
                  card’s details screen (where you equip it) and the card popup (e.g. after a hunt or from the
                  shop) work just as well.
                </li>
                <li>Take a normal full-screen screenshot: no need to crop it.</li>
                <li>Choose, drop or paste it above, check what was read, then fill in the checker.</li>
              </ol>
              <p className="text-[10px] text-mh-slate-500">
                The adventurer loadout screen only shows the big card’s base effects, not its resketch slots. The first
                scan downloads the reader (about 9 MB); after that it’s quick.
              </p>
            </div>
          </>
        )}

        {phase === 'reading' && (
          <div className="flex flex-col items-center gap-3 py-6">
            {preview && <img src={preview} alt="" className="max-h-40 rounded-lg border border-white/10 opacity-60" />}
            <p className="flex items-center gap-2 text-sm font-semibold text-mh-slate-200">
              <Loader2 size={16} className="animate-spin text-mh-gold-400" />
              {pass === 2 ? 'Taking a closer look…' : stage === 'loading' ? 'Loading the reader…' : `Reading the card… ${pct}%`}
            </p>
            <div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-mh-gold-400 transition-all" style={{ width: `${stage === 'loading' ? Math.max(5, pct * 0.3) : 30 + pct * 0.7}%` }} />
            </div>
          </div>
        )}

        {phase === 'result' && result && (
          <div
            className="space-y-3"
            data-scan-result=""
            data-scan-card={card?.name ?? ''}
            data-scan-ink={cardInk ?? ''}
            data-scan-quality={result.quality}
            data-scan-level={result.level ?? ''}
          >
            <div className="flex flex-col sm:flex-row gap-3">
              {preview && <img src={preview} alt="Your screenshot" className="sm:w-56 w-full rounded-lg border border-white/10 object-contain self-start" />}

              <div className="min-w-0 flex-1 space-y-2.5">
                {/* Card */}
                {card ? (
                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5">
                    <VisageIcon visage={card} rarity={rarity} className="h-12 w-12 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold">{card.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span className={cn('rounded border px-1.5 py-0.5', VISAGE_RARITY_CONFIG[rarity].badgeClass)}>
                          {result.quality}{!result.qualitySure && ' ?'}
                        </span>
                        <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-mh-slate-200">
                          Lv {result.level ?? '?'}
                        </span>
                        {inkCfg && (
                          <span className={cn('inline-flex items-center gap-1 rounded border px-1.5 py-0.5', inkCfg.bg, inkCfg.border, inkCfg.text)}>
                            <InkIconComponent iconName={inkCfg.iconName} size={10} />
                            {inkCfg.shortName}{!result.inkSure && ' ?'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    Couldn’t tell which card this is{result.cardText ? ` (read “${result.cardText}”)` : ''}. Try the Upgrade
                    screen, or pick the card yourself.
                  </p>
                )}

                {/* Base effects */}
                <div>
                  <p className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                    Base effects
                    {verdict && (
                      <span className={cn('rounded border px-1.5 py-0.5 text-[9px] normal-case tracking-normal', verdict.badgeStyle)}>
                        {verdict.shortLabel}
                      </span>
                    )}
                  </p>
                  {result.base.length === 0 ? (
                    <p className="text-[11px] text-mh-slate-500">None found</p>
                  ) : (
                    <ul className="space-y-0.5">
                      {result.base.map((b, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs" data-scan-base={`${b.effect}|${b.tier ?? '?'}`}>
                          {b.tier ? <Check size={12} className="shrink-0 text-emerald-400" /> : <AlertTriangle size={12} className="shrink-0 text-amber-400" />}
                          <span className="text-mh-slate-200">{b.effect}</span>
                          <span className="font-mono text-mh-slate-400">+{b.value}%</span>
                          {b.tier ? (
                            <span className="ml-auto rounded bg-white/10 px-1.5 text-[10px] font-bold text-mh-slate-200">Tier {b.tier}</span>
                          ) : (
                            <span className="ml-auto text-[10px] text-amber-300">check</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Resketch slots */}
                {result.layout !== 'loadout' && (
                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">Resketch slots</p>
                    {result.slots.length === 0 ? (
                      <p className="text-[11px] text-mh-slate-500">{(result.level ?? 0) < 2 ? 'None yet (unlock at Lv 2)' : 'None found'}</p>
                    ) : (
                      <ul className="space-y-0.5">
                        {result.slots.map((s, i) => (
                          <li key={i} className="flex items-center gap-2 text-xs" data-scan-slot={`${s.effect}|${s.value}${s.valid ? '' : '?'}`}>
                            {s.valid ? <Check size={12} className="shrink-0 text-emerald-400" /> : <AlertTriangle size={12} className="shrink-0 text-amber-400" />}
                            <span className="text-mh-slate-200">{s.effect}</span>
                            <span className="font-mono text-mh-slate-400">
                              +{s.value}
                              {/(Damage)$/.test(s.effect) ? '%' : ''}
                            </span>
                            {!s.valid && <span className="ml-auto text-[10px] text-amber-300">check</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Resketch slots read: how likely a resketch beats them, and what the checker adds */}
            {result.slots.length > 0 && (
              <div className="flex items-start gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-100">
                <Dices size={15} className="mt-0.5 shrink-0 text-sky-300" />
                <div className="space-y-0.5">
                  {odds && (
                    <p className="font-semibold">
                      {odds.chanceBetter <= 0
                        ? `No resketch beats these slots for a ${odds.weightsLabel} build: they're as good as it gets.`
                        : `About ${odds.chanceBetter >= 0.1 ? Math.round(odds.chanceBetter * 100) : (odds.chanceBetter * 100).toFixed(1)}% of resketches would beat these slots for a ${odds.weightsLabel} build (around ${Math.ceil(odds.attempts).toLocaleString()} ${odds.brush} attempt${Math.ceil(odds.attempts) === 1 ? '' : 's'} on average).`}
                    </p>
                  )}
                  <p className="opacity-90">
                    <strong>Fill in the checker</strong> to see more options, such as other stat weights and each slot’s roll, and pick which
                    adventurer this card is for to find out its power level.
                  </p>
                </div>
              </div>
            )}

            {/* Is this copy worth keeping? (the same verdict as Check My Card) */}
            {verdict && <BaseVerdictBanner verdict={verdict} />}

            {result.notes.length > 0 && (
              <ul className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
                {result.notes.map((n, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-400" /> {n}
                  </li>
                ))}
              </ul>
            )}

            <p className="text-center text-[10px] text-mh-slate-500">
              One card at a time: scanning again or filling in the checker replaces this card.
            </p>

            <div className="flex gap-2">
              <button type="button" onClick={reset} className="btn-mho-panel flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold">
                <RotateCcw size={13} /> Scan a different card
              </button>
              <button
                type="button"
                onClick={apply}
                disabled={!card}
                className="btn-mho-gold flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold disabled:opacity-50"
              >
                <Check size={13} /> Fill in the checker
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
