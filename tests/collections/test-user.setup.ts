// ─────────────────────────────────────────────────────────────
// Collections › Before: the test user can sign in.
//
// Runs before every Collections test (the "collections-setup" project).
// Fails early, with one clear message, when the login is wrong, still the
// README example, or the account is an admin. Skipped (and so are the
// Collections tests) when no test user is set.
// ─────────────────────────────────────────────────────────────
import { test } from '@playwright/test';
import { hasTestUser } from '../support/test-data';
import { testUserId } from '../support/test-user';

test('Before: the test user can sign in (a member, not an admin)', async () => {
  test.skip(!hasTestUser(), 'No test user — set TEST_USER_EMAIL / TEST_USER_PASSWORD (see tests/README.md)');
  await testUserId();
});
