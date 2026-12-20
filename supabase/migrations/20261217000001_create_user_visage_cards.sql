-- ============================================================
-- Migration: 20261217000001 — user_visage_cards ("My Cards")
-- Each row is ONE copy of a Superior Visage card a hunter owns, with its rolls:
-- level, base effects (by tier) and resketch slots (by value).
-- Only Superior cards are saved (Superior+ isn't in the game yet; add a
-- quality column when it is), so no quality is stored.
-- Saved from the Compare page; signed-in hunters only (guests compare on
-- their device). Up to 150 cards per hunter (raise MAX_CARDS below later).
--
--   base  = [{ "effect": "Affinity", "tier": 4 }, …]          (0–2 entries)
--   slots = [{ "effect": "Fire Attack", "value": 120 }, …]    (0–5 entries)
--   tier may be null when a scan could not tell the tier.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.user_visage_cards (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  visage_id   TEXT        NOT NULL REFERENCES public.visages(id) ON DELETE CASCADE,
  ink_type    TEXT        NOT NULL,
  level       SMALLINT    NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 20),
  base        JSONB       NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(base) = 'array' AND jsonb_array_length(base) <= 2),
  slots       JSONB       NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(slots) = 'array' AND jsonb_array_length(slots) <= 5),
  is_locked   BOOLEAN     NOT NULL DEFAULT false,
  notes       TEXT        CHECK (notes IS NULL OR char_length(notes) <= 500),
  -- The Visage Set this copy is used in (one of the hunter's own builds)
  build_id    UUID        REFERENCES public.mho_visage_builds(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_visage_cards_user_id ON public.user_visage_cards(user_id);
CREATE INDEX IF NOT EXISTS idx_user_visage_cards_build_id ON public.user_visage_cards(build_id);

CREATE TRIGGER user_visage_cards_updated_at
  BEFORE UPDATE ON public.user_visage_cards
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ── 150 cards per hunter ────────────────────────────────────
CREATE OR REPLACE FUNCTION public.user_visage_cards_enforce_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  max_cards CONSTANT INT := 150;
BEGIN
  IF (SELECT count(*) FROM public.user_visage_cards WHERE user_id = NEW.user_id) >= max_cards THEN
    RAISE EXCEPTION 'visage_card_limit: you can save up to % cards', max_cards
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER user_visage_cards_limit
  BEFORE INSERT ON public.user_visage_cards
  FOR EACH ROW EXECUTE FUNCTION public.user_visage_cards_enforce_limit();

-- ── Row Level Security: hunters only see and change their own cards ──
ALTER TABLE public.user_visage_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_visage_cards_select_own"
  ON public.user_visage_cards FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_visage_cards_insert_own"
  ON public.user_visage_cards FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_visage_cards_update_own"
  ON public.user_visage_cards FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_visage_cards_delete_own"
  ON public.user_visage_cards FOR DELETE
  USING (auth.uid() = user_id);
