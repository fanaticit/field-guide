// ─────────────────────────────────────────────────────────────
// React Query hook for the meals (canteen) table
// ─────────────────────────────────────────────────────────────
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type { DBMeal } from '../data/schemas/meal';

export const PUBLIC_MEALS_KEY = 'public-meals';

export function usePublicMeals() {
  return useQuery({
    queryKey: [PUBLIC_MEALS_KEY],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('meals')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as DBMeal[]).map((m) => ({
        ...m,
        skill_value: m.skill_value == null ? null : Number(m.skill_value),
        unlock_sources: Array.isArray(m.unlock_sources) ? m.unlock_sources : [],
        cost_items: Array.isArray(m.cost_items) ? m.cost_items : [],
      }));
    },
    staleTime: 1000 * 60 * 10,
  });
}
