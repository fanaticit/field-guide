-- ============================================================
-- Migration: 20261218000001 — My Cards: Superior only, and video updates
-- 1. Only Superior cards are saved, so user_visage_cards.quality goes (databases
--    that got the first version of 20261217000001 still have it; every row is
--    'superior').
-- 2. update_user_visage_cards(): the "Update from a video" import removes,
--    re-locks and adds one ink's cards in a single transaction.
-- ============================================================

ALTER TABLE public.user_visage_cards DROP COLUMN IF EXISTS quality;

-- ── Update one ink from a video, all or nothing ─────────────
-- The video import removes, re-locks and adds cards in one go: if anything fails
-- (e.g. the 150 limit) nothing changes. Runs as the caller, so the RLS on user_visage_cards applies.
--   p_insert = [{ "visage_id", "ink_type", "level", "base", "slots", "is_locked" }, …]
CREATE OR REPLACE FUNCTION public.update_user_visage_cards(
  p_remove UUID[] DEFAULT '{}',
  p_lock   UUID[] DEFAULT '{}',
  p_unlock UUID[] DEFAULT '{}',
  p_insert JSONB  DEFAULT '[]'::jsonb
)
RETURNS INT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  added INT;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Sign in to save cards.';
  END IF;

  DELETE FROM public.user_visage_cards WHERE user_id = uid AND id = ANY (p_remove);
  UPDATE public.user_visage_cards SET is_locked = true  WHERE user_id = uid AND id = ANY (p_lock);
  UPDATE public.user_visage_cards SET is_locked = false WHERE user_id = uid AND id = ANY (p_unlock);

  INSERT INTO public.user_visage_cards (user_id, visage_id, ink_type, level, base, slots, is_locked)
  SELECT uid,
         c->>'visage_id',
         c->>'ink_type',
         GREATEST(1, LEAST(20, COALESCE((c->>'level')::int, 1)))::smallint,
         COALESCE(c->'base', '[]'::jsonb),
         COALESCE(c->'slots', '[]'::jsonb),
         COALESCE((c->>'is_locked')::boolean, false)
  FROM jsonb_array_elements(p_insert) AS c;
  GET DIAGNOSTICS added = ROW_COUNT;
  RETURN added;
END;
$$;

REVOKE ALL ON FUNCTION public.update_user_visage_cards(UUID[], UUID[], UUID[], JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_user_visage_cards(UUID[], UUID[], UUID[], JSONB) TO authenticated;
