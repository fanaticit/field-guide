-- Default view of the Challenges page.
-- A hunter can focus one project (challenge_projects.is_focus) OR the Visage hunt priority list;
-- the focus is what /challenges opens with when no project or challenge is named in the link.
--   challenges_focus_view = 'visage_hunt'  → open the Visage Cards tab in the Hunt priority view
--   NULL                                   → no view focus (a focus project, if any, opens instead)

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS challenges_focus_view text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_challenges_focus_view_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_challenges_focus_view_check
  CHECK (challenges_focus_view IS NULL OR challenges_focus_view IN ('visage_hunt'));

COMMENT ON COLUMN public.profiles.challenges_focus_view IS
  'Challenges page default view: visage_hunt = Visage hunt priority list. NULL = none (focus project, if any).';
