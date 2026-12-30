// ─────────────────────────────────────────────────────────────
// MealLadders — one row per meal skill (damage, damage taken, healing,
// part break) with its tiers left to right; the top tier is marked.
// Special meals (unique skills) get their own small row.
// ─────────────────────────────────────────────────────────────
import { Sword, Shield, HeartPulse, Hammer, Sparkles, Check, Lock } from 'lucide-react';
import { type DBMeal, MEAL_LADDERS, SKILL_LINE_CONFIG, mealUnlockShort, type MealSkillLine } from '../../data/schemas/meal';
import { MealIcon, UNLOCK_ICONS } from './MealCard';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const LINE_ICONS: Partial<Record<MealSkillLine, typeof Sword>> = {
  damage: Sword,
  damage_taken: Shield,
  healing: HeartPulse,
  part_break: Hammer,
  special: Sparkles,
};

function Rung({ meal, best, unlocked, isNext, onSelect }: { meal: DBMeal; best: boolean; unlocked: boolean; isNext: boolean; onSelect: (m: DBMeal) => void }) {
  const t = useT();
  const cfg = SKILL_LINE_CONFIG[meal.skill_line];
  const UnlockIcon = UNLOCK_ICONS[meal.unlock_type];
  return (
    <button
      type="button"
      onClick={() => onSelect(meal)}
      title={`${meal.name} — ${mealUnlockShort(meal)}`}
      className={cn(
        'relative flex w-full min-w-0 items-center gap-2 rounded-xl border bg-mh-slate-900/80 p-1.5 pr-2 text-left transition-all hover:bg-mh-slate-800',
        isNext
          ? 'border-emerald-400/70 ring-1 ring-emerald-400/30'
          : best
            ? 'border-mh-gold-500/70 ring-1 ring-mh-gold-500/30'
            : 'border-mh-slate-700 hover:border-mh-slate-600',
        !unlocked && !isNext && 'opacity-75',
      )}
    >
      <div className="relative shrink-0">
        <MealIcon src={meal.icon} name={meal.name} className={cn('h-9 w-9', !unlocked && 'grayscale-[50%]')} />
        <span
          className={cn(
            'absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full',
            unlocked ? 'bg-emerald-500 text-slate-950' : 'bg-mh-slate-800 text-mh-slate-400',
          )}
          title={unlocked ? 'Unlocked' : t('Not unlocked yet')}
        >
          {unlocked ? <Check size={10} strokeWidth={3} /> : <Lock size={9} />}
        </span>
      </div>
      {isNext && (
        <span className="absolute -top-2 right-2 rounded bg-emerald-500 px-1 text-[9px] font-black uppercase tracking-wide text-slate-950">{t('Next')}</span>
      )}
      <div className="min-w-0">
        <div className={cn('text-xs font-black leading-tight', cfg.text)}>
          {meal.skill_line === 'special' ? t(meal.skill_name) : `${cfg.sign}${meal.skill_value}%`}
        </div>
        <div className="truncate text-[11px] font-semibold text-mh-slate-200">{t(meal.name)}</div>
        <div className="flex items-center gap-1 truncate text-[10px] text-mh-slate-500">
          <UnlockIcon size={10} className="shrink-0" />
          <span className="truncate">{mealUnlockShort(meal, t)}</span>
        </div>
      </div>
    </button>
  );
}

interface MealLaddersProps {
  meals: DBMeal[];
  isUnlocked: (m: DBMeal) => boolean;
  /** Ids of the next meal to unlock on each ladder */
  nextIds: Set<string>;
  onSelect: (m: DBMeal) => void;
}

export default function MealLadders({ meals, isUnlocked, nextIds, onSelect }: MealLaddersProps) {
  const t = useT();
  const rows = [...MEAL_LADDERS, 'special' as const]
    .map((line) => ({
      line,
      meals: meals
        .filter((m) => m.skill_line === line)
        .sort((a, b) => (a.skill_value ?? 0) - (b.skill_value ?? 0) || a.sort_order - b.sort_order),
    }))
    .filter((r) => r.meals.length > 0);

  if (!rows.length) return null;

  return (
    <section className="rounded-2xl border border-mh-slate-800 bg-mh-slate-950/60 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--theme-accent)]">{t('Meal ladders')}</h2>
        <p className="text-[11px] text-mh-slate-500">{t('Ticked meals are unlocked. Recipes can be unlocked in any order; green marks the next upgrade on your best meal. Tap a meal for how to get it.')}</p>
      </div>
      <div className="space-y-2">
        {rows.map(({ line, meals: rungs }) => {
          const cfg = SKILL_LINE_CONFIG[line];
          const Icon = LINE_ICONS[line] ?? Sparkles;
          const top = line === 'special' ? null : rungs[rungs.length - 1];
          return (
            <div key={line} className="grid grid-cols-1 gap-2 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-center">
              <div className={cn('flex items-center gap-2 text-xs font-bold', cfg.text)}>
                <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg border', cfg.bg, cfg.border)}>
                  <Icon size={14} />
                </span>
                {t(cfg.label)}
              </div>
              <div className="grid min-w-0 grid-cols-2 gap-2 md:grid-cols-4">
                {rungs.map((m) => (
                  <div key={m.id} className="relative min-w-0">
                    <Rung meal={m} best={m === top} unlocked={isUnlocked(m)} isNext={nextIds.has(m.id)} onSelect={onSelect} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
