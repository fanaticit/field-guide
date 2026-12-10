// ─────────────────────────────────────────────────────────────
// SeasonalManager — Admin panel for Seasonal Appearance Rewards.
// Lets admins select which Season or Season Half collection is
// currently active (only those 15 rewards show as obtainable on
// /seasonal/objectives), or turn all off between seasons.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarRange,
  Check,
  EyeOff,
  Info,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  groupRewardsByPeriod,
  useAdminSeasonalAppearanceRewards,
  useSetActiveSeasonalRewardPeriod,
  useToggleSeasonalRewardActive,
  type SeasonalRewardPeriod,
} from '../../../hooks/useSeasonalAppearanceRewards';
import { THEME_REGISTRY } from '../../../config/themes';
import { cn } from '../../../lib/utils';

const SUP = THEME_REGISTRY.superior;
const EP = THEME_REGISTRY.epic;

export default function SeasonalManager() {
  const { data: rewards = [], isLoading, error, refetch } = useAdminSeasonalAppearanceRewards();
  const setPeriod = useSetActiveSeasonalRewardPeriod();
  const toggleItem = useToggleSeasonalRewardActive();
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string | null>(null);

  const periods = useMemo(() => groupRewardsByPeriod(rewards), [rewards]);
  const seasons = useMemo(() => [...new Set(periods.map((p) => p.season))], [periods]);

  const activeRewards = useMemo(() => rewards.filter((r) => r.is_active), [rewards]);
  const activePeriod = useMemo(
    () => periods.find((p) => p.isFullyActive || p.isPartiallyActive) ?? null,
    [periods],
  );

  const inspectedPeriod: SeasonalRewardPeriod | null = useMemo(() => {
    if (selectedPeriodKey) {
      const match = periods.find((p) => p.key === selectedPeriodKey);
      if (match) return match;
    }
    return activePeriod ?? periods[0] ?? null;
  }, [periods, selectedPeriodKey, activePeriod]);

  const isNoneActive = activeRewards.length === 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
      {/* ── Header ── */}
      <div className="rounded-2xl border border-mh-slate-700 bg-gradient-to-r from-mh-slate-900 via-mh-slate-850 to-mh-slate-900 p-6 shadow-xl">
        <div className="mb-5 flex flex-col justify-between gap-4 border-b border-mh-slate-800 pb-5 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mh-gold-500/10 text-mh-gold-400 ring-1 ring-mh-gold-500/30 shadow-inner">
              <CalendarRange size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-mh-slate-100">
                  Seasonal Appearance Rewards
                </h1>
                <span className="rounded-full border border-mh-gold-500/20 bg-mh-gold-500/10 px-2.5 py-0.5 text-xs font-semibold text-mh-gold-400">
                  Anonymous Requests
                </span>
              </div>
              <p className="mt-0.5 text-xs text-mh-slate-400">
                Choose which Season or Season Half is currently active. Only active rewards are shown as obtainable on the Objectives page.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            className="flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3.5 py-2 text-xs font-bold text-mh-slate-300 shadow-sm transition-all hover:bg-mh-slate-750 hover:text-white md:self-auto"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Status summary cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-mh-gold-500/30 bg-mh-gold-500/5 p-3.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">
              Active Collection
            </span>
            <p className="mt-1 font-display text-lg font-bold text-white">
              {isNoneActive
                ? 'None Active (Hidden)'
                : activePeriod
                  ? `${activePeriod.season} · ${activePeriod.label}`
                  : 'Custom Selection'}
            </p>
            <p className="text-xs text-mh-slate-400">
              {isNoneActive
                ? 'No seasonal appearance tracker shown to players'
                : activePeriod?.chest
                  ? `${activePeriod.chest} · ${activePeriod.setName ?? ''}`
                  : `${activeRewards.length} obtainable rewards`}
            </p>
          </div>

          <div className="rounded-xl border border-mh-slate-750 bg-mh-slate-950/60 p-3.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-mh-slate-400">
              Obtainable Right Now
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-white">{activeRewards.length}</span>
              <span className="text-xs text-mh-slate-400">
                ({activeRewards.filter((r) => r.rarity === 'superior').length} Superior ·{' '}
                {activeRewards.filter((r) => r.rarity === 'epic').length} Epic)
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-mh-slate-750 bg-mh-slate-950/60 p-3.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-mh-slate-400">
              Loaded Collections
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-white">{periods.length}</span>
              <span className="text-xs text-mh-slate-400">
                periods ({rewards.length} total rewards across {seasons.length} season{seasons.length === 1 ? '' : 's'})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mutation / load errors */}
      {(error || setPeriod.isError || toggleItem.isError) && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          <AlertCircle size={16} className="shrink-0 text-red-400" />
          <span>
            {(error as Error)?.message ??
              (setPeriod.error as Error)?.message ??
              (toggleItem.error as Error)?.message ??
              'Could not update seasonal appearance rewards.'}
          </span>
        </div>
      )}

      {/* ── Active Period Selector ── */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-mh-slate-200">
              Select Active Season / Season Half
            </h2>
            <p className="text-xs text-mh-slate-400">
              Activating a period makes only its rewards obtainable and deactivates all other periods.
            </p>
          </div>
          <button
            type="button"
            disabled={setPeriod.isPending || isNoneActive}
            onClick={() => setPeriod.mutate({ season: null, seasonHalf: null })}
            className={cn(
              'flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all',
              isNoneActive
                ? 'border-mh-slate-700 bg-mh-slate-900 text-mh-slate-500 cursor-default'
                : 'border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20',
            )}
          >
            <EyeOff size={14} />
            <span>{isNoneActive ? 'All Inactive (Off-Season)' : 'Deactivate All (Off-Season)'}</span>
          </button>
        </div>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center rounded-2xl border border-mh-slate-800 bg-mh-slate-900/50">
            <RefreshCw size={22} className="animate-spin text-mh-gold-400" />
          </div>
        ) : periods.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-mh-slate-750 bg-mh-slate-900/40 p-10 text-center">
            <Sparkles size={32} className="mx-auto mb-2 text-mh-slate-600" />
            <p className="text-sm font-semibold text-mh-slate-300">No seasonal appearance rewards loaded yet.</p>
            <p className="mt-1 text-xs text-mh-slate-500">
              Apply migration <code className="font-mono text-mh-gold-400">20261209000001_import_mho_anonymous_request_rewards.sql</code> in Supabase to load Season 0 rewards.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {periods.map((period) => {
              const isSelectedForView = inspectedPeriod?.key === period.key;
              const isActive = period.isFullyActive;
              const isPartial = period.isPartiallyActive;
              return (
                <div
                  key={period.key}
                  onClick={() => setSelectedPeriodKey(period.key)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedPeriodKey(period.key);
                    }
                  }}
                  className={cn(
                    'flex cursor-pointer flex-col gap-3 rounded-2xl border p-4 transition-all',
                    isActive
                      ? 'border-mh-gold-500/60 bg-mh-gold-500/10 shadow-lg shadow-mh-gold-500/5'
                      : isPartial
                        ? 'border-amber-500/50 bg-amber-500/5'
                        : isSelectedForView
                          ? 'border-mh-slate-600 bg-mh-slate-850'
                          : 'border-mh-slate-800 bg-mh-slate-900/70 hover:border-mh-slate-700',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-mh-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-mh-gold-400">
                          {period.season}
                        </span>
                        <h3 className="font-display text-base font-bold text-white">{period.label}</h3>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            <Check size={10} strokeWidth={3} /> Active
                          </span>
                        )}
                        {isPartial && (
                          <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            Partial ({period.activeCount}/{period.totalCount})
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-mh-slate-400">
                        {period.chest && <strong className="text-mh-slate-200">{period.chest}</strong>}
                        {period.chest && period.setName && ' · '}
                        {period.setName} — {period.totalCount} rewards ({period.superiorCount} Superior, {period.epicCount} Epic)
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={setPeriod.isPending || isActive}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPeriodKey(period.key);
                        setPeriod.mutate({ season: period.season, seasonHalf: period.seasonHalf });
                      }}
                      className={cn(
                        'shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-all',
                        isActive
                          ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40 cursor-default'
                          : 'bg-mh-gold-500 text-slate-950 hover:bg-mh-gold-400 active:scale-95',
                        setPeriod.isPending && 'opacity-60 cursor-wait',
                      )}
                    >
                      {isActive ? 'Currently Active' : setPeriod.isPending ? 'Switching…' : 'Set Active'}
                    </button>
                  </div>

                  {/* Set preview strip for all 3 colourways */}
                  <div className="grid grid-cols-3 gap-2">
                    {period.colourGroups.map((cg) => {
                      const tone = cg.rarity === 'superior' ? SUP : EP;
                      return (
                        <div
                          key={cg.key}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 p-2"
                        >
                          {cg.setPreview && (
                            <img
                              src={cg.setPreview}
                              alt={`${cg.setName} ${cg.colour}`}
                              className="h-12 w-12 shrink-0 rounded-lg object-contain"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-white">{cg.colour}</p>
                            <span
                              className="mt-0.5 inline-block rounded border px-1.5 py-0.2 text-[10px] font-bold uppercase"
                              style={{
                                borderColor: tone.colorHex,
                                background: tone.bgHex,
                                color: tone.colorHex,
                              }}
                            >
                              {cg.rarity}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Inspected Period Rewards Table ── */}
      {inspectedPeriod && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mh-slate-800 pb-2">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-mh-slate-200">
                {inspectedPeriod.label} — {inspectedPeriod.chest ?? inspectedPeriod.setName}
              </h2>
              <p className="text-xs text-mh-slate-400">
                {inspectedPeriod.activeCount} of {inspectedPeriod.totalCount} items currently active. Individual items can also be toggled if an in-game drop changes.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {inspectedPeriod.colourGroups.map((cg) => {
              const tone = cg.rarity === 'superior' ? SUP : EP;
              return (
                <div
                  key={cg.key}
                  className="overflow-hidden rounded-2xl border border-mh-slate-750 bg-mh-slate-900/80 shadow-lg"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-mh-slate-800 bg-mh-slate-950/70 px-4 py-3">
                    <div className="flex items-center gap-3">
                      {cg.setPreview && (
                        <img
                          src={cg.setPreview}
                          alt={`${cg.setName} - ${cg.colour}`}
                          className="h-11 w-11 rounded-lg object-contain"
                        />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-sm font-bold text-white">
                            {cg.setName} — {cg.colour}
                          </h3>
                          <span
                            className="rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase"
                            style={{
                              borderColor: tone.colorHex,
                              background: tone.bgHex,
                              color: tone.colorHex,
                            }}
                          >
                            {cg.rarity}
                          </span>
                        </div>
                        {cg.description && (
                          <p className="text-[11px] text-mh-slate-400">{cg.description}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-mh-slate-800/80">
                    {cg.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-mh-slate-800/40"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border p-1"
                            style={{ borderColor: `${tone.colorHex}66`, background: tone.bgHex }}
                          >
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-contain"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-mh-slate-100">{item.name}</span>
                              {item.part && (
                                <span className="rounded bg-mh-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-mh-slate-300">
                                  {item.part}
                                </span>
                              )}
                              <span className="font-mono text-[10px] text-mh-slate-500">
                                #{item.id}
                              </span>
                            </div>
                            {item.notes && (
                              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-300">
                                <Info size={12} className="shrink-0" />
                                <span>{item.notes}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={toggleItem.isPending}
                          onClick={() =>
                            toggleItem.mutate({ id: item.id, isActive: !item.is_active })
                          }
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all',
                            item.is_active
                              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              : 'border-mh-slate-700 bg-mh-slate-800 text-mh-slate-500 hover:text-white',
                          )}
                        >
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              item.is_active ? 'bg-emerald-400' : 'bg-mh-slate-600',
                            )}
                          />
                          <span>{item.is_active ? 'Active' : 'Inactive'}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
