import { expect, test } from '@playwright/test';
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
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'site.test') return route.abort();
    const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    return route.fulfill({ path: join(dist, path) });
  });
  await page.addInitScript(() => localStorage.removeItem('tmc-cookie-consent'));

  for (const [path, language, labels] of homes) {
    await test.step(path, async () => {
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
      await expect(reject).toBeInViewport({ ratio: 1 });
      await expect(accept).toBeInViewport({ ratio: 1 });
    });
  }
});
