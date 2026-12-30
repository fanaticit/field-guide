// ─────────────────────────────────────────────────────────────
// WeaponGuide — Investigation Notes view for Weapons & Hunter's Challenge Forge Tracking
// Includes: Max Rarity Filter, Side-by-Side Comparison Modal,
// Custom Icon Dropdowns for Types & Elements, and User Weapon Crafting Tracking.
// ─────────────────────────────────────────────────────────────
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  Sword,
  Search,
  LayoutGrid,
  List,
  Shield,
  Bookmark,
  Eye,
  ChevronDown,
  Check,
  Hammer,
  Plus,
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
} from 'lucide-react';
import {
  type DBWeapon,
  type WeaponElementType,
  type WeaponStatsMode,
  WEAPON_SOURCE_CONFIG,
  WEAPON_ELEMENT_CONFIG,
  WEAPON_SHARPNESS_ICONS,
  formatAffinity,
  getRarityBadgeStyle,
  getWeaponDisplayName,
  getWeaponTypeIcon,
  resolveWeaponStats,
} from '../../data/schemas/weapon';
import { WEAPON_TYPES } from '../../data/core/weapon-types';
import { useAdminWeapons, useWeaponMaxStats } from '../../hooks/useAdminWeapons';
import { useAdminMonsters } from '../../hooks/useAdminMonsters';
import { useUserWeaponCollection } from '../../hooks/useUserWeaponCollection';
import {
  useHunterChallenges,
  useAddWeaponChallenge,
  getWeaponChallenge,
  useDeleteChallenge,
} from '../../hooks/useHunterChallenges';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../../config/themes';
import PageTitlePanel from '../../components/layout/PageTitlePanel';
import { useNavigate, useSearchParams } from '../../i18n/router';
import WeaponCard from './WeaponCard';
import WeaponModal from './WeaponModal';
import WeaponCompareModal from './WeaponCompareModal';
import LoginModal from '../../components/auth/LoginModal';
import { SendToChallengesButton, type ItemChallengeActions } from '../../components/challenges/SendToChallengesButton';
import { cn } from '../../lib/utils';
import ElementIcon from '../../components/ElementIcon';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

type ChallengeFilter = 'all' | 'tracked' | 'crafting' | 'upgrading' | 'mastered';
type OwnershipFilter = 'all' | 'crafted' | 'missing';
type ViewMode = 'grid' | 'table';
type SortOrder =
  | 'rarity-desc'
  | 'rarity-asc'
  | 'attack-desc'
  | 'attack-asc'
  | 'element-desc'
  | 'element-asc'
  | 'affinity-desc'
  | 'affinity-asc'
  | 'name-asc'
  | 'name-desc'
  | 'default';
const INTRO_HIDDEN_KEY = 'weapons-intro-hidden';
const STATS_MODE_KEY = 'weapons-stats-mode';
const FILTERS_COOKIE_NAME = 'mho_weapons_filters';
const FILTERS_COOKIE_MAX_AGE = 60 * 60 * 24 * 180; // 180 days

const OWNERSHIP_VALUES = new Set<OwnershipFilter>(['all', 'crafted', 'missing']);
const CHALLENGE_VALUES = new Set<ChallengeFilter>(['all', 'tracked', 'crafting', 'upgrading', 'mastered']);
const VIEW_MODE_VALUES = new Set<ViewMode>(['grid', 'table']);
const SORT_ORDER_VALUES = new Set<SortOrder>([
  'rarity-desc',
  'rarity-asc',
  'attack-desc',
  'attack-asc',
  'element-desc',
  'element-asc',
  'affinity-desc',
  'affinity-asc',
  'name-asc',
  'name-desc',
  'default',
]);
const ELEMENT_VALUES = new Set<string>(['all', ...Object.keys(WEAPON_ELEMENT_CONFIG)]);
const WEAPON_TYPE_VALUES = new Set<string>(['all', ...WEAPON_TYPES.map((wt) => wt.id)]);

interface WeaponsFiltersCookie {
  q?: string;
  own?: OwnershipFilter;
  ch?: ChallengeFilter;
  wt?: string;
  el?: WeaponElementType | 'all';
  r?: string;
  sm?: WeaponStatsMode;
  so?: SortOrder;
  vm?: ViewMode;
}

function readFiltersCookie(): WeaponsFiltersCookie {
  if (typeof document !== 'undefined') {
    const match = document.cookie
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${FILTERS_COOKIE_NAME}=`));
    if (match) {
      try {
        const parsed = JSON.parse(decodeURIComponent(match.slice(FILTERS_COOKIE_NAME.length + 1)));
        if (parsed && typeof parsed === 'object') return parsed as WeaponsFiltersCookie;
      } catch {
        // fall through to localStorage backup
      }
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(FILTERS_COOKIE_NAME);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed as WeaponsFiltersCookie;
      }
    } catch {
      // ignore invalid storage
    }
  }
  return {};
}

function writeFiltersCookie(data: WeaponsFiltersCookie) {
  const isEmpty = Object.keys(data).length === 0;
  if (typeof document !== 'undefined') {
    if (isEmpty) {
      document.cookie = `${FILTERS_COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/; SameSite=Lax`;
    } else {
      const serialized = encodeURIComponent(JSON.stringify(data));
      const expires = new Date(Date.now() + FILTERS_COOKIE_MAX_AGE * 1000).toUTCString();
      document.cookie = `${FILTERS_COOKIE_NAME}=${serialized}; expires=${expires}; max-age=${FILTERS_COOKIE_MAX_AGE}; path=/; SameSite=Lax`;
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      if (isEmpty) {
        localStorage.removeItem(FILTERS_COOKIE_NAME);
      } else {
        localStorage.setItem(FILTERS_COOKIE_NAME, JSON.stringify(data));
      }
    } catch {
      // ignore storage quota errors
    }
  }
}

function getAffinityClass(affinity: number | null | undefined): string {
  if (affinity === null || affinity === undefined) return 'text-mh-slate-600';
  if (affinity > 0) return 'text-emerald-400';
  if (affinity < 0) return 'text-rose-400';
  return 'text-mh-slate-500';
}

export default function WeaponGuide() {
  const t = useT();
  const { user, profile } = useAuthStore();
  const theme = useUIStore((s) => s.sectionThemes['/challenges'] ?? DEFAULT_SECTION_THEMES['/challenges']);
  const [introHidden, setIntroHidden] = useState(() => localStorage.getItem(INTRO_HIDDEN_KEY) === '1');

  const toggleIntro = () => {
    const next = !introHidden;
    setIntroHidden(next);
    localStorage.setItem(INTRO_HIDDEN_KEY, next ? '1' : '0');
  };
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get('type');
  const compareParam = searchParams.get('compare');
  const weaponParam = searchParams.get('weapon') || searchParams.get('id');

  const [savedFilters] = useState<WeaponsFiltersCookie>(() => readFiltersCookie());

  const [search, setSearch] = useState<string>(() => (typeof savedFilters.q === 'string' ? savedFilters.q : ''));
  const [filterOwnership, setFilterOwnership] = useState<OwnershipFilter>(() =>
    savedFilters.own && OWNERSHIP_VALUES.has(savedFilters.own) ? savedFilters.own : 'all',
  );
  const [filterChallenge, setFilterChallenge] = useState<ChallengeFilter>(() =>
    savedFilters.ch && CHALLENGE_VALUES.has(savedFilters.ch) ? savedFilters.ch : 'all',
  );
  const [filterWeaponType, setFilterWeaponType] = useState<string>(() => {
    if (typeParam && WEAPON_TYPE_VALUES.has(typeParam)) {
      return typeParam;
    }
    if (savedFilters.wt && WEAPON_TYPE_VALUES.has(savedFilters.wt)) {
      return savedFilters.wt;
    }
    return 'all';
  });
  const [filterElement, setFilterElement] = useState<WeaponElementType | 'all'>(() =>
    savedFilters.el && ELEMENT_VALUES.has(savedFilters.el) ? savedFilters.el : 'all',
  );
  const [filterMaxRarity, setFilterMaxRarity] = useState<string>(() =>
    typeof savedFilters.r === 'string' && (savedFilters.r === 'all' || /^\d+$/.test(savedFilters.r))
      ? savedFilters.r
      : 'all',
  );
  const [statsMode, setStatsModeState] = useState<WeaponStatsMode>(() => {
    if (savedFilters.sm === 'base' || savedFilters.sm === 'max') return savedFilters.sm;
    const saved = localStorage.getItem(STATS_MODE_KEY);
    return saved === 'base' ? 'base' : 'max';
  });
  const [sortOrder, setSortOrder] = useState<SortOrder>(() =>
    savedFilters.so && SORT_ORDER_VALUES.has(savedFilters.so) ? savedFilters.so : 'rarity-desc',
  );
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    savedFilters.vm && VIEW_MODE_VALUES.has(savedFilters.vm) ? savedFilters.vm : 'table',
  );

  // Persist filter & view selections in a cookie so returning to the page restores them
  useEffect(() => {
    const payload: WeaponsFiltersCookie = {};
    if (search.trim()) payload.q = search.slice(0, 100);
    if (filterOwnership !== 'all') payload.own = filterOwnership;
    if (filterChallenge !== 'all') payload.ch = filterChallenge;
    if (filterWeaponType !== 'all') payload.wt = filterWeaponType;
    if (filterElement !== 'all') payload.el = filterElement;
    if (filterMaxRarity !== 'all') payload.r = filterMaxRarity;
    if (statsMode !== 'max') payload.sm = statsMode;
    if (sortOrder !== 'rarity-desc') payload.so = sortOrder;
    if (viewMode !== 'table') payload.vm = viewMode;
    writeFiltersCookie(payload);
  }, [
    search,
    filterOwnership,
    filterChallenge,
    filterWeaponType,
    filterElement,
    filterMaxRarity,
    statsMode,
    sortOrder,
    viewMode,
  ]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    filterOwnership !== 'all' ||
    filterChallenge !== 'all' ||
    filterWeaponType !== 'all' ||
    filterElement !== 'all' ||
    filterMaxRarity !== 'all';

  const resetFilters = useCallback(() => {
    setSearch('');
    setFilterOwnership('all');
    setFilterChallenge('all');
    setFilterWeaponType('all');
    setFilterElement('all');
    setFilterMaxRarity('all');
  }, []);

  const setStatsMode = useCallback((mode: WeaponStatsMode) => {
    setStatsModeState(mode);
    localStorage.setItem(STATS_MODE_KEY, mode);
    // Reset rarity filter when switching modes since Base filters <= starting rarity and Max filters exact max grade
    setFilterMaxRarity('all');
  }, []);

  const toggleColumnSort = useCallback((descKey: SortOrder, ascKey: SortOrder) => {
    setSortOrder((prev) => (prev === descKey ? ascKey : descKey));
  }, []);

  // Custom Dropdown Open States & Refs
  const [weaponTypeOpen, setWeaponTypeOpen] = useState(false);
  const [elementOpen, setElementOpen] = useState(false);
  const weaponTypeRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (weaponTypeRef.current && !weaponTypeRef.current.contains(e.target as Node)) {
        setWeaponTypeOpen(false);
      }
      if (elementRef.current && !elementRef.current.contains(e.target as Node)) {
        setElementOpen(false);
      }
    }
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('touchstart', handleOutside);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  // Comparison State
  const [selectedForCompare, setSelectedForCompare] = useState<DBWeapon | null>(null);
  const [compareTargetWeapon, setCompareTargetWeapon] = useState<DBWeapon | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  // Selected Weapon for Inspection Modal
  const [selectedWeapon, setSelectedWeapon] = useState<DBWeapon | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Queries & Hooks
  const { data: weapons = [], isLoading: isWeaponsLoading } = useAdminWeapons({
    isActive: true,
    showSpoilers: Boolean(profile?.show_spoilers),
  });
  const { data: maxStatsMap, isLoading: isMaxStatsLoading } = useWeaponMaxStats();
  const isLoading = isWeaponsLoading || (statsMode === 'max' && isMaxStatsLoading && !maxStatsMap);
  const { data: monsters = [] } = useAdminMonsters({ isActive: true });
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const {
    collectionMap,
    craftedCount,
    getCraftedRarity,
    isCrafted,
    setWeaponCrafted,
    removeWeaponCrafted,
  } = useUserWeaponCollection();

  const addChallenge = useAddWeaponChallenge();
  const deleteChallenge = useDeleteChallenge();
  const navigate = useNavigate();

  // Sync if type query param changes
  useEffect(() => {
    if (typeParam && (typeParam === 'all' || WEAPON_TYPES.some((wt) => wt.id === typeParam))) {
      setFilterWeaponType(typeParam);
    }
  }, [typeParam]);

  // Pre-select weapon for comparison from query param
  useEffect(() => {
    if (compareParam && weapons.length > 0 && !selectedForCompare) {
      const match = weapons.find((w) => w.id === compareParam);
      if (match) {
        setSelectedForCompare(match);
        if (!typeParam && match.weapon_type_id) {
          setFilterWeaponType(match.weapon_type_id);
        }
      }
    }
  }, [compareParam, typeParam, weapons, selectedForCompare]);

  // Pre-select weapon for inspection modal from query param
  useEffect(() => {
    if (weaponParam && weapons.length > 0 && !selectedWeapon) {
      const match = weapons.find((w) => w.id === weaponParam);
      if (match) {
        setSelectedWeapon(match);
        if (!typeParam && match.weapon_type_id) {
          setFilterWeaponType(match.weapon_type_id);
        }
      }
    }
  }, [weaponParam, typeParam, weapons, selectedWeapon]);

  const monstersMap = useMemo(() => new Map(monsters.map((m) => [m.id, m])), [monsters]);
  const weaponTypesMap = useMemo(() => new Map(WEAPON_TYPES.map((w) => [w.id, w])), []);

  const selectedWeaponTypeObj = filterWeaponType !== 'all' ? weaponTypesMap.get(filterWeaponType) : null;
  const selectedElementConfig = filterElement !== 'all' ? WEAPON_ELEMENT_CONFIG[filterElement] : null;

  // Resolve effective stats for every weapon based on active mode (Base vs Max Grade)
  const resolvedStatsMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveWeaponStats>>();
    for (const w of weapons) {
      map.set(w.id, resolveWeaponStats(w, statsMode, maxStatsMap?.get(w.id)));
    }
    return map;
  }, [weapons, statsMode, maxStatsMap]);

  // Available rarities for filter (starting rarities in Base mode, max grades in Max Grade mode)
  const availableRarities = useMemo(() => {
    const set = new Set<number>();
    weapons.forEach((w) => {
      const r = statsMode === 'max' ? (resolvedStatsMap.get(w.id)?.rarity ?? w.max_rarity ?? w.rarity) : w.rarity;
      if (r) set.add(r);
    });
    const arr = Array.from(set).sort((a, b) => (statsMode === 'max' ? b - a : a - b));
    return arr.length > 0 ? arr : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  }, [weapons, statsMode, resolvedStatsMap]);

  // Comparison Handlers
  const handleToggleCompare = useCallback(
    (weapon: DBWeapon) => {
      if (!selectedForCompare) {
        // Select first weapon and pin to top
        setSelectedForCompare(weapon);
      } else if (selectedForCompare.id === weapon.id) {
        // De-select first weapon
        setSelectedForCompare(null);
      } else {
        // Second weapon clicked -> open compare panel
        setCompareTargetWeapon(weapon);
        setIsCompareOpen(true);
      }
    },
    [selectedForCompare],
  );

  const handleCloseCompare = useCallback(() => {
    setIsCompareOpen(false);
    setCompareTargetWeapon(null);
    // As requested: "When you exit the panel leave the first weapon selected and at the top."
  }, []);

  const handleClearCompareAll = useCallback(() => {
    setIsCompareOpen(false);
    setCompareTargetWeapon(null);
    setSelectedForCompare(null);
  }, []);

  // Quick challenge add handler
  const handleAddChallenge = useCallback(
    async (weapon: DBWeapon) => {
      if (!user) {
        setLoginModalOpen(true);
        return;
      }

      let monster = weapon.monster_id ? monstersMap.get(weapon.monster_id) : null;
      let resolvedMonsterId = weapon.monster_id ?? null;
      if (!monster) {
        const candidate = `${weapon.series || ''} ${weapon.name}`.toLowerCase();
        for (const m of monstersMap.values()) {
          if (candidate.includes(m.name.toLowerCase())) {
            monster = m;
            resolvedMonsterId = m.id;
            break;
          }
        }
      }

      const res = await addChallenge.mutateAsync({
        userId: user.id,
        game: 'mho',
        weaponId: weapon.id,
        weaponName: weapon.name,
        weaponTypeId: weapon.weapon_type_id,
        monsterId: resolvedMonsterId,
        monsterName: monster?.name ?? null,
        elementType: weapon.element_type,
        specialSkill: weapon.apex_effect?.name ?? null,
        pieceImage: weapon.image ?? null,
        setIcon: monster?.icon ?? weapon.image ?? null,
        craftRarity: weapon.rarity || 1,
        maxRarity: weapon.max_rarity,
      });
      return res.challenge;
    },
    [user, monstersMap, addChallenge],
  );

  // Standard Send to Challenges pop-up (projects, remove)
  const challengeActions: ItemChallengeActions<DBWeapon> = {
    userId: user?.id,
    onRequireLogin: () => setLoginModalOpen(true),
    onAdd: (weapon) => handleAddChallenge(weapon),
    onRemove: (c) => deleteChallenge.mutateAsync(c.id),
  };

  // Filtered Weapons
  const filteredWeapons = useMemo(() => {
    let list = [...weapons];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((w) => {
        const monster = w.monster_id ? monstersMap.get(w.monster_id) : null;
        const matchesEvolvedName =
          (w.max_name ?? '').toLowerCase().includes(q) ||
          Object.values(w.rarity_names ?? {}).some((n) => n.toLowerCase().includes(q));
        return (
          w.name.toLowerCase().includes(q) ||
          matchesEvolvedName ||
          (w.series ?? '').toLowerCase().includes(q) ||
          w.id.toLowerCase().includes(q) ||
          (w.name_ja ?? '').toLowerCase().includes(q) ||
          (monster?.name ?? '').toLowerCase().includes(q) ||
          (w.apex_effect?.name ?? '').toLowerCase().includes(q)
        );
      });
    }

    if (filterOwnership === 'crafted') {
      list = list.filter((w) => isCrafted(w.id));
    } else if (filterOwnership === 'missing') {
      list = list.filter((w) => !isCrafted(w.id));
    }

    if (filterWeaponType !== 'all') {
      list = list.filter((w) => w.weapon_type_id === filterWeaponType);
    }

    if (filterElement !== 'all') {
      list = list.filter((w) => {
        const effectiveElem = resolvedStatsMap.get(w.id)?.element_type ?? w.element_type;
        return effectiveElem === filterElement;
      });
    }

    if (filterMaxRarity !== 'all') {
      const targetR = Number(filterMaxRarity);
      if (statsMode === 'max') {
        list = list.filter((w) => (resolvedStatsMap.get(w.id)?.rarity ?? w.max_rarity ?? w.rarity ?? 1) === targetR);
      } else {
        list = list.filter((w) => (w.rarity || 1) <= targetR);
      }
    }

    if (filterChallenge !== 'all') {
      list = list.filter((w) => {
        const c = getWeaponChallenge(challenges, w.id);
        if (!c) return false;
        if (filterChallenge === 'tracked') return c.status !== 'abandoned';
        if (filterChallenge === 'crafting') return c.status === 'crafting' || c.current_rarity === 0;
        if (filterChallenge === 'upgrading') return c.status === 'upgrading' && c.current_rarity > 0;
        if (filterChallenge === 'mastered') return c.status === 'completed' || c.current_rarity >= (c.max_rarity || 14);
        return true;
      });
    }

    // If a weapon is selected for compare, ensure it remains in the list even if filters exclude it
    if (selectedForCompare && !list.some((w) => w.id === selectedForCompare.id)) {
      list.unshift(selectedForCompare);
    }

    // Sort order
    list.sort((a, b) => {
      // Pinned weapon selected for comparison always sorts to the top regardless of sort!
      if (selectedForCompare) {
        if (a.id === selectedForCompare.id) return -1;
        if (b.id === selectedForCompare.id) return 1;
      }

      const sa = resolvedStatsMap.get(a.id);
      const sb = resolvedStatsMap.get(b.id);
      const atkA = sa?.attack ?? a.attack ?? -1;
      const atkB = sb?.attack ?? b.attack ?? -1;
      const elemA = (sa?.element_type ?? a.element_type) !== 'raw' ? (sa?.element_damage ?? a.element_damage ?? 0) : -1;
      const elemB = (sb?.element_type ?? b.element_type) !== 'raw' ? (sb?.element_damage ?? b.element_damage ?? 0) : -1;
      const affA = sa?.affinity ?? a.affinity ?? -999999;
      const affB = sb?.affinity ?? b.affinity ?? -999999;
      const rA = sa?.rarity ?? a.rarity ?? 1;
      const rB = sb?.rarity ?? b.rarity ?? 1;
      const nameA = statsMode === 'max' ? (sa?.name ?? a.name) : a.name;
      const nameB = statsMode === 'max' ? (sb?.name ?? b.name) : b.name;

      if (sortOrder === 'attack-desc') {
        if (atkB !== atkA) return atkB - atkA;
        if (elemB !== elemA) return elemB - elemA;
        if (affB !== affA) return affB - affA;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'attack-asc') {
        if (atkA !== atkB) return atkA - atkB;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'element-desc') {
        if (elemB !== elemA) return elemB - elemA;
        if (atkB !== atkA) return atkB - atkA;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'element-asc') {
        if (elemA !== elemB) return elemA - elemB;
        if (atkA !== atkB) return atkA - atkB;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'affinity-desc') {
        if (affB !== affA) return affB - affA;
        if (atkB !== atkA) return atkB - atkA;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'affinity-asc') {
        if (affA !== affB) return affA - affB;
        if (atkB !== atkA) return atkB - atkA;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'rarity-desc') {
        if (rB !== rA) return rB - rA;
        if (atkB !== atkA) return atkB - atkA;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'rarity-asc') {
        if (rA !== rB) return rA - rB;
        if (atkB !== atkA) return atkB - atkA;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'name-asc') {
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === 'name-desc') {
        return nameB.localeCompare(nameA);
      }
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return nameA.localeCompare(nameB);
    });

    return list;
  }, [
    weapons,
    search,
    filterOwnership,
    filterWeaponType,
    filterElement,
    filterMaxRarity,
    filterChallenge,
    sortOrder,
    statsMode,
    resolvedStatsMap,
    challenges,
    monstersMap,
    selectedForCompare,
    isCrafted,
    collectionMap,
  ]);

  // Collection status (a weapon counts as collected once its challenge is mastered at its max rarity)
  const stats = useMemo(() => {
    const weaponChallenges = challenges.filter((c) => c.challenge_type === 'weapon' && c.status !== 'abandoned');
    const mastered = weaponChallenges.filter((c) => c.status === 'completed').length;
    const total = weapons.length;
    return {
      total,
      mastered,
      masteredPct: total > 0 ? Math.round((mastered / total) * 100) : 0,
      tracked: weaponChallenges.length,
      crafting: weaponChallenges.filter((c) => c.status === 'crafting').length,
      upgrading: weaponChallenges.filter((c) => c.status === 'upgrading').length,
    };
  }, [challenges, weapons]);

  return (
    <div data-rarity-theme={theme} className="challenges-theme w-full px-0.5 sm:px-2 lg:px-4 pb-6 pt-2 space-y-4 sm:space-y-6 text-white">
      <PageTitlePanel
        icon="/img/ui/Weapons%20Icon.png"
        title={t('Weapons Collection')}
        hidden={introHidden}
        onToggleHidden={toggleIntro}
        description={
          <>
            {t('Browse every weapon in the game with its attack, affinity, element, sharpness and the materials needed for each upgrade. Toggle between')}{' '}<span className="text-mh-slate-200 font-semibold">{t('Max Grade')}</span>{' '}{t('and')}{' '}
            <span className="text-mh-slate-200 font-semibold">{t('Base')}</span>{' '}{t('stats, sort by Attack, Affinity, Element or Grade, or compare any two weapons side by side. Add a weapon to your Hunter\'s Challenges to track it from crafting up to max rarity — the monsters you need appear in your')}{' '}
            <span className="text-mh-slate-200 font-semibold">{t('Hunting Targets')}</span>{t(', and the Mastered count fills in as you finish each weapon.')}
          </>
        }
      >
        {/* Collection status */}
        <div className="flex flex-wrap items-center gap-1.5 bg-black/30 rounded-xl p-1 border border-[var(--border-subtle)]">
          {/* Crafted metric */}
          <div className="px-2.5 py-0.5 text-center border-r border-[var(--border-subtle)]">
            <div className="flex items-center justify-center gap-1 text-[9px] uppercase font-bold text-amber-400">
              <Hammer size={10} />
              <span>{t('Crafted')}</span>
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="font-display text-sm font-black text-white">{craftedCount}</span>
              <span className="text-[10px] text-mh-slate-500">/ {weapons.length}</span>
              <span className="text-[9px] font-bold text-amber-400 ml-0.5">
                ({weapons.length > 0 ? Math.round((craftedCount / weapons.length) * 100) : 0}%)
              </span>
            </div>
          </div>

          <div className="px-2.5 py-0.5 text-center border-r border-[var(--border-subtle)]">
            <div className="flex items-center justify-center gap-1 text-[9px] uppercase font-bold text-[var(--theme-accent)]">
              <Bookmark size={10} />
              <span>{t('Mastered')}</span>
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="font-display text-sm font-black text-white">{stats.mastered}</span>
              <span className="text-[10px] text-mh-slate-500">/ {stats.total}</span>
              <span className="text-[9px] font-bold text-emerald-400 ml-0.5">({stats.masteredPct}%)</span>
            </div>
          </div>

          {[
            { label: msg('Tracked'), value: stats.tracked, color: 'var(--theme-accent)' },
            { label: msg('Crafting'), value: stats.crafting, color: 'var(--rarity-superior)' },
            { label: msg('Upgrading'), value: stats.upgrading, color: 'var(--rarity-rare)' },
          ].map((cell) => (
            <div key={cell.label} className="px-2 py-0.5 text-center">
              <span className="block text-[9px] font-bold" style={{ color: cell.color }}>{t(cell.label)}</span>
              <span className="font-display text-xs font-bold" style={{ color: cell.color }}>{cell.value}</span>
            </div>
          ))}
        </div>
      </PageTitlePanel>

      {/* ── Filters & Search Toolbar ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mh-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Sword size={16} className="text-mh-gold-400" />
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-mh-slate-200">
            {t('Armory Catalog')}
          </h3>
          <span className="rounded-full bg-mh-slate-800 border border-mh-slate-750 px-2 py-0.5 text-xs text-mh-slate-400 font-semibold">
            {filteredWeapons.length}{' '}{t('of')}{' '}{weapons.length}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-full border border-mh-slate-700 bg-mh-slate-800/80 px-2 py-0.5 text-[11px] font-semibold text-mh-slate-300 hover:border-mh-gold-500/50 hover:text-mh-gold-300 transition-colors"
              title={t('Clear all active filters')}
            >
              <X size={11} />
              <span>{t('Reset')}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Stats Mode Toggle: Base vs Max Grade */}
          <div
            className="flex items-center rounded-xl border border-mh-gold-500/35 bg-mh-slate-900 p-0.5 shadow-sm"
            title={t('Switch between starting (Base) stats and highest upgrade tier (Max Grade) stats')}
          >
            {(
              [
                { id: 'base', label: 'Base' },
                { id: 'max', label: 'Max Grade' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatsMode(opt.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
                  statsMode === opt.id
                    ? 'bg-mh-gold-500 text-slate-950 font-bold shadow-sm'
                    : 'text-mh-slate-400 hover:text-white',
                )}
              >
                {t(opt.label)}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative min-w-[200px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-mh-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Search weapons, monsters, skills…')}
              className="w-full rounded-xl border border-mh-slate-700 bg-mh-slate-800 py-1.5 pl-8 pr-7 text-xs text-mh-slate-200 placeholder:text-mh-slate-500 focus:border-mh-gold-500/50 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mh-slate-500 hover:text-white"
                aria-label={t('Clear search')}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Ownership Filter */}
          <div className="flex items-center rounded-xl border border-mh-slate-750 bg-mh-slate-900 p-0.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'crafted', label: `Crafted (${craftedCount})` },
                { id: 'missing', label: msg('Uncrafted') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterOwnership(opt.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
                  filterOwnership === opt.id
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                    : 'text-mh-slate-400 hover:text-white',
                )}
              >
                {t(opt.label)}
              </button>
            ))}
          </div>

          {/* Challenge Filter */}
          <div className="flex items-center rounded-xl border border-mh-slate-750 bg-mh-slate-900 p-0.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'tracked', label: msg('Tracked') },
                { id: 'crafting', label: msg('Craft Goals') },
                { id: 'upgrading', label: msg('Upgrading') },
                { id: 'mastered', label: 'Mastered' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterChallenge(opt.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
                  filterChallenge === opt.id
                    ? 'bg-yellow-500 text-slate-950 font-bold shadow-sm'
                    : 'text-mh-slate-400 hover:text-white',
                )}
              >
                {t(opt.label)}
              </button>
            ))}
          </div>

          {/* Weapon Type Filter Custom Dropdown */}
          <div ref={weaponTypeRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setWeaponTypeOpen((prev) => !prev);
                setElementOpen(false);
              }}
              className={cn(
                'flex items-center gap-2 rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3 py-1.5 text-xs text-mh-slate-200 transition-all hover:bg-mh-slate-750 focus:outline-none focus:border-mh-gold-500/50 shadow-sm',
                filterWeaponType !== 'all' && 'border-mh-gold-500/50 bg-mh-slate-800/90 text-mh-gold-300 font-semibold',
              )}
            >
              {selectedWeaponTypeObj ? (
                <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                  <img
                    src={getWeaponTypeIcon(selectedWeaponTypeObj.id)}
                    alt={t(selectedWeaponTypeObj.name)}
                    className="h-4 w-4 object-contain filter brightness-110 drop-shadow"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              ) : (
                <Sword size={13} className="text-mh-gold-400 shrink-0" />
              )}
              <span>{selectedWeaponTypeObj ? t(selectedWeaponTypeObj.name) : t('All Weapon Types')}</span>
              <ChevronDown size={13} className={cn('text-mh-slate-400 transition-transform duration-200 shrink-0', weaponTypeOpen && 'rotate-180')} />
            </button>

            {weaponTypeOpen && (
              <div className="absolute left-0 top-full mt-1.5 z-50 min-w-[210px] rounded-2xl border border-mh-slate-700 bg-mh-slate-900/98 p-1.5 shadow-2xl backdrop-blur-md max-h-72 overflow-y-auto animate-fade-in divide-y divide-mh-slate-800/60">
                <div className="pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterWeaponType('all');
                      setWeaponTypeOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-colors',
                      filterWeaponType === 'all'
                        ? 'bg-mh-gold-500/15 text-mh-gold-300 font-bold'
                        : 'text-mh-slate-300 hover:bg-mh-slate-800 hover:text-white',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Sword size={14} className="text-mh-gold-400" />
                      <span>{t('All Weapon Types')}</span>
                    </div>
                    {filterWeaponType === 'all' && <Check size={13} className="text-mh-gold-400" />}
                  </button>
                </div>

                <div className="pt-1 space-y-0.5">
                  {WEAPON_TYPES.filter((wt) => weapons.some((w) => w.weapon_type_id === wt.id)).map((wt) => {
                    const isSelected = filterWeaponType === wt.id;
                    return (
                      <button
                        key={wt.id}
                        type="button"
                        onClick={() => {
                          setFilterWeaponType(wt.id);
                          setWeaponTypeOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-colors',
                          isSelected
                            ? 'bg-mh-gold-500/15 text-mh-gold-300 font-bold'
                            : 'text-mh-slate-300 hover:bg-mh-slate-800 hover:text-white',
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-mh-slate-800 border border-mh-slate-755 p-0.5">
                            <img
                              src={getWeaponTypeIcon(wt.id)}
                              alt={t(wt.name)}
                              className="h-full w-full object-contain filter brightness-110"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          </div>
                          <span className="truncate">{t(wt.name)}</span>
                        </div>
                        {isSelected && <Check size={13} className="text-mh-gold-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Element Filter Custom Dropdown */}
          <div ref={elementRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setElementOpen((prev) => !prev);
                setWeaponTypeOpen(false);
              }}
              className={cn(
                'flex items-center gap-2 rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3 py-1.5 text-xs text-mh-slate-200 transition-all hover:bg-mh-slate-750 focus:outline-none focus:border-mh-gold-500/50 shadow-sm',
                filterElement !== 'all' && 'border-mh-gold-500/50 bg-mh-slate-800/90 text-mh-gold-300 font-semibold',
              )}
            >
              {selectedElementConfig ? (
                <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                  <img
                    src={selectedElementConfig.icon}
                    alt={t(selectedElementConfig.label)}
                    className="h-4 w-4 object-contain filter drop-shadow"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              ) : (
                <Shield size={13} className="text-mh-slate-400 shrink-0" />
              )}
              <span>{selectedElementConfig ? t(selectedElementConfig.label) : t('All Elements & Statuses')}</span>
              <ChevronDown size={13} className={cn('text-mh-slate-400 transition-transform duration-200 shrink-0', elementOpen && 'rotate-180')} />
            </button>

            {elementOpen && (
              <div className="absolute left-0 top-full mt-1.5 z-50 min-w-[210px] rounded-2xl border border-mh-slate-700 bg-mh-slate-900/98 p-1.5 shadow-2xl backdrop-blur-md max-h-72 overflow-y-auto animate-fade-in divide-y divide-mh-slate-800/60">
                <div className="pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterElement('all');
                      setElementOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-colors',
                      filterElement === 'all'
                        ? 'bg-mh-gold-500/15 text-mh-gold-300 font-bold'
                        : 'text-mh-slate-300 hover:bg-mh-slate-800 hover:text-white',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Shield size={14} className="text-mh-slate-400" />
                      <span>{t('All Elements & Statuses')}</span>
                    </div>
                    {filterElement === 'all' && <Check size={13} className="text-mh-gold-400" />}
                  </button>
                </div>

                <div className="pt-1 space-y-0.5">
                  {(Object.entries(WEAPON_ELEMENT_CONFIG) as [WeaponElementType, typeof WEAPON_ELEMENT_CONFIG[WeaponElementType]][]).map(([k, cfg]) => {
                    const isSelected = filterElement === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setFilterElement(k);
                          setElementOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-colors',
                          isSelected
                            ? 'bg-mh-gold-500/15 text-mh-gold-300 font-bold'
                            : 'text-mh-slate-300 hover:bg-mh-slate-800 hover:text-white',
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-mh-slate-800 border border-mh-slate-750 p-0.5">
                            <img
                              src={cfg.icon}
                              alt={t(cfg.label)}
                              className="h-full w-full object-contain"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          </div>
                          <span className={cn('truncate', isSelected ? 'text-mh-gold-300 font-bold' : cfg.text)}>{t(cfg.label)}</span>
                        </div>
                        {isSelected && <Check size={13} className="text-mh-gold-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Rarity Filter */}
          <select
            value={filterMaxRarity}
            onChange={(e) => setFilterMaxRarity(e.target.value)}
            className="rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3 py-1.5 text-xs text-mh-slate-300 focus:border-mh-gold-500/50 focus:outline-none"
            title={
              statsMode === 'max'
                ? t('Filter weapons by their highest upgrade grade')
                : t('Filter weapons up to a maximum starting rarity')
            }
          >
            <option value="all">{statsMode === 'max' ? t('All Max Grades') : t('All Rarities')}</option>
            {availableRarities.map((r) => (
              <option key={r} value={r}>
                {statsMode === 'max' ? t('Max R{r}', { r }) : t('Rarity ≤ R{r}', { r })}
              </option>
            ))}
          </select>

          {/* Sort Order */}
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            className="rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3 py-1.5 text-xs text-mh-slate-300 focus:border-mh-gold-500/50 focus:outline-none"
          >
            <option value="rarity-desc">{statsMode === 'max' ? t('Grade: High to Low') : t('Rarity: High to Low')}</option>
            <option value="rarity-asc">{statsMode === 'max' ? t('Grade: Low to High') : t('Rarity: Low to High')}</option>
            <option value="attack-desc">{t('Attack: High to Low')}</option>
            <option value="attack-asc">{t('Attack: Low to High')}</option>
            <option value="element-desc">{t('Element: High to Low')}</option>
            <option value="element-asc">{t('Element: Low to High')}</option>
            <option value="affinity-desc">{t('Affinity: High to Low')}</option>
            <option value="affinity-asc">{t('Affinity: Low to High')}</option>
            <option value="name-asc">{t('Name: A to Z')}</option>
            <option value="name-desc">{t('Name: Z to A')}</option>
            <option value="default">{t('Game Order')}</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex items-center rounded-xl border border-mh-slate-750 bg-mh-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title={t('Grid View')}
              className={cn(
                'rounded-lg p-1.5 transition-colors',
                viewMode === 'grid'
                  ? 'bg-mh-gold-500 text-slate-950 font-bold'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title={t('Table View')}
              className={cn(
                'rounded-lg p-1.5 transition-colors',
                viewMode === 'table'
                  ? 'bg-mh-gold-500 text-slate-950 font-bold'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Content: Grid or Table ── */}
      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-mh-gold-400 border-t-transparent" />
        </div>
      ) : filteredWeapons.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-mh-slate-750 bg-mh-slate-900/40 p-12 text-center">
          <Sword size={36} className="text-mh-slate-600 mb-2" />
          <p className="text-xs font-semibold text-mh-slate-400">
            {t('No weapons match your active search and filter criteria.')}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        /* ── Grid View ── */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 lg:gap-5">
          {filteredWeapons.map((weapon) => {
            const challenge = getWeaponChallenge(challenges, weapon.id);
            return (
              <WeaponCard
                key={weapon.id}
                weapon={weapon}
                statsMode={statsMode}
                maxStats={maxStatsMap?.get(weapon.id)}
                challenge={challenge}
                challengeActions={challengeActions}
                onInspect={() => setSelectedWeapon(weapon)}
                isSelectedForCompare={selectedForCompare?.id === weapon.id}
                onToggleCompare={handleToggleCompare}
                isCrafted={isCrafted(weapon.id)}
                craftedRarity={getCraftedRarity(weapon.id)}
                onSetCraftedRarity={setWeaponCrafted}
                onRemoveCrafted={removeWeaponCrafted}
              />
            );
          })}
        </div>
      ) : (
        /* ── Table View ── */
        <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-mh-slate-750 bg-mh-slate-900/80 shadow-xl">
          <table className="w-full text-left text-xs text-mh-slate-300">
            <thead className="border-b border-mh-slate-750 bg-mh-slate-950/80 text-[11px] font-bold uppercase tracking-wider text-mh-slate-400">
              <tr>
                {/* 1. Weapon (Icon + Name) */}
                <th className="py-2.5 sm:py-3.5 pl-2 sm:pl-3.5 pr-1.5 sm:pr-2.5">
                  <button
                    type="button"
                    onClick={() => toggleColumnSort('name-asc', 'name-desc')}
                    className="inline-flex items-center gap-1 uppercase hover:text-mh-gold-300 transition-colors"
                  >
                    <span>{t('Weapon')}</span>
                    {sortOrder === 'name-asc' ? (
                      <ArrowUp size={12} className="text-mh-gold-400" />
                    ) : sortOrder === 'name-desc' ? (
                      <ArrowDown size={12} className="text-mh-gold-400" />
                    ) : (
                      <ArrowUpDown size={11} className="text-mh-slate-600" />
                    )}
                  </button>
                </th>
                {/* 2. Type */}
                <th className="px-1.5 sm:px-2.5 py-2.5 sm:py-3.5 text-center sm:text-left">{t('Type')}</th>
                {/* 3. Attack */}
                <th className="px-1.5 sm:px-2.5 py-2.5 sm:py-3.5 text-center">
                  <button
                    type="button"
                    onClick={() => toggleColumnSort('attack-desc', 'attack-asc')}
                    className="inline-flex items-center justify-center gap-1 uppercase hover:text-mh-gold-300 transition-colors"
                  >
                    <span>{t('Attack')}</span>
                    {sortOrder === 'attack-desc' ? (
                      <ArrowDown size={12} className="text-mh-gold-400" />
                    ) : sortOrder === 'attack-asc' ? (
                      <ArrowUp size={12} className="text-mh-gold-400" />
                    ) : (
                      <ArrowUpDown size={11} className="text-mh-slate-600" />
                    )}
                  </button>
                </th>
                {/* 4. Affinity */}
                <th className="px-1.5 sm:px-2.5 py-2.5 sm:py-3.5 text-center">
                  <button
                    type="button"
                    onClick={() => toggleColumnSort('affinity-desc', 'affinity-asc')}
                    className="inline-flex items-center justify-center gap-1 uppercase hover:text-mh-gold-300 transition-colors"
                  >
                    <span>{t('Affinity')}</span>
                    {sortOrder === 'affinity-desc' ? (
                      <ArrowDown size={12} className="text-mh-gold-400" />
                    ) : sortOrder === 'affinity-asc' ? (
                      <ArrowUp size={12} className="text-mh-gold-400" />
                    ) : (
                      <ArrowUpDown size={11} className="text-mh-slate-600" />
                    )}
                  </button>
                </th>
                {/* 5. Element / Status */}
                <th className="hidden min-[480px]:table-cell px-1.5 sm:px-2.5 py-2.5 sm:py-3.5 text-center sm:text-left">
                  <button
                    type="button"
                    onClick={() => toggleColumnSort('element-desc', 'element-asc')}
                    className="inline-flex items-center gap-1 uppercase hover:text-mh-gold-300 transition-colors"
                  >
                    <span>{t('Element')}</span>
                    {sortOrder === 'element-desc' ? (
                      <ArrowDown size={12} className="text-mh-gold-400" />
                    ) : sortOrder === 'element-asc' ? (
                      <ArrowUp size={12} className="text-mh-gold-400" />
                    ) : (
                      <ArrowUpDown size={11} className="text-mh-slate-600" />
                    )}
                  </button>
                </th>
                {/* 6. Sharpness */}
                <th className="hidden md:table-cell px-1.5 sm:px-2.5 py-2.5 sm:py-3.5 text-center">{t('Sharp')}</th>
                {/* 7. Grade / Rarity */}
                <th className="hidden sm:table-cell px-1.5 sm:px-2.5 py-2.5 sm:py-3.5 text-center">
                  <button
                    type="button"
                    onClick={() => toggleColumnSort('rarity-desc', 'rarity-asc')}
                    className="inline-flex items-center justify-center gap-1 uppercase hover:text-mh-gold-300 transition-colors"
                  >
                    <span>{statsMode === 'max' ? t('Grade') : 'Rarity'}</span>
                    {sortOrder === 'rarity-desc' ? (
                      <ArrowDown size={12} className="text-mh-gold-400" />
                    ) : sortOrder === 'rarity-asc' ? (
                      <ArrowUp size={12} className="text-mh-gold-400" />
                    ) : (
                      <ArrowUpDown size={11} className="text-mh-slate-600" />
                    )}
                  </button>
                </th>
                {/* 8. Hunter Challenge */}
                <th className="hidden lg:table-cell px-1.5 sm:px-2.5 py-2.5 sm:py-3.5 text-center">{t('Challenge')}</th>
                {/* Extra: Crafted */}
                <th className="hidden xl:table-cell px-2 py-3.5 text-center">{t('Crafted')}</th>
                {/* Extra: Origin */}
                <th className="hidden xl:table-cell px-2 py-3.5">{t('Origin')}</th>
                {/* Extra: Apex Effect */}
                <th className="hidden 2xl:table-cell px-2 py-3.5">{t('Apex Effect')}</th>
                {/* Compare & Action */}
                <th className="py-2.5 sm:py-3.5 pl-1.5 sm:pl-2.5 pr-2 sm:pr-3.5 text-right">{t('Compare')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mh-slate-800/80">
              {filteredWeapons.map((weapon) => {
                const wt = weaponTypesMap.get(weapon.weapon_type_id);
                const monster = weapon.monster_id ? monstersMap.get(weapon.monster_id) : null;
                const srcCfg = WEAPON_SOURCE_CONFIG[weapon.source_type] || WEAPON_SOURCE_CONFIG.unknown;
                const resolved = resolvedStatsMap.get(weapon.id) ?? resolveWeaponStats(weapon, statsMode, maxStatsMap?.get(weapon.id));
                const elemCfg = WEAPON_ELEMENT_CONFIG[resolved.element_type] || WEAPON_ELEMENT_CONFIG.raw;
                const challenge = getWeaponChallenge(challenges, weapon.id);
                const isTracked = Boolean(challenge && challenge.status !== 'abandoned');
                const rarityCfg = getRarityBadgeStyle(resolved.rarity);
                const isSelected = selectedForCompare?.id === weapon.id;
                const weaponCraftedRarity = getCraftedRarity(weapon.id);
                const isWeaponCrafted = isCrafted(weapon.id) && Boolean(weaponCraftedRarity);
                const activeCraftedRarity = weaponCraftedRarity ?? (challenge && challenge.current_rarity > 0 ? challenge.current_rarity : null);
                const displayName =
                  statsMode === 'max'
                    ? resolved.name
                    : getWeaponDisplayName(weapon, activeCraftedRarity);
                const affinityLabel = formatAffinity(resolved.affinity);

                return (
                  <tr
                    key={weapon.id}
                    onClick={() => setSelectedWeapon(weapon)}
                    className={cn(
                      'hover:bg-mh-slate-800/50 transition-colors cursor-pointer',
                      isSelected && 'bg-amber-500/10 border-l-2 border-l-amber-400',
                    )}
                  >
                    {/* 1. Weapon Info (Icon + Name) */}
                    <td className="py-2.5 sm:py-3 pl-2 sm:pl-3.5 pr-1.5 sm:pr-2.5">
                      <div className="flex items-center gap-2 sm:gap-2.5">
                        <div className="flex h-16 w-16 sm:h-18 sm:w-18 shrink-0 items-center justify-center p-0">
                          {weapon.image ? (
                            <img
                              src={weapon.image}
                              alt={t(displayName)}
                              className="h-full w-full object-contain filter drop-shadow"
                            />
                          ) : (
                            <Sword size={28} className="text-mh-slate-500" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-[130px] xs:max-w-[160px] sm:max-w-[220px]">
                          <p className="font-bold text-mh-slate-100 break-words leading-tight text-xs">{t(displayName)}</p>
                          {displayName !== weapon.name && (
                            <p className="text-[10px] text-mh-slate-400 break-words">{t('Base:')}{' '}{t(weapon.name)}</p>
                          )}
                          {weapon.series && (
                            <p className="hidden sm:block text-[10px] text-mh-slate-500 break-words">{t(weapon.series)}</p>
                          )}
                          {weapon.name_ja && (
                            <p className="hidden sm:block text-[10px] text-mh-slate-500 break-words">{t(weapon.name_ja)}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* 2. Type (just the icon on mobile) */}
                    <td className="px-1.5 sm:px-2.5 py-2.5 sm:py-3 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start gap-1.5" title={t(wt?.name || weapon.weapon_type_id)}>
                        {wt ? (
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-mh-slate-800/80 border border-mh-slate-700/60 p-0.5">
                            <img
                              src={getWeaponTypeIcon(wt.id)}
                              alt={t(wt.name)}
                              className="h-full w-full object-contain filter brightness-110"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          </div>
                        ) : null}
                        <span className="hidden md:inline font-semibold text-mh-slate-300">
                          {t(wt?.name || weapon.weapon_type_id)}
                        </span>
                      </div>
                    </td>

                    {/* 3. Attack */}
                    <td className="px-1.5 sm:px-2.5 py-2.5 sm:py-3 text-center font-mono font-bold text-mh-slate-100 whitespace-nowrap tabular-nums">
                      {resolved.attack ?? '—'}
                    </td>

                    {/* 4. Affinity */}
                    <td
                      className={cn(
                        'px-1.5 sm:px-2.5 py-2.5 sm:py-3 text-center font-mono font-bold whitespace-nowrap tabular-nums',
                        getAffinityClass(resolved.affinity),
                      )}
                      title={affinityLabel ? t('Affinity: {affinityLabel}', { affinityLabel }) : t('Affinity: 0%')}
                    >
                      {t(affinityLabel ?? '—')}
                    </td>

                    {/* 5. Element / Status & Damage */}
                    <td className="hidden min-[480px]:table-cell px-1.5 sm:px-2.5 py-2.5 sm:py-3 text-center sm:text-left whitespace-nowrap">
                      {resolved.element_type !== 'raw' ? (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-md px-1.5 sm:px-2 py-0.5 text-[11px] font-bold border font-mono tabular-nums',
                            elemCfg.bg,
                            elemCfg.text,
                            elemCfg.border,
                          )}
                          title={`${elemCfg.label}${resolved.element_damage ? ` ${resolved.element_damage}` : ''}`}
                        >
                          <ElementIcon element={resolved.element_type} size={13} />
                          <span>
                            {resolved.element_damage ?? (
                              <span className="hidden md:inline font-sans">{t(elemCfg.label)}</span>
                            )}
                          </span>
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] text-mh-slate-500"
                          title={t('Non-Element')}
                        >
                          <ElementIcon element="raw" size={13} />
                          <span className="hidden md:inline">—</span>
                        </span>
                      )}
                    </td>

                    {/* 6. Sharpness */}
                    <td className="hidden md:table-cell px-1.5 sm:px-2.5 py-2.5 sm:py-3 text-center whitespace-nowrap">
                      {resolved.sharpness && WEAPON_SHARPNESS_ICONS[resolved.sharpness] ? (
                        <img
                          src={WEAPON_SHARPNESS_ICONS[resolved.sharpness]}
                          alt={t(resolved.sharpness)}
                          title={t('{sharpness} sharpness', { sharpness: resolved.sharpness })}
                          className="h-3 w-auto mx-auto"
                        />
                      ) : (
                        <span className="text-mh-slate-600">—</span>
                      )}
                    </td>

                    {/* 7. Grade / Rarity */}
                    <td className="hidden sm:table-cell px-1.5 sm:px-2.5 py-2.5 sm:py-3 text-center whitespace-nowrap">
                      <div className="inline-flex flex-col items-center">
                        <span
                          className={cn('inline-block rounded px-2 py-0.5 text-[10px] font-bold border font-mono', rarityCfg.badge)}
                          title={
                            statsMode === 'max'
                              ? t('Max Grade R{rarity} (Crafts at R{value})', { rarity: resolved.rarity, value: weapon.rarity || 1 })
                              : t('Starts at R{value} (Upgrades to R{value2})', { value: weapon.rarity || 1, value2: weapon.max_rarity || weapon.rarity || 1 })
                          }
                        >
                          {t(rarityCfg.label)}
                        </span>
                        {statsMode === 'max' && (weapon.rarity || 1) < resolved.rarity && (
                          <span className="text-[9px] text-mh-slate-500 font-mono mt-0.5">
                            {t('from R')}{weapon.rarity || 1}
                          </span>
                        )}
                        {statsMode === 'base' && (weapon.max_rarity || 1) > (weapon.rarity || 1) && (
                          <span className="text-[9px] text-mh-slate-500 font-mono mt-0.5">
                            → R{weapon.max_rarity}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* 8. Hunter Challenge Action / Status */}
                    <td className="hidden lg:table-cell px-1.5 sm:px-2.5 py-2.5 sm:py-3 text-center whitespace-nowrap">
                      <span className="inline-flex" onClick={(e) => e.stopPropagation()}>
                        <SendToChallengesButton
                          userId={user?.id}
                          challenge={isTracked ? challenge : null}
                          itemName={displayName}
                          onAdd={() => handleAddChallenge(weapon)}
                          onRemove={challenge ? () => deleteChallenge.mutateAsync(challenge.id) : undefined}
                          onRequireLogin={() => setLoginModalOpen(true)}
                          label={t('Challenge')}
                          trackedLabel="In Challenges"
                          className="rounded-full"
                        />
                      </span>
                    </td>

                    {/* Extra: Crafted Status & Quick Level Selector */}
                    <td className="hidden xl:table-cell px-2 py-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      {isWeaponCrafted && weaponCraftedRarity ? (
                        <select
                          value={weaponCraftedRarity}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (val === 0) {
                              removeWeaponCrafted(weapon.id);
                            } else {
                              setWeaponCrafted(weapon.id, val);
                            }
                          }}
                          className={cn(
                            'rounded px-2 py-0.5 text-[10px] font-bold border font-mono cursor-pointer transition-all focus:outline-none',
                            getRarityBadgeStyle(weaponCraftedRarity).badge,
                          )}
                          title={t('Click to change crafted rarity or uncraft')}
                        >
                          {Array.from(
                            { length: Math.max(1, (weapon.max_rarity || 14) - (weapon.rarity || 1) + 1) },
                            (_, i) => (weapon.rarity || 1) + i,
                          ).map((r) => (
                            <option key={r} value={r} className="bg-mh-slate-900 text-white font-sans">
                              ✓ R{r}{' '}{t('Crafted')}
                            </option>
                          ))}
                          <option value={0} className="bg-mh-slate-900 text-rose-400 font-sans">
                            {t('✕ Uncraft')}
                          </option>
                        </select>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setWeaponCrafted(weapon.id, weapon.rarity || 1)}
                          className="inline-flex items-center gap-1 rounded border border-dashed border-mh-slate-600 bg-mh-slate-800/80 px-2 py-0.5 text-[10px] font-bold text-mh-slate-400 hover:border-mh-gold-400 hover:text-white transition-all shadow-xs"
                          title={t('Click to mark as crafted')}
                        >
                          <Plus size={10} />
                          <span>{t('Craft')}</span>
                        </button>
                      )}
                    </td>

                    {/* Extra: Origin */}
                    <td className="hidden xl:table-cell px-2 py-3 whitespace-nowrap">
                      {monster ? (
                        <span className="text-orange-400 font-bold">{t(monster.name)}</span>
                      ) : (
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[10px] font-semibold border',
                            srcCfg.bg,
                            srcCfg.text,
                            srcCfg.border,
                          )}
                        >
                          {t(srcCfg.label)}
                        </span>
                      )}
                    </td>

                    {/* Extra: Apex effect */}
                    <td className="hidden 2xl:table-cell px-2 py-3 font-semibold text-mh-gold-400 max-w-[160px] break-words">
                      {t(weapon.apex_effect?.name || '—')}
                    </td>

                    {/* 4. Select to Compare & Action */}
                    <td className="py-2.5 sm:py-3 pl-1.5 sm:pl-2.5 pr-2 sm:pr-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleToggleCompare(weapon)}
                          className={cn(
                            'inline-flex items-center justify-center gap-1 rounded-lg p-1.5 sm:px-2.5 sm:py-1 text-xs font-bold transition-all border shadow-xs',
                            isSelected
                              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/20 shadow-md ring-1 ring-amber-400 font-black'
                              : 'bg-mh-slate-800/90 border-mh-slate-700 text-mh-slate-300 hover:bg-mh-slate-750 hover:text-white hover:border-mh-slate-500',
                          )}
                          title={isSelected ? t('Selected for comparison (Click to de-select)') : t('Select to compare')}
                          aria-label={isSelected ? t('De-select weapon from comparison') : t('Select weapon to compare')}
                        >
                          <ArrowLeftRight size={13} className={isSelected ? 'text-slate-950 stroke-[2.5]' : 'text-amber-400'} />
                          <span className="hidden xl:inline">{isSelected ? 'Comparing' : t('Compare')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedWeapon(weapon)}
                          className="hidden md:flex rounded-lg p-1.5 text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white transition-colors"
                          title={t('Inspect weapon')}
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Floating Compare Banner (When 1st Weapon is Selected) ── */}
      {selectedForCompare && !isCompareOpen && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-2xl border border-amber-500/60 bg-mh-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-md animate-fade-in">
          <div className="flex items-center gap-2.5">
            <div className="h-16 w-16 flex items-center justify-center shrink-0 p-0">
              {selectedForCompare.image ? (
                <img
                  src={selectedForCompare.image}
                  alt={t(selectedForCompare.name)}
                  className="h-full w-full object-contain filter drop-shadow"
                />
              ) : (
                <Sword size={26} className="text-mh-gold-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                <span className="truncate">{t(selectedForCompare.name)}</span>
                <span className="font-mono text-[10px] text-amber-400">
                  ({t(getRarityBadgeStyle(selectedForCompare.rarity || 1).label)})
                </span>
              </p>
              <p className="text-[10px] text-mh-slate-400">
                {t('Select a 2nd weapon to compare side-by-side')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedForCompare(null)}
            className="ml-2 rounded-xl border border-mh-slate-700 bg-mh-slate-800 hover:bg-mh-slate-750 px-3 py-1 text-xs font-semibold text-mh-slate-300 hover:text-white transition-colors"
          >
            {t('Cancel')}
          </button>
        </div>
      )}

      {/* ── Weapon Comparison Modal ── */}
      {selectedForCompare && compareTargetWeapon && (
        <WeaponCompareModal
          weapon1={selectedForCompare}
          weapon2={compareTargetWeapon}
          open={isCompareOpen}
          onClose={handleCloseCompare}
          onClearBoth={handleClearCompareAll}
        />
      )}

      {/* ── Inspection & Challenge Modal ── */}
      {selectedWeapon && (
        <WeaponModal
          weapon={selectedWeapon}
          open={Boolean(selectedWeapon)}
          defaultStatsMode={statsMode}
          onClose={() => {
            setSelectedWeapon(null);
            if (searchParams.has('weapon') || searchParams.has('id')) {
              const next = new URLSearchParams(searchParams);
              next.delete('weapon');
              next.delete('id');
              const nextQuery = next.toString();
              navigate(nextQuery ? `?${nextQuery}` : '/challenges/weapons', { replace: true });
            }
          }}
          challenge={getWeaponChallenge(challenges, selectedWeapon.id)}
          onOpenLogin={() => setLoginModalOpen(true)}
          isCrafted={Boolean(selectedWeapon && isCrafted(selectedWeapon.id))}
          craftedRarity={selectedWeapon ? getCraftedRarity(selectedWeapon.id) : null}
          onSetCraftedRarity={setWeaponCrafted}
          onRemoveCrafted={removeWeaponCrafted}
        />
      )}

      {/* ── Login Modal ── */}
      <LoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />
    </div>
  );
}
