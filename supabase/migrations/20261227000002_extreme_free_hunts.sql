-- ─────────────────────────────────────────────────────────────
-- Speed runs: Extreme Free Hunts, one board per monster, Solo and Co-op.
-- They never change, so these boards don't close.
--   Only monsters at level 15 and above: high-level gear ends the others in seconds.
--   A monster marked as a spoiler has a board here, but the site leaves it out until
--   the mark is removed.
--
-- DEPLOY THE SITE FIRST. Older site code can't show the new boards and would say that
-- no boards could be loaded.
-- Safe to run more than once. Made by tools/data/build_run_boards.py.
-- ─────────────────────────────────────────────────────────────
BEGIN;

ALTER TABLE public.run_boards DROP CONSTRAINT IF EXISTS run_boards_mode_check;
ALTER TABLE public.run_boards ADD CONSTRAINT run_boards_mode_check
  CHECK (mode IN ('arena', 'apex', 'monster', 'radiant', 'extreme'));

-- Only change: Extreme Free Hunts can be co-op, like Apex Challenge
CREATE OR REPLACE FUNCTION public.runs_check()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  b public.run_boards%ROWTYPE;
  squad_1 text[];
  squad_2 text[];
BEGIN
  SELECT * INTO b FROM public.run_boards WHERE id = NEW.board_id;
  IF NOT FOUND OR now() < b.starts_at THEN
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

  IF b.mode NOT IN ('apex', 'extreme') THEN NEW.co_op := false; END IF;
  IF b.mode = 'arena' OR NEW.co_op THEN
    NEW.support_1_id := NULL; NEW.support_1_build_id := NULL;
    NEW.support_2_id := NULL; NEW.support_2_build_id := NULL;
    NEW.support_3_id := NULL; NEW.support_3_build_id := NULL;
  END IF;

  IF b.mode = 'radiant' THEN
    IF NEW.difficulty < 1 THEN RAISE EXCEPTION 'Pick the difficulty.'; END IF;
  ELSE
    NEW.difficulty := 0;
    NEW.modifiers := 0;
  END IF;

  IF b.mode = 'monster' THEN
    IF NEW.s2_adventurer_id IS NULL THEN
      RAISE EXCEPTION 'Pick the adventurer you played in the second fight.';
    ELSIF NEW.s2_build_id IS NULL AND NEW.s2_armour IS NULL THEN
      IF TG_OP = 'INSERT' OR OLD.s2_build_id IS NOT NULL OR OLD.s2_armour IS NOT NULL THEN
        RAISE EXCEPTION 'Link a shared build or your armour for the second fight.';
      END IF;
    END IF;
    squad_1 := array_remove(ARRAY[NEW.adventurer_id, NEW.support_1_id, NEW.support_2_id, NEW.support_3_id], NULL);
    squad_2 := array_remove(ARRAY[NEW.s2_adventurer_id, NEW.s2_support_1_id, NEW.s2_support_2_id, NEW.s2_support_3_id], NULL);
    IF squad_1 && squad_2 THEN
      RAISE EXCEPTION 'The same adventurer can''t be in both squads.';
    END IF;
  ELSE
    NEW.s2_adventurer_id := NULL; NEW.s2_build_id := NULL; NEW.s2_armour := NULL;
    NEW.s2_support_1_id := NULL; NEW.s2_support_1_build_id := NULL;
    NEW.s2_support_2_id := NULL; NEW.s2_support_2_build_id := NULL;
    NEW.s2_support_3_id := NULL; NEW.s2_support_3_build_id := NULL;
  END IF;

  NEW.tips := NULLIF(btrim(NEW.tips), '');
  -- The date shown is when this result was added
  IF TG_OP = 'INSERT'
    OR (NEW.time_ms, NEW.difficulty, NEW.modifiers) IS DISTINCT FROM (OLD.time_ms, OLD.difficulty, OLD.modifiers) THEN
    NEW.created_at := now();
  ELSE
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END $$;

INSERT INTO public.run_boards (id, mode, season, week, variant, monster_id, monster_2_id, starts_at, ends_at, visible_until, s_ms, a_ms, b_ms, limit_ms, adventurer_ids, note) VALUES
  ('extreme-100201', 'extreme', 0, NULL, 'lv15', '100201', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 16,731.'),
  ('extreme-100701', 'extreme', 0, NULL, 'lv15', '100701', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 16,731.'),
  ('extreme-111210', 'extreme', 0, NULL, 'lv15', '111210', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 17,232.'),
  ('extreme-110910', 'extreme', 0, NULL, 'lv15', '110910', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 17,232.'),
  ('extreme-111401', 'extreme', 0, NULL, 'lv15', '111401', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 17,232.'),
  ('extreme-111301', 'extreme', 0, NULL, 'lv15', '111301', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 17,232.'),
  ('extreme-112001', 'extreme', 0, NULL, 'lv15', '112001', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 17,775.'),
  ('extreme-111001', 'extreme', 0, NULL, 'lv15', '111001', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 17,775.'),
  ('extreme-111101', 'extreme', 0, NULL, 'lv16', '111101', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 18,339.'),
  ('extreme-100102', 'extreme', 0, NULL, 'lv16', '100102', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 18,919.'),
  ('extreme-111010', 'extreme', 0, NULL, 'lv16', '111010', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 19,531.'),
  ('extreme-112010', 'extreme', 0, NULL, 'lv16', '112010', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 19,736.'),
  ('extreme-111310', 'extreme', 0, NULL, 'lv16', '111310', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 21,063.'),
  ('extreme-100710', 'extreme', 0, NULL, 'lv16', '100710', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 21,351.'),
  ('extreme-100210', 'extreme', 0, NULL, 'lv16', '100210', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 22,964.'),
  ('extreme-111110', 'extreme', 0, NULL, 'lv16', '111110', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 23,308.'),
  ('extreme-111410', 'extreme', 0, NULL, 'lv16', '111410', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 24,012.'),
  ('extreme-100111', 'extreme', 0, NULL, 'lv16', '100111', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 24,736.'),
  ('extreme-100702', 'extreme', 0, NULL, 'lv16', '100702', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 26,646.'),
  ('extreme-100711', 'extreme', 0, NULL, 'lv16', '100711', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 28,704.'),
  ('extreme-111601', 'extreme', 0, NULL, 'lv16', '111601', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 21,783.'),
  ('extreme-103601', 'extreme', 0, NULL, 'lv16', '103601', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 21,783.'),
  ('extreme-105701', 'extreme', 0, NULL, 'lv16', '105701', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 21,783.'),
  ('extreme-104501', 'extreme', 0, NULL, 'lv16', '104501', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 22,095.'),
  ('extreme-100202', 'extreme', 0, NULL, 'lv16', '100202', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 22,095.'),
  ('extreme-104301', 'extreme', 0, NULL, 'lv16', '104301', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 22,551.'),
  ('extreme-111610', 'extreme', 0, NULL, 'lv16', '111610', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 24,062.'),
  ('extreme-103610', 'extreme', 0, NULL, 'lv16', '103610', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 25,749.'),
  ('extreme-100211', 'extreme', 0, NULL, 'lv16', '100211', NULL, '2026-10-25 20:00+00', '2099-12-31 00:00+00', '2099-12-31 00:00+00', 90000, 180000, 240000, 480000, ARRAY[]::text[], 'Recommended Hunting Power 26,286.')
ON CONFLICT (id) DO UPDATE SET
  mode = EXCLUDED.mode,
  season = EXCLUDED.season,
  week = EXCLUDED.week,
  variant = EXCLUDED.variant,
  monster_id = EXCLUDED.monster_id,
  monster_2_id = EXCLUDED.monster_2_id,
  starts_at = EXCLUDED.starts_at,
  ends_at = EXCLUDED.ends_at,
  visible_until = EXCLUDED.visible_until,
  s_ms = EXCLUDED.s_ms,
  a_ms = EXCLUDED.a_ms,
  b_ms = EXCLUDED.b_ms,
  limit_ms = EXCLUDED.limit_ms,
  adventurer_ids = EXCLUDED.adventurer_ids,
  note = EXCLUDED.note
WHERE NOT run_boards.locked;  -- boards changed in the admin panel keep those changes

COMMIT;
