import { expect, test } from '@playwright/test';

test('cookie banner fits mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.removeItem('tmc-cookie-consent');
  });
  await page.goto('/pl');
  const banner = page.locator('aside').first();
  await expect(banner).toBeVisible();
  const box = await banner.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeLessThanOrEqual(844 * 0.25);
});