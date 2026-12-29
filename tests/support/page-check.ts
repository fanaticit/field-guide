// ─────────────────────────────────────────────────────────────
// page-check.ts — Opens a page and checks that it actually loaded.
//
// Fails the test (soft, so every problem on a page is listed) when:
//   • the HTTP status is 400+ (or not the expected status)
//   • the app's error page or "Page not found" is shown
//   • the main content area (#page-main) is missing or empty
//   • the tab title doesn't contain the expected title
//   • a JavaScript error is thrown
//   • a Supabase request, or a script / data request to the site, fails
//
// Reported as warnings in the report (doesn't fail the test):
//   • console errors
//   • broken images / fonts on the site
//   • failed requests to other sites
// ─────────────────────────────────────────────────────────────
import { expect, test, type ConsoleMessage, type Page, type Request, type Response } from '@playwright/test';
import { isSupabaseUrl as isSupabase } from './db-guard';

const ERROR_HEADING = /^(page not found|something went wrong|error \d{3})$/i;
const CRITICAL_TYPES = new Set(['script', 'stylesheet', 'fetch', 'xhr']);
const MAX_LISTED = 15;

export interface CheckOptions {
  /** Text the browser tab title should contain. */
  title?: string;
  /** HTTP status the page should return (default: anything below 400). */
  status?: number;
  /** The in-app "Page not found" page is the expected result. */
  expectNotFound?: boolean;
}

function short(url: string): string {
  const u = new URL(url);
  const path = u.pathname.length > 90 ? `${u.pathname.slice(0, 90)}…` : u.pathname;
  return `${u.host}${path}`;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function checkPage(page: Page, path: string, opts: CheckOptions = {}): Promise<void> {
  const origin = new URL(String(test.info().project.use.baseURL)).origin;
  const isSite = (url: string) => url.startsWith(origin);

  const jsErrors: string[] = [];
  const failures: string[] = [];
  const warnings: string[] = [];

  const onPageError = (err: Error) => jsErrors.push(err.message.split('\n')[0]);
  const onConsole = (msg: ConsoleMessage) => {
    if (msg.type() === 'error') warnings.push(`console: ${msg.text().split('\n')[0].slice(0, 200)}`);
  };
  const onResponse = (res: Response) => {
    const status = res.status();
    if (status < 400) return;
    const req = res.request();
    const url = res.url();
    const line = `${status} ${req.method()} ${short(url)}`;
    if (req.resourceType() === 'document' && isSite(url)) return; // checked via the page status
    if (isSupabase(url)) {
      // Auth calls fail harmlessly when nobody is signed in.
      (new URL(url).pathname.startsWith('/auth/') ? warnings : failures).push(line);
    } else if (isSite(url)) {
      (CRITICAL_TYPES.has(req.resourceType()) ? failures : warnings).push(line);
    } else {
      warnings.push(line);
    }
  };
  const onRequestFailed = (req: Request) => {
    const error = req.failure()?.errorText ?? 'failed';
    // ERR_ABORTED: cancelled by a navigation. BLOCKED_BY_CLIENT: our database write guard.
    if (/ERR_ABORTED|BLOCKED_BY_CLIENT/i.test(error)) return;
    const line = `${error} ${req.method()} ${short(req.url())}`;
    if (isSupabase(req.url()) || (isSite(req.url()) && CRITICAL_TYPES.has(req.resourceType()))) {
      failures.push(line);
    } else {
      warnings.push(line);
    }
  };

  page.on('pageerror', onPageError);
  page.on('console', onConsole);
  page.on('response', onResponse);
  page.on('requestfailed', onRequestFailed);

  try {
    const response = await page.goto(path, { waitUntil: 'load' });
    // Wait for the app to replace its loading screen with the layout or an error page…
    await page
      .locator('#page-main, h1')
      .first()
      .waitFor({ timeout: 20_000 })
      .catch(() => {});
    // …then let data requests finish. Pages with live connections may never go fully idle.
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});

    const status = response?.status() ?? 0;
    if (opts.status !== undefined) {
      expect.soft(status, `${path} — HTTP status`).toBe(opts.status);
    } else if (!opts.expectNotFound) {
      expect.soft(status, `${path} — HTTP status`).toBeLessThan(400);
    }

    if (opts.expectNotFound) {
      await expect
        .soft(page.locator('h1', { hasText: 'Page not found' }), `${path} — should show "Page not found"`)
        .toBeVisible();
    } else {
      const headings = (await page.locator('h1').allInnerTexts()).map((h) => h.trim());
      expect.soft(headings.filter((h) => ERROR_HEADING.test(h)), `${path} — shows an error page`).toEqual([]);
      const main = page.locator('#page-main');
      await expect.soft(main, `${path} — main content area`).toBeVisible();
      const text = (await main.innerText({ timeout: 2_000 }).catch(() => '')).trim();
      expect.soft(text.length, `${path} — main content is empty`).toBeGreaterThan(20);
    }

    if (opts.title) {
      await expect.soft(page, `${path} — tab title`).toHaveTitle(new RegExp(escapeRegExp(opts.title)));
    }

    expect.soft(jsErrors.slice(0, MAX_LISTED), `${path} — JavaScript errors`).toEqual([]);
    expect.soft(failures.slice(0, MAX_LISTED), `${path} — failed data or script requests`).toEqual([]);
  } finally {
    page.off('pageerror', onPageError);
    page.off('console', onConsole);
    page.off('response', onResponse);
    page.off('requestfailed', onRequestFailed);
    const unique = [...new Set(warnings)];
    for (const w of unique.slice(0, MAX_LISTED)) {
      test.info().annotations.push({ type: 'warning', description: `${path} — ${w}` });
    }
    if (unique.length > MAX_LISTED) {
      test.info().annotations.push({ type: 'warning', description: `${path} — …and ${unique.length - MAX_LISTED} more` });
    }
  }
}

/** First, middle and last items — a cheap spread across a long list. */
export function sample<T>(items: T[], count = 3): T[] {
  if (items.length <= count) return items;
  if (count <= 1) return items.slice(0, Math.max(count, 0));
  const picks = new Set<number>();
  for (let i = 0; i < count; i++) picks.add(Math.round((i * (items.length - 1)) / (count - 1)));
  return [...picks].map((i) => items[i]);
}
