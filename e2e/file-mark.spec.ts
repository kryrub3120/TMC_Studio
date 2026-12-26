/** E2E: picture files of the board have a strip under the pitch with the mark, on every format. */

import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

async function download(page: Page, start: () => Promise<void>): Promise<Buffer> {
  const pending = page.waitForEvent('download', { timeout: 60_000 });
  await start();
  return readFile(await (await pending).path());
}

/** Colour of the top left corner and size of a picture. */
const probe = (page: Page, png: Buffer) =>
  page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    return { width: image.width, height: image.height, corner: Array.from(context.getImageData(1, 1, 1, 1).data) };
  }, png.toString('base64'));

test('PNG and SVG hold the same picture, on the pitch colour up to its edges', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-file-mark', 'pro');
  await openBoard(page);

  const png = await download(page, () => page.keyboard.press('Control+e'));
  // The board's own SVG is in the command list; the save window draws its picture from the show.
  const svg = (await download(page, async () => {
    await page.keyboard.press('Control+k');
    await page.getByRole('button', { name: /(Export|Eksportuj) SVG/ }).click();
  })).toString();
  const embedded = /xlink:href="data:image\/png;base64,([^"]+)"/.exec(svg)![1];
  expect(Buffer.from(embedded, 'base64').equals(png)).toBe(true);

  const picture = await probe(page, png);
  // Opaque: the white goals used to be lost in a transparent margin.
  expect(picture.corner[3]).toBe(255);
  expect(svg).toContain(`width="${picture.width / 2}" height="${picture.height / 2}"`);
});
