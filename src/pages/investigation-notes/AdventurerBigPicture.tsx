// ─────────────────────────────────────────────────────────────
// AdventurerBigPicture — the "Big Picture" view on the Adventurers page.
//
// A full-screen overlay showing every recruitable adventurer by how many
// hunters own them (community figures from adventurer_community_stats()).
//  • Chart: a lollipop chart, % owned up the side, grouped Limited (featured /
//    festival banners) → Rotating → Standard, most owned first in each group.
//  • Groups: the same adventurers as an icon wall in ownership bands.
// Adventurers you haven't recruited are greyed out, ones you have get a tick.
// Close with the X button or Escape; tap an icon to open that adventurer.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Check, LayoutGrid, Telescope, X } from 'lucide-react';
import { ADVENTURER_RARITY_CONFIG, type DBAdventurer } from '../../data/schemas/adventurer';
import type { AdventurerCommunityStats } from '../../hooks/useAdventurerCommunityStats';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

type RarityFilter = 'all' | 'superior' | 'epic';

/** Where an adventurer is recruited from, worked out from the banners they're featured on. */
export type AdventurerSource = 'limited' | 'rotating' | 'standard';

const SOURCES: { id: AdventurerSource; label: string; hint: string }[] = [
  { id: 'limited', label: 'Limited', hint: msg('Featured or festival banners only') },
  { id: 'rotating', label: 'Rotating', hint: msg('Rate-up on rotating banners (Standard Contracts)') },
  { id: 'standard', label: 'Standard', hint: msg('Standard Recruitment pool') },
];

const TIERS = [
  { id: 'most', min: 75, label: msg('Most hunters'), sub: msg('75% or more own these') },
  { id: 'popular', min: 50, label: 'Popular', sub: msg('50 to 74% own these') },
  { id: 'less', min: 25, label: msg('Less common'), sub: msg('25 to 49% own these') },
  { id: 'rare', min: 0, label: msg('Rare'), sub: msg('Under 25% own these') },
] as const;

interface Entry {
  adv: DBAdventurer;
  pct: number | null;
  owned: boolean;
}

interface Props {
  /** Recruitable, released adventurers (the free Fated Adventurer left out). */
  adventurers: DBAdventurer[];
  isRecruited: (adv: DBAdventurer) => boolean;
  community: AdventurerCommunityStats | null | undefined;
  /** Adventurer id → limited / rotating; anyone not listed is standard. */
  sources: Map<string, AdventurerSource>;
  onInspect: (adv: DBAdventurer) => void;
  onClose: () => void;
}

export default function AdventurerBigPicture({ adventurers, isRecruited, community, sources, onInspect, onClose }: Props) {
  const tx = useT();
  const [rarity, setRarity] = useState<RarityFilter>('all');
  const [view, setView] = useState<'chart' | 'groups'>('chart');
  const ready = Boolean(community?.ready);

  // Escape closes; the page behind doesn't scroll while this is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const entries = useMemo<Entry[]>(
    () =>
      adventurers
        .filter((a) => rarity === 'all' || a.rarity === rarity)
        .map((adv) => ({
          adv,
          pct: ready ? community?.byAdventurer.get(adv.id)?.pct ?? null : null,
          owned: isRecruited(adv),
        }))
        .sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1) || a.adv.name.localeCompare(b.adv.name)),
    [adventurers, rarity, ready, community, isRecruited],
  );

  const groups = useMemo((): { id: string; label: string; sub: string; items: Entry[] }[] => {
    if (!ready) return [{ id: 'all', label: msg('All adventurers'), sub: '', items: entries }];
    const out: { id: string; label: string; sub: string; items: Entry[] }[] = TIERS.map((t, i) => ({
      id: t.id,
      label: t.label,
      sub: t.sub,
      items: entries.filter((e) => e.pct != null && e.pct >= t.min && (i === 0 || e.pct < TIERS[i - 1].min)),
    }));
    out.push({
      id: 'unknown',
      label: msg('Not enough data yet'),
      sub: msg('Fewer than 5 hunters own these'),
      items: entries.filter((e) => e.pct == null),
    });
    return out.filter((g) => g.items.length > 0);
  }, [entries, ready]);

  const ownedCount = entries.filter((e) => e.owned).length;
  const missingPopular = entries.filter((e) => !e.owned && e.pct != null).slice(0, 3);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tx('Big Picture: adventurers by how many hunters own them')}
      data-testid="adventurer-big-picture"
      className="fixed inset-0 z-[60] flex flex-col bg-mh-slate-950 animate-in fade-in duration-150"
    >
      {/* Header */}
      <div className="shrink-0 border-b border-[var(--border-subtle)] bg-mh-slate-950/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Telescope size={18} className="text-[var(--theme-accent)]" />{' '}{tx('Big Picture')}
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-mh-slate-400">
              {ready
                ? tx('Every adventurer, ranked by how many of {trackers} hunters own them. Greyed out = you don\'t have them yet.', { trackers: community!.trackers })
                : tx('Every adventurer you can recruit. Greyed out = you don\'t have them yet. Ownership figures appear once enough hunters track adventurers.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tx('Close Big Picture')}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 p-2 text-mh-slate-300 transition-colors hover:bg-white/10 hover:text-white sm:px-3"
          >
            <X size={18} />
            <span className="hidden text-xs font-semibold sm:inline">{tx('Close')}</span>
          </button>
        </div>

        <div className="mx-auto mt-3 flex max-w-6xl flex-wrap items-center gap-2">
          {/* Rarity */}
          <div className="flex items-center rounded-xl border border-mh-slate-700 bg-mh-slate-900 p-0.5">
            {(['all', 'superior', 'epic'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRarity(r)}
                className={cn(
                  'rounded-lg px-3 py-1 text-xs font-semibold transition-all',
                  rarity === r ? 'bg-mh-gold-500 font-bold text-slate-950' : 'text-mh-slate-400 hover:text-white',
                )}
              >
                {r === 'all' ? 'All' : tx(ADVENTURER_RARITY_CONFIG[r].short)}
              </button>
            ))}
          </div>
          {/* Chart / Groups */}
          <div className="flex items-center rounded-xl border border-mh-slate-700 bg-mh-slate-900 p-0.5">
            {([
              { id: 'chart', label: 'Chart', Icon: BarChart3 },
              { id: 'groups', label: 'Groups', Icon: LayoutGrid },
            ] as const).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-pressed={view === id}
                className={cn(
                  'flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
                  view === id ? 'bg-mh-slate-700 text-white' : 'text-mh-slate-400 hover:text-white',
                )}
              >
                <Icon size={13} /> {tx(label)}
              </button>
            ))}
          </div>
          <span className="text-xs text-mh-slate-300">
            {tx('You have')}{' '}<span className="font-bold text-white">{ownedCount}</span>{' '}{tx('of')}{' '}{entries.length}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6">
          {missingPopular.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-snug text-amber-100">
              <span className="font-bold text-amber-200">{tx('Most popular you\'re missing:')}{' '}</span>
              {missingPopular.map((e, i) => (
                <span key={e.adv.id}>
                  {i > 0 && ', '}
                  <button type="button" onClick={() => onInspect(e.adv)} className="font-semibold underline decoration-dotted underline-offset-2 hover:text-white">
                    {tx(e.adv.name)}
                  </button>{' '}
                  ({e.pct}%)
                </span>
              ))}
            </div>
          )}

          {view === 'chart' && <OwnershipChart entries={entries} sources={sources} ready={ready} onInspect={onInspect} />}

          {view === 'groups' && groups.map((g) => {
            const have = g.items.filter((e) => e.owned).length;
            const missing = g.items.length - have;
            return (
              <section key={g.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-white/10 pb-1.5">
                  <h3 className="font-display text-sm font-bold text-white">
                    {tx(g.label)}
                    {g.sub && <span className="ml-2 font-sans text-[11px] font-normal text-mh-slate-400">{tx(g.sub)}</span>}
                  </h3>
                  <span className="text-[11px] text-mh-slate-400">
                    {tx('You have')}{' '}{have}{' '}{tx('of')}{' '}{g.items.length}
                    {missing > 0 && <span className="font-semibold text-amber-300">{' '}{tx('· missing')}{' '}{missing}</span>}
                  </span>
                </div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-x-2 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]">
                  {g.items.map((e) => (
                    <Tile key={e.adv.id} entry={e} onClick={() => onInspect(e.adv)} />
                  ))}
                </div>
              </section>
            );
          })}

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-3 text-[11px] text-mh-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded border-2" style={{ borderColor: ADVENTURER_RARITY_CONFIG.superior.color }} />{' '}{tx('SSR')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded border-2" style={{ borderColor: ADVENTURER_RARITY_CONFIG.epic.color }} />{' '}{tx('SR')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-mh-gold-500 text-slate-950">
                <Check size={9} strokeWidth={3.5} />
              </span>
              {tx('Recruited')}
            </span>
            <span>{tx('Greyed out: not recruited yet')}</span>
            {view === 'chart' && (
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-4 rounded-sm border border-mh-gold-500/30 bg-mh-gold-500/10" />{' '}{tx('Limited banner')}
              </span>
            )}
            <span>{tx('Tap an adventurer to open it')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Tile({ entry, onClick }: { entry: Entry; onClick: () => void }) {
  const tx = useT();
  const { adv, pct, owned } = entry;
  const color = adv.rarity ? ADVENTURER_RARITY_CONFIG[adv.rarity].color : 'rgb(71 85 105)';
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${adv.name}: ${owned ? 'recruited' : 'not recruited'}${pct != null ? `, owned by ${pct}% of hunters` : ''}`}
      className="group flex min-w-0 flex-col items-center gap-1 text-center"
    >
      <span className="relative">
        <span
          className={cn(
            'block h-16 w-16 overflow-hidden rounded-2xl border-2 bg-mh-slate-900 transition-transform group-hover:scale-105 sm:h-20 sm:w-20',
            owned && 'shadow-[0_0_12px_rgba(0,0,0,0.5)]',
          )}
          style={{ borderColor: owned ? color : `color-mix(in srgb, ${color} 35%, transparent)` }}
        >
          {adv.image ? (
            <img
              src={adv.image}
              alt=""
              loading="lazy"
              className={cn('h-full w-full object-cover', !owned && 'opacity-35 grayscale')}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center font-display text-xl font-bold text-mh-slate-500">
              {tx(adv.name.charAt(0))}
            </span>
          )}
        </span>
        {owned && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-mh-gold-500 text-slate-950 shadow ring-2 ring-mh-slate-950">
            <Check size={12} strokeWidth={3.5} />
          </span>
        )}
      </span>
      <span className={cn('font-mono text-sm font-black leading-none', owned ? 'text-white' : 'text-mh-slate-400')}>
        {pct != null ? `${pct}%` : '–'}
      </span>
      {pct != null && (
        <span className="h-1 w-14 overflow-hidden rounded-full bg-white/10 sm:w-16" aria-hidden>
          <span
            className="block h-full rounded-full"
            style={{ width: `${pct}%`, background: owned ? color : 'rgb(100 116 139)' }}
          />
        </span>
      )}
      <span className={cn('w-full truncate text-[11px] leading-tight', owned ? 'text-mh-slate-200' : 'text-mh-slate-500')}>
        {tx(adv.name)}
      </span>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Ownership chart: % of hunters who own each adventurer, as a stem topped by
// their head icon. Limited first (shaded), then Rotating, then Standard.
// Scrolls sideways on narrow screens; the % axis stays put.
// ─────────────────────────────────────────────────────────────
const PLOT_TOP = 44; // room above 100% for the icon and its label
const PLOT_BOTTOM = 26; // room below 0% for half an icon
const NAME_H = 16;
const Y_TICKS = [0, 20, 40, 60, 80, 100];

function OwnershipChart({
  entries,
  sources,
  ready,
  onInspect,
}: {
  entries: Entry[];
  sources: Map<string, AdventurerSource>;
  ready: boolean;
  onInspect: (adv: DBAdventurer) => void;
}) {
  const tx = useT();
  const groups = SOURCES.map((src) => ({
    ...src,
    items: entries.filter((e) => (sources.get(e.adv.id) ?? 'standard') === src.id),
  })).filter((g) => g.items.length > 0);

  // Plot height scales with the screen; everything else is laid out around it
  const plot = 'clamp(220px, 48vh, 440px)';
  const colHeight = `calc(${plot} + ${PLOT_TOP + PLOT_BOTTOM + NAME_H}px)`;
  const yOf = (pct: number) => `${pct}%`;

  return (
    <figure className="space-y-2" aria-label={tx('Share of hunters who own each adventurer')}>
      {!ready && (
        <p className="text-xs text-mh-slate-400">
          {tx('Ownership figures appear once enough hunters track adventurers. Until then everyone sits at the bottom.')}
        </p>
      )}
      <div className="flex">
        {/* % axis (outside the scroll area so it stays visible) */}
        <div className="relative w-9 shrink-0" style={{ height: colHeight }} aria-hidden>
          <div className="absolute inset-x-0" style={{ top: PLOT_TOP, height: plot }}>
            {Y_TICKS.map((t) => (
              <span
                key={t}
                className="absolute right-1.5 translate-y-1/2 font-mono text-[10px] text-mh-slate-500"
                style={{ bottom: yOf(t) }}
              >
                {t}%
              </span>
            ))}
          </div>
        </div>

        <div className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden pb-1">
          <div className="relative flex w-full min-w-max gap-2">
            {/* Gridlines */}
            <div className="pointer-events-none absolute inset-x-0" style={{ top: PLOT_TOP, height: plot }} aria-hidden>
              {Y_TICKS.map((t) => (
                <span
                  key={t}
                  className={cn('absolute inset-x-0 border-t', t === 0 ? 'border-white/25' : 'border-white/[0.06]')}
                  style={{ bottom: yOf(t) }}
                />
              ))}
            </div>

            {groups.map((g) => (
              <div key={g.id} className="relative flex flex-col" style={{ flexGrow: g.items.length, flexBasis: 0 }}>
                {g.id === 'limited' && (
                  <div
                    className="pointer-events-none absolute inset-x-0 rounded-lg border border-mh-gold-500/25 bg-mh-gold-500/[0.07]"
                    style={{ top: PLOT_TOP - 30, height: `calc(${plot} + 30px)` }}
                    aria-hidden
                  />
                )}
                <div className="flex">
                  {g.items.map((e) => (
                    <Lollipop key={e.adv.id} entry={e} plot={plot} colHeight={colHeight} onClick={() => onInspect(e.adv)} />
                  ))}
                </div>
                <div className="pt-1.5 text-center" title={tx(g.hint)}>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-mh-slate-300">{tx(g.label)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

function Lollipop({
  entry,
  plot,
  colHeight,
  onClick,
}: {
  entry: Entry;
  plot: string;
  colHeight: string;
  onClick: () => void;
}) {
  const tx = useT();
  const { adv, pct, owned } = entry;
  const color = adv.rarity ? ADVENTURER_RARITY_CONFIG[adv.rarity].color : 'rgb(71 85 105)';
  const value = pct ?? 0;
  const high = value >= 50;
  const label = pct != null ? `${pct}%` : 'few';
  const rarityShort = adv.rarity ? ADVENTURER_RARITY_CONFIG[adv.rarity].short : '';

  return (
    <div className="relative min-w-14 flex-1 sm:min-w-[4.5rem]" style={{ height: colHeight }}>
      <div className="absolute inset-x-0" style={{ top: PLOT_TOP, height: plot }}>
        {/* Stem */}
        <span
          className={cn('absolute bottom-0 left-1/2 w-0.5 -translate-x-1/2 rounded-full', owned ? 'bg-white/35' : 'bg-white/15')}
          style={{ height: `${value}%` }}
          aria-hidden
        />
        {/* Head */}
        <button
          type="button"
          onClick={onClick}
          aria-label={`${adv.name}, ${rarityShort}. ${pct != null ? `${pct}% of hunters own this adventurer` : 'Fewer than 5 hunters own this adventurer'}. ${owned ? 'On your roster' : 'Not recruited yet'}.`}
          className="group absolute left-1/2 z-10 -translate-x-1/2 translate-y-1/2 outline-none hover:z-30 focus-visible:z-30"
          style={{ bottom: `${value}%` }}
        >
          <span
            className={cn(
              'absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] font-black leading-none',
              owned ? 'text-white' : 'text-mh-slate-400',
            )}
          >
            {tx(label)}
          </span>
          <span
            className="block h-10 w-10 overflow-hidden rounded-full border-2 bg-mh-slate-900 transition-transform group-hover:scale-110 group-focus-visible:scale-110 sm:h-12 sm:w-12"
            style={{ borderColor: owned ? color : `color-mix(in srgb, ${color} 35%, transparent)` }}
          >
            {adv.image ? (
              <img src={adv.image} alt="" loading="lazy" className={cn('h-full w-full object-cover', !owned && 'opacity-35 grayscale')} />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-display font-bold text-mh-slate-500">
                {tx(adv.name.charAt(0))}
              </span>
            )}
          </span>
          {owned && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-mh-gold-500 text-slate-950 ring-2 ring-mh-slate-950">
              <Check size={10} strokeWidth={3.5} />
            </span>
          )}
          {/* Hover / focus card: below the icon for high values, above for low ones */}
          <span
            className={cn(
              'pointer-events-none absolute left-1/2 z-20 w-max max-w-44 -translate-x-1/2 rounded-lg border border-white/15 bg-mh-slate-950/95 px-2.5 py-1.5 text-left text-[11px] leading-snug opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100',
              high ? 'top-full mt-2' : 'bottom-full mb-5',
            )}
          >
            <span className="block font-semibold text-white">
              {tx(adv.name)} <span className="font-normal" style={{ color }}>{tx(rarityShort)}</span>
            </span>
            <span className="block text-mh-slate-300">
              {pct != null ? tx('{pct}% of hunters own them', { pct }) : tx('Fewer than 5 hunters own them')}
            </span>
            <span className={cn('block', owned ? 'text-mh-gold-300' : 'text-mh-slate-400')}>
              {owned ? tx('On your roster') : tx('Not recruited yet')}
            </span>
          </span>
        </button>
      </div>
      {/* Name under the baseline */}
      <span
        className={cn(
          'absolute inset-x-0.5 truncate text-center text-[10px] leading-none',
          owned ? 'text-mh-slate-300' : 'text-mh-slate-500',
        )}
        style={{ top: `calc(${PLOT_TOP + PLOT_BOTTOM}px + ${plot})` }}
      >
        {tx(adv.name)}
      </span>
    </div>
  );
}
