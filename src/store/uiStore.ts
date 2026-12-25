import { create } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';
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
export type AdminSubPage = 'feedback' | 'monsters' | 'skills' | 'weapons' | 'weapon-focus' | 'armour' | 'adventurers' | 'visages' | 'buddies' | 'seasonal' | 'speed-runs' | 'content' | 'users' | 'polls' | 'other';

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
  /** Epoch ms when pins were last changed locally (used to reconcile localStorage + cookie backups) */
  pinsUpdatedAt: number;
  togglePinnedNav: (id: string) => void;
  setPinsFirst: (on: boolean) => void;
}

type PersistedUIState = Pick<UIState, 'defaultGame' | 'sectionThemes' | 'pinnedNav' | 'pinsFirst' | 'pinsUpdatedAt'>;

const PINS_KEY = 'fg_pinned_nav';
const PINS_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

interface PersistedPins {
  p: string[];
  f: boolean;
  t: number;
}

function parsePinsPayload(raw: string | null): PersistedPins | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedPins>;
    if (!parsed || !Array.isArray(parsed.p)) return null;
    return {
      p: parsed.p.filter((id): id is string => typeof id === 'string' && id.length > 0),
      f: typeof parsed.f === 'boolean' ? parsed.f : true,
      t: typeof parsed.t === 'number' && Number.isFinite(parsed.t) ? parsed.t : 0,
    };
  } catch {
    return null;
  }
}

function readPinsCookie(): PersistedPins | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie.match(/(?:^|; )fg_pinned_nav=([^;]*)/);
    if (!match) return null;
    return parsePinsPayload(decodeURIComponent(match[1]));
  } catch {
    return null;
  }
}

function writePinsCookie(pins: PersistedPins): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${PINS_KEY}=${encodeURIComponent(JSON.stringify(pins))}; path=/; max-age=${PINS_COOKIE_MAX_AGE}; SameSite=Lax`;
  } catch {
    // ignore cookie errors in restricted environments
  }
}

function readPinsLocalBackup(): PersistedPins | null {
  if (typeof window === 'undefined') return null;
  try {
    return parsePinsPayload(window.localStorage.getItem(PINS_KEY));
  } catch {
    return null;
  }
}

function writePinsLocalBackup(pins: PersistedPins): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PINS_KEY, JSON.stringify(pins));
  } catch {
    // localStorage may be full or restricted — cookie backup still persists pins
  }
}

function persistPinsBackup(pinnedNav: string[], pinsFirst: boolean, updatedAt: number): void {
  const payload: PersistedPins = { p: pinnedNav, f: pinsFirst, t: updatedAt };
  writePinsCookie(payload);
  writePinsLocalBackup(payload);
}

function pickBestPins(fromMainStore?: Partial<PersistedUIState>): PersistedPins | null {
  const candidates: PersistedPins[] = [];

  if (fromMainStore && Array.isArray(fromMainStore.pinnedNav)) {
    candidates.push({
      p: fromMainStore.pinnedNav.filter((id): id is string => typeof id === 'string' && id.length > 0),
      f: typeof fromMainStore.pinsFirst === 'boolean' ? fromMainStore.pinsFirst : true,
      t: typeof fromMainStore.pinsUpdatedAt === 'number' && Number.isFinite(fromMainStore.pinsUpdatedAt) ? fromMainStore.pinsUpdatedAt : 0,
    });
  }

  const fromCookie = readPinsCookie();
  if (fromCookie) candidates.push(fromCookie);

  const fromBackup = readPinsLocalBackup();
  if (fromBackup) candidates.push(fromBackup);

  if (candidates.length === 0) return null;

  // Prefer the source with the newest explicit timestamp.
  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    const c = candidates[i];
    if (c.t > best.t) {
      best = c;
    } else if (c.t === 0 && best.t === 0 && best.p.length === 0 && c.p.length > 0) {
      best = c;
    }
  }

  // Keep cookie mirror populated for legacy pins that only lived in localStorage.
  if (!fromCookie && best.p.length > 0) {
    writePinsCookie(best);
  }

  return best;
}

const uiPersistStorage: PersistStorage<PersistedUIState> = {
  getItem: (name) => {
    let raw: string | null = null;
    try {
      raw = typeof window !== 'undefined' ? window.localStorage.getItem(name) : null;
    } catch {
      raw = null;
    }

    let parsed: StorageValue<PersistedUIState> | null = null;
    if (raw) {
      try {
        const obj = JSON.parse(raw) as StorageValue<Partial<PersistedUIState>> | null;
        if (obj && typeof obj === 'object' && obj.state && typeof obj.state === 'object') {
          parsed = obj as StorageValue<PersistedUIState>;
        }
      } catch {
        parsed = null;
      }
    }

    const bestPins = pickBestPins(parsed?.state);
    if (!parsed && !bestPins) return null;

    if (!parsed && bestPins) {
      return {
        version: 3,
        state: {
          defaultGame: 'mho',
          sectionThemes: DEFAULT_SECTION_THEMES,
          pinnedNav: bestPins.p,
          pinsFirst: bestPins.f,
          pinsUpdatedAt: bestPins.t,
        },
      };
    }

    if (parsed && bestPins) {
      return {
        ...parsed,
        state: {
          ...parsed.state,
          pinnedNav: bestPins.p,
          pinsFirst: bestPins.f,
          pinsUpdatedAt: bestPins.t,
        },
      };
    }

    return parsed;
  },
  setItem: (name, value) => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(name, JSON.stringify(value));
      }
    } catch (err) {
      console.warn(`[uiStore] Could not save '${name}' to localStorage; pinned pages remain saved in cookie backup.`, err);
    }
  },
  removeItem: (name) => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(name);
      }
    } catch {
      // ignore
    }
  },
};

let hydratedOnce = false;

/**
 * Safely hydrates uiStore from localStorage + cookie backup once on the client.
 * Safe to call multiple times (no-ops once already hydrated).
 */
export function ensureUIStoreHydrated(): void {
  if (typeof window === 'undefined') return;
  if (!hydratedOnce || !useUIStore.persist.hasHydrated()) {
    hydratedOnce = true;
    void useUIStore.persist.rehydrate();
  }
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      defaultGame: 'mho',
      sectionThemes: DEFAULT_SECTION_THEMES,
      setDefaultGame: (game) => {
        if (get().defaultGame === game) return;
        ensureUIStoreHydrated();
        set({ defaultGame: game });
      },
      setSectionTheme: (sectionPath, theme) => {
        ensureUIStoreHydrated();
        set((state) => ({
          sectionThemes: {
            ...state.sectionThemes,
            [sectionPath]: theme,
          },
        }));
      },
      resetSectionThemes: () => {
        ensureUIStoreHydrated();
        set({ sectionThemes: DEFAULT_SECTION_THEMES });
      },
      getThemeForPath: (pathname: string) => {
        return resolveSectionTheme(pathname, get().sectionThemes);
      },
      pinnedNav: [],
      pinsFirst: true,
      pinsUpdatedAt: 0,
      togglePinnedNav: (id) => {
        ensureUIStoreHydrated();
        const state = get();
        const current = Array.isArray(state.pinnedNav) ? state.pinnedNav : [];
        const isRemoving = current.includes(id);
        const nextPinned = isRemoving
          ? current.filter((p) => p !== id)
          // Put newly pinned pages first so they immediately appear on the bar even if other pages were already pinned
          : [id, ...current];
        const nextPinsFirst = isRemoving ? state.pinsFirst : true;
        const now = Date.now();
        persistPinsBackup(nextPinned, nextPinsFirst, now);
        set({ pinnedNav: nextPinned, pinsFirst: nextPinsFirst, pinsUpdatedAt: now });
      },
      setPinsFirst: (on) => {
        ensureUIStoreHydrated();
        const current = Array.isArray(get().pinnedNav) ? get().pinnedNav : [];
        const now = Date.now();
        persistPinsBackup(current, on, now);
        set({ pinsFirst: on, pinsUpdatedAt: now });
      },
    }),
    {
      name: 'field-guide-ui',
      version: 3,
      storage: uiPersistStorage,
      // Saved preferences are loaded from localStorage / cookie after the page has
      // hydrated (see lib/clientBoot.ts), so the first render in the browser
      // matches the pre-rendered HTML.
      skipHydration: true,
      // Pick up updated default section themes for Home (fine) and Gallery (superior).
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<PersistedUIState>;
        if (version < 2) {
          return { ...state, sectionThemes: DEFAULT_SECTION_THEMES } as PersistedUIState;
        }
        // Speed Runs started out gold; it is green now. Every other choice is kept.
        if (version < 3 && state.sectionThemes?.['/speed-runs'] === 'superior') {
          return { ...state, sectionThemes: { ...state.sectionThemes, '/speed-runs': DEFAULT_SECTION_THEMES['/speed-runs'] } } as PersistedUIState;
        }
        return state as PersistedUIState;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedUIState>;
        const persistedTs = typeof p.pinsUpdatedAt === 'number' ? p.pinsUpdatedAt : 0;
        const currentTs = typeof current.pinsUpdatedAt === 'number' ? current.pinsUpdatedAt : 0;
        // Never overwrite a fresher in-session pin click with stale storage.
        const keepCurrentPins = currentTs > persistedTs;
        return {
          ...current,
          ...p,
          pinnedNav: keepCurrentPins
            ? current.pinnedNav
            : Array.isArray(p.pinnedNav)
              ? p.pinnedNav
              : current.pinnedNav,
          pinsFirst: keepCurrentPins
            ? current.pinsFirst
            : typeof p.pinsFirst === 'boolean'
              ? p.pinsFirst
              : current.pinsFirst,
          pinsUpdatedAt: keepCurrentPins ? currentTs : persistedTs,
        };
      },
      partialize: (state) => ({
        defaultGame: state.defaultGame,
        sectionThemes: state.sectionThemes,
        pinnedNav: state.pinnedNav,
        pinsFirst: state.pinsFirst,
        pinsUpdatedAt: state.pinsUpdatedAt,
      }),
    },
  ),
);
