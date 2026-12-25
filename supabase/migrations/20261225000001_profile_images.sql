-- ============================================================
-- Migration: 20261225000001 — profile images
-- Hunters add an image of their in-game Profile screen (/settings).
--   * profiles.profile_image_at: when it was last saved (NULL = none).
--     The image's address comes from the user id, so nothing else is stored.
--   * "profiles" storage bucket: <user id>/card and <user id>/icon only,
--     so each hunter has at most two small files.
-- Safe to re-run. Existing rows, buckets and policies are not changed.
-- ============================================================

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS profile_image_at TIMESTAMPTZ;

COMMENT ON COLUMN public.profiles.profile_image_at IS
  'When the profile image was last saved (NULL = none). Files: storage bucket "profiles", <id>/card and <id>/icon.';

-- Public: anyone can open an image by its address. WebP / JPEG up to 512 KB (no SVG, which can hold scripts).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('profiles', 'profiles', TRUE, 524288, ARRAY['image/webp', 'image/jpeg'])
ON CONFLICT (id) DO NOTHING;

-- Hunters manage only their own two files. Replacing a file needs SELECT, INSERT and UPDATE.
DROP POLICY IF EXISTS "Own Profile Images Select" ON storage.objects;
CREATE POLICY "Own Profile Images Select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'profiles' AND name IN ((SELECT auth.uid())::text || '/card', (SELECT auth.uid())::text || '/icon'));

DROP POLICY IF EXISTS "Own Profile Images Insert" ON storage.objects;
CREATE POLICY "Own Profile Images Insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'profiles' AND name IN ((SELECT auth.uid())::text || '/card', (SELECT auth.uid())::text || '/icon'));

DROP POLICY IF EXISTS "Own Profile Images Update" ON storage.objects;
CREATE POLICY "Own Profile Images Update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'profiles' AND name IN ((SELECT auth.uid())::text || '/card', (SELECT auth.uid())::text || '/icon'))
  WITH CHECK (bucket_id = 'profiles' AND name IN ((SELECT auth.uid())::text || '/card', (SELECT auth.uid())::text || '/icon'));

DROP POLICY IF EXISTS "Own Profile Images Delete" ON storage.objects;
CREATE POLICY "Own Profile Images Delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'profiles' AND name IN ((SELECT auth.uid())::text || '/card', (SELECT auth.uid())::text || '/icon'));

-- Admins can find and delete unsuitable images (Supabase dashboard or a later admin page).
DROP POLICY IF EXISTS "Admin Profile Images Select" ON storage.objects;
CREATE POLICY "Admin Profile Images Select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'profiles' AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'));

DROP POLICY IF EXISTS "Admin Profile Images Delete" ON storage.objects;
CREATE POLICY "Admin Profile Images Delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'profiles' AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'));

COMMIT;
