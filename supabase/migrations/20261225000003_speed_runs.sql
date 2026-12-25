-- ─────────────────────────────────────────────────────────────
-- Speed runs (/speed-runs)
--   run_boards : one leaderboard each: an Arena week, or an Apex Challenge
--                difficulty for a season. Built from the game data by
--                tools/data/build_run_boards.py.
--   runs       : one row per hunter, board and adventurer (a new time replaces
--                the old one).
--   run_ranks  : each hunter's place on each board.
--
-- How long a board stays: run_boards.visible_until. Arena weeks go when their
-- season ends; Apex Challenge stays for one more season. After that nobody can
-- see the board or its runs. To delete those runs for good:
--   DELETE FROM public.run_boards WHERE visible_until < now();
--
-- Safe to run more than once.
-- ─────────────────────────────────────────────────────────────
BEGIN;

CREATE TABLE IF NOT EXISTS public.run_boards (
  id             text PRIMARY KEY,
  mode           text NOT NULL CHECK (mode IN ('arena', 'apex')),
  season         smallint NOT NULL,
  week           smallint,
  variant        text NOT NULL,
  monster_id     text REFERENCES public.monsters(id) ON UPDATE CASCADE ON DELETE SET NULL,
  starts_at      timestamptz NOT NULL,
  ends_at        timestamptz NOT NULL,
  visible_until  timestamptz NOT NULL,
  s_ms           integer NOT NULL,
  a_ms           integer NOT NULL,
  b_ms           integer NOT NULL,
  limit_ms       integer NOT NULL,
  -- Arena: the adventurers the game offers that week
  adventurer_ids text[] NOT NULL DEFAULT '{}',
  note           text
);

CREATE TABLE IF NOT EXISTS public.runs (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id               text NOT NULL REFERENCES public.run_boards(id) ON UPDATE CASCADE ON DELETE CASCADE,
  author_id              uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  time_ms                integer NOT NULL,
  video_url              text NOT NULL,
  adventurer_id          text REFERENCES public.adventurers(id) ON UPDATE CASCADE,
  build_id               uuid REFERENCES public.mho_builds(id) ON DELETE SET NULL,
  support_1_id           text REFERENCES public.adventurers(id) ON UPDATE CASCADE ON DELETE SET NULL,
  support_1_build_id     uuid REFERENCES public.mho_builds(id) ON DELETE SET NULL,
  support_2_id           text REFERENCES public.adventurers(id) ON UPDATE CASCADE ON DELETE SET NULL,
  support_2_build_id     uuid REFERENCES public.mho_builds(id) ON DELETE SET NULL,
  support_3_id           text REFERENCES public.adventurers(id) ON UPDATE CASCADE ON DELETE SET NULL,
  support_3_build_id     uuid REFERENCES public.mho_builds(id) ON DELETE SET NULL,
  co_op                  boolean NOT NULL DEFAULT false,
  controls               text CHECK (controls IN ('touch', 'controller', 'keyboard')),
  hunting_power          integer CHECK (hunting_power BETWEEN 1 AND 999999),
  tips                   text CHECK (char_length(tips) <= 600),
  -- Set by an admin to take a run off the site
  hidden                 boolean NOT NULL DEFAULT false,
  created_at             timestamptz NOT NULL DEFAULT now(),
  -- Only sites where people post videos. Keep in step with src/lib/video.ts
  CONSTRAINT runs_video_url_check CHECK (
    char_length(video_url) <= 300 AND
    video_url ~* '^https://([a-z0-9-]+\.)*(youtube\.com|youtu\.be|tiktok\.com|twitch\.tv|bilibili\.com|b23\.tv|instagram\.com|facebook\.com|fb\.watch|x\.com|twitter\.com|vimeo\.com|streamable\.com|medal\.tv)/'
  ),
  CONSTRAINT runs_one_per_hunter UNIQUE NULLS NOT DISTINCT (author_id, board_id, co_op, adventurer_id)
);
CREATE INDEX IF NOT EXISTS runs_board_time_idx ON public.runs (board_id, time_ms);

-- ── What a run may contain ──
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
    NEW.hunting_power := NULL;
  ELSIF NEW.adventurer_id IS NULL THEN
    RAISE EXCEPTION 'Pick the adventurer you played.';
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

DROP TRIGGER IF EXISTS runs_check ON public.runs;
-- Not on columns that only change when something a run points at is deleted, or when an admin hides it
CREATE TRIGGER runs_check BEFORE INSERT OR UPDATE OF board_id, time_ms, adventurer_id, co_op, tips ON public.runs
  FOR EACH ROW EXECUTE FUNCTION public.runs_check();

-- ── Places ──
CREATE OR REPLACE VIEW public.run_ranks WITH (security_invoker = true) AS
WITH best AS (
  SELECT DISTINCT ON (board_id, co_op, author_id) id AS run_id, board_id, co_op, author_id, time_ms
  FROM public.runs
  WHERE NOT hidden
  ORDER BY board_id, co_op, author_id, time_ms, created_at
)
SELECT *,
  rank() OVER (PARTITION BY board_id, co_op ORDER BY time_ms)::int AS place,
  count(*) OVER (PARTITION BY board_id, co_op)::int AS hunters
FROM best;

-- ── Who can do what ──
ALTER TABLE public.run_boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.runs ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.run_boards, public.runs, public.run_ranks TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.runs TO authenticated;

-- A board opens when its week or season starts, so upcoming weeks aren't given away
DROP POLICY IF EXISTS run_boards_select ON public.run_boards;
CREATE POLICY run_boards_select ON public.run_boards FOR SELECT
  USING (now() >= starts_at AND now() < visible_until);

-- The board lookups below go through the rule above, so runs leave with their board
DROP POLICY IF EXISTS runs_select ON public.runs;
CREATE POLICY runs_select ON public.runs FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.run_boards b WHERE b.id = board_id)
  AND (
    NOT hidden
    OR author_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin', 'moderator'))
  )
);

DROP POLICY IF EXISTS runs_insert_own ON public.runs;
CREATE POLICY runs_insert_own ON public.runs FOR INSERT TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid()) AND NOT hidden);

-- A hidden run can't be changed or removed by its hunter, so it can't be put back by posting it again
DROP POLICY IF EXISTS runs_update_own ON public.runs;
CREATE POLICY runs_update_own ON public.runs FOR UPDATE TO authenticated
  USING (author_id = (SELECT auth.uid()) AND NOT hidden)
  WITH CHECK (author_id = (SELECT auth.uid()) AND NOT hidden);

DROP POLICY IF EXISTS runs_delete_own ON public.runs;
CREATE POLICY runs_delete_own ON public.runs FOR DELETE TO authenticated
  USING (author_id = (SELECT auth.uid()) AND NOT hidden);

DROP POLICY IF EXISTS runs_update_admin ON public.runs;
CREATE POLICY runs_update_admin ON public.runs FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin', 'moderator')));

DROP POLICY IF EXISTS runs_delete_admin ON public.runs;
CREATE POLICY runs_delete_admin ON public.runs FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin', 'moderator')));

-- ── Boards ──
INSERT INTO public.run_boards (id, mode, season, week, variant, monster_id, starts_at, ends_at, visible_until, s_ms, a_ms, b_ms, limit_ms, adventurer_ids, note) VALUES
  ('apex-s0-apex', 'apex', 0, NULL, 'apex', '140001', '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocked by owning any Rarity 13 Ruger Aidal Apex Weapon'),
  ('apex-s0-normal', 'apex', 0, NULL, 'normal', '140001', '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], NULL),
  ('apex-s0-veteran', 'apex', 0, NULL, 'veteran', '140001', '2026-10-28 20:00+00', '2026-12-24 20:00+00', '2027-02-18 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocked by owning any Rarity 9 Ruger Aidal Apex Weapon'),
  ('apex-s1-apex', 'apex', 1, NULL, 'apex', '140005', '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocked by owning any Rarity 16 Umbral Ruger Aidal Apex Weapon'),
  ('apex-s1-normal', 'apex', 1, NULL, 'normal', '140005', '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocks after completing the quest: Forged of Light.'),
  ('apex-s1-veteran', 'apex', 1, NULL, 'veteran', '140005', '2026-12-24 20:00+00', '2027-02-18 20:00+00', '2027-04-15 20:00+00', 420000, 450000, 540000, 720000, ARRAY[]::text[], 'Unlocked by owning any Rarity 15 Umbral Ruger Aidal Apex Weapon'),
  ('arena-w9-solo', 'arena', 1, 9, 'solo', '100101', '2026-12-20 20:00+00', '2026-12-27 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['114004', '102002', 'default_adventurer']::text[], NULL),
  ('arena-w9-squad', 'arena', 1, 9, 'squad', '100201', '2026-12-20 20:00+00', '2026-12-27 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w10-solo', 'arena', 1, 10, 'solo', '111401', '2026-12-27 20:00+00', '2027-01-03 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['110001', 'default_adventurer', '113001']::text[], NULL),
  ('arena-w10-squad', 'arena', 1, 10, 'squad', '105701', '2026-12-27 20:00+00', '2027-01-03 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w11-solo', 'arena', 1, 11, 'solo', '111601', '2027-01-03 20:00+00', '2027-01-10 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['114003', 'default_adventurer', '104001']::text[], NULL),
  ('arena-w11-squad', 'arena', 1, 11, 'squad', '100102', '2027-01-03 20:00+00', '2027-01-10 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w12-solo', 'arena', 1, 12, 'solo', '104501', '2027-01-10 20:00+00', '2027-01-17 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['110001', 'default_adventurer', '114002']::text[], NULL),
  ('arena-w12-squad', 'arena', 1, 12, 'squad', '110001', '2027-01-10 20:00+00', '2027-01-17 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w13-solo', 'arena', 1, 13, 'solo', '104301', '2027-01-17 20:00+00', '2027-01-24 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['101003', 'default_adventurer', '107002']::text[], NULL),
  ('arena-w13-squad', 'arena', 1, 13, 'squad', '111001', '2027-01-17 20:00+00', '2027-01-24 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w14-solo', 'arena', 1, 14, 'solo', '110001', '2027-01-24 20:00+00', '2027-01-31 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['107004', 'default_adventurer', '114004']::text[], NULL),
  ('arena-w14-squad', 'arena', 1, 14, 'squad', '100202', '2027-01-24 20:00+00', '2027-01-31 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w15-solo', 'arena', 1, 15, 'solo', '105701', '2027-01-31 20:00+00', '2027-02-07 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['105001', 'default_adventurer', '104002']::text[], NULL),
  ('arena-w15-squad', 'arena', 1, 15, 'squad', '100201', '2027-01-31 20:00+00', '2027-02-07 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w16-solo', 'arena', 1, 16, 'solo', '100701', '2027-02-07 20:00+00', '2027-02-14 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY['107004', 'default_adventurer', '113001']::text[], NULL),
  ('arena-w16-squad', 'arena', 1, 16, 'squad', '104301', '2027-02-07 20:00+00', '2027-02-14 20:00+00', '2027-02-18 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL),
  ('arena-w17-solo', 'arena', 2, 17, 'solo', '100202', '2027-02-14 20:00+00', '2027-02-21 20:00+00', '2027-04-15 20:00+00', 210000, 240000, 300000, 480000, ARRAY['102002', 'default_adventurer', '101002']::text[], NULL),
  ('arena-w17-squad', 'arena', 2, 17, 'squad', '100702', '2027-02-14 20:00+00', '2027-02-21 20:00+00', '2027-04-15 20:00+00', 210000, 240000, 300000, 480000, ARRAY[]::text[], NULL)
ON CONFLICT (id) DO UPDATE SET
  mode = EXCLUDED.mode,
  season = EXCLUDED.season,
  week = EXCLUDED.week,
  variant = EXCLUDED.variant,
  monster_id = EXCLUDED.monster_id,
  starts_at = EXCLUDED.starts_at,
  ends_at = EXCLUDED.ends_at,
  visible_until = EXCLUDED.visible_until,
  s_ms = EXCLUDED.s_ms,
  a_ms = EXCLUDED.a_ms,
  b_ms = EXCLUDED.b_ms,
  limit_ms = EXCLUDED.limit_ms,
  adventurer_ids = EXCLUDED.adventurer_ids,
  note = EXCLUDED.note;

COMMIT;
