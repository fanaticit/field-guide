-- ============================================================
-- Migration: 20261218000001 — Personal & Community Visage Sets
--
-- 1. Adds `source_build_id` so community copies shared from a
--    personal set (and personal sets copied from a community set)
--    keep optional lineage while remaining completely independent
--    rows. Deleting a personal set sets `source_build_id = NULL`
--    on any shared community copy without deleting it.
-- 2. Converts all existing Visage sets into each author's own
--    personal sets (`is_published = false`) so authors can choose
--    which ones to share to the community as separate copies.
-- ============================================================

ALTER TABLE public.mho_visage_builds
  ADD COLUMN IF NOT EXISTS source_build_id UUID REFERENCES public.mho_visage_builds(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_mho_visage_builds_source_build_id
  ON public.mho_visage_builds(source_build_id);

-- Convert all existing Visage sets to their author's personal sets (not community-shared)
UPDATE public.mho_visage_builds
SET is_published = false
WHERE is_published = true;
