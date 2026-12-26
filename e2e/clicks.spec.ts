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
