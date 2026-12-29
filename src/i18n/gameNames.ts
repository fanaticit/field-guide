// ─────────────────────────────────────────────────────────────
// gameNames.ts — Monster, weapon, skill, adventurer… names in the
// page's language, exactly as the game shows them.
//
// The database keeps English names. public/i18n/game-names.<lang>.json
// maps each English name to the game's own Chinese / Japanese name; it
// is built from the game's text files by scripts/i18n/build_game_names.py.
//
//   const tg = useGameName();   tg('Great Jagras') → 'ドスジャグラス'
//
// Names that aren't in the file stay in English. The file (~110 KB) is
// only downloaded on pages in that language. Reference pages get the
// names they need with their pre-rendered data (see pickGameNames), so
// they are in the right language before any script runs.
// ─────────────────────────────────────────────────────────────
import { createContext, createElement, useContext, useEffect, type ReactNode } from 'react';
import { localeInfo, type Locale } from './locales';
import { useLocale } from './useT';
import { loadMessages, setFallbackNames } from './translate';

export type { GameNames } from './gameNameStore';
import type { GameNames } from './gameNameStore';

import { useGameNameStore } from './gameNameStore';

const pending = new Map<Locale, Promise<GameNames>>();

function fileUrl(locale: Locale): string {
  return `/i18n/game-names.${localeInfo(locale).prefix}.json`;
}

async function readFromDisk(locale: Locale): Promise<GameNames> {
  // Build time (pre-rendering runs in Node): read the file from public/.
  // Module names in variables so the browser bundle doesn't try to include them.
  const fsModule = 'node:fs/promises';
  const pathModule = 'node:path';
  const fs = (await import(/* @vite-ignore */ fsModule)) as typeof import('node:fs/promises');
  const path = (await import(/* @vite-ignore */ pathModule)) as typeof import('node:path');
  const file = path.join(process.cwd(), 'public', 'i18n', `game-names.${localeInfo(locale).prefix}.json`);
  return JSON.parse(await fs.readFile(file, 'utf8')) as GameNames;
}

/** Loads the names for a language (once; later calls share the same result). */
export function loadGameNames(locale: Locale): Promise<GameNames> {
  if (locale === 'en') return Promise.resolve({});
  const have = useGameNameStore.getState().maps[locale];
  if (have) return Promise.resolve(have);
  let p = pending.get(locale);
  if (!p) {
    const isBrowser = typeof window !== 'undefined' && typeof fetch === 'function' && !import.meta.env.SSR;
    p = (isBrowser
      ? fetch(fileUrl(locale)).then((r) => (r.ok ? (r.json() as Promise<GameNames>) : {}))
      : readFromDisk(locale)
    )
      .catch(() => ({}) as GameNames)
      .then((map) => {
        // In the browser only: pre-rendered pages must match the first render in the
        // browser, which happens before this file has arrived.
        if (isBrowser) setFallbackNames(locale, map);
        useGameNameStore.setState((s) => ({ maps: { ...s.maps, [locale]: map } }));
        return map;
      });
    pending.set(locale, p);
  }
  return p;
}

/**
 * The names (from `map`) that appear anywhere in `data`: what a pre-rendered
 * page needs, instead of the whole file.
 */
export function pickGameNames(data: unknown, map: GameNames): GameNames {
  const out: GameNames = {};
  const seen = new WeakSet<object>();
  const walk = (v: unknown) => {
    if (typeof v === 'string') {
      const hit = map[v] ?? map[v.trim()];
      if (hit) out[v] = hit;
    } else if (v && typeof v === 'object') {
      if (seen.has(v as object)) return;
      seen.add(v as object);
      for (const x of Array.isArray(v) ? v : Object.values(v as Record<string, unknown>)) walk(x);
    }
  };
  walk(data);
  return out;
}

/** Names for a language, for loaders: the subset `data` uses (none for English). */
export async function gameNamesFor(locale: Locale, data: unknown): Promise<GameNames> {
  if (locale === 'en') return {};
  return pickGameNames(data, await loadGameNames(locale));
}

const PageGameNames = createContext<GameNames>({});

/** Gives the components below the names a pre-rendered page came with. */
export function GameNamesProvider({ names, children }: { names: GameNames | undefined; children: ReactNode }) {
  const parent = useContext(PageGameNames);
  const value = names && Object.keys(names).length ? { ...parent, ...names } : parent;
  return createElement(PageGameNames.Provider, { value }, children);
}

/**
 * Starts downloading the game names (and, if needed, the site's dictionary)
 * for the page's language. Called once by the layout.
 */
export function useLoadGameNames() {
  const locale = useLocale();
  useEffect(() => {
    if (locale === 'en') return;
    void loadMessages(locale);
    void loadGameNames(locale);
  }, [locale]);
}

export type GameNameFn = (name: string | null | undefined) => string;

/** `tg(englishName)` → the game's name in the page's language. */
export function useGameName(): GameNameFn {
  const locale = useLocale();
  const pageNames = useContext(PageGameNames);
  const map = useGameNameStore((s) => (locale === 'en' ? undefined : s.maps[locale]));
  return (name) => {
    if (!name) return name ?? '';
    if (locale === 'en') return name;
    return pageNames[name] ?? map?.[name] ?? map?.[name.trim()] ?? name;
  };
}
