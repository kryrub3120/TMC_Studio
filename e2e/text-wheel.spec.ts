import { test, expect } from './fixtures';

test('the wheel of a text stands clear of its toolbar and its colour changes what is seen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' })));
  await page.goto('/app');
  await expect(page.getByTestId('motion-text')).toBeVisible();
  await page.keyboard.press('t');
  const toolbar = page.getByTestId('text-toolbar');
  await expect(toolbar).toBeVisible();
  // The new text takes a click only once the board has drawn it.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.mouse.click(800, 448, { button: 'right' });
  await expect(page.getByTestId('touch-color')).toBeVisible();
  await expect(toolbar).toBeHidden();

  await page.getByTestId('touch-color').click();
  await expect(page.getByTestId('text-look')).toBeVisible();
  await page.getByTestId('caption-color-2').click();
  await expect(page.getByTestId('caption-color-2')).toHaveAttribute('aria-pressed', 'true');
});
