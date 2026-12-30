// ─────────────────────────────────────────────────────────────
// AdventurerModal — Detailed Inspection Dialog for MHO Adventurers
// ─────────────────────────────────────────────────────────────
import { useState, useMemo } from 'react';
import { Link } from '../../i18n/router';
import { useAdminWeaponTypes } from '../../hooks/useAdminWeapons';
import {
  X,
  User,
  Swords,
  Sparkles,
  Info,
  CheckCircle2,
  Plus,
  ExternalLink,
  LayoutGrid,
  Users,
} from 'lucide-react';
import {
  type DBAdventurer,
  ADVENTURER_MAX_INSIGHT,
  ADVENTURER_ROLE_CONFIG,
  adventurerRarityBorder,
  ELEMENT_OPTIONS,
  resolveAdventurerMedia,
} from '../../data/schemas/adventurer';
import { WEAPON_TYPES } from '../../data/core/weapon-types';
import type { HunterChallenge } from '../../hooks/useHunterChallenges';
import { cn } from '../../lib/utils';
import { selectTopBondGifts, useAdventurerGifts, useAdventurerSkills, type FavouriteGift } from '../../hooks/useAdminAdventurers';
import { useAuthStore, selectIsAdmin } from '../../store/authStore';
import AdventurerRarityBadge from './AdventurerRarityBadge';
import { InsightPill, InsightRow } from './AdventurerInsight';
import AdventurerInsightPlanner from './AdventurerInsightPlanner';
import { useAdventurerInsights } from '../../hooks/useAdventurerInsights';
import { AdventurerChallengeButton, type AdventurerChallengeActions } from './AdventurerChallengeButton';
import { ROLE_ICONS } from '../../components/RoleIcon';
import { getYouTubeEmbedUrl } from '../../lib/youtube';
import YouTubeIcon from '../../components/YouTubeIcon';
import FeedbackModal from '../../components/feedback/FeedbackModal';
import AdventurerGifts, { FavouriteGiftIcons } from './AdventurerGifts';
import type { AdventurerCommunityEntry } from '../../hooks/useAdventurerCommunityStats';
import { useT } from '../../i18n/useT';

interface AdventurerModalProps {
  adventurer: DBAdventurer | null;
  open: boolean;
  onClose: () => void;
  isRecruited?: boolean;
  /** 1-7 when recruited, 0 otherwise. */
  insightLevel?: number;
  challenge?: HunterChallenge;
  onToggleRecruit?: () => void;
  onSetInsight?: (level: number) => void;
  /** Send to Challenges pop-up (goal choice, projects) */
  challengeActions?: AdventurerChallengeActions;
  onSelectWeapon?: (weapon: string) => void;
  /** How many hunters own this adventurer and how far they've raised it */
  communityStat?: AdventurerCommunityEntry;
  /** Hunters who track adventurers (the base for communityStat) */
  communityTrackers?: number;
}

export default function AdventurerModal({
  adventurer: rawAdventurer,
  open,
  onClose,
  isRecruited = false,
  insightLevel = 0,
  challenge,
  onToggleRecruit,
  onSetInsight,
  challengeActions,
  onSelectWeapon,
  communityStat,
  communityTrackers,
}: AdventurerModalProps) {
  const tx = useT();
  const isAdmin = useAuthStore(selectIsAdmin);
  const gender = useAuthStore((s) => s.profile?.equipment_gender ?? 'male');
  const adventurer = useMemo(
    () => (rawAdventurer ? resolveAdventurerMedia(rawAdventurer, gender) ?? rawAdventurer : null),
    [rawAdventurer, gender],
  );
  const [imageError, setImageError] = useState(false);
  // Once the portrait scrolls out of view, show the adventurer's icon and name in the title bar
  const [showTitleIdentity, setShowTitleIdentity] = useState(false);
  const [backgroundError, setBackgroundError] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const { data: skills = [] } = useAdventurerSkills(open ? adventurer?.id : null);
  // Same request the Bond Gifts table uses (shared cache), keeping the best and second-best point options.
  const { data: gifts = [] } = useAdventurerGifts(open ? adventurer?.id : null);
  // With insight data, large screens get a wide two-column profile: details left, Insights right
  const { data: insightSets = [] } = useAdventurerInsights(open ? adventurer?.id : null);
  const hasInsights = insightSets.some((s) => s.insights.length > 0);
  const topGifts: FavouriteGift[] = selectTopBondGifts(gifts, 2)
    .map(({ gift_id, name, icon, preference, bond_gained, multiplier }) => ({
      gift_id, name, icon, preference, bond_gained, multiplier,
    }));
  const { data: allWeaponTypes = [] } = useAdminWeaponTypes({ isActive: true });

  const availableWeaponTypes = useMemo(() => {
    const list = allWeaponTypes.filter((wt) => Array.isArray(wt.games) && wt.games.includes('mho'));
    if (list.length > 0) return list;
    return WEAPON_TYPES;
  }, [allWeaponTypes]);

  const embedUrl = useMemo(
    () => (adventurer?.youtube_url ? getYouTubeEmbedUrl(adventurer.youtube_url) : null),
    [adventurer?.youtube_url],
  );

  if (!open || !adventurer) return null;

  const roleKey = (adventurer.role === 'Disruptor' ? 'Disrupter' : adventurer.role) as 'Assault' | 'Disrupter' | 'Support';
  const roleCfg = ADVENTURER_ROLE_CONFIG[roleKey] || ADVENTURER_ROLE_CONFIG.Assault;
  const RoleIcon = ROLE_ICONS[roleKey] || ROLE_ICONS.Assault;
  const elemCfg = ELEMENT_OPTIONS[adventurer.element_specialization || 'raw'] || ELEMENT_OPTIONS.raw;
  const activeWeaponObj = WEAPON_TYPES.find((w) => w.id === adventurer.weapon_type);
  const currentInsight = isRecruited ? Math.max(1, insightLevel) : 0;
  const bondImage = adventurer.bond_image || (adventurer.id ? `/images/adventurers/${adventurer.id}_bond.png` : null);
  const hasInsight = isRecruited && currentInsight >= 1;
  const activeBgImage = (hasInsight && bondImage) ? bondImage : (adventurer.background_image ?? null);
  const showBackground = Boolean(activeBgImage) && !backgroundError;

  const insightProgress = Math.max(0, Math.min(1, (currentInsight - 1) / (ADVENTURER_MAX_INSIGHT - 1)));
  // Lv 1: 0.35 brightness, 0.35 opacity -> Lv 7 (Max): 1.0 brightness, 0.75 opacity
  const bondBrightness = hasInsight ? (0.35 + 0.65 * insightProgress) : 0.4;
  const bondOpacity = hasInsight ? (0.35 + 0.40 * insightProgress) : 0.25;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative isolate z-10 w-full max-w-xl overflow-hidden rounded-2xl border shadow-2xl animate-in zoom-in-95 duration-150',
          hasInsights && 'lg:max-w-[min(96vw,104rem)]',
          'bg-gradient-to-b from-[#161a26] to-[#0f121a]',
          isRecruited
            ? 'border-mh-gold-500/50 shadow-mh-gold-500/10'
            : 'border-mh-slate-800 shadow-black/50',
        )}
        style={adventurerRarityBorder(adventurer.rarity)}
      >
        {/* Panel background art, dimmed so text stays readable, brightness scales with insight when recruited */}
        {showBackground && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            <img
              src={activeBgImage!}
              alt=""
              onError={() => setBackgroundError(true)}
              style={hasInsight ? {
                filter: `brightness(${bondBrightness}) contrast(1.05)`,
                opacity: bondOpacity,
              } : undefined}
              className={cn('h-full w-full object-cover transition-all duration-300', !hasInsight && 'opacity-25 grayscale')}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0f121a]/60 via-[#0f121a]/80 to-[#0f121a]/95" />
          </div>
        )}

        {/* Header Bar */}
        <div className="relative flex items-center justify-between border-b border-mh-slate-800 bg-mh-slate-950/80 px-6 py-4">
          <div className="flex items-center gap-2 flex-wrap">
            {showTitleIdentity && (
              <span className="flex items-center gap-2 pr-1 animate-in fade-in slide-in-from-left-2 duration-200">
                {adventurer.image && !imageError ? (
                  <img
                    src={adventurer.image}
                    alt=""
                    className="h-9 w-9 rounded-full border border-mh-gold-500/50 bg-mh-slate-900 object-cover object-top shadow"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-mh-slate-700 bg-mh-slate-900">
                    <User size={16} className="text-mh-slate-400" />
                  </span>
                )}
                <span className="font-display text-base font-bold text-mh-slate-100">{tx(adventurer.name)}</span>
              </span>
            )}
            {adventurer.is_default && (
              <span className="flex items-center gap-1 rounded-lg bg-mh-gold-500 px-2.5 py-1 text-xs font-black text-mh-slate-950 shadow-sm">
                <Sparkles size={13} />
                <span>{tx('Your Hunter')}</span>
              </span>
            )}

            {/* Role Badge */}
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold border shadow-sm',
                roleCfg.bg,
                roleCfg.text,
                roleCfg.border,
              )}
            >
              <RoleIcon size={26} />
              <span>{tx(roleCfg.label)}</span>
            </span>

            {/* Element Badge */}
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold border',
                elemCfg.bg,
                elemCfg.text,
                elemCfg.border,
              )}
            >
              <span>{tx(elemCfg.label)}{' '}{tx('Affinity')}</span>
            </span>

            <AdventurerRarityBadge rarity={adventurer.rarity} className="py-1 text-[11px]" />

            {(adventurer.status === 'not_in_game' || adventurer.is_spoiler) && (
              <span
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold border border-amber-500/50 bg-amber-500/20 text-amber-300 shadow-sm"
                title={isAdmin && adventurer.status_reason ? tx('Spoiler — {status_reason}', { status_reason: adventurer.status_reason }) : tx('***Spoiler***')}
              >
                <span>{tx('Coming')}</span>
              </span>
            )}

            <Link
              to={`/armory?adventurer=${encodeURIComponent(adventurer.id)}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-500/20 px-2.5 py-1 text-xs font-bold text-blue-300 hover:bg-blue-500/30 transition-all shadow-sm cursor-pointer"
              title={tx('View community builds featuring {name}', { name: adventurer.name })}
            >
              <LayoutGrid size={13} className="text-blue-400" />
              <span>{tx('Community Builds')}</span>
            </Link>

            {Boolean(embedUrl) && (
              <a
                href="#adventurer-video-guide"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('adventurer-video-guide')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-300 hover:bg-red-500/30 transition-all shadow-sm cursor-pointer"
                title={tx('Watch character video guide')}
              >
                <YouTubeIcon size={14} className="text-red-500 fill-red-500" />
                <span>{tx('Video Guide')}</span>
              </a>
            )}
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className={cn('relative', hasInsights && 'lg:grid lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]')}>
        <div
          className="relative p-6 space-y-5 max-h-[80vh] overflow-y-auto"
          onScroll={(e) => {
            const past = e.currentTarget.scrollTop > 170;
            if (past !== showTitleIdentity) setShowTitleIdentity(past);
          }}
        >
          {/* Identity & Portrait (No extra border, large & visible) */}
          <div className="flex items-center gap-5">
            <div className="relative flex h-28 w-28 sm:h-32 sm:w-32 shrink-0 items-center justify-center">
              {adventurer.image && !imageError ? (
                <img
                  src={adventurer.image}
                  alt={tx(adventurer.name)}
                  onError={() => setImageError(true)}
                  className="h-full w-full object-contain drop-shadow-2xl"
                />
              ) : (
                <User size={52} className={isRecruited ? 'text-mh-gold-400' : 'text-mh-slate-500'} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-2xl font-bold text-mh-slate-100">
                  {tx(adventurer.name)}
                </h2>
                {adventurer.name_ja && (
                  <span className="text-sm text-mh-slate-400 font-medium">
                    ({tx(adventurer.name_ja)})
                  </span>
                )}
              </div>
              {adventurer.title && (
                <p className="text-sm font-semibold italic text-mh-gold-300 mt-0.5">{tx(adventurer.title)}</p>
              )}
              <p className="text-xs text-mh-slate-400 mt-1">
                {tx('Aesoland Adventurer • Monster Hunter Outlanders')}
              </p>
              {(adventurer.gender || adventurer.height || adventurer.default_buddy) && (
                <p className="text-xs text-mh-slate-400 mt-1">
                  {tx([
                    adventurer.gender && adventurer.gender.charAt(0).toUpperCase() + adventurer.gender.slice(1),
                    adventurer.height,
                    adventurer.default_buddy && `Default buddy: ${adventurer.default_buddy}`,
                  ]
                    .filter(Boolean)
                    .join(' • '))}
                </p>
              )}

              {/* Best bond gifts — highlighted on the character sheet for quick reference */}
              {topGifts.length > 0 && (
                <div className="mt-2.5">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-mh-gold-300">
                    <img src="/img/ui/Common_Icon_Recommend1.png" alt="" className="h-4 w-4 object-contain" />
                    <span>{tx('Best Gifts')}</span>
                  </div>
                  <FavouriteGiftIcons gifts={topGifts} size="md" />
                </div>
              )}

              {(adventurer.status === 'not_in_game' || adventurer.is_spoiler) && (
                <div className="mt-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                  <div className="flex items-center gap-1.5 font-bold text-amber-400">
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] uppercase tracking-wider border border-amber-500/40">{tx('Coming')}</span>
                    <span>{tx('Upcoming Adventurer')}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-amber-300 font-bold tracking-wider">
                    {tx('***Spoiler***')}
                  </p>
                  {isAdmin && adventurer.status_reason && (
                    <p className="mt-1 text-[10px] text-mh-slate-400">
                      <span className="font-semibold text-mh-slate-300">{tx('Admin note:')}</span> {tx(adventurer.status_reason)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Hunter Recruitment Status & Challenge Card */}
          <div className="rounded-xl border border-mh-gold-500/30 bg-mh-slate-950/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mh-gold-400">
                <CheckCircle2 size={15} className="text-mh-gold-400" />
                <span>{tx('Hunter Roster Status')}</span>
              </div>
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                  isRecruited
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-mh-slate-800 text-mh-slate-400 border border-mh-slate-700',
                )}
              >
                {adventurer.is_default
                  ? tx('Active Player Character')
                  : isRecruited
                    ? tx('Recruited to Roster')
                    : tx('Not Recruited')}
              </span>
            </div>

            {!adventurer.is_default && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-mh-slate-800">
                <p className="text-xs text-mh-slate-400">
                  {isRecruited
                    ? tx('This adventurer is marked as recruited in your personal field guide.')
                    : tx('Mark this adventurer as recruited when unlocked in Monster Hunter Outlanders.')}
                </p>

                <div className="flex items-center gap-2 shrink-0">
                  {challengeActions && (
                    <AdventurerChallengeButton
                      adventurer={adventurer}
                      currentLevel={currentInsight}
                      challenge={challenge}
                      actions={challengeActions}
                      className="!rounded-lg !px-3 !py-1.5 !text-xs"
                    />
                  )}

                  <button
                    type="button"
                    onClick={onToggleRecruit}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all shrink-0',
                      isRecruited
                        ? 'bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25'
                        : 'bg-mh-gold-500 text-mh-slate-950 hover:bg-mh-gold-400 shadow-sm',
                    )}
                  >
                    {isRecruited ? (
                      <>
                        <X size={13} />
                        <span>{tx('Unrecruit')}</span>
                      </>
                    ) : (
                      <>
                        <Plus size={13} />
                        <span>{tx('Mark Recruited')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {isRecruited && (
              <div className="space-y-2 pt-2 border-t border-mh-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-mh-slate-300">
                    {tx('Insight Level')}
                  </span>
                  <InsightPill level={currentInsight} />
                </div>
                {onSetInsight && <InsightRow level={currentInsight} onChange={onSetInsight} />}
              </div>
            )}

            {/* Community: share of hunters who own this adventurer and their average insight */}
            {communityStat && (
              <div data-testid="adventurer-modal-community" className="space-y-2.5 pt-2 border-t border-mh-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-200">
                    <Users size={13} className="text-sky-300" />
                    {tx('Community')}
                  </span>
                  {communityTrackers != null && (
                    <span className="text-[10px] text-mh-slate-400">{tx('from')}{' '}{communityTrackers}{' '}{tx('hunters who track adventurers')}</span>
                  )}
                </div>

                {/* Owned by: shaded bar */}
                <div>
                  <div className="flex items-baseline justify-between text-[11px]">
                    <span className="text-mh-slate-200">{tx('Recruited by')}</span>
                    <span className="font-display font-black text-white">{communityStat.pct}%</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full border border-sky-400/30 bg-black/50">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-sky-300"
                      style={{ width: `${Math.max(0, Math.min(100, communityStat.pct))}%` }}
                    />
                  </div>
                </div>

                {/* Average insight on the 1-7 scale, with your own level marked */}
                <div>
                  <div className="flex items-baseline justify-between text-[11px]">
                    <span className="text-mh-slate-200">
                      {tx('Average insight')}
                      {communityStat.maxed > 0 && (
                        <span className="ml-1.5 font-bold text-amber-300">· {communityStat.maxed}{' '}{tx('at max')}</span>
                      )}
                    </span>
                    <span className="font-display font-black text-white">{tx(communityStat.avgInsight.toFixed(1))}</span>
                  </div>
                  <div className="relative mt-1 h-2.5 rounded-full border border-amber-400/30 bg-black/50">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
                      style={{ width: `${Math.max(0, Math.min(100, (100 * (communityStat.avgInsight - 1)) / (ADVENTURER_MAX_INSIGHT - 1)))}%` }}
                    />
                    {isRecruited && (
                      <span
                        title={tx('Your insight: {currentInsight}', { currentInsight })}
                        className="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                        style={{ left: `${(100 * (currentInsight - 1)) / (ADVENTURER_MAX_INSIGHT - 1)}%` }}
                      />
                    )}
                  </div>
                  <div className="mt-1 flex justify-between text-[9px] text-mh-slate-500">
                    <span>{tx('Lv 1')}</span>
                    {isRecruited && (
                      <span className="text-mh-slate-300">
                        {tx('You:')}{' '}{currentInsight >= ADVENTURER_MAX_INSIGHT ? 'Max' : `Lv ${currentInsight}`}
                        {currentInsight > communityStat.avgInsight + 0.05
                          ? tx(' (above average)')
                          : currentInsight < communityStat.avgInsight - 0.05
                            ? tx(' (below average)')
                            : tx(' (about average)')}
                      </span>
                    )}
                    <span>{tx('Max')}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Insights: level track, points and insight cards (set your Insight level here).
              On large screens it moves to the right-hand column instead. */}
          <div className={cn(hasInsights && 'lg:hidden')}>
            <AdventurerInsightPlanner
              adventurer={adventurer}
              isRecruited={isRecruited}
              insightLevel={currentInsight}
              onSetInsight={onSetInsight}
            />
          </div>

          {/* Community Builds Section Link */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-3.5 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30">
                <LayoutGrid size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  {tx('Community Builds for')}{' '}{tx(adventurer.name)}
                </p>
                <p className="text-[11px] text-mh-slate-400">
                  {tx('Discover weapons, armour, and visage loadouts created for this adventurer')}
                </p>
              </div>
            </div>
            <Link
              to={`/armory?adventurer=${encodeURIComponent(adventurer.id)}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 text-xs transition-colors shrink-0 shadow-sm whitespace-nowrap"
            >
              <span>{tx('View Builds')}</span>
              <ExternalLink size={12} />
            </Link>
          </div>

          {/* Tactical Role Analysis */}
          <div className={cn('rounded-xl border p-4 space-y-1.5', roleCfg.bg, roleCfg.border)}>
            <div className="flex items-center gap-2">
              <RoleIcon size={32} />
              <h4 className={cn('text-xs font-bold uppercase tracking-wider', roleCfg.text)}>
                {tx('Tactical Role:')}{' '}{tx(roleCfg.label)}
              </h4>
            </div>
            <p className="text-xs text-mh-slate-300 leading-relaxed">
              {tx(roleCfg.description)}
            </p>
          </div>

          {/* Weapon Discipline */}
          <div className="rounded-xl border border-mh-slate-750 bg-mh-slate-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Swords size={16} className="text-mh-gold-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-mh-slate-200">
                  {tx('Weapon Discipline')}
                </h4>
              </div>
              {adventurer.is_default && (
                <span className="text-[11px] font-bold text-mh-gold-400">
                  {availableWeaponTypes.length}{' '}{tx('Weapons Available')}
                </span>
              )}
            </div>

            {adventurer.is_default ? (
              <div className="space-y-2">
                <p className="text-xs text-mh-slate-400">
                  {tx('As your customizable hunter, select your active weapon discipline:')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto p-1">
                  {availableWeaponTypes.map((w) => {
                    const isSelected = w.id === adventurer.weapon_type;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onSelectWeapon?.(w.id)}
                        className={cn(
                          'flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all',
                          isSelected
                            ? 'border-mh-gold-400 bg-mh-gold-500 text-mh-slate-950 font-bold shadow-sm'
                            : 'border-mh-slate-700 bg-mh-slate-800 text-mh-slate-300 hover:border-mh-gold-500/40 hover:text-white',
                        )}
                      >
                        <span className="truncate">{tx(w.name)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-mh-slate-200 font-bold">
                    {tx('Primary:')}{' '}{tx(activeWeaponObj?.name || adventurer.weapon_type || 'Unspecified')}
                  </span>
                  <span className="rounded bg-mh-slate-800 px-2 py-0.5 text-[10px] font-semibold text-mh-slate-400 border border-mh-slate-700">
                    {tx('Discipline')}
                  </span>
                </div>
                {adventurer.allowed_weapon_types && adventurer.allowed_weapon_types.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {adventurer.allowed_weapon_types.map((wt) => {
                      const weaponObj = WEAPON_TYPES.find((w) => w.id === wt);
                      return (
                        <span
                          key={wt}
                          className="rounded-md bg-mh-slate-800/90 border border-mh-slate-700 px-2 py-0.5 text-[11px] font-medium text-mh-slate-300"
                        >
                          {tx(weaponObj?.name || wt)}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Character Lore & Description */}
          {adventurer.description && (
            <div className="rounded-xl border border-mh-slate-750 bg-mh-slate-900/60 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-mh-slate-400 uppercase tracking-wider">
                <Info size={13} />
                <span>{tx('Character Lore & Background')}</span>
              </div>
              <p className="text-xs text-mh-slate-300 leading-relaxed whitespace-pre-line">
                {tx(adventurer.description)}
              </p>
            </div>
          )}

          {/* Playstyle */}
          {adventurer.playstyle && (
            <div className="rounded-xl border border-mh-slate-750 bg-mh-slate-900/60 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-mh-slate-400 uppercase tracking-wider">
                <Swords size={13} />
                <span>{tx('Playstyle')}</span>
              </div>
              <p className="text-xs text-mh-slate-300 leading-relaxed whitespace-pre-line">{tx(adventurer.playstyle)}</p>
            </div>
          )}

          {/* Traits */}
          {adventurer.traits && adventurer.traits.length > 0 && (
            <div className="rounded-xl border border-mh-slate-750 bg-mh-slate-900/60 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-mh-slate-400 uppercase tracking-wider">
                <Sparkles size={13} className="text-mh-gold-400" />
                <span>{tx('Traits')}</span>
              </div>
              <ul className="space-y-2">
                {adventurer.traits.map((t) => (
                  <li key={t.name} className="text-xs leading-relaxed">
                    <span className="font-bold text-mh-gold-300">{tx(t.name)}</span>
                    <span className="text-mh-slate-300 whitespace-pre-line">{t.description && `: ${t.description}`}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Skills */}
          {skills.length > 0 && (
            <div className="rounded-xl border border-mh-slate-750 bg-mh-slate-900/60 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-mh-slate-400 uppercase tracking-wider">
                <Swords size={13} />
                <span>{tx('Skills')}</span>
              </div>
              <ul className="divide-y divide-mh-slate-800/80">
                {skills.map((sk) => (
                  <li key={sk.id} className="py-1.5 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-mh-slate-200">{tx(sk.name)}</span>
                      {sk.skill_type && <span className="text-[10px] text-mh-slate-500 shrink-0">{tx(sk.skill_type)}</span>}
                    </div>
                    {sk.description && <p className="text-mh-slate-400 leading-relaxed mt-0.5">{tx(sk.description)}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* YouTube Video Guide Panel */}
          {embedUrl && (
            <div id="adventurer-video-guide" className="rounded-xl border border-red-500/30 bg-mh-slate-900/80 p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 shrink-0">
                    <YouTubeIcon size={18} className="text-red-500 fill-red-500" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                      <span>{tx('Character Video Guide')}</span>
                      <span className="rounded-full bg-red-500/20 px-2 py-0.2 text-[9px] font-bold uppercase tracking-wider text-red-300 border border-red-500/30">
                        {tx('YouTube')}
                      </span>
                    </h4>
                    <p className="text-[11px] text-mh-slate-400 mt-0.5">
                      {tx('Overview and guide on how to play')}{' '}{tx(adventurer.name)}.
                    </p>
                  </div>
                </div>

                {adventurer.youtube_url && (
                  <a
                    href={adventurer.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-mh-slate-700 bg-mh-slate-800 px-2.5 py-1 text-xs font-semibold text-mh-slate-300 hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300 transition-all shrink-0 shadow-sm"
                  >
                    <span>{tx('Watch on YouTube')}</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {/* Responsive 16:9 Video Embed Player */}
              <div className="relative w-full aspect-video overflow-hidden rounded-xl border border-mh-slate-800 bg-black shadow-inner">
                <iframe
                  src={embedUrl}
                  title={tx('{name} Guide', { name: adventurer.name })}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>

              {/* Callout below video */}
              <div className="pt-1 text-center">
                <p className="text-xs text-mh-slate-400">
                  {tx('If you want your video here, submit a')}{' '}
                  <button
                    type="button"
                    onClick={() => setFeedbackModalOpen(true)}
                    className="font-bold text-mh-gold-400 hover:text-mh-gold-300 underline underline-offset-2 transition-colors inline-block cursor-pointer"
                  >
                    {tx('“General” feedback')}
                  </button>{' '}
                  {tx('to the site.')}
                </p>
              </div>
            </div>
          )}

          {/* Notes */}
          {adventurer.notes && (
            <div className="rounded-xl border border-mh-slate-800 bg-mh-slate-950/50 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-mh-slate-400 uppercase tracking-wider">
                <Sparkles size={12} className="text-mh-gold-400" />
                <span>{tx('Field Guide Notes')}</span>
              </div>
              <p className="text-xs text-mh-slate-400 leading-relaxed">
                {tx(adventurer.notes)}
              </p>
            </div>
          )}

          {/* Bond gifts */}
          <AdventurerGifts adventurerId={adventurer.id} open={open} />
        </div>

        {hasInsights && (
          <div className="relative hidden lg:block max-h-[80vh] overflow-y-auto border-l border-mh-slate-800 p-6">
            <AdventurerInsightPlanner
              adventurer={adventurer}
              isRecruited={isRecruited}
              insightLevel={currentInsight}
              onSetInsight={onSetInsight}
              layout="wide"
            />
          </div>
        )}
        </div>

        {/* Footer */}
        <div className="relative border-t border-mh-slate-800 bg-mh-slate-950/90 px-6 py-3 flex items-center justify-between text-xs text-mh-slate-500">
          <span>{tx('Monster Hunter Outlanders Adventurer')}</span>
          <button
            onClick={onClose}
            className="rounded-lg bg-mh-slate-800 px-4 py-1.5 text-xs font-bold text-mh-slate-200 hover:bg-mh-slate-700 hover:text-white transition-colors"
          >
            {tx('Close')}
          </button>
        </div>
      </div>

      {/* Feedback Modal for video submissions */}
      <FeedbackModal
        open={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        defaultType="general"
      />
    </div>
  );
}
