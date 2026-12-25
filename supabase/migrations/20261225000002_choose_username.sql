-- ============================================================
-- Migration: 20261225000002 — choose a username when registering
--   * New accounts get the username typed in the registration form.
--     Without one (Google sign-in) it is still the start of the email.
--   * If the name is taken, a short suffix is added. Until now registering
--     failed when two emails started the same (sam@gmail.com, sam@outlook.com).
--   * Usernames that differ only in capitals count as the same name.
-- Existing accounts are not changed. Safe to re-run.
-- ============================================================

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_key ON public.profiles (lower(username));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  chosen TEXT := btrim(NEW.raw_user_meta_data ->> 'username');
  base   TEXT;
  name   TEXT;
BEGIN
  -- The form checks the full rules (src/lib/username.ts); this is the safety net
  IF char_length(chosen) BETWEEN 3 AND 24 AND chosen !~ '[@[:space:]]' THEN
    base := chosen;
  ELSE
    base := coalesce(nullif(left(split_part(NEW.email, '@', 1), 24), ''), 'hunter');
  END IF;

  name := base;
  WHILE EXISTS (SELECT 1 FROM public.profiles p WHERE lower(p.username) = lower(name)) LOOP
    name := left(base, 19) || '-' || substr(md5(random()::text), 1, 4);
  END LOOP;

  INSERT INTO public.profiles (id, username, display_name, avatar_url, equipment_gender)
  VALUES (
    NEW.id,
    name,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url',
    CASE
      WHEN NEW.raw_user_meta_data ->> 'equipment_gender' IN ('male', 'female')
        THEN NEW.raw_user_meta_data ->> 'equipment_gender'
      ELSE 'male'
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

COMMIT;
