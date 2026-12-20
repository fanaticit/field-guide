-- ============================================================
-- Migration: 20261219000001 — saving a card to My Cards updates the Visage Collection
-- Every card in My Cards is Superior, so saving one (from Check my Card, the Compare
-- page or a video) marks that card and ink as Superior in user_visage_collection,
-- with at least as many copies as My Cards holds (1–5, 5 = 5+).
-- Removing a card from My Cards never lowers the collection: Superior stays unlocked.
-- Runs as the hunter (SECURITY INVOKER), so the collection's own RLS applies.
-- ============================================================

CREATE OR REPLACE FUNCTION public.user_visage_cards_update_collection()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  ink TEXT := CASE WHEN lower(NEW.ink_type) = 'fire' THEN 'flames' ELSE lower(NEW.ink_type) END;
  copies INT;
BEGIN
  SELECT count(*) INTO copies
  FROM public.user_visage_cards
  WHERE user_id = NEW.user_id AND visage_id = NEW.visage_id AND lower(ink_type) IN (ink, lower(NEW.ink_type));

  INSERT INTO public.user_visage_collection (user_id, visage_id, ink_type, rarity, quantity)
  VALUES (NEW.user_id, NEW.visage_id, ink, 'superior', LEAST(5, GREATEST(1, copies)))
  ON CONFLICT (user_id, visage_id, ink_type) DO UPDATE
    SET rarity = 'superior',
        -- copies only count from Superior up; a lower rarity's count is replaced
        quantity = CASE
          WHEN public.user_visage_collection.rarity = 'superior'
            THEN GREATEST(public.user_visage_collection.quantity, EXCLUDED.quantity)
          ELSE EXCLUDED.quantity
        END,
        updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_visage_cards_collection ON public.user_visage_cards;
CREATE TRIGGER user_visage_cards_collection
  AFTER INSERT OR UPDATE OF visage_id, ink_type ON public.user_visage_cards
  FOR EACH ROW EXECUTE FUNCTION public.user_visage_cards_update_collection();

-- ── Cards saved before this migration ───────────────────────
INSERT INTO public.user_visage_collection (user_id, visage_id, ink_type, rarity, quantity)
SELECT c.user_id,
       c.visage_id,
       CASE WHEN lower(c.ink_type) = 'fire' THEN 'flames' ELSE lower(c.ink_type) END,
       'superior',
       LEAST(5, count(*))
FROM public.user_visage_cards c
GROUP BY 1, 2, 3
ON CONFLICT (user_id, visage_id, ink_type) DO UPDATE
  SET rarity = 'superior',
      quantity = CASE
        WHEN public.user_visage_collection.rarity = 'superior'
          THEN GREATEST(public.user_visage_collection.quantity, EXCLUDED.quantity)
        ELSE EXCLUDED.quantity
      END,
      updated_at = now();
