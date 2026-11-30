-- ============================================================
-- Migration: 20261130000002 — Meal unlock tracking + meal challenges
-- Run after 20261130000001_import_mho_meals.sql (needs public.meals).
--   * user_meal_collection: the meals each hunter has unlocked
--     (meals known from the start are treated as unlocked by the app, no row needed)
--   * hunter_challenges: new 'meal' challenge type with a meal_id column
--   * safe to re-run
-- ============================================================

BEGIN;

-- ── Unlocked meals per hunter ───────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_meal_collection (
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id     TEXT        NOT NULL REFERENCES public.meals(id) ON DELETE CASCADE ON UPDATE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, meal_id)
);

CREATE INDEX IF NOT EXISTS idx_user_meal_collection_user ON public.user_meal_collection(user_id);

ALTER TABLE public.user_meal_collection ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can select own meal collection" ON public.user_meal_collection;
CREATE POLICY "Users can select own meal collection"
  ON public.user_meal_collection FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own meal collection" ON public.user_meal_collection;
CREATE POLICY "Users can insert own meal collection"
  ON public.user_meal_collection FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own meal collection" ON public.user_meal_collection;
CREATE POLICY "Users can update own meal collection"
  ON public.user_meal_collection FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own meal collection" ON public.user_meal_collection;
CREATE POLICY "Users can delete own meal collection"
  ON public.user_meal_collection FOR DELETE USING (auth.uid() = user_id);

-- ── Meal challenges ─────────────────────────────────────────
ALTER TABLE public.hunter_challenges
  ADD COLUMN IF NOT EXISTS meal_id TEXT REFERENCES public.meals(id) ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS idx_hunter_challenges_meal ON public.hunter_challenges(meal_id);

ALTER TABLE public.hunter_challenges DROP CONSTRAINT IF EXISTS hunter_challenges_challenge_type_check;
ALTER TABLE public.hunter_challenges ADD CONSTRAINT hunter_challenges_challenge_type_check
  CHECK (challenge_type IN ('armour_piece', 'weapon', 'visage_set', 'adventurer', 'buddy', 'full_build', 'monster', 'meal'));

COMMIT;
