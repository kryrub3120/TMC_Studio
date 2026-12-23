import { test, expect, type Page } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1280, height: 720 } });

type Size = { width: number; height: number };

/** Key buttons take a click without hitting anything else and stay inside the screen. */
async function fits(page: Page, ids: string[], size: Size) {
  for (const id of ids) {
    const button = page.getByTestId(id);
    await expect(button).toBeVisible();
    await button.click({ trial: true });
    const box = (await button.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    expect(box.y + box.height).toBeLessThanOrEqual(size.height);
  }
}

for (const size of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }]) {
  test(`desktop ${size.width}x${size.height}: Focus from Skład keeps step 2 and the panel`, async ({ page }) => {
    await page.setViewportSize(size);
    await useCloudUser(page, `dev-e2e-laptop-view-${size.width}`);
    await openBoard(page, 'default');
    await expect(page.getByTestId('board-rail')).toBeVisible();
    const viewport = boardViewport(page);
    await page.keyboard.press('n');
    await expect(viewport).toHaveAttribute('data-step-count', '2');
    await expect(viewport).toHaveAttribute('data-step-index', '1');

    await page.getByTestId('rail-squad').click();
    const panel = page.getByTestId('board-panel');
    await expect(panel).toHaveAttribute('aria-label', 'Skład');
    await expect(panel.getByTestId('focus-formations')).toBeVisible();
    await fits(page, ['rail-squad', 'panel-resize', 'focus-squad', 'focus-formations', 'focus-team-home'], size);

    await page.getByTestId('touch-enter-focus').click();
    await expect(panel).toBeHidden();
    await expect(page.getByTestId('focus-dock')).toBeVisible();
    await fits(page, ['view-flat', 'view-tilted', 'focus-open', 'focus-pitch-settings', 'focus-motion-settings',
      'motion-step-1', 'focus-rotate', 'touch-exit-focus'], size);

    await page.getByTestId('view-tilted').click();
    const show = page.getByTestId('show');
    await expect(show).toHaveAttribute('data-state', 'playing');
    await page.getByTestId('show-canvas').click();
    await fits(page, ['view-flat', 'show-flat', 'show-close'], size);
    await page.getByTestId('view-flat').click();
    await expect(show).toHaveCount(0);
    await expect(page.getByTestId('focus-dock')).toBeVisible();
    await expect(viewport).toHaveAttribute('data-step-index', '1');

    await page.getByTestId('touch-exit-focus').click();
    await expect(page.getByTestId('focus-dock')).toBeHidden();
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute('aria-label', 'Skład');
    await expect(panel.getByTestId('focus-squad')).toHaveAttribute('aria-pressed', 'true');
    await expect(viewport).toHaveAttribute('data-step-count', '2');
    await expect(viewport).toHaveAttribute('data-step-index', '1');
    await fits(page, ['rail-squad', 'panel-resize', 'focus-formations'], size);
  });
}

test('presentation controls stay live and the selected player survives the preview', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-laptop-live');
  await openBoard(page, 'default');
  await page.keyboard.press('n');
  await page.keyboard.press('p');
  const board = boardViewport(page);
  await expect(board).toHaveAttribute('data-selected-count', '1');
  const count = await board.getAttribute('data-element-count');
  await page.getByTestId('rail-session').click();
  await expect.poll(async () => (await board.boundingBox())!.width).toBeGreaterThan(600);
  await page.getByTestId('view-tilted').click();
  const show = page.getByTestId('show');
  await expect(show).toHaveAttribute('data-state', 'playing');
  await page.getByTestId('show-play').click();
  await expect(show).toHaveAttribute('data-state', 'paused');
  await page.keyboard.press('p');
  await expect(board).toHaveAttribute('data-element-count', count!);
  await page.getByTestId('show-flat').click();
  await expect(page.getByTestId('view-tilted')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('view-tilted').click();
  await expect(page.getByTestId('show-flat')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('show-play').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByTestId('show-speed')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(show).toBeHidden();
  await expect(page.getByTestId('view-tilted')).toBeFocused();
  await expect(board).toHaveAttribute('data-selected-count', '1');
  await expect(page.getByTestId('rail-form-session')).toBeVisible();
});

test('narrow laptop keeps the active Focus step visible after resizing', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-laptop-resize');
  await openBoard(page, 'default');
  for (let i = 0; i < 4; i++) await page.keyboard.press('n');
  await page.getByTestId('touch-enter-focus').click();
  for (const width of [1440, 1024, 1366]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(page.getByTestId('motion-step-4')).toBeInViewport({ ratio: 0.99 });
    await expect.poll(async () => page.locator('.coach-bottom .coach-group').evaluateAll(nodes => {
      const tops = nodes.map(node => node.getBoundingClientRect().top);
      return Math.max(...tops) - Math.min(...tops);
    })).toBeLessThan(3);
  }
  await page.getByTestId('strip-prev').click();
  await expect(boardViewport(page)).toHaveAttribute('data-step-index', '3');
  await page.getByTestId('strip-next').click();
  await expect(boardViewport(page)).toHaveAttribute('data-step-index', '4');
  await page.getByTestId('touch-exit-focus').click();
  await page.setViewportSize({ width: 1024, height: 720 });
  await fits(page, ['touch-enter-focus', 'view-flat', 'view-tilted'], { width: 1024, height: 720 });
});

test('a mouse release over the Focus bar ends a zone drag', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-laptop-zone');
  await openBoard(page, 'default');
  const board = boardViewport(page);
  await page.keyboard.press('p');
  await expect(board).toHaveAttribute('data-selected-count', '1');
  const count = Number(await board.getAttribute('data-element-count'));
  // The zone tool opens Focus, where the bars lie over the pitch.
  await page.keyboard.press('z');
  const dock = page.getByTestId('focus-motion');
  await expect(dock).toBeVisible();
  const box = (await board.boundingBox())!;
  const bar = (await page.getByTestId('touch-exit-focus').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.45);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6 + 120, box.y + box.height * 0.6, { steps: 6 });
  await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2);
  await page.mouse.up();
  await expect(board).toHaveAttribute('data-element-count', String(count + 1));
  await page.keyboard.press('Control+z');
  await expect(board).toHaveAttribute('data-element-count', String(count));
});
