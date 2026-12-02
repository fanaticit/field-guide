// ─────────────────────────────────────────────────────────────
// monsterInfoContext — monster extras shared across the Objectives page:
//   • open(id): show the Monster view in a pop-up (the hunter stays on the page)
//   • weaknesses(id): elements / statuses it is weak to (Free Hunt rows)
//   • visage(id): the hunter's best rarity of that monster's Visage Card (Field targets)
// ─────────────────────────────────────────────────────────────
import { createContext, useContext } from 'react';
import type { VisageRarity } from '../../data/schemas/visage';
import type { MonsterModalTab } from '../../pages/investigation-notes/MonsterModal';

export interface VisageOwnership {
  /** Best rarity owned across the card's inks; null = not collected */
  best: VisageRarity | null;
  /** e.g. "Flames: Epic · Frost: not collected" */
  detail: string;
}

export interface MonsterInfo {
  open: (monsterId: string, tab?: MonsterModalTab) => void;
  /** Tap on a monster icon: Challenges tab if tracking challenges and it has some, otherwise just the monster */
  openMonster: (monsterId: string) => void;
  /** "Track Visage Collection" is on: show Visage Cards instead of plain monster icons */
  trackVisage: boolean;
  weaknesses: (monsterId: string) => string[];
  visage: (monsterId: string) => VisageOwnership | null;
  /** The hunter's active challenges linked to this monster (gear, visage, study…) */
  challenges: (monsterId: string) => string[];
  /** This is the monster the hunter needs to study next for the Investigation Journey */
  journeyNext: (monsterId: string) => boolean;
}

export const MonsterInfoContext = createContext<MonsterInfo>({
  open: () => {},
  openMonster: () => {},
  trackVisage: false,
  weaknesses: () => [],
  visage: () => null,
  challenges: () => [],
  journeyNext: () => false,
});

export const useMonsterInfo = () => useContext(MonsterInfoContext);

export const VISAGE_RARITY_ORDER: VisageRarity[] = ['fine', 'rare', 'epic', 'superior'];
