-- ─────────────────────────────────────────────────────────────
-- Migration: 20261208000001 — More than one copy of a weapon / armour piece
--
-- In the game you can craft the same weapon or armour piece more than once.
-- A hunter can now track a second (third …) copy, e.g. one per project, each
-- with its own progress. Existing challenges become copy 1, so nothing changes
-- for anyone with a single copy.
-- ─────────────────────────────────────────────────────────────
BEGIN;

ALTER TABLE public.hunter_challenges
  ADD COLUMN IF NOT EXISTS copy_number INTEGER NOT NULL DEFAULT 1 CHECK (copy_number >= 1);

-- One challenge per piece / weapon became one per piece / weapon *copy*
ALTER TABLE public.hunter_challenges DROP CONSTRAINT IF EXISTS uq_hunter_challenge_piece;
DROP INDEX IF EXISTS public.uq_hunter_challenge_user_weapon;

CREATE UNIQUE INDEX IF NOT EXISTS uq_hunter_challenge_piece_copy
  ON public.hunter_challenges(user_id, armour_piece_id, copy_number)
  WHERE armour_piece_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_hunter_challenge_weapon_copy
  ON public.hunter_challenges(user_id, weapon_id, copy_number)
  WHERE weapon_id IS NOT NULL;

COMMIT;
