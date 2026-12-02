-- ============================================================
-- Migration: 20261202000001 — "Hunt in field for the first time" study task
-- Investigation Journey monsters get an extra study task; it counts as an
-- Investigation Notes study towards unlocking the next monster.
-- ============================================================

ALTER TABLE public.user_monster_study
  ADD COLUMN IF NOT EXISTS first_field_hunt BOOLEAN NOT NULL DEFAULT FALSE;
