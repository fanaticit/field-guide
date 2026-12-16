-- ============================================================
-- Migration: 20261216000001 — Lightweight weapon_max_stats view
--   * Exposes each weapon's highest-rarity upgrade row (1 row per
--     weapon) so /challenges/weapons/ can load max-grade stats in
--     a single lightweight query without scanning materials/JSONB.
--   * Stays automatically in sync with public.weapon_upgrades.
-- ============================================================

BEGIN;

CREATE OR REPLACE VIEW public.weapon_max_stats
WITH (security_invoker = true)
AS
SELECT DISTINCT ON (weapon_id)
  weapon_id,
  rarity,
  name,
  attack,
  affinity,
  element_type,
  element_damage,
  sharpness
FROM public.weapon_upgrades
ORDER BY weapon_id, rarity DESC;

GRANT SELECT ON public.weapon_max_stats TO anon, authenticated;

COMMIT;
