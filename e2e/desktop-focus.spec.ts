import { test, expect } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1366, height: 768 } });

test.beforeEach(async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-desktop-focus');
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('the expanded squad and second step survive a Focus round trip', async ({ page }) => {
  const viewport = boardViewport(page);
  await expect(viewport).toHaveAttribute('data-step-count', '1');
  await page.keyboard.press('n');
  await expect(viewport).toHaveAttribute('data-step-index', '1');
  await page.getByTestId('rail-squad').click();
  const panel = page.getByTestId('board-panel');
  await expect(panel.getByTestId('focus-formations')).toBeVisible();
  const width = (await panel.boundingBox())!.width;
  await page.getByTestId('panel-resize').click();
  await expect.poll(async () => (await panel.boundingBox())?.width).toBeGreaterThan(width);
  await page.keyboard.press('f');
  await expect(panel).toBeHidden();
  await expect(page.getByTestId('focus-dock')).toBeVisible();
  await expect(page.getByTestId('motion-step-1')).toBeVisible();
  await expect(viewport).toHaveAttribute('data-step-count', '2');
  await expect(viewport).toHaveAttribute('data-step-index', '1');
  await page.getByTestId('touch-exit-focus').click();
  await expect(panel.getByTestId('focus-formations')).toBeVisible();
  expect((await panel.boundingBox())!.width).toBeGreaterThan(width);
  await expect(viewport).toHaveAttribute('data-step-count', '2');
  await expect(viewport).toHaveAttribute('data-step-index', '1');
  await expect(page.getByTestId('step-chip-1')).toBeVisible();
});

test('the last explicit mode survives reload in both directions', async ({ page }) => {
  await page.getByTestId('touch-enter-focus').click();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await page.getByTestId('touch-exit-focus').click();
  await expect(page.getByTestId('board-rail')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('library shortcuts open the requested type and can shrink beside the pitch', async ({ page }) => {
  for (const type of ['session', 'exercise', 'all']) {
    await page.getByTestId('rail-' + (type === 'all' ? 'library' : type)).click();
    const library = page.locator('[data-tour="projects-panel"]');
    await expect(library.getByTestId('library-type-' + type)).toHaveAttribute('aria-pressed', 'true');
    const width = (await library.boundingBox())!.width;
    await page.getByTestId('library-resize').click();
    await expect.poll(async () => (await library.boundingBox())?.width).toBeLessThan(width);
    await library.locator('header button').first().click();
    await expect(library).toBeHidden();
  }
});

test('pen opens Focus and returns to Add, layers and pitch remain reachable', async ({ page }) => {
  await page.getByTestId('rail-add').click();
  await page.getByTestId('rail-drawing').click();
  await expect(page.getByTestId('touch-exit-focus')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('touch-exit-focus').click();
  await expect(page.getByTestId('rail-add')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('rail-layers').click();
  await expect(page.getByTestId('board-panel')).toContainText('Warstwy');
  await page.getByTestId('rail-pitch').click();
  await expect(page.locator('[data-board-id="half-2d"]')).toBeVisible();
});

test('mouse opens the pitch menu in Focus and F dismisses it with the bars', async ({ page }) => {
  await page.getByTestId('touch-enter-focus').click();
  const viewport = boardViewport(page);
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  const box = (await viewport.boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height * 0.42);
  await expect(page.getByTestId('touch-home')).toBeVisible();
  await page.keyboard.press('f');
  await expect(page.getByTestId('touch-tools')).toBeHidden();
  await expect(page.getByTestId('board-rail')).toBeVisible();
});
