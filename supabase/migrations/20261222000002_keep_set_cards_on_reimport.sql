-- ─────────────────────────────────────────────────────────────
-- Keep cards in their sets when an ink is read in again from a video.
--
-- 1. update_user_visage_cards() gains p_update: a card read again with new level or
--    resketch slots (same card, ink and base effects, which never change) is updated
--    in place, so it keeps its id, notes and the sets it's in. Before, it was removed
--    and added as a new card, which emptied its slot in every set.
-- 2. Removing a card from My Cards no longer empties its slot in the active set straight
--    away (Build Set shows the slot as missing and offers to match it again).
-- ─────────────────────────────────────────────────────────────

drop trigger if exists user_visage_cards_unassign on public.user_visage_cards;
drop function if exists public.user_visage_cards_unassign();

-- The new p_update argument means a new signature: drop the old one so calls aren't ambiguous
drop function if exists public.update_user_visage_cards(uuid[], uuid[], uuid[], jsonb);

--   p_insert = [{ "visage_id", "ink_type", "level", "base", "slots", "is_locked" }, …]
--   p_update = [{ "id", "level", "slots", "is_locked" }, …]
create or replace function public.update_user_visage_cards(
  p_remove uuid[] default '{}',
  p_lock   uuid[] default '{}',
  p_unlock uuid[] default '{}',
  p_insert jsonb  default '[]'::jsonb,
  p_update jsonb  default '[]'::jsonb
)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  added int;
begin
  if uid is null then
    raise exception 'Sign in to save cards.';
  end if;

  delete from public.user_visage_cards where user_id = uid and id = any (p_remove);
  update public.user_visage_cards set is_locked = true  where user_id = uid and id = any (p_lock);
  update public.user_visage_cards set is_locked = false where user_id = uid and id = any (p_unlock);

  -- Same copy, new level / resketch slots: update it where it is
  update public.user_visage_cards c
     set level = greatest(1, least(20, coalesce((u->>'level')::int, c.level)))::smallint,
         slots = coalesce(u->'slots', c.slots),
         is_locked = coalesce((u->>'is_locked')::boolean, c.is_locked)
    from jsonb_array_elements(p_update) as u
   where c.user_id = uid
     and c.id = (u->>'id')::uuid;

  insert into public.user_visage_cards (user_id, visage_id, ink_type, level, base, slots, is_locked)
  select uid,
         c->>'visage_id',
         c->>'ink_type',
         greatest(1, least(20, coalesce((c->>'level')::int, 1)))::smallint,
         coalesce(c->'base', '[]'::jsonb),
         coalesce(c->'slots', '[]'::jsonb),
         coalesce((c->>'is_locked')::boolean, false)
    from jsonb_array_elements(p_insert) as c;
  get diagnostics added = row_count;
  return added;
end;
$$;

revoke all on function public.update_user_visage_cards(uuid[], uuid[], uuid[], jsonb, jsonb) from public, anon;
grant execute on function public.update_user_visage_cards(uuid[], uuid[], uuid[], jsonb, jsonb) to authenticated;
