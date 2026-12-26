-- ─────────────────────────────────────────────────────────────
-- Speed runs: Monster Challenge keeps only its Master tiers, and its next cycle
-- can be seen earlier.
--   Weekly boards are still shown 7 days before they start. A Master cycle lasts
--   10 to 18 days, so 21 days means the next one always shows during this one.
--   Runs are still refused until a board has started.
--
-- Safe to run more than once. A Normal board that somehow has a run is kept (the
-- site doesn't list it), so no hunter's run is deleted.
-- ─────────────────────────────────────────────────────────────
BEGIN;

DROP POLICY IF EXISTS run_boards_select ON public.run_boards;
CREATE POLICY run_boards_select ON public.run_boards FOR SELECT
  USING (
    now() >= starts_at - CASE WHEN mode = 'monster' THEN interval '21 days' ELSE interval '7 days' END
    AND now() < visible_until
  );

DELETE FROM public.run_boards b
WHERE b.mode = 'monster' AND b.variant LIKE 'normal-%'
  AND NOT EXISTS (SELECT 1 FROM public.runs r WHERE r.board_id = b.id);

COMMIT;
