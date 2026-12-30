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
  isSlotFilled,
  slotInk,
  slotLabel,
  slotPoints,
  type VisageBuildSlot,
  type VisageLoadout,
  type VisageMatchedCardIds,
} from '../../lib/visageBuild';
import VisageIcon from '../visage/VisageIcon';
import VisageStatIcon from './VisageStatIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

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
  /** Copies in another adventurer's active set → "Nia’s set" */
  elsewhere?: Map<string, string>;
  /** The empty slot the hunter is filling: its point cost is shown first and highlighted (the Core: its card) */
  focus?: { slotLabel: string; points: number; cardId: string | null } | null;
  onClearFocus?: () => void;
}

export default function MyCardsCopyGrid({ ink, cards, copies, loadout, assignedCardIds, searchQuery, matchesSearch, onCopyClick, onInspect, elsewhere, focus, onClearFocus }: Props) {
  const t = useT();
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
    VISAGE_BUILD_SLOTS.filter((s) =>
      s === 'core'
        ? loadout.core.visage?.id === card.id && slotInk(loadout.core) === ink
        : isSlotFilled(loadout[s]) && slotInk(loadout[s]) === ink && slotPoints(loadout[s]) === card.points,
    );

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

  // Filling a slot: its point cost first
  const ordered = focus ? [...groups].sort((a, b) => Number(b.points === focus.points) - Number(a.points === focus.points)) : groups;
  const hasFocusGroup = focus ? groups.some((g) => g.points === focus.points) : false;

  return (
    <div className="space-y-2.5" data-my-cards-grid={ink}>
      {focus && (
        <div className="flex items-center gap-2 rounded-xl border border-mh-gold-400/50 bg-mh-gold-500/10 px-3 py-1.5 text-xs text-mh-gold-100" data-match-focus={focus.slotLabel}>
          <span className="font-bold">{t('Filling')}{' '}{t(focus.slotLabel)}:</span>
          <span>
            {hasFocusGroup
              ? t('a {points}-pt {shortName} card. Tap a copy below.', { points: focus.points, shortName: inkCfg.shortName })
              : t('you have no {points}-pt {shortName} cards in My Cards.', { points: focus.points, shortName: inkCfg.shortName })}
          </span>
          {onClearFocus && (
            <button type="button" onClick={onClearFocus} className="ml-auto text-[11px] font-bold text-mh-slate-300 hover:text-white">
              {t('Show all')}
            </button>
          )}
        </div>
      )}
      {ordered.map((g) => {
        const copyCount = g.items.reduce((n, it) => n + it.copies.length, 0);
        const isFocus = focus?.points === g.points;
        return (
          <section
            key={g.points}
            data-points-group={g.points}
            className={cn(
              'mho-panel p-2.5 sm:p-3 shadow-md border border-emerald-500/25 transition-opacity',
              isFocus && 'ring-2 ring-mh-gold-400/70',
              focus && hasFocusGroup && !isFocus && 'opacity-60 hover:opacity-100',
            )}
          >
            <div className="mb-2 flex items-center gap-1.5 border-b border-white/10 pb-1.5">
              <span className="text-xs text-emerald-300">❖</span>
              <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-white">{t('Points:')}{' '}{g.points}</span>
              <span className="text-[10px] text-mh-slate-400">
                {g.items.length}{' '}{t('card')}{g.items.length === 1 ? '' : 's'} · {copyCount}{' '}{t('cop')}{copyCount === 1 ? 'y' : 'ies'}{' '}{t('in My Cards')}
              </span>
            </div>

            <div className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
              {g.items.map(({ card, copies: list }) => {
                const planned = plannedSlots(card);
                return (
                  <div key={card.id} className={cn('rounded-xl border border-white/10 bg-black/25 p-2 space-y-1.5', focus?.cardId === card.id && 'ring-2 ring-mh-gold-400')} data-my-card={card.name}>
                    {/* The card */}
                    <div className="flex items-center gap-2">
                      <div className="relative h-10 w-10 shrink-0">
                        <VisageIcon visage={card} rarity="superior" className="rounded-lg" />
                        <span className="absolute -right-1 -top-1 rounded bg-black/90 px-1 text-[9px] font-black text-amber-300">{card.points}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-white" title={t(card.name)}>
                          {t(card.name.replace(/^Visage:\s*/, ''))}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 text-[10px]">
                          <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1 font-bold text-emerald-300" data-copy-count={list.length}>
                            {list.length}{' '}{t('cop')}{list.length === 1 ? 'y' : 'ies'}
                          </span>
                          {planned.length > 0 && (
                            <span className="rounded border border-amber-400/40 bg-amber-500/10 px-1 font-semibold text-amber-200" title={t('This card is in your planned set')}>
                              {t('Planned:')}{' '}{t(planned.map(slotLabel).join(', '))}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspect(card)}
                        title={t('Inspect {name}', { name: card.name })}
                        aria-label={t('Inspect {name}', { name: card.name })}
                        className="shrink-0 rounded-md p-1 text-mh-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        <Info size={12} />
                      </button>
                    </div>

                    {/* Every copy */}
                    <div className="space-y-1">
                      {list.map(({ row, a }, i) => {
                        const inSlot = slotOfCopy.get(row.id);
                        const other = elsewhere?.get(row.id) ?? null;
                        const st = rowToStats(row);
                        return (
                          <button
                            key={row.id}
                            type="button"
                            onClick={() => onCopyClick(card, row)}
                            data-copy={row.id}
                            data-in-slot={inSlot ?? ''}
                            data-in-other-set={other ?? undefined}
                            title={
                              inSlot
                                ? t('In {value}: tap to take it out of the set', { value: slotLabel(inSlot) })
                                : other
                                  ? t('In {other} (active). Tap to use it here too', { other })
                                  : t('Tap to use this copy in the set')
                            }
                            className={cn(
                              'w-full rounded-lg border px-2 py-1.5 text-left transition-colors',
                              inSlot ? 'border-emerald-400/70 bg-emerald-500/15' : 'border-white/10 bg-black/30 hover:border-amber-400/60 hover:bg-white/5',
                            )}
                          >
                            <div className="flex items-center gap-1.5 text-[10px] font-bold">
                              <span className="rounded border border-white/15 bg-black/40 px-1 font-mono text-amber-200">{t('Lv')}{' '}{row.level}</span>
                              {row.is_locked && <Lock size={10} className="text-amber-400" aria-label={t('Locked')} />}
                              {list.length > 1 && i === 0 && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1 text-[9px] font-black uppercase text-slate-950">
                                  <Crown size={8} />{' '}{t('Best')}
                                </span>
                              )}
                              {a.verdict && <span className={cn('truncate rounded border px-1 font-semibold', a.verdict.badgeStyle)}>{t(a.verdict.shortLabel)}</span>}
                              {other && (
                                <span className="truncate rounded border border-sky-400/50 bg-sky-500/15 px-1 font-semibold text-sky-200" title={t('This copy is in {other}, an active set', { other })}>
                                  {t('In')}{' '}{t(other)}
                                </span>
                              )}
                              <span className="ml-auto shrink-0">
                                {inSlot ? (
                                  <span className="rounded bg-emerald-500 px-1.5 py-px text-[9px] font-black uppercase text-slate-950">{t('In')}{' '}{t(slotLabel(inSlot))}</span>
                                ) : (
                                  <span className="rounded border border-amber-400/50 px-1.5 py-px text-[9px] font-bold text-amber-200">{t('Use')}</span>
                                )}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {st.base.map((b, bi) => (
                                <span key={`b${bi}`} className={cn('inline-flex items-center gap-0.5 rounded border px-1 text-[10px] font-semibold', rarityBadge(a.base[bi]?.rarity ?? null))}>
                                  <VisageStatIcon effect={b.effect} size={13} box={10} />
                                  {t(shortEffect(b.effect))} {a.base[bi]?.atLevel ? `+${a.base[bi].atLevel}` : ''} T{b.tier ?? '?'}
                                </span>
                              ))}
                              {st.slots.slice(0, a.unlocked).map((sl, si) => (
                                <span key={`s${si}`} className={cn('inline-flex items-center gap-0.5 rounded border px-1 text-[10px] font-semibold', rarityBadge(a.slots[si] ?? null))}>
                                  <VisageStatIcon effect={sl.effect} size={13} box={10} />
                                  {t(shortEffect(sl.effect))} {t(slotValueText(sl.effect, sl.value))}
                                </span>
                              ))}
                            </div>
                            {row.notes && <p className="mt-0.5 truncate text-[10px] italic text-mh-slate-400">{t('Note:')}{' '}{t(row.notes)}</p>}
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
        {t('Only cards saved in My Cards are shown (')}{t(inkCfg.shortName)}{t('). Copies are sorted best first. Tap a copy to use it in the set; tap it again to take it out. Your planned set doesn’t change.')}
      </p>
    </div>
  );
}
