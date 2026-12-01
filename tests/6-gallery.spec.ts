// ─────────────────────────────────────────────────────────────
// Gallery — Visage Card Checker (/gallery/check)
//
// Locks in what the checker shows for known cards: Power, the Power for
// each element, the Live Roll Rating, base tiers and verdict, and the
// resketch odds, cost and verdict. Cards and expected values are in
// support/visage-cases.ts (where each number comes from is noted there).
// ─────────────────────────────────────────────────────────────
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { ADVENTURER_SWITCH, IN_GAME_POWER, INK_CARDS, RATHIAN_SUPERIOR } from './support/visage-cases';
import { expectCard, loadCard, openChecker, readChecker } from './support/visage-checker';

// Zenny is shown with a thousands separator (80,000).
test.use({ locale: 'en-US' });

/** Pick who wears the card from the "For" adventurer picker. */
async function pickAdventurer(page: Page, name: 'none' | 'Fated Adventurer' | string): Promise<void> {
  await page.getByText('For', { exact: true }).locator('xpath=following-sibling::button[1]').click();
  if (name === 'none') {
    await page.getByRole('button', { name: /No Adventurer/ }).click();
  } else {
    // The open picker is after the toggle button in the page, so take the last match.
    await page.locator(`button[title^="${name} "]`).last().click();
  }
}

test.describe('Gallery', () => {
  test.describe('Visage Card Checker — one card per ink', () => {
    for (const card of INK_CARDS) {
      test(`${card.inkName}: ${card.monster} ${card.quality} Lv ${card.level}`, async ({ page }) => {
        if (card.inGame) test.info().annotations.push({ type: 'in-game Power', description: card.inGame });
        await loadCard(page, card);
        const got = await expectCard(page, card.expected);
        expect.soft(got.monster, 'Monster on the card').toBe(card.monster);
        expect.soft(got.ink, 'Ink on the card').toBe(card.inkName);
      });
    }
  });

  test.describe('Visage Card Checker — same card, different adventurers', () => {
    test('Rathian Superior Lv 10: Power follows the wearer’s element', async ({ page }) => {
      await loadCard(page, RATHIAN_SUPERIOR);

      await test.step('No adventurer → 327 (base power, every elemental attack inactive)', async () => {
        const got = await expectCard(page, RATHIAN_SUPERIOR.expected);
        expect.soft(got.powerBreakdown.filter((r) => r.includes('matches element')), 'Doubled attacks').toEqual([]);
      });

      for (const adv of ADVENTURER_SWITCH) {
        await test.step(`${adv.wearer} → ${adv.power}`, async () => {
          await pickAdventurer(page, adv.name);
          await expect.poll(async () => (await readChecker(page)).wearer, { message: 'Power label' }).toBe(adv.wearer);
          const got = await readChecker(page);
          expect.soft(got.power, `Power on ${adv.name}`).toBe(adv.power);
          // Only the attacks of the wearer's element count, at ×2.
          expect.soft(got.powerBreakdown.filter((r) => r.includes('matches element')), 'Doubled attacks').toEqual(adv.matching);
          // Base power + 2 × matching attacks is the same number the element row shows.
          expect.soft(got.powerByElement[adv.wearer.split(' · ')[1]], 'Same as the element row').toBe(adv.power);
          // Picking an adventurer scores the card with their element's weights.
          expect.soft(got.resketch?.score, 'Set score with this adventurer’s weights').toBe(adv.score);
          expect.soft(got.resketch?.verdict, 'Resketch verdict').toBe(adv.verdict);
        });
      }

      await test.step('Fated Adventurer (your Hunter) → 327, non-elemental weapon row 318', async () => {
        // The page doesn't know the Hunter's weapon element, so it shows the base power.
        // In game, a Hunter with a non-elemental weapon gets 318 (shown in the element row).
        await pickAdventurer(page, 'Fated Adventurer');
        await expect.poll(async () => (await readChecker(page)).wearer).toBe('Fated Adventurer (your Hunter)');
        const got = await readChecker(page);
        expect.soft(got.power, 'Power on the Hunter').toBe(327);
        expect.soft(got.powerByElement['Hunter, non-elemental'], 'Hunter with a non-elemental weapon').toBe(318);
      });

      await test.step('Back to no adventurer → 327', async () => {
        await pickAdventurer(page, 'none');
        await expect.poll(async () => (await readChecker(page)).wearer).toBe('No adventurer: base power');
        expect.soft((await readChecker(page)).power, 'Power').toBe(327);
      });
    });
  });

  test.describe('Visage Card Checker — Power matches the game', () => {
    for (const g of IN_GAME_POWER) {
      test(g.name, async ({ page }) => {
        await loadCard(page, g.card);
        await expect
          .poll(async () => Object.keys((await readChecker(page)).powerByElement).length, { message: 'Element row' })
          .toBe(7);
        const got = await readChecker(page);
        for (const r of g.readings) {
          expect.soft(got.powerByElement[r.label], `${r.label} — in game: ${r.power} (${r.source})`).toBe(r.power);
        }
      });
    }
  });

  test.describe('Visage Card Checker — entering a card with the controls', () => {
    test('Tobi-Kadachi Superior Lv 8 entered by hand matches the saved card', async ({ page }) => {
      const card = INK_CARDS.find((c) => c.key === 'thunder')!;
      await openChecker(page); // no saved card: starts on the default card

      await test.step('Card: monster, ink, rarity, level', async () => {
        await page
          .locator('select')
          .filter({ has: page.locator('option', { hasText: `${card.monster} (Large)` }) })
          .first()
          .selectOption({ label: `${card.monster} (Large)` });
        const button = (label: string) => page.locator('button').filter({ hasText: new RegExp(`^${label}$`) }).first();
        await button(card.inkName).click();
        await button(card.quality).click();
        const level = page.getByRole('slider').first();
        await level.focus();
        await level.press('Home');
        for (let l = 1; l < card.level; l++) await level.press('ArrowRight');
        await expect(page.locator('#page-main')).toContainText(`Lv. ${card.level} / 10`);
      });

      // Effect dropdowns: the 2 base slots come first, then the unlocked resketch slots.
      const effectSelects = page.locator('select').filter({ has: page.locator('option', { hasText: 'Select Effect…' }) });
      const valueOf = (i: number) => effectSelects.nth(i).locator('xpath=following-sibling::select[1]');

      await test.step('Base effects', async () => {
        for (const [i, [effect, tier]] of card.baseRolls.entries()) {
          await effectSelects.nth(i).selectOption(effect);
          await valueOf(i).selectOption(String(tier));
        }
      });

      await test.step('Resketch slots', async () => {
        for (const [i, [effect, value]] of card.slots.entries()) {
          await effectSelects.nth(2 + i).selectOption(effect);
          await valueOf(2 + i).selectOption(String(value));
        }
      });

      await test.step('Adventurer, then weights', async () => {
        await pickAdventurer(page, 'Luxheart'); // also switches the weights to Thunder…
        await page.getByRole('button', { name: 'All Offensive', exact: true }).click(); // …so set the preset after
      });

      await test.step('Results', async () => {
        await expectCard(page, card.expected);
      });
    });
  });
});
