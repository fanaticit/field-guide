// ─────────────────────────────────────────────────────────────
// /meals — pre-rendered guide to every canteen meal in Monster
// Hunter Outlanders: how to unlock each recipe, meal ladders,
// buffs, stats, costs, and FAQs. Built from public.meals at build
// time so a new import updates the page automatically.
// ─────────────────────────────────────────────────────────────
import { Link, useLoaderData } from '../i18n/router';
import type { MetaArgs } from '../i18n/router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ExternalLink, MapPin, ScrollText, Leaf, Sparkles } from 'lucide-react';
import { publicData, type MealPageEntry, type MealsPage } from '../seo/publicData';
import { PAGES } from '../seo/pages';
import { breadcrumbJsonLd, buildMeta } from '../seo/meta';
import { absoluteUrl, canonicalPath } from '../seo/site';
import {
  MEAL_LADDERS,
  SKILL_LINE_CONFIG,
  UNLOCK_TYPE_CONFIG,
  mealSkillLabel,
  mealTier,
  mealUnlockShort,
  type MealSkillLine,
} from '../data/schemas/meal';
import ReferenceShell, { DataTable, Section } from '../components/reference/ReferenceShell';
import { useT } from '../i18n/useT';

const page = PAGES.meals;

const LINE_ORDER: Record<MealSkillLine, number> = {
  damage: 0,
  damage_taken: 1,
  healing: 2,
  part_break: 3,
  special: 4,
  none: 5,
};

async function load(): Promise<MealsPage> {
  return publicData().mealsGuide();
}

export async function loader() {
  return load();
}

export async function clientLoader() {
  return load();
}

// ── Wording helpers (all derived from the data) ──────────────

const list = (items: string[]) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const cleanSource = (s: string) => s.replace(/\s*\([A-Z0-9_]+\)$/, '').trim();

function rpPerPercent(m: MealPageEntry): number | null {
  if (m.cost_type !== 'research_points' || m.research_points == null || !m.skill_value) return null;
  return Math.round((m.research_points / m.skill_value) * 10) / 10;
}

function costText(m: MealPageEntry): string {
  if (m.cost_type === 'research_points' && m.research_points != null) {
    return `${m.research_points.toLocaleString('en-GB')} Research Points`;
  }
  if (m.cost_items.length > 0) {
    return m.cost_items.map((c) => `${c.name} ×${c.count.toLocaleString('en-GB')}`).join(', ');
  }
  return '–';
}

function buffText(m: MealPageEntry): string {
  if (m.skill_line === 'none') return 'No meal skill';
  if (m.skill_line === 'special') {
    return m.skill_description ? `${m.skill_name}: ${m.skill_description}` : (m.skill_name ?? 'Special skill');
  }
  return mealSkillLabel(m) ?? 'No meal skill';
}

function statsText(m: MealPageEntry): string {
  const parts: string[] = [];
  if (m.health != null) parts.push(`Health +${m.health}`);
  if (m.stamina != null) parts.push(`Stamina +${m.stamina}`);
  if (m.satiety != null) parts.push(`Satiety +${m.satiety}`);
  if (m.duration_min != null) parts.push(`${m.duration_min} min`);
  return parts.join(', ');
}

function unlockAnswer(m: MealPageEntry): string {
  const sources = m.unlock_sources.map(cleanSource).filter(Boolean);
  let how: string;
  if (m.unlock_type === 'start') {
    how = `${m.name} is known from the start and can be ordered at the canteen immediately.`;
  } else if (m.unlock_type === 'consume') {
    const what = `${m.unlock_count ?? ''} ${m.unlock_item ?? 'ingredient'}`.trim();
    how = `To unlock ${m.name} in Monster Hunter Outlanders, collect and eat ${what}. Once you reach the total, the recipe unlocks permanently.${
      sources.length ? ` Where to find ${m.unlock_item ?? 'it'}: ${sources.join('; ')}.` : ''
    }`;
  } else {
    const scroll = m.unlock_item ?? 'its recipe scroll';
    how = `To unlock ${m.name} in Monster Hunter Outlanders, obtain and use the ${scroll}.${
      sources.length ? ` Source: ${sources.join('; ')}.` : ''
    }`;
  }
  const effect = m.skill_line === 'none' ? statsText(m) : `${buffText(m)} (${statsText(m)})`;
  return `${how} Effect: ${effect}. Cost to order: ${costText(m)}.`;
}

function sortMealsForDisplay(meals: MealPageEntry[]): MealPageEntry[] {
  return meals
    .slice()
    .sort(
      (a, b) =>
        LINE_ORDER[a.skill_line] - LINE_ORDER[b.skill_line] ||
        (b.skill_value ?? 0) - (a.skill_value ?? 0) ||
        a.sort_order - b.sort_order,
    );
}

function buildFaqs(meals: MealPageEntry[]): { q: string; a: string }[] {
  const startMeals = meals.filter((m) => m.unlock_type === 'start');
  const consumeMeals = meals.filter((m) => m.unlock_type === 'consume');
  const scrollMeals = meals.filter((m) => m.unlock_type === 'scroll');

  const bestByLine = MEAL_LADDERS.map((line) => {
    const top = meals
      .filter((m) => m.skill_line === line)
      .sort((a, b) => (b.skill_value ?? 0) - (a.skill_value ?? 0))[0];
    return top ? `${SKILL_LINE_CONFIG[line].label}: ${top.name} (${mealSkillLabel(top)})` : null;
  }).filter((x): x is string => Boolean(x));

  const specialMeals = meals.filter((m) => m.skill_line === 'special');
  const rpMeals = meals.filter((m) => m.cost_type === 'research_points');
  const ingMeals = meals.filter((m) => m.cost_type === 'ingredients');
  const bestRpValue = rpMeals
    .map((m) => ({ m, v: rpPerPercent(m) }))
    .filter((x): x is { m: MealPageEntry; v: number } => x.v != null)
    .sort((a, b) => a.v - b.v)[0];

  const durations = [...new Set(meals.map((m) => m.duration_min).filter((d): d is number => d != null))];
  const healths = meals.map((m) => m.health).filter((h): h is number => h != null);
  const staminas = meals.map((m) => m.stamina).filter((s): s is number => s != null);

  const faqs: { q: string; a: string }[] = [
    {
      q: 'How do I unlock certain meals in Monster Hunter Outlanders?',
      a: `There are three ways to unlock canteen meals in Monster Hunter Outlanders (${meals.length} meals total): ${startMeals.length} are known from the start, ${consumeMeals.length} unlock by eating a required number of a specific local specialty or rare fish (such as Moonlit Mushroom, Divineapple, Exquisite Island Rice, Exotic Honeyfruit, Dragonbloom, Starrycanth, or Heavenberry), and ${scrollMeals.length} unlock by using a recipe scroll earned from quests, regional exploration (40% area completion), Adventurer’s Chronicles, the Guild Shop, or Trial Expedition milestone floors. Recipes can be unlocked in any order — you do not need to unlock weaker meals on a ladder first.`,
    },
    {
      q: 'Do I have to unlock canteen meals in order in Monster Hunter Outlanders?',
      a: 'No. Canteen recipes can be unlocked in any order. Even though Damage, Damage Taken, Healing, and Part Break each form an upgrade ladder from Tier 1 to the strongest meal, you can skip straight to a higher-tier recipe as soon as you get its scroll or eat enough of its required ingredient.',
    },
    ...(bestByLine.length
      ? [
          {
            q: 'What are the best canteen meals in Monster Hunter Outlanders?',
            a: `The strongest canteen meal on each buff ladder is: ${bestByLine.join('; ')}.${
              specialMeals.length
                ? ` For survivability, the special meals are ${list(specialMeals.map((m) => `${m.name} (${m.skill_name})`))}.`
                : ''
            }`,
          },
        ]
      : []),
    ...(specialMeals.length
      ? [
          {
            q: 'How do I unlock Felyne Moxie and Felyne Safeguard meals in Monster Hunter Outlanders?',
            a: specialMeals.map((m) => unlockAnswer(m)).join(' '),
          },
        ]
      : []),
    {
      q: 'Do canteen meals cost Research Points or ingredients?',
      a: `Both exist depending on the dish: ${rpMeals.length} meals are paid with Research Points (from 20 up to 500 RP) and ${ingMeals.length} meals are cooked using gathered ingredients or fish materials.${
        bestRpValue
          ? ` For Research Point efficiency, ${bestRpValue.m.name} gives the best RP-per-1% ratio at ${bestRpValue.v} RP per 1% of buff.`
          : ''
      }`,
    },
    {
      q: 'How long do canteen meal buffs last in Monster Hunter Outlanders?',
      a: `Canteen meals last ${durations.length ? list(durations.map((d) => `${d} minutes`)) : '60 minutes'} and also grant bonus Health${
        healths.length ? ` (+${Math.min(...healths)} to +${Math.max(...healths)})` : ''
      }, Stamina${staminas.length ? ` (+${Math.min(...staminas)} to +${Math.max(...staminas)})` : ''}, and Satiety.`,
    },
  ];

  return faqs;
}

// ── Meta ─────────────────────────────────────────────────────

export function meta({ loaderData }: MetaArgs<typeof loader>) {
  const meals = loaderData?.meals ?? [];
  const url = absoluteUrl(canonicalPath(page.path));
  const generalFaqs = buildFaqs(meals);
  const unlockableMeals = sortMealsForDisplay(meals).filter((m) => m.unlock_type !== 'start');

  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: page.heading,
      name: page.title,
      description: page.description,
      url,
      about: { '@type': 'VideoGame', name: 'Monster Hunter Outlanders' },
      ...(loaderData?.fetchedAt ? { dateModified: loaderData.fetchedAt } : {}),
    },
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Meals', path: page.path },
    ]),
  ];

  if (meals.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      url,
      mainEntity: [
        ...generalFaqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
        ...unlockableMeals.map((m) => ({
          '@type': 'Question',
          name: `How do I unlock ${m.name} in Monster Hunter Outlanders?`,
          acceptedAnswer: { '@type': 'Answer', text: unlockAnswer(m) },
        })),
      ],
    });
  }

  return buildMeta({
    title: page.title,
    rawTitle: true,
    description: page.description,
    path: page.path,
    type: 'article',
    jsonLd,
  });
}

export function HydrateFallback() {
  const t = useT();
  return <div className="p-8 text-center text-sm text-mh-slate-500">{t('Loading…')}</div>;
}

// ── Page ─────────────────────────────────────────────────────

export default function MealsGuidePage() {
  const t = useT();
  const initial = useLoaderData<typeof loader>();
  const { data } = useQuery({
    queryKey: ['public-meals-guide'],
    queryFn: load,
    initialData: initial,
    initialDataUpdatedAt: Date.parse(initial.fetchedAt),
    staleTime: 5 * 60 * 1000,
  });

  const meals = data.meals;
  const orderedMeals = sortMealsForDisplay(meals);
  const startMeals = meals.filter((m) => m.unlock_type === 'start');
  const consumeMeals = meals.filter((m) => m.unlock_type === 'consume');
  const scrollMeals = meals.filter((m) => m.unlock_type === 'scroll');
  const faqs = buildFaqs(meals);

  const ladderRows = [...MEAL_LADDERS, 'special' as const]
    .map((line) => ({
      line,
      rungs: meals
        .filter((m) => m.skill_line === line)
        .sort((a, b) => (a.skill_value ?? 0) - (b.skill_value ?? 0) || a.sort_order - b.sort_order),
    }))
    .filter((r) => r.rungs.length > 0);

  return (
    <ReferenceShell
      crumbs={[
        { label: 'Home', path: '/' },
        { label: page.heading, path: page.path },
      ]}
      title={t('Canteen Meals Guide – Monster Hunter Outlanders')}
      subtitle={
        meals.length
          ? t('{count} canteen meals · {count2} scroll unlocks · {count3} ingredient unlocks · buffs, stats and costs', { count: meals.length, count2: scrollMeals.length, count3: consumeMeals.length })
          : t(page.description)
      }
      image="/img/ui/meal.png"
      tool={{ label: 'Track unlocks in Meals', path: '/challenges/meals/' }}
      updatedAt={data.fetchedAt}
    >
      {meals.length === 0 ? (
        <Section title={t('Canteen meals')}>
          <p className="text-sm text-mh-slate-300">{t('Canteen meal details are being added. Check back soon.')}</p>
        </Section>
      ) : (
        <>
          <Section title={t('Quick answer')} id="quick-answer">
            <p className="text-sm leading-relaxed text-mh-slate-200">
              {t('Monster Hunter Outlanders has')}{' '}<strong className="text-white">{meals.length}{' '}{t('canteen meals')}</strong>{' '}{t('across four upgrade ladders (')}<strong className="text-white">{t('Damage')}</strong>, <strong className="text-white">{t('Damage taken')}</strong>,{' '}
              <strong className="text-white">{t('Healing')}</strong>{t(', and')}{' '}<strong className="text-white">{t('Part break')}</strong>{t('), plus special survivability meals and starter dishes. Every meal grants bonus Health, Stamina, and Satiety for 60 minutes.')}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-mh-slate-300">
              {t('You start with')}{' '}{startMeals.length}{' '}{t('basic recipes and unlock the remaining')}{' '}{meals.length - startMeals.length}{' '}{t('either by')}{' '}
              <strong className="text-white">{t('using recipe scrolls')}</strong> ({scrollMeals.length}{' '}{t('meals) or by')}{' '}
              <strong className="text-white">{t('eating a set amount of a local specialty or rare fish')}</strong> ({consumeMeals.length}{' '}{t('meals). Recipes can be unlocked in')}{' '}<strong className="text-white">{t('any order')}</strong>{' '}{t('— you do not have to unlock lower tiers first.')}
            </p>
          </Section>

          <Section title={t('How do I unlock certain meals in Monster Hunter Outlanders?')} id="how-to-unlock">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mh-gold-400">
                  <Sparkles size={13} aria-hidden="true" />
                  {t('Known from the start (')}{startMeals.length})
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-mh-slate-300">
                  {t('Available at the canteen right away with no unlock requirement:')}{' '}
                  {list(startMeals.map((m) => m.name))}{t('. Good for cheap Health and Stamina early on.')}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Leaf size={13} aria-hidden="true" />
                  {t('Eat ingredients (')}{consumeMeals.length})
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-mh-slate-300">
                  {t('Gather and eat the required number of a regional specialty or rare fish (e.g. 20 Moonlit Mushrooms, 50 Exquisite Island Rice, 10 Starrycanth, or 75 Heavenberries). The recipe unlocks automatically when you hit the total.')}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <ScrollText size={13} aria-hidden="true" />
                  {t('Recipe scrolls (')}{scrollMeals.length})
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-mh-slate-300">
                  {t('Find the meal’s scroll from side quests, 40% regional exploration, Adventurer’s Chronicles, the Guild Shop, or Trial Expedition floors (60 and 120), then use the scroll to learn the recipe permanently.')}
                </p>
              </div>
            </div>
          </Section>

          <Section title={t('Meal ladders (best meals by buff)')} id="meal-ladders">
            <p className="mb-3 text-xs leading-relaxed text-mh-slate-400">
              {t('Each buff line progresses from Tier 1 to the strongest meal on the right. Click any meal to jump straight to its unlock instructions below.')}
            </p>
            <div className="space-y-3">
              {ladderRows.map(({ line, rungs }) => {
                const cfg = SKILL_LINE_CONFIG[line];
                const top = line === 'special' ? null : rungs[rungs.length - 1];
                return (
                  <div key={line} className="grid grid-cols-1 gap-2 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-center">
                    <div className={`text-xs font-bold uppercase tracking-wider ${cfg.text}`}>{t(cfg.label)}</div>
                    <ol className="flex flex-wrap items-center gap-2">
                      {rungs.map((m, idx) => (
                        <li key={m.id} className="inline-flex items-center gap-2">
                          {idx > 0 && line !== 'special' && (
                            <ArrowRight size={13} className="text-mh-slate-600" aria-hidden="true" />
                          )}
                          <a
                            href={`#${m.slug}`}
                            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors hover:border-mh-gold-400 ${
                              m === top ? 'border-mh-gold-500/60 bg-mh-gold-500/10' : 'border-white/10 bg-black/25'
                            }`}
                          >
                            {m.icon && <img src={m.icon} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 object-contain" />}
                            <span>
                              <span className={`font-bold ${cfg.text}`}>
                                {line === 'special' ? t(m.skill_name) : `${cfg.sign}${m.skill_value}%`}
                              </span>{' '}
                              <span className="font-semibold text-white">{t(m.name)}</span>
                              {m === top && (
                                <span className="ml-1.5 rounded bg-mh-gold-500 px-1 py-0.5 text-[9px] font-black uppercase text-slate-950">
                                  {t('Best')}
                                </span>
                              )}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title={t('All canteen meals ({count})', { count: meals.length })} id="all-meals">
            <DataTable
              caption="All Monster Hunter Outlanders canteen meals with buff, stats, unlock requirement, cost and Research Point value"
              headers={['Meal', 'Meal skill', 'Health', 'Stamina', 'Duration', 'How to unlock', 'Cost', 'RP per 1%']}
              rows={orderedMeals.map((m) => [
                m.name,
                mealSkillLabel(m) ?? 'No meal skill',
                `+${m.health ?? 0}`,
                `+${m.stamina ?? 0}`,
                m.duration_min != null ? `${m.duration_min} min` : '–',
                mealUnlockShort(m),
                costText(m),
                rpPerPercent(m) ?? '–',
              ])}
            />
            <p className="mt-2 text-[11px] text-mh-slate-500">
              {t('RP per 1% shows Research Points spent for each 1% of meal buff (for Research Point meals). Lower is better value.')}
            </p>
          </Section>

          <Section title={t('How to unlock each meal')} id="unlock-each-meal">
            <div className="space-y-4">
              {orderedMeals.map((m) => {
                const tier = mealTier(m, meals);
                const cfg = SKILL_LINE_CONFIG[m.skill_line];
                const sources = m.unlock_sources.map(cleanSource).filter(Boolean);
                const rpVal = rpPerPercent(m);
                const isBest = tier != null && tier.tier === tier.of;
                return (
                  <div key={m.id} id={m.slug} className="flex gap-3 border-b border-white/5 pb-4 last:border-0 last:pb-0">
                    {m.icon && (
                      <img
                        src={m.icon}
                        alt={t(m.name)}
                        width={48}
                        height={48}
                        loading="lazy"
                        className="h-12 w-12 shrink-0 rounded-lg bg-black/30 object-contain p-0.5"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">
                          {t('How to unlock')}{' '}{t(m.name)}
                          <span className="ml-2 text-[11px] font-normal text-mh-slate-500">
                            {t(UNLOCK_TYPE_CONFIG[m.unlock_type].label)}
                          </span>
                        </h3>
                        <Link
                          to={`/challenges/meals/?meal=${encodeURIComponent(m.id)}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 underline decoration-sky-400/30 underline-offset-2 hover:text-white"
                        >
                          {t('Open in tracker')}
                          <ExternalLink size={11} aria-hidden="true" />
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className={`font-bold ${cfg.text}`}>{mealSkillLabel(m, t) ?? t('No meal skill')}</span>
                        {tier && (
                          <span className="text-mh-slate-400">
                            {t(cfg.label)}{' '}{t('tier')}{' '}{tier.tier}{' '}{t('of')}{' '}{tier.of}
                            {isBest ? t(' (Best)') : ''}
                          </span>
                        )}
                        <span className="text-mh-slate-400">{t(statsText(m))}</span>
                      </div>

                      {m.skill_line === 'special' && m.skill_description && (
                        <p className="text-xs leading-relaxed text-mh-slate-300">{t(m.skill_description)}</p>
                      )}

                      {m.unlock_type === 'start' ? (
                        <p className="text-sm leading-relaxed text-mh-slate-300">
                          {t('Known from the start. Order')}{' '}{t(m.name)}{' '}{t('at the canteen right away.')}
                        </p>
                      ) : m.unlock_type === 'consume' ? (
                        <ol className="list-decimal space-y-0.5 pl-5 text-sm text-mh-slate-300">
                          <li>
                            {t('Collect')}{' '}<strong className="text-white">{m.unlock_count} {t(m.unlock_item)}</strong>
                            {sources.length > 0 ? t(' from any of the locations below.') : '.'}
                          </li>
                          <li>{t('Eat all')}{' '}{m.unlock_count}{' '}{t('of them to permanently unlock the')}{' '}{t(m.name)}{' '}{t('recipe.')}</li>
                          <li>{t('Order')}{' '}{t(m.name)}{' '}{t('at the canteen.')}</li>
                        </ol>
                      ) : (
                        <ol className="list-decimal space-y-0.5 pl-5 text-sm text-mh-slate-300">
                          <li>
                            {t('Obtain the')}{' '}<strong className="text-white">{t(m.unlock_item ?? t('recipe scroll'))}</strong>
                            {sources.length > 0 ? t(' from the source below.') : '.'}
                          </li>
                          <li>{t('Use the scroll to permanently learn the')}{' '}{t(m.name)}{' '}{t('recipe.')}</li>
                          <li>{t('Order')}{' '}{t(m.name)}{' '}{t('at the canteen.')}</li>
                        </ol>
                      )}

                      {sources.length > 0 && (
                        <ul className="space-y-0.5 pt-0.5 text-xs text-mh-slate-200">
                          {sources.map((src) => (
                            <li key={src} className="flex items-start gap-1.5">
                              <MapPin size={12} className="mt-0.5 shrink-0 text-mh-gold-400" aria-hidden="true" />
                              <span>{src}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <p className="text-xs text-mh-slate-400">
                        <strong className="text-mh-slate-200">{t('Cost per meal:')}</strong> {t(costText(m))}
                        {rpVal != null && t(' ({rpVal} RP per 1% buff)', { rpVal })}
                      </p>

                      {m.notes && <p className="whitespace-pre-line text-xs leading-relaxed text-mh-slate-400">{t(m.notes)}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title={t('Frequently asked questions')} id="faq">
            <div className="space-y-4">
              {faqs.map((f) => (
                <div key={f.q}>
                  <h3 className="text-sm font-bold text-white">{t(f.q)}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mh-slate-300">{t(f.a)}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section title={t('Track your unlocked meals')} id="track-meals">
            <p className="text-sm leading-relaxed text-mh-slate-300">
              {t('Use the interactive')}{' '}
              <Link to="/challenges/meals/" className="text-sky-300 underline hover:text-white">
                {t('Meals Tracker')}
              </Link>{' '}
              {t('to tick off recipes as you unlock them, highlight the next upgrade on each buff ladder, sort every dish by Research Point value in table view, and send missing meals to your')}{' '}
              <Link to="/challenges/" className="text-sky-300 underline hover:text-white">
                {t('Hunter’s Challenges')}
              </Link>
              .
            </p>
          </Section>
        </>
      )}
    </ReferenceShell>
  );
}
