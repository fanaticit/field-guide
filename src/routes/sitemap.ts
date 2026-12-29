// /sitemap.xml — generated at build time from the public pages and the
// reference data. Pages that are personal or gated (settings, admin,
// spoilers, shared builds) are deliberately left out.
//
// Every page is listed in each language, with <xhtml:link> alternates
// pointing at the same page in the other languages.
import { PAGES } from '../seo/pages';
import { publicData } from '../seo/publicData';
import { absoluteUrl, canonicalPath } from '../seo/site';
import { ENABLED_LOCALES, withLocale } from '../i18n/locales';

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function loader() {
  const today = new Date().toISOString().slice(0, 10);
  const staticPaths = Object.values(PAGES).map((p) => p.path);
  const referencePaths = await publicData().allPaths();
  const multilingual = ENABLED_LOCALES.length > 1;
  const urls = [...new Set([...staticPaths, ...referencePaths])].flatMap((path) => {
    const priority = path === '/' ? '1.0' : /^\/(monsters|weapons|adventurers|buddies|visages)\/?$/.test(path) ? '0.8' : '0.6';
    const alternates = multilingual
      ? ENABLED_LOCALES.map(
          (l) => `<xhtml:link rel="alternate" hreflang="${l.htmlLang}" href="${escapeXml(absoluteUrl(canonicalPath(withLocale(path, l.code))))}"/>`,
        ).join('')
      : '';
    return ENABLED_LOCALES.map(
      (l) =>
        `  <url><loc>${escapeXml(absoluteUrl(canonicalPath(withLocale(path, l.code))))}</loc><lastmod>${today}</lastmod><priority>${priority}</priority>${alternates}</url>`,
    );
  });
  const ns = multilingual ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : '';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${ns}>\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
