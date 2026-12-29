// ─────────────────────────────────────────────────────────────
// site.ts — What to test, read from the site's own config so new
// pages are picked up automatically.
// ─────────────────────────────────────────────────────────────
import type { APIRequestContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, REFERENCE, REFERENCE_KINDS } from '../../src/seo/pages';

export { PAGES, REFERENCE, REFERENCE_KINDS };

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** 'build' = production build served like Cloudflare Pages; 'dev' = dev server. */
export const TARGET = process.env.TEST_TARGET === 'dev' ? 'dev' : 'build';
export const IS_BUILD = TARGET === 'build';

/** Set ALL_PAGES=1 to open every reference page in the browser, not a sample. */
export const ALL_PAGES = process.env.ALL_PAGES === '1';

// ── Languages ──────────────────────────────────────────────────
// The normal run tests the English site only. TEST_LANGS adds the other
// languages (tests/11-languages.spec.ts, and their URLs in the sitemap check):
//   TEST_LANGS=all              Simplified Chinese, Traditional Chinese, Japanese
//   TEST_LANGS=ja               just Japanese
//   TEST_LANGS=zh-Hans,zh-Hant  both Chinese
export const LANGUAGES = [
  { code: 'zh-Hans', prefix: 'zh-hans', htmlLang: 'zh-Hans', label: 'Simplified Chinese' },
  { code: 'zh-Hant', prefix: 'zh-hant', htmlLang: 'zh-Hant', label: 'Traditional Chinese' },
  { code: 'ja', prefix: 'ja', htmlLang: 'ja', label: 'Japanese' },
] as const;
export type TestLanguage = (typeof LANGUAGES)[number];

function readTestLangs(): TestLanguage[] {
  const raw = (process.env.TEST_LANGS ?? '').trim().toLowerCase();
  if (!raw) return [];
  if (raw === 'all' || raw === '1' || raw === 'true') return [...LANGUAGES];
  const wanted = new Set(raw.split(',').map((s) => s.trim()).filter(Boolean));
  const unknown = [...wanted].filter((w) => !LANGUAGES.some((l) => l.code.toLowerCase() === w || l.prefix === w));
  if (unknown.length) throw new Error(`TEST_LANGS: unknown language ${unknown.join(', ')} (use all, zh-Hans, zh-Hant or ja)`);
  return LANGUAGES.filter((l) => wanted.has(l.code.toLowerCase()) || wanted.has(l.prefix));
}

/** Languages to test besides English (empty unless TEST_LANGS is set). */
export const TEST_LANGUAGES = readTestLangs();

/** The language prefix of a path ("/ja/monsters/" → "ja"), or null for English. */
export function languageOfPath(p: string): string | null {
  const first = p.split('/').filter(Boolean)[0];
  return LANGUAGES.some((l) => l.prefix === first) ? first : null;
}

/** True for paths in a language being tested (English always is). */
export function isTestedLanguagePath(p: string): boolean {
  const lang = languageOfPath(p);
  return lang === null || TEST_LANGUAGES.some((l) => l.prefix === lang);
}

/** Pages that are not pre-rendered and only render in the browser. */
export const BROWSER_ONLY_PAGES = [
  { name: 'Settings', path: '/settings' },
  { name: 'Spoilers', path: '/spoilers' },
];

export function normalisePath(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, '') : p;
}

/** Plain legacy redirects from public/_redirects (no :params, no wildcards). */
export function legacyRedirects(): { from: string; to: string; status: number }[] {
  const text = readFileSync(path.join(ROOT, 'public', '_redirects'), 'utf8');
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/))
    .filter(([from, to, status]) => from && to && /^30[1278]$/.test(status ?? '') && !/[:*]/.test(from + to))
    // /admin needs a signed-in admin, so its landing page varies.
    .filter(([from]) => !from.startsWith('/admin'))
    .map(([from, to, status]) => ({ from, to, status: Number(status) }))
    // /armour and /armour/ test the same thing.
    .filter((r, i, all) => all.findIndex((x) => normalisePath(x.from) === normalisePath(r.from)) === i);
}

let sitemapCache: string[] | null = null;

/** Every path listed in /sitemap.xml (the production origin is dropped). */
export async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  if (sitemapCache) return sitemapCache;
  const res = await request.get('/sitemap.xml');
  if (!res.ok()) throw new Error(`/sitemap.xml returned HTTP ${res.status()}`);
  const xml = await res.text();
  sitemapCache = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  return sitemapCache;
}

/** Sitemap paths for one reference section's detail pages, e.g. /monsters/rathalos/ (or /ja/monsters/rathalos/). */
export async function referenceDetailPaths(request: APIRequestContext, kind: string, langPrefix = ''): Promise<string[]> {
  const base = langPrefix ? `/${langPrefix}/${kind}` : `/${kind}`;
  return (await sitemapPaths(request)).filter((p) => p.startsWith(`${base}/`) && normalisePath(p) !== base);
}
