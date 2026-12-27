// Speed runs (/speed-runs). Read-only: uses whatever boards and runs are live.
// Needs the speed run migrations up to 20261227000003.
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
