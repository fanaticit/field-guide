-- ─────────────────────────────────────────────────────────────
-- Speed runs: linking a build or armour is optional. The site asks for it instead.
-- Apply before or right after deploying: until then a run without gear is refused.
-- The site that is live now keeps working with this.
--
-- Only change to runs_check(): the two checks for missing gear are gone.
-- Safe to run more than once.
-- ─────────────────────────────────────────────────────────────
BEGIN;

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

COMMIT;
