// ─────────────────────────────────────────────────────────────
// VisageCardChecker — "Check my Card" page
// Evaluates base effects drop tiers and calculates resketch roll odds.
// ─────────────────────────────────────────────────────────────

import { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from '../../i18n/router';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Sparkles,
  ChevronDown,
  Info,
  AlertTriangle,
  RotateCcw,
  Sliders,
  TrendingUp,
  HelpCircle,
  Plus,
  X,
  User,
  UserX,
  Check,
  ImageDown,
  Dices,
} from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES, type RarityTheme } from '../../config/themes';
import { useAdminVisages } from '../../hooks/useAdminVisages';
import { useVisageCalculatorEngine } from '../../hooks/useVisageCalculatorData';
import {
  type DBVisage,
  type VisageRarity,
  getInkConfig,
  DEFAULT_VISAGE_RARITY,
} from '../../data/schemas/visage';
import VisageIcon from '../../components/visage/VisageIcon';
import { InkIconComponent } from './VisageCard';
import RollChallengeMatchPrompt from './RollChallengeMatchPrompt';
import { cn } from '../../lib/utils';
import { pct, baseTierRarity, type RollRarity } from '../../lib/visageCalc';
import {
  visagePower,
  visagePowerByElement,
  toPowerElement,
  LEVEL_POINTS,
  EFFECT_POINTS,
  POWER_ELEMENTS,
  type ElementName,
  type WearerElement,
} from '../../lib/visagePower';
import { usePublicAdventurers } from '../../hooks/useAdminAdventurers';
import { useUserAdventurerCollection } from '../../hooks/useUserAdventurerCollection';
import { useAuthStore } from '../../store/authStore';
import { type DBAdventurer } from '../../data/schemas/adventurer';
import { solidInkColor } from '../../lib/exportBuildImage';
import type {
  VerdictTone,
  VisageCardImageData,
  VisageExportArtMode,
} from '../../lib/exportVisageCardImage';
import { ExportVisageCardModal } from './ExportVisageCardModal';
import VisageScanModal, { type ScanApply, type ScanResketchOdds } from './VisageScanModal';
import { QualityIconPicker, SelectionModeToggle, MonsterIconPicker } from './VisageCheckerPickers';
import { getBaseVerdict } from '../../lib/visageBaseVerdict';
import BeforeYouInvest from '../../components/visage/BeforeYouInvest';
import BaseVerdictBanner from '../../components/visage/BaseVerdictBanner';
import VisageResketchSimulator from './VisageResketchSimulator';
import VisageVideoImport from './VisageVideoImport';
import { WEIGHT_PRESETS, elementPresetId, elementFromPresetId, elementWeights } from '../../lib/visageWeights';
import CompareBar from '../../components/visage/CompareBar';
import { useCompareStore } from '../../store/visageCompareStore';
import { sameStats, type CardStats } from '../../lib/visageCompare';
import { useMyVisageCards, useSaveVisageCards, useUpdateVisageCard, rowToStats, MY_CARDS_LIMIT } from '../../hooks/useMyVisageCards';
import CardLockToggle from '../../components/visage/CardLockToggle';
import LoginModal from '../../components/auth/LoginModal';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';
import { CoreEffectSeasonNote } from '../../components/visage/CoreEffectSeasonNote';
import { coreEffectTextClass } from '../../lib/visageCoreSeason';

type QualityOption = 'Superior' | 'Epic' | 'Rare';
type SelectionMode = 'monster' | 'ink';

interface BaseRollInput {
  effect: string;
  /** Tier picked from the pool (values change with level, the tier does not). */
  tier: number | '';
}

interface SlotRollInput {
  effect: string;
  value: number | '';
}

/** Every card can show up to 2 base effects; leave one blank if the card only has one. */
const MAX_BASE_SLOTS = 2;
const EMPTY_BASE_ROLLS = (): BaseRollInput[] => [
  { effect: '', tier: '' },
  { effect: '', tier: '' },
];
const EMPTY_SLOTS = (): SlotRollInput[] =>
  Array.from({ length: 5 }, () => ({ effect: '', value: '' as const }));

const RARITY_ORDER: Record<RollRarity, number> = { Rare: 0, Epic: 1, Superior: 2 };

/** Some visages store the flames ink as 'fire'. */
const normInk = (raw: string) => (raw === 'fire' ? 'flames' : raw);

const ADVENTURER_RARITY_SORT: Record<string, number> = { superior: 0, epic: 1, rare: 2 };

const totalShare = (w: Record<string, number>) => Object.values(w).reduce((a, b) => a + (b > 0 ? b : 0), 0);

/** Scale shares so they add up to exactly 100 (largest-remainder rounding). */
function balanceTo100(w: Record<string, number>): Record<string, number> {
  const entries = Object.entries(w).filter(([, v]) => v > 0);
  const total = entries.reduce((a, [, v]) => a + v, 0);
  if (total <= 0) return w;
  const raw = entries.map(([k, v]) => ({ k, exact: (v * 100) / total }));
  const out: Record<string, number> = {};
  raw.forEach((r) => (out[r.k] = Math.floor(r.exact)));
  let left = 100 - Object.values(out).reduce((a, b) => a + b, 0);
  [...raw].sort((x, y) => (y.exact % 1) - (x.exact % 1)).forEach((r) => {
    if (left > 0) {
      out[r.k] += 1;
      left -= 1;
    }
  });
  return out;
}

// ── Cookie Persistence ──
const COOKIE_NAME = 'mho_visage_checker_state';
const COOKIE_VERSION = 3; // v2: base rolls saved by tier; v3: weights saved as % shares
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

interface SavedCheckerState {
  v?: number; // cookie format version
  sm?: SelectionMode; // selection mode
  m?: string; // monsterId
  i?: string; // ink
  q?: QualityOption; // quality
  l?: number; // level
  b?: BaseRollInput[]; // baseRolls
  s?: SlotRollInput[]; // resketchSlots
  p?: string; // preset
  w?: Record<string, number>; // customWeights
  a?: string; // wearer adventurer id ('' = none, base power)
  he?: ElementName | 'None'; // Hunter (Fated Adventurer) weapon element
}

function readCheckerCookie(): SavedCheckerState | null {
  try {
    const match = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE_NAME}=`));
    if (!match) return null;
    const parsed = JSON.parse(decodeURIComponent(match.slice(COOKIE_NAME.length + 1))) as SavedCheckerState;
    // v1 cookies stored base rolls by value, which can't be mapped back to a tier reliably — drop them.
    if (!parsed.v || parsed.v < 2) delete parsed.b;
    // Before v3 weights were per-unit multipliers; fall back to the saved preset's shares.
    if (!parsed.v || parsed.v < 3) delete parsed.w;
    if (parsed.b && (!Array.isArray(parsed.b) || parsed.b.some((r) => !r || !('tier' in r)))) delete parsed.b;
    if (parsed.s && (!Array.isArray(parsed.s) || parsed.s.length !== 5)) delete parsed.s;
    return parsed;
  } catch {
    return null;
  }
}

function writeCheckerCookie(data: SavedCheckerState) {
  try {
    const serialized = encodeURIComponent(JSON.stringify(data));
    document.cookie = `${COOKIE_NAME}=${serialized}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Lax`;
  } catch (err) {
    console.warn('Could not write visage checker cookie', err);
  }
}

function clearCheckerCookie() {
  document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

// ── Consumable Icons ──
export const BRUSH_CONFIG = {
  Superior: {
    name: 'Radiant Brush',
    icon: '/images/comsume/ItemIcon_TalismanInfusion_Gold.png',
  },
  Epic: {
    name: 'Unusual Brush',
    icon: '/images/comsume/ItemIcon_TalismanInfusion_Purple.png',
  },
  Rare: {
    name: 'Pure Brush',
    icon: '/images/comsume/ItemIcon_TalismanInfusion_Blue.png',
  },
} as const;

export const ZENNY_ICON = '/images/comsume/CurrencyIcon_Silver_01.png';

export function getRarityTheme(rarity: RollRarity | null | undefined) {
  switch (rarity) {
    case 'Superior':
      return {
        border: 'border-amber-500/60 hover:border-amber-400',
        bg: 'bg-amber-500/10',
        glow: 'shadow-[0_0_15px_rgba(245,158,11,0.22)]',
        text: 'text-amber-300',
        badge: 'bg-amber-400 text-slate-950 font-bold border border-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.5)]',
      };
    case 'Epic':
      return {
        border: 'border-purple-500/60 hover:border-purple-400',
        bg: 'bg-purple-500/10',
        glow: 'shadow-[0_0_15px_rgba(168,85,247,0.22)]',
        text: 'text-purple-300',
        badge: 'bg-purple-500/30 text-purple-200 border border-purple-400/50 font-bold',
      };
    case 'Rare':
      return {
        border: 'border-sky-500/60 hover:border-sky-400',
        bg: 'bg-sky-500/10',
        glow: 'shadow-[0_0_15px_rgba(56,189,248,0.22)]',
        text: 'text-sky-300',
        badge: 'bg-sky-500/30 text-sky-200 border border-sky-400/50 font-bold',
      };
    default:
      return {
        border: 'border-white/10 hover:border-white/20',
        bg: 'bg-white/5',
        glow: '',
        text: 'text-mh-slate-400',
        badge: 'bg-white/10 text-mh-slate-400',
      };
  }
}

export function getSectionThemeStyles(theme: RarityTheme | string | undefined) {
  switch (theme) {
    case 'epic':
      return {
        badgeBorder: 'border-purple-500/50',
        badgeBg: 'bg-purple-500/15',
        labelColor: 'text-purple-300',
        glow: 'shadow-[0_0_12px_rgba(168,85,247,0.25)]',
      };
    case 'superior':
      return {
        badgeBorder: 'border-amber-400/50',
        badgeBg: 'bg-amber-400/15',
        labelColor: 'text-amber-300',
        glow: 'shadow-[0_0_12px_rgba(251,191,36,0.25)]',
      };
    case 'fine':
      return {
        badgeBorder: 'border-emerald-500/50',
        badgeBg: 'bg-emerald-500/15',
        labelColor: 'text-emerald-300',
        glow: 'shadow-[0_0_12px_rgba(16,185,129,0.25)]',
      };
    case 'standard':
      return {
        badgeBorder: 'border-yellow-400/50',
        badgeBg: 'bg-yellow-400/15',
        labelColor: 'text-yellow-300',
        glow: 'shadow-[0_0_12px_rgba(250,204,21,0.25)]',
      };
    case 'rare':
    default:
      return {
        badgeBorder: 'border-sky-400/50',
        badgeBg: 'bg-sky-400/15',
        labelColor: 'text-sky-300',
        glow: 'shadow-[0_0_12px_rgba(56,189,248,0.25)]',
      };
  }
}

export default function VisageCardChecker() {
  const tx = useT();
  const { data: dbVisages = [], isLoading: isLoadingVisages } = useAdminVisages({
    isActive: true,
    showSpoilers: true,
  });

  const { calc, baseEffects, resketchDataset, isLoading: isLoadingCalc } = useVisageCalculatorEngine();

  // Load initial cookie once
  const initialCookie = useMemo(() => readCheckerCookie(), []);

  // Selection states
  const [selectionMode, setSelectionMode] = useState<SelectionMode>(initialCookie?.sm || 'monster');
  const [selectedMonsterId, setSelectedMonsterId] = useState<string>(initialCookie?.m || '');
  const [selectedInk, setSelectedInk] = useState<string>(initialCookie?.i || '');
  const [cardQuality, setCardQuality] = useState<QualityOption>(initialCookie?.q || msg('Superior'));
  const [cardLevel, setCardLevel] = useState<number>(initialCookie?.l ?? 1);

  // Selected base rolls (by tier)
  const [baseRolls, setBaseRolls] = useState<BaseRollInput[]>(initialCookie?.b || EMPTY_BASE_ROLLS());

  // Selected 5 resketch slots
  const [resketchSlots, setResketchSlots] = useState<SlotRollInput[]>(initialCookie?.s || EMPTY_SLOTS());

  // Weight customization
  const [activePreset, setActivePreset] = useState<string>(initialCookie?.p || 'physical');
  const [customWeights, setCustomWeights] = useState<Record<string, number>>(
    initialCookie?.w ||
      WEIGHT_PRESETS.find((p) => p.id === initialCookie?.p)?.weights ||
      WEIGHT_PRESETS[0].weights,
  );
  const [showWeightSliders, setShowWeightSliders] = useState<boolean>(false);

  // Who wears the card (for Power): '' = nobody picked, so Power is the base score with no element match
  const [wearerId, setWearerId] = useState<string>(initialCookie?.a || '');
  const [hunterElement, setHunterElement] = useState<ElementName | 'None'>(initialCookie?.he || 'None');

  // UI & Theme states
  const galleryTheme = useUIStore(
    (s) => s.sectionThemes['/gallery'] ?? DEFAULT_SECTION_THEMES['/gallery'] ?? 'rare',
  );
  const galleryThemeStyle = useMemo(() => getSectionThemeStyles(galleryTheme), [galleryTheme]);
  const [showBasePoolOverride, setShowBasePoolOverride] = useState<boolean | null>(null);
  const [showAdventurerPicker, setShowAdventurerPicker] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showScanModal, setShowScanModal] = useState<boolean>(false);
  const [showVideoImport, setShowVideoImport] = useState<boolean>(false);
  const [simResetSignal, setSimResetSignal] = useState<number>(0);
  const [flashedSlots, setFlashedSlots] = useState<number[]>([]);
  const [isSimHighlighted, setIsSimHighlighted] = useState<boolean>(false);
  const flashTimerRef = useRef<number | null>(null);
  const simHighlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (simHighlightTimerRef.current !== null) window.clearTimeout(simHighlightTimerRef.current);
    };
  }, []);
  // Page description in the header, hidden / shown like the other pages (remembered on this device)
  const [introHidden, setIntroHidden] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('visage-check-intro-hidden');
      if (saved !== null) return saved === '1';
      // No choice yet: phones start with it hidden to keep the header short
      return window.innerWidth < 768;
    } catch {
      return false;
    }
  });
  const toggleIntro = () => {
    setIntroHidden((prev) => {
      try {
        localStorage.setItem('visage-check-intro-hidden', prev ? '0' : '1');
      } catch {
        /* storage blocked: still toggles for this visit */
      }
      return !prev;
    });
  };

  // Card Selection "Show details": labels and names; hidden = icons only (remembered on this device)
  const [showDetails, setShowDetails] = useState<boolean>(() => {
    try {
      return localStorage.getItem('visage-check-details') !== '0';
    } catch {
      return true;
    }
  });
  const toggleDetails = () => {
    setShowDetails((prev) => {
      try {
        localStorage.setItem('visage-check-details', prev ? '0' : '1');
      } catch {
        /* storage blocked: still toggles for this visit */
      }
      return !prev;
    });
  };
  const adventurerPickerRef = useRef<HTMLDivElement>(null);

  // Close adventurer picker on outside click / escape
  useEffect(() => {
    if (!showAdventurerPicker) return;
    const handleDown = (e: MouseEvent | TouchEvent) => {
      if (adventurerPickerRef.current && !adventurerPickerRef.current.contains(e.target as Node)) {
        setShowAdventurerPicker(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAdventurerPicker(false);
    };
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('touchstart', handleDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('touchstart', handleDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [showAdventurerPicker]);

  // Ensure #app-root, body, and html use overflow-x: clip so position: sticky floats properly on scroll
  useEffect(() => {
    const root = document.getElementById('app-root');
    if (root) root.style.overflowX = 'clip';
    document.body.style.overflowX = 'clip';
    document.documentElement.style.overflowX = 'clip';
  }, []);

  // Floating header minimized state when scrolled
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Persist state changes to cookie
  useEffect(() => {
    if (!selectedMonsterId) return;
    writeCheckerCookie({
      v: COOKIE_VERSION,
      sm: selectionMode,
      m: selectedMonsterId,
      i: selectedInk,
      q: cardQuality,
      l: cardLevel,
      b: baseRolls,
      s: resketchSlots,
      p: activePreset,
      w: customWeights,
      a: wearerId,
      he: hunterElement,
    });
  }, [
    selectionMode,
    selectedMonsterId,
    selectedInk,
    cardQuality,
    cardLevel,
    baseRolls,
    resketchSlots,
    activePreset,
    customWeights,
    wearerId,
    hunterElement,
  ]);

  // ── Adventurers (who wears the card) ──
  const showSpoilers = useAuthStore((st) => Boolean(st.profile?.show_spoilers));
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers });
  const { isRecruited } = useUserAdventurerCollection();

  /** Owned first, then not owned; within each: Fated Adventurer, SSR, SR, Rare, then A–Z. */
  const adventurerGroups = useMemo(() => {
    const list = adventurers.filter((a) => a.status !== 'not_in_game');
    const sortFn = (a: DBAdventurer, b: DBAdventurer) =>
      Number(b.is_default) - Number(a.is_default) ||
      (ADVENTURER_RARITY_SORT[a.rarity ?? ''] ?? 3) - (ADVENTURER_RARITY_SORT[b.rarity ?? ''] ?? 3) ||
      a.name.localeCompare(b.name);
    return {
      owned: list.filter((a) => isRecruited(a)).sort(sortFn),
      notOwned: list.filter((a) => !isRecruited(a)).sort(sortFn),
    };
  }, [adventurers, isRecruited]);

  const wearer = useMemo(() => adventurers.find((a) => a.id === wearerId) ?? null, [adventurers, wearerId]);
  const wearerIsHunter = Boolean(wearer?.is_default);
  /** Element used for Power: null = base score (no adventurer picked, or no element). */
  const wearerElement: WearerElement = !wearer
    ? null
    : wearerIsHunter
      ? null
      : toPowerElement(wearer.element_specialization);
  const wearerLabel = !wearer
    ? msg('No adventurer: base power')
    : wearerIsHunter
      ? 'Fated Adventurer (your Hunter)'
      : `${wearer.name}${wearerElement ? ` · ${wearerElement}` : ''}`;

  const handleWearerChange = (id: string) => {
    setWearerId(id);
    const adv = adventurers.find((a) => a.id === id);
    if (!adv) return; // back to base power; weights stay as they are
    if (adv.is_default) {
      // The player's own Hunter: element and stats depend on their weapon, so let them set the weights
      setShowWeightSliders(true);
      return;
    }
    const el = toPowerElement(adv.element_specialization);
    if (el) {
      setActivePreset(elementPresetId(el));
      setCustomWeights(elementWeights(el));
    }
  };


  // Pick a default card when nothing is selected, or when a saved card no longer exists
  useEffect(() => {
    if (dbVisages.length === 0) return;
    const existing = selectedMonsterId ? dbVisages.find((v) => v.id === selectedMonsterId) : undefined;
    if (existing) {
      // Keep the ink valid for the restored card
      const inks = existing.ink_types.map(normInk);
      if (inks.length > 0 && !inks.includes(selectedInk)) setSelectedInk(inks[0]);
      return;
    }
    const defaultCard = dbVisages.find((v) => v.name.includes('Great Jagras')) || dbVisages[0];
    if (defaultCard) {
      setSelectedMonsterId(defaultCard.id);
      setSelectedInk(normInk(defaultCard.ink_types[0] || 'flames'));
      setBaseRolls(EMPTY_BASE_ROLLS());
    }
  }, [dbVisages, selectedMonsterId, selectedInk]);

  const currentCard: DBVisage | undefined = useMemo(() => {
    return dbVisages.find((v) => v.id === selectedMonsterId);
  }, [dbVisages, selectedMonsterId]);

  // All inks across every visage (for the "By Ink" flow)
  const allInks = useMemo(() => {
    const set = new Set<string>();
    dbVisages.forEach((v) => v.ink_types.forEach((ink) => set.add(normInk(ink))));
    return Array.from(set).sort((a, b) => getInkConfig(a).shortName.localeCompare(getInkConfig(b).shortName));
  }, [dbVisages]);

  // Monsters shown in the dropdown — filtered by ink in "By Ink" mode
  const monsterOptions = useMemo(() => {
    if (selectionMode !== 'ink' || !selectedInk) return dbVisages;
    return dbVisages.filter((v) => v.ink_types.map(normInk).includes(selectedInk));
  }, [dbVisages, selectionMode, selectedInk]);

  const getPoolId = (card: DBVisage | undefined, q: QualityOption) =>
    card?.base_effect_pools?.[q.toLowerCase() as 'rare' | 'epic' | 'superior'];

  // Determine effective base pool ID
  const effectiveBasePoolId = useMemo(() => getPoolId(currentCard, cardQuality), [currentCard, cardQuality]);

  // Load the base pool definitions for this card and quality
  const currentBasePool = useMemo(() => {
    if (!effectiveBasePoolId || baseEffects.length === 0) return null;
    return baseEffects.find((p) => p.pool_id === effectiveBasePoolId) || null;
  }, [effectiveBasePoolId, baseEffects]);

  // Resketch data for current quality
  const currentQualityResketch = useMemo(() => {
    return resketchDataset[cardQuality] || null;
  }, [resketchDataset, cardQuality]);

  const maxBaseSlots = MAX_BASE_SLOTS;

  // Number of unlocked resketch slots according to card level
  const unlockedResketchCount = useMemo(() => {
    if (cardLevel < 2) return 0;
    if (cardLevel < 4) return 1;
    if (cardLevel < 6) return 2;
    if (cardLevel < 8) return 3;
    if (cardLevel < 10) return 4;
    return 5;
  }, [cardLevel]);

  // Change card. In "By Ink" mode keep the chosen ink if the new card has it.
  const handleMonsterChange = (newId: string) => {
    setSelectedMonsterId(newId);
    const card = dbVisages.find((v) => v.id === newId);
    if (card && card.ink_types.length > 0) {
      const inks = card.ink_types.map(normInk);
      if (!(selectionMode === 'ink' && inks.includes(selectedInk))) setSelectedInk(inks[0]);
    }
    // Base pool can differ between monsters
    const oldPool = getPoolId(currentCard, cardQuality);
    if (getPoolId(card, cardQuality) !== oldPool) setBaseRolls(EMPTY_BASE_ROLLS());
  };

  // Links from a Hunter's Challenge (?card=<visage id>&ink=<ink>) open with that card and ink picked
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const cardParam = searchParams.get('card');
    if (!cardParam || dbVisages.length === 0) return;
    const card = dbVisages.find((v) => v.id === cardParam);
    if (card) {
      // Monster → Ink view, with the challenge's ink picked when we know it (e.g. Ink of Fire)
      setSelectionMode('monster');
      handleMonsterChange(card.id);
      const inks = card.ink_types.map(normInk);
      const ink = normInk(searchParams.get('ink') || '');
      if (ink && inks.includes(ink)) setSelectedInk(ink);
    }
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('card');
      next.delete('ink');
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVisages, searchParams]);

  // "By Ink" flow: pick ink first, then the monster list narrows to cards with that ink
  const handleInkPick = (ink: string) => {
    setSelectedInk(ink);
    if (selectionMode === 'ink' && currentCard && !currentCard.ink_types.map(normInk).includes(ink)) {
      const first = dbVisages.find((v) => v.ink_types.map(normInk).includes(ink));
      if (first) {
        setSelectedMonsterId(first.id);
        if (getPoolId(first, cardQuality) !== effectiveBasePoolId) setBaseRolls(EMPTY_BASE_ROLLS());
      }
    }
  };

  // Changing rarity changes both pools: keep only entries that still exist in the new pools
  const handleQualityChange = (q: QualityOption) => {
    if (q === cardQuality) return;
    setCardQuality(q);
    setSimResetSignal((n) => n + 1);

    const newResketch = resketchDataset[q];
    setResketchSlots((prev) =>
      prev.map((slot) => {
        if (!slot.effect || slot.value === '' || !newResketch) return slot;
        const valid = newResketch.pool.some(
          (p) => p.effect === slot.effect && p.values.some((v) => Math.abs(parseFloat(v) - (slot.value as number)) < 1e-4),
        );
        return valid ? slot : { effect: slot.effect, value: '' };
      }),
    );

    const newPool = baseEffects.find((p) => p.pool_id === getPoolId(currentCard, q));
    setBaseRolls((prev) =>
      prev.map((roll) => {
        if (!roll.effect) return roll;
        if (!newPool || !newPool.effects.some((e) => e.effect === roll.effect)) return { effect: '', tier: '' };
        if (roll.tier !== '' && !newPool.effects.some((e) => e.effect === roll.effect && e.tier === roll.tier)) {
          return { effect: roll.effect, tier: '' };
        }
        return roll;
      }),
    );
  };

  const handleApplyPreset = (presetId: string) => {
    setActivePreset(presetId);
    const found = WEIGHT_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setCustomWeights(found.weights);
    }
  };

  // Quick-add an effect (and optional tier) from the pool table into the first empty base slot
  const handleAddBaseEffect = (effName: string, tier?: number) => {
    // Look for the first empty slot within maxBaseSlots
    const emptyIdx = baseRolls.slice(0, maxBaseSlots).findIndex((r) => !r || !r.effect);

    if (emptyIdx !== -1) {
      let chosenTier: number | '' = tier !== undefined ? tier : '';
      if (chosenTier === '' && currentBasePool) {
        const matchingEntries = currentBasePool.effects.filter((e) => e.effect === effName);
        if (matchingEntries.length === 1) {
          chosenTier = matchingEntries[0].tier;
        }
      }
      const next = [...baseRolls];
      next[emptyIdx] = { effect: effName, tier: chosenTier };
      setBaseRolls(next);
      return;
    }

    // If all slots are filled, but an existing slot matches effName and has no tier, set its tier
    if (tier !== undefined) {
      const unfilledTierIdx = baseRolls
        .slice(0, maxBaseSlots)
        .findIndex((r) => r && r.effect === effName && (r.tier === '' || r.tier === undefined));
      if (unfilledTierIdx !== -1) {
        const next = [...baseRolls];
        next[unfilledTierIdx] = { ...next[unfilledTierIdx], tier };
        setBaseRolls(next);
      }
    }
  };

  // Base effects evaluation via calc (by tier, so values follow the card level)
  const evaluatedBase = useMemo(() => {
    if (!calc || !effectiveBasePoolId) return [];
    return baseRolls.slice(0, maxBaseSlots).map((roll) => {
      if (!roll.effect || roll.tier === '') return null;
      return calc.baseByTier(effectiveBasePoolId, roll.effect, roll.tier, cardLevel);
    });
  }, [calc, effectiveBasePoolId, baseRolls, maxBaseSlots, cardLevel]);

  const filledBase = useMemo(
    () => evaluatedBase.filter((b): b is NonNullable<typeof b> => Boolean(b)),
    [evaluatedBase],
  );

  const areBaseSlotsLoaded = filledBase.length >= maxBaseSlots;
  const isBasePoolVisible = showBasePoolOverride !== null ? showBasePoolOverride : !areBaseSlotsLoaded;

  const baseVerdict = useMemo(
    () => getBaseVerdict(filledBase, BRUSH_CONFIG[cardQuality].name),
    [filledBase, cardQuality],
  );

  // Filled resketch slots (only the unlocked ones count)
  const filledSlotCount = useMemo(
    () => resketchSlots.slice(0, unlockedResketchCount).filter((s) => s.effect && s.value !== '').length,
    [resketchSlots, unlockedResketchCount],
  );
  const allSlotsFilled = unlockedResketchCount > 0 && filledSlotCount === unlockedResketchCount;

  // Best possible value of each stat at this card rarity (a 100% roll)
  const statMax = useMemo(() => {
    const m: Record<string, number> = {};
    currentQualityResketch?.pool.forEach((p) =>
      p.values.forEach((v) => {
        const n = parseFloat(v);
        if (!(m[p.effect] >= n)) m[p.effect] = n;
      }),
    );
    return m;
  }, [currentQualityResketch]);

  /**
   * Convert % shares into per-point multipliers so the card score runs 0–100:
   * slot points = (value / best value) × (share / largest share) × (100 / unlocked slots).
   * A perfect card (every slot the best roll of your top stat) scores 100.
   */
  const scoreWeights = useMemo(() => {
    const n = Math.max(1, unlockedResketchCount);
    const maxShare = Math.max(0, ...Object.values(customWeights));
    const w: Record<string, number> = {};
    if (maxShare <= 0) return w;
    for (const [eff, share] of Object.entries(customWeights)) {
      if (share > 0 && statMax[eff] > 0) w[eff] = (100 * share) / (maxShare * statMax[eff] * n);
    }
    return w;
  }, [customWeights, statMax, unlockedResketchCount]);

  const isCustomWeights = activePreset === 'custom';
  const activePresetElement = elementFromPresetId(activePreset);
  const activePresetLabel = activePresetElement
    ? `${activePresetElement} adventurer`
    : WEIGHT_PRESETS.find((p) => p.id === activePreset)?.label;

  // Resketch analysis calculation
  const resketchAnalysis = useMemo(() => {
    if (!calc || unlockedResketchCount === 0 || filledSlotCount === 0) return null;
    if (Object.keys(scoreWeights).length === 0) return null; // no stat has a share yet
    const slots = resketchSlots
      .slice(0, unlockedResketchCount)
      .filter((s) => s.effect && s.value !== '')
      .map((s) => ({ effect: s.effect, value: s.value as number }));

    return calc.analyseCard({
      quality: cardQuality,
      level: cardLevel,
      // A resketch rerolls every unlocked slot, so compare against a full set of that size.
      unlockedSlots: unlockedResketchCount,
      slots,
      weights: scoreWeights,
    });
  }, [calc, cardQuality, cardLevel, resketchSlots, unlockedResketchCount, filledSlotCount, scoreWeights]);

  // List of distinct effects in resketch pool for the current quality
  const possibleResketchEffects = useMemo(() => {
    if (!currentQualityResketch) return [];
    return Array.from(new Set(currentQualityResketch.pool.map((p) => p.effect)));
  }, [currentQualityResketch]);

  // Helper to get available values for a chosen effect
  const getValuesForEffect = (effectName: string) => {
    if (!currentQualityResketch || !effectName) return [];
    const entries = currentQualityResketch.pool.filter((p) => p.effect === effectName);
    const seen = new Set<string>();
    const vals: Array<{ value: number; rollQuality: string; raw: string }> = [];
    entries.forEach((e) => {
      e.values.forEach((v) => {
        const key = `${e.roll_quality}:${v}`;
        if (seen.has(key)) return; // some pools repeat a value (e.g. Defense 6/6/6)
        seen.add(key);
        vals.push({
          value: parseFloat(v.replace('%', '')),
          rollQuality: e.roll_quality,
          raw: v,
        });
      });
    });
    return vals.sort((a, b) => a.value - b.value);
  };

  // Determine roll quality for a specific resketch slot
  const getSlotRollQuality = (effect: string, value: number | ''): RollRarity | null => {
    if (!effect || value === '' || !currentQualityResketch) return null;
    const entries = currentQualityResketch.pool.filter((p) => p.effect === effect);
    for (const entry of entries) {
      for (const v of entry.values) {
        if (Math.abs(parseFloat(v.replace('%', '')) - (value as number)) < 1e-4) {
          return entry.roll_quality as RollRarity;
        }
      }
    }
    return null;
  };

  // Overall live card score rating and rank
  const cardRating = useMemo(() => {
    if (resketchAnalysis) {
      const betterThan = resketchAnalysis.currentSetIsBetterThan;
      // Rank purely on the weighted score's percentile, so stats you don't value can't inflate it.
      const rank: RollRarity = betterThan >= 0.85 ? msg('Superior') : betterThan >= 0.45 ? msg('Epic') : msg('Rare');
      const percentileTop = Math.max(0.1, 100 - betterThan * 100).toFixed(1);

      return {
        rank: rank as RollRarity | 'Unranked',
        scoreDisplay: `${resketchAnalysis.currentScore.toFixed(1)} / 100`,
        subText: allSlotsFilled
          ? `Top ${percentileTop}%`
          : `${filledSlotCount}/${unlockedResketchCount} slots · minimum`,
        theme: getRarityTheme(rank),
      };
    }

    if (filledBase.length > 0) {
      const rarities = filledBase.map((b) => baseTierRarity(b.tier, b.maxTier));
      // A card's base is only as good as its weakest roll
      const rank = rarities.reduce((lo, r) => (RARITY_ORDER[r] < RARITY_ORDER[lo] ? r : lo), rarities[0]);
      const fixed = filledBase.every((b) => b.maxTier <= 1);
      return {
        rank: rank as RollRarity | 'Unranked',
        scoreDisplay: 'Base only',
        subText: fixed ? 'Fixed elder base' : filledBase.map((b) => `T${b.tier}/${b.maxTier}`).join(' + '),
        theme: getRarityTheme(rank),
      };
    }

    return {
      rank: msg('Unranked') as RollRarity | 'Unranked',
      scoreDisplay: '—',
      subText: msg('Enter rolls below'),
      theme: getRarityTheme(null),
    };
  }, [resketchAnalysis, filledBase, allSlotsFilled, filledSlotCount, unlockedResketchCount]);

  // Cost per resketch for current quality & unlocked slots
  const currentCost = useMemo(() => {
    if (!calc || unlockedResketchCount === 0) {
      return { item: BRUSH_CONFIG[cardQuality].name, count: 2, zenny: 16000 };
    }
    return calc.costPerResketch(cardQuality, unlockedResketchCount);
  }, [calc, cardQuality, unlockedResketchCount]);

  // Clear all inputs and cookie
  /**
   * Resketch odds for a scanned card (its own quality and level, with the current stat
   * weights), shown on the scan summary before the checker is filled.
   */
  const analyseScan = (scan: ScanApply): ScanResketchOdds | null => {
    if (!calc || !scan.level || scan.slots.length === 0) return null;
    const lvl = scan.level;
    const unlocked = lvl < 2 ? 0 : lvl < 4 ? 1 : lvl < 6 ? 2 : lvl < 8 ? 3 : lvl < 10 ? 4 : 5;
    if (unlocked === 0) return null;
    const max: Record<string, number> = {};
    resketchDataset[scan.quality]?.pool.forEach((p) =>
      p.values.forEach((v) => {
        const n = parseFloat(v);
        if (!(max[p.effect] >= n)) max[p.effect] = n;
      }),
    );
    const top = Math.max(0, ...Object.values(customWeights));
    if (top <= 0) return null;
    const weights: Record<string, number> = {};
    for (const [eff, share] of Object.entries(customWeights)) {
      if (share > 0 && max[eff] > 0) weights[eff] = (100 * share) / (top * max[eff] * unlocked);
    }
    if (Object.keys(weights).length === 0) return null;
    const r = calc.analyseCard({
      quality: scan.quality,
      level: lvl,
      unlockedSlots: unlocked,
      slots: scan.slots.slice(0, unlocked),
      weights,
    });
    return {
      chanceBetter: r.chanceBetterPerResketch,
      attempts: r.expectedResketches,
      brush: BRUSH_CONFIG[scan.quality].name,
      weightsLabel: activePresetLabel ?? 'your stat weights',
    };
  };

  /** Fill the checker with a card read from a screenshot */
  const applyScan = (scan: ScanApply) => {
    setSelectedMonsterId(scan.card.id);
    setSelectedInk(normInk(scan.ink || scan.card.ink_types[0] || 'flames'));
    setCardQuality(scan.quality);
    if (scan.level) setCardLevel(scan.level);
    setBaseRolls(
      Array.from({ length: MAX_BASE_SLOTS }, (_, i) =>
        scan.base[i] ? { effect: scan.base[i].effect, tier: scan.base[i].tier } : { effect: '', tier: '' as const },
      ),
    );
    setResketchSlots(
      Array.from({ length: 5 }, (_, i) =>
        scan.slots[i] ? { effect: scan.slots[i].effect, value: scan.slots[i].value } : { effect: '', value: '' as const },
      ),
    );
    setSimResetSignal((n) => n + 1);
  };

  // A card opened from the Compare page or My Cards (router state: { loadCard, savedId? }).
  // With savedId it's a card from My Cards: Save then offers to update it instead of adding a copy.
  const location = useLocation();
  const navigate = useNavigate();
  const [editingSaved, setEditingSaved] = useState<{ savedId: string; visageId: string; ink: string } | null>(null);
  useEffect(() => {
    const state = location.state as { loadCard?: CardStats; savedId?: string } | null;
    const st = state?.loadCard;
    if (!st || dbVisages.length === 0) return;
    const card = dbVisages.find((v) => v.id === st.visageId);
    setEditingSaved(card && state?.savedId ? { savedId: state.savedId, visageId: card.id, ink: normInk(st.ink) } : null);
    if (card) {
      setSelectionMode('monster');
      applyScan({
        card,
        ink: st.ink,
        quality: st.quality,
        level: st.level,
        base: st.base.map((b) => ({ effect: b.effect, tier: b.tier ?? '' })),
        slots: st.slots,
      });
    }
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVisages, location.state]);

  // "Compare" / "Save": this card as entered, into the compare list or My Cards
  const addToCompare = useCompareStore((st) => st.add);
  const user = useAuthStore((st) => st.user);
  const { data: myCards = [] } = useMyVisageCards();
  const saveCards = useSaveVisageCards();
  const [loginOpen, setLoginOpen] = useState(false);
  /** The note that pops up under the title-bar buttons */
  const [toolNote, setToolNote] = useState<{ text: string; ok: boolean; to?: string; linkText?: string } | null>(null);
  const toolNoteTimer = useRef<number | null>(null);
  const showToolNote = (note: { text: string; ok: boolean; to?: string; linkText?: string }) => {
    setToolNote(note);
    if (toolNoteTimer.current !== null) window.clearTimeout(toolNoteTimer.current);
    toolNoteTimer.current = window.setTimeout(() => setToolNote(null), 3500);
  };
  const checkerHasStats =
    cardQuality === 'Superior' &&
    (baseRolls.slice(0, MAX_BASE_SLOTS).some((r) => r?.effect && r.tier !== '') ||
    resketchSlots.slice(0, unlockedResketchCount).some((sl) => sl.effect && sl.value !== ''));
  /** Both base effects picked, each with its tier: enough to save the card */
  const baseComplete = baseRolls.slice(0, MAX_BASE_SLOTS).every((r) => r?.effect && r.tier !== '');
  const canSaveToMyCards = Boolean(currentCard) && cardQuality === 'Superior' && baseComplete;

  const buildCheckerStats = (): CardStats | null =>
    currentCard
      ? {
          visageId: currentCard.id,
          ink: currentCard.ink_types.find((i) => normInk(i) === selectedInk) ?? selectedInk,
          quality: cardQuality,
          level: cardLevel,
          base: baseRolls
            .slice(0, MAX_BASE_SLOTS)
            .filter((r) => r?.effect)
            .map((r) => ({ effect: r.effect, tier: r.tier === '' ? null : r.tier })),
          slots: resketchSlots
            .slice(0, unlockedResketchCount)
            .filter((sl) => sl.effect && sl.value !== '')
            .map((sl) => ({ effect: sl.effect, value: sl.value as number })),
        }
      : null;

  const handleAddToCompare = () => {
    const stats = checkerHasStats ? buildCheckerStats() : null;
    if (!stats) return;
    const res = addToCompare([{ source: 'checker', stats }]);
    showToolNote({
      text: res.added.length ? 'Added to your compare list' : res.duplicates ? 'Already in your compare list' : 'Your compare list is full',
      ok: res.added.length > 0 || res.duplicates > 0,
      to: '/gallery/compare',
      linkText: 'Open',
    });
  };

  /** The saved card being edited, while the same card and ink are still picked */
  const editingRow =
    editingSaved && currentCard?.id === editingSaved.visageId && selectedInk === editingSaved.ink
      ? myCards.find((r) => r.id === editingSaved.savedId) ?? null
      : null;
  const updateCard = useUpdateVisageCard();
  const updateCompareCopy = useCompareStore((st) => st.updateSavedStats);
  /** "Update the saved card, or save a new copy?" */
  const [savePrompt, setSavePrompt] = useState(false);

  /** Put the changes into the saved card instead of adding a copy */
  const handleUpdateSaved = async () => {
    setSavePrompt(false);
    const stats = canSaveToMyCards ? buildCheckerStats() : null;
    if (!stats || !editingRow) return;
    if (sameStats(rowToStats(editingRow), stats)) {
      showToolNote({ text: 'No changes to save: it’s the same as in My Cards', ok: true, to: '/gallery/my-cards', linkText: 'Open' });
      return;
    }
    try {
      await updateCard.mutateAsync({
        id: editingRow.id,
        patch: { ink_type: stats.ink, level: stats.level, base: stats.base, slots: stats.slots },
      });
      updateCompareCopy(editingRow.id, stats);
      showToolNote({ text: 'Updated in My Cards', ok: true, to: '/gallery/my-cards', linkText: 'Open' });
    } catch (err) {
      showToolNote({ text: err instanceof Error ? err.message : 'Couldn’t update the card', ok: false });
    }
  };

  /** Save this card, as entered, to My Cards (signed in). `asNew`: skip the "update it?" question */
  const handleSaveToMyCards = async (asNew = false) => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    const stats = canSaveToMyCards ? buildCheckerStats() : null;
    if (!stats) return;
    if (editingRow && !asNew) {
      setSavePrompt(true);
      return;
    }
    setSavePrompt(false);
    if (myCards.some((row) => sameStats(rowToStats(row), stats))) {
      showToolNote({ text: 'Already in My Cards with these rolls', ok: true, to: '/gallery/my-cards', linkText: 'Open' });
      return;
    }
    if (myCards.length >= MY_CARDS_LIMIT) {
      showToolNote({ text: `My Cards is full (${MY_CARDS_LIMIT})`, ok: false, to: '/gallery/my-cards', linkText: 'Open' });
      return;
    }
    try {
      await saveCards.mutateAsync([stats]);
      showToolNote({ text: `Saved to My Cards (${myCards.length + 1} / ${MY_CARDS_LIMIT})`, ok: true, to: '/gallery/my-cards', linkText: 'Open' });
    } catch (err) {
      showToolNote({ text: err instanceof Error ? err.message : 'Couldn’t save this card', ok: false });
    }
  };

  const handleSimApplyLevelAndSlots = (
    nextLevel: number,
    nextSlots: SlotRollInput[],
    flashIndices?: number[],
  ) => {
    setCardLevel(nextLevel);
    setResketchSlots(nextSlots);
    if (flashIndices && flashIndices.length > 0) {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      setFlashedSlots(flashIndices);
      flashTimerRef.current = window.setTimeout(() => {
        setFlashedSlots([]);
        flashTimerRef.current = null;
      }, 650);
    }
  };

  const handleClearAll = () => {
    setEditingSaved(null);
    setSavePrompt(false);
    clearCheckerCookie();
    setBaseRolls(EMPTY_BASE_ROLLS());
    setResketchSlots(EMPTY_SLOTS());
    setCardLevel(1);
    setCardQuality(msg('Superior'));
    setActivePreset('physical');
    const found = WEIGHT_PRESETS.find((p) => p.id === 'physical');
    if (found) {
      setCustomWeights(found.weights);
    }
    setWearerId('');
    setHunterElement('None');
    setFlashedSlots([]);
    setSimResetSignal((n) => n + 1);
  };

  // ── Card Power (resketch effects only; base effects never add power) ──
  const powerCard = useMemo(
    () => ({
      quality: cardQuality,
      level: cardLevel,
      randomEffects: resketchSlots
        .slice(0, unlockedResketchCount)
        .filter((sl) => sl.effect && sl.value !== '')
        .map((sl) => ({ effect: sl.effect, value: sl.value as number })),
    }),
    [cardQuality, cardLevel, resketchSlots, unlockedResketchCount],
  );
  const powerResult = useMemo(() => visagePower(powerCard, wearerElement), [powerCard, wearerElement]);
  const powerByElement = useMemo(() => visagePowerByElement(powerCard), [powerCard]);

  const scrollToPowerHelp = () => {
    document.getElementById('power-explained')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToSimulator = () => {
    document.getElementById('visage-resketch-simulator')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (simHighlightTimerRef.current !== null) window.clearTimeout(simHighlightTimerRef.current);
    setIsSimHighlighted(true);
    simHighlightTimerRef.current = window.setTimeout(() => {
      setIsSimHighlighted(false);
      simHighlightTimerRef.current = null;
    }, 1200);
  };

  const inkConfig = getInkConfig(selectedInk);
  const scoreText = (n: number) => (Math.round(n * 10) / 10).toString();

  // Actionable resketch verdict (shared by the dashboard banner and exported card image)
  const resketchVerdict = useMemo(() => {
    if (!resketchAnalysis || !allSlotsFilled) return null;
    const p = resketchAnalysis.chanceBetterPerResketch;
    const top = Math.max(0.1, 100 - resketchAnalysis.currentSetIsBetterThan * 100).toFixed(1);
    const attempts = resketchAnalysis.expectedResketches.toFixed(0);
    const brushes = resketchAnalysis.expectedCost?.items.toLocaleString();
    const brushName = resketchAnalysis.costPerResketch.item;

    if (p < 0.01) {
      return {
        tone: 'gold' as VerdictTone,
        style:
          'bg-gradient-to-r from-amber-950/60 to-amber-900/40 border-amber-400/60 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.2)]',
        title: msg('🏆 God Roll — Do Not Resketch!'),
        plainTitle: 'God Roll — Do Not Resketch!',
        body: `Top ${top}% of all possible sets. Fewer than 1 in 100 resketches would beat it.`,
      };
    }
    if (p < 0.05) {
      return {
        tone: 'emerald' as VerdictTone,
        style:
          'bg-gradient-to-r from-emerald-950/60 to-emerald-900/40 border-emerald-500/50 text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.15)]',
        title: msg('💎 Excellent Set — Keep It'),
        plainTitle: 'Excellent Set — Keep It',
        body: `Top ${top}% of possible sets. Only ${pct(p)} of resketches beat it — about ${attempts} attempts (~${brushes} ${brushName}es) on average. Not worth the materials.`,
      };
    }
    if (p <= 0.2) {
      return {
        tone: 'blue' as VerdictTone,
        style: 'bg-blue-950/50 border-blue-500/40 text-blue-100',
        title: msg('🛡️ Strong Set — Recommended to Keep'),
        plainTitle: 'Strong Set — Recommended to Keep',
        body: `Only ${pct(p)} of resketches beat this score — about ${attempts} attempts (~${brushes} ${brushName}es) on average. Keep it unless you're min-maxing with spare materials.`,
      };
    }
    if (p <= 0.4) {
      return {
        tone: 'purple' as VerdictTone,
        style: 'bg-purple-950/50 border-purple-500/40 text-purple-100',
        title: msg('⚖️ Decent Set — Reroll Only with Surplus Materials'),
        plainTitle: 'Decent Set — Reroll Only with Surplus Materials',
        body: `${pct(p)} chance a resketch beats this, around ${attempts} attempts on average. Only reroll if you have materials to spare.`,
      };
    }
    return {
      tone: 'amber' as VerdictTone,
      style:
        'bg-amber-950/50 border-amber-500/40 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.15)]',
      title: msg('⚡ Improvement Likely — But Mind the Cost'),
      plainTitle: 'Improvement Likely — But Mind the Cost',
      body: `${pct(p)} of resketches score higher than this set. Brushes and Zenny are very hard to come by, so spend them on your main cards first.`,
    };
  }, [resketchAnalysis, allSlotsFilled]);

  const hasExportableStats = Boolean(currentCard) && (filledBase.length > 0 || filledSlotCount > 0);

  const buildExportData = (artMode: VisageExportArtMode): VisageCardImageData | null => {
    if (!currentCard) return null;

    const baseVerdictTone: Record<'fixed' | 'must_keep' | 'high' | 'low' | 'mid', VerdictTone> = {
      fixed: 'gold',
      must_keep: 'gold',
      high: 'emerald',
      low: 'amber',
      mid: 'blue',
    };

    const exportBaseSlots = filledBase.map((b) => ({
      effect: b.effect,
      atLevel: b.atLevel,
      level10: b.level10,
      bestPossibleLevel10: b.bestPossibleLevel10,
      tier: b.tier,
      maxTier: b.maxTier,
      rarity: baseTierRarity(b.tier, b.maxTier),
      isFixed: b.maxTier <= 1,
    }));

    const exportResketchSlots = resketchSlots
      .slice(0, unlockedResketchCount)
      .map((slot, idx) => ({ slot, idx }))
      .filter(({ slot }) => Boolean(slot.effect) && slot.value !== '')
      .map(({ slot, idx }) => {
        const vals = getValuesForEffect(slot.effect);
        const matched = vals.find((v) => Math.abs(v.value - (slot.value as number)) < 1e-4);
        const valueDisplay = matched ? matched.raw : String(slot.value);
        const rollQuality = getSlotRollQuality(slot.effect, slot.value);
        const desc = calc ? calc.describeSlot(cardQuality, slot.effect, slot.value) : null;
        return {
          slotNumber: idx + 1,
          effect: slot.effect,
          valueDisplay,
          rollQuality,
          rank: desc?.rank,
          ofValues: desc?.ofValues,
          best: desc?.best !== undefined ? String(desc.best) : undefined,
          isMax: Boolean(desc?.rank && desc?.ofValues && desc.rank === desc.ofValues),
          counted: (customWeights[slot.effect] ?? 0) > 0,
        };
      });

    return {
      artMode,
      cardName: currentCard.name,
      monsterIcon: currentCard.monster_icon,
      monsterSketch: currentCard.monster_sketch,
      quality: cardQuality,
      level: cardLevel,
      points: currentCard.points,
      ink: {
        name: inkConfig.name,
        shortName: inkConfig.shortName,
        icon: inkConfig.iconName.startsWith('/') ? inkConfig.iconName : null,
        color: solidInkColor(inkConfig.glowColor),
      },
      rating: {
        rank: cardRating.rank,
        scoreDisplay: cardRating.scoreDisplay,
        subText: cardRating.subText,
      },
      power: powerResult.power,
      wearerLabel: wearer ? (wearerIsHunter ? msg('Fated Adventurer') : wearer.name) : null,
      presetLabel: isCustomWeights ? 'Custom weights' : activePresetLabel ?? null,
      unlockedSlots: unlockedResketchCount,
      baseSlots: exportBaseSlots,
      resketchSlots: exportResketchSlots,
      baseVerdict: baseVerdict
        ? {
            title: baseVerdict.title,
            body: baseVerdict.body,
            tone: baseVerdictTone[baseVerdict.kind],
            badge: baseVerdict.shortLabel,
          }
        : null,
      resketchVerdict: resketchVerdict
        ? {
            title: resketchVerdict.plainTitle,
            body: resketchVerdict.body,
            tone: resketchVerdict.tone,
          }
        : null,
      resketchStats: resketchAnalysis
        ? {
            scoreText: scoreText(resketchAnalysis.currentScore),
            percentileText: pct(resketchAnalysis.currentSetIsBetterThan, 1),
            chanceBetterText: pct(resketchAnalysis.chanceBetterPerResketch, 2),
            expectedAttemptsText: Number.isFinite(resketchAnalysis.expectedResketches)
              ? resketchAnalysis.expectedResketches.toFixed(0)
              : null,
            allSlotsFilled,
            filledCount: filledSlotCount,
          }
        : null,
      url: 'mhfg.quest/gallery/check',
      generatedOn: new Date(),
    };
  };

  if (isLoadingVisages || isLoadingCalc) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-mh-slate-400 gap-3">
        <Sparkles className="animate-spin text-amber-400" size={32} />
        <p className="font-display text-sm tracking-wide">{tx('Loading Visage Calculator Data…')}</p>
      </div>
    );
  }

  /** Scan, Video, Compare and Save: icon buttons in the title bar (`compact` once scrolled), then a My Cards link.
   *  The title bar row wraps when there isn't room: with justify-end and no wrapping, these buttons used to
   *  slide off the left edge (under the side menu) on tablet and narrow desktop widths. */
  const headerTools = (compact: boolean) => {
    const tools = [
      {
        key: 'scan',
        icon: '/img/ui/AggPageIcon_Side_TakePhotos.png',
        label: 'Scan',
        aria: 'Scan a card from a screenshot',
        title: msg('Scan a card from a game screenshot'),
        onClick: () => setShowScanModal(true),
        disabled: false,
      },
      {
        key: 'video',
        icon: '/img/ui/BtnIcon_Player02.png',
        label: 'Video',
        aria: 'Update from a video',
        title: msg('Read every card of an ink from a screen recording'),
        onClick: () => setShowVideoImport(true),
        disabled: false,
      },
      {
        key: 'compare',
        icon: '/img/ui/AggPageIcon_Amulet_Select.png',
        label: msg('Compare'),
        aria: 'Add this card to compare',
        title:
          cardQuality !== 'Superior'
            ? 'Only Superior cards are compared and saved'
            : checkerHasStats
              ? 'Add this card, as entered, to your compare list'
              : 'Enter base effects or resketch slots first',
        onClick: handleAddToCompare,
        disabled: !checkerHasStats,
      },
      {
        key: 'save',
        icon: '/img/ui/Visage%20Icon.png',
        label: 'Save',
        aria: 'Save to My Cards',
        title: !user
          ? 'Sign in to save cards to My Cards'
          : cardQuality !== 'Superior'
            ? 'Only Superior cards are saved'
            : baseComplete
              ? editingRow
                ? 'Save your changes to this card in My Cards'
                : 'Save this card, as entered, to My Cards'
              : 'Pick both base effects and their tiers first',
        onClick: () => void handleSaveToMyCards(),
        disabled: saveCards.isPending || updateCard.isPending || (Boolean(user) && !canSaveToMyCards),
      },
    ];
    return (
      <div className={cn('relative flex shrink-0 gap-1', compact ? 'items-center' : 'items-stretch')} data-checker-tools="">
        {tools.map((b) => (
          <button
            key={b.key}
            type="button"
            onClick={b.onClick}
            disabled={b.disabled}
            title={tx(b.title)}
            aria-label={tx(b.aria)}
            className={cn(
              'flex flex-col items-center justify-center rounded-lg border border-white/15 bg-white/5 text-mh-slate-200 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40',
              compact ? 'h-7 w-8' : 'w-9 gap-0.5 py-1 sm:w-12',
            )}
          >
            <img src={b.icon} alt="" draggable={false} className={cn('object-contain', compact ? 'h-5 w-5' : 'h-6 w-6')} />
            {!compact && <span className="hidden text-[9px] font-bold leading-none sm:block">{tx(b.label)}</span>}
          </button>
        ))}
        {/* Straight to My Cards (it used to take Compare → My Cards); the number is how many cards are saved */}
        <span className={cn('mx-0.5 w-px self-stretch bg-white/15', compact && 'my-1')} aria-hidden="true" />
        <Link
          to="/gallery/my-cards"
          title={user ? `Open My Cards (${myCards.length} / ${MY_CARDS_LIMIT} saved)` : 'Open My Cards'}
          aria-label="Open My Cards"
          data-checker-tool="my-cards"
          className={cn(
            'relative flex flex-col items-center justify-center rounded-lg border border-[var(--accent-gold)]/40 bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] transition-colors hover:border-[var(--accent-gold)]/70 hover:bg-[var(--accent-gold)]/20 hover:text-white',
            compact ? 'h-7 w-8' : 'w-10 gap-0.5 py-1 sm:w-14',
          )}
        >
          <img src="/img/ui/Visage%20Icon.png" alt="" draggable={false} className={cn('object-contain', compact ? 'h-5 w-5' : 'h-6 w-6')} />
          {!compact && <span className="hidden text-[9px] font-bold leading-none sm:block">My Cards</span>}
          {user && myCards.length > 0 && (
            <span className="absolute -right-1.5 -top-1.5 min-w-[1.1rem] rounded-full border border-black/60 bg-[var(--accent-gold)] px-1 text-center font-mono text-[9px] font-black leading-[1.05rem] text-black">
              {myCards.length}
            </span>
          )}
        </Link>
        {/* Shown at the bottom middle of the screen (a portal), so it's never cut off at the edges */}
        {savePrompt && editingRow && createPortal(
          <div
            role="dialog"
            aria-label={tx('Update the saved card?')}
            data-checker-save-prompt=""
            className="fixed bottom-44 left-1/2 z-[140] w-80 max-w-[calc(100vw-2rem)] -translate-x-1/2 space-y-2 rounded-xl border border-amber-400/50 bg-mh-slate-900/98 p-3 text-[11px] text-mh-slate-200 shadow-2xl sm:bottom-24"
          >
            <p>
              {tx('This card came from')}{' '}<strong className="text-white">{tx('My Cards')}</strong>{tx('. Update it with your changes, or save a new copy?')}
            </p>
            <div className="flex flex-wrap justify-end gap-1.5">
              <button type="button" onClick={() => setSavePrompt(false)} className="px-1.5 font-semibold text-mh-slate-400 hover:text-white">
                {tx('Cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleSaveToMyCards(true)}
                className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 font-bold text-mh-slate-200 hover:bg-white/10"
              >
                {tx('Save as new')}
              </button>
              <button
                type="button"
                onClick={() => void handleUpdateSaved()}
                className="rounded-lg border border-mh-gold-400 bg-mh-gold-500 px-2 py-1 font-bold text-black hover:brightness-110"
              >
                {tx('Update card')}
              </button>
            </div>
          </div>,
          document.body,
        )}
        {toolNote && !savePrompt && createPortal(
          <p
            role="status"
            data-checker-note=""
            className={cn(
              'fixed bottom-44 left-1/2 z-[140] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border bg-mh-slate-900/95 px-3 py-1.5 text-center text-[11px] font-semibold shadow-2xl sm:bottom-24',
              toolNote.ok ? 'border-emerald-500/40 text-emerald-300' : 'border-red-500/40 text-red-300',
            )}
          >
            {tx(toolNote.text)}
            {toolNote.to && (
              <>
                {' '}·{' '}
                <Link to={toolNote.to} className="underline">
                  {tx(toolNote.linkText ?? 'Open')}
                </Link>
              </>
            )}
          </p>,
          document.body,
        )}
      </div>
    );
  };

  return (
    <div data-rarity-theme={galleryTheme} className="section-theme space-y-6 max-w-7xl mx-auto pb-12 text-white">
      {/* ── Top Header Bar (Sticky floating on scroll) ── */}
      <div
        className={cn(
          'sticky top-2 sm:top-3 z-30 transition-all duration-300 border border-white/10 shadow-2xl backdrop-blur-md',
          isScrolled
            ? 'rounded-xl sm:rounded-2xl px-3 py-1.5 sm:py-2 bg-mh-slate-900/50 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3'
            : 'mho-panel mho-card-rarity rounded-2xl p-3 sm:p-4 grid grid-cols-[auto_minmax(0,1fr)] xl:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 sm:gap-3 bg-mh-slate-900/95',
        )}
      >
        {isScrolled ? (
          <Link
            to="/gallery"
            title={tx('Back to Gallery')}
            aria-label={tx('Back to Gallery')}
            className="flex items-center justify-center p-1.5 sm:p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-mh-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} />
          </Link>
        ) : (
          <div className="flex shrink-0 items-center gap-2 sm:gap-3 col-start-1 row-start-1">
            <Link
              to="/gallery"
              title={tx('Back to Gallery')}
              aria-label={tx('Back to Gallery')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-mh-slate-300 hover:text-white transition-colors"
            >
              <ArrowLeft size={14} />
              <span className="hidden 2xl:inline">{tx('Back to Gallery')}</span>
            </Link>
            <div className="h-4 w-px bg-white/10 hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="text-[#FFD700] text-lg">❖</span>
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-wide uppercase text-white whitespace-nowrap">
                {tx('Check My Card')}
              </h1>
            </div>
          </div>
        )}

        {/* Page description, with Hide / Show description like the other pages */}
        {!isScrolled && (
          introHidden ? (
            <div className="min-w-0 text-right xl:text-center col-start-2 row-start-1">
              <button
                type="button"
                onClick={toggleIntro}
                className="whitespace-nowrap text-[11px] font-semibold text-mh-slate-400 hover:text-amber-300 transition-colors"
              >
                {tx('Show description')}
              </button>
            </div>
          ) : (
            <div className="min-w-0 flex items-start gap-3 col-span-full row-start-3 xl:row-start-2">
              <p className="flex-1 text-[11px] text-mh-slate-400 leading-snug">
                {tx('Find out how good a Visage card really is. Pick the card, ink, quality and level, or')}{' '}
                <span className="text-mh-slate-200 font-semibold">{tx('scan a screenshot')}</span>{' '}{tx('from the game, then enter its base effects and resketch slots. You get each base effect’s tier with a')}{' '}
                <span className="text-mh-slate-200 font-semibold">{tx('keep-or-wait verdict')}</span>{' '}{tx('(two matching base effects rank highest), the chance a resketch beats your slots and roughly how many brushes that takes, and the')}{' '}
                <span className="text-mh-slate-200 font-semibold">{tx('card power')}</span>{' '}{tx('for the adventurer who wears it. Export an image to share, and if the card fills one of your roll challenges you’ll be asked to close it.')}{' '}
                <span className="text-mh-slate-300">{tx('Tidying your cards?')}</span>{' '}{tx('Use')}{' '}
                <span className="text-mh-slate-200 font-semibold">{tx('Video')}</span>{' '}{tx('to read a whole ink at once into My Cards, then')}{' '}
                <span className="text-mh-slate-200 font-semibold">{tx('Lock, keep or meld')}</span>{' '}{tx('shows what to lock, what to assign at Lv 1 and what to leave for Visage Meld’s Quick Add.')}
              </p>
              <button
                type="button"
                onClick={toggleIntro}
                className="shrink-0 text-[11px] font-semibold text-mh-slate-400 hover:text-amber-300 transition-colors"
              >
                {tx('Hide')}
              </button>
            </div>
          )
        )}

        {/* Roll challenge check: where the poll sat once scrolled (a slim row underneath on phones) */}
        {isScrolled && (
          <RollChallengeMatchPrompt
            card={currentCard}
            ink={selectedInk}
            quality={cardQuality}
            baseEffects={baseRolls.slice(0, MAX_BASE_SLOTS).map((r) => r?.effect ?? '')}
            compact
            className="order-last basis-full sm:order-none sm:basis-auto sm:flex-1"
          />
        )}

        {/* Live Card Score Rating Badge & Clear Button */}
        {isScrolled ? (
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            {/* Minimized Card Roll Rating Word Badge */}
            <div
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold text-xs uppercase transition-all duration-300 shadow-sm',
                cardRating.theme.bg,
                cardRating.theme.border,
                cardRating.theme.glow,
              )}
              title={`Card Roll Rating: ${cardRating.rank}${cardRating.scoreDisplay !== '—' ? ` (${cardRating.scoreDisplay})` : ''}`}
            >
              <span className={cn('font-display tracking-wide', cardRating.theme.text)}>
                {tx(cardRating.rank)}
              </span>
              {cardRating.scoreDisplay !== '—' && (
                <span className="text-[11px] font-mono text-white/90">({tx(cardRating.scoreDisplay)})</span>
              )}
            </div>

            {/* Minimized Card Power */}
            <div
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono transition-all duration-300',
                galleryThemeStyle.badgeBorder,
                galleryThemeStyle.badgeBg,
                galleryThemeStyle.glow,
              )}
              title={`Card Power: ${powerResult.power}${wearerLabel ? ` (${wearerLabel})` : ''}`}
            >
              <img
                src="/img/ui/Visage_Power.png"
                alt=""
                draggable={false}
                className="w-4 h-4 object-contain shrink-0 drop-shadow"
              />
              <span className={cn('text-[10px] uppercase font-bold tracking-wider', galleryThemeStyle.labelColor)}>
                {tx('Power')}
              </span>
              <span className="font-black text-white text-sm">{powerResult.power}</span>
            </div>

            {headerTools(true)}

            {/* Export Image Button (compact) */}
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              disabled={!hasExportableStats}
              title={
                hasExportableStats
                  ? tx('Export this card and its stats as a shareable image')
                  : tx('Add base or resketch stats to export an image')
              }
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-mh-gold-400 bg-mh-gold-500 text-black text-xs font-bold hover:brightness-110 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ImageDown size={12} />
              <span className="text-[11px] hidden sm:inline">{tx('Export')}</span>
            </button>

            {/* Clear Button */}
            <button
              type="button"
              onClick={handleClearAll}
              title={tx('Clear all inputs and reset to default')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 text-xs font-semibold text-red-300 hover:text-red-200 transition-colors"
            >
              <RotateCcw size={12} />
              <span className="text-[11px]">{tx('Clear')}</span>
            </button>
          </div>
        ) : (
          <div className="col-span-full row-start-2 flex flex-wrap items-stretch justify-end gap-2 sm:gap-3 xl:col-span-1 xl:col-start-3 xl:row-start-1 xl:justify-self-end xl:items-center">
            {headerTools(false)}

            {/* Card Roll Rating */}
            <div
              className={cn(
                'flex min-w-[9rem] sm:min-w-0 flex-1 sm:flex-none items-center gap-2.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border transition-all duration-300',
                cardRating.theme.bg,
                cardRating.theme.border,
                cardRating.theme.glow,
              )}
            >
              <div className="flex flex-col">
                <span className="text-[9px] uppercase font-bold text-mh-slate-400 tracking-wider whitespace-nowrap">
                  <span className="sm:hidden">{tx('Roll Rating')}</span>
                  <span className="hidden sm:inline">{tx('Card Roll Rating')}</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className={cn('text-xs sm:text-sm font-display font-black tracking-wide uppercase', cardRating.theme.text)}>
                    {tx(cardRating.rank)}
                  </span>
                  {cardRating.scoreDisplay !== '—' && (
                    <span className="text-xs font-mono font-bold text-white">
                      {tx(cardRating.scoreDisplay)}
                    </span>
                  )}
                  {cardRating.subText && (
                    <span className="text-[10px] font-mono text-mh-slate-300 hidden md:inline">
                      ({tx(cardRating.subText)})
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Card Power */}
            <div
              className={cn(
                'flex shrink-0 items-center gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border transition-all duration-300',
                galleryThemeStyle.badgeBorder,
                galleryThemeStyle.badgeBg,
              )}
              title={tx('Card Power: {power} ({wearerLabel})', { power: powerResult.power, wearerLabel })}
            >
              <img
                src="/img/ui/Visage_Power.png"
                alt=""
                draggable={false}
                className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 drop-shadow"
              />
              <div className="flex flex-col">
                <span className={cn('text-[9px] uppercase font-bold tracking-wider', galleryThemeStyle.labelColor)}>
                  {tx('Card Power')}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-sm sm:text-base font-mono font-black text-white">{powerResult.power}</span>
                  <span className="hidden sm:inline text-[10px] text-mh-slate-400 truncate max-w-[180px]" title={tx(wearerLabel)}>
                    {tx(wearerLabel)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={scrollToPowerHelp}
                title={tx('How is this calculated?')}
                aria-label={tx('How is this calculated?')}
                className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                <HelpCircle size={introHidden ? 16 : 13} />
                {!introHidden && <span className="hidden sm:inline">{tx('How is this calculated?')}</span>}
              </button>
            </div>

            {/* Export image + Clear, at the far right: stacked; icons side by side on phones */}
            <div className="flex flex-row gap-1 sm:flex-col">
            {/* Export Image Button */}
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              disabled={!hasExportableStats}
              title={
                hasExportableStats
                  ? tx('Make an image of this card to show off')
                  : tx('Add base or resketch stats to export an image')
              }
              aria-label={tx('Export image')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-mh-gold-400 bg-mh-gold-500 px-2.5 py-1 text-[11px] font-bold text-black hover:brightness-110 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ImageDown size={14} className="sm:h-3 sm:w-3" />
              <span className="hidden sm:inline">{tx('Export image')}</span>
            </button>

            {/* Clear Button */}
            <button
              type="button"
              onClick={handleClearAll}
              title={tx('Clear all inputs and reset to default')}
              aria-label={tx('Clear')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 text-[11px] font-semibold text-red-300 hover:text-red-200 transition-colors"
            >
              <RotateCcw size={14} className="sm:h-3 sm:w-3" />
              <span className="hidden sm:inline">{tx('Clear')}</span>
            </button>
            </div>
          </div>
        )}

        {/* Roll challenge check, full header: its own row under the title */}
        {!isScrolled && (
          <RollChallengeMatchPrompt
            card={currentCard}
            ink={selectedInk}
            quality={cardQuality}
            baseEffects={baseRolls.slice(0, MAX_BASE_SLOTS).map((r) => r?.effect ?? '')}
            className="col-span-full"
          />
        )}
      </div>

      {/* The compare list, when it has cards */}
      <CompareBar visages={dbVisages} />

      {/* ── Main Layout Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── Left Column: Card Selection & Artwork Preview ── */}
        <div className="lg:col-span-4 space-y-4">
          <div className="mho-panel rounded-2xl p-4 sm:p-5 border border-white/10 space-y-4 shadow-xl">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-mh-gold-400 border-b border-white/10 pb-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <span>{tx('Card Selection')}</span>
              <button
                type="button"
                onClick={toggleDetails}
                className="justify-self-center font-sans text-[10px] font-semibold normal-case tracking-normal text-sky-400 underline-offset-2 hover:text-sky-300 hover:underline"
              >
                {showDetails ? tx('Hide details') : tx('Show details')}
              </button>
              {/* Card quality: Superior unless changed (rarely needed) */}
              <span className="justify-self-end">
                <QualityIconPicker value={cardQuality} onChange={handleQualityChange} />
              </span>
            </h2>


            {/* Editing a card from My Cards (Save asks to update it) */}
            {editingRow && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-100" data-checker-editing="">
                <img src="/img/ui/Visage%20Icon.png" alt="" className="h-4 w-4 object-contain" />
                <span className="flex-1">
                  {tx('Editing your saved copy from')}{' '}<strong>{tx('My Cards')}</strong>{tx('. Save updates it.')}
                </span>
                <CardLockToggle
                  compact
                  className="shrink-0"
                  locked={editingRow.is_locked}
                  onChange={(next) => updateCard.mutateAsync({ id: editingRow.id, patch: { is_locked: next } })}
                />
                <button
                  type="button"
                  onClick={() => {
                    setEditingSaved(null);
                    setSavePrompt(false);
                  }}
                  className="shrink-0 font-semibold text-amber-300 hover:text-white"
                  title={tx('Saving will add a new copy instead')}
                >
                  {tx('Stop editing')}
                </button>
              </div>
            )}

            {/* Selection order: Monster → Ink or Ink → Monster */}
            <SelectionModeToggle value={selectionMode} onChange={setSelectionMode} showText={showDetails} />

            {(() => {
              // Large monsters first, then small, each A–Z
              const byName = (a: DBVisage, b: DBVisage) => a.name.localeCompare(b.name);
              const largeMonsters = monsterOptions.filter((v) => v.monster_type === 'large').sort(byName);
              const smallMonsters = monsterOptions.filter((v) => v.monster_type !== 'large').sort(byName);
              const sortedMonsters = [...largeMonsters, ...smallMonsters];
              const monsterOption = (v: DBVisage) => (
                <option key={v.id} value={v.id}>
                  {tx(v.name.replace(/^Visage:\s*/, ''))}
                </option>
              );

              /** `iconOnly`: no ink names (when it sits next to the monster drop-down) */
              const inkPicker = (inks: string[], label: string, iconOnly = false) => (
                <div className="space-y-1.5">
                  {showDetails && <label className="text-xs font-semibold text-mh-slate-300">{tx(label)}</label>}
                  <div className="flex flex-wrap gap-2">
                    {inks.map((inkKey) => {
                      const cfg = getInkConfig(inkKey);
                      const isSelected = selectedInk === inkKey;
                      return (
                        <button
                          key={inkKey}
                          type="button"
                          onClick={() => handleInkPick(inkKey)}
                          title={tx(cfg.name)}
                          aria-label={tx(cfg.name)}
                          className={cn(
                            'flex items-center gap-1.5 rounded-xl text-xs font-bold border transition-all',
                            showDetails && !iconOnly ? 'px-3 py-1.5' : 'p-1.5',
                            isSelected
                              ? cn(cfg.bg, cfg.border, cfg.text, 'shadow-[0_0_12px_rgba(255,215,0,0.2)]')
                              : 'bg-white/5 border-white/10 text-mh-slate-400 hover:text-white',
                          )}
                        >
                          <InkIconComponent iconName={cfg.iconName} size={18} />
                          {showDetails && !iconOnly && <span>{tx(cfg.shortName)}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );

              const monsterPicker = (
                <div className="space-y-1.5">
                  {showDetails && (
                    <label className="text-xs font-semibold text-mh-slate-300 flex items-center justify-between">
                      <span>{tx('Select Monster')}</span>
                      <span className="text-[10px] text-mh-slate-500">
                        {monsterOptions.length} {selectionMode === 'ink' ? tx('with {shortName}', { shortName: inkConfig.shortName }) : tx('Available')}
                      </span>
                    </label>
                  )}
                  {showDetails ? (
                    // Show details: the drop-down of monster names
                    <div className="relative">
                      <select
                        value={selectedMonsterId}
                        onChange={(e) => handleMonsterChange(e.target.value)}
                        className="w-full bg-mh-slate-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white appearance-none pr-8 focus:outline-none focus:border-mh-gold-400 cursor-pointer"
                      >
                        {largeMonsters.length > 0 && <optgroup label={tx('Large monsters')}>{largeMonsters.map(monsterOption)}</optgroup>}
                        {smallMonsters.length > 0 && <optgroup label={tx('Small monsters')}>{smallMonsters.map(monsterOption)}</optgroup>}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-3 text-mh-slate-400 pointer-events-none" />
                    </div>
                  ) : (
                    // Hidden details: monster icons (one row of them for Ink → Monster when they fit)
                    <MonsterIconPicker
                      options={sortedMonsters}
                      selectedId={selectedMonsterId}
                      onSelect={handleMonsterChange}
                      rarity={cardQuality.toLowerCase() as VisageRarity}
                      showName={false}
                      preferRow={selectionMode === 'ink'}
                    />
                  )}
                </div>
              );

              const cardInks = currentCard ? currentCard.ink_types.map(normInk) : [];
              return selectionMode === 'ink' ? (
                <>
                  {inkPicker(allInks, 'Select Ink')}
                  {monsterPicker}
                </>
              ) : (
                // Monster → Ink: the card's inks sit beside the monster picker, saving a row
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">{monsterPicker}</div>
                  {cardInks.length > 0 && <div className="shrink-0">{inkPicker(cardInks, 'Ink', true)}</div>}
                </div>
              );
            })()}

            {/* Card Level Slider */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-mh-slate-300">{tx('Card Level')}</span>
                <span className="font-mono font-bold text-amber-400">{tx('Lv.')}{' '}{cardLevel} / 10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={cardLevel}
                onChange={(e) => setCardLevel(parseInt(e.target.value, 10))}
                className="w-full accent-mh-gold-400 h-1.5 bg-mh-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-mh-slate-500 font-mono">
                <span>{tx('Lv. 1')}</span>
                <span>{tx('Lv. 5')}</span>
                <span>{tx('Lv. 10 (Max)')}</span>
              </div>
            </div>

            {/* Rendered Visage Card Artwork */}
            {currentCard && (
              <div className="pt-2 flex flex-col items-center">
                <div
                  className={cn(
                    'relative w-44 rounded-2xl overflow-hidden border-2 shadow-2xl flex flex-col',
                    cardQuality === 'Superior'
                      ? 'border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.25)]'
                      : cardQuality === 'Epic'
                        ? 'border-purple-400/80 shadow-[0_0_20px_rgba(168,85,247,0.25)]'
                        : 'border-sky-400/80 shadow-[0_0_20px_rgba(56,189,248,0.25)]',
                  )}
                >
                  {/* Top Art Canvas */}
                  <div className="relative w-full aspect-[4/5] bg-gradient-to-b from-[#1c2230] to-[#0e121a] flex items-center justify-center p-3">
                    <VisageIcon visage={currentCard} rarity={(cardQuality.toLowerCase() as VisageRarity) || DEFAULT_VISAGE_RARITY} />
                    <div className="absolute top-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white border border-white/20">
                      {currentCard.points}{' '}{tx('Pts')}
                    </div>
                    <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/80 px-1.5 py-0.5 rounded text-[10px] font-bold text-white border border-white/20">
                      <InkIconComponent iconName={inkConfig.iconName} size={11} />
                      <span className="text-[9px]">{tx(inkConfig.shortName)}</span>
                    </div>
                  </div>

                  {/* Bottom Strip */}
                  <div className="bg-black/90 p-2.5 border-t border-white/10 text-center space-y-1">
                    <h3 className="font-display text-xs font-bold text-white truncate">{tx(currentCard.name)}</h3>
                    <div className="flex items-center justify-center gap-2 text-[10px] text-mh-slate-400 font-mono">
                      <span>{tx('Pool #')}{effectiveBasePoolId || '—'}</span>
                      <span>•</span>
                      <span>{unlockedResketchCount}{tx('/5 Slots')}</span>
                    </div>
                  </div>
                </div>

                {/* Overall Card Rating Badge right below artwork */}
                <div
                  className={cn(
                    'mt-3 p-3 rounded-xl border flex items-center justify-between transition-all duration-300 w-full',
                    cardRating.theme.bg,
                    cardRating.theme.border,
                    cardRating.theme.glow,
                  )}
                >
                  <div className="space-y-0.5">
                    <span className="text-[10px] uppercase font-bold text-mh-slate-400 block tracking-wider">
                      {tx('Live Roll Rating')}
                    </span>
                    <span className={cn('text-xs sm:text-sm font-display font-black tracking-wide uppercase', cardRating.theme.text)}>
                      {cardRating.rank === 'Unranked' ? tx('Unranked') : tx('{rank} Roll', { rank: cardRating.rank })}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xs sm:text-sm font-bold text-white">{tx(cardRating.scoreDisplay)}</div>
                    <div className="text-[10px] font-mono text-mh-slate-400">{tx(cardRating.subText)}</div>
                  </div>
                </div>

                {/* Export Card Image Button right under the card preview */}
                <button
                  type="button"
                  onClick={() => setShowExportModal(true)}
                  disabled={!hasExportableStats}
                  title={
                    hasExportableStats
                      ? tx('Make an image of this card to show off')
                      : tx('Add base or resketch stats to export an image')
                  }
                  className="mt-2.5 w-full flex items-center justify-center gap-1.5 rounded-xl border border-mh-gold-400 bg-mh-gold-500 px-3 py-2 text-xs font-bold text-black hover:brightness-110 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ImageDown size={14} />
                  <span>{tx('Export Card Image')}</span>
                </button>

                {currentCard.core_effect && (
                  <div className="mt-3 p-2.5 rounded-xl bg-white/5 border border-white/10 w-full text-[11px] text-mh-slate-300">
                    <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wide block mb-0.5">
                      {tx('Core Inherent Effect:')}
                    </span>
                    <span className={coreEffectTextClass(currentCard)}>{tx(currentCard.core_effect)}</span>
                    <CoreEffectSeasonNote visage={currentCard} className="mt-1" />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Right Column: Evaluations & Calculations ── */}
        <div className="lg:col-span-8 space-y-6">
          {/* Before you invest: the base verdict next to what levelling and resketching would cost */}
          {currentCard && (
            <BeforeYouInvest
              quality={cardQuality}
              level={cardLevel}
              verdict={areBaseSlotsLoaded && baseVerdict ? { kind: baseVerdict.kind, shortLabel: baseVerdict.shortLabel } : null}
              resketch={
                resketchAnalysis && allSlotsFilled
                  ? {
                      chanceBetter: resketchAnalysis.chanceBetterPerResketch,
                      attempts: resketchAnalysis.expectedResketches,
                      brushes: resketchAnalysis.expectedCost?.items ?? null,
                    }
                  : null
              }
              resketchAtMax={calc ? calc.costPerResketch(cardQuality, 5) : null}
              brushIcon={BRUSH_CONFIG[cardQuality].icon}
            />
          )}

          {/* ══════════════════════════════════════════════════════
              SECTION 1: BASE EFFECTS EVALUATOR
             ══════════════════════════════════════════════════════ */}
          <div className="mho-panel rounded-2xl p-4 sm:p-5 border border-white/10 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2 flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-amber-400 text-sm">✦</span>
                <h2 className="font-display text-sm font-bold tracking-wide uppercase text-white">
                  {tx('Base Effects Assessment')}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-mh-slate-300">
                  {maxBaseSlots}{' '}{tx('Slot')}{maxBaseSlots > 1 ? 's' : ''}{' '}{tx('(Pool #')}{effectiveBasePoolId})
                </span>
                {areBaseSlotsLoaded && baseVerdict && (
                  <span
                    className={cn(
                      'text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono tracking-wider border',
                      baseVerdict.badgeStyle,
                    )}
                  >
                    {tx(baseVerdict.shortLabel)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {areBaseSlotsLoaded && (
                  <button
                    type="button"
                    onClick={() => setShowBasePoolOverride((prev) => (prev === null ? true : !prev))}
                    className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 transition-colors flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                  >
                    <span>{isBasePoolVisible ? tx('Hide Possible Effects') : tx('Show Possible Effects')}</span>
                    <ChevronDown size={11} className={cn('transition-transform duration-200', isBasePoolVisible && 'rotate-180')} />
                  </button>
                )}
                <span className="text-[11px] text-mh-slate-400 hidden sm:inline">
                  {tx('Evaluates if your initial drop tier is worth upgrading')}
                </span>
              </div>
            </div>

            {/* Possible Drop Pool Overview */}
            {isBasePoolVisible &&
              currentBasePool &&
              (() => {
                const effectNames = Array.from(new Set(currentBasePool.effects.map((e) => e.effect)));
                const tiers = Array.from(new Set(currentBasePool.effects.map((e) => e.tier))).sort((a, b) => a - b);
                const maxTier = tiers[tiers.length - 1];
                const isFixed = maxTier <= 1;
                const hasEmptyBaseSlot = baseRolls.slice(0, maxBaseSlots).some((r) => !r || !r.effect);
                return (
                  <div className="p-3 rounded-xl bg-mh-slate-900/60 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-mh-slate-300 flex-wrap">
                      <span>
                        {tx('Possible Base Effects — Pool #')}{currentBasePool.pool_id} ({tx(cardQuality)})
                      </span>
                      <span className="text-[10px] text-mh-slate-500 font-normal">
                        {tx('Values at Lv.')}{' '}{cardLevel}
                        {cardLevel < 10 ? tx(' · Lv. 10 below') : ''}
                      </span>
                    </div>
                    <p className="text-[10px] text-mh-slate-400 leading-relaxed">
                      {isFixed
                        ? tx('Elder visage: each base slot picks one of these effects, and the value is fixed — there is no tier roll.')
                        : tx('Each base slot rolls an effect, then a tier. The % in each cell is the chance of one base slot landing on exactly that effect and tier.')}{' '}
                      <span className="text-amber-300 font-medium">
                        {tx('Click any effect or tier box to quickly add it to an empty base slot below.')}
                      </span>
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] border-separate border-spacing-1">
                        <thead>
                          <tr className="text-[10px] text-mh-slate-400">
                            <th className="text-left font-semibold px-1">{tx('Effect')}</th>
                            {tiers.map((t) => {
                              const theme = getRarityTheme(baseTierRarity(t, maxTier));
                              const tierChance = currentBasePool.effects.find((e) => e.tier === t)?.tier_chance;
                              return (
                                <th key={t} className="font-semibold px-1">
                                  <span className={theme.text}>{isFixed ? 'Fixed' : tx('Tier {t}', { t })}</span>
                                  {!isFixed && <span className="block font-mono font-normal text-mh-slate-500">{tx(tierChance)}</span>}
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody>
                          {effectNames.map((effName) => (
                            <tr key={effName}>
                              <td
                                onClick={() => handleAddBaseEffect(effName)}
                                className={cn(
                                  'px-1.5 py-1 align-middle rounded-lg transition-colors group/eff select-none',
                                  hasEmptyBaseSlot ? 'cursor-pointer hover:bg-white/10' : 'cursor-default',
                                )}
                                title={
                                  hasEmptyBaseSlot
                                    ? tx('Click to add {effName} to empty base slot', { effName })
                                    : tx('Base slots full (clear a slot below first)')
                                }
                              >
                                <div className="font-bold text-white group-hover/eff:text-amber-300 transition-colors flex items-center justify-between gap-1">
                                  <span>{tx(effName)}</span>
                                  {hasEmptyBaseSlot && (
                                    <Plus
                                      size={11}
                                      className="opacity-0 group-hover/eff:opacity-100 text-amber-400 transition-opacity shrink-0"
                                    />
                                  )}
                                </div>
                                <div className="text-[9px] text-mh-slate-500 font-mono">
                                  {tx(currentBasePool.effects.find((e) => e.effect === effName)?.effect_chance)}{' '}{tx('effect chance')}
                                </div>
                              </td>
                              {tiers.map((t) => {
                                const entry = currentBasePool.effects.find((e) => e.effect === effName && e.tier === t);
                                if (!entry) return <td key={t} />;
                                const theme = getRarityTheme(baseTierRarity(t, maxTier));
                                return (
                                  <td
                                    key={t}
                                    onClick={() => handleAddBaseEffect(effName, t)}
                                    className={cn(
                                      'p-1.5 rounded-lg border text-center transition-all select-none',
                                      theme.bg,
                                      theme.border,
                                      hasEmptyBaseSlot
                                        ? 'cursor-pointer hover:scale-[1.03] hover:ring-2 hover:ring-amber-400/60 hover:shadow-lg active:scale-95'
                                        : 'cursor-default',
                                    )}
                                    title={
                                      hasEmptyBaseSlot
                                        ? `Click to add ${effName} (${isFixed ? 'Fixed' : `Tier ${t}`}) to empty base slot`
                                        : tx('Base slots full (clear a slot below first)')
                                    }
                                  >
                                    <div className={cn('font-mono font-bold', theme.text)}>
                                      {tx(entry.values_by_level[cardLevel - 1] ?? entry.values_by_level[0])}
                                    </div>
                                    {cardLevel < 10 && (
                                      <div className="text-[9px] text-mh-slate-400 font-mono">
                                        {tx('Lv10')}{' '}{tx(entry.values_by_level[9])}
                                      </div>
                                    )}
                                    <div className="text-[9px] text-mh-slate-300 font-mono">{tx(entry.overall_chance)}</div>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

            {/* Base Slots Input */}
            <div className="space-y-3">
              <p className="text-xs text-mh-slate-300">
                {tx('Enter the base effects rolled on your card (leave the second blank if your card only has one):')}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Array.from({ length: maxBaseSlots }).map((_, slotIdx) => {
                  const currentRoll = baseRolls[slotIdx] || { effect: '', tier: '' };
                  const evalResult = evaluatedBase[slotIdx];
                  const distinctEffects = currentBasePool ? Array.from(new Set(currentBasePool.effects.map((e) => e.effect))) : [];

                  // Available tiers for selected effect in this pool
                  const availableTiers = currentBasePool && currentRoll.effect
                    ? currentBasePool.effects.filter((e) => e.effect === currentRoll.effect).sort((a, b) => a.tier - b.tier)
                    : [];

                  const baseSlotRarity: RollRarity | null = evalResult
                    ? baseTierRarity(evalResult.tier, evalResult.maxTier)
                    : null;
                  const baseTheme = getRarityTheme(baseSlotRarity);
                  const isFixed = evalResult ? evalResult.maxTier <= 1 : false;

                  return (
                    <div
                      key={slotIdx}
                      className={cn(
                        'p-3 rounded-xl border transition-all duration-200 space-y-2',
                        baseTheme.bg,
                        baseTheme.border,
                        baseTheme.glow,
                      )}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-mh-slate-300">
                        <div className="flex items-center gap-2">
                          <span className={baseTheme.text}>{tx('Base Slot #')}{slotIdx + 1}</span>
                          {currentRoll.effect && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...baseRolls];
                                next[slotIdx] = { effect: '', tier: '' };
                                setBaseRolls(next);
                              }}
                              className="text-[10px] text-mh-slate-400 hover:text-red-300 transition-colors flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10"
                              title={tx('Clear this slot')}
                            >
                              <X size={10} />
                              <span>{tx('Clear')}</span>
                            </button>
                          )}
                        </div>
                        {evalResult && (
                          <span
                            className={cn('text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase', baseTheme.badge)}
                          >
                            {isFixed
                              ? tx('Fixed roll')
                              : tx('Tier {tier}/{maxTier} ({tierChance} chance)', { tier: evalResult.tier, maxTier: evalResult.maxTier, tierChance: evalResult.tierChance })}
                          </span>
                        )}
                      </div>

                      {/* Dropdown for effect */}
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={currentRoll.effect}
                          onChange={(e) => {
                            const newEff = e.target.value;
                            const next = [...baseRolls];
                            next[slotIdx] = { effect: newEff, tier: '' };
                            setBaseRolls(next);
                          }}
                          className="bg-mh-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none cursor-pointer"
                        >
                          <option value="">{tx('Select Effect…')}</option>
                          {distinctEffects.map((eff) => (
                            <option key={eff} value={eff}>
                              {tx(eff)}
                            </option>
                          ))}
                        </select>

                        {/* Dropdown for value (stored as tier, so it follows the card level) */}
                        <select
                          value={currentRoll.tier === '' ? '' : String(currentRoll.tier)}
                          disabled={!currentRoll.effect}
                          onChange={(e) => {
                            const next = [...baseRolls];
                            next[slotIdx] = {
                              ...next[slotIdx],
                              tier: e.target.value === '' ? '' : parseInt(e.target.value, 10),
                            };
                            setBaseRolls(next);
                          }}
                          className="bg-mh-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none cursor-pointer disabled:opacity-40"
                        >
                          <option value="">{tx('Select Value…')}</option>
                          {availableTiers.map((t) => {
                            const val = t.values_by_level[cardLevel - 1] || t.values_by_level[0];
                            return (
                              <option key={t.tier} value={t.tier}>
                                {availableTiers.length === 1 ? tx('{val} (fixed)', { val }) : tx('{val} — Tier {tier} ({tier_chance})', { val, tier: t.tier, tier_chance: t.tier_chance })}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {/* Evaluation stats if filled */}
                      {evalResult && (
                        <div className="pt-1 border-t border-white/10 flex items-center justify-between text-[11px] text-mh-slate-300">
                          <div>
                            <span className="text-mh-slate-400">{tx('At Lv.10:')}{' '}</span>
                            <span className="font-mono font-bold text-white">{tx(evalResult.level10)}</span>
                          </div>
                          <div>
                            <span className="text-mh-slate-400">{tx('Best Possible:')}{' '}</span>
                            <span className="font-mono font-bold text-amber-300">{tx(evalResult.bestPossibleLevel10)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Base Verdict Banner */}
              {baseVerdict && <BaseVerdictBanner verdict={baseVerdict} />}
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════
              SECTION 2: RESKETCH SLOTS & PROBABILITY CALCULATOR
             ══════════════════════════════════════════════════════ */}
          <div className="mho-panel rounded-2xl p-4 sm:p-5 border border-white/10 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2 flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[#FFD700] text-sm">❖</span>
                <h2 className="font-display text-sm font-bold tracking-wide uppercase text-white">
                  {tx('Resketch Slots & Reroll Evaluation')}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-mh-slate-300">
                  {unlockedResketchCount}{' '}{tx('/ 5 Unlocked (Lv.')}{' '}{cardLevel})
                </span>
                <button
                  type="button"
                  onClick={scrollToSimulator}
                  title={tx('Jump to the Upgrade & Resketch Simulator')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 hover:text-white text-[11px] font-bold transition-all active:scale-95 cursor-pointer"
                >
                  <Dices size={13} className="text-amber-300 shrink-0" />
                  <span>{tx('Try Simulation')}</span>
                </button>
              </div>

              {/* Resketch Cost Preview Pill */}
              <div className="flex items-center gap-3 px-2.5 py-1 rounded-xl bg-black/40 border border-white/10 text-xs font-mono">
                <span className="text-mh-slate-400 text-[10px]">{tx('Cost / Attempt:')}</span>
                <div className="flex items-center gap-1 text-white font-bold">
                  <img
                    src={BRUSH_CONFIG[cardQuality].icon}
                    alt={tx(BRUSH_CONFIG[cardQuality].name)}
                    className="w-4 h-4 object-contain"
                  />
                  <span>{currentCost.count}x {tx(currentCost.item)}</span>
                </div>
                <div className="flex items-center gap-1 text-amber-300 font-bold">
                  <img
                    src={ZENNY_ICON}
                    alt={tx('Zenny')}
                    className="w-3.5 h-3.5 object-contain"
                  />
                  <span>{tx(currentCost.zenny.toLocaleString())}</span>
                </div>
              </div>
            </div>

            {/* Weight Presets Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-mh-slate-300">{tx('What stats are you aiming for?')}</span>
                <button
                  type="button"
                  onClick={() => setShowWeightSliders((prev) => !prev)}
                  className="flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  <Sliders size={12} />
                  {showWeightSliders ? tx('Hide Sliders') : tx('Customize Weights')}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {WEIGHT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.id)}
                    className={cn(
                      'px-3 py-1 rounded-xl text-xs font-semibold border transition-all',
                      activePreset === preset.id
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                        : 'bg-white/5 border-white/10 text-mh-slate-400 hover:text-white',
                    )}
                  >
                    {tx(preset.label)}
                  </button>
                ))}

                {/* Who will wear the card: sets Power's element and, for adventurers, the weights */}
                <div ref={adventurerPickerRef} className="relative flex items-center gap-1.5 sm:ml-auto">
                  <span className="text-[11px] font-semibold text-mh-slate-400">{tx('For')}</span>
                  <button
                    type="button"
                    onClick={() => setShowAdventurerPicker((prev) => !prev)}
                    className={cn(
                      'flex items-center gap-2 bg-mh-slate-900 border rounded-xl px-2 py-1 text-xs transition-all cursor-pointer focus:outline-none',
                      showAdventurerPicker
                        ? 'border-amber-400/80 ring-2 ring-amber-400/20 bg-mh-slate-800'
                        : wearerId
                          ? 'border-amber-500/60 text-amber-200 hover:border-amber-400'
                          : 'border-white/15 text-mh-slate-300 hover:border-white/30',
                    )}
                    title={
                      wearer
                        ? wearer.is_default
                          ? tx('Fated Adventurer (your Hunter)')
                          : `${wearer.name} · ${wearer.element_specialization || 'Neutral'}`
                        : tx('No adventurer (base power)')
                    }
                  >
                    {wearer ? (
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-md overflow-hidden bg-mh-slate-950 border border-amber-500/40 flex items-center justify-center shrink-0">
                          {wearer.image ? (
                            <img src={wearer.image} alt={tx(wearer.name)} className="w-full h-full object-cover" />
                          ) : (
                            <User size={13} className="text-amber-400" />
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-md border border-white/20 bg-white/5 flex items-center justify-center text-mh-slate-400 shrink-0">
                          <UserX size={13} />
                        </div>
                        <span className="text-[11px] text-mh-slate-400">{tx('None')}</span>
                      </div>
                    )}
                    <ChevronDown
                      size={11}
                      className={cn(
                        'text-mh-slate-400 transition-transform duration-200',
                        showAdventurerPicker && 'rotate-180',
                      )}
                    />
                  </button>

                  {/* Adventurer Icon Popover */}
                  {showAdventurerPicker && (
                    <div className="absolute right-0 top-full mt-1.5 z-50 w-72 sm:w-80 bg-mh-slate-900/95 border border-white/15 rounded-2xl shadow-2xl p-3 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 space-y-2.5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2 text-xs font-bold text-mh-slate-300">
                        <span>{tx('Select Adventurer')}</span>
                        {wearerId && (
                          <button
                            type="button"
                            onClick={() => {
                              handleWearerChange('');
                              setShowAdventurerPicker(false);
                            }}
                            className="text-[10px] text-red-300 hover:text-red-200 transition-colors flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-red-500/10 cursor-pointer"
                          >
                            <UserX size={11} />
                            <span>{tx('Clear')}</span>
                          </button>
                        )}
                      </div>

                      {/* Grid of character icons */}
                      <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
                        {/* None button */}
                        <button
                          type="button"
                          onClick={() => {
                            handleWearerChange('');
                            setShowAdventurerPicker(false);
                          }}
                          className={cn(
                            'w-full flex items-center gap-2.5 p-1.5 rounded-xl border transition-all text-left cursor-pointer',
                            !wearerId
                              ? 'border-amber-400/80 bg-amber-500/15 ring-1 ring-amber-400/40 text-amber-200'
                              : 'border-white/10 bg-white/5 hover:bg-white/10 text-mh-slate-300 hover:text-white',
                          )}
                        >
                          <div className="w-8 h-8 rounded-lg border border-white/20 bg-black/40 flex items-center justify-center shrink-0">
                            <UserX size={16} className="text-mh-slate-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold">{tx('No Adventurer')}</div>
                            <div className="text-[10px] text-mh-slate-400">{tx('Evaluate base universal power')}</div>
                          </div>
                          {!wearerId && <Check size={14} className="text-amber-400 shrink-0" />}
                        </button>

                        {/* Owned Adventurers Icon Grid */}
                        {adventurerGroups.owned.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-mh-slate-400 uppercase tracking-wider block px-1">
                              {tx('Owned Characters')}
                            </span>
                            <div className="grid grid-cols-5 gap-1.5">
                              {adventurerGroups.owned.map((adv) => {
                                const isSelected = wearerId === adv.id;
                                const el = toPowerElement(adv.element_specialization);
                                return (
                                  <button
                                    key={adv.id}
                                    type="button"
                                    onClick={() => {
                                      handleWearerChange(adv.id);
                                      setShowAdventurerPicker(false);
                                    }}
                                    title={
                                      adv.is_default
                                        ? tx('Fated Adventurer (your Hunter)')
                                        : `${adv.name}${el ? ` · ${el}` : ''}${adv.rarity ? ` (${adv.rarity})` : ''}`
                                    }
                                    className={cn(
                                      'relative group/icon p-1 rounded-xl border transition-all flex flex-col items-center cursor-pointer',
                                      isSelected
                                        ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40'
                                        : 'border-white/10 bg-black/40 hover:bg-white/10 hover:border-white/20',
                                    )}
                                  >
                                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-mh-slate-950 border border-white/10 flex items-center justify-center">
                                      {adv.image ? (
                                        <img
                                          src={adv.image}
                                          alt={tx(adv.name)}
                                          className="w-full h-full object-cover group-hover/icon:scale-105 transition-transform"
                                        />
                                      ) : (
                                        <span className="text-[10px] font-bold text-mh-slate-400">
                                          {tx(adv.name.slice(0, 3))}
                                        </span>
                                      )}
                                    </div>
                                    {adv.is_default && (
                                      <span className="absolute -top-1 -right-1 bg-amber-500 text-black text-[8px] font-extrabold px-1 rounded-full shadow">
                                        {tx('YOU')}
                                      </span>
                                    )}
                                    {isSelected && !adv.is_default && (
                                      <span className="absolute -top-1 -right-1 bg-amber-400 text-black rounded-full p-0.5 shadow">
                                        <Check size={8} strokeWidth={3} />
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Not Owned Adventurers Icon Grid */}
                        {adventurerGroups.notOwned.length > 0 && (
                          <div className="space-y-1 pt-1 border-t border-white/10">
                            <span className="text-[10px] font-bold text-mh-slate-500 uppercase tracking-wider block px-1">
                              {tx('Other Characters')}
                            </span>
                            <div className="grid grid-cols-5 gap-1.5">
                              {adventurerGroups.notOwned.map((adv) => {
                                const isSelected = wearerId === adv.id;
                                const el = toPowerElement(adv.element_specialization);
                                return (
                                  <button
                                    key={adv.id}
                                    type="button"
                                    onClick={() => {
                                      handleWearerChange(adv.id);
                                      setShowAdventurerPicker(false);
                                    }}
                                    title={`${adv.name}${el ? ` · ${el}` : ''}${adv.rarity ? ` (${adv.rarity})` : ''} (Not owned)`}
                                    className={cn(
                                      'relative group/icon p-1 rounded-xl border transition-all flex flex-col items-center opacity-70 hover:opacity-100 cursor-pointer',
                                      isSelected
                                        ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40 opacity-100'
                                        : 'border-white/10 bg-black/40 hover:bg-white/10 hover:border-white/20',
                                    )}
                                  >
                                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-mh-slate-950 border border-white/10 flex items-center justify-center">
                                      {adv.image ? (
                                        <img
                                          src={adv.image}
                                          alt={tx(adv.name)}
                                          className="w-full h-full object-cover group-hover/icon:scale-105 transition-transform"
                                        />
                                      ) : (
                                        <span className="text-[10px] font-bold text-mh-slate-400">
                                          {tx(adv.name.slice(0, 3))}
                                        </span>
                                      )}
                                    </div>
                                    {isSelected && (
                                      <span className="absolute -top-1 -right-1 bg-amber-400 text-black rounded-full p-0.5 shadow">
                                        <Check size={8} strokeWidth={3} />
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {activePresetElement && (
                <p className="text-[11px] text-amber-200/90 leading-relaxed">
                  {tx('Weights set for a')}{' '}{tx(activePresetElement)}{' '}{tx('adventurer:')}{' '}{tx(activePresetElement)}{' '}{tx('Attack 85%, Damage, Defense and Physical Attack 5% each. Other elemental attacks are Inactive on them and don\'t count.')}
                </p>
              )}
              {wearerIsHunter && (
                <p className="text-[11px] text-sky-200/90 leading-relaxed">
                  {tx('Your Hunter\'s useful stats depend on your weapon, so set the weights to match it below.')}
                </p>
              )}

              <p className="text-[10px] text-mh-slate-500 leading-relaxed">
                {tx('Weights split 100% across the stats you want. Each roll is scored against the best possible roll of that stat on a')}{' '}{tx(cardQuality)}{' '}{tx('card, so a perfect card scores 100. Players using the same preset get scores they can compare directly. Shares are a guide, not exact damage maths.')}
              </p>

              {/* Custom Weight Sliders (if opened) */}
              {showWeightSliders &&
                (() => {
                  const total = totalShare(customWeights);
                  return (
                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2.5 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                        <span className="text-mh-slate-400">
                          {tx('Split 100% across the stats you want (0% = not counted).')}{' '}<b>0</b>{' '}{tx('clears a stat,')}{' '}
                          <b>{tx('Max')}</b>{' '}{tx('gives it whatever is left.')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActivePreset('custom');
                              setCustomWeights({});
                            }}
                            disabled={total === 0}
                            className="px-2 py-0.5 rounded-lg text-[10px] font-bold border bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10 disabled:opacity-30"
                          >
                            {tx('Zero all')}
                          </button>
                          <span
                          className={cn(
                            'font-mono font-bold px-2 py-0.5 rounded',
                            total === 100 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300',
                          )}
                        >
                          {total}% / 100%
                        </span>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={cn('h-full transition-all', total === 100 ? 'bg-emerald-400' : 'bg-amber-400')}
                          style={{ width: `${Math.min(100, total)}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {possibleResketchEffects.map((eff) => {
                          const current = customWeights[eff] ?? 0;
                          const maxForThis = 100 - (total - current);
                          const setShare = (val: number) => {
                            setActivePreset('custom');
                            setCustomWeights({ ...customWeights, [eff]: val });
                          };
                          const btn =
                            'px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors disabled:opacity-30 disabled:cursor-not-allowed';
                          return (
                            <div
                              key={eff}
                              className={cn(
                                'flex items-center justify-between gap-2 p-1.5 rounded',
                                current > 0 ? 'bg-amber-500/10' : 'bg-white/5',
                              )}
                            >
                              <span className={cn('truncate', current > 0 ? 'text-white' : 'text-mh-slate-400')}>{tx(eff)}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setShare(0)}
                                  disabled={current === 0}
                                  title={tx('Set {eff} to 0% (not counted)', { eff })}
                                  className={cn(btn, 'bg-white/5 border-white/15 text-mh-slate-300 hover:bg-white/10')}
                                >
                                  0
                                </button>
                                <input
                                  type="number"
                                  step="1"
                                  min="0"
                                  max={maxForThis}
                                  value={current}
                                  onChange={(e) => {
                                    const raw = Math.round(parseFloat(e.target.value) || 0);
                                    const val = Math.max(0, Math.min(raw, maxForThis));
                                    setActivePreset('custom');
                                    setCustomWeights({ ...customWeights, [eff]: val });
                                  }}
                                  className="w-14 bg-mh-slate-900 border border-white/20 rounded px-1.5 py-0.5 text-right font-mono font-bold text-amber-300"
                                />
                                <span className="text-mh-slate-500 font-mono">%</span>
                                <button
                                  type="button"
                                  onClick={() => setShare(maxForThis)}
                                  disabled={current === maxForThis}
                                  title={tx('Give {eff} the remaining {value}%', { eff, value: 100 - total })}
                                  className={cn(
                                    btn,
                                    'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25',
                                  )}
                                >
                                  {tx('Max')}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {total !== 100 && total > 0 && (
                        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-amber-200">
                          <span>{100 - total}{tx('% unallocated.')}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setActivePreset('custom');
                              setCustomWeights(balanceTo100(customWeights));
                            }}
                            className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 font-semibold"
                          >
                            {tx('Scale to 100%')}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
            </div>

            {/* 5 Resketch Slots Grid */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
                {Array.from({ length: 5 }).map((_, slotIdx) => {
                  const isUnlocked = slotIdx < unlockedResketchCount;
                  const slotData = resketchSlots[slotIdx] || { effect: '', value: '' };
                  const availableValues = getValuesForEffect(slotData.effect);
                  const rollQuality = getSlotRollQuality(slotData.effect, slotData.value);
                  const slotTheme = getRarityTheme(rollQuality);
                  const slotFilled = isUnlocked && Boolean(slotData.effect) && slotData.value !== '';
                  const slotDesc = slotFilled && calc ? calc.describeSlot(cardQuality, slotData.effect, slotData.value) : null;
                  const slotWeight = customWeights[slotData.effect] ?? 0;
                  const slotPoints = slotFilled ? (scoreWeights[slotData.effect] ?? 0) * (slotData.value as number) : null;
                  const slotRollPct =
                    slotFilled && statMax[slotData.effect] ? ((slotData.value as number) / statMax[slotData.effect]) * 100 : null;

                  const isFlashed = flashedSlots.includes(slotIdx);

                  return (
                    <div
                      key={slotIdx}
                      className={cn(
                        'p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all duration-300',
                        isUnlocked
                          ? cn(slotTheme.bg, slotTheme.border, slotTheme.glow)
                          : 'bg-black/20 border-white/5 opacity-40',
                        isFlashed && 'ring-2 ring-amber-400 scale-[1.03] shadow-[0_0_20px_rgba(251,191,36,0.45)]',
                      )}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className={slotTheme.text}>{tx('Slot #')}{slotIdx + 1}</span>
                        {!isUnlocked && (
                          <span className="text-[9px] text-mh-slate-500 font-mono">{tx('Lv.')}{' '}{(slotIdx + 1) * 2}</span>
                        )}
                        {rollQuality && (
                          <span className={cn('text-[9px] font-mono px-1.5 py-0.5 rounded uppercase', slotTheme.badge)}>
                            {tx(rollQuality)}
                          </span>
                        )}
                      </div>

                      {isUnlocked ? (
                        <div className="space-y-1.5">
                          {/* Effect Select */}
                          <select
                            value={slotData.effect}
                            onChange={(e) => {
                              const newEff = e.target.value;
                              const next = [...resketchSlots];
                              next[slotIdx] = { effect: newEff, value: '' };
                              setResketchSlots(next);
                            }}
                            className="w-full bg-mh-slate-900 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none cursor-pointer truncate"
                          >
                            <option value="">{tx('Select Effect…')}</option>
                            {possibleResketchEffects.map((eff) => (
                              <option key={eff} value={eff}>
                                {tx(eff)}
                              </option>
                            ))}
                          </select>

                          {/* Value Select */}
                          <select
                            value={slotData.value}
                            disabled={!slotData.effect}
                            onChange={(e) => {
                              const next = [...resketchSlots];
                              next[slotIdx] = {
                                ...next[slotIdx],
                                value: e.target.value === '' ? '' : parseFloat(e.target.value),
                              };
                              setResketchSlots(next);
                            }}
                            className="w-full bg-mh-slate-900 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none cursor-pointer disabled:opacity-40 font-mono"
                          >
                            <option value="">{tx('Select Value…')}</option>
                            {availableValues.map((v, i) => (
                              <option key={i} value={v.value}>
                                {tx(v.raw)} ({tx(v.rollQuality)})
                              </option>
                            ))}
                          </select>

                          {/* Individual slot rank */}
                          {slotDesc && slotDesc.rank && (
                            <div className="text-[10px] text-mh-slate-400 flex items-center justify-between pt-1 border-t border-white/5 font-mono">
                              <span>{tx('Rank')}{' '}{slotDesc.rank}/{slotDesc.ofValues}</span>
                              <span className="text-amber-400 font-bold">{tx('Max:')}{' '}{slotDesc.best}</span>
                            </div>
                          )}

                          {/* Points this slot adds to the set score */}
                          {slotPoints !== null && (
                            <div
                              className={cn(
                                'text-[10px] font-mono font-bold text-center rounded px-1 py-0.5',
                                slotWeight > 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/5 text-mh-slate-500',
                              )}
                              title={
                                slotWeight > 0
                                  ? tx('Roll is {value}% of the best {effect}; {effect2} has a {slotWeight}% share. Each slot can add up to {value2} pts.', { value: Math.round(slotRollPct ?? 0), effect: slotData.effect, effect2: slotData.effect, slotWeight, value2: scoreText(100 / Math.max(1, unlockedResketchCount)) })
                                  : tx('{effect} has a 0% share with the current weights, so it adds nothing to the score', { effect: slotData.effect })
                              }
                            >
                              {slotWeight > 0
                                ? tx('+{value} pts · {value2}% roll', { value: scoreText(slotPoints), value2: Math.round(slotRollPct ?? 0) })
                                : tx('0 pts · not counted')}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-4 text-mh-slate-600 text-[10px]">
                          <span>{tx('🔒 Locked')}</span>
                          <span>{tx('Unlocks at Lv.')}{' '}{(slotIdx + 1) * 2}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Reset Slots button */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResketchSlots(EMPTY_SLOTS());
                    setFlashedSlots([]);
                    setSimResetSignal((n) => n + 1);
                  }}
                  className="flex items-center gap-1 text-[11px] text-mh-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw size={12} />
                  {tx('Reset Slots')}
                </button>
              </div>
            </div>

            {/* ── Interactive Upgrade, Sketch & Resketch Simulator ── */}
            <VisageResketchSimulator
              calc={calc}
              cardId={selectedMonsterId}
              cardQuality={cardQuality}
              cardLevel={cardLevel}
              unlockedResketchCount={unlockedResketchCount}
              resketchSlots={resketchSlots}
              scoreWeights={scoreWeights}
              customWeights={customWeights}
              wearerElement={wearerElement}
              currentPower={powerResult.power}
              currentScore={resketchAnalysis ? resketchAnalysis.currentScore : null}
              chanceBetterPerResketch={resketchAnalysis ? resketchAnalysis.chanceBetterPerResketch : null}
              canScore={totalShare(customWeights) > 0}
              resetSignal={simResetSignal}
              isHighlighted={isSimHighlighted}
              onApplyLevelAndSlots={handleSimApplyLevelAndSlots}
              onClearCard={handleClearAll}
            />

            {/* ── What the score counts ── */}
            {resketchAnalysis &&
              (() => {
                const ignored = Array.from(
                  new Set(
                    resketchSlots
                      .slice(0, unlockedResketchCount)
                      .filter((s) => s.effect && s.value !== '' && !(customWeights[s.effect] > 0))
                      .map((s) => s.effect),
                  ),
                );
                const presetLabel = activePresetLabel;
                return (
                  <div className="space-y-2">
                    {ignored.length > 0 && (
                      <div className="p-3 rounded-xl border bg-amber-500/10 border-amber-500/40 text-amber-100 flex items-start gap-2.5 text-[11px] leading-relaxed">
                        <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                        <p>
                          <span className="font-bold">{tx(ignored.join(', '))}</span>{' '}
                          {ignored.length > 1 ? tx('aren\'t') : tx('isn\'t')}{' '}{tx('counted with')}{' '}
                          {presetLabel ? tx('the {presetLabel} preset', { presetLabel }) : tx('your custom weights')}{tx(', so changing')}{' '}
                          {ignored.length > 1 ? tx('those values') : tx('that value')}{' '}{tx('won\'t move the score or odds. Pick another preset or use Customize Weights if you want')}{' '}{ignored.length > 1 ? 'them' : 'it'}{' '}{tx('counted.')}
                        </p>
                      </div>
                    )}
                    <p className="text-[10px] text-mh-slate-500 leading-relaxed">
                      {tx('The score, percentile and odds below only use your resketch slots. Base effects can\'t be changed by a resketch, so they\'re rated separately in Base Effects Assessment above.')}
                    </p>
                  </div>
                );
              })()}

            {/* ── Calculation Results Dashboard ── */}
            {unlockedResketchCount === 0 ? (
              <div className="p-6 rounded-xl bg-black/30 border border-white/5 text-center text-xs text-mh-slate-500 space-y-1">
                <HelpCircle size={20} className="mx-auto text-mh-slate-600 mb-1" />
                <p>{tx('Resketch slots unlock from card Lv. 2. Raise the card level above to evaluate slots.')}</p>
              </div>
            ) : totalShare(customWeights) === 0 ? (
              <div className="p-6 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center text-xs text-amber-200 space-y-1">
                <Sliders size={20} className="mx-auto text-amber-400 mb-1" />
                <p>{tx('Give at least one stat a share in Customize Weights (or pick a preset) to score this card.')}</p>
              </div>
            ) : !resketchAnalysis ? (
              <div className="p-6 rounded-xl bg-black/30 border border-white/5 text-center text-xs text-mh-slate-500 space-y-1">
                <HelpCircle size={20} className="mx-auto text-mh-slate-600 mb-1" />
                <p>
                  {tx('Enter the effect and value in each of your')}{' '}{unlockedResketchCount}{' '}{tx('unlocked slot')}
                  {unlockedResketchCount > 1 ? 's' : ''}{' '}{tx('to calculate resketch odds.')}
                </p>
              </div>
            ) : !allSlotsFilled ? (
              <div className="p-4 rounded-xl border bg-sky-950/40 border-sky-500/40 text-sky-100 flex items-start gap-3">
                <Info size={20} className="shrink-0 mt-0.5 text-sky-300" />
                <div className="space-y-1 text-xs">
                  <p className="font-display font-bold text-sm tracking-wide">
                    {tx('Fill all')}{' '}{unlockedResketchCount}{' '}{tx('unlocked slots for a reroll verdict (')}{filledSlotCount}/
                    {unlockedResketchCount}{' '}{tx('entered)')}
                  </p>
                  <p className="opacity-90 leading-relaxed text-[11px]">
                    {tx('A resketch rerolls every unlocked slot at once, so the odds compare your whole set against a new full set. Blank slots count as 0, as if they held a stat you don\'t want, so your current')}{' '}
                    <span className="font-mono font-bold">{tx(scoreText(resketchAnalysis.currentScore))} / 100</span>{' '}{tx('is a minimum and your card would look worse than it really is. Enter the stats you actually have, even ones you don\'t want.')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {/* Metric 1: Current Score */}
                  <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-mh-slate-400 tracking-wider">
                      {tx('Current Set Score')}
                    </span>
                    <div className="font-mono text-2xl font-black text-white">
                      {tx(scoreText(resketchAnalysis.currentScore))}
                      <span className="text-sm text-mh-slate-500 font-bold"> / 100</span>
                    </div>
                    <span className={cn('text-[10px]', isCustomWeights ? 'text-amber-300' : 'text-mh-slate-500')}>
                      {isCustomWeights
                        ? tx('Custom weights: only comparable with the same weights')
                        : tx('{activePresetLabel} standard: comparable with other players', { activePresetLabel })}
                    </span>
                  </div>

                  {/* Metric 2: Percentile */}
                  <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-mh-slate-400 tracking-wider">
                      {tx('Percentile Rank')}
                    </span>
                    <div className="font-mono text-2xl font-black text-[#FFD700]">
                      {tx(pct(resketchAnalysis.currentSetIsBetterThan, 1))}
                    </div>
                    <span className="text-[10px] text-mh-slate-400">{tx('Of possible sets score lower')}</span>
                  </div>

                  {/* Metric 3: Chance to Improve */}
                  <div
                    className={cn(
                      'p-3.5 rounded-xl border space-y-1',
                      resketchAnalysis.chanceBetterPerResketch > 0.4
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : resketchAnalysis.chanceBetterPerResketch < 0.1
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-white/5 border-white/10 text-white',
                    )}
                  >
                    <span className="text-[10px] uppercase font-bold opacity-80 tracking-wider">
                      {tx('Chance Better / Roll')}
                    </span>
                    <div className="font-mono text-2xl font-black">
                      {tx(pct(resketchAnalysis.chanceBetterPerResketch, 2))}
                    </div>
                    <span className="text-[10px] opacity-75">{tx('Per resketch attempt')}</span>
                  </div>

                  {/* Metric 4: Cost per attempt with consumable icons */}
                  <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-mh-slate-400 tracking-wider block">
                      {tx('Cost Per Resketch')}
                    </span>
                    <div className="flex items-center gap-2 font-mono text-base font-bold text-white">
                      <img
                        src={BRUSH_CONFIG[cardQuality].icon}
                        alt={tx(resketchAnalysis.costPerResketch.item)}
                        className="w-5 h-5 object-contain shrink-0"
                      />
                      <span className="text-amber-300">
                        {resketchAnalysis.costPerResketch.count}x {tx(resketchAnalysis.costPerResketch.item)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-mh-slate-300 font-mono">
                      <img src={ZENNY_ICON} alt={tx('Zenny')} className="w-4 h-4 object-contain shrink-0" />
                      <span>{tx(resketchAnalysis.costPerResketch.zenny.toLocaleString())}{' '}{tx('Zenny')}</span>
                    </div>
                  </div>
                </div>

                {/* ── Actionable Verdict Banner ── */}
                {resketchVerdict && (
                  <div className={cn('p-4 rounded-xl border flex items-start gap-3 shadow-lg', resketchVerdict.style)}>
                    <TrendingUp size={22} className="shrink-0 mt-0.5 text-amber-400" />
                    <div className="space-y-1 text-xs">
                      <span className="font-display font-bold text-sm tracking-wide">{tx(resketchVerdict.title)}</span>
                      <p className="opacity-90 leading-relaxed text-[11px]">{tx(resketchVerdict.body)}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          CARD POWER: HOW IT'S CALCULATED
         ══════════════════════════════════════════════════════ */}
      <section
        id="power-explained"
        className="mho-panel rounded-2xl p-4 sm:p-5 border border-white/10 space-y-5 shadow-xl scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="flex items-center gap-2">
            <img
              src="/img/ui/Visage_Power.png"
              alt=""
              draggable={false}
              className="w-5 h-5 object-contain shrink-0 drop-shadow"
            />
            <h2 className="font-display text-sm font-bold tracking-wide uppercase text-white">
              {tx('Card Power: how it\'s calculated')}
            </h2>
          </div>
          <span className="text-[10px] text-mh-slate-500 font-mono">
            {tx('Game data 1.0.9.4 · checked against 12 cards read in game')}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100 leading-relaxed">
          <span className="font-bold">{tx('Power = level points + points from each resketch effect')}</span>{tx(', added up and then rounded down. The two base effects at the top of the card never add power. The same rules apply to every visage, so only the card and the element of whoever wears it matter.')}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* What changes power */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-mh-gold-400">{tx('What changes a card\'s power')}</h3>
            <div className="rounded-xl border border-white/10 overflow-hidden text-xs">
              {(
                [
                  {
                    what: msg('Card rarity & level'),
                    how: '+45 to +300',
                    tone: 'gold',
                    note: msg('The biggest part. Every level adds more, and Superior cards start highest.'),
                  },
                  { what: msg('Physical Attack +N'), how: 'N × 1', tone: 'slate', note: msg('Always counts, whoever wears the card.') },
                  {
                    what: msg('Fire / Water / Ice / Thunder / Dragon Attack +N'),
                    how: 'N × 2 or 0',
                    tone: 'green',
                    note: msg('Doubled if it matches the wearer\'s element. Otherwise it\'s Inactive and adds nothing.'),
                  },
                  { what: msg('Damage %'), how: msg('points × 1.5'), tone: 'amber', note: msg('Points from the value table below.') },
                  {
                    what: msg('Elemental Critical Damage %'),
                    how: msg('points × 1.5'),
                    tone: 'amber',
                    note: msg('Only × 1 on a Hunter with a non-elemental weapon (shown as Inactive but still counts).'),
                  },
                  { what: msg('Defense'), how: msg('points × 1'), tone: 'slate', note: msg('Points from the value table below.') },
                  { what: msg('Base effects (top two)'), how: '0', tone: 'red', note: msg('Never add power.') },
                ] as const
              ).map((row, i) => (
                <div
                  key={row.what}
                  className={cn('grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 px-3 py-2', i > 0 && 'border-t border-white/5')}
                >
                  <span className="font-semibold text-white">{tx(row.what)}</span>
                  <span
                    className={cn(
                      'row-span-2 self-center font-mono font-bold text-[11px] px-2 py-0.5 rounded-md border whitespace-nowrap',
                      row.tone === 'gold' && 'bg-amber-500/15 border-amber-500/40 text-amber-300',
                      row.tone === 'green' && 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
                      row.tone === 'amber' && 'bg-orange-500/15 border-orange-500/40 text-orange-300',
                      row.tone === 'slate' && 'bg-white/5 border-white/15 text-mh-slate-200',
                      row.tone === 'red' && 'bg-red-500/10 border-red-500/30 text-red-300',
                    )}
                  >
                    {tx(row.how)}
                  </span>
                  <span className="text-[11px] text-mh-slate-400 leading-snug">{tx(row.note)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Live breakdown */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-mh-gold-400 flex flex-wrap items-baseline gap-x-2">
              <span>{tx('Your card right now')}</span>
              <span className="text-[10px] normal-case tracking-normal font-normal text-mh-slate-400">{tx(wearerLabel)}</span>
            </h3>
            <div className="rounded-xl border border-white/10 overflow-hidden text-xs">
              {powerResult.breakdown.map((row, i) => {
                const inactive = row.note === 'Inactive' || row.note === 'unknown value';
                const chip =
                  i === 0
                    ? msg('level points')
                    : row.note === 'always'
                      ? '× 1'
                      : row.note === 'matches element ×2'
                        ? '× 2 matches element'
                        : row.note === '×1.5'
                          ? `${Math.round(row.points / 1.5)} × 1.5`
                          : row.note === 'Inactive (non-elemental weapon) ×1'
                            ? '× 1 non-elemental weapon'
                            : row.note === 'Inactive'
                              ? 'Inactive: element not matched'
                              : row.note === 'unknown value'
                                ? 'value not in table'
                                : '× 1';
                return (
                  <div
                    key={`${row.part}-${i}`}
                    className={cn('flex items-center gap-2 px-3 py-1.5', i > 0 && 'border-t border-white/5', inactive && 'opacity-60')}
                  >
                    <span className="flex-1 text-mh-slate-200 truncate">{tx(row.part)}</span>
                    <span
                      className={cn(
                        'text-[10px] font-mono px-1.5 py-0.5 rounded',
                        row.note === 'matches element ×2'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : inactive
                            ? 'bg-red-500/10 text-red-300'
                            : 'bg-white/5 text-mh-slate-400',
                      )}
                    >
                      {tx(chip)}
                    </span>
                    <span className="w-12 text-right font-mono font-bold text-white">
                      {Number.isInteger(row.points) ? row.points : tx(row.points.toFixed(1))}
                    </span>
                  </div>
                );
              })}
              <div className="flex items-center gap-2 px-3 py-2 border-t border-amber-500/30 bg-amber-500/10">
                <span className="flex-1 inline-flex items-center gap-1.5 font-bold text-amber-200">
                  <img
                    src="/img/ui/Visage_Power.png"
                    alt=""
                    draggable={false}
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  {tx('Power (rounded down)')}
                </span>
                <span className="font-mono font-black text-amber-300 text-sm">{powerResult.power}</span>
              </div>
            </div>
            {powerCard.randomEffects.length === 0 && (
              <p className="text-[11px] text-mh-slate-500">
                {tx('Enter your resketch slots above to see what each one adds.')}
              </p>
            )}

            {/* Same card on each element */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-semibold text-mh-slate-300">{tx('The same card worn by each element')}</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'base', label: msg('No match'), el: null },
                    ...POWER_ELEMENTS.map((el) => ({ key: el, label: el, el: el as WearerElement })),
                    { key: 'None', label: msg('Hunter, non-elemental'), el: 'None' as WearerElement },
                  ] as Array<{ key: keyof typeof powerByElement; label: string; el: WearerElement }>
                ).map((opt) => {
                  const value = powerByElement[opt.key];
                  const best = Math.max(...POWER_ELEMENTS.map((el) => powerByElement[el]));
                  const isCurrent = opt.el === wearerElement;
                  const isBest = opt.el !== null && opt.el !== 'None' && value === best && best > powerByElement.base;
                  return (
                    <span
                      key={opt.key}
                      className={cn(
                        'px-2 py-1 rounded-lg border text-[11px] font-mono',
                        isCurrent
                          ? 'bg-amber-500/20 border-amber-500/60 text-amber-200'
                          : isBest
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                            : 'bg-white/5 border-white/10 text-mh-slate-300',
                      )}
                      title={isCurrent ? tx('Current wearer') : isBest ? tx('Highest power for this card') : undefined}
                    >
                      {tx(opt.label)} <span className="font-bold text-white">{value}</span>
                      {isBest && ' ★'}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Level points */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-mh-gold-400">{tx('Level points by rarity')}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] font-mono border-separate border-spacing-0.5">
              <thead>
                <tr className="text-mh-slate-500">
                  <th className="text-left font-semibold px-1.5">{tx('Rarity')}</th>
                  {Array.from({ length: 10 }, (_, i) => (
                    <th key={i} className={cn('font-semibold px-1', i + 1 === cardLevel && 'text-amber-300')}>
                      {tx('Lv')}{' '}{i + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {([msg('Superior'), msg('Epic'), msg('Rare')] as const).map((q) => {
                  const theme = getRarityTheme(q);
                  return (
                    <tr key={q}>
                      <td className={cn('px-1.5 font-sans font-bold', theme.text)}>{tx(q)}</td>
                      {LEVEL_POINTS[q].map((pts, i) => {
                        const current = q === cardQuality && i + 1 === cardLevel;
                        return (
                          <td
                            key={i}
                            className={cn(
                              'text-center rounded px-1 py-1',
                              current ? 'bg-amber-500/25 text-amber-200 font-black ring-1 ring-amber-400/70' : 'bg-white/5 text-mh-slate-300',
                            )}
                          >
                            {pts}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Value → points table for the current rarity */}
        <details className="group rounded-xl border border-white/10 bg-black/20">
          <summary className="cursor-pointer list-none px-3 py-2 text-xs font-semibold text-mh-slate-200 flex items-center justify-between">
            <span>{tx('Points for Damage, Elemental Critical Damage and Defense on a')}{' '}{tx(cardQuality)}{' '}{tx('card')}</span>
            <ChevronDown size={14} className="text-mh-slate-400 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-3 pb-3 space-y-2">
            {Object.entries(EFFECT_POINTS[cardQuality]).map(([effect, table]) => (
              <div key={effect} className="space-y-1">
                <div className="text-[11px] font-bold text-white">
                  {tx(effect)}{' '}
                  <span className="font-normal text-mh-slate-400">
                    {effect === 'Defense' ? '(× 1)' : tx('(× 1.5 on the card, these are the points before it)')}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(table).map(([value, pts]) => {
                    const onCard = powerCard.randomEffects.some((fx) => fx.effect === effect && String(fx.value) === value);
                    return (
                      <span
                        key={value}
                        className={cn(
                          'text-[10px] font-mono px-1.5 py-0.5 rounded border',
                          onCard ? 'bg-amber-500/20 border-amber-500/60 text-amber-200' : 'bg-white/5 border-white/10 text-mh-slate-300',
                        )}
                      >
                        {effect === 'Defense' ? tx(value) : `${value}%`} → {pts}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="text-[10px] text-mh-slate-500">
              {tx('Physical and elemental Attack need no table: their points are the value shown on the card.')}
            </p>
          </div>
        </details>

        <ul className="text-[11px] text-mh-slate-400 leading-relaxed list-disc pl-4 space-y-0.5">
          <li>
            {tx('Picking an adventurer above uses their element. For your own Hunter, use your weapon\'s element, or non-elemental.')}
          </li>
          <li>{tx('The core slot bonus from Proof of Mastery isn\'t part of the number shown on the card.')}</li>
          <li>{tx('New monsters and adventurers don\'t change these rules; only a game rebalance would.')}</li>
        </ul>
      </section>

      {/* ── Export Card Image Modal ── */}
      <VisageScanModal
        open={showScanModal}
        onClose={() => setShowScanModal(false)}
        visages={dbVisages}
        onApply={applyScan}
        analyse={analyseScan}
        onOpenCompare={(focus) => navigate('/gallery/compare', focus ? { state: { focus } } : undefined)}
        onOpenVideo={() => setShowVideoImport(true)}
      />
      <VisageVideoImport open={showVideoImport} onClose={() => setShowVideoImport(false)} visages={dbVisages} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />

      <ExportVisageCardModal
        open={showExportModal}
        onClose={() => setShowExportModal(false)}
        buildData={buildExportData}
        hasSketch={Boolean(currentCard?.monster_sketch)}
        cardName={currentCard?.name || 'Visage Card'}
      />
    </div>
  );
}
