import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from '../../i18n/router';
import { Plus, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useBuildPlannerStore } from '../../store/buildPlannerStore';
import type { Visage, VisageSlot, SupportSlot } from '../../store/buildPlannerStore';
import { getInkConfig, DEFAULT_VISAGE_RARITY, VISAGE_SELECT, normalizeVisageRow } from '../../data/schemas/visage';
import VisageIcon from '../visage/VisageIcon';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { useUserVisageCollection } from '../../hooks/useVisageSets';
import { useAdminSkills } from '../../hooks/useAdminSkills';
import { autoFillSupport, normalizeInk, pointsByInk, resolveInkThresholds, supportStock } from '../../lib/visageBuild';
import { cn } from '../../lib/utils';
import SupportSlotTile from '../visage-builder/SupportSlotTile';
import SupportSlotEditor from '../visage-builder/SupportSlotEditor';
import { useT } from '../../i18n/useT';
import { CoreEffectSeasonNote } from '../visage/CoreEffectSeasonNote';
import { coreEffectTextClass } from '../../lib/visageCoreSeason';

function CoreMonsterBackdrop({
  src,
  className,
  alt = '',
}: {
  src?: string | null;
  className: string;
  alt?: string;
}) {
  const tx = useT();
  if (!src) return null;
  const isSketch = src.includes('sketch') || src.includes('Sketch');
  return (
    <img
      src={src}
      alt={tx(alt)}
      className={cn(
        'absolute pointer-events-none object-contain transition-all duration-300 filter',
        isSketch ? 'invert brightness-125 contrast-125' : 'drop-shadow-lg',
        className
      )}
    />
  );
}

function highlightMatch(text: string, terms: string[]) {
  if (!terms.length || !text) return text;
  const escapedTerms = terms
    .filter(t => t.length > 0)
    .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escapedTerms.length) return text;
  const regex = new RegExp(`(${escapedTerms.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark key={i} className="bg-rarity-5/30 text-amber-200 rounded px-0.5 font-semibold">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function VisageSelector() {
  const tx = useT();
  const navigate = useNavigate();
  const {
    coreVisage, supportSlots, setSupportSlot,
    setVisage, setSlotInkType, selectedInkTypes, getTotalVisagePoints,
    useMine, setUseMine,
    buildExceptions, toggleBuildException,
  } = useBuildPlannerStore();
  const hasHuntingMaster = buildExceptions.includes('hunting_master_1');
  const [openSlot, setOpenSlot] = useState<VisageSlot | null>(null);
  const [inkPickSlot, setInkPickSlot] = useState<VisageSlot | null>(null);
  const [filterInk, setFilterInk] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCardSlots, setShowCardSlots] = useState(true);
  const { isCollected } = useUserVisageCollection();

  const isCardOwned = (v: Visage) => {
    return v.ink_types.some(ink => isCollected(v.id, ink));
  };
  const { data: setBonusSkills = [], isLoading: isLoadingSetBonuses } = useAdminSkills({
    isSetBonus: true,
    isActive: true,
  });

  const { data: visages, isLoading: isVisageLoading } = useQuery({
    queryKey: ['visages'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('visages')
        .select(VISAGE_SELECT)
        .eq('is_active', true)
        .eq('is_spoiler', false)
        .eq('status', 'in_game')
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row) => normalizeVisageRow(row as Record<string, unknown>)) as Visage[];
    }
  });

  const totalPoints = getTotalVisagePoints();
  /** Every ink in the game and the point costs it has cards for, for slots 2–5 */
  const inkPoints = useMemo(() => pointsByInk(visages ?? []), [visages]);
  const allInks = useMemo(() => [...inkPoints.keys()], [inkPoints]);
  const pointsFor = (ink: string) => inkPoints.get(ink) ?? [];
  const supportOf = (slot: VisageSlot) => (slot === 'core' ? null : supportSlots[String(slot) as '2'] ?? null);
  const slotPointsOf = (slot: VisageSlot) => (slot === 'core' ? coreVisage?.points || 0 : supportOf(slot)?.points || 0);

  const handleVisageChange = (slot: VisageSlot, id: string | null) => {
    const selected = visages?.find(v => v.id === id) || null;
    if (!selected) { setVisage(slot, null); return; }
    if (selected.is_spoiler || selected.status === 'not_in_game') {
      alert(`Cannot equip ${selected.name}. It is not released in game yet.`);
      return;
    }

    const currentPointsForSlot = slotPointsOf(slot);
    const newTotal = totalPoints - currentPointsForSlot + selected.points;
    if (newTotal > 12) {
      alert(`Cannot equip ${selected.name}. Point limit (12) exceeded!`);
      return;
    }
    setVisage(slot, selected);
  };

  // Close any open visage / ink dropdown when clicking elsewhere on the page or pressing Escape
  useEffect(() => {
    if (openSlot === null && inkPickSlot === null) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      // Clicks inside a dropdown, or on the open slot itself (which toggles on its own), are handled elsewhere
      const activeSlot = String(openSlot ?? inkPickSlot);
      if (target.closest('[data-dropdown-open]') || target.closest(`[data-visage-slot="${activeSlot}"]`)) return;
      setOpenSlot(null);
      setInkPickSlot(null);
      setFilterInk(null);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenSlot(null);
        setInkPickSlot(null);
        setFilterInk(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openSlot, inkPickSlot]);

  // ── Auto-fill ────────────────────────────────────────────────
  const [autoFillNote, setAutoFillNote] = useState<string | null>(null);

  /** The card's own ink entry matching the requested ink ('fire' and 'flames' are treated as the same ink) */
  const matchingInk = (v: Visage, ink: string) => {
    const target = getInkConfig(ink).id;
    return v.ink_types.find(it => getInkConfig(it).id === target) ?? null;
  };

  /** Owned for this specific ink (read from My Cards) */
  const isCardOwnedForInk = (v: Visage, cardInk: string) => {
    return isCollected(v.id, cardInk);
  };

  /**
   * Auto-fill: only the EMPTY slots 2–5 get the ink, each with the highest point cost that
   * still leaves room for the other empty slots (12-point cap). Filled slots are kept.
   * With My Collection, only point costs you own enough different cards of are used.
   */
  const autoFillInk = (ink: string) => {
    if (!visages || !coreVisage) return;
    const targetInk = normalizeInk(ink);
    if (!targetInk) return;
    const inkCfg = getInkConfig(targetInk);
    setOpenSlot(null);
    setInkPickSlot(null);

    const empty = ([2, 3, 4, 5] as const).filter((s) => !supportSlots[String(s) as '2']);
    if (empty.length === 0) {
      setAutoFillNote('Slots 2–5 are already filled: clear one to auto-fill it.');
      return;
    }
    const usedPoints = Object.values(supportSlots)
      .filter((e) => e && normalizeInk(e.ink) === targetInk)
      .map((e) => e!.points);
    const stock = supportStock(visages, targetInk, {
      core: coreVisage,
      usedPoints,
      owns: useMine ? (v, cardInk) => isCollected(v.id, cardInk) : undefined,
    });
    const picks = autoFillSupport([...empty], 12 - totalPoints, stock);
    picks.forEach(({ slot, points }) => setSupportSlot(slot, targetInk, points));

    if (picks.length === 0) {
      setAutoFillNote(useMine
        ? `No ${inkCfg.shortName} cards in your collection fit the empty slots.`
        : `No ${inkCfg.shortName} card fits the empty slots.`);
    } else if (picks.length < empty.length) {
      setAutoFillNote(useMine
        ? `Only ${picks.length} of the ${empty.length} empty slots could be filled from your ${inkCfg.shortName} cards.`
        : `Only ${picks.length} of the ${empty.length} empty slots fit within the 12 point limit.`);
    } else {
      setAutoFillNote(null);
    }
  };

  /** The ink's "+": the first empty slot 2–5 takes that ink at the highest points that fit */
  const addSupportInk = (ink: string) => {
    const target = normalizeInk(ink);
    const slot = ([2, 3, 4, 5] as const).find((s) => !supportSlots[String(s) as '2']);
    if (!target || !slot) return;
    const best = [...pointsFor(target)].sort((a, b) => b - a).find((p) => totalPoints + p <= 12);
    if (!best) {
      setAutoFillNote(`No ${getInkConfig(target).shortName} card fits: point limit (12) exceeded.`);
      return;
    }
    setSupportSlot(slot, target, best);
    setAutoFillNote(null);
  };

  const coreSlotInk = coreVisage ? selectedInkTypes['core'] || coreVisage.ink_types[0] : null;
  const coreInk = coreSlotInk ? getInkConfig(coreSlotInk).id : null;
  const coreInkCfg = coreInk ? getInkConfig(coreInk) : null;
  const coreInkConfig = coreInkCfg;

  const supportCount = Object.keys(supportSlots).length;
  const filledCount = (coreVisage ? 1 : 0) + supportCount;

  // Ink set counts — use the selectedInkType for each slot (normalised so fire/flames merge).
  // With Proof of Mastery — Hunting Master I, the Core slot card counts as 2 toward its ink set.
  const inkCounts: Record<string, number> = {};
  if (coreVisage) {
    const ink = normalizeInk(selectedInkTypes.core || coreVisage.ink_types?.[0]);
    if (ink) inkCounts[ink] = (inkCounts[ink] || 0) + (hasHuntingMaster ? 2 : 1);
  }
  for (const e of Object.values(supportSlots)) {
    const ink = e ? normalizeInk(e.ink) : null;
    if (ink) inkCounts[ink] = (inkCounts[ink] || 0) + 1;
  }
  const activeInks = Object.entries(inkCounts).filter(([, count]) => count > 0);

  const coreInkCount = coreInk ? (inkCounts[normalizeInk(coreInk) || coreInk] || 0) : 0;
  const secondaryInks = activeInks.filter(([ink]) => getInkConfig(ink).id !== coreInk);
  const coreHas4pc = coreInk ? resolveInkThresholds(coreInk, setBonusSkills).some((t) => t.pieces === 4) : false;
  const hasTwoSetsConflict = coreHas4pc && coreInkCount === 3 && secondaryInks.some(([, count]) => count >= 2);

  // Auto-enrich the Core card if it is missing monster_icon or monster_sketch when the visages query loads
  useEffect(() => {
    if (!visages || visages.length === 0 || !coreVisage) return;
    if (coreVisage.monster_icon && coreVisage.monster_sketch) return;
    const full = visages.find(v => v.id === coreVisage.id);
    if (full?.monster_icon || full?.monster_sketch) {
      useBuildPlannerStore.setState({
        coreVisage: {
          ...coreVisage,
          monster_icon: full.monster_icon ?? coreVisage.monster_icon,
          monster_sketch: full.monster_sketch ?? coreVisage.monster_sketch,
        },
      });
    }
  }, [visages, coreVisage]);

  const renderCard = (slot: VisageSlot, label: string, selected: Visage | null, core: boolean) => {
    if (!core) {
      const support = supportOf(slot);
      return (
        <div key={slot} data-visage-slot={String(slot)} className="flex flex-col items-center relative w-full">
          <label className="text-[9px] font-bold mb-1 uppercase tracking-wider text-mh-slate-500">{tx(label)}</label>
          <SupportSlotEditor
            slot={slot as SupportSlot}
            ink={support?.ink ?? null}
            points={support?.points ?? null}
            inks={allInks}
            pointsFor={pointsFor}
            fits={(pts) => totalPoints - slotPointsOf(slot) + pts <= 12}
            onChange={(ink, pts) => { setSupportSlot(slot as SupportSlot, ink, pts); setAutoFillNote(null); }}
            onClear={() => setSupportSlot(slot as SupportSlot, null, null)}
            onNoRoom={(ink) => setAutoFillNote(`No ${getInkConfig(ink).shortName} card fits: point limit (12) exceeded.`)}
            menuAlign={slot === 5 || slot === 4 ? 'right' : 'center'}
          />
        </div>
      );
    }
    const card = (selected && visages ? visages.find(v => v.id === selected.id) : null) || selected;
    const slotKey = String(slot);
    const chosenInk = selectedInkTypes[slotKey];
    const inkCfg = getInkConfig(chosenInk);
    const hasMultipleInks = (card?.ink_types?.length ?? 0) > 1;
    const isInkPickOpen = inkPickSlot === slot;

    return (
      <div key={slot} data-visage-slot={slotKey} className="flex flex-col items-center relative w-full">
        <label className={`text-[9px] font-bold mb-1 uppercase tracking-wider ${core ? 'text-rarity-5' : 'text-mh-slate-500'}`}>
          {tx(label)}
        </label>

        {/* Portrait button */}
        <button
          onClick={() => { setOpenSlot(openSlot === slot ? null : slot); setInkPickSlot(null);
                          setFilterInk(null); setSearchQuery(''); }}
          className={`relative w-full aspect-[4/5] bg-mh-slate-800 border-2 rounded-lg overflow-hidden flex items-center justify-center transition-colors group shrink-0 ${core ? 'border-rarity-5 hover:border-rarity-4 shadow-[0_0_10px_rgba(255,215,0,0.15)]' : 'border-mh-slate-700 hover:border-mh-slate-500'}`}
        >
          {card ? (
            <>
              <VisageIcon visage={card} rarity={DEFAULT_VISAGE_RARITY} />
              <div className="absolute top-0.5 right-0.5 bg-black/80 px-1 rounded text-[10px] font-bold text-white leading-tight">
                {card.points}
              </div>
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="text-white text-[12px] font-bold">✎</span>
              </div>
            </>
          ) : (
            <span className="text-mh-slate-600 text-lg sm:text-xl font-light">+</span>
          )}
        </button>

        {/* Ink type indicator circle — shown below the portrait */}
        {core && card && card.ink_types && card.ink_types.length > 0 && (
          <div className="relative mt-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (hasMultipleInks) {
                  setInkPickSlot(isInkPickOpen ? null : slot);
                  setOpenSlot(null);
                }
              }}
              title={chosenInk ? tx(inkCfg.name) : tx('No ink')}
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-all ${
                !chosenInk ? 'bg-mh-slate-700 ring-1 ring-black/40 text-white' : ''
              } ${hasMultipleInks ? 'cursor-pointer hover:scale-110' : 'cursor-default'}`}
            >
              {chosenInk ? <InkIconComponent iconName={inkCfg.iconName} size={15} className="drop-shadow-md" /> : '?'}
            </button>

            {/* Ink picker popover */}
            {isInkPickOpen && hasMultipleInks && (
              <div data-dropdown-open="true" className="absolute top-full left-1/2 -translate-x-1/2 mt-1 flex flex-col gap-1 p-1.5 bg-mh-slate-900 border border-mh-slate-700 rounded-lg shadow-xl z-40">
                {card.ink_types.map(ink => {
                  const c = getInkConfig(ink);
                  const isActive = chosenInk === ink;
                  return (
                    <button
                      key={ink}
                      onClick={(e) => { e.stopPropagation(); setSlotInkType(slot, ink); setInkPickSlot(null); }}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold whitespace-nowrap transition-colors ${isActive ? c.dotColor + ' text-white' : 'hover:bg-mh-slate-800 text-mh-slate-300'}`}
                    >
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center ${isActive ? 'bg-white/20' : c.dotColor} text-white shrink-0`}>
                        <InkIconComponent iconName={c.iconName} size={10} />
                      </div>
                      {tx(c.shortName)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Visage Picker Popover */}
        {openSlot === slot && (() => {
          const isFiltered = searchQuery.trim().length > 0;
          return (
            <div
              data-dropdown-open="true"
              className={`absolute top-[105%] ${
                core
                  ? 'left-0'
                  : slot === 5 || slot === 4
                    ? 'right-0'
                    : 'left-1/2 -translate-x-1/2'
              } ${
                isFiltered
                  ? 'w-[320px] sm:w-[390px] md:w-[440px] max-w-[calc(100vw-2rem)]'
                  : 'w-[300px] sm:w-[320px]'
              } max-h-[440px] overflow-hidden bg-mh-slate-900 border border-mh-slate-700 rounded-xl shadow-2xl p-2 z-50 flex flex-col gap-2`}
            >
              <div className="flex flex-col gap-2 px-1 border-b border-mh-slate-800 pb-2 mb-1 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-mh-slate-300">
                      {tx('Select Core Visage')}
                    </span>
                    {filterInk && (
                      <div className="flex items-center gap-1 bg-mh-slate-800 px-1.5 py-0.5 rounded border border-mh-slate-700">
                        <span className="text-[9px] font-bold text-mh-slate-400">{tx(getInkConfig(filterInk).shortName)}{' '}{tx('Only')}</span>
                        <button onClick={() => setFilterInk(null)} className="ml-0.5 text-mh-slate-500 hover:text-red-400 leading-none pb-0.5">{tx('×')}</button>
                      </div>
                    )}
                  </div>
                  {card && (
                    <button
                      onClick={() => { setVisage(slot, null); setOpenSlot(null); }}
                      className="text-[10px] text-red-400 hover:text-red-300"
                    >
                      {tx('Clear')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-mh-slate-500" />
                  <input
                    type="text"
                    autoFocus={core}
                    placeholder={tx('Search monster or core effect')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-mh-slate-800 border border-mh-slate-700 rounded text-xs px-2 pl-6 pr-6 py-1.5 text-mh-slate-200 placeholder:text-mh-slate-500 focus:outline-none focus:border-rarity-5 transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-mh-slate-500 hover:text-white text-xs leading-none"
                      title={tx('Clear search')}
                    >
                      {tx('×')}
                    </button>
                  )}
                </div>
              </div>

              {isVisageLoading ? (
                <p className="text-center text-xs text-mh-slate-500 py-4">{tx('Loading cards...')}</p>
              ) : (() => {
                const q = searchQuery.toLowerCase().trim();
                const terms = q.split(/\s+/).filter(Boolean);

                // Group and filter
                const filtered = visages?.filter(v => {
                  if (filterInk && !v.ink_types.some(it => normalizeInk(it) === normalizeInk(filterInk))) return false;
                  if (terms.length > 0) {
                    const cardName = (v.name || '').toLowerCase();
                    const monsterName = (v.monster_name || '').toLowerCase();
                    const coreEffect = (v.core_effect || '').toLowerCase();
                    const matches = terms.every(term =>
                      cardName.includes(term) ||
                      monsterName.includes(term) ||
                      coreEffect.includes(term)
                    );
                    if (!matches) return false;
                  }
                  if (!useMine) return true;
                  // If collection only, user must own this ink (when filtered) or at least one ink of this card
                  return filterInk ? isCardOwnedForInk(v, filterInk) : isCardOwned(v);
                }) || [];

                if (filtered.length === 0) {
                  return (
                    <div className="py-8 text-center flex flex-col items-center gap-2">
                      <p className="text-xs text-mh-slate-400">
                        {useMine ? tx('No cards in your collection match.') : tx('No cards found.')}
                      </p>
                      {useMine && (
                        <button
                          type="button"
                          onClick={() => setUseMine(false)}
                          className="text-[11px] font-bold text-amber-400 hover:text-amber-300 underline cursor-pointer"
                        >
                          {tx('Show all cards')}
                        </button>
                      )}
                    </div>
                  );
                }

                // If user typed search text: Show card on the left and Core Effect text next to the card
                if (isFiltered) {
                  return (
                    <div className="flex flex-col gap-1.5 overflow-y-auto pr-1 pb-1">
                      {filtered.map(v => {
                        const isEquippedHere = core && card?.id === v.id;
                        const owned = isCardOwned(v);
                        const ink = v.ink_types[0];
                        const inkC = getInkConfig(ink);

                        return (
                          <button
                            key={v.id}
                            type="button"
                            title={v.name + (owned ? ' (In collection)' : ' (Not in collection)')}
                            onClick={() => {
                              handleVisageChange(slot, v.id);
                              const matched = filterInk ? matchingInk(v, filterInk) : null;
                              if (matched) setSlotInkType(slot, matched);
                              setOpenSlot(null);
                              setFilterInk(null);
                              setSearchQuery('');
                            }}
                            className={`flex items-start gap-2.5 p-2 rounded-lg border text-left group transition-all cursor-pointer ${
                              isEquippedHere
                                ? 'bg-rarity-5/10 border-rarity-5 ring-1 ring-rarity-5'
                                : owned
                                  ? 'bg-mh-slate-800/80 border-mh-slate-700/80 hover:bg-mh-slate-800 hover:border-rarity-5/50'
                                  : 'bg-mh-slate-850/60 border-mh-slate-750 hover:bg-mh-slate-800 hover:border-mh-slate-600 opacity-90 hover:opacity-100'
                            }`}
                          >
                            {/* Card on the left */}
                            <div className="w-13 sm:w-15 shrink-0 aspect-[3/4] relative rounded bg-mh-slate-850 border border-mh-slate-750 overflow-hidden shadow-sm">
                              <div className="absolute inset-0 flex items-center justify-center">
                                <VisageIcon visage={v} rarity={DEFAULT_VISAGE_RARITY} />
                              </div>
                              {ink && (
                                <div className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center ${inkC.dotColor} text-white shadow-sm ring-1 ring-black/40`}>
                                  <InkIconComponent iconName={inkC.iconName} size={9} />
                                </div>
                              )}
                              {owned && (
                                <span
                                  className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-1 ring-black/60 shadow-sm"
                                  title={tx('In your collection')}
                                />
                              )}
                              <div className="absolute bottom-0 right-0 bg-black/85 px-1 text-[8px] font-bold text-white rounded-tl">
                                {v.points}{tx('pt')}
                              </div>
                            </div>

                            {/* Right side: Monster Name, Inks, and Core Effect text next to the card */}
                            <div className="flex-1 min-w-0 flex flex-col gap-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="font-display font-bold text-xs sm:text-sm text-mh-slate-100 group-hover:text-rarity-5 transition-colors truncate">
                                  {highlightMatch(v.name, terms)}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  {v.ink_types.map(it => {
                                    const itConfig = getInkConfig(it);
                                    return (
                                      <span
                                        key={it}
                                        className={`text-[9px] font-semibold px-1 rounded flex items-center gap-0.5 ${itConfig.bg} ${itConfig.text} border ${itConfig.border}`}
                                      >
                                        <InkIconComponent iconName={itConfig.iconName} size={8} />
                                        <span className="hidden sm:inline">{tx(itConfig.shortName)}</span>
                                      </span>
                                    );
                                  })}
                                  <span className="text-[10px] font-bold px-1 rounded bg-black/50 text-mh-slate-300">
                                    {v.points}{tx('pt')}
                                  </span>
                                </div>
                              </div>

                              {/* Core Effect Text */}
                              {v.core_effect ? (
                                <div className="p-1.5 rounded bg-black/40 border border-white/5 text-[11px] leading-snug">
                                  <span className="text-rarity-5 font-bold text-[10px] uppercase tracking-wide mr-1 inline-block">
                                    {tx('❖ Core:')}
                                  </span>
                                  <span className={`text-mh-slate-200 ${coreEffectTextClass(v)}`}>
                                    {highlightMatch(v.core_effect, terms)}
                                  </span>
                                  <CoreEffectSeasonNote visage={v} compact className="mt-0.5" />
                                </div>
                              ) : (
                                <p className="text-[10px] text-mh-slate-500 italic">{tx('No core effect')}</p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                }

                // Unfiltered view: 4-column compact visual grid
                return (
                  <div className="grid grid-cols-4 gap-1.5 overflow-y-auto pr-1 pb-1">
                    {filtered.map(v => {
                      const isEquippedHere = core && card?.id === v.id;
                      const owned = isCardOwned(v);
                      const ink = v.ink_types[0];
                      const inkC = getInkConfig(ink);

                      return (
                        <button
                          key={v.id}
                          title={v.name + (owned ? ' (In collection)' : ' (Not in collection)')}
                          onClick={() => {
                            handleVisageChange(slot, v.id);
                            const matched = filterInk ? matchingInk(v, filterInk) : null;
                            if (matched) setSlotInkType(slot, matched);
                            setOpenSlot(null);
                            setFilterInk(null);
                          }}
                          className={`relative aspect-[3/4] rounded bg-mh-slate-800 border overflow-hidden group transition-all cursor-pointer ${
                            isEquippedHere
                              ? 'border-rarity-5 ring-1 ring-rarity-5'
                              : owned
                                ? 'border-mh-slate-600 hover:border-mh-slate-400'
                                : 'border-mh-slate-750 hover:border-mh-slate-500 opacity-85 hover:opacity-100'
                          }`}
                        >
                          <div className="absolute inset-0 flex items-center justify-center">
                            <VisageIcon visage={v} rarity={DEFAULT_VISAGE_RARITY} />
                          </div>
                          {/* Ink dot in top-left */}
                          {ink && (
                            <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full flex items-center justify-center ${inkC.dotColor} text-white shadow-sm ring-1 ring-black/30`}>
                              <InkIconComponent iconName={inkC.iconName} size={8} />
                            </div>
                          )}
                          {/* Owned indicator in top-right */}
                          {owned && (
                            <span
                              className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-1 ring-black/60 shadow-sm"
                              title={tx('In your collection')}
                            />
                          )}
                          {/* Point cost in bottom-right */}
                          <div className="absolute bottom-0 right-0 bg-black/80 px-0.5 text-[8px] font-bold text-white">{v.points}</div>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          );
        })()}
      </div>
    );
  };

  return (
    <div className="mho-panel relative isolate has-[[data-dropdown-open]]:relative has-[[data-dropdown-open]]:z-50 p-4 flex flex-col gap-4">
      {/* Main Core Monster Sketch Backdrop */}
      {coreVisage && (coreVisage.monster_sketch || coreVisage.monster_icon) && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
          <CoreMonsterBackdrop
            src={coreVisage.monster_sketch || coreVisage.monster_icon}
            className="left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[140%] max-h-[400px] w-auto max-w-none opacity-20 filter drop-shadow-xl transition-opacity duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#131622]/90 via-[#131622]/65 to-[#131622]/85 pointer-events-none" />
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-2 flex-wrap">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-white mr-auto flex items-center gap-2"><span className="text-[#FFD700] text-xs">❖</span>{tx('Visage Cards')}</h2>
        <button
          type="button"
          onClick={() => navigate('/gallery/sets?from=planner')}
          className="btn-mho-panel !px-3 !py-1 !text-[10px] !border-[var(--theme-accent)] !text-[var(--theme-accent)] !bg-[color-mix(in_srgb,var(--theme-accent)_15%,transparent)] hover:!text-white cursor-pointer"
          title={tx('Browse your Visage Sets (or Community Sets) and load one into this build')}
        >
          {tx('Load a Visage Set')}
        </button>
        <button
          type="button"
          onClick={() => setShowCardSlots((prev) => !prev)}
          className={`btn-mho-panel !px-3 !py-1 !text-[10px] transition-all cursor-pointer ${
            showCardSlots
              ? '!border-rarity-5 !text-white !bg-rarity-5/20 shadow-sm'
              : '!border-mh-slate-700 text-mh-slate-300 hover:text-white'
          }`}
        >
          {showCardSlots ? tx('Hide Visage Cards') : tx('I\'ll Select My Own Cards')}
        </button>
        {/* Collection toggle (both My Collection and All Cards visible side by side) */}
        <div className="flex items-center bg-mh-slate-800/90 border border-mh-slate-750 p-0.5 rounded-full text-[10px] font-bold shrink-0 shadow-inner">
          <button
            type="button"
            onClick={() => setUseMine(true)}
            title={tx('Filter to only cards in your collection')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all cursor-pointer ${
              useMine
                ? 'bg-rarity-5/25 text-rarity-5 border border-rarity-5/50 shadow-sm'
                : 'text-mh-slate-400 hover:text-mh-slate-200 border border-transparent'
            }`}
          >
            <span>📦</span>
            <span>{tx('My Collection')}</span>
          </button>
          <button
            type="button"
            onClick={() => setUseMine(false)}
            title={tx('Show all cards in the game')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all cursor-pointer ${
              !useMine
                ? 'bg-rarity-5/25 text-rarity-5 border border-rarity-5/50 shadow-sm'
                : 'text-mh-slate-400 hover:text-mh-slate-200 border border-transparent'
            }`}
          >
            <span>🌐</span>
            <span>{tx('All Cards')}</span>
          </button>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${totalPoints > 12 ? 'bg-red-500/20 text-red-400' : 'bg-mh-slate-800 text-mh-slate-300'}`}>
          {totalPoints}{' '}{tx('/ 12 pts')}
        </span>
      </div>

      {/* Card Slots or Preview */}
      {showCardSlots ? (
        /* Compact row: Core | divider | 4 slots */
        <div className="flex flex-wrap w-full items-start gap-2 sm:gap-3">
          <div className="w-16 shrink-0">
            {renderCard('core', 'Core', coreVisage, true)}
          </div>

          <div className="w-px self-stretch bg-mh-slate-700/50" />

          <div className="flex gap-2">
            {([2, 3, 4, 5] as const).map((slot) => (
              <div key={slot} className="w-16 shrink-0">
                {renderCard(slot, `Slot ${slot}`, null, false)}
              </div>
            ))}
          </div>

          {/* Auto-fill the 4 support slots with the Core card's ink (respects All Cards / My Collection) */}
          {coreVisage && coreInk && coreInkCfg && (
            <div className="flex flex-col items-start gap-1 self-center ml-1">
              <button
                type="button"
                onClick={() => autoFillInk(coreInk)}
                title={useMine
                  ? tx('Fill the empty slots 2–5 with {shortName} (highest points you own)', { shortName: coreInkCfg.shortName })
                  : tx('Fill the empty slots 2–5 with {shortName} (highest points that fit)', { shortName: coreInkCfg.shortName })}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wide transition-all cursor-pointer hover:brightness-125 ${coreInkCfg.bg} ${coreInkCfg.text} ${coreInkCfg.border}`}
              >
                <InkIconComponent iconName={coreInkCfg.iconName} size={12} />
                <span className="text-left leading-tight">
                  {tx('Auto-fill')}{' '}{tx(coreInkCfg.shortName)}
                  <span className="block text-[8px] font-semibold normal-case opacity-80">
                    {useMine ? tx('from My Collection') : tx('from All Cards')}
                  </span>
                </span>
              </button>
              {autoFillNote && (
                <p className="text-[10px] text-amber-300/90 leading-snug max-w-[160px]">{tx(autoFillNote)}</p>
              )}
            </div>
          )}
        </div>
      ) : filledCount > 0 ? (
        <div className="flex flex-col gap-2 p-2.5 rounded-lg border border-mh-slate-700/60 bg-mh-slate-800/40">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-mh-slate-400 font-medium">
              {tx('Equipped Visage Cards (')}{filledCount}/5)
            </span>
            <button
              type="button"
              onClick={() => setShowCardSlots(true)}
              className="text-[11px] text-[var(--theme-accent)] hover:underline font-medium cursor-pointer"
            >
              {tx('Customize Cards')}
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {coreVisage && (
              <button
                type="button"
                onClick={() => setShowCardSlots(true)}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded bg-mh-slate-800/80 border border-rarity-5/50 text-xs shrink-0 cursor-pointer hover:border-mh-slate-500 transition-colors text-left"
                title={tx('Core: {name} ({points} pts)', { name: coreVisage.name, points: coreVisage.points })}
              >
                {coreVisage.monster_icon ? (
                  <img src={coreVisage.monster_icon} alt={tx(coreVisage.name)} className="w-6 h-6 object-contain rounded" />
                ) : (
                  <div className="w-6 h-6 rounded bg-mh-slate-700/50" />
                )}
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold leading-tight text-rarity-5">{tx('Core')}</span>
                  <span className="text-xs text-mh-slate-200 font-medium truncate max-w-[90px]">{tx(coreVisage.name)}</span>
                </div>
                <span className="text-[10px] px-1 py-0.5 rounded bg-mh-slate-700 text-mh-slate-300 font-mono">{coreVisage.points}{tx('pt')}</span>
              </button>
            )}
            {([2, 3, 4, 5] as const).map((slot) => {
              const e = supportSlots[String(slot) as '2'];
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setShowCardSlots(true)}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded bg-mh-slate-800/80 border border-mh-slate-700/60 text-xs shrink-0 cursor-pointer hover:border-mh-slate-500 transition-colors text-left"
                  title={e ? tx('Slot {slot}: any {points}-point {name} card', { slot, points: e.points, name: getInkConfig(e.ink).name }) : tx('Slot {slot}: Empty', { slot })}
                >
                  <div className="w-6 h-6 rounded overflow-hidden">
                    {e ? <SupportSlotTile ink={e.ink} points={e.points} size="sm" className="border-0 [&>span]:hidden" /> : <div className="w-full h-full bg-mh-slate-700/50" />}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold leading-tight text-mh-slate-400">{tx('Slot')}{' '}{slot}</span>
                    <span className="text-xs text-mh-slate-200 font-medium truncate max-w-[90px]">
                      {e ? tx(getInkConfig(e.ink).shortName) : <span className="text-mh-slate-500 font-normal">{tx('Empty')}</span>}
                    </span>
                  </div>
                  {e && <span className="text-[10px] px-1 py-0.5 rounded bg-mh-slate-700 text-mh-slate-300 font-mono">{e.points}{tx('pt')}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-lg border border-dashed border-mh-slate-700/60 bg-mh-slate-800/20 text-center text-xs text-mh-slate-400">
          {tx('Visage card selection is hidden. Click')}{' '}
          <button
            type="button"
            onClick={() => setShowCardSlots(true)}
            className="text-[var(--theme-accent)] hover:underline font-medium cursor-pointer"
          >
            {tx('I\'ll Select My Own Cards')}
          </button>{' '}
          {tx('or')}{' '}
          <button
            type="button"
            onClick={() => navigate('/gallery/sets?from=planner')}
            className="text-[var(--theme-accent)] hover:underline font-medium cursor-pointer"
          >
            {tx('Load a Visage Set')}
          </button>
          .
        </div>
      )}

      {/* Proof of Mastery — Hunting Master I toggle (shown once a Core card is equipped) */}
      {(coreVisage || hasHuntingMaster) && (
        <label
          className={cn(
            'flex items-start sm:items-center justify-between gap-2.5 p-2.5 rounded-lg border transition-all cursor-pointer select-none',
            hasHuntingMaster
              ? 'border-rarity-5/50 bg-rarity-5/10 shadow-sm'
              : 'border-mh-slate-700/70 bg-mh-slate-800/40 hover:border-mh-slate-600 hover:bg-mh-slate-800/60',
          )}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <input
              type="checkbox"
              checked={hasHuntingMaster}
              onChange={() => toggleBuildException('hunting_master_1')}
              className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 rounded border-mh-slate-600 accent-amber-400 cursor-pointer"
            />
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-white">
                  {tx('Proof of Mastery — Hunting Master I')}
                </span>
                {hasHuntingMaster && (
                  <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-rarity-5 text-black">
                    {tx('Active')}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-mh-slate-300 leading-snug mt-0.5">
                {hasHuntingMaster
                  ? tx('Core slot card ({value}) counts as 2 cards toward its Ink set bonus.', { value: coreInkConfig?.name || 'Core' })
                  : tx('Core slot card counts as 2 cards toward its Ink set bonus ({value}).', { value: coreInkConfig?.name || 'Core' })}
              </p>
            </div>
          </div>
        </label>
      )}

      {/* Two-set bonus restriction warning (only when 3+2 split is active without Hunting Master I) */}
      {!hasHuntingMaster && coreHas4pc && (hasTwoSetsConflict || (coreInkCount === 3 && secondaryInks.length > 0)) && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10">
          <span className="text-amber-400 text-sm shrink-0 mt-0.5">⚠</span>
          <div className="flex flex-col gap-0.5 text-[11px] text-amber-200 leading-snug">
            <span className="font-bold text-amber-300">
              {tx('Two-Set Bonus Restriction')}
            </span>
            <p className="text-amber-300/90">
              {tx('Without Hunting Master I, you cannot activate both the 4-piece bonus of')}{' '}{tx(coreInkConfig?.name || tx('your Core set'))}{' '}{tx('and a second set\'s 2-piece bonus in 5 slots. Check')}{' '}<strong>{tx('Proof of Mastery — Hunting Master I')}</strong>{' '}{tx('above if you have it unlocked.')}
            </p>
          </div>
        </div>
      )}

      {/* Ink Set Progress */}
      {activeInks.length > 0 && (
        <div className="flex flex-col gap-3 pt-2 border-t border-mh-slate-800">
          <span className="text-[10px] font-bold text-mh-slate-500 uppercase tracking-wider">{tx('Set Bonuses')}</span>
          {activeInks.map(([ink, count]) => {
            const isCoreInk = getInkConfig(ink).id === coreInk;
            const c = getInkConfig(ink);
            const bonuses = resolveInkThresholds(ink, setBonusSkills);
            const maxPips = bonuses.length > 0 ? Math.max(...bonuses.map((b) => b.pieces)) : 4;
            const milestoneSet = new Set<number>(bonuses.length > 0 ? bonuses.map((b) => b.pieces) : [2, 4]);

            return (
              <div key={ink} data-ink-set={ink} className="flex flex-col gap-2">
                {/* Name + progress bar row */}
                <div className="flex items-center gap-2">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${c.dotColor} text-white`}>
                    <InkIconComponent iconName={c.iconName} size={10} />
                  </div>
                  <span className={`text-xs font-bold shrink-0 ${c.text}`}>{tx(c.name)}</span>
                  {isCoreInk && hasHuntingMaster && (
                    <span
                      title={tx('Proof of Mastery — Hunting Master I: Core card counts as 2')}
                      className="text-[9px] font-bold px-1 py-0.2 rounded bg-rarity-5/20 text-rarity-5 border border-rarity-5/40 shrink-0"
                    >
                      {tx('+1 Core')}
                    </span>
                  )}
                  {/* Plus button to add card for this ink */}
                  {(() => {
                    const firstEmptySlot = ([2, 3, 4, 5] as const).find(s => !supportSlots[String(s) as '2']);
                    if (!firstEmptySlot) return null;
                    return (
                      <button
                        onClick={() => addSupportInk(ink)}
                        title={tx('Add {name} card', { name: c.name })}
                        className="w-4 h-4 flex items-center justify-center rounded-full bg-mh-slate-700/50 hover:bg-mh-slate-600 text-mh-slate-400 hover:text-white transition-colors"
                      >
                        <Plus size={10} strokeWidth={3} />
                      </button>
                    );
                  })()}
                  {/* Auto-fill slots 2–5 with this ink (respects All Cards / My Collection) */}
                  {coreVisage && (
                    <button
                      type="button"
                      onClick={() => autoFillInk(ink)}
                      title={useMine
                        ? tx('Fill the empty slots 2–5 with {shortName} (highest points you own)', { shortName: c.shortName })
                        : tx('Fill the empty slots 2–5 with {shortName} (highest points that fit)', { shortName: c.shortName })}
                      className="h-4 px-1.5 flex items-center justify-center rounded-full bg-mh-slate-700/50 hover:bg-mh-slate-600 text-[9px] font-bold uppercase tracking-wide text-mh-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {tx('auto')}
                    </button>
                  )}
                  {/* Pip progress bar */}
                  <div className="flex gap-1 ml-auto">
                    {Array.from({ length: maxPips }).map((_, i) => {
                      const pipNum = i + 1;
                      const filled = pipNum <= count;
                      const isMilestone = milestoneSet.has(pipNum);
                      return (
                        <div
                          key={i}
                          data-ink-pip={pipNum}
                          data-filled={filled ? 'true' : 'false'}
                          data-milestone={isMilestone ? 'true' : 'false'}
                          className={`rounded-sm transition-all ${isMilestone ? 'w-2.5 h-4' : 'w-2 h-3'} ${
                            filled ? c.dotColor : 'bg-mh-slate-700'
                          } ${filled && isMilestone ? 'ring-1 ring-white/30' : ''}`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Bonus thresholds */}
                {bonuses.length > 0 ? (
                  <div className="flex flex-col gap-1 pl-4 border-l border-mh-slate-700/50 ml-2">
                    {bonuses.map(({ pieces, description }) => {
                      const achieved = count >= pieces;
                      return (
                        <div
                          key={pieces}
                          data-threshold-pieces={pieces}
                          data-achieved={achieved ? 'true' : 'false'}
                          className={`flex gap-2 items-start text-[11px] leading-snug transition-colors pl-2 ${
                            achieved ? 'text-mh-slate-100' : 'text-mh-slate-600'
                          }`}
                        >
                          <span className={`shrink-0 font-black text-[10px] mt-0.5 ${achieved ? c.text : 'text-mh-slate-700'} ${achieved ? c.bg + ' px-1 rounded' : ''}`}>
                            {pieces}{tx('pc')}
                          </span>
                          <span className={achieved ? 'font-semibold' : 'opacity-40'}>
                            {tx(description || tx('No description available.'))}
                          </span>
                          {achieved && <span className="ml-auto shrink-0 text-[9px] font-bold text-green-400">✓</span>}
                        </div>
                      );
                    })}
                    {/* Hint for next milestone if not yet at max */}
                    {count < maxPips && (() => {
                      const next = bonuses.find(b => b.pieces > count);
                      return next ? (
                        <p className="text-[10px] text-mh-slate-600 italic mt-0.5 pl-2">
                          {next.pieces - count}{' '}{tx('more card')}{next.pieces - count > 1 ? 's' : ''}{' '}{tx('for')}{' '}{next.pieces}{tx('-piece bonus')}
                        </p>
                      ) : null;
                    })()}
                  </div>
                ) : isLoadingSetBonuses ? (
                  <p className="text-[10px] text-mh-slate-500 pl-4 italic ml-2 border-l border-mh-slate-700/50">{tx('Loading set bonus…')}</p>
                ) : (
                  <p className="text-[10px] text-mh-slate-600 pl-4 italic ml-2 border-l border-mh-slate-700/50">{tx('Bonus data not yet available.')}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
