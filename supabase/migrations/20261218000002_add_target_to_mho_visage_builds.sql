-- ============================================================
-- Migration: 20261218000002 — Target Adventurer & Element on Visage Sets
-- Allows hunters to tag a Visage Set with an optional target
-- adventurer and/or target element.
-- ============================================================

ALTER TABLE public.mho_visage_builds
  ADD COLUMN IF NOT EXISTS target_adventurer_id TEXT REFERENCES public.adventurers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS target_element       TEXT;

CREATE INDEX IF NOT EXISTS idx_mho_visage_builds_target_adventurer
  ON public.mho_visage_builds(target_adventurer_id);

CREATE INDEX IF NOT EXISTS idx_mho_visage_builds_target_element
  ON public.mho_visage_builds(target_element);
