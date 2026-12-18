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
        // Body text stays in self-hosted Inter on every site.
        await expect(page.locator('h1 + p').first()).toHaveCSS('font-family', /Inter Variable/);
        const loaded = (family: string) => page.evaluate((name) => Array.from(document.fonts)
          .some(font => font.family.includes(name) && font.status === 'loaded'), family);
        expect(await loaded('Inter Variable')).toBe(true);
        // Zryw sites (R1/T1) draw headings in self-hosted Anton; the store keeps Inter.
        const zryw = await page.locator('body[data-identity="zryw"]').count() > 0;
        await expect(page.locator('h1').first()).toHaveCSS('font-family', zryw ? /^Anton/ : /Inter Variable/);
        if (zryw) expect(await loaded('Anton')).toBe(true);
      }
      if (path === '/404.html') await expect(page.locator('main svg').filter({ hasText: '404' })).toBeVisible();
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect.soft(width, file).toBeLessThanOrEqual(360);
    });
  }
});
