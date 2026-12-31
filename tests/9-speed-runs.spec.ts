// Speed runs (/speed-runs). Read-only: uses whatever boards and runs are live.
// Needs the speed run migrations up to 20261230000001.
import { test, expect } from './support/fixtures';

test.describe('Speed runs', () => {
  test('Opens on a board with a run on it', async ({ page }) => {
    await page.goto('/speed-runs');
    // The board that got a run most recently, or every hunt while there are no runs at all
    await expect(page.locator('#page-main').locator('[data-run], [data-hunt]').first()).toBeVisible({ timeout: 30_000 });
  });

  test('Every Extreme Free Hunt is listed, and each one has its own board', async ({ page }) => {
    await page.goto('/speed-runs?board=extreme');
    const main = page.locator('#page-main');
    const hunts = main.locator('[data-hunt]');
    await expect(hunts.first()).toBeVisible({ timeout: 30_000 });
    expect(await hunts.count()).toBeGreaterThan(20);
    await hunts.first().getByRole('link').first().click();
    await expect(page).toHaveURL(/board=extreme-\d+/);
    await expect(main.getByText('1:30', { exact: true })).toBeVisible();
    // The tab goes back to all of them
    await main.getByRole('button', { name: 'Extreme Free Hunt' }).click();
    await expect(hunts.first()).toBeVisible();
  });

  test('Arena shows this week, and switches to Squad and Apex Challenge', async ({ page }) => {
    await page.goto('/speed-runs');
    const main = page.locator('#page-main');
    await main.getByRole('button', { name: 'Arena' }).click({ timeout: 30_000 });
    await expect(main.getByRole('group', { name: 'Arena type' })).toBeVisible({ timeout: 30_000 });
    await expect(main.getByRole('button', { name: 'Solo' })).toHaveAttribute('aria-pressed', 'true');
    // S rank and the time limit come from the game data
    await expect(main.getByText('3:30', { exact: true })).toBeVisible();
    await expect(main.getByText('8:00', { exact: true })).toBeVisible();
    // Solo offers three adventurers, plus Everyone
    await expect(main.getByRole('group', { name: 'Adventurer' }).getByRole('button')).toHaveCount(4);

    await main.getByRole('button', { name: 'Squad' }).click();
    await expect(page).toHaveURL(/board=arena-w\d+-squad/);

    await main.getByRole('button', { name: 'Apex Challenge' }).click();
    // Apex Challenge opens on its hardest difficulty
    await expect(page).toHaveURL(/board=apex-s\d+-apex/);
    await expect(main.getByText('12:00', { exact: true })).toBeVisible();
    await main.getByRole('button', { name: 'Co-op' }).click();
    await expect(page).toHaveURL(/coop=1/);
  });

  test('Radiant Hunt shows its bonus adventurers, and Monster Challenge its tiers', async ({ page }) => {
    await page.goto('/speed-runs');
    const main = page.locator('#page-main');
    await main.getByRole('button', { name: 'Radiant Hunt' }).click({ timeout: 30_000 });
    await expect(page).toHaveURL(/board=radiant-w\d+/);
    await expect(main.getByText('Bonus coins').first()).toBeVisible();

    await main.getByRole('button', { name: 'Monster Challenge' }).click();
    await expect(page).toHaveURL(/board=monster-c\d+-t1/);
    const tiers = main.getByRole('group', { name: 'Master tier' }).getByRole('button');
    await expect(tiers).toHaveCount(4);
    // The next cycle is a spoiler, so visitors get a link to the setting instead
    await expect(main.getByText('What’s coming next is hidden')).toBeVisible();
    await expect(main.getByRole('link', { name: /Show Spoilers/ })).toHaveAttribute('href', '/settings');
    await tiers.nth(3).click();
    await expect(page).toHaveURL(/board=monster-c\d+-t4/);
  });

  test('Limited-time events are in one place, past ones included', async ({ page }) => {
    await page.goto('/speed-runs?board=event-when-lightning-trembles');
    const main = page.locator('#page-main');
    await expect(main.getByText('Ranked by Challenge Level, then time.')).toBeVisible({ timeout: 30_000 });
    // This event is for one hunter only
    await expect(main.getByRole('group', { name: 'Hunters' })).toHaveCount(0);
    await main.getByRole('link', { name: 'When Steelwing Descends' }).click();
    await expect(page).toHaveURL(/board=event-when-steelwing-descends/);
    await expect(main.getByText('This event is over.')).toBeVisible();
    await expect(main.getByRole('group', { name: 'Hunters' })).toBeVisible();
  });

  test('The home page points to the current event or Arena', async ({ page }) => {
    await page.goto('/');
    const panel = page.locator('section[aria-labelledby="run-spotlight-title"]');
    await expect(panel).toBeVisible({ timeout: 30_000 });
    await expect(panel.getByText(/Ends (in|within)/)).toBeVisible();
    // "Add your run" goes to the form, which asks visitors to sign in
    await panel.getByRole('link', { name: 'Add your run' }).click();
    await expect(page).toHaveURL(/speed-runs\/?\?board=/);
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Create one' })).toBeVisible({ timeout: 30_000 });
  });

  test('The event invite can be put off, or closed for the day', async ({ page }) => {
    // As a visitor who has already looked at a few pages
    await page.addInitScript(() => {
      if (!localStorage.getItem('fg_run_invite')) localStorage.setItem('fg_run_invite', JSON.stringify({ pages: 5 }));
    });
    const invite = page.getByRole('complementary', { name: 'Speed run invite' });
    await page.goto('/monsters');
    // Nothing to show while no event is running
    test.skip(!(await invite.waitFor({ timeout: 15_000 }).then(() => true, () => false)), 'No event is running');
    await invite.getByRole('button', { name: 'Remind me later' }).click();
    await expect(invite).toHaveCount(0);
    // It comes back after 3 to 5 more pages
    for (const path of ['/weapons', '/buddies', '/monsters', '/weapons', '/buddies']) await page.goto(path);
    await expect(invite).toBeVisible({ timeout: 15_000 });
    await invite.getByRole('button', { name: 'Close for today' }).click();
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('fg_run_invite')!);
      localStorage.setItem('fg_run_invite', JSON.stringify({ ...state, from: 0 }));
    });
    await page.goto('/weapons');
    await page.waitForTimeout(8_000);
    await expect(invite).toHaveCount(0);
  });

  test('Speed run notifications can be turned off in the settings', async ({ page }) => {
    await page.goto('/settings');
    const setting = page.getByRole('button', { name: 'Speed Run Notifications' });
    await expect(setting).toHaveAttribute('aria-pressed', 'true', { timeout: 30_000 });
    await setting.click();
    await page.getByRole('button', { name: 'Save Preferences' }).first().click();
    // Visitors who aren't signed in keep it in this browser
    await page.reload();
    await expect(setting).toHaveAttribute('aria-pressed', 'false', { timeout: 30_000 });
  });

  test('Adding a run asks visitors to sign in', async ({ page }) => {
    await page.goto('/speed-runs');
    await page.getByRole('button', { name: 'Add your run' }).click({ timeout: 30_000 });
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Create one' })).toBeVisible();
  });

  test('A board that is no longer kept opens the latest one', async ({ page }) => {
    await page.goto('/speed-runs?board=arena-w1-solo');
    await expect(page.getByText('That board isn’t open.')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('group', { name: 'Arena type' })).toBeVisible();
  });
});
