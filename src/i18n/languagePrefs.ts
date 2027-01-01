// ─────────────────────────────────────────────────────────────
// languagePrefs.ts — Remembering which language a hunter wants.
//
// • This browser: localStorage "fg_lang" (set by the language switcher,
//   Settings and sign-in). A small script in <head> (root.tsx) uses it to
//   open English addresses in that language before the page shows.
// • Signed in: profiles.locale. It is applied when they sign in, and on a
//   browser that has no choice saved yet.
// • The sign-in / sign-up form's language picker is kept for the length of
//   the sign-in (sessionStorage), because Google sign-in leaves the site.
// ─────────────────────────────────────────────────────────────
import { ENABLED_LOCALES, PREFIXED_LOCALES, type Locale } from './locales';

export const CHOICE_KEY = 'fg_lang';
const AUTH_PICK_KEY = 'fg_auth_lang';

export function isEnabledLocale(value: unknown): value is Locale {
  return typeof value === 'string' && ENABLED_LOCALES.some((l) => l.code === value);
}

export function rememberLanguage(locale: Locale) {
  try {
    localStorage.setItem(CHOICE_KEY, locale);
  } catch {
    /* storage blocked */
  }
}

/** The language chosen in this browser, if any. */
export function chosenLanguage(): Locale | null {
  try {
    const v = localStorage.getItem(CHOICE_KEY);
    return isEnabledLocale(v) ? v : null;
  } catch {
    return null;
  }
}

export interface AuthLanguagePick {
  locale: Locale;
  /** True when the hunter changed the picker (or is creating an account) */
  chosen: boolean;
}

export function storeAuthLanguagePick(pick: AuthLanguagePick) {
  try {
    sessionStorage.setItem(AUTH_PICK_KEY, JSON.stringify(pick));
  } catch {
    /* storage blocked */
  }
}

/** Reads and forgets the language picked in the sign-in form. */
export function takeAuthLanguagePick(): AuthLanguagePick | null {
  try {
    const raw = sessionStorage.getItem(AUTH_PICK_KEY);
    sessionStorage.removeItem(AUTH_PICK_KEY);
    if (!raw) return null;
    const pick = JSON.parse(raw) as AuthLanguagePick;
    return isEnabledLocale(pick?.locale) ? { locale: pick.locale, chosen: !!pick.chosen } : null;
  } catch {
    return null;
  }
}

/**
 * The script placed in <head>: on an English address, a browser that chose
 * another language goes straight to that language's page. Search engines
 * keep no storage, so they always get the page they asked for. Sign-in
 * returns (?code= / #access_token) are left alone. Empty when only English
 * is built (VITE_LOCALES=en).
 */
export function languageRedirectScript(): string {
  if (!PREFIXED_LOCALES.length) return '';
  const prefixes = Object.fromEntries(PREFIXED_LOCALES.map((l) => [l.code, l.prefix]));
  return `(function(){try{var p=${JSON.stringify(prefixes)},c=localStorage.getItem(${JSON.stringify(CHOICE_KEY)}),x=p[c];if(!x)return;var l=location,path=l.pathname,first=(path.split('/')[1]||'').toLowerCase();for(var k in p)if(p[k]===first)return;if(/\\.[a-z0-9]+$/i.test(path)||/^\\/(images|img|i18n|assets|fonts)(\\/|$)/i.test(path))return;if(/[?&](code|error)=/.test(l.search)||/access_token|error=/.test(l.hash))return;l.replace('/'+x+(path==='/'?'/':path)+l.search+l.hash)}catch(e){}})();`;
}
