import { msg } from '../i18n/translate';
// ─────────────────────────────────────────────────────────────
// themes.ts — Central Rarity & Section Theme Configuration
// Allows changing themes easily between sections in code or UI.
// ─────────────────────────────────────────────────────────────

export type RarityTheme = 'standard' | 'fine' | 'rare' | 'epic' | 'superior';

export interface ThemeMeta {
  id: RarityTheme;
  label: string;
  colorName: string;
  colorHex: string;
  bgHex: string;
  badgeClass: string;
  expText?: string;
  description: string;
}

export const THEME_REGISTRY: Record<RarityTheme, ThemeMeta> = {
  standard: {
    id: 'standard',
    label: 'Standard',
    colorName: 'Gold / Amber',
    colorHex: '#FFD700',
    bgHex: 'rgba(255, 215, 0, 0.15)',
    badgeClass: 'border-[#FFD700] text-[#FFD700] bg-[rgba(255,215,0,0.15)]',
    description: msg('Iconic Monster Hunter Outlanders golden bronze & obsidian interface.'),
  },
  fine: {
    id: 'fine',
    label: msg('Fine Quality'),
    colorName: 'Muted Green',
    colorHex: '#75B670',
    bgHex: 'rgba(117, 182, 112, 0.15)',
    badgeClass: 'border-[#75B670] text-[#75B670] bg-[rgba(117,182,112,0.15)]',
    expText: '+10 EXP',
    description: msg('Tactical field-grade compendium and biological investigation theme.'),
  },
  rare: {
    id: 'rare',
    label: msg('Rare Quality'),
    colorName: 'Cyan / Light Blue',
    colorHex: '#62A9D1',
    bgHex: 'rgba(98, 169, 209, 0.15)',
    badgeClass: 'border-[#62A9D1] text-[#62A9D1] bg-[rgba(98,169,209,0.15)]',
    expText: '+20 EXP',
    description: msg('Refined research and discovery grade theme.'),
  },
  epic: {
    id: 'epic',
    label: msg('Epic Quality'),
    colorName: 'Purple',
    colorHex: '#9C62D6',
    bgHex: 'rgba(156, 98, 214, 0.15)',
    badgeClass: 'border-[#9C62D6] text-[#9C62D6] bg-[rgba(156,98,214,0.15)]',
    expText: '+30 EXP',
    description: msg('Apex combat loadout and potent synergy theme.'),
  },
  superior: {
    id: 'superior',
    label: msg('Superior Quality'),
    colorName: 'Masterwork Gold',
    colorHex: '#DEC267',
    bgHex: 'rgba(222, 194, 103, 0.15)',
    badgeClass: 'border-[#DEC267] text-[#DEC267] bg-[rgba(222,194,103,0.15)]',
    expText: '+60 EXP',
    description: msg('Pinnacle masterwork grade and community mastery theme.'),
  },
};

export interface SectionDefinition {
  path: string;
  label: string;
  description: string;
  /** True once the section actually reacts to its selected theme. */
  live?: boolean;
}

export const SITE_SECTIONS: SectionDefinition[] = [
  { path: '/', label: 'Home', description: msg('Landing portal, overview, and quick links'), live: true },
  { path: '/armory', label: 'Armory', description: msg('Community builds, build planner, and armour archives'), live: true },
  { path: '/gallery', label: 'Gallery', description: msg('Your Visage card toolkit: check, compare, sets'), live: true },
  { path: '/challenges', label: 'Challenges', description: msg('Hunter goals, adventurers, buddies, and weapons'), live: true },
  { path: '/seasonal', label: 'Seasonal', description: msg('This season\'s tools: Anonymous Request objectives'), live: true },
  { path: '/speed-runs', label: msg('Speed Runs'), description: msg('Extreme Free Hunt, Arena, Radiant Hunt, Monster Challenge and Apex Challenge leaderboards'), live: true },
];

/** Default theme per section */
export const DEFAULT_SECTION_THEMES: Record<string, RarityTheme> = {
  '/': 'fine',
  '/armory': 'epic',
  '/gallery': 'superior',
  '/challenges': 'rare',
  '/seasonal': 'standard',
  '/speed-runs': 'fine',
  '/admin': 'standard',
  '/settings': 'standard',
  '/investigation-notes': 'fine',
};

/** Main navigation accents; the nav's gold accent is named "superior". */
export function themeToNavAccent(theme: RarityTheme): 'superior' | 'epic' | 'fine' | 'rare' {
  return theme === 'standard' ? 'superior' : theme;
}

/**
 * Resolves the active theme for a given pathname against registered section themes.
 * Uses longest prefix matching so `/investigation-notes/visages` matches `/investigation-notes`.
 */
export function resolveSectionTheme(
  pathname: string,
  overrides?: Record<string, RarityTheme>
): RarityTheme {
  const merged = { ...DEFAULT_SECTION_THEMES, ...(overrides ?? {}) };

  // Exact root match
  if (pathname === '/' || pathname === '') {
    return merged['/'] ?? 'standard';
  }

  // Find longest matching prefix
  let bestMatch = '';
  let bestTheme: RarityTheme = 'standard';

  for (const [sectionPath, theme] of Object.entries(merged)) {
    if (sectionPath === '/') continue;
    if (pathname.startsWith(sectionPath) && sectionPath.length > bestMatch.length) {
      bestMatch = sectionPath;
      bestTheme = theme;
    }
  }

  return bestTheme;
}
