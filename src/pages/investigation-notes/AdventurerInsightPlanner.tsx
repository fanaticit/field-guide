// ─────────────────────────────────────────────────────────────
// AdventurerInsightPlanner — the Insights section of an adventurer's profile.
//
//  • Level track: the seven Insight medallions with the points each level needs.
//    Recruited: tapping a medallion sets your Insight level. Not recruited: it previews a level.
//  • Points bar: how many Insight Points your picks use against what your level gives.
//  • Insight cards: tap to equip. Cards your points can't cover are locked and show the
//    level they'd need ("Plan beyond my level" lifts the lock to plan ahead).
//  • Fated Adventurer: one insight set per weapon, plus the game's recommended loadouts.
// Picks are remembered in this browser per adventurer and weapon.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { Check, Lock, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import type { DBAdventurer } from '../../data/schemas/adventurer';
import { WEAPON_TYPES } from '../../data/core/weapon-types';
import {
  useAdventurerInsights,
  useInsightTypes,
  type AdventurerInsight,
  type AdventurerInsightSet,
} from '../../hooks/useAdventurerInsights';
import {
  DEFAULT_LEVEL_POINTS,
  INSIGHT_MAX_LEVEL,
  insightCost,
  levelNeeded,
  parseInsightMarkup,
  pointsAtLevel,
  selectionCost,
} from '../../lib/insights';
import { cn } from '../../lib/utils';
import { InsightRow } from './AdventurerInsight';
import { useAuthStore } from '../../store/authStore';
import SpoilerIndicator from '../../components/spoilers/SpoilerIndicator';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const nodeIcon = (level: number, reached: boolean) =>
  `/images/insights/nodes/MasteryNodeIcon_${reached ? 10 + level : `0${level}`}.webp`;
const PARCHMENT = '/images/insights/backgrounds/Role_Talent_Image1.webp';
const PANEL_BG = '/images/insights/backgrounds/Role_Talent_PreviewBg.webp';

const storageKey = (advId: string, weaponType: number) => `fg_insight_plan:${advId}:${weaponType}`;

function readPicks(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Game text with its highlights. `dark` = dark ink for the parchment cards. */
function Markup({ text, dark = false }: { text: string; dark?: boolean }) {
  return (
    <>
      {parseInsightMarkup(text).map((p, i) =>
        p.tag === 'orange' ? (
          <span key={i} className={cn('font-semibold', dark ? 'text-[#9a3d0b]' : 'text-amber-300')}>
            {p.text}
          </span>
        ) : p.tag === 'uncommon' ? (
          <span key={i} className={cn('font-semibold', dark ? 'text-[#1f6b3a]' : 'text-emerald-300')}>
            {p.text}
          </span>
        ) : p.tag === 'term' ? (
          <span
            key={i}
            className={cn(
              'underline decoration-dotted underline-offset-2',
              dark ? 'decoration-[#7a6040] text-[#2e2010]' : 'decoration-mh-slate-500 text-mh-slate-100',
            )}
          >
            {p.text}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

interface Props {
  adventurer: DBAdventurer;
  isRecruited: boolean;
  /** 1-7 when recruited */
  insightLevel: number;
  onSetInsight?: (level: number) => void;
  /** 'wide': cards on the left, details column on the right (large screens). Default: one column. */
  layout?: 'stacked' | 'wide';
}

export default function AdventurerInsightPlanner({
  adventurer,
  isRecruited,
  insightLevel,
  onSetInsight,
  layout = 'stacked',
}: Props) {
  const wide = layout === 'wide';
  const { data: sets = [], isError } = useAdventurerInsights(adventurer.id);
  const { data: types = [] } = useInsightTypes();
  const typeIcon = useMemo(() => new Map(types.map((t) => [t.name, t])), [types]);

  // Spoilers: insights not in the game yet, and Fated weapons not released, only show with spoilers on
  const spoilersOn = useAuthStore((st) => Boolean(st.profile?.show_spoilers));
  const isReleasedSet = (s: AdventurerInsightSet) =>
    s.weapon_type === 0 || (s.game_status ?? '').toLowerCase().startsWith('in game');
  const playableSets = useMemo(
    () => sets.filter((s) => spoilersOn || s.weapon_type === 0 || (s.game_status ?? '').toLowerCase().startsWith('in game')),
    [sets, spoilersOn],
  );
  /** Insights not in the game yet for this adventurer (all weapons) */
  const unreleasedCount = useMemo(
    () => sets.reduce((n, s) => n + s.insights.filter((i) => !i.is_live).length, 0),
    [sets],
  );
  const defaultWeaponType = useMemo(() => {
    if (!adventurer.is_default) return 0;
    const weaponName = WEAPON_TYPES.find((w) => w.id === adventurer.weapon_type)?.name;
    return (playableSets.find((s) => s.weapon === weaponName) ?? playableSets[0])?.weapon_type ?? 0;
  }, [adventurer.is_default, adventurer.weapon_type, playableSets]);
  const [weaponType, setWeaponType] = useState<number | null>(null);
  const activeWeaponType = weaponType ?? defaultWeaponType;
  const set: AdventurerInsightSet | undefined =
    playableSets.find((s) => s.weapon_type === activeWeaponType) ?? playableSets[0];

  const [previewLevel, setPreviewLevel] = useState(INSIGHT_MAX_LEVEL);
  const level = isRecruited ? Math.max(1, insightLevel) : previewLevel;
  const [planAhead, setPlanAhead] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);

  // Picks, remembered per adventurer + weapon
  const key = set ? storageKey(adventurer.id, set.weapon_type) : '';
  const [picks, setPicks] = useState<string[]>([]);
  useEffect(() => {
    if (key) setPicks(readPicks(key));
  }, [key]);
  const savePicks = (next: string[]) => {
    setPicks(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  // No insight data (not imported yet, or failed to load): keep the plain level buttons
  const visibleInsights = set ? set.insights.filter((i) => spoilersOn || i.is_live) : [];

  if (isError || !set || visibleInsights.length === 0) {
    if (!isRecruited || !onSetInsight) return null;
    return (
      <div className="space-y-2 rounded-xl border border-mh-slate-800 bg-mh-slate-950/80 p-4">
        <span className="text-xs font-bold uppercase tracking-wider text-mh-slate-300">Insight Level</span>
        <InsightRow level={Math.max(1, insightLevel)} onChange={onSetInsight} />
      </div>
    );
  }

  const levelPoints = set.level_points.length === INSIGHT_MAX_LEVEL ? set.level_points : DEFAULT_LEVEL_POINTS;
  const maxPoints = levelPoints[levelPoints.length - 1] || 1;
  const byId = new Map(visibleInsights.map((i) => [i.id, i]));
  const selected = picks.map((id) => byId.get(id)).filter((i): i is AdventurerInsight => Boolean(i));
  const budget = pointsAtLevel(levelPoints, level);
  const used = selectionCost(selected, level);
  const need = selected.length ? levelNeeded(selected, levelPoints) : null;
  const uniques = visibleInsights.filter((i) => i.kind === 'Unique');
  const commons = visibleInsights.filter((i) => i.kind === 'Common');
  // Recommended loadouts that use an insight hidden by spoilers are hidden too
  const loadouts = set.recommended_loadouts.filter((l) =>
    l.cards.every((name) => visibleInsights.some((i) => i.name === name)),
  );
  const focus = byId.get(focusId ?? '') ?? selected[selected.length - 1] ?? uniques[0];

  const isPicked = (i: AdventurerInsight) => picks.includes(i.id);
  const neededWith = (i: AdventurerInsight) => levelNeeded([...selected, i], levelPoints);
  const fits = (i: AdventurerInsight) => isPicked(i) || selectionCost([...selected, i], level) <= budget;

  const toggle = (i: AdventurerInsight) => {
    setFocusId(i.id);
    if (isPicked(i)) savePicks(picks.filter((id) => id !== i.id));
    else if (fits(i) || planAhead) savePicks([...picks, i.id]);
  };

  const setLevel = (lvl: number) => {
    if (isRecruited) onSetInsight?.(lvl);
    else setPreviewLevel(lvl);
  };

  const applyLoadout = (cards: string[]) => {
    const ids = cards.map((name) => visibleInsights.find((i) => i.name === name)?.id).filter((x): x is string => Boolean(x));
    savePicks(ids);
    setPlanAhead(true);
  };

  /**
   * One insight card. Sized by container queries, so it adapts to the space it gets:
   *  • In a narrow area (under 26rem, the "ins" container): one column of wide rows,
   *    icon on the left and the full name + description beside it.
   *  • With room: a parchment card whose icon and text scale with the card's own width (cqw),
   *    showing the description too once the card is wide enough to read it.
   */
  const card = (i: AdventurerInsight, small: boolean) => {
    const picked = isPicked(i);
    const locked = !picked && !fits(i) && !planAhead;
    const lvlFor = neededWith(i);
    const cost = insightCost(i, level);
    const free = cost === 0 && i.cost > 0;
    const t = i.type ? typeIcon.get(i.type) : undefined;
    return (
      <button
        key={i.id}
        type="button"
        onClick={() => toggle(i)}
        onMouseEnter={() => setFocusId(i.id)}
        onFocus={() => setFocusId(i.id)}
        aria-pressed={picked}
        title={locked ? `Needs Insight Lv ${lvlFor ?? 7} with your other picks` : i.name}
        className={cn(
          '@container group relative flex h-full flex-row items-center gap-3 overflow-hidden rounded-xl border-2 p-2.5 pr-14 text-left transition-all duration-200',
          '@min-[26rem]/ins:flex-col @min-[26rem]/ins:items-center @min-[26rem]/ins:gap-[3cqw] @min-[26rem]/ins:px-[6cqw] @min-[26rem]/ins:pt-[9cqw] @min-[26rem]/ins:pb-8 @min-[26rem]/ins:text-center',
          picked
            ? 'border-mh-gold-400 shadow-[0_0_16px_rgba(251,191,36,0.45)] -translate-y-0.5'
            : locked
              ? 'border-mh-slate-700 opacity-55 grayscale'
              : 'border-[#6b5434] hover:border-mh-gold-500/70 hover:-translate-y-0.5',
          focus?.id === i.id && !picked && 'ring-1 ring-mh-gold-500/50',
        )}
        style={{ backgroundImage: `url(${PARCHMENT})`, backgroundSize: '100% 100%' }}
      >
        {/* cost */}
        <span
          className={cn(
            'absolute right-1.5 top-1.5 z-10 rounded-md px-2 py-1 text-xs font-black leading-none shadow',
            '@min-[26rem]/ins:text-[clamp(11px,6cqw,16px)]',
            free ? 'bg-emerald-600 text-white' : picked ? 'bg-mh-gold-500 text-slate-950' : 'bg-[#3b2a17] text-amber-100',
          )}
        >
          {free ? (
            <>
              <s className="mr-0.5 opacity-70">{i.cost}</s>Free
            </>
          ) : (
            cost
          )}
        </span>
        {/* type */}
        {t?.icon && (
          <img
            src={t.icon}
            alt={t.name}
            title={t.name}
            className={cn('absolute left-1.5 top-1.5 z-10 h-6 w-6 object-contain drop-shadow', '@min-[26rem]/ins:h-[13cqw] @min-[26rem]/ins:w-[13cqw] @min-[26rem]/ins:max-h-9 @min-[26rem]/ins:max-w-9')}
          />
        )}
        {i.icon && (
          <img
            src={i.icon}
            alt=""
            loading="lazy"
            className={cn(
              'aspect-square shrink-0 object-contain',
              small ? 'h-12 w-12' : 'h-16 w-16',
              '@min-[26rem]/ins:h-auto @min-[26rem]/ins:w-[54cqw]',
              t?.icon && 'ml-6',
              '@min-[26rem]/ins:ml-0',
            )}
          />
        )}
        <span className={cn('flex min-w-0 flex-1 flex-col gap-1', '@min-[26rem]/ins:w-full @min-[26rem]/ins:items-center @min-[26rem]/ins:flex-none')}>
          <span
            className={cn(
              'font-display font-bold leading-tight text-[#3b2a17]',
              small ? 'text-[13px]' : 'text-sm',
              small ? '@min-[26rem]/ins:text-[clamp(11px,8.5cqw,19px)]' : '@min-[26rem]/ins:text-[clamp(12px,8cqw,22px)]',
            )}
          >
            {i.name}
          </span>
          {!i.is_live && (
            <span className="self-start rounded-full border border-amber-500/60 bg-amber-950/90 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200 @min-[26rem]/ins:self-center">
              Not in game
            </span>
          )}
          {(i.description_markup || i.description) && (
            <span
              className={cn(
                'whitespace-pre-line text-xs leading-snug text-[#4a3520]',
                '@min-[26rem]/ins:text-[clamp(10px,5.2cqw,14px)]',
                '@max-[10rem]:hidden', // card too narrow to read it: the details panel shows it instead
              )}
            >
              <Markup text={i.description_markup || i.description || ''} dark />
            </span>
          )}
        </span>
        {picked && (
          <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-mh-gold-500 text-slate-950 shadow">
            <Check size={14} strokeWidth={3} />
          </span>
        )}
        {locked && (
          <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
            <Lock size={10} /> {lvlFor ? `Needs Lv ${lvlFor}` : 'Too many'}
          </span>
        )}
      </button>
    );
  };

  const needPts = need ? pointsAtLevel(levelPoints, need) : 0;
  // Points the Lv 7 rule ("Common insights cost no points") is saving on the current picks
  const freeCommonSavings = selected.reduce((sum, i) => sum + (i.cost - insightCost(i, level)), 0);

  return (
    <section className="relative overflow-hidden rounded-xl border border-mh-gold-500/30 bg-mh-slate-950">
      <img src={PANEL_BG} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="absolute inset-0 bg-gradient-to-b from-mh-slate-950/60 via-mh-slate-950/80 to-mh-slate-950" aria-hidden />

      <div className={cn('relative space-y-4', wide ? 'p-5' : 'p-4')}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {set.item_icon && (
              <img src={set.item_icon} alt="" className="h-10 w-10 shrink-0 object-contain" title={set.item_description ?? ''} />
            )}
            <div className="min-w-0">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mh-gold-300">
                <Sparkles size={13} /> Insights
              </h4>
              {set.item_name && (
                <p className="truncate text-[11px] text-mh-slate-400" title={set.item_description ?? ''}>
                  Points from <span className="text-mh-slate-200">{set.item_name}</span>
                </p>
              )}
              <SpoilerIndicator shown={unreleasedCount} hidden={unreleasedCount} noun="unreleased insights" className="mt-1.5" />
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-lg font-black leading-none text-white">
              {used}
              <span className="text-xs font-bold text-mh-slate-400"> / {budget}</span>
            </div>
            <div className="text-[10px] uppercase tracking-wider text-mh-slate-400">Insight Points</div>
          </div>
        </div>

        {/* Fated Adventurer: weapon sets */}
        {adventurer.is_default && playableSets.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {playableSets.map((s) => (
              <button
                key={s.weapon_type}
                type="button"
                onClick={() => setWeaponType(s.weapon_type)}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                  !isReleasedSet(s) && 'border-dashed',
                  s.weapon_type === set.weapon_type
                    ? 'border-mh-gold-400 bg-mh-gold-500 text-slate-950'
                    : 'border-mh-slate-700 bg-mh-slate-900/80 text-mh-slate-300 hover:text-white',
                )}
              >
                {s.weapon}
                {!isReleasedSet(s) && <span className="ml-1 text-[9px] font-black uppercase opacity-80">· soon</span>}
              </button>
            ))}
          </div>
        )}

        {/* Level track */}
        <div>
          <div className="relative grid grid-cols-7">
            <div className="absolute left-[7%] right-[7%] top-[22px] h-1 rounded-full bg-mh-slate-800" aria-hidden />
            <div
              className="absolute left-[7%] top-[22px] h-1 rounded-full bg-gradient-to-r from-amber-700 to-mh-gold-400 transition-all"
              style={{ width: `${(86 * (level - 1)) / 6}%` }}
              aria-hidden
            />
            {levelPoints.map((pts, idx) => {
              const lvl = idx + 1;
              const reached = lvl <= level;
              const isNeed = need !== null && lvl === need;
              const short = need !== null && need > level && lvl > level && lvl <= need;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  title={isRecruited ? `Set your Insight level to ${lvl}` : `Preview Insight Lv ${lvl}`}
                  className="relative z-10 flex flex-col items-center gap-0.5 group"
                >
                  <span
                    className={cn(
                      'relative flex h-11 w-11 items-center justify-center rounded-full transition-transform group-hover:scale-110',
                      short && 'ring-2 ring-red-400/80 ring-offset-1 ring-offset-mh-slate-950',
                      isNeed && !short && 'ring-2 ring-emerald-400/80 ring-offset-1 ring-offset-mh-slate-950',
                      lvl === level && 'scale-110 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]',
                    )}
                  >
                    <img src={nodeIcon(lvl, reached)} alt="" className="h-full w-full object-contain" />
                  </span>
                  <span className={cn('font-display text-[11px] font-bold', reached ? 'text-mh-gold-300' : 'text-mh-slate-500')}>
                    {ROMAN[idx]}
                  </span>
                  <span className={cn('font-mono text-[9px]', reached ? 'text-mh-slate-300' : 'text-mh-slate-600')}>{pts} pts</span>
                </button>
              );
            })}
          </div>
          {selected.length > 0 && (
            <ul className="mt-3 space-y-1 rounded-lg border border-mh-gold-500/20 bg-black/40 px-3 py-2">
              {selected.map((i) => (
                <li key={i.id} className="flex gap-2 text-[11px] leading-snug text-mh-slate-300">
                  <Check size={12} className="mt-0.5 shrink-0 text-mh-gold-400" strokeWidth={3} />
                  <span className="whitespace-pre-line">
                    <span className="font-semibold text-white">{i.name}: </span>
                    <Markup text={i.description_markup || i.description || ''} />
                  </span>
                </li>
              ))}
              {/* Max Insight bonus, only when it's actually saving points */}
              {freeCommonSavings > 0 && (
                <li className="flex gap-2 border-t border-white/10 pt-1 text-[11px] leading-snug text-emerald-300">
                  <Sparkles size={12} className="mt-0.5 shrink-0" />
                  <span>
                    <span className="font-semibold">Max Insight bonus: </span>
                    Common insights cost no points, saving you {freeCommonSavings} points.
                  </span>
                </li>
              )}
            </ul>
          )}
          <p className="mt-1 text-center text-[10px] text-mh-slate-500">
            {isRecruited
              ? `Your Insight level: ${level === INSIGHT_MAX_LEVEL ? 'Max' : `Lv ${level}`}. Tap a medallion to change it.`
              : 'Not recruited yet: tap a medallion to preview that Insight level.'}
          </p>
        </div>

        {/* Points bar */}
        <div className="space-y-1.5">
          <div className="relative h-3 overflow-hidden rounded-full border border-white/10 bg-mh-slate-900">
            <div className="absolute inset-y-0 left-0 bg-mh-gold-500/15" style={{ width: `${(100 * budget) / maxPoints}%` }} />
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-600 to-mh-gold-400 transition-all"
              style={{ width: `${(100 * Math.min(used, budget)) / maxPoints}%` }}
            />
            {used > budget && (
              <div
                className="absolute inset-y-0 bg-[repeating-linear-gradient(135deg,rgba(248,113,113,0.9)_0_6px,rgba(127,29,29,0.9)_6px_12px)] transition-all"
                style={{ left: `${(100 * budget) / maxPoints}%`, width: `${(100 * (used - budget)) / maxPoints}%` }}
              />
            )}
            {levelPoints.slice(1).map((p) => (
              <div key={p} className="absolute inset-y-0 w-px bg-black/50" style={{ left: `${(100 * p) / maxPoints}%` }} />
            ))}
          </div>
          <p
            className={cn(
              'text-[11px] leading-snug',
              !selected.length ? 'text-mh-slate-400' : need !== null && need <= level ? 'text-emerald-300' : 'text-amber-200',
            )}
          >
            {!selected.length
              ? `Tap insights to equip them. Insight Lv ${level} gives ${budget} points.`
              : need === null
                ? `This selection needs more than the ${maxPoints} points Insight Lv 7 gives.`
                : need <= level
                  ? `Fits at ${isRecruited ? 'your ' : ''}Insight Lv ${level}: ${used} of ${budget} points used, ${budget - used} spare. Needs Lv ${need} or higher.`
                  : `Needs Insight Lv ${need} (${needPts} points): ${needPts - budget} more than ${isRecruited ? 'you have at' : ''} Lv ${level}.`}
          </p>
        </div>

        {wide ? (
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,15rem)] gap-4 items-start">
            <div className="space-y-4">
        <p className="text-[11px] text-mh-slate-500">
          {wide ? 'Point at a card to read what it does, tap it to equip.' : 'Tap a card to equip it and read what it does below.'}
        </p>

        {/* Unique insights */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
            <span>Unique Insights</span>
            <span className="font-mono normal-case tracking-normal">{uniques[0]?.cost ?? 30} points each</span>
          </div>
          <div className="@container/ins">
            <div className="grid grid-cols-1 gap-2.5 @min-[26rem]/ins:grid-cols-2 @min-[32rem]/ins:grid-cols-3">
              {uniques.map((i) => card(i, false))}
            </div>
          </div>
        </div>

        {/* Common insights */}
        {commons.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
              <span>Common Insights</span>
              <span className="font-mono normal-case tracking-normal text-emerald-300/80">Free from Lv 7</span>
            </div>
            <div className="@container/ins">
              <div className="grid grid-cols-1 gap-2.5 @min-[26rem]/ins:grid-cols-2 @min-[40rem]/ins:grid-cols-4">
                {commons.map((i) => card(i, true))}
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-mh-slate-300">
            <input
              type="checkbox"
              checked={planAhead}
              onChange={(e) => setPlanAhead(e.target.checked)}
              className="accent-mh-gold-500"
            />
            Plan beyond my level
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {loadouts.map((l) => (
              <button
                key={l.loadout}
                type="button"
                onClick={() => applyLoadout(l.cards)}
                className="flex items-center gap-1 rounded-lg border border-mh-gold-500/40 bg-mh-gold-500/10 px-2 py-1 text-[11px] font-semibold text-mh-gold-300 hover:bg-mh-gold-500/20"
                title={l.cards.join(', ')}
              >
                <Wand2 size={11} /> Recommended {l.loadout}
              </button>
            ))}
            <button
              type="button"
              onClick={() => savePicks([])}
              disabled={!picks.length}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-semibold text-mh-slate-300 hover:text-white disabled:opacity-40"
            >
              <RotateCcw size={11} /> Clear
            </button>
          </div>
        </div>
            </div>
            <div className="sticky top-0 space-y-4">
        {/* Focused insight details */}
        {focus && (
          <div className={cn('rounded-xl border border-white/10 bg-black/50 p-3', wide ? 'space-y-2.5' : 'flex gap-3')}>
            {focus.icon && (
              <div
                className={cn('shrink-0 rounded-lg border border-[#6b5434] p-1', wide ? 'mx-auto h-28 w-28' : 'h-14 w-14')}
                style={{ backgroundImage: `url(${PARCHMENT})`, backgroundSize: '100% 100%' }}
              >
                <img src={focus.icon} alt="" className="h-full w-full object-contain" />
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={cn('font-bold text-white', wide ? 'font-display text-base' : 'text-sm')}>{focus.name}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-mh-slate-300">{focus.kind}</span>
                {focus.type && (
                  <span className="flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-mh-slate-300">
                    {typeIcon.get(focus.type)?.icon && <img src={typeIcon.get(focus.type)!.icon!} alt="" className="h-3 w-3" />}
                    {focus.type}
                  </span>
                )}
                <span className="rounded bg-mh-gold-500/20 px-1.5 py-0.5 text-[9px] font-bold text-mh-gold-300">
                  {insightCost(focus, level) === 0 && focus.cost > 0 ? 'Free at Lv 7' : `${focus.cost} points`}
                </span>
              </div>
              {!focus.is_live && (
                <p className="text-[11px] font-semibold text-amber-300">Spoiler: this insight isn't in the game yet.</p>
              )}
              <p className={cn('whitespace-pre-line leading-relaxed text-mh-slate-300', wide ? 'text-[13px]' : 'text-xs')}>
                <Markup text={focus.description_markup || focus.description || ''} />
              </p>
              {!isPicked(focus) && !fits(focus) && (
                <p className="text-[11px] text-amber-300">
                  {neededWith(focus)
                    ? `Adding this needs Insight Lv ${neededWith(focus)} with your current picks.`
                    : 'Too many points with your current picks.'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Equipped insights with what they do */}
        {selected.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
              <span>Equipped ({selected.length})</span>
              <span className="font-mono normal-case tracking-normal">{used} points</span>
            </div>
            <ul className="space-y-1.5">
              {selected.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => setFocusId(i.id)}
                    className={cn(
                      'flex w-full gap-2 rounded-lg border p-2 text-left transition-colors',
                      focus?.id === i.id ? 'border-mh-gold-500/50 bg-mh-gold-500/10' : 'border-white/10 bg-black/30 hover:border-white/20',
                    )}
                  >
                    {i.icon && (
                      <span
                        className="h-9 w-9 shrink-0 rounded-md border border-[#6b5434] p-0.5"
                        style={{ backgroundImage: `url(${PARCHMENT})`, backgroundSize: '100% 100%' }}
                      >
                        <img src={i.icon} alt="" className="h-full w-full object-contain" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-white">{i.name}</span>
                        <span className="shrink-0 font-mono text-[10px] text-mh-gold-300">
                          {insightCost(i, level) === 0 && i.cost > 0 ? 'Free' : insightCost(i, level)}
                        </span>
                      </span>
                      <span className="line-clamp-2 text-[11px] leading-snug text-mh-slate-400">{i.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

            </div>
          </div>
        ) : (
          <>
        <p className="text-[11px] text-mh-slate-500">
          {wide ? 'Point at a card to read what it does, tap it to equip.' : 'Tap a card to equip it and read what it does below.'}
        </p>

        {/* Unique insights */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
            <span>Unique Insights</span>
            <span className="font-mono normal-case tracking-normal">{uniques[0]?.cost ?? 30} points each</span>
          </div>
          <div className="@container/ins">
            <div className="grid grid-cols-1 gap-2.5 @min-[26rem]/ins:grid-cols-2 @min-[32rem]/ins:grid-cols-3">
              {uniques.map((i) => card(i, false))}
            </div>
          </div>
        </div>

        {/* Common insights */}
        {commons.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
              <span>Common Insights</span>
              <span className="font-mono normal-case tracking-normal text-emerald-300/80">Free from Lv 7</span>
            </div>
            <div className="@container/ins">
              <div className="grid grid-cols-1 gap-2.5 @min-[26rem]/ins:grid-cols-2 @min-[40rem]/ins:grid-cols-4">
                {commons.map((i) => card(i, true))}
              </div>
            </div>
          </div>
        )}

        {/* Focused insight details */}
        {focus && (
          <div className={cn('rounded-xl border border-white/10 bg-black/50 p-3', wide ? 'space-y-2.5' : 'flex gap-3')}>
            {focus.icon && (
              <div
                className={cn('shrink-0 rounded-lg border border-[#6b5434] p-1', wide ? 'mx-auto h-28 w-28' : 'h-14 w-14')}
                style={{ backgroundImage: `url(${PARCHMENT})`, backgroundSize: '100% 100%' }}
              >
                <img src={focus.icon} alt="" className="h-full w-full object-contain" />
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={cn('font-bold text-white', wide ? 'font-display text-base' : 'text-sm')}>{focus.name}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-mh-slate-300">{focus.kind}</span>
                {focus.type && (
                  <span className="flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-mh-slate-300">
                    {typeIcon.get(focus.type)?.icon && <img src={typeIcon.get(focus.type)!.icon!} alt="" className="h-3 w-3" />}
                    {focus.type}
                  </span>
                )}
                <span className="rounded bg-mh-gold-500/20 px-1.5 py-0.5 text-[9px] font-bold text-mh-gold-300">
                  {insightCost(focus, level) === 0 && focus.cost > 0 ? 'Free at Lv 7' : `${focus.cost} points`}
                </span>
              </div>
              {!focus.is_live && (
                <p className="text-[11px] font-semibold text-amber-300">Spoiler: this insight isn't in the game yet.</p>
              )}
              <p className={cn('whitespace-pre-line leading-relaxed text-mh-slate-300', wide ? 'text-[13px]' : 'text-xs')}>
                <Markup text={focus.description_markup || focus.description || ''} />
              </p>
              {!isPicked(focus) && !fits(focus) && (
                <p className="text-[11px] text-amber-300">
                  {neededWith(focus)
                    ? `Adding this needs Insight Lv ${neededWith(focus)} with your current picks.`
                    : 'Too many points with your current picks.'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Equipped insights with what they do */}
        {selected.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
              <span>Equipped ({selected.length})</span>
              <span className="font-mono normal-case tracking-normal">{used} points</span>
            </div>
            <ul className="space-y-1.5">
              {selected.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => setFocusId(i.id)}
                    className={cn(
                      'flex w-full gap-2 rounded-lg border p-2 text-left transition-colors',
                      focus?.id === i.id ? 'border-mh-gold-500/50 bg-mh-gold-500/10' : 'border-white/10 bg-black/30 hover:border-white/20',
                    )}
                  >
                    {i.icon && (
                      <span
                        className="h-9 w-9 shrink-0 rounded-md border border-[#6b5434] p-0.5"
                        style={{ backgroundImage: `url(${PARCHMENT})`, backgroundSize: '100% 100%' }}
                      >
                        <img src={i.icon} alt="" className="h-full w-full object-contain" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-white">{i.name}</span>
                        <span className="shrink-0 font-mono text-[10px] text-mh-gold-300">
                          {insightCost(i, level) === 0 && i.cost > 0 ? 'Free' : insightCost(i, level)}
                        </span>
                      </span>
                      <span className="line-clamp-2 text-[11px] leading-snug text-mh-slate-400">{i.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-mh-slate-300">
            <input
              type="checkbox"
              checked={planAhead}
              onChange={(e) => setPlanAhead(e.target.checked)}
              className="accent-mh-gold-500"
            />
            Plan beyond my level
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {loadouts.map((l) => (
              <button
                key={l.loadout}
                type="button"
                onClick={() => applyLoadout(l.cards)}
                className="flex items-center gap-1 rounded-lg border border-mh-gold-500/40 bg-mh-gold-500/10 px-2 py-1 text-[11px] font-semibold text-mh-gold-300 hover:bg-mh-gold-500/20"
                title={l.cards.join(', ')}
              >
                <Wand2 size={11} /> Recommended {l.loadout}
              </button>
            ))}
            <button
              type="button"
              onClick={() => savePicks([])}
              disabled={!picks.length}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-semibold text-mh-slate-300 hover:text-white disabled:opacity-40"
            >
              <RotateCcw size={11} /> Clear
            </button>
          </div>
        </div>
          </>
        )}
      </div>
    </section>
  );
}
