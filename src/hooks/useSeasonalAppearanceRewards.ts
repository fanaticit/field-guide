// ─────────────────────────────────────────────────────────────
// useSeasonalAppearanceRewards — Anonymous Request appearance
// rewards (public.seasonal_appearance_rewards).
//
// Only the currently active Season or Season Half (15 items) is
// shown as obtainable on /seasonal/objectives. Admins choose
// which Season / Season Half is active in /admin/seasonal.
// ─────────────────────────────────────────────────────────────
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export const SEASONAL_APPEARANCE_REWARDS_KEY = 'seasonal-appearance-rewards';
export const ADMIN_SEASONAL_APPEARANCE_REWARDS_KEY = 'admin-seasonal-appearance-rewards';

export interface SeasonalAppearanceReward {
  id: string;
  season: string;
  season_half: string | null;
  chest: string | null;
  set_name: string | null;
  colour: string | null;
  name: string;
  rarity: 'superior' | 'epic';
  part: string | null;
  image: string | null;
  set_preview: string | null;
  set_icon_male: string | null;
  set_icon_female: string | null;
  description: string | null;
  notes: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface SeasonalRewardColourGroup {
  key: string;
  setName: string;
  colour: string;
  rarity: 'superior' | 'epic';
  setPreview: string | null;
  setIconMale: string | null;
  setIconFemale: string | null;
  description: string | null;
  items: SeasonalAppearanceReward[];
}

export interface SeasonalRewardPeriod {
  key: string;
  season: string;
  seasonHalf: string | null;
  label: string;
  chest: string | null;
  setName: string | null;
  rewards: SeasonalAppearanceReward[];
  colourGroups: SeasonalRewardColourGroup[];
  activeCount: number;
  totalCount: number;
  superiorCount: number;
  epicCount: number;
  isFullyActive: boolean;
  isPartiallyActive: boolean;
}

const PART_RANK: Record<string, number> = {
  head: 1,
  chest: 2,
  arms: 3,
  waist: 4,
  legs: 5,
};

function partRank(part: string | null): number {
  if (!part) return 99;
  return PART_RANK[part.toLowerCase()] ?? 50;
}

/** Group rewards by colourway (Superior first, then Epic; pieces ordered Head → Legs). */
export function groupRewardsByColour(rewards: SeasonalAppearanceReward[]): SeasonalRewardColourGroup[] {
  const map = new Map<string, SeasonalRewardColourGroup>();
  const ordered = [...rewards].sort((a, b) => {
    if (a.rarity !== b.rarity) return a.rarity === 'superior' ? -1 : 1;
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return partRank(a.part) - partRank(b.part);
  });

  for (const r of ordered) {
    const setName = r.set_name || 'Season Set';
    const colour = r.colour || (r.rarity === 'superior' ? 'Original' : 'Variant');
    const key = `${setName}::${colour}::${r.rarity}`;
    let grp = map.get(key);
    if (!grp) {
      grp = {
        key,
        setName,
        colour,
        rarity: r.rarity,
        setPreview: r.set_preview,
        setIconMale: r.set_icon_male,
        setIconFemale: r.set_icon_female,
        description: r.description,
        items: [],
      };
      map.set(key, grp);
    }
    grp.items.push(r);
  }

  for (const grp of map.values()) {
    grp.items.sort((a, b) => partRank(a.part) - partRank(b.part) || a.sort_order - b.sort_order);
  }

  return [...map.values()].sort((a, b) => {
    if (a.rarity !== b.rarity) return a.rarity === 'superior' ? -1 : 1;
    return (a.items[0]?.sort_order ?? 0) - (b.items[0]?.sort_order ?? 0);
  });
}

/** Group all rewards by (season, season_half) for the Admin period selector. */
export function groupRewardsByPeriod(rewards: SeasonalAppearanceReward[]): SeasonalRewardPeriod[] {
  const map = new Map<string, SeasonalAppearanceReward[]>();
  for (const r of rewards) {
    const key = `${r.season}::${r.season_half ?? ''}`;
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }

  return [...map.entries()].map(([key, list]) => {
    const sorted = [...list].sort((a, b) => a.sort_order - b.sort_order);
    const first = sorted[0];
    const activeCount = sorted.filter((r) => r.is_active).length;
    const superiorCount = sorted.filter((r) => r.rarity === 'superior').length;
    return {
      key,
      season: first.season,
      seasonHalf: first.season_half,
      label: first.season_half || `Season ${first.season.replace(/^S/i, '')}`,
      chest: first.chest,
      setName: first.set_name,
      rewards: sorted,
      colourGroups: groupRewardsByColour(sorted),
      activeCount,
      totalCount: sorted.length,
      superiorCount,
      epicCount: sorted.length - superiorCount,
      isFullyActive: sorted.length > 0 && activeCount === sorted.length,
      isPartiallyActive: activeCount > 0 && activeCount < sorted.length,
    };
  });
}

const SELECT_COLS =
  'id, season, season_half, chest, set_name, colour, name, rarity, part, image, set_preview, set_icon_male, set_icon_female, description, notes, is_active, sort_order';

/** Active appearance rewards obtainable right now (at most 15 for the active season half). */
export function useActiveSeasonalAppearanceRewards() {
  return useQuery({
    queryKey: [SEASONAL_APPEARANCE_REWARDS_KEY, 'active'],
    queryFn: async (): Promise<SeasonalAppearanceReward[]> => {
      const { data, error } = await supabase
        .from('seasonal_appearance_rewards')
        .select(SELECT_COLS)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as SeasonalAppearanceReward[];
    },
    staleTime: 1000 * 60 * 5,
  });
}

/** Admin view: every seasonal appearance reward across all seasons and halves. */
export function useAdminSeasonalAppearanceRewards() {
  return useQuery({
    queryKey: [ADMIN_SEASONAL_APPEARANCE_REWARDS_KEY],
    queryFn: async (): Promise<SeasonalAppearanceReward[]> => {
      const { data, error } = await supabase
        .from('seasonal_appearance_rewards')
        .select(SELECT_COLS)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as SeasonalAppearanceReward[];
    },
  });
}

/** Switch which Season / Season Half is active (pass season: null to deactivate all). */
export function useSetActiveSeasonalRewardPeriod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ season, seasonHalf }: { season: string | null; seasonHalf: string | null }) => {
      const { data, error } = await supabase.rpc('set_active_seasonal_appearance_period', {
        p_season: season,
        p_season_half: seasonHalf,
      });
      if (error) throw error;
      return data as number;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [SEASONAL_APPEARANCE_REWARDS_KEY] });
      qc.invalidateQueries({ queryKey: [ADMIN_SEASONAL_APPEARANCE_REWARDS_KEY] });
    },
  });
}

/** Toggle an individual reward item's active flag (for admin edge cases). */
export function useToggleSeasonalRewardActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase
        .from('seasonal_appearance_rewards')
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [SEASONAL_APPEARANCE_REWARDS_KEY] });
      qc.invalidateQueries({ queryKey: [ADMIN_SEASONAL_APPEARANCE_REWARDS_KEY] });
    },
  });
}
