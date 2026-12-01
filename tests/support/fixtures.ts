// ─────────────────────────────────────────────────────────────
// fixtures.ts — The `test` every spec imports.
//
//   import { test, expect } from './support/fixtures';
//
// Adds to Playwright's normal test:
//   • a database write guard on every browser test (db-guard.ts)
//   • `testData` — create rows that are always cleaned up (test-data.ts)
// ─────────────────────────────────────────────────────────────
import { test as base, expect } from '@playwright/test';
import { guardDatabase } from './db-guard';
import { hasTestUser, TestData } from './test-data';

interface Options {
  /** Let the browser write to the database. Only with `testData` for cleanup. */
  allowDatabaseWrites: boolean;
}

interface Fixtures {
  databaseGuard: void;
  testData: TestData;
}

export const test = base.extend<Options & Fixtures>({
  allowDatabaseWrites: [false, { option: true }],

  databaseGuard: [
    async ({ context, allowDatabaseWrites }, use) => {
      const writes = await guardDatabase(context, !allowDatabaseWrites);
      await use();
      if (!allowDatabaseWrites) {
        expect(
          writes,
          'The page tried to write to the live database. The writes were blocked. ' +
            'If this is intended, add a read-only RPC to READ_ONLY_RPCS in tests/support/db-guard.ts.',
        ).toEqual([]);
      }
    },
    { auto: true },
  ],

  testData: async ({}, use, testInfo) => {
    test.skip(!hasTestUser(), 'Needs a test user — set TEST_USER_EMAIL / TEST_USER_PASSWORD in .env.test.local');
    const data = new TestData(testInfo.titlePath.slice(1).join(' › '));
    try {
      await use(data);
    } finally {
      // Runs whether the test passed, failed or timed out.
      await data.cleanup();
    }
  },
});

export { expect };
