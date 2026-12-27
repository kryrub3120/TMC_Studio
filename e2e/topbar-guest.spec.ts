/** A guest finds the settings and the language on the top bar, and nothing there overlaps. */
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

const open = async (page: Page, width: number, height: number) => {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' })));
  await page.goto('/app');
  await expect(page.getByTestId('topbar-language')).toBeVisible();
};

/** Pairs of top bar pieces that stand on one another. */
const overlaps = (page: Page) => page.evaluate(() => {
  const ids = ['project-name', 'save-status', 'view-switch', 'topbar-save-image', 'topbar-share', 'topbar-help',
    'topbar-language', 'topbar-user-button', 'topbar-sign-in', 'touch-enter-focus'];
  const pieces = ids.flatMap((id) => {
    const el = id === 'view-switch' ? document.querySelector('header .view-switch') : document.querySelector(`header [data-testid=${id}]`);
    const box = el?.getBoundingClientRect();
    return box && box.width ? [{ id, box }] : [];
  });
  return pieces.flatMap((a, i) => pieces.slice(i + 1).filter((b) =>
    Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) > 1).map((b) => `${a.id} x ${b.id}`));
});

test('the language changes from the top bar', async ({ page }) => {
  await open(page, 1440, 900);
  await page.getByTestId('topbar-language').click();
  await page.getByRole('option', { name: 'Español' }).click();
  await expect(page.getByTestId('topbar-language')).toHaveText('es');
  await expect(page.getByTestId('topbar-sign-in')).toHaveText('Iniciar sesión');
  const gear = (await page.getByTestId('topbar-user-button').boundingBox())!;
  expect([gear.width, gear.height]).toEqual([44, 44]);
});

for (const language of ['en', 'pl', 'es']) {
  for (const width of [768, 1024, 1180, 1280, 1440]) {
    test(`a guest's top bar has room at ${width} in ${language}`, async ({ page }) => {
      await page.addInitScript((lng) => localStorage.setItem('tmc-language', lng), language);
      await open(page, width, 800);
      expect(await overlaps(page)).toEqual([]);
    });
  }
}
