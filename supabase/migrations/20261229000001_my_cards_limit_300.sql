-- ============================================================
-- Migration: 20261229000001 — My Cards: up to 300 cards per hunter
-- Raises the limit set in 20261217000001 (150). The site's MY_CARDS_LIMIT
-- (src/hooks/useMyVisageCards.ts) must match.
-- ============================================================

CREATE OR REPLACE FUNCTION public.user_visage_cards_enforce_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  max_cards CONSTANT INT := 300;
BEGIN
  IF (SELECT count(*) FROM public.user_visage_cards WHERE user_id = NEW.user_id) >= max_cards THEN
    RAISE EXCEPTION 'visage_card_limit: you can save up to % cards', max_cards
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
