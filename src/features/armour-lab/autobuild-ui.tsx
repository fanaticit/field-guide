// ─────────────────────────────────────────────────────────────
// Auto Build on the armour page: the button, and the results strip
// (equally good options as tabs, what each changes, free slots,
// what couldn't be reached, Undo).
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Sparkles, Undo2, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { autoBuild, changedSlots, type AutoBuildOutcome, type AutoGoal } from './autobuild';
import { armourCap, computeBuild, diffBuilds, slotLabel, type LabBuild, type LabData, type LabSlot } from './logic';
import type { LabPage } from './page-kit';
import type { FocusWeapon } from './weapon-focus';
import { StatDiff, useStatsCalculator } from './build-stats';
import { diffStats, formatStat } from './stats';
import { useT } from '../../i18n/useT';

interface AutoRun {
  sig: string;
  outcome: AutoBuildOutcome;
  /** Build before Auto Build ran, for Undo */
  previous: LabBuild;
  picked: number;
}

export function useAutoBuild(lab: LabPage, focus: FocusWeapon | null) {
  const { data, store, myRarity } = lab;
  const goals = useMemo<AutoGoal[]>(() => {
    if (!data) return [];
    const mine: AutoGoal[] = store.targets.map((t) => ({ key: t.key, level: t.level, source: 'mine' }));
    const extra: AutoGoal[] = (focus?.skills ?? [])
      .filter((s) => s.cap > 0)
      .map((s) => ({ key: s.key, level: data.skills.get(s.key)?.maxLevel ?? s.cap, source: 'focus' }));
    return [...mine, ...extra];
  }, [data, store.targets, focus]);
  const sig = JSON.stringify([goals, myRarity]);
  const [run, setRun] = useState<AutoRun | null>(null);

  const start = () => {
    if (!data || goals.length === 0) return;
    const outcome = autoBuild(data, goals, myRarity);
    const previous = store.build;
    if (outcome.options[0]) store.setBuild(outcome.options[0].build);
    setRun({ sig, outcome, previous, picked: 0 });
  };
  const pick = (i: number) => {
    if (!run?.outcome.options[i]) return;
    store.setBuild(run.outcome.options[i].build);
    setRun({ ...run, picked: i });
  };
  const undo = () => {
    if (run) store.setBuild(run.previous);
    setRun(null);
  };

  return {
    goals,
    canRun: goals.length > 0,
    hasMine: store.targets.length > 0,
    run,
    stale: Boolean(run && run.sig !== sig),
    start,
    pick,
    undo,
    close: () => setRun(null),
  };
}

export type AutoBuildState = ReturnType<typeof useAutoBuild>;

export function AutoBuildButton({ auto, className }: { auto: AutoBuildState; className?: string }) {
  const tx = useT();
  if (!auto.canRun) return null;
  return (
    <button
      type="button"
      onClick={auto.start}
      title={tx('Pick the armour that reaches your skills, first skill first')}
      className={cn(
        'flex items-center gap-1.5 rounded-lg bg-mh-gold-500 px-2.5 py-1 text-xs font-bold text-black shadow hover:bg-mh-gold-400',
        className,
      )}
    >
      <Sparkles size={13} />{' '}{tx('Auto Build')}
    </button>
  );
}

const LETTERS = 'ABC';

export function AutoBuildResults({ auto, data, myRarity, currentBuild, onFreeSlot }: {
  auto: AutoBuildState;
  data: LabData;
  myRarity: number;
  currentBuild: LabBuild;
  onFreeSlot: (slot: LabSlot) => void;
}) {
  const tx = useT();
  const run = auto.run;
  const statsOf = useStatsCalculator(data);
  if (!run) return null;
  const { outcome } = run;
  const options = outcome.options;
  const option = options[run.picked];
  const name = (key: string) => data.skills.get(key)?.name ?? key;
  const sameBuild = (b: LabBuild) => changedSlots(b, currentBuild).length === 0;

  return (
    <div className="rounded-xl border border-mh-gold-400/50 bg-mh-gold-500/5 p-2.5 sm:p-3">
      <div className="mb-2 flex items-start gap-2">
        <Sparkles size={15} className="mt-0.5 shrink-0 text-mh-gold-400" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-white">
            {options.length === 0
              ? tx('Auto Build found nothing to add')
              : options.length === 1
                ? tx('Auto Build: best build found')
                : `Auto Build: ${outcome.ties > options.length ? `${outcome.ties} equally good ways` : `${options.length} equally good options`}`}
          </p>
          {options.length > 1 && (
            <p className="text-[11px] text-mh-slate-400">
              {tx('They reach exactly the same skill levels.')}{' '}{outcome.ties > options.length ? tx('Showing the {count} most useful.', { count: options.length }) : tx('Pick the one you prefer.')}
            </p>
          )}
        </div>
        <button type="button" onClick={auto.close} className="rounded-md p-0.5 text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white" aria-label={tx('Close Auto Build')}>
          <X size={14} />
        </button>
      </div>

      {auto.stale && (
        <p className="mb-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/10 px-2 py-1.5 text-[11px] text-amber-100">
          <AlertTriangle size={12} className="text-amber-400" />{' '}{tx('Your skills, weapon focus or rarity changed since this ran.')}
          <button type="button" onClick={auto.start} className="flex items-center gap-1 rounded-md border border-amber-400/60 px-1.5 font-bold hover:bg-amber-400 hover:text-black">
            <RotateCcw size={11} />{' '}{tx('Run again')}
          </button>
        </p>
      )}

      {options.length === 0 ? (
        <p className="text-[11px] text-mh-slate-300">
          {tx('None of these skills are on armour you can wear at R')}{myRarity}{tx('. Try a higher rarity, or different skills. Your build wasn\'t changed.')}
        </p>
      ) : (
        <>
          {options.length > 1 && (
            <div role="tablist" aria-label={tx('Auto Build options')} className="mb-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
              {options.map((o, i) => {
                const vsA = i === 0 ? null : changedSlots(options[0].build, o.build);
                // Biggest stat changes against option A, e.g. "Damage ~+4% · Defence −10"
                const statChange =
                  i === 0
                    ? []
                    : diffStats(statsOf(options[0].result), statsOf(o.result))
                        .sort((x, y) => Math.abs(y.upTo) + Math.abs(y.always) - (Math.abs(x.upTo) + Math.abs(x.always)))
                        .slice(0, 2);
                return (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={run.picked === i}
                    onClick={() => auto.pick(i)}
                    className={cn(
                      'rounded-lg border px-2 py-1.5 text-left transition-colors',
                      run.picked === i ? 'border-mh-gold-400 bg-mh-gold-500/15' : 'border-mh-slate-700 hover:border-mh-slate-500',
                    )}
                  >
                    <span className="flex items-center gap-1 text-xs font-bold text-white">
                      {tx('Option')}{' '}{tx(LETTERS[i])}
                      {run.picked === i && sameBuild(o.build) && <CheckCircle2 size={12} className="text-mh-gold-400" />}
                    </span>
                    <span className="block truncate text-[10px] text-mh-slate-400">
                      {vsA === null
                        ? o.freeSlots.length > 0
                          ? tx('{value} pieces · {count} free', { value: 5 - o.freeSlots.length, count: o.freeSlots.length })
                          : 'Recommended'
                        : tx('Swaps {value}', { value: vsA.map(slotLabel).join(', ') })}
                    </span>
                    {statChange.length > 0 && (
                      <span className="block truncate text-[10px] font-semibold">
                        {statChange.map((d) => {
                          const v = d.always !== 0 ? d.always : d.upTo;
                          return (
                            <span key={d.def.id} className={cn('mr-1.5', v > 0 ? 'text-emerald-300' : 'text-rose-300')}>
                              {tx(d.def.label)} {d.always === 0 ? '~' : ''}
                              {tx(formatStat(d.def, v))}
                            </span>
                          );
                        })}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {run.picked > 0 && <OptionDifference data={data} a={options[0]} b={option} statsOf={statsOf} />}

          <GoalSummary data={data} outcome={outcome} reached={option.reached} myRarity={myRarity} name={name} />

          <BeforeAfter data={data} previous={run.previous} option={option} myRarity={myRarity} statsOf={statsOf} />

          {option.freeSlots.length > 0 && (
            <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-emerald-100">
              <CheckCircle2 size={12} className="text-emerald-400" />
              {option.freeSlots.length === 1 ? tx('One slot is') : tx('{count} slots are', { count: option.freeSlots.length })}{' '}{tx('free — wear anything there:')}
              {option.freeSlots.map((s) => (
                <button key={s} type="button" onClick={() => onFreeSlot(s)} className="rounded-md border border-emerald-400/60 px-1.5 font-bold hover:bg-emerald-400 hover:text-black">
                  {tx(slotLabel(s))}
                </button>
              ))}
            </p>
          )}

          <div className="mt-2 flex items-center gap-2">
            <button type="button" onClick={auto.undo} className="flex items-center gap-1 rounded-lg border border-mh-slate-600 px-2 py-1 text-[11px] font-semibold text-mh-slate-300 hover:border-mh-slate-400 hover:text-white">
              <Undo2 size={12} />{' '}{tx('Undo')}
            </button>
            {!sameBuild(option.build) && (
              <span className="text-[11px] text-mh-slate-400">{tx('You\'ve changed the build since — tap an option to use it again.')}</span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** What option B/C changes compared with option A */
type StatsOf = ReturnType<typeof useStatsCalculator>;

/** What the picked option changes compared with the build before Auto Build ran */
function BeforeAfter({ data, previous, option, myRarity, statsOf }: {
  data: LabData;
  previous: LabBuild;
  option: AutoBuildOutcome['options'][number];
  myRarity: number;
  statsOf: StatsOf;
}) {
  const tx = useT();
  const before = useMemo(() => computeBuild(data, previous, myRarity), [data, previous, myRarity]);
  if (before.pieceCount === 0 || changedSlots(previous, option.build).length === 0) return null;
  return (
    <div className="mt-1.5 rounded-lg border border-mh-slate-800 bg-mh-slate-950/50 px-2 py-1.5">
      <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-mh-slate-500">{tx('Compared with your build before')}</p>
      <StatDiff from={statsOf(before)} to={statsOf(option.result)} />
    </div>
  );
}

function OptionDifference({ data, a, b, statsOf }: { data: LabData; a: AutoBuildOutcome['options'][number]; b: AutoBuildOutcome['options'][number]; statsOf: StatsOf }) {
  const tx = useT();
  const slots = changedSlots(a.build, b.build);
  const d = diffBuilds(a.result, b.result);
  const setOf = (build: LabBuild, slot: LabSlot) => {
    const id = build[slot]?.pieceId;
    return id ? (data.piecesById.get(id)?.setName ?? id) : 'free';
  };
  const extras = d.skills.slice(0, 4);
  return (
    <div className="mb-2 rounded-lg border border-mh-slate-800 bg-mh-slate-950/50 px-2 py-1.5 text-[11px] text-mh-slate-300">
      <p className="mb-0.5 font-bold uppercase tracking-wider text-mh-slate-500">{tx('Compared with option A')}</p>
      <ul className="space-y-0.5">
        {slots.map((s) => (
          <li key={s}>
            <b className="text-white">{tx(slotLabel(s))}:</b> {tx(setOf(b.build, s))} <span className="text-mh-slate-500">{tx('instead of')}{' '}{tx(setOf(a.build, s))}</span>
          </li>
        ))}
      </ul>
      {(extras.length > 0 || d.defence !== 0) && (
        <p className="mt-0.5 text-mh-slate-400">
          {extras.map((s) => (
            <span key={s.key} className={cn('mr-2 whitespace-nowrap', s.to > s.from ? 'text-emerald-300' : 'text-rose-300')}>
              {tx(s.name)} {s.from}→{s.to}
            </span>
          ))}
          {d.defence !== 0 && <span className={d.defence > 0 ? 'text-emerald-300' : 'text-rose-300'}>{tx('Defence')}{' '}{d.defence > 0 ? '+' : ''}{d.defence}</span>}
        </p>
      )}
      <StatDiff from={statsOf(a.result)} to={statsOf(b.result)} className="mt-1" />
    </div>
  );
}

/** Your skills (with why any fell short), then what the weapon focus added */
function GoalSummary({ data, outcome, reached, myRarity, name }: {
  data: LabData;
  outcome: AutoBuildOutcome;
  reached: number[];
  myRarity: number;
  name: (key: string) => string;
}) {
  const tx = useT();
  const mine = outcome.goals.map((g, i) => ({ g, have: reached[i] })).filter((x) => x.g.source === 'mine');
  const focus = outcome.goals.map((g, i) => ({ g, have: reached[i] })).filter((x) => x.g.source === 'focus');
  // Most each short skill could reach on its own at this rarity (fast: one skill)
  const alone = useMemo(() => {
    const m = new Map<string, number>();
    for (const { g, have } of mine) {
      if (have >= g.level) continue;
      m.set(g.key, autoBuild(data, [{ ...g }], myRarity, { maxOptions: 1 }).options[0]?.reached[0] ?? 0);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, myRarity, outcome]);

  return (
    <div className="space-y-1">
      {mine.length > 0 && (
        <ul className="space-y-0.5">
          {mine.map(({ g, have }, i) => {
            const met = have >= g.level;
            const soloMax = alone.get(g.key) ?? have;
            const higherCap = armourCap(data, g.key);
            return (
              <li key={g.key} className="flex flex-wrap items-baseline gap-x-1.5 text-[11px]">
                <span className="w-4 text-right font-mono text-mh-gold-400">{i + 1}</span>
                <span className={cn('font-bold', met ? 'text-emerald-300' : have > 0 ? 'text-amber-200' : 'text-rose-300')}>
                  {name(g.key)} {have}/{g.level}
                </span>
                {!met && (
                  <span className="text-mh-slate-400">
                    {soloMax > have
                      ? tx('— Lv{soloMax} is possible, but skills higher on your list need those slots.', { soloMax })
                      : have === 0
                        ? `— not on any armour you can wear at R${myRarity}${higherCap > 0 ? ` (reaches Lv${higherCap} at higher rarity)` : ''}.`
                        : `— the most armour gives at R${myRarity}${higherCap > have ? ` (Lv${higherCap} at higher rarity)` : ''}.`}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {focus.length > 0 && (
        <p className="text-[11px] text-mh-slate-300">
          <b className="text-mh-slate-200">{tx('Weapon focus added:')}</b>{' '}
          {tx(focus.filter((x) => x.have > 0).map((x) => `${name(x.g.key)} Lv${x.have}`).join(', ') || tx('nothing — your skills use every useful slot'))}
          {focus.some((x) => x.have === 0) && focus.some((x) => x.have > 0) && (
            <span className="text-mh-slate-500">{' '}{tx('· no room for')}{' '}{tx(focus.filter((x) => x.have === 0).map((x) => name(x.g.key)).join(', '))}</span>
          )}
        </p>
      )}
    </div>
  );
}

