// ─────────────────────────────────────────────────────────────
// meta.ts — Builds React Router `meta` descriptors for a page:
// title, description, canonical link, Open Graph / Twitter tags,
// optional JSON-LD and optional noindex.
// ─────────────────────────────────────────────────────────────
import type { MetaDescriptor } from '../i18n/router';
import {
  absoluteUrl,
  canonicalPath,
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_TITLE,
  SITE_NAME,
  SITE_SHORT_NAME,
} from './site';
import { DEFAULT_LOCALE, ENABLED_LOCALES, localeInfo, stripLocale, withLocale, type Locale } from '../i18n/locales';
import { translate } from '../i18n/translate';

// ── Language of the page whose meta tags are being built ──
// The root route's meta() runs first for every page and sets this from the
// URL, so each page's buildMeta() below writes its tags in that language
// without every route having to pass it in.
let metaLocale: Locale = DEFAULT_LOCALE;

export function setMetaLocale(locale: Locale) {
  metaLocale = locale;
}

export function getMetaLocale(): Locale {
  return metaLocale;
}

export interface PageSeo {
  /** Page title. " | MHO Field Guide" is appended unless `rawTitle` is set. */
  title?: string;
  rawTitle?: boolean;
  description?: string;
  /** Path of the page, used for the canonical link (e.g. "/monsters/rathalos").
   *  Give the English path: the language prefix is added for you. */
  path?: string;
  /** Title and description are already in the page's language (don't look them up) */
  translated?: boolean;
  /** Language of the page (default: the language of the URL being rendered) */
  locale?: Locale;
  image?: string | null;
  /** Hide the page from search engines (settings, admin, 404s, spoilers) */
  noindex?: boolean;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

export function pageTitle(title?: string, raw = false): string {
  if (!title) return DEFAULT_TITLE;
  if (raw) return title;
  return `${title} | ${SITE_SHORT_NAME}`;
}

export function buildMeta(seo: PageSeo = {}): MetaDescriptor[] {
  const locale = seo.locale ?? metaLocale;
  const tr = (text: string) => (seo.translated ? text : translate(locale, text));
  const title = seo.title ? pageTitle(tr(seo.title), seo.rawTitle) : translate(locale, DEFAULT_TITLE);
  const description = trimDescription(seo.description ? tr(seo.description) : tr(DEFAULT_DESCRIPTION), locale === 'en' ? 160 : 120);
  const image = absoluteUrl(seo.image || DEFAULT_OG_IMAGE);
  const tags: MetaDescriptor[] = [
    { title },
    { name: 'description', content: description },
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:type', content: seo.type ?? 'website' },
    { property: 'og:image', content: image },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: image },
  ];

  tags.push({ property: 'og:locale', content: localeInfo(locale).ogLocale });

  if (seo.path !== undefined) {
    const english = stripLocale(seo.path);
    const url = absoluteUrl(canonicalPath(withLocale(english, locale)));
    tags.push({ tagName: 'link', rel: 'canonical', href: url });
    tags.push({ property: 'og:url', content: url });
    // The same page in the other languages (search engines show the right one).
    // Pages hidden from search engines don't list them.
    if (!seo.noindex && ENABLED_LOCALES.length > 1) {
      for (const l of ENABLED_LOCALES) {
        tags.push({
          tagName: 'link',
          rel: 'alternate',
          hrefLang: l.htmlLang,
          href: absoluteUrl(canonicalPath(withLocale(english, l.code))),
        });
      }
      tags.push({ tagName: 'link', rel: 'alternate', hrefLang: 'x-default', href: absoluteUrl(canonicalPath(english)) });
    }
  }

  if (seo.noindex) {
    tags.push({ name: 'robots', content: 'noindex, follow' });
  }

  if (seo.jsonLd) {
    const blocks = Array.isArray(seo.jsonLd) ? seo.jsonLd : [seo.jsonLd];
    for (const block of blocks) {
      tags.push({ 'script:ld+json': block });
    }
  }

  return tags;
}

/**
 * Keeps descriptions within what search engines display (~160 characters;
 * Chinese and Japanese characters are wider, so pages in those languages use ~120).
 */
export function trimDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : cut.length).replace(/[,.;:、。，\s]+$/, '')}…`;
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(canonicalPath(withLocale(item.path, metaLocale))),
    })),
  };
}
