-- ============================================================
-- Migration: 20261217000010 — Offset small monster sort_order by +100
-- Ensures all small monsters always sort at the bottom after large
-- monsters (including newly added monsters). Safe to re-run.
-- ============================================================

BEGIN;

UPDATE public.monsters
SET
  sort_order = COALESCE(sort_order, 0) + 100,
  updated_at = now()
WHERE tier = 'small'
  AND COALESCE(sort_order, 0) < 100;

COMMIT;
