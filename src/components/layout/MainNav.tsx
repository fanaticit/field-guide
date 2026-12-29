// ─────────────────────────────────────────────────────────────
// MainNav.tsx — Icon-button main navigation.
//
// Layout (pure CSS, see "MAIN NAVIGATION" in index.css):
//   • Desktop / mobile landscape → floating rail on the LEFT
//   • Mobile portrait            → floating bar at the BOTTOM
// The active item is lifted out of the bar in a notched bubble.
// Click any item to open its sub-menu (Gallery goes straight to its guide,
// whose floating bar lists the Gallery's pages).
//
// Every icon wears its group's colour (Home, Armory, Gallery, Challenges, Seasonal, Speed Runs),
// so a page that sits on the bar by itself still shows which group it is
// in; its group icon is marked too. Group pop-ups always list every page
// of the group. On desktop, hovering the book (home) icon opens a map of
// every page.
//
// Pages pop out of their group onto the bar as it gets room, in a set order
// (DEFAULT_SPILL_ORDER). Any page in a group menu or the map can be pinned
// (pin icon); pinned pages pop out first, in the order they were pinned, and
// the set order carries on after them. The eye button turns "pinned pages
// first" on and off without losing the pins. Saved in localStorage (uiStore).
//
// Every item that leads to a page is a real link (<a href>), so search
// engines and AI crawlers can follow the navigation. Section icons link to
// their main page; a plain click opens the sub-menu instead, while
// Ctrl/Cmd/middle-click opens the page in a new tab as usual.
// ─────────────────────────────────────────────────────────────
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type React from 'react';
import {
  Sword,
  Shield,
  Sparkles,
  Target,
  UserCheck,
  Cat,
  Footprints,
  Settings,
  LogIn,
  LogOut,
  Languages,
  LayoutGrid,
  ChevronUp,
  Pin,
  X,
  ScrollText,
  Eye,
  UtensilsCrossed,
  ListChecks,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { Link, useLocation } from '../../i18n/router';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { useAuthStore, selectIsAdmin } from '../../store/authStore';
import { useBuildPlannerStore } from '../../store/buildPlannerStore';
import { useVisageBuilderStore } from '../../store/visageBuilderStore';
import { ensureUIStoreHydrated, useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES, themeToNavAccent } from '../../config/themes';
import { cn } from '../../lib/utils';
import { linkPath } from '../../seo/site';
import LoginModal from '../auth/LoginModal';
import FeedbackModal from '../feedback/FeedbackModal';
import { useAdminFeedbackCount, useUserFeedbackCount } from '../../hooks/useAdminFeedback';
import { useOvertakenModes } from '../../hooks/useOvertaken';
import { ReminderDot } from '../runs/parts';
import { useAlbumRewardClaim } from '../../hooks/useAlbumRewardClaim';
import { ALBUM_PAGE_ID, GALLERY_PAGES } from '../../lib/galleryPages';
import { useT } from '../../i18n/useT';
import { LanguageModal } from '../i18n/LanguageSwitcher';
import { ENABLED_LOCALES } from '../../i18n/locales';

interface SubNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Optional artwork that replaces the Lucide icon */
  iconSrc?: string;
  iconZoom?: number;
  active: boolean;
  /** Page this item links to */
  to?: string;
  /** Action for items that are not links (login, logout…) */
  onSelect?: () => void;
  badge?: number;
  /** This page also has its own icon on the bar */
  onRail?: boolean;
}

interface NavSection {
  id: string;
  path: string;
  label: string;
  description: string;
  iconSrc: string;
  // Full-bleed artwork is scaled down slightly so it fits inside the round bubble.
  iconZoom: number;
  accent: 'superior' | 'epic' | 'fine' | 'rare';
  active: boolean;
  subItems: SubNavItem[];
  /** What's new, shown as a reminder dot on the icon */
  news?: string;
  /** The icon goes straight to `path` (no pop-up list); its pages can still be pinned */
  direct?: boolean;
}

interface BarNavItem {
  id: string;
  label: string;
  iconSrc: string;
  iconZoom?: number;
  accent: 'superior' | 'epic' | 'fine' | 'rare';
  active: boolean;
  section?: NavSection;
  /** Page this item links to */
  to?: string;
  badge?: number;
}

/** True for clicks that should keep the browser's default link behaviour (new tab, etc.). */
function isModifiedClick(e: ReactMouseEvent) {
  return e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
}

function useNavCapacity(navRef: React.RefObject<HTMLElement | null>): number {
  // Starts at 0 so the pre-rendered HTML and the first render in the browser
  // match; the real capacity is measured before the first paint below.
  const [capacity, setCapacity] = useState<number>(0);

  useLayoutEffect(() => {
    const update = () => {
      if (typeof window === 'undefined') return;
      const isPortrait = window.matchMedia('(max-width: 1023px) and (orientation: portrait)').matches;

      if (isPortrait) {
        const w = navRef.current?.clientWidth || window.innerWidth;
        if (w >= 980) setCapacity(10);
        else if (w >= 920) setCapacity(9);
        else if (w >= 860) setCapacity(8);
        else if (w >= 800) setCapacity(7);
        else if (w >= 740) setCapacity(6);
        else if (w >= 680) setCapacity(5);
        else if (w >= 620) setCapacity(4);
        else if (w >= 560) setCapacity(3);
        else if (w >= 500) setCapacity(2);
        else if (w >= 440) setCapacity(1);
        else setCapacity(0);
      } else {
        const h = navRef.current?.clientHeight || window.innerHeight;
        if (h >= 1000) setCapacity(10);
        else if (h >= 940) setCapacity(9);
        else if (h >= 880) setCapacity(8);
        else if (h >= 820) setCapacity(7);
        else if (h >= 760) setCapacity(6);
        else if (h >= 700) setCapacity(5);
        else if (h >= 640) setCapacity(4);
        else if (h >= 580) setCapacity(3);
        else if (h >= 520) setCapacity(2);
        else if (h >= 460) setCapacity(1);
        else setCapacity(0);
      }
    };

    update();
    window.addEventListener('resize', update);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && navRef.current) {
      ro = new ResizeObserver(() => update());
      ro.observe(navRef.current);
    }

    return () => {
      window.removeEventListener('resize', update);
      ro?.disconnect();
    };
  }, [navRef]);

  return capacity;
}

const COOKIE_PAGE_VIEWS = 'fg_page_views';
const COOKIE_FEEDBACK_PROMPT_DISMISSED = 'fg_feedback_prompt_dismissed';
const COOKIE_FEEDBACK_TARGET_VIEWS = 'fg_feedback_target_views';

const INITIAL_TARGET_VIEWS = 10;
const LATER_INCREMENT = 30;
const PROMPT_DELAY_MS = 3000;

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(
    new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

function setCookie(name: string, value: string, days = 365) {
  if (typeof document === 'undefined') return;
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

/** Pin / unpin a page to the bar */
function PinButton({ label, pinned, onToggle, small }: { label: string; pinned: boolean; onToggle: () => void; small?: boolean }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={pinned}
      aria-label={pinned ? t('Unpin {page} from the bar', { page: label }) : t('Pin {page} to the bar', { page: label })}
      title={pinned ? t('Unpin from the bar') : t('Pin to the bar')}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md transition-colors cursor-pointer',
        small ? 'h-6 w-6' : 'h-7 w-7',
        pinned
          ? 'text-[var(--nav-accent)] hover:bg-white/5'
          : 'text-[#6B6E78] hover:bg-white/5 hover:text-white',
      )}
    >
      <Pin
        size={small ? 12 : 14}
        strokeWidth={2.25}
        className={cn('transition-transform', pinned ? 'fill-current' : 'rotate-45')}
        aria-hidden="true"
      />
    </button>
  );
}

/**
 * Turns "show pinned pages on the bar first" on or off.
 * Off → open eye ("show them first"); on → closed eye ("stop showing them first").
 * The closed eye's artwork is drawn smaller inside its square (70px vs 84px wide
 * in a 128px image), so it is scaled up to match the open eye.
 */
function PinsFirstToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={on}
      aria-label={on ? t('Stop showing pinned pages first') : t('Show pinned pages first')}
      title={on ? t('Stop showing pinned pages first') : t('Show pinned pages first')}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-white/10 cursor-pointer"
    >
      <img
        src={on ? '/img/ui/eye_close.png' : '/img/ui/eye_open.png'}
        alt=""
        draggable={false}
        className="h-full w-full object-contain"
        style={{ transform: `scale(${on ? 1.2 : 1})` }}
      />
    </button>
  );
}

export default function MainNav() {
  const t = useT();
  const [languageOpen, setLanguageOpen] = useState(false);
  const { pathname } = useLocation();
  const { user, profile, signOut } = useAuthStore();
  const isAdmin = useAuthStore(selectIsAdmin);
  const homeTheme = useUIStore((s) => s.sectionThemes['/'] ?? DEFAULT_SECTION_THEMES['/']);
  const challengesTheme = useUIStore((s) => s.sectionThemes['/challenges'] ?? DEFAULT_SECTION_THEMES['/challenges']);
  const armoryTheme = useUIStore((s) => s.sectionThemes['/armory'] ?? DEFAULT_SECTION_THEMES['/armory']);
  const galleryTheme = useUIStore((s) => s.sectionThemes['/gallery'] ?? DEFAULT_SECTION_THEMES['/gallery']);
  const seasonalTheme = useUIStore((s) => s.sectionThemes['/seasonal'] ?? DEFAULT_SECTION_THEMES['/seasonal']);
  const runsTheme = useUIStore((s) => s.sectionThemes['/speed-runs'] ?? DEFAULT_SECTION_THEMES['/speed-runs']);
  const pinnedNav = useUIStore((s) => s.pinnedNav);
  const pinsFirst = useUIStore((s) => s.pinsFirst);
  const togglePinnedNav = useUIStore((s) => s.togglePinnedNav);
  const setPinsFirst = useUIStore((s) => s.setPinsFirst);
  const { claimedAt: albumLv25At } = useAlbumRewardClaim();

  useEffect(() => {
    ensureUIStoreHydrated();
  }, []);

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [showFeedbackPrompt, setShowFeedbackPrompt] = useState(false);
  const lastPathRef = useRef<string | null>(null);
  const { data: unreadCount = 0 } = useAdminFeedbackCount();
  const { data: userUnreadCount = 0 } = useUserFeedbackCount();
  const overtaken = useOvertakenModes();
  const [openId, setOpenId] = useState<string | null>(null);
  const [anchorY, setAnchorY] = useState(0);
  const buttonRefs = useRef<Record<string, HTMLElement | null>>({});
  const navRef = useRef<HTMLElement | null>(null);
  const capacity = useNavCapacity(navRef);
  const [mapOpen, setMapOpen] = useState(false);
  const openIdRef = useRef<string | null>(null);
  openIdRef.current = openId;
  const mapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Track page views on unique route changes; show feedback popover on 10th page (or next target if 'Later' chosen)
  useEffect(() => {
    if (isAdmin || getCookie(COOKIE_FEEDBACK_PROMPT_DISMISSED) === '1') {
      return;
    }

    if (lastPathRef.current !== pathname) {
      lastPathRef.current = pathname;

      const currentViews = parseInt(getCookie(COOKIE_PAGE_VIEWS) || '0', 10) + 1;
      setCookie(COOKIE_PAGE_VIEWS, String(currentViews), 365);

      const rawTarget = parseInt(getCookie(COOKIE_FEEDBACK_TARGET_VIEWS) || '0', 10);
      const targetViews = rawTarget >= INITIAL_TARGET_VIEWS ? rawTarget : INITIAL_TARGET_VIEWS;

      if (currentViews >= targetViews) {
        const timer = window.setTimeout(() => {
          setShowFeedbackPrompt(true);
        }, PROMPT_DELAY_MS);
        return () => window.clearTimeout(timer);
      }
    }
  }, [pathname, isAdmin]);

  const dismissPermanently = () => {
    setShowFeedbackPrompt(false);
    setCookie(COOKIE_FEEDBACK_PROMPT_DISMISSED, '1', 365);
  };

  const handleLater = () => {
    setShowFeedbackPrompt(false);
    const currentViews = parseInt(getCookie(COOKIE_PAGE_VIEWS) || '0', 10);
    const nextTarget = currentViews + LATER_INCREMENT;
    setCookie(COOKIE_FEEDBACK_TARGET_VIEWS, String(nextTarget), 365);
  };

  const handleOpenFeedbackFromPrompt = () => {
    dismissPermanently();
    setFeedbackModalOpen(true);
  };

  const handleFeedbackButtonClick = () => {
    if (showFeedbackPrompt) {
      dismissPermanently();
    }
    setFeedbackModalOpen(true);
  };

  const isLoggedIn = !!user;
  const displayName = profile?.display_name ?? profile?.username ?? user?.email?.split('@')[0] ?? t('Hunter');

  // Return to the build the hunter is working on, if any.
  const plannerBuildId = useBuildPlannerStore((s) => s.buildId);
  const plannerPath = plannerBuildId ? `/armory/planner/${plannerBuildId}` : '/armory/planner';
  const visageSetBuildId = useVisageBuilderStore((s) => s.buildId);
  const visageSetPath = visageSetBuildId ? `/gallery/set?build=${visageSetBuildId}` : '/gallery/set';

  // Pages that pop out of their group onto the bar, in the order they pop out
  // as the bar gets more room (first = pops out first, goes back last).
  // Pages the hunter has pinned pop out before all of these (while "show
  // pinned pages first" is on), then this list carries on, skipping any page
  // that is already out.
  const DEFAULT_SPILL_ORDER = [
    'armory-armour',
    'gallery-check',
  ];

  const isArmourActive = pathname.startsWith('/armory/armour');
  const isWeaponsActive = pathname.startsWith('/challenges/weapons');
  const isMonstersActive = pathname.startsWith('/challenges/monsters');
  const isBuddiesActive = pathname.startsWith('/challenges/buddies');
  const isBuildPlannerActive = pathname.startsWith('/armory/planner') || pathname.startsWith('/build-planner');
  const isAdventurerActive = pathname.startsWith('/challenges/adventurers');
  const isUpdatesActive = pathname === '/updates';

  // You are somewhere in this group (before taking out pages that sit on the bar by themselves)
  const groupPathActive: Record<string, boolean> = {
    home: pathname === '/' || pathname === '/updates' || pathname === '/settings' || pathname.startsWith('/profile/') || pathname === '/spoilers',
    armory: pathname.startsWith('/armory') || pathname.startsWith('/build-planner'),
    gallery: pathname.startsWith('/gallery'),
    challenges: pathname.startsWith('/challenges'),
    seasonal: pathname.startsWith('/seasonal'),
    runs: pathname.startsWith('/speed-runs'),
  };

  const homeSection: NavSection = {
    id: 'home',
    path: '/',
    label: t('Home'),
    description: isLoggedIn ? displayName : t('Welcome to Field Guide'),
    iconSrc: '/img/ui/Home%20Icon.png',
    iconZoom: 1,
    accent: themeToNavAccent(homeTheme),
    active: groupPathActive.home,
    subItems: [
      { id: 'home-updates', label: t('Game Updates'), icon: ScrollText, iconSrc: '/img/ui/game_updates.png', active: isUpdatesActive, to: '/updates' },
      ...(isLoggedIn
        ? [{ id: 'home-settings', label: t('Profile & Settings'), icon: Settings, iconSrc: '/img/ui/profile_and_settings.png', active: pathname === '/settings', to: '/settings' }]
        : [{ id: 'home-login', label: t('Login'), icon: LogIn, iconSrc: '/img/ui/logout.png', active: false, onSelect: () => setLoginModalOpen(true) }]),
      ...(isLoggedIn && profile?.show_spoilers
        ? [{ id: 'home-spoilers', label: t('Spoilers'), icon: Eye, iconSrc: '/img/ui/AggPageIcon_Recruit.png', iconZoom: 0.85, active: pathname === '/spoilers', to: '/spoilers' }]
        : []),
      ...(ENABLED_LOCALES.length > 1
        ? [{ id: 'home-language', label: t('Language'), icon: Languages, active: false, onSelect: () => setLanguageOpen(true) }]
        : []),
      ...(isLoggedIn
        ? [{ id: 'home-logout', label: t('Logout'), icon: LogOut, iconSrc: '/img/ui/logout.png', active: false, onSelect: () => signOut() }]
        : []),
    ],
  };

  const armorySection: NavSection = {
    id: 'armory',
    path: '/armory',
    label: t('Armory'),
    description: t('Builds, Planner & Armour'),
    iconSrc: '/img/ui/community_builds.png',
    iconZoom: 1.275,
    accent: themeToNavAccent(armoryTheme),
    active: groupPathActive.armory,
    subItems: [
      { id: 'armory-builds', label: t('Community Builds'), icon: LayoutGrid, iconSrc: '/img/ui/community_builds.png', iconZoom: 1.275, active: pathname === '/armory' || pathname === '/armory/builds', to: '/armory' },
      { id: 'armory-armour', label: t('Armour'), icon: Shield, iconSrc: '/img/ui/Equipment%20Icon.png', iconZoom: 0.75, active: isArmourActive, to: '/armory/armour' },
      { id: 'armory-planner', label: t('Build Planner'), icon: Sword, iconSrc: '/img/ui/build_planner.png', active: isBuildPlannerActive, to: plannerPath },
    ],
  };

  // The Gallery icon goes straight to the Gallery guide; its pages sit on the
  // guide's floating bar (GalleryPageBar) and can still be pinned to this bar.
  // The Road to Album Lv25 page leaves once Album Lv 25 is confirmed.
  const galleryPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const gallerySection: NavSection = {
    id: 'gallery',
    path: '/gallery',
    label: t('Gallery'),
    description: t('Guide, Check my Card, My Cards & Sets'),
    iconSrc: '/img/ui/TabIcon_Role_Amulet.png',
    iconZoom: 0.85,
    accent: themeToNavAccent(galleryTheme),
    active: groupPathActive.gallery,
    direct: true,
    subItems: GALLERY_PAGES.filter((p) => p.id !== ALBUM_PAGE_ID || !albumLv25At || pinnedNav.includes(p.id)).map((p) => ({
      id: p.id,
      label: t(p.label),
      icon: Sparkles,
      iconSrc: p.icon,
      iconZoom: p.iconZoom,
      active: p.isActive(galleryPath),
      to: p.id === 'gallery-builder' ? visageSetPath : p.to,
    })),
  };

  const challengesSection: NavSection = {
    id: 'challenges',
    path: '/challenges',
    label: t('Challenges'),
    description: t('Hunter Goals & Records'),
    iconSrc: '/img/ui/Challenge%20Icon.png',
    iconZoom: 1,
    accent: themeToNavAccent(challengesTheme),
    active: groupPathActive.challenges,
    subItems: [
      { id: 'challenges-my', label: t('My Challenges'), icon: Target, iconSrc: '/img/ui/my_challenges.png', active: pathname === '/challenges', to: '/challenges' },
      { id: 'challenges-adventurers', label: t('Adventurer'), icon: UserCheck, iconSrc: '/img/ui/Adventurer%20Icon.png', active: isAdventurerActive, to: '/challenges/adventurers' },
      { id: 'challenges-buddies', label: t('Buddies'), icon: Cat, iconSrc: '/img/ui/Buddy%20Icon.png', iconZoom: 0.75, active: isBuddiesActive, to: '/challenges/buddies' },
      { id: 'challenges-monsters', label: t('Monsters'), icon: Footprints, iconSrc: '/img/ui/monster.png', iconZoom: 0.85, active: isMonstersActive, to: '/challenges/monsters' },
      { id: 'challenges-weapons', label: t('Weapons'), icon: Sword, iconSrc: '/img/ui/Weapons%20Icon.png', iconZoom: 0.75, active: isWeaponsActive, to: '/challenges/weapons' },
      { id: 'challenges-meals', label: t('Meals'), icon: UtensilsCrossed, iconSrc: '/img/ui/meal.png', iconZoom: 0.85, active: pathname.startsWith('/challenges/meals'), to: '/challenges/meals' },
    ],
  };

  // The season's icon changes each season (public/img/ui/season<N>.png)
  const SEASON_ICON = '/img/ui/season1.png';
  const seasonalSection: NavSection = {
    id: 'seasonal',
    path: '/seasonal/objectives',
    label: t('Seasonal'),
    description: t('This season\'s tools'),
    iconSrc: SEASON_ICON,
    iconZoom: 0.9,
    accent: themeToNavAccent(seasonalTheme),
    active: groupPathActive.seasonal,
    subItems: [
      { id: 'seasonal-objectives', label: t('Objectives'), icon: ListChecks, iconSrc: '/img/ui/Objective.png', iconZoom: 0.85, active: pathname.startsWith('/seasonal/objectives'), to: '/seasonal/objectives' },
    ],
  };

  const runsSection: NavSection = {
    id: 'runs',
    path: '/speed-runs',
    label: t('Speed Runs'),
    description: t('Arena & challenge leaderboards'),
    iconSrc: '/img/ui/AggPageIcon_Rank.png',
    iconZoom: 0.85,
    accent: themeToNavAccent(runsTheme),
    active: groupPathActive.runs,
    news: overtaken.size ? t('Someone has overtaken you') : undefined,
    subItems: [
      { id: 'runs-boards', label: t('Speed Runs'), icon: Trophy, iconSrc: '/img/ui/AggPageIcon_Rank.png', iconZoom: 0.85, active: groupPathActive.runs, to: '/speed-runs' },
    ],
  };

  const sections: NavSection[] = [homeSection, armorySection, gallerySection, challengesSection, seasonalSection, runsSection];

  // Any page in a group menu can be pinned (a group with a single page already
  // goes straight to it from its own icon, so there is nothing to pin there).
  const pinnable = new Set<string>();
  sections.forEach((s) => {
    if (s.subItems.length > 1) s.subItems.forEach((sub) => { if (sub.to) pinnable.add(sub.id); });
  });
  const validPins = pinnedNav.filter((id) => pinnable.has(id));
  const pinsActive = pinsFirst && validPins.length > 0;
  const spillOrder = [
    ...(pinsActive ? validPins : []),
    ...DEFAULT_SPILL_ORDER.filter((id) => pinnable.has(id) && !(pinsActive && validPins.includes(id))),
  ];
  const spilled = new Set(spillOrder.slice(0, capacity));

  // Mark the pages that sit on the bar; a group icon is only "active" when the
  // page you are on is not already on the bar by itself.
  sections.forEach((s) => {
    s.subItems.forEach((sub) => { sub.onRail = spilled.has(sub.id); });
    s.active = s.active && !s.subItems.some((sub) => sub.onRail && sub.active);
  });

  // Bar ids kept from before so existing ids (nav-…-spill) stay the same
  const BAR_ID: Record<string, string> = { 'gallery-builder': 'gallery-set' };

  const barItems: BarNavItem[] = sections.flatMap((s) => [
    {
      id: s.id,
      label: s.label,
      iconSrc: s.iconSrc,
      iconZoom: s.iconZoom,
      accent: s.accent,
      active: s.active,
      section: s,
    },
    ...s.subItems
      .filter((sub) => sub.onRail && sub.to)
      .map((sub) => ({
        id: `${BAR_ID[sub.id] ?? sub.id}-spill`,
        label: sub.label,
        iconSrc: sub.iconSrc ?? s.iconSrc,
        iconZoom: sub.iconZoom ?? 0.85,
        accent: s.accent,
        active: sub.active,
        to: sub.to,
      })),
  ]);

  // The bar's items, grouped by section (Home, Armory, Gallery, Challenges)
  const navGroups = sections
    .map((s) => ({
      id: s.id,
      label: s.label,
      accent: s.accent,
      items: barItems.filter((b) => b.id.split('-')[0] === s.id),
      // You are on one of this group's pages that sits on the bar by itself
      childActive: Boolean(groupPathActive[s.id] && !s.active),
    }))
    .filter((g) => g.items.length > 0);

  const openSection = sections.find((s) => s.id === openId) ?? null;

  // Close the sub-menu whenever the route changes (including browser back/forward)
  useEffect(() => {
    setOpenId(null);
    setMapOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openId]);

  // Hovering the book (home) icon on desktop shows every page by name
  const canHoverMap = () =>
    window.matchMedia('(hover: hover)').matches &&
    !window.matchMedia('(max-width: 1023px) and (orientation: portrait)').matches;
  const mapEnter = () => {
    // A group pop-up the hunter opened by clicking wins over the map
    if (!canHoverMap() || openIdRef.current) return;
    clearTimeout(mapTimer.current);
    mapTimer.current = setTimeout(() => {
      if (!openIdRef.current) setMapOpen(true);
    }, 180);
  };
  const mapLeave = () => {
    clearTimeout(mapTimer.current);
    mapTimer.current = setTimeout(() => setMapOpen(false), 260);
  };

  const openMenu = (section: NavSection) => {
    const rect = buttonRefs.current[section.id]?.getBoundingClientRect();
    if (rect) setAnchorY(rect.top + rect.height / 2);
    setOpenId(section.id);
  };

  const handleSectionClick = (section: NavSection) => {
    clearTimeout(mapTimer.current);
    setMapOpen(false);
    if (openId === section.id) {
      setOpenId(null);
      return;
    }
    openMenu(section);
  };

  return (
    <>
      {openSection && <div className="main-nav-scrim" onClick={() => setOpenId(null)} aria-hidden="true" />}

      <nav
        ref={navRef}
        className="main-nav"
        aria-label={t('Main navigation')}
        data-map-open={mapOpen}
      >
        <span className="main-nav__surface" aria-hidden="true" />

        <Link
          to="/"
          state={{ fromNav: true }}
          className="main-nav__brand"
          aria-label={t('Field Guide home')}
          onClick={() => {
            setOpenId(null);
            setMapOpen(false);
          }}
          onMouseEnter={mapEnter}
          onMouseLeave={mapLeave}
        >
          <img
            src="/images/ui/field-guide-icon-removebg-preview.png"
            alt={t('Field Guide')}
            className="h-10 w-10 object-contain drop-shadow-md transition-transform duration-200 hover:scale-110 active:scale-95"
          />
        </Link>

        <ul className="main-nav__items">
          {navGroups.map((g) => (
          <li
            key={g.id}
            className="main-nav__group"
            data-group={g.id}
            data-accent={g.accent}
            style={{ '--count': g.items.length } as React.CSSProperties}
          >
          <ul className="main-nav__group-items">
          {g.items.map((item) => {
            const news = item.section?.news;
            const direct = Boolean(item.section?.direct);
            const hasSubmenu = Boolean(item.section && item.section.subItems.length > 1 && !direct);
            const single = item.section && !direct && item.section.subItems.length === 1 ? item.section.subItems[0] : null;
            const href = hasSubmenu || direct ? item.section!.path : single ? single.to : item.to;
            const content = (
              <>
                <span className="main-nav__bubble">
                  <span className="main-nav__icon">
                    <img
                      src={item.iconSrc}
                      alt=""
                      draggable={false}
                      style={{ transform: `scale(${item.iconZoom ?? 1})` }}
                    />
                  </span>
                  {hasSubmenu && (item.active || openId === item.section!.id) && (
                    <ChevronUp
                      size={10}
                      strokeWidth={3}
                      className={cn('main-nav__more', openId === item.section!.id && 'is-open')}
                      aria-hidden="true"
                    />
                  )}
                  {news && <ReminderDot className="absolute -right-0.5 -top-0.5 z-20" />}
                </span>
                <span className="main-nav__tip" role="tooltip">
                  {!item.section ? `${g.label} › ${item.label}` : t(item.label)}{news && `: ${news.toLowerCase()}`}
                </span>
              </>
            );
            const common = {
              id: `nav-${item.id}`,
              className: 'main-nav__btn',
              'data-active': item.active,
              'data-section': item.section ? true : undefined,
              'data-child-active': item.section ? g.childActive : undefined,
              'data-accent': item.accent,
              'aria-label': news ? `${item.label}: ${news.toLowerCase()}` : item.label,
              'aria-current': item.active ? ('page' as const) : undefined,
              onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
            };
            return (
              <li key={item.id} className="main-nav__item">
                {href ? (
                  <Link
                    {...common}
                    to={linkPath(href)}
                    ref={hasSubmenu ? (el) => { buttonRefs.current[item.section!.id] = el; } : undefined}
                    aria-haspopup={hasSubmenu ? 'menu' : undefined}
                    aria-expanded={hasSubmenu ? openId === item.section!.id : undefined}
                    onClick={(e) => {
                      if (isModifiedClick(e)) return;
                      if (hasSubmenu) {
                        // A plain click opens the sub-menu; the link itself is for crawlers and new tabs.
                        e.preventDefault();
                        handleSectionClick(item.section!);
                        return;
                      }
                      setOpenId(null);
                    }}
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    {...common}
                    type="button"
                    onClick={() => {
                      setOpenId(null);
                      single?.onSelect?.();
                    }}
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
          </ul>
          </li>
          ))}
        </ul>

        {/* Footer / Utility action: Bottom on desktop rail, far right on mobile bottom bar */}
        <div className="main-nav__footer">
          <div className="main-nav__footer-divider" aria-hidden="true" />
          {isAdmin ? (
            <Link
              to="/admin/feedback"
              id="nav-admin"
              className="main-nav__btn"
              data-active={pathname.startsWith('/admin')}
              data-accent="rare"
              aria-label={t('Admin Panel')}
            >
              <span className="main-nav__bubble">
                <span className="main-nav__icon">
                  <img
                    src="/img/ui/adminpanel.png"
                    alt={t('Admin Panel')}
                    draggable={false}
                    style={{ transform: 'scale(0.85)' }}
                  />
                </span>
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white shadow-md ring-2 ring-[#232328] animate-pulse"
                    title={unreadCount > 1 ? t('{count} new feedback messages', { count: unreadCount }) : t('{count} new feedback message', { count: unreadCount })}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </span>
              <span className="main-nav__tip" role="tooltip">
                {t('Admin Panel')}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              id="nav-feedback"
              className="main-nav__btn"
              data-active={feedbackModalOpen}
              data-accent="rare"
              aria-label={t('Send Feedback & Bug Reports')}
              onClick={handleFeedbackButtonClick}
            >
              <span className="main-nav__bubble">
                <span className="main-nav__icon">
                  <img
                    src="/img/ui/BtnIcon_Chat.png"
                    alt={t('Feedback')}
                    draggable={false}
                    style={{ transform: 'scale(0.85)' }}
                  />
                </span>
                {userUnreadCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white shadow-md ring-2 ring-[#232328] animate-pulse"
                    title={userUnreadCount > 1 ? t('{count} updates on your feedback', { count: userUnreadCount }) : t('{count} update on your feedback', { count: userUnreadCount })}
                  >
                    {userUnreadCount > 99 ? '99+' : userUnreadCount}
                  </span>
                )}
              </span>
              <span className="main-nav__tip" role="tooltip">
                {t('Feedback & Bugs')}
              </span>
            </button>
          )}

          {/* Feedback callout popup */}
          {!isAdmin && showFeedbackPrompt && !feedbackModalOpen && (
            <div
              role="dialog"
              aria-label={t('Feedback prompt')}
              className="main-nav-feedback-popover animate-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="main-nav-feedback-popover__arrow" aria-hidden="true" />
              <div className="relative flex flex-col gap-2 rounded-2xl border border-mh-gold-500/60 bg-mh-slate-900/98 p-3 shadow-2xl backdrop-blur-md ring-1 ring-mh-gold-500/20 max-w-[300px]">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-mh-gold-500/15 ring-1 ring-mh-gold-500/30 p-1">
                      <img
                        src="/img/ui/BtnIcon_Chat.png"
                        alt=""
                        className="h-full w-full object-contain"
                        draggable={false}
                      />
                    </div>
                    <p className="text-xs font-semibold text-white leading-tight">
                      {t('Please give us feedback on the site.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={dismissPermanently}
                    className="-mr-1 -mt-1 rounded-lg p-1 text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white transition-colors"
                    title={t("Don't ask again")}
                    aria-label={t("Don't ask again")}
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-2 pl-9">
                  <button
                    type="button"
                    onClick={handleOpenFeedbackFromPrompt}
                    className="rounded-lg bg-mh-gold-500 px-3 py-1 text-xs font-bold text-mh-slate-950 hover:bg-mh-gold-400 transition-colors shadow-sm whitespace-nowrap"
                  >
                    {t('Give Feedback')}
                  </button>
                  <button
                    type="button"
                    onClick={handleLater}
                    className="rounded-lg border border-mh-slate-700 bg-mh-slate-800/80 px-2.5 py-1 text-xs font-medium text-mh-slate-300 hover:bg-mh-slate-700 hover:text-white transition-colors whitespace-nowrap"
                  >
                    {t('Later')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {openSection && (
        <div
          role="menu"
          aria-label={t(openSection.label)}
          className="main-nav-submenu"
          data-accent={openSection.accent}
          style={{ '--anchor-y': `${anchorY}px` } as React.CSSProperties}
        >
          <div className="flex items-start gap-2 px-2 pb-1.5 pt-1">
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold leading-none tracking-wide text-[var(--nav-accent)]">
                {t(openSection.label)}
              </p>
              <p className="mt-1 truncate text-[10px] uppercase tracking-widest text-[#A3A3A3]">
                {t(openSection.description)}
              </p>
            </div>
            {validPins.length > 0 && <PinsFirstToggle on={pinsFirst} onToggle={() => setPinsFirst(!pinsFirst)} />}
          </div>
          <div className="flex flex-col gap-0.5">
            {openSection.subItems.map((sub) => {
              const SubIcon = sub.icon;
              const className = cn(
                'flex w-full items-center gap-2.5 rounded-lg border px-2 py-1 text-left text-sm transition-colors cursor-pointer',
                sub.active
                  ? 'border-[var(--nav-accent)]/50 bg-[var(--bg-panel-primary)] font-bold text-[var(--nav-accent)]'
                  : 'border-transparent text-[#A3A3A3] hover:bg-white/5 hover:text-white',
              );
              const content = (
                <>
                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                    {sub.iconSrc ? (
                      <img
                        src={sub.iconSrc}
                        alt=""
                        draggable={false}
                        className="h-full w-full object-contain"
                        style={sub.iconZoom ? { transform: `scale(${sub.iconZoom})` } : undefined}
                      />
                    ) : (
                      <SubIcon size={24} className="shrink-0" />
                    )}
                  </div>
                  <span className="truncate">{t(sub.label)}</span>
                  {sub.onRail && (
                    <span
                      className="ml-auto shrink-0 rounded-full border border-[var(--nav-accent)]/50 px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-[var(--nav-accent)]"
                      title={t('This page also has its own icon on the menu bar')}
                    >
                      {t('On the bar')}
                    </span>
                  )}
                  {sub.badge !== undefined && sub.badge > 0 && (
                    <span className="ml-auto rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-400 ring-1 ring-red-500/40">
                      {sub.badge > 99 ? '99+' : sub.badge}
                    </span>
                  )}
                </>
              );
              return sub.to ? (
                <div key={sub.id} className="flex items-center gap-0.5">
                  <Link
                    to={linkPath(sub.to)}
                    role="menuitem"
                    aria-current={sub.active ? 'page' : undefined}
                    onClick={() => setOpenId(null)}
                    className={cn(className, 'min-w-0 flex-1')}
                  >
                    {content}
                  </Link>
                  {pinnable.has(sub.id) && (
                    <PinButton
                      label={t(sub.label)}
                      pinned={pinnedNav.includes(sub.id)}
                      onToggle={() => togglePinnedNav(sub.id)}
                    />
                  )}
                </div>
              ) : (
                <button
                  key={sub.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpenId(null);
                    sub.onSelect?.();
                  }}
                  className={className}
                >
                  {content}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Every page by name, grouped and coloured (opens on hovering the book icon) */}
      {mapOpen && (
        <div
          className="main-nav-map"
          role="navigation"
          aria-label={t('All pages')}
          onMouseEnter={() => clearTimeout(mapTimer.current)}
          onMouseLeave={mapLeave}
        >
          {validPins.length > 0 && (
            <div className="main-nav-map__pins">
              <span className="text-[11px] text-[#A3A3A3]">
                <Pin size={11} className="mr-1 inline -translate-y-px" aria-hidden="true" />
                {validPins.length === 1 ? t('{count} pinned page', { count: validPins.length }) : t('{count} pinned pages', { count: validPins.length })} ·{' '}
                {pinsFirst ? t('shown on the bar first') : t('not shown first')}
              </span>
              <PinsFirstToggle on={pinsFirst} onToggle={() => setPinsFirst(!pinsFirst)} />
            </div>
          )}
          {sections.map((section) => (
            <section key={section.id} className="main-nav-map__group" data-accent={section.accent}>
              <header className="flex items-center gap-2 px-1.5 pb-1">
                <img src={section.iconSrc} alt="" className="h-7 w-7 object-contain" style={{ transform: `scale(${section.iconZoom})` }} />
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold leading-none text-[var(--nav-accent)]">{t(section.label)}</p>
                  <p className="mt-0.5 truncate text-[9px] uppercase tracking-widest text-[#A3A3A3]">{t(section.description)}</p>
                </div>
              </header>
              {section.subItems.map((sub) => {
                const cls = cn(
                  'flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[13px] transition-colors',
                  sub.active ? 'bg-[var(--nav-accent)]/15 font-bold text-[var(--nav-accent)]' : 'text-[#C8CAD3] hover:bg-white/5 hover:text-white',
                );
                const inner = (
                  <>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                      <img src={sub.iconSrc} alt="" className="h-full w-full object-contain" style={sub.iconZoom ? { transform: `scale(${sub.iconZoom})` } : undefined} />
                    </span>
                    <span className="truncate">{t(sub.label)}</span>
                  </>
                );
                return sub.to ? (
                  <div key={sub.id} className="flex items-center gap-0.5">
                    <Link to={linkPath(sub.to)} className={cn(cls, 'min-w-0 flex-1')} aria-current={sub.active ? 'page' : undefined} onClick={() => setMapOpen(false)}>
                      {inner}
                    </Link>
                    {pinnable.has(sub.id) && (
                      <PinButton
                        small
                        label={t(sub.label)}
                        pinned={pinnedNav.includes(sub.id)}
                        onToggle={() => togglePinnedNav(sub.id)}
                      />
                    )}
                  </div>
                ) : (
                  <button key={sub.id} type="button" className={cls} onClick={() => { setMapOpen(false); sub.onSelect?.(); }}>
                    {inner}
                  </button>
                );
              })}
            </section>
          ))}
        </div>
      )}

      <LoginModal open={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
      <FeedbackModal open={feedbackModalOpen} onClose={() => setFeedbackModalOpen(false)} />
      <LanguageModal open={languageOpen} onClose={() => setLanguageOpen(false)} />
    </>
  );
}
