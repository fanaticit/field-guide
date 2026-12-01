// ─────────────────────────────────────────────────────────────
// useAdventurerInsights — an adventurer's insight sets (one per weapon for the
// Fated Adventurer), their insights and the insight types.
// ─────────────────────────────────────────────────────────────
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export interface InsightType {
  name: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
}

export interface AdventurerInsight {
  adventurer_id: string;
  weapon_type: number;
  id: string;
  name: string;
  kind: 'Unique' | 'Common';
  type: string | null;
  description: string | null;
  description_markup: string | null;
  icon: string | null;
  cost: number;
  sort_order: number;
  /** False = not in the game yet; only shown with spoilers on */
  is_live: boolean;
}

export interface InsightLoadout {
  loadout: number;
  cards: string[];
  costs?: number[];
}

export interface AdventurerInsightSet {
  adventurer_id: string;
  /** 0 for a normal adventurer; the game weapon type for each Fated Adventurer set */
  weapon_type: number;
  weapon: string | null;
  game_status: string | null;
  item_id: string | null;
  item_name: string | null;
  item_icon: string | null;
  item_description: string | null;
  /** Insight Points needed for Lv 1..7 */
  level_points: number[];
  recommended_loadouts: InsightLoadout[];
  insights: AdventurerInsight[];
}

export function useInsightTypes() {
  return useQuery({
    queryKey: ['adventurer-insight-types'],
    queryFn: async () => {
      const { data, error } = await supabase.from('adventurer_insight_types').select('*').order('sort_order');
      if (error) throw error;
      return (data ?? []) as InsightType[];
    },
    staleTime: 1000 * 60 * 30,
  });
}

export function useAdventurerInsights(adventurerId: string | null | undefined) {
  return useQuery({
    queryKey: ['adventurer-insights', adventurerId],
    enabled: Boolean(adventurerId),
    queryFn: async (): Promise<AdventurerInsightSet[]> => {
      const [sets, insights] = await Promise.all([
        supabase.from('adventurer_insight_sets').select('*').eq('adventurer_id', adventurerId!).order('weapon_type'),
        supabase.from('adventurer_insights').select('*').eq('adventurer_id', adventurerId!).order('sort_order'),
      ]);
      if (sets.error) throw sets.error;
      if (insights.error) throw insights.error;
      const all = (insights.data ?? []) as AdventurerInsight[];
      return ((sets.data ?? []) as Omit<AdventurerInsightSet, 'insights'>[]).map((s) => ({
        ...s,
        level_points: Array.isArray(s.level_points) ? s.level_points : [],
        recommended_loadouts: Array.isArray(s.recommended_loadouts) ? s.recommended_loadouts : [],
        insights: all
          .filter((i) => i.weapon_type === s.weapon_type)
          .map((i) => ({ ...i, is_live: i.is_live !== false })), // column missing on old imports = in game
      }));
    },
    staleTime: 1000 * 60 * 10,
  });
}

/**
 * How many spoiler items exist on the Adventurers page, whatever the viewer's setting:
 * adventurers marked as spoilers, and insights not in the game yet.
 * Used to offer "show spoilers" when they're hidden. Missing tables/columns count as 0.
 */
export function useAdventurerSpoilerCounts() {
  return useQuery({
    queryKey: ['adventurer-spoiler-counts'],
    queryFn: async () => {
      const [advs, insights] = await Promise.all([
        supabase.from('adventurers').select('id', { count: 'exact', head: true }).eq('is_active', true).eq('is_spoiler', true),
        supabase.from('adventurer_insights').select('id', { count: 'exact', head: true }).eq('is_live', false),
      ]);
      return { adventurers: advs.error ? 0 : advs.count ?? 0, insights: insights.error ? 0 : insights.count ?? 0 };
    },
    staleTime: 1000 * 60 * 10,
  });
}
