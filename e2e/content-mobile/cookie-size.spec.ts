import { expect, test } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const homes = [
  ['/', 'en', { banner: 'Cookie policy', reject: 'Reject', accept: 'Accept' }],
  ['/pl/', 'pl', { banner: 'Polityka cookies', reject: 'Odrzucam', accept: 'Akceptuję' }],
  ['/es/', 'es', { banner: 'Política de cookies', reject: 'Rechazar', accept: 'Aceptar' }],
] as const;

test('baner cookies mieści się na ekranie 360 px', async ({ page }, { project }) => {
  const viewport = page.viewportSize();
  expect(viewport).toEqual({ width: 360, height: 800 });
  const dist = join(process.cwd(), 'apps', project.name, 'dist');
  const pages = readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.html'));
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
  await page.addInitScript(() => localStorage.removeItem('tmc-cookie-consent'));

  for (const [path, language, labels] of homes) {
    await test.step(path, async () => {
      expect(routes.get(path), path).toBeDefined();
      await page.goto('http://site.test' + path);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('#root')).not.toBeEmpty();
      const banner = page.getByRole('complementary', { name: labels.banner, exact: true });
      await expect(banner).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await expect(banner.getByRole('button')).toHaveCount(2);
      const reject = banner.getByRole('button', { name: labels.reject, exact: true });
      const accept = banner.getByRole('button', { name: labels.accept, exact: true });
      await expect(reject).toBeVisible();
      await expect(accept).toBeVisible();

      const box = await banner.boundingBox();
      expect(box, path).not.toBeNull();
      expect(box!.height, path).toBeLessThanOrEqual(viewport!.height * 0.25);
      for (const button of [reject, accept]) {
        const rect = await button.boundingBox();
        expect(rect, path).not.toBeNull();
        expect(rect!.x, path).toBeGreaterThanOrEqual(0);
        expect(rect!.y, path).toBeGreaterThanOrEqual(0);
        expect(rect!.x + rect!.width, path).toBeLessThanOrEqual(viewport!.width);
        expect(rect!.y + rect!.height, path).toBeLessThanOrEqual(viewport!.height);
      }
    });
  }
});
