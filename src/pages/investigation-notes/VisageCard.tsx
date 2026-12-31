// ─────────────────────────────────────────────────────────────
// VisageCard — MHO Visage card with full top-flush artwork and Hunter's Challenge tracking
// ─────────────────────────────────────────────────────────────
import { useState, useRef, useEffect } from 'react';
import {
  Flame,
  Droplets,
  Zap,
  Sword,
  Swords,
  Link,
  Sparkles,
  Snowflake,
  Skull,
  Moon,
  Shield,
  Activity,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import type { DBVisage, VisageRarity } from '../../data/schemas/visage';
import {
  getInkConfig,
  DEFAULT_VISAGE_RARITY,
  VISAGE_RARITY_CONFIG,
  VISAGE_RARITY_OPTIONS,
} from '../../data/schemas/visage';
import type { CardCollectionEntry } from '../../hooks/useVisageSets';
import {
  useHunterChallenges,
  getVisageRollChallenge,
  isChallengeOpen,
  type HunterChallenge,
} from '../../hooks/useHunterChallenges';
import { useAuthStore } from '../../store/authStore';
import { describeRollEffects } from '../../lib/visageRoll';
import { cn } from '../../lib/utils';
import { isInChallengePopup } from '../../components/challenges/challengePopup';
import { VisageChallengeButton } from './VisageChallengeButton';
import { VisageRollChallengeButton } from './VisageRollChallengeButton';
import type { VisageChallengeActions } from './useVisageChallengeActions';
import VisageIcon from '../../components/visage/VisageIcon';
import { useT } from '../../i18n/useT';
import { coreEffectWithSeason } from '../../lib/visageCoreSeason';

interface VisageCardProps {
  card: DBVisage;
  currentInk?: string;
  collectionEntry?: CardCollectionEntry | null;
  challenge?: HunterChallenge;
  onSetRarity?: (rarity: VisageRarity, quantity?: number) => void;
  onSetQuantity?: (quantity: number) => void;
  onRemoveFromCollection?: () => void;
  /** Standard Send to Challenges pop-up (goal, projects, remove) */
  challengeActions?: VisageChallengeActions;
  onClick?: () => void;
  /** Visage Builder mode: clicking the card adds/removes it from the build */
  buildMode?: boolean;
  /** Whether this card is currently equipped in the Core slot (Slot 1) */
  isCoreCard?: boolean;
  /** How many times this card+ink is in the current build */
  buildCount?: number;
  /** Card can't be added (not owned in "My Cards" mode, or exceeds points) */
  buildDisabled?: boolean;
  buildDisabledReason?: string;
  /** In build mode, opens the detail modal */
  onInspect?: () => void;
}

export function InkIconComponent({
  iconName,
  size = 12,
  className = '',
}: {
  iconName: string;
  size?: number;
  className?: string;
}) {
  if (iconName.startsWith('/')) {
    // The ink artwork has built-in padding, so it is drawn larger than the line icons
    const imgSize = Math.round(size * 1.4);
    return (
      <img
        src={iconName}
        alt=""
        draggable={false}
        width={imgSize}
        height={imgSize}
        style={{ width: imgSize, height: imgSize }}
        className={cn('shrink-0 object-contain', className)}
      />
    );
  }
  switch (iconName) {
    case 'sword':
      return <Sword size={size} className={className} />;
    case 'flame':
      return <Flame size={size} className={className} />;
    case 'droplet':
      return <Droplets size={size} className={className} />;
    case 'zap':
      return <Zap size={size} className={className} />;
    case 'swords':
      return <Swords size={size} className={className} />;
    case 'link':
      return <Link size={size} className={className} />;
    case 'sparkles':
      return <Sparkles size={size} className={className} />;
    case 'snowflake':
      return <Snowflake size={size} className={className} />;
    case 'skull':
      return <Skull size={size} className={className} />;
    case 'moon':
      return <Moon size={size} className={className} />;
    case 'shield':
      return <Shield size={size} className={className} />;
    case 'activity':
      return <Activity size={size} className={className} />;
    default:
      return <Flame size={size} className={className} />;
  }
}

export default function VisageCard({
  card,
  currentInk,
  collectionEntry,
  challenge,
  onSetRarity,
  onSetQuantity,
  onRemoveFromCollection,
  challengeActions,
  onClick,
  buildMode = false,
  isCoreCard = false,
  buildCount = 0,
  buildDisabled = false,
  buildDisabledReason,
  onInspect,
}: VisageCardProps) {
  const t = useT();
  const [showRarityMenu, setShowRarityMenu] = useState(false);
  const [showQtyMenu, setShowQtyMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const qtyMenuRef = useRef<HTMLDivElement>(null);

  const inkCfg = getInkConfig(currentInk);

  const isOwned = Boolean(collectionEntry);
  const currentRarity = collectionEntry?.rarity;
  const currentQty = collectionEntry?.quantity ?? 1;

  // In Challenges = an open search for this card or an open roll challenge for it (this ink)
  const userId = useAuthStore((s) => s.user?.id);
  const { data: allChallenges = [] } = useHunterChallenges(userId);
  const rollChallenge = getVisageRollChallenge(allChallenges, card.id, currentInk || 'flames');
  const searchOpen = isChallengeOpen(challenge);
  const isTracked = searchOpen || Boolean(rollChallenge);
  // The flag takes the colour of the rarity being hunted: the next rarity, or Superior for a roll
  const flagRarity: VisageRarity = searchOpen
    ? VISAGE_RARITY_OPTIONS[Math.min(VISAGE_RARITY_OPTIONS.length - 1, currentRarity ? VISAGE_RARITY_OPTIONS.indexOf(currentRarity) + 1 : 0)]
    : 'superior';
  const flagCfg = VISAGE_RARITY_CONFIG[flagRarity];
  const isMaxed = currentRarity === 'superior';
  const isInBuild = buildMode && buildCount > 0;

  // Determine next target rarity name
  const nextRarityName = !currentRarity
    ? 'Fine (Green)'
    : currentRarity === 'fine'
    ? 'Rare (Blue)'
    : currentRarity === 'rare'
    ? 'Epic (Purple)'
    : 'Superior (Gold)';

  // Close menus when clicking outside
  useEffect(() => {
    if (!showRarityMenu && !showQtyMenu) return;
    function handleOutside(e: MouseEvent) {
      // Clicks in the Send to Challenges pop-up (a portal) don't close the menu holding its button
      if (isInChallengePopup(e.target)) return;
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowRarityMenu(false);
      }
      if (qtyMenuRef.current && !qtyMenuRef.current.contains(e.target as Node)) {
        setShowQtyMenu(false);
      }
    }
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [showRarityMenu, showQtyMenu]);

  // Rarity theme configuration
  const rarityCfg = currentRarity ? VISAGE_RARITY_CONFIG[currentRarity] : null;

  const cardAction = buildMode
    ? isInBuild
      ? 'In build, click to remove'
      : buildDisabled
        ? (buildDisabledReason ?? "Can't add")
        : 'Click to add to build'
    : 'Click to inspect';
  const cardTitle = `${card.name} (${card.points} Pts) - ${cardAction}${
    card.core_effect ? `\nCore effect: ${coreEffectWithSeason(card)}` : ''
  }`;

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      title={t(cardTitle)}
      data-visage-card={card.id}
      data-ink={currentInk || undefined}
      data-rarity={isOwned && currentRarity ? currentRarity : 'none'}
      data-qty={isOwned ? currentQty : 0}
      className={cn(
        'group relative flex flex-col justify-between cursor-pointer select-none transition-all duration-200',
        'w-[84px] sm:w-[96px] rounded-xl',
        'border-2 shadow-md hover:shadow-xl',
        showRarityMenu || showQtyMenu ? 'z-50' : 'hover:z-20',
        isOwned && rarityCfg
          ? cn(rarityCfg.borderClass, rarityCfg.hoverBorderClass)
          : 'border-mh-slate-800 opacity-55 grayscale hover:opacity-95 hover:grayscale-0 hover:border-mh-slate-600',
        isTracked && !isInBuild && 'ring-2 ring-blue-400/80 ring-offset-1 ring-offset-black',
        isInBuild && 'ring-2 ring-mh-gold-400 ring-offset-2 ring-offset-black opacity-100 grayscale-0',
        buildMode && buildDisabled && !isInBuild && 'cursor-not-allowed',
      )}
      style={{
        boxShadow:
          isOwned && rarityCfg
            ? `0 4px 14px rgba(0,0,0,0.5), 0 0 10px ${rarityCfg.glowColor}`
            : '0 4px 10px rgba(0, 0, 0, 0.4)',
      }}
    >
      {/* ═══════════════════════════════════════════════════════
          TOP ART AREA: Image takes up the entire top of the panel
         ═══════════════════════════════════════════════════════ */}
      <div
        className={cn(
          'relative w-full rounded-t-[10px] overflow-hidden flex items-center justify-center',
          isOwned && rarityCfg ? rarityCfg.bgGradient : 'bg-[#151922]',
        )}
      >
        <VisageIcon visage={card} rarity={currentRarity ?? DEFAULT_VISAGE_RARITY} />

        {/* In Challenges: the challenge icon (nothing once the challenge is done) */}
        {isTracked && (
          <span
            className={cn(
              'absolute top-0.5 right-0.5 z-10 flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-black/70',
              flagCfg.dotClass,
            )}
            style={{ boxShadow: `0 0 8px 2px ${flagCfg.glowColor}, 0 2px 4px rgba(0,0,0,0.8)` }}
            title={t([
              searchOpen ? `In Challenges: search for ${nextRarityName}` : null,
              rollChallenge ? `In Challenges: roll ${describeRollEffects(rollChallenge.roll_effects)}` : null,
            ].filter(Boolean).join('\n'))}
          >
            <img
              src="/img/ui/Challenge%20Icon.png"
              alt={t('In Challenges')}
              draggable={false}
              className="h-[18px] w-[18px] object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]"
            />
          </span>
        )}

        {/* Coming Indicator Badge */}
        {(card.status === 'not_in_game' || card.is_spoiler) && (
          <div
            className={cn(
              'absolute z-10 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border shadow-xs',
              isInBuild ? 'top-6 left-1' : 'top-1 left-1',
              'border-amber-500/60 bg-amber-500/30 text-amber-300 backdrop-blur-xs',
            )}
            title={t(card.status_reason || t('Coming — Not in game yet'))}
          >
            {t('Coming')}
          </div>
        )}

        {/* ── Build mode overlays ── */}
        {buildMode && (
          <>
            {isInBuild && (
              <div
                className={cn(
                  'absolute top-1 left-1 z-10 flex h-4 min-w-4 px-1.5 items-center justify-center rounded-full text-[9px] font-black shadow-md ring-1',
                  isCoreCard
                    ? 'bg-rarity-5 text-slate-950 ring-rarity-5/60'
                    : 'bg-mh-gold-400 text-slate-950 ring-white/50',
                )}
                title={isCoreCard ? t('Core Card (Slot 1): {value}', { value: coreEffectWithSeason(card, t) || t('No core effect') }) : t('Equipped in build')}
              >
                {isCoreCard ? t('⭐ Core') : buildCount > 1 ? `×${buildCount}` : '✓'}
              </div>
            )}
            {onInspect && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspect();
                }}
                title={t('Inspect card')}
                className={cn(
                  'absolute bottom-1 left-1 z-10 h-4 w-4 rounded-full bg-black/80 text-[9px] font-bold text-white ring-1 ring-white/30',
                  'opacity-0 group-hover:opacity-100 transition-opacity hover:bg-mh-gold-500 hover:text-slate-950',
                )}
              >
                i
              </button>
            )}
            <div
              className={cn(
                'pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100',
              )}
            >
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-black shadow',
                  isInBuild
                    ? 'bg-rose-500 text-white'
                    : buildDisabled
                      ? 'bg-mh-slate-800 text-mh-slate-400'
                      : 'bg-mh-gold-400 text-slate-950',
                )}
              >
                {isInBuild ? (
                  isCoreCard ? t('− Remove Core') : t('− Remove')
                ) : buildDisabled ? (
                  <img
                    src="/img/ui/lock.png"
                    alt={t('Locked')}
                    className="w-3 h-3 object-contain inline-block"
                  />
                ) : (
                  t('+ Add')
                )}
              </span>
            </div>
          </>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════
          BOTTOM ROW: Controls, Inherent Points & Rarity Selectors
         ═══════════════════════════════════════════════════════ */}
      <div className="relative w-full flex items-center justify-between px-1.5 py-1 bg-black/85 border-t border-black/40 backdrop-blur-xs gap-1 shrink-0 rounded-b-[10px] z-10">
        {/* Bottom Left Badge: Ink Icon + Points */}
        <div
          className={cn(
            'flex flex-col items-center justify-center rounded px-1 py-0.5 shadow-sm',
            'bg-black/90 border border-amber-500/40 text-white min-w-[20px]',
          )}
        >
          <div className={cn('text-xs flex items-center justify-center', inkCfg.text)}>
            <InkIconComponent iconName={inkCfg.iconName} size={12} />
          </div>
          <span className="font-display text-[10px] sm:text-[11px] font-bold leading-none text-amber-300">
            {card.points}
          </span>
        </div>

        {/* Bottom Right: Rarity Ball Selector + Quantity Circle Ball */}
        <div
          className="relative flex items-center gap-1 z-10"
          onClick={(e) => {
            if (onSetRarity) e.stopPropagation();
          }}
        >
          {onSetRarity ? (
            <>
              {/* Small Rarity Ball Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowQtyMenu(false);
                  setShowRarityMenu((prev) => !prev);
                }}
                title={
                  isOwned && currentRarity
                    ? t('Rarity: {name} (Click to change)', { name: VISAGE_RARITY_CONFIG[currentRarity].name })
                    : t('Click to mark as owned in collection')
                }
                className={cn(
                  'flex h-4 w-4 sm:h-4.5 sm:w-4.5 items-center justify-center rounded-full shadow-sm transition-transform hover:scale-125 focus:outline-none',
                  isOwned && currentRarity
                    ? cn(VISAGE_RARITY_CONFIG[currentRarity].dotClass, 'ring-1')
                    : 'border border-dashed border-mh-slate-400 bg-black/50 text-mh-slate-400 hover:border-mh-gold-400 hover:text-white',
                )}
              >
                {isOwned && currentRarity ? (
                  <span className="text-[8px] font-extrabold leading-none">
                    {t(currentRarity[0].toUpperCase())}
                  </span>
                ) : (
                  <Plus size={9} />
                )}
              </button>

              {/* Small Quantity Circle Button (1 - 5+) */}
              {isOwned && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowRarityMenu(false);
                    setShowQtyMenu((prev) => !prev);
                  }}
                  title={t('Quantity owned: {value} (Click to change)', { value: currentQty >= 5 ? '5+' : currentQty })}
                  className={cn(
                    'flex h-4 w-4 sm:h-4.5 sm:w-4.5 items-center justify-center rounded-full shadow-sm transition-transform hover:scale-125 focus:outline-none',
                    'bg-black/85 border border-amber-500/40 text-amber-300 hover:border-amber-400',
                  )}
                >
                  <span className="text-[8px] sm:text-[9px] font-black leading-none">
                    {currentQty >= 5 ? '5+' : currentQty}
                  </span>
                </button>
              )}
            </>
          ) : isOwned && currentRarity ? (
            <>
              <span
                title={t('Owned in My Cards ({name})', { name: VISAGE_RARITY_CONFIG[currentRarity].name })}
                className={cn(
                  'flex h-4 w-4 sm:h-4.5 sm:w-4.5 items-center justify-center rounded-full shadow-sm ring-1',
                  VISAGE_RARITY_CONFIG[currentRarity].dotClass,
                )}
              >
                <span className="text-[8px] font-extrabold leading-none">
                  {t(currentRarity[0].toUpperCase())}
                </span>
              </span>
              <span
                title={t('{value} saved in My Cards', { value: currentQty >= 5 ? '5+' : currentQty })}
                className="flex h-4 w-4 sm:h-4.5 sm:w-4.5 items-center justify-center rounded-full bg-black/85 border border-amber-500/40 text-amber-300 shadow-sm"
              >
                <span className="text-[8px] sm:text-[9px] font-black leading-none">
                  {currentQty >= 5 ? '5+' : currentQty}
                </span>
              </span>
            </>
          ) : null}

          {/* Rarity Selection Popup Menu */}
          {showRarityMenu && (
            <div
              ref={menuRef}
              className="absolute bottom-full mb-1.5 right-0 z-50 w-44 rounded-xl border border-mh-gold-500/40 bg-mh-slate-950 p-1.5 shadow-2xl animate-in zoom-in-95 duration-100"
              style={{
                boxShadow: '0 10px 25px rgba(0,0,0,0.8), 0 0 15px rgba(234,179,8,0.2)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-mh-slate-400 border-b border-mh-slate-800 flex items-center justify-between">
                <span>{t('Card Rarity')}</span>
                <span className="text-[8px] text-mh-gold-400">{t('4 Tiers')}</span>
              </div>

              <div className="py-1 space-y-0.5">
                {VISAGE_RARITY_OPTIONS.map((rarityKey) => {
                  const cfg = VISAGE_RARITY_CONFIG[rarityKey];
                  const isSelected = currentRarity === rarityKey;
                  return (
                    <button
                      key={rarityKey}
                      type="button"
                      onClick={() => {
                        onSetRarity?.(rarityKey, 1);
                        setShowRarityMenu(false);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between rounded-lg px-2 py-1 text-[11px] font-bold transition-all',
                        isSelected
                          ? 'bg-mh-slate-800 text-white ring-1 ring-mh-gold-400'
                          : 'text-mh-slate-300 hover:bg-mh-slate-800/80 hover:text-white',
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={cn('h-2.5 w-2.5 rounded-full shadow-sm', cfg.dotClass)} />
                        <span>{t(cfg.name)}</span>
                      </div>
                      <span className="text-[9px] text-mh-slate-500 font-normal">
                        ({t(cfg.colorName)})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* ── Add / Track Challenge Button (Above Unown / Remove) ── */}
              <div className="pt-1.5 pb-1 border-t border-mh-slate-800">
                {isMaxed && challengeActions ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 rounded-lg">
                      <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                      <span className="truncate">{t('Found (Superior)')}</span>
                    </div>
                    <VisageRollChallengeButton
                      card={card}
                      ink={currentInk || 'flames'}
                      onRequireLogin={challengeActions.onRequireLogin}
                      label={t('Hunt a better roll')}
                      className="w-full justify-center rounded-lg px-2 py-1.5"
                    />
                  </div>
                ) : isMaxed ? (
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 rounded-lg">
                    <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                    <span className="truncate">{t('Found (Superior)')}</span>
                  </div>
                ) : challengeActions ? (
                  <VisageChallengeButton
                    card={card}
                    ink={currentInk || 'flames'}
                    currentRarity={currentRarity}
                    challenge={challenge}
                    actions={challengeActions}
                    label={t('Search: {value}', { value: nextRarityName.split(' ')[0] })}
                    className="w-full justify-center rounded-lg px-2 py-1.5"
                  />
                ) : null}
              </div>

              {/* Unown / Remove Button */}
              {isOwned && (
                <div className="pt-1 border-t border-mh-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveFromCollection?.();
                      setShowRarityMenu(false);
                    }}
                    className="w-full flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold text-rose-400 hover:bg-rose-500/15 transition-colors"
                  >
                    <Trash2 size={11} />
                    <span>{t('Unown / Remove')}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Quantity Selection Popup Menu (1 - 5+) */}
          {showQtyMenu && isOwned && (
            <div
              ref={qtyMenuRef}
              className="absolute bottom-full mb-1.5 right-0 z-50 w-32 rounded-xl border border-mh-gold-500/40 bg-mh-slate-950 p-1.5 shadow-2xl animate-in zoom-in-95 duration-100"
              style={{
                boxShadow: '0 10px 25px rgba(0,0,0,0.8), 0 0 15px rgba(234,179,8,0.2)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-mh-slate-400 border-b border-mh-slate-800">
                {t('Count Owned')}
              </div>

              <div className="grid grid-cols-5 gap-1 py-1.5 px-0.5">
                {[1, 2, 3, 4, 5].map((q) => {
                  const isSelected = currentQty === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        onSetQuantity?.(q);
                        setShowQtyMenu(false);
                      }}
                      className={cn(
                        'flex h-7 items-center justify-center rounded-lg text-xs font-bold transition-all border',
                        isSelected
                          ? 'bg-mh-gold-500 text-slate-950 border-mh-gold-400 font-extrabold shadow-sm'
                          : 'bg-mh-slate-900 text-mh-slate-300 border-mh-slate-750 hover:bg-mh-slate-800 hover:text-white',
                      )}
                    >
                      {q === 5 ? '5+' : q}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Monster Name Tooltip on hover */}
      <div className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-mh-slate-950/95 px-2 py-0.5 text-[10px] font-bold text-mh-gold-300 opacity-0 shadow-lg ring-1 ring-mh-gold-500/30 transition-opacity group-hover:opacity-100 z-30">
        {t(card.name)}
      </div>
    </div>
  );
}
