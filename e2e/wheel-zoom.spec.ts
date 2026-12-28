/** Scrolling and pinching over the pitch zoom to the cursor; they do not resize what is selected. */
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

/** A Mac trackpad sends many small steps, several between two frames. */
async function burst(page: Page, x: number, y: number, dy: number, count: number, ctrlKey = false) {
  await page.evaluate(([x, y, dy, count, ctrlKey]) => {
    const target = document.elementFromPoint(x as number, y as number)!;
    for (let i = 0; i < (count as number); i++) {
      target.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: x as number, clientY: y as number, deltaY: dy as number, ctrlKey: ctrlKey as boolean }));
    }
  }, [x, y, dy, count, ctrlKey]);
  await nextFrame(page);
}

test('two fingers zoom to the cursor without drifting, also many events at once', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-fingers');
  const box = (await boardViewport(page).boundingBox())!;
  const x = box.x + box.width * 0.45, y = box.y + box.height * 0.45;
  // Past the size at which the pitch fits, so that it is free to follow the cursor.
  await burst(page, x, y, -8, 30);
  await expect.poll(() => zoom(page)).toBeGreaterThan(1.5);
  await nextFrame(page);
  const before = await under(page, x, y);
  const was = await zoom(page);
  await burst(page, x, y, -4, 8);
  await expect.poll(() => zoom(page)).toBeGreaterThan(was);
  await nextFrame(page);
  const after = await under(page, x, y);
  expect(Math.abs(after.x - before.x)).toBeLessThan(2);
  expect(Math.abs(after.y - before.y)).toBeLessThan(2);
});

test('a pinch on a trackpad zooms briskly', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-pinch');
  const box = (await boardViewport(page).boundingBox())!;
  // A pinch arrives as Ctrl + wheel, a few pixels at a time.
  await burst(page, box.x + box.width / 2, box.y + box.height / 2, -6, 12, true);
  await expect.poll(() => zoom(page)).toBeGreaterThan(1.8);
});

test('a short one-hand pinch is enough', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-one-hand');
  const box = (await boardViewport(page).boundingBox())!;
  await burst(page, box.x + box.width / 2, box.y + box.height / 2, -2, 6, true);
  await expect.poll(() => zoom(page)).toBeGreaterThan(1.2);
});

test('events that come faster than frames are painted once a frame', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-frames');
  const box = (await boardViewport(page).boundingBox())!;
  const paints = await boardViewport(page).evaluate(async (board, [x, y]) => {
    let changes = 0;
    new MutationObserver((list) => { changes += list.length; }).observe(board, { attributeFilter: ['data-user-zoom'] });
    const target = document.elementFromPoint(x, y)!;
    // A task each, as from a trackpad, without the 4 ms floor of timers.
    const task = () => new Promise<void>((done) => { const c = new MessageChannel(); c.port1.onmessage = () => done(); c.port2.postMessage(null); });
    const start = performance.now();
    for (let i = 0; i < 30; i++) {
      target.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: x, clientY: y, deltaY: -1, ctrlKey: true }));
      await task();
    }
    const frames = Math.ceil((performance.now() - start) / 16) + 1;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return { changes, frames };
  }, [box.x + box.width / 2, box.y + box.height / 2]);
  expect(paints.changes).toBeLessThanOrEqual(Math.min(paints.frames, 29));
  // Every event counted: 30 steps of 2%.
  await expect.poll(() => zoom(page)).toBeCloseTo(1.02 ** 30, 2);
});

test('a Safari pinch zooms, without a touch screen', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-safari');
  const box = (await boardViewport(page).boundingBox())!;
  // Chromium has no GestureEvent, so the page gets plain events of the same names.
  const prevented = await page.evaluate(([x, y]) => {
    const target = document.elementFromPoint(x, y)!;
    return ['gesturestart', 'gesturechange', 'gestureend'].map((type) => {
      const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale: type === 'gesturestart' ? 1 : 1.3, clientX: x, clientY: y });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    });
  }, [box.x + box.width / 2, box.y + box.height / 2]);
  expect(prevented).toEqual([true, true, true]);
  await expect.poll(() => zoom(page)).toBeCloseTo(1.3 ** 2);
});

test('zooming out stops at the whole pitch, in the middle', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-out');
  const box = (await boardViewport(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 100);
  await page.keyboard.press('Control+-');
  await expect.poll(() => zoom(page)).toBe(1);
  await nextFrame(page);
  const origin = await boardOrigin(page);
  const scale = await boardScale(page);
  const { width, height } = await boardViewport(page).evaluate((board) => ({ width: board.clientWidth, height: board.clientHeight }));
  // The board with its margins is 1130 × 760 (see board-touch-helpers).
  expect(Math.abs(origin.x - box.x - (width - 1130 * scale) / 2)).toBeLessThan(2);
  expect(Math.abs(origin.y - box.y - (height - 760 * scale) / 2)).toBeLessThan(2);
});
