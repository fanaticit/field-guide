-- Update public.areas from import/MHO_areas.csv (game 1.1.7.2 / Season 1)
-- Region 5001 is now Magma Lake (it was an unnamed dev region): name, main region, its own tab banner,
-- its 3 sub-areas, shown (is_active), and placed after Grand Archipelago; Village / Gathering Hub move down one.
-- Guarded updates only: a value is changed only if the database still has the old value. Nothing is deleted.
BEGIN;
UPDATE public.areas SET name = 'Magma Lake', updated_at = now() WHERE id = '5001' AND name IS NOT DISTINCT FROM 'Volcano (unused dev region)';
UPDATE public.areas SET is_main = TRUE, updated_at = now() WHERE id = '5001' AND is_main IS NOT DISTINCT FROM FALSE;
UPDATE public.areas SET tab_background = '/images/areas/AreaExploration_TabBg_07.png', updated_at = now() WHERE id = '5001' AND tab_background IS NOT DISTINCT FROM '/images/areas/AreaExploration_TabBg_01.png';
UPDATE public.areas SET sub_areas = '["Steaming Hot Springs","Crystal Cave","Lava Canyon"]'::jsonb, updated_at = now() WHERE id = '5001' AND sub_areas IS NOT DISTINCT FROM '[]'::jsonb;
UPDATE public.areas SET is_active = TRUE, updated_at = now() WHERE id = '5001' AND is_active IS NOT DISTINCT FROM FALSE;
UPDATE public.areas SET sort_order = 5, updated_at = now() WHERE id = '5001' AND sort_order IS NOT DISTINCT FROM 7;
UPDATE public.areas SET sort_order = 6, updated_at = now() WHERE id = '6001' AND sort_order IS NOT DISTINCT FROM 5;
UPDATE public.areas SET sort_order = 7, updated_at = now() WHERE id = '7001' AND sort_order IS NOT DISTINCT FROM 6;
COMMIT;
