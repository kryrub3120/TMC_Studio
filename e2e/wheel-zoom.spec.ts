/** A mouse wheel and a pinch zoom to the cursor; two fingers only move a zoomed pitch. */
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

/** What a Mac trackpad sends: many small steps, `wheelDeltaY` three times the pixels. */
async function twoFingers(page: Page, x: number, y: number, dx: number, dy: number) {
  await page.evaluate(([x, y, dx, dy]) => {
    const target = document.elementFromPoint(x, y)!;
    for (let i = 0; i < 20; i++) {
      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: x, clientY: y, deltaX: dx, deltaY: dy });
      Object.defineProperty(event, 'wheelDeltaY', { value: -3 * dy });
      target.dispatchEvent(event);
    }
  }, [x, y, dx, dy]);
  await nextFrame(page);
}

test('two fingers do not zoom; they move a zoomed pitch', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-fingers');
  const box = (await boardViewport(page).boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;

  const whole = await under(page, x, y);
  await twoFingers(page, x, y, 0, -8);
  await twoFingers(page, x, y, 8, 8);
  expect(await zoom(page)).toBe(1);
  expect(Math.abs((await under(page, x, y)).x - whole.x)).toBeLessThan(2);
  expect(Math.abs((await under(page, x, y)).y - whole.y)).toBeLessThan(2);

  // A pinch arrives as Ctrl + wheel.
  await page.mouse.move(x, y);
  await page.keyboard.down('Control');
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, -6);
  await page.keyboard.up('Control');
  await expect.poll(() => zoom(page)).toBeGreaterThan(1.8);
  await nextFrame(page);

  const pinched = await zoom(page);
  const before = await under(page, x, y);
  await page.waitForTimeout(400);
  await twoFingers(page, x, y, 4, 4);
  expect(await zoom(page)).toBe(pinched);
  await expect.poll(async () => (await under(page, x, y)).x - before.x).toBeGreaterThan(5);
  expect((await under(page, x, y)).y - before.y).toBeGreaterThan(5);
});

test('a Safari pinch zooms, without a touch screen', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-safari');
  const box = (await boardViewport(page).boundingBox())!;
  // Chromium has no GestureEvent, so the page gets plain events of the same names.
  const prevented = await page.evaluate(([x, y]) => {
    const target = document.elementFromPoint(x, y)!;
    return ['gesturestart', 'gesturechange', 'gestureend'].map((type) => {
      const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale: type === 'gesturestart' ? 1 : 1.5, clientX: x, clientY: y });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    });
  }, [box.x + box.width / 2, box.y + box.height / 2]);
  expect(prevented).toEqual([true, true, true]);
  await expect.poll(() => zoom(page)).toBeCloseTo(1.5);
});
