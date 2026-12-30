/** One click only chooses; two open. A second quick tap never starts anything. */
import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, useCloudUser } from './cloud-board';
import { nextFrame } from './board-touch-helpers';

async function playerOnLaptop(page: Page, user: string, focus: boolean) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
  if (focus) {
    await page.keyboard.press('f');
    await page.waitForTimeout(400);
  }
  await page.mouse.move(400, 400);
  await page.keyboard.press('p');
  await page.keyboard.press('Escape');
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
  await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '0');
  await nextFrame(page);
  return { x: 400, y: 400 };
}

for (const view of ['normal', 'focus'] as const) {
  test(`a laptop click only chooses the player and two open the number (${view})`, async ({ page }) => {
    const spot = await playerOnLaptop(page, `dev-e2e-click-${view}`, view === 'focus');
    const before = await boardViewport(page).boundingBox();

    await page.mouse.click(spot.x, spot.y);
    await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '1');
    await page.waitForTimeout(600);
    expect(await boardViewport(page).boundingBox()).toEqual(before);
    await expect(page.getByTestId('touch-tools')).toHaveCount(0);

    await page.mouse.dblclick(spot.x, spot.y);
    await expect(page.locator('input[inputmode="numeric"]:focus')).toBeVisible();
    await expect(page.getByTestId('touch-tools')).toHaveCount(0);
  });
}

test('two clicks on an arrow open its settings and keep it chosen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await useCloudUser(page, 'dev-e2e-click-arrow');
  await openBoard(page);
  await clearBoard(page);
  await page.keyboard.press('a');
  await page.mouse.move(400, 400);
  await page.mouse.down();
  await page.mouse.move(600, 460, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '0');
  // The canvas answers clicks on the arrow only after it has painted it.
  await nextFrame(page);

  const opener = page.getByRole('button', { name: 'Otwórz panel inspektora' });
  await page.mouse.click(440, 412);
  await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '1');
  await page.waitForTimeout(600);
  await expect(opener).toBeVisible();

  await page.mouse.dblclick(440, 412);
  await expect(opener).toHaveCount(0);
  await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '1');
});

test.describe('on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 750 } });

  test('a second quick tap on "Add" adds nothing', async ({ page }) => {
    await useCloudUser(page, 'dev-e2e-click-phone');
    await page.goto('/board');
    const add = page.getByTestId('phone-add');
    await expect(add).toBeVisible();
    const board = boardViewport(page);
    const before = (await board.getAttribute('data-element-count'))!;
    const box = (await add.boundingBox())!;
    const spot = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

    await page.touchscreen.tap(spot.x, spot.y);
    await page.touchscreen.tap(spot.x, spot.y);
    await expect(page.getByTestId('phone-tools')).toHaveAttribute('data-row', 'add');
    await expect(board).toHaveAttribute('data-element-count', before);
  });
});

test.describe('Esc, back and the same button', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await useCloudUser(page, 'dev-e2e-click-close');
    await page.goto('/');
    await openBoard(page, 'default');
    await page.mouse.click(700, 300);
  });

  test('one click chooses a step, two write its caption, back ends the typing', async ({ page }) => {
    await page.getByTestId('motion-add').click();
    const first = page.getByTestId('motion-step-0');
    const form = page.getByTestId('motion-caption-form');
    await first.click();
    await page.waitForTimeout(500);
    await first.click();
    await expect(form).toBeHidden();
    await first.dblclick();
    await expect(form).toBeVisible();
    await page.evaluate(() => window.history.back());
    await expect(form).toBeHidden();
    await expect(page.getByTestId('leave-prompt')).toBeHidden();
  });

  test('Esc closes the step options and the field of view choices', async ({ page }) => {
    await page.getByTestId('step-options').click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('step-options-panel')).toBeHidden();

    await page.keyboard.press('v');
    const cloud = page.getByTestId('cloud-vision');
    await expect(cloud).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(cloud).toBeHidden();
    await expect(page.getByTestId('motion-vision')).toHaveAttribute('aria-pressed', 'true');
  });

  test('"View" closes by its own button, with undo still in reach', async ({ page }) => {
    const view = page.getByTestId('view-button');
    await view.click();
    await expect(page.getByTestId('view-strip')).toBeVisible();
    await expect(page.getByTestId('focus-undo').or(page.getByTestId('focus-redo')).first()).toBeVisible();
    await page.waitForTimeout(400);
    await view.click();
    await expect(page.getByTestId('view-strip')).toBeHidden();
  });

  test('the "?" closes the help it opened, and back does not show the account', async ({ page }) => {
    const help = page.getByTestId('topbar-help');
    const panel = page.locator('[data-tour="settings-modal"]');
    await help.click();
    await expect(panel).toBeVisible();
    await page.waitForTimeout(400);
    await help.click();
    await expect(panel).toBeHidden();
    await help.click();
    await page.evaluate(() => window.history.back());
    await expect(panel).toBeHidden();
  });
});
