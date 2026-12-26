/**
 * E2E: posting the animation. The text goes with a file made from the show,
 * names stay behind unless asked for, and 2.5D leads to Pro.
 */

import { test, expect, type Page } from '@playwright/test';
import { clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';
import { openInspector } from './board-touch-helpers';

/** One step: a picture, which is quick to make. */
async function board(page: Page) {
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
}

test('a free account prepares the file and opens X with the text and the link', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, 'dev-e2e-share-free', 'free');
  await board(page);
  await page.context().route('https://x.com/**', (route) => route.fulfill({ body: 'X' }));
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'share');
  await expect(page.getByTestId('share-flat')).toHaveAttribute('aria-pressed', 'true');
  // The link comes first, with nothing of the file beside it.
  await expect(page.getByTestId('share-tab-link')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('share-prepare')).toHaveCount(0);
  await page.getByTestId('share-tab-film').click();

  // Typing keeps spaces and arrows in the field.
  await page.getByTestId('share-text').fill('Rondo');
  await page.getByTestId('share-text').press('End');
  await page.getByTestId('share-text').pressSequentially(' 4 na 2');

  const file = page.waitForEvent('download');
  await page.getByTestId('share-tab-film').click();
  await page.getByTestId('share-prepare').click();
  expect((await file).suggestedFilename()).toMatch(/\.png$/);
  const href = new URL((await page.getByTestId('share-x').getAttribute('href'))!);
  expect(href.searchParams.get('text')).toBe('Rondo 4 na 2');
  expect(href.searchParams.get('url')).toMatch(/\/a\/[0-9a-f]{32}$/);

  // Opening X moves on to the last step, which the coach does there.
  const popup = page.waitForEvent('popup');
  await page.getByTestId('share-x').click();
  await (await popup).close();
  await expect(page.locator('[aria-current="step"]')).toContainText('Przeciągnij obraz do posta');
  // Another view is another file: the old one is not offered any more.
  await page.getByTestId('share-25d').click();
  await expect(page.getByTestId('share-prepare')).toBeVisible();
  await expect(page.getByTestId('share-done')).toHaveCount(0);
});

test('2.5D is shown, and asking for it leads to Pro with a free way back', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, 'dev-e2e-share-pro', 'free');
  await board(page);
  await page.getByTestId('topbar-share').click();
  await page.getByTestId('share-25d').click();
  await page.getByTestId('share-tab-film').click();
  await page.getByTestId('share-prepare').click();
  await expect(page.getByTestId('show-sheet')).toContainText('Pokaż to w 2,5D');
  const file = page.waitForEvent('download');
  await page.getByTestId('show-save-flat').click();
  await file;
  await expect(page.getByTestId('share-x')).toBeVisible();
});

test('a guest is asked for an account, on a phone from the top bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // The cookie banner would cover the bottom bar.
  await page.addInitScript(() => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-language', 'pl');
  });
  await board(page);
  await page.keyboard.press('n');
  await page.getByTestId('topbar-share').click();
  await page.getByTestId('share-tab-film').click();
  await page.getByTestId('share-prepare').click();
  await expect(page.getByTestId('show-sheet')).toContainText('Załóż darmowe konto, żeby udostępnić');
});

test.describe('tablet', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });

  test('shares from the Focus bar', async ({ page }) => {
    await useCloudUser(page, 'dev-e2e-share-ipad', 'free');
    await openBoard(page);
    await page.getByTestId('touch-enter-focus').click();
    await page.getByTestId('topbar-share').click();
    await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'share');
  });
});

test('a player name stays out of the post unless asked for', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-share-names', 'free');
  await board(page);
  await page.keyboard.press('ControlOrMeta+a');
  await openInspector(page);
  await page.getByRole('textbox', { name: 'Etykieta zawodnika' }).fill('Kowalski');
  await page.getByRole('switch', { name: /Pokaż etykietę/ }).or(page.getByRole('checkbox', { name: /Pokaż etykietę/ })).first().click();
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('share-names')).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'paused');
  const canvas = page.getByTestId('show-canvas');
  const without = await canvas.screenshot({ path: 'test-results/names-hidden.png' });
  await page.getByTestId('share-names').click();
  // The preview is what will be posted, so it changes with the box.
  await expect.poll(async () => (await canvas.screenshot({ path: 'test-results/names-shown.png' })).equals(without)).toBe(false);
});

for (const width of [360, 700]) {
  test(`the buttons of the show are not under the seek bar at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await useCloudUser(page, `dev-e2e-share-bar-${width}`, 'free');
    await board(page);
    await page.keyboard.press('n');
    await page.getByTestId('topbar-share').or(page.getByTestId('bar-share')).filter({ visible: true }).click();
    await page.getByTestId('show-sheet-close').click();
    // Opened from the board, so closing led back there.
    await page.getByTestId('view-tilted').or(page.getByTestId('open-show')).filter({ visible: true }).first().click();
    await page.getByTestId('show-canvas').click();
    const seek = (await page.getByTestId('show-seek').boundingBox())!;
    for (const name of ['show-share', 'show-save', 'show-close']) {
      const button = (await page.getByTestId(name).boundingBox())!;
      // Above the bar, or (share and save on an upright phone) below it.
      expect(button.y + button.height <= seek.y || button.y >= seek.y + seek.height, name).toBeTruthy();
    }
  });
}

for (const [width, height] of [[1440, 810], [820, 1180], [390, 844], [844, 390]]) {
  test(`the preview is a whole 16:9 frame and the main button stays on screen at ${width}x${height}`, async ({ page }) => {
    await useCloudUser(page, `dev-e2e-share-frame-${width}`, 'free');
    await board(page);
    await page.setViewportSize({ width, height });
    await page.getByTestId('topbar-share').or(page.getByTestId('bar-share')).or(page.getByTestId('focus-share')).filter({ visible: true }).first().click();
    const frame = (await page.getByTestId('show-canvas').boundingBox())!;
    expect(frame.width / frame.height).toBeCloseTo(16 / 9, 1);
    const panel = (await page.getByTestId('show-sheet').boundingBox())!;
    // Beside the film when the screen lies, under it when it stands.
    if (width > height) expect(panel.x).toBeGreaterThanOrEqual(frame.x + frame.width);
    else expect(panel.y).toBeGreaterThanOrEqual(frame.y + frame.height);
    await page.getByTestId('share-tab-film').click();
    const main = (await page.getByTestId('share-prepare').boundingBox())!;
    expect(main.y + main.height).toBeLessThanOrEqual(height);
  });
}

test('a link is made without a download, shows only the animation and can be switched off', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, 'dev-e2e-share-link', 'free');
  await board(page);
  await page.getByTestId('topbar-share').click();
  const downloads: string[] = [];
  page.on('download', (download) => downloads.push(download.suggestedFilename()));
  await expect(page.getByTestId('share-link-copy')).toHaveText('Utwórz link');
  await page.getByTestId('share-link-copy').click();
  const url = (await page.getByTestId('share-link-url').textContent())!;
  expect(url).toMatch(/\/a\/[0-9a-f]{32}$/);

  expect(downloads).toEqual([]);

  // The post carries the link.
  const file = page.waitForEvent('download');
  await page.getByTestId('share-tab-film').click();
  await page.getByTestId('share-prepare').click();
  await file;
  const href = new URL((await page.getByTestId('share-x').getAttribute('href'))!);
  expect(href.searchParams.get('url')).toBe(url);

  // The visitor's side in another tab; this one keeps the panel of the author.
  const visitor = await page.context().newPage();
  await visitor.goto(url);
  await expect(visitor.getByTestId('shared-page')).toHaveAttribute('data-ready', 'true');
  // One way on, and nothing that would edit the author's animation.
  await expect(visitor.getByTestId('shared-open')).toHaveCount(0);
  await expect(visitor.getByTestId('shared-make')).toHaveText('Zrób takie za darmo w TMC Studio');
  await expect(visitor.getByTestId('shared-make')).toHaveAttribute('href', '/');
  await expect(visitor.getByTestId('shared-report')).toBeInViewport();

  await page.getByTestId('share-tab-link').click();
  await page.getByTestId('share-link-off').click();
  await expect(page.getByTestId('share-link-off')).toHaveCount(0);
  await visitor.goto(url);
  await expect(visitor.getByRole('heading', { name: 'Ten link jest wyłączony' })).toBeVisible();
});
