// The game names downloaded so far, per language (see gameNames.ts).
import { create } from 'zustand';
import type { Locale } from './locales';

export type GameNames = Record<string, string>;

interface GameNameState {
  maps: Partial<Record<Locale, GameNames>>;
}

export const useGameNameStore = create<GameNameState>(() => ({ maps: {} }));
