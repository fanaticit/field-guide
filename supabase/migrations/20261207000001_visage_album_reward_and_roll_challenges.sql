-- ============================================================
-- Migration: 20261207000001 — Visage Album Lv 25 reward + Visage roll challenges
--
-- 1. profiles.visage_album_lv25_at
--    When the hunter confirmed they reached level 25 of the in-game Visage Album
--    Collection. Claiming it adds one Superior copy of every card to their collection
--    (done by the app); this column stops the copies being added twice.
--
-- 2. Visage roll challenges (challenge_type 'visage_roll')
--    A hunter who already owns a Superior card can hunt for a new Superior copy with
--    the base effects they want, e.g. Radiant Odogaron with 2x Affinity.
--      roll_visage_id : the card (kept apart from visage_id, which is the "find this
--                       card in a higher rarity" challenge and is unique per card + ink)
--      roll_effects   : the base effects wanted, one per base slot,
--                       e.g. {Affinity,Affinity} or {Affinity,"Ultimate Charge Rate"}
--      ink_type       : the ink of the copy wanted (existing column)
--    Level: current_rarity 0 = still looking, 1 = rolled (max_rarity 1).
-- ============================================================

BEGIN;

-- 1. Album reward marker
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS visage_album_lv25_at TIMESTAMPTZ;

-- 2. Roll challenges
ALTER TABLE public.hunter_challenges
  ADD COLUMN IF NOT EXISTS roll_visage_id TEXT REFERENCES public.visages(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS roll_effects   TEXT[];

ALTER TABLE public.hunter_challenges DROP CONSTRAINT IF EXISTS hunter_challenges_challenge_type_check;
ALTER TABLE public.hunter_challenges ADD CONSTRAINT hunter_challenges_challenge_type_check
  CHECK (challenge_type IN ('armour_piece', 'weapon', 'visage_set', 'visage_roll', 'adventurer', 'buddy', 'full_build', 'monster', 'meal'));

CREATE INDEX IF NOT EXISTS idx_hunter_challenges_roll_visage
  ON public.hunter_challenges(roll_visage_id);

-- One open roll challenge per card + ink (change its effects instead of adding another)
CREATE UNIQUE INDEX IF NOT EXISTS uq_hunter_challenge_open_visage_roll
  ON public.hunter_challenges(user_id, roll_visage_id, ink_type)
  WHERE roll_visage_id IS NOT NULL AND status IN ('crafting', 'upgrading');

COMMIT;
