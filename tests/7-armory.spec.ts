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
import { type ArmourBuild, CLICKED_BUILD, RATHALOS_R10, RATHALOS_R8, RULE_BUILDS, SPREAD_BUILDS, STATS_CASES } from './support/armour-builds';
import { addSkill, expectBuild, openBuild, pickRarity, readBuild, readRarityTable, readStats } from './support/armour-page';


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

  test.describe('Armour — what the build gives (stat totals)', () => {
    for (const c of STATS_CASES) {
      test(c.title, async ({ page }) => {
        await openBuild(page, { ...c.build, key: c.title, title: c.title } as ArmourBuild);
        await expect.poll(() => readStats(page), { message: 'Stat tiles { always, upTo }', timeout: 15_000 }).toEqual(c.stats);
      });
    }

    test('Tapping a stat shows the skills behind it and their conditions (Rathalos Set II at R10)', async ({ page }) => {
      await openBuild(page, RATHALOS_R10);
      await page.locator('[data-stat="affinity"]').click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toContainText('What your build gives');
      // Conditional parts name the skill, its level and when it works
      await expect(dialog).toContainText('Weakspot Exploit');
      await expect(dialog).toContainText('When hitting weak points');
      await expect(dialog).toContainText('Wrecker');
      await expect(dialog).toContainText('Great Sword');
      await expect(dialog).toContainText('Against Radiant monsters');
      // Always-on parts are marked as such
      await expect(dialog.getByText('Fire Damage Up').first()).toBeVisible();
      await dialog.getByRole('button', { name: 'Close' }).click();
      await expect(dialog).toBeHidden();
    });
  });

  test.describe('Armour — set bonus skills', () => {
    test('A skill that comes from a set bonus finds that set (Sturdy Guard → Black Diablos Set VI)', async ({ page }) => {
      await page.goto('/armory/armour');
      await pickRarity(page, 14);
      await addSkill(page, 'Sturdy Guard');
      await page.getByPlaceholder('Find a set or monster…').fill('Black Diablos');
      // Radiant Black Diablos has it on the Helm; Black Diablos only gives it as a 2-piece bonus
      await expect(page.getByText('Black Diablos Set VI', { exact: true })).toBeVisible();
      await expect(page.getByText('Radiant Black Diablos Set VI', { exact: true })).toBeVisible();
    });

    test('The skill search labels skills that only come from a set bonus (Desperation)', async ({ page }) => {
      await page.goto('/armory/armour');
      await page.getByRole('combobox').first().fill('Desperation');
      await expect(page.getByRole('listbox').getByRole('button', { name: /^Desperation/ })).toContainText('set bonus');
    });
  });

  test.describe('Armour — Auto Build stat comparisons', () => {
    test('Shows what changes compared with the build you had before', async ({ page }) => {
      await openBuild(page, RATHALOS_R10);
      await addSkill(page, 'Insight');
      await page.getByRole('button', { name: 'Auto Build' }).click();
      const before = page.locator('div', { hasText: /^Compared with your build before/ }).last();
      await expect(before).toBeVisible();
      // Rathalos has no always-on affinity; an Insight build does
      await expect(before.getByText(/^Affinity/)).toBeVisible();
    });

    test('Option B and C show their stat differences from option A (Blessing > Insight at R10)', async ({ page }) => {
      await page.goto('/armory/armour');
      await pickRarity(page, 10);
      await addSkill(page, 'Blessing');
      await addSkill(page, 'Insight');
      await page.getByRole('button', { name: 'Auto Build' }).click();
      const tabs = page.getByRole('tablist', { name: 'Auto Build options' });
      await expect(tabs.getByRole('tab')).not.toHaveCount(0);
      await tabs.getByRole('tab', { name: /Option B/ }).click();
      const compare = page.locator('div', { hasText: /^Compared with option A/ }).last();
      await expect(compare).toBeVisible();
      // Lists the swapped slot, then either stat chips or "Same stats"
      await expect(compare).toContainText(/Helm|Chest|Arms|Coil|Greaves/);
      await expect(compare.getByText(/Same stats\.|Affinity|Damage|Defence|Health|damage/).first()).toBeVisible();
    });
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
