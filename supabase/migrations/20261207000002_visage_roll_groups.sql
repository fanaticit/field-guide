-- ============================================================
-- Migration: 20261207000002 — Visage roll groups
--
-- A roll challenge made for a whole ink set (or its 4 / 3 / 2 / 1 point cards) is one
-- row per card, tied together by roll_group_id. The Challenges page shows the group as
-- a single item, and finding the roll on any one card completes the whole group.
--   roll_group_id    : shared by every card of the group
--   roll_group_label : what the group covers, e.g. "Ink of Water · 4-point cards"
-- ============================================================

ALTER TABLE public.hunter_challenges
  ADD COLUMN IF NOT EXISTS roll_group_id    UUID,
  ADD COLUMN IF NOT EXISTS roll_group_label TEXT;

CREATE INDEX IF NOT EXISTS idx_hunter_challenges_roll_group
  ON public.hunter_challenges(roll_group_id)
  WHERE roll_group_id IS NOT NULL;
