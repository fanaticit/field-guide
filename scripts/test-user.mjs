#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────
// npm run test:user — create / check the dedicated test account that the
// Collections tests sign in as.
//
//   1. Put the login you chose in .env.test.local (git-ignored):
//        TEST_USER_EMAIL=you+fieldguide-tests@example.com
//        TEST_USER_PASSWORD=<a password only used for this account>
//   2. npm run test:user
//        • no account yet  → signs it up (confirm the email if Supabase asks)
//        • account exists  → signs in and shows its role and test data
//   3. npm run test:user -- --reset
//        removes every row the test user owns in the collection tables
//        (normally the tests do this themselves).
// ─────────────────────────────────────────────────────────────
import { createClient } from '@supabase/supabase-js';
import { loadEnv } from 'vite';

const env = { ...loadEnv('test', process.cwd(), ['VITE_', 'TEST_']), ...process.env };
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key, TEST_USER_EMAIL: email, TEST_USER_PASSWORD: password } = env;

// Same list as COLLECTION_TABLES in tests/support/test-user.ts (children last)
const TABLES = [
  'challenge_projects', 'hunter_challenges', 'challenge_project_items', 'user_monster_study',
  'user_visage_collection', 'user_visage_cards',
  'mho_builds', 'mho_visage_builds', 'user_visage_build_favorites',
];
// Who owns a row (user_id unless listed) — same as OWNER_COLUMN in tests/support/test-user.ts
const OWNER = { mho_visage_builds: 'author_id', mho_builds: 'author_id' };
const owner = (table) => OWNER[table] ?? 'user_id';

function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

if (!url || !key) fail('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing (.env).');
if (!email || !password) {
  fail(
    'Set the test login in .env.test.local first:\n' +
      '    TEST_USER_EMAIL=you+fieldguide-tests@example.com\n' +
      '    TEST_USER_PASSWORD=<a password only used for this account>',
  );
}

if (/^you\+|@example\.(com|org|net)$/i.test(email.trim())) {
  fail(
    `TEST_USER_EMAIL is still the example address (${email}).\n` +
      '  Use an address you can receive, e.g. a + alias of your own: yourname+fieldguide-tests@gmail.com',
  );
}

const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let { data, error } = await client.auth.signInWithPassword({ email, password });

if (error && /invalid login credentials/i.test(error.message)) {
  console.log(`No account for ${email} yet (or the password is different) — signing it up…`);
  const signUp = await client.auth.signUp({ email, password, options: { data: { equipment_gender: 'male' } } });
  if (signUp.error) fail(`Sign-up failed: ${signUp.error.message}`);
  if (!signUp.data.session) {
    console.log(
      `\n✉  Account created. Supabase sent a confirmation email to ${email}.\n` +
        '   Click the link in it, then run `npm run test:user` again to check the account.\n' +
        '   (If an account with this email already existed, no email is sent — reset its password on the site instead.)\n',
    );
    process.exit(0);
  }
  ({ data, error } = { data: signUp.data, error: null });
  console.log('✔ Account created and signed in (no email confirmation needed).');
} else if (error && /not confirmed/i.test(error.message)) {
  fail(`${email} hasn't been confirmed yet — click the link in the confirmation email, then run this again.`);
} else if (error) {
  fail(`Sign-in failed: ${error.message}`);
}

const user = data.user;
const { data: profile } = await client.from('profiles').select('role, username, show_spoilers, visage_album_lv25_at').eq('id', user.id).maybeSingle();

if (process.argv.includes('--reset')) {
  for (const table of [...TABLES].reverse()) {
    const { error: delError } = await client.from(table).delete().eq(owner(table), user.id);
    if (delError) fail(`Could not clear ${table}: ${delError.message}`);
  }
  const { error: claimError } = await client.from('profiles').update({ visage_album_lv25_at: null }).eq('id', user.id);
  if (claimError) fail(`Could not reset the Album Lv 25 claim: ${claimError.message}`);
  console.log('✔ Removed all of the test user’s collection rows and reset the Album Lv 25 claim.');
}

console.log(`\nTest user: ${email}`);
console.log(`  id:       ${user.id}`);
console.log(`  role:     ${profile?.role ?? '(no profile row)'}`);
console.log(`  spoilers: ${profile?.show_spoilers ? 'on' : 'off'}`);
console.log(`  album25:  ${profile?.visage_album_lv25_at && !process.argv.includes('--reset') ? `confirmed ${profile.visage_album_lv25_at}` : 'not confirmed'}`);
for (const table of TABLES) {
  const { count } = await client.from(table).select('*', { count: 'exact', head: true }).eq(owner(table), user.id);
  console.log(`  ${table.padEnd(28)} ${count ?? '?'} row(s)`);
}
if (profile?.role && profile.role !== 'member') {
  fail(`This account has the "${profile.role}" role. Use a normal member account for tests — the tests refuse to run as ${profile.role}.`);
}
console.log('\n✔ Ready. Run the Collections tests with `npm run test:collections` (dev server) or `npm test`.\n');
