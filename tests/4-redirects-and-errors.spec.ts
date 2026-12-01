// Old URLs still land on the right page; unknown URLs show "Page not found".
import { expect, test } from './support/fixtures';
import { checkPage } from './support/page-check';
import { IS_BUILD, legacyRedirects, normalisePath } from './support/site';

test.describe('Legacy redirects', () => {
  for (const r of legacyRedirects()) {
    test(`${r.from} → ${r.to}`, async ({ page }) => {
      await page.goto(r.from);
      // In the build Cloudflare redirects; on the dev server the app does it.
      await expect
        .poll(() => normalisePath(new URL(page.url()).pathname), { message: 'landed on' })
        .toBe(normalisePath(r.to));
    });
  }
});

test.describe('Unknown URLs', () => {
  test('show the Page not found page', async ({ page }) => {
    await checkPage(page, '/this-page-does-not-exist-e2e', {
      expectNotFound: true,
      // Cloudflare serves 404.html with a real 404; the dev server always answers 200.
      status: IS_BUILD ? 404 : undefined,
    });
  });

  test('unknown reference page shows Page not found', async ({ page }) => {
    await checkPage(page, '/monsters/no-such-monster-e2e/', {
      expectNotFound: true,
      status: IS_BUILD ? 404 : undefined,
    });
  });
});
