// ─────────────────────────────────────────────────────────────
// Armory — Armour page (/armory/armour)
//
// Opens example builds and checks the "Example build" panel: pieces,
// rarity, defence, every skill and its level (and wasted levels), set
// bonuses, the next skill change, and pieces above my rarity.
// Builds and expected results are in support/armour-builds.ts — update
// them there when armour or skills are updated.
// ─────────────────────────────────────────────────────────────
import { expect, test } from './support/fixtures';
import { CLICKED_BUILD, RATHALOS_R10, RATHALOS_R8, RULE_BUILDS, SPREAD_BUILDS } from './support/armour-builds';
import { expectBuild, openBuild, pickRarity, readBuild, readRarityTable } from './support/armour-page';

/** Add a wanted skill with the skill search (top result). */
async function addSkill(page: import('@playwright/test').Page, name: string) {
  const box = page.getByRole('combobox').first();
  await box.fill(name);
  await page.getByRole('listbox').getByRole('button', { name: new RegExp(`^${name}`) }).first().click();
}

// The build panel is the sidebar on wide screens.
test.use({ viewport: { width: 1440, height: 900 } });

test.describe('Armory', () => {
  test.describe('Armour — builds covering every armour skill', () => {
    for (const build of SPREAD_BUILDS) {
      test(build.title, async ({ page }) => {
        await openBuild(page, build);
        await expectBuild(page, build.rarity, build.expected);
      });
    }
  });

  test.describe('Armour — skill rules', () => {
    for (const build of RULE_BUILDS) {
      test(build.title, async ({ page }) => {
        await openBuild(page, build);
        await expectBuild(page, build.rarity, build.expected);
        if (build.expected.table) {
          await test.step('Skills at every rarity', async () => {
            expect.soft(await readRarityTable(page), 'Skill levels at each rarity').toEqual(build.expected.table);
          });
        }
      });
    }
  });

  test.describe('Armour — using the page', () => {
    test('Changing my rarity updates the build (Rathalos Set II, R8 → R10)', async ({ page }) => {
      await openBuild(page, RATHALOS_R8);
      await expectBuild(page, 8, RATHALOS_R8.expected);

      await pickRarity(page, 10);
      await expect.poll(async () => (await readBuild(page)).rarity, { message: 'My rarity' }).toBe(10);
      await expect(page.getByRole('status').filter({ hasText: 'R8 → R10' })).toHaveText(RATHALOS_R10.expected.change!);
      await expectBuild(page, 10, RATHALOS_R10.expected);
    });

    test('Auto Build reaches skills in priority order, then Undo (Blessing > Insight at R10)', async ({ page }) => {
      await page.goto('/armory/armour');
      await pickRarity(page, 10);
      await addSkill(page, 'Blessing');
      await addSkill(page, 'Insight');
      await page.getByRole('button', { name: 'Auto Build' }).click();
      const results = page.getByText(/^Auto Build:/).locator('xpath=ancestor::div[contains(@class,"rounded-xl")][1]');
      // Blessing comes first, so it is maxed; Insight gets what is left (checked against a brute-force search)
      await expect(results).toContainText('Blessing 5/5');
      await expect(results).toContainText('Insight 3/7');
      await expect.poll(async () => (await readBuild(page)).pieces, { message: 'Pieces in the build' }).toBe(5);

      await results.getByRole('button', { name: 'Undo' }).click();
      await expect.poll(async () => (await readBuild(page)).pieces, { message: 'Build after Undo' }).toBe(0);
    });

    test('Weapon focus adds the weapon skills to Auto Build (Great Sword at R8)', async ({ page }) => {
      await page.goto('/armory/armour');
      await pickRarity(page, 8);
      await page.getByRole('button', { name: /Weapon focus/ }).click();
      const menu = page.getByRole('listbox', { name: 'Weapon focus' });
      await expect(menu.getByRole('option', { name: /Great Sword/ })).toContainText('Wrecker');
      await menu.getByRole('option', { name: /Great Sword/ }).click();
      await expect(page.getByRole('button', { name: /Weapon focus/ })).toContainText('Great Sword');

      await page.getByRole('button', { name: 'Auto Build' }).click();
      // The label is bold; the skills follow it in the same line, so read the whole line
      await expect(page.locator('p', { hasText: 'Weapon focus added:' })).toContainText('Wrecker Lv4');

      // Back to Any so other tests start clean
      await page.getByRole('button', { name: /Weapon focus/ }).click();
      await page.getByRole('listbox', { name: 'Weapon focus' }).getByRole('option', { name: /^Any/ }).click();
    });

    test('Adding pieces one by one gives the same skills (3 Rathalos + 2 Rathian at R10)', async ({ page }) => {
      await page.goto('/armory/armour');
      await pickRarity(page, CLICKED_BUILD.rarity);
      const search = page.getByPlaceholder('Find a set or monster…');
      for (const step of CLICKED_BUILD.clicks) {
        await search.fill(step.search);
        for (const name of step.buttons) await page.getByRole('button', { name, exact: true }).click();
      }
      await expect
        .poll(async () => (await readBuild(page)).pieces, { message: 'Pieces in the build' })
        .toBe(CLICKED_BUILD.expected.pieces);
      await expectBuild(page, CLICKED_BUILD.rarity, CLICKED_BUILD.expected);
    });
  });
});
