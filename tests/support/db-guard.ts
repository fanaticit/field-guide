// ─────────────────────────────────────────────────────────────
// db-guard.ts — Stops the browser writing to the live database.
//
// The local site and production share one Supabase database, so every
// browser test runs with this guard. Reads (GET/HEAD) go through. Any
// insert / update / delete / upsert, storage upload, edge function call
// or write RPC is aborted before it leaves the browser, and the test
// fails, naming the request.
//
// A test that is meant to write data opts out with
//   test.use({ allowDatabaseWrites: true })
// and must create its rows through the `testData` fixture so they are
// cleaned up (see test-data.ts and tests/README.md).
// ─────────────────────────────────────────────────────────────
import type { BrowserContext, Request } from '@playwright/test';

const SUPABASE_HOST = /\.supabase\.(co|in)$/i;

function configuredHost(): string | null {
  try {
    return process.env.VITE_SUPABASE_URL ? new URL(process.env.VITE_SUPABASE_URL).host : null;
  } catch {
    return null;
  }
}

/** True for the project's Supabase (VITE_SUPABASE_URL) or any *.supabase.co address. */
export function isSupabaseUrl(url: string | URL): boolean {
  try {
    const u = typeof url === 'string' ? new URL(url) : url;
    return SUPABASE_HOST.test(u.hostname) || u.host === configuredHost();
  } catch {
    return false;
  }
}

/** RPCs that only read data and are safe to call during page tests. */
export const READ_ONLY_RPCS = new Set(['poll_results', 'adventurer_community_stats', 'site_rating_summary']);

export function isDatabaseWrite(req: Request): boolean {
  const method = req.method().toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return false;
  const { pathname } = new URL(req.url());
  if (pathname.startsWith('/rest/v1/rpc/')) {
    return !READ_ONLY_RPCS.has(pathname.slice('/rest/v1/rpc/'.length));
  }
  return (
    pathname.startsWith('/rest/v1/') || pathname.startsWith('/storage/v1/') || pathname.startsWith('/functions/v1/')
  );
}

/** Watches Supabase requests in a browser context. Returns the writes it saw. */
export async function guardDatabase(context: BrowserContext, block: boolean): Promise<string[]> {
  const writes: string[] = [];
  await context.route(
    (url) => isSupabaseUrl(url),
    async (route) => {
      const req = route.request();
      if (!isDatabaseWrite(req)) return route.fallback();
      const { pathname } = new URL(req.url());
      writes.push(`${req.method()} ${pathname}`);
      if (block) return route.abort('blockedbyclient');
      return route.fallback();
    },
  );
  return writes;
}
