// ─────────────────────────────────────────────────────────────
// useArmoryBuilds — published community builds, for the Community Builds page
// (everyone's) and a hunter's profile (theirs only).
// ─────────────────────────────────────────────────────────────
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { FALLBACK_MONSTER_ICONS, type ArmoryBuild, type MonsterLookup } from '../types/armory';

/** Published builds with all character, buddy, equipment and visage references, most upvoted first */
export function useArmoryBuilds(authorId?: string) {
  return useQuery({
    queryKey: authorId ? ['mho_builds_list', authorId] : ['mho_builds_list'],
    queryFn: async () => {
      let query = supabase
        .from('mho_builds')
        .select(`
          id,
          title,
          description,
          youtube_url,
          upvotes,
          downvotes,
          created_at,
          author_id,
          tactical_role,
          author:profiles(username),
          adventurer:adventurers(id, name, image, role),
          buddy:buddies(id, name, image),
          weapon_type:weapon_types(id, name, icon),
          weapon:weapons(id, name, monster_id, image, element_type),
          helm:armour_pieces!mho_builds_helm_piece_id_fkey(id, slot, monster_id),
          chest:armour_pieces!mho_builds_chest_piece_id_fkey(id, slot, monster_id),
          gloves:armour_pieces!mho_builds_gloves_piece_id_fkey(id, slot, monster_id),
          waist:armour_pieces!mho_builds_waist_piece_id_fkey(id, slot, monster_id),
          greaves:armour_pieces!mho_builds_greaves_piece_id_fkey(id, slot, monster_id),
          core_visage:visages!mho_builds_core_visage_id_fkey(id, name, ink_types),
          core_ink_type,
          visage_2_ink_type, visage_3_ink_type, visage_4_ink_type, visage_5_ink_type,
          visage_2_points, visage_3_points, visage_4_points, visage_5_points
        `)
        .eq('is_published', true);
      if (authorId) query = query.eq('author_id', authorId);
      const { data, error } = await query
        .order('upvotes', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as unknown as ArmoryBuild[];
    },
  });
}

/** Monster names and icons by id, with fallbacks for materials (Bone, Leather, Alloy, Pink Rathian) */
export function useMonsterLookup() {
  const { data: monsters, isLoading } = useQuery({
    queryKey: ['monsters'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('monsters')
        .select('id, name, icon')
        .eq('is_active', true);
      if (error) throw error;
      return data as { id: string; name: string; icon: string | null }[];
    },
  });

  const monsterMap = useMemo(() => {
    const map = new Map<string, MonsterLookup>(Object.entries(FALLBACK_MONSTER_ICONS));
    monsters?.forEach((m) => map.set(m.id, { name: m.name, icon: m.icon }));
    return map;
  }, [monsters]);

  return { monsterMap, isLoading };
}
