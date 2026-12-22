/**
 * E2E: the second round of iPad notes. Copy beside the bin, everyone looks at
 * the ball, vision in one step, a run corrected by its handles, a new animation
 * in one tap and the bars of Focus that never touch each other.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardOrigin, boardScale, nextFrame } from './board-touch-helpers';
import {
  boardViewport, clearBoard, expectSingleCloudProject, openBoard, pressAndExpectCount, readCloudProjects, useCloudUser,
  type StoredPosition,
} from './cloud-board';

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

type Player = {
  id: string; type: string; number?: number; position: StoredPosition; orientation?: number;
  directionSet?: boolean; showVision?: boolean; motionPath?: StoredPosition[];
};
const steps = async (page: Page, user: string) =>
  (await expectSingleCloudProject(page, user)).document.steps.map((step) => step.elements as unknown as Player[]);

async function focusBoard(page: Page, user: string) {
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
}
async function enterFocus(page: Page) {
  if (await page.getByTestId('focus-motion').isHidden()) await page.keyboard.press('f');
  await nextFrame(page);
}
async function screenPoint(page: Page, { x, y }: StoredPosition) {
  const [scale, origin] = [await boardScale(page), await boardOrigin(page)];
  return { x: origin.x + x * scale, y: origin.y + y * scale };
}

test('the copy appears beside the player with the same number', async ({ page }) => {
  const user = 'dev-e2e-tools-copy';
  await focusBoard(page, user);
  await pressAndExpectCount(page, 'p', 1);
  await enterFocus(page);
  await page.getByTestId('touch-duplicate').tap();
  await page.getByTestId('touch-duplicate').tap();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '3');
  await expect.poll(async () => (await steps(page, user))[0].length, { timeout: 15_000 }).toBe(3);
  const [players] = await steps(page, user);
  expect(new Set(players.map((p) => p.number)).size).toBe(1);
  for (const [i, a] of players.entries()) for (const b of players.slice(i + 1)) {
    expect(Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y)).toBeGreaterThan(37);
  }
});

test('everyone turns to the ball', async ({ page }) => {
  const user = 'dev-e2e-tools-ball';
  await focusBoard(page, user);
  await enterFocus(page);
  await page.getByTestId('focus-open').tap();
  await page.getByTestId('focus-formations').tap();
  await page.getByTestId('focus-formation-4-3-3').tap();
  await pressAndExpectCount(page, 'b', 12);
  await page.getByTestId('touch-face-ball').tap();
  // The turn has to be visible at once.
  await expect(page.getByTestId('motion-arms')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await steps(page, user))[0].filter((e) => e.directionSet).length, { timeout: 15_000 }).toBe(11);
  const [elements] = await steps(page, user);
  const ball = elements.find((e) => e.type === 'ball')!.position;
  for (const { type, position, orientation } of elements) {
    if (type !== 'player') continue;
    const to = (Math.atan2(ball.x - position.x, position.y - ball.y) * 180) / Math.PI;
    expect(Math.abs((((to - orientation!) % 360) + 540) % 360 - 180)).toBeLessThan(1.5);
  }
});

test('vision is switched on for one step or for all of them', async ({ page }) => {
  const user = 'dev-e2e-tools-vision';
  await focusBoard(page, user);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await enterFocus(page);
  await page.getByTestId('motion-add').tap();
  const vision = page.getByTestId('motion-vision');
  await vision.tap();
  await expect(vision).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('motion-step-0').tap();
  await expect(vision).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('motion-step-1').tap();
  await page.getByTestId('motion-add').tap();
  await expect(vision).toHaveAttribute('aria-pressed', 'false');

  await page.getByTestId('motion-step-1').tap();
  await page.getByTestId('motion-vision-all').tap();
  for (const step of [0, 1, 2]) {
    await page.getByTestId(`motion-step-${step}`).tap();
    await expect(vision).toHaveAttribute('aria-pressed', 'true');
  }
  await page.getByTestId('motion-vision-all').tap();
  await expect(vision).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('motion-step-0').tap();
  await expect(vision).toHaveAttribute('aria-pressed', 'false');
});

test('a run keeps its corner, follows its handle and can be made straight', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch path needs CDP');
  const user = 'dev-e2e-tools-run';
  await focusBoard(page, user);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await enterFocus(page);
  await page.getByTestId('motion-add').tap();
  await expect.poll(async () => (await steps(page, user)).length, { timeout: 15_000 }).toBe(2);
  const start = (await steps(page, user))[0][0].position;
  const from = await screenPoint(page, start);
  const input = await page.context().newCDPSession(page);
  const move = async (points: { x: number; y: number }[]) => {
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...points[0], id: 1 }] });
    for (const [i, to] of points.slice(1).entries()) for (let k = 1; k <= 10; k += 1) {
      const at = { x: points[i].x + ((to.x - points[i].x) * k) / 10, y: points[i].y + ((to.y - points[i].y) * k) / 10, id: 1 };
      await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at] });
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await nextFrame(page);
  };
  const corner = { x: from.x + 120, y: from.y + 90 };
  await move([from, corner, { x: from.x + 240, y: from.y }]);
  const run = async () => (await steps(page, user))[1][0];
  const lowest = async () => Math.max(...((await run()).motionPath ?? [{ x: 0, y: 0 }]).map((p) => p.y));
  const scale = await boardScale(page);
  await expect.poll(async () => Math.abs((await lowest()) - start.y - 90 / scale), { timeout: 15_000 }).toBeLessThan(12);
  const end = (await run()).position;

  await page.touchscreen.tap(from.x + 240, from.y);
  await expect(page.getByTestId('touch-straighten')).toBeVisible();
  // Dragging the corner moves only the way, never the player.
  await move([corner, { x: corner.x, y: corner.y + 70 }]);
  await expect.poll(async () => Math.abs((await lowest()) - start.y - 160 / scale), { timeout: 15_000 }).toBeLessThan(14);
  expect((await run()).position).toEqual(end);

  await page.getByTestId('touch-straighten').tap();
  await expect.poll(async () => (await run()).motionPath, { timeout: 15_000 }).toBeUndefined();
  await expect(page.getByTestId('touch-straighten')).toHaveCount(0);
});

test('a new animation starts empty and the previous one stays saved', async ({ page }) => {
  const user = 'dev-e2e-tools-new';
  await focusBoard(page, user);
  await pressAndExpectCount(page, 'p', 1);
  await enterFocus(page);
  await page.getByTestId('focus-new-animation').tap();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '0');
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await expect.poll(async () => (await readCloudProjects(page, user)).map((p) => p.document.steps[0].elements.length), {
    timeout: 15_000,
  }).toContain(1);
});

for (const size of [{ width: 1194, height: 834 }, { width: 834, height: 1194 }, { width: 390, height: 844 }]) {
  test(`the bars of Focus keep their distance at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await useCloudUser(page, `dev-e2e-tools-bars-${size.width}`);
    await openBoard(page);
    await enterFocus(page);
    await page.getByTestId('motion-vision').tap();
    const boxes = await page.locator('.coach-pill, [data-testid="touch-exit-focus"]').evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect));
    expect(boxes.length).toBeGreaterThan(6);
    for (const [i, a] of boxes.entries()) {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(size.width);
      for (const b of boxes.slice(i + 1)) {
        const apart = Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);
        expect(apart).toBeGreaterThanOrEqual(5);
      }
    }
    const tiles = await page.getByTestId('focus-effects').getByRole('button').evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect));
    expect(new Set(tiles.map((t) => Math.round(t.height))).size).toBe(1);
    for (const [i, tile] of tiles.slice(1).entries()) expect(tile.left - tiles[i].right).toBeGreaterThanOrEqual(3);
  });
}
