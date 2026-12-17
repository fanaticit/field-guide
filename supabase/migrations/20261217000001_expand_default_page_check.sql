-- ============================================================
-- Migration: 20261217000001 — Expand profiles_default_page_check
-- Allows newly added startup pages (updates, visage-check,
-- monsters, meals, spoilers) to be saved on public.profiles.
-- ============================================================

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_default_page_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_default_page_check
  CHECK (default_page IN (
    'field-guide', 'home', 'updates', 'spoilers',
    'armory', 'build-planner', 'armour',
    'gallery', 'visage-check', 'check-card', 'visage-set', 'visage-builder', 'visage-collection',
    'challenges', 'adventurers', 'buddies', 'monsters', 'weapons', 'meals',
    'objectives',
    'admin', 'settings', 'profile',
    'community-hub', 'investigation-notes'
  ));
