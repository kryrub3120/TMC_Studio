/** E2E: files that leave the app carry the TMC Studio mark and the address. */

import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

async function download(page: Page, start: () => Promise<void>): Promise<Buffer> {
  const pending = page.waitForEvent('download', { timeout: 60_000 });
  await start();
  return readFile(await (await pending).path());
}

test('PNG and SVG hold the same marked picture and the board PDF links to the site', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-file-mark', 'pro');
  await openBoard(page);

  const png = await download(page, () => page.keyboard.press('Control+e'));
  const svg = await download(page, async () => {
    await page.locator('[data-tour="export"]').click();
    await page.locator('[data-tour="export-menu"]').getByRole('button', { name: /SVG/ }).click();
  });
  const embedded = /xlink:href="data:image\/png;base64,([^"]+)"/.exec(svg.toString())![1];
  expect(Buffer.from(embedded, 'base64').equals(png)).toBe(true);

  const pdf = await download(page, () => page.keyboard.press('Control+Shift+p'));
  expect(pdf.toString('latin1')).toContain('/URI (https://tmcstudio.app)');
});
