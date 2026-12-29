-- Every English name the site shows from the reference tables.
-- SELECT only: run it in the Supabase SQL editor, copy the json_agg value and
-- save it as names.json for scripts/i18n/build_game_names.py.
select json_agg(distinct n order by n) from (
  select name n from monsters union select name from adventurers union select title from adventurers
  union select name from buddies union select name from visages union select name from skills
  union select name from adventurer_skills union select name from buddy_skills union select name from weapons
  union select max_name from weapons union select name from weapon_types union select set_name from armour_pieces
  union select name from meals union select skill_name from meals union select category from meals
  union select name from areas union select name from adventurer_gift_items union select name from adventurer_insights
  union select name from adventurer_insight_types union select name from seasonal_appearance_rewards
  union select set_name from seasonal_appearance_rewards union select item_name from visage_resketch_slots
  union select name from other_resources union select title from anonymous_requests union select region from anonymous_requests
  union select name from weapon_upgrades union select style_name from buddy_pairings union select category from skills
  -- descriptions: only those written exactly as in the game text are found
  union select description from adventurer_skills union select description from buddy_skills union select core_effect from visages
  union select core_passive from buddies union select species from buddies union select role from buddies union select tier from buddies
  union select role from adventurers union select category from adventurer_gift_items union select description from skills
) s where n is not null and n <> '';
