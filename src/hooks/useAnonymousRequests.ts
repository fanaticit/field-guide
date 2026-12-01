// ─────────────────────────────────────────────────────────────
// useAnonymousRequests — the season's Anonymous Request quests
// (public.anonymous_requests) and the monsters they reference.
// ─────────────────────────────────────────────────────────────
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type { AnonQuest, MonsterLite } from '../features/seasonal/objectivesLogic';

export const ANONYMOUS_REQUESTS_KEY = 'anonymous-requests';
const DEFAULT_MONSTER_ICON = '/images/monsters/MonsterIcon_Unknow.png';

export function useAnonymousRequests(season: string) {
  return useQuery({
    queryKey: [ANONYMOUS_REQUESTS_KEY, season],
    queryFn: async (): Promise<{ quests: AnonQuest[]; monsters: MonsterLite[] }> => {
      const { data, error } = await supabase
        .from('anonymous_requests')
        .select('id, season, title, client, objective, mode, action, monster_id, species, is_radiant, difficulty, region, weapon, story, sort_order')
        .eq('season', season)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      const quests = (data ?? []) as AnonQuest[];

      // Every monster with a Free Hunt, plus their base monsters (for ordering radiants next to them)
      const ids = [...new Set(quests.map((q) => q.monster_id).filter((x): x is string => Boolean(x)))];
      if (ids.length === 0) return { quests, monsters: [] };
      const { data: mons, error: mErr } = await supabase
        .from('monsters')
        .select('id, name, species, tier, is_radiant, parent_id, icon, sort_order')
        .in('id', ids);
      if (mErr) throw mErr;
      const monsters = ((mons ?? []) as MonsterLite[]).map((m) => ({ ...m, icon: m.icon || DEFAULT_MONSTER_ICON }));
      const parentIds = [...new Set(monsters.map((m) => m.parent_id).filter((p): p is string => Boolean(p) && !ids.includes(p as string)))];
      if (parentIds.length) {
        const { data: parents } = await supabase
          .from('monsters')
          .select('id, name, species, tier, is_radiant, parent_id, icon, sort_order')
          .in('id', parentIds);
        monsters.push(...((parents ?? []) as MonsterLite[]).map((m) => ({ ...m, icon: m.icon || DEFAULT_MONSTER_ICON })));
      }
      return { quests, monsters };
    },
    staleTime: 1000 * 60 * 30,
  });
}
