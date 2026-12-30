// The game names downloaded so far, per language (see gameNames.ts).
import { createContext } from 'react';
import { create } from 'zustand';
import type { Locale } from './locales';

export type GameNames = Record<string, string>;

interface GameNameState {
  maps: Partial<Record<Locale, GameNames>>;
}

export const useGameNameStore = create<GameNameState>(() => ({ maps: {} }));

/** The texts a pre-rendered page came with (set by GameNamesProvider in gameNames.ts). */
export const PageGameNames = createContext<GameNames>({});
