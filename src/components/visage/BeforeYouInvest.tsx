// ─────────────────────────────────────────────────────────────
// BeforeYouInvest — on Check my Card: should this card get your Zenny, EXP and
// brushes? Puts the base verdict next to what levelling and resketching it
// would cost, so the hunter can decide before spending anything.
//
//   • Good base (High-Tier / Must Keep): lock it in the game, then level it.
//   • Fixed base (Elder cards): only your best copy is worth it.
//   • Decent base: use it at Lv 1 if a set needs it, don't level it.
//   • Low base: don't spend on it; leave it for Visage Meld's Quick Add.
//
// Level costs are the game's exact Lv 1 → 10 totals; from a higher level the
// rest is estimated (shown with "about"), the same as the Resketch Simulator.
// ─────────────────────────────────────────────────────────────
import { Coins, Lock, Sparkles, TrendingUp } from 'lucide-react';
import type { BaseVerdictKind } from '../../lib/visageBaseVerdict';
import { SLOT_UNLOCK_LEVELS, UPGRADE_TO_MAX_COSTS, type SimQuality } from '../../lib/visageSimulator';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

export interface BeforeYouInvestProps {
  quality: SimQuality;
  level: number;
  /** Base verdict (null: base effects not entered yet) */
  verdict: { kind: BaseVerdictKind; shortLabel: string } | null;
  /** Resketch odds for the current slots (null: slots not filled) */
  resketch: { chanceBetter: number; attempts: number; brushes: number | null } | null;
  /** Cost of one resketch with all 5 slots open (at Lv 10) */
  resketchAtMax: { item: string; count: number; zenny: number } | null;
  brushIcon: string;
}

const ADVICE: Record<BaseVerdictKind, { title: string; body: string; style: string; icon: 'lock' | 'up' | 'meld' }> = {
  must_keep: {
    title: msg('Worth investing'),
    body: 'Lock it in the game first so Quick Add can’t take it, then level it.',
    style: 'border-amber-400/60 bg-amber-500/10 text-amber-100',
    icon: 'lock',
  },
  high: {
    title: msg('Worth investing'),
    body: 'Lock it in the game first so Quick Add can’t take it, then level it.',
    style: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100',
    icon: 'lock',
  },
  fixed: {
    title: msg('Invest in your best copy only'),
    body: 'Every copy has the same base effects, so level the one with the best resketch slots and lock it.',
    style: 'border-amber-400/50 bg-amber-500/10 text-amber-100',
    icon: 'up',
  },
  mid: {
    title: msg('Use it at Lv 1, don’t level it'),
    body: 'If one of your sets needs it, assign it to that adventurer and leave it at Lv 1. Swap it out when a better copy turns up.',
    style: 'border-sky-500/40 bg-sky-500/10 text-sky-100',
    icon: 'up',
  },
  low: {
    title: msg('Don’t invest'),
    body: 'The base effects are low and can never be changed. Leave it for Visage Meld’s Quick Add.',
    style: 'border-white/15 bg-black/30 text-mh-slate-200',
    icon: 'meld',
  },
};

const fmt = (n: number) => Math.round(n).toLocaleString();
const pct = (p: number) => (p < 0.001 ? '<0.1%' : `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%`);

export default function BeforeYouInvest({ quality, level, verdict, resketch, resketchAtMax, brushIcon }: BeforeYouInvestProps) {
  const t = useT();
  const full = UPGRADE_TO_MAX_COSTS[quality];
  const lvl = Math.min(10, Math.max(1, level));
  const stepsLeft = 10 - lvl;
  const exact = lvl === 1;
  const zennyToMax = (full.zenny * stepsLeft) / 9;
  const expToMax = (full.exp * stepsLeft) / 9;
  const slotsToCome = SLOT_UNLOCK_LEVELS.filter((l) => l > lvl).length;
  const advice = verdict ? ADVICE[verdict.kind] : null;
  const notWorthLevelling = verdict?.kind === 'low' || verdict?.kind === 'mid';

  return (
    <div
      className={cn('rounded-2xl border p-3 sm:p-4 space-y-2.5', advice?.style ?? 'border-white/10 bg-black/30 text-mh-slate-200')}
      data-before-invest={verdict?.kind ?? 'none'}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-mh-gold-400">{t('Before you invest')}</span>
        {advice ? (
          <span className="flex items-center gap-1.5 font-display text-sm font-bold">
            {advice.icon === 'lock' ? <Lock size={14} /> : advice.icon === 'up' ? <TrendingUp size={14} /> : <Sparkles size={14} />}
            {t(advice.title)}
          </span>
        ) : (
          <span className="text-xs text-mh-slate-400">{t('Enter the base effects to see if this card is worth your materials.')}</span>
        )}
        {verdict && <span className="text-[10px] text-mh-slate-400">({t(verdict.shortLabel)})</span>}
      </div>

      {advice && <p className="text-xs leading-relaxed opacity-90">{t(advice.body)}</p>}

      <div className="grid gap-2 sm:grid-cols-2 text-[11px]">
        {/* Levelling */}
        <div className={cn('rounded-xl border border-white/10 bg-black/30 p-2 space-y-0.5', notWorthLevelling && stepsLeft > 0 && 'opacity-70')}>
          <p className="flex items-center gap-1.5 font-bold text-white">
            <Coins size={12} className="text-amber-300" />{' '}{t('Levelling')}
          </p>
          {stepsLeft === 0 ? (
            <p className="text-mh-slate-300">{t('Already Lv 10: all 5 resketch slots are open.')}</p>
          ) : (
            <>
              <p className="text-mh-slate-300">
                {t('Lv')}{' '}{lvl} → 10: {exact ? '' : t('about ')}
                <span className="font-mono font-bold text-white">{t(fmt(zennyToMax))}</span>{' '}{t('Zenny ·')}{' '}
                <span className="font-mono font-bold text-white">{t(fmt(expToMax))}</span>{' '}{t('EXP')}
              </p>
              <p className="text-mh-slate-400">
                {t('Opens')}{' '}{slotsToCome}{' '}{t('more resketch slot')}{slotsToCome === 1 ? '' : 's'}{' '}{t('(at Lv')}{' '}
                {t(SLOT_UNLOCK_LEVELS.filter((l) => l > lvl).join(', '))}).
              </p>
            </>
          )}
        </div>

        {/* Resketching */}
        <div className={cn('rounded-xl border border-white/10 bg-black/30 p-2 space-y-0.5', notWorthLevelling && 'opacity-70')}>
          <p className="flex items-center gap-1.5 font-bold text-white">
            <img src={brushIcon} alt="" className="h-3.5 w-3.5" />{' '}{t('Resketching')}
          </p>
          {resketch ? (
            <p className="text-mh-slate-300">
              {t('A resketch beats your slots')}{' '}<span className="font-mono font-bold text-white">{t(pct(resketch.chanceBetter))}</span>{' '}{t('of the time')}
              {Number.isFinite(resketch.attempts) && (
                <>
                  {t(': about')}{' '}<span className="font-mono font-bold text-white">{t(fmt(resketch.attempts))}</span>{' '}{t('tries')}
                  {resketch.brushes !== null && Number.isFinite(resketch.brushes) && (
                    <>
                      {' '}
                      (~<span className="font-mono font-bold text-white">{t(fmt(resketch.brushes))}</span>{' '}{t('brushes)')}
                    </>
                  )}
                </>
              )}
              .
            </p>
          ) : (
            <p className="text-mh-slate-400">{t('Fill in the resketch slots to see the odds of beating them.')}</p>
          )}
          {resketchAtMax && resketchAtMax.count > 0 && (
            <p className="text-mh-slate-400">
              {t('At Lv 10 each resketch costs')}{' '}{resketchAtMax.count}× {t(resketchAtMax.item)} + {t(fmt(resketchAtMax.zenny))}{' '}{t('Zenny.')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
