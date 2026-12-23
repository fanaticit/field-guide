// ─────────────────────────────────────────────────────────────
// Collections › Gallery — Visage Sets: share and Build Planner
//   /gallery/set   (Build Set)      /gallery/sets  (the list)
//   /armory/planner                 (Build Planner)
//
// Objective 2 "still to check": with active sets, and slots 2–5 now an ink
// and points (only the Core is a card), do these still work as before?
//   • Make a set active, then Share to Community: a separate public copy
//     (same Core, same inks and points, linked back to the set), while the
//     active set stays active and private.
//   • Send to Planner from Build Set.
//   • From a saved planner build, "Load a Visage Set" → the set list →
//     "Use in Planner" → back to the same build with the set in it → Save.
//
// Writes as the TEST USER. The shared copy and the saved planner build are
// public while the test runs (a few seconds) and named "[e2e-test] …"; all
// the test user's sets, planner builds and favourites are removed before and
// after each test, and the cleanup check confirms it.
// ─────────────────────────────────────────────────────────────
import { expect, test } from '../support/fixtures';
import { COLLECTION_TABLES, expectInDatabase, ownUserTables, signInBrowser, userRows } from '../support/test-user';
import {
  activeButton,
  expectPlannerShows,
  loadoutColumns,
  openSet,
  pickAdventurer,
  pickLoadout,
  readRow,
  seedPlannerBuild,
  seedSet,
  setOnList,
  slotColumnsOf,
  visibleToPublic,
} from '../support/visage-sets';

/** An <input> on the page holds this value (e.g. the title box). */
async function expectInputValue(page: import('@playwright/test').Page, value: string, message: string) {
  await expect
    .poll(() => page.locator('input').evaluateAll((els, v) => els.some((e) => (e as HTMLInputElement).value === v), value), { message })
    .toBe(true);
}

const runId = () => Date.now().toString(36);

test.use({ allowDatabaseWrites: true, viewport: { width: 1440, height: 900 } });

test.describe('Collections', () => {
  test.describe('Gallery — Visage Sets: share and Build Planner', () => {
    test.beforeEach(async ({ page, testData }) => {
      await ownUserTables(testData, COLLECTION_TABLES.sets);
      await signInBrowser(page);
    });

    test('Share an active set to the community: a separate public copy, and the active set stays private', async ({ page, testData }) => {
      test.setTimeout(120_000);
      const [loadout, adventurer] = await Promise.all([pickLoadout(), pickAdventurer()]);
      const title = testData.label(`Visage Set share ${runId()}`);
      const setId = await seedSet({ title, loadout, adventurer });

      await test.step(`Make it ${adventurer.name}’s active set`, async () => {
        await openSet(page, setId, title);
        await expect(activeButton(page)).toHaveAttribute('data-active-set', 'false');
        await expect(activeButton(page)).toContainText(`Make active for ${adventurer.name}`);
        await activeButton(page).click();
        await expect(activeButton(page), 'Active').toHaveAttribute('data-active-set', 'true');
        await expect(activeButton(page)).toContainText(`Active for ${adventurer.name}`);
        await expectInDatabase(async () => (await readRow('mho_visage_builds', setId))?.is_active, true, 'Set is active (saved)');
      });

      let communityId = '';
      await test.step('Share to Community', async () => {
        const share = page.getByRole('button', { name: /Share to Community/ });
        await expect(share, 'Share is on for a saved set with no unsaved changes').toBeEnabled();
        await share.click();
        const dialog = page.getByRole('dialog', { name: 'Share Copy to Community' });
        await expect(dialog).toBeVisible();
        await expect(dialog.getByPlaceholder('e.g. Flames 4pc + Water 2pc'), 'Title filled in').toHaveValue(title);
        const removeBox = dialog.getByRole('checkbox', { name: /Remove from My Sets after sharing/ });
        if (await removeBox.count()) await expect(removeBox, 'Keeps the personal set').not.toBeChecked();
        await expect(dialog.getByText(/Cannot Share|Title Already Used/), 'Not blocked as a duplicate').toHaveCount(0);
        await dialog.getByRole('button', { name: 'Share Copy to Community' }).click();
        await expect(dialog).toBeHidden();
        await expect(page.getByText('Shared a separate copy to Community! Your personal set remains private.')).toBeVisible();

        await expectInDatabase(
          async () => (await userRows<{ id: string }>('mho_visage_builds', { is_published: true })).length,
          1,
          'One community copy',
        );
        communityId = (await userRows<{ id: string }>('mho_visage_builds', { is_published: true }))[0].id;
      });

      await test.step('Saved: the copy matches the set and links back to it; the set is still active and private', async () => {
        const copy = (await readRow('mho_visage_builds', communityId))!;
        expect(slotColumnsOf(copy), 'Copy: Core card + slots 2–5 as ink and points (no slot 2–5 cards)').toEqual(loadoutColumns(loadout));
        expect(
          {
            title: copy.title,
            total_points: copy.total_points,
            target_adventurer_id: copy.target_adventurer_id,
            source_build_id: copy.source_build_id,
            is_published: copy.is_published,
            is_active: copy.is_active,
          },
          'Copy',
        ).toEqual({
          title,
          total_points: loadout.total,
          target_adventurer_id: adventurer.id,
          source_build_id: setId,
          is_published: true,
          is_active: false,
        });
        const set = (await readRow('mho_visage_builds', setId))!;
        expect({ is_active: set.is_active, is_published: set.is_published }, 'Personal set').toEqual({ is_active: true, is_published: false });
        expect(slotColumnsOf(set), 'Personal set unchanged').toEqual(loadoutColumns(loadout));
        expect(await visibleToPublic(communityId), 'Visitors (not signed in) can see the community copy').toBe(true);
        expect(await visibleToPublic(setId), 'Visitors cannot see the personal set').toBe(false);
      });

      await test.step('Visage Sets list: the active set first in My Sets; the copy under Community', async () => {
        await page.goto('/gallery/sets');
        await expect(setOnList(page, setId), 'Active set in My Sets').toBeVisible();
        await expect(page.locator('[data-visage-set]').first(), 'Active sets come first').toHaveAttribute('data-visage-set', setId);
        await expect(setOnList(page, setId)).toHaveAttribute('data-active-set', 'true');
        await expect(setOnList(page, communityId), 'The copy is not one of My Sets').toHaveCount(0);

        await page.getByTitle('List View').click();
        await expect(setOnList(page, setId).locator('[data-active-set-badge]')).toContainText(`Active for ${adventurer.name}`);

        await page.getByRole('tab', { name: /Community Only/ }).click();
        await expect(setOnList(page, communityId), 'Copy under Community Only').toBeVisible();
        await expect(setOnList(page, setId), 'Personal set not under Community').toHaveCount(0);
        await expect(setOnList(page, communityId).locator('[data-active-set-badge]'), 'A community set is never active').toHaveCount(0);
      });

      await test.step('The community copy in Build Set: copy it, but not share or make active', async () => {
        await openSet(page, communityId, title);
        await expect(page.getByRole('button', { name: /Copy to My Sets/ })).toBeVisible();
        await expect(page.getByRole('button', { name: /Share to Community/ })).toHaveCount(0);
        await expect(activeButton(page)).toBeDisabled();
        await expect(activeButton(page)).toHaveAttribute('title', 'Copy this set into My Sets to make it an active set');
      });
    });

    test('Build Planner: Send to Planner, and Load a Visage Set into a saved build', async ({ page, testData }) => {
      test.setTimeout(120_000);
      const [loadout, adventurer] = await Promise.all([pickLoadout(), pickAdventurer()]);
      const setTitle = testData.label(`Visage Set planner ${runId()}`);
      const buildTitle = testData.label(`Planner build ${runId()}`);
      const setId = await seedSet({ title: setTitle, loadout, adventurer, active: true });
      const buildId = await seedPlannerBuild({ title: buildTitle, adventurer });
      expect((await readRow('mho_visage_builds', setId))?.is_active, 'Seeded set is active').toBe(true);

      await test.step('Build Set → Send to Planner: the Core card, and slots 2–5 as ink + points', async () => {
        await openSet(page, setId, setTitle);
        await page.getByRole('button', { name: /Send to Planner/ }).click();
        await expect(page).toHaveURL(/\/armory\/planner\/?$/);
        await expect(page.getByText('Equipped Visage Set from Gallery!')).toBeVisible();
        await expectPlannerShows(page, loadout);
      });

      await test.step('Saved planner build → Load a Visage Set → the set list (picking for the planner)', async () => {
        await page.goto(`/armory/planner/${buildId}`);
        await expectInputValue(page, buildTitle, 'Planner build loaded');
        await page.getByRole('button', { name: 'Load a Visage Set' }).first().click();
        await expect(page, 'Goes to the Visage Sets list').toHaveURL(/\/gallery\/sets\?from=planner/);
        await expect(page.getByText('Pick a Visage Set for Build Planner')).toBeVisible();
        await expect(setOnList(page, setId)).toBeVisible();
      });

      await test.step('Use in Planner → back to the same build, with the set in it', async () => {
        await setOnList(page, setId).getByRole('button', { name: /Use in (Build )?Planner/ }).click();
        await expect(page).toHaveURL(new RegExp(`/armory/planner/${buildId}$`));
        await expectInputValue(page, buildTitle, 'Still the same build (title kept)');
        await expectPlannerShows(page, loadout);
      });

      await test.step('Save: the build keeps the Core card and slots 2–5 as ink + points', async () => {
        await page.getByTitle('Save Changes').first().click();
        await expectInDatabase(async () => slotColumnsOf((await readRow('mho_builds', buildId)) ?? {}), loadoutColumns(loadout), 'Planner build visages');
        const row = (await readRow('mho_builds', buildId))!;
        expect({ title: row.title, adventurer_id: row.adventurer_id }, 'Rest of the build kept').toEqual({ title: buildTitle, adventurer_id: adventurer.id });
      });

      await test.step('Reopen the build: still shows the set', async () => {
        await page.goto('/armory/planner');
        await page.goto(`/armory/planner/${buildId}`);
        await expectInputValue(page, buildTitle, 'Planner build reloaded');
        await expectPlannerShows(page, loadout);
      });
    });
  });
});
