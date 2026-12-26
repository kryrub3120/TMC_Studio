/**
 * E2E: films and pictures take the shape of the pitch, not of the window, and
 * the preview has exactly the shape of the file.
 */

import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

async function uprightBoard(page: Page, user: string) {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('o');
}

async function frameRatio(page: Page) {
  const frame = (await page.getByTestId('show-canvas').boundingBox())!;
  return frame.width / frame.height;
}

async function saved(page: Page) {
  const file = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByTestId('show-do-save').click();
  return readFile(await (await file).path());
}

test('an upright pitch gives an upright preview and picture in a wide window', async ({ page }) => {
  await uprightBoard(page, 'dev-e2e-frame-picture');
  await page.getByTestId('topbar-share').click();
  await expect.poll(() => frameRatio(page)).toBeCloseTo(9 / 16, 2);
  await page.getByTestId('show-sheet-close').click();

  await page.getByTestId('view-tilted').click();
  await page.getByTestId('show-save').click();
  await expect.poll(() => frameRatio(page)).toBeCloseTo(9 / 16, 2);
  const picture = await saved(page);
  expect([picture.readUInt32BE(16), picture.readUInt32BE(20)]).toEqual([1080, 1920]);
});

test('a GIF of an upright pitch is 540 by 960', async ({ page }) => {
  await uprightBoard(page, 'dev-e2e-frame-gif');
  await page.keyboard.press('n');
  await page.getByTestId('view-tilted').click();
  await page.getByTestId('show-save').click();
  await page.getByTestId('show-format-gif').click();
  const gif = await saved(page);
  expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([540, 960]);
});

test('the pitch can stand the other way in the file only', async ({ page }) => {
  await uprightBoard(page, 'dev-e2e-frame-turned');
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('show-sheet-close')).toContainText('Tablica');
  await page.getByTestId('file-lying').click();
  await expect.poll(() => frameRatio(page)).toBeCloseTo(16 / 9, 2);
  await expect(page.getByTestId('file-shape')).toContainText('1920 × 1080');
  const file = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByTestId('share-prepare').click();
  const picture = await readFile(await (await file).path());
  expect([picture.readUInt32BE(16), picture.readUInt32BE(20)]).toEqual([1920, 1080]);
  // Turning after the file is made throws it away and says so.
  await page.getByTestId('file-upright').click();
  await expect(page.getByTestId('share-prepare')).toBeVisible();
  await expect(page.getByTestId('show-sheet')).toContainText('Zrób plik jeszcze raz');
  // Back leads to the board, which still stands upright.
  await page.getByTestId('show-sheet-close').click();
  await expect(page.getByTestId('show')).toHaveCount(0);
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('file-upright')).toHaveAttribute('aria-pressed', 'true');
});

test('from the show, back leads to the show and Escape goes one step', async ({ page }) => {
  await uprightBoard(page, 'dev-e2e-frame-back');
  await page.getByTestId('view-tilted').click();
  await page.getByTestId('show-save').click();
  await expect(page.getByTestId('show-sheet-close')).toContainText('Pokaz');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('show-sheet')).toHaveCount(0);
  await expect(page.getByTestId('show')).toBeVisible();
  await page.getByTestId('show-close').click();
  await expect(page.getByTestId('show')).toHaveCount(0);
});
