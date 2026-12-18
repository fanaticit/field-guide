// ─────────────────────────────────────────────────────────────
// What each skill level does as numbers (public.skill_effects),
// used for the armour page's stat totals.
// ─────────────────────────────────────────────────────────────
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export interface SkillEffectRow {
  skill_id: string;
  stat: string;
  unit: '%' | 'flat';
  value: number;
  target: string;
  always_on: boolean;
  condition_label: string | null;
  duration_s: number | null;
}

export function useSkillEffects() {
  return useQuery({
    queryKey: ['skill_effects'],
    staleTime: 30 * 60 * 1000,
    queryFn: async (): Promise<SkillEffectRow[]> => {
      const rows: SkillEffectRow[] = [];
      // Page through (the API returns at most 1000 rows per request)
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from('skill_effects')
          .select('skill_id,stat,unit,value,target,always_on,condition_label,duration_s')
          .eq('is_active', true)
          .order('id')
          .range(from, from + 999);
        if (error) {
          // Table not there yet: no totals, no crash
          console.warn('skill_effects query failed:', error);
          return [];
        }
        rows.push(...((data ?? []) as SkillEffectRow[]).map((r) => ({ ...r, value: Number(r.value), duration_s: r.duration_s == null ? null : Number(r.duration_s) })));
        if (!data || data.length < 1000) break;
      }
      return rows;
    },
  });
}
