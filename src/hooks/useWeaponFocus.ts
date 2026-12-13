// ─────────────────────────────────────────────────────────────
// Weapon focus: which armour skills suit each weapon type
// (public.weapon_focus_skills). Read by the armour page's
// "Weapon focus" menu; edited in Admin → Weapon Focus.
// ─────────────────────────────────────────────────────────────
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export interface WeaponFocusRow {
  weapon_type_id: string;
  /** The skill's level-1 row id (the armour page's skill key) */
  skill_id: string;
  sort_order: number;
  note: string | null;
  is_active: boolean;
}

const KEY = 'weapon_focus_skills';

/** Every link, lowest sort order first. Admins pass includeInactive. */
export function useWeaponFocus({ includeInactive = false }: { includeInactive?: boolean } = {}) {
  return useQuery({
    queryKey: [KEY, includeInactive],
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<WeaponFocusRow[]> => {
      let q = supabase
        .from('weapon_focus_skills')
        .select('weapon_type_id,skill_id,sort_order,note,is_active')
        .order('weapon_type_id')
        .order('sort_order');
      if (!includeInactive) q = q.eq('is_active', true);
      const { data, error } = await q;
      if (error) {
        // The table may not exist yet on an older database: no focus, no crash.
        console.warn('weapon_focus_skills query failed:', error);
        return [];
      }
      return (data ?? []) as WeaponFocusRow[];
    },
  });
}

/** Add or change one link. */
export function useSaveWeaponFocus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Partial<WeaponFocusRow> & Pick<WeaponFocusRow, 'weapon_type_id' | 'skill_id'>) => {
      const { error } = await supabase.from('weapon_focus_skills').upsert(row, { onConflict: 'weapon_type_id,skill_id' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEY] }),
  });
}

/** Save a new order for one weapon's skills (ids in priority order). */
export function useReorderWeaponFocus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ weaponTypeId, skillIds }: { weaponTypeId: string; skillIds: string[] }) => {
      for (const [i, skillId] of skillIds.entries()) {
        const { error } = await supabase
          .from('weapon_focus_skills')
          .update({ sort_order: i + 1 })
          .eq('weapon_type_id', weaponTypeId)
          .eq('skill_id', skillId);
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useDeleteWeaponFocus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ weaponTypeId, skillId }: { weaponTypeId: string; skillId: string }) => {
      const { error } = await supabase
        .from('weapon_focus_skills')
        .delete()
        .eq('weapon_type_id', weaponTypeId)
        .eq('skill_id', skillId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEY] }),
  });
}
