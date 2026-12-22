import { describe, expect, it } from 'vitest';
// @ts-expect-error — plain ESM script without type declarations
import { checkApi, checkHtml, main, parseSites, sitemapUrls } from '../check-premium-leak.mjs';

type Routes = Record<string, unknown>;

/** Fake fetch: REST paths answer JSON, other URLs answer text. Unknown URLs give 404. */
function fakeFetch(routes: Routes) {
  const calls: string[] = [];
  const impl = async (input: string | URL) => {
    const url = String(input);
    calls.push(url);
    const key = Object.keys(routes).find((prefix) => url.startsWith(prefix));
    if (!key) return new Response('not found', { status: 404 });
    const body = routes[key];
    return typeof body === 'string' ? new Response(body) : Response.json(body);
  };
  return { impl, calls };
}

const base = 'https://example.supabase.co';
const premiumRow = (overrides: object = {}) => ({
  locale: 'pl',
  slug: 'tajny-rondo',
  drill_contents: null,
  drills: { code: 'R-099', access: 'premium', library: 'rondo' },
  ...overrides,
});
const sitemap = (...urls: string[]) => `<urlset>${urls.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`;

function cleanRoutes(pageHtml = '<main id="site-page">Publiczna zajawka</main>'): Routes {
  return {
    [`${base}/rest/v1/drill_translations`]: [premiumRow()],
    [`${base}/rest/v1/drill_assets`]: [],
    'https://rondopedia.com/sitemap.xml': sitemap('https://rondopedia.com/pl/tajny-rondo/', 'https://rondopedia.com/pl/darmowe/'),
    'https://rondopedia.com/pl/tajny-rondo/': pageHtml,
  };
}

const silent = { log: () => {}, error: () => {} };

describe('premium leak guard', () => {
  it('parses the site list and sitemap URLs', () => {
    expect(parseSites(undefined)).toEqual({ rondo: 'rondopedia.com', throwin: 'throwinpedia.com', defence: 'defensopedia.com' });
    expect(parseSites('rondo=preview.example')).toEqual({ rondo: 'preview.example' });
    expect(sitemapUrls(sitemap('https://a.test/x/', 'https://a.test/y/'))).toEqual(['https://a.test/x/', 'https://a.test/y/']);
  });

  it('passes when anon sees only teasers and pages have no full content', async () => {
    const { impl, calls } = fakeFetch(cleanRoutes());
    const lines: string[] = [];
    const ok = await main({ SUPABASE_URL: base, SUPABASE_ANON_KEY: 'anon' }, impl, { log: (l: string) => lines.push(l), error: () => {} });
    expect(ok).toBe(true);
    expect(lines[0]).toContain('Premium pages checked: 1');
    // only the Premium page is fetched, not the free one
    expect(calls).not.toContain('https://rondopedia.com/pl/darmowe/');
    // the REST query asks only for Premium drills
    expect(decodeURIComponent(calls[0])).toContain('drills.access=eq.premium');
  });

  it('reports drill_contents or drill_assets visible to anon', async () => {
    const { impl } = fakeFetch({
      [`${base}/rest/v1/drill_translations`]: [premiumRow({ drill_contents: { description: 'pełny opis' } })],
      [`${base}/rest/v1/drill_assets`]: [{ drill_id: 'x', drills: { code: 'R-099', access: 'premium' } }],
    });
    const { problems } = await checkApi({ fetchImpl: impl, baseUrl: base, key: 'anon' });
    expect(problems).toEqual([
      'API: drill_contents visible for Premium R-099 (pl)',
      'API: drill_assets visible for Premium R-099',
    ]);
  });

  it('treats an empty embedded array as no content', async () => {
    const { impl } = fakeFetch({
      [`${base}/rest/v1/drill_translations`]: [premiumRow({ drill_contents: [] })],
      [`${base}/rest/v1/drill_assets`]: [],
    });
    expect((await checkApi({ fetchImpl: impl, baseUrl: base, key: 'anon' })).problems).toEqual([]);
  });

  it('reports a Premium page that contains full drill content', async () => {
    const { impl } = fakeFetch(cleanRoutes('<script>{"coaching_points":["x"]}</script>'));
    const { checked, problems } = await checkHtml({ fetchImpl: impl, sites: { rondo: 'rondopedia.com' }, translations: [premiumRow()] });
    expect(checked).toBe(1);
    expect(problems).toEqual(['HTML: https://rondopedia.com/pl/tajny-rondo/ contains "coaching_points"']);
  });

  it('fails on a missing sitemap or a REST error', async () => {
    const noSitemap = fakeFetch({ [`${base}/rest/v1/`]: [] });
    const html = await checkHtml({ fetchImpl: noSitemap.impl, sites: { rondo: 'rondopedia.com' }, translations: [premiumRow()] });
    expect(html.problems).toEqual(['HTML: rondopedia.com/sitemap.xml HTTP 404']);

    const restDown = fakeFetch({});
    await expect(checkApi({ fetchImpl: restDown.impl, baseUrl: base, key: 'anon' })).rejects.toThrow('drill_translations: HTTP 404');
  });

  it('needs the Supabase URL and anon key', async () => {
    await expect(main({}, fakeFetch({}).impl, silent)).rejects.toThrow('SUPABASE_URL');
  });
});
