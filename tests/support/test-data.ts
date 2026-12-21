// ─────────────────────────────────────────────────────────────
// test-data.ts — Rows that tests create in the LIVE database, and
// how they get removed again.
//
// Three layers, so nothing is left behind even when a test fails:
//   1. Every row a test creates is written to a ledger file on disk
//      (tests/.test-data/) the moment it exists.
//   2. When the test ends — passed, failed or timed out — the testData
//      fixture deletes its rows (newest first) and clears its ledger file.
//   3. If the run was killed (Ctrl+C, crash), the leftover ledger files
//      are swept before the next run starts and again after it ends.
//
// Rows are created and deleted as a dedicated TEST user, so row-level
// security limits the tests to that user's own data. Put the login in
// .env.test.local (git-ignored):
//   TEST_USER_EMAIL=...
//   TEST_USER_PASSWORD=...
// Without it, tests that need test data are skipped.
// ─────────────────────────────────────────────────────────────
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Put this in names/titles of anything a test creates, so it is easy to spot. */
export const TEST_MARKER = '[e2e-test]';

const LEDGER_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.test-data');

export interface LedgerEntry {
  table: string;
  column: string;
  value: string | number;
  test: string;
  createdAt: string;
}

export function hasTestUser(): boolean {
  const e = process.env;
  return Boolean(e.VITE_SUPABASE_URL && e.VITE_SUPABASE_ANON_KEY && e.TEST_USER_EMAIL && e.TEST_USER_PASSWORD);
}

let clientPromise: Promise<SupabaseClient> | null = null;

/** Supabase client signed in as the test user. */
export function testClient(): Promise<SupabaseClient> {
  clientPromise ??= (async () => {
    if (!hasTestUser()) {
      throw new Error('No test user: set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test.local');
    }
    const client = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await client.auth.signInWithPassword({
      email: process.env.TEST_USER_EMAIL!,
      password: process.env.TEST_USER_PASSWORD!,
    });
    if (error) throw new Error(`Test user sign-in failed: ${error.message}`);
    return client;
  })();
  return clientPromise;
}

/** Deletes ledger entries. Returns the ones that could not be removed. */
export async function deleteEntries(entries: LedgerEntry[]): Promise<{ entry: LedgerEntry; reason: string }[]> {
  if (entries.length === 0) return [];
  const client = await testClient();
  const failed: { entry: LedgerEntry; reason: string }[] = [];
  for (const entry of entries) {
    const { data, error } = await client.from(entry.table).delete().eq(entry.column, entry.value).select(entry.column);
    if (error) {
      failed.push({ entry, reason: error.message });
      continue;
    }
    if (!data || data.length === 0) {
      // Nothing deleted: either already gone (fine) or row-level security refused it.
      const check = await client.from(entry.table).select(entry.column).eq(entry.column, entry.value).limit(1);
      if (check.data && check.data.length > 0) failed.push({ entry, reason: 'row still exists (delete not allowed?)' });
    }
  }
  return failed;
}

function describe(e: LedgerEntry): string {
  return `${e.table}.${e.column}=${e.value} (from "${e.test}")`;
}

/** One instance per test, handed out by the testData fixture. */
export class TestData {
  private entries: LedgerEntry[] = [];
  private readonly file: string;

  constructor(private readonly testName: string) {
    this.file = path.join(LEDGER_DIR, `${Date.now()}-${process.pid}-${Math.random().toString(36).slice(2, 8)}.json`);
  }

  /** `[e2e-test] <label>` — use for names/titles of things the test creates. */
  label(text: string): string {
    return `${TEST_MARKER} ${text}`;
  }

  /** The signed-in test user's Supabase client. */
  client(): Promise<SupabaseClient> {
    return testClient();
  }

  /** Insert a row as the test user and register it for cleanup. */
  async insert<T extends Record<string, unknown>>(
    table: string,
    row: Record<string, unknown>,
    idColumn = 'id',
  ): Promise<T> {
    const client = await testClient();
    const { data, error } = await client.from(table).insert(row).select().single();
    if (error) throw new Error(`Inserting test row into ${table} failed: ${error.message}`);
    const created = data as T;
    this.track(table, created[idColumn] as string | number, idColumn);
    return created;
  }

  /** Register a row created some other way (e.g. by clicking Save in the browser). */
  track(table: string, value: string | number, column = 'id'): void {
    this.entries.push({ table, column, value, test: this.testName, createdAt: new Date().toISOString() });
    this.save();
  }

  /**
   * Find rows whose text column contains the test marker and register them.
   * Use after the browser has created something named with label().
   */
  async trackByMarker(table: string, textColumn: string, idColumn = 'id'): Promise<number> {
    const client = await testClient();
    const { data, error } = await client.from(table).select(idColumn).ilike(textColumn, `%${TEST_MARKER}%`);
    if (error) throw new Error(`Looking up test rows in ${table} failed: ${error.message}`);
    const rows = (data ?? []) as unknown as Record<string, string | number>[];
    const known = new Set(this.entries.filter((e) => e.table === table).map((e) => String(e.value)));
    for (const row of rows) if (!known.has(String(row[idColumn]))) this.track(table, row[idColumn], idColumn);
    return rows.length;
  }

  /** Called by the fixture after the test, whatever its result. */
  async cleanup(): Promise<void> {
    if (this.entries.length === 0) return;
    const failed = await deleteEntries([...this.entries].reverse());
    if (failed.length === 0) {
      this.entries = [];
      rmSync(this.file, { force: true });
      return;
    }
    // Keep only what is still there; the next run's sweep retries it.
    this.entries = failed.map((f) => f.entry);
    this.save();
    throw new Error(
      `Test data could not be cleaned up — it is still in the live database:\n` +
        failed.map((f) => `  • ${describe(f.entry)}: ${f.reason}`).join('\n'),
    );
  }

  private save(): void {
    mkdirSync(LEDGER_DIR, { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.entries, null, 2));
    renameSync(tmp, this.file);
  }
}

/** Rows still recorded in the ledger (tests/.test-data/), i.e. not yet confirmed deleted. */
export function pendingLedgerEntries(): LedgerEntry[] {
  if (!existsSync(LEDGER_DIR)) return [];
  return readdirSync(LEDGER_DIR)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => {
      try {
        return JSON.parse(readFileSync(path.join(LEDGER_DIR, f), 'utf8')) as LedgerEntry[];
      } catch {
        return [];
      }
    });
}

/** Removes rows left behind by an earlier run that was interrupted. */
export async function sweepLeftovers(when: string): Promise<void> {
  if (!existsSync(LEDGER_DIR)) return;
  const files = readdirSync(LEDGER_DIR).filter((f) => f.endsWith('.json'));
  if (files.length === 0) return;

  const byFile = files.map((f) => {
    const full = path.join(LEDGER_DIR, f);
    try {
      return { full, entries: JSON.parse(readFileSync(full, 'utf8')) as LedgerEntry[] };
    } catch {
      return { full, entries: [] as LedgerEntry[] };
    }
  });
  const total = byFile.reduce((n, f) => n + f.entries.length, 0);
  if (total === 0) {
    byFile.forEach((f) => rmSync(f.full, { force: true }));
    return;
  }

  if (!hasTestUser()) {
    console.warn(
      `\n⚠️  ${total} test row(s) from an earlier run may still be in the live database ` +
        `(see tests/.test-data/). Set TEST_USER_EMAIL / TEST_USER_PASSWORD so they can be removed.\n`,
    );
    return;
  }

  console.log(`[test data] ${when}: removing ${total} leftover test row(s)…`);
  let remaining = 0;
  for (const f of byFile) {
    const failed = await deleteEntries([...f.entries].reverse());
    if (failed.length === 0) {
      rmSync(f.full, { force: true });
    } else {
      remaining += failed.length;
      writeFileSync(f.full, JSON.stringify(failed.map((x) => x.entry), null, 2));
      failed.forEach((x) => console.warn(`  could not remove ${describe(x.entry)}: ${x.reason}`));
    }
  }
  if (remaining > 0) console.warn(`⚠️  ${remaining} test row(s) are still in the live database.`);
}
