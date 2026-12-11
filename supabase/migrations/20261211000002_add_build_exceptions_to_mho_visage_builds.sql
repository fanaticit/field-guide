-- ============================================================
-- Migration: 20261211000002 — Add build_exceptions to mho_visage_builds
-- Stores optional build rule exceptions for Visage Sets
-- (e.g. ["hunting_master_1"] for Proof of Mastery — Hunting Master I)
-- ============================================================

ALTER TABLE public.mho_visage_builds
  ADD COLUMN IF NOT EXISTS build_exceptions JSONB DEFAULT '[]'::jsonb;
