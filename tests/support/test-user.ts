// ─────────────────────────────────────────────────────────────
// test-user.ts — The dedicated test account that "Collections" tests
// sign in as, so they can add collection items, studies and challenges
// to the LIVE site and remove them again.
//
// Login: TEST_USER_EMAIL / TEST_USER_PASSWORD in .env.test.local
// (git-ignored). Create the account once with `npm run test:user`.
//
// Everything this account owns is test data. Before each test its rows
// in the tables the test uses are wiped, and after the test (passed,
// failed or timed out) they are wiped again — see ownUserTables().
// ─────────────────────────────────────────────────────────────
import { createClient } from '@supabase/supabase-js';
import { expect, type Page } from '@playwright/test';
import { testClient, type TestData } from './test-data';

/**
 * The test user's own tables, parents first. Cleanup deletes newest-registered
 * first, so children (project items) go before their parents (projects, challenges).
 */
export const COLLECTION_TABLES = {
  monsters: ['challenge_projects', 'hunter_challenges', 'challenge_project_items', 'user_monster_study'],
  gallery: ['user_visage_collection', 'user_visage_cards'],
  /** Visage Sets (personal and shared) and Build Planner builds */
  sets: ['mho_builds', 'mho_visage_builds', 'user_visage_build_favorites'],
} as const;

/** The column that says who owns a row (user_id unless listed here). */
export const OWNER_COLUMN: Record<string, string> = {
  mho_visage_builds: 'author_id',
  mho_builds: 'author_id',
};
export const ownerColumn = (table: string) => OWNER_COLUMN[table] ?? 'user_id';

/** Every table any Collections page uses (for the cleanup check). */
export const ALL_COLLECTION_TABLES = [...new Set(Object.values(COLLECTION_TABLES).flat())];

/** The README's example login, which must never be used (the mail would go to a stranger). */
export function isPlaceholderLogin(email = process.env.TEST_USER_EMAIL ?? ''): boolean {
  return /^you\+|@example\.(com|org|net)$/i.test(email.trim());
}

let idPromise: Promise<string> | null = null;

/** The test user's id. Fails if the account is an admin — tests must run as a normal member. */
export function testUserId(): Promise<string> {
  idPromise ??= (async () => {
    if (isPlaceholderLogin()) {
      throw new Error(
        `TEST_USER_EMAIL is still the example address (${process.env.TEST_USER_EMAIL}). ` +
          'Use an address you can receive, e.g. a + alias of your own email.',
      );
    }
    const client = await testClient();
    const { data } = await client.auth.getUser();
    const id = data.user?.id;
    if (!id) throw new Error('Test user is not signed in.');
    const { data: profile } = await client.from('profiles').select('role').eq('id', id).maybeSingle();
    if (profile?.role && profile.role !== 'member') {
      throw new Error(
        `The test user (${process.env.TEST_USER_EMAIL}) has the "${profile.role}" role. ` +
          'Use a normal member account for tests so row-level security keeps them to their own data.',
      );
    }
    return id;
  })();
  return idPromise;
}

/**
 * Wipe the test user's rows in these tables now, and register them so they are
 * wiped again when the test ends, whatever its result.
 */
export async function ownUserTables(testData: TestData, tables: readonly string[]): Promise<string> {
  const id = await testUserId();
  const client = await testClient();
  for (const table of [...tables].reverse()) {
    const { error } = await client.from(table).delete().eq(ownerColumn(table), id);
    if (error) throw new Error(`Could not clear the test user's rows in ${table}: ${error.message}`);
  }
  for (const table of tables) testData.track(table, id, ownerColumn(table));
  return id;
}

/**
 * Sign the browser in as the test user. Uses a fresh session per test (put in
 * localStorage where supabase-js keeps it) so tests don't share refresh tokens.
 * Call before the first page.goto().
 */
export async function signInBrowser(page: Page): Promise<void> {
  const url = process.env.VITE_SUPABASE_URL!;
  const client = createClient(url, process.env.VITE_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword({
    email: process.env.TEST_USER_EMAIL!,
    password: process.env.TEST_USER_PASSWORD!,
  });
  if (error || !data.session) throw new Error(`Test user sign-in failed: ${error?.message ?? 'no session'}`);
  const key = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
  await page.addInitScript(
    ([k, v]) => {
      if (!window.localStorage.getItem(k)) window.localStorage.setItem(k, v);
    },
    [key, JSON.stringify(data.session)] as const,
  );
}

/**
 * Turn the test user's spoilers on or off (profiles.show_spoilers). Returns the
 * previous setting so the test can put it back. Set it before opening a page.
 */
export async function setSpoilers(on: boolean): Promise<boolean> {
  const client = await testClient();
  const id = await testUserId();
  const { data, error: readError } = await client.from('profiles').select('show_spoilers').eq('id', id).single();
  if (readError) throw new Error(`Reading the test user's profile failed: ${readError.message}`);
  const { error } = await client.from('profiles').update({ show_spoilers: on }).eq('id', id);
  if (error) throw new Error(`Changing the test user's spoilers setting failed: ${error.message}`);
  return Boolean((data as { show_spoilers?: boolean }).show_spoilers);
}

/** Read the test user's rows in a table (optionally filtered). */
export async function userRows<T = Record<string, unknown>>(
  table: string,
  filter: Record<string, string | number | boolean> = {},
): Promise<T[]> {
  const client = await testClient();
  let q = client.from(table).select('*').eq(ownerColumn(table), await testUserId());
  for (const [col, val] of Object.entries(filter)) q = q.eq(col, val);
  const { data, error } = await q;
  if (error) throw new Error(`Reading ${table} failed: ${error.message}`);
  return (data ?? []) as T[];
}

/** Wait until a database read returns the expected value (saves are asynchronous). */
export async function expectInDatabase<T>(read: () => Promise<T>, expected: T, message: string): Promise<void> {
  await expect.poll(read, { message, timeout: 15_000 }).toEqual(expected);
}
