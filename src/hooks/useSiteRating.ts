// Site star rating: save/change this visitor's rating and read the average.
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { browserVoterKey } from './usePolls';
import { toSummary, type SiteRatingSummary } from '../lib/siteRating';

const LOCAL_KEY = 'fg_site_rating';

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** This browser's last rating (1–5), or null. */
export function getLocalRating(): number | null {
  const n = Number(storage()?.getItem(LOCAL_KEY));
  return n >= 1 && n <= 5 ? n : null;
}

export function useSiteRatingSummary(enabled = true) {
  return useQuery({
    queryKey: ['site-rating-summary'],
    enabled,
    queryFn: async (): Promise<SiteRatingSummary> => {
      const { data, error } = await supabase.rpc('site_rating_summary');
      if (error) throw error;
      return toSummary(Array.isArray(data) ? data[0] : data);
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useRateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rating: number) => {
      const { error } = await supabase.rpc('rate_site', {
        p_rating: rating,
        // Ignored by the database when logged in (it uses the account instead).
        p_voter_key: browserVoterKey(),
        p_page: typeof window !== 'undefined' ? window.location.pathname : null,
      });
      if (error) throw error;
      storage()?.setItem(LOCAL_KEY, String(rating));
      return rating;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['site-rating-summary'] }),
  });
}

export interface SiteRatingRow {
  rating: number;
  user_id: string | null;
  page: string | null;
  created_at: string;
  updated_at: string;
}

/** Admin only (RLS): every rating, for the admin Polls tab. */
export function useAllSiteRatings() {
  return useQuery({
    queryKey: ['admin-site-ratings'],
    queryFn: async (): Promise<SiteRatingRow[]> => {
      const rows: SiteRatingRow[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from('site_ratings')
          .select('rating, user_id, page, created_at, updated_at')
          .order('updated_at', { ascending: false })
          .range(from, from + 999);
        if (error) throw error;
        rows.push(...((data ?? []) as SiteRatingRow[]));
        if (!data || data.length < 1000) break;
      }
      return rows;
    },
    staleTime: 1000 * 30,
  });
}
