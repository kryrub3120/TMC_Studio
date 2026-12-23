import { test } from '@playwright/test';

// Preview branch only (never merged): says which version the live site serves.
test('what is live', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/board?lang=pl');
  await page.waitForTimeout(6000);
  console.log('PROBE', await page.evaluate(() => [...document.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid')).join(' ')));
  console.log('PROBE text', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 900));
});
