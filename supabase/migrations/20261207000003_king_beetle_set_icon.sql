-- ============================================================
-- Migration: 20261207000003 — King Beetle set icon
--
-- The King Beetle set isn't linked to a monster, so it had no set icon.
-- Use the Vespoid small-monster icon for it.
-- ============================================================

UPDATE public.armour_pieces
SET set_icon = '/images/monsters/MonsterIcon_Vespoid.png'
WHERE set_name = 'King Beetle Set';
