// ─────────────────────────────────────────────────────────────
// Collections › After: cleanup check.
//
// Runs after all the Collections tests have finished — also when they
// failed or timed out (the "collections-cleanup" project is the teardown
// of "collections-setup"). It removes anything still in the ledger, then
// checks that the test user owns nothing in the collection tables and that
// the Album Lv 25 claim is cleared.
//
//   PASSED → nothing was left in the live database. No cleanup needed,
//            even if Collections tests failed.
//   FAILED → the message lists what is still there. Run
//            `npm run test:user -- --reset` to remove it.
// ─────────────────────────────────────────────────────────────
import { expect, test } from '@playwright/test';
import { hasTestUser, pendingLedgerEntries, sweepLeftovers, testClient } from '../support/test-data';
import { ALL_COLLECTION_TABLES, ownerColumn, testUserId } from '../support/test-user';

test('After: cleanup check — nothing left in the live database', async () => {
  test.skip(!hasTestUser(), 'No test user — the Collections tests did not run');

  await sweepLeftovers('collections cleanup check');

  const leftovers: string[] = [];
  for (const e of pendingLedgerEntries()) {
    leftovers.push(`ledger: ${e.table}.${e.column}=${e.value} (from "${e.test}") could not be deleted`);
  }

  const client = await testClient();
  const userId = await testUserId();
  for (const table of ALL_COLLECTION_TABLES) {
    const { count, error } = await client.from(table).select('*', { count: 'exact', head: true }).eq(ownerColumn(table), userId);
    if (error) leftovers.push(`${table}: could not check (${error.message})`);
    else if (count) leftovers.push(`${table}: ${count} row(s) still owned by the test user`);
  }

  // Profile settings the tests change: the Album Lv 25 claim must be cleared again
  const { data: profile } = await client.from('profiles').select('visage_album_lv25_at').eq('id', userId).single();
  if ((profile as { visage_album_lv25_at?: string | null } | null)?.visage_album_lv25_at) {
    leftovers.push('profiles.visage_album_lv25_at: Album Lv 25 is still confirmed (the “Yes, I’m Lv 25” button would be hidden)');
  }

  expect(
    leftovers,
    'Test data is still in the live database. Run `npm run test:user -- --reset` to remove it, ' +
      'then check the failed test above for why its cleanup did not finish.',
  ).toEqual([]);
});
