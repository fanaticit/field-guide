// ─────────────────────────────────────────────────────────────
// MyCardsCopyGrid — "Use My Cards" on /gallery/set: only the cards actually saved in
// My Cards for one ink, grouped by point cost, with EVERY copy shown (level, padlock,
// base effects with values, resketch slots). Tapping a copy puts that exact copy in the
// set (no "which copy?" question); tapping a copy that's already in the set takes it out.
// ─────────────────────────────────────────────────────────────
import { useMemo } from 'react';
import { Crown, Info, Lock } from 'lucide-react';
import { VISAGE_RARITY_CONFIG, getInkConfig, type DBVisage, type VisageRarity } from '../../data/schemas/visage';
import type { SavedVisageCardRow } from '../../hooks/useMyVisageCards';
import { rowToStats } from '../../hooks/useMyVisageCards';
import { useVisageCalculatorEngine } from '../../hooks/useVisageCalculatorData';
import { analyseCompareCard, compareRank, rankKey, shortEffect, slotValueText, type CardAnalysis } from '../../lib/visageCompare';
import { WEIGHT_PRESETS } from '../../lib/visageWeights';
import type { RollRarity } from '../../lib/visageCalc';
import {
  VISAGE_BUILD_SLOTS,
  normalizeInk,
  slotLabel,
  type VisageBuildSlot,
  type VisageLoadout,
  type VisageMatchedCardIds,
} from '../../lib/visageBuild';
import VisageIcon from '../visage/VisageIcon';
import VisageStatIcon from './VisageStatIcon';
import { cn } from '../../lib/utils';

const rarityBadge = (r: RollRarity | null) =>
  r ? VISAGE_RARITY_CONFIG[r.toLowerCase() as VisageRarity].badgeClass : 'border-white/15 bg-white/5 text-mh-slate-300';

interface Props {
  /** The ink tab being shown */
  ink: string;
  /** Every card of this ink (from the Visage Sets data) */
  cards: DBVisage[];
  /** The hunter's saved copies of this ink */
  copies: SavedVisageCardRow[];
  loadout: VisageLoadout;
  assignedCardIds: VisageMatchedCardIds;
  searchQuery: string;
  matchesSearch: (card: DBVisage, q: string) => boolean;
  onCopyClick: (card: DBVisage, copy: SavedVisageCardRow) => void;
  onInspect: (card: DBVisage) => void;
}

export default function MyCardsCopyGrid({ ink, cards, copies, loadout, assignedCardIds, searchQuery, matchesSearch, onCopyClick, onInspect }: Props) {
  const { calc, resketchDataset } = useVisageCalculatorEngine();
  const inkCfg = getInkConfig(ink);

  /** Which slot each copy is in */
  const slotOfCopy = useMemo(() => {
    const m = new Map<string, VisageBuildSlot>();
    for (const s of VISAGE_BUILD_SLOTS) {
      const id = assignedCardIds[s];
      if (id) m.set(id, s);
    }
    return m;
  }, [assignedCardIds]);

  /** Slots in the planned set that hold this card (same ink) */
  const plannedSlots = (card: DBVisage) =>
    VISAGE_BUILD_SLOTS.filter((s) => loadout[s].visage?.id === card.id && normalizeInk(loadout[s].ink ?? loadout[s].visage?.ink_types?.[0]) === ink);

  /** Cards with copies, grouped by points (highest first), copies best first */
  const groups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const ctx = { visages: cards, calc, resketch: resketchDataset, shares: WEIGHT_PRESETS[0].weights, wearerElement: null };
    const byCard = new Map<string, Array<{ row: SavedVisageCardRow; a: CardAnalysis }>>();
    for (const row of copies) {
      const card = cards.find((c) => c.id === row.visage_id);
      if (!card) continue;
      const a = analyseCompareCard(rowToStats(row), ctx);
      const list = byCard.get(card.id) ?? [];
      list.push({ row, a });
      byCard.set(card.id, list);
    }
    const items = [...byCard.entries()]
      .map(([id, list]) => ({
        card: cards.find((c) => c.id === id)!,
        copies: list.sort((x, y) => compareRank(rankKey(rowToStats(x.row), x.a), rankKey(rowToStats(y.row), y.a))),
      }))
      .filter((it) => !q || matchesSearch(it.card, q));
    const pts = [...new Set(items.map((it) => it.card.points))].sort((a, b) => b - a);
    return pts.map((p) => ({ points: p, items: items.filter((it) => it.card.points === p).sort((a, b) => a.card.name.localeCompare(b.card.name)) }));
  }, [copies, cards, calc, resketchDataset, searchQuery, matchesSearch]);

  if (groups.length === 0) return null;

  return (
    <div className="space-y-2.5" data-my-cards-grid={ink}>
      {groups.map((g) => {
        const copyCount = g.items.reduce((n, it) => n + it.copies.length, 0);
        return (
          <section key={g.points} className="mho-panel p-2.5 sm:p-3 shadow-md border border-emerald-500/25">
            <div className="mb-2 flex items-center gap-1.5 border-b border-white/10 pb-1.5">
              <span className="text-xs text-emerald-300">❖</span>
              <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-white">Points: {g.points}</span>
              <span className="text-[10px] text-mh-slate-400">
                {g.items.length} card{g.items.length === 1 ? '' : 's'} · {copyCount} cop{copyCount === 1 ? 'y' : 'ies'} in My Cards
              </span>
            </div>

            <div className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
              {g.items.map(({ card, copies: list }) => {
                const planned = plannedSlots(card);
                return (
                  <div key={card.id} className="rounded-xl border border-white/10 bg-black/25 p-2 space-y-1.5" data-my-card={card.name}>
                    {/* The card */}
                    <div className="flex items-center gap-2">
                      <div className="relative h-10 w-10 shrink-0">
                        <VisageIcon visage={card} rarity="superior" className="rounded-lg" />
                        <span className="absolute -right-1 -top-1 rounded bg-black/90 px-1 text-[9px] font-black text-amber-300">{card.points}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-white" title={card.name}>
                          {card.name.replace(/^Visage:\s*/, '')}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 text-[10px]">
                          <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1 font-bold text-emerald-300" data-copy-count={list.length}>
                            {list.length} cop{list.length === 1 ? 'y' : 'ies'}
                          </span>
                          {planned.length > 0 && (
                            <span className="rounded border border-amber-400/40 bg-amber-500/10 px-1 font-semibold text-amber-200" title="This card is in your planned set">
                              Planned: {planned.map(slotLabel).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspect(card)}
                        title={`Inspect ${card.name}`}
                        aria-label={`Inspect ${card.name}`}
                        className="shrink-0 rounded-md p-1 text-mh-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        <Info size={12} />
                      </button>
                    </div>

                    {/* Every copy */}
                    <div className="space-y-1">
                      {list.map(({ row, a }, i) => {
                        const inSlot = slotOfCopy.get(row.id);
                        const st = rowToStats(row);
                        return (
                          <button
                            key={row.id}
                            type="button"
                            onClick={() => onCopyClick(card, row)}
                            data-copy={row.id}
                            data-in-slot={inSlot ?? ''}
                            title={inSlot ? `In ${slotLabel(inSlot)}: tap to take it out of the set` : 'Tap to use this copy in the set'}
                            className={cn(
                              'w-full rounded-lg border px-2 py-1.5 text-left transition-colors',
                              inSlot ? 'border-emerald-400/70 bg-emerald-500/15' : 'border-white/10 bg-black/30 hover:border-amber-400/60 hover:bg-white/5',
                            )}
                          >
                            <div className="flex items-center gap-1.5 text-[10px] font-bold">
                              <span className="rounded border border-white/15 bg-black/40 px-1 font-mono text-amber-200">Lv {row.level}</span>
                              {row.is_locked && <Lock size={10} className="text-amber-400" aria-label="Locked" />}
                              {list.length > 1 && i === 0 && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1 text-[9px] font-black uppercase text-slate-950">
                                  <Crown size={8} /> Best
                                </span>
                              )}
                              {a.verdict && <span className={cn('truncate rounded border px-1 font-semibold', a.verdict.badgeStyle)}>{a.verdict.shortLabel}</span>}
                              <span className="ml-auto shrink-0">
                                {inSlot ? (
                                  <span className="rounded bg-emerald-500 px-1.5 py-px text-[9px] font-black uppercase text-slate-950">In {slotLabel(inSlot)}</span>
                                ) : (
                                  <span className="rounded border border-amber-400/50 px-1.5 py-px text-[9px] font-bold text-amber-200">Use</span>
                                )}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {st.base.map((b, bi) => (
                                <span key={`b${bi}`} className={cn('inline-flex items-center gap-0.5 rounded border px-1 text-[10px] font-semibold', rarityBadge(a.base[bi]?.rarity ?? null))}>
                                  <VisageStatIcon effect={b.effect} size={13} box={10} />
                                  {shortEffect(b.effect)} {a.base[bi]?.atLevel ? `+${a.base[bi].atLevel}` : ''} T{b.tier ?? '?'}
                                </span>
                              ))}
                              {st.slots.slice(0, a.unlocked).map((sl, si) => (
                                <span key={`s${si}`} className={cn('inline-flex items-center gap-0.5 rounded border px-1 text-[10px] font-semibold', rarityBadge(a.slots[si] ?? null))}>
                                  <VisageStatIcon effect={sl.effect} size={13} box={10} />
                                  {shortEffect(sl.effect)} {slotValueText(sl.effect, sl.value)}
                                </span>
                              ))}
                            </div>
                            {row.notes && <p className="mt-0.5 truncate text-[10px] italic text-mh-slate-400">Note: {row.notes}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="px-1 text-[10px] text-mh-slate-500">
        Only cards saved in My Cards are shown ({inkCfg.shortName}). Copies are sorted best first. Tap a copy to use it in the set; tap it again to
        take it out. Your planned set doesn’t change.
      </p>
    </div>
  );
}
