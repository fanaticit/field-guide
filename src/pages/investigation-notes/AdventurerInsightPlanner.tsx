// ─────────────────────────────────────────────────────────────
// AdventurerInsightPlanner — the Insights section of an adventurer's profile.
//
//  • Level track: the seven Insight medallions with the points each level needs.
//    Recruited: tapping a medallion sets your Insight level. Not recruited: it previews a level.
//  • Points bar: how many Insight Points your picks use against what your level gives.
//  • Insight cards: text first (name, cost, full description), tap to equip. Cards your points
//    can't cover are locked and show the level they'd need ("Plan beyond my level" lifts the lock to plan ahead).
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
import { useT } from '../../i18n/useT';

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
  const tx = useT();
  return (
    <>
      {parseInsightMarkup(text).map((p, i) =>
        p.tag === 'orange' ? (
          <span key={i} className={cn('font-semibold', dark ? 'text-[#9a3d0b]' : 'text-amber-300')}>
            {tx(p.text)}
          </span>
        ) : p.tag === 'uncommon' ? (
          <span key={i} className={cn('font-semibold', dark ? 'text-[#1f6b3a]' : 'text-emerald-300')}>
            {tx(p.text)}
          </span>
        ) : p.tag === 'term' ? (
          <span
            key={i}
            className={cn(
              'underline decoration-dotted underline-offset-2',
              dark ? 'decoration-[#7a6040] text-[#2e2010]' : 'decoration-mh-slate-500 text-mh-slate-100',
            )}
          >
            {tx(p.text)}
          </span>
        ) : (
          <span key={i}>{tx(p.text)}</span>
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
  /** 'wide': a little more padding for the large-screen column. Cards size themselves to fit either way. */
  layout?: 'stacked' | 'wide';
}

export default function AdventurerInsightPlanner({
  adventurer,
  isRecruited,
  insightLevel,
  onSetInsight,
  layout = 'stacked',
}: Props) {
  const tx = useT();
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
        <span className="text-xs font-bold uppercase tracking-wider text-mh-slate-300">{tx('Insight Level')}</span>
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

  const isPicked = (i: AdventurerInsight) => picks.includes(i.id);
  const neededWith = (i: AdventurerInsight) => levelNeeded([...selected, i], levelPoints);
  const fits = (i: AdventurerInsight) => isPicked(i) || selectionCost([...selected, i], level) <= budget;

  const toggle = (i: AdventurerInsight) => {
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
   * One insight card, text first: name, type and cost, then the full description across the
   * card's width, with the skill image faded into the middle of the card behind the text.
   * Cards sit in a grid that never makes them narrower than ~15rem, so the description is
   * always readable on the card itself.
   */
  const card = (i: AdventurerInsight) => {
    const picked = isPicked(i);
    const locked = !picked && !fits(i) && !planAhead;
    const lvlFor = neededWith(i);
    const cost = insightCost(i, level);
    const free = cost === 0 && i.cost > 0;
    const t = i.type ? typeIcon.get(i.type) : undefined;
    const text = tx(i.description_markup || i.description || '');
    return (
      <button
        key={i.id}
        type="button"
        onClick={() => toggle(i)}
        aria-pressed={picked}
        title={locked ? tx('Needs Insight Lv {value} with your other picks', { value: lvlFor ?? 7 }) : undefined}
        className={cn(
          'group relative flex h-full flex-col gap-2.5 overflow-hidden rounded-xl border-2 px-5 py-4 text-left transition-all duration-200',
          picked
            ? 'border-mh-gold-400 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
            : locked
              ? 'border-mh-slate-700'
              : 'border-[#6b5434] hover:border-mh-gold-500/70',
        )}
        style={{ backgroundImage: `url(${PARCHMENT})`, backgroundSize: '100% 100%' }}
      >
        {/* Skill image, faded into the middle of the card behind the text */}
        {i.icon && (
          <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <img
              src={i.icon}
              alt=""
              loading="lazy"
              className={cn(
                'h-[78%] max-h-44 w-auto object-contain opacity-[0.24] transition-opacity group-hover:opacity-[0.36]',
                picked && 'opacity-[0.36]',
                locked && 'grayscale',
              )}
            />
          </span>
        )}

        {/* Header: name + type, cost */}
        <span className="relative flex items-start gap-2.5">
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-display text-[15px] font-bold leading-tight text-[#2e2010]">{tx(i.name)}</span>
            <span className="flex flex-wrap items-center gap-1">
              {t && (
                <span className="inline-flex items-center gap-1 rounded bg-[#3b2a17]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#4a3520]">
                  {t.icon && <img src={t.icon} alt="" className="h-3.5 w-3.5 object-contain" />}
                  {tx(t.name)}
                </span>
              )}
              {!i.is_live && (
                <span className="rounded-full border border-amber-500/60 bg-amber-950/90 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200">
                  {tx('Not in game')}
                </span>
              )}
            </span>
          </span>
          {picked && (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mh-gold-500 text-slate-950 shadow">
              <Check size={13} strokeWidth={3} />
            </span>
          )}
          <span
            className={cn(
              'shrink-0 rounded-md px-2 py-1 text-xs font-black leading-none shadow',
              free ? 'bg-emerald-600 text-white' : picked ? 'bg-mh-gold-500 text-slate-950' : 'bg-[#3b2a17] text-amber-100',
            )}
          >
            {free ? (
              <>
                <s className="mr-0.5 opacity-70">{i.cost}</s>{tx('Free')}
              </>
            ) : (
              cost
            )}
          </span>
        </span>

        {/* Description: the important part */}
        {text && (
          <span className={cn('relative whitespace-pre-line text-[13px] leading-snug text-[#3b2a17]', locked && 'opacity-75')}>
            <Markup text={text} dark />
          </span>
        )}

        {/* Footer: lock reason on the left, the skill icon on the right */}
        {(locked || i.icon) && (
          <span className="relative mt-auto flex items-end justify-between gap-2">
            {locked ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                <Lock size={10} /> {lvlFor ? tx('Needs Insight Lv {lvlFor}', { lvlFor }) : tx('Too many points')}
              </span>
            ) : (
              <span />
            )}
            {i.icon && (
              <img
                src={i.icon}
                alt=""
                loading="lazy"
                className={cn('-mb-1 -mr-2 h-10 w-10 shrink-0 object-contain drop-shadow', locked && 'grayscale opacity-60')}
              />
            )}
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
              <img src={set.item_icon} alt="" className="h-10 w-10 shrink-0 object-contain" title={tx(set.item_description ?? '')} />
            )}
            <div className="min-w-0">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mh-gold-300">
                <Sparkles size={13} />{' '}{tx('Insights')}
              </h4>
              {set.item_name && (
                <p className="truncate text-[11px] text-mh-slate-400" title={tx(set.item_description ?? '')}>
                  {tx('Points from')}{' '}<span className="text-mh-slate-200">{tx(set.item_name)}</span>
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
            <div className="text-[10px] uppercase tracking-wider text-mh-slate-400">{tx('Insight Points')}</div>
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
                {tx(s.weapon)}
                {!isReleasedSet(s) && <span className="ml-1 text-[9px] font-black uppercase opacity-80">{tx('· soon')}</span>}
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
                  title={isRecruited ? tx('Set your Insight level to {lvl}', { lvl }) : tx('Preview Insight Lv {lvl}', { lvl })}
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
                    {tx(ROMAN[idx])}
                  </span>
                  <span className={cn('font-mono text-[9px]', reached ? 'text-mh-slate-300' : 'text-mh-slate-600')}>{pts}{' '}{tx('pts')}</span>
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
                    <span className="font-semibold text-white">{tx(i.name)}: </span>
                    <Markup text={tx(i.description_markup || i.description || '')} />
                  </span>
                </li>
              ))}
              {/* Max Insight bonus, only when it's actually saving points */}
              {freeCommonSavings > 0 && (
                <li className="flex gap-2 border-t border-white/10 pt-1 text-[11px] leading-snug text-emerald-300">
                  <Sparkles size={12} className="mt-0.5 shrink-0" />
                  <span>
                    <span className="font-semibold">{tx('Max Insight bonus:')}{' '}</span>
                    {tx('Common insights cost no points, saving you')}{' '}{freeCommonSavings}{' '}{tx('points.')}
                  </span>
                </li>
              )}
            </ul>
          )}
          <p className="mt-1 text-center text-[10px] text-mh-slate-500">
            {isRecruited
              ? `Your Insight level: ${level === INSIGHT_MAX_LEVEL ? 'Max' : `Lv ${level}`}. Tap a medallion to change it.`
              : tx('Not recruited yet: tap a medallion to preview that Insight level.')}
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
              ? tx('Tap insights to equip them. Insight Lv {level} gives {budget} points.', { level, budget })
              : need === null
                ? tx('This selection needs more than the {maxPoints} points Insight Lv 7 gives.', { maxPoints })
                : need <= level
                  ? tx('Fits at {value}Insight Lv {level}: {used} of {budget} points used, {value2} spare. Needs Lv {need} or higher.', { value: isRecruited ? 'your ' : '', level, used, budget, value2: budget - used, need })
                  : tx('Needs Insight Lv {need} ({needPts} points): {value} more than {value2} Lv {level}.', { need, needPts, value: needPts - budget, value2: isRecruited ? 'you have at' : '', level })}
          </p>
        </div>

        <p className="text-[11px] text-mh-slate-500">{tx('Tap a card to equip or remove it.')}</p>

        {/* Unique insights */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
            <span>{tx('Unique Insights')}</span>
            <span className="font-mono normal-case tracking-normal">{uniques[0]?.cost ?? 30}{' '}{tx('points each')}</span>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-2.5">
            {uniques.map((i) => card(i))}
          </div>
        </div>

        {/* Common insights */}
        {commons.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
              <span>{tx('Common Insights')}</span>
              <span className="font-mono normal-case tracking-normal text-emerald-300/80">{tx('Free from Lv 7')}</span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-2.5">
              {commons.map((i) => card(i))}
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
            {tx('Plan beyond my level')}
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {loadouts.map((l) => (
              <button
                key={l.loadout}
                type="button"
                onClick={() => applyLoadout(l.cards)}
                className="flex items-center gap-1 rounded-lg border border-mh-gold-500/40 bg-mh-gold-500/10 px-2 py-1 text-[11px] font-semibold text-mh-gold-300 hover:bg-mh-gold-500/20"
                title={tx(l.cards.join(', '))}
              >
                <Wand2 size={11} />{' '}{tx('Recommended')}{' '}{l.loadout}
              </button>
            ))}
            <button
              type="button"
              onClick={() => savePicks([])}
              disabled={!picks.length}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-semibold text-mh-slate-300 hover:text-white disabled:opacity-40"
            >
              <RotateCcw size={11} />{' '}{tx('Clear')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
