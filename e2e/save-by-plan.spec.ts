/**
 * E2E: who can save an animation (Krystian's rules, 22.12.2026).
 * Guest: nothing. Free: 2D as MP4 and GIF. Pro: 2.5D as well.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

async function animation(page: Page) {
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
}

async function openShow(page: Page) {
  await page.getByTestId('open-show').click();
  await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'playing');
  await page.getByTestId('show-canvas').click();
}

test('a guest watches the animation and signs in to save it', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-language', 'pl');
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
  });
  let downloads = 0;
  page.on('download', () => { downloads += 1; });
  await animation(page);

  await page.keyboard.press('Control+Shift+g');
  const signIn = page.locator('input[type="email"]');
  await expect(signIn).toBeVisible();
  // A click beside the window closes it.
  await page.mouse.click(8, 400);
  await expect(signIn).toBeHidden();

  await openShow(page);
  await page.getByTestId('show-flat').click();
  await page.getByTestId('show-save').click();
  await expect(page.getByTestId('show-format-film2d')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('show-do-save').click();
  // Sign-in in the same place: the show stays.
  await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'account');
  await expect(page.getByTestId('show-email')).toBeVisible();
  // Every way to an account says what is accepted, with links in the user's language.
  await expect(page.getByTestId('account-terms').getByRole('link')).toHaveCount(2);
  expect(downloads).toBe(0);
  // The work is still on the board.
  await expect(boardViewport(page)).toHaveAttribute('data-step-count', '2');
});

test('the free plan saves 2D and only watches 2.5D', async ({ page }) => {
  test.slow();
  await useCloudUser(page, 'dev-e2e-save-free', 'free');
  let downloads = 0;
  page.on('download', () => { downloads += 1; });
  await animation(page);
  await openShow(page);

  await page.getByTestId('show-save').click();
  await expect(page.getByTestId('show-format-film25')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('show-do-save').click();
  await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'pro');
  expect(downloads).toBe(0);

  const video = page.waitForEvent('download', { timeout: 100_000 });
  await page.getByTestId('show-save-flat').click();
  expect((await video).suggestedFilename()).toMatch(/\.(mp4|webm|gif)$/);

  await page.getByTestId('show-sheet-close').click();
  await page.getByTestId('show-close').click();
  const gif = page.waitForEvent('download', { timeout: 60_000 });
  await page.keyboard.press('Control+Shift+g');
  expect((await gif).suggestedFilename()).toMatch(/\.gif$/);
});
