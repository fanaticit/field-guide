-- ─────────────────────────────────────────────────────────────
-- Visage slots 2–5 become "ink + points", step 2 of 2.
--
-- RUN THIS AFTER THE NEW CODE IS DEPLOYED (and 20261222000003 has run).
-- Drops the trigger that kept the ink + points columns filled for the old code,
-- then removes the cards from slots 2–5 of every Visage Set and planner build.
-- (No backup is kept, as agreed.)
-- ─────────────────────────────────────────────────────────────

drop trigger if exists mho_visage_builds_fill_support_slots on public.mho_visage_builds;
drop trigger if exists mho_builds_fill_support_slots on public.mho_builds;
drop function if exists public.mho_fill_support_slots();
drop function if exists public.mho_saved_ink(text, text);

-- Converting isn't an edit: keep each set's and build's "last updated" as it is
alter table public.mho_visage_builds disable trigger mho_visage_builds_updated_at;
alter table public.mho_builds disable trigger mho_builds_updated_at;

update public.mho_visage_builds
   set visage_2_id = null, visage_3_id = null, visage_4_id = null, visage_5_id = null
 where visage_2_id is not null or visage_3_id is not null or visage_4_id is not null or visage_5_id is not null;

update public.mho_builds
   set visage_2_id = null, visage_3_id = null, visage_4_id = null, visage_5_id = null
 where visage_2_id is not null or visage_3_id is not null or visage_4_id is not null or visage_5_id is not null;

alter table public.mho_visage_builds enable trigger mho_visage_builds_updated_at;
alter table public.mho_builds enable trigger mho_builds_updated_at;
