-- ─────────────────────────────────────────────────────────────
-- Active Visage sets: one card, one active set.
--
-- A hunter can have any number of personal sets ("plans"), and mark one set per
-- adventurer as that adventurer's ACTIVE set. A My Cards copy can be matched in
-- only one active set; plan sets can still use any copy.
--
--   mho_visage_builds.is_active        the adventurer's active set (personal sets only)
--   user_visage_cards.build_id         the active set this copy is in (null: none)
--
-- build_id is kept in step with the active sets' matched_card_ids by triggers, so a
-- copy can't be in two active sets even when edited from two devices: saving an
-- active set that uses a copy from another active set moves it (the app asks first).
-- build_id can't be set directly any more.
-- ─────────────────────────────────────────────────────────────

alter table public.mho_visage_builds
  add column if not exists is_active boolean not null default false;

-- One active set per adventurer per hunter
create unique index if not exists mho_visage_builds_one_active_per_adventurer
  on public.mho_visage_builds (author_id, target_adventurer_id)
  where is_active;

-- build_id was a free "which set is this card in" note; nothing uses it yet (0 rows)
update public.user_visage_cards set build_id = null where build_id is not null;

-- Remove one card from a set's matched_card_ids (null when nothing is left)
create or replace function public.visage_matched_without(p_matched jsonb, p_card_id uuid)
returns jsonb
language sql
immutable
as $$
  select nullif(
    coalesce(
      (select jsonb_object_agg(e.key, e.value)
         from jsonb_each(coalesce(p_matched, '{}'::jsonb)) as e(key, value)
        where e.value #>> '{}' is distinct from p_card_id::text),
      '{}'::jsonb),
    '{}'::jsonb);
$$;

-- An active set must be a personal set with an adventurer (and the only active one for it)
create or replace function public.mho_visage_builds_check_active()
returns trigger
language plpgsql
as $$
begin
  if new.is_active and (new.is_published or new.target_adventurer_id is null) then
    new.is_active := false;
  elsif new.is_active
    and tg_op = 'UPDATE'
    and new.target_adventurer_id is distinct from old.target_adventurer_id
    and exists (
      select 1 from public.mho_visage_builds o
       where o.author_id = new.author_id
         and o.target_adventurer_id = new.target_adventurer_id
         and o.is_active
         and o.id <> new.id
    ) then
    -- Moved to an adventurer who already has an active set: this one becomes a plan
    new.is_active := false;
  end if;
  return new;
end;
$$;

drop trigger if exists mho_visage_builds_check_active on public.mho_visage_builds;
create trigger mho_visage_builds_check_active
  before insert or update on public.mho_visage_builds
  for each row execute function public.mho_visage_builds_check_active();

-- Keep user_visage_cards.build_id in step with the active sets
create or replace function public.mho_visage_builds_sync_cards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
  r record;
begin
  -- Changes made by this trigger itself (taking a card out of another set) don't run it again
  if pg_trigger_depth() > 1 then
    return new;
  end if;

  if new.is_active then
    select coalesce(array_agg(distinct e.value::uuid), '{}')
      into v_ids
      from jsonb_each_text(coalesce(new.matched_card_ids, '{}'::jsonb)) as e(key, value)
     where e.value ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

    -- Cards no longer in this set are free again
    update public.user_visage_cards
       set build_id = null
     where build_id = new.id
       and not (id = any (v_ids));

    -- Cards that were in another of this hunter's active sets move here
    for r in
      select c.id as card_id, c.build_id as other_id
        from public.user_visage_cards c
       where c.id = any (v_ids)
         and c.user_id = new.author_id
         and c.build_id is not null
         and c.build_id <> new.id
    loop
      update public.mho_visage_builds b
         set matched_card_ids = public.visage_matched_without(b.matched_card_ids, r.card_id)
       where b.id = r.other_id
         and b.author_id = new.author_id;
    end loop;

    update public.user_visage_cards
       set build_id = new.id
     where id = any (v_ids)
       and user_id = new.author_id
       and build_id is distinct from new.id;
  elsif tg_op = 'UPDATE' and old.is_active then
    -- No longer active (a plan again, shared, or no adventurer): its cards are free
    update public.user_visage_cards
       set build_id = null
     where build_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists mho_visage_builds_sync_cards on public.mho_visage_builds;
create trigger mho_visage_builds_sync_cards
  after insert or update of is_active, matched_card_ids, is_published, target_adventurer_id
  on public.mho_visage_builds
  for each row execute function public.mho_visage_builds_sync_cards();

-- build_id is only changed by the trigger above (not by the app directly)
create or replace function public.user_visage_cards_guard_build()
returns trigger
language plpgsql
as $$
begin
  if pg_trigger_depth() <= 1 then
    if tg_op = 'INSERT' then
      new.build_id := null;
    else
      new.build_id := old.build_id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists user_visage_cards_guard_build on public.user_visage_cards;
create trigger user_visage_cards_guard_build
  before insert or update of build_id on public.user_visage_cards
  for each row execute function public.user_visage_cards_guard_build();

-- A card removed from My Cards leaves its active set's slot empty
create or replace function public.user_visage_cards_unassign()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.build_id is not null then
    update public.mho_visage_builds
       set matched_card_ids = public.visage_matched_without(matched_card_ids, old.id)
     where id = old.build_id
       and author_id = old.user_id;
  end if;
  return old;
end;
$$;

drop trigger if exists user_visage_cards_unassign on public.user_visage_cards;
create trigger user_visage_cards_unassign
  after delete on public.user_visage_cards
  for each row execute function public.user_visage_cards_unassign();

-- Make a set its adventurer's active set (the old active set becomes a plan), or a plan again
create or replace function public.set_active_visage_build(p_build_id uuid, p_active boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.mho_visage_builds%rowtype;
begin
  select * into b
    from public.mho_visage_builds
   where id = p_build_id
     and author_id = auth.uid()
   for update;
  if not found then
    raise exception 'Set not found';
  end if;

  if p_active then
    if b.is_published then
      raise exception 'A shared Community set can''t be an active set. Use your own copy in My Sets.';
    end if;
    if b.target_adventurer_id is null then
      raise exception 'Pick the adventurer this set is for first.';
    end if;
    update public.mho_visage_builds
       set is_active = false
     where author_id = b.author_id
       and target_adventurer_id = b.target_adventurer_id
       and is_active
       and id <> b.id;
    update public.mho_visage_builds set is_active = true where id = b.id;
  else
    update public.mho_visage_builds set is_active = false where id = b.id;
  end if;
end;
$$;

revoke all on function public.set_active_visage_build(uuid, boolean) from public;
grant execute on function public.set_active_visage_build(uuid, boolean) to authenticated;
