-- ============================================================
-- Migration: 20261217000007 — Monster spoiler status & 1.1.7.1 monsters
-- Source: import/MHO_monsters.json
--   * adds status, status_reason, is_spoiler to public.monsters
--   * upserts 13 new spoiler monsters (Season 1 / 1.1.7.1) with icons & sketches
--   * marks existing 66 monsters in_game and refreshes icons/sketches
--   * safe to re-run; preserves admin edits on existing monsters
-- ============================================================

BEGIN;

-- 1. Add status & spoiler columns to public.monsters
ALTER TABLE public.monsters
  ADD COLUMN IF NOT EXISTS status        TEXT    NOT NULL DEFAULT 'in_game',
  ADD COLUMN IF NOT EXISTS status_reason TEXT,
  ADD COLUMN IF NOT EXISTS is_spoiler    BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.monsters DROP CONSTRAINT IF EXISTS monsters_status_check;
ALTER TABLE public.monsters ADD CONSTRAINT monsters_status_check
  CHECK (status IN ('in_game', 'not_in_game'));

CREATE INDEX IF NOT EXISTS idx_monsters_visible ON public.monsters(is_active, is_spoiler);

-- 2. Upsert the 13 new spoiler monsters (parents before radiant variants)
INSERT INTO public.monsters (
  id, name, species, tier, elements, weaknesses,
  is_variant, parent_id, is_radiant, is_active, icon, sketch,
  sort_order, notes, status, status_reason, is_spoiler
) VALUES
  ('100202', 'Azure Rathalos', 'flying_wyvern', 'high', ARRAY['fire', 'poison']::text[], ARRAY['dragon']::text[], TRUE, '100201', FALSE, TRUE, '/images/monsters/MonsterIcon_AzureRathalos.png', '/images/sketch/BigMonster/AzureRathalos/Sketch_AzureRathalos_D1.png', 80, 'A subspecies of Rathalos with striking azure scales. Far more mobile than the common variety, they relentlessly strike from the air, leaving prey with no means of escape.
A subspecies of Rathalos with striking azure scales. Far more mobile than the common variety, they relentlessly strike from the air, leaving prey with no means of escape. Since they excel at stringing together attacks mid-air, carefully observing their movements to catch the moment they land is crucial. They won''t chain attacks while grounded, giving adventurers a clear advantage during that window.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('102701', 'Teostra', 'elder_dragon', 'elder', ARRAY['fire', 'blast']::text[], ARRAY['water', 'ice']::text[], FALSE, NULL, FALSE, TRUE, '/images/monsters/MonsterIcon_Teostra.png', '/images/sketch/BigMonster/Teostra/Sketch_Teostra_D1.png', 81, 'Male Elder Dragons whose bodies are wreathed in flames, breathing scorching hot breath. Their tempers are as fiery as their bodies, and anyone who confronts them will inevitably be burned.
They scatter scales into the surrounding area, and leaving them unchecked can trigger a massive dust explosion. Attacking aggressively can cause them to shrink significantly, stripping away the flames and dust clinging to their bodies.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('103601', 'Lavasioth', 'piscine_wyvern', 'high', ARRAY['fire']::text[], ARRAY['water', 'poison']::text[], FALSE, NULL, FALSE, TRUE, '/images/monsters/MonsterIcon_Lavasioth.png', '/images/sketch/BigMonster/Lavasioth/Sketch_Lavasioth_D1.png', 82, 'Leviathans capable of swimming through magma, clad in a suit of hardened magma armor. They become wary and take aggressive action to drive off any Uragaan nearby.
The magma flowing across their bodies hardens into tough armor once cooled, so it''s vital to attack while the scorching magma is softened, or to target and break the magma parts directly.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('104301', 'Deviljho', 'brute_wyvern', 'high', ARRAY['dragon']::text[], ARRAY['thunder', 'dragon']::text[], FALSE, NULL, FALSE, TRUE, '/images/monsters/MonsterIcon_Deviljho.png', '/images/sketch/BigMonster/Deviljho/Sketch_Deviljho_D1.png', 83, 'With an extremely fast metabolism, they must constantly hunt for prey, causing them to wander restlessly in search of food. Extremely ferocious, they will grab large monsters and thrash them around.
Once enraged, their muscles swell as they unleash ferocious attacks, such as dragon-element breath. They will counterattack even while staggered, but continuing to press the assault during this window can wear down their aggression.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('104501', 'Uragaan', 'brute_wyvern', 'high', ARRAY['fire', 'sleep']::text[], ARRAY['water', 'poison', 'stun']::text[], FALSE, NULL, FALSE, TRUE, '/images/monsters/MonsterIcon_Uragaan.png', '/images/sketch/BigMonster/Uragaan/Sketch_Uragaan_D1.png', 84, 'Able to crush rocks with their jaws, they feed on the ore within as their staple diet. They share a hostile relationship with Lavasioth. Their mere presence nearby is enough to put them on guard.
If explosive rocks are nearby, be wary that attacks from their massive jaws could set them off. Breaking their jaws will significantly soften their hide, making it a key objective during the hunt.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('105701', 'Zinogre', 'fanged_wyvern', 'high', ARRAY['thunder']::text[], ARRAY['ice']::text[], FALSE, NULL, FALSE, TRUE, '/images/monsters/MonsterIcon_Zinogre.png', '/images/sketch/BigMonster/Zinogre/Sketch_Zinogre_D1.png', 85, 'Fanged Wyverns wreathed in crackling electricity. Using their charge-storing shell and electric fur, they can build up power to the limit, entering a fearsome state known as "Electric Overcharge."
While in the "Electric Overcharge" state, some of their hide will soften, but Shock Traps will lose their effect. Continuously staggering them may break the "Electric Overcharge" state. When they topple over, materials can be gathered from their backs.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('111601', 'Dodogama', 'fanged_wyvern', 'high', ARRAY['blast']::text[], ARRAY['thunder', 'poison']::text[], FALSE, NULL, FALSE, TRUE, '/images/monsters/MonsterIcon_Dodogama.png', '/images/sketch/BigMonster/Dodogama/Sketch_Dodogama_C1.png', 86, 'Primarily feeds on rocks. Crushed minerals mix with their saliva, allowing explosive rocks to accumulate within their mouth, which they can spit out when threatened.
The more Bomb Rocks they store in their mouths, the more dangerous they become—but their swollen, rock-laden jaws soften as a result. Triggering an explosion with an outside impact creates a great opportunity to deal a burst of heavy damage.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('140005', 'Ruger Aidal, Mad King', 'elder_dragon', 'elder', ARRAY['none']::text[], ARRAY['ice', 'dragon']::text[], TRUE, '140001', FALSE, TRUE, '/images/monsters/MonsterIcon_PrismireMadking.png', '/images/sketch/BigMonster/PrismireMadking/Sketch_PrismireMadking_D1.png', 87, NULL, 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('205510', 'Radiant Barnos', 'wingdrake', 'small', ARRAY['none']::text[], ARRAY['dragon']::text[], TRUE, '205501', TRUE, TRUE, '/images/monsters/MonsterIcon_Barnos.png', '/images/sketch/SmallMonster/Barnos/Sketch_Barnos_Coloured.png', 88, NULL, 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('205810', 'Radiant Gastodon', 'herbivore', 'small', ARRAY['none']::text[], ARRAY['thunder']::text[], TRUE, '205801', TRUE, TRUE, '/images/monsters/MonsterIcon_Gastodon.png', '/images/sketch/SmallMonster/Gastodon/Sketch_Gastodon_Coloured.png', 89, NULL, 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('100211', 'Radiant Azure Rathalos', 'flying_wyvern', 'high', ARRAY['fire', 'poison']::text[], ARRAY['dragon']::text[], TRUE, '100202', TRUE, TRUE, '/images/monsters/MonsterIcon_AzureRathalos_LightingStone.png', '/images/sketch/BigMonster/RGZAzureRathalos/Sketch_RGZAzureRathalos_C1.png', 90, NULL, 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('103610', 'Radiant Lavasioth', 'piscine_wyvern', 'high', ARRAY['fire']::text[], ARRAY['ice', 'poison']::text[], TRUE, '103601', TRUE, TRUE, '/images/monsters/MonsterIcon_Lavasioth_LightingStone.png', '/images/sketch/BigMonster/RGZLavasioth/Sketch_RGZLavasioth_D1.png', 91, 'Radiantite-corrupted Piscine Wyverns unique to Aesoland. Their heads and tails, especially affected by the mutation, are coated in thick layers of magma that can even be flung off during attacks. Their sheer physical strength is immense enough to churn up magma pools with body movement alone.
When the magma on their bodies is softened, they deal extra fire damage; when hardened by cooling, their blows are more likely to cause a stun. Once enraged, they can create magma pools on the ground and use them to attack. Prioritizing the destruction of their magma parts will help keep them in check.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE),
  ('111610', 'Radiant Dodogama', 'fanged_wyvern', 'high', ARRAY['blast']::text[], ARRAY['dragon', 'poison']::text[], TRUE, '111601', TRUE, TRUE, '/images/monsters/MonsterIcon_Dodogama_LightingStone.png', '/images/sketch/BigMonster/RGZDodogama/Sketch_RGZDodogama_C1.png', 92, 'Radiantite-corrupted Fanged Wyverns unique to Aesoland. Their bodies can store more rocks, and the reaction between their saliva and the swallowed rocks is far more intense, making the bombs they spit out even more threatening.
They can spit out charged rocks that trigger an explosion, leaving behind residual magma and blast-triggerable rocks afterward. Attacking their heads while they''re charging rocks in their mouths creates a great opportunity to deal a burst of heavy damage.', 'not_in_game', 'Spoiler – new in 1.1.7.1', TRUE)
ON CONFLICT (id) DO UPDATE SET
  name          = EXCLUDED.name,
  species       = EXCLUDED.species,
  tier          = EXCLUDED.tier,
  elements      = EXCLUDED.elements,
  weaknesses    = EXCLUDED.weaknesses,
  is_variant    = EXCLUDED.is_variant,
  parent_id     = EXCLUDED.parent_id,
  is_radiant    = EXCLUDED.is_radiant,
  icon          = EXCLUDED.icon,
  sketch        = EXCLUDED.sketch,
  notes         = COALESCE(EXCLUDED.notes, public.monsters.notes),
  status        = EXCLUDED.status,
  status_reason = EXCLUDED.status_reason,
  is_spoiler    = EXCLUDED.is_spoiler,
  updated_at    = now();

-- 3. Update status & refreshed icons/sketches for existing in-game monsters
UPDATE public.monsters AS m
SET
  icon          = COALESCE(v.icon, m.icon),
  sketch        = COALESCE(v.sketch, m.sketch),
  status        = v.status,
  status_reason = v.status_reason,
  is_spoiler    = v.is_spoiler,
  updated_at    = now()
FROM (VALUES
  ('110101', '/images/monsters/MonsterIcon_GreatJagras.png', '/images/sketch/BigMonster/GreatJagras/Sketch_GreatJagras_C1.png', 'in_game', NULL, FALSE),
  ('110701', '/images/monsters/MonsterIcon_KuluYaKu.png', '/images/sketch/BigMonster/KuluYaKu/Sketch_KuluYaKu_D1.png', 'in_game', NULL, FALSE),
  ('110201', '/images/monsters/MonsterIcon_Pukei.png', '/images/sketch/BigMonster/PukeiPukei/Sketch_PukeiPukei_D1.png', 'in_game', NULL, FALSE),
  ('104401', '/images/monsters/MonsterIcon_Barroth.png', '/images/sketch/BigMonster/Barroth/Sketch_Barroth_D1.png', 'in_game', NULL, FALSE),
  ('110801', '/images/monsters/MonsterIcon_Jyuratodus.png', '/images/sketch/BigMonster/Jyuratodus/Sketch_Jyuratodus_D1.png', 'in_game', NULL, FALSE),
  ('110901', '/images/monsters/MonsterIcon_FlyingThunderDragon.png', '/images/sketch/BigMonster/TobiKadachi/Sketch_TobiKadachi_C1.png', 'in_game', NULL, FALSE),
  ('110001', '/images/monsters/MonsterIcon_Anjanath.png', '/images/sketch/BigMonster/Anjanath/Sketch_Anjanath_C1.png', 'in_game', NULL, FALSE),
  ('100101', '/images/monsters/MonsterIcon_Rathian.png', '/images/sketch/BigMonster/Rathian/Sketch_Rathian_D1.png', 'in_game', NULL, FALSE),
  ('112001', '/images/monsters/MonsterIcon_DizzyBird.png', '/images/sketch/BigMonster/TzitziYaKu/Sketch_TzitziYaKu_D1.png', 'in_game', NULL, FALSE),
  ('111001', '/images/monsters/MonsterIcon_Paolumu.png', '/images/sketch/BigMonster/Paolumu/Sketch_Paolumu_D1.png', 'in_game', NULL, FALSE),
  ('111101', '/images/monsters/MonsterIcon_Legiana.png', '/images/sketch/BigMonster/Legiana/Sketch_Legiana_D1.png', 'in_game', NULL, FALSE),
  ('100201', '/images/monsters/MonsterIcon_Rathalos.png', '/images/sketch/BigMonster/Rathalos/Sketch_Rathalos_D1.png', 'in_game', NULL, FALSE),
  ('100701', '/images/monsters/MonsterIcon_Diablos.png', '/images/sketch/BigMonster/Diablos/Sketch_Diablos_D1.png', 'in_game', NULL, FALSE),
  ('111201', '/images/monsters/MonsterIcon_DabiThiefDragon.png', '/images/sketch/BigMonster/GreatGirros/Sketch_GreatGirros_D1.png', 'in_game', NULL, FALSE),
  ('110301', '/images/monsters/MonsterIcon_Nergigante.png', '/images/sketch/BigMonster/Nergigante/Sketch_Nergigante_C1.png', 'in_game', NULL, FALSE),
  ('111401', '/images/monsters/MonsterIcon_Radobaan.png', '/images/sketch/BigMonster/Radobaan/Sketch_Radobaan_C1.png', 'in_game', NULL, FALSE),
  ('111301', '/images/monsters/MonsterIcon_Odogaron.png', '/images/sketch/BigMonster/Odogaron/Sketch_Odogaron_D1.png', 'in_game', NULL, FALSE),
  ('100702', '/images/monsters/MonsterIcon_BlackDiablos.png', '/images/sketch/BigMonster/BlackDiablos/Sketch_BlackDiablos_D1.png', 'in_game', NULL, FALSE),
  ('102401', '/images/monsters/MonsterIcon_KushalaDaora.png', '/images/sketch/BigMonster/KushalaDaora/Sketch_KushalaDaora_D1.png', 'in_game', NULL, FALSE),
  ('100102', '/images/monsters/MonsterIcon_PinkRathian.png', '/images/sketch/BigMonster/PinkRathian/Sketch_PinkRathian_C1.png', 'in_game', NULL, FALSE),
  ('110110', '/images/monsters/MonsterIcon_GreatJagras_LightingStone.png', '/images/sketch/BigMonster/RGZGreatJagras/Sketch_RGZGreatJagras_C1.png', 'in_game', NULL, FALSE),
  ('110210', '/images/monsters/MonsterIcon_PukeiPukei_LightingStone.png', '/images/sketch/BigMonster/RGZPukeiPukei/Sketch_RGZPukeiPukei_C1.png', 'in_game', NULL, FALSE),
  ('104410', '/images/monsters/MonsterIcon_Barroth_LightingStone.png', '/images/sketch/BigMonster/RGZBarroth/Sketch_RGZBarroth_C1.png', 'in_game', NULL, FALSE),
  ('110810', '/images/monsters/MonsterIcon_Jyuratodus_LightingStone.png', '/images/sketch/BigMonster/RGZJyuratodus/Sketch_RGZJyuratodus_D1.png', 'in_game', NULL, FALSE),
  ('110010', '/images/monsters/MonsterIcon_Anjanath_LightingStone.png', '/images/sketch/BigMonster/RGZAnjanath/Sketch_RGZAnjanath_D1.png', 'in_game', NULL, FALSE),
  ('199901', '/images/monsters/MonsterIcon_Rathian_LightingStone.png', '/images/sketch/BigMonster/RGZRathian/Sketch_RGZRathian_C1.png', 'in_game', NULL, FALSE),
  ('100210', '/images/monsters/MonsterIcon_Rathalos_LightingStone.png', '/images/sketch/BigMonster/RGZRathalos/Sketch_RGZRathalos_C1.png', 'in_game', NULL, FALSE),
  ('100710', '/images/monsters/MonsterIcon_Diablos_LightingStone.png', '/images/sketch/BigMonster/RGZDiablos/Sketch_RGZDiablos_D1.png', 'in_game', NULL, FALSE),
  ('110710', '/images/monsters/MonsterIcon_KuluYaKu_LightingStone.png', '/images/sketch/BigMonster/RGZKuluYaKu/Sketch_RGZKuluYaKu_D1.png', 'in_game', NULL, FALSE),
  ('111010', '/images/monsters/MonsterIcon_Paolumu_LightingStone.png', '/images/sketch/BigMonster/RGZPaolumu/Sketch_RGZPaolumu_C1.png', 'in_game', NULL, FALSE),
  ('111110', '/images/monsters/MonsterIcon_Legiana_LightingStone.png', '/images/sketch/BigMonster/RGZLegiana/Sketch_RGZLegiana_D1.png', 'in_game', NULL, FALSE),
  ('111210', '/images/monsters/MonsterIcon_GreatGirros_LightingStone.png', '/images/sketch/BigMonster/RGZGreatGirros/Sketch_RGZGreatGirros_D1.png', 'in_game', NULL, FALSE),
  ('110910', '/images/monsters/MonsterIcon_TobiKadachi_LightingStone.png', '/images/sketch/BigMonster/RGZTobiKadachi/Sketch_RGZTobiKadachi_C1.png', 'in_game', NULL, FALSE),
  ('111410', '/images/monsters/MonsterIcon_Radobaan_LightingStone.png', '/images/sketch/BigMonster/RGZRadobaan/Sketch_RGZRadobaan_D1.png', 'in_game', NULL, FALSE),
  ('100111', '/images/monsters/MonsterIcon_PinkRathian_LightingStone.png', '/images/sketch/BigMonster/RGZPinkRathian/Sketch_RGZPinkRathian_C1.png', 'in_game', NULL, FALSE),
  ('112010', '/images/monsters/MonsterIcon_TzitziYaKu_LightingStone.png', '/images/sketch/BigMonster/RGZTzitziYaKu/Sketch_RGZTzitziYaKu_C1.png', 'in_game', NULL, FALSE),
  ('100711', '/images/monsters/MonsterIcon_BlackDiablos_LightingStone.png', '/images/sketch/BigMonster/RGZBlackDiablos/Sketch_RGZBlackDiablos_D1.png', 'in_game', NULL, FALSE),
  ('111310', '/images/monsters/MonsterIcon_Odogaron_LightingStone.png', '/images/sketch/BigMonster/RGZOdogaron/Sketch_RGZOdogaron_D1.png', 'in_game', NULL, FALSE),
  ('140001', '/images/monsters/MonsterIcon_PrismireKnight.png', '/images/sketch/BigMonster/RugerAidal/Sketch_RugerAidal_D1.png', 'in_game', NULL, FALSE),
  ('200101', '/images/monsters/MonsterIcon_Aptonoth.png', '/images/sketch/SmallMonster/Aptonoth/Sketch_Aptonoth_Coloured.png', 'in_game', NULL, FALSE),
  ('200201', '/images/monsters/MonsterIcon_Apceros.png', '/images/sketch/SmallMonster/Apceros/Sketch_Apceros_Coloured.png', 'in_game', NULL, FALSE),
  ('200301', '/images/monsters/MonsterIcon_Kelbi.png', '/images/sketch/SmallMonster/FemaleKelbi/Sketch_FemaleKelbi_Coloured.png', 'in_game', NULL, FALSE),
  ('200302', '/images/monsters/MonsterIcon_Kelbi.png', '/images/sketch/SmallMonster/FemaleKelbi/Sketch_FemaleKelbi_Coloured.png', 'in_game', NULL, FALSE),
  ('200501', '/images/monsters/MonsterIcon_Hornetaur.png', '/images/sketch/SmallMonster/Hornetaur/Sketch_Hornetaur_Coloured.png', 'in_game', NULL, FALSE),
  ('200510', '/images/monsters/MonsterIcon_Hornetaur_LightingStone.png', '/images/sketch/SmallMonster/Hornetaur/Sketch_Hornetaur_Coloured.png', 'in_game', NULL, FALSE),
  ('200601', '/images/monsters/MonsterIcon_Vespoid.png', '/images/sketch/SmallMonster/Vespoid/Sketch_Vespoid_Coloured.png', 'in_game', NULL, FALSE),
  ('202901', '/images/monsters/MonsterIcon_Gajau.png', '/images/sketch/SmallMonster/Gajau/Sketch_Gajau_Coloured.png', 'in_game', NULL, FALSE),
  ('202910', '/images/monsters/MonsterIcon_Gajau_LightingStone.png', '/images/sketch/SmallMonster/Gajau/Sketch_Gajau_Coloured.png', 'in_game', NULL, FALSE),
  ('204901', '/images/monsters/MonsterIcon_Jagras.png', '/images/sketch/SmallMonster/Jagras/Sketch_Jagras_Coloured.png', 'in_game', NULL, FALSE),
  ('204910', '/images/monsters/MonsterIcon_Jagras_LightingStone.png', '/images/sketch/SmallMonster/Jagras/Sketch_Jagras_Coloured.png', 'in_game', NULL, FALSE),
  ('205001', '/images/monsters/MonsterIcon_Mernos.png', '/images/sketch/SmallMonster/Mernos/Sketch_Mernos_Coloured.png', 'in_game', NULL, FALSE),
  ('205010', '/images/monsters/MonsterIcon_Mernos_LightingStone.png', '/images/sketch/SmallMonster/Mernos/Sketch_Mernos_Coloured.png', 'in_game', NULL, FALSE),
  ('205101', '/images/monsters/MonsterIcon_Corontosaurus_01.png', '/images/sketch/SmallMonster/MaleKestodon/Sketch_MaleKestodon_Coloured.png', 'in_game', NULL, FALSE),
  ('205102', '/images/monsters/MonsterIcon_Corontosaurus_01.png', '/images/sketch/SmallMonster/MaleKestodon/Sketch_MaleKestodon_Coloured.png', 'in_game', NULL, FALSE),
  ('205110', '/images/monsters/MonsterIcon_Corontosaurus_01_LightingStone.png', '/images/sketch/SmallMonster/MaleKestodon/Sketch_MaleKestodon_Coloured.png', 'in_game', NULL, FALSE),
  ('205111', '/images/monsters/MonsterIcon_Corontosaurus_01_LightingStone.png', '/images/sketch/SmallMonster/MaleKestodon/Sketch_MaleKestodon_Coloured.png', 'in_game', NULL, FALSE),
  ('205301', '/images/monsters/MonsterIcon_Raphinos.png', '/images/sketch/SmallMonster/Raphinos/Sketch_Raphinos_Coloured.png', 'in_game', NULL, FALSE),
  ('205310', '/images/monsters/MonsterIcon_Raphinos_LightingStone.png', '/images/sketch/SmallMonster/Raphinos/Sketch_Raphinos_Coloured.png', 'in_game', NULL, FALSE),
  ('205401', '/images/monsters/MonsterIcon_Shamos.png', '/images/sketch/SmallMonster/Shamos/Sketch_Shamos_Coloured.png', 'in_game', NULL, FALSE),
  ('205410', '/images/monsters/MonsterIcon_Shamos_LightingStone.png', '/images/sketch/SmallMonster/Shamos/Sketch_Shamos_Coloured.png', 'in_game', NULL, FALSE),
  ('205501', '/images/monsters/MonsterIcon_Barnos.png', '/images/sketch/SmallMonster/Barnos/Sketch_Barnos_Coloured.png', 'in_game', NULL, FALSE),
  ('205601', '/images/monsters/MonsterIcon_Girros.png', '/images/sketch/SmallMonster/Girros/Sketch_Girros_Coloured.png', 'in_game', NULL, FALSE),
  ('205610', '/images/monsters/MonsterIcon_Girros_LightingStone.png', '/images/sketch/SmallMonster/Girros/Sketch_Girros_Coloured.png', 'in_game', NULL, FALSE),
  ('205801', '/images/monsters/MonsterIcon_Gastodon.png', '/images/sketch/SmallMonster/Gastodon/Sketch_Gastodon_Coloured.png', 'in_game', NULL, FALSE),
  ('205901', '/images/monsters/MonsterIcon_Noios.png', '/images/sketch/SmallMonster/Noios/Sketch_Noios_Coloured.png', 'in_game', NULL, FALSE),
  ('206101', '/images/monsters/MonsterIcon_Carapaceon.png', '/images/sketch/SmallMonster/Gajalaka/Sketch_Gajalaka_Coloured.png', 'in_game', NULL, FALSE)
) AS v(id, icon, sketch, status, status_reason, is_spoiler)
WHERE m.id = v.id;

COMMIT;
