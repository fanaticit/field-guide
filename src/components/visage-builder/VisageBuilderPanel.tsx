// ─────────────────────────────────────────────────────────────
// VisageBuilderPanel — editable Core + 4 loadout tray with points
// meter, per-slot ink picker, card picker, card-source toggle,
// buildability summary, live effects and save actions.
// Visuals are lifted from build-planner/VisageSelector.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Sparkles } from 'lucide-react';
import { getInkConfig, DEFAULT_VISAGE_RARITY, type DBVisage } from '../../data/schemas/visage';
import type { CardCollectionEntry, VisageSet } from '../../hooks/useVisageSets';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { useVisageBuilderStore } from '../../store/visageBuilderStore';
import {
  HUNTING_MASTER_EXCEPTION,
  VISAGE_POINT_CAP,
  canPlaceCard,
  getBuildability,
  normalizeInk,
  ownsCardInk,
  slotLabel,
  type VisageBuildSlot,
} from '../../lib/visageBuild';
import VisageBuildEffects from './VisageBuildEffects';
import { cn } from '../../lib/utils';
import VisageIcon from '../visage/VisageIcon';

interface Props {
  sets: VisageSet[];
  visages: DBVisage[];
  collectionMap: Record<string, CardCollectionEntry>;
  notice: string | null;
  onNotice: (msg: string | null) => void;
  /** Keep effects expanded (used inside mobile sheet modal) */
  alwaysShowEffects?: boolean;
  // Optional legacy props kept for seamless compatibility
  isOwner?: boolean;
  onSave?: (asNew: boolean) => void;
  onSendToPlanner?: () => void;
  isSaving?: boolean;
  isJustSaved?: boolean;
}

export default function VisageBuilderPanel({
  sets,
  visages,
  collectionMap,
  notice,
  onNotice,
  alwaysShowEffects = false,
}: Props) {
  const { loadout, sourceMode, buildExceptions, setSlot, setSlotInk, toggleBuildException } = useVisageBuilderStore();
  const hasHuntingMaster = buildExceptions.includes(HUNTING_MASTER_EXCEPTION);
  const coreInk = loadout.core.visage
    ? normalizeInk(loadout.core.ink ?? loadout.core.visage.ink_types?.[0])
    : null;
  const coreInkCfg = coreInk ? getInkConfig(coreInk) : null;

  const [openSlot, setOpenSlot] = useState<VisageBuildSlot | null>(null);
  const [inkPickSlot, setInkPickSlot] = useState<VisageBuildSlot | null>(null);
  const [filterInk, setFilterInk] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showEffects, setShowEffects] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const buildability = useMemo(() => getBuildability(loadout, collectionMap), [loadout, collectionMap]);
  const filled = Object.values(loadout).some((e) => e.visage);
  const mineOnly = sourceMode === 'mine';

  // Close popovers on outside click
  useEffect(() => {
    if (openSlot === null && inkPickSlot === null) return;
    const h = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenSlot(null);
        setInkPickSlot(null);
      }
    };
    window.addEventListener('mousedown', h);
    return () => window.removeEventListener('mousedown', h);
  }, [openSlot, inkPickSlot]);

  const ownsAnyInk = (v: DBVisage) => v.ink_types.some((ink) => ownsCardInk(collectionMap, v.id, ink));

  const pickCard = (slot: VisageBuildSlot, v: DBVisage) => {
    if (!canPlaceCard(loadout, v, slot)) {
      onNotice(`Can't equip ${v.name} — point limit (${VISAGE_POINT_CAP}) exceeded.`);
      return;
    }
    let ink: string | null = null;
    if (filterInk && v.ink_types.some((i) => normalizeInk(i) === filterInk)) ink = filterInk;
    else if (mineOnly) ink = v.ink_types.find((i) => ownsCardInk(collectionMap, v.id, i)) ?? null;
    setSlot(slot, v, ink ?? v.ink_types[0]);
    onNotice(null);
    setOpenSlot(null);
    setFilterInk(null);
  };

  const openPickerForInk = (ink: string) => {
    const slot = (([2, 3, 4, 5, 'core'] as VisageBuildSlot[]).find((s) => !loadout[s].visage)) ?? null;
    if (!slot) {
      onNotice('All slots are full — clear one first.');
      return;
    }
    setOpenSlot(slot);
    setFilterInk(ink);
    setSearch('');
    setInkPickSlot(null);
  };

  /**
   * Fills slots 2–5 with cards of the given ink, keeping the Core card.
   * Picks the highest point cards that still leave room for every remaining slot
   * within the 12-point cap, and never uses the same monster twice.
   */
  const autoFillInk = (ink: string) => {
    const coreVisage = loadout.core.visage;
    if (!coreVisage) return;
    const targetInk = normalizeInk(ink);
    if (!targetInk) return;
    const inkCfg = getInkConfig(targetInk);
    const monsterKey = (v: DBVisage) => v.monster_id || v.name.toLowerCase();

    const pool = visages
      .filter((v) => !v.is_spoiler && v.status !== 'not_in_game' && v.id !== coreVisage.id)
      .map((v) => ({
        v,
        cardInk: (v.ink_types.find((it) => normalizeInk(it) === targetInk) ?? null) as string | null,
      }))
      .filter((x): x is { v: DBVisage; cardInk: string } => Boolean(x.cardInk))
      .filter((x) => !mineOnly || ownsCardInk(collectionMap, x.v.id, x.cardInk))
      .filter((x) => monsterKey(x.v) !== monsterKey(coreVisage))
      .sort((a, b) => b.v.points - a.v.points || a.v.name.localeCompare(b.v.name));

    let budget = VISAGE_POINT_CAP - (coreVisage.points || 0);
    const usedMonsters = new Set<string>([monsterKey(coreVisage)]);
    const picks: { v: DBVisage; cardInk: string }[] = [];

    for (let i = 0; i < 4; i++) {
      const remainingAfter = 3 - i;
      const available = pool.filter((x) => !usedMonsters.has(monsterKey(x.v)));
      if (available.length === 0) break;
      const minPts = Math.min(...available.map((x) => x.v.points));
      const reserve = Math.min(remainingAfter, available.length - 1) * minPts;
      const pick =
        available.find((x) => x.v.points <= budget - reserve) ??
        available.find((x) => x.v.points <= budget);
      if (!pick) break;
      picks.push(pick);
      usedMonsters.add(monsterKey(pick.v));
      budget -= pick.v.points;
    }

    ([2, 3, 4, 5] as const).forEach((slot, idx) => {
      const p = picks[idx];
      setSlot(slot, p ? p.v : null, p ? p.cardInk : null);
    });
    setOpenSlot(null);
    setInkPickSlot(null);

    if (picks.length === 0) {
      onNotice(
        mineOnly
          ? `No ${inkCfg.shortName} cards in My Cards to fill with.`
          : `No ${inkCfg.shortName} cards available to fill with.`,
      );
    } else if (picks.length < 4) {
      onNotice(
        mineOnly
          ? `Only ${picks.length} ${inkCfg.shortName} card${picks.length > 1 ? 's' : ''} from My Cards could be added.`
          : `Only ${picks.length} ${inkCfg.shortName} card${picks.length > 1 ? 's' : ''} fit within the ${VISAGE_POINT_CAP} point limit.`,
      );
    } else {
      onNotice(null);
    }
  };

  const renderSlot = (slot: VisageBuildSlot) => {
    const { visage, ink } = loadout[slot];
    const core = slot === 'core';
    const cfg = getInkConfig(ink);
    const multiInk = (visage?.ink_types?.length ?? 0) > 1;
    const notOwned = visage && !ownsCardInk(collectionMap, visage.id, ink);

    return (
      <div key={slot} className="flex flex-col items-center relative w-full">
        <label className={cn('text-[9px] font-bold mb-1 uppercase tracking-wider', core ? 'text-rarity-5' : 'text-mh-slate-500')}>
          {slotLabel(slot)}
        </label>

        {visage ? (
          // Filled slots aren't edited here: cards are picked from the album below
          <div
            className={cn(
              'relative w-full aspect-[4/5] bg-mh-slate-800 border-2 rounded-lg overflow-hidden flex items-center justify-center',
              core ? 'border-rarity-5 shadow-[0_0_10px_rgba(255,215,0,0.15)]' : 'border-mh-slate-700',
            )}
          >
            <VisageIcon visage={visage} rarity={DEFAULT_VISAGE_RARITY} className={cn(notOwned && 'opacity-60')} />
            <div className="absolute top-0.5 right-0.5 bg-black/80 px-1 rounded text-[10px] font-bold text-white leading-tight">{visage.points}</div>
            {notOwned && (
              <div className="absolute bottom-0.5 left-0.5" title="Not saved in My Cards">
                <img
                  src="/img/ui/lock.png"
                  alt="Not owned"
                  className="w-3.5 h-3.5 object-contain drop-shadow"
                />
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => {
              setOpenSlot(openSlot === slot ? null : slot);
              setInkPickSlot(null);
              setFilterInk(null);
              setSearch('');
            }}
            className={cn(
              'relative w-full aspect-[4/5] bg-mh-slate-800 border-2 rounded-lg overflow-hidden flex items-center justify-center transition-colors',
              core ? 'border-rarity-5 hover:border-rarity-4 shadow-[0_0_10px_rgba(255,215,0,0.15)]' : 'border-mh-slate-700 hover:border-mh-slate-500',
              openSlot === slot && 'ring-2 ring-mh-gold-400',
            )}
          >
            <span className="text-mh-slate-600 text-lg font-light">+</span>
          </button>
        )}

        {visage && (
          <button
            type="button"
            onClick={() => {
              setSlot(slot, null);
              setInkPickSlot(null);
              onNotice(null);
            }}
            title={`Remove ${visage.name}`}
            className="mt-1 w-full rounded border border-red-500/30 bg-red-500/10 py-0.5 text-[10px] font-bold text-red-300 hover:bg-red-500/25 hover:text-red-200 transition-colors"
          >
            ✕ Remove
          </button>
        )}

        {visage && visage.ink_types.length > 0 && (
          <div className="relative mt-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (multiInk) {
                  setInkPickSlot(inkPickSlot === slot ? null : slot);
                  setOpenSlot(null);
                }
              }}
              title={ink ? cfg.name : 'No ink'}
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center text-white transition-all',
                !ink && 'bg-mh-slate-700 ring-1 ring-black/40',
                multiInk ? 'cursor-pointer hover:scale-110 hover:ring-2' : 'cursor-default',
              )}
            >
              {ink ? <InkIconComponent iconName={cfg.iconName} size={13} /> : '?'}
            </button>

            {inkPickSlot === slot && multiInk && (
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 flex flex-col gap-1 p-1.5 bg-mh-slate-900 border border-mh-slate-700 rounded-lg shadow-xl z-40">
                {visage.ink_types
                  .filter((raw: string) => {
                    if (!mineOnly) return true;
                    const i = normalizeInk(raw)!;
                    return ink === i || ownsCardInk(collectionMap, visage.id, i);
                  })
                  .map((raw: string) => {
                    const i = normalizeInk(raw)!;
                    const c = getInkConfig(i);
                    const active = ink === i;
                    const owned = ownsCardInk(collectionMap, visage.id, i);
                    return (
                      <button
                        key={raw}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlotInk(slot, i);
                          setInkPickSlot(null);
                        }}
                        className={cn(
                          'flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold whitespace-nowrap transition-colors',
                          active ? cn(c.dotColor, 'text-white') : 'hover:bg-mh-slate-800 text-mh-slate-300',
                        )}
                      >
                        <div className="w-4 h-4 flex items-center justify-center shrink-0">
                          <InkIconComponent iconName={c.iconName} size={10} />
                        </div>
                        {c.shortName}
                        {!owned && (
                          <img
                            src="/img/ui/lock.png"
                            alt="Not owned"
                            className="w-3.5 h-3.5 object-contain ml-auto shrink-0"
                          />
                        )}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPicker = () => {
    if (openSlot === null) return null;
    const selected = loadout[openSlot].visage;
    const q = search.toLowerCase().trim();
    const list = visages.filter((v) => {
      if (filterInk && !v.ink_types.some((i) => normalizeInk(i) === filterInk)) return false;
      if (mineOnly) {
        const ownedForSelection = filterInk
          ? ownsCardInk(collectionMap, v.id, filterInk)
          : ownsAnyInk(v);
        if (!ownedForSelection) return false;
      }
      if (q && !v.name.toLowerCase().includes(q) && !(v.core_effect && v.core_effect.toLowerCase().includes(q))) return false;
      return true;
    });

    return (
      <div className="mt-2 rounded-xl border border-mh-slate-700 bg-mh-slate-900 p-2 shadow-2xl flex flex-col gap-2 max-h-[360px]">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs font-bold text-mh-slate-300 shrink-0">Pick for {slotLabel(openSlot)}</span>
            {filterInk && (
              <span className="flex items-center gap-1 bg-mh-slate-800 px-1.5 py-0.5 rounded border border-mh-slate-700 text-[9px] font-bold text-mh-slate-400">
                {getInkConfig(filterInk).shortName} only
                <button onClick={() => setFilterInk(null)} className="text-mh-slate-500 hover:text-red-400">
                  ×
                </button>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {selected && (
              <button
                onClick={() => {
                  setSlot(openSlot, null);
                  setOpenSlot(null);
                }}
                className="text-[10px] text-red-400 hover:text-red-300"
              >
                Clear
              </button>
            )}
            <button onClick={() => setOpenSlot(null)} className="text-mh-slate-500 hover:text-white text-sm leading-none">
              ×
            </button>
          </div>
        </div>
        <div className="relative px-1">
          <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-mh-slate-500" />
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cards…"
            className="w-full bg-mh-slate-800 border border-mh-slate-700 rounded text-xs px-2 pl-6 py-1.5 text-mh-slate-200 placeholder:text-mh-slate-600 focus:outline-none focus:border-rarity-5"
          />
        </div>
        <div className="grid grid-cols-5 gap-1.5 overflow-y-auto px-1 pb-1">
          {list.map((v) => {
            const owned = ownsAnyInk(v);
            const disabled = mineOnly && !owned;
            const fits = canPlaceCard(loadout, v, openSlot);
            const firstInk = getInkConfig(filterInk ?? v.ink_types[0]);
            return (
              <button
                key={v.id}
                title={`${v.name} (${v.points} pts)${disabled ? ' — not in your collection' : ''}${!fits ? ' — exceeds point cap' : ''}`}
                disabled={disabled}
                onClick={() => pickCard(openSlot, v)}
                className={cn(
                  'relative aspect-[3/4] rounded bg-mh-slate-800 border overflow-hidden group transition-all',
                  selected?.id === v.id
                    ? 'border-rarity-5 ring-1 ring-rarity-5'
                    : disabled
                      ? 'border-mh-slate-800 opacity-30 cursor-not-allowed'
                      : !fits
                        ? 'border-red-900/60 opacity-60'
                        : 'border-mh-slate-600 hover:border-mh-slate-400',
                )}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <VisageIcon visage={v} rarity={DEFAULT_VISAGE_RARITY} />
                </div>
                <div className="absolute top-0.5 left-0.5 w-4 h-4 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  <InkIconComponent iconName={firstInk.iconName} size={9} />
                </div>
                <div className="absolute bottom-0 right-0 bg-black/80 px-0.5 text-[8px] font-bold text-white">{v.points}</div>
                {!owned && (
                  <div className="absolute bottom-0.5 left-0.5" title="Not owned">
                    <img
                      src="/img/ui/lock.png"
                      alt="Not owned"
                      className="w-2.5 h-2.5 object-contain drop-shadow"
                    />
                  </div>
                )}
              </button>
            );
          })}
          {list.length === 0 && (
            <p className="col-span-5 text-center text-[11px] text-mh-slate-400 py-4">
              {mineOnly
                ? filterInk
                  ? `No ${getInkConfig(filterInk).shortName} cards saved in My Cards.`
                  : 'No cards saved in My Cards.'
                : 'No cards match.'}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div ref={rootRef} className="mho-panel rounded-2xl p-3 flex flex-col gap-2.5 shadow-xl">
      {/* Slots */}
      <div className="flex w-full items-start gap-2">
        <div className="w-[22%] shrink-0">{renderSlot('core')}</div>
        <div className="w-px self-stretch bg-mh-slate-700/50" />
        <div className="flex-1 grid grid-cols-4 gap-1.5">
          {([2, 3, 4, 5] as VisageBuildSlot[]).map(renderSlot)}
        </div>
      </div>

      {/* Auto-fill the 4 support slots with the Core card's ink (respects My Cards / Any) */}
      {loadout.core.visage && coreInk && coreInkCfg && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => autoFillInk(coreInk)}
            title={
              mineOnly
                ? `Fill slots 2–5 with ${coreInkCfg.shortName} cards from your collection`
                : `Fill slots 2–5 with the highest point ${coreInkCfg.shortName} cards`
            }
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wide transition-all cursor-pointer hover:brightness-125',
              coreInkCfg.bg,
              coreInkCfg.text,
              coreInkCfg.border,
            )}
          >
            <InkIconComponent iconName={coreInkCfg.iconName} size={12} />
            <span className="text-left leading-tight">
              Auto-fill {coreInkCfg.shortName}
              <span className="block text-[8px] font-semibold normal-case opacity-80">
                {mineOnly ? 'from My Cards' : 'from Any'}
              </span>
            </span>
          </button>
        </div>
      )}

      {/* Core Inherent Effect — only for the first card (Core slot) */}
      {loadout.core.visage && (
        <div className="rounded-xl border border-rarity-5/40 bg-gradient-to-r from-rarity-5/15 via-rarity-5/5 to-mh-slate-900/60 p-2.5 shadow-sm space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-rarity-5 text-[11px] font-black uppercase tracking-wider">
              <Sparkles size={13} className="shrink-0" />
              <span>Core Effect</span>
              <span className="text-mh-slate-400 font-bold">&bull; {loadout.core.visage.name}</span>
            </div>
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rarity-5/20 text-rarity-5 border border-rarity-5/30">
              Active
            </span>
          </div>
          <p className="text-xs text-mh-slate-200 leading-snug">
            {loadout.core.visage.core_effect || 'No inherent core effect listed for this card.'}
          </p>
        </div>
      )}

      {renderPicker()}

      {notice && (
        <div className="flex items-start gap-2 p-2 rounded-lg border border-red-500/40 bg-red-500/10 text-[11px] text-red-300">
          <span className="flex-1">{notice}</span>
          <button onClick={() => onNotice(null)} className="text-red-400 hover:text-white">
            ×
          </button>
        </div>
      )}

      {/* Buildability */}
      {filled && (
        <div
          className={cn(
            'text-[11px] font-semibold px-2 py-1.5 rounded-lg border',
            buildability.buildable
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-300',
          )}
        >
          {buildability.buildable ? (
            '✓ You can build this with your cards'
          ) : (
            <>
              ⚠ Missing {buildability.missing.length} card{buildability.missing.length > 1 ? 's' : ''}:{' '}
              <span className="font-normal">
                {buildability.missing
                  .map((m) => `${m.visage.name} (${getInkConfig(m.ink).shortName}${m.needed > 1 ? ` ×${m.needed}` : ''})`)
                  .join(', ')}
              </span>
            </>
          )}
        </div>
      )}

      {/* Proof of Mastery — Hunting Master I toggle (shown once a Core card is equipped) */}
      {(loadout.core.visage || hasHuntingMaster) && (
        <label
          className={cn(
            'flex items-start gap-2 p-2 rounded-lg border transition-all cursor-pointer select-none',
            hasHuntingMaster
              ? 'border-rarity-5/50 bg-rarity-5/10 shadow-sm'
              : 'border-mh-slate-700/70 bg-mh-slate-800/40 hover:border-mh-slate-600 hover:bg-mh-slate-800/60',
          )}
        >
          <input
            type="checkbox"
            checked={hasHuntingMaster}
            onChange={() => toggleBuildException(HUNTING_MASTER_EXCEPTION)}
            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-mh-slate-600 accent-amber-400 cursor-pointer"
          />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-white">
                Proof of Mastery — Hunting Master I
              </span>
              {hasHuntingMaster && (
                <span className="text-[9px] font-black uppercase tracking-wider px-1 rounded bg-rarity-5 text-black">
                  Active
                </span>
              )}
            </div>
            <span className="text-[10px] text-mh-slate-400 leading-snug">
              Core slot card counts as 2 cards toward its Ink set bonus ({coreInkCfg?.name || 'Core'}).
            </span>
          </div>
        </label>
      )}

      {/* Effects (always on xl or inside mobile sheet, collapsible otherwise) */}
      <div className="border-t border-white/10 pt-2">
        {!alwaysShowEffects && (
          <button
            type="button"
            onClick={() => setShowEffects((s) => !s)}
            className="xl:hidden w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 hover:text-white cursor-pointer"
          >
            Effects
            <ChevronDown size={14} className={cn('transition-transform', showEffects && 'rotate-180')} />
          </button>
        )}
        <div className={cn(alwaysShowEffects ? 'block' : cn('mt-2 xl:mt-0', showEffects ? 'block' : 'hidden xl:block'))}>
          <VisageBuildEffects
            loadout={loadout}
            sets={sets}
            hasHuntingMaster={hasHuntingMaster}
            onAddForInk={openPickerForInk}
            onAutoFillInk={loadout.core.visage ? autoFillInk : undefined}
            mineOnly={mineOnly}
          />
        </div>
      </div>
    </div>
  );
}
