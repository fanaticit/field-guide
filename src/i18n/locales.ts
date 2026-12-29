// ─────────────────────────────────────────────────────────────
// locales.ts — The site's languages and their URL prefixes.
//
// English has no prefix (/monsters/). Other languages live under
// their own prefix (/zh-hans/monsters/, /zh-hant/monsters/, /ja/…),
// so every language is a real, pre-rendered, shareable page.
//
// VITE_LOCALES (in .env / .env.local) picks which languages are
// built, e.g. VITE_LOCALES=en turns the translations off completely
// (no prefixed routes, no switcher, nothing extra in the sitemap).
// Default: every language below.
// ─────────────────────────────────────────────────────────────

export const LOCALES = [
  { code: 'en', prefix: '', htmlLang: 'en', ogLocale: 'en_US', label: 'English', short: 'EN' },
  { code: 'zh-Hans', prefix: 'zh-hans', htmlLang: 'zh-Hans', ogLocale: 'zh_CN', label: '简体中文', short: '简' },
  { code: 'zh-Hant', prefix: 'zh-hant', htmlLang: 'zh-Hant', ogLocale: 'zh_TW', label: '繁體中文', short: '繁' },
  { code: 'ja', prefix: 'ja', htmlLang: 'ja', ogLocale: 'ja_JP', label: '日本語', short: '日' },
] as const;

export type LocaleInfo = (typeof LOCALES)[number];
export type Locale = LocaleInfo['code'];
export const DEFAULT_LOCALE: Locale = 'en';

function readEnabled(): string | undefined {
  try {
    const v = import.meta.env?.VITE_LOCALES as string | undefined;
    if (v) return v;
  } catch {
    /* not running under Vite */
  }
  if (typeof process !== 'undefined') return process.env?.VITE_LOCALES;
  return undefined;
}

/** Turns a VITE_LOCALES value into the list of enabled languages (English always first). */
export function parseEnabledLocales(value: string | undefined | null): LocaleInfo[] {
  if (!value || !value.trim()) return [...LOCALES];
  const wanted = new Set(value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
  return LOCALES.filter((l) => l.code === 'en' || wanted.has(l.code.toLowerCase()) || wanted.has(l.prefix));
}

export const ENABLED_LOCALES: LocaleInfo[] = parseEnabledLocales(readEnabled());

/** Languages that have a URL prefix (everything except English). */
export const PREFIXED_LOCALES = ENABLED_LOCALES.filter((l) => l.prefix);

export function localeInfo(code: Locale): LocaleInfo {
  return LOCALES.find((l) => l.code === code) ?? LOCALES[0];
}

/** The language a path is in, from its first segment ("/ja/monsters/" → "ja"). */
export function localeFromPath(pathname: string | null | undefined): Locale {
  if (!pathname) return DEFAULT_LOCALE;
  const first = pathname.split('/').filter(Boolean)[0]?.toLowerCase();
  if (!first) return DEFAULT_LOCALE;
  return PREFIXED_LOCALES.find((l) => l.prefix === first)?.code ?? DEFAULT_LOCALE;
}

/** The path without its language prefix ("/ja/monsters/" → "/monsters/", "/ja" → "/"). */
export function stripLocale(pathname: string): string {
  const locale = localeFromPath(pathname);
  if (locale === DEFAULT_LOCALE) return pathname;
  const prefix = localeInfo(locale).prefix;
  const rest = pathname.replace(new RegExp(`^/${prefix}(?=/|$)`, 'i'), '');
  return rest || '/';
}

/**
 * Paths that are the same in every language: files (anything with an
 * extension), images and the machine-readable files.
 */
export function isLocalizablePath(path: string): boolean {
  if (!path.startsWith('/') || path.startsWith('//')) return false;
  const clean = path.split(/[?#]/)[0];
  if (/\.[a-z0-9]+$/i.test(clean)) return false;
  if (/^\/(images|img|i18n|assets|fonts)(\/|$)/i.test(clean)) return false;
  return true;
}

/**
 * Puts an absolute path in a language: withLocale('/monsters/', 'ja') → '/ja/monsters/'.
 * Paths already in a language are moved to the new one. Relative paths,
 * full URLs and files are returned unchanged.
 */
export function withLocale(path: string, locale: Locale): string {
  if (!isLocalizablePath(path)) return path;
  const m = path.match(/^([^?#]*)(.*)$/);
  const pathname = m ? m[1] : path;
  const rest = m ? m[2] : '';
  const base = stripLocale(pathname);
  if (locale === DEFAULT_LOCALE) return base + rest;
  const prefix = localeInfo(locale).prefix;
  if (!prefix) return base + rest;
  return `/${prefix}${base === '/' ? '/' : base}${rest}`;
}

/** The current language in the browser (outside React), from the address bar. */
export function currentBrowserLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  return localeFromPath(window.location.pathname);
}
