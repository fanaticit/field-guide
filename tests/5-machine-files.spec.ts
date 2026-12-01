// robots.txt, sitemap.xml and llms.txt are generated and look right.
import { expect, test } from './support/fixtures';

test.describe('Machine-readable files', () => {
  test('robots.txt', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    expect(await res.text()).toMatch(/Sitemap:\s*https?:\/\/\S+\/sitemap\.xml/i);
  });

  test('sitemap.xml', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toContain('<urlset');
    expect(xml.match(/<loc>/g)?.length ?? 0, 'number of URLs').toBeGreaterThan(20);
  });

  test('llms.txt', async ({ request }) => {
    const res = await request.get('/llms.txt');
    expect(res.status()).toBe(200);
    expect((await res.text()).trim().length).toBeGreaterThan(200);
  });
});
