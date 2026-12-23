/**
 * Arrows in 2.5D are raised from the grass and brighter than on the board.
 * Seen from above, in the same show, they look as on the board.
 */

import { test, expect, type Page } from '@playwright/test';

const board = JSON.stringify({
  version: '1.0.0', name: 'Drybling', createdAt: '2026-12-22T10:00:00.000Z', updatedAt: '2026-12-22T10:00:00.000Z', currentStepIndex: 0,
  pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
  steps: [{ id: 'one', index: 0, duration: 0.8, elements: [
    { id: 'a', type: 'player', team: 'home', number: 10, position: { x: 400, y: 380 } },
    { id: 'b', type: 'player', team: 'home', number: 9, position: { x: 700, y: 380 } },
    { id: 'c', type: 'arrow', arrowType: 'dribble', color: '#1d4ed8', strokeWidth: 4, startPoint: { x: 400, y: 380 }, endPoint: { x: 700, y: 380 } },
  ] }],
});

/** Number of pixels of the show in exactly this colour. */
const pixels = (page: Page, color: [number, number, number]) => page.getByTestId('show-canvas').evaluate((node, [r, g, b]) => {
  const canvas = node as HTMLCanvasElement;
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const ctx = copy.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0);
  const { data } = ctx.getImageData(0, 0, copy.width, copy.height);
  let found = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i] === r && data[i + 1] === g && data[i + 2] === b) found += 1;
  return found;
}, color);

const BRIGHT: [number, number, number] = [92, 200, 255];
const ON_BOARD: [number, number, number] = [29, 78, 216];

test('an arrow is raised and bright in 2.5D, and as on the board from above', async ({ page }) => {
  await page.addInitScript((saved) => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
    localStorage.setItem('tmc-studio-board', saved);
  }, board);
  await page.goto('/board?lang=pl');
  await page.getByTestId('view-tilted').click();
  await expect.poll(() => pixels(page, BRIGHT)).toBeGreaterThan(400);
  expect(await pixels(page, ON_BOARD)).toBe(0);
  // Its side, the same blue in shade, makes it look thick. From close enough to count it.
  await page.getByTestId('show-closeup').click();
  await expect.poll(() => pixels(page, [53, 116, 148])).toBeGreaterThan(100);

  await page.getByTestId('show-flat').click();
  await expect.poll(() => pixels(page, ON_BOARD)).toBeGreaterThan(100);
  expect(await pixels(page, BRIGHT)).toBe(0);
});
