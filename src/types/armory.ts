import { chooseBestInk } from '../data/schemas/visage';

export const FALLBACK_MONSTER_ICONS: Record<string, { name: string; icon: string }> = {
  bone: { name: 'Bone', icon: '/images/monsters/MHNow-Bone_Icon.png' },
  high_metal: { name: 'Alloy / High Metal', icon: '/images/monsters/MHNow-Alloy_Icon.png' },
  alloy: { name: 'Alloy', icon: '/images/monsters/MHNow-Alloy_Icon.png' },
  leather: { name: 'Leather', icon: '/images/monsters/MHNow-Leather_Icon.png' },
  rath_heart: { name: 'Pink Rathian', icon: '/images/monsters/MHNow-Pink_Rathian_Icon.png' },
  pink_rathian: { name: 'Pink Rathian', icon: '/images/monsters/MHNow-Pink_Rathian_Icon.png' },
  king_beetle: { name: 'King Beetle', icon: '/images/monsters/MonsterIcon_Vespoid.png' },
};

/** Fallback icon of a set that is not linked to a monster: its stored name ("Bone", "High Metal" …) or an old slug */
export function fallbackMonster(id: string): { name: string; icon: string } | undefined {
  return FALLBACK_MONSTER_ICONS[id.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')];
}

export interface MonsterLookup {
  name: string;
  icon: string | null;
}

export interface BuildPiece {
  id: string;
  slot: string;
  monster_id?: string | null;
}

export interface BuildWeapon {
  id: string;
  name: string;
  monster_id?: string | null;
  image?: string | null;
  element_type?: string | null;
  max_name?: string | null;
  rarity_names?: Record<string | number, string> | null;
}

export interface BuildVisage {
  id: string;
  name: string;
  ink_types?: string[] | null;
}

export interface ArmoryBuild {
  id: string;
  title: string;
  description?: string | null;
  youtube_url?: string | null;
  upvotes: number;
  downvotes: number;
  created_at: string;
  author_id?: string | null;
  author?: { username?: string | null } | null;
  adventurer?: { id: string; name: string; image?: string | null; role?: string | null } | null;
  buddy?: { id: string; name: string; image?: string | null } | null;
  weapon_type?: { id: string; name: string; icon?: string | null } | null;
  weapon?: BuildWeapon | null;
  helm?: BuildPiece | null;
  chest?: BuildPiece | null;
  gloves?: BuildPiece | null;
  waist?: BuildPiece | null;
  greaves?: BuildPiece | null;
  core_visage?: BuildVisage | null;
  /** Slots 2–5 hold only an ink and points (any card of that ink and cost) */
  core_ink_type?: string | null;
  visage_2_ink_type?: string | null;
  visage_3_ink_type?: string | null;
  visage_4_ink_type?: string | null;
  visage_5_ink_type?: string | null;
  visage_2_points?: number | null;
  visage_3_points?: number | null;
  visage_4_points?: number | null;
  visage_5_points?: number | null;
  build_exceptions?: string[] | null;
  tactical_role?: 'Assault' | 'Disrupter' | 'Support' | null;
}

export interface HighestInkResult {
  isTie: boolean;
  inks: string[];
  count: number;
}

export function getBuildInkCounts(build: ArmoryBuild): Record<string, number> {
  let savedInks: Record<string, string> = {};
  if (build.description) {
    const inkMatch = build.description.match(/(?:\n\n)?<!-- inks:(.*?) -->/);
    if (inkMatch) {
      try {
        savedInks = JSON.parse(inkMatch[1]);
      } catch (e) {
        console.error('Failed to parse saved inks', e);
      }
    }
  }

  const inkCounts: Record<string, number> = {};
  const add = (rawInk: string | null | undefined) => {
    if (!rawInk) return;
    const ink = rawInk.toLowerCase().replace(/^ink_of_/, '');
    inkCounts[ink] = (inkCounts[ink] || 0) + 1;
  };
  const core = build.core_visage;
  if (core) add(build.core_ink_type || savedInks.core || chooseBestInk(core.ink_types, build.weapon?.element_type));
  add(build.visage_2_ink_type);
  add(build.visage_3_ink_type);
  add(build.visage_4_ink_type);
  add(build.visage_5_ink_type);

  return inkCounts;
}

export function getHighestLevelInk(build: ArmoryBuild): HighestInkResult | null {
  const inkCounts = getBuildInkCounts(build);
  const sortedInks = Object.entries(inkCounts).sort((a, b) => b[1] - a[1]);
  if (sortedInks.length === 0) return null;

  const maxCount = sortedInks[0][1];
  const topInks = sortedInks.filter(([_, count]) => count === maxCount);

  if (topInks.length >= 2) {
    return {
      isTie: true,
      inks: [topInks[0][0], topInks[1][0]],
      count: maxCount,
    };
  }

  return {
    isTie: false,
    inks: [topInks[0][0]],
    count: maxCount,
  };
}
