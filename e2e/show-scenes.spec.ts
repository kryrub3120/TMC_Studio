/**
 * E2E: in the 2.5D show a step can be chosen by its number, and saved alone or
 * with all the others, each as its own numbered file.
 */

import { test, expect } from '@playwright/test';
import { clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

test('stops at a step and saves every step as a numbered file', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, 'dev-e2e-scenes', 'free');
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');

  await page.getByTestId('view-tilted').filter({ visible: true }).first().click();
  await page.getByTestId('show-step-1').click();
  await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'paused');
  await expect(page.getByTestId('show-step-1')).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('show-save').click();
  // Every kind of file stays on the list, whatever steps are chosen.
  await expect(page.locator('[data-testid^="show-format-"]')).toHaveCount(6);
  await page.getByTestId('show-scope-steps').click();
  await page.getByTestId('show-format-image').click();

  const names: string[] = [];
  page.on('download', (download) => names.push(download.suggestedFilename()));
  await page.getByTestId('show-do-save').click();
  await expect.poll(() => names.length).toBe(2);
  expect(names[0]).toMatch(/ 01\.png$/);
  expect(names[1]).toMatch(/ 02\.png$/);
});
