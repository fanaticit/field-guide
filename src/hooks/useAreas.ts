// ─────────────────────────────────────────────────────────────
// useAreas — hunting regions & hubs from public.areas.
// Falls back cleanly to DEFAULT_AREAS while loading or if the
// table has not been migrated yet.
// ─────────────────────────────────────────────────────────────
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { DEFAULT_AREAS, type AreaRecord } from '../data/core/areas';

export const PUBLIC_AREAS_KEY = 'public-areas';

export function useAreas() {
  const query = useQuery({
    queryKey: [PUBLIC_AREAS_KEY],
    queryFn: async (): Promise<AreaRecord[]> => {
      const { data, error } = await supabase
        .from('areas')
        .select('id, name, is_main, icon, tab_background, accent_color, sub_areas, sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error || !data || data.length === 0) {
        return DEFAULT_AREAS;
      }
      return (data as AreaRecord[]).map((a) => ({
        ...a,
        sub_areas: Array.isArray(a.sub_areas) ? a.sub_areas : [],
      }));
    },
    placeholderData: DEFAULT_AREAS,
    staleTime: 1000 * 60 * 30,
  });

  const areas = query.data ?? DEFAULT_AREAS;
  const byName = useMemo(() => new Map(areas.map((a) => [a.name, a])), [areas]);
  const mainRegions = useMemo(() => areas.filter((a) => a.is_main), [areas]);

  return { ...query, areas, byName, mainRegions };
}
