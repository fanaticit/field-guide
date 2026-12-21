// ─────────────────────────────────────────────────────────────
// playwright.config.ts — Local smoke tests for the Field Guide.
//
//   npm test             Build the site exactly as it is deployed, serve
//                        dist/client the way Cloudflare Pages does
//                        (wrangler, with _redirects and 404.html), test it
//                        and open the report.
//   npm run test:quick   Test against the dev server instead (no build).
//   npm run test:report  Re-open the last report.
//
// The site still talks to the LIVE Supabase database. Page tests are
// read-only and any write the browser attempts is blocked. Collections
// tests (tests/collections/) write as a dedicated test user and remove
// everything again — see tests/README.md.
// ─────────────────────────────────────────────────────────────
import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from 'vite';

// .env, .env.local, .env.test, .env.test.local (VITE_* and TEST_* only).
// Values already set in the shell win.
Object.assign(process.env, { ...loadEnv('test', process.cwd(), ['VITE_', 'TEST_']), ...process.env });

const target = process.env.TEST_TARGET === 'dev' ? 'dev' : 'build';
process.env.TEST_TARGET = target;
const port = target === 'dev' ? 5173 : 8788;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: process.env.CI ? 'never' : 'always' }],
  ],
  globalSetup: './tests/support/global-setup.ts',
  globalTeardown: './tests/support/global-teardown.ts',
  use: {
    baseURL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: 'collections/**',
      // PW_CHANNEL=chrome uses an installed Google Chrome instead of Playwright's Chromium.
      use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL || undefined },
    },
    // ── Collections: signed in as the test user, writing (then removing) its data ──
    // Shown as three groups in the report:
    //   collections-setup    Before: the test user can sign in
    //   collections          the tests (one at a time — they share one account)
    //   collections-cleanup  After: cleanup check. Runs even when tests fail.
    //                        Passed = nothing left in the live database.
    // All skipped when TEST_USER_EMAIL / TEST_USER_PASSWORD aren't set.
    {
      name: 'collections-setup',
      testMatch: 'collections/test-user.setup.ts',
      teardown: 'collections-cleanup',
    },
    {
      name: 'collections',
      testMatch: 'collections/**/*.spec.ts',
      dependencies: ['collections-setup'],
      fullyParallel: false,
      workers: 1,
      use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL || undefined },
    },
    {
      name: 'collections-cleanup',
      testMatch: 'collections/cleanup.teardown.ts',
    },
  ],
  webServer:
    target === 'dev'
      ? {
          command: `npm run dev -- --port ${port} --strictPort`,
          url: baseURL,
          reuseExistingServer: true,
          timeout: 120_000,
        }
      : {
          command: `npx --yes wrangler pages dev dist/client --port ${port}`,
          url: baseURL,
          reuseExistingServer: false,
          timeout: 120_000,
        },
});
