-- ============================================================
-- Migration: 20261211000001 — site star ratings (1–5)
--
-- One rating per visitor for the whole site. Visitors can change their
-- rating later (e.g. after we fix what they asked for), so a vote is an
-- upsert, done through rate_site().
--   * voter_key: 'user:<id>' when logged in (set by the database, not the
--     browser), otherwise a random 'anon:<uuid>' kept in the browser.
--   * Nobody can write to the table directly; only rate_site() can.
--   * Only admins can read individual ratings.
--   * site_rating_summary() returns just the average and count. It is used
--     on the site and at build time for the home page's aggregateRating.
-- Feedback written after a rating goes into the existing site_feedback table.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.site_ratings (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_key   TEXT        NOT NULL UNIQUE CHECK (char_length(voter_key) BETWEEN 8 AND 80),
  user_id     UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  rating      SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
  page        TEXT        CHECK (page IS NULL OR char_length(page) <= 200),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_site_ratings_updated ON public.site_ratings(updated_at DESC);

ALTER TABLE public.site_ratings ENABLE ROW LEVEL SECURITY;

-- No insert/update policies: writes only go through rate_site() below.

DROP POLICY IF EXISTS "site_ratings_select_admin" ON public.site_ratings;
CREATE POLICY "site_ratings_select_admin" ON public.site_ratings FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "site_ratings_delete_admin" ON public.site_ratings;
CREATE POLICY "site_ratings_delete_admin" ON public.site_ratings FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Save or change a rating.
CREATE OR REPLACE FUNCTION public.rate_site(p_rating INT, p_voter_key TEXT, p_page TEXT DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_key TEXT;
BEGIN
  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Rating must be between 1 and 5';
  END IF;

  IF v_uid IS NOT NULL THEN
    v_key := 'user:' || v_uid::text;          -- logged in: never trust the browser's key
  ELSIF p_voter_key LIKE 'anon:%' AND char_length(p_voter_key) BETWEEN 13 AND 80 THEN
    v_key := p_voter_key;
  ELSE
    RAISE EXCEPTION 'Invalid voter key';
  END IF;

  INSERT INTO public.site_ratings (voter_key, user_id, rating, page)
  VALUES (v_key, v_uid, p_rating::smallint, left(p_page, 200))
  ON CONFLICT (voter_key) DO UPDATE
    SET rating     = EXCLUDED.rating,
        page       = EXCLUDED.page,
        updated_at = now();
END;
$$;

-- Average (1 decimal place) and number of ratings — safe for everyone.
CREATE OR REPLACE FUNCTION public.site_rating_summary()
RETURNS TABLE (rating_value NUMERIC, rating_count BIGINT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT round(avg(r.rating)::numeric, 1), count(*)::bigint
  FROM public.site_ratings r;
$$;

REVOKE ALL ON FUNCTION public.rate_site(INT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rate_site(INT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.site_rating_summary() TO anon, authenticated;

COMMIT;
