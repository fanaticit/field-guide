// ─────────────────────────────────────────────────────────────
// Gallery — Visage Card Checker (/gallery/check) & Ink Set Bonuses
//
// Locks in:
//   • What the checker shows for known cards: Power, Power for each
//     element, Live Roll Rating, base tiers/verdict, and resketch odds,
//     cost and verdict (support/visage-cases.ts).
//   • Ink set bonuses (especially Ink of Might and Kushala Daora's
//     Tempest) across the Build Planner, Visage Set Builder, and
//     Armory ink filter so they always use live Supabase thresholds
//     and dynamic pip counts.
// ─────────────────────────────────────────────────────────────
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { ADVENTURER_SWITCH, IN_GAME_POWER, INK_CARDS, RATHIAN_SUPERIOR } from './support/visage-cases';
import { expectCard, loadCard, openChecker, readChecker } from './support/visage-checker';
import { SCAN_CASES } from './support/visage-scan-cases';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCAN_FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'visage-scan');
const VIDEO_FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'visage-video');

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
  test.describe('Gallery guide (/gallery) and the floating Gallery bar', () => {
    test('the Gallery icon opens the guide; the bar lists the pages and pins them', async ({ page }) => {
      await page.goto('/');
      await page.locator('#nav-gallery').click();
      await expect(page).toHaveURL(/\/gallery\/?$/);
      const guide = page.locator('[data-gallery-guide]');
      await expect(guide).toBeVisible({ timeout: 30_000 });

      await test.step('Five steps, starting with Album Lv 25 (a guest has not confirmed it)', async () => {
        await expect(guide.locator('[data-guide-step]')).toHaveCount(5);
        await expect(page.locator('[data-album-lv25="not-yet"]')).toBeVisible();
        await expect(page.locator('[data-guide-page="gallery-collection"]')).toBeVisible();
      });

      const bar = page.locator('[data-gallery-bar]');
      await test.step('The floating bar has the guide and every page', async () => {
        await expect(bar).toBeVisible();
        for (const id of ['guide', 'gallery-collection', 'gallery-check', 'gallery-my-cards', 'gallery-compare', 'gallery-sets', 'gallery-builder']) {
          await expect(bar.locator(`[data-gallery-bar-item="${id}"]`)).toHaveCount(1);
        }
      });

      await test.step('Pin Compare from the bar: it shows on the main bar', async () => {
        await bar.locator('[data-gallery-bar-pin]').click();
        await bar.locator('[data-gallery-bar-item="gallery-compare"]').click();
        await bar.locator('[data-gallery-bar-pin]').click();
        await expect(page.locator('#nav-gallery-compare-spill')).toBeVisible();
      });

      await test.step('The bar goes to a page, and stays there', async () => {
        await bar.locator('[data-gallery-bar-item="gallery-sets"]').click();
        await expect(page).toHaveURL(/\/gallery\/sets\/?$/);
        await expect(bar.locator('[data-gallery-bar-item="gallery-sets"]')).toHaveAttribute('aria-current', 'page');
      });
    });
  });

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
        // Monster drop-down (Show details): large then small monsters, A–Z, by name
        await page
          .locator('select')
          .filter({ has: page.locator(`option:text-is("${card.monster}")`) })
          .first()
          .selectOption({ label: card.monster });
        // Ink buttons beside the monster are icons named "Ink of …"
        await page.getByRole('button', { name: `Ink of ${card.inkName}`, exact: true }).click();
        // Quality is the card-frame icon in the Card Selection heading
        await page.getByRole('button', { name: /^Card quality:/ }).click();
        await page.getByRole('option', { name: card.quality, exact: true }).click();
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

  test.describe('Visage Card Checker — scan a card from a screenshot', () => {
    // Each scan reads a real game screenshot in the browser (public/tesseract), then fills the checker.
    for (const c of SCAN_CASES) {
      test(`${c.screen}: ${c.file} → ${c.card} ${c.quality} Lv ${c.level}`, async ({ page }) => {
        test.setTimeout(90_000);
        await openChecker(page);

        const dialog = page.getByRole('dialog');
        await test.step('Read the screenshot', async () => {
          await page.getByRole('button', { name: 'Scan a card from a screenshot' }).click();
          await dialog.locator('input[type="file"]').setInputFiles(path.join(SCAN_FIXTURES, c.file));
        });

        const result = dialog.locator('[data-scan-result]');
        await test.step('What was read', async () => {
          await expect(result).toBeVisible({ timeout: 60_000 });
          await expect.soft(result, 'Card').toHaveAttribute('data-scan-card', c.card);
          await expect.soft(result, 'Ink').toHaveAttribute('data-scan-ink', c.ink);
          await expect.soft(result, 'Quality').toHaveAttribute('data-scan-quality', c.quality);
          await expect.soft(result, 'Level').toHaveAttribute('data-scan-level', String(c.level));
          const base = await result.locator('[data-scan-base]').evaluateAll((els) => els.map((e) => e.getAttribute('data-scan-base')));
          expect.soft(base, 'Base effects and tiers').toEqual(c.base);
          const slots = await result.locator('[data-scan-slot]').evaluateAll((els) => els.map((e) => e.getAttribute('data-scan-slot')));
          expect.soft(slots, 'Resketch slots').toEqual(c.slots);
          if (c.screen === 'loadout') {
            await expect.soft(result, 'Loadout note').toContainText('only shows the base effects');
          }
          // Name and base effects read: the keep-or-wait verdict is shown
          await expect.soft(result, 'Base effect verdict').toContainText(/Must Keep|High-Tier|Decent|Weak Base Roll|Mixed/);
        });

        await test.step('Fill in the checker', async () => {
          await dialog.getByRole('button', { name: 'Fill in the checker' }).click();
          await expect(dialog).toBeHidden();
          await expect(page.locator('#page-main')).toContainText(`Lv. ${c.level} / 10`);
          const got = await readChecker(page);
          expect.soft(got.monster, 'Monster on the card').toBe(c.card);
          expect.soft(got.ink, 'Ink on the card').toBe(c.inkName);
          expect
            .soft(got.baseTiers.map((t) => t.match(/^Tier (\d)/)?.[1]), 'Base tiers in the checker')
            .toEqual(c.base.map((b) => b.split('|')[1]));
        });
      });
    }
  });

  test.describe('Visage Card Checker — scan & compare several cards', () => {
    test('two Gastodon copies and a Girros: compare bar, Same card group with one Best copy, kept on this device', async ({ page }) => {
      test.setTimeout(150_000);
      const dialog = page.getByRole('dialog');

      await test.step('A Gastodon entered by hand goes in with Compare', async () => {
        // A different copy from the one in the screenshots: Lv 1, two Tier 1 base effects
        await loadCard(page, {
          visageId: '10212200', // Gastodon
          ink: 'might',
          quality: 'Superior',
          level: 1,
          slots: [],
          baseRolls: [
            ['Elemental damage', 1],
            ['Elemental damage', 1],
          ],
        });
        // Before you invest: a verdict for the base, and the exact Lv 1 → 10 cost for a Superior
        const invest = page.locator('[data-before-invest]');
        await expect(invest).not.toHaveAttribute('data-before-invest', 'none');
        await expect(invest).toContainText('Lv 1 → 10: 215,300 Zenny · 80,000 EXP');
        await page.getByRole('button', { name: 'Add this card to compare' }).click();
        await expect(page.locator('[data-checker-note]')).toContainText('Added to your compare list');
        await expect(page.locator('[data-compare-bar]')).toContainText('Compare (1)');
      });

      await test.step('Scan three screenshots at once', async () => {
        await page.getByRole('button', { name: 'Scan a card from a screenshot' }).click();
        await dialog
          .locator('input[type="file"]')
          .setInputFiles(['details-gastodon.jpg', 'upgrade-gastodon.jpg', 'popup-girros.jpg'].map((f) => path.join(SCAN_FIXTURES, f)));
      });

      const rows = dialog.locator('[data-scan-row]');
      await test.step('Cards read: three screens, not added to the compare list until asked', async () => {
        await expect(rows).toHaveCount(3, { timeout: 120_000 });
        await expect(dialog.locator('[data-scan-row="Gastodon"]')).toHaveCount(2);
        await expect(dialog.locator('[data-scan-row="Girros"]')).toHaveCount(1);
        await expect(page.locator('[data-compare-bar]')).toContainText('Compare (1)');
      });

      await test.step('Tap a card for its details', async () => {
        await dialog.locator('[data-scan-row="Girros"] button').first().click();
        await expect(dialog.locator('[data-scan-result]')).toHaveAttribute('data-scan-card', 'Girros');
        await dialog.getByRole('button', { name: /Cards read \(3\)/ }).click();
        await expect(rows).toHaveCount(3);
      });

      await test.step('The list already has a card: add to it (or clear it first), then Compare opens on the cards just scanned', async () => {
        const send = dialog.locator('[data-scan-send]');
        await expect(send).toContainText('your compare list already has 1 card');
        await expect(send.locator('[data-scan-send-clear]')).toBeVisible();
        await send.locator('[data-scan-send-add]').click();
        await expect(page).toHaveURL(/\/gallery\/compare$/);
        // The two Gastodon screens are the same card, so it goes in once
        await expect(page.getByText('1 already in the list with the same rolls')).toBeVisible({ timeout: 30_000 });
      });

      await test.step('A Gastodon and a Girros: different cards, so Just scanned shows each with its suggested action', async () => {
        await expect(page.getByRole('tab', { name: /Just scanned \(2\)/ })).toHaveAttribute('aria-selected', 'true');
        const scanned = page.locator('[data-compare-table="Just scanned"]');
        await expect(scanned.locator('[data-compare-card]')).toHaveCount(2);
        await expect(scanned.locator('[data-best-copy="true"]')).toHaveCount(0);
        await expect(scanned.locator('td[data-cleanup-action]')).toHaveCount(2);
      });

      const table = page.locator('[data-compare-table="Gastodon"]');
      await test.step('Same card: the two Gastodons side by side, one Best copy; Girros has nothing to compare with', async () => {
        await page.getByRole('tab', { name: /Same card/ }).click();
        await expect(page.getByRole('tab', { name: /Same card/ })).toHaveAttribute('aria-selected', 'true');
        await expect(page.locator('[data-compare-group="Gastodon"]')).toBeVisible({ timeout: 30_000 });
        await expect(table.locator('[data-compare-card]')).toHaveCount(2);
        await expect(table.locator('[data-best-copy="true"]')).toHaveCount(1);
        await expect(page.locator('[data-compare-loose-card="Girros"]')).toHaveCount(1);
      });

      await test.step('Suggested action: each Gastodon has a lock / assign / meld suggestion under its stats, Girros too', async () => {
        await expect(table.locator('td[data-cleanup-action]')).toHaveCount(2);
        await expect(table.locator('td[data-cleanup-action="keep"]')).toHaveCount(0); // guests have no sets
        await expect(page.locator('[data-compare-loose-card="Girros"] [data-cleanup-action]')).toHaveCount(1);
      });

      await test.step('Still there after a reload (this device only)', async () => {
        await page.reload();
        await expect(table.locator('[data-compare-card]')).toHaveCount(2, { timeout: 30_000 });
      });

      await test.step('Guests are asked to sign in to save', async () => {
        await table.getByRole('checkbox').first().check();
        await expect(page.locator('[data-compare-actions]')).toContainText('1 selected');
        await expect(page.getByRole('button', { name: 'Sign in to save' })).toBeVisible();
      });

      await test.step('Clear the compare list', async () => {
        await page.getByRole('button', { name: 'Clear all' }).click();
        await page.getByRole('button', { name: 'Clear list', exact: true }).click();
        await expect(page.locator('[data-compare-empty]')).toBeVisible();
      });
    });

    test('Compare and My Cards pages: empty compare list, My Cards asks guests to sign in', async ({ page }) => {
      await page.goto('/gallery/compare');
      await expect(page.locator('[data-compare-empty]')).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('[data-compare-empty]')).toContainText('Your compare list is empty');

      await page.goto('/gallery/my-cards');
      await expect(page.locator('[data-my-cards-signed-out]')).toBeVisible({ timeout: 30_000 });
    });
  });

  test.describe('Visage cards — update from a screen recording', () => {
    // tests/fixtures/visage-video/frost-sample.webm: an iPhone screen recording of 11 Ink of Frost
    // cards (made smaller and turned into WebM, which Playwright's Chromium can play).
    test('finds and reads every card in the video, with the in-game lock, then adds them to the compare list', async ({ page }) => {
      test.setTimeout(300_000);
      await page.goto('/gallery/my-cards');
      await page.getByRole('button', { name: 'Update from a video' }).click();
      const dialog = page.getByRole('dialog', { name: 'Update from a video' });
      await dialog.locator('input[type="file"]').setInputFiles(path.join(VIDEO_FIXTURES, 'frost-sample.webm'));

      const review = dialog.locator('[data-video-review]');
      await test.step('Every card found and read', async () => {
        await expect(review).toBeVisible({ timeout: 240_000 });
        await expect(review.locator('[data-video-card]')).toHaveCount(11);
        await expect(review.locator('[data-video-ink]')).toHaveAttribute('data-video-ink', 'frost');
        await expect(review.locator('[data-video-card][data-included="true"]')).toHaveCount(11);
        for (const [name, n] of [['Nergigante', 1], ['Radiant Legiana', 2], ['Gajau', 3], ['Radiant Radobaan', 2], ['Kelbi', 2], ['Raphinos', 1]] as const) {
          await expect.soft(review.locator(`[data-video-card="${name}"]`), name).toHaveCount(n);
        }
      });

      await test.step('The gold padlock is read as locked', async () => {
        await expect(review.locator('[data-video-card][data-locked="true"]')).toHaveCount(5);
        await expect(review.locator('[data-video-card="Kelbi"][data-locked="true"]')).toHaveCount(1);
        await expect(review.locator('[data-video-card="Nergigante"]')).toHaveAttribute('data-locked', 'true');
      });

      await test.step('Guests add them to the compare list', async () => {
        await dialog.getByRole('button', { name: 'Add 11 to compare list' }).click();
        await expect(dialog.locator('[data-video-done]')).toContainText('11 cards added to the compare list');
        await dialog.getByRole('link', { name: /Compare/ }).click();
        await expect(page).toHaveURL(/\/gallery\/compare$/);
        // Coming from My Cards, Compare opens on "Same ink & cost"; the three Gajau are a "Same card" group
        await expect(page.getByRole('tab', { name: /Same ink & cost/ })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
        await page.getByRole('tab', { name: /Same card/ }).click();
        await expect(page.locator('[data-compare-group="Gajau"]')).toContainText('×3');
      });
    });
  });

  test.describe('Ink set bonuses — Build Planner, Visage Set Builder & Armory', () => {
    /** Pick a visage card in a Build Planner slot by searching its name. */
    async function pickPlannerVisage(page: Page, slot: 'core' | 2 | 3 | 4 | 5, name: string): Promise<void> {
      const slotEl = page.locator(`[data-visage-slot="${slot}"]`);
      await slotEl.locator('button').first().click();
      const dropdown = slotEl.locator('[data-dropdown-open="true"]');
      await dropdown.locator('input[type="text"]').fill(name);
      await dropdown.locator(`button[title^="${name}"]`).first().click();
    }

    /** Slots 2–5 (Build Planner and Build Set): pick the ink, then the points, with the two balls. */
    async function pickSupport(page: Page, slot: 2 | 3 | 4 | 5, ink: string, points: number): Promise<void> {
      const editor = page.locator(`[data-support-editor="${slot}"]:visible`).first();
      await editor.locator('button').first().click();
      await editor.locator(`[data-support-menu="ink"] [data-support-ink="${ink}"]`).click();
      await editor.locator('[data-support-points-ball]').click();
      await editor.locator(`[data-support-menu="points"] [data-support-points="${points}"]`).click();
      await expect(editor.locator(`[data-support-slot="${ink}:${points}"]`)).toBeVisible();
    }

    test('Build Planner: Ink of Might shows real 2pc/4pc bonuses and activates at 4 cards', async ({ page }) => {
      await page.goto('/armory/planner');
      await expect(page.locator('[data-visage-slot="core"]')).toBeVisible();

      await pickPlannerVisage(page, 'core', 'Radiant Anjanath');

      const might = page.locator('[data-ink-set="might"]');
      await expect(might).toBeVisible();
      await expect(might).toContainText('Ink of Might');
      await expect(might).not.toContainText('Bonus data not yet available');

      // 4 pips total, 1 filled, milestones on pips 2 & 4
      await expect(might.locator('[data-ink-pip]')).toHaveCount(4);
      await expect(might.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(1);
      await expect(might.locator('[data-ink-pip="2"]')).toHaveAttribute('data-milestone', 'true');
      await expect(might.locator('[data-ink-pip="4"]')).toHaveAttribute('data-milestone', 'true');

      const t2 = might.locator('[data-threshold-pieces="2"]');
      const t4 = might.locator('[data-threshold-pieces="4"]');
      await expect(t2).toContainText(/Physical Damage \+5%/i);
      await expect(t2).toHaveAttribute('data-achieved', 'false');
      await expect(t4).toContainText(/After landing a critical hit, physical damage \+12% for 60s/i);
      await expect(t4).toHaveAttribute('data-achieved', 'false');

      // Auto-fill slots 2–5 with Might cards → activates both 2pc and 4pc
      await page.getByRole('button', { name: /Auto-fill Might/i }).click();
      await expect(might.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(4);
      await expect(t2).toHaveAttribute('data-achieved', 'true');
      await expect(t4).toHaveAttribute('data-achieved', 'true');
    });

    test('Build Planner: Kushala Daora’s Tempest shows 1pc/2pc bonuses with 2 pips', async ({ page }) => {
      await page.goto('/armory/planner');
      await expect(page.locator('[data-visage-slot="core"]')).toBeVisible();

      await pickPlannerVisage(page, 'core', 'Kushala Daora');

      const tempest = page.locator('[data-ink-set="kushala_daoras_tempest"]');
      await expect(tempest).toBeVisible();
      await expect(tempest).toContainText("Kushala Daora's Tempest");
      await expect(tempest).not.toContainText('Bonus data not yet available');

      // 1pc/2pc set → 2 pips (not 4), pip 1 filled, milestones on pips 1 & 2
      await expect(tempest.locator('[data-ink-pip]')).toHaveCount(2);
      await expect(tempest.locator('[data-ink-pip="1"]')).toHaveAttribute('data-filled', 'true');
      await expect(tempest.locator('[data-ink-pip="1"]')).toHaveAttribute('data-milestone', 'true');
      await expect(tempest.locator('[data-ink-pip="2"]')).toHaveAttribute('data-filled', 'false');
      await expect(tempest.locator('[data-ink-pip="2"]')).toHaveAttribute('data-milestone', 'true');

      const t1 = tempest.locator('[data-threshold-pieces="1"]');
      const t2 = tempest.locator('[data-threshold-pieces="2"]');
      await expect(t1).toContainText(/Elemental Damage \+2%, increased to 5% when the monster is suppressed/i);
      await expect(t1).toHaveAttribute('data-achieved', 'true');
      await expect(t2).toContainText(/Elemental Damage \+3%, increased to 10% when the monster is suppressed/i);
      await expect(t2).toHaveAttribute('data-achieved', 'false');
      await expect(tempest).toContainText('1 more card for 2-piece bonus');
    });

    test('Build Planner: live Supabase bonuses replace old placeholder/missing inks (Flames & Grace)', async ({ page }) => {
      await page.goto('/armory/planner');
      await expect(page.locator('[data-visage-slot="core"]')).toBeVisible();

      // Rathian (Flames) — previously showed fabricated "Fireblight" placeholder text
      await pickPlannerVisage(page, 'core', 'Rathian');
      const flames = page.locator('[data-ink-set="flames"]');
      await expect(flames).toBeVisible();
      await expect(flames).toContainText(/Fire Damage \+5%/i);
      await expect(flames).toContainText(/fire damage \+24% for 20s/i);
      await expect(flames).not.toContainText(/Fireblight/i);

      // Pukei-Pukei (Grace) — previously missing ("Bonus data not yet available.")
      await pickSupport(page, 2, 'grace', 3);
      const grace = page.locator('[data-ink-set="grace"]');
      await expect(grace).toBeVisible();
      await expect(grace).not.toContainText('Bonus data not yet available');
      await expect(grace).toContainText(/Ultimate charge rate \+5%/i);
      await expect(grace).toContainText(/squad damage \+6\.5% for 60s/i);
    });

    test('Visage Set Builder: Tempest renders 2 pips (1pc/2pc) and Might renders 4 pips (2pc/4pc)', async ({ page }) => {
      // New sets start with Proof of Mastery — Hunting Master I on, so the Core card counts as 2
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/gallery/set');

      // "Plan the set" (every card), so cards you don't own can be added
      await page.getByRole('tab', { name: /Plan the set/ }).click();

      // Select Tempest set tab and add Kushala Daora
      const tempestTab = page.getByRole('button', { name: /^Tempest\b/ }).first();
      await expect(tempestTab).toBeVisible();
      await tempestTab.click();
      await expect(page.locator('#page-main')).toContainText('[ 1-Piece Set ]');
      await expect(page.locator('#page-main')).toContainText(/Elemental Damage \+2%, increased to 5% when the monster is suppressed/i);

      await page.locator('#page-main').getByRole('button', { name: /^Kushala Daora\b/ }).first().click();

      const tempestEffects = page.locator('[data-ink-set="kushala_daoras_tempest"]:visible').first();
      await expect(tempestEffects).toBeVisible();
      await expect(tempestEffects.locator('[data-ink-pip]')).toHaveCount(2);
      await expect(tempestEffects.locator('[data-ink-pip="1"]')).toHaveAttribute('data-filled', 'true');
      await expect(tempestEffects.locator('[data-ink-pip="2"]')).toHaveAttribute('data-filled', 'true');
      await expect(tempestEffects.locator('[data-threshold-pieces="1"]')).toHaveAttribute('data-achieved', 'true');
      await expect(tempestEffects.locator('[data-threshold-pieces="2"]')).toHaveAttribute('data-achieved', 'true');

      // Select Might set tab and add two Might cards
      const mightTab = page.getByRole('button', { name: /^Might\b/ }).first();
      await mightTab.click();
      await expect(page.locator('#page-main')).toContainText(/Physical Damage \+5%/i);
      await expect(page.locator('#page-main')).toContainText(/physical damage \+12% for 60s/i);

      await page.locator('#page-main').getByRole('button', { name: /^Kulu-Ya-Ku\b/ }).first().click();
      await page.locator('#page-main').getByRole('button', { name: /^Kestodon\b/ }).first().click();

      const mightEffects = page.locator('[data-ink-set="might"]:visible').first();
      await expect(mightEffects).toBeVisible();
      await expect(mightEffects.locator('[data-ink-pip]')).toHaveCount(4);
      await expect(mightEffects.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(2);
      await expect(mightEffects.locator('[data-threshold-pieces="2"]')).toHaveAttribute('data-achieved', 'true');
      await expect(mightEffects.locator('[data-threshold-pieces="4"]')).toHaveAttribute('data-achieved', 'false');
    });

    test('Armory: ink filter includes both Ink of Might and Kushala Daora’s Tempest', async ({ page }) => {
      await page.goto('/armory');
      const inkFilter = page.locator('select').filter({ has: page.locator('option', { hasText: 'All Inks' }) });
      await expect(inkFilter).toBeVisible();
      await expect(inkFilter.locator('option[value="might"]')).toHaveText('Ink of Might');
      await expect(inkFilter.locator('option[value="kushala_daoras_tempest"]')).toHaveText("Kushala Daora's Tempest");
    });

    test('Build Planner: Proof of Mastery — Hunting Master I counts Core card as 2 for any ink', async ({ page }) => {
      await page.goto('/armory/planner');
      await expect(page.locator('[data-visage-slot="core"]')).toBeVisible();

      const masteryCheckbox = page.getByRole('checkbox', { name: /Proof of Mastery.*Hunting Master I/i });
      // Hidden before any Core card is equipped
      await expect(masteryCheckbox).toHaveCount(0);

      // 1) Kushala Daora's Tempest (1pc/2pc): 1 Core card + Hunting Master I → counts as 2 → BOTH 1pc & 2pc active!
      await pickPlannerVisage(page, 'core', 'Kushala Daora');
      await expect(masteryCheckbox).toBeVisible();
      await expect(masteryCheckbox).not.toBeChecked();

      const tempest = page.locator('[data-ink-set="kushala_daoras_tempest"]');
      await expect(tempest.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(1);
      await expect(tempest.locator('[data-threshold-pieces="2"]')).toHaveAttribute('data-achieved', 'false');

      await masteryCheckbox.check();
      await expect(tempest.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(2);
      await expect(tempest.locator('[data-threshold-pieces="1"]')).toHaveAttribute('data-achieved', 'true');
      await expect(tempest.locator('[data-threshold-pieces="2"]')).toHaveAttribute('data-achieved', 'true');

      // 2) Ink of Might (2pc/4pc): 1 Core card alone counts as 2 → 2pc active immediately!
      await pickPlannerVisage(page, 'core', 'Radiant Anjanath');
      const might = page.locator('[data-ink-set="might"]');
      const might2 = might.locator('[data-threshold-pieces="2"]');
      const might4 = might.locator('[data-threshold-pieces="4"]');
      await expect(might.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(2);
      await expect(might2).toHaveAttribute('data-achieved', 'true');
      await expect(might4).toHaveAttribute('data-achieved', 'false');

      // 3) Add 2 more Might cards (3 cards, counts as 4) + 2 Flames cards → 4pc Might + 2pc Flames all active!
      await pickSupport(page, 2, 'might', 1);
      await pickSupport(page, 3, 'might', 1);
      await pickSupport(page, 4, 'flames', 3);
      await pickSupport(page, 5, 'flames', 3);

      await expect(might.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(4);
      await expect(might2).toHaveAttribute('data-achieved', 'true');
      await expect(might4).toHaveAttribute('data-achieved', 'true');
      await expect(page.locator('[data-ink-set="flames"] [data-threshold-pieces="2"]')).toHaveAttribute('data-achieved', 'true');

      // Uncheck → Might drops from 4 to 3 (4pc no longer achieved)
      await masteryCheckbox.uncheck();
      await expect(might.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(3);
      await expect(might4).toHaveAttribute('data-achieved', 'false');
    });

    test('Visage Set Builder: Hunting Master I counts Core as 2 and Auto-fill populates slots 2–5', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/gallery/set');
      await page.getByRole('tab', { name: /Plan the set/ }).click();

      // New sets start with Proof of Mastery — Hunting Master I on (most hunters have it)
      const masteryCheckbox = page.getByRole('checkbox', { name: /Proof of Mastery.*Hunting Master I/i }).first();
      await expect(masteryCheckbox).toBeVisible();
      await expect(masteryCheckbox).toBeChecked();

      // 1) Tempest in Core + Hunting Master I → counts as 2 → BOTH 1pc & 2pc active; off → only 1pc
      await page.getByRole('button', { name: /^Tempest\b/ }).first().click();
      await page.locator('#page-main').getByRole('button', { name: /^Kushala Daora\b/ }).first().click();

      const tempestEffects = page.locator('[data-ink-set="kushala_daoras_tempest"]:visible').first();
      await expect(tempestEffects.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(2);
      await expect(tempestEffects.locator('[data-threshold-pieces="2"]')).toHaveAttribute('data-achieved', 'true');

      await masteryCheckbox.uncheck();
      await expect(tempestEffects.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(1);
      await expect(tempestEffects.locator('[data-threshold-pieces="2"]')).toHaveAttribute('data-achieved', 'false');

      // 2) Clear (back to a new set: Mastery I on again), put Radiant Anjanath (Might) in Core → counts as 2 → 2pc active
      await page.getByRole('button', { name: 'Clear', exact: true }).click();
      await expect(masteryCheckbox).toBeChecked();
      await page.getByRole('button', { name: /^Might\b/ }).first().click();
      await page.locator('#page-main').getByRole('button', { name: /^Radiant Anjanath\b/ }).first().click();

      const mightEffects = page.locator('[data-ink-set="might"]:visible').first();
      const might2 = mightEffects.locator('[data-threshold-pieces="2"]');
      const might4 = mightEffects.locator('[data-threshold-pieces="4"]');

      await expect(mightEffects.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(2);
      await expect(might2).toHaveAttribute('data-achieved', 'true');
      await expect(might4).toHaveAttribute('data-achieved', 'false');

      // 3) Uncheck Mastery I and click Auto-fill Might → fills slots 2–5 and activates 4pc
      await masteryCheckbox.uncheck();
      await expect(mightEffects.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(1);

      await page.locator('button:visible').filter({ hasText: /Auto-fill Might/i }).first().click();
      await expect(mightEffects.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(4);
      await expect(might2).toHaveAttribute('data-achieved', 'true');
      await expect(might4).toHaveAttribute('data-achieved', 'true');
    });

    test('Build Planner: slots 2–5 are an ink and points; Auto-fill only fills the empty ones', async ({ page }) => {
      await page.goto('/armory/planner');
      await expect(page.locator('[data-visage-slot="core"]')).toBeVisible();
      await pickPlannerVisage(page, 'core', 'Radiant Anjanath');
      const might = page.locator('[data-ink-set="might"]');
      await expect(might.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(1);

      // Choosing an ink takes the highest points that fit; the points ball changes them
      const slot2 = page.locator('[data-support-editor="2"]');
      await slot2.locator('button').first().click();
      await slot2.locator('[data-support-menu="ink"] [data-support-ink="grace"]').click();
      await expect(slot2.locator('[data-support-slot="grace:4"]')).toBeVisible();
      await slot2.locator('[data-support-points-ball]').click();
      await slot2.locator('[data-support-menu="points"] [data-support-points="1"]').click();
      await expect(slot2.locator('[data-support-slot="grace:1"]')).toBeVisible();

      // Auto-fill keeps slot 2 and fills 3–5 with Might, highest first: 4, 3, 1 (3 + 1 + 8 = 12)
      await page.getByRole('button', { name: /Auto-fill Might/i }).click();
      await expect(slot2.locator('[data-support-slot="grace:1"]')).toBeVisible();
      await expect(page.locator('[data-support-editor="3"] [data-support-slot="might:4"]')).toBeVisible();
      await expect(page.locator('[data-support-editor="4"] [data-support-slot="might:3"]')).toBeVisible();
      await expect(page.locator('[data-support-editor="5"] [data-support-slot="might:1"]')).toBeVisible();
      await expect(might.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(4);
      await expect(page.getByText('12 / 12 pts')).toBeVisible();

      // Clear slot empties it again
      await slot2.locator('button').first().click();
      await slot2.getByRole('button', { name: /Clear slot/ }).click();
      await expect(slot2.locator('[data-support-slot]')).toHaveCount(0);
    });

    test('Visage Set Builder: slots 2–5 are an ink and points; Auto-fill only fills the empty ones', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/gallery/set');
      await page.getByRole('tab', { name: /Plan the set/ }).click();

      // Radiant Anjanath in the Core (Hunting Master I is on for new sets → counts as 2)
      await page.getByRole('button', { name: /^Might\b/ }).first().click();
      await page.locator('#page-main').getByRole('button', { name: /^Radiant Anjanath\b/ }).first().click();
      const mightEffects = page.locator('[data-ink-set="might"]:visible').first();
      await expect(mightEffects.locator('[data-ink-pip][data-filled="true"]')).toHaveCount(2);

      // Slot 2: Grace, 1 point
      await pickSupport(page, 2, 'grace', 1);

      // Auto-fill Might keeps slot 2 and fills 3–5
      await page.locator('button:visible').filter({ hasText: /Auto-fill Might/i }).first().click();
      await expect(page.locator('[data-support-editor="2"]:visible [data-support-slot="grace:1"]').first()).toBeVisible();
      await expect(page.locator('[data-support-editor="3"]:visible [data-support-slot="might:4"]').first()).toBeVisible();
      await expect(page.locator('[data-support-editor="4"]:visible [data-support-slot="might:3"]').first()).toBeVisible();
      await expect(page.locator('[data-support-editor="5"]:visible [data-support-slot="might:1"]').first()).toBeVisible();
      await expect(mightEffects.locator('[data-threshold-pieces="4"]')).toHaveAttribute('data-achieved', 'true');
    });
  });
});
