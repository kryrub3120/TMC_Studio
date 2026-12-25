import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1366, height: 768 } });

test('rail PDF export works from exercise and again from the plan', async ({ page }, testInfo) => {
  await useCloudUser(page, 'dev-e2e-rail-pdf');
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();

  const grab = async (name: string) => {
    const pending = page.waitForEvent('download', { timeout: 60_000 });
    await page.getByTestId('rail-pdf').click();
    const download = await pending;
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);
    const path = testInfo.outputPath(name);
    await download.saveAs(path);
    const data = await readFile(path);
    expect(data.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(data.length).toBeGreaterThan(1000);
    // The mark at the foot of the page is a link to the site.
    expect(data.toString('latin1')).toContain('/URI (https://tmcstudio.app)');
    return data.toString('latin1');
  };

  await page.getByTestId('rail-exercise').click();
  const exercise = page.getByTestId('rail-form-exercise');
  await expect(exercise).toBeVisible();
  await page.getByTestId('coaching-more').click();
  await exercise.getByRole('button', { name: '+ Cel' }).click();
  await exercise.locator('textarea').first().fill('Pressing po stronie prawej');
  await grab('exercise.pdf');

  await page.getByTestId('rail-add-plan').click();
  await expect(page.getByTestId('plan-item').first()).toBeVisible();
  // The training card is real text in embedded fonts, not a picture of the page.
  expect(await grab('plan.pdf')).toContain('/Identity-H');

  await expect(boardViewport(page)).toBeVisible();
  await expect(page).toHaveURL(/\/board/);
});
