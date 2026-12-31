// ─────────────────────────────────────────────────────────────
// HunterChallenges — Personal challenge tracker for hunters.
// Desktop: two-column layout — Hunting Targets (left) + Challenge list (right).
// Mobile:  single-column compact list with monster strip at top.
// ─────────────────────────────────────────────────────────────
import { useState, useMemo, useEffect, useRef, lazy, Suspense, type ReactNode, type MouseEvent } from 'react';
import { Link, useNavigate, useSearchParams } from '../i18n/router';
import {
  Target,
  Shield,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronRight,
  Trash2,
  LogIn,
  Crosshair,
  AlertCircle,
  Edit2,
  Save,
  X,
  PackageSearch,
  Package,
  ArrowRight,
  ExternalLink,
  Copy,
  ArrowLeft,
  SearchCheck,
  LayoutGrid,
  ListOrdered,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../config/themes';
import {
  useHunterChallenges,
  useSetChallengeLevel,
  useUpdateChallengeMaterial,
  canHaveCopies,
  challengeCopies,
  copyOrdinal,
  useDeleteChallenge,
  groupChallengesByMonster,
  getChallengeMonsterId,
  getChallengeMonsterName,
  challengeStatusLabel,
  challengeMaxRarity,
  isVisageRollChallenge,
  collapseRollGroups,
  useDeleteRollGroup,
  type HunterChallenge,
  type ChallengeStatus,
} from '../hooks/useHunterChallenges';
import { describeRollEffects } from '../lib/visageRoll';
import LoginModal from '../components/auth/LoginModal';
import { cn } from '../lib/utils';
import { adventurerInsightLabel } from '../data/schemas/adventurer';
import { usePublicAdventurers } from '../hooks/useAdminAdventurers';
import { usePublicMonsters, type DBMonster } from '../hooks/useAdminMonsters';
import PageTitlePanel from '../components/layout/PageTitlePanel';
import VisageIcon from '../components/visage/VisageIcon';
import ArtBackdrop from '../components/ArtBackdrop';
import { VISAGE_RARITY_OPTIONS, type VisageRarity } from '../data/schemas/visage';
import { WEAPON_RARITY_NAMES } from '../data/core/weapon-names';
import { getWeaponDisplayName, type DBWeapon } from '../data/schemas/weapon';
import { useAdminWeapons } from '../hooks/useAdminWeapons';
import { useArmourSetUpgrades } from '../hooks/useArmourPieces';
import {
  getMonsterRanksFromMaterials,
  getChallengeRequiredMaterials,
  type GearMaterialRequirement,
} from '../data/core/gear-materials';
import {
  useChallengeProjects,
  useSetProjectItemTarget,
  useRenameProject,
  useCloseProject,
  useCreateProject,
  useAddChallengesToProject,
  useRemoveChallengesFromProject,
  useSetFocusProject,
  useSwitchProjectItemCopy,
  projectErrorMessage,
  useWeaponUpgradeSteps,
  useMonsterHuntLevels,
  projectChallenges,
  projectProgress,
  materialsToTarget,
  groupMaterialsByMonster,
  huntTargets,
  tierNumber,
  challengesRemovedOnClose,
  type ChallengeProject,
  type ChallengeProjectItem,
  type HuntItemPlan,
  type HuntLevel,
  type UpgradeStep,
} from '../hooks/useChallengeProjects';
import { LevelStepper } from '../components/challenges/LevelStepper';
import VisageHuntPriority from '../components/challenges/VisageHuntPriority';
import { usePersistedState } from '../hooks/usePersistedState';
import { MonsterIconStrip } from '../components/challenges/MonsterIconStrip';
// Item pop-ups opened from "Details" (loaded the first time one is opened)
const ChallengeDetails = lazy(() => import('../components/challenges/ChallengeDetails'));
import {
  ProjectSwitcher,
  ProjectOverview,
  ProjectHuntList,
  CloseProjectDialog,
  RemoveChallengeDialog,
  type RemoveChoice,
  ProjectMenuButton,
  AddToProjectDialog,
  type PickableChallenge,
  type ProjectOverviewItem,
  type TargetOption,
} from '../components/challenges/ProjectPanels';
import { useT } from '../i18n/useT';
import { msg } from '../i18n/translate';

// ── Slot display helpers ──────────────────────────────────────

const SLOT_LABELS: Record<string, string> = {
  helm:    'Helm',
  chest:   'Chest',
  gloves:  'Arms',
  waist:   'Coil',
  greaves: 'Greaves',
};

const SLOT_ICONS: Record<string, string> = {
  helm:    '/images/armor/helm.png',
  chest:   '/images/armor/chest.png',
  gloves:  '/images/armor/gloves.png',
  waist:   '/images/armor/waist.png',
  greaves: '/images/armor/greaves.png',
};

// ── Helpers ───────────────────────────────────────────────────

export function getChallengeDisplayName(c: HunterChallenge, weaponsMap?: Map<string, DBWeapon>): string {
  // A set roll is one challenge for many cards
  if (c.roll_group_id && c.roll_group_label) return c.roll_group_label;
  if (c.challenge_type === 'monster') {
    return c.monster_name ?? c.set_name ?? 'Monster Study';
  }
  if (c.challenge_type === 'weapon' || c.weapon_id) {
    const weapon = c.weapon_id ? weaponsMap?.get(c.weapon_id) : null;
    const curR = c.current_rarity ?? 0;
    let targetRarity: number;
    if (c.status === 'completed') {
      targetRarity = c.max_rarity || curR || 1;
    } else if (c.status === 'crafting' || curR === 0) {
      targetRarity = c.craft_rarity || 1;
    } else {
      // Upgrading: target the NEXT level up weapon name
      targetRarity = curR + 1;
    }

    if (weapon) {
      return getWeaponDisplayName(weapon, targetRarity);
    }
    if (c.weapon_id && WEAPON_RARITY_NAMES[c.weapon_id]?.[targetRarity]) {
      return WEAPON_RARITY_NAMES[c.weapon_id][targetRarity];
    }
  }
  return c.set_name ?? 'Unknown Set';
}

export function toRoman(num: number): string {
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'];
  return roman[num - 1] || num.toString();
}

// ── Status styling ────────────────────────────────────────────

function statusStyle(status: ChallengeStatus) {
  switch (status) {
    case 'crafting':  return { dot: 'bg-yellow-400',  text: 'text-yellow-300',  badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' };
    case 'upgrading': return { dot: 'bg-blue-400',     text: 'text-blue-300',     badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30' };
    case 'completed': return { dot: 'bg-emerald-400',  text: 'text-emerald-300',  badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
    case 'abandoned': return { dot: 'bg-sky-600', text: 'text-sky-500', badge: 'bg-sky-800 text-sky-500 border-sky-700' };
  }
}

// ── Collection categories ─────────────────────────────────────

type ItemCategory = 'weapon' | 'armour' | 'visage' | 'adventurer' | 'buddy' | 'monster' | 'meal';
type CategoryFilter = 'all' | ItemCategory;

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all',        label: 'All' },
  { id: 'weapon',     label: 'Weapons' },
  { id: 'armour',     label: 'Armour' },
  { id: 'monster',    label: 'Monsters' },
  { id: 'visage',     label: msg('Visage Cards') },
  { id: 'adventurer', label: 'Adventurers' },
  { id: 'buddy',      label: 'Buddies' },
  { id: 'meal',       label: 'Meals' },
];

const CATEGORY_SINGULAR: Record<ItemCategory, string> = {
  weapon: 'Weapon', armour: 'Armour', visage: 'Visage', adventurer: 'Adventurer', buddy: 'Buddy', monster: 'Monster Study', meal: 'Meal',
};

const CATEGORY_COLLECTION_PATH: Record<ItemCategory, string> = {
  weapon: '/challenges/weapons',
  armour: '/armory/armour',
  adventurer: '/challenges/adventurers',
  buddy: '/challenges/buddies',
  visage: '/gallery/my-cards',
  monster: '/challenges/monsters',
  meal: '/challenges/meals',
};

/** Deep-link URL to open the specific item's guide and inspection modal */
export function getChallengeDetailUrl(c: HunterChallenge): string {
  // Item types first: weapons, armour and visage challenges also carry a monster_id
  if (c.challenge_type === 'meal' || c.meal_id) {
    return `/challenges/meals${c.meal_id ? `?meal=${encodeURIComponent(c.meal_id)}` : ''}`;
  }
  if (c.challenge_type === 'adventurer' || c.adventurer_id) {
    const id = c.adventurer_id ?? c.set_name;
    return `/challenges/adventurers${id ? `?id=${encodeURIComponent(id)}` : ''}`;
  }
  if (c.challenge_type === 'buddy' || c.buddy_id) {
    const id = c.buddy_id ?? c.set_name;
    return `/challenges/buddies${id ? `?id=${encodeURIComponent(id)}` : ''}`;
  }
  if (c.challenge_type === 'armour_piece' || c.armour_piece_id) {
    // Opens the piece's details on the armour page
    return `/armory/armour${c.armour_piece_id ? `?piece=${encodeURIComponent(c.armour_piece_id)}` : ''}`;
  }
  if (c.challenge_type === 'weapon' || c.weapon_id) {
    return `/challenges/weapons${c.weapon_id ? `?weapon=${encodeURIComponent(c.weapon_id)}` : ''}`;
  }
  if (c.challenge_type === 'visage_set' || c.visage_id || isVisageRollChallenge(c)) {
    return '/gallery/my-cards';
  }
  if (c.challenge_type === 'monster' || c.monster_id) {
    const id = c.monster_id;
    return `/challenges/monsters${id ? `?monster=${encodeURIComponent(id)}` : ''}`;
  }
  return '/armory/armour';
}

/** Weapons, armour, visage cards and monster study come from monsters; adventurers and buddies come from recruitment. */
const HUNT_CATEGORIES: ItemCategory[] = ['weapon', 'armour', 'visage', 'monster'];
const RECRUIT_CATEGORIES: ItemCategory[] = ['adventurer', 'buddy', 'meal'];

function getCategory(c: HunterChallenge): ItemCategory {
  if (c.challenge_type === 'meal' || c.meal_id) return 'meal';
  if (c.challenge_type === 'monster') return 'monster';
  if (c.challenge_type === 'visage_set' || c.visage_id || isVisageRollChallenge(c)) return 'visage';
  if (c.challenge_type === 'weapon' || c.weapon_id) return 'weapon';
  if (c.challenge_type === 'adventurer' || c.adventurer_id) return 'adventurer';
  if (c.challenge_type === 'buddy' || c.buddy_id) return 'buddy';
  return 'armour';
}

const isOpen = (c: HunterChallenge) => c.status === 'crafting' || c.status === 'upgrading';
const isHuntItem = (c: HunterChallenge) => HUNT_CATEGORIES.includes(getCategory(c));
const isRecruitItem = (c: HunterChallenge) => RECRUIT_CATEGORIES.includes(getCategory(c));
const matchesCategory = (c: HunterChallenge, category: CategoryFilter) =>
  category === 'all' || getCategory(c) === category;

const INTRO_HIDDEN_KEY = 'challenges-intro-hidden';

type Selection =
  // 'ids' = a comma-separated list of challenge ids (a monster in a project's hunt list)
  | { kind: 'monster' | 'activity' | 'material' | 'recruit' | 'ids'; value: string }
  | null;

const VISAGE_TARGET_LABELS = ['Fine', msg('Rare'), msg('Epic'), msg('Superior')];
const BUDDY_TARGET_LABELS = ['Recruit', msg('Tier 1'), 'Tier Max'];

/** Where an item is now, in words (for the project item list). */
function projectLevelLabel(c: HunterChallenge): string {
  const cur = c.current_rarity ?? 0;
  switch (getCategory(c)) {
    case 'visage':
      if (isVisageRollChallenge(c)) return cur > 0 ? 'Rolled' : 'Still rolling';
      return cur > 0 ? `Have ${VISAGE_TARGET_LABELS[Math.min(4, cur) - 1]}` : 'Not found yet';
    case 'adventurer': return cur > 0 ? `Insight ${adventurerInsightLabel(cur)}` : 'Not recruited';
    case 'buddy':      return cur > 0 ? `Tier ${Math.max(0, cur - 1)}` : 'Not recruited';
    case 'meal':       return cur > 0 ? 'Unlocked' : 'Not unlocked';
    default:           return cur > 0 ? `Rarity ${cur}` : 'Not crafted';
  }
}

function getSlotLabel(c: HunterChallenge): string {
  switch (getCategory(c)) {
    case 'monster':    return `Monster Study · ${c.notes || 'Research'}`;
    case 'visage':     return `${isVisageRollChallenge(c) ? 'Visage Roll' : 'Visage Card'} · ${c.ink_type ? c.ink_type.charAt(0).toUpperCase() + c.ink_type.slice(1) : 'Ink Set'}`;
    case 'weapon':     return `Weapon · ${c.weapon_type_id ?? 'Hunter Weapon'}`;
    case 'adventurer': return 'Adventurer · Playable Hero';
    case 'buddy':      return 'Companion · Buddy';
    case 'meal':       return 'Meal · Recipe';
    default:           return SLOT_LABELS[c.armour_slot ?? ''] ?? c.armour_slot ?? '—';
  }
}

// ── Adventurer panel background ───────────────────────────────

/** Dimmed art behind an adventurer's challenge; the parent must be `relative isolate overflow-hidden`. */
function PanelBackground({ src, fade = false, grey = false }: { src?: string | null; fade?: boolean; grey?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return (
    <div className="pointer-events-none absolute inset-0 -z-10">
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className={cn('h-full w-full object-cover', fade ? 'opacity-25' : 'opacity-40', grey && 'grayscale')}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-sky-950/90 via-sky-950/60 to-sky-950/30" />
    </div>
  );
}

/**
 * The monster's sketch, drawn in the panel's rarity colour on the right; the parent must be `relative isolate overflow-hidden`.
 * `fill` crops the sketch across the whole panel instead of shrinking it to fit, so short rows (mobile portrait) still show it.
 */
function MonsterSketchBackground({ src, fill = false }: { src?: string | null; fill?: boolean }) {
  if (!src) return null;
  const mask = `url("${src}")`;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div
        className={cn('absolute inset-y-0 right-0', fill ? 'w-full opacity-30' : 'w-3/4 opacity-40 sm:w-3/5')}
        style={{
          backgroundColor: 'var(--theme-accent)',
          maskImage: mask,
          WebkitMaskImage: mask,
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskSize: fill ? 'cover' : 'contain',
          WebkitMaskSize: fill ? 'cover' : 'contain',
          maskPosition: 'right center',
          WebkitMaskPosition: 'right center',
        }}
      />
    </div>
  );
}

/** "Details": a plain click opens the item's pop-up on this page; Ctrl/⌘/Shift/middle click still opens its page. */
function openDetailsHere(e: MouseEvent, c: HunterChallenge, onOpen?: (c: HunterChallenge) => void) {
  if (!onOpen || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  e.stopPropagation();
  onOpen(c);
}

// ── Copy chip (more than one copy of the same weapon / armour piece) ──

function CopyChip({ note, className }: { note: string; className?: string }) {
  const tx = useT();
  return (
    <span
      className={cn('inline-flex max-w-full shrink-0 items-center gap-1 truncate rounded border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-200', className)}
      title={tx('You\'re tracking more than one of these; each copy has its own progress')}
    >
      <Copy size={9} className="shrink-0" /> {tx(note)}
    </span>
  );
}

// ── Challenge Card ────────────────────────────────────────────

interface ChallengeCardProps {
  challenge: HunterChallenge;
  /** Move the challenge to a level (up or down) */
  onSetLevel: (challenge: HunterChallenge, level: number) => void;
  levelBusy?: boolean;
  onUpdateMaterial: (id: string, material: string | null, activity: string | null) => void;
  onDelete: (id: string) => void;
  /** Adventurer panel art, when the challenge is for an adventurer that has one. */
  backgroundImage?: string | null;
  /** Monster sketch drawn behind visage challenges. */
  sketchImage?: string | null;
  compact?: boolean;
  weaponsMap?: Map<string, DBWeapon>;
  monstersMap?: Map<string, DBMonster>;
  armourUpgradesMap?: Map<string, Map<number, GearMaterialRequirement[]>>;
  /** Weapon upgrade materials: weapon id → rarity reached → materials */
  weaponUpgradesMap?: Map<string, Map<number, GearMaterialRequirement[]>>;
  /** Hunt levels by monster id → hunt difficulty (1-6, lines up with part tiers I-VI) */
  huntLevels?: Map<string, Map<number, HuntLevel>>;
  /** Hunter level the next upgrade asks for */
  nextStepLevel?: number | null;
  /** "Add to project" control shown next to the remove button */
  projectMenu?: ReactNode;
  /** When the hunter tracks more than one copy of this weapon / armour piece: "2nd copy · for Bow build" */
  copyNote?: string | null;
  /** Opens the item's own pop-up over this page (Ctrl/⌘-click still opens its page) */
  onOpenDetails?: (challenge: HunterChallenge) => void;
  /** Every card of a set roll group (the card stands for the whole group) */
  groupMembers?: HunterChallenge[];
}

/** The cards of a set roll group, as small icons. */
/** The "Check My Card" tool with this roll's card and ink already picked. */
function checkCardUrl(c: HunterChallenge): string | null {
  const cardId = c.roll_visage_id ?? c.visage_id;
  if (!cardId) return null;
  const q = new URLSearchParams({ card: cardId });
  if (c.ink_type) q.set('ink', c.ink_type);
  return `/gallery/check?${q.toString()}`;
}

/** The cards of a set roll; each one opens Check My Card for that card. */
function RollGroupCards({ members, compact = false }: { members: HunterChallenge[]; compact?: boolean }) {
  const tx = useT();
  return (
    <div className="flex flex-wrap items-center gap-1" aria-label={tx('Cards in this roll challenge')}>
      {members.map((m) => {
        const url = checkCardUrl(m);
        const art = visageArt(m, compact ? 'h-5 w-5' : 'h-7 w-7');
        return url ? (
          <Link
            key={m.id}
            to={url}
            title={tx('Check my {value} card', { value: m.set_name ?? 'Visage' })}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex rounded-md ring-offset-1 ring-offset-black transition-transform hover:scale-110 hover:ring-1 hover:ring-[var(--theme-accent)]"
          >
            {art}
          </Link>
        ) : (
          <span key={m.id} title={tx(m.set_name ?? 'Visage')} className="inline-flex">{art}</span>
        );
      })}
      {/* Several cards: point at them, since each one is its own link */}
      <span className={cn('inline-flex items-center gap-0.5 font-semibold text-[var(--theme-accent)]', compact ? 'text-[9px]' : 'text-[10px]')}>
        <ArrowLeft size={compact ? 9 : 11} className="shrink-0" />{' '}{tx('Tap a card to check it')}
      </span>
    </div>
  );
}

/** "Check My Card" for a roll on a single card. */
function CheckCardLink({ c, compact = false }: { c: HunterChallenge; compact?: boolean }) {
  const tx = useT();
  const url = checkCardUrl(c);
  if (!url) return null;
  return (
    <Link
      to={url}
      onClick={(e) => e.stopPropagation()}
      title={tx('Open Check My Card with this card and ink picked')}
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border border-[var(--theme-accent)]/60 bg-black/30 font-bold text-[var(--theme-accent)] transition-colors hover:bg-white/10 hover:text-white',
        compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]',
      )}
    >
      <SearchCheck size={compact ? 10 : 12} />{' '}{tx('Check My Card')}
    </Link>
  );
}

/** The rarity of the visage card being searched for: Fine -> Rare -> Epic -> Superior. */
function visageTargetRarity(c: HunterChallenge): VisageRarity {
  // A roll is always for a new Superior copy
  if (isVisageRollChallenge(c)) return 'superior';
  const idx = Math.min(Math.max(c.current_rarity || 0, 0), VISAGE_RARITY_OPTIONS.length - 1);
  return VISAGE_RARITY_OPTIONS[idx];
}

function visageArt(c: HunterChallenge, className: string) {
  return (
    <VisageIcon
      visage={{ name: c.set_name ?? 'Visage', monster_icon: c.piece_image }}
      rarity={visageTargetRarity(c)}
      className={className}
    />
  );
}

function ChallengeCard({
  challenge: c,
  onSetLevel,
  levelBusy = false,
  onUpdateMaterial,
  onDelete,
  backgroundImage,
  sketchImage,
  compact = false,
  weaponsMap,
  monstersMap,
  armourUpgradesMap,
  weaponUpgradesMap,
  huntLevels,
  nextStepLevel,
  projectMenu,
  groupMembers,
  copyNote,
  onOpenDetails,
}: ChallengeCardProps) {
  const tx = useT();
  const groupSize = groupMembers?.length ?? 0;
  const rollTarget = groupSize > 1
    ? `any of ${groupSize} cards with ${describeRollEffects(c.roll_effects)}`
    : `a Superior copy with ${describeRollEffects(c.roll_effects)}`;
  const [isEditingMaterial, setIsEditingMaterial] = useState(false);
  const [editMaterial, setEditMaterial] = useState(c.missing_material ?? '');
  const [editActivity, setEditActivity] = useState(c.missing_material_activity ?? '');

  const handleSaveMaterial = () => {
    onUpdateMaterial(c.id, editMaterial.trim() || null, editActivity.trim() || null);
    setIsEditingMaterial(false);
  };

  const isMonster = c.challenge_type === 'monster';
  const isVisageRoll = isVisageRollChallenge(c);
  const isVisage = c.challenge_type === 'visage_set' || Boolean(c.visage_id) || isVisageRoll;
  // Armour pieces, weapons and monster challenges show the sketch of the monster
  const showsSketch = isMonster || isVisage || c.challenge_type === 'armour_piece' || c.challenge_type === 'weapon' || Boolean(c.weapon_id);
  const isAdventurer = c.challenge_type === 'adventurer' || Boolean(c.adventurer_id);
  const isBuddy = c.challenge_type === 'buddy' || Boolean(c.buddy_id);
  const isMeal = c.challenge_type === 'meal' || Boolean(c.meal_id);

  const challengeMonsterName = getChallengeMonsterName(c, weaponsMap, monstersMap);

  const slotLabel = getSlotLabel(c);
  const slotIcon  = SLOT_ICONS[c.armour_slot ?? ''] ?? null;
  const pieceImg  = c.piece_image ?? slotIcon;
  const isDone    = c.status === 'completed' || c.status === 'abandoned';
  // Art stays greyed out until the item is collected / recruited
  const isCollected = c.status === 'completed';

  const requiredMaterials = useMemo(
    () => getChallengeRequiredMaterials(c, armourUpgradesMap, weaponUpgradesMap),
    [c, armourUpgradesMap, weaponUpgradesMap],
  );
  const monsterRanks = useMemo(
    () => getMonsterRanksFromMaterials(requiredMaterials),
    [requiredMaterials],
  );
  // The next step's parts grouped by the monster that drops them, with where to hunt each tier
  const partsByMonster = useMemo(() => {
    if (!requiredMaterials.length || !(c.weapon_id || c.armour_piece_id)) return [];
    return groupMaterialsByMonster(
      [{ challengeId: c.id, from: 0, to: 0, requiredLevel: null, materials: requiredMaterials }],
      monstersMap ? [...monstersMap.values()] : [],
    );
  }, [requiredMaterials, c.id, c.weapon_id, c.armour_piece_id, monstersMap]);
  const huntAt = (monsterId: string, tier: string | null) => {
    const n = tierNumber(tier);
    return n ? huntLevels?.get(monsterId)?.get(n) : undefined;
  };

  // Rarity progress
  const maxR = challengeMaxRarity(c);
  const insightGoal = isAdventurer && maxR > 1;
  const buddyTierGoal = isBuddy && maxR > 1;
  const style = statusStyle(c.status);
  const label = challengeStatusLabel(c);
  const detailUrl = getChallengeDetailUrl(c);

  if (compact) {
    // ── Compact mobile row ─────────────────────────────────────
    return (
      <div
        data-rarity-theme={isVisage ? visageTargetRarity(c) : undefined}
        className={cn(
          'mho-panel relative isolate overflow-hidden flex items-center gap-3 p-3',
          isVisage && 'challenges-theme mho-card-rarity',
          isDone && 'opacity-60',
        )}
      >
        <PanelBackground src={backgroundImage} fade grey={!isCollected} />
        {isBuddy && <ArtBackdrop src={c.piece_image} active={isCollected} />}
        {showsSketch && <MonsterSketchBackground src={sketchImage} fill />}
        {/* Piece icon */}
        <div className="shrink-0 flex items-center justify-center">
          {isVisage ? visageArt(c, 'h-10 w-10') : pieceImg && (
            <img src={pieceImg} alt={tx(slotLabel)} className="h-10 w-10 object-contain"
              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }} />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-xs font-bold text-sky-100 truncate">{tx(getChallengeDisplayName(c, weaponsMap))}</p>
            {copyNote && <CopyChip note={copyNote} />}
            <a
              href={detailUrl}
              onClick={(e) => openDetailsHere(e, c, onOpenDetails)}
              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-sky-400 hover:text-sky-200 transition-colors shrink-0"
              title={tx('View details in guide')}
            >
              <span>{tx('Details')}</span>
              <ExternalLink size={10} />
            </a>
          </div>
          <div className="flex flex-col gap-0.5 mt-0.5">
            <div className="flex items-center gap-2">
              <p className="text-[10px] text-sky-400 truncate">{tx(slotLabel)}</p>
              <span className={cn('rounded px-1.5 py-0.2 text-[9px] font-bold border', style.badge)}>
                {tx(label)}
              </span>
            </div>
            {isMonster ? (
              <p className="text-[10px] text-sky-400 truncate">
                {!isDone ? tx('Goal: {value}', { value: c.notes || 'Field Research' }) : tx('Research complete')}
              </p>
            ) : isVisageRoll ? (
              <p className="text-[10px] text-sky-400 truncate">
                {!isDone ? tx('Roll {rollTarget}', { rollTarget }) : tx('Rolled {value}', { value: describeRollEffects(c.roll_effects) })}
              </p>
            ) : isVisage ? (
              <p className="text-[10px] text-sky-400 truncate">
                {!isDone
                  ? tx('Search: Find {value} card', { value: c.current_rarity === 0 ? 'Fine' : c.current_rarity === 1 ? msg('Rare') : c.current_rarity === 2 ? msg('Epic') : msg('Superior') })
                  : tx('Card found in collection')}
              </p>
            ) : isAdventurer ? (
              <p className="text-[10px] text-sky-400 truncate">
                {!isDone
                  ? c.current_rarity === 0 ? tx('Recruit in Aesoland') : tx('Raise insight to {value}', { value: adventurerInsightLabel(c.current_rarity + 1) })
                  : insightGoal ? tx('Insight goal reached') : tx('Recruited to Roster')}
              </p>
            ) : isMeal ? (
              <p className="text-[10px] text-sky-400 truncate">
                {!isDone ? tx('Unlock the recipe') : tx('Recipe unlocked')}
              </p>
            ) : isBuddy ? (
              <p className="text-[10px] text-sky-400 truncate">
                {!isDone
                  ? c.current_rarity === 0
                    ? tx('Recruit Companion')
                    : c.current_rarity === 1
                    ? tx('Raise to Tier 1')
                    : tx('Raise to Tier Max (2)')
                  : buddyTierGoal
                  ? (maxR === 2 ? tx('Tier 1 reached') : tx('Tier Max (2) reached'))
                  : tx('Recruited to Collection')}
              </p>
            ) : partsByMonster.some((g) => g.monsterId !== '__general__') && !isDone ? (
              <p className="text-[10px] text-sky-400 truncate">
                {tx('Hunt')}{' '}
                {tx(partsByMonster.filter((g) => g.monsterId !== '__general__').map((g) => {
                  const lvl = huntAt(g.monsterId, g.tiers[g.tiers.length - 1] ?? null);
                  return `${g.monsterName}${lvl ? ` ★${lvl.hunt_difficulty}${lvl.monster_level ? ` Lv ${lvl.monster_level}` : ''}` : g.tiers.length ? ` (Rank ${g.tiers.join(', ')})` : ''}`;
                }).join(', '))}
                {nextStepLevel ? tx(' · needs Lv {nextStepLevel}', { nextStepLevel }) : ''}
              </p>
            ) : challengeMonsterName && !isDone ? (
              <p className="text-[10px] text-sky-400 truncate">
                {tx('Hunt')}{' '}{tx(challengeMonsterName)} {monsterRanks.length > 0 ? tx('at Rank {value}', { value: monsterRanks.join(', ') }) : ''}
              </p>
            ) : challengeMonsterName ? (
              <p className="text-[10px] text-sky-400 truncate">{tx(challengeMonsterName)}</p>
            ) : null}
          </div>
          {requiredMaterials.length > 0 && !isDone && (
            <p className="mt-1 text-[10px] text-sky-300 flex items-center gap-1.5 flex-wrap">
              <Package size={10} className="text-yellow-400 shrink-0" />
              <span>
                {tx(requiredMaterials.map((m) => `${m.item} ×${m.count}`).join(', '))}
              </span>
            </p>
          )}
          {c.missing_material && !isDone && (
            <p className="mt-1 text-[10px] text-sky-300 flex items-center gap-1">
              <PackageSearch size={10} className="text-yellow-500/70 shrink-0" />
              <span className="truncate">{tx(c.missing_material)}</span>
            </p>
          )}
          {groupSize > 1 && <div className="mt-1"><RollGroupCards members={groupMembers!} compact /></div>}
          {isVisageRoll && groupSize <= 1 && !isDone && <div className="mt-1"><CheckCardLink c={c} compact /></div>}
          <LevelStepper challenge={c} onSetLevel={(l) => onSetLevel(c, l)} busy={levelBusy} compact />
        </div>

      </div>
    );
  }

  // ── Full desktop card ──────────────────────────────────────
  return (
    <div
      data-rarity-theme={isVisage ? visageTargetRarity(c) : undefined}
      className={cn(
        'mho-panel relative isolate overflow-hidden p-4 space-y-3',
        isVisage && 'challenges-theme mho-card-rarity',
        isDone ? 'opacity-70' : 'mho-panel-interactive',
      )}
    >
      {/* Card header */}
      <div className="flex items-start gap-3">
        {/* Piece image */}
        <div className="shrink-0 flex items-center justify-center">
          {isVisage ? visageArt(c, 'h-16 w-16') : pieceImg ? (
            <img src={pieceImg} alt={tx(slotLabel)} className="h-16 w-16 object-contain"
              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }} />
          ) : (
            <Shield size={32} className="text-sky-600" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {/* Buttons sit top-right; the title and description wrap around them and use the full width below */}
          <div className="flow-root">
            <div className="float-right mb-1 ml-2 flex items-center gap-1.5">
              <a
                href={detailUrl}
              onClick={(e) => openDetailsHere(e, c, onOpenDetails)}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-700/60 bg-sky-900/40 px-2 py-0.5 text-[10px] font-bold text-sky-300 hover:bg-sky-800 hover:text-white hover:border-sky-500 transition-colors"
                title={tx('View details in guide')}
              >
                <span>{tx('Details')}</span>
                <ExternalLink size={10} />
              </a>
              <span className={cn('rounded px-2 py-0.5 text-[10px] font-bold border', style.badge)}>
                {tx(label)}
              </span>
              {projectMenu}
              <button
                type="button"
                onClick={() => onDelete(c.id)}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-sky-600 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                title={tx('Remove this challenge (the item stays in your account)')}
              >
                <Trash2 size={12} />
              </button>
            </div>
            <h3
              className="font-display text-sm font-bold leading-snug text-white break-words"
              title={tx(getChallengeDisplayName(c, weaponsMap))}
            >
              {tx(getChallengeDisplayName(c, weaponsMap))}
            </h3>

            {copyNote && <CopyChip note={copyNote} className="mt-1" />}
            <p className="text-xs text-sky-400 mt-0.5">
              {tx(slotLabel)}
              {isMonster ? (
                !isDone ? (
                  <span className="text-sky-500">
                    {' · '}{tx('Goal:')}{' '}{tx(c.notes || tx('Field Research'))}
                  </span>
                ) : null
              ) : isVisageRoll ? (
                <span className="text-sky-500">
                  {' · '}{!isDone ? tx('Roll {rollTarget}', { rollTarget }) : tx('Rolled {value}', { value: describeRollEffects(c.roll_effects) })}
                </span>
              ) : isVisage ? (
                !isDone ? (
                  <span className="text-sky-500">
                    {' · '}{tx('Search for')}{' '}{c.current_rarity === 0 ? 'Fine' : c.current_rarity === 1 ? tx('Rare') : c.current_rarity === 2 ? tx('Epic') : tx('Superior')}{' '}{tx('card')}
                  </span>
                ) : null
              ) : isAdventurer ? (
                !isDone ? (
                  <span className="text-sky-500">
                    {c.current_rarity === 0
                      ? tx(' · Recruit in Aesoland')
                      : tx(' · Raise insight to {value}', { value: adventurerInsightLabel(c.current_rarity + 1) })}
                  </span>
                ) : null
              ) : isMeal ? (
                !isDone ? (
                  <span className="text-sky-500">{' '}{tx('· Unlock the recipe')}</span>
                ) : null
              ) : isBuddy ? (
                !isDone ? (
                  <span className="text-sky-500">{' '}{tx('· Recruit Companion')}</span>
                ) : null
              ) : challengeMonsterName && !isDone ? (
                <span className="text-sky-500">
                  {' · '}{tx('Hunt')}{' '}{tx(challengeMonsterName)} {monsterRanks.length > 0 ? tx('at Rank {value}', { value: monsterRanks.join(', ') }) : ''}
                </span>
              ) : challengeMonsterName ? (
                <span className="text-sky-500"> · {tx(challengeMonsterName)}</span>
              ) : null}
            </p>

          </div>

          {groupSize > 1 && <div className="mt-2"><RollGroupCards members={groupMembers!} /></div>}
          {isVisageRoll && groupSize <= 1 && !isDone && <div className="mt-2"><CheckCardLink c={c} /></div>}

          {/* Level: where it is now, step up, or go back */}
          <div className="mt-3">
            <LevelStepper challenge={c} onSetLevel={(l) => onSetLevel(c, l)} busy={levelBusy} />
          </div>
        </div>
      </div>

      {/* Parts for the next step, grouped by the monster that drops them */}
      {!isDone && requiredMaterials.length > 0 && (
        <div className="pt-2 border-t border-sky-800/60 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
              <Package size={12} className="text-yellow-400 shrink-0" />
              {(c.current_rarity ?? 0) === 0 ? tx('Parts to craft') : tx('Parts for R{value}', { value: (c.current_rarity || 0) + 1 })}
            </span>
            {nextStepLevel ? (
              <span className="rounded bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 text-[9px] font-bold text-sky-300" title={tx('Hunter level this step needs')}>
                {tx('Needs Lv')}{' '}{nextStepLevel}
              </span>
            ) : monsterRanks.length > 0 && (
              <span className="rounded bg-yellow-500/15 border border-yellow-500/30 px-1.5 py-0.2 text-[9px] font-bold text-yellow-300">
                {tx('Rank')}{' '}{tx(monsterRanks.join(', '))}{' '}{tx('Monster')}
              </span>
            )}
          </div>
          {partsByMonster.length > 0 ? (
            <div className="space-y-1.5">
              {partsByMonster.map((g) => {
                const general = g.monsterId === '__general__';
                return (
                  <div key={g.monsterId} className={cn('rounded-lg border px-2 py-1.5', general ? 'border-sky-800/60 bg-sky-950/30' : 'border-yellow-500/25 bg-yellow-500/5')}>
                    <div className="flex items-center gap-1.5">
                      {g.icon && !general && <img src={g.icon} alt="" className="h-5 w-5 shrink-0 object-contain" loading="lazy" />}
                      <span className={cn('text-[11px] font-bold', general ? 'text-sky-300' : 'text-yellow-200')}>
                        {general ? tx('Other materials') : tx(g.monsterName)}
                      </span>
                      {!general && (
                        <span className="ml-auto flex flex-wrap justify-end gap-1">
                          {g.tiers.map((tier) => {
                            const lvl = huntAt(g.monsterId, tier);
                            return (
                              <span
                                key={tier}
                                className="rounded bg-black/40 px-1.5 py-0.5 text-[9px] font-bold text-yellow-300"
                                title={lvl ? `Tier ${tier} parts: hunt at ★${lvl.hunt_difficulty}${lvl.monster_level ? `, monster level ${lvl.monster_level}` : ''}${lvl.suggested_hunt_power ? `, ~${lvl.suggested_hunt_power.toLocaleString('en-GB')} hunt power` : ''}` : tx('Tier {tier} parts', { tier })}
                              >
                                {lvl ? `★${lvl.hunt_difficulty}${lvl.monster_level ? ` · Lv ${lvl.monster_level}` : ''}` : tx('Rank {tier}', { tier })}
                              </span>
                            );
                          })}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {g.materials.map((m) => (
                        <span
                          key={m.item}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium border',
                            general ? 'bg-sky-900/40 text-sky-300 border-sky-700/50' : 'bg-yellow-500/10 text-yellow-100 border-yellow-500/25',
                          )}
                        >
                          <span>{general || !m.item.toLowerCase().startsWith(g.monsterName.toLowerCase()) ? tx(m.item) : tx(m.item.slice(g.monsterName.length).trim())}</span>
                          <span className={cn('text-[10px] font-bold', general ? 'text-sky-400' : 'text-yellow-400')}>×{m.count}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {requiredMaterials.map((m, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium border bg-sky-900/40 text-sky-300 border-sky-700/50">
                  <span>{tx(m.item)}</span>
                  <span className="text-[10px] text-sky-400">×{m.count}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Missing Materials Section */}
      {!isDone && (
        <div className="pt-2 border-t border-sky-800/60">
          {isEditingMaterial ? (
            <div className="space-y-2 bg-sky-900/60 p-2.5 rounded-xl border border-sky-700">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-sky-400">{tx('Missing Material')}</label>
                <input
                  type="text"
                  placeholder={tx('e.g. Anjanath Fang')}
                  value={editMaterial}
                  onChange={(e) => setEditMaterial(e.target.value)}
                  className="w-full bg-sky-950 border border-sky-700 rounded-lg px-2.5 py-1.5 text-xs text-sky-200 placeholder:text-sky-600 focus:outline-none focus:border-yellow-500/50"
                  autoFocus
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-sky-400">{tx('Activity (Optional)')}</label>
                <input
                  type="text"
                  placeholder={tx('e.g. Break head')}
                  value={editActivity}
                  onChange={(e) => setEditActivity(e.target.value)}
                  className="w-full bg-sky-950 border border-sky-700 rounded-lg px-2.5 py-1.5 text-xs text-sky-200 placeholder:text-sky-600 focus:outline-none focus:border-yellow-500/50"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditingMaterial(false)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-sky-400 hover:bg-sky-800 transition-colors"
                >
                  <X size={12} />{' '}{tx('Cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleSaveMaterial}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30 border border-yellow-500/30 transition-colors"
                >
                  <Save size={12} />{' '}{tx('Save')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                {c.missing_material ? (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-bold text-sky-200 flex items-center gap-1.5">
                      <PackageSearch size={12} className="text-yellow-500/70" />
                      {tx(c.missing_material)}
                    </span>
                    {c.missing_material_activity && (
                      <span className="text-[10px] text-sky-500 pl-4.5 truncate">
                        {tx(c.missing_material_activity)}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-[11px] text-sky-500 flex items-center gap-1.5">
                    <PackageSearch size={12} className="opacity-40" />
                    {tx('No missing materials noted')}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditMaterial(c.missing_material ?? '');
                  setEditActivity(c.missing_material_activity ?? '');
                  setIsEditingMaterial(true);
                }}
                className="shrink-0 p-1.5 rounded-lg text-sky-500 hover:text-yellow-300 hover:bg-yellow-500/10 transition-colors"
                title={tx('Edit missing materials')}
              >
                <Edit2 size={12} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Completion date */}
      {c.completed_at && (
        <p className="text-[10px] text-sky-600 flex items-center gap-1">
          <Clock size={10} />
          {tx('Completed')}{' '}{tx(new Date(c.completed_at).toLocaleDateString())}
        </p>
      )}

      <PanelBackground src={backgroundImage} grey={!isCollected} />
      {isBuddy && <ArtBackdrop src={c.piece_image} active={isCollected} />}
      {showsSketch && <MonsterSketchBackground src={sketchImage} />}
    </div>
  );
}

// ── Hunting Targets Panel ─────────────────────────────────────

interface HuntingTargetsPanelProps {
  monsterGroups: Map<string, { monsterName: string; setIcon: string | null; challenges: HunterChallenge[] }>;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  /** Monster ID → sketch, drawn behind visage rows. */
  sketches?: Map<string, string>;
  weaponsMap?: Map<string, DBWeapon>;
  armourUpgradesMap?: Map<string, Map<number, GearMaterialRequirement[]>>;
  weaponUpgradesMap?: Map<string, Map<number, GearMaterialRequirement[]>>;
  /** Show the icon grid on wide screens too (narrow screens always use it) */
  iconsOnWide?: boolean;
  /** Only the planned activities / missing materials lists (the monsters are in Monsters to Hunt) */
  notesOnly?: boolean;
}

function HuntingTargetsPanel({ monsterGroups, selection, onSelect, sketches, weaponsMap, armourUpgradesMap, weaponUpgradesMap, iconsOnWide = false, notesOnly = false }: HuntingTargetsPanelProps) {
  const tx = useT();
  const [expandedMonster, setExpandedMonster] = useState<string | null>(null);
  const selectedMonster = selection?.kind === 'monster' ? selection.value : null;
  const selectedActivity = selection?.kind === 'activity' ? selection.value : null;
  const selectedMaterial = selection?.kind === 'material' ? selection.value : null;

  // Sort monster groups: monster with most items needed to hunt at the top, general at the bottom
  const sortedMonsters = useMemo(() => {
    return Array.from(monsterGroups.entries()).sort((a, b) => {
      // General / Material always at the bottom
      const isGeneralA = a[0] === '__general__' || a[1].monsterName === 'General / Material';
      const isGeneralB = b[0] === '__general__' || b[1].monsterName === 'General / Material';
      if (isGeneralA && !isGeneralB) return 1;
      if (!isGeneralA && isGeneralB) return -1;

      // Primary: most challenges (items to hunt) desc
      const countDiff = b[1].challenges.length - a[1].challenges.length;
      if (countDiff !== 0) return countDiff;

      // Secondary: total materials count needed desc
      const matsA = a[1].challenges.flatMap(c => getChallengeRequiredMaterials(c, armourUpgradesMap, weaponUpgradesMap))
        .reduce((sum, m) => sum + (m.count || 0), 0);
      const matsB = b[1].challenges.flatMap(c => getChallengeRequiredMaterials(c, armourUpgradesMap, weaponUpgradesMap))
        .reduce((sum, m) => sum + (m.count || 0), 0);
      const matsDiff = matsB - matsA;
      if (matsDiff !== 0) return matsDiff;

      // Tertiary: alphabetical by monster name
      return a[1].monsterName.localeCompare(b[1].monsterName);
    });
  }, [monsterGroups, armourUpgradesMap, weaponUpgradesMap]);

  // Gather and sort activities
  const sortedActivities = useMemo(() => {
    const activityCounts = new Map<string, number>();
    for (const group of monsterGroups.values()) {
      for (const c of group.challenges) {
        const act = c.missing_material_activity?.trim();
        if (act) {
          activityCounts.set(act, (activityCounts.get(act) || 0) + 1);
        }
      }
    }
    return Array.from(activityCounts.entries()).sort((a, b) => b[1] - a[1]);
  }, [monsterGroups]);

  // Gather and sort missing materials
  const sortedMaterials = useMemo(() => {
    const materialCounts = new Map<string, number>();
    for (const group of monsterGroups.values()) {
      for (const c of group.challenges) {
        const mat = c.missing_material?.trim();
        if (mat) {
          materialCounts.set(mat, (materialCounts.get(mat) || 0) + 1);
        }
      }
    }
    return Array.from(materialCounts.entries()).sort((a, b) => b[1] - a[1]);
  }, [monsterGroups]);

  // Notes only: the planned activities / missing materials you wrote down, in their own small panel
  if (notesOnly && sortedActivities.length === 0 && sortedMaterials.length === 0) return null;
  if (!notesOnly && monsterGroups.size === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white/5 p-8 text-center">
        <Crosshair size={32} className="text-sky-700 mx-auto mb-3" />
        <p className="text-sm font-semibold text-sky-400">{tx('No monsters to hunt')}</p>
        <p className="text-xs text-sky-600 mt-1">{tx('Add weapons, armour or visage cards you want to collect and the monsters to hunt will show up here.')}</p>
      </div>
    );
  }

  const pickMonster = (monsterId: string | null) => {
    const group = monsterId ? monsterGroups.get(monsterId) : null;
    setExpandedMonster(monsterId);
    onSelect(group ? { kind: 'monster', value: group.monsterName } : null);
  };

  const renderMonster = ([monsterId, group]: [string, { monsterName: string; setIcon: string | null; challenges: HunterChallenge[] }]) => {
          const isExpanded = expandedMonster === monsterId;
          const challengeCount = group.challenges.length;

          // Ranks derived from actual required monster materials
          const allGroupMaterials = group.challenges.flatMap((c) =>
            getChallengeRequiredMaterials(c, armourUpgradesMap, weaponUpgradesMap),
          );
          const ranksNeeded = getMonsterRanksFromMaterials(allGroupMaterials).join(', ');

          // The monster's sketch is shown on its row when it has a visage or monster challenge
          const sketchTarget = group.challenges.find((c) => getCategory(c) === 'visage' || getCategory(c) === 'monster');
          const sketchVisage = group.challenges.find((c) => getCategory(c) === 'visage');
          const sketch = sketchTarget?.monster_id
            ? sketches?.get(sketchTarget.monster_id)
            : (monsterId && monsterId !== '__general__' ? sketches?.get(monsterId) : null);

          const breakdown = HUNT_CATEGORIES
            .map(cat => {
              const n = group.challenges.filter(c => getCategory(c) === cat).length;
              return { cat, n };
            })
            .filter(x => x.n > 0)
            .map(x => {
              const label = x.cat === 'armour'
                ? (x.n === 1 ? 'piece' : 'pieces')
                : x.cat === 'monster'
                ? (x.n === 1 ? 'study task' : 'study tasks')
                : (x.n === 1 ? CATEGORY_SINGULAR[x.cat].toLowerCase() : `${CATEGORY_SINGULAR[x.cat].toLowerCase()}s`);
              return `${x.n} ${label}`;
            })
            .join(' · ');

          return (
            <div
              key={monsterId}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white/5 overflow-hidden"
            >
              {/* Monster row */}
              <button
                type="button"
                onClick={() => {
                  setExpandedMonster(isExpanded ? null : monsterId);
                  onSelect(selectedMonster === group.monsterName ? null : { kind: 'monster', value: group.monsterName });
                }}
                data-rarity-theme={sketch && sketchVisage ? visageTargetRarity(sketchVisage) : undefined}
                className={cn(
                  "relative isolate overflow-hidden w-full flex items-center gap-3 p-3 text-left transition-colors",
                  sketch && "challenges-theme",
                  selectedMonster === group.monsterName ? "bg-sky-800" : "hover:bg-sky-800/60"
                )}
              >
                {sketch && <MonsterSketchBackground src={sketch} fill />}
                {/* Monster icon */}
                <div className="shrink-0 flex items-center justify-center">
                  {group.setIcon ? (
                    <img
                      src={group.setIcon}
                      alt={tx(group.monsterName)}
                      className="h-12 w-12 object-contain"
                      onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                    />
                  ) : (
                    <Shield size={24} className="text-sky-600" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-display text-sm font-bold text-white truncate">
                    {tx(group.monsterName)}
                  </p>
                  <p className="text-[10px] text-sky-500">
                    {tx(breakdown || tx('{challengeCount} item{value}', { challengeCount, value: challengeCount !== 1 ? 's' : '' }))}
                    {ranksNeeded && <span className="ml-1.5 text-yellow-500/80">{tx('· Needs Rank')}{' '}{tx(ranksNeeded)}</span>}
                  </p>
                </div>

                {isExpanded
                  ? <ChevronDown size={15} className="text-sky-500 shrink-0" />
                  : <ChevronRight size={15} className="text-sky-500 shrink-0" />}
              </button>

              {/* Expanded: list of linked piece challenges */}
              {isExpanded && (
                <div className="border-t border-sky-800 divide-y divide-sky-800/60">
                  {group.challenges.map((c) => {
                    const style = statusStyle(c.status);
                    const slotLabel = getSlotLabel(c);
                    const slotIcon = SLOT_ICONS[c.armour_slot ?? ''] ?? null;
                    const isVisageItem = getCategory(c) === 'visage';
                    const requiredMats = getChallengeRequiredMaterials(c, armourUpgradesMap, weaponUpgradesMap);
                    const itemRanks = getMonsterRanksFromMaterials(requiredMats);

                    return (
                      <div key={c.id} className="flex flex-col gap-1.5 px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          {/* Slot icon */}
                          <div className="shrink-0 flex items-center justify-center">
                            {isVisageItem ? visageArt(c, 'h-7 w-7') : (c.piece_image ?? slotIcon) && (
                              <img
                                src={c.piece_image ?? slotIcon!}
                                alt={tx(slotLabel)}
                                className="h-7 w-7 object-contain"
                                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                              />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-sky-200 truncate">
                              {c.challenge_type === 'monster' ? (tx(c.notes || tx('Study Task'))) : tx(slotLabel)}
                            </p>
                            <p className="text-[10px] text-sky-500 truncate">
                              {c.challenge_type === 'monster' ? (tx(c.monster_name || tx('Monster Study'))) : tx(getChallengeDisplayName(c, weaponsMap))}
                            </p>
                          </div>

                          <span className={cn('rounded px-1.5 py-0.5 text-[9px] font-bold border shrink-0', style.badge)}>
                            {isVisageItem ? (isVisageRollChallenge(c) ? 'Roll' : 'Find') : c.challenge_type === 'monster' ? 'Study' : c.status === 'crafting' ? 'Craft' : c.status === 'upgrading' ? `→R${c.max_rarity}` : 'Done'}
                          </span>
                        </div>

                        {/* Monster Pieces / Materials Needed */}
                        {requiredMats.length > 0 && (
                          <div className="pl-9 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1">
                                <Package size={10} className="text-yellow-400 shrink-0" />
                                {itemRanks.length > 0 ? tx('Rank {value}:', { value: itemRanks.join(', ') }) : tx('Needs:')}
                              </span>
                              {requiredMats.map((m, idx) => {
                                const isMonsterPiece = getMonsterRanksFromMaterials([m]).length > 0;
                                return (
                                  <span
                                    key={idx}
                                    className={cn(
                                      'inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 text-[10px]',
                                      isMonsterPiece
                                        ? 'bg-yellow-500/15 text-yellow-200 border border-yellow-500/30 font-semibold'
                                        : 'bg-sky-900/50 text-sky-300 border border-sky-700/50',
                                    )}
                                  >
                                    <span>{tx(m.item)}</span>
                                    <span className={cn('text-[9px]', isMonsterPiece ? 'text-yellow-400 font-bold' : 'text-sky-400')}>
                                      ×{m.count}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {c.missing_material && (
                          <div className="pl-9 flex items-center gap-1.5 text-[10px] text-sky-400">
                            <PackageSearch size={10} className="text-yellow-500/70 shrink-0" />
                            <span className="truncate">{tx(c.missing_material)}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
  };

  const expandedEntry = sortedMonsters.find(([id]) => id === expandedMonster);

  return (
    <div className={cn('space-y-4', notesOnly && 'mho-panel-deep p-3 [&>div:first-of-type]:pt-0')}>
      {!notesOnly && (<>
      {/* Narrow layout (panel above the list): monster icons with task counts; tap one for its details */}
      <div className={cn('space-y-2', !iconsOnWide && 'lg:hidden')}>
        <MonsterIconStrip
          items={sortedMonsters.map(([id, g]) => ({
            key: id,
            name: g.monsterName,
            icon: g.setIcon,
            count: g.challenges.length,
            general: id === '__general__' || g.monsterName === 'General / Material',
          }))}
          activeKey={expandedMonster}
          onPick={pickMonster}
        />
        {expandedEntry && renderMonster(expandedEntry)}
      </div>

      {/* Wide layout (panel beside the list): the full monster list */}
      <div className={cn('hidden space-y-2', !iconsOnWide && 'lg:block')}>
        {sortedMonsters.map(renderMonster)}
      </div>
      </>)}

      {/* Activities list */}
      {sortedActivities.length > 0 && (
        <div className="pt-3">
          <h3 className="text-[10px] font-bold text-sky-400 mb-2 px-1 uppercase tracking-wider flex items-center gap-1.5">
            <Target size={12} className="text-sky-500" />
            {tx('Planned Activities')}
          </h3>
          <div className="space-y-1.5">
            {sortedActivities.map(([activity, count]) => (
              <button
                key={activity}
                onClick={() => onSelect(selectedActivity === activity ? null : { kind: 'activity', value: activity })}
                className={cn(
                  "w-full flex items-center justify-between border rounded-xl px-3 py-2 text-left transition-colors",
                  selectedActivity === activity 
                    ? "bg-sky-800 border-sky-600 shadow-md"
                    : "bg-sky-800/40 border-sky-700/50 hover:bg-sky-800/70"
                )}
              >
                <span className="text-xs font-semibold text-sky-200 truncate pr-2">{tx(activity)}</span>
                <span className="text-[10px] font-bold text-sky-500 bg-sky-800 px-2 py-0.5 rounded-full shrink-0">
                  x{count}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Materials list */}
      {sortedMaterials.length > 0 && (
        <div className="pt-3">
          <h3 className="text-[10px] font-bold text-sky-400 mb-2 px-1 uppercase tracking-wider flex items-center gap-1.5">
            <Package size={12} className="text-sky-500" />
            {tx('Missing Material')}
          </h3>
          <div className="space-y-1.5">
            {sortedMaterials.map(([material, count]) => (
              <button
                key={material}
                onClick={() => onSelect(selectedMaterial === material ? null : { kind: 'material', value: material })}
                className={cn(
                  "w-full flex items-center justify-between border rounded-xl px-3 py-2 text-left transition-colors",
                  selectedMaterial === material 
                    ? "bg-[var(--bg-superior)] border-[var(--border-active)] shadow-md"
                    : "bg-white/5 border-[var(--border-subtle)] hover:bg-white/10"
                )}
              >
                <span className="text-xs font-semibold text-[var(--theme-accent)] truncate pr-2">{tx(material)}</span>
                <span className="text-[10px] font-bold text-[var(--theme-accent)] bg-black/30 px-2 py-0.5 rounded-full shrink-0">
                  x{count}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Recruitment Panel ─────────────────────────────────────────
// Adventurers and buddies are not hunted — this is just a "shopping list" for recruitment.

interface RecruitmentPanelProps {
  recruits: HunterChallenge[];
  selection: Selection;
  onSelect: (selection: Selection) => void;
  /** Adventurer ID → panel background image. */
  backgrounds?: Map<string, string>;
}

function RecruitmentPanel({ recruits, selection, onSelect, backgrounds }: RecruitmentPanelProps) {
  const tx = useT();
  if (recruits.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white/5 p-6 text-center">
        <p className="text-sm font-semibold text-sky-400">{tx('Nothing to recruit or unlock')}</p>
        <p className="text-xs text-sky-600 mt-1">{tx('Add adventurers, buddies or meals you want and they\'ll be listed here.')}</p>
      </div>
    );
  }

  const sections: { cat: ItemCategory; title: string }[] = [
    { cat: 'adventurer', title: 'Adventurers' },
    { cat: 'buddy',      title: 'Buddies' },
    { cat: 'meal',       title: 'Meals' },
  ];

  return (
    <div className="space-y-3">
      {sections.map(({ cat, title }) => {
        const items = recruits.filter((c) => getCategory(c) === cat);
        if (items.length === 0) return null;
        return (
          <div key={cat} className="space-y-1.5">
            <h3 className="text-[10px] font-bold text-sky-400 px-1 uppercase tracking-wider">
              {tx(title)} <span className="text-sky-600">· {items.length}</span>
            </h3>
            {items.map((c) => {
              const isSelected = selection?.kind === 'recruit' && selection.value === c.id;
              const img = c.piece_image ?? c.set_icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelect(isSelected ? null : { kind: 'recruit', value: c.id })}
                  className={cn(
                    'relative isolate overflow-hidden w-full flex items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors',
                    isSelected
                      ? 'bg-sky-800 border-sky-600 shadow-md'
                      : 'bg-sky-800/40 border-sky-700/50 hover:bg-sky-800/70',
                  )}
                >
                  <PanelBackground src={c.adventurer_id ? backgrounds?.get(c.adventurer_id) : null} fade grey />
                  {c.buddy_id && <ArtBackdrop src={c.piece_image} active={false} />}
                  <div className="shrink-0 flex h-9 w-9 items-center justify-center">
                    {img ? (
                      <img
                        src={img}
                        alt={tx(c.set_name ?? '')}
                        className="h-9 w-9 object-contain"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                    ) : (
                      <Shield size={20} className="text-sky-600" />
                    )}
                  </div>
                  <span className="flex-1 min-w-0 text-xs font-semibold text-sky-200 truncate">
                    {tx(c.set_name ?? 'Unknown')}
                  </span>
                  <div className="shrink-0 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <span className="text-[10px] font-bold text-sky-400">
                      {tx(challengeStatusLabel(c))}
                    </span>
                    <a
                      href={getChallengeDetailUrl(c)}
                      className="p-1 rounded text-sky-400 hover:text-sky-200 hover:bg-sky-700/50 transition-colors"
                      title={tx('View details in guide')}
                    >
                      <ExternalLink size={11} />
                    </a>
                  </div>
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────

export default function HunterChallenges() {
  const tx = useT();
  const navigate = useNavigate();
  const { user, profile, updateProfile } = useAuthStore();
  const { data: allChallenges = [], isLoading } = useHunterChallenges(user?.id);
  const armourPieceIds = useMemo(
    () => Array.from(new Set(allChallenges.map((c) => c.armour_piece_id).filter(Boolean) as string[])),
    [allChallenges],
  );
  const { data: armourUpgrades = [] } = useArmourSetUpgrades(armourPieceIds);
  const armourUpgradesMap = useMemo(() => {
    const map = new Map<string, Map<number, GearMaterialRequirement[]>>();
    for (const u of armourUpgrades) {
      if (!map.has(u.armour_piece_id)) {
        map.set(u.armour_piece_id, new Map());
      }
      map.get(u.armour_piece_id)!.set(u.rarity, u.materials || []);
    }
    return map;
  }, [armourUpgrades]);

  const { data: adventurers = [] } = usePublicAdventurers();
  const adventurerBackgrounds = useMemo(
    () => new Map(adventurers.filter((a) => a.bond_image || a.background_image).map((a) => [a.id, (a.bond_image || a.background_image) as string])),
    [adventurers],
  );
  const { data: monsters = [] } = usePublicMonsters();
  const monstersMap = useMemo(
    () => new Map(monsters.map((m) => [m.id, m])),
    [monsters],
  );
  const monsterSketches = useMemo(
    () => new Map(monsters.filter((m) => m.sketch).map((m) => [m.id, m.sketch as string])),
    [monsters],
  );
  const { data: weapons = [] } = useAdminWeapons({ isActive: true });
  const weaponsMap = useMemo(
    () => new Map(weapons.map((w) => [w.id, w])),
    [weapons],
  );
  const deleteChallenge = useDeleteChallenge();
  const updateMaterial = useUpdateChallengeMaterial();

  // ── Projects ────────────────────────────────────────────────
  // ?project=<id> shows only that project's items, judged against the project's targets
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: projects = [], isSuccess: projectsLoaded } = useChallengeProjects(user?.id);
  const challengesById = useMemo(() => new Map(allChallenges.map((c) => [c.id, c])), [allChallenges]);
  // Set roll groups: group id → every card in it
  const rollGroups = useMemo(() => {
    const map = new Map<string, HunterChallenge[]>();
    for (const c of allChallenges) {
      if (c.roll_group_id && c.status !== 'abandoned') map.set(c.roll_group_id, [...(map.get(c.roll_group_id) ?? []), c]);
    }
    return map;
  }, [allChallenges]);
  const activeProjectId = searchParams.get('project');
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  const projectProgressById = useMemo(
    () => new Map(projects.map((p) => [p.id, projectProgress(p, challengesById)])),
    [projects, challengesById],
  );
  const challenges = useMemo(
    () => (activeProject ? projectChallenges(activeProject, challengesById) : allChallenges),
    [activeProject, challengesById, allChallenges],
  );
  const setProjectTarget = useSetProjectItemTarget();
  const renameProject = useRenameProject();
  const closeProject = useCloseProject();
  const [closingProject, setClosingProject] = useState(false);

  // Upgrade steps (materials + hunter level) of every tracked weapon
  const weaponIds = useMemo(
    () => Array.from(new Set(allChallenges.map((c) => c.weapon_id).filter(Boolean) as string[])),
    [allChallenges],
  );
  const { data: weaponSteps } = useWeaponUpgradeSteps(weaponIds);
  const weaponUpgradesMap = useMemo(() => {
    const map = new Map<string, Map<number, GearMaterialRequirement[]>>();
    for (const [id, steps] of weaponSteps ?? []) {
      map.set(id, new Map([...steps].map(([r, st]) => [r, st.materials])));
    }
    return map;
  }, [weaponSteps]);
  const armourSteps = useMemo(() => {
    const map = new Map<string, Map<number, UpgradeStep>>();
    for (const u of armourUpgrades) {
      if (!map.has(u.armour_piece_id)) map.set(u.armour_piece_id, new Map());
      map.get(u.armour_piece_id)!.set(u.rarity, { rarity: u.rarity, materials: u.materials || [], required_level: u.required_level });
    }
    return map;
  }, [armourUpgrades]);
  // Category tab (All / Weapons / Armour / …); the hunt list below follows it
  const [category, setCategory]       = useState<CategoryFilter>('all');
  // Visage Cards tab: the usual cards view, or the hunt priority list (monsters in the hunter's own order)
  const [visageView, setVisageView] = usePersistedState<'cards' | 'priority'>('challenges-visage-view', 'cards');
  const showHuntPriority = category === 'visage' && visageView === 'priority';
  const adventurersById = useMemo(
    () => new Map(adventurers.map((a) => [a.id, { name: a.name, image: a.image ?? null }])),
    [adventurers],
  );

  // Parts each weapon / armour challenge still needs to reach its goal (the project's target in a project)
  const projectPlans = useMemo(() => {
    const plans = new Map<string, HuntItemPlan>();
    for (const c of challenges) {
      const steps = c.weapon_id ? weaponSteps?.get(c.weapon_id) : c.armour_piece_id ? armourSteps.get(c.armour_piece_id) : undefined;
      const plan = materialsToTarget(c, c.max_rarity, steps);
      if (plan) plans.set(c.id, plan);
    }
    return plans;
  }, [challenges, weaponSteps, armourSteps]);
  // Monsters to hunt for what's still open in the current view and category tab:
  // weapon / armour parts, visage cards (with their ink) and study tasks; no small monsters
  const huntMonsters = useMemo(() => {
    const open = challenges.filter((c) => isOpen(c) && isHuntItem(c) && matchesCategory(c, category));
    const plans = open.map((c) => projectPlans.get(c.id)).filter((x): x is HuntItemPlan => Boolean(x));
    return huntTargets(open, plans, monsters);
  }, [challenges, category, projectPlans, monsters]);
  // Monsters that drop the parts each card's next step needs (so cards can show where to hunt)
  const nextStepMonsterIds = useMemo(() => {
    const ids = new Set<string>();
    const plans = challenges
      .filter((c) => c.weapon_id || c.armour_piece_id)
      .map((c) => ({ challengeId: c.id, from: 0, to: 0, requiredLevel: null, materials: getChallengeRequiredMaterials(c, armourUpgradesMap, weaponUpgradesMap) }));
    for (const g of groupMaterialsByMonster(plans, monsters)) if (g.monsterId !== '__general__') ids.add(g.monsterId);
    for (const m of huntMonsters) if (m.monsterId !== '__general__') ids.add(m.monsterId);
    return [...ids];
  }, [challenges, armourUpgradesMap, weaponUpgradesMap, monsters, huntMonsters]);
  const { data: huntLevels } = useMonsterHuntLevels(nextStepMonsterIds);

  /** Hunter level the challenge's next upgrade asks for. */
  const nextStepLevelFor = (c: HunterChallenge): number | null => {
    const next = (c.current_rarity ?? 0) === 0 ? Math.max(1, c.craft_rarity || 1) : (c.current_rarity ?? 0) + 1;
    const steps = c.weapon_id ? weaponSteps?.get(c.weapon_id) : c.armour_piece_id ? armourSteps.get(c.armour_piece_id) : undefined;
    return steps?.get(next)?.required_level ?? null;
  };

  const targetOptionsFor = (c: HunterChallenge): TargetOption[] => {
    const craft = Math.max(1, c.craft_rarity || 1);
    switch (getCategory(c)) {
      case 'weapon': {
        const max = (c.weapon_id && weaponsMap.get(c.weapon_id)?.max_rarity) || 16;
        return Array.from({ length: Math.max(1, max - craft + 1) }, (_, i) => ({ value: craft + i, label: `R${craft + i}` }));
      }
      case 'armour': {
        const steps = c.armour_piece_id ? armourSteps.get(c.armour_piece_id) : undefined;
        const max = steps?.size ? Math.max(...steps.keys()) : 16;
        return Array.from({ length: Math.max(1, max - craft + 1) }, (_, i) => ({ value: craft + i, label: `R${craft + i}` }));
      }
      case 'visage':
        return VISAGE_TARGET_LABELS.map((label, i) => ({ value: i + 1, label }));
      case 'adventurer':
        return Array.from({ length: 7 }, (_, i) => ({ value: i + 1, label: i === 0 ? 'Recruit' : `Insight ${adventurerInsightLabel(i + 1)}` }));
      case 'buddy':
        return BUDDY_TARGET_LABELS.map((label, i) => ({ value: i + 1, label }));
      case 'meal':
        return [{ value: 1, label: 'Unlocked' }];
      default:
        return [{ value: 1, label: 'Done' }];
    }
  };

  // ── Copies of the same weapon / armour piece ──
  const switchCopy = useSwitchProjectItemCopy();
  const projectNamesUsing = (challengeId: string) =>
    projects.filter((p) => p.items.some((i) => i.challenge_id === challengeId)).map((p) => p.name);
  /** "2nd copy · for Bow build" when the hunter tracks more than one copy; null otherwise */
  const copyNoteFor = (c: HunterChallenge): string | null => {
    const raw = challengesById.get(c.id) ?? c;
    if (challengeCopies(allChallenges, raw).length < 2) return null;
    const names = projectNamesUsing(raw.id);
    return `${copyOrdinal(raw.copy_number ?? 1)} copy${names.length ? ` · for ${names.join(', ')}` : ' · not in a project'}`;
  };
  /** The copies a project item can switch between (only offered when there's a choice to make) */
  const copyOptionsFor = (c: HunterChallenge): { value: string; label: string }[] | undefined => {
    const raw = challengesById.get(c.id) ?? c;
    if (!canHaveCopies(raw)) return undefined;
    const copies = challengeCopies(allChallenges, raw);
    const sharedElsewhere = projects.some((p) => p.id !== activeProject?.id && p.items.some((i) => i.challenge_id === raw.id));
    if (copies.length < 2 && !sharedElsewhere) return undefined;
    return [
      ...copies.map((x) => {
        const others = projects.filter((p) => p.id !== activeProject?.id && p.items.some((i) => i.challenge_id === x.id)).map((p) => p.name);
        const lvl = (x.current_rarity ?? 0) > 0 ? `R${x.current_rarity}` : 'not crafted';
        return { value: x.id, label: `${copyOrdinal(x.copy_number ?? 1)} copy (${lvl})${others.length ? ` · shared with ${others.join(', ')}` : ''}` };
      }),
      { value: 'new', label: msg('+ Craft another (new copy)') },
    ];
  };

  const overviewItems: ProjectOverviewItem[] = useMemo(() => {
    if (!activeProject) return [];
    const itemsById = new Map(activeProject.items.map((i) => [i.challenge_id, i]));
    return challenges.flatMap((c) => {
      const item = itemsById.get(c.id);
      if (!item) return [];
      return [{
        item,
        challenge: c,
        name: getChallengeDisplayName(c, weaponsMap)
          + (challengeCopies(allChallenges, challengesById.get(c.id) ?? c).length > 1 ? ` (${copyOrdinal(c.copy_number ?? 1)})` : ''),
        image: c.piece_image ?? c.set_icon ?? null,
        levelLabel: projectLevelLabel(c),
        targetOptions: targetOptionsFor(c),
        plan: projectPlans.get(c.id) ?? null,
        copyOptions: copyOptionsFor(c),
      }];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject, challenges, weaponsMap, armourSteps, projectPlans, allChallenges, projects]);

  const handleSetTarget = (item: ChallengeProjectItem, target: number) => {
    const raw = challengesById.get(item.challenge_id);
    if (!raw) return;
    setProjectTarget.mutate({ item, challenge: raw, target, allProjects: projects });
  };

  const removableOnClose = useMemo(
    () => (activeProject ? challengesRemovedOnClose(activeProject, projects, challengesById) : []),
    [activeProject, projects, challengesById],
  );

  const [showCollected, setShowCollected] = useState(false);
  const theme = useUIStore((s) => s.sectionThemes['/challenges'] ?? DEFAULT_SECTION_THEMES['/challenges']);
  const [introHidden, setIntroHidden] = useState(() => localStorage.getItem(INTRO_HIDDEN_KEY) === '1');

  const toggleIntro = () => {
    const next = !introHidden;
    setIntroHidden(next);
    localStorage.setItem(INTRO_HIDDEN_KEY, next ? '1' : '0');
  };
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [selection, setSelection]     = useState<Selection>(null);

  const selectProject = (id: string | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) next.set('project', id);
      else next.delete('project');
      return next;
    });
    setSelection(null);
    setCategory('all');
    // Filtering a project opens the usual cards view
    if (id) setVisageView('cards');
    // A project shows its finished items too, so its progress is visible
    setShowCollected(Boolean(id));
  };

  // Opening /challenges?project=<id> (e.g. from the planner) shows finished items as well
  useEffect(() => {
    if (activeProjectId) setShowCollected(true);
  }, [activeProjectId]);

  // ── Focus project: opened by default ONLY when arriving with no explicit target ──
  // Deep links (?project=, ?challenge=, ?all=1) take precedence over the focus project.
  const setFocusProject = useSetFocusProject();
  const focusProject = projects.find((p) => p.is_focus) ?? null;
  const focusId = searchParams.get('challenge');
  const explicitAll = searchParams.has('all');
  // The hunter can focus the Visage hunt priority list instead of a project (profiles.challenges_focus_view)
  const huntIsFocus = profile?.challenges_focus_view === 'visage_hunt';
  const profileReady = !user || profile !== null;
  const focusAppliedRef = useRef(false);
  useEffect(() => {
    if (focusAppliedRef.current || !projectsLoaded || !profileReady) return;
    focusAppliedRef.current = true; // only on arrival, so "All challenges" stays reachable
    const hasExplicitTarget = Boolean(activeProjectId || focusId || explicitAll);
    if (!hasExplicitTarget && huntIsFocus) {
      setCategory('visage');
      setVisageView('priority');
    } else if (!hasExplicitTarget && focusProject) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('project', focusProject.id);
        return next;
      }, { replace: true });
    } else if (explicitAll) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete('all');
        return next;
      }, { replace: true });
    }
  }, [projectsLoaded, profileReady, huntIsFocus, activeProjectId, focusId, explicitAll, focusProject, setSearchParams, setVisageView]);

  const [huntFocusBusy, setHuntFocusBusy] = useState(false);
  /** Focus (or stop focusing) the Visage hunt priority list; only one focus, so a focus project is cleared */
  const toggleHuntFocus = async () => {
    if (!user) return;
    setHuntFocusBusy(true);
    try {
      const ok = await updateProfile({ challenges_focus_view: huntIsFocus ? null : 'visage_hunt' });
      if (!ok) { window.alert('Could not save your focus.'); return; }
      if (!huntIsFocus && focusProject) {
        setFocusProject.mutate({ userId: user.id, projectId: null, projects });
      }
    } finally {
      setHuntFocusBusy(false);
    }
  };

  const toggleFocus = (projectId: string) => {
    if (!user) return;
    const isFocus = projects.find((p) => p.id === projectId)?.is_focus;
    // Focusing a project replaces a focus on the Visage hunt list
    if (!isFocus && huntIsFocus) void updateProfile({ challenges_focus_view: null });
    setFocusProject.mutate(
      { userId: user.id, projectId: isFocus ? null : projectId, projects },
      { onError: (err) => window.alert(projectErrorMessage(err)) },
    );
  };

  // ── Manual projects: create, add / remove challenges ────────
  const createProject = useCreateProject();
  const addToProject = useAddChallengesToProject();
  const removeFromProject = useRemoveChallengesFromProject();
  const [pickingForProject, setPickingForProject] = useState(false);
  // The challenge whose item pop-up is open over the page ("Details")
  const [detailsFor, setDetailsFor] = useState<HunterChallenge | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);

  const makeProject = async (name: string, withChallenge?: HunterChallenge) => {
    if (!user) throw new Error('Log in to make projects.');
    try {
      const project = await createProject.mutateAsync({ userId: user.id, name, sortOrder: projects.length });
      if (withChallenge) {
        await addToProject.mutateAsync({ project, challenges: [challengesById.get(withChallenge.id) ?? withChallenge] });
      }
      return project;
    } catch (err) {
      throw new Error(projectErrorMessage(err));
    }
  };

  const toggleInProject = async (project: ChallengeProject, c: HunterChallenge, add: boolean) => {
    try {
      if (add) await addToProject.mutateAsync({ project, challenges: [challengesById.get(c.id) ?? c] });
      else await removeFromProject.mutateAsync({ projectId: project.id, challengeIds: [c.id] });
    } catch (err) {
      throw new Error(projectErrorMessage(err));
    }
  };

  const projectMenuFor = (c: HunterChallenge) => (user ? (
    <ProjectMenuButton
      challengeId={c.id}
      projects={projects}
      onToggle={(p, add) => toggleInProject(p, c, add)}
      onCreateWith={(name) => makeProject(name, c)}
    />
  ) : null);

  // Challenges that can still go into the open project, for the picker
  const pickable: PickableChallenge[] = useMemo(() => {
    if (!activeProject) return [];
    const inProject = new Set(activeProject.items.map((i) => i.challenge_id));
    const order: ItemCategory[] = ['weapon', 'armour', 'monster', 'visage', 'adventurer', 'buddy'];
    return collapseRollGroups(allChallenges)
      .filter((c) => !inProject.has(c.id) && c.status !== 'abandoned')
      .map((c) => {
        const cat = order.find((k) => matchesCategory(c, k));
        return {
          challenge: c,
          name: getChallengeDisplayName(c, weaponsMap)
            + (challengeCopies(allChallenges, c).length > 1 ? ` (${copyOrdinal(c.copy_number ?? 1)} copy)` : ''),
          image: c.piece_image ?? c.set_icon ?? null,
          group: cat ? CATEGORY_TABS.find((t) => t.id === cat)?.label ?? CATEGORY_SINGULAR[cat] : 'Other',
          detail: projectLevelLabel(c),
          rank: cat ? order.indexOf(cat) : 99,
        };
      })
      .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
      .map(({ rank: _rank, ...o }) => o);
  }, [activeProject, allChallenges, weaponsMap]);

  // Deep link from the guides: /challenges?challenge=<id> selects that item's monster (or recruit / item)
  useEffect(() => {
    if (!focusId || isLoading) return;
    const target = challenges.find((c) => c.id === focusId);
    if (target) {
      setCategory('all');
      setShowCollected(!isOpen(target));
      const monsterName = getChallengeMonsterName(target, weaponsMap, monstersMap) ?? target.monster_name ?? '';
      setSelection(
        isRecruitItem(target)
          ? { kind: 'recruit', value: target.id }
          : isHuntItem(target) && monsterName
            ? { kind: 'monster', value: monsterName }
            : { kind: 'ids', value: target.id },
      );
    }
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('challenge');
      return next;
    }, { replace: true });
  }, [focusId, isLoading, challenges, setSearchParams, weaponsMap, monstersMap]);

  // ── Derived data ────────────────────────────────────────────

  const filteredChallenges = useMemo(() => {
    let list = challenges.filter((c) => matchesCategory(c, category) && (showCollected || isOpen(c)));

    if (selection) {
      list = list.filter((c) => {
        switch (selection.kind) {
          case 'monster':  return isHuntItem(c) && getChallengeMonsterName(c, weaponsMap, monstersMap) === selection.value;
          case 'activity': return c.missing_material_activity?.trim() === selection.value;
          case 'material': return c.missing_material?.trim() === selection.value;
          case 'recruit':  return c.id === selection.value;
          case 'ids':      return selection.value.split(',').includes(c.id);
        }
      });
    }

    // A set roll shows once, whichever of its cards matched
    const collapsed = collapseRollGroups(list);

    // Still to do first, finished last; within each, the order they were added
    // (to this project when viewing one, otherwise to the challenges)
    const projectOrder = new Map(activeProject?.items.map((i) => [i.challenge_id, i.sort_order]) ?? []);
    const addedAt = (c: HunterChallenge) => Date.parse(c.created_at ?? '') || 0;
    const finished = (c: HunterChallenge) => c.status === 'completed' || c.status === 'abandoned';
    return collapsed
      .map((c, i) => ({ c, i }))
      .sort((a, b) =>
        Number(finished(a.c)) - Number(finished(b.c))
        || (projectOrder.size ? (projectOrder.get(a.c.id) ?? 1e9) - (projectOrder.get(b.c.id) ?? 1e9) : 0)
        || addedAt(a.c) - addedAt(b.c)
        || a.i - b.i)
      .map(({ c }) => c);
  }, [challenges, category, showCollected, selection, weaponsMap, monstersMap, activeProject]);

  const openChallenges = useMemo(() => challenges.filter(isOpen), [challenges]);
  const completedCount = challenges.filter((c) => c.status === 'completed').length;

  // Open items per category, shown as counts on the category tabs
  const openCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = { all: 0, weapon: 0, armour: 0, monster: 0, visage: 0, adventurer: 0, buddy: 0, meal: 0 };
    for (const c of collapseRollGroups(openChallenges)) {
      counts.all += 1;
      counts[getCategory(c)] += 1;
    }
    return counts;
  }, [openChallenges]);

  const huntChallenges = useMemo(
    () => openChallenges.filter((c) => isHuntItem(c) && matchesCategory(c, category)),
    [openChallenges, category],
  );
  const recruitChallenges = useMemo(
    () => openChallenges.filter((c) => isRecruitItem(c) && matchesCategory(c, category)),
    [openChallenges, category],
  );
  const monsterGroups = useMemo(
    () => groupChallengesByMonster(huntChallenges, weaponsMap, monstersMap),
    [huntChallenges, weaponsMap, monstersMap],
  );
  const showHuntSection = category === 'all' || HUNT_CATEGORIES.includes(category as ItemCategory);
  const showRecruitSection = category === 'all' || RECRUIT_CATEGORIES.includes(category as ItemCategory);

  const handleCategoryChange = (next: CategoryFilter) => {
    setCategory(next);
    setSelection(null);
  };

  const setChallengeLevel = useSetChallengeLevel();


  // Removing asks first: it only removes the challenge, never the item from the hunter's account
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const handleDelete = (id: string) => setPendingDeleteId(id);
  const pendingDelete = pendingDeleteId ? challengesById.get(pendingDeleteId) ?? null : null;
  const deleteRollGroup = useDeleteRollGroup();
  const confirmDelete = async (choice: RemoveChoice) => {
    if (!pendingDeleteId) return;
    // A set roll is removed as one, with every card in it
    const groupId = challengesById.get(pendingDeleteId)?.roll_group_id;
    const ids = groupId ? allChallenges.filter((x) => x.roll_group_id === groupId).map((x) => x.id) : [pendingDeleteId];
    try {
      if (choice.kind === 'project') {
        // Only out of that project: the challenge itself stays
        await removeFromProject.mutateAsync({ projectId: choice.projectId, challengeIds: ids });
      } else if (groupId) {
        await deleteRollGroup.mutateAsync(groupId);
      } else {
        await deleteChallenge.mutateAsync(pendingDeleteId);
      }
      setPendingDeleteId(null);
    } catch (err) {
      window.alert(projectErrorMessage(err));
    }
  };
  /** Projects holding the challenge waiting to be removed (any card of a set roll counts) */
  const pendingDeleteProjects = useMemo(() => {
    if (!pendingDelete) return [];
    const ids = new Set(pendingDelete.roll_group_id
      ? allChallenges.filter((x) => x.roll_group_id === pendingDelete.roll_group_id).map((x) => x.id)
      : [pendingDelete.id]);
    return projects.filter((p) => p.items.some((i) => ids.has(i.challenge_id))).map((p) => ({ id: p.id, name: p.name }));
  }, [pendingDelete, allChallenges, projects]);

  // ── Guest wall ──────────────────────────────────────────────

  if (!user) {
    return (
      <>
      <div data-rarity-theme={theme} className="challenges-theme flex flex-col items-center justify-center min-h-[60vh] gap-6 p-8">
        <div className="mho-panel flex flex-col items-center gap-6 px-8 py-10 max-w-lg">
        <img
          src="/img/ui/Challenge%20Icon.png"
          alt=""
          draggable={false}
          className="h-16 w-16 object-contain"
        />
        <div className="text-center max-w-md">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">{tx('Hunter\'s Challenges')}</h2>
          <p className="text-sm text-sky-400 mt-2 leading-relaxed">
            {tx('Track the armour pieces you want to craft and upgrade. Sign in to save your personal challenges and see which monsters to hunt.')}
          </p>
        </div>
        <div className="flex gap-3 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="btn-mho-gold !px-6 !py-2.5"
          >
            <LogIn size={16} />
            {tx('Sign in to track challenges')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/investigation-notes/armour')}
            className="btn-mho-panel !px-6 !py-2.5"
          >
            <Shield size={16} />
            {tx('Browse Armour')}
          </button>
        </div>
        </div>
      </div>
      <LoginModal open={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
      </>
    );
  }

  // ── Logged in ───────────────────────────────────────────────

  return (
    <div data-rarity-theme={theme} className="challenges-theme mx-auto max-w-7xl px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5 lg:px-8 lg:pb-8 lg:pt-7 space-y-4 w-full text-white">
      <PageTitlePanel
        icon="/img/ui/Challenge%20Icon.png"
        title={tx('Hunter\'s Challenges')}
        hidden={introHidden}
        onToggleHidden={toggleIntro}
        description={
          <>
            {tx('Complete your collection of weapons, armour, visage cards, adventurers and buddies to unlock better builds. Weapons, armour and visage cards tell you which')}{' '}<span className="text-sky-200 font-semibold">{tx('monsters to hunt')}</span>{tx('; adventurers and buddies go on your')}{' '}<span className="text-sky-200 font-semibold">{tx('recruitment list')}</span>.
          </>
        }
      >
        <span className="text-[11px] text-sky-500">
          {completedCount}{' '}{tx('collected ·')}{' '}{openChallenges.length}{' '}{tx('still to get')}
        </span>
        <label className="flex items-center gap-2 text-xs font-semibold text-sky-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showCollected}
            onChange={(e) => setShowCollected(e.target.checked)}
            className="h-3.5 w-3.5 accent-yellow-500"
          />
          {introHidden ? tx('Show all') : tx('Also show items I\'ve already collected')}
        </label>
      </PageTitlePanel>

      {/* Projects — e.g. a build added from the planner */}
      <ProjectSwitcher
        projects={projects}
        progress={projectProgressById}
        activeId={activeProject?.id ?? null}
        onSelect={selectProject}
        onCreate={user ? async (name) => { const p = await makeProject(name); selectProject(p.id); } : undefined}
      />

      {/* Category tabs — counts are items still to collect */}
      <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleCategoryChange(tab.id)}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all border',
                category === tab.id
                  ? 'bg-gradient-to-b from-[var(--theme-grad-from)] to-[var(--theme-grad-to)] text-[var(--theme-on-accent)] border-transparent shadow-[0_0_10px_var(--accent-gold-glow)]'
                  : 'border-[var(--border-subtle)] bg-black/30 text-[var(--text-secondary)] hover:text-white',
              )}
            >
              {tx(tab.label)}
              <span className={cn(
                'rounded-full px-1.5 text-[10px] font-mono',
                category === tab.id ? 'bg-black/20' : 'bg-sky-800 text-sky-400',
              )}>
                {openCounts[tab.id]}
              </span>
            </button>
          ))}

          {category === 'visage' && (
            <div className="ml-auto flex items-center rounded-lg border border-[var(--border-subtle)] bg-black/40 p-0.5 text-xs" role="group" aria-label="Visage view">
              <button
                type="button"
                onClick={() => setVisageView('cards')}
                aria-pressed={visageView === 'cards'}
                className={cn('flex items-center gap-1.5 rounded px-2.5 py-1 font-bold transition-colors',
                  visageView === 'cards' ? 'bg-[var(--theme-accent)] text-black' : 'text-[var(--text-secondary)] hover:text-white')}
                title="Cards, with the monsters to hunt beside them"
              >
                <LayoutGrid size={12} /> Cards
              </button>
              <button
                type="button"
                onClick={() => { setVisageView('priority'); setSelection(null); }}
                aria-pressed={visageView === 'priority'}
                className={cn('flex items-center gap-1.5 rounded px-2.5 py-1 font-bold transition-colors',
                  visageView === 'priority' ? 'bg-[var(--theme-accent)] text-black' : 'text-[var(--text-secondary)] hover:text-white')}
                title="Monsters to hunt for visage cards, in your own order, with the projects that need each card"
              >
                <ListOrdered size={12} /> Hunt priority
              </button>
            </div>
          )}
          {category !== 'all' && (
            <button
              type="button"
              onClick={() => navigate(CATEGORY_COLLECTION_PATH[category])}
              className={cn(category === 'visage' ? '' : 'ml-auto', 'flex items-center gap-1.5 rounded-lg border border-[var(--theme-accent)] bg-[color-mix(in_srgb,var(--theme-accent)_15%,transparent)] px-3 py-1.5 text-xs font-bold text-[var(--theme-accent)] transition-all hover:text-white')}
              title={tx('Go to the {label} collection', { label: CATEGORY_TABS.find((t) => t.id === category)?.label })}
            >
              <span>{tx('Go to')}{' '}{tx(CATEGORY_TABS.find((t) => t.id === category)?.label)}{' '}{tx('Collection')}</span>
              <ArrowRight size={12} />
            </button>
          )}
        </div>

      {/* ── Loading ── */}
      {isLoading && (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-yellow-400 border-t-transparent" />
        </div>
      )}

      {!isLoading && showHuntPriority && (
        <VisageHuntPriority
          challenges={openChallenges.filter((c) => getCategory(c) === 'visage')}
          projects={projects}
          challengesById={challengesById}
          adventurersById={adventurersById}
          monstersMap={monstersMap}
          onShowCards={(monsterName) => {
            setVisageView('cards');
            setSelection({ kind: 'monster', value: monsterName });
          }}
          onOpenDetails={(c) => setDetailsFor(c)}
          isFocus={huntIsFocus}
          onToggleFocus={user ? () => void toggleHuntFocus() : undefined}
          focusBusy={huntFocusBusy}
        />
      )}

      {!isLoading && !showHuntPriority && (
        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* ── LEFT: Monsters to hunt + Recruitment list, then the project's items ── */}
          <div className="w-full lg:w-[280px] xl:w-[320px] shrink-0 space-y-4">
            {showHuntSection && (
              <ProjectHuntList
                monsters={huntMonsters}
                huntLevels={huntLevels ?? new Map()}
                selectedIds={selection?.kind === 'ids' ? selection.value : null}
                onSelect={(m) => setSelection(m ? { kind: 'ids', value: m.challengeIds.join(',') } : null)}
                nameOf={(id) => {
                  const c = challenges.find((x) => x.id === id);
                  return c ? getChallengeDisplayName(c, weaponsMap) : 'Item';
                }}
                {...(activeProject ? {} : {
                  description: 'Every part your weapons and armour still need, the visage cards you\'re looking for and your study tasks, by monster. Tap a monster to see what needs it.',
                  emptyText: 'Add weapons, armour, visage cards or study tasks and the monsters to hunt show up here.',
                })}
              />
            )}
            {/* Planned activities and missing materials you noted (not part of the monster list) */}
            {!activeProject && showHuntSection && (
              <HuntingTargetsPanel
                monsterGroups={monsterGroups}
                selection={selection}
                onSelect={setSelection}
                sketches={monsterSketches}
                weaponsMap={weaponsMap}
                armourUpgradesMap={armourUpgradesMap}
                weaponUpgradesMap={weaponUpgradesMap}
                notesOnly
              />
            )}

            {showRecruitSection && (
              <div className="mho-panel-deep space-y-3 p-3">
                <div className="mb-1 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--theme-accent)] text-xs">❖</span>
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-white">{tx('Recruit & Unlock')}</h2>
                    {recruitChallenges.length > 0 && (
                      <span className="ml-auto rounded-full bg-sky-800 px-2 py-0.5 text-[10px] font-mono font-bold text-sky-400">
                        {recruitChallenges.length}{' '}{tx('to go')}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[10px] text-sky-500">{tx('Adventurers and buddies to recruit, and meal recipes to unlock — no hunting needed.')}</p>
                </div>
                <RecruitmentPanel
                  recruits={recruitChallenges}
                  selection={selection}
                  onSelect={setSelection}
                  backgrounds={adventurerBackgrounds}
                />
              </div>
            )}

            {/* Project items & targets — below the hunt and recruitment lists */}
            {activeProject && (
              <ProjectOverview
                key={activeProject.id}
                project={activeProject}
                progress={projectProgressById.get(activeProject.id) ?? { percent: 0, done: 0, total: 0 }}
                items={overviewItems}
                onSetTarget={handleSetTarget}
                onRename={(name) => renameProject.mutateAsync({ projectId: activeProject.id, name })}
                onClose={() => setClosingProject(true)}
                savingTarget={setProjectTarget.isPending ? setProjectTarget.variables?.item.challenge_id ?? null : null}
                onAddItems={() => { setPickError(null); setPickingForProject(true); }}
                onRemoveItem={(item) => removeFromProject.mutate({ projectId: item.project_id, challengeIds: [item.challenge_id] })}
                removingId={removeFromProject.isPending ? removeFromProject.variables?.challengeIds[0] ?? null : null}
                onSwitchCopy={(item, to) => switchCopy.mutate({ item, to, allProjects: projects, challengesById }, { onError: (err) => window.alert(projectErrorMessage(err)) })}
                switchingCopy={switchCopy.isPending ? switchCopy.variables?.item.challenge_id ?? null : null}
                onToggleFocus={() => toggleFocus(activeProject.id)}
                focusBusy={setFocusProject.isPending}
              />
            )}
          </div>

            {/* ── RIGHT: Challenge list ── */}
            <div className={cn(
              "flex-1 min-w-0 space-y-3",
              !selection && category === 'all' && !showCollected
                ? "hidden lg:block"
                : "block"
            )}>
              {filteredChallenges.length === 0 ? (
                <div className="mho-panel border-dashed p-10 text-center">
                  {openChallenges.length === 0 && !showCollected ? (
                    <>
                      <Target size={32} className="text-sky-700 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-sky-400">{tx('Nothing on your list yet')}</p>
                      <p className="text-xs text-sky-600 mt-1 mb-4">
                        {tx('Open a guide, pick a weapon, armour piece, visage card, adventurer or buddy, and tap "Add to My Challenges".')}
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate('/investigation-notes/weapons')}
                          className="btn-mho-panel !px-4 !py-2 !text-xs"
                        >
                          {tx('Browse Weapons')}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/investigation-notes/armour')}
                          className="btn-mho-gold !px-4 !py-2 !text-xs"
                        >
                          <Shield size={13} />
                          {tx('Browse Armour')}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={32} className="text-sky-700 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-sky-400">{tx('Nothing to show here')}</p>
                      <p className="text-xs text-sky-600 mt-1">
                        {selection || category !== 'all'
                          ? tx('No items match this selection. Try another category or tick "Also show items I\'ve already collected".')
                          : tx('Everything on your list is collected.')}
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <>
                  {/* Desktop: full cards */}
                  <div className="hidden sm:grid grid-cols-1 xl:grid-cols-2 gap-3">
                    {filteredChallenges.map((c) => {
                      const monsterId = getChallengeMonsterId(c, weaponsMap, monstersMap);
                      return (
                        <ChallengeCard
                          key={c.id}
                          challenge={c}
                          onSetLevel={(c, level) => setChallengeLevel.mutate({ challenge: challengesById.get(c.id) ?? c, level })}
                          levelBusy={setChallengeLevel.isPending && setChallengeLevel.variables?.challenge.id === c.id}
                          onUpdateMaterial={(id, material, activity) => updateMaterial.mutateAsync({ id, material, activity })}
                          onDelete={handleDelete}
                          backgroundImage={c.adventurer_id ? adventurerBackgrounds.get(c.adventurer_id) : null}
                          sketchImage={monsterId ? monsterSketches.get(monsterId) : null}
                          weaponsMap={weaponsMap}
                          monstersMap={monstersMap}
                          armourUpgradesMap={armourUpgradesMap}
                          weaponUpgradesMap={weaponUpgradesMap}
                          huntLevels={huntLevels}
                          nextStepLevel={nextStepLevelFor(c)}
                          projectMenu={projectMenuFor(c)}
                          copyNote={copyNoteFor(c)}
                          onOpenDetails={(x) => setDetailsFor(challengesById.get(x.id) ?? x)}
                          groupMembers={c.roll_group_id ? rollGroups.get(c.roll_group_id) : undefined}
                        />
                      );
                    })}
                  </div>

                  {/* Mobile: compact rows */}
                  <div className="sm:hidden space-y-2">
                    {filteredChallenges.map((c) => {
                      const monsterId = getChallengeMonsterId(c, weaponsMap, monstersMap);
                      return (
                        <ChallengeCard
                          key={c.id}
                          challenge={c}
                          onSetLevel={(c, level) => setChallengeLevel.mutate({ challenge: challengesById.get(c.id) ?? c, level })}
                          levelBusy={setChallengeLevel.isPending && setChallengeLevel.variables?.challenge.id === c.id}
                          onUpdateMaterial={(id, material, activity) => updateMaterial.mutateAsync({ id, material, activity })}
                          onDelete={handleDelete}
                          backgroundImage={c.adventurer_id ? adventurerBackgrounds.get(c.adventurer_id) : null}
                          sketchImage={monsterId ? monsterSketches.get(monsterId) : null}
                          weaponsMap={weaponsMap}
                          monstersMap={monstersMap}
                          armourUpgradesMap={armourUpgradesMap}
                          weaponUpgradesMap={weaponUpgradesMap}
                          huntLevels={huntLevels}
                          nextStepLevel={nextStepLevelFor(c)}
                          projectMenu={projectMenuFor(c)}
                          copyNote={copyNoteFor(c)}
                          onOpenDetails={(x) => setDetailsFor(challengesById.get(x.id) ?? x)}
                          groupMembers={c.roll_group_id ? rollGroups.get(c.roll_group_id) : undefined}
                          compact
                        />
                      );
                    })}
                  </div>

                  {/* Error state */}
                  {(deleteChallenge.isError || setChallengeLevel.isError) && (
                    <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-400">
                      <AlertCircle size={14} />
                      <span>{tx('Something went wrong. Please try again.')}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
      )}

      {pendingDelete && (
        <RemoveChallengeDialog
          name={getChallengeDisplayName(pendingDelete, weaponsMap)}
          projects={pendingDeleteProjects}
          defaultProjectId={activeProject?.id ?? null}
          busy={deleteChallenge.isPending || deleteRollGroup.isPending || removeFromProject.isPending}
          onCancel={() => setPendingDeleteId(null)}
          onConfirm={confirmDelete}
        />
      )}

      {detailsFor && (
        <Suspense fallback={null}>
          <ChallengeDetails
            challenge={challengesById.get(detailsFor.id) ?? detailsFor}
            fullPageUrl={getChallengeDetailUrl(detailsFor)}
            onClose={() => setDetailsFor(null)}
          />
        </Suspense>
      )}

      {pickingForProject && activeProject && (
        <AddToProjectDialog
          project={activeProject}
          options={pickable}
          busy={addToProject.isPending}
          error={pickError}
          onCancel={() => setPickingForProject(false)}
          onConfirm={async (list) => {
            setPickError(null);
            try {
              await addToProject.mutateAsync({ project: activeProject, challenges: list });
              setPickingForProject(false);
            } catch (err) {
              setPickError(projectErrorMessage(err));
            }
          }}
        />
      )}

      {closingProject && activeProject && (
        <CloseProjectDialog
          project={activeProject}
          keptCount={activeProject.items.length - removableOnClose.length}
          removableCount={removableOnClose.length}
          busy={closeProject.isPending}
          onCancel={() => setClosingProject(false)}
          onConfirm={async (removeUnstarted) => {
            await closeProject.mutateAsync({ project: activeProject, allProjects: projects, challengesById, removeUnstarted });
            setClosingProject(false);
            selectProject(null);
          }}
        />
      )}
    </div>
  );
}
