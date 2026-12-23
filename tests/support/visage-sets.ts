// ─────────────────────────────────────────────────────────────
// visage-sets.ts — Visage Sets (Build Set /gallery/set, the list at
// /gallery/sets) and the Build Planner (/armory/planner), as the test user.
//
// Since 21 Dec only the Core is a card; slots 2–5 are an ink and a point
// cost. pickLoadout() builds a valid set (12 points at most) from the live
// visages table, so the test keeps working when cards change.
// ─────────────────────────────────────────────────────────────
import { createClient } from '@supabase/supabase-js';
import { expect, type Locator, type Page } from '@playwright/test';
import { testClient } from './test-data';
import { testUserId } from './test-user';

export const VISAGE_POINT_CAP = 12;
const normInk = (ink: string) => (ink === 'fire' ? 'flames' : ink).toLowerCase();

export interface Loadout {
  core: { id: string; name: string; ink: string; points: number };
  /** Slots 2–5: ink + points */
  support: Record<2 | 3 | 4 | 5, { ink: string; points: number }>;
  total: number;
}

export interface Adventurer {
  id: string;
  name: string;
  weaponTypeId: string;
}

/**
 * A full, valid set from live data: a large monster's card as the Core, and four
 * support slots of the same ink, using point costs that ink really has.
 */
export async function pickLoadout(): Promise<Loadout> {
  const client = await testClient();
  const { data, error } = await client
    .from('visages')
    .select('id, name, points, ink_types, monster_type, status, is_spoiler')
    .eq('is_active', true);
  if (error) throw new Error(`Reading visages failed: ${error.message}`);
  const cards = (data ?? []).filter((v) => v.status !== 'not_in_game' && !v.is_spoiler);
  const pointsByInk = new Map<string, Set<number>>();
  for (const c of cards) {
    for (const ink of (c.ink_types as string[]) ?? []) {
      const k = normInk(ink);
      if (!pointsByInk.has(k)) pointsByInk.set(k, new Set());
      pointsByInk.get(k)!.add(c.points as number);
    }
  }
  const cores = cards
    .filter((c) => c.monster_type === 'large')
    .sort((a, b) => (b.points as number) - (a.points as number) || String(a.id).localeCompare(String(b.id)));
  for (const core of cores) {
    // Fire/Flames share a config; pick another ink so the slot markers are unambiguous
    const ink = ((core.ink_types as string[]) ?? []).map(normInk).find((i) => i !== 'flames');
    if (!ink) continue;
    const avail = [...(pointsByInk.get(ink) ?? [])].sort((a, b) => b - a);
    if (!avail.length) continue;
    const minP = Math.min(...avail);
    let left = VISAGE_POINT_CAP - (core.points as number);
    const pts: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const after = 3 - i;
      const p = avail.find((x) => x + after * minP <= left);
      if (p === undefined) break;
      pts.push(p);
      left -= p;
    }
    if (pts.length !== 4) continue;
    return {
      core: { id: core.id as string, name: core.name as string, ink, points: core.points as number },
      support: { 2: { ink, points: pts[0] }, 3: { ink, points: pts[1] }, 4: { ink, points: pts[2] }, 5: { ink, points: pts[3] } },
      total: (core.points as number) + pts.reduce((a, b) => a + b, 0),
    };
  }
  throw new Error('Could not build a valid Visage Set from the live cards.');
}

/** A playable (non-default, non-spoiler) adventurer for the set and the planner build. */
export async function pickAdventurer(): Promise<Adventurer> {
  const client = await testClient();
  const { data, error } = await client
    .from('adventurers')
    .select('id, name, is_default, is_spoiler, allowed_weapon_types')
    .eq('is_default', false)
    .order('name');
  if (error) throw new Error(`Reading adventurers failed: ${error.message}`);
  const a = (data ?? []).find((x) => !x.is_spoiler && (x.allowed_weapon_types as string[] | null)?.length);
  if (!a) throw new Error('No adventurer to test with.');
  return { id: a.id as string, name: a.name as string, weaponTypeId: (a.allowed_weapon_types as string[])[0] };
}

/** The set's slot columns (what both mho_visage_builds and mho_builds store now). */
export function loadoutColumns(l: Loadout) {
  return {
    core_visage_id: l.core.id,
    core_ink_type: l.core.ink,
    visage_2_id: null,
    visage_3_id: null,
    visage_4_id: null,
    visage_5_id: null,
    visage_2_ink_type: l.support[2].ink,
    visage_3_ink_type: l.support[3].ink,
    visage_4_ink_type: l.support[4].ink,
    visage_5_ink_type: l.support[5].ink,
    visage_2_points: l.support[2].points,
    visage_3_points: l.support[3].points,
    visage_4_points: l.support[4].points,
    visage_5_points: l.support[5].points,
  };
}

/** The same columns read back from a row, inks normalised (planner rows keep the card's own ink name). */
export function slotColumnsOf(row: Record<string, unknown>) {
  const ink = (v: unknown) => (typeof v === 'string' ? normInk(v) : v);
  return {
    core_visage_id: row.core_visage_id,
    core_ink_type: ink(row.core_ink_type),
    visage_2_id: row.visage_2_id,
    visage_3_id: row.visage_3_id,
    visage_4_id: row.visage_4_id,
    visage_5_id: row.visage_5_id,
    visage_2_ink_type: ink(row.visage_2_ink_type),
    visage_3_ink_type: ink(row.visage_3_ink_type),
    visage_4_ink_type: ink(row.visage_4_ink_type),
    visage_5_ink_type: ink(row.visage_5_ink_type),
    visage_2_points: row.visage_2_points,
    visage_3_points: row.visage_3_points,
    visage_4_points: row.visage_4_points,
    visage_5_points: row.visage_5_points,
  };
}

/** Save a personal (private) Visage Set for the test user. */
export async function seedSet(opts: { title: string; loadout: Loadout; adventurer: Adventurer; active?: boolean }): Promise<string> {
  const client = await testClient();
  const { data, error } = await client
    .from('mho_visage_builds')
    .insert({
      author_id: await testUserId(),
      title: opts.title,
      description: null,
      is_published: false,
      is_active: Boolean(opts.active),
      target_adventurer_id: opts.adventurer.id,
      total_points: opts.loadout.total,
      matched_card_ids: null,
      ...loadoutColumns(opts.loadout),
    })
    .select('id')
    .single();
  if (error) throw new Error(`Seeding a Visage Set failed: ${error.message}`);
  return (data as { id: string }).id;
}

/** Save a Build Planner build for the test user (private, no visages yet). */
export async function seedPlannerBuild(opts: { title: string; adventurer: Adventurer }): Promise<string> {
  const client = await testClient();
  const { data, error } = await client
    .from('mho_builds')
    .insert({
      author_id: await testUserId(),
      title: opts.title,
      description: null,
      adventurer_id: opts.adventurer.id,
      weapon_type_id: opts.adventurer.weaponTypeId,
      is_published: false,
    })
    .select('id')
    .single();
  if (error) throw new Error(`Seeding a planner build failed: ${error.message}`);
  return (data as { id: string }).id;
}

/** A row by id, as the test user sees it. */
export async function readRow(table: 'mho_visage_builds' | 'mho_builds', id: string): Promise<Record<string, unknown> | null> {
  const client = await testClient();
  const { data, error } = await client.from(table).select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`Reading ${table} failed: ${error.message}`);
  return data as Record<string, unknown> | null;
}

/** Whether a visitor who isn't signed in can see this set (the public, anon key). */
export async function visibleToPublic(id: string): Promise<boolean> {
  const anon = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await anon.from('mho_visage_builds').select('id').eq('id', id).maybeSingle();
  if (error) throw new Error(`Public read of mho_visage_builds failed: ${error.message}`);
  return Boolean(data);
}

// ── Pages ────────────────────────────────────────────────────

/** Open a set in Build Set and wait for it to load. */
export async function openSet(page: Page, buildId: string, title: string): Promise<void> {
  await page.goto(`/gallery/set?build=${buildId}`);
  // The title is in the title box for your own sets, or shown as text (e.g. a community set)
  await expect
    .poll(
      () =>
        page.evaluate(
          (t) =>
            [...document.querySelectorAll('input')].some((e) => e.value === t) ||
            [...document.querySelectorAll('h1, h2, h3')].some((e) => e.textContent?.trim() === t),
          title,
        ),
      { message: `Set "${title}" loaded in Build Set` },
    )
    .toBe(true);
}

/** The "Make active for X" / "Active for X" button. */
export function activeButton(page: Page): Locator {
  return page.locator('button[data-active-set]');
}

/** A set on the Visage Sets list (card or row). */
export function setOnList(page: Page, buildId: string): Locator {
  return page.locator(`[data-visage-set="${buildId}"]`);
}

/**
 * The planner shows this set: the Core card, and slots 2–5 as ink + points.
 * Works with either view: the compact "Equipped Visage Cards" summary or the full slots.
 */
export async function expectPlannerShows(page: Page, l: Loadout): Promise<void> {
  const core = page
    .getByTitle(`Core: ${l.core.name} (${l.core.points} pts)`)
    .or(page.locator('[data-visage-slot="core"]').getByText(l.core.name, { exact: true }))
    .or(page.locator('[data-visage-slot="core"]').getByAltText(l.core.name));
  await expect(core.first(), `Core: ${l.core.name}`).toBeVisible();
  for (const slot of [2, 3, 4, 5] as const) {
    const { ink, points } = l.support[slot];
    await expect(
      page.locator(`[data-visage-slot="${slot}"], [title^="Slot ${slot}: "]`).locator(`[data-support-slot="${ink}:${points}"]`).first(),
      `Slot ${slot}: any ${points}-point ${ink} card`,
    ).toBeVisible();
  }
}
