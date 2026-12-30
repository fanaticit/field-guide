// ─────────────────────────────────────────────────────────────
// translate.ts — Looks up the site's own wording (menus, headings,
// buttons, page titles) in the dictionaries in ./messages.
//
// The English text IS the key: t('Build Planner') → '配装模拟器'.
// Anything not in a dictionary yet shows in English, so a page is
// never broken by a missing translation — it is just partly English.
// Run `node scripts/i18n/report.mjs` to list what is missing.
//
// {name} placeholders are filled from `vars`:
//   t('{count} builds', { count: 3 })
// ─────────────────────────────────────────────────────────────
import type { Locale } from './locales';
import { useMessagesStore } from './messagesStore';

export type Messages = Record<string, string>;
export type Vars = Record<string, unknown>;

// Each language's dictionary is its own file, downloaded only by visitors
// who use that language (English needs none). The browser loads it before
// the page starts (entry.client.tsx); pre-rendering loads them all first
// (entry.server.tsx). A language opened later is loaded by the layout.
const LOADERS = import.meta.glob<Messages>('./messages/*.json', { import: 'default' });
const DICTIONARIES: Partial<Record<Locale, Messages>> = {};
const pending = new Map<Locale, Promise<void>>();

/** Downloads a language's dictionary (once). English needs none. */
export function loadMessages(locale: Locale): Promise<void> {
  if (locale === 'en' || DICTIONARIES[locale]) return Promise.resolve();
  let p = pending.get(locale);
  if (!p) {
    const load = LOADERS[`./messages/${locale}.json`];
    p = (load ? load() : Promise.resolve({} as Messages))
      .then((messages) => {
        DICTIONARIES[locale] = messages;
        useMessagesStore.setState((s) => ({ loaded: { ...s.loaded, [locale]: true } }));
      })
      .catch((err) => {
        pending.delete(locale);
        console.warn(`[i18n] couldn't load the ${locale} dictionary`, err);
      });
    pending.set(locale, p);
  }
  return p;
}

export function messagesLoaded(locale: Locale): boolean {
  return locale === 'en' || Boolean(DICTIONARIES[locale]);
}

// Filled like a template literal (`${v}`), so English reads exactly as before.
// In the other languages a value that is a game or database text ("Great
// Jagras", a skill name…) is shown in that language too.
function fill(text: string, vars?: Vars, value?: (v: string) => string): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => {
    if (!(key in vars)) return whole;
    const v = vars[key];
    return value && typeof v === 'string' ? value(v) : String(v);
  });
}

// Game names (see gameNames.ts) are used when the site's own dictionary has no
// entry, so a monster or weapon name written into the page code still shows
// in the game's own words.
const FALLBACK: Partial<Record<Locale, Messages>> = {};

export function setFallbackNames(locale: Locale, names: Messages) {
  FALLBACK[locale] = names;
}

/** True when `text` has a translation in `locale` (English always does). */
export function hasTranslation(locale: Locale, text: string): boolean {
  return locale === 'en' || Boolean(DICTIONARIES[locale]?.[text]);
}

function lookup(locale: Locale, text: string, page?: Messages): string | undefined {
  return DICTIONARIES[locale]?.[text] || page?.[text] || FALLBACK[locale]?.[text] || (text !== text.trim() ? lookup(locale, text.trim(), page) : undefined);
}

/**
 * `page`: the game and database texts a pre-rendered page came with (see
 * GameNamesProvider), so the page is translated before the full file arrives.
 */
export function translate(locale: Locale, text: string, vars?: Vars, page?: Messages): string {
  if (locale === 'en' || !text) return fill(text, vars);
  return fill(lookup(locale, text, page) || text, vars, (v) => lookup(locale, v, page) || v);
}

/**
 * t('Build Planner') — the site's own wording.
 * t(monster.name)    — a text from the database: the game's own words in the
 *                      page's language. null / undefined are returned as they are,
 *                      and English is always returned unchanged.
 */
export interface TFunction {
  (text: string, vars?: Vars): string;
  <T extends string | null | undefined>(text: T, vars?: Vars): T;
}

export function translator(locale: Locale, page?: Messages): TFunction {
  return ((text: string | null | undefined, vars?: Vars) =>
    typeof text === 'string' ? translate(locale, text, vars, page) : text) as TFunction;
}

/**
 * Joins a list the way each language does:
 * en "a, b and c" · zh "a、b和c" · ja "a、b、c".
 */
export function joinList(locale: Locale, items: string[]): string {
  if (items.length <= 1) return items.join('');
  if (locale === 'ja') return items.join('、');
  if (locale === 'zh-Hans') return `${items.slice(0, -1).join('、')}和${items[items.length - 1]}`;
  if (locale === 'zh-Hant') return `${items.slice(0, -1).join('、')}和${items[items.length - 1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Numbers and dates in each language's own format. */
export function formatDate(locale: Locale, date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale, options ?? { dateStyle: 'medium' }).format(d);
}

/**
 * Marks text for translation where it is defined (menus, page lists…) and
 * returns it unchanged. Show it with t(text) where it is rendered.
 * scripts/i18n/report.mjs finds msg('…') and t('…') to list what needs translating.
 */
export function msg<T extends string>(text: T): T {
  return text;
}
