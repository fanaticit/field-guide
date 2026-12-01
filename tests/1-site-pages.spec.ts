// Every page in src/seo/pages.ts, plus the browser-only pages.
import { test } from './support/fixtures';
import { checkPage } from './support/page-check';
import { BROWSER_ONLY_PAGES, PAGES } from './support/site';

// Pages that set their own tab title from data (e.g. the latest patch name).
const DATA_TITLES = new Set(['/updates']);

test.describe('Site pages', () => {
  for (const page of Object.values(PAGES)) {
    test(`${page.heading} (${page.path})`, async ({ page: tab }) => {
      await checkPage(tab, page.path, { title: DATA_TITLES.has(page.path) ? undefined : page.title });
    });
  }
});

test.describe('Browser-only pages', () => {
  for (const page of BROWSER_ONLY_PAGES) {
    test(`${page.name} (${page.path})`, async ({ page: tab }) => {
      await checkPage(tab, page.path);
    });
  }
});
