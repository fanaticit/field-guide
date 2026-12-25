-- ─────────────────────────────────────────────────────────────
-- Speed runs: armour links, and board editing for admins
--   runs.armour       : the five armour pieces, as the Armour page writes them
--                       in a share link (p=…&o=…&r=…). An Apex Challenge run
--                       needs this or a shared build.
--   run_boards.locked : changed by an admin, so an import of game data leaves
--                       the board alone.
--   Admins can see upcoming and past boards, and add, change or delete them.
--   move_run_season_end() : moves the end of a season on every board that uses it.
--
-- Safe to run more than once.
-- ─────────────────────────────────────────────────────────────
BEGIN;

ALTER TABLE public.runs ADD COLUMN IF NOT EXISTS armour text;
ALTER TABLE public.runs DROP CONSTRAINT IF EXISTS runs_armour_check;
ALTER TABLE public.runs ADD CONSTRAINT runs_armour_check CHECK (
  armour ~ '^p=[A-Za-z0-9_-]{1,20}(\.[A-Za-z0-9_-]{1,20}){4}(&o=[0-9.]{4,14})?(&r=[0-9]{1,2})?$'
);

ALTER TABLE public.run_boards ADD COLUMN IF NOT EXISTS locked boolean NOT NULL DEFAULT false;
ALTER TABLE public.run_boards DROP CONSTRAINT IF EXISTS run_boards_dates_check;
ALTER TABLE public.run_boards ADD CONSTRAINT run_boards_dates_check
  CHECK (starts_at < ends_at AND ends_at <= visible_until);
ALTER TABLE public.run_boards DROP CONSTRAINT IF EXISTS run_boards_times_check;
ALTER TABLE public.run_boards ADD CONSTRAINT run_boards_times_check
  CHECK (0 < s_ms AND s_ms < a_ms AND a_ms < b_ms AND b_ms <= limit_ms);

-- ── What a run may contain ──
-- Same as before, plus the armour rule. The trigger still doesn't watch
-- build_id: when a shared build is deleted its runs stay, without the build.
CREATE OR REPLACE FUNCTION public.runs_check()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  b public.run_boards%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.run_boards WHERE id = NEW.board_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This board isn''t open.';
  END IF;
  IF NEW.time_ms < 20000 OR NEW.time_ms > b.limit_ms THEN
    RAISE EXCEPTION 'The time must be between 0:20 and the time limit.';
  END IF;
  IF b.mode = 'arena' THEN
    -- Arena gear is fixed by the game, so there is no build, squad or power to record
    IF b.variant = 'solo' AND NOT COALESCE(NEW.adventurer_id = ANY (b.adventurer_ids), false) THEN
      RAISE EXCEPTION 'Pick one of this week''s adventurers.';
    END IF;
    IF b.variant <> 'solo' THEN NEW.adventurer_id := NULL; END IF;
    NEW.co_op := false;
    NEW.build_id := NULL;
    NEW.armour := NULL;
    NEW.hunting_power := NULL;
  ELSIF NEW.adventurer_id IS NULL THEN
    RAISE EXCEPTION 'Pick the adventurer you played.';
  ELSIF NEW.build_id IS NULL AND NEW.armour IS NULL THEN
    -- A run whose shared build was deleted later can still change
    IF TG_OP = 'INSERT' OR OLD.build_id IS NOT NULL OR OLD.armour IS NOT NULL THEN
      RAISE EXCEPTION 'Link a shared build or your armour.';
    END IF;
  END IF;
  IF b.mode = 'arena' OR NEW.co_op THEN
    NEW.support_1_id := NULL; NEW.support_1_build_id := NULL;
    NEW.support_2_id := NULL; NEW.support_2_build_id := NULL;
    NEW.support_3_id := NULL; NEW.support_3_build_id := NULL;
  END IF;
  NEW.tips := NULLIF(btrim(NEW.tips), '');
  -- The date shown is when this time was added
  IF TG_OP = 'INSERT' OR NEW.time_ms <> OLD.time_ms THEN
    NEW.created_at := now();
  ELSE
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END $$;

-- ── Admins look after the boards ──
GRANT INSERT, UPDATE, DELETE ON public.run_boards TO authenticated;
DROP POLICY IF EXISTS run_boards_admin ON public.run_boards;
CREATE POLICY run_boards_admin ON public.run_boards FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'));

-- Moves the end of a season: its Apex Challenge boards, every board kept until
-- then, and the next season's start. Runs with the caller's own rights, so only
-- an admin changes anything. Returns how many boards changed.
CREATE OR REPLACE FUNCTION public.move_run_season_end(p_season integer, p_end timestamptz)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  old_end timestamptz;
  changed integer;
BEGIN
  SELECT max(ends_at) INTO old_end FROM public.run_boards WHERE mode = 'apex' AND season = p_season;
  IF old_end IS NULL THEN
    RAISE EXCEPTION 'Season % has no Apex Challenge boards.', p_season;
  END IF;
  UPDATE public.run_boards SET
    starts_at     = CASE WHEN mode = 'apex' AND starts_at = old_end THEN p_end ELSE starts_at END,
    ends_at       = CASE WHEN mode = 'apex' AND ends_at = old_end THEN p_end ELSE ends_at END,
    -- An Arena week that is still running stays until it finishes
    visible_until = CASE WHEN visible_until <> old_end THEN visible_until
                         WHEN mode = 'arena' THEN GREATEST(p_end, ends_at) ELSE p_end END,
    locked        = true
  WHERE visible_until = old_end OR (mode = 'apex' AND old_end IN (starts_at, ends_at));
  GET DIAGNOSTICS changed = ROW_COUNT;
  RETURN changed;
END $$;
REVOKE ALL ON FUNCTION public.move_run_season_end(integer, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.move_run_season_end(integer, timestamptz) TO authenticated;

COMMIT;
