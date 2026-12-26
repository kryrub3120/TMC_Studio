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

test('Esc and back close what was opened last and never ask to leave', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await useCloudUser(page, 'dev-e2e-click-esc');
  await openBoard(page);
  await clearBoard(page);
  const question = page.getByRole('dialog').filter({ hasText: /Wyjść|Wrócić/ });

  await page.getByTestId('step-options').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('step-options-panel')).toHaveCount(0);

  // One click on the chosen step only chooses it; two write its caption.
  await page.getByTestId('motion-step-0').click();
  await expect(page.getByTestId('motion-caption-form')).toHaveCount(0);
  await page.getByTestId('motion-step-0').dblclick();
  await expect(page.getByTestId('motion-caption-input')).toBeFocused();
  await page.keyboard.type('Atak');
  await page.goBack();
  await expect(page.getByTestId('motion-caption-form')).toHaveCount(0);
  await expect(page.getByTestId('step-title')).toHaveText('Atak');
  await expect(question).toHaveCount(0);

  await page.keyboard.press('f');
  for (const [button, panel] of [['focus-save', 'focus-file'], ['focus-motion-settings', 'focus-dialog']]) {
    await page.getByTestId(button).click();
    await expect(page.getByTestId(panel)).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId(panel)).toBeHidden();
  }
  await page.getByTestId('focus-save').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('focus-file')).toHaveCount(0);
  // The Esc went to the menu: Focus is still on.
  await expect(page.getByTestId('focus-settings')).toBeVisible();
  await expect(question).toHaveCount(0);
});

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true });

  async function twice(page: Page, testId: string) {
    const box = (await page.getByTestId(testId).boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.touchscreen.tap(point.x, point.y);
    await page.waitForTimeout(80);
    await page.touchscreen.tap(point.x, point.y);
    await nextFrame(page);
  }

  test('a second quick tap on the phone starts nothing in the row that just opened', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await useCloudUser(page, 'dev-e2e-click-phone');
    await page.goto('/board');
    await clearBoard(page);
    const board = boardViewport(page);

    await twice(page, 'phone-add');
    await expect(page.getByTestId('phone-add-ball')).toBeVisible();
    await expect(board).toHaveAttribute('data-element-count', '0');
    // Meant ones still work.
    await page.waitForTimeout(400);
    await page.getByTestId('phone-add-ball').tap();
    await expect(board).toHaveAttribute('data-element-count', '1');
    await clearBoard(page);

    await twice(page, 'phone-pitch');
    await expect(page.getByTestId('phone-pitch-half-2d')).toBeVisible();
    await expect(page.getByTestId('view-close')).toHaveCount(0);
    await expect(board).toHaveAttribute('data-pitch-view', 'full');
  });
});
