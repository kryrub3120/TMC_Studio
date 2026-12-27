/**
 * E2E: one window saves every file. The PDF can have one step or all of them,
 * the link stands at the top of "Share", and the camera says what it does.
 */

import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { boardViewport, clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

async function threeSteps(page: Page, user: string) {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, user, 'pro');
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await page.keyboard.press('n');
  await page.keyboard.press('ArrowLeft');
  await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
}

async function savedPages(page: Page, path: string) {
  const pending = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByTestId('show-do-save').click();
  await (await pending).saveAs(path);
  return (await readFile(path)).toString('latin1').match(/\/Type \/Page\b(?!s)/g)?.length;
}

test('the PDF takes the chosen step or all of them, and the board stays', async ({ page }, testInfo) => {
  test.slow();
  await threeSteps(page, 'dev-e2e-save-pdf');
  await page.getByTestId('topbar-save-image').click();
  const tiles = page.locator('[data-testid^="show-format-"]');
  await expect(page.getByTestId('show-format-image')).toHaveAttribute('aria-pressed', 'true');
  await expect(tiles).toHaveCount(6);

  await page.getByTestId('show-format-pdf').click();
  await expect(page.getByTestId('show-look-print')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('pdf-page')).toHaveCount(1);
  await expect(page.getByTestId('pdf-page')).toContainText('2');
  await expect(page.getByTestId('show-do-save')).toContainText('2');
  expect(await savedPages(page, testInfo.outputPath('one.pdf'))).toBe(1);

  await page.getByTestId('show-scope-steps').click();
  await expect(page.getByTestId('pdf-page')).toHaveCount(3);
  expect(await savedPages(page, testInfo.outputPath('all.pdf'))).toBe(3);

  // Four boards fit on one page.
  await page.getByTestId('show-per-page-4').click();
  expect(await savedPages(page, testInfo.outputPath('grid.pdf'))).toBe(1);

  // Each step separately comes down as one ZIP, not as three files.
  await page.getByTestId('show-format-jpg').click();
  const names: string[] = [];
  page.on('download', (download) => names.push(download.suggestedFilename()));
  await page.getByTestId('show-do-save').click();
  await expect.poll(() => names.length, { timeout: 60_000 }).toBeGreaterThan(0);
  expect(names).toHaveLength(1);
  expect(names[0]).toMatch(/\.zip$/);

  // Changing steps and files in any order never takes a kind of file away.
  for (const id of ['show-format-gif', 'show-scope-film', 'show-format-jpg', 'show-scope-step', 'show-format-film2d']) {
    await page.getByTestId(id).click();
    await expect(tiles).toHaveCount(6);
  }
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
});

test('JPG and SVG are saved from the last tile', async ({ page }) => {
  await threeSteps(page, 'dev-e2e-save-other');
  await page.getByTestId('topbar-save-image').click();
  await page.getByTestId('show-format-jpg').click();
  for (const kind of ['jpg', 'svg']) {
    await page.getByTestId(`show-kind-${kind}`).click();
    const pending = page.waitForEvent('download');
    await page.getByTestId('show-do-save').click();
    expect((await pending).suggestedFilename()).toMatch(new RegExp(`\\.${kind}$`));
  }
});

test('"Copy link" is seen without scrolling on a laptop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 820 });
  await threeSteps(page, 'dev-e2e-save-link');
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('share-link-copy')).toBeInViewport({ ratio: 1 });
});

for (const language of ['en', 'pl', 'es']) {
  test(`${language}: the camera in Focus has its words and keeps clear of 2D / 2.5D`, async ({ page }) => {
    await useCloudUser(page, `dev-e2e-save-words-${language}`);
    await page.addInitScript((value) => localStorage.setItem('tmc-language', value), language);
    await openBoard(page);
    await page.keyboard.press('f');
    for (const width of [1024, 1280, 1440, 1728, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const camera = page.getByTestId('focus-picture');
      await expect(camera, `${width}`).toHaveText(/\/ PDF/);
      await expect.poll(async () => {
        const bar = (await page.getByTestId('focus-settings').boundingBox())!;
        const toggle = (await page.locator('.view-switch.in-focus').boundingBox())!;
        return toggle.x - (bar.x + bar.width);
      }, { message: `${language} ${width}: room before 2D / 2.5D` }).toBeGreaterThanOrEqual(0);
    }
  });
}

test('"Save" waits until there is a picture to save, also on slow fonts', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-save-slow-fonts', 'pro');
  await page.route(/\.(woff2?|ttf)(\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.continue().catch(() => undefined);
  });
  await openBoard(page);
  await page.getByTestId('topbar-save-image').click();
  const save = page.getByTestId('show-do-save');
  await expect(save).toBeDisabled();
  const download = page.waitForEvent('download', { timeout: 15_000 });
  await save.click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
});
