-- ─────────────────────────────────────────────────────────────
-- Visage slots 2–5 become "ink + points" (Visage Sets and Build Planner builds), step 1 of 2.
--
-- The Core slot keeps its card (its core effect matters). Slots 2–5 only need a card
-- of the right ink and point cost, so they store just that.
-- (Matching My Cards copies into a set's slots still uses real cards:
-- mho_visage_builds.matched_card_ids is not touched.)
--
--   mho_visage_builds: + visage_N_points (2–5); ink types already stored
--   mho_builds:        + core_ink_type, visage_N_ink_type and visage_N_points (2–5)
--                      (inks were only kept in a "<!-- inks:{…} -->" note in the description)
--
-- SAFE TO RUN BEFORE THE NEW CODE IS DEPLOYED: this step only ADDS and FILLS columns.
-- The cards in slots 2–5 (visage_N_id) are left in place, so the site that is live now
-- works as before. While the old code is still live, a trigger keeps the new columns
-- filled whenever it saves a card into slots 2–5.
--
-- Step 2 (20261222000004_support_slots_drop_cards.sql) removes the cards from slots 2–5
-- and drops the trigger: run it after the new code is deployed.
-- ─────────────────────────────────────────────────────────────

-- Converting isn't an edit: keep each set's and build's "last updated" as it is
alter table public.mho_visage_builds disable trigger mho_visage_builds_updated_at;
alter table public.mho_builds disable trigger mho_builds_updated_at;

-- ── Visage Sets ─────────────────────────────────────────────
alter table public.mho_visage_builds
  add column if not exists visage_2_points smallint check (visage_2_points between 1 and 12),
  add column if not exists visage_3_points smallint check (visage_3_points between 1 and 12),
  add column if not exists visage_4_points smallint check (visage_4_points between 1 and 12),
  add column if not exists visage_5_points smallint check (visage_5_points between 1 and 12);

update public.mho_visage_builds b set
  visage_2_points = coalesce(b.visage_2_points, (select v.points from public.visages v where v.id = b.visage_2_id)),
  visage_3_points = coalesce(b.visage_3_points, (select v.points from public.visages v where v.id = b.visage_3_id)),
  visage_4_points = coalesce(b.visage_4_points, (select v.points from public.visages v where v.id = b.visage_4_id)),
  visage_5_points = coalesce(b.visage_5_points, (select v.points from public.visages v where v.id = b.visage_5_id)),
  visage_2_ink_type = coalesce(b.visage_2_ink_type, (select v.ink_types[1] from public.visages v where v.id = b.visage_2_id)),
  visage_3_ink_type = coalesce(b.visage_3_ink_type, (select v.ink_types[1] from public.visages v where v.id = b.visage_3_id)),
  visage_4_ink_type = coalesce(b.visage_4_ink_type, (select v.ink_types[1] from public.visages v where v.id = b.visage_4_id)),
  visage_5_ink_type = coalesce(b.visage_5_ink_type, (select v.ink_types[1] from public.visages v where v.id = b.visage_5_id)),
  core_ink_type = coalesce(b.core_ink_type, (select v.ink_types[1] from public.visages v where v.id = b.core_visage_id))
where b.visage_2_id is not null or b.visage_3_id is not null or b.visage_4_id is not null
   or b.visage_5_id is not null or (b.core_visage_id is not null and b.core_ink_type is null);

-- ── Build Planner builds ────────────────────────────────────
alter table public.mho_builds
  add column if not exists core_ink_type text,
  add column if not exists visage_2_ink_type text,
  add column if not exists visage_3_ink_type text,
  add column if not exists visage_4_ink_type text,
  add column if not exists visage_5_ink_type text,
  add column if not exists visage_2_points smallint check (visage_2_points between 1 and 12),
  add column if not exists visage_3_points smallint check (visage_3_points between 1 and 12),
  add column if not exists visage_4_points smallint check (visage_4_points between 1 and 12),
  add column if not exists visage_5_points smallint check (visage_5_points between 1 and 12);

-- The inks the planner saves in the description: <!-- inks:{"core":"flames","2":"frost",…} -->
-- (kept until step 2: the trigger below reads it too)
create or replace function public.mho_saved_ink(p_description text, p_slot text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  j jsonb;
begin
  j := substring(p_description from '<!-- inks:(.*?) -->')::jsonb;
  return nullif(j ->> p_slot, '');
exception when others then
  return null;
end;
$$;

update public.mho_builds b set
  core_ink_type = coalesce(b.core_ink_type, public.mho_saved_ink(b.description, 'core'),
                           (select v.ink_types[1] from public.visages v where v.id = b.core_visage_id)),
  visage_2_ink_type = coalesce(b.visage_2_ink_type, public.mho_saved_ink(b.description, '2'),
                               (select v.ink_types[1] from public.visages v where v.id = b.visage_2_id)),
  visage_3_ink_type = coalesce(b.visage_3_ink_type, public.mho_saved_ink(b.description, '3'),
                               (select v.ink_types[1] from public.visages v where v.id = b.visage_3_id)),
  visage_4_ink_type = coalesce(b.visage_4_ink_type, public.mho_saved_ink(b.description, '4'),
                               (select v.ink_types[1] from public.visages v where v.id = b.visage_4_id)),
  visage_5_ink_type = coalesce(b.visage_5_ink_type, public.mho_saved_ink(b.description, '5'),
                               (select v.ink_types[1] from public.visages v where v.id = b.visage_5_id)),
  visage_2_points = coalesce(b.visage_2_points, (select v.points from public.visages v where v.id = b.visage_2_id)),
  visage_3_points = coalesce(b.visage_3_points, (select v.points from public.visages v where v.id = b.visage_3_id)),
  visage_4_points = coalesce(b.visage_4_points, (select v.points from public.visages v where v.id = b.visage_4_id)),
  visage_5_points = coalesce(b.visage_5_points, (select v.points from public.visages v where v.id = b.visage_5_id))
where b.core_visage_id is not null or b.visage_2_id is not null or b.visage_3_id is not null
   or b.visage_4_id is not null or b.visage_5_id is not null;

-- An ink kept for an empty slot means nothing
update public.mho_builds set visage_2_ink_type = null where visage_2_points is null and visage_2_ink_type is not null;
update public.mho_builds set visage_3_ink_type = null where visage_3_points is null and visage_3_ink_type is not null;
update public.mho_builds set visage_4_ink_type = null where visage_4_points is null and visage_4_ink_type is not null;
update public.mho_builds set visage_5_ink_type = null where visage_5_points is null and visage_5_ink_type is not null;
update public.mho_builds set core_ink_type = null where core_visage_id is null and core_ink_type is not null;

alter table public.mho_visage_builds enable trigger mho_visage_builds_updated_at;
alter table public.mho_builds enable trigger mho_builds_updated_at;

-- ── Until step 2: keep the new columns filled when the OLD code saves ──
-- The old code saves cards in slots 2–5 (visage_N_id) and never writes visage_N_points.
-- The new code never writes a card in slots 2–5, so this only ever acts on old-code saves.
-- (Planner builds: the old code keeps every slot's ink in the description note, the Core's too.)
create or replace function public.mho_fill_support_slots()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  j jsonb := to_jsonb(new);
  is_planner boolean := tg_table_name = 'mho_builds';
  n int;
  vid text;
  v record;
  core_card record;
begin
  for n in 2..5 loop
    vid := j ->> ('visage_' || n || '_id');
    if vid is not null then
      select points, ink_types into v from visages where id = vid;
      if found then
        j := j || jsonb_build_object(
          'visage_' || n || '_points', v.points,
          'visage_' || n || '_ink_type', coalesce(
            case when is_planner then mho_saved_ink(j ->> 'description', n::text) end,
            case when is_planner then null else j ->> ('visage_' || n || '_ink_type') end,
            v.ink_types[1]));
      end if;
    end if;
  end loop;

  if is_planner and (j ->> 'core_visage_id') is not null then
    select ink_types into core_card from visages where id = j ->> 'core_visage_id';
    j := j || jsonb_build_object('core_ink_type', coalesce(
      mho_saved_ink(j ->> 'description', 'core'),
      j ->> 'core_ink_type',
      core_card.ink_types[1]));
  end if;

  new := jsonb_populate_record(new, j);
  return new;
end;
$$;

drop trigger if exists mho_visage_builds_fill_support_slots on public.mho_visage_builds;
create trigger mho_visage_builds_fill_support_slots
  before insert or update on public.mho_visage_builds
  for each row execute function public.mho_fill_support_slots();

drop trigger if exists mho_builds_fill_support_slots on public.mho_builds;
create trigger mho_builds_fill_support_slots
  before insert or update on public.mho_builds
  for each row execute function public.mho_fill_support_slots();
