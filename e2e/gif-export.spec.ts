/**
 * E2E: the exported GIF moves (AN-2).
 *
 * It used to hold one frame per step, shown for a tenth of the right time.
 */

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

/** Frame delays in milliseconds, read from the graphic control extensions. */
function frameDelays(gif: Buffer): number[] {
  const delays: number[] = [];
  for (let i = 0; i < gif.length - 7; i += 1) {
    if (gif[i] === 0x21 && gif[i + 1] === 0xf9 && gif[i + 2] === 4 && gif[i + 7] === 0) {
      delays.push(gif.readUInt16LE(i + 4) * 10);
    }
  }
  return delays;
}

test('GIF shows the movement between steps at the pace of the board', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-gif');
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  for (const step of [1, 2]) {
    await page.keyboard.press('Escape');
    await page.keyboard.press('n');
    await expect(boardViewport(page)).toHaveAttribute('data-step-index', String(step));
    await page.keyboard.press('Control+a');
    for (let i = 0; i < 20; i += 1) await page.keyboard.press('ArrowRight');
  }

  const download = page.waitForEvent('download');
  await page.keyboard.press('Control+Shift+g');
  const gif = await readFile(await (await download).path());

  expect(gif.subarray(0, 3).toString()).toBe('GIF');
  const delays = frameDelays(gif);
  // Two movements of 0.8 s with frames in between, three stops of 0.6 s.
  expect(delays.length).toBeGreaterThan(15);
  const total = delays.reduce((sum, delay) => sum + delay, 0);
  expect(total).toBeGreaterThan(3200);
  expect(total).toBeLessThan(3600);
  // The board returns to the step it was on, ready to edit.
  await expect(boardViewport(page)).toHaveAttribute('data-step-index', '2');
});
