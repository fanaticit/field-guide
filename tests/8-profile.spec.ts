// Hunter profiles (/profile/<user id>): opened from the author's name on a
// community build. Read-only: uses whatever builds are shared right now.
import { test, expect } from './support/fixtures';

test.describe('Hunter profile', () => {
  test('An author’s name on a build opens their profile, with that build on it', async ({ page }) => {
    await page.goto('/armory');
    const author = page.locator('[data-author]').first();
    await expect(author).toBeVisible({ timeout: 30_000 });
    const userId = await author.getAttribute('data-author');
    const username = (await author.textContent())!.trim();
    const buildLink = await author.locator('xpath=ancestor::a[1]').getAttribute('href');

    await author.click();
    await expect(page).toHaveURL(new RegExp(`/profile/${userId}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Hunter ${userId!.slice(0, 8).toUpperCase()}`);
    await expect(page.locator(`#page-main a[href="${buildLink}"]`)).toBeVisible({ timeout: 30_000 });
    // The page shows the Hunter ID only
    await expect(page.locator('#page-main').getByText(username, { exact: true })).toHaveCount(0);
  });

  test('An unknown ID shows Page not found', async ({ page }) => {
    await page.goto('/profile/00000000-0000-4000-8000-000000000000');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible({ timeout: 30_000 });
  });
});

test.describe('Registering', () => {
  test('The registration form asks for a username and explains a bad one', async ({ page }) => {
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Sign in / Register' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Create one' }).click();
    await dialog.getByLabel('Username').fill('not allowed!');
    await dialog.getByLabel('Email').fill('nobody@example.com');
    await dialog.locator('#signup-password').fill('only-a-test-1');
    await dialog.locator('#signup-human').fill('0');
    await dialog.getByRole('button', { name: 'Create account' }).click();
    await expect(dialog.getByText(/Username: Use 3–24 letters/)).toBeVisible();
  });
});
