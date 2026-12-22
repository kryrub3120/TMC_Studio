/**
 * An iPad shows a strip below the page after typing (iPadOS 26). It takes the
 * colour of the body laid over the html, so neither may be white.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

const colors = (page: Page) => page.evaluate(() => {
  /** Any colour the browser knows, as red, green and blue. */
  const rgb = (color: string) => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  };
  return {
    html: rgb(getComputedStyle(document.documentElement).backgroundColor),
    body: rgb(getComputedStyle(document.body).backgroundColor),
    board: rgb(getComputedStyle(document.querySelector('.board-page')!).backgroundColor),
  };
});

test('what lies below the page has the colour of the board, and of the grass in the show', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-under-page');
  await openBoard(page);
  const board = await colors(page);
  expect(board.body).toEqual(board.board);
  expect(board.html).toEqual(board.board);

  await page.keyboard.press('n');
  await expect(boardViewport(page)).toHaveAttribute('data-step-count', '2');
  await page.getByTestId('open-show').click();
  await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'playing');
  const show = await colors(page);
  const [red, green, blue] = show.body;
  expect(green).toBeGreaterThan(red);
  expect(green).toBeGreaterThan(blue);
  expect(show.html).toEqual(show.body);

  await page.getByTestId('show-close').click();
  await expect(page.getByTestId('show')).toHaveCount(0);
  expect(await colors(page)).toEqual(board);
});
