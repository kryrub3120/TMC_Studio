/**
 * One bottom bar: the editor shows the bar of Focus, under the board instead of over it.
 */

import { test, expect } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test('the editor and Focus keep one bar, and nothing of the old one is lost', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await useCloudUser(page, 'dev-e2e-shared-bar');
  await openBoard(page);
  const board = boardViewport(page);
  for (const id of ['focus-dock', 'focus-motion', 'focus-effects', 'bar-zoom']) await expect(page.getByTestId(id)).toBeVisible();

  // The bar lies under the pitch, not over it.
  const pitch = (await board.boundingBox())!;
  expect((await page.getByTestId('focus-motion').boundingBox())!.y).toBeGreaterThanOrEqual(pitch.y + pitch.height);
  for (const name of ['Prywatność', 'Regulamin', 'Pliki cookie', 'Kontakt', 'Zgłoś błąd']) {
    await expect(page.getByRole('link', { name })).toBeVisible();
  }

  // One step is a picture; from two on, the play button runs it on the flat board.
  await expect(page.getByTestId('motion-play')).toBeDisabled();
  await page.getByTestId('motion-add').click();
  await page.getByTestId('motion-step-0').click();
  await page.getByTestId('motion-play').click();
  await expect(board).toHaveAttribute('data-playing', 'true');
  await expect(page.getByTestId('show')).toHaveCount(0);
  await expect(board).toHaveAttribute('data-step-index', '1');

  await page.getByTestId('bar-collapse').click();
  await expect(page.getByTestId('focus-motion')).toBeHidden();
  await page.getByTestId('bar-collapse').click();

  await page.keyboard.press('f');
  for (const id of ['focus-dock', 'focus-motion', 'focus-effects', 'focus-zoom']) await expect(page.getByTestId(id)).toBeVisible();
  await expect(board).toHaveAttribute('data-step-index', '1');
});
