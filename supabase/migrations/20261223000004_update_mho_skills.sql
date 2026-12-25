-- ============================================================
-- Migration: 20261223000004 — Update MHO skills (incremental)
-- Source: import/MHO_skills.csv + import/MHO_skill_types.csv (+ armour / weapon exports for is_active),
--   compared with public.skills on 2026-12-23 22:39 UTC
--   * new skill levels: 257 (80 skills);  changed skill levels: 134
--   * changed columns: name 11, description 106, skill_description 43, active 1, trigger 9, trigger_note 1, duration_s 6
--   * never deletes (skill_effects / weapon_focus_skills are safe); set bonus rows are not touched
--   * each changed column only updates if it is unchanged since this was generated
-- ============================================================
--
-- New skills: Aerial Attack, Aerial Concerto, Alertness, Attack, Blazing Resolve, Boulder, Bow Mastery, Burst Echo, Chain Burst, Charge Blade Mastery, Charged Heavy Attack, Concentration: Reload, Confidence, Crimson Flurry, Critical Assault, Critical Edge, Crystalshatter Pursuit, Defense Up, Disruptor Strike, Dual Blades Mastery, Elegant, Endless Feast, Extinction Surge, Extreme Shooting Technique, Fervor, Final Bloom, Flame Surge, Flow: Piercing Strike, Focus: Concentration, Focus: Hearty Meal, Frost Surge, Golem, Great Sword Mastery, Hammer Mastery, Heavensplitter, Heavy Bowgun Mastery, High Heat Resistance, Incitement, Lance Mastery, Long Sword Mastery, Maniac Moment, Mighty Strike, Overloaded Parry, Perfect, Piercing Will, Power Charge, Pummel, Radiant Particle Resistance, Relentless Pursuit, Reload Boost, Resonant Scythe, Respite, Skyglow Suppression, Spirit Ascension, Stamina Overload, Storm Rising, Surging Hunting Spirit, Synergic Charge, Synergic Clash, Synergic Counter, Synergic Guard, Synergic Protection, Synergic Shot, Synergy, Synergy Boost, Thunder Surge, Tidal Surge, To the Fullest, Turn the Tables, Ultimate Echo, Undaunted, United Resolve, Victorious Follow-up, Victorious Range, Vigilance: Charged Tenderizer, Vigilance: Draw and Sever, Vigilance: Vigor, Vital Surge, Weak Point Pursuit, Wyvern Severance
--
-- Filled-in trigger data kept (the new export has it empty):
--   10081 Attack Lv1: kept active='Always', trigger_note=None
--   10082 Attack Lv2: kept active='Always', trigger_note=None
--   10083 Attack Lv3: kept active='Always', trigger_note=None
--   10084 Attack Lv4: kept active='Always', trigger_note=None
--   10085 Attack Lv5: kept active='Always', trigger_note=None
--   10086 Attack Lv6: kept active='Always', trigger_note=None
--   10087 Attack Lv7: kept active='Always', trigger_note=None
--   10091 Defense Up Lv1: kept active='Always', trigger_note=None
--   10092 Defense Up Lv2: kept active='Always', trigger_note=None
--   10093 Defense Up Lv3: kept active='Always', trigger_note=None
--   10094 Defense Up Lv4: kept active='Always', trigger_note=None
--   10095 Defense Up Lv5: kept active='Always', trigger_note=None
--   10096 Defense Up Lv6: kept active='Always', trigger_note=None
--   10097 Defense Up Lv7: kept active='Always', trigger_note=None
--   21021 Sliding Blitz Lv1: kept duration_s='60'
--
-- In the database but not in the export (6, left as they are):
--   90012 Guild Might - Weapon Lv12
--   90112 Guild Might - Helm Lv12
--   90212 Guild Might - Mail Lv12
--   90312 Guild Might - Gauntlets Lv12
--   90412 Guild Might - Coil Lv12
--   90512 Guild Might - Greaves Lv12

BEGIN;

INSERT INTO public.skills
  (id, name, category, level, max_levels, is_active, icon, description, skill_type_id, game_status, is_debug, skill_description, active, trigger, trigger_note, conditions, duration_s)
VALUES
  ('21201', 'Synergic Charge', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'After the wearer''s stamina remains full for 10s, consumes 1 Synergy stacks to increase damage by 6% for 50s. This effect cannot be triggered again while active.', 168, 'Debug – not used by any item', TRUE, 'After stamina is kept full for a period of time, consumes Synergy to increase damage.', 'Conditional', 'PostBuffApplied', NULL, 'stamina condition', 50),
  ('21202', 'Synergic Charge', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Upon activation, increases damage by 12% for 50s.', 168, 'Debug – not used by any item', TRUE, 'After stamina is kept full for a period of time, consumes Synergy to increase damage.', 'Conditional', 'PostBuffApplied', NULL, 'stamina condition', 50),
  ('21203', 'Synergic Charge', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Upon activation, increases damage by 19% for 50s.', 168, 'Debug – not used by any item', TRUE, 'After stamina is kept full for a period of time, consumes Synergy to increase damage.', 'Conditional', 'PostBuffApplied', NULL, 'stamina condition', 50),
  ('21204', 'Synergic Charge', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Upon activation, increases damage by 27% for 50s.', 168, 'Debug – not used by any item', TRUE, 'After stamina is kept full for a period of time, consumes Synergy to increase damage.', 'Conditional', 'PostBuffApplied', NULL, 'stamina condition', 50),
  ('21205', 'Synergic Charge', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Upon activation, increases damage by 35% for 50s.', 168, 'Debug – not used by any item', TRUE, 'After stamina is kept full for a period of time, consumes Synergy to increase damage.', 'Conditional', 'PostBuffApplied', NULL, 'stamina condition', 50),
  ('21206', 'Synergic Charge', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Upon activation, increases damage by 45% for 50s.', 168, 'Debug – not used by any item', TRUE, 'After stamina is kept full for a period of time, consumes Synergy to increase damage.', 'Conditional', 'PostBuffApplied', NULL, 'stamina condition', 50),
  ('21211', 'Aerial Attack', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Increases the wearer''s damage dealt by 6% and ice attack by 5 when hitting a weak point or Crystallized part while airborne.', 169, 'Debug – not used by any item', TRUE, 'Airborne skills deal increased damage to weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21212', 'Aerial Attack', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases the damage dealt to weak points or Crystallized parts by 12% and ice attack by 10.', 169, 'Debug – not used by any item', TRUE, 'Airborne skills deal increased damage to weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21213', 'Aerial Attack', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases the damage dealt to weak points or Crystallized parts by 19% and ice attack by 15.', 169, 'Debug – not used by any item', TRUE, 'Airborne skills deal increased damage to weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21214', 'Aerial Attack', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases the damage dealt to weak points or Crystallized parts by 27% and ice attack by 20.', 169, 'Debug – not used by any item', TRUE, 'Airborne skills deal increased damage to weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21215', 'Aerial Attack', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases the damage dealt to weak points or Crystallized parts by 35% and ice attack by 25.', 169, 'Debug – not used by any item', TRUE, 'Airborne skills deal increased damage to weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21216', 'Aerial Attack', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases the damage dealt to weak points or Crystallized parts by 48% and ice attack by 30.', 169, 'Debug – not used by any item', TRUE, 'Airborne skills deal increased damage to weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21221', 'Focus: Concentration', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Every 3 consecutive attacks the wearer lands on a broken part apply 1 stacks of a buff for 60s. Each stack increases damage dealt to that part by 2%, stacking up to 4 times. The buff can only apply to 1 parts at a time.', 170, 'Debug – not used by any item', TRUE, 'Increases damage dealt by consecutive attacks against broken parts.', 'Conditional', 'S_AttackHitBrokenPartCountBuff', NULL, NULL, NULL),
  ('21222', 'Focus: Concentration', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt to that part by 3% for 60s.', 170, 'Debug – not used by any item', TRUE, 'Increases damage dealt by consecutive attacks against broken parts.', 'Conditional', 'S_AttackHitBrokenPartCountBuff', NULL, NULL, NULL),
  ('21223', 'Focus: Concentration', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt to that part by 4% for 60s.', 170, 'Debug – not used by any item', TRUE, 'Increases damage dealt by consecutive attacks against broken parts.', 'Conditional', 'S_AttackHitBrokenPartCountBuff', NULL, NULL, NULL),
  ('21224', 'Focus: Concentration', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt to that part by 6% for 60s.', 170, 'Debug – not used by any item', TRUE, 'Increases damage dealt by consecutive attacks against broken parts.', 'Conditional', 'S_AttackHitBrokenPartCountBuff', NULL, NULL, NULL),
  ('21225', 'Focus: Concentration', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt to that part by 8% for 60s.', 170, 'Debug – not used by any item', TRUE, 'Increases damage dealt by consecutive attacks against broken parts.', 'Conditional', 'S_AttackHitBrokenPartCountBuff', NULL, NULL, NULL),
  ('21226', 'Focus: Concentration', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt to that part by 12% for 60s.', 170, 'Debug – not used by any item', TRUE, 'Increases damage dealt by consecutive attacks against broken parts.', 'Conditional', 'S_AttackHitBrokenPartCountBuff', NULL, NULL, NULL),
  ('21231', 'Synergic Counter', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'After the wearer performs a Perfect Evade, they consume 1 Synergy stacks to gain 1 buff stacks for 90s. Each stack increases damage dealt by 3%, stacking up to 2 times.', 171, 'Debug – not used by any item', TRUE, 'After a Perfect Evade, consumes Synergy to increase damage.', 'Conditional', 'after a perfect evade', NULL, NULL, 90),
  ('21232', 'Synergic Counter', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt by 6% for 90s.', 171, 'Debug – not used by any item', TRUE, 'After a Perfect Evade, consumes Synergy to increase damage.', 'Conditional', 'after a perfect evade', NULL, NULL, 90),
  ('21233', 'Synergic Counter', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt by 9% for 90s.', 171, 'Debug – not used by any item', TRUE, 'After a Perfect Evade, consumes Synergy to increase damage.', 'Conditional', 'after a perfect evade', NULL, NULL, 90),
  ('21234', 'Synergic Counter', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt by 13% for 90s.', 171, 'Debug – not used by any item', TRUE, 'After a Perfect Evade, consumes Synergy to increase damage.', 'Conditional', 'after a perfect evade', NULL, NULL, 90),
  ('21235', 'Synergic Counter', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt by 17% for 90s.', 171, 'Debug – not used by any item', TRUE, 'After a Perfect Evade, consumes Synergy to increase damage.', 'Conditional', 'after a perfect evade', NULL, NULL, 90),
  ('21236', 'Synergic Counter', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt by 23% for 90s.', 171, 'Debug – not used by any item', TRUE, 'After a Perfect Evade, consumes Synergy to increase damage.', 'Conditional', 'after a perfect evade', NULL, NULL, 90),
  ('21241', 'Focus: Hearty Meal', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the wearer consumes BBQ or a portable meal during combat, damage dealt to broken parts increases by 6% for 45s.', 172, 'Debug – not used by any item', TRUE, 'After eating a meal in combat, increases damage dealt to broken parts.', 'Conditional', 'after using an item, on hit', NULL, 'on broken parts', 45),
  ('21242', 'Focus: Hearty Meal', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, damage dealt to broken parts increases by 12% for 45s.', 172, 'Debug – not used by any item', TRUE, 'After eating a meal in combat, increases damage dealt to broken parts.', 'Conditional', 'after using an item, on hit', NULL, 'on broken parts', 45),
  ('21243', 'Focus: Hearty Meal', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, damage dealt to broken parts increases by 19% for 45s.', 172, 'Debug – not used by any item', TRUE, 'After eating a meal in combat, increases damage dealt to broken parts.', 'Conditional', 'after using an item, on hit', NULL, 'on broken parts', 45),
  ('21244', 'Focus: Hearty Meal', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, damage dealt to broken parts increases by 27% for 45s.', 172, 'Debug – not used by any item', TRUE, 'After eating a meal in combat, increases damage dealt to broken parts.', 'Conditional', 'after using an item, on hit', NULL, 'on broken parts', 45),
  ('21245', 'Focus: Hearty Meal', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, damage dealt to broken parts increases by 35% for 45s.', 172, 'Debug – not used by any item', TRUE, 'After eating a meal in combat, increases damage dealt to broken parts.', 'Conditional', 'after using an item, on hit', NULL, 'on broken parts', 45),
  ('21246', 'Focus: Hearty Meal', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, damage dealt to broken parts increases by 45% for 45s.', 172, 'Debug – not used by any item', TRUE, 'After eating a meal in combat, increases damage dealt to broken parts.', 'Conditional', 'after using an item, on hit', NULL, 'on broken parts', 45),
  ('21251', 'Vigilance: Draw and Sever', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'After a squadmates squadmate skill or co-op skill hits, increases the wearer''s Draw attack damage by 6% for 45s.', 173, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate skill or co-op skill, increases Draw attack damage.', 'Conditional', 'after skill damage, after drawing the weapon, on hit; after skill damage, when using a specific move, on hit', NULL, 'specific attack types', 5),
  ('21252', 'Vigilance: Draw and Sever', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'Upon activation, increases Draw attack damage by 12% for 45s.', 173, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate skill or co-op skill, increases Draw attack damage.', 'Conditional', 'after skill damage, after drawing the weapon, on hit; after skill damage, when using a specific move, on hit', NULL, 'specific attack types', 5),
  ('21253', 'Vigilance: Draw and Sever', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'Upon activation, increases Draw attack damage by 19% for 45s.', 173, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate skill or co-op skill, increases Draw attack damage.', 'Conditional', 'after skill damage, after drawing the weapon, on hit; after skill damage, when using a specific move, on hit', NULL, 'specific attack types', 5),
  ('21254', 'Vigilance: Draw and Sever', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'Upon activation, increases Draw attack damage by 27% for 45s.', 173, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate skill or co-op skill, increases Draw attack damage.', 'Conditional', 'after skill damage, after drawing the weapon, on hit; after skill damage, when using a specific move, on hit', NULL, 'specific attack types', 5),
  ('21255', 'Vigilance: Draw and Sever', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'Upon activation, increases Draw attack damage by 35% for 45s.', 173, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate skill or co-op skill, increases Draw attack damage.', 'Conditional', 'after skill damage, after drawing the weapon, on hit; after skill damage, when using a specific move, on hit', NULL, 'specific attack types', 5),
  ('21256', 'Vigilance: Draw and Sever', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'Upon activation, increases Draw attack damage by 45% for 45s.', 173, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate skill or co-op skill, increases Draw attack damage.', 'Conditional', 'after skill damage, after drawing the weapon, on hit; after skill damage, when using a specific move, on hit', NULL, 'specific attack types', 5),
  ('21261', 'Flow: Piercing Strike', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Each time a monster part is broken, increases the wearer''s piercing damage by 6% for 90s.', 174, 'Debug – not used by any item', TRUE, 'When a monster part is broken, increases piercing damage.', 'Conditional', 'when the monster changes state, on hit', NULL, 'specific attack types', 90),
  ('21262', 'Flow: Piercing Strike', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases piercing damage by 12% for 90s.', 174, 'Debug – not used by any item', TRUE, 'When a monster part is broken, increases piercing damage.', 'Conditional', 'when the monster changes state, on hit', NULL, 'specific attack types', 90),
  ('21263', 'Flow: Piercing Strike', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases piercing damage by 19% for 90s.', 174, 'Debug – not used by any item', TRUE, 'When a monster part is broken, increases piercing damage.', 'Conditional', 'when the monster changes state, on hit', NULL, 'specific attack types', 90),
  ('21264', 'Flow: Piercing Strike', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases piercing damage by 27% for 90s.', 174, 'Debug – not used by any item', TRUE, 'When a monster part is broken, increases piercing damage.', 'Conditional', 'when the monster changes state, on hit', NULL, 'specific attack types', 90),
  ('21265', 'Flow: Piercing Strike', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases piercing damage by 35% for 90s.', 174, 'Debug – not used by any item', TRUE, 'When a monster part is broken, increases piercing damage.', 'Conditional', 'when the monster changes state, on hit', NULL, 'specific attack types', 90),
  ('21266', 'Flow: Piercing Strike', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Upon activation, increases piercing damage by 48% for 90s.', 174, 'Debug – not used by any item', TRUE, 'When a monster part is broken, increases piercing damage.', 'Conditional', 'when the monster changes state, on hit', NULL, 'specific attack types', 90),
  ('21271', 'Synergic Guard', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'After the wearer performs a Perfect Guard, they consume 1 Synergy stacks to gain 1 buff stacks for 90s. Each stack increases damage dealt by 3%, stacking up to 2 times.', 175, 'Debug – not used by any item', TRUE, 'After a Perfect Guard, consumes Synergy to increase damage.', 'Conditional', 'after taking damage', NULL, 'after a perfect guard', 90),
  ('21272', 'Synergic Guard', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Each stack of the buff increases damage dealt by 6% for 90s.', 175, 'Debug – not used by any item', TRUE, 'After a Perfect Guard, consumes Synergy to increase damage.', 'Conditional', 'after taking damage', NULL, 'after a perfect guard', 90),
  ('21273', 'Synergic Guard', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Each stack of the buff increases damage dealt by 9% for 90s.', 175, 'Debug – not used by any item', TRUE, 'After a Perfect Guard, consumes Synergy to increase damage.', 'Conditional', 'after taking damage', NULL, 'after a perfect guard', 90),
  ('21274', 'Synergic Guard', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Each stack of the buff increases damage dealt by 13% for 90s.', 175, 'Debug – not used by any item', TRUE, 'After a Perfect Guard, consumes Synergy to increase damage.', 'Conditional', 'after taking damage', NULL, 'after a perfect guard', 90),
  ('21275', 'Synergic Guard', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Each stack of the buff increases damage dealt by 17% for 90s.', 175, 'Debug – not used by any item', TRUE, 'After a Perfect Guard, consumes Synergy to increase damage.', 'Conditional', 'after taking damage', NULL, 'after a perfect guard', 90),
  ('21276', 'Synergic Guard', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Each stack of the buff increases damage dealt by 23% for 90s.', 175, 'Debug – not used by any item', TRUE, 'After a Perfect Guard, consumes Synergy to increase damage.', 'Conditional', 'after taking damage', NULL, 'after a perfect guard', 90),
  ('21281', 'Vigilance: Charged Tenderizer', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the wearer''s charged attacks hit weak points or Crystallized parts, increases damage by 6%.', 176, 'Debug – not used by any item', TRUE, 'Increases damage when charged attacks hit weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21282', 'Vigilance: Charged Tenderizer', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Increases the damage dealt by charged attacks to weak points or Crystallized parts by 12%.', 176, 'Debug – not used by any item', TRUE, 'Increases damage when charged attacks hit weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21283', 'Vigilance: Charged Tenderizer', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Increases the damage dealt by charged attacks to weak points or Crystallized parts by 19%.', 176, 'Debug – not used by any item', TRUE, 'Increases damage when charged attacks hit weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21284', 'Vigilance: Charged Tenderizer', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Increases the damage dealt by charged attacks to weak points or Crystallized parts by 27%.', 176, 'Debug – not used by any item', TRUE, 'Increases damage when charged attacks hit weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21285', 'Vigilance: Charged Tenderizer', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Increases the damage dealt by charged attacks to weak points or Crystallized parts by 35%.', 176, 'Debug – not used by any item', TRUE, 'Increases damage when charged attacks hit weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21286', 'Vigilance: Charged Tenderizer', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Increases the damage dealt by charged attacks to weak points or Crystallized parts by 45%.', 176, 'Debug – not used by any item', TRUE, 'Increases damage when charged attacks hit weak points and Crystallized parts.', 'Conditional', 'on hit', NULL, 'weak point (hitzone >= 45); specific attack types', NULL),
  ('21291', 'Synergic Shot', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'After a squad member''s squadmate or co-op skill hits, the wearer''s ranged damage increases by 6% for 45s.', 177, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases ranged damage.', 'Conditional', 'after skill damage, on hit', NULL, NULL, 45),
  ('21292', 'Synergic Shot', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases ranged damage by 12% for 45s.', 177, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases ranged damage.', 'Conditional', 'after skill damage, on hit', NULL, NULL, 45),
  ('21293', 'Synergic Shot', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases ranged damage by 19% for 45s.', 177, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases ranged damage.', 'Conditional', 'after skill damage, on hit', NULL, NULL, 45),
  ('21294', 'Synergic Shot', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases ranged damage by 26% for 45s.', 177, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases ranged damage.', 'Conditional', 'after skill damage, on hit', NULL, NULL, 45),
  ('21295', 'Synergic Shot', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases ranged damage by 33% for 45s.', 177, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases ranged damage.', 'Conditional', 'after skill damage, on hit', NULL, NULL, 45),
  ('21296', 'Synergic Shot', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases ranged damage by 42% for 45s.', 177, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases ranged damage.', 'Conditional', 'after skill damage, on hit', NULL, NULL, 45),
  ('21301', 'Synergic Clash', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'After the wearer triggers Ferocity, they consume 1 Synergy stacks to gain 1 buff stacks for 90s. Each stack increases damage dealt by 3%, stacking up to 2 times.', 178, 'Debug – not used by any item', TRUE, 'Triggering Ferocity consumes Synergy to increase damage.', 'Conditional', 'when hit during super armor', NULL, NULL, 90),
  ('21302', 'Synergic Clash', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'Each stack of the buff increases damage dealt by 6% for 90s.', 178, 'Debug – not used by any item', TRUE, 'Triggering Ferocity consumes Synergy to increase damage.', 'Conditional', 'when hit during super armor', NULL, NULL, 90),
  ('21303', 'Synergic Clash', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'Each stack of the buff increases damage dealt by 9% for 90s.', 178, 'Debug – not used by any item', TRUE, 'Triggering Ferocity consumes Synergy to increase damage.', 'Conditional', 'when hit during super armor', NULL, NULL, 90),
  ('21304', 'Synergic Clash', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'Each stack of the buff increases damage dealt by 13% for 90s.', 178, 'Debug – not used by any item', TRUE, 'Triggering Ferocity consumes Synergy to increase damage.', 'Conditional', 'when hit during super armor', NULL, NULL, 90),
  ('21305', 'Synergic Clash', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'Each stack of the buff increases damage dealt by 17% for 90s.', 178, 'Debug – not used by any item', TRUE, 'Triggering Ferocity consumes Synergy to increase damage.', 'Conditional', 'when hit during super armor', NULL, NULL, 90),
  ('21306', 'Synergic Clash', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'Each stack of the buff increases damage dealt by 23% for 90s.', 178, 'Debug – not used by any item', TRUE, 'Triggering Ferocity consumes Synergy to increase damage.', 'Conditional', 'when hit during super armor', NULL, NULL, 90),
  ('21311', 'Vigilance: Vigor', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'After a squad member''s squadmate or co-op skill hits, the wearer''s damage dealt by stamina-consuming skills increases by 6% for 45s.', 179, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases damage dealt by attack skills that cost stamina.', 'Conditional', 'after skill damage', NULL, NULL, 45),
  ('21312', 'Vigilance: Vigor', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill is unleashed, damage dealt by stamina-consuming skills increases 12% for 45s.', 179, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases damage dealt by attack skills that cost stamina.', 'Conditional', 'after skill damage', NULL, NULL, 45),
  ('21313', 'Vigilance: Vigor', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill is unleashed, damage dealt by stamina-consuming skills increases 19% for 45s.', 179, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases damage dealt by attack skills that cost stamina.', 'Conditional', 'after skill damage', NULL, NULL, 45),
  ('21314', 'Vigilance: Vigor', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill is unleashed, damage dealt by stamina-consuming skills increases 27% for 45s.', 179, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases damage dealt by attack skills that cost stamina.', 'Conditional', 'after skill damage', NULL, NULL, 45),
  ('21315', 'Vigilance: Vigor', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill is unleashed, damage dealt by stamina-consuming skills increases 35% for 45s.', 179, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases damage dealt by attack skills that cost stamina.', 'Conditional', 'after skill damage', NULL, NULL, 45),
  ('21316', 'Vigilance: Vigor', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill is unleashed, damage dealt by stamina-consuming skills increases 45% for 45s.', 179, 'Debug – not used by any item', TRUE, 'After hitting with a squadmate or co-op skill, increases damage dealt by attack skills that cost stamina.', 'Conditional', 'after skill damage', NULL, NULL, 45),
  ('21321', 'Concentration: Reload', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'After the wearer reloads ammo or Charge Blade phials, increases the damage dealt to broken parts by 6% and dragon attack by 5 for 30s.', 180, 'Debug – not used by any item', TRUE, 'Reloading ammo or Charge Blade phials increases damage dealt to broken parts.', 'Conditional', 'after a specific move, on hit', NULL, 'on broken parts', 30),
  ('21322', 'Concentration: Reload', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, increases the damage dealt to broken parts by 12%, and dragon attack by 10 for 30s.', 180, 'Debug – not used by any item', TRUE, 'Reloading ammo or Charge Blade phials increases damage dealt to broken parts.', 'Conditional', 'after a specific move, on hit', NULL, 'on broken parts', 30),
  ('21323', 'Concentration: Reload', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, increases the damage dealt to broken parts by 19%, and dragon attack by 15 for 30s.', 180, 'Debug – not used by any item', TRUE, 'Reloading ammo or Charge Blade phials increases damage dealt to broken parts.', 'Conditional', 'after a specific move, on hit', NULL, 'on broken parts', 30),
  ('21324', 'Concentration: Reload', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, increases the damage dealt to broken parts by 26%, and dragon attack by 20 for 30s.', 180, 'Debug – not used by any item', TRUE, 'Reloading ammo or Charge Blade phials increases damage dealt to broken parts.', 'Conditional', 'after a specific move, on hit', NULL, 'on broken parts', 30),
  ('21325', 'Concentration: Reload', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, increases the damage dealt to broken parts by 33%, and dragon attack by 25 for 30s.', 180, 'Debug – not used by any item', TRUE, 'Reloading ammo or Charge Blade phials increases damage dealt to broken parts.', 'Conditional', 'after a specific move, on hit', NULL, 'on broken parts', 30),
  ('21326', 'Concentration: Reload', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, increases the damage dealt to broken parts by 45%, and dragon attack by 30 for 30s.', 180, 'Debug – not used by any item', TRUE, 'Reloading ammo or Charge Blade phials increases damage dealt to broken parts.', 'Conditional', 'after a specific move, on hit', NULL, 'on broken parts', 30),
  ('21331', 'Tidal Surge', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the Main Adventurer gains or consumes Synergy, increases the squad''s water damage by 4% for 60s.', 181, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases the squad''s water damage.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21332', 'Tidal Surge', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases water damage by 8% for 60s.', 181, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases the squad''s water damage.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21333', 'Tidal Surge', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases water damage by 12% for 60s.', 181, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases the squad''s water damage.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21334', 'Tidal Surge', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases water damage by 16% for 60s.', 181, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases the squad''s water damage.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21335', 'Tidal Surge', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases water damage by 20% for 60s.', 181, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases the squad''s water damage.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21336', 'Tidal Surge', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, increases water damage by 27% for 60s.', 181, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases the squad''s water damage.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21341', 'Flame Surge', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the wearer hits a weak point or Crystallized part, increases the squad''s fire damage by 4% for 10s.', 182, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s fire damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', 10),
  ('21342', 'Flame Surge', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the skill is unleashed, increases fire damage by 8% for 10s.', 182, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s fire damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', 10),
  ('21343', 'Flame Surge', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the skill is unleashed, increases fire damage by 12% for 10s.', 182, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s fire damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', 10),
  ('21344', 'Flame Surge', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the skill is unleashed, increases fire damage by 16% for 10s.', 182, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s fire damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', 10),
  ('21345', 'Flame Surge', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the skill is unleashed, increases fire damage by 20% for 10s.', 182, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s fire damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', 10),
  ('21346', 'Flame Surge', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the skill is unleashed, increases fire damage by 27% for 10s.', 182, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s fire damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', 10),
  ('21351', 'Frost Surge', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'When a squad member''s squadmate or co-op skill hits, increases the squad''s ice damage by 2% for 60s, stacking up to 3|plural(one= time,other= times).', 183, 'Debug – not used by any item', TRUE, 'After landing a squadmate or co-op skill, the squad deals more ice damage.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21352', 'Frost Surge', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'When the skill is unleashed, increases ice damage by 3% for 60s.', 183, 'Debug – not used by any item', TRUE, 'After landing a squadmate or co-op skill, the squad deals more ice damage.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21353', 'Frost Surge', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'When the skill is unleashed, increases ice damage by 4% for 60s.', 183, 'Debug – not used by any item', TRUE, 'After landing a squadmate or co-op skill, the squad deals more ice damage.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21354', 'Frost Surge', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'When the skill is unleashed, increases ice damage by 6% for 60s.', 183, 'Debug – not used by any item', TRUE, 'After landing a squadmate or co-op skill, the squad deals more ice damage.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21355', 'Frost Surge', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'When the skill is unleashed, increases ice damage by 8% for 60s.', 183, 'Debug – not used by any item', TRUE, 'After landing a squadmate or co-op skill, the squad deals more ice damage.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21356', 'Frost Surge', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'When the skill is unleashed, increases ice damage by 10% for 60s.', 183, 'Debug – not used by any item', TRUE, 'After landing a squadmate or co-op skill, the squad deals more ice damage.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21361', 'Thunder Surge', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the wearer hits a weak point or Crystallized part, increases the squad''s thunder damage by 2% for 20s. Stacks up to 3 times.', 184, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s thunder damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', NULL),
  ('21362', 'Thunder Surge', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, increases thunder damage by 3% for 20s.', 184, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s thunder damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', NULL),
  ('21363', 'Thunder Surge', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, increases thunder damage by 4% for 20s.', 184, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s thunder damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', NULL),
  ('21364', 'Thunder Surge', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, increases thunder damage by 6% for 20s.', 184, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s thunder damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', NULL),
  ('21365', 'Thunder Surge', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, increases thunder damage by 8% for 20s.', 184, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s thunder damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', NULL),
  ('21366', 'Thunder Surge', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, increases thunder damage by 11% for 20s.', 184, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part increases the squad''s thunder damage.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', NULL),
  ('21371', 'Extinction Surge', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'Increases the squad''s dragon damage by 4% for 60s when monsters roar, become enraged, or become tired.', 185, 'Debug – not used by any item', TRUE, 'Increases the squad''s dragon damage when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy', NULL, NULL, 60),
  ('21372', 'Extinction Surge', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, increases dragon damage by 8% for 60s.', 185, 'Debug – not used by any item', TRUE, 'Increases the squad''s dragon damage when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy', NULL, NULL, 60),
  ('21373', 'Extinction Surge', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, increases dragon damage by 12% for 60s.', 185, 'Debug – not used by any item', TRUE, 'Increases the squad''s dragon damage when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy', NULL, NULL, 60),
  ('21374', 'Extinction Surge', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, increases dragon damage by 16% for 60s.', 185, 'Debug – not used by any item', TRUE, 'Increases the squad''s dragon damage when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy', NULL, NULL, 60),
  ('21375', 'Extinction Surge', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, increases dragon damage by 21% for 60s.', 185, 'Debug – not used by any item', TRUE, 'Increases the squad''s dragon damage when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy', NULL, NULL, 60),
  ('21376', 'Extinction Surge', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_11.png', 'When the skill is unleashed, increases dragon damage by 30% for 60s.', 185, 'Debug – not used by any item', TRUE, 'Increases the squad''s dragon damage when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy', NULL, NULL, 60),
  ('21381', 'Synergic Protection', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the Main Adventurer gains or consumes Synergy, increases the wearer''s defense by 5 for 60s.', 186, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases defense.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21382', 'Synergic Protection', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill activates, increase defense by 10 for 60s.', 186, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases defense.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21383', 'Synergic Protection', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill activates, increase defense by 15 for 60s.', 186, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases defense.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21384', 'Synergic Protection', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill activates, increase defense by 20 for 60s.', 186, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases defense.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21385', 'Synergic Protection', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill activates, increase defense by 25 for 60s.', 186, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases defense.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21386', 'Synergic Protection', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'When the skill activates, increase defense by 30 for 60s.', 186, 'Debug – not used by any item', TRUE, 'Gaining or consuming Synergy increases defense.', 'Conditional', 'after skill damage; when a buff ends', NULL, NULL, 60),
  ('21391', 'Fervor', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When squadmates break monster parts or apply Crystal Suppression, increases the wearer''s Ultimate Charge by 3.', 187, 'Debug – not used by any item', TRUE, 'Breaking a part or Crystal Suppression increases Ultimate charge.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 2),
  ('21392', 'Fervor', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, ultimate charge increases by 5.', 187, 'Debug – not used by any item', TRUE, 'Breaking a part or Crystal Suppression increases Ultimate charge.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 2),
  ('21393', 'Fervor', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, ultimate charge increases by 6.', 187, 'Debug – not used by any item', TRUE, 'Breaking a part or Crystal Suppression increases Ultimate charge.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 2),
  ('21394', 'Fervor', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, ultimate charge increases by 7.', 187, 'Debug – not used by any item', TRUE, 'Breaking a part or Crystal Suppression increases Ultimate charge.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 2),
  ('21395', 'Fervor', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, ultimate charge increases by 8.', 187, 'Debug – not used by any item', TRUE, 'Breaking a part or Crystal Suppression increases Ultimate charge.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 2),
  ('21396', 'Fervor', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, ultimate charge increases by 9.', 187, 'Debug – not used by any item', TRUE, 'Breaking a part or Crystal Suppression increases Ultimate charge.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 2),
  ('21401', 'Synergy', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'After the wearer hits a weak point or Crystallized part, there is a 15% chance to reduce the cooldown of all squadmates'' Squadmate Skills by 6s. Minimum trigger interval: 40s.', 188, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part reduces the cooldown of squadmate skills.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45); 15% chance', 2),
  ('21402', 'Synergy', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, there is a 30% chance to reduce the cooldown of all squadmates'' Squadmate Skills by 6s.', 188, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part reduces the cooldown of squadmate skills.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45); 30% chance', 2),
  ('21403', 'Synergy', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, there is a 45% chance to reduce the cooldown of all squadmates'' Squadmate Skills by 6s.', 188, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part reduces the cooldown of squadmate skills.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45); 45% chance', 2),
  ('21404', 'Synergy', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, there is a 60% chance to reduce the cooldown of all squadmates'' Squadmate Skills by 6s.', 188, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part reduces the cooldown of squadmate skills.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45); 60% chance', 2),
  ('21405', 'Synergy', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, there is a 80% chance to reduce the cooldown of all squadmates'' Squadmate Skills by 6s.', 188, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part reduces the cooldown of squadmate skills.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45); 80% chance', 2),
  ('21406', 'Synergy', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, there is a 100% chance to reduce the cooldown of all squadmates'' Squadmate Skills by 6s.', 188, 'Debug – not used by any item', TRUE, 'Hitting a weak point or Crystallized part reduces the cooldown of squadmate skills.', 'Conditional', 'after dealing damage', NULL, 'weak point (hitzone >= 45)', 2),
  ('21411', 'Golem', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Hitting monsters afflicted with Disruptor Vulnerability reduces the damage taken by the wearer by 2% for 10s.', 189, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with Disruptor Vulnerability reduces the damage taken by the wearer.', 'Conditional', 'after dealing damage, when inflicting a status', NULL, NULL, 10),
  ('21412', 'Golem', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, damage taken is reduced by 4%.', 189, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with Disruptor Vulnerability reduces the damage taken by the wearer.', 'Conditional', 'after dealing damage, when inflicting a status', NULL, NULL, 10),
  ('21413', 'Golem', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, damage taken is reduced by 6%.', 189, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with Disruptor Vulnerability reduces the damage taken by the wearer.', 'Conditional', 'after dealing damage, when inflicting a status', NULL, NULL, 10),
  ('21414', 'Golem', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, damage taken is reduced by 8%.', 189, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with Disruptor Vulnerability reduces the damage taken by the wearer.', 'Conditional', 'after dealing damage, when inflicting a status', NULL, NULL, 10),
  ('21415', 'Golem', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, damage taken is reduced by 10%.', 189, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with Disruptor Vulnerability reduces the damage taken by the wearer.', 'Conditional', 'after dealing damage, when inflicting a status', NULL, NULL, 10),
  ('21416', 'Golem', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When the skill is unleashed, damage taken is reduced by 12%.', 189, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with Disruptor Vulnerability reduces the damage taken by the wearer.', 'Conditional', 'after dealing damage, when inflicting a status', NULL, NULL, 10),
  ('21421', 'Respite', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_13.png', 'After a successful react, the wearer recovers 1 stamina every 3s for 12s.', 190, 'Debug – not used by any item', TRUE, 'After a successful react, continuously recover stamina over time.', 'Conditional', 'after a successful counter, when hit during super armor, after a perfect evade; after taking damage', NULL, 'after a perfect guard', 12.3),
  ('21422', 'Respite', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_13.png', 'After a successful react, recovers 2 stamina every 3s for 12s.', 190, 'Debug – not used by any item', TRUE, 'After a successful react, continuously recover stamina over time.', 'Conditional', 'after a successful counter, when hit during super armor, after a perfect evade; after taking damage', NULL, 'after a perfect guard', 12.3),
  ('21423', 'Respite', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_13.png', 'After a successful react, recovers 3 stamina every 3s for 12s.', 190, 'Debug – not used by any item', TRUE, 'After a successful react, continuously recover stamina over time.', 'Conditional', 'after a successful counter, when hit during super armor, after a perfect evade; after taking damage', NULL, 'after a perfect guard', 12.3),
  ('21424', 'Respite', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_13.png', 'After a successful react, recovers 4 stamina every 3s for 12s.', 190, 'Debug – not used by any item', TRUE, 'After a successful react, continuously recover stamina over time.', 'Conditional', 'after a successful counter, when hit during super armor, after a perfect evade; after taking damage', NULL, 'after a perfect guard', 12.3),
  ('21425', 'Respite', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_13.png', 'After a successful react, recovers 5 stamina every 3s for 12s.', 190, 'Debug – not used by any item', TRUE, 'After a successful react, continuously recover stamina over time.', 'Conditional', 'after a successful counter, when hit during super armor, after a perfect evade; after taking damage', NULL, 'after a perfect guard', 12.3),
  ('21426', 'Respite', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_13.png', 'After a successful react, recovers 6 stamina every 3s for 12s.', 190, 'Debug – not used by any item', TRUE, 'After a successful react, continuously recover stamina over time.', 'Conditional', 'after a successful counter, when hit during super armor, after a perfect evade; after taking damage', NULL, 'after a perfect guard', 12.3),
  ('21431', 'Alertness', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Reduces the damage taken by the wearer by 2% for 30s when monsters roar, become enraged, or become tired.', 191, 'Debug – not used by any item', TRUE, 'Reduces the damage taken by the wearer when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy, when inflicting a status', NULL, NULL, 30),
  ('21432', 'Alertness', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Upon activation, reduces damage taken by 4% for 30s.', 191, 'Debug – not used by any item', TRUE, 'Reduces the damage taken by the wearer when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy, when inflicting a status', NULL, NULL, 30),
  ('21433', 'Alertness', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Upon activation, reduces damage taken by 6% for 30s.', 191, 'Debug – not used by any item', TRUE, 'Reduces the damage taken by the wearer when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy, when inflicting a status', NULL, NULL, 30),
  ('21434', 'Alertness', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Upon activation, reduces damage taken by 8% for 30s.', 191, 'Debug – not used by any item', TRUE, 'Reduces the damage taken by the wearer when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy, when inflicting a status', NULL, NULL, 30),
  ('21435', 'Alertness', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Upon activation, reduces damage taken by 10% for 30s.', 191, 'Debug – not used by any item', TRUE, 'Reduces the damage taken by the wearer when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy, when inflicting a status', NULL, NULL, 30),
  ('21436', 'Alertness', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Upon activation, reduces damage taken by 12% for 30s.', 191, 'Debug – not used by any item', TRUE, 'Reduces the damage taken by the wearer when monsters roar, become enraged, or become tired.', 'Conditional', 'during Radiant Frenzy, when inflicting a status', NULL, NULL, 30),
  ('21441', 'Pummel', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'After the wearer attacks the same part 8 times, part break efficiency for subsequent attacks increases by 5% for 30s.', 192, 'Debug – not used by any item', TRUE, 'Continuously attacking the same part increases part break efficiency.', 'Conditional', 'S_AttackHitCount; on hit', NULL, NULL, 30),
  ('21442', 'Pummel', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'After unleashing a skill, increases part break efficiency by 10% for 30s.', 192, 'Debug – not used by any item', TRUE, 'Continuously attacking the same part increases part break efficiency.', 'Conditional', 'S_AttackHitCount; on hit', NULL, NULL, 30),
  ('21443', 'Pummel', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'After unleashing a skill, increases part break efficiency by 15% for 30s.', 192, 'Debug – not used by any item', TRUE, 'Continuously attacking the same part increases part break efficiency.', 'Conditional', 'S_AttackHitCount; on hit', NULL, NULL, 30),
  ('21444', 'Pummel', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'After unleashing a skill, increases part break efficiency by 20% for 30s.', 192, 'Debug – not used by any item', TRUE, 'Continuously attacking the same part increases part break efficiency.', 'Conditional', 'S_AttackHitCount; on hit', NULL, NULL, 30),
  ('21445', 'Pummel', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'After unleashing a skill, increases part break efficiency by 25% for 30s.', 192, 'Debug – not used by any item', TRUE, 'Continuously attacking the same part increases part break efficiency.', 'Conditional', 'S_AttackHitCount; on hit', NULL, NULL, 30),
  ('21446', 'Pummel', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'After unleashing a skill, increases part break efficiency by 30% for 30s.', 192, 'Debug – not used by any item', TRUE, 'Continuously attacking the same part increases part break efficiency.', 'Conditional', 'S_AttackHitCount; on hit', NULL, NULL, 30),
  ('21451', 'Incitement', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'Each time the wearer breaks 1 monsters'' parts, increases all squad members'' ultimate charge by 1.', 193, 'Debug – not used by any item', TRUE, 'After breaking a monster part, the squad gains ultimate charge.', 'Conditional', 'when the monster changes state', NULL, NULL, 2),
  ('21452', 'Incitement', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'When unleashing a skill, increases the squad''s ultimate charge by 2.', 193, 'Debug – not used by any item', TRUE, 'After breaking a monster part, the squad gains ultimate charge.', 'Conditional', 'when the monster changes state', NULL, NULL, 2),
  ('21453', 'Incitement', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'When unleashing a skill, increases the squad''s ultimate charge by 3.', 193, 'Debug – not used by any item', TRUE, 'After breaking a monster part, the squad gains ultimate charge.', 'Conditional', 'when the monster changes state', NULL, NULL, 2),
  ('21454', 'Incitement', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'When unleashing a skill, increases the squad''s ultimate charge by 4.', 193, 'Debug – not used by any item', TRUE, 'After breaking a monster part, the squad gains ultimate charge.', 'Conditional', 'when the monster changes state', NULL, NULL, 2),
  ('21455', 'Incitement', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'When unleashing a skill, increases the squad''s ultimate charge by 5.', 193, 'Debug – not used by any item', TRUE, 'After breaking a monster part, the squad gains ultimate charge.', 'Conditional', 'when the monster changes state', NULL, NULL, 2),
  ('21456', 'Incitement', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'When unleashing a skill, increases the squad''s ultimate charge by 6.', 193, 'Debug – not used by any item', TRUE, 'After breaking a monster part, the squad gains ultimate charge.', 'Conditional', 'when the monster changes state', NULL, NULL, 2),
  ('21461', 'Boulder', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Reduces the damage taken by the wearer by 2% for 60s when Full Grit stacks exceed 10.', 194, 'Debug – not used by any item', TRUE, 'Reduces damage taken when Full Grit stacks exceed a certain number.', 'Conditional', 'when inflicting a status', NULL, 'needs stacks', 60),
  ('21462', 'Boulder', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, reduces damage taken by 4% for 60s.', 194, 'Debug – not used by any item', TRUE, 'Reduces damage taken when Full Grit stacks exceed a certain number.', 'Conditional', 'when inflicting a status', NULL, 'needs stacks', 60),
  ('21463', 'Boulder', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, reduces damage taken by 6% for 60s.', 194, 'Debug – not used by any item', TRUE, 'Reduces damage taken when Full Grit stacks exceed a certain number.', 'Conditional', 'when inflicting a status', NULL, 'needs stacks', 60),
  ('21464', 'Boulder', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, reduces damage taken by 8% for 60s.', 194, 'Debug – not used by any item', TRUE, 'Reduces damage taken when Full Grit stacks exceed a certain number.', 'Conditional', 'when inflicting a status', NULL, 'needs stacks', 60),
  ('21465', 'Boulder', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, reduces damage taken by 10% for 60s.', 194, 'Debug – not used by any item', TRUE, 'Reduces damage taken when Full Grit stacks exceed a certain number.', 'Conditional', 'when inflicting a status', NULL, 'needs stacks', 60),
  ('21466', 'Boulder', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', 'Upon activation, reduces damage taken by 12% for 60s.', 194, 'Debug – not used by any item', TRUE, 'Reduces damage taken when Full Grit stacks exceed a certain number.', 'Conditional', 'when inflicting a status', NULL, 'needs stacks', 60),
  ('21471', 'Confidence', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Hitting monsters afflicted with the Ultimate''s Opening debuff increases the wearer''s defense by 5 for 10s.', 195, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with the Ultimate''s Opening debuff increases the wearer''s defense.', 'Conditional', 'after dealing damage', NULL, NULL, 10),
  ('21472', 'Confidence', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, defense +10.', 195, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with the Ultimate''s Opening debuff increases the wearer''s defense.', 'Conditional', 'after dealing damage', NULL, NULL, 10),
  ('21473', 'Confidence', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, defense +15.', 195, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with the Ultimate''s Opening debuff increases the wearer''s defense.', 'Conditional', 'after dealing damage', NULL, NULL, 10),
  ('21474', 'Confidence', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, defense +20.', 195, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with the Ultimate''s Opening debuff increases the wearer''s defense.', 'Conditional', 'after dealing damage', NULL, NULL, 10),
  ('21475', 'Confidence', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, defense +25.', 195, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with the Ultimate''s Opening debuff increases the wearer''s defense.', 'Conditional', 'after dealing damage', NULL, NULL, 10),
  ('21476', 'Confidence', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'When the skill is unleashed, defense +30.', 195, 'Debug – not used by any item', TRUE, 'Hitting monsters afflicted with the Ultimate''s Opening debuff increases the wearer''s defense.', 'Conditional', 'after dealing damage', NULL, NULL, 10),
  ('21481', 'Surging Hunting Spirit', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Restores 3 stamina to the wearer when gaining 5 Soaring Spirit stacks. Minimum trigger interval: 20s.', 196, 'Debug – not used by any item', TRUE, 'Restores stamina whenever you gain a certain number of Soaring Spirit stacks.', 'Conditional', 'PostBuffApplied', NULL, 'needs stacks', 1),
  ('21482', 'Surging Hunting Spirit', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, restores 6 stamina.', 196, 'Debug – not used by any item', TRUE, 'Restores stamina whenever you gain a certain number of Soaring Spirit stacks.', 'Conditional', 'PostBuffApplied', NULL, 'needs stacks', 1),
  ('21483', 'Surging Hunting Spirit', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, restores 9 stamina.', 196, 'Debug – not used by any item', TRUE, 'Restores stamina whenever you gain a certain number of Soaring Spirit stacks.', 'Conditional', 'PostBuffApplied', NULL, 'needs stacks', 1),
  ('21484', 'Surging Hunting Spirit', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, restores 12 stamina.', 196, 'Debug – not used by any item', TRUE, 'Restores stamina whenever you gain a certain number of Soaring Spirit stacks.', 'Conditional', 'PostBuffApplied', NULL, 'needs stacks', 1),
  ('21485', 'Surging Hunting Spirit', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, restores 15 stamina.', 196, 'Debug – not used by any item', TRUE, 'Restores stamina whenever you gain a certain number of Soaring Spirit stacks.', 'Conditional', 'PostBuffApplied', NULL, 'needs stacks', 1),
  ('21486', 'Surging Hunting Spirit', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Upon activation, restores 18 stamina.', 196, 'Debug – not used by any item', TRUE, 'Restores stamina whenever you gain a certain number of Soaring Spirit stacks.', 'Conditional', 'PostBuffApplied', NULL, 'needs stacks', 1),
  ('21491', 'Disruptor Strike', 'Hunt (General)', 1, 4, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the wearer hits a weak point, they gain 1 buff stacks for 60s. Each stack increases damage dealt to weak points by 1%, stacking up to 3 times.', 197, 'In game', FALSE, 'Increases the wearer''s damage when hitting a weak point.', 'Conditional', 'after dealing damage, on hit', NULL, 'weak point (hitzone >= 45)', 60),
  ('21492', 'Disruptor Strike', 'Hunt (General)', 2, 4, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt to Weak Points by 2.5%.', 197, 'In game', FALSE, 'Increases the wearer''s damage when hitting a weak point.', 'Conditional', 'after dealing damage, on hit', NULL, 'weak point (hitzone >= 45)', 60),
  ('21493', 'Disruptor Strike', 'Hunt (General)', 3, 4, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt to Weak Points by 4%.', 197, 'In game', FALSE, 'Increases the wearer''s damage when hitting a weak point.', 'Conditional', 'after dealing damage, on hit', NULL, 'weak point (hitzone >= 45)', 60),
  ('21494', 'Disruptor Strike', 'Hunt (General)', 4, 4, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Each stack of the buff increases damage dealt to Weak Points by 5%.', 197, 'In game', FALSE, 'Increases the wearer''s damage when hitting a weak point.', 'Conditional', 'after dealing damage, on hit', NULL, 'weak point (hitzone >= 45)', 60),
  ('21501', 'Skyglow Suppression', 'Hunt (General)', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', '[Unique] Each time a squad member casts a Squadmate Skill or Co-op Skill, the wearer gains 1 buff stacks for 60s. Each stack increases their damage dealt by 2%, increasing to 4% against Radiant Monsters, stacking up to 3 times.', 198, 'In game', FALSE, 'Increases the wearer''s damage after a squadmate''s Squadmate Skill or Co-op Skill hits.', 'Conditional', 'after skill damage; after skill damage, on hit', NULL, 'vs Radiant monsters', 60),
  ('21511', 'Elegant', 'Hunt (General)', 1, 4, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Increases the wearer''s damage dealt by 3% for 90s when attacking monsters from behind.', 199, 'In game', FALSE, 'Increases damage when attacking monsters from behind.', 'Conditional', 'on hit', NULL, 'attacking from behind', 90),
  ('21512', 'Elegant', 'Hunt (General)', 2, 4, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Upon activation, increases damage by 7% for 90s.', 199, 'In game', FALSE, 'Increases damage when attacking monsters from behind.', 'Conditional', 'on hit', NULL, 'attacking from behind', 90),
  ('21513', 'Elegant', 'Hunt (General)', 3, 4, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Upon activation, increases damage by 12% for 90s.', 199, 'In game', FALSE, 'Increases damage when attacking monsters from behind.', 'Conditional', 'on hit', NULL, 'attacking from behind', 90),
  ('21514', 'Elegant', 'Hunt (General)', 4, 4, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Upon activation, increases damage by 15% for 90s.', 199, 'In game', FALSE, 'Increases damage when attacking monsters from behind.', 'Conditional', 'on hit', NULL, 'attacking from behind', 90),
  ('21521', 'Perfect', 'Hunt (General)', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_01.png', '[Unique] When the wearer''s health is full, they gain 1 buff stacks every 5s for 60s, stacking up to 4 times. Each stack increases their damage dealt by 6%. The buff disappears when the wearer is not at full health, and their damage dealt is reduced by 20%.', 200, 'In game', FALSE, 'Increases damage when health is full and reduces damage when health is not full.', 'Conditional', 'at the start / when a condition is met', NULL, 'health condition', NULL),
  ('21531', 'High Heat Resistance', 'Hunt (General)', 1, 3, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Damage taken by the wearer in high-heat areas caused by monsters is reduced by 20%.', 201, 'In game', FALSE, 'Reduces heat damage taken.', 'Always', NULL, NULL, NULL, NULL),
  ('21532', 'High Heat Resistance', 'Hunt (General)', 2, 3, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Damage taken by the wearer in high-heat areas caused by monsters is reduced by 50%.', 201, 'In game', FALSE, 'Reduces heat damage taken.', 'Always', NULL, NULL, NULL, NULL),
  ('21533', 'High Heat Resistance', 'Hunt (General)', 3, 3, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'The wearer is immune to heat damage dealt by monsters.', 201, 'In game', FALSE, 'Reduces heat damage taken.', 'Always', NULL, NULL, NULL, NULL),
  ('21541', 'Radiant Particle Resistance', 'Hunt (General)', 1, 3, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_19.png', 'The duration of negative effects caused by radiant particle corruption for the wearer is reduced by 20%.', 202, 'In game', FALSE, 'Reduces the negative effects of radiant particle corruption.', 'Always', NULL, NULL, NULL, NULL),
  ('21542', 'Radiant Particle Resistance', 'Hunt (General)', 2, 3, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_19.png', 'The duration of negative effects caused by radiant particle corruption for the wearer is reduced by 50%.', 202, 'In game', FALSE, 'Reduces the negative effects of radiant particle corruption.', 'Always', NULL, NULL, NULL, NULL),
  ('21543', 'Radiant Particle Resistance', 'Hunt (General)', 3, 3, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_19.png', 'The wearer is immune to radiant particle corruption.', 202, 'In game', FALSE, 'Reduces the negative effects of radiant particle corruption.', 'Always', NULL, NULL, NULL, NULL),
  ('21551', 'Crystalshatter Pursuit', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When squadmates break monster parts or inflict Crystal Suppression, increases the wearer''s damage by 6% and affinity by 2% for 90s.', 203, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when breaking a part or applying Crystal Suppression.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 90),
  ('21552', 'Crystalshatter Pursuit', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 14% and affinity by 2% for 90s.', 203, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when breaking a part or applying Crystal Suppression.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 90),
  ('21553', 'Crystalshatter Pursuit', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 22% and affinity by 2% for 90s.', 203, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when breaking a part or applying Crystal Suppression.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 90),
  ('21554', 'Crystalshatter Pursuit', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 30% and affinity by 4% for 90s.', 203, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when breaking a part or applying Crystal Suppression.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 90),
  ('21555', 'Crystalshatter Pursuit', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 36% and affinity by 4% for 90s.', 203, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when breaking a part or applying Crystal Suppression.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 90),
  ('21556', 'Crystalshatter Pursuit', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 42% and affinity by 4% for 90s.', 203, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when breaking a part or applying Crystal Suppression.', 'Conditional', 'when the monster changes state; S_MagmaCrystalBroken', NULL, NULL, 90),
  ('21561', 'Synergy Boost', 'Hunt (General)', 1, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When the Main Adventurer gains Synergy, increases the wearer''s damage dealt by 6% and affinity by 2% for 60s.', 204, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when gaining Synergy.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21562', 'Synergy Boost', 'Hunt (General)', 2, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 14% and affinity by 2% for 60s.', 204, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when gaining Synergy.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21563', 'Synergy Boost', 'Hunt (General)', 3, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 22% and affinity by 2% for 60s.', 204, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when gaining Synergy.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21564', 'Synergy Boost', 'Hunt (General)', 4, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 30% and affinity by 4% for 60s.', 204, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when gaining Synergy.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21565', 'Synergy Boost', 'Hunt (General)', 5, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 36% and affinity by 4% for 60s.', 204, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when gaining Synergy.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('21566', 'Synergy Boost', 'Hunt (General)', 6, 6, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When unleashing a skill, increases damage by 40% and affinity by 4% for 60s.', 204, 'Debug – not used by any item', TRUE, 'Increases the wearer''s damage and affinity when gaining Synergy.', 'Conditional', 'after skill damage', NULL, NULL, 60),
  ('25130', 'Dual Blades Mastery', 'Weapon-specific', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Increases Demon Gauge fill rate by 20% when not in Demon Mode, increases damage dealt during Demon Mode by 6%, and increases affinity by an additional 12% when attacking Crystallized monsters.', 25130, 'In game', FALSE, 'Increases Demon Gauge fill rate when not in Demon Mode. Increases damage dealt during Demon Mode and additionally increases affinity when attacking Crystallized monsters.', 'Conditional', 'on hit', NULL, NULL, NULL),
  ('25134', 'Critical Edge', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'When triggering a Critical Hit, increases damage dealt by 1%, stacking up to 8 times until the hunt ends. When triggered by attacking crystallized monsters, the max stack limit increases to 12.', 25134, 'In game', FALSE, 'Triggering a Critical Hit increases damage dealt. Stacks and lasts until the hunt ends.', 'Conditional', 'after dealing damage', NULL, 'on critical hits; needs stacks', NULL),
  ('25138', 'Maniac Moment', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'After a successful Perfect Evade or Parry, increases the Demon Gauge fill rate by 10% and damage dealt by 6%, and additionally increases damage dealt to Crystallized monsters by 4% for 20s.', 25138, 'In game', FALSE, 'After a successful Perfect Evade or Parry, Demon Gauge fill rate increases, and damage dealt increases.', 'Conditional', 'after a successful counter; after a successful counter, on hit; after a perfect evade; after a perfect evade, on hit', NULL, NULL, 20),
  ('25330', 'Long Sword Mastery', 'Weapon-specific', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Increases damage dealt by 5%. When a Burst Skill hits, increases damage dealt to Crystallized monsters by an additional 3%. Stacks up to 3 times. Can be triggered at most once every 5s, lasting until the hunt ends.', 25330, 'In game', FALSE, 'Increases damage dealt. When a Burst Skill hits, further increases damage dealt to Crystallized monsters. Stacks and lasts until the hunt ends.', 'Conditional', 'on hit; on ultimate hit, on hit', NULL, NULL, NULL),
  ('25334', 'Burst Echo', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'After a Burst Skill hits a monster, increases damage dealt by 5% and increases damage dealt to Crystallized monsters by an additional 5% for 10s.', 25334, 'In game', FALSE, 'After hitting monsters with a Burst Skill, damage dealt increases.', 'Conditional', 'on ultimate hit; on ultimate hit, on hit', NULL, NULL, 10),
  ('25338', 'Spirit Ascension', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'After unleashing an Ultimate, increases Spirit Gauge Level by 1, increases damage dealt by 6%, and increases damage dealt to Crystallized monsters by an additional 6% for 30s.', 25338, 'In game', FALSE, 'After unleashing an ultimate, increases Spirit Gauge Level by 1 and increases damage dealt.', 'Conditional', 'after a skill/ultimate; after a skill/ultimate, on hit', NULL, NULL, 30),
  ('25530', 'Heavy Bowgun Mastery', 'Weapon-specific', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'Increases damage dealt by 5%. Breaking any part of crystallized monsters further increases damage by 6% until the hunt ends.', 25530, 'In game', FALSE, 'Increases damage dealt. Breaking any part of crystallized monsters further increases damage until the hunt ends.', 'Conditional', 'on hit; when the monster changes state, on hit', NULL, NULL, NULL),
  ('25534', 'Weak Point Pursuit', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'After hitting monsters'' weak points, increases damage dealt by 5% and increases damage dealt to Crystallized monsters by an additional 3% for 15s.', 25534, 'In game', FALSE, 'Hitting a monster''s weak point increases damage dealt.', 'Conditional', 'after dealing damage; after dealing damage, on hit', NULL, 'weak point (hitzone >= 45)', 15),
  ('25538', 'Victorious Range', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'After hitting monsters at Critical Range, increases damage dealt by 0.75%, stacking up to 5 times until the hunt ends. When triggered by attacking crystallized monsters, the max stack limit increases to 10.', 25538, 'In game', FALSE, 'After hitting monsters at Critical Range, damage dealt increases. Stacks and lasts until the hunt ends.', 'Conditional', 'BulletHitInEffectiveRange', NULL, 'needs stacks', NULL),
  ('25730', 'Great Sword Mastery', 'Weapon-specific', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'Increases damage dealt by 4%, reduces skill charge time by 10%, and increases affinity for Draw attacks against crystallized monsters by 10% until the hunt ends.', 25730, 'In game', FALSE, 'Increases damage dealt, reduces skill charge time, and increases affinity for Draw attacks against crystallized monsters until the hunt ends.', 'Conditional', 'on hit; after drawing the weapon, on hit', NULL, NULL, 5),
  ('25734', 'Power Charge', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'After landing hits at different Charge Levels (Yellow/Orange), increases damage dealt by 4%/6% and increases damage dealt to Crystallized monsters by an additional 4%/6% for 20s.', 25734, 'In game', FALSE, 'Increases damage dealt upon landing hits at different Charge Levels (Yellow/Orange).', 'Conditional', 'after dealing damage; after dealing damage, on hit', NULL, 'specific attack types', 20),
  ('25738', 'Victorious Follow-up', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'After unleashing an ultimate, increases damage dealt by 6% and increases damage dealt to Crystallized monsters by an additional 6% for 20s.', 25738, 'In game', FALSE, 'After unleashing an ultimate, damage dealt increases.', 'Conditional', 'after a skill/ultimate; after a skill/ultimate, on hit', NULL, NULL, 20),
  ('25930', 'Lance Mastery', 'Weapon-specific', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Increases damage dealt by 5% and additionally increases damage dealt to Crystallized monsters by 5%.', 25930, 'In game', FALSE, 'Increases damage dealt and additionally increases damage dealt to Crystallized monsters.', 'Conditional', 'on hit', NULL, NULL, NULL),
  ('25934', 'Mighty Strike', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'After hitting with a skill that consumes stamina, increases damage dealt by 5%, and increases damage dealt to Crystallized monsters by an additional 5% for 20s.', 25934, 'In game', FALSE, 'After hitting with a skill that consumes stamina, damage dealt is increased.', 'Conditional', 'on hit', NULL, NULL, NULL),
  ('25938', 'Turn the Tables', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_03.png', 'After a successful Perfect Guard or Perfect Evade, damage dealt increases by 6%, and damage dealt to Crystallized monsters is additionally increased by 4% for 15s.', 25938, 'In game', FALSE, 'Increases damage dealt after a successful Perfect Guard or Perfect Evade.', 'Conditional', 'after taking damage; after taking damage, on hit; after a perfect evade; after a perfect evade, on hit', NULL, 'after a perfect guard', 15),
  ('26130', 'Bow Mastery', 'Weapon-specific', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_10.png', 'Increases damage dealt by 5%. Each time a weak point of Crystallized monsters is hit, damage dealt to Crystallized monsters increases by an additional 1.5%, stacking up to 4 times until the end of the hunt. Triggers once every 2s.', 26130, 'In game', FALSE, 'Increases damage dealt. Each hit on the weak points of Crystallized monsters further increases damage dealt to Crystallized monsters. Stacks and lasts until the hunt ends.', 'Conditional', 'on hit; after dealing damage, on hit', NULL, 'weak point (hitzone >= 45)', NULL),
  ('26134', 'Extreme Shooting Technique', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'After hitting monsters at Critical Range, there is a 30% chance to increase damage dealt by 1%, stacking up to 5 times until the hunt ends. When triggered by attacking crystallized monsters, the max stack limit increases to 10.', 26134, 'In game', FALSE, 'After hitting monsters at Critical Range, there is a chance to increase damage dealt. Stacks and lasts until the hunt ends.', 'Conditional', 'BulletHitInEffectiveRange', NULL, '30% chance; needs stacks', NULL),
  ('26138', 'Stamina Overload', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'After consuming stamina, increases damage dealt by 5% and increases damage dealt to Crystallized monsters by an additional 3% for 10s.', 26138, 'In game', FALSE, 'Increases damage dealt after consuming stamina.', 'Conditional', 'when a gauge changes; when a gauge changes, on hit', NULL, NULL, 10),
  ('26330', 'Hammer Mastery', 'Weapon-specific', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Increases damage dealt by 4%, increases damage dealt to monsters'' heads by an additional 3%, and increases stun buildup. When hitting the heads of crystallized monsters, damage is additionally increased by 6%.', 26330, 'In game', FALSE, 'Increases damage dealt, further increases damage dealt to monsters'' heads, and increases stun buildup. When hitting the heads of crystallized monsters, damage is further increased.', 'Conditional', 'on hit', NULL, NULL, NULL),
  ('26334', 'Charged Heavy Attack', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'After a charged attack hits, increases damage dealt by 5% and increases damage dealt to Crystallized monsters by an additional 3% for 20s.', 26334, 'In game', FALSE, 'After a charged attack hits, damage dealt increases.', 'Conditional', 'after dealing damage; after dealing damage, on hit', NULL, 'specific attack types', 20),
  ('26338', 'Ultimate Echo', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'After unleashing an ultimate, increases damage dealt by 6% and increases damage dealt to Crystallized monsters by an additional 6% for 30s.', 26338, 'In game', FALSE, 'After unleashing an ultimate, damage dealt increases.', 'Conditional', 'after a skill/ultimate; after a skill/ultimate, on hit', NULL, NULL, 30),
  ('26530', 'Charge Blade Mastery', 'Weapon-specific', 1, 1, TRUE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Increases damage dealt by 5%. After gaining any Phial, increases damage dealt to Crystallized monsters by an additional 12% for 8s.', 26530, 'In game', FALSE, 'Increases damage dealt. After gaining any Phial, additionally increases damage dealt to Crystallized monsters.', 'Conditional', 'on hit; when a gauge changes, on hit', NULL, NULL, 8),
  ('26534', 'Overloaded Parry', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'After a successful Perfect Guard or Perfect Evade, gains 1 additional Phials and increases damage dealt by 6% and further increases damage dealt to Crystallized monsters by 4% for 15s.', 26534, 'In game', FALSE, 'After a successful Perfect Guard or Perfect Evade, gains 1 additional Phial and increases damage dealt.', 'Conditional', 'after taking damage; after taking damage, on hit; after a perfect evade; after a perfect evade, on hit', NULL, 'after a perfect guard', 15),
  ('26538', 'Reload Boost', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'For every 1 Phial reloaded, increases damage dealt by 1.5%, stacking up to 4 times, until the hunt ends. When triggered by attacking Crystallized monsters, the max stack count increases to 7.', 26538, 'In game', FALSE, 'Each Phial reloaded increases the damage dealt. This effect stacks and lasts until the hunt ends.', 'Conditional', 'on certain events', NULL, NULL, NULL),
  ('29010', 'Wyvern Severance', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When  hits, each hit landed by the previous  increases the damage of this hit by 12%. If you have Synergy, consumes 1 Synergy stack to further increase this hit''s damage by 100%.', 29010, 'In game', FALSE, 'When Dragonbreaker Slash hits, each hit of the previous Flame Dance increases the damage of this hit. If you have Synergy, consumes 1 stack of Synergy to further increase this damage bonus.', 'Conditional', 'when using a specific move; PostReceiveDamageAsAttackerByAbilityTag; after a specific move', NULL, NULL, NULL),
  ('29030', 'Critical Assault', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Before entering Critical Mode, each time you gain 1 stack of Synergy, ultimate cooldown is reduced by 3s. Upon entering Critical Mode, consumes all Synergy, with each stack increasing damage dealt during Critical Mode by 6%.', 29030, 'In game', FALSE, 'Before entering Critical Mode, each stack of Synergy gained reduces ultimate cooldown. Upon entering Critical Mode, consumes all Synergy to increase damage dealt during this mode, with the increase scaling with the number of stacks consumed.', 'Conditional', 'PostBuffApplied', NULL, NULL, NULL),
  ('29051', 'Storm Rising', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Each time you become airborne, if you have Synergy, consumes 1 stack of Synergy to increase attack by 10% for 30s, up to 5 stacks.', 29051, 'In game', FALSE, 'Each time you become Airborne, if you have Synergy, consume 1 stack of Synergy to temporarily increase attack. This effect can stack.', 'Conditional', 'when using a skill/ultimate', NULL, NULL, NULL),
  ('29070', 'Resonant Scythe', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_09.png', 'Whenever you perform  at the max charge level, if you have Synergy, consumes 1 stack of Synergy. Each hit of  reduces the cooldown of Squadmate Skill by 0.25s and increases damage dealt by 48%.', 29070, 'In game', FALSE, 'When releasing Swift Volley at the maximum Charge Level, if you have Synergy, consumes 1 stack of Synergy to increase this skill''s damage. Each hit of the enhanced skill reduces the cooldown of the squad''s Squadmate Skill.', 'Conditional', 'when using a specific move, on hit', NULL, 'specific ammo; needs stacks', 6),
  ('29090', 'Chain Burst', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'After  hits, deals 6 instances of delayed explosion damage, If you have Synergy, consumes 1 stack of Synergy to increase the number of delayed explosions to 10.', 29090, 'In game', FALSE, 'When Aerial Blast hits, it deals delayed explosion damage multiple times. If cast with Synergy, consumes 1 stack of Synergy to increase the number of delayed explosions.', 'Conditional', 'when using a specific move', NULL, NULL, NULL),
  ('29111', 'United Resolve', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When  hits, consumes all Synergy, converting every 3 stacks into 1 stack of Battle Spirit, and increase the damage dealt by the next  by 60%.', 29111, 'In game', FALSE, 'When Earthrend Finisher hits, if Synergy reaches the required stacks for conversion, consumes all Synergy to convert it proportionally into Battle Spirit and increase the damage of this skill''s next use.', 'Conditional', 'on hit', NULL, 'needs stacks', NULL),
  ('29131', 'Aerial Concerto', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'Increases the maximum number of Echo Arrows that can exist by 2. When performing  or , if you have Synergy, consumes 1 Synergy stack to fire 2 additional Echo Arrows and increase damage dealt by 20% for 15s, up to 3 stacks.', 29131, 'In game', FALSE, 'Increases the maximum number of Echo Arrows that can exist simultaneously. When casting Triple Lutz, if you have Synergy, consumes 1 stack to shoot an additional Echo Arrow and temporarily increase damage dealt. The damage bonus can stack.', 'Conditional', 'when using a specific move', NULL, NULL, NULL),
  ('29150', 'Blazing Resolve', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When stamina falls below 45, if you have Synergy, consumes 1 stack of Synergy to restore 50 stamina.
For every 50 stamina consumed, increase fire attack by 4% for 20s, up to 10 stacks.', 29150, 'In game', FALSE, 'When stamina is low, having Synergy consumes 1 stack of Synergy and restores stamina. When stamina consumption conditions are met, temporarily increases fire attack. This effect stacks.', 'Conditional', 'when a gauge changes', NULL, 'stamina condition', NULL),
  ('29170', 'Vital Surge', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'During Violet Plume Burst, each time  is performed, if you have Synergy, consumes 1 stack of Synergy to increase the entire squad''s attack by 3% for 15s, up to 5 stacks.', 29170, 'In game', FALSE, 'During Violet Plume Burst, each time Enhanced Catalyst Burst is performed, if you have Synergy, consume 1 stack to temporarily increase the squad''s attack. This effect stacks.', 'Conditional', 'when using a specific move', NULL, NULL, NULL),
  ('29191', 'Piercing Will', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When you have Synergy, damage dealt by  increases by 20%. When you have 2 or more stacks of Synergy, performing  consumes all Synergy, additionally dealing 3 instances of rupture.', 29191, 'In game', FALSE, 'When you have Synergy, the damage dealt by Piercing Thrust is increased. When Synergy reaches the required stacks, unleashing this skill consumes all Synergy and additionally inflicts rupture.', 'Conditional', 'on hit', NULL, NULL, NULL),
  ('29210', 'Relentless Pursuit', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the final hit of  strikes a destroyed part, if you have Synergy, consumes all Synergy to deal an additional 2 instances of rupture damage per stack.', 29210, 'In game', FALSE, 'When the final hit of Demon Mode: Enhanced Chain Slash: Bone Piercer hits a broken part, if you have Synergy, consumes all Synergy. For each stack consumed, deals additional rupture damage.', 'Conditional', NULL, 'condition only in the description (not readable from the buff data)', NULL, NULL),
  ('29230', 'Crimson Flurry', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When performing , if you have Synergy, consumes 1 Synergy stack to increase the  speed for this cast by 15%. If you have 3 or more Synergy stacks, consumes all Synergy stacks to double the  speed for this cast and increasing damage dealt by 30% instead.', 29230, 'In game', FALSE, 'When using Archdemon Mode: Crimson Fang Slash, if you have Synergy, consumes 1 stack to increase the skill''s speed. When Synergy reaches the required stacks, consumes all Synergy instead, doubling the skill''s speed and increasing damage.', 'Conditional', 'on hit', NULL, NULL, NULL),
  ('29251', 'Heavensplitter', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', '''s damage dealt is increased by 20%. If you have Synergy, consumes 1 stack of Synergy to prevent this  from suffering stagger and interruption from attacks and trigger Ferocity, while increasing part break efficiency by 30%.', 29251, 'In game', FALSE, 'Steam Skyrender deals increased damage. When unleashing this skill, if you have Synergy, consumes 1 stack of Synergy to prevent this skill from suffering stagger and interruption from attacks and trigger Ferocity, while increasing part break efficiency.', 'Conditional', 'when using a specific move, when hit during super armor; PreAffinityByAbilityTag', NULL, 'needs stacks', 2.5),
  ('29270', 'Undaunted', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When taking damage while charging or releasing , increases your attack by 10%, up to 3 stacks, lasting until ''s release ends. If you have Synergy, then while continuing to charge after  is fully charged, consumes 1 Synergy stack every 0.5s to trigger an additional instance of powerful damage, up to 3 times.', 29270, 'In game', FALSE, 'Taking damage while charging or releasing Fortifying Slash increases attack. This effect stacks and lasts until the skill ends. When continuing to charge after reaching full charge, having Synergy periodically consumes 1 stack of Synergy to accumulate extra damage. Extra damage is dealt upon landing a valid hit, with a limited number of accumulations.', 'Conditional', 'after taking damage', NULL, NULL, NULL),
  ('29290', 'To the Fullest', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'In the Feasting state, when the Spirit Gauge is full, grants 1 stack of damage bonus every 0.3s. Each stack increases damage dealt by 10%, stacking up to 4 times and lasting for 4s. Upon reaching 4 stacks, if you have at least 2 Synergy stacks, consumes 2 stacks of Synergy when unleashing Piercing Flavors to increase its damage by 60%.', 29290, 'In game', FALSE, 'While in the Feasting state, when the Spirit Gauge is full, periodically gain a stackable, short-term damage bonus. When fully stacked and Synergy reaches the required stacks, increases the damage of the next Piercing Flavors and consumes 2 stacks of Synergy on hit.', 'Conditional', 'when using a specific move; after a specific move', NULL, NULL, NULL),
  ('29310', 'Endless Feast', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_18.png', 'When performing , if you have Synergy, consumes all Synergy, dealing an additional 1 instances of damage for each stack consumed.', 29310, 'In game', FALSE, 'When unleashing Grand Performance, if you have Synergy, all Synergy is consumed. The more stacks consumed, the more additional hits of damage are dealt.', 'Conditional', 'PreBeginAbilityByTag', NULL, 'needs stacks', NULL),
  ('29330', 'Final Bloom', 'Weapon-specific', 1, 1, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'When the third hit of Moment of Insight lands, if you have 2 or more Synergy stacks, consumes 2 Synergy stacks to deal rupture damage 1 additional times. When the third hit of Great Moment of Insight lands, deals rupture damage 1 more times.', 29330, 'In game', FALSE, 'When Synergy reaches the required stacks, the third attack of Moment of Insight or Great Moment of Insight consumes 2 stacks of Synergy and deals additional rupture damage on hit. Great Moment of Insight triggers rupture more times.', 'Conditional', 'when using a specific move', NULL, 'needs stacks', NULL),
  ('9900011', 'Attack', 'Hunt (General)', 1, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Attack +{SkillB_One_10081_01}.', 990001, 'Debug – not used by any item (unfinished text)', TRUE, 'Increases the Adventurer''s attack.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900012', 'Attack', 'Hunt (General)', 2, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Attack +{SkillB_One_10081_01}.', 990001, 'Debug – not used by any item (unfinished text)', TRUE, 'Increases the Adventurer''s attack.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900013', 'Attack', 'Hunt (General)', 3, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Attack +{SkillB_One_10081_01}.', 990001, 'Debug – not used by any item (unfinished text)', TRUE, 'Increases the Adventurer''s attack.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900014', 'Attack', 'Hunt (General)', 4, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Attack +{SkillB_One_10081_01}.', 990001, 'Debug – not used by any item (unfinished text)', TRUE, 'Increases the Adventurer''s attack.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900015', 'Attack', 'Hunt (General)', 5, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Attack +{SkillB_One_10081_01}.', 990001, 'Debug – not used by any item (unfinished text)', TRUE, 'Increases the Adventurer''s attack.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900016', 'Attack', 'Hunt (General)', 6, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Attack +{SkillB_One_10081_01}.', 990001, 'Debug – not used by any item (unfinished text)', TRUE, 'Increases the Adventurer''s attack.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900017', 'Attack', 'Hunt (General)', 7, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_20.png', 'Attack +{SkillB_One_10081_01}.', 990001, 'Debug – not used by any item (unfinished text)', TRUE, 'Increases the Adventurer''s attack.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900021', 'Defense Up', 'Attributes', 1, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Defense +5.', 990002, 'Debug – not used by any item', TRUE, 'Increases defense.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900022', 'Defense Up', 'Attributes', 2, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Defense +10.', 990002, 'Debug – not used by any item', TRUE, 'Increases defense.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900023', 'Defense Up', 'Attributes', 3, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Defense +15.', 990002, 'Debug – not used by any item', TRUE, 'Increases defense.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900024', 'Defense Up', 'Attributes', 4, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Defense +20.', 990002, 'Debug – not used by any item', TRUE, 'Increases defense.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900025', 'Defense Up', 'Attributes', 5, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Defense +25.', 990002, 'Debug – not used by any item', TRUE, 'Increases defense.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900026', 'Defense Up', 'Attributes', 6, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Defense +30.', 990002, 'Debug – not used by any item', TRUE, 'Increases defense.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL),
  ('9900027', 'Defense Up', 'Attributes', 7, 7, FALSE, '/images/skills/ItemIcon/ItemIcon_RGArmor_04.png', 'Defense +35.', 990002, 'Debug – not used by any item', TRUE, 'Increases defense.', NULL, NULL, 'not in the buff data (shared placeholder buff)', NULL, NULL)
ON CONFLICT (id) DO NOTHING;

UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Attack +{SkillB_One_10081_01}' THEN 'Attack +{SkillB_One_10081_01}.' ELSE description END,
    updated_at = now()
  WHERE id = '10081';  -- Attack Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Attack +{SkillB_One_10081_01}' THEN 'Attack +{SkillB_One_10081_01}.' ELSE description END,
    updated_at = now()
  WHERE id = '10082';  -- Attack Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Attack +{SkillB_One_10081_01}' THEN 'Attack +{SkillB_One_10081_01}.' ELSE description END,
    updated_at = now()
  WHERE id = '10083';  -- Attack Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Attack +{SkillB_One_10081_01}' THEN 'Attack +{SkillB_One_10081_01}.' ELSE description END,
    updated_at = now()
  WHERE id = '10084';  -- Attack Lv4: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Attack +{SkillB_One_10081_01}' THEN 'Attack +{SkillB_One_10081_01}.' ELSE description END,
    updated_at = now()
  WHERE id = '10085';  -- Attack Lv5: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Attack +{SkillB_One_10081_01}' THEN 'Attack +{SkillB_One_10081_01}.' ELSE description END,
    updated_at = now()
  WHERE id = '10086';  -- Attack Lv6: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Attack +{SkillB_One_10081_01}' THEN 'Attack +{SkillB_One_10081_01}.' ELSE description END,
    updated_at = now()
  WHERE id = '10087';  -- Attack Lv7: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Defense +5' THEN 'Defense +5.' ELSE description END,
    updated_at = now()
  WHERE id = '10091';  -- Defense Up Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Defense +10' THEN 'Defense +10.' ELSE description END,
    updated_at = now()
  WHERE id = '10092';  -- Defense Up Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Defense +15' THEN 'Defense +15.' ELSE description END,
    updated_at = now()
  WHERE id = '10093';  -- Defense Up Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Defense +20' THEN 'Defense +20.' ELSE description END,
    updated_at = now()
  WHERE id = '10094';  -- Defense Up Lv4: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Defense +25' THEN 'Defense +25.' ELSE description END,
    updated_at = now()
  WHERE id = '10095';  -- Defense Up Lv5: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Defense +30' THEN 'Defense +30.' ELSE description END,
    updated_at = now()
  WHERE id = '10096';  -- Defense Up Lv6: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Defense +35' THEN 'Defense +35.' ELSE description END,
    updated_at = now()
  WHERE id = '10097';  -- Defense Up Lv7: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Each faint increases damage by x1.1 and defense by +10.' THEN 'Each faint increases damage by 1.1x and defense by +10.' ELSE description END,
    duration_s = CASE WHEN duration_s IS NOT DISTINCT FROM '60' THEN 900 ELSE duration_s END,
    updated_at = now()
  WHERE id = '11071';  -- Adversity Lv1: description, duration_s
UPDATE public.skills SET
    duration_s = CASE WHEN duration_s IS NOT DISTINCT FROM NULL THEN 90 ELSE duration_s END,
    updated_at = now()
  WHERE id = '11101';  -- Battle Spirit Lv1: duration_s
UPDATE public.skills SET
    duration_s = CASE WHEN duration_s IS NOT DISTINCT FROM NULL THEN 90 ELSE duration_s END,
    updated_at = now()
  WHERE id = '11102';  -- Battle Spirit Lv2: duration_s
UPDATE public.skills SET
    duration_s = CASE WHEN duration_s IS NOT DISTINCT FROM NULL THEN 90 ELSE duration_s END,
    updated_at = now()
  WHERE id = '11103';  -- Battle Spirit Lv3: duration_s
UPDATE public.skills SET
    duration_s = CASE WHEN duration_s IS NOT DISTINCT FROM NULL THEN 90 ELSE duration_s END,
    updated_at = now()
  WHERE id = '11104';  -- Battle Spirit Lv4: duration_s
UPDATE public.skills SET
    duration_s = CASE WHEN duration_s IS NOT DISTINCT FROM NULL THEN 90 ELSE duration_s END,
    updated_at = now()
  WHERE id = '11105';  -- Battle Spirit Lv5: duration_s
UPDATE public.skills SET
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after drawing the weapon, on hit; after a specific move, on hit' THEN 'after drawing the weapon, on hit; when using a specific move, on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '12071';  -- Flash Draw Lv1: trigger
UPDATE public.skills SET
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after drawing the weapon, on hit; after a specific move, on hit' THEN 'after drawing the weapon, on hit; when using a specific move, on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '12072';  -- Flash Draw Lv2: trigger
UPDATE public.skills SET
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after drawing the weapon, on hit; after a specific move, on hit' THEN 'after drawing the weapon, on hit; when using a specific move, on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '12073';  -- Flash Draw Lv3: trigger
UPDATE public.skills SET
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after drawing the weapon, on hit; after a specific move, on hit' THEN 'after drawing the weapon, on hit; when using a specific move, on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '12074';  -- Flash Draw Lv4: trigger
UPDATE public.skills SET
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after drawing the weapon, on hit; after a specific move, on hit' THEN 'after drawing the weapon, on hit; when using a specific move, on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '12075';  -- Flash Draw Lv5: trigger
UPDATE public.skills SET
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after drawing the weapon, on hit; after a specific move, on hit' THEN 'after drawing the weapon, on hit; when using a specific move, on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '12076';  -- Flash Draw Lv6: trigger
UPDATE public.skills SET
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after drawing the weapon, on hit; after a specific move, on hit' THEN 'after drawing the weapon, on hit; when using a specific move, on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '12077';  -- Flash Draw Lv7: trigger
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'When attacking weak points, affinity +4%.' THEN 'When attacking a weaker part, affinity +4%.' ELSE description END,
    updated_at = now()
  WHERE id = '12101';  -- Weakspot Exploit Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'When attacking weak points, affinity +8%.' THEN 'When attacking a weaker part, affinity +8%.' ELSE description END,
    updated_at = now()
  WHERE id = '12102';  -- Weakspot Exploit Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'When attacking weak points, affinity +14%.' THEN 'When attacking a weaker part, affinity +14%.' ELSE description END,
    updated_at = now()
  WHERE id = '12103';  -- Weakspot Exploit Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Part damage x1.1.' THEN 'Part damage 1.1x.' ELSE description END,
    updated_at = now()
  WHERE id = '12111';  -- Breaker Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Part damage x1.2.' THEN 'Part damage 1.2x.' ELSE description END,
    updated_at = now()
  WHERE id = '12112';  -- Breaker Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Part damage x1.3.' THEN 'Part damage 1.3x.' ELSE description END,
    updated_at = now()
  WHERE id = '12113';  -- Breaker Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After activation, damage +4% for 30s.' THEN 'Upon activation, damage +4% for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '12131';  -- Offensive Defense Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After activation, damage +8% for 30s.' THEN 'Upon activation, damage +8% for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '12132';  -- Offensive Defense Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After activation, damage +12% for 30s.' THEN 'Upon activation, damage +12% for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '12133';  -- Offensive Defense Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After activation, damage +16% for 30s.' THEN 'Upon activation, damage +16% for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '12134';  -- Offensive Defense Lv4: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After activation, damage +20% for 30s.' THEN 'Upon activation, damage +20% for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '12135';  -- Offensive Defense Lv5: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After activation, damage +24% for 30s.' THEN 'Upon activation, damage +24% for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '12136';  -- Offensive Defense Lv6: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Elemental attack +50. After activation, damage +31% for 30s.' THEN 'Elemental attack +50. Upon activation, damage +31% for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '12137';  -- Offensive Defense Lv7: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Poison Buildup Rate x{SkillB_One_14001_01}.' THEN 'Poison Buildup Rate {SkillB_One_14001_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14001';  -- Accelerated Poison Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Poison Buildup Rate x{SkillB_One_14001_01}.' THEN 'Poison Buildup Rate {SkillB_One_14001_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14002';  -- Accelerated Poison Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Poison Buildup Rate x{SkillB_One_14001_01}.' THEN 'Poison Buildup Rate {SkillB_One_14001_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14003';  -- Accelerated Poison Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Paralysis buildup x{SkillB_One_14011_01}.' THEN 'Paralysis buildup {SkillB_One_14011_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14011';  -- Paralysis Attack Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Paralysis buildup x{SkillB_One_14011_01}.' THEN 'Paralysis buildup {SkillB_One_14011_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14012';  -- Paralysis Attack Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Paralysis buildup x{SkillB_One_14011_01}.' THEN 'Paralysis buildup {SkillB_One_14011_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14013';  -- Paralysis Attack Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Paralysis buildup x{SkillB_One_14011_01}.' THEN 'Paralysis buildup {SkillB_One_14011_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14014';  -- Paralysis Attack Lv4: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Sleep buildup x{SkillB_One_14021_01}.' THEN 'Sleep buildup {SkillB_One_14021_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14021';  -- Sleep Attack Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Sleep buildup x{SkillB_One_14021_01}.' THEN 'Sleep buildup {SkillB_One_14021_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14022';  -- Sleep Attack Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Sleep buildup x{SkillB_One_14021_01}.' THEN 'Sleep buildup {SkillB_One_14021_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14023';  -- Sleep Attack Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Sleep buildup x{SkillB_One_14021_01}.' THEN 'Sleep buildup {SkillB_One_14021_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14024';  -- Sleep Attack Lv4: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Blast buildup x{SkillB_One_14031_01}.' THEN 'Blast buildup {SkillB_One_14031_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14031';  -- Blast Attack Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Blast buildup x{SkillB_One_14031_01}.' THEN 'Blast buildup {SkillB_One_14031_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14032';  -- Blast Attack Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Blast buildup x{SkillB_One_14031_01}.' THEN 'Blast buildup {SkillB_One_14031_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14033';  -- Blast Attack Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Blast buildup x{SkillB_One_14031_01}.' THEN 'Blast buildup {SkillB_One_14031_01}x.' ELSE description END,
    updated_at = now()
  WHERE id = '14034';  -- Blast Attack Lv4: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Multiplies ailment buildup x{SkillB_One_14041_01} (paralysis, poison, sleep, blast) when landing critical hits.' THEN 'Increases ailment buildup (paralysis, poison, sleep, blast) to {SkillB_One_14041_01}x when landing critical hits.' ELSE description END,
    updated_at = now()
  WHERE id = '14041';  -- Critical Status Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Multiplies ailment buildup x1.4 (paralysis, poison, sleep, blast) when landing critical hits.' THEN 'Increases ailment buildup (paralysis, poison, sleep, blast) to 1.4x when landing critical hits.' ELSE description END,
    updated_at = now()
  WHERE id = '14051';  -- True Critical Status Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Stun power +20%.' THEN 'Stun power 1.2x.' ELSE description END,
    updated_at = now()
  WHERE id = '14061';  -- Knockout King Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Stun power +30%.' THEN 'Stun power 1.3x.' ELSE description END,
    updated_at = now()
  WHERE id = '14062';  -- Knockout King Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Stun power +40%.' THEN 'Stun power 1.4x.' ELSE description END,
    updated_at = now()
  WHERE id = '14063';  -- Knockout King Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Stun power x1.5.' THEN 'Stun power 1.5x.' ELSE description END,
    updated_at = now()
  WHERE id = '14064';  -- Knockout King Lv4: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Stun power x1.6' THEN 'Stun power 1.6x.' ELSE description END,
    updated_at = now()
  WHERE id = '14065';  -- Knockout King Lv5: description
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Peril Averted' THEN 'Close Call' ELSE name END,
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, damage +3% and ailment buildup x1.05 for 30s.' THEN 'While active, increases damage by +3% and ailment buildup 1.05x for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '14171';  -- Close Call Lv1: name, description
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Peril Averted' THEN 'Close Call' ELSE name END,
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, damage +6% and ailment buildup x1.1 for 30s.' THEN 'While active, increases damage by +6% and ailment buildup 1.1x for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '14172';  -- Close Call Lv2: name, description
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Peril Averted' THEN 'Close Call' ELSE name END,
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, damage +9% and ailment buildup x1.15 for 30s.' THEN 'While active, increases damage by +9% and ailment buildup 1.15x for 30s.' ELSE description END,
    updated_at = now()
  WHERE id = '14173';  -- Close Call Lv3: name, description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Fire resistance +20.' THEN 'Fire Resistance +20 and grants immunity to fireblight.' ELSE description END,
    updated_at = now()
  WHERE id = '15083';  -- Fire Resistance Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Water resistance +20.' THEN 'Water Resistance +20 and grants immunity to waterblight.' ELSE description END,
    updated_at = now()
  WHERE id = '15093';  -- Water Resistance Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Ice resistance +20.' THEN 'Ice Resistance +20 and grants immunity to iceblight.' ELSE description END,
    updated_at = now()
  WHERE id = '15103';  -- Ice Resistance Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Thunder resistance +20.' THEN 'Thunder Resistance +20 and grants immunity to thunderblight.' ELSE description END,
    updated_at = now()
  WHERE id = '15113';  -- Thunder Resistance Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Dragon Resistance +20.' THEN 'Dragon Resistance +20 and grants immunity to dragonblight.' ELSE description END,
    updated_at = now()
  WHERE id = '15123';  -- Dragon Resistance Lv3: description
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Instinct' THEN 'All-In' ELSE name END,
    updated_at = now()
  WHERE id = '16001';  -- All-In Lv1: name
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Deterrence' THEN 'Intimidator' ELSE name END,
    updated_at = now()
  WHERE id = '19021';  -- Intimidator Lv1: name
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Deterrence' THEN 'Intimidator' ELSE name END,
    updated_at = now()
  WHERE id = '19022';  -- Intimidator Lv2: name
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Deterrence' THEN 'Intimidator' ELSE name END,
    updated_at = now()
  WHERE id = '19023';  -- Intimidator Lv3: name
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'One extra consumable insect item per gather +1.' THEN 'Increases the number of mushroom-type consumable items obtained by 1.' ELSE description END,
    updated_at = now()
  WHERE id = '19053';  -- Botanical Expert Lv3: description
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Honey Harvester' THEN 'Honey Hunter' ELSE name END,
    updated_at = now()
  WHERE id = '19071';  -- Honey Hunter Lv1: name
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Carve Master' THEN 'Carving Master' ELSE name END,
    updated_at = now()
  WHERE id = '19081';  -- Carving Master Lv1: name
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Unflinching Carver' THEN 'Carving Pro' ELSE name END,
    updated_at = now()
  WHERE id = '19082';  -- Carving Pro Lv1: name
UPDATE public.skills SET
    name = CASE WHEN name IS NOT DISTINCT FROM 'Capturing Expert' THEN 'Capture Expert' ELSE name END,
    updated_at = now()
  WHERE id = '19091';  -- Capture Expert Lv1: name
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Increases the chance of a corpse being left behind.' THEN 'Greatly increases the chances of a corpse being left behind.' ELSE description END,
    active = CASE WHEN active IS NOT DISTINCT FROM 'Conditional' THEN 'Always' ELSE active END,
    trigger_note = CASE WHEN trigger_note IS NOT DISTINCT FROM 'condition only in the description (not readable from the buff data)' THEN NULL ELSE trigger_note END,
    updated_at = now()
  WHERE id = '19102';  -- Specimen Expert Lv2: description, active, trigger_note
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Increases healing received by squad members by 25%.' THEN 'Increases healing received by squadmates by 25%.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases healing received by squad members.' THEN 'Increases healing received by squadmates.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20051';  -- Co-op: Support Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Increases healing received by squad members by 50%.' THEN 'Increases healing received by squadmates by 50%.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases healing received by squad members.' THEN 'Increases healing received by squadmates.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20052';  -- Co-op: Support Lv2: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Increases healing received by squad members by 100%.' THEN 'Increases healing received by squadmates by 100%.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases healing received by squad members.' THEN 'Increases healing received by squadmates.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20053';  -- Co-op: Support Lv3: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a rescue, increases healing received by squad members by 50% for 10s.' THEN 'After a rescue, increases healing received by squadmates by 50% for 10s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases healing received by rescued squad members. At higher levels, also grants increased defense.' THEN 'Increases healing received by rescued squadmates. At higher levels, also grants increased defense.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20171';  -- Life Coach: Inspiration Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a rescue, increases healing received by squad members by 50% for 15s.' THEN 'After a rescue, increases healing received by squadmates by 50% for 15s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases healing received by rescued squad members. At higher levels, also grants increased defense.' THEN 'Increases healing received by rescued squadmates. At higher levels, also grants increased defense.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20172';  -- Life Coach: Inspiration Lv2: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a rescue, increases healing received by squad members by 50% and defense by 50 for 20s.' THEN 'After a rescue, increases healing received by squadmates by 50% and defense by 50 for 20s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases healing received by rescued squad members. At higher levels, also grants increased defense.' THEN 'Increases healing received by rescued squadmates. At higher levels, also grants increased defense.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20173';  -- Life Coach: Inspiration Lv3: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a rescue, squad members recover 50 health.' THEN 'After a rescue, squadmates recover 50 health.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Rescued squad members automatically recover health.' THEN 'Rescued squadmates automatically recover health.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20181';  -- Life Coach: Encouragement Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a rescue, squad members recover 75 health.' THEN 'After a rescue, squadmates recover 75 health.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Rescued squad members automatically recover health.' THEN 'Rescued squadmates automatically recover health.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20182';  -- Life Coach: Encouragement Lv2: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a rescue, squad members recover 100 health.' THEN 'After a rescue, squadmates recover 100 health.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Rescued squad members automatically recover health.' THEN 'Rescued squadmates automatically recover health.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '20183';  -- Life Coach: Encouragement Lv3: description, skill_description
UPDATE public.skills SET
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reloading ammo increases damage for a set duration.' THEN 'Reloading ammo or Charge Blade phials increases damage for a set duration.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '21111';  -- Capacity Boost Lv1: skill_description
UPDATE public.skills SET
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reloading ammo increases damage for a set duration.' THEN 'Reloading ammo or Charge Blade phials increases damage for a set duration.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '21112';  -- Capacity Boost Lv2: skill_description
UPDATE public.skills SET
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reloading ammo increases damage for a set duration.' THEN 'Reloading ammo or Charge Blade phials increases damage for a set duration.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '21113';  -- Capacity Boost Lv3: skill_description
UPDATE public.skills SET
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reloading ammo increases damage for a set duration.' THEN 'Reloading ammo or Charge Blade phials increases damage for a set duration.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '21114';  -- Capacity Boost Lv4: skill_description
UPDATE public.skills SET
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reloading ammo increases damage for a set duration.' THEN 'Reloading ammo or Charge Blade phials increases damage for a set duration.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '21115';  -- Capacity Boost Lv5: skill_description
UPDATE public.skills SET
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reloading ammo increases damage for a set duration.' THEN 'Reloading ammo or Charge Blade phials increases damage for a set duration.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '21116';  -- Capacity Boost Lv6: skill_description
UPDATE public.skills SET
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reloading ammo increases damage for a set duration.' THEN 'Reloading ammo or Charge Blade phials increases damage for a set duration.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '21117';  -- Capacity Boost Lv7: skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, increases defense by 20.' THEN 'Upon activation, increases defense by 20.' ELSE description END,
    updated_at = now()
  WHERE id = '21171';  -- Grace Under Pressure Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, increases defense by 40.' THEN 'Upon activation, increases defense by 40.' ELSE description END,
    updated_at = now()
  WHERE id = '21172';  -- Grace Under Pressure Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, increases defense by 60.' THEN 'Upon activation, increases defense by 60.' ELSE description END,
    updated_at = now()
  WHERE id = '21173';  -- Grace Under Pressure Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, recovers 5 health, with a minimum interval of 3s.' THEN 'Upon activation, restores 5 health, with a minimum interval of 3s.' ELSE description END,
    updated_at = now()
  WHERE id = '21181';  -- Suppression Recovery Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, recovers 10 health, with a minimum interval of 3s.' THEN 'Upon activation, restores 10 health, with a minimum interval of 3s.' ELSE description END,
    updated_at = now()
  WHERE id = '21182';  -- Suppression Recovery Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While active, recovers 15 health, with a minimum interval of 3s.' THEN 'Upon activation, restores 15 health, with a minimum interval of 3s.' ELSE description END,
    updated_at = now()
  WHERE id = '21183';  -- Suppression Recovery Lv3: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a BH Ultimate hits a monster, squad members within 20m of it are healed for 6x the current spore level.' THEN 'After a BH Ultimate hits a monster, squadmates within 20m of it are healed for 6x the current spore level.' ELSE description END,
    updated_at = now()
  WHERE id = '60005';  -- BH Ultimate Healing - Madelyn Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a BH Ultimate is charged, squad members within 15m of it are healed for 0.5x the current spore level. The Ultimate''s charge speed also increases by 5%.' THEN 'After a BH Ultimate is charged, squadmates within 15m of it are healed for 0.5x the current spore level. The Ultimate''s charge speed also increases by 5%.' ELSE description END,
    updated_at = now()
  WHERE id = '60006';  -- BH Ultimate Energy Recovery - Madelyn Lv1: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After breaking a part on a radiant monster, the character gains 1 spirit gauge level and increases damage by 12% for 30s. Active in select high-difficulty challenges.' THEN 'After breaking a part on a radiant monster, the character gains 1 Spirit Gauge Level and increases damage by 12% for 30s. Active in select high-difficulty challenges.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'After breaking a part on a radiant monster, the character gains 1 spirit gauge level and increases damage by 12% for 30s. Active in select high-difficulty challenges.' THEN 'After breaking a part on a radiant monster, the character gains 1 Spirit Gauge Level and increases damage by 12% for 30s. Active in select high-difficulty challenges.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '900004';  -- Spirit Break Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)' THEN 'When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases affinity when dealing combo damage to radiant monsters for the rest of the hunt. (Season 0 only)' THEN 'Increases affinity when dealing combo damage to Radiant monsters. Lasts until the hunt ends.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025101';  -- Dual Blades Mastery Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Each stack of this weapon''s affinity boost increases damage dealt to radiant monsters by 0.5%. (Season 0 only)' THEN 'Each stack of this weapon''s affinity increases the damage dealt to Radiant monsters by 0.5%.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Each stack of this weapon''s affinity boost increases damage dealt to radiant monsters. (Season 0 only)' THEN 'Each stack of this weapon''s affinity increases the damage dealt to Radiant monsters.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025106';  -- Demonic Fang Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a successful perfect evade or parry, Demon Gauge consumption speed is reduced by 10% and damage dealt to Radiant monsters is increased by 8.25% for 20s. (Season 0 only)' THEN 'After a successful Perfect Evade or Parry, reduces the Demon Gauge consumption rate by 10% and increases the damage dealt to Radiant monsters by 8.25% for 20s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reduces demon gauge consumption rate and increases damage dealt to radiant monsters after a successful Perfect Evade or Parry. (Season 0 only)' THEN 'After a successful Perfect Evade or Parry, reduces the Demon Gauge consumption rate and increases the damage dealt to Radiant monsters.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025112';  -- Demon Counter Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)' THEN 'When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters; each spirit gauge level gained increases damage dealt by an additional amount for the rest of the hunt. (Season 0 only)' THEN 'Increases the damage dealt to Radiant monsters. Each time the Spirit Gauge level increases, additionally increases the damage dealt until the hunt ends.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025301';  -- Long Sword Mastery Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Consuming 1 Spirit Gauge level increases damage dealt to radiant monsters by 9% for 10s. (Season 0 only)' THEN 'Consuming 1 Spirit Gauge level increases the damage dealt to Radiant monsters by 9% for 10s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters after consuming a spirit gauge level. (Season 0 only)' THEN 'Consuming a Spirit Gauge level increases the damage dealt to Radiant monsters.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025306';  -- Spirit Edge Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After breaking a part on a radiant monster, the character gains 1 spirit gauge level and increases damage by 12% for 30s. (Season 0 only)' THEN 'Breaking a part on Radiant monsters increases the Spirit Gauge level by 1 and the damage dealt by 12% for 30s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Breaking a part on a radiant monster gains a spirit gauge level and increases damage. (Season 0 only)' THEN 'Breaking a part on Radiant monsters increases the Spirit Gauge level by 1 and increases the damage dealt.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025312';  -- Spirit Break Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Gains Unwavering and reduces damage taken by an additional 15% for 10s when the Spirit Gauge becomes red. Active in select high-difficulty challenges.' THEN 'Gains Unwavering and reduces damage taken by an additional 15% for 10s when the Spirit Gauge Level is red. Active in select high-difficulty challenges.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Gains Unwavering and reduces damage take when the Spirit Gauge becomes red.' THEN 'Gains Unwavering and further reduces damage taken when the Spirit Gauge Level is red.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025320';  -- Scarlet Demon Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Gains Unwavering and reduces damage taken by an additional 30% for 10s when the Spirit Gauge becomes red. Active in select high-difficulty challenges.' THEN 'Gains Unwavering and reduces damage taken by an additional 30% for 10s when the Spirit Gauge Level is red. Active in select high-difficulty challenges.' ELSE description END,
    updated_at = now()
  WHERE id = '8025321';  -- Scarlet Demon Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)' THEN 'When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters; increases the boost further after unleashing the ultimate. (Season 0 only)' THEN 'Additionally increases the damage dealt to Radiant monsters and additionally increases the damage dealt after unleashing the Ultimate.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025501';  -- Heavy Bowgun Mastery Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Hitting a radiant monster''s weak point increases damage by 9% for 15s. (Season 0 only)' THEN 'Hitting Radiant monsters'' weak points increases the damage dealt by 9% for 15s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage after hitting a radiant monster''s weak point. (Season 0 only)' THEN 'Hitting Radiant monsters'' weak points increases the damage dealt.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025506';  -- Weakspot Lock Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'When the 3rd round in the bowgun''s magazine lands, damage dealt to radiant monsters increases by 2% for the rest of the hunt, up to 8 stacks. (Season 0 only)' THEN 'When the 3rd round in the bowgun''s magazine lands, increases the damage dealt to Radiant monsters by 2%. Stacks up to 8 times and lasts until the hunt ends.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters when the 3rd round in the bowgun''s magazine lands for the rest of the hunt. (Season 0 only)' THEN 'When the 3rd round in the bowgun''s magazine lands, increases the damage dealt to Radiant monsters until the hunt ends.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025512';  -- Third Power Shot Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Reduces damage taken by an additional 8% for you and all squad members after unleashing the ultimate. Active in select high-difficulty challenges.' THEN 'Reduces damage taken by an additional 8% for you and all squadmates after unleashing the ultimate. Active in select high-difficulty challenges.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'After using the Ultimate, further reduces damage taken by an additional amount for you and all squad members. Active in select high-difficulty challenges.' THEN 'After using the Ultimate, further reduces damage taken by an additional amount for you and all squadmates. Active in select high-difficulty challenges.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025520';  -- Tempest Protection Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Reduces damage taken by an additional 16% for you and all squad members after unleashing the ultimate. Active in select high-difficulty challenges.' THEN 'Reduces damage taken by an additional 16% for you and all squadmates after unleashing the ultimate. Active in select high-difficulty challenges.' ELSE description END,
    updated_at = now()
  WHERE id = '8025521';  -- Tempest Protection Lv2: description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill''s Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)' THEN 'When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters; when a skill''s charge reaches optimal timing, draw weapon attacks against radiant monsters gain increased affinity. (Season 0 only)' THEN 'Increases the damage dealt to Radiant monsters. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025701';  -- Great Sword Mastery Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Landing hits at different Charge levels (Yellow/Orange) increases damage dealt to radiant monsters by 7.5%/10.5% for 20s. (Season 0 only)' THEN 'Landing hits at different charge levels (Yellow/Orange) increases the damage dealt to Radiant monsters by 7.5%/10.5% for 20s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Landing hits at different charge levels (yellow/orange) increases damage dealt to radiant monsters. (Season 0 only)' THEN 'Landing hits at different charge levels (Yellow/Orange) increases the damage dealt to Radiant monsters.' ELSE skill_description END,
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after dealing damage, on hit' THEN 'on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '8025706';  -- Wind-up Slash Lv1: description, skill_description, trigger
UPDATE public.skills SET
    trigger = CASE WHEN trigger IS NOT DISTINCT FROM 'after dealing damage, on hit' THEN 'on hit' ELSE trigger END,
    updated_at = now()
  WHERE id = '8025707';  -- Wind-up Slash Lv2: trigger
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters by 9% for 20s after unleashing the ultimate. (Season 0 only)' THEN 'After unleashing the Ultimate, increases the damage dealt to Radiant monsters by 9% for 20s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters after unleashing the ultimate. (Season 0 only)' THEN 'After unleashing the Ultimate, increases the damage dealt to Radiant monsters.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025715';  -- Ultimate Aftershock Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members'' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)' THEN 'When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates'' Ultimate Charge Rate by 6%.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Reduces stamina consumption in hunts, increases damage dealt to radiant monsters, and increases squad members'' ultimate charge efficiency while affected by an ultimate. (Season 0 only)' THEN 'Additionally reduces stamina consumption in combat and additionally increases the damage dealt to Radiant monsters. While affected by the Ultimate, increases squadmates'' Ultimate Charge Rate.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025901';  -- Lance Mastery Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Increases damage by 10.5% for 20s after a charged skill hits a radiant monster. (Season 0 only)' THEN 'Increases the damage dealt by 10.5% for 20s after hitting Radiant monsters with charged skills.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt after a charged skill hits a radiant monster. (Season 0 only)' THEN 'Increases the damage dealt after hitting Radiant monsters with charged skills.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025906';  -- Charged Suppression Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Perfect Guard increases damage dealt to radiant monsters by 10.5% for 15s. (Season 0 only)' THEN 'A successful Perfect Guard increases the damage dealt to Radiant monsters by 10.5% for 15s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters after a successful perfect guard. (Season 0 only)' THEN 'A successful Perfect Guard increases the damage dealt to Radiant monsters.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8025912';  -- Perfect Phalanx Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)' THEN 'When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters; consuming energy further increases damage dealt to radiant monsters for the rest of the hunt. (Season 0 only)' THEN 'Increases the damage dealt to Radiant monsters. Consuming Energy additionally increases the damage dealt to Radiant monsters until the hunt ends.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026101';  -- Bow Mastery Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM '20% chance to increase damage by 0.9% after hitting radiant monsters. Stacks up to 10 times and lasts until the hunt ends. (Season 0 only)' THEN '20% chance to increase the damage dealt by 0.9% after hitting Radiant monsters. Stacks up to 10 times and lasts until the hunt ends.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Hitting a radiant monster has a chance to increase damage for the rest of the hunt. (Season 0 only)' THEN 'Hitting Radiant monsters has a chance to increase the damage dealt until the hunt ends.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026106';  -- Chain Blitz Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After hitting a radiant monster''s weak point, energy gain efficiency increases by 7.5%, and damage increases by 7.5% for 10s. (Season 0 only)' THEN 'Hitting Radiant monsters'' weak points increases Energy gain efficiency by 7.5% and the damage dealt by 7.5% for 10s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Hitting a radiant monster''s weak point increases energy gain efficiency and damage. (Season 0 only)' THEN 'Hitting Radiant monsters'' weak points increases Energy gain efficiency and the damage dealt.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026112';  -- Weakspot Reload Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster''s head deals an additional 3% damage and increases stun buildup. (Season 0 only)' THEN 'When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters; hitting a radiant monster''s head deals additional damage and increases stun buildup. (Season 0 only)' THEN 'Increases the damage dealt to Radiant monsters. Hitting the heads of Radiant monsters additionally increases the damage dealt and stun buildup.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026301';  -- Hammer Mastery Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Increases damage by 9% for 20s after hitting a radiant monster at the perfect charge timing. (Season 0 only)' THEN 'Increases the damage dealt by 9% for 20s after hitting Radiant monsters at the perfect charge timing.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Hitting a radiant monster at the perfect charge timing increases damage. (Season 0 only)' THEN 'Increases the damage dealt after hitting Radiant monsters at the perfect charge timing.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026306';  -- Massive Impact Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After stunning a radiant monster, damage increases by 12% for 30s. (Season 0 only)' THEN 'Stunning Radiant monsters increases the damage dealt by 12% for 30s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage after stunning a radiant monster. (Season 0 only)' THEN 'Stunning Radiant monsters increases the damage dealt.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026312';  -- Earthshatter Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'While this weapon is equipped, damage dealt to radiant monsters increases by 8%. After building up Phial Energy, damage dealt to radiant monsters increases by an additional 12% for 8s. (Season 0 only)' THEN 'When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Accumulating Phial Energy increases the damage dealt to Radiant monsters by an additional 12% for 8s.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters; building up Phial Energy further increases damage dealt to radiant monsters. (Season 0 only)' THEN 'Increases the damage dealt to Radiant monsters. Accumulating Phial Energy additionally increases the damage dealt to Radiant monsters.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026501';  -- Charge Blade Mastery Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'After a successful Parry or Guard, damage dealt to radiant monsters increases by 9% for 20s; in Sword Mode, Sword Energy charge speed increases by 7.5%. (Season 0 only)' THEN 'After a successful Parry or Guard, increases the damage dealt to Radiant monsters by 9% for 20s. Increases Sword Energy charge speed by 7.5% in Sword Mode.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Increases damage dealt to radiant monsters after a successful parry or guard; increases Sword Energy gain rate in sword mode. (Season 0 only)' THEN 'After a successful Parry or Guard, increases the damage dealt to Radiant monsters. Increases Sword Energy charge speed in Sword Mode.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026506';  -- Guardian Strike Lv1: description, skill_description
UPDATE public.skills SET
    description = CASE WHEN description IS NOT DISTINCT FROM 'Spending all phials at once increases damage against radiant monsters by 9% and accumulates 2 phials. (Season 0 only)' THEN 'Spending all Phials at once increases the damage dealt to Radiant monsters by 9% and accumulates 2 Phials.' ELSE description END,
    skill_description = CASE WHEN skill_description IS NOT DISTINCT FROM 'Spending all phials at once increases damage dealt to radiant monsters and accumulates some phials. (Season 0 only)' THEN 'Spending all Phials at once increases the damage dealt to Radiant monsters and accumulates some Phials.' ELSE skill_description END,
    updated_at = now()
  WHERE id = '8026512';  -- Torrential Blitz Lv1: description, skill_description

COMMIT;
