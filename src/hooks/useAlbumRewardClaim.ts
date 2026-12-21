// ─────────────────────────────────────────────────────────────
// useAlbumRewardClaim — has the hunter confirmed Visage Album Lv 25?
// Kept on the profile (profiles.visage_album_lv25_at), or in this browser for
// guests. Once confirmed, the Road to Album Lv25 page leaves the Gallery bar
// and menus (it can still be opened from the Gallery guide).
// ─────────────────────────────────────────────────────────────
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';

const GUEST_KEY = 'visage-album-lv25-at';
const CLAIM_QUERY_KEY = 'visage-album-lv25';

function readGuestClaim(): string | null {
  try {
    return localStorage.getItem(GUEST_KEY);
  } catch {
    return null;
  }
}

/** When the hunter confirmed Album Lv 25 (null = not yet). */
export function useAlbumRewardClaim() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const { data: claimedAt = null, isLoading } = useQuery({
    queryKey: [CLAIM_QUERY_KEY, user?.id ?? 'guest'],
    queryFn: async () => {
      if (!user) return readGuestClaim();
      // Read on its own so the profile still loads if this column isn't there yet
      const { data, error } = await supabase
        .from('profiles')
        .select('visage_album_lv25_at')
        .eq('id', user.id)
        .maybeSingle();
      if (error) {
        console.warn('visage_album_lv25_at query error:', error);
        return null;
      }
      return (data?.visage_album_lv25_at as string | null) ?? null;
    },
    staleTime: 1000 * 60 * 5,
  });

  const markClaimed = async () => {
    const now = new Date().toISOString();
    if (!user) {
      try {
        localStorage.setItem(GUEST_KEY, now);
      } catch {
        /* storage full / blocked: the cards are still added */
      }
    } else {
      const { error } = await supabase.from('profiles').update({ visage_album_lv25_at: now }).eq('id', user.id);
      if (error) console.warn('Could not save the Visage Album reward claim:', error);
    }
    qc.setQueryData([CLAIM_QUERY_KEY, user?.id ?? 'guest'], now);
  };

  return { claimedAt, isLoading, markClaimed };
}
