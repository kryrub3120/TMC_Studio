/**
 * E2E: everything a coach asked for without leaving Focus: naming a step and
 * the file, going through the steps while directing, turning the pitch, every
 * arrow in the pitch menu, and the switch between 2D and 2.5D.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardViewport, expectSingleCloudProject, openBoard, useCloudUser } from './cloud-board';
import { settled } from './board-touch-helpers';

async function openFocus(page: Page, user: string, size = { width: 1194, height: 834 }) {
  await page.setViewportSize(size);
  await useCloudUser(page, user);
  await openBoard(page);
  if (await page.getByTestId('touch-exit-focus').isHidden()) await page.keyboard.press('f');
  await expect(page.getByTestId('focus-motion')).toBeVisible();
}

/** The menu opens after two taps on the same spot of the grass. */
async function openPitchMenu(page: Page) {
  const box = (await boardViewport(page).boundingBox())!;
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height * 0.42);
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await expect(page.getByTestId('touch-tools')).toBeVisible();
  return { x, y };
}

test.describe('Focus on a tablet', () => {
  test.use({ hasTouch: true });

  test('two taps on a step name it, and its caption is seen on the board', async ({ page }) => {
    const user = 'dev-e2e-focus-name';
    await openFocus(page, user);
    await page.getByTestId('motion-add').tap();
    await expect(boardViewport(page)).toHaveAttribute('data-step-count', '2');
    await page.getByTestId('motion-step-1').tap();
    await page.getByTestId('motion-step-1').tap();
    const field = page.getByTestId('motion-caption-input');
    await expect(field).toBeFocused();
    await field.pressSequentially('Pressing');
    // One line at the foot, above the keyboard; the looks are asked for.
    await expect(page.getByTestId('caption-preview')).toHaveCount(0);
    const line = (await page.getByTestId('motion-caption-form').boundingBox())!;
    expect(line.height).toBeLessThan(80);
    expect(line.y).toBeGreaterThan(page.viewportSize()!.height / 2);
    await page.getByTestId('caption-looks').tap();
    await expect(page.getByTestId('caption-preview')).toHaveText('Pressing');
    await expect(field).toBeFocused();
    await field.press('Enter');
    await expect(page.getByTestId('step-title')).toHaveText('Pressing');
    await page.getByTestId('motion-step-0').tap();
    await expect(page.getByTestId('step-title')).toHaveCount(0);

    // Directing: from step to step, and naming, without closing by hand.
    await page.getByTestId('focus-motion-settings').tap();
    await expect(page.getByTestId('motion-previous')).toBeDisabled();
    await page.getByTestId('motion-next').tap();
    await expect(page.getByTestId('motion-counter')).toContainText('2 / 2');
    await expect(page.getByTestId('motion-next')).toBeDisabled();
    await expect(page.getByTestId('motion-name')).toContainText('Pressing');
    await page.getByTestId('motion-previous').tap();
    await page.getByTestId('motion-name').tap();
    await expect(field).toBeFocused();
    await field.pressSequentially('Start');
    await field.press('Enter');
    await expect.poll(async () => (await expectSingleCloudProject(page, user)).document.steps
      .map((step) => (step as unknown as { name: string }).name), { timeout: 15_000 }).toEqual(['Start', 'Pressing']);
  });

  test('the save status opens the name of the file', async ({ page }) => {
    const user = 'dev-e2e-focus-file';
    await openFocus(page, user);
    await page.getByTestId('focus-save').tap();
    await page.getByTestId('focus-rename').tap();
    const field = page.getByTestId('motion-caption-input');
    await expect(field).toBeFocused();
    await field.fill('Rondo 4 na 2');
    await field.press('Enter');
    await expect(page.getByTestId('focus-save')).toContainText('Rondo 4 na 2');
    await page.getByTestId('motion-add').tap();
    await expect.poll(async () => (await expectSingleCloudProject(page, user)).name, { timeout: 15_000 }).toBe('Rondo 4 na 2');
    await page.getByTestId('focus-save').tap();
    await expect(page.getByTestId('focus-file')).toBeVisible();
    await page.touchscreen.tap(600, 400);
    await expect(page.getByTestId('focus-file')).toHaveCount(0);
  });

  test('a long caption is whole on a phone', async ({ page }) => {
    await openFocus(page, 'dev-e2e-focus-long-caption', { width: 390, height: 844 });
    await page.getByTestId('motion-add').tap();
    await page.getByTestId('motion-step-1').tap();
    await page.getByTestId('motion-step-1').tap();
    const field = page.getByTestId('motion-caption-input');
    await field.fill('Wysoki pressing po stracie piłki na połowie');
    await field.press('Enter');
    const title = page.getByTestId('step-title');
    await expect(title).toHaveText('Wysoki pressing po stracie piłki na połowie');
    expect(await title.evaluate((node) => node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight)).toBe(true);
  });

  test('the round button turns the pitch', async ({ page }) => {
    const user = 'dev-e2e-focus-turn';
    await openFocus(page, user);
    await page.getByTestId('focus-rotate').tap();
    await expect.poll(async () => (await expectSingleCloudProject(page, user)).document.pitchSettings?.orientation,
      { timeout: 15_000 }).toBe('portrait');
  });

  for (const type of ['pass', 'run', 'shoot', 'dribble']) {
    test(`the pitch menu draws the arrow: ${type}`, async ({ page }) => {
      const user = 'dev-e2e-focus-arrow-' + type;
      await openFocus(page, user);
      const { x, y } = await openPitchMenu(page);
      await page.getByTestId('touch-arrows').tap();
      await settled(page);
      await page.getByTestId('touch-arrow-' + type).tap();
      await expect(page.getByTestId('touch-draw')).toBeVisible();
      await page.mouse.move(x + 160, y + 60);
      await page.mouse.down();
      await page.mouse.up();
      await expect.poll(async () => (await expectSingleCloudProject(page, user)).document.steps[0].elements
        .filter((e) => e.type === 'arrow').map((e) => (e as unknown as { arrowType: string }).arrowType), { timeout: 15_000 }).toEqual([type]);
    });
  }

  for (const size of [{ width: 1194, height: 834 }, { width: 834, height: 1194 }, { width: 390, height: 844 }]) {
    test(`the switch, the round button and the bars stay apart at ${size.width}`, async ({ page }) => {
      await openFocus(page, 'dev-e2e-focus-apart-' + size.width, size);
      const boxes = await page.locator('.coach-pill, .view-switch, [data-testid="touch-exit-focus"]')
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect));
      for (const [i, a] of boxes.entries()) {
        expect(a.left).toBeGreaterThanOrEqual(0);
        expect(a.right).toBeLessThanOrEqual(size.width);
        for (const b of boxes.slice(i + 1)) {
          expect(Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom)).toBeGreaterThanOrEqual(5);
        }
      }
      // One size for everything around the wheel.
      await openPitchMenu(page);
      const tiles = await page.getByTestId('touch-tools').getByRole('menuitem')
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect));
      expect(tiles).toHaveLength(8);
      // Seven of one size around the wheel, and the button that closes it.
      expect(new Set(tiles.slice(0, 7).map((tile) => Math.round(tile.height))).size).toBe(1);
      expect(new Set(tiles.slice(0, 7).map((tile) => Math.round(tile.width))).size).toBe(1);
    });
  }
});

test('one drawing without steps opens in 2.5D and goes back to 2D', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-view-switch');
  await openBoard(page);
  await expect(page.getByTestId('view-flat')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('view-tilted').click();
  const show = page.getByTestId('show');
  // One step is a picture, ready to be saved: there is nothing to play.
  await expect(show).toHaveAttribute('data-state', 'paused', { timeout: 15_000 });
  await expect(page.getByTestId('show-play')).toHaveCount(0);
  await expect(page.getByTestId('view-tilted')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('view-flat').click();
  await expect(show).toHaveCount(0);
  await expect(page.getByTestId('view-flat')).toHaveAttribute('aria-pressed', 'true');
});
