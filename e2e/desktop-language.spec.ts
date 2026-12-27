/** Choosing the language on a computer: in the top bar, and it holds after a reload. */
import { test, expect } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test('a signed-in coach has the language in the top bar of a wide window', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await useCloudUser(page, 'dev-e2e-language-bar');
  await openBoard(page);
  await page.getByTestId('topbar-language').click();
  await page.getByRole('option', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  // A narrower window keeps the bar for the board's own buttons.
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(page.getByTestId('topbar-language')).toBeHidden();
});

test('the language chosen in the app wins over the one in the address after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.addInitScript(() => localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' })));
  await page.goto('/board?lang=en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByTestId('topbar-language').click();
  await page.getByRole('option', { name: 'Polski' }).click();
  await expect(page).not.toHaveURL(/lang=/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
});

test('from the English home page the board keeps the chosen language', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-language', 'pl');
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('a.tmc-open-board').click();
  await expect(page).toHaveURL(/\/board/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
});
