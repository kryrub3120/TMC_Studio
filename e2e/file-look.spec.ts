/**
 * E2E: a board in the print view gives a white film and picture, and the look
 * of a file can be chosen without touching the board.
 */

import { expect, test, type Page } from '@playwright/test';
import { clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

/** The colour of the grass or paper near a corner of the preview, away from lines and the caption. */
const corner = (page: Page) => page.getByTestId('show-canvas').evaluate((node) => {
  const canvas = node as HTMLCanvasElement;
  return Array.from(canvas.getContext('2d')!.getImageData(3, 3, 1, 1).data.slice(0, 3));
});

async function printBoard(page: Page, user: string) {
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await page.keyboard.press('w');
}

test('the show and its files follow the print view, in 2D and 2.5D', async ({ page }) => {
  await printBoard(page, 'dev-e2e-file-look');
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('show-look-print')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('share-flat').click();
  await expect.poll(() => corner(page)).toEqual([255, 255, 255]);
  await page.getByTestId('share-25d').click();
  await expect.poll(() => corner(page)).toEqual([255, 255, 255]);

  await page.getByTestId('show-look-color').click();
  await expect.poll(async () => (await corner(page))[0]).toBeLessThan(200);
  await page.getByTestId('show-look-bw').click();
  await expect.poll(() => corner(page)).toEqual([255, 255, 255]);
  await page.getByTestId('show-sheet-close').click();

  // Opened from the board, so closing led back there; the show is opened again to save.
  await page.getByTestId('view-tilted').or(page.getByTestId('open-show')).filter({ visible: true }).first().click();
  await page.getByTestId('show-save').click();
  await expect(page.getByTestId('show-look-print')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => corner(page)).toEqual([255, 255, 255]);
});
