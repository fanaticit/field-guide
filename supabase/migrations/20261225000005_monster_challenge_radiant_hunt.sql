-- ─────────────────────────────────────────────────────────────
-- Speed runs: Monster Challenge and Radiant Hunt, and boards shown a week early
--   run_boards.monster_2_id : the second fight of a Monster Challenge tier.
--   runs.difficulty, .modifiers : Radiant Hunt difficulty (1-10) and the number
--       of Advanced Challenges (0-3, only on 10). The game ranks by these first,
--       then by time.
--   runs.s2_* : the second squad, for Monster Challenge.
--   Boards can be read 7 days before they start, so hunters can prepare. Runs
--   are still refused until the board has started.
--
-- Safe to run more than once. Existing runs and boards are kept.
-- ─────────────────────────────────────────────────────────────
BEGIN;

ALTER TABLE public.run_boards DROP CONSTRAINT IF EXISTS run_boards_mode_check;
ALTER TABLE public.run_boards ADD CONSTRAINT run_boards_mode_check
  CHECK (mode IN ('arena', 'apex', 'monster', 'radiant'));
-- No foreign key: a second link to monsters would make the API refuse the site's
-- "monster:monsters(…)" lookups as ambiguous.
ALTER TABLE public.run_boards ADD COLUMN IF NOT EXISTS monster_2_id text;

ALTER TABLE public.runs
  ADD COLUMN IF NOT EXISTS difficulty            smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS modifiers             smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS s2_adventurer_id      text REFERENCES public.adventurers(id) ON UPDATE CASCADE,
  ADD COLUMN IF NOT EXISTS s2_build_id           uuid REFERENCES public.mho_builds(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS s2_armour             text,
  ADD COLUMN IF NOT EXISTS s2_support_1_id       text REFERENCES public.adventurers(id) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS s2_support_1_build_id uuid REFERENCES public.mho_builds(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS s2_support_2_id       text REFERENCES public.adventurers(id) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS s2_support_2_build_id uuid REFERENCES public.mho_builds(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS s2_support_3_id       text REFERENCES public.adventurers(id) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS s2_support_3_build_id uuid REFERENCES public.mho_builds(id) ON DELETE SET NULL;
ALTER TABLE public.runs DROP CONSTRAINT IF EXISTS runs_s2_armour_check;
ALTER TABLE public.runs ADD CONSTRAINT runs_s2_armour_check CHECK (
  s2_armour ~ '^p=[A-Za-z0-9_-]{1,20}(\.[A-Za-z0-9_-]{1,20}){4}(&o=[0-9.]{4,14})?(&r=[0-9]{1,2})?$'
);
ALTER TABLE public.runs DROP CONSTRAINT IF EXISTS runs_difficulty_check;
ALTER TABLE public.runs ADD CONSTRAINT runs_difficulty_check CHECK (
  difficulty BETWEEN 0 AND 10 AND modifiers BETWEEN 0 AND 3 AND (modifiers = 0 OR difficulty = 10)
);

-- ── What a run may contain ──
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

  IF b.mode <> 'apex' THEN NEW.co_op := false; END IF;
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

DROP TRIGGER IF EXISTS runs_check ON public.runs;
-- Not on the build columns: when a shared build is deleted its runs stay, without the build
CREATE TRIGGER runs_check
  BEFORE INSERT OR UPDATE OF board_id, time_ms, adventurer_id, s2_adventurer_id, co_op, difficulty, modifiers, tips ON public.runs
  FOR EACH ROW EXECUTE FUNCTION public.runs_check();

-- ── Places ── (difficulty and modifiers are 0 except in Radiant Hunt)
CREATE OR REPLACE VIEW public.run_ranks WITH (security_invoker = true) AS
WITH best AS (
  SELECT DISTINCT ON (board_id, co_op, author_id)
    id AS run_id, board_id, co_op, author_id, time_ms, difficulty, modifiers
  FROM public.runs
  WHERE NOT hidden
  ORDER BY board_id, co_op, author_id, difficulty DESC, modifiers DESC, time_ms, created_at
)
SELECT run_id, board_id, co_op, author_id, time_ms,
  rank() OVER (PARTITION BY board_id, co_op ORDER BY difficulty DESC, modifiers DESC, time_ms)::int AS place,
  count(*) OVER (PARTITION BY board_id, co_op)::int AS hunters
FROM best;

-- ── Next week's boards can be seen, not posted to ──
DROP POLICY IF EXISTS run_boards_select ON public.run_boards;
CREATE POLICY run_boards_select ON public.run_boards FOR SELECT
  USING (now() >= starts_at - interval '7 days' AND now() < visible_until);

-- ── Moving a season's end ── now also for Monster Challenge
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
  IF EXISTS (SELECT 1 FROM public.run_boards
             WHERE mode IN ('apex', 'monster') AND ends_at = old_end AND starts_at >= p_end) THEN
    RAISE EXCEPTION 'A Monster Challenge cycle starts after that date. Move or delete it first.';
  END IF;
  UPDATE public.run_boards SET
    starts_at     = CASE WHEN mode IN ('apex', 'monster') AND starts_at = old_end THEN p_end ELSE starts_at END,
    ends_at       = CASE WHEN mode IN ('apex', 'monster') AND ends_at = old_end THEN p_end ELSE ends_at END,
    -- A week that is still running stays until it finishes
    visible_until = CASE WHEN visible_until <> old_end THEN visible_until
                         WHEN mode IN ('arena', 'radiant') THEN GREATEST(p_end, ends_at) ELSE p_end END,
    locked        = true
  WHERE visible_until = old_end OR (mode IN ('apex', 'monster') AND old_end IN (starts_at, ends_at));
  GET DIAGNOSTICS changed = ROW_COUNT;
  RETURN changed;
END $$;

-- ── Boards ──
INSERT INTO public.run_boards (id, mode, season, week, variant, monster_id, monster_2_id, starts_at, ends_at, visible_until, s_ms, a_ms, b_ms, limit_ms, adventurer_ids, note) VALUES
  ('apex-s0-apex', 'apex', 0, NULL, 'apex', '140001', NULL, '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocked by owning any Rarity 13 Ruger Aidal Apex Weapon'),
  ('apex-s0-normal', 'apex', 0, NULL, 'normal', '140001', NULL, '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], NULL),
  ('apex-s0-veteran', 'apex', 0, NULL, 'veteran', '140001', NULL, '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocked by owning any Rarity 9 Ruger Aidal Apex Weapon'),
  ('apex-s1-apex', 'apex', 1, NULL, 'apex', '140005', NULL, '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocked by owning any Rarity 16 Umbral Ruger Aidal Apex Weapon'),
  ('apex-s1-normal', 'apex', 1, NULL, 'normal', '140005', NULL, '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocks after completing the quest: Forged of Light.'),
  ('apex-s1-veteran', 'apex', 1, NULL, 'veteran', '140005', NULL, '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocked by owning any Rarity 15 Umbral Ruger Aidal Apex Weapon'),
  ('arena-w9-solo', 'arena', 1, 9, 'solo', '100101', NULL, '2026-12-20 20:00+00', '2026-12-27 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['114004', '102002', 'default_adventurer']::text[], NULL),
  ('arena-w9-squad', 'arena', 1, 9, 'squad', '100201', NULL, '2026-12-20 20:00+00', '2026-12-27 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w10-solo', 'arena', 1, 10, 'solo', '111401', NULL, '2026-12-27 20:00+00', '2027-01-03 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['110001', 'default_adventurer', '113001']::text[], NULL),
  ('arena-w10-squad', 'arena', 1, 10, 'squad', '105701', NULL, '2026-12-27 20:00+00', '2027-01-03 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w11-solo', 'arena', 1, 11, 'solo', '111601', NULL, '2027-01-03 20:00+00', '2027-01-10 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['114003', 'default_adventurer', '104001']::text[], NULL),
  ('arena-w11-squad', 'arena', 1, 11, 'squad', '100102', NULL, '2027-01-03 20:00+00', '2027-01-10 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w12-solo', 'arena', 1, 12, 'solo', '104501', NULL, '2027-01-10 20:00+00', '2027-01-17 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['110001', 'default_adventurer', '114002']::text[], NULL),
  ('arena-w12-squad', 'arena', 1, 12, 'squad', '110001', NULL, '2027-01-10 20:00+00', '2027-01-17 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w13-solo', 'arena', 1, 13, 'solo', '104301', NULL, '2027-01-17 20:00+00', '2027-01-24 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['101003', 'default_adventurer', '107002']::text[], NULL),
  ('arena-w13-squad', 'arena', 1, 13, 'squad', '111001', NULL, '2027-01-17 20:00+00', '2027-01-24 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w14-solo', 'arena', 1, 14, 'solo', '110001', NULL, '2027-01-24 20:00+00', '2027-01-31 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['107004', 'default_adventurer', '114004']::text[], NULL),
  ('arena-w14-squad', 'arena', 1, 14, 'squad', '100202', NULL, '2027-01-24 20:00+00', '2027-01-31 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w15-solo', 'arena', 1, 15, 'solo', '105701', NULL, '2027-01-31 20:00+00', '2027-02-07 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['105001', 'default_adventurer', '104002']::text[], NULL),
  ('arena-w15-squad', 'arena', 1, 15, 'squad', '100201', NULL, '2027-01-31 20:00+00', '2027-02-07 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w16-solo', 'arena', 1, 16, 'solo', '100701', NULL, '2027-02-07 20:00+00', '2027-02-14 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['107004', 'default_adventurer', '113001']::text[], NULL),
  ('arena-w16-squad', 'arena', 1, 16, 'squad', '104301', NULL, '2027-02-07 20:00+00', '2027-02-14 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w17-solo', 'arena', 2, 17, 'solo', '100202', NULL, '2027-02-14 20:00+00', '2027-02-21 20:00+00', '2027-04-15 20:00+00', 210000, 240000, 300000, 480000, ARRAY['102002', 'default_adventurer', '101002']::text[], NULL),
  ('arena-w17-squad', 'arena', 2, 17, 'squad', '100702', NULL, '2027-02-14 20:00+00', '2027-02-21 20:00+00', '2027-04-15 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('monster-c1-t1', 'monster', 0, 1, 'master-1', '110110', '110101', '2026-10-25 20:00+00', '2026-11-08 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 8,909, then 7,885.'),
  ('monster-c1-t2', 'monster', 0, 1, 'master-2', '111210', '111201', '2026-10-25 20:00+00', '2026-11-08 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 9,891, then 8,346.'),
  ('monster-c1-t3', 'monster', 0, 1, 'master-3', '112010', '112001', '2026-10-25 20:00+00', '2026-11-08 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 11,163, then 9,588.'),
  ('monster-c1-t4', 'monster', 0, 1, 'master-4', '104410', '104401', '2026-10-25 20:00+00', '2026-11-08 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 11,247, then 10,307.'),
  ('monster-s0-t7', 'monster', 0, NULL, 'normal-7', '110110', '110101', '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Recommended Hunting Power 7,885, then 6,681.'),
  ('monster-s0-t8', 'monster', 0, NULL, 'normal-8', '111210', '111201', '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Recommended Hunting Power 8,810, then 7,616.'),
  ('monster-s0-t9', 'monster', 0, NULL, 'normal-9', '104410', '104401', '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Recommended Hunting Power 8,909, then 7,885.'),
  ('monster-c2-t1', 'monster', 0, 2, 'master-1', '104410', '104401', '2026-11-08 20:00+00', '2026-11-22 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Water damage +20%. Recommended Hunting Power 11,163, then 10,100.'),
  ('monster-c2-t2', 'monster', 0, 2, 'master-2', '110910', '110901', '2026-11-08 20:00+00', '2026-11-22 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Water damage +20%. Recommended Hunting Power 11,457, then 11,247.'),
  ('monster-c2-t3', 'monster', 0, 2, 'master-3', '110010', '110001', '2026-11-08 20:00+00', '2026-11-22 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Water damage +20%. Recommended Hunting Power 14,360, then 13,943.'),
  ('monster-c2-t4', 'monster', 0, 2, 'master-4', '111010', '111001', '2026-11-08 20:00+00', '2026-11-22 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Water damage +20%. Recommended Hunting Power 15,283 for both fights.'),
  ('monster-c3-t1', 'monster', 0, 3, 'master-1', '110810', '110801', '2026-11-22 20:00+00', '2026-12-06 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 13,943 for both fights.'),
  ('monster-c3-t2', 'monster', 0, 3, 'master-2', '104410', '110110', '2026-11-22 20:00+00', '2026-12-06 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 14,360 for both fights.'),
  ('monster-c3-t3', 'monster', 0, 3, 'master-3', '100710', '100701', '2026-11-22 20:00+00', '2026-12-06 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 16,447 for both fights.'),
  ('monster-c3-t4', 'monster', 0, 3, 'master-4', '111110', '111010', '2026-11-22 20:00+00', '2026-12-06 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 18,033 for both fights.'),
  ('monster-c4-t1', 'monster', 0, 4, 'master-1', '104410', '110110', '2026-12-06 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 16,276 for both fights.'),
  ('monster-c4-t2', 'monster', 0, 4, 'master-2', '111010', '110810', '2026-12-06 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 17,553 for both fights.'),
  ('monster-c4-t3', 'monster', 0, 4, 'master-3', '111110', '111010', '2026-12-06 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 18,303 for both fights.'),
  ('monster-c4-t4', 'monster', 0, 4, 'master-4', '111110', '100710', '2026-12-06 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 19,137 for both fights.'),
  ('monster-c5-t1', 'monster', 1, 5, 'master-1', '110110', '111210', '2026-12-24 20:00+00', '2027-01-03 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 8,909 for both fights.'),
  ('monster-c5-t2', 'monster', 1, 5, 'master-2', '104410', '112010', '2026-12-24 20:00+00', '2027-01-03 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 18,508 for both fights.'),
  ('monster-c5-t3', 'monster', 1, 5, 'master-3', '111010', '111410', '2026-12-24 20:00+00', '2027-01-03 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 19,159 for both fights.'),
  ('monster-c5-t4', 'monster', 1, 5, 'master-4', '111110', '100111', '2026-12-24 20:00+00', '2027-01-03 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 19,649 for both fights.'),
  ('monster-s1-t7', 'monster', 1, NULL, 'normal-7', '110110', '110101', '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Recommended Hunting Power 7,885, then 6,681.'),
  ('monster-s1-t8', 'monster', 1, NULL, 'normal-8', '111210', '111201', '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Recommended Hunting Power 8,810, then 7,616.'),
  ('monster-s1-t9', 'monster', 1, NULL, 'normal-9', '104410', '104401', '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Recommended Hunting Power 8,909, then 7,885.'),
  ('monster-c6-t1', 'monster', 1, 6, 'master-1', '110110', '112010', '2027-01-03 20:00+00', '2027-01-17 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 13,363 for both fights.'),
  ('monster-c6-t2', 'monster', 1, 6, 'master-2', '104410', '111210', '2027-01-03 20:00+00', '2027-01-17 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 19,159 for both fights.'),
  ('monster-c6-t3', 'monster', 1, 6, 'master-3', '111110', '111410', '2027-01-03 20:00+00', '2027-01-17 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 20,533 for both fights.'),
  ('monster-c6-t4', 'monster', 1, 6, 'master-4', '111010', '100111', '2027-01-03 20:00+00', '2027-01-17 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Dragon damage +20%. Recommended Hunting Power 21,682 for both fights.'),
  ('monster-c7-t1', 'monster', 1, 7, 'master-1', '112010', '110810', '2027-01-17 20:00+00', '2027-01-31 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Dragon damage +20%, Ice damage +20%. Recommended Hunting Power 18,508 for both fights.'),
  ('monster-c7-t2', 'monster', 1, 7, 'master-2', '111210', '103610', '2027-01-17 20:00+00', '2027-01-31 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Dragon damage +20%, Ice damage +20%. Recommended Hunting Power 20,114 for both fights.'),
  ('monster-c7-t3', 'monster', 1, 7, 'master-3', '111410', '111310', '2027-01-17 20:00+00', '2027-01-31 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Dragon damage +20%, Ice damage +20%. Recommended Hunting Power 22,800 for both fights.'),
  ('monster-c7-t4', 'monster', 1, 7, 'master-4', '111610', '100711', '2027-01-17 20:00+00', '2027-01-31 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Dragon damage +20%, Ice damage +20%. Recommended Hunting Power 23,247 for both fights.'),
  ('monster-c8-t1', 'monster', 1, 8, 'master-1', '111610', '111310', '2027-01-31 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Dragon damage +20%, Ice damage +20%. Recommended Hunting Power 18,793 for both fights.'),
  ('monster-c8-t2', 'monster', 1, 8, 'master-2', '100111', '103610', '2027-01-31 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Dragon damage +20%, Ice damage +20%. Recommended Hunting Power 22,353 for both fights.'),
  ('monster-c8-t3', 'monster', 1, 8, 'master-3', '100211', '100711', '2027-01-31 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Dragon damage +20%, Ice damage +20%. Recommended Hunting Power 24,364 for both fights.'),
  ('monster-c8-t4', 'monster', 1, 8, 'master-4', '140001', '140005', '2027-01-31 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Dragon damage +20%, Ice damage +20%. Recommended Hunting Power 24,923 for both fights.'),
  ('monster-c9-t1', 'monster', 2, 9, 'master-1', '111010', '110110', '2027-02-18 20:00+00', '2027-02-28 20:00+00', '2027-06-03 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 19,159 for both fights.'),
  ('monster-c9-t2', 'monster', 2, 9, 'master-2', '111310', '110810', '2027-02-18 20:00+00', '2027-02-28 20:00+00', '2027-06-03 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 22,353 for both fights.'),
  ('monster-c9-t3', 'monster', 2, 9, 'master-3', '111110', '104410', '2027-02-18 20:00+00', '2027-02-28 20:00+00', '2027-06-03 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 24,364 for both fights.'),
  ('monster-c9-t4', 'monster', 2, 9, 'master-4', '100711', '100710', '2027-02-18 20:00+00', '2027-02-28 20:00+00', '2027-06-03 20:00+00', 420000, 480000, 600000, 720000, ARRAY[]::text[], 'Fire damage +20%, Ice damage +20%. Recommended Hunting Power 24,923 for both fights.'),
  ('radiant-w8', 'radiant', 1, 8, 'solo', '110110', NULL, '2026-12-20 20:00+00', '2026-12-27 20:00+00', '2027-02-18 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '101003', '102002']::text[], 'The Fated Adventurer only earns bonus coins with the Dual Blades.'),
  ('radiant-w9', 'radiant', 1, 9, 'solo', '112010', NULL, '2026-12-27 20:00+00', '2027-01-03 20:00+00', '2027-02-18 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '110001', '107002']::text[], 'The Fated Adventurer only earns bonus coins with the Hammer.'),
  ('radiant-w10', 'radiant', 1, 10, 'solo', '104410', NULL, '2027-01-03 20:00+00', '2027-01-10 20:00+00', '2027-02-18 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '101003', '102002']::text[], 'The Fated Adventurer only earns bonus coins with the Charge Blade.'),
  ('radiant-w11', 'radiant', 1, 11, 'solo', '111210', NULL, '2027-01-10 20:00+00', '2027-01-17 20:00+00', '2027-02-18 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '110001', '104001']::text[], 'The Fated Adventurer only earns bonus coins with the Long Sword.'),
  ('radiant-w12', 'radiant', 1, 12, 'solo', '199901', NULL, '2027-01-17 20:00+00', '2027-01-24 20:00+00', '2027-02-18 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '114003', '104004']::text[], 'The Fated Adventurer only earns bonus coins with the Lance.'),
  ('radiant-w13', 'radiant', 1, 13, 'solo', '111310', NULL, '2027-01-24 20:00+00', '2027-01-31 20:00+00', '2027-02-18 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '107004', '105001']::text[], 'The Fated Adventurer only earns bonus coins with the Bow.'),
  ('radiant-w14', 'radiant', 1, 14, 'solo', '111410', NULL, '2027-01-31 20:00+00', '2027-02-07 20:00+00', '2027-02-18 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '110001', '101001']::text[], 'The Fated Adventurer only earns bonus coins with the Great Sword.'),
  ('radiant-w15', 'radiant', 1, 15, 'solo', '111110', NULL, '2027-02-07 20:00+00', '2027-02-14 20:00+00', '2027-02-18 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '102002', '101003']::text[], 'The Fated Adventurer only earns bonus coins with the Heavy Bowgun.'),
  ('radiant-w16', 'radiant', 2, 16, 'solo', '100711', NULL, '2027-02-14 20:00+00', '2027-02-21 20:00+00', '2027-04-15 20:00+00', 150000, 240000, 300000, 360000, ARRAY['default_adventurer', '107004', '114004']::text[], 'The Fated Adventurer only earns bonus coins with the Dual Blades.')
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
