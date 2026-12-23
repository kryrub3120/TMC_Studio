import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, useCloudUser } from './cloud-board';

/** Choosing a drawing tool on a tablet or a computer opens Focus with the tool ready. */
async function start(page: Page, user: string) {
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
  await expect(page.getByTestId('board-rail')).toBeVisible();
  return boardViewport(page);
}

async function chooseFromRail(page: Page, tool: string) {
  await page.getByTestId('rail-add').click();
  await page.getByTestId('board-panel').getByRole('button', { name: tool, exact: true }).click();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
}

test.describe('mouse', () => {
  test.use({ hasTouch: false, viewport: { width: 1366, height: 768 } });

  test('a pass chosen in the menu is drawn in Focus, and leaving drops the tool', async ({ page }) => {
    const board = await start(page, 'dev-e2e-draw-focus-mouse');
    await chooseFromRail(page, 'Dodaj strzałkę podania A');
    const box = (await board.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 8 });
    await page.mouse.up();
    await expect(board).toHaveAttribute('data-element-count', '1');

    await page.keyboard.press('z');
    await page.keyboard.press('f');
    await expect(page.getByTestId('board-rail')).toBeVisible();
    const again = (await board.boundingBox())!;
    await page.mouse.move(again.x + again.width * 0.5, again.y + again.height * 0.7);
    await page.mouse.down();
    await page.mouse.move(again.x + again.width * 0.8, again.y + again.height * 0.8, { steps: 8 });
    await page.mouse.up();
    await expect(board).toHaveAttribute('data-element-count', '1');
  });
});

test.describe('finger', () => {
  test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

  test('a run chosen in the menu is drawn by finger in Focus', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Touch input via CDP');
    const board = await start(page, 'dev-e2e-draw-focus-touch');
    await chooseFromRail(page, 'Dodaj strzałkę biegu R');
    const box = (await board.boundingBox())!;
    const x = box.x + box.width * 0.3;
    const y = box.y + box.height * 0.45;
    const input = await page.context().newCDPSession(page);
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 6; i++) {
      await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 40 * i, y: y + 10 * i }] });
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(board).toHaveAttribute('data-element-count', '1');
  });
});
