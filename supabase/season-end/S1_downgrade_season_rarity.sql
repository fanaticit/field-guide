-- ============================================================
-- END OF SEASON 1: downgrade season rarity (Rarity 15-17) back to Rarity 14
--
-- DO NOT RUN before Season 1 ends: 18 Feb 2027 19:59 UTC.
-- In game, all equipment above Rarity 14 reverts to Rarity 14 when the season ends and the
-- season-only armour skills (Rarity 15-17) expire.
--
-- Run it once in the Supabase SQL editor. UPDATEs only, nothing is deleted; safe to re-run.
-- Needs migration 20261227000001_season_end_runs.sql (it records the run there, which
-- tests/10-season-end.spec.ts checks).
-- ============================================================
BEGIN;

-- ── Part A: users' armour ───────────────────────────────────

-- Armour challenges (Hunter Challenges): cap the crafted / current / target rarity at 14.
-- A challenge that was still being upgraded towards 15-17 and has already reached 14 is now
-- complete (completed = current rarity has reached the target, as everywhere else in the app).
UPDATE public.hunter_challenges
   SET status       = CASE WHEN status = 'upgrading' AND LEAST(current_rarity, 14) >= LEAST(max_rarity, 14)
                           THEN 'completed' ELSE status END,
       completed_at = CASE WHEN status = 'upgrading' AND LEAST(current_rarity, 14) >= LEAST(max_rarity, 14)
                           THEN COALESCE(completed_at, now()) ELSE completed_at END,
       craft_rarity   = LEAST(craft_rarity, 14),
       current_rarity = LEAST(current_rarity, 14),
       max_rarity     = LEAST(max_rarity, 14),
       updated_at     = now()
 WHERE challenge_type = 'armour_piece'
   AND (craft_rarity > 14 OR current_rarity > 14 OR max_rarity > 14);

-- Challenge projects: armour target rarity, and the target of each armour slot in a project
UPDATE public.challenge_projects
   SET armour_target_rarity = 14, updated_at = now()
 WHERE armour_target_rarity > 14;

UPDATE public.challenge_project_items
   SET target_level = 14
 WHERE slot IN ('helm', 'chest', 'gloves', 'waist', 'greaves')
   AND target_level > 14;

-- ── Part B: armour reference data ───────────────────────────
-- Pieces go back to Rarity 14 as their highest rarity, with their Rarity 14 skills.
-- The Rarity 15-17 upgrade rows are kept (the next season's update replaces them).
UPDATE public.armour_pieces p
   SET skills = u.skills, max_rarity = 14, updated_at = now()
  FROM public.armour_piece_upgrades u
 WHERE u.armour_piece_id = p.id AND u.rarity = 14 AND p.max_rarity > 14;

-- ── Part C (optional): weapons ──────────────────────────────
-- The game reverts weapons to Rarity 14 too. Remove the /* */ to include them.
/*
UPDATE public.hunter_challenges
   SET status       = CASE WHEN status = 'upgrading' AND LEAST(current_rarity, 14) >= LEAST(max_rarity, 14)
                           THEN 'completed' ELSE status END,
       completed_at = CASE WHEN status = 'upgrading' AND LEAST(current_rarity, 14) >= LEAST(max_rarity, 14)
                           THEN COALESCE(completed_at, now()) ELSE completed_at END,
       craft_rarity   = LEAST(craft_rarity, 14),
       current_rarity = LEAST(current_rarity, 14),
       max_rarity     = LEAST(max_rarity, 14),
       updated_at     = now()
 WHERE challenge_type = 'weapon'
   AND (craft_rarity > 14 OR current_rarity > 14 OR max_rarity > 14);

UPDATE public.challenge_projects SET weapon_target_rarity = 14, updated_at = now() WHERE weapon_target_rarity > 14;
UPDATE public.challenge_project_items SET target_level = 14 WHERE slot = 'weapon' AND target_level > 14;
UPDATE public.user_weapon_collection SET rarity = 14, updated_at = now() WHERE rarity > 14;
*/

-- ── Done: record the run (tests/10-season-end.spec.ts checks this) ──
INSERT INTO public.season_end_runs (season, script)
VALUES ('S1', 'supabase/season-end/S1_downgrade_season_rarity.sql')
ON CONFLICT (season) DO NOTHING;

COMMIT;
