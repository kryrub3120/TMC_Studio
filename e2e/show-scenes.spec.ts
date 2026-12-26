/**
 * E2E: in the 2.5D show a step can be chosen by its number, and saved alone or
 * with all the others, each as its own numbered file.
 */

import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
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

  // On a computer the steps come down together, in one ZIP.
  const pending = page.waitForEvent('download');
  await page.getByTestId('show-do-save').click();
  const download = await pending;
  expect(download.suggestedFilename()).toMatch(/\.zip$/);
  // A ZIP lists the names of its files as they are.
  const zip = (await readFile((await download.path())!)).toString('latin1');
  expect(zip).toContain(' 01.png');
  expect(zip).toContain(' 02.png');
});
