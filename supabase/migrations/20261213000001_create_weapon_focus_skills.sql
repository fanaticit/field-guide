-- ============================================================
-- Migration: 20261213000001 — weapon focus skills
--
-- Which armour skills suit each weapon type. The armour page's
-- "Weapon focus" menu reads this: picking a weapon adds these skills
-- to Auto Build, after the skills the hunter chose themselves.
--   * skill_id is the skill's level-1 row (the key the armour page uses).
--   * sort_order sets the priority between a weapon's skills (low first).
--   * note is an optional line shown in the menu, e.g. why it fits.
-- Everyone can read; only admins can change (Admin → Weapon Focus).
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.weapon_focus_skills (
  weapon_type_id TEXT        NOT NULL REFERENCES public.weapon_types(id) ON DELETE CASCADE,
  skill_id       TEXT        NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  sort_order     INT         NOT NULL DEFAULT 0,
  note           TEXT        CHECK (note IS NULL OR char_length(note) <= 300),
  is_active      BOOLEAN     NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (weapon_type_id, skill_id)
);
CREATE INDEX IF NOT EXISTS idx_weapon_focus_skills_skill ON public.weapon_focus_skills(skill_id);

ALTER TABLE public.weapon_focus_skills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "weapon_focus_skills_select_all" ON public.weapon_focus_skills;
CREATE POLICY "weapon_focus_skills_select_all" ON public.weapon_focus_skills FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "weapon_focus_skills_insert_admin" ON public.weapon_focus_skills;
CREATE POLICY "weapon_focus_skills_insert_admin" ON public.weapon_focus_skills FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));

DROP POLICY IF EXISTS "weapon_focus_skills_update_admin" ON public.weapon_focus_skills;
CREATE POLICY "weapon_focus_skills_update_admin" ON public.weapon_focus_skills FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));

DROP POLICY IF EXISTS "weapon_focus_skills_delete_admin" ON public.weapon_focus_skills;
CREATE POLICY "weapon_focus_skills_delete_admin" ON public.weapon_focus_skills FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));

CREATE OR REPLACE FUNCTION public.touch_weapon_focus_skills()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_weapon_focus_skills_touch ON public.weapon_focus_skills;
CREATE TRIGGER trg_weapon_focus_skills_touch BEFORE UPDATE ON public.weapon_focus_skills
  FOR EACH ROW EXECUTE FUNCTION public.touch_weapon_focus_skills();

-- Starting list (skill ids are the level-1 rows).
INSERT INTO public.weapon_focus_skills (weapon_type_id, skill_id, sort_order, note) VALUES
  ('great_sword',  '21121', 1, 'Staggering or breaking a part with a Great Sword raises damage.'),
  ('great_sword',  '21001', 2, 'Charged slashes trigger it.'),
  ('great_sword',  '12071', 3, 'Rewards draw attacks.'),
  ('long_sword',   '21041', 1, 'Raising the Spirit Gauge triggers it.'),
  ('long_sword',   '20061', 2, 'Rewards Perfect Evades and Parries.'),
  ('dual_blades',  '21051', 1, 'Raises damage in Demon Mode.'),
  ('dual_blades',  '20851', 2, 'Fast hits keep it active.'),
  ('dual_blades',  '20061', 3, 'Rewards Perfect Evades and Parries.'),
  ('hammer',       '21141', 1, 'Building stun with a blunt weapon triggers it.'),
  ('hammer',       '21001', 2, 'Charged blunt attacks trigger it.'),
  ('hammer',       '12071', 3, 'Rewards draw attacks.'),
  ('lance',        '21131', 1, 'Hitting the same part with a Lance triggers it.'),
  ('lance',        '12131', 2, 'Perfect Guards raise damage.'),
  ('lance',        '10121', 3, 'Makes guarding cheaper and steadier.'),
  ('lance',        '12181', 4, 'Guard attacks you normally cannot block.'),
  ('charge_blade', '21191', 1, 'Transforming the weapon triggers it.'),
  ('charge_blade', '12131', 2, 'Perfect Guards raise damage.'),
  ('charge_blade', '10121', 3, 'Makes guarding cheaper and steadier.'),
  ('bow',          '16131', 1, 'Raises Bow Skill 1, 2 and 3 damage.'),
  ('bow',          '21081', 2, 'Holding a charge level raises damage.'),
  ('bow',          '16011', 3, 'Arrows reach full power sooner.'),
  ('heavy_bowgun', '21151', 1, 'Raises Normal, Spread and Pierce ammo damage.'),
  ('heavy_bowgun', '21111', 2, 'Reloading raises damage.'),
  ('heavy_bowgun', '16011', 3, 'Shots reach full power sooner.')
ON CONFLICT (weapon_type_id, skill_id) DO NOTHING;

COMMIT;
