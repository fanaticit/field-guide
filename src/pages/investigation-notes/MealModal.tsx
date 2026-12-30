// ─────────────────────────────────────────────────────────────
// MealModal — meal details: big art header, effects, meal skill,
// step-by-step unlock, ingredients / cost, video and notes.
// ─────────────────────────────────────────────────────────────
import { useEffect, type ReactNode } from 'react';
import { X, Heart, Zap, Utensils, Clock, ScrollText, Leaf, Sparkles, MapPin, ExternalLink, Info } from 'lucide-react';
import { type DBMeal, SKILL_LINE_CONFIG, UNLOCK_TYPE_CONFIG } from '../../data/schemas/meal';
import { MealIcon, MealSkillChip, MealUnlockToggle } from './MealCard';
import { getYouTubeEmbedUrl } from '../../lib/youtube';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

interface MealModalProps {
  meal: DBMeal | null;
  tier: { tier: number; of: number } | null;
  /** The next stronger meal on the same ladder, if any */
  next: DBMeal | null;
  onClose: () => void;
  onSelect: (m: DBMeal) => void;
  unlocked: boolean;
  onToggleUnlocked: () => void;
  /** The Send to Challenges button (rendered by the page) */
  challengeButton?: ReactNode;
}

function UnlockSteps({ meal }: { meal: DBMeal }) {
  const t = useT();
  if (meal.unlock_type === 'start') {
    return <p className="text-xs text-mh-slate-300">{t('You know this recipe from the start. Order it at the canteen.')}</p>;
  }
  const isConsume = meal.unlock_type === 'consume';
  const steps: ReactNode[] = isConsume
    ? [
        <>
          {t('Collect')}{' '}<strong className="text-white">{meal.unlock_count} {t(meal.unlock_item)}</strong>
          {meal.unlock_sources.length > 0 && t(' from any of the places below.')}
        </>,
        <>{t('Eat all')}{' '}{meal.unlock_count}{' '}{t('of them. The recipe unlocks when you reach the total.')}</>,
        <>{t('Order')}{' '}{t(meal.name)}{' '}{t('at the canteen.')}</>,
      ]
    : [
        <>
          {t('Get the')}{' '}<strong className="text-white">{t(meal.unlock_item ?? t('recipe scroll'))}</strong>
          {meal.unlock_sources.length > 0 && t(' from any of the sources below.')}
        </>,
        <>{t('Use the scroll to learn the recipe.')}</>,
        <>{t('Order')}{' '}{t(meal.name)}{' '}{t('at the canteen.')}</>,
      ];
  return (
    <div className="space-y-3">
      <ol className="space-y-1.5 text-xs text-mh-slate-300">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--theme-accent)]/20 text-[10px] font-black text-[var(--theme-accent)]">
              {i + 1}
            </span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
      {meal.unlock_sources.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-mh-slate-800 bg-black/30 p-2.5">
          {meal.unlock_item_icon && <img src={meal.unlock_item_icon} alt="" className="h-8 w-8 shrink-0 object-contain" />}
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-500">
              {isConsume ? t('Where to find {unlock_item}', { unlock_item: meal.unlock_item }) : t('Where to get the scroll')}
            </div>
            <ul className="mt-1 space-y-0.5 text-xs text-mh-slate-200">
              {meal.unlock_sources.map((s) => (
                <li key={s} className="flex items-start gap-1.5">
                  <MapPin size={11} className="mt-0.5 shrink-0 text-mh-gold-400" />
                  <span>{t(s)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function Panel({ icon: Icon, title, children }: { icon: typeof Info; title: string; children: ReactNode }) {
  const t = useT();
  return (
    <div className="space-y-2 rounded-xl border border-mh-slate-700 bg-mh-slate-900/60 p-4">
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mh-slate-400">
        <Icon size={13} className="text-mh-gold-400" />
        <span>{t(title)}</span>
      </div>
      {children}
    </div>
  );
}

export default function MealModal({ meal, tier, next, onClose, onSelect, unlocked, onToggleUnlocked, challengeButton }: MealModalProps) {
  const t = useT();
  useEffect(() => {
    if (!meal) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [meal, onClose]);

  if (!meal) return null;
  const cfg = SKILL_LINE_CONFIG[meal.skill_line];
  const embedUrl = meal.youtube_url ? getYouTubeEmbedUrl(meal.youtube_url) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={t(meal.name)}>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150" onClick={onClose} />

      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-mh-slate-700 bg-[#0f121a] shadow-2xl animate-in zoom-in-95 duration-150">
        {/* Art header */}
        <div className="relative h-52 w-full bg-mh-slate-900">
          {meal.image && <img src={meal.image} alt={t(meal.name)} className="h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-[#0f121a]" />
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close')}
            className="absolute right-3 top-3 rounded-lg bg-black/60 p-1.5 text-mh-slate-300 backdrop-blur-sm hover:bg-black/80 hover:text-white"
          >
            <X size={18} />
          </button>
          <div className="absolute bottom-0 left-0 right-0 flex items-end gap-3 px-5 pb-3">
            <div className="h-16 w-16 shrink-0 rounded-xl border border-mh-slate-600 bg-mh-slate-950/90 p-1 shadow-lg">
              <MealIcon src={meal.icon} name={meal.name} className="h-full w-full" />
            </div>
            <div className="min-w-0 pb-0.5">
              <h2 className="font-display text-xl font-black leading-tight text-white drop-shadow">{t(meal.name)}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <MealSkillChip meal={meal} />
                {tier && (
                  <span className="rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-bold text-mh-slate-300">
                    {t(cfg.label)}{' '}{t('tier')}{' '}{tier.tier}{' '}{t('of')}{' '}{tier.of}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
          {/* Your progress */}
          <div className="flex flex-wrap items-center gap-2">
            <MealUnlockToggle meal={meal} unlocked={unlocked} onToggle={onToggleUnlocked} size="md" />
            {challengeButton}
          </div>

          {/* Effects */}
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { icon: Heart, label: 'Health', value: `+${meal.health ?? 0}`, color: 'text-emerald-400' },
              { icon: Zap, label: 'Stamina', value: `+${meal.stamina ?? 0}`, color: 'text-amber-400' },
              { icon: Utensils, label: 'Satiety', value: `+${meal.satiety ?? 0}`, color: 'text-orange-300' },
              { icon: Clock, label: 'Duration', value: meal.duration_min != null ? `${meal.duration_min} min` : '–', color: 'text-sky-300' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-mh-slate-800 bg-mh-slate-900/70 px-2 py-2">
                <s.icon size={14} className={cn('mx-auto', s.color)} />
                <div className="mt-1 font-display text-sm font-bold text-white">{t(s.value)}</div>
                <div className="text-[10px] uppercase tracking-wider text-mh-slate-500">{t(s.label)}</div>
              </div>
            ))}
          </div>

          {meal.skill_line !== 'none' && (
            <Panel icon={Sparkles} title={t('Meal skill')}>
              <div className="flex items-start gap-2">
                {meal.skill_icon && <img src={meal.skill_icon} alt="" className="h-8 w-8 shrink-0 object-contain" />}
                <div className="text-xs">
                  <div className={cn('font-bold', cfg.text)}>{meal.skill_line === 'special' ? t(meal.skill_name) : `${cfg.label} ${cfg.sign}${meal.skill_value}%`}</div>
                  {meal.skill_description && <p className="mt-0.5 leading-relaxed text-mh-slate-300">{t(meal.skill_description)}</p>}
                </div>
              </div>
            </Panel>
          )}

          <Panel icon={meal.unlock_type === 'consume' ? Leaf : meal.unlock_type === 'scroll' ? ScrollText : Sparkles} title={t('How to unlock · {label}', { label: UNLOCK_TYPE_CONFIG[meal.unlock_type].label })}>
            <UnlockSteps meal={meal} />
          </Panel>

          <Panel icon={Utensils} title={meal.cost_type === 'research_points' ? t('Cost per meal') : t('Ingredients per meal')}>
            <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {meal.cost_items.map((c) => (
                <li key={c.name} className="flex items-center gap-2 rounded-lg border border-mh-slate-800 bg-black/30 px-2 py-1.5 text-xs">
                  {c.icon ? <img src={c.icon} alt="" className="h-7 w-7 object-contain" /> : <span className="h-7 w-7 rounded-md bg-mh-slate-800" />}
                  <span className="flex-1 text-mh-slate-200">{t(c.name)}</span>
                  <span className="font-bold text-white">×{t(c.count.toLocaleString())}</span>
                </li>
              ))}
            </ul>
          </Panel>

          {next && (
            <button
              type="button"
              onClick={() => onSelect(next)}
              className="flex w-full items-center gap-3 rounded-xl border border-mh-gold-500/40 bg-mh-gold-500/10 p-3 text-left transition-colors hover:bg-mh-gold-500/20"
            >
              <MealIcon src={next.icon} name={next.name} className="h-10 w-10 shrink-0" />
              <div className="min-w-0 flex-1 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-mh-gold-400">{t('Stronger meal')}</div>
                <div className="font-bold text-white">{t(next.name)}</div>
                <div className={cfg.text}>{`${cfg.label} ${cfg.sign}${next.skill_value}%`}</div>
              </div>
            </button>
          )}

          {meal.description && (
            <p className="text-xs italic leading-relaxed text-mh-slate-400">{t(meal.description)}</p>
          )}

          {embedUrl && (
            <Panel icon={ExternalLink} title={t('Video guide')}>
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-mh-slate-800 bg-black">
                <iframe
                  src={embedUrl}
                  title={t('{name} guide', { name: meal.name })}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>
            </Panel>
          )}

          {meal.notes && (
            <Panel icon={Info} title={t('Field Guide notes')}>
              <p className="whitespace-pre-line text-xs leading-relaxed text-mh-slate-300">{t(meal.notes)}</p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
