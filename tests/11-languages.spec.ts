// ─────────────────────────────────────────────────────────────
// The site in Simplified Chinese, Traditional Chinese and Japanese.
//
// Skipped in the normal run (English only). Turn it on with TEST_LANGS:
//   TEST_LANGS=all npx playwright test tests/11-languages.spec.ts
//   TEST_LANGS=ja  npm run test:quick -- tests/11-languages.spec.ts
//   npm run test:langs            (all languages, against a fresh build)
// Run it when pages are added or wording changes.
//
// For each language it checks that:
//   • every piece of the site's wording has a translation (no gaps, no
//     {placeholders} the English doesn't have) — fix with
//     `node scripts/i18n/report.mjs --missing`
//   • every page in src/seo/pages.ts loads at /<lang>/…, in that language:
//     <html lang>, translated tab title, Chinese/Japanese text on the page,
//     language links and hreflang alternates
//   • the reference lists and a sample of reference pages load
//   • the sitemap lists the language's pages, and unknown URLs show the
//     not-found page in that language
//   • a browser that chose the language is taken to it from English
//     addresses, and the sign-in / sign-up forms offer the language
// ─────────────────────────────────────────────────────────────
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { checkPage, sample } from './support/page-check';
import {
  ALL_PAGES,
  BROWSER_ONLY_PAGES,
  LANGUAGES,
  PAGES,
  REFERENCE,
  REFERENCE_KINDS,
  TEST_LANGUAGES,
  normalisePath,
  referenceDetailPaths,
  sitemapPaths,
  type TestLanguage,
} from './support/site';
// @ts-expect-error — plain JavaScript helper shared with scripts/i18n/report.mjs
import { collectKeys, loadGameNames, unknownPlaceholders } from '../scripts/i18n/keys.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_TITLES = new Set(['/updates']); // tab title comes from data (the latest patch)
const SITE_SUFFIX = ' | MHO Field Guide';
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/g;
/** How each language names itself on the site */
const NATIVE: Record<string, string> = { 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文', ja: '日本語' };

type Messages = Record<string, string>;

function messages(lang: TestLanguage): Messages {
  return JSON.parse(readFileSync(path.join(ROOT, 'src', 'i18n', 'messages', `${lang.code}.json`), 'utf8'));
}

/** The same lookup the site does: dictionary first, then the game's own names. */
function translator(lang: TestLanguage) {
  const dict = messages(lang);
  const names: Messages = loadGameNames(ROOT, lang.code);
  return (text: string) => dict[text] || names[text] || text;
}

const withPrefix = (lang: TestLanguage, p: string) => (p === '/' ? `/${lang.prefix}/` : `/${lang.prefix}${p}`);

/** Checks every page in a language has: <html lang>, Chinese/Japanese text, language links, hreflang. */
async function checkLanguage(page: Page, lang: TestLanguage, where: string) {
  await expect.soft(page.locator('html'), `${where} — <html lang>`).toHaveAttribute('lang', lang.htmlLang);
  const main = (await page.locator('#page-main').innerText({ timeout: 2_000 }).catch(() => '')) ?? '';
  const cjk = main.match(CJK)?.length ?? 0;
  expect.soft(cjk, `${where} — page text should be in ${lang.label}`).toBeGreaterThan(10);
  await expect.soft(page.getByTestId('language-switcher').first(), `${where} — language links`).toBeVisible();
  const hreflang = await page.locator('head link[rel="alternate"][hreflang]').count();
  expect.soft(hreflang, `${where} — hreflang alternates`).toBeGreaterThanOrEqual(LANGUAGES.length + 2);
}

if (TEST_LANGUAGES.length === 0) {
  test('Languages (set TEST_LANGS=all to test Chinese and Japanese)', () => {
    test.skip(true, 'English-only run. Set TEST_LANGS=all (or zh-Hans, zh-Hant, ja) to test the other languages.');
  });
}

for (const lang of TEST_LANGUAGES) {
  const t = translator(lang);

  test.describe(`${lang.label} (/${lang.prefix}/)`, () => {
    test('every text has a translation', () => {
      const keys: Map<string, string[]> = collectKeys(ROOT);
      const dict = messages(lang);
      const names: Messages = loadGameNames(ROOT, lang.code);
      const missing = [...keys.keys()].filter((k) => !dict[k] && !names[k]);
      const badVars = [...keys.keys()]
        .filter((k) => dict[k] && unknownPlaceholders(k, dict[k]).length)
        .map((k) => `${k} → ${dict[k]}`);
      test.info().annotations.push({ type: 'checked', description: `${keys.size} texts` });
      expect.soft(missing.slice(0, 50), `${missing.length} texts have no ${lang.label} translation (node scripts/i18n/report.mjs --missing)`).toEqual([]);
      expect.soft(badVars.slice(0, 50), 'Translations using a {placeholder} the English text does not have').toEqual([]);
    });

    test('sitemap lists the pages', async ({ request }) => {
      const listed = new Set((await sitemapPaths(request)).map(normalisePath));
      const missing = Object.values(PAGES)
        .map((p) => normalisePath(withPrefix(lang, p.path)))
        .filter((p) => !listed.has(p));
      expect(missing, `${lang.label} pages missing from sitemap.xml`).toEqual([]);
    });

    for (const info of Object.values(PAGES)) {
      const url = withPrefix(lang, info.path);
      test(`${t(info.heading)} (${url})`, async ({ page }) => {
        const title = DATA_TITLES.has(info.path) ? undefined : t(info.title);
        await checkPage(page, url, { title });
        if (title) {
          // The English title must not be what shows (unless the words are the same in both).
          const shown = await page.title();
          if (t(info.title) !== info.title) expect.soft(shown.replace(SITE_SUFFIX, ''), `${url} — tab title is still English`).not.toBe(info.title);
        }
        await checkLanguage(page, lang, url);
      });
    }

    for (const info of BROWSER_ONLY_PAGES) {
      const url = withPrefix(lang, info.path);
      test(`${t(info.name)} (${url}, browser only)`, async ({ page }) => {
        await checkPage(page, url);
        await expect.soft(page.locator('html'), `${url} — <html lang>`).toHaveAttribute('lang', lang.htmlLang);
      });
    }

    for (const kind of REFERENCE_KINDS) {
      test(`${t(REFERENCE[kind].plural)} (/${lang.prefix}/${kind}/)`, async ({ page }) => {
        const url = `/${lang.prefix}/${kind}/`;
        await checkPage(page, url, { title: t(REFERENCE[kind].title) });
        await checkLanguage(page, lang, url);
      });
    }

    test('reference pages (sample)', async ({ page, request }) => {
      const chosen: string[] = [];
      for (const kind of REFERENCE_KINDS) {
        const all = await referenceDetailPaths(request, kind, lang.prefix);
        expect.soft(all.length, `No /${lang.prefix}/${kind}/… pages in the sitemap`).toBeGreaterThan(0);
        chosen.push(...(ALL_PAGES ? all : sample(all, 1)));
      }
      test.setTimeout(30_000 + chosen.length * 25_000);
      for (const url of chosen) {
        await test.step(url, async () => {
          await checkPage(page, url);
          await checkLanguage(page, lang, url);
        });
      }
    });

    test('unknown URLs show the not-found page in this language', async ({ page }) => {
      const url = `/${lang.prefix}/this-page-does-not-exist`;
      await page.goto(url);
      await expect(page.locator('h1', { hasText: t('Page not found') })).toBeVisible();
      await expect.soft(page.locator('html')).toHaveAttribute('lang', lang.htmlLang);
    });

    test('links stay in this language', async ({ page }) => {
      await page.goto(`/${lang.prefix}/monsters/`);
      const hrefs = await page.locator('#page-main a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
      const english = hrefs.filter((h) => !h.startsWith(`/${lang.prefix}/`) && !/\.[a-z0-9]+$/i.test(h.split('?')[0]));
      expect(english, 'Links on the page that go to the English site').toEqual([]);
    });

    test('a browser that chose this language opens English addresses in it', async ({ page }) => {
      await page.addInitScript((code) => localStorage.setItem('fg_lang', code), lang.code);
      await page.goto('/monsters/');
      await expect(page).toHaveURL(new RegExp(`/${lang.prefix}/monsters/$`));
      // Sign-in returns are left alone
      await page.goto('/?code=test');
      await expect(page).toHaveURL(/\/\?code=test$/);
    });

    test('sign-in and sign-up offer the language, starting with this one', async ({ page }) => {
      await page.goto(`/${lang.prefix}/settings`);
      await page.getByRole('button', { name: t('Sign in / Register') }).click();
      const dialog = page.getByRole('dialog');
      const picker = dialog.getByTestId('auth-language');
      await expect(picker.locator('[aria-pressed="true"]')).toHaveText(NATIVE[lang.code]);
      await dialog.getByRole('button', { name: t('Create one') }).click();
      await expect(picker.locator('[aria-pressed="true"]')).toHaveText(NATIVE[lang.code]);
      await picker.getByRole('button', { name: 'English' }).click();
      await expect(picker.locator('[aria-pressed="true"]')).toHaveText('English');
    });
  });
}
