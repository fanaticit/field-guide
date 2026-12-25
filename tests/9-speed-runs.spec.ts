// Speed runs (/speed-runs). Read-only: uses whatever boards and runs are live.
// Needs the migration 20261225000003_speed_runs.sql.
import { test, expect } from './support/fixtures';

test.describe('Speed runs', () => {
  test('Opens on this week’s Arena, and switches to Squad and Apex Challenge', async ({ page }) => {
    await page.goto('/speed-runs');
    const main = page.locator('#page-main');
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
    await expect(page).toHaveURL(/board=apex-s\d+-normal/);
    await expect(main.getByText('12:00', { exact: true })).toBeVisible();
    await main.getByRole('button', { name: 'Co-op' }).click();
    await expect(page).toHaveURL(/coop=1/);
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
