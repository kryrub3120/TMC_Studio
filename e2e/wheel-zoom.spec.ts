/** Scrolling over the pitch zooms to the cursor; it no longer resizes what is selected. */
import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, expectSingleCloudProject, openBoard, useCloudUser } from './cloud-board';
import { boardOrigin, boardScale, nextFrame } from './board-touch-helpers';

async function prepare(page: Page, user: string) {
  await page.setViewportSize({ width: 1366, height: 768 });
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
  await page.keyboard.press('p');
  // The panel of the new player narrows the board.
  await page.waitForTimeout(400);
  await nextFrame(page);
}

const zoom = async (page: Page) => Number(await boardViewport(page).getAttribute('data-user-zoom'));

/** The pitch pixel under a screen point. */
async function under(page: Page, x: number, y: number) {
  const scale = await boardScale(page);
  const origin = await boardOrigin(page);
  return { x: (x - origin.x) / scale, y: (y - origin.y) / scale };
}

test('the wheel zooms to the cursor, also over the selected player, and keeps its size', async ({ page }) => {
  const user = 'dev-e2e-wheel-zoom';
  await prepare(page, user);
  const box = (await boardViewport(page).boundingBox())!;
  const x = box.x + box.width * 0.45, y = box.y + box.height * 0.45;
  await page.mouse.move(x, y);
  // Past the size at which the pitch fits, so that it is free to follow the cursor.
  await page.mouse.wheel(0, -100);
  await page.mouse.wheel(0, -100);
  await expect.poll(() => zoom(page)).toBeGreaterThan(1.2);
  await nextFrame(page);
  const before = await under(page, x, y);
  const was = await zoom(page);
  await page.mouse.wheel(0, -100);
  await expect.poll(() => zoom(page)).toBeGreaterThan(was);
  await nextFrame(page);
  const after = await under(page, x, y);
  expect(Math.abs(after.x - before.x)).toBeLessThan(2);
  expect(Math.abs(after.y - before.y)).toBeLessThan(2);
  const player = async () => (await expectSingleCloudProject(page, user)).document.steps[0]
    .elements[0] as unknown as { radius?: number };
  expect((await player()).radius ?? 18).toBe(18);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => zoom(page)).toBeLessThan(was * 1.1);
});

test('a locked view does not zoom', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-lock');
  await page.getByTestId('zoom-widget').getByRole('button', { name: /Zablokuj/ }).click();
  const box = (await boardViewport(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -100);
  await page.waitForTimeout(300);
  expect(await zoom(page)).toBe(1);
});
