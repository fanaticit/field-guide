-- ============================================================
-- season_end_runs: a record of the end-of-season scripts that have been run
--
-- Each script in supabase/season-end/ adds its season here when it runs.
-- tests/10-season-end.spec.ts reads it: once a season has ended, the test
-- fails until that season's script has been run, as a reminder.
-- Readable by everyone (it holds no user data); only the SQL editor writes to it.
-- New table only; nothing else changes.
-- ============================================================
BEGIN;

CREATE TABLE IF NOT EXISTS public.season_end_runs (
  season  TEXT PRIMARY KEY,          -- 'S1', 'S2', …
  script  TEXT NOT NULL,             -- the file that was run
  ran_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.season_end_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "season_end_runs are readable" ON public.season_end_runs;
CREATE POLICY "season_end_runs are readable" ON public.season_end_runs
  FOR SELECT TO anon, authenticated USING (true);

GRANT SELECT ON public.season_end_runs TO anon, authenticated;

COMMIT;
