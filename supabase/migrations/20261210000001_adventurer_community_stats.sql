-- ============================================================
-- Migration: 20261210000001 — Adventurer community stats
--   * adventurer_community_stats() returns anonymous totals for the
--     Adventurers page (/challenges/adventurers):
--       - how many hunters track adventurers ("trackers": anyone with at
--         least one recruited adventurer besides the free Fated Adventurer)
--       - average SSR / SR owned, SSR quartiles and a count histogram, so
--         the page can show where a hunter stands
--       - per adventurer: share of trackers who own it, average insight,
--         how many have it at max insight
--   * Only totals leave the database, never anyone's rows. Everything is
--     withheld until there are 10 trackers, and a single adventurer's
--     figures are withheld until 5 trackers own it.
--   * SECURITY DEFINER because user_adventurer_collection is readable only
--     by its owner (RLS); guests and members can call it.
-- ============================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.adventurer_community_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH eligible AS (
    -- Recruitable, released adventurers; the free Fated Adventurer doesn't count
    SELECT a.id, a.rarity
    FROM public.adventurers a
    WHERE a.is_active
      AND a.status = 'in_game'
      AND NOT coalesce(a.is_spoiler, false)
      AND NOT coalesce(a.is_debug, false)
      AND NOT coalesce(a.is_default, false)
  ),
  owned AS (
    SELECT c.user_id,
           c.adventurer_id,
           e.rarity,
           greatest(1, least(7, coalesce(c.insight_level, 1))) AS insight
    FROM public.user_adventurer_collection c
    JOIN eligible e ON e.id = c.adventurer_id
  ),
  per_user AS (
    SELECT o.user_id,
           count(*) FILTER (WHERE o.rarity = 'superior') AS ssr,
           count(*) FILTER (WHERE o.rarity = 'epic')     AS sr
    FROM owned o
    GROUP BY o.user_id
  ),
  totals AS (
    SELECT count(*)::int AS trackers FROM per_user
  )
  SELECT jsonb_build_object(
    'trackers',     t.trackers,
    'min_trackers', 10,
    'min_owners',   5,
    'ssr_total',    (SELECT count(*) FROM eligible WHERE rarity = 'superior'),
    'sr_total',     (SELECT count(*) FROM eligible WHERE rarity = 'epic'),
    'avg_ssr',      CASE WHEN t.trackers >= 10 THEN (SELECT round(avg(ssr), 2) FROM per_user) END,
    'avg_sr',       CASE WHEN t.trackers >= 10 THEN (SELECT round(avg(sr), 2) FROM per_user) END,
    'ssr_p25',      CASE WHEN t.trackers >= 10 THEN (SELECT percentile_cont(0.25) WITHIN GROUP (ORDER BY ssr) FROM per_user) END,
    'ssr_p75',      CASE WHEN t.trackers >= 10 THEN (SELECT percentile_cont(0.75) WITHIN GROUP (ORDER BY ssr) FROM per_user) END,
    'ssr_distribution', CASE WHEN t.trackers >= 10 THEN coalesce((
      SELECT jsonb_agg(jsonb_build_object('count', d.ssr, 'users', d.n) ORDER BY d.ssr)
      FROM (SELECT ssr, count(*)::int AS n FROM per_user GROUP BY ssr) d
    ), '[]'::jsonb) ELSE '[]'::jsonb END,
    'adventurers', CASE WHEN t.trackers >= 10 THEN coalesce((
      SELECT jsonb_agg(jsonb_build_object(
               'id',          s.adventurer_id,
               'owners',      s.owners,
               'pct',         round(100.0 * s.owners / t.trackers),
               'avg_insight', round(s.avg_insight, 1),
               'maxed',       s.maxed
             ) ORDER BY s.owners DESC)
      FROM (
        SELECT o.adventurer_id,
               count(*)::int                             AS owners,
               avg(o.insight)                            AS avg_insight,
               (count(*) FILTER (WHERE o.insight >= 7))::int AS maxed
        FROM owned o
        GROUP BY o.adventurer_id
        HAVING count(*) >= 5
      ) s
    ), '[]'::jsonb) ELSE '[]'::jsonb END
  )
  FROM totals t;
$$;

GRANT EXECUTE ON FUNCTION public.adventurer_community_stats() TO anon, authenticated;

COMMIT;
