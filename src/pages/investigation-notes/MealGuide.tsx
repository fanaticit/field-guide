// ─────────────────────────────────────────────────────────────
// MealGuide — /challenges/meals
// Ladders (what to chase next) → filters → grid of meal cards or a
// sortable table for comparing value. Click a meal for its details.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState, useCallback } from 'react';
import { Link, useSearchParams } from '../../i18n/router';
import { Search, LayoutGrid, List, Utensils, ArrowUpDown, ArrowUp, ArrowDown, BookOpen } from 'lucide-react';
import { usePublicMeals } from '../../hooks/useMeals';
import { useUserMealCollection } from '../../hooks/useUserMealCollection';
import {
  useHunterChallenges,
  useAddMealChallenge,
  useUpdateChallengeStatus,
  useDeleteChallenge,
  getMealChallenge,
} from '../../hooks/useHunterChallenges';
import { useAuthStore } from '../../store/authStore';
import { SendToChallengesButton } from '../../components/challenges/SendToChallengesButton';
import LoginModal from '../../components/auth/LoginModal';
import GuestSaveNotice from '../../components/auth/GuestSaveNotice';
import {
  type DBMeal,
  type MealSkillLine,
  type MealUnlockType,
  MEAL_LADDERS,
  SKILL_LINE_CONFIG,
  UNLOCK_TYPE_CONFIG,
  mealTier,
  mealUnlockShort,
} from '../../data/schemas/meal';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../../config/themes';
import PageTitlePanel from '../../components/layout/PageTitlePanel';
import MealCard, { MealCost, MealIcon, MealSkillChip, MealUnlockToggle, UNLOCK_ICONS } from './MealCard';
import MealLadders from './MealLadders';
import MealModal from './MealModal';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const INTRO_HIDDEN_KEY = 'meals-intro-hidden';
type ViewMode = 'grid' | 'table';
type SortKey = 'name' | 'skill' | 'health' | 'stamina' | 'unlock' | 'cost' | 'value';

const SKILL_FILTERS: { id: MealSkillLine | 'all'; label: string }[] = [
  { id: 'all', label: msg('All buffs') },
  ...[...MEAL_LADDERS, 'special' as const].map((id) => ({ id, label: SKILL_LINE_CONFIG[id].short })),
];
const UNLOCK_FILTERS: { id: MealUnlockType | 'all'; label: string }[] = [
  { id: 'all', label: msg('Any unlock') },
  { id: 'start', label: msg('From start') },
  { id: 'scroll', label: msg('Scroll') },
  { id: 'consume', label: msg('Eat ingredient') },
];
const OWNERSHIP_FILTERS: { id: 'all' | 'unlocked' | 'locked'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'locked', label: 'Locked' },
  { id: 'unlocked', label: 'Unlocked' },
];
const LINE_ORDER: Record<MealSkillLine, number> = { damage: 0, damage_taken: 1, healing: 2, part_break: 3, special: 4, none: 5 };
const UNLOCK_ORDER: Record<MealUnlockType, number> = { start: 0, consume: 1, scroll: 2 };

/** Research Points per 1% of buff — lower is better value. Null for ingredient meals and meals without a % buff. */
function rpPerPercent(m: DBMeal): number | null {
  if (m.cost_type !== 'research_points' || m.research_points == null || !m.skill_value) return null;
  return Math.round((m.research_points / m.skill_value) * 10) / 10;
}

function FilterGroup<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const tx = useT();
  return (
    <div className="flex flex-wrap items-center rounded-xl border border-mh-slate-700 bg-mh-slate-900/90 p-1 text-xs">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onChange(it.id)}
          className={cn(
            'rounded-lg px-2.5 py-1 font-semibold transition-all',
            value === it.id ? 'bg-mh-gold-500 font-bold text-slate-950 shadow-sm' : 'text-mh-slate-400 hover:text-white',
          )}
        >
          {tx(it.label)}
        </button>
      ))}
    </div>
  );
}

export default function MealGuide() {
  const tx = useT();
  const theme = useUIStore((s) => s.sectionThemes['/challenges'] ?? DEFAULT_SECTION_THEMES['/challenges']);
  const [introHidden, setIntroHidden] = useState(() => typeof window !== 'undefined' && localStorage.getItem(INTRO_HIDDEN_KEY) === '1');
  const toggleIntro = () => {
    const next = !introHidden;
    setIntroHidden(next);
    try {
      localStorage.setItem(INTRO_HIDDEN_KEY, next ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  };

  const { data: meals = [], isLoading, error } = usePublicMeals();
  const user = useAuthStore((s) => s.user);
  const { isMarkedUnlocked, setMealUnlocked, guestCount } = useUserMealCollection();
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const addMealChallenge = useAddMealChallenge();
  const updateChallenge = useUpdateChallengeStatus();
  const deleteChallenge = useDeleteChallenge();
  const [loginOpen, setLoginOpen] = useState(false);
  const [ownership, setOwnership] = useState<'all' | 'unlocked' | 'locked'>('all');

  // Meals known from the start are always unlocked
  const isUnlocked = useCallback((m: DBMeal) => m.unlock_type === 'start' || isMarkedUnlocked(m.id), [isMarkedUnlocked]);

  /** Marks a meal (un)locked and keeps its challenge in step. */
  const toggleUnlocked = (m: DBMeal) => {
    if (m.unlock_type === 'start') return;
    const next = !isMarkedUnlocked(m.id);
    setMealUnlocked(m.id, next);
    const ch = getMealChallenge(challenges, m.id);
    if (!ch) return;
    if (next && ch.status !== 'completed') {
      updateChallenge.mutate({ challengeId: ch.id, status: 'completed', currentRarity: 1, completedAt: new Date().toISOString() });
    } else if (!next && ch.status === 'completed') {
      updateChallenge.mutate({ challengeId: ch.id, status: 'crafting', currentRarity: 0, completedAt: null });
    }
  };

  /** Send to Challenges button; hidden once a meal is unlocked and has no open challenge. */
  const challengeButtonFor = (m: DBMeal, className?: string) => {
    const ch = getMealChallenge(challenges, m.id);
    const active = ch && (ch.status === 'crafting' || ch.status === 'upgrading') ? ch : null;
    if (!active && isUnlocked(m)) return null;
    return (
      <SendToChallengesButton
        userId={user?.id}
        challenge={active}
        itemName={`Unlock ${m.name}`}
        onAdd={async () => {
          if (!user) return null;
          const res = await addMealChallenge.mutateAsync({ userId: user.id, mealId: m.id, mealName: m.name, pieceImage: m.icon });
          return res.challenge;
        }}
        onRemove={active ? () => deleteChallenge.mutateAsync(active.id) : undefined}
        onRequireLogin={() => setLoginOpen(true)}
        label={tx('Challenge')}
        trackedLabel="In Challenges"
        className={className}
      />
    );
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState<MealSkillLine | 'all'>('all');
  const [unlockFilter, setUnlockFilter] = useState<MealUnlockType | 'all'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'skill', dir: 'desc' });

  // ?meal=<id> opens a meal, so a meal can be linked to directly
  const selectedId = searchParams.get('meal');
  const selected = meals.find((m) => m.id === selectedId) ?? null;
  const selectMeal = useCallback(
    (m: DBMeal | null) => {
      const next = new URLSearchParams(searchParams);
      if (m) next.set('meal', m.id);
      else next.delete('meal');
      setSearchParams(next, { replace: true, preventScrollReset: true });
    },
    [searchParams, setSearchParams],
  );

  const bestIds = useMemo(() => {
    const best = new Set<string>();
    for (const line of MEAL_LADDERS) {
      const top = meals.filter((m) => m.skill_line === line).sort((a, b) => (b.skill_value ?? 0) - (a.skill_value ?? 0))[0];
      if (top) best.add(top.id);
    }
    return best;
  }, [meals]);

  // On each ladder, the next meal stronger than the best one already unlocked.
  // Meals don't have to be unlocked in order, so weaker locked meals are skipped.
  const nextIds = useMemo(() => {
    const ids = new Set<string>();
    for (const line of MEAL_LADDERS) {
      const rungs = meals.filter((m) => m.skill_line === line).sort((a, b) => (a.skill_value ?? 0) - (b.skill_value ?? 0));
      const best = Math.max(-Infinity, ...rungs.filter(isUnlocked).map((m) => m.skill_value ?? 0));
      const next = rungs.find((m) => !isUnlocked(m) && (m.skill_value ?? 0) > best);
      if (next) ids.add(next.id);
    }
    return ids;
  }, [meals, isUnlocked]);

  const nextOnLadder = useCallback(
    (m: DBMeal) =>
      MEAL_LADDERS.includes(m.skill_line as (typeof MEAL_LADDERS)[number]) && m.skill_value != null
        ? meals
            .filter((o) => o.skill_line === m.skill_line && (o.skill_value ?? 0) > m.skill_value!)
            .sort((a, b) => (a.skill_value ?? 0) - (b.skill_value ?? 0))[0] ?? null
        : null,
    [meals],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meals.filter((m) => {
      if (skillFilter !== 'all' && m.skill_line !== skillFilter) return false;
      if (unlockFilter !== 'all' && m.unlock_type !== unlockFilter) return false;
      if (ownership === 'unlocked' && !isUnlocked(m)) return false;
      if (ownership === 'locked' && isUnlocked(m)) return false;
      if (!q) return true;
      return [m.name, m.skill_name, m.skill_description, m.unlock_text, ...m.cost_items.map((c) => c.name)]
        .filter(Boolean)
        .some((t) => t!.toLowerCase().includes(q));
    });
  }, [meals, search, skillFilter, unlockFilter, ownership, isUnlocked]);

  // Grid: grouped by ladder, strongest first. Table: user-sorted.
  const gridMeals = useMemo(
    () => filtered.slice().sort((a, b) => LINE_ORDER[a.skill_line] - LINE_ORDER[b.skill_line] || (b.skill_value ?? 0) - (a.skill_value ?? 0) || a.sort_order - b.sort_order),
    [filtered],
  );
  const tableMeals = useMemo(() => {
    const dir = sort.dir === 'asc' ? 1 : -1;
    const nullsLast = (a: number | null, b: number | null) => (a == null && b == null ? 0 : a == null ? 1 : b == null ? -1 : (a - b) * dir);
    return filtered.slice().sort((a, b) => {
      switch (sort.key) {
        case 'name': return a.name.localeCompare(b.name) * dir;
        case 'skill': return LINE_ORDER[a.skill_line] - LINE_ORDER[b.skill_line] || ((a.skill_value ?? 0) - (b.skill_value ?? 0)) * dir;
        case 'health': return ((a.health ?? 0) - (b.health ?? 0)) * dir;
        case 'stamina': return ((a.stamina ?? 0) - (b.stamina ?? 0)) * dir;
        case 'unlock': return (UNLOCK_ORDER[a.unlock_type] - UNLOCK_ORDER[b.unlock_type]) * dir || a.name.localeCompare(b.name);
        case 'cost': return a.cost_type.localeCompare(b.cost_type) || nullsLast(a.research_points, b.research_points);
        case 'value': return nullsLast(rpPerPercent(a), rpPerPercent(b));
      }
    });
  }, [filtered, sort]);

  const setSortKey = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' || key === 'value' || key === 'cost' || key === 'unlock' ? 'asc' : 'desc' }));

  const SortHeader = ({ k, label, className }: { k: SortKey; label: string; className?: string }) => (
    <th scope="col" className={cn('px-2 py-2 font-semibold', className)}>
      <button type="button" onClick={() => setSortKey(k)} className="inline-flex items-center gap-1 hover:text-white">
        {tx(label)}
        {sort.key === k ? (sort.dir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={11} className="opacity-40" />}
      </button>
    </th>
  );

  const unlockedCount = meals.filter(isUnlocked).length;

  return (
    <div data-rarity-theme={theme} className="challenges-theme mx-auto flex w-full max-w-7xl flex-col gap-6 px-3 pb-6 pt-2 text-white sm:px-6 lg:px-8 lg:pb-8 lg:pt-3">
      <PageTitlePanel
        icon="/img/ui/meal.png"
        title={tx('Meals')}
        hidden={introHidden}
        onToggleHidden={toggleIntro}
        description={
          <>
            {tx('Every canteen meal in Aesoland: what it does, how to unlock the recipe, and what it costs to order. Each meal buff (damage, damage taken, healing and part break) has stronger meals to unlock in any order, so start with the')}{' '}
            <span className="font-semibold text-mh-slate-200">{tx('meal ladders')}</span>{' '}{tx('to see what to chase next. Switch to the table to sort by buff, stats, unlock or Research Point value, or read the')}{' '}
            <Link to="/meals/" className="inline-flex items-center gap-1 font-semibold text-sky-300 underline decoration-sky-400/40 underline-offset-2 hover:text-white">
              <BookOpen size={12} aria-hidden="true" />
              {tx('full Meals Guide & FAQ')}
            </Link>
            .
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-black/30 p-1">
          <div className="border-r border-[var(--border-subtle)] px-2.5 py-0.5 text-center" title={tx('Meals you have unlocked (including the ones known from the start)')}>
            <div className="text-[9px] font-bold uppercase text-[var(--theme-accent)]">{tx('Unlocked')}</div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="font-display text-sm font-black text-white">{unlockedCount}</span>
              <span className="text-[10px] text-mh-slate-500">/ {meals.length}</span>
              {meals.length > 0 && (
                <span className="ml-0.5 text-[9px] font-bold text-emerald-400">({Math.round((unlockedCount / meals.length) * 100)}%)</span>
              )}
            </div>
          </div>
          <div className="px-2.5 py-0.5 text-center" title={tx('Recipes still to unlock')}>
            <div className="text-[9px] font-bold uppercase text-[var(--theme-accent)]">{tx('To unlock')}</div>
            <div className="font-display text-sm font-black text-white">{Math.max(0, meals.length - unlockedCount)}</div>
          </div>
        </div>
      </PageTitlePanel>

      <GuestSaveNotice collection="meal" count={guestCount} noun="unlocked meals" />

      {!isLoading && meals.length > 0 && <MealLadders meals={meals} isUnlocked={isUnlocked} nextIds={nextIds} onSelect={selectMeal} />}

      {/* Toolbar */}
      <div className="flex flex-col items-stretch justify-between gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-[16rem] max-w-md flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mh-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tx('Search meals, buffs, ingredients or unlock quests…')}
            className="w-full rounded-xl border border-mh-slate-700 bg-mh-slate-900/90 py-2.5 pl-10 pr-4 text-xs text-mh-slate-100 placeholder-mh-slate-500 shadow-inner outline-none focus:border-mh-gold-500/50"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterGroup items={OWNERSHIP_FILTERS} value={ownership} onChange={setOwnership} />
          <FilterGroup items={SKILL_FILTERS} value={skillFilter} onChange={setSkillFilter} />
          <FilterGroup items={UNLOCK_FILTERS} value={unlockFilter} onChange={setUnlockFilter} />
          <div className="flex items-center rounded-xl border border-mh-slate-700 bg-mh-slate-900/90 p-1 text-xs">
            {(['grid', 'table'] as const).map((v) => {
              const Icon = v === 'grid' ? LayoutGrid : List;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setViewMode(v)}
                  title={v === 'grid' ? tx('Card grid view') : tx('Table view')}
                  aria-label={v === 'grid' ? tx('Card grid view') : tx('Table view')}
                  className={cn('rounded-lg p-1.5 transition-all', viewMode === v ? 'bg-mh-slate-700 text-mh-gold-400 shadow-sm' : 'text-mh-slate-400 hover:text-white')}
                >
                  <Icon size={16} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl border border-mh-slate-800 bg-mh-slate-900/50" />
          ))}
        </div>
      ) : error ? (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">{tx('Couldn\'t load the meals. Try again in a moment.')}</p>
      ) : filtered.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center p-12 text-center text-mh-slate-500">
          <Utensils size={44} className="mb-3 text-mh-gold-400 opacity-30" />
          <h3 className="font-display text-base font-bold text-mh-slate-300">{tx('No meals found')}</h3>
          <p className="mt-1 max-w-md text-xs text-mh-slate-400">
            {meals.length ? tx('No meals match your search and filters.') : tx('No meals have been added to the database yet.')}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {gridMeals.map((m) => (
            <MealCard
              key={m.id}
              meal={m}
              tier={mealTier(m, meals)}
              isBest={bestIds.has(m.id)}
              unlocked={isUnlocked(m)}
              isNext={nextIds.has(m.id)}
              onToggleUnlocked={() => toggleUnlocked(m)}
              challengeButton={challengeButtonFor(m)}
              onClick={() => selectMeal(m)}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-mh-slate-800 bg-mh-slate-950/60">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-mh-slate-800 text-[10px] uppercase tracking-wider text-mh-slate-400">
                <SortHeader k="name" label={tx('Meal')} className="pl-3" />
                <SortHeader k="skill" label={tx('Meal skill')} />
                <SortHeader k="health" label={tx('Health')} className="text-right" />
                <SortHeader k="stamina" label={tx('Stamina')} className="text-right" />
                <SortHeader k="unlock" label={tx('How to unlock')} />
                <SortHeader k="cost" label={tx('Cost')} />
                <th scope="col" className="px-2 py-2 font-semibold">{tx('Status')}</th>
                <th scope="col" className="px-2 py-2 pr-3 font-semibold" title={tx('Research Points per 1% of buff — lower is better value')}>
                  <button type="button" onClick={() => setSortKey('value')} className="inline-flex items-center gap-1 hover:text-white">
                    {tx('RP per 1%')}
                    {sort.key === 'value' ? (sort.dir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={11} className="opacity-40" />}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {tableMeals.map((m) => {
                const UnlockIcon = UNLOCK_ICONS[m.unlock_type];
                const value = rpPerPercent(m);
                return (
                  <tr
                    key={m.id}
                    onClick={() => selectMeal(m)}
                    className={cn('cursor-pointer border-b border-mh-slate-800/70 transition-colors hover:bg-white/[0.04]', bestIds.has(m.id) && 'bg-mh-gold-500/[0.06]')}
                  >
                    <td className="py-2 pl-3 pr-2">
                      <div className="flex items-center gap-2">
                        <MealIcon src={m.icon} name={m.name} className="h-9 w-9 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-semibold text-white">{tx(m.name)}</div>
                          {bestIds.has(m.id) && <div className="text-[10px] font-bold text-mh-gold-400">{tx('Best')}{' '}{tx(SKILL_LINE_CONFIG[m.skill_line].label.toLowerCase())}{' '}{tx('meal')}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      {m.skill_line === 'none' ? <span className="text-mh-slate-500">–</span> : <MealSkillChip meal={m} />}
                      {m.skill_line === 'special' && m.skill_description && (
                        <div className="mt-1 max-w-[16rem] text-[10px] leading-snug text-mh-slate-400">{tx(m.skill_description)}</div>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-emerald-300">+{m.health ?? 0}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-amber-300">+{m.stamina ?? 0}</td>
                    <td className="px-2 py-2 text-mh-slate-300">
                      <div className="flex items-start gap-1.5" title={tx(m.unlock_text ?? undefined)}>
                        <UnlockIcon size={12} className="mt-0.5 shrink-0 text-mh-gold-400" />
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-500">{tx(UNLOCK_TYPE_CONFIG[m.unlock_type].label)}</div>
                          <div>{mealUnlockShort(m, tx)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2 text-mh-slate-300">
                      <MealCost meal={m} />
                    </td>
                    <td className="px-2 py-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-col items-start gap-1">
                        <MealUnlockToggle meal={m} unlocked={isUnlocked(m)} onToggle={() => toggleUnlocked(m)} />
                        {challengeButtonFor(m)}
                      </div>
                    </td>
                    <td className="px-2 py-2 pr-3 tabular-nums text-mh-slate-200">{value ?? <span className="text-mh-slate-600">–</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="border-t border-mh-slate-800 px-3 py-2 text-[10px] text-mh-slate-500">
            {tx('RP per 1%: Research Points for each 1% of buff, for meals paid with Research Points. Lower is better value.')}
          </p>
        </div>
      )}

      <MealModal
        meal={selected}
        tier={selected ? mealTier(selected, meals) : null}
        next={selected ? nextOnLadder(selected) : null}
        onClose={() => selectMeal(null)}
        onSelect={selectMeal}
        unlocked={selected ? isUnlocked(selected) : false}
        onToggleUnlocked={() => selected && toggleUnlocked(selected)}
        challengeButton={selected ? challengeButtonFor(selected) : null}
      />

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}
