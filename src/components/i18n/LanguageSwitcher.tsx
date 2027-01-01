// ─────────────────────────────────────────────────────────────
// LanguageSwitcher — links to the page you are on in each language.
// Used in the footer, in the Home menu (as a pop-up) and by the
// suggestion banner. Plain links, so they also work before the app
// has loaded and search engines can follow them.
// ─────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import { Languages, X } from 'lucide-react';
import { Link, useRealLocation } from '../../i18n/router';
import { ENABLED_LOCALES, withLocale, type Locale } from '../../i18n/locales';
import { useLocale, useT } from '../../i18n/useT';
import { cn } from '../../lib/utils';
import { useAuthStore } from '../../store/authStore';
import { chosenLanguage, rememberLanguage } from '../../i18n/languagePrefs';

export { rememberLanguage };

/**
 * Going to another language: remembered in this browser and, when signed
 * in, saved to the profile first so the choice follows the hunter.
 */
function useGoToLanguage() {
  const signedIn = useAuthStore((s) => !!s.user);
  const saveLanguage = useAuthStore((s) => s.saveLanguage);
  return (e: React.MouseEvent, locale: Locale, to: string) => {
    rememberLanguage(locale);
    if (!signedIn) return; // the link loads the page as usual
    e.preventDefault();
    const timeout = new Promise((resolve) => setTimeout(resolve, 2000));
    void Promise.race([saveLanguage(locale), timeout]).finally(() => window.location.assign(to));
  };
}

/** The address of the current page in another language (query and #hash kept). */
export function useLanguageHref() {
  const { pathname, search, hash } = useRealLocation();
  return (locale: Locale) => withLocale(pathname, locale) + search + hash;
}

export default function LanguageSwitcher({ className, onPick }: { className?: string; onPick?: () => void }) {
  const current = useLocale();
  const href = useLanguageHref();
  const t = useT();
  const go = useGoToLanguage();
  if (ENABLED_LOCALES.length < 2) return null;
  return (
    <nav aria-label={t('Language')} data-testid="language-switcher" className={cn('flex flex-wrap items-center justify-center gap-1.5', className)}>
      <Languages size={13} className="text-mh-slate-500" aria-hidden="true" />
      {ENABLED_LOCALES.map((l) => (
        <Link
          key={l.code}
          to={href(l.code)}
          keepLocale={false}
          // A full page load, so the page arrives already in that language
          reloadDocument
          hrefLang={l.htmlLang}
          lang={l.htmlLang}
          aria-current={l.code === current ? 'true' : undefined}
          onClick={(e) => {
            go(e, l.code, href(l.code));
            onPick?.();
          }}
          className={cn(
            'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
            l.code === current
              ? 'border-mh-gold-400/60 text-mh-gold-400'
              : 'border-white/10 text-mh-slate-400 hover:border-white/30 hover:text-white',
          )}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/** Pop-up list of languages (opened from the Home menu). */
export function LanguageModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={t('Language')} onClick={onClose}>
      <div className="mho-panel w-full max-w-xs px-4 py-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-mh-gold-400">{t('Language')}</h2>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="rounded p-1 text-mh-slate-400 hover:text-white">
            <X size={16} />
          </button>
        </div>
        <LanguageSwitcher className="flex-col items-stretch [&>a]:py-2 [&>a]:text-sm [&>svg]:hidden" onPick={onClose} />
      </div>
    </div>
  );
}

/**
 * On English pages, a one-line offer of the Chinese / Japanese site to
 * visitors whose browser is set to that language. Hidden once they pick
 * a language or close it. Never redirects on its own.
 */
export function LanguageSuggestion() {
  const current = useLocale();
  const href = useLanguageHref();
  const go = useGoToLanguage();
  const [suggest, setSuggest] = useState<Locale | null>(null);

  useEffect(() => {
    if (current !== 'en' || chosenLanguage()) return setSuggest(null);
    const langs = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
    for (const raw of langs) {
      const l = raw.toLowerCase();
      let pick: Locale | null = null;
      if (l.startsWith('ja')) pick = 'ja';
      else if (/^zh-(hant|tw|hk|mo)/.test(l)) pick = 'zh-Hant';
      else if (l.startsWith('zh')) pick = 'zh-Hans';
      else if (l.startsWith('en')) break;
      if (pick && ENABLED_LOCALES.some((x) => x.code === pick)) return setSuggest(pick);
    }
  }, [current]);

  if (!suggest) return null;
  const text: Record<string, { offer: string; close: string }> = {
    'zh-Hans': { offer: '本站有简体中文版', close: '关闭' },
    'zh-Hant': { offer: '本站有繁體中文版', close: '關閉' },
    ja: { offer: 'このサイトは日本語でもご覧いただけます', close: '閉じる' },
  };
  const info = ENABLED_LOCALES.find((l) => l.code === suggest)!;
  return (
    <div data-testid="language-suggestion" lang={info.htmlLang} className="relative z-30 flex items-center justify-center gap-3 border-b border-mh-gold-400/20 bg-black/40 px-4 py-1.5 text-xs text-mh-slate-300">
      <Link to={href(suggest)} keepLocale={false} reloadDocument onClick={(e) => go(e, suggest, href(suggest))} className="font-semibold text-mh-gold-400 hover:text-white">
        {text[suggest].offer} → {info.label}
      </Link>
      <button
        type="button"
        onClick={() => {
          rememberLanguage('en');
          setSuggest(null);
        }}
        className="text-mh-slate-500 hover:text-white"
        aria-label={text[suggest].close}
      >
        <X size={14} />
      </button>
    </div>
  );
}
