-- ============================================================
-- Migration: 20261219000001 — Target Attributes & Assigned My Cards on Visage Sets
-- 1. target_weights: "What stats are you aiming for?" preset/custom weights
--    saved with personal sets and shared with Community copies so other
--    hunters can auto-match for the author's intended attributes.
-- 2. matched_card_ids: per-slot mapping of user_visage_cards IDs assigned
--    from My Cards on personal sets (null on Community sets).
-- ============================================================

ALTER TABLE public.mho_visage_builds
  ADD COLUMN IF NOT EXISTS target_weights JSONB,
  ADD COLUMN IF NOT EXISTS matched_card_ids JSONB;
