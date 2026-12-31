-- ─────────────────────────────────────────────────────────────
-- Speed runs: limited-time events, such as When Lightning Trembles (Zinogre).
--   One board per event. They stay on the site for good, so past events can be seen.
--   run_boards.title     : the event's name.
--   run_boards.max_level : the hardest difficulty plus every Omen, from the game files.
--   runs.difficulty      : for events, the level (or points) the hunt was played at.
--       The game's own event leaderboard ranks by this first, then by time.
--   Variant 'solo' is for one hunter only, 'squad' for solo and co-op.
-- New events can be added at /admin/speed-runs, without a migration.
--
-- DEPLOY THE SITE FIRST. The admin panel of the older site can't show these boards.
-- The new site works without this: the section shows once there is an event.
-- Safe to run more than once. Existing runs and boards are kept.
-- ─────────────────────────────────────────────────────────────
BEGIN;

ALTER TABLE public.run_boards ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.run_boards ADD COLUMN IF NOT EXISTS max_level smallint;
ALTER TABLE public.run_boards DROP CONSTRAINT IF EXISTS run_boards_mode_check;
ALTER TABLE public.run_boards ADD CONSTRAINT run_boards_mode_check
  CHECK (mode IN ('arena', 'apex', 'monster', 'radiant', 'extreme', 'event'));
ALTER TABLE public.run_boards DROP CONSTRAINT IF EXISTS run_boards_event_check;
ALTER TABLE public.run_boards ADD CONSTRAINT run_boards_event_check CHECK (
  mode <> 'event' OR (btrim(title) <> '' AND title IS NOT NULL AND max_level IS NOT NULL AND max_level BETWEEN 1 AND 2000)
);

-- Radiant Hunt keeps its limit of 10 in runs_check()
ALTER TABLE public.runs DROP CONSTRAINT IF EXISTS runs_difficulty_check;
ALTER TABLE public.runs ADD CONSTRAINT runs_difficulty_check CHECK (
  difficulty BETWEEN 0 AND 2000 AND modifiers BETWEEN 0 AND 3 AND (modifiers = 0 OR difficulty = 10)
);

-- ── What a run may contain ── only the parts about events and the difficulty are new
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
  END IF;

  IF b.mode NOT IN ('apex', 'extreme') AND NOT (b.mode = 'event' AND b.variant = 'squad') THEN NEW.co_op := false; END IF;
  -- In squad events the game fills a solo hunter's squad, so there are no supports to record
  IF b.mode = 'arena' OR NEW.co_op OR (b.mode = 'event' AND b.variant = 'squad') THEN
    NEW.support_1_id := NULL; NEW.support_1_build_id := NULL;
    NEW.support_2_id := NULL; NEW.support_2_build_id := NULL;
    NEW.support_3_id := NULL; NEW.support_3_build_id := NULL;
  END IF;

  IF b.mode = 'radiant' THEN
    IF NEW.difficulty NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Pick the difficulty.'; END IF;
  ELSIF b.mode = 'event' THEN
    IF NEW.difficulty NOT BETWEEN 1 AND b.max_level THEN
      RAISE EXCEPTION 'The level must be between 1 and %.', b.max_level;
    END IF;
    NEW.modifiers := 0;
  ELSE
    NEW.difficulty := 0;
    NEW.modifiers := 0;
  END IF;

  IF b.mode = 'monster' THEN
    IF NEW.s2_adventurer_id IS NULL THEN
      RAISE EXCEPTION 'Pick the adventurer you played in the second fight.';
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

-- ── The events so far ── dates from the official announcements
-- Events have no S, A or B time; the columns need one, so they hold a share of the limit.
INSERT INTO public.run_boards (id, mode, season, week, variant, monster_id, title, max_level, starts_at, ends_at, visible_until, s_ms, a_ms, b_ms, limit_ms, note) VALUES
  ('event-when-steelwing-descends', 'event', 0, NULL, 'squad', '102401', 'When Steelwing Descends', 1000, '2026-11-13 03:00+00', '2026-11-26 14:59+00', '2099-12-31 00:00+00', 180000, 240000, 300000, 900000, 'Points are your difficulty and Omens together.'),
  ('event-nergigante-approaches', 'event', 0, NULL, 'squad', '110301', 'Nergigante Approaches', 1000, '2026-12-04 03:00+00', '2026-12-17 14:59+00', '2099-12-31 00:00+00', 180000, 240000, 300000, 900000, 'Points are your difficulty and Omens together.'),
  ('event-when-lightning-trembles', 'event', 1, NULL, 'solo', '105701', 'When Lightning Trembles', 60, '2026-12-25 03:00+00', '2027-01-07 14:59+00', '2099-12-31 00:00+00', 180000, 240000, 300000, 900000, 'Solo only. The level is your difficulty (5, 10, 20 or 30) and Omens together.')
ON CONFLICT (id) DO NOTHING;  -- running this again keeps changes made in the admin panel

COMMIT;
