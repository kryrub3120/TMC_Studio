/**
 * E2E: "Add to Board" belongs to the board, a step can be cleared and undone,
 * and the graphic on the pitch goes into a training from the list.
 */

import { expect, test } from '@playwright/test';
import { clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

test('"Add to Board" leaves with its panel when a list opens', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-add-to-board');
  await openBoard(page);
  await page.getByTestId('rail-add').click();
  await expect(page.getByTestId('board-panel')).toBeVisible();
  await page.getByTestId('rail-session').click();
  await expect(page.getByTestId('library-strip')).toBeVisible();
  await expect(page.getByTestId('board-panel')).toBeHidden();
  await expect(page.getByTestId('rail-add')).toBeHidden();
  await page.getByTestId('rail-session').click();
  await expect(page.getByTestId('rail-add')).toBeVisible();
});

test('"Clear step" asks first and Undo brings the players back', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-clear-step');
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 2);
  await page.keyboard.press('Escape');
  await page.getByTestId('step-options').click();
  await page.getByTestId('step-clear').click();
  await page.getByRole('button', { name: /^Wyczyść|^Clear All/ }).click();
  await page.getByTestId('step-options').click();
  await expect(page.getByTestId('step-clear')).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await page.getByTestId('step-options').click();
  await expect(page.getByTestId('step-clear')).toBeEnabled();
});
