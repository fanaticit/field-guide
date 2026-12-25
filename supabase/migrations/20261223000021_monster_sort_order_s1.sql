-- Monster sort order for Season 1 (game 1.1.7.2)
-- Large monsters 40-50 follow the game's Season 1 monster table (Season/SeasonDragonConf order 201-211):
--   Dodogama, Lavasioth, Zinogre, Uragaan, Azure Rathalos, Deviljho, Umbral Ruger Aidal,
--   Radiant Dodogama (3 Jan), Radiant Lavasioth (10 Jan), Radiant Azure Rathalos (14 Jan), Teostra (21 Jan).
--   Investigation Journey 3 (Zinogre, Deviljho, Radiant Dodogama, Radiant Lavasioth, Radiant Azure Rathalos) keeps the same relative order.
-- The inactive placeholder row 100110 moves from 48 to 60 so it doesn't share a number.
-- Small monsters are renumbered from 149 so each new Radiant small monster sits right after its base monster.
-- Guarded: a row only changes if its sort_order is still the value read on 24 Dec 2026. Only sort_order changes.
BEGIN;
UPDATE public.monsters SET sort_order = 40, updated_at = now() WHERE id = '111601' AND sort_order = 46;  -- Dodogama
UPDATE public.monsters SET sort_order = 41, updated_at = now() WHERE id = '103601' AND sort_order = 42;  -- Lavasioth
UPDATE public.monsters SET sort_order = 42, updated_at = now() WHERE id = '105701' AND sort_order = 45;  -- Zinogre
UPDATE public.monsters SET sort_order = 43, updated_at = now() WHERE id = '104501' AND sort_order = 44;  -- Uragaan
UPDATE public.monsters SET sort_order = 44, updated_at = now() WHERE id = '100202' AND sort_order = 40;  -- Azure Rathalos
UPDATE public.monsters SET sort_order = 45, updated_at = now() WHERE id = '104301' AND sort_order = 43;  -- Deviljho
UPDATE public.monsters SET sort_order = 46, updated_at = now() WHERE id = '140005' AND sort_order = 47;  -- Umbral Ruger Aidal
UPDATE public.monsters SET sort_order = 47, updated_at = now() WHERE id = '111610' AND sort_order = 52;  -- Radiant Dodogama
UPDATE public.monsters SET sort_order = 48, updated_at = now() WHERE id = '103610' AND sort_order = 51;  -- Radiant Lavasioth
UPDATE public.monsters SET sort_order = 49, updated_at = now() WHERE id = '100211' AND sort_order = 50;  -- Radiant Azure Rathalos
UPDATE public.monsters SET sort_order = 50, updated_at = now() WHERE id = '102701' AND sort_order = 41;  -- Teostra
UPDATE public.monsters SET sort_order = 60, updated_at = now() WHERE id = '100110' AND sort_order = 48;  -- Rathian
UPDATE public.monsters SET sort_order = 156, updated_at = now() WHERE id = '200610' AND sort_order = 155;  -- Radiant Vespoid
UPDATE public.monsters SET sort_order = 157, updated_at = now() WHERE id = '202901' AND sort_order = 156;  -- Gajau
UPDATE public.monsters SET sort_order = 158, updated_at = now() WHERE id = '202910' AND sort_order = 100;  -- Radiant Gajau
UPDATE public.monsters SET sort_order = 159, updated_at = now() WHERE id = '204901' AND sort_order = 157;  -- Jagras
UPDATE public.monsters SET sort_order = 160, updated_at = now() WHERE id = '204910' AND sort_order = 158;  -- Radiant Jagras
UPDATE public.monsters SET sort_order = 161, updated_at = now() WHERE id = '205001' AND sort_order = 159;  -- Mernos
UPDATE public.monsters SET sort_order = 162, updated_at = now() WHERE id = '205010' AND sort_order = 160;  -- Radiant Mernos
UPDATE public.monsters SET sort_order = 163, updated_at = now() WHERE id = '205101' AND sort_order = 161;  -- Kestodon
UPDATE public.monsters SET sort_order = 164, updated_at = now() WHERE id = '205102' AND sort_order = 162;  -- Kestodon
UPDATE public.monsters SET sort_order = 165, updated_at = now() WHERE id = '205111' AND sort_order = 164;  -- Kestodon
UPDATE public.monsters SET sort_order = 166, updated_at = now() WHERE id = '205110' AND sort_order = 163;  -- Radiant Kestodon
UPDATE public.monsters SET sort_order = 167, updated_at = now() WHERE id = '205301' AND sort_order = 165;  -- Raphinos
UPDATE public.monsters SET sort_order = 168, updated_at = now() WHERE id = '205310' AND sort_order = 166;  -- Radiant Raphinos
UPDATE public.monsters SET sort_order = 169, updated_at = now() WHERE id = '205401' AND sort_order = 167;  -- Shamos
UPDATE public.monsters SET sort_order = 170, updated_at = now() WHERE id = '205410' AND sort_order = 168;  -- Radiant Shamos
UPDATE public.monsters SET sort_order = 171, updated_at = now() WHERE id = '205501' AND sort_order = 169;  -- Barnos
UPDATE public.monsters SET sort_order = 172, updated_at = now() WHERE id = '205510' AND sort_order = 188;  -- Radiant Barnos
UPDATE public.monsters SET sort_order = 173, updated_at = now() WHERE id = '205601' AND sort_order = 170;  -- Girros
UPDATE public.monsters SET sort_order = 174, updated_at = now() WHERE id = '205610' AND sort_order = 171;  -- Radiant Girros
UPDATE public.monsters SET sort_order = 175, updated_at = now() WHERE id = '205801' AND sort_order = 172;  -- Gastodon
UPDATE public.monsters SET sort_order = 176, updated_at = now() WHERE id = '205810' AND sort_order = 189;  -- Radiant Gastodon
UPDATE public.monsters SET sort_order = 177, updated_at = now() WHERE id = '205901' AND sort_order = 173;  -- Noios
UPDATE public.monsters SET sort_order = 178, updated_at = now() WHERE id = '206101' AND sort_order = 174;  -- Warrior Atecoli
UPDATE public.monsters SET sort_order = 179, updated_at = now() WHERE id = '206102' AND sort_order = 175;  -- Pitcher Atecoli
COMMIT;
