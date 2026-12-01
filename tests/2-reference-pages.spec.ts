// Reference lists (/monsters/ …) and a sample of their detail pages.
// ALL_PAGES=1 opens every detail page instead of first / middle / last.
import { expect, test } from './support/fixtures';
import { checkPage, sample } from './support/page-check';
import { ALL_PAGES, REFERENCE, REFERENCE_KINDS, referenceDetailPaths } from './support/site';

test.describe('Reference lists', () => {
  for (const kind of REFERENCE_KINDS) {
    test(`${REFERENCE[kind].plural} (/${kind}/)`, async ({ page }) => {
      await checkPage(page, `/${kind}/`, { title: REFERENCE[kind].title });
    });
  }
});

test.describe('Reference detail pages', () => {
  for (const kind of REFERENCE_KINDS) {
    test(`${REFERENCE[kind].singular} pages`, async ({ page, request }) => {
      const all = await referenceDetailPaths(request, kind);
      expect(all.length, `No /${kind}/… pages in the sitemap`).toBeGreaterThan(0);
      const chosen = ALL_PAGES ? all : sample(all, 3);
      test.setTimeout(30_000 + chosen.length * 25_000);
      test.info().annotations.push({ type: 'checked', description: `${chosen.length} of ${all.length} pages` });
      for (const path of chosen) {
        await test.step(path, async () => {
          await checkPage(page, path);
        });
      }
    });
  }
});
