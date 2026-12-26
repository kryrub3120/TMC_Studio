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
  await page.getByTestId('view-tilted').filter({ visible: true }).first().click();

  await page.getByTestId('show-save').click();
  await expect.poll(() => frameRatio(page)).toBeCloseTo(9 / 16, 2);
  const picture = await saved(page);
  expect([picture.readUInt32BE(16), picture.readUInt32BE(20)]).toEqual([1080, 1920]);
});

test('a GIF of an upright pitch is 540 by 960', async ({ page }) => {
  await uprightBoard(page, 'dev-e2e-frame-gif');
  await page.keyboard.press('n');
  await page.getByTestId('topbar-share').click();
  await page.getByTestId('show-sheet-close').click();
  await page.getByTestId('view-tilted').filter({ visible: true }).first().click();
  await page.getByTestId('show-save').click();
  await page.getByTestId('show-format-gif').click();
  const gif = await saved(page);
  expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([540, 960]);
});

test('the file can stand upright while the board stays lying', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-frame-choice');
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await page.getByTestId('topbar-share').click();
  await page.getByTestId('show-sheet-close').click();
  await page.getByTestId('view-tilted').filter({ visible: true }).first().click();
  await page.getByTestId('show-save').click();
  await expect.poll(() => frameRatio(page)).toBeCloseTo(16 / 9, 2);
  await page.getByTestId('show-pitch-portrait').click();
  await expect.poll(() => frameRatio(page)).toBeCloseTo(9 / 16, 2);
  await expect(page.getByTestId('show-file-size')).toContainText('1080 × 1920');
  await page.getByTestId('show-format-gif').click();
  const gif = await saved(page);
  expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([540, 960]);
  await page.getByTestId('show-sheet-close').click();
  await page.getByTestId('show-save').click();
  await expect.poll(() => frameRatio(page)).toBeCloseTo(16 / 9, 2);
});
