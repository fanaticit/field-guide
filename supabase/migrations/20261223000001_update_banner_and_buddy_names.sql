-- ============================================================
-- Migration: official names for the Season 1 banners and their buddies
-- Source: C:\Unpack\Data\MHO_banners.json and MHO_companions.csv (update 1.1.7.2, 23 Dec 2026)
--   * names only: the start and end times in the new data are the same as the
--     ones already in the table, so they are not touched
--   * image paths are kept, as the art in public/images/banners has not moved
--   * safe to re-run
-- ============================================================

BEGIN;

UPDATE public.banners SET name = 'Blight of Thorns',      updated_at = now() WHERE id = '3006';  -- Yumia
UPDATE public.banners SET name = 'Frostwind Oath',        updated_at = now() WHERE id = '3007';  -- Vitrana
UPDATE public.banners SET name = 'Pillar of the Desert',  updated_at = now() WHERE id = '5002';  -- Arkaya
UPDATE public.banners SET name = 'Targeted Recruitment',  updated_at = now() WHERE id = '7001';  -- not scheduled yet

-- Buddies linked from the Yumia and Vitrana banner cards (were "TBA")
UPDATE public.buddies SET name = 'Thornwind' WHERE id = '320045';  -- Yumia, signature (SSR)
UPDATE public.buddies SET name = 'Tuva'      WHERE id = '320118';  -- Yumia, default (R)
UPDATE public.buddies SET name = 'Aesko'     WHERE id = '320046';  -- Vitrana, signature (SSR)
UPDATE public.buddies SET name = 'Stina'     WHERE id = '320119';  -- Vitrana, default (R)

COMMIT;
