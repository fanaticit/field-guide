// ─────────────────────────────────────────────────────────────
// Collections › Gallery — Road to Visage Album Lv25
//   /gallery/collection  (the Road page)
//   /gallery             (the Gallery guide: step 1 "Are you Visage Album Lv 25?")
//
// Signed in as the TEST USER, a hunter on the road to Album Lv 25:
//   • marks cards Fine → Rare → Epic → Superior, sets copies, removes one,
//     and checks Collected / SSR / SR / Rare, the percentages, the Road panel
//     ("n of N monsters at Superior", Any card / Rare+ / Epic+ / Superior) and
//     the "Not yet at" filters (also remembered after a reload)
//   • gets close to the end (most cards saved Superior), uses
//     "Show the 2 still to go"
//   • on /gallery clicks "Yes, I'm Lv 25", confirms, and checks one Superior
//     copy of every card was added, step 1 is hidden and the Road page leaves
//     the Gallery bar
//   • resets the claim and checks the button is back for next time
//
// Cleanup: the collection is wiped before and after (ownUserTables); the
// Album Lv 25 claim and spoilers setting are put back in `finally`, and the
// cleanup check confirms the claim is clear.
// ─────────────────────────────────────────────────────────────
import { expect, test } from '../support/fixtures';
import { COLLECTION_TABLES, expectInDatabase, ownUserTables, setSpoilers, signInBrowser } from '../support/test-user';
import {
  albumClaim,
  albumDialog,
  albumReward,
  albumStep,
  asRecord,
  card,
  collectedCounts,
  expectRoad,
  expectStats,
  filterPill,
  loadVisages,
  notYetAt,
  openGuide,
  openRoad,
  removeCard,
  resetAlbumClaim,
  roadInGalleryBar,
  ROAD_PAGE_ID,
  savedCollection,
  seedCollection,
  setQuantity,
  setRarity,
  slotKey,
  type Collection,
  type Rarity,
  type Visage,
} from '../support/gallery-page';

test.use({ allowDatabaseWrites: true, viewport: { width: 1440, height: 900 } });

test.describe('Collections', () => {
  test.describe('Gallery — Road to Visage Album Lv25', () => {
    test.beforeEach(async ({ page, testData }) => {
      await ownUserTables(testData, COLLECTION_TABLES.gallery);
      await resetAlbumClaim();
      await signInBrowser(page);
    });

    test('Mark cards on the Road, then “Yes, I’m Lv 25” adds a Superior copy of every card', async ({ page }) => {
      test.setTimeout(240_000);
      const spoilersBefore = await setSpoilers(false);
      try {
        const visages = await loadVisages();
        const large = visages.filter((v) => v.monsterType === 'large').sort((a, b) => a.sortOrder - b.sortOrder);
        const small = visages.filter((v) => v.monsterType === 'small');
        // A: a large monster with two inks; B: a small monster; C, D: left until last
        const A = large.find((v) => v.inks.length >= 2);
        const B = small[0];
        const [C, D] = large.filter((v) => v !== A).slice(-2);
        expect(A && B && C && D, 'Enough cards to test with').toBeTruthy();
        const [a1, a2] = A!.inks;
        const b1 = B!.inks[0];

        // What the test user owns, as the test expects it
        const owned: Collection = new Map();
        const mark = async (v: Visage, ink: string, rarity: Rarity) => {
          await setRarity(page, v.id, ink, rarity);
          owned.set(slotKey(v.id, ink), { rarity, quantity: 1 });
        };
        const expectAll = async (why: string) => {
          await test.step(`Page and database agree: ${why}`, async () => {
            await expectStats(page, collectedCounts(owned));
            await expectRoad(page, notYetAt(visages, owned));
            await expectInDatabase(savedCollection, asRecord(owned), 'Saved collection');
          });
        };

        await test.step('Start: nothing collected', async () => {
          await openRoad(page);
          await expectStats(page, collectedCounts(owned));
          await expectRoad(page, notYetAt(visages, owned));
          await expect(page.getByText(/Every monster is Superior/)).toHaveCount(0);
        });

        await test.step(`${A!.name} (${a1}): Fine → Rare → Epic`, async () => {
          await mark(A!, a1, 'fine');
          await expectAll(`${A!.name} Fine`);
          await mark(A!, a1, 'rare');
          await expectAll(`${A!.name} Rare`);
          await mark(A!, a1, 'epic');
          await expectAll(`${A!.name} Epic`);
        });

        await test.step(`${A!.name} (${a2}): Superior ×3`, async () => {
          await mark(A!, a2, 'superior');
          await setQuantity(page, A!.id, a2, 3);
          owned.set(slotKey(A!.id, a2), { rarity: 'superior', quantity: 3 });
          await expectAll(`${A!.name} at Superior (either ink counts for the monster)`);
        });

        await test.step(`${B!.name}: Rare`, async () => {
          await mark(B!, b1, 'rare');
          await expectAll(`${B!.name} Rare`);
        });

        await test.step('“Not yet at Superior” lists the monsters still to go, and is remembered', async () => {
          await filterPill(page, 'superior').click();
          await expect(page.locator('[data-album-filter]')).toHaveAttribute('data-album-filter', 'superior');
          await expect(page.getByText('Showing monsters with no Superior card yet')).toBeVisible();
          await expect(card(page, A!.id, a1), `${A!.name} is at Superior, so hidden`).toHaveCount(0);
          await expect(card(page, B!.id, b1), `${B!.name} still to go`).toBeVisible();

          await openRoad(page);
          await expect(page.locator('[data-album-filter]'), 'Filter remembered after a reload').toHaveAttribute('data-album-filter', 'superior');
          await page.getByRole('button', { name: /^Show all \(\d+\)$/ }).click();
          await expect(page.locator('[data-album-filter]')).toHaveAttribute('data-album-filter', 'all');
          await expect(card(page, A!.id, a1)).toBeVisible();
        });

        await test.step(`${B!.name}: Unown / Remove`, async () => {
          await removeCard(page, B!.id, b1);
          owned.delete(slotKey(B!.id, b1));
          await expectAll(`${B!.name} removed`);
        });

        await test.step(`Close to the end: every card Superior except ${C!.name} and ${D!.name}`, async () => {
          const seed: Parameters<typeof seedCollection>[0] = [];
          for (const v of visages) {
            if (v === A || v === C || v === D) continue;
            for (const ink of v.inks) {
              seed.push({ visageId: v.id, ink, rarity: 'superior', quantity: 1 });
              owned.set(slotKey(v.id, ink), { rarity: 'superior', quantity: 1 });
            }
          }
          await seedCollection(seed);
          await openRoad(page);
          await expectAll('close to the end');
          await page.getByRole('button', { name: 'Show the 2 still to go' }).click();
          await expect(page.locator('[data-album-filter]')).toHaveAttribute('data-album-filter', 'superior');
          await expect(card(page, C!.id, C!.inks[0]), `${C!.name} still to go`).toBeVisible();
          const shown = await page.locator('[data-visage-card]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-visage-card')))]);
          expect(shown.sort(), 'Only the two monsters still to go').toEqual([C!.id, D!.id].sort());
        });

        const reward = albumReward(visages, owned);

        await test.step('Gallery guide before: step 1 and the Road page are there', async () => {
          await openGuide(page);
          await expect(albumStep(page), 'Step 1: Are you Visage Album Lv 25?').toBeVisible();
          await expect(roadInGalleryBar(page), 'Road page in the Gallery bar').toHaveCount(1);
          await expect(page.locator(`[data-guide-page="${ROAD_PAGE_ID}"]`)).not.toHaveAttribute('data-album-lv25', 'done');
        });

        await test.step('“Yes, I’m Lv 25”: the pop-up shows what will be added', async () => {
          await page.locator('[data-album-lv25-yes]').click();
          const dialog = albumDialog(page);
          await expect(dialog).toBeVisible();
          await expect(dialog).toContainText(`(${reward.slots} card and ink versions)`);
          await expect(dialog).toContainText(`${reward.newSuperior} not owned or below Superior`);
          await expect(dialog).toContainText(`${reward.extraCopies} already Superior`);
          const add = dialog.getByRole('button', { name: 'Add Superior cards' });
          await expect(add, 'Needs the “I have reached level 25” tick first').toBeDisabled();
          await dialog.getByRole('checkbox').check();
          await add.click();
          // On /gallery the pop-up lives inside step 1, which is removed as soon as the claim is
          // saved — so the "Added to your collection" message may never show. Accept either,
          // and note it in the report.
          const added = dialog.getByText('Added to your collection:');
          await expect.poll(async () => (await added.isVisible()) || !(await dialog.isVisible()), {
            message: 'Pop-up shows the result, or closes',
            timeout: 30_000,
          }).toBe(true);
          if (await added.isVisible()) {
            await expect(dialog).toContainText(
              `Added to your collection: ${reward.newSuperior} card${reward.newSuperior === 1 ? '' : 's'} now Superior`,
            );
            await expect(dialog).toContainText(`${reward.extraCopies} Superior card${reward.extraCopies === 1 ? '' : 's'} got an extra copy`);
            await dialog.getByRole('button', { name: 'Done' }).click();
          } else {
            test.info().annotations.push({
              type: 'warning',
              description:
                'On /gallery the Album Lv 25 pop-up closed without showing "Added to your collection…": ' +
                'step 1 (which holds the pop-up) is removed as soon as the claim is saved.',
            });
          }
          await expect(dialog).toBeHidden();
        });

        await test.step('Saved: one Superior copy of every card added, and the claim', async () => {
          await expectInDatabase(savedCollection, asRecord(reward.after), 'Collection after the Album Lv 25 reward');
          await expectInDatabase(async () => Boolean(await albumClaim()), true, 'Album Lv 25 claim on the profile');
        });

        await test.step('Gallery guide after: step 1 hidden, Road page out of the Gallery bar', async () => {
          await expect(albumStep(page), 'Step 1 hidden').toHaveCount(0);
          await expect(roadInGalleryBar(page), 'Road page not in the Gallery bar').toHaveCount(0);
          const roadCard = page.locator(`[data-guide-page="${ROAD_PAGE_ID}"]`);
          await expect(roadCard).toHaveAttribute('data-album-lv25', 'done');
          await expect(roadCard).toContainText('Album Lv 25 since');
          // Still the same after a reload (read back from the profile)
          await openGuide(page);
          await expect(albumStep(page), 'Step 1 still hidden after a reload').toHaveCount(0);
          await expect(roadInGalleryBar(page)).toHaveCount(0);
        });

        await test.step('Road page after: every monster Superior, the reward shown as added', async () => {
          await openRoad(page);
          await expect(page.getByText(/Every monster is Superior/)).toBeVisible();
          // "Not yet at Superior" (remembered from "Show the 2 still to go") now lists nobody
          await expect(page.locator('[data-album-filter]')).toHaveAttribute('data-album-filter', 'superior');
          await expect(filterPill(page, 'superior')).toHaveText('Superior (0)');
          await expect(page.locator('[data-visage-card]'), 'No monsters left to show').toHaveCount(0);
          await page.getByRole('button', { name: /^Show all \(\d+\)$/ }).click();
          await expect(card(page, A!.id, a2)).toBeVisible();
          owned.clear();
          for (const [k, v] of reward.after) owned.set(k, v);
          await expectStats(page, collectedCounts(owned));
          await expectRoad(page, notYetAt(visages, owned));
          await expect(card(page, A!.id, a2), `${A!.name} ${a2}: 3 + 1 copies`).toHaveAttribute('data-qty', '4');
          await expect(card(page, C!.id, C!.inks[0]), `${C!.name}: new Superior ×1`).toHaveAttribute('data-qty', '1');
          const albumButton = page.getByRole('button', { name: 'Visage Album Lv 25 reward' });
          await expect(albumButton).toHaveAttribute('title', /reward added on/);
          await albumButton.click();
          await expect(albumDialog(page)).toContainText('You confirmed level 25 on');
          await albumDialog(page).getByRole('button', { name: 'Close' }).last().click();
        });

        await test.step('Reset for next time: the button is back', async () => {
          await resetAlbumClaim();
          await openGuide(page);
          await expect(albumStep(page), 'Step 1 back').toBeVisible();
          await expect(page.locator('[data-album-lv25-yes]'), '“Yes, I’m Lv 25” back').toBeVisible();
          await expect(roadInGalleryBar(page), 'Road page back in the Gallery bar').toHaveCount(1);
        });
      } finally {
        await resetAlbumClaim();
        await setSpoilers(spoilersBefore);
      }
    });
  });
});
