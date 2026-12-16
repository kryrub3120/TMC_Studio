import { expect, test } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

test('brak poziomego scrolla na 360 px', async ({ page }, { project }) => {
  const dist = join(process.cwd(), 'apps', project.name, 'dist');
  const pages = readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.html'));
  expect(pages).toContain('index.html');
  // Serve the build directly, including noindex pages missing from sitemap.xml.
  const routes = new Map(pages.map(file => {
    const path = file.endsWith('404.html') ? file : file.replace(/(index)?\.html$/, '');
    return ['/' + path, file];
  }));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'site.test') return route.abort();
    const path = routes.get(url.pathname) ?? url.pathname;
    return route.fulfill({ path: join(dist, path) });
  });
  for (const [path, file] of routes) {
    await test.step(file, async () => {
      await page.goto('http://site.test' + path);
      await expect(page.locator('#root')).not.toBeEmpty();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      if (path === '/') {
        await expect(page.locator('h1').first()).toHaveCSS('font-family', /Inter Variable/);
        expect(await page.evaluate(() => Array.from(document.fonts)
          .some(font => font.family.includes('Inter Variable') && font.status === 'loaded'))).toBe(true);
      }
      if (path === '/404.html') await expect(page.locator('main svg').filter({ hasText: '404' })).toBeVisible();
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect.soft(width, file).toBeLessThanOrEqual(360);
    });
  }
});
