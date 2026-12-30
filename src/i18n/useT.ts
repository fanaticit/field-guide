// React hooks for the current language.
import { useContext, useMemo } from 'react';
import { useLocation as useRouterLocation } from 'react-router';
import { localeFromPath, localeInfo, type Locale } from './locales';
import { translator, type TFunction } from './translate';
import { PageGameNames, useGameNameStore } from './gameNameStore';
import { useMessagesStore } from './messagesStore';

/** The language of the page being shown, from its URL. */
export function useLocale(): Locale {
  const { pathname } = useRouterLocation();
  return localeFromPath(pathname);
}

export function useLocaleInfo() {
  return localeInfo(useLocale());
}

/** `const t = useT(); t('Build Planner')` */
export function useT(): TFunction {
  const locale = useLocale();
  // Re-render once the game names arrive: t() uses them for names written in the code.
  const namesLoaded = useGameNameStore((s) => locale !== 'en' && Boolean(s.maps[locale]));
  // …and once the language's dictionary arrives (when switching language in the app).
  const messagesLoaded = useMessagesStore((s) => locale !== 'en' && Boolean(s.loaded[locale]));
  // Texts a pre-rendered page came with, so it reads the same before and after the page starts.
  const page = useContext(PageGameNames);
  return useMemo(() => translator(locale, locale === 'en' ? undefined : page), [locale, namesLoaded, messagesLoaded, page]); // eslint-disable-line react-hooks/exhaustive-deps
}
