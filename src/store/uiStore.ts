import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { type RarityTheme, DEFAULT_SECTION_THEMES, resolveSectionTheme } from '../config/themes';

export type Page =
  | 'field-guide'
  | 'updates'
  | 'armory'
  | 'build-planner'
  | 'armour'
  | 'gallery'
  | 'visage-check'
  | 'visage-set'
  | 'visage-collection'
  | 'visage-my-cards'
  | 'challenges'
  | 'adventurers'
  | 'buddies'
  | 'monsters'
  | 'weapons'
  | 'meals'
  | 'objectives'
  | 'admin'
  | 'settings'
  | 'profile'
  // Legacy values still stored on older profiles
  | 'community-hub'
  | 'investigation-notes';

export type InvestigationSubPage = 'monster-guide' | 'adventurers' | 'visages' | 'buddies' | 'weapons' | 'armour';
export type AdminSubPage = 'feedback' | 'monsters' | 'skills' | 'weapons' | 'weapon-focus' | 'armour' | 'adventurers' | 'visages' | 'buddies' | 'seasonal' | 'content' | 'users' | 'polls' | 'other';

interface UIState {
  defaultGame: string;
  sectionThemes: Record<string, RarityTheme>;
  setDefaultGame: (game: string) => void;
  setSectionTheme: (sectionPath: string, theme: RarityTheme) => void;
  resetSectionThemes: () => void;
  getThemeForPath: (pathname: string) => RarityTheme;
  /** Menu pages the hunter has pinned to the nav bar, in the order they were pinned */
  pinnedNav: string[];
  /** Pinned pages pop out onto the bar before the usual ones */
  pinsFirst: boolean;
  togglePinnedNav: (id: string) => void;
  setPinsFirst: (on: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      defaultGame: 'mho',
      sectionThemes: DEFAULT_SECTION_THEMES,
      setDefaultGame: (game) => set({ defaultGame: game }),
      setSectionTheme: (sectionPath, theme) =>
        set((state) => ({
          sectionThemes: {
            ...state.sectionThemes,
            [sectionPath]: theme,
          },
        })),
      resetSectionThemes: () => set({ sectionThemes: DEFAULT_SECTION_THEMES }),
      getThemeForPath: (pathname: string) => {
        return resolveSectionTheme(pathname, get().sectionThemes);
      },
      pinnedNav: [],
      pinsFirst: true,
      togglePinnedNav: (id) =>
        set((state) =>
          state.pinnedNav.includes(id)
            ? { pinnedNav: state.pinnedNav.filter((p) => p !== id) }
            // Pinning a page also turns "show pinned pages first" back on
            : { pinnedNav: [...state.pinnedNav, id], pinsFirst: true },
        ),
      setPinsFirst: (on) => set({ pinsFirst: on }),
    }),
    {
      name: 'field-guide-ui',
      version: 2,
      // Saved preferences are loaded from localStorage after the page has
      // hydrated (see lib/clientBoot.ts), so the first render in the browser
      // matches the pre-rendered HTML.
      skipHydration: true,
      // Pick up updated default section themes for Home (fine) and Gallery (superior).
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<UIState>;
        if (version < 2) {
          return { ...state, sectionThemes: DEFAULT_SECTION_THEMES } as UIState;
        }
        return state as UIState;
      },
      partialize: (state) => ({
        defaultGame: state.defaultGame,
        sectionThemes: state.sectionThemes,
        pinnedNav: state.pinnedNav,
        pinsFirst: state.pinsFirst,
      }),
    }
  )
);
