/**
 * E2E: posting the animation. The text goes with a file made from the show,
 * names stay behind unless asked for, and 2.5D leads to Pro.
 */

import { test, expect, type Page } from '@playwright/test';
import { clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

/** One step: a picture, which is quick to make. */
async function board(page: Page) {
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
}

test('a free account prepares the file and opens X with the text and the link', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, 'dev-e2e-share-free', 'free');
  await board(page);
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'share');
  await expect(page.getByTestId('share-flat')).toHaveAttribute('aria-pressed', 'true');

  // Typing keeps spaces and arrows in the field.
  await page.getByTestId('share-text').fill('Rondo');
  await page.getByTestId('share-text').press('End');
  await page.getByTestId('share-text').pressSequentially(' 4 na 2');

  const file = page.waitForEvent('download');
  await page.getByTestId('share-prepare').click();
  expect((await file).suggestedFilename()).toMatch(/\.png$/);
  const href = new URL((await page.getByTestId('share-x').getAttribute('href'))!);
  expect(href.searchParams.get('text')).toBe('Rondo 4 na 2');
  expect(href.searchParams.get('url')).toBe('https://tmcstudio.app');
});

test('2.5D is shown, and asking for it leads to Pro with a free way back', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, 'dev-e2e-share-pro', 'free');
  await board(page);
  await page.getByTestId('topbar-share').click();
  await page.getByTestId('share-25d').click();
  await page.getByTestId('share-prepare').click();
  await expect(page.getByTestId('show-sheet')).toContainText('Pokaż to w 2,5D');
  const file = page.waitForEvent('download');
  await page.getByTestId('show-save-flat').click();
  await file;
  await expect(page.getByTestId('share-x')).toBeVisible();
});

test('a guest is asked for an account, on a phone from the bottom bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // The cookie banner would cover the bottom bar.
  await page.addInitScript(() => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-language', 'pl');
  });
  await board(page);
  await page.keyboard.press('n');
  await page.getByTestId('bar-share').click();
  await page.getByTestId('share-prepare').click();
  await expect(page.getByTestId('show-sheet')).toContainText('Załóż darmowe konto, żeby udostępnić');
});

test.describe('tablet', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });

  test('shares from the Focus bar', async ({ page }) => {
    await useCloudUser(page, 'dev-e2e-share-ipad', 'free');
    await openBoard(page);
    await page.getByTestId('touch-enter-focus').click();
    await page.getByTestId('focus-share').click();
    await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'share');
  });
});

test('a player name stays out of the post unless asked for', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-share-names', 'free');
  await board(page);
  await page.keyboard.press('ControlOrMeta+a');
  await page.getByRole('textbox', { name: 'Etykieta zawodnika' }).fill('Kowalski');
  await page.getByRole('switch', { name: /Pokaż etykietę/ }).or(page.getByRole('checkbox', { name: /Pokaż etykietę/ })).first().click();
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('share-names')).not.toBeChecked();
  await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'paused');
  const canvas = page.getByTestId('show-canvas');
  const without = await canvas.screenshot({ path: 'test-results/names-hidden.png' });
  await page.getByTestId('share-names').check();
  // The preview is what will be posted, so it changes with the box.
  await expect.poll(async () => (await canvas.screenshot({ path: 'test-results/names-shown.png' })).equals(without)).toBe(false);
});

for (const width of [360, 700]) {
  test(`the buttons of the show are not under the seek bar at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await useCloudUser(page, `dev-e2e-share-bar-${width}`, 'free');
    await board(page);
    await page.keyboard.press('n');
    await page.getByTestId('topbar-share').or(page.getByTestId('bar-share')).filter({ visible: true }).click();
    await page.getByTestId('show-sheet-close').click();
    await page.getByTestId('show-canvas').click();
    const seek = (await page.getByTestId('show-seek').boundingBox())!;
    for (const name of ['show-share', 'show-save', 'show-close']) {
      const button = (await page.getByTestId(name).boundingBox())!;
      expect(button.y + button.height, name).toBeLessThanOrEqual(seek.y);
    }
  });
}
