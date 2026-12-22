import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { pathForRoute } from '../../packages/site-kit/src/route-map';
import type { LibraryIndex } from '../../packages/site-kit/src/library';

const languages = ['en', 'pl', 'es'] as const;
const sites = {
  'rondopedia.com': 'rondo',
  'throwinpedia.com': 'throwIn',
  'defensopedia.com': 'defenceDrill',
  'tacticsmadeclear.store': 'store',
} as const;

async function visit(page: Page, url: string, language: string, status = 200) {
  const violations: string[] = [];
  page.on('console', message => {
    if (/refused to load|violates .*content security policy/i.test(message.text())) {
      violations.push(message.text());
    }
  });
  page.on('request', request => {
    if (new URL(request.url()).hostname === 'fonts.googleapis.com') violations.push(request.url());
  });

  const response = await page.goto(url);
  expect(response?.status(), url).toBe(status);
  expect(response?.headers()['content-security-policy'], url).toBeTruthy();
  await expect(page).toHaveURL(url);
  await expect(page.locator('html')).toHaveAttribute('lang', language);
  await expect(page.locator('h1').first()).toBeVisible();

  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      loaded: Array.from(document.fonts).some(face =>
        face.family.replace(/["']/g, '') === 'Inter Variable' && face.status === 'loaded'),
      local: performance.getEntriesByType('resource').some(entry => {
        const asset = new URL(entry.name);
        return asset.origin === location.origin && /\/inter[^/]*\.woff2$/i.test(asset.pathname);
      }),
    };
  });
  expect(violations, url).toEqual([]);
  expect(fonts, url).toEqual({ loaded: true, local: true });
}

for (const [domain, site] of Object.entries(sites)) {
  const origin = `https://${domain}`;
  test(`${domain} robots.txt and sitemap.xml`, async ({ request }) => {
    const robots = await request.get(`${origin}/robots.txt`);
    expect(robots.status()).toBe(200);
    const sitemap = await request.get(`${origin}/sitemap.xml`);
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    for (const language of languages) {
      expect(xml).toContain(`<loc>${origin}${pathForRoute(language, { name: 'home' })}</loc>`);
    }
  });

  for (const language of languages) {
    test.describe(`${domain} ${language}`, () => {
      const home = origin + pathForRoute(language, { name: 'home' });

      test('homepage and hreflang', async ({ page }) => {
        await visit(page, home, language);
        if (site === 'defenceDrill') {
          const controls = page.locator('.defence-zone');
          await expect(controls).toHaveCount(10);
          const box = controls.and(page.locator('[data-phase="box"]'));
          await box.click();
          await expect(box).toHaveAttribute('aria-pressed', 'true');
          await expect(page).toHaveURL(/phase=box/);
          await expect(page.locator('.defence-map [data-highlight="box"]')).toBeVisible();
          await box.click();
          await expect(box).toHaveAttribute('aria-pressed', 'false');
        }
        for (const alternate of languages) {
          const link = page.locator(`head link[rel="alternate"][hreflang="${alternate}"]`);
          await expect(link).toHaveAttribute('href', origin + pathForRoute(alternate, { name: 'home' }));
        }
      });

      test('pricing', async ({ page }) => {
        if (site === 'defenceDrill') {
          await visit(page, home, language);
          const pass = 'https://tacticsmadeclear.store' + pathForRoute(language, { name: 'pass' });
          await expect(page.locator(`footer a[href="${pass}"]`)).toHaveCount(1);
          await visit(page, origin + pathForRoute(language, { name: 'collections' }), language);
        }
        if (site === 'store') {
          await visit(page, origin + pathForRoute(language, { name: 'ebook', slug: 'defending' }), language);
        }
        const path = pathForRoute(language, { name: site === 'store' ? 'pass' : 'premium' });
        await visit(page, origin + path, language);
      });

      test('404', async ({ page }) => {
        await visit(page, `${home}smoke-${randomUUID()}/`, language, 404);
      });

      if (site === 'store') {
        for (const document of ['terms', 'privacy', 'cookies', 'refunds', 'company'] as const) {
          test(`legal: ${document}`, async ({ page }) => {
            await visit(page, origin + pathForRoute(language, { name: 'legal', document }), language);
          });
        }
      } else {
        test('free drill', async ({ request, page }) => {
          const response = await request.get(`${origin}/data/index.${language}.json`);
          expect(response.status()).toBe(200);
          const { drills }: LibraryIndex = await response.json();
          expect(Array.isArray(drills)).toBe(true);
          if (drills.length === 0) {
            console.log(`SKIP ${domain} ${language}: empty library`);
            test.skip(true, 'Empty library');
          }
          const drill = drills.find(item => item.access === 'free');
          if (!drill) throw new Error('No free drill in non-empty library');
          const path = pathForRoute(language, { name: site, slug: drill.slug });
          await visit(page, origin + path, language);
          await expect(page.locator('article h1')).toHaveText(drill.title);
        });

        // "Edit in TMC Studio" on a free drill opens that drill on the board for a guest,
        // on desktop and phone, never the TMC Studio home page.
        for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
          test(`guest opens a free drill in TMC Studio (${viewport.width}px)`, async ({ request, page }) => {
            const response = await request.get(`${origin}/data/index.${language}.json`);
            const { drills }: LibraryIndex = await response.json();
            const drill = drills.find(item => item.access === 'free');
            test.skip(!drill, 'No free drill');
            await page.setViewportSize(viewport);
            await page.goto(origin + pathForRoute(language, { name: site, slug: drill!.slug }));
            const studio = page.locator('a[href^="https://tmcstudio.app/import/drill/"]:visible').first();
            await expect(studio).toHaveAttribute('href', new RegExp(`/import/drill/${drill!.code.toLowerCase()}\\?lang=${language}&`));
            await studio.click();
            await expect(page).toHaveURL(/^https:\/\/tmcstudio\.app\/board/, { timeout: 30_000 });
            await expect(page.getByText(drill!.title).first()).toBeVisible({ timeout: 30_000 });
          });
        }

        test('guest "Open TMC Studio" goes to the board', async ({ page }) => {
          await page.goto(home);
          const studio = page.locator('a[href^="https://tmcstudio.app/board?"]').first();
          await expect(studio).toHaveAttribute('href', new RegExp(`lang=${language}`));
          await page.goto((await studio.getAttribute('href'))!);
          await expect(page).toHaveURL(/^https:\/\/tmcstudio\.app\/board/);
          await expect(page.locator('canvas').first()).toBeVisible({ timeout: 30_000 });
        });
      }
    });
  }
}
