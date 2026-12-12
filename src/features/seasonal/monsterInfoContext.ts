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

/** One icon in a monster's challenge corners (top-left, bottom-left, bottom-right) */
export interface ChallengeCornerIcon {
  key: string;
  /** Tooltip, e.g. "Weapon (Flame Blade) needs Rathalos Tail II" */
  label: string;
  /** Image path; omitted → crosshair icon (Hunt tasks have no image) */
  icon?: string;
  /** Monster window tab to open on click */
  tab: MonsterModalTab;
  /** Artwork already fills its box (Visage, Armour): shown at normal size; other icons are drawn twice as big */
  fullSize?: boolean;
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
  /** Up to 3 icons for the hunter's challenges on this monster: Visage, Weapon, Armour, then study tasks */
  challengeIcons: (monsterId: string) => ChallengeCornerIcon[];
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
  challengeIcons: () => [],
  journeyNext: () => false,
});

export const useMonsterInfo = () => useContext(MonsterInfoContext);

export const VISAGE_RARITY_ORDER: VisageRarity[] = ['fine', 'rare', 'epic', 'superior'];
