// ─────────────────────────────────────────────────────────────
// MealCard — grid card: the big meal art fills the top, the small
// icon sits over its bottom edge, then skill, stats, unlock and cost.
// Unlocked meals show in full colour; locked ones are dimmed.
// ─────────────────────────────────────────────────────────────
import { useState, type ReactNode } from 'react';
import { Utensils, ScrollText, Leaf, Sparkles, Heart, Zap, Check, Lock } from 'lucide-react';
import { type DBMeal, SKILL_LINE_CONFIG, mealSkillLabel, mealUnlockShort } from '../../data/schemas/meal';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

export const UNLOCK_ICONS = { start: Sparkles, scroll: ScrollText, consume: Leaf } as const;

export function MealIcon({ src, name, className }: { src: string | null; name: string; className?: string }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={cn('flex items-center justify-center rounded-xl border border-mh-slate-700 bg-mh-slate-900 text-mh-slate-500', className)}>
        <Utensils size={18} />
      </div>
    );
  }
  return <img src={src} alt={t(name)} loading="lazy" onError={() => setFailed(true)} className={cn('object-contain', className)} />;
}

export function MealSkillChip({ meal, className }: { meal: DBMeal; className?: string }) {
  const t = useT();
  const label = mealSkillLabel(meal, t);
  const cfg = SKILL_LINE_CONFIG[meal.skill_line];
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-bold', cfg.bg, cfg.text, cfg.border, className)}>
      {meal.skill_icon && <img src={meal.skill_icon} alt="" className="h-4 w-4 object-contain" />}
      {label ?? t('No meal skill')}
    </span>
  );
}

export function MealCost({ meal, compact = false }: { meal: DBMeal; compact?: boolean }) {
  const t = useT();
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
      {meal.cost_items.map((c) => (
        <span key={c.name} className="inline-flex items-center gap-1" title={`${c.name} x${c.count}`}>
          {c.icon && <img src={c.icon} alt="" className="h-4 w-4 object-contain" />}
          {compact && c.icon ? (
            <span>×{t(c.count.toLocaleString())}</span>
          ) : (
            <span>
              {t(c.name)} ×{t(c.count.toLocaleString())}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

/** "Unlocked" toggle. Meals known from the start are always unlocked and can't be toggled. */
export function MealUnlockToggle({
  meal,
  unlocked,
  onToggle,
  size = 'sm',
}: {
  meal: DBMeal;
  unlocked: boolean;
  onToggle: () => void;
  size?: 'sm' | 'md';
}) {
  const t = useT();
  const base = cn(
    'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border font-bold transition-colors',
    size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2 py-1 text-[11px]',
  );
  if (meal.unlock_type === 'start') {
    return (
      <span className={cn(base, 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300')} title={t('Every hunter knows this recipe')}>
        <Check size={12} />{' '}{t('Known from start')}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={unlocked}
      title={unlocked ? t('Click to mark as not unlocked') : t('Mark this recipe as unlocked')}
      className={cn(
        base,
        unlocked
          ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
          : 'border-mh-slate-600 bg-mh-slate-900/80 text-mh-slate-300 hover:border-emerald-500/50 hover:text-emerald-300',
      )}
    >
      {unlocked ? <Check size={12} /> : <Lock size={12} />}
      {unlocked ? 'Unlocked' : t('Mark unlocked')}
    </button>
  );
}

interface MealCardProps {
  meal: DBMeal;
  tier: { tier: number; of: number } | null;
  isBest: boolean;
  unlocked: boolean;
  /** The next meal to unlock on its ladder */
  isNext: boolean;
  onToggleUnlocked: () => void;
  /** The Send to Challenges button (rendered by the page) */
  challengeButton?: ReactNode;
  onClick: () => void;
}

export default function MealCard({ meal, tier, isBest, unlocked, isNext, onToggleUnlocked, challengeButton, onClick }: MealCardProps) {
  const t = useT();
  const [artFailed, setArtFailed] = useState(false);
  const UnlockIcon = UNLOCK_ICONS[meal.unlock_type];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      title={t('{name} — click for details', { name: meal.name })}
      className={cn(
        'group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-[#131622] text-left shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mh-gold-400',
        isBest ? 'border-mh-gold-500/60 hover:border-mh-gold-400' : unlocked ? 'border-emerald-500/30 hover:border-emerald-400/60' : 'border-mh-slate-800 hover:border-mh-slate-600',
      )}
    >
      {/* Meal art */}
      <div className="relative h-36 w-full bg-mh-slate-900">
        {meal.image && !artFailed ? (
          <img
            src={meal.image}
            alt=""
            loading="lazy"
            onError={() => setArtFailed(true)}
            className={cn(
              'h-full w-full object-cover object-center transition-all duration-500 group-hover:scale-105',
              !unlocked && 'opacity-60 grayscale-[60%] group-hover:opacity-90 group-hover:grayscale-0',
            )}
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#131622]" />

        <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
          {tier && (
            <span className="rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-mh-slate-200 backdrop-blur-sm">
              {t('Tier')}{' '}{tier.tier}/{tier.of}
            </span>
          )}
          {isNext && (
            <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-black text-slate-950 shadow-sm">{t('Next to unlock')}</span>
          )}
        </div>
        <div className="absolute left-2 top-2 flex items-center gap-1">
          {isBest && <span className="rounded-md bg-mh-gold-500 px-1.5 py-0.5 text-[10px] font-black text-slate-950 shadow-sm">{t('Best')}</span>}
          {unlocked ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-sm" title={t('Unlocked')}>
              <Check size={12} strokeWidth={3} />
            </span>
          ) : (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-mh-slate-300 backdrop-blur-sm" title={t('Not unlocked yet')}>
              <Lock size={11} />
            </span>
          )}
        </div>

        {/* Icon over the bottom edge */}
        <div className="absolute -bottom-6 left-3 h-14 w-14 rounded-xl border border-mh-slate-600 bg-mh-slate-950/90 p-1 shadow-lg">
          <MealIcon src={meal.icon} name={meal.name} className="h-full w-full" />
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 px-3 pb-3 pt-8">
        <h3 className="font-display text-sm font-bold leading-tight text-white">{t(meal.name)}</h3>
        <MealSkillChip meal={meal} className="self-start" />

        <div className="flex items-center gap-3 text-[11px] text-mh-slate-400">
          <span className="inline-flex items-center gap-1" title={t('Health')}>
            <Heart size={12} className="text-emerald-400" />+{meal.health ?? 0}
          </span>
          <span className="inline-flex items-center gap-1" title={t('Stamina')}>
            <Zap size={12} className="text-amber-400" />+{meal.stamina ?? 0}
          </span>
          {meal.duration_min != null && <span>{meal.duration_min}{' '}{t('min')}</span>}
        </div>

        <div className="space-y-1 border-t border-mh-slate-800 pt-2 text-[11px] text-mh-slate-300">
          <div className="flex items-start gap-1.5">
            <UnlockIcon size={12} className="mt-0.5 shrink-0 text-mh-gold-400" />
            <span className="line-clamp-2">{mealUnlockShort(meal, t)}</span>
          </div>
          <div className="text-mh-slate-400">
            <MealCost meal={meal} compact />
          </div>
        </div>

        {/* Actions */}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
          <MealUnlockToggle meal={meal} unlocked={unlocked} onToggle={onToggleUnlocked} />
          {challengeButton}
        </div>
      </div>
    </div>
  );
}
