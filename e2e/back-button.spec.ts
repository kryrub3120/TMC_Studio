/** Back closes what was opened last and never drops the coach out of TMC Studio unasked. */
import { test, expect, type Page } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1440, height: 820 } });

test.beforeEach(async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-back-button');
  // Somewhere to go back to: a tab opened straight on the board has nothing to ask about.
  await page.goto('/');
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

/** A click of the coach's own: Chrome ignores history entries added without one. */
async function touchBoard(page: Page) {
  await boardViewport(page).click({ position: { x: 5, y: 5 } });
  // The entry is added just after the click; a hand on the back button is never that fast.
  await expect.poll(() => page.evaluate(() => window.history.state?.tmcLayer)).toBeGreaterThan(0);
}

test('back on the bare board asks first, stays on "Zostań" and asks again', async ({ page }) => {
  const prompt = page.getByTestId('leave-prompt');
  await touchBoard(page);
  await page.goBack();
  await expect(prompt).toBeVisible();
  await expect(boardViewport(page)).toBeVisible();

  await prompt.getByRole('button', { name: 'Zostań w TMC Studio' }).click();
  await expect(prompt).toBeHidden();
  await page.goBack();
  await expect(prompt).toBeVisible();
});

test('Escape means stay, and "Wyjdź" goes back where the coach came from', async ({ page }) => {
  const prompt = page.getByTestId('leave-prompt');
  await touchBoard(page);
  await page.goBack();
  await page.keyboard.press('Escape');
  await expect(prompt).toBeHidden();

  await touchBoard(page);
  await page.goBack();
  await prompt.getByRole('button', { name: 'Wyjdź' }).click();
  await expect(page).not.toHaveURL(/\/board/);
});

test('from a content site the question names it and leads back there', async ({ page }) => {
  await page.route('https://rondopedia.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>Rondopedia</h1>' }));
  await page.goto('/board?utm_source=rondopedia.com&lang=pl');
  await expect(boardViewport(page)).toBeVisible();
  await touchBoard(page);
  await page.goBack();
  const prompt = page.getByTestId('leave-prompt');
  await expect(prompt.getByRole('heading')).toHaveText('Wrócić do Rondopedii?');
  await prompt.getByRole('button', { name: 'Wyjdź do Rondopedii' }).click();
  await expect(page).toHaveURL(/^https:\/\/rondopedia\.com\//);
});
