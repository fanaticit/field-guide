// ─────────────────────────────────────────────────────────────
// useAdventurerCommunityStats — anonymous totals from every hunter who
// tracks adventurers, for the Adventurers page header and cards.
// Served by the adventurer_community_stats() RPC, which only ever returns
// totals (no one's rows) and withholds figures from small samples.
// ─────────────────────────────────────────────────────────────
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { msg } from '../i18n/translate';

export interface AdventurerCommunityEntry {
  /** Share of trackers who own this adventurer, 0-100. */
  pct: number;
  owners: number;
  avgInsight: number;
  /** Owners with this adventurer at max insight. */
  maxed: number;
}

export interface AdventurerCommunityStats {
  /** Hunters with at least one recruited adventurer besides the free Fated Adventurer. */
  trackers: number;
  /** False until there are enough trackers for the figures to mean anything. */
  ready: boolean;
  ssrTotal: number;
  srTotal: number;
  avgSsr: number | null;
  avgSr: number | null;
  ssrP25: number | null;
  ssrP75: number | null;
  /** How many trackers own exactly `count` SSRs. */
  ssrDistribution: { count: number; users: number }[];
  /** Adventurer id → community figures (only adventurers with enough owners). */
  byAdventurer: Map<string, AdventurerCommunityEntry>;
  /** Average total insight levels across a tracker's SSRs / SRs. */
  avgSsrInsight: number | null;
  avgSrInsight: number | null;
  /**
   * Where trackers sit, per rarity: how many share each (owned, total insight levels) pair.
   * Empty until the database function returns them.
   */
  points: Record<'superior' | 'epic', CommunityPoint[]>;
}

/** A group of trackers who own the same number of a rarity with the same total insight levels. */
export interface CommunityPoint {
  owned: number;
  /** Sum of insight levels (1-7 each) across those adventurers. */
  insight: number;
  users: number;
}

interface RawStats {
  trackers: number;
  min_trackers: number;
  ssr_total: number;
  sr_total: number;
  avg_ssr: number | null;
  avg_sr: number | null;
  ssr_p25: number | null;
  ssr_p75: number | null;
  ssr_distribution: { count: number; users: number }[] | null;
  adventurers: { id: string; pct: number; owners: number; avg_insight: number; maxed: number }[] | null;
  avg_ssr_insight?: number | null;
  avg_sr_insight?: number | null;
  points?: { superior?: RawPoint[] | null; epic?: RawPoint[] | null } | null;
}

interface RawPoint {
  owned: number;
  insight: number;
  users: number;
}

const toPoints = (raw: RawPoint[] | null | undefined): CommunityPoint[] =>
  (raw ?? []).map((p) => ({ owned: Number(p.owned) || 0, insight: Number(p.insight) || 0, users: Number(p.users) || 0 }));

const num = (v: unknown): number | null => (v == null || !Number.isFinite(Number(v)) ? null : Number(v));

export function useAdventurerCommunityStats() {
  return useQuery({
    queryKey: ['adventurer-community-stats'],
    queryFn: async (): Promise<AdventurerCommunityStats | null> => {
      const { data, error } = await supabase.rpc('adventurer_community_stats');
      if (error) {
        // Function not deployed yet, or offline: the page simply hides community figures.
        console.warn('adventurer_community_stats error:', error);
        return null;
      }
      const raw = data as RawStats | null;
      if (!raw) return null;
      const trackers = Number(raw.trackers) || 0;
      return {
        trackers,
        ready: trackers >= (Number(raw.min_trackers) || 10) && num(raw.avg_ssr) != null,
        ssrTotal: Number(raw.ssr_total) || 0,
        srTotal: Number(raw.sr_total) || 0,
        avgSsr: num(raw.avg_ssr),
        avgSr: num(raw.avg_sr),
        ssrP25: num(raw.ssr_p25),
        ssrP75: num(raw.ssr_p75),
        ssrDistribution: (raw.ssr_distribution ?? []).map((d) => ({ count: Number(d.count), users: Number(d.users) })),
        byAdventurer: new Map(
          (raw.adventurers ?? []).map((a) => [
            String(a.id),
            { pct: Number(a.pct), owners: Number(a.owners), avgInsight: Number(a.avg_insight), maxed: Number(a.maxed) },
          ]),
        ),
        avgSsrInsight: num(raw.avg_ssr_insight),
        avgSrInsight: num(raw.avg_sr_insight),
        points: { superior: toPoints(raw.points?.superior), epic: toPoints(raw.points?.epic) },
      };
    },
    staleTime: 1000 * 60 * 10,
  });
}

export type CollectorTier = 'high' | 'average' | 'low';

export interface CollectorStanding {
  /** Share of trackers with fewer SSRs than this hunter, 0-100. */
  beatsPct: number;
  tier: CollectorTier;
}

/**
 * Where a hunter with `ssrOwned` SSRs stands among trackers.
 * More SSRs than at least 75% of trackers is "high", more than under 25% is "low",
 * the rest "average".
 */
export function collectorStanding(stats: AdventurerCommunityStats, ssrOwned: number): CollectorStanding | null {
  if (!stats.ready || stats.trackers <= 0) return null;
  const below = stats.ssrDistribution.filter((d) => d.count < ssrOwned).reduce((s, d) => s + d.users, 0);
  const beatsPct = Math.round((100 * below) / stats.trackers);
  const tier: CollectorTier = beatsPct >= 75 ? 'high' : beatsPct < 25 ? 'low' : 'average';
  return { beatsPct, tier };
}

export const COLLECTOR_TIER_CONFIG: Record<CollectorTier, { label: string; hint: string; className: string }> = {
  high:    { label: msg('High roller'),      hint: msg('More SSRs than most hunters: big spender or very lucky.'),          className: 'text-amber-300' },
  average: { label: msg('Right on average'), hint: msg('Your SSR count is in line with most hunters.'),                     className: 'text-sky-300' },
  low:     { label: msg('Keep hunting'),     hint: msg('Fewer SSRs than most hunters: play on to earn more recruit tickets.'), className: 'text-emerald-300' },
};
