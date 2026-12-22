import { expect, test, type Page } from '@playwright/test';
import { pathForRoute, type SiteRoute } from '../../packages/site-kit/src/route-map';

const languages = ['en', 'pl', 'es'] as const;
const sites = {
  'rondopedia.com': 'rondo',
  'throwinpedia.com': 'throwIn',
  'defensopedia.com': 'defenceDrill',
  'tacticsmadeclear.store': 'store',
} as const;

async function expectSeoHead(page: Page, origin: string, language: typeof languages[number], route: SiteRoute) {
  const url = origin + pathForRoute(language, route);
  const response = await page.goto(url);
  expect(response?.status(), url).toBe(200);
  await expect(page, url).toHaveURL(url);

  const canonical = page.locator('head link[rel="canonical"]');
  await expect(canonical, url).toHaveCount(1);
  await expect(canonical, url).toHaveAttribute('href', url);

  for (const alternate of languages) {
    const link = page.locator(`head link[rel="alternate"][hreflang="${alternate}"]`);
    await expect(link, url).toHaveCount(1);
    await expect(link, url).toHaveAttribute('href', origin + pathForRoute(alternate, route));
  }
}

for (const [domain, site] of Object.entries(sites)) {
  const origin = `https://${domain}`;
  const pages: { label: string; route: SiteRoute }[] = [
    { label: 'faq', route: { name: 'faq' } },
    { label: site === 'store' ? 'pass' : 'premium', route: { name: site === 'store' ? 'pass' : 'premium' } },
  ];
  if (site === 'defenceDrill') pages.push(
    { label: 'phase', route: { name: 'phase', phase: 'high' } },
    { label: 'collections', route: { name: 'collections' } },
  );
  if (site === 'store') pages.push({ label: 'defending', route: { name: 'ebook', slug: 'defending' } });

  for (const language of languages) {
    test.describe(`${domain} ${language}`, () => {
      for (const { label, route } of pages) {
        test(`${label} canonical and hreflang`, async ({ page }) => {
          await expectSeoHead(page, origin, language, route);
        });
      }
    });
  }
}
