// ─────────────────────────────────────────────────────────────
// AdventurerCard — Streamlined card for MHO Playable Adventurers
// Displays icon, name, rarity, role, with element & weapon as compact icons
// ─────────────────────────────────────────────────────────────
import { useState, useMemo } from 'react';
import {
  User,
  Swords,
  Check,
  Plus,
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
import { useAuthStore } from '../../store/authStore';
import { WEAPON_TYPES } from '../../data/core/weapon-types';
import type { HunterChallenge } from '../../hooks/useHunterChallenges';
import { cn } from '../../lib/utils';
import AdventurerRarityBadge from './AdventurerRarityBadge';
import { InsightPicker } from './AdventurerInsight';
import { AdventurerChallengeButton, type AdventurerChallengeActions } from './AdventurerChallengeButton';
import { ROLE_ICONS } from '../../components/RoleIcon';
import ElementIcon from '../../components/ElementIcon';
import YouTubeIcon from '../../components/YouTubeIcon';
import { FavouriteGiftIcons } from './AdventurerGifts';
import type { FavouriteGift } from '../../hooks/useAdminAdventurers';
import type { AdventurerCommunityEntry } from '../../hooks/useAdventurerCommunityStats';
import { useT } from '../../i18n/useT';

export const WEAPON_ICON_MAP: Record<string, string> = {
  great_sword: '/images/weapons/ArmsIcon/ArmsIcon_Sword.png',
  long_sword: '/images/weapons/ArmsIcon/ArmsIcon_Sword.png',
  sword_shield: '/images/weapons/ArmsIcon/ArmsIcon_Knife.png',
  dual_blades: '/images/weapons/ArmsIcon/ArmsIcon_DoubleSword.png',
  hammer: '/images/weapons/ArmsIcon/ArmsIcon_Hammer.png',
  lance: '/images/weapons/ArmsIcon/ArmsIcon_LongSpear.png',
  heavy_bowgun: '/images/weapons/ArmsIcon/ArmsIcon_HeavyCatapult.png',
  charge_blade: '/images/weapons/ArmsIcon/ArmsIcon_ShieldAxe.png',
  bow: '/images/weapons/ArmsIcon/ArmsIcon_Arch.png',
  hunting_horn: '/images/weapons/ArmsIcon/ArmsIcon_Hammer.png',
  gunlance: '/images/weapons/ArmsIcon/ArmsIcon_LongSpear.png',
  switch_axe: '/images/weapons/ArmsIcon/ArmsIcon_ShieldAxe.png',
  insect_glaive: '/images/weapons/ArmsIcon/ArmsIcon_LongSpear.png',
  light_bowgun: '/images/weapons/ArmsIcon/ArmsIcon_HeavyCatapult.png',
};

interface AdventurerCardProps {
  adventurer: DBAdventurer;
  isRecruited?: boolean;
  /** 1-7 when recruited, 0 otherwise. */
  insightLevel?: number;
  challenge?: HunterChallenge;
  onToggleRecruit?: () => void;
  onSetInsight?: (level: number) => void;
  /** Send to Challenges pop-up (goal choice, projects) */
  challengeActions?: AdventurerChallengeActions;
  onClick?: () => void;
  onSelectWeapon?: (weaponType: string) => void;
  /** Best & second-best bond gifts shown as small icons for quick reference */
  favouriteGifts?: FavouriteGift[];
  /** Share of hunters who own this adventurer and how far they've raised it */
  communityStat?: AdventurerCommunityEntry;
}

/** Share of trackers who own this adventurer, as a shaded bar with avg insight and maxed count. */
export function CommunityStatLine({ stat, className }: { stat: AdventurerCommunityEntry; className?: string }) {
  const t = useT();
  return (
    <div
      data-testid="adventurer-community-stat"
      title={`${stat.pct}% of hunters who track adventurers have recruited this one. Their average insight is ${stat.avgInsight.toFixed(1)}${stat.maxed > 0 ? `, and ${stat.maxed} have it at max insight` : ''}.`}
      className={cn(
        'relative isolate flex items-center gap-1.5 overflow-hidden rounded-md border border-sky-400/30 bg-black/40 px-2 py-0.5 text-[10px] text-sky-100 min-w-0',
        className,
      )}
    >
      {/* Shaded fill: how many hunters own this adventurer */}
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 -z-10 bg-gradient-to-r from-sky-500/45 to-sky-400/25"
        style={{ width: `${Math.max(0, Math.min(100, stat.pct))}%` }}
      />
      <Users size={11} className="shrink-0 text-sky-300" />
      <span className="truncate">
        {t('Owned by')}{' '}<span className="font-black text-white">{stat.pct}%</span>
        {' · '}{t('avg insight')}{' '}<span className="font-black text-white">{t(stat.avgInsight.toFixed(1))}</span>
        {stat.maxed > 0 && (
          <>
            {' · '}<span className="font-black text-amber-300">{stat.maxed}{' '}{t('maxed')}</span>
          </>
        )}
      </span>
    </div>
  );
}

export default function AdventurerCard({
  adventurer: rawAdventurer,
  isRecruited = false,
  insightLevel = 0,
  challenge,
  onToggleRecruit,
  onSetInsight,
  challengeActions,
  onClick,
  favouriteGifts = [],
  communityStat,
}: AdventurerCardProps) {
  const t = useT();
  const gender = useAuthStore((s) => s.profile?.equipment_gender ?? 'male');
  const adventurer = useMemo(
    () => (rawAdventurer ? resolveAdventurerMedia(rawAdventurer, gender) ?? rawAdventurer : rawAdventurer),
    [rawAdventurer, gender],
  );
  const [imageError, setImageError] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isPlayerCharacter = adventurer.is_default;

  const activeRecruited = isPlayerCharacter || isRecruited;
  const isTracked = Boolean(challenge && challenge.status !== 'abandoned');
  const isChallengeDone = challenge?.status === 'completed';
  const currentInsight = activeRecruited ? Math.max(1, insightLevel) : 0;

  const roleKey = (adventurer.role === 'Disruptor' ? 'Disrupter' : adventurer.role) as 'Assault' | 'Disrupter' | 'Support';
  const roleCfg = ADVENTURER_ROLE_CONFIG[roleKey] || ADVENTURER_ROLE_CONFIG.Assault;
  const RoleIcon = ROLE_ICONS[roleKey] || ROLE_ICONS.Assault;
  const elemCfg = ELEMENT_OPTIONS[adventurer.element_specialization || 'raw'] || ELEMENT_OPTIONS.raw;

  const activeWeaponId = adventurer.weapon_type || 'sword_shield';
  const activeWeaponObj = WEAPON_TYPES.find((w) => w.id === activeWeaponId);
  const weaponIconSrc = WEAPON_ICON_MAP[activeWeaponId];

  const bondImage = adventurer.bond_image || (adventurer.id ? `/images/adventurers/${adventurer.id}_bond.png` : null);
  const hasInsight = activeRecruited && currentInsight >= 1;
  const insightProgress = Math.max(0, Math.min(1, (currentInsight - 1) / (ADVENTURER_MAX_INSIGHT - 1)));
  // Lv 1: 0.35 brightness, 0.35 opacity -> Lv 7 (Max): 1.0 brightness, 0.75 opacity
  const bondBrightness = 0.35 + 0.65 * insightProgress;
  const bondOpacity = 0.35 + 0.40 * insightProgress;

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      title={t('{name} — Click to inspect', { name: adventurer.name })}
      style={adventurerRarityBorder(adventurer.rarity, activeRecruited)}
      className={cn(
        'group relative flex flex-col justify-between rounded-2xl border cursor-pointer select-none transition-all duration-200 p-3.5 sm:p-4 shadow-md hover:scale-[1.01] hover:shadow-xl hover:z-20 focus-within:z-30 min-w-0 max-w-full',
        menuOpen && 'z-40',
        activeRecruited
          ? isPlayerCharacter
            ? 'border-mh-gold-500/60 bg-gradient-to-b from-[#241e15] via-[#161926] to-[#121520] hover:border-mh-gold-400 shadow-mh-gold-500/10'
            : roleKey === 'Assault'
              ? 'border-red-500/50 bg-gradient-to-b from-[#201416] via-[#161926] to-[#121520] hover:border-red-400 shadow-red-500/10'
              : roleKey === 'Disrupter'
                ? 'border-purple-500/50 bg-gradient-to-b from-[#1b1424] via-[#161926] to-[#121520] hover:border-purple-400 shadow-purple-500/10'
                : 'border-emerald-500/50 bg-gradient-to-b from-[#13201a] via-[#161926] to-[#121520] hover:border-emerald-400 shadow-emerald-500/10'
          : 'border-mh-slate-800 bg-[#131622]/90 hover:border-mh-slate-700',
        isTracked && !isChallengeDone && 'ring-2 ring-blue-400/80 ring-offset-1 ring-offset-black',
      )}
    >
      {/* Background Bond Art: Shown when character has >= 1 insight level, brightness scales with level */}
      {hasInsight && bondImage && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl z-0">
          <img
            src={bondImage}
            alt=""
            style={{
              filter: `brightness(${bondBrightness}) contrast(1.05)`,
              opacity: bondOpacity,
            }}
            className="h-full w-full object-cover object-right transition-all duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#121520]/95 via-[#121520]/75 to-[#121520]/25" />
        </div>
      )}

      {/* Main Content: Portrait Icon on Left, Name & Compact Badges on Right */}
      <div className="relative z-10 flex items-center gap-3 min-w-0">
        {/* Adventurer Icon / Portrait */}
        <div className="relative h-18 w-18 sm:h-22 sm:w-22 shrink-0 flex items-center justify-center">
          {adventurer.image && !imageError ? (
            <img
              src={adventurer.image}
              alt={t(adventurer.name)}
              className="h-full w-full object-contain drop-shadow-lg group-hover:scale-105 transition-transform duration-300"
              onError={() => setImageError(true)}
            />
          ) : (
            <User
              size={36}
              className={cn(
                'transition-colors',
                activeRecruited ? (isPlayerCharacter ? 'text-mh-gold-400' : roleCfg.text) : 'text-mh-slate-500',
              )}
            />
          )}
        </div>

        {/* Right Info: Name + Badges */}
        <div className="min-w-0 flex-1 flex flex-col gap-1.5">
          {/* Name Row */}
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <h3
              className={cn(
                'font-display text-sm sm:text-base font-bold transition-colors truncate',
                activeRecruited ? 'text-mh-slate-100 group-hover:text-mh-gold-300' : 'text-mh-slate-200 group-hover:text-mh-gold-300',
              )}
            >
              {t(adventurer.name)}
            </h3>

            {isPlayerCharacter && (
              <span className="shrink-0 rounded bg-mh-gold-500/20 border border-mh-gold-500/40 px-1.5 py-0.2 text-[9px] font-bold text-mh-gold-300 uppercase">
                {t('You')}
              </span>
            )}

            {Boolean(adventurer.youtube_url) && (
              <span
                title={t('Character Guide Video Available')}
                className="shrink-0 inline-flex items-center justify-center text-red-500 hover:text-red-400"
              >
                <YouTubeIcon size={18} className="text-red-500 fill-red-500" />
              </span>
            )}

            {(adventurer.status === 'not_in_game' || adventurer.is_spoiler) && (
              <span
                className="shrink-0 rounded bg-amber-500/25 border border-amber-500/50 px-1.5 py-0.2 text-[9px] font-bold text-amber-300 uppercase tracking-wider"
                title={t('***Spoiler***')}
              >
                {t('Coming')}
              </span>
            )}
          </div>

          {/* Badges: Rarity, Role, Element (icon only), Weapon (icon only) */}
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {/* Rarity */}
            <AdventurerRarityBadge rarity={adventurer.rarity} className="!rounded !px-1.5 !py-0.5 !text-[10px]" />

            {/* Role */}
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] sm:text-[11px] font-bold border shadow-xs',
                roleCfg.bg,
                roleCfg.text,
                roleCfg.border,
              )}
            >
              <RoleIcon size={16} />
              <span>{t(roleCfg.label)}</span>
            </span>

            {/* Element: Just the icon */}
            <span
              title={t('Element: {label}', { label: elemCfg.label })}
              className={cn(
                'inline-flex h-6 w-6 items-center justify-center rounded-lg border shadow-xs shrink-0',
                elemCfg.bg,
                elemCfg.border,
              )}
            >
              <ElementIcon element={adventurer.element_specialization || 'raw'} size={14} />
            </span>

            {/* Weapon: Just the icon */}
            <span
              title={t('Weapon: {value}', { value: activeWeaponObj?.name || activeWeaponId })}
              className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-mh-slate-700 bg-mh-slate-900/90 shadow-xs shrink-0"
            >
              {weaponIconSrc ? (
                <img
                  src={weaponIconSrc}
                  alt={t(activeWeaponObj?.name || activeWeaponId)}
                  className="h-4 w-4 object-contain brightness-110"
                />
              ) : (
                <Swords size={12} className="text-mh-gold-400" />
              )}
            </span>
          </div>

          {/* Best & second-best bond gifts: icons only (hover for name and bond) */}
          <FavouriteGiftIcons gifts={favouriteGifts} size="sm" />

          {/* Community: how many hunters own this adventurer and their average insight */}
          {communityStat && <CommunityStatLine stat={communityStat} />}
        </div>
      </div>

      {/* Bottom Section: Actions & Insight (Never extends out of panel) */}
      <div
        className="relative z-20 mt-3 pt-2.5 border-t border-mh-slate-800/80 flex items-center justify-between gap-2 flex-wrap min-w-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Challenge or Default */}
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          {isPlayerCharacter ? (
            <span
              title={t('Your primary player character is always available.')}
              className="flex h-6 items-center justify-center rounded-full bg-mh-gold-500/20 border border-mh-gold-500/40 px-2 text-[10px] font-black text-mh-gold-300 shrink-0"
            >
              {t('Default')}
            </span>
          ) : challengeActions ? (
            <AdventurerChallengeButton
              adventurer={adventurer}
              currentLevel={currentInsight}
              challenge={challenge}
              actions={challengeActions}
              className="h-6 shrink-0 whitespace-nowrap rounded-full px-2"
            />
          ) : null}
        </div>

        {/* Right: Insight Picker & Recruit Button */}
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {activeRecruited && (
            <InsightPicker
              level={currentInsight}
              onChange={(lvl) => onSetInsight?.(lvl)}
              onOpenChange={setMenuOpen}
            />
          )}

          {!isPlayerCharacter && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleRecruit?.();
              }}
              title={activeRecruited ? t('Recruited to your roster. Click to toggle.') : t('Click to recruit')}
              className={cn(
                'flex h-6 items-center justify-center gap-1 rounded-full px-2 text-[10px] font-bold transition-all shrink-0 whitespace-nowrap',
                activeRecruited
                  ? 'bg-emerald-500 text-slate-950 border border-emerald-300 shadow-md shadow-emerald-500/30 ring-1 ring-emerald-400/50 hover:scale-105 active:scale-95'
                  : 'border border-mh-slate-700 bg-mh-slate-900/90 text-mh-slate-300 shadow-sm hover:scale-105 hover:border-mh-gold-500 hover:bg-mh-gold-500/20 hover:text-mh-gold-300',
              )}
            >
              {activeRecruited ? (
                <>
                  <Check size={11} strokeWidth={3} />
                  <span>{t('Recruited')}</span>
                </>
              ) : (
                <>
                  <Plus size={11} />
                  <span>{t('Recruit')}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
