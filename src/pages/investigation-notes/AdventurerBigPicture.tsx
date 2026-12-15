// ─────────────────────────────────────────────────────────────
// AdventurerBigPicture — the "Big Picture" view on the Adventurers page.
//
// A full-screen overlay showing every recruitable adventurer as an icon,
// grouped and ranked by how many hunters own them (community figures from
// adventurer_community_stats()). Adventurers you haven't recruited are
// greyed out, so the popular ones you're missing stand out.
// Close with the X button or Escape; tap an icon to open that adventurer.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { Check, Telescope, X } from 'lucide-react';
import { ADVENTURER_RARITY_CONFIG, type DBAdventurer } from '../../data/schemas/adventurer';
import type { AdventurerCommunityStats } from '../../hooks/useAdventurerCommunityStats';
import { cn } from '../../lib/utils';

type RarityFilter = 'all' | 'superior' | 'epic';

const TIERS = [
  { id: 'most', min: 75, label: 'Most hunters', sub: '75% or more own these' },
  { id: 'popular', min: 50, label: 'Popular', sub: '50 to 74% own these' },
  { id: 'less', min: 25, label: 'Less common', sub: '25 to 49% own these' },
  { id: 'rare', min: 0, label: 'Rare', sub: 'Under 25% own these' },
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
  onInspect: (adv: DBAdventurer) => void;
  onClose: () => void;
}

export default function AdventurerBigPicture({ adventurers, isRecruited, community, onInspect, onClose }: Props) {
  const [rarity, setRarity] = useState<RarityFilter>('all');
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
    if (!ready) return [{ id: 'all', label: 'All adventurers', sub: '', items: entries }];
    const out: { id: string; label: string; sub: string; items: Entry[] }[] = TIERS.map((t, i) => ({
      id: t.id,
      label: t.label,
      sub: t.sub,
      items: entries.filter((e) => e.pct != null && e.pct >= t.min && (i === 0 || e.pct < TIERS[i - 1].min)),
    }));
    out.push({
      id: 'unknown',
      label: 'Not enough data yet',
      sub: 'Fewer than 5 hunters own these',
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
      aria-label="Big Picture: adventurers by how many hunters own them"
      data-testid="adventurer-big-picture"
      className="fixed inset-0 z-[60] flex flex-col bg-mh-slate-950 animate-in fade-in duration-150"
    >
      {/* Header */}
      <div className="shrink-0 border-b border-[var(--border-subtle)] bg-mh-slate-950/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Telescope size={18} className="text-[var(--theme-accent)]" /> Big Picture
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-mh-slate-400">
              {ready
                ? `Every adventurer, ranked by how many of ${community!.trackers} hunters own them. Greyed out = you don't have them yet.`
                : 'Every adventurer you can recruit. Greyed out = you don\'t have them yet. Ownership figures appear once enough hunters track adventurers.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Big Picture"
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 p-2 text-mh-slate-300 transition-colors hover:bg-white/10 hover:text-white sm:px-3"
          >
            <X size={18} />
            <span className="hidden text-xs font-semibold sm:inline">Close</span>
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
                {r === 'all' ? 'All' : ADVENTURER_RARITY_CONFIG[r].short}
              </button>
            ))}
          </div>
          <span className="text-xs text-mh-slate-300">
            You have <span className="font-bold text-white">{ownedCount}</span> of {entries.length}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6">
          {missingPopular.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-snug text-amber-100">
              <span className="font-bold text-amber-200">Most popular you're missing: </span>
              {missingPopular.map((e, i) => (
                <span key={e.adv.id}>
                  {i > 0 && ', '}
                  <button type="button" onClick={() => onInspect(e.adv)} className="font-semibold underline decoration-dotted underline-offset-2 hover:text-white">
                    {e.adv.name}
                  </button>{' '}
                  ({e.pct}%)
                </span>
              ))}
            </div>
          )}

          {groups.map((g) => {
            const have = g.items.filter((e) => e.owned).length;
            const missing = g.items.length - have;
            return (
              <section key={g.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-white/10 pb-1.5">
                  <h3 className="font-display text-sm font-bold text-white">
                    {g.label}
                    {g.sub && <span className="ml-2 font-sans text-[11px] font-normal text-mh-slate-400">{g.sub}</span>}
                  </h3>
                  <span className="text-[11px] text-mh-slate-400">
                    You have {have} of {g.items.length}
                    {missing > 0 && <span className="font-semibold text-amber-300"> · missing {missing}</span>}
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
              <span className="inline-block h-3 w-3 rounded border-2" style={{ borderColor: ADVENTURER_RARITY_CONFIG.superior.color }} /> SSR
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded border-2" style={{ borderColor: ADVENTURER_RARITY_CONFIG.epic.color }} /> SR
            </span>
            <span className="flex items-center gap-1.5">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-mh-gold-500 text-slate-950">
                <Check size={9} strokeWidth={3.5} />
              </span>
              Recruited
            </span>
            <span>Greyed out: not recruited yet</span>
            <span>Tap an adventurer to open it</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Tile({ entry, onClick }: { entry: Entry; onClick: () => void }) {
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
              {adv.name.charAt(0)}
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
        {adv.name}
      </span>
    </button>
  );
}
