import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1366, height: 768 } });

test('rail PDF export works from exercise and again from the plan', async ({ page }, testInfo) => {
  await useCloudUser(page, 'dev-e2e-rail-pdf');
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();

  const grab = async (name: string, throughWindow = false) => {
    const pending = page.waitForEvent('download', { timeout: 60_000 });
    await page.getByTestId('rail-pdf').click();
    // A plan is saved from its print window, an exercise at once.
    if (throughWindow) await page.getByTestId('pdf-save').click();
    const download = await pending;
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);
    const path = testInfo.outputPath(name);
    await download.saveAs(path);
    const data = await readFile(path);
    expect(data.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(data.length).toBeGreaterThan(1000);
    return data.toString('latin1');
  };

  await page.getByTestId('rail-exercise').click();
  await page.getByTestId('library-describe').click();
  const exercise = page.getByTestId('rail-form-exercise');
  await expect(exercise).toBeVisible();
  await page.getByTestId('coaching-more').click();
  await page.getByTestId('coaching-panel').getByRole('button', { name: '+ Cel' }).click();
  await page.getByTestId('coaching-panel').locator('textarea').first().fill('Pressing po stronie prawej');
  expect(await grab('exercise.pdf')).toContain('/Identity-H');

  await page.getByTestId('rail-add-plan').click();
  // The session opens asking for its name and day; back to the plan.
  await page.getByTestId('coaching-popover').getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.getByTestId('plan-item').first()).toBeVisible();
  // The training card is real text in embedded fonts, not a picture of the page.
  expect(await grab('plan.pdf', true)).toContain('/Identity-H');
  await page.getByTestId('session-pdf').getByRole('button', { name: 'Zamknij' }).click();

  await expect(boardViewport(page)).toBeVisible();
  await expect(page).toHaveURL(/\/board/);
});
