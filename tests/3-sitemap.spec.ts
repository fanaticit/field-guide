// Every URL in the sitemap answers with HTTP 200 (fast — no browser).
import { expect, test } from './support/fixtures';
import { IS_BUILD, PAGES, isTestedLanguagePath, sitemapPaths, normalisePath } from './support/site';

test.describe('Sitemap', () => {
  test('lists the site pages', async ({ request }) => {
    const listed = new Set((await sitemapPaths(request)).map(normalisePath));
    const missing = Object.values(PAGES)
      .map((p) => normalisePath(p.path))
      .filter((p) => !listed.has(p));
    expect(missing, 'Site pages missing from sitemap.xml').toEqual([]);
  });

  test('every URL responds', async ({ request }) => {
    test.setTimeout(300_000);
    // English URLs only, unless TEST_LANGS adds other languages (see support/site.ts).
    const all = await sitemapPaths(request);
    const paths = all.filter(isTestedLanguagePath);
    test.info().annotations.push({ type: 'checked', description: `${paths.length} of ${all.length} URLs` });

    const broken: string[] = [];
    const queue = [...paths];
    const worker = async () => {
      for (let p = queue.shift(); p !== undefined; p = queue.shift()) {
        try {
          const res = await request.get(p, { timeout: 30_000 });
          if (res.status() !== 200) broken.push(`${res.status()} ${p}`);
          // In the build, a page that wasn't pre-rendered is served by 404.html.
          else if (IS_BUILD && !(await res.text()).includes('</html>')) broken.push(`not HTML ${p}`);
        } catch (err) {
          broken.push(`${(err as Error).message.split('\n')[0]} ${p}`);
        }
      }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    expect(broken.sort(), 'Sitemap URLs that did not load').toEqual([]);
  });
});
