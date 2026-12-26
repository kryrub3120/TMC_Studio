import { expect, test, type Page } from './fixtures';

const STORAGE = 'tmc-studio-board';

async function openBoard(page: Page) {
  await page.addInitScript(() => localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, hasSeenShortcutsHint: true }, version: 0 })));
  await page.goto('/board');
  await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', /[1-9]/);
}

/** Size of the PNG that the export menu saves. */
async function exportedSize(page: Page) {
  const download = page.waitForEvent('download');
  await page.keyboard.press('ControlOrMeta+e');
  const file = await (await download).path();
  const { readFile } = await import('node:fs/promises');
  const png = await readFile(file);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

test('PNG has the whole board at any zoom and window', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await openBoard(page);
  const fitted = await exportedSize(page);
  await page.setViewportSize({ width: 900, height: 900 });
  await page.keyboard.press('ControlOrMeta+Equal');
  await page.keyboard.press('ControlOrMeta+Equal');
  expect(await exportedSize(page)).toEqual(fitted);
});

test('print view keeps the bars, the Focus tools and the saved pitch', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await openBoard(page);
  await expect(page.getByTestId('board-rail')).toBeVisible();
  await page.keyboard.press('w');
  await expect(page.getByTestId('board-rail')).toBeVisible();
  await page.keyboard.press('f');
  await expect(page.getByTestId('focus-zoom')).toBeVisible();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await expect(page.getByTestId('focus-save')).toBeVisible();
  await page.reload();
  const saved = await page.evaluate((key) => localStorage.getItem(key) ?? '', STORAGE);
  expect(saved).not.toContain('"primaryColor":"#ffffff"');
});

test('one step in 2.5D is a picture, shown with the whole pitch', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await openBoard(page);
  await page.getByTestId('view-tilted').first().click();
  const show = page.getByTestId('show');
  await expect(show).toHaveAttribute('data-state', 'paused');
  await expect(page.getByTestId('show-play')).toHaveCount(0);
  await expect(page.getByTestId('show-save')).toHaveText('Save picture');
  // Two full teams fill the pitch, so there is nothing to come closer to.
  await expect(page.getByTestId('show-closeup')).toHaveCount(0);
  await page.getByTestId('show-canvas').click();
  await expect(show).toHaveAttribute('data-state', 'paused');
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('has a Focus button, and the export menu stays on the screen', async ({ page }) => {
    await openBoard(page);
    await page.getByTestId('phone-menu').tap();
    await expect(page.getByTestId('phone-menu-focus')).toBeInViewport({ ratio: 1 });
    await page.getByTestId('phone-menu-close').tap();
    await page.getByTestId('phone-save').tap();
    const box = (await page.locator('[data-tour="export-menu"]').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });
});

test('print view whitens the pitch and leaves the theme of the bars', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await openBoard(page);
  const html = page.locator('html');
  const rail = page.getByTestId('board-rail');
  await expect(html).toHaveClass(/dark/);
  const colour = await rail.evaluate((node) => getComputedStyle(node).backgroundColor);
  await page.keyboard.press('w');
  await expect(html).toHaveClass(/dark/);
  await expect(rail).toHaveCSS('background-color', colour);
  await page.keyboard.press('f');
  await expect(page.locator('.coach-pill').first()).toHaveCSS('color', 'rgb(248, 250, 252)');
});
