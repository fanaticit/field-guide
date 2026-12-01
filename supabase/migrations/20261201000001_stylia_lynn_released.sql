-- ─────────────────────────────────────────────────────────────
-- Migration: 20261201000001 — Stylia & Lynn released (banner started 2026-11-27)
--
-- The live database already had Stylia (114004) and Lynn (320128) set to in_game.
-- Only Stylia's Insight set still said "Upcoming", which hides her from the
-- Insight Planner's list. The adventurer / buddy updates are repeated here so a
-- fresh database built from these migrations ends up the same. Safe to re-run.
-- ─────────────────────────────────────────────────────────────
BEGIN;

-- Stylia's Insight cards: shown in the Insight Planner again
UPDATE public.adventurer_insight_sets
SET game_status = 'In game'
WHERE adventurer_id = '114004' AND weapon_type = 0;

-- Stylia
UPDATE public.adventurers
SET status = 'in_game', status_reason = NULL, is_spoiler = FALSE
WHERE id = '114004';

-- Lynn (Stylia's buddy)
UPDATE public.buddies
SET status = 'in_game', status_reason = NULL, is_spoiler = FALSE
WHERE id = '320128';

COMMIT;
