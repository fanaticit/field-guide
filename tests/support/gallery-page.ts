// ─────────────────────────────────────────────────────────────
// gallery-page.ts — Drives the Road to Visage Album Lv25 page
// (/gallery/collection) and the Gallery guide (/gallery) as the signed-in
// test user, and works out what they should show.
// ─────────────────────────────────────────────────────────────
import { expect, type Locator, type Page } from '@playwright/test';
import { testClient } from './test-data';
import { testUserId, userRows } from './test-user';

export const ROAD_PAGE = '/gallery/collection';
export const GALLERY_GUIDE = '/gallery';
/** Pin id of the Road page in the Gallery bar and on the guide (ALBUM_PAGE_ID in the app) */
export const ROAD_PAGE_ID = 'gallery-collection';

export type Rarity = 'fine' | 'rare' | 'epic' | 'superior';
export const RARITY_NAME: Record<Rarity, string> = { fine: 'Fine', rare: 'Rare', epic: 'Epic', superior: 'Superior' };
const RANK: Record<Rarity, number> = { fine: 1, rare: 2, epic: 3, superior: 4 };

export interface Visage {
  id: string;
  name: string;
  monsterType: 'large' | 'small';
  sortOrder: number;
  /** Ink versions (fire → flames), as the album reward counts them */
  inks: string[];
}

export interface Owned {
  rarity: Rarity;
  quantity: number;
}
/** What the test user owns, keyed `${visageId}:${ink}` */
export type Collection = Map<string, Owned>;
export const slotKey = (visageId: string, ink: string) => `${visageId}:${ink}`;

const normInk = (ink: string) => (ink === 'fire' ? 'flames' : ink).toLowerCase();

/** Every card the Road page and the Album reward cover: active and in the game. */
export async function loadVisages(): Promise<Visage[]> {
  const client = await testClient();
  const { data, error } = await client
    .from('visages')
    .select('id, name, monster_type, ink_types, status, sort_order')
    .eq('is_active', true);
  if (error) throw new Error(`Reading visages failed: ${error.message}`);
  return (data ?? [])
    .filter((v) => v.status !== 'not_in_game')
    .map((v) => ({
      id: v.id as string,
      name: v.name as string,
      monsterType: v.monster_type as 'large' | 'small',
      sortOrder: (v.sort_order as number | null) ?? 999,
      inks: (v.ink_types as string[] | null)?.length ? [...new Set((v.ink_types as string[]).map(normInk))] : ['flames'],
    }));
}

// ── What the page should show ────────────────────────────────

/** The best rarity a monster has in either of its (first two) inks — how the Road page judges a monster. */
function bestRank(v: Visage, owned: Collection): number {
  return Math.max(0, ...v.inks.slice(0, 2).map((ink) => RANK[owned.get(slotKey(v.id, ink))?.rarity as Rarity] ?? 0));
}

/** "Not yet at" counts: monsters with no card of that rarity (or better) yet. */
export function notYetAt(visages: Visage[], owned: Collection) {
  const count = (r: Rarity) => visages.filter((v) => bestRank(v, owned) < RANK[r]).length;
  return { all: visages.length, fine: count('fine'), rare: count('rare'), epic: count('epic'), superior: count('superior') };
}

/** The header's Collected / SSR / SR / Rare counts (one per card + ink owned). */
export function collectedCounts(owned: Collection) {
  const all = [...owned.values()];
  return {
    collected: all.length,
    ssr: all.filter((o) => o.rarity === 'superior').length,
    sr: all.filter((o) => o.rarity === 'epic').length,
    rare: all.filter((o) => o.rarity === 'rare').length,
  };
}

/** What "Yes, I'm Lv 25" should do: one Superior copy of every card + ink. */
export function albumReward(visages: Visage[], owned: Collection) {
  const after: Collection = new Map();
  let newSuperior = 0;
  let extraCopies = 0;
  for (const v of visages) {
    for (const ink of v.inks) {
      const key = slotKey(v.id, ink);
      const had = owned.get(key);
      if (had?.rarity === 'superior') {
        extraCopies += 1;
        after.set(key, { rarity: 'superior', quantity: Math.min(5, had.quantity + 1) });
      } else {
        newSuperior += 1;
        after.set(key, { rarity: 'superior', quantity: 1 });
      }
    }
  }
  return { slots: newSuperior + extraCopies, newSuperior, extraCopies, after };
}

// ── Database ─────────────────────────────────────────────────

/** The test user's saved collection (user_visage_collection). */
export async function savedCollection(): Promise<Record<string, Owned>> {
  const rows = await userRows<{ visage_id: string; ink_type: string; rarity: Rarity; quantity: number }>('user_visage_collection');
  return Object.fromEntries(rows.map((r) => [slotKey(r.visage_id, normInk(r.ink_type)), { rarity: r.rarity, quantity: r.quantity }]));
}

export const asRecord = (owned: Collection) => Object.fromEntries([...owned.entries()].sort(([a], [b]) => a.localeCompare(b)));

/** Save cards straight to the database (for "most of the way there"). */
export async function seedCollection(entries: Array<{ visageId: string; ink: string; rarity: Rarity; quantity: number }>): Promise<void> {
  const client = await testClient();
  const userId = await testUserId();
  const rows = entries.map((e) => ({
    user_id: userId,
    visage_id: e.visageId,
    ink_type: e.ink,
    rarity: e.rarity,
    quantity: e.quantity,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await client.from('user_visage_collection').upsert(rows, { onConflict: 'user_id,visage_id,ink_type' });
  if (error) throw new Error(`Seeding the visage collection failed: ${error.message}`);
}

// ── Road page ────────────────────────────────────────────────

/**
 * Open the Road page and wait for the collection to load. Cards are not awaited:
 * the remembered "Not yet at" filter can rightly show none (e.g. Superior when all are done).
 */
export async function openRoad(page: Page): Promise<void> {
  await page.goto(ROAD_PAGE);
  await expect(page.locator('[data-album-road]'), 'Road to Album Lv 25 panel').toBeVisible();
  await expect.poll(async () => Number(await statsBox(page).getAttribute('data-total')), { message: 'Collection slots loaded' }).toBeGreaterThan(0);
}

/** One card (a monster's ink version) in the By Monster view. */
export function card(page: Page, visageId: string, ink: string): Locator {
  return page.locator(`[data-visage-card="${visageId}"][data-ink="${ink}"]`);
}

/** Pick a rarity from the card's rarity ball, and wait for the card to show it. */
export async function setRarity(page: Page, visageId: string, ink: string, rarity: Rarity): Promise<void> {
  const c = card(page, visageId, ink);
  await c.getByTitle(/^(Click to mark as owned|Rarity: )/).click();
  await c.getByRole('button', { name: new RegExp(`^${RARITY_NAME[rarity]}\\b`) }).click();
  await expect(c, `Card shows ${RARITY_NAME[rarity]}`).toHaveAttribute('data-rarity', rarity);
}

/** Pick how many copies are owned (1–5, 5 = 5+). */
export async function setQuantity(page: Page, visageId: string, ink: string, quantity: number): Promise<void> {
  const c = card(page, visageId, ink);
  await c.getByTitle(/^Quantity owned/).click();
  await c.getByRole('button', { name: quantity >= 5 ? '5+' : String(quantity), exact: true }).last().click();
  await expect(c, `Card shows ×${quantity}`).toHaveAttribute('data-qty', String(quantity));
}

/** "Unown / Remove" from the rarity menu. */
export async function removeCard(page: Page, visageId: string, ink: string): Promise<void> {
  const c = card(page, visageId, ink);
  await c.getByTitle(/^Rarity: /).click();
  await c.getByRole('button', { name: 'Unown / Remove' }).click();
  await expect(c, 'Card no longer owned').toHaveAttribute('data-rarity', 'none');
}

/** The Collected / SSR / SR / Rare box in the page header. */
export function statsBox(page: Page): Locator {
  return page.locator('[data-collection-stats]');
}

/** Check the header numbers and the percentages it shows. */
export async function expectStats(page: Page, expected: ReturnType<typeof collectedCounts>): Promise<void> {
  const box = statsBox(page);
  await expect(box, 'Collected').toHaveAttribute('data-collected', String(expected.collected));
  await expect(box, 'SSR (Gold)').toHaveAttribute('data-ssr', String(expected.ssr));
  await expect(box, 'SR (Purple)').toHaveAttribute('data-sr', String(expected.sr));
  await expect(box, 'Rare (Blue)').toHaveAttribute('data-rare', String(expected.rare));
  const total = Number(await box.getAttribute('data-total'));
  const pct = (n: number) => `(${Math.round((100 * n) / total)}%)`;
  await expect(box, `Collected shows ${expected.collected} / ${total}`).toContainText(`/ ${total}`);
  await expect(box, `Collected shows ${pct(expected.collected)}`).toContainText(pct(expected.collected));
  await expect(box, `SSR ${pct(expected.ssr)}`).toContainText(pct(expected.ssr));
}

/** Check the Road panel and the "Not yet at" filter counts. */
export async function expectRoad(page: Page, counts: ReturnType<typeof notYetAt>): Promise<void> {
  const road = page.locator('[data-album-road]');
  const superiorDone = counts.all - counts.superior;
  await expect(road, 'Monsters at Superior').toHaveAttribute('data-album-superior', String(superiorDone));
  await expect(road, 'Monsters on the road').toHaveAttribute('data-album-total', String(counts.all));
  await expect(road).toContainText(`${superiorDone} of ${counts.all} monsters at Superior`);
  for (const [label, r] of [['Any card', 'fine'], ['Rare+', 'rare'], ['Epic+', 'epic'], ['Superior', 'superior']] as const) {
    await expect(road.getByRole('button', { name: new RegExp(`^${label.replace('+', '\\+')}`) }), `${label} progress`).toContainText(
      `${counts.all - counts[r]}/${counts.all}`,
    );
  }
  await expect(page.getByRole('button', { name: `Show all (${counts.all})` })).toBeVisible();
  for (const r of ['fine', 'rare', 'epic', 'superior'] as const) {
    await expect(filterPill(page, r), `Not yet at ${RARITY_NAME[r]}`).toHaveText(`${RARITY_NAME[r]} (${counts[r]})`);
  }
}

/** A "Not yet at" filter button. */
export function filterPill(page: Page, rarity: Rarity): Locator {
  return page.getByRole('button', { name: new RegExp(`^${RARITY_NAME[rarity]} \\(\\d+\\)$`) });
}

// ── Gallery guide ────────────────────────────────────────────

export async function openGuide(page: Page): Promise<void> {
  await page.goto(GALLERY_GUIDE);
  await expect(page.locator('[data-gallery-guide]'), 'Gallery guide').toBeVisible();
  await expect(page.locator(`[data-guide-page="${ROAD_PAGE_ID}"]`), 'Road page card').toBeVisible();
}

/** Step 1 "Are you Visage Album Lv 25?" */
export function albumStep(page: Page): Locator {
  return page.locator('section#album');
}

/** The Road page in the floating Gallery bar. */
export function roadInGalleryBar(page: Page): Locator {
  return page.locator(`[data-gallery-bar] [data-gallery-bar-item="${ROAD_PAGE_ID}"]`);
}

/** The Album Lv 25 confirm pop-up. */
export function albumDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Visage Album Collection level 25' });
}

// ── The claim on the profile ─────────────────────────────────

/** When the test user confirmed Album Lv 25 (profiles.visage_album_lv25_at), or null. */
export async function albumClaim(): Promise<string | null> {
  const client = await testClient();
  const { data, error } = await client.from('profiles').select('visage_album_lv25_at').eq('id', await testUserId()).single();
  if (error) throw new Error(`Reading the Album Lv 25 claim failed: ${error.message}`);
  return (data as { visage_album_lv25_at: string | null }).visage_album_lv25_at;
}

/** Undo "Yes, I'm Lv 25" so the button is back for the next run. */
export async function resetAlbumClaim(): Promise<void> {
  const client = await testClient();
  const { error } = await client.from('profiles').update({ visage_album_lv25_at: null }).eq('id', await testUserId());
  if (error) throw new Error(`Resetting the Album Lv 25 claim failed: ${error.message}`);
}
