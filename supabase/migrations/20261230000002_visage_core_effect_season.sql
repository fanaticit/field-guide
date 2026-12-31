-- Season-limited Visage core effects.
--
-- The game marks some core effects as working in one season only (CharmEntryCfg field 18) and shows
-- "Season 0 only" under them on the card. When that season ends the effect stops working, even though
-- the card still shows it. Source: MHO_visages.json -> core_effect_season_limit (build_visage.py, 1.1.7.1).
--
--   core_effect_season           the season the core effect works in (0 = Season 0), NULL = always works
--   core_effect_season_starts_at start of that season
--   core_effect_season_ends_at   end of that season; after this the site shows the effect as no longer active
--
-- Season 0: Nergigante, Kushala Daora, Ruger Aidal (ended 2026-12-24 19:59 UTC)
-- Season 1: Teostra, Umbral Ruger Aidal α, Umbral Ruger Aidal β (ends 2027-02-18 19:59 UTC)

ALTER TABLE public.visages
  ADD COLUMN IF NOT EXISTS core_effect_season smallint,
  ADD COLUMN IF NOT EXISTS core_effect_season_starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS core_effect_season_ends_at timestamptz;

COMMENT ON COLUMN public.visages.core_effect_season IS
  'Season the core effect works in (0 = Season 0). NULL = works in every season.';
COMMENT ON COLUMN public.visages.core_effect_season_ends_at IS
  'End of core_effect_season. After this the core effect no longer works in game.';

UPDATE public.visages
SET core_effect_season = 0,
    core_effect_season_starts_at = '2026-10-28 20:00:00+00',
    core_effect_season_ends_at = '2026-12-24 19:59:59+00'
WHERE id IN ('10126200', '10127200', '10128200');   -- Nergigante, Kushala Daora, Ruger Aidal

UPDATE public.visages
SET core_effect_season = 1,
    core_effect_season_starts_at = '2026-12-24 20:00:00+00',
    core_effect_season_ends_at = '2027-02-18 19:59:59+00'
WHERE id IN ('10138200', '10140200', '10141200');   -- Teostra, Umbral Ruger Aidal β, Umbral Ruger Aidal α
