/**
 * E2E: a player turned with the mouse, players who follow the ball or not,
 * a pitch turned by quarters and going through the show faster.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardOrigin, boardScale } from './board-touch-helpers';
import {
  boardViewport, clearBoard, expectSingleCloudProject, openBoard, pressAndExpectCount, useCloudUser, type StoredPosition,
} from './cloud-board';

type Player = { id: string; type: string; position: StoredPosition; orientation?: number; directionSet?: boolean };

const players = async (page: Page, user: string) =>
  ((await expectSingleCloudProject(page, user)).document.steps[0].elements as unknown as Player[]).filter((e) => e.type === 'player');
async function onScreen(page: Page, { x, y }: StoredPosition) {
  const [scale, origin] = [await boardScale(page), await boardOrigin(page)];
  return { x: origin.x + x * scale, y: origin.y + y * scale, scale };
}
async function start(page: Page, user: string) {
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
}

test('the mouse turns the selected player by the grip', async ({ page }) => {
  const user = 'dev-e2e-mouse-turn';
  await start(page, user);
  await pressAndExpectCount(page, 'p', 1);
  await expect.poll(async () => (await players(page, user)).length, { timeout: 15_000 }).toBe(1);
  const [{ position }] = await players(page, user);
  const at = await onScreen(page, position);
  const reach = 18 * 2.6 * at.scale;
  // The grip is in front of the player, who looks up; it goes to the right.
  await page.mouse.move(at.x, at.y - reach);
  await page.mouse.down();
  await page.mouse.move(at.x + reach * 0.7, at.y - reach * 0.7, { steps: 6 });
  await page.mouse.move(at.x + reach, at.y, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await players(page, user))[0].directionSet, { timeout: 15_000 }).toBe(true);
  const [turned] = await players(page, user);
  expect(Math.abs(turned.orientation! - 90)).toBeLessThan(6);
  expect(turned.position).toEqual(position);
});

test('the pitch turns by quarters and comes back', async ({ page }) => {
  const user = 'dev-e2e-quarter-turns';
  await start(page, user);
  await pressAndExpectCount(page, 'p', 1);
  await expect.poll(async () => (await players(page, user)).length, { timeout: 15_000 }).toBe(1);
  const [{ position }] = await players(page, user);
  const orientation = async () => {
    const { document } = await expectSingleCloudProject(page, user);
    return (document as unknown as { pitchSettings?: { orientation: string } }).pitchSettings?.orientation;
  };
  for (const expected of ['portrait', 'landscape', 'portrait', 'landscape']) {
    await page.getByTestId('rotate-pitch').click();
    await expect.poll(orientation, { timeout: 15_000 }).toBe(expected);
  }
  const [after] = await players(page, user);
  expect(after.position.x).toBeCloseTo(position.x);
  expect(after.position.y).toBeCloseTo(position.y);
});

test('the show goes faster and to any step', async ({ page }) => {
  await start(page, 'dev-e2e-show-speed');
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await page.keyboard.press('n');
  await expect(boardViewport(page)).toHaveAttribute('data-step-count', '3');
  await page.getByTestId('open-show').click();
  const show = page.getByTestId('show');
  await expect(show).toHaveAttribute('data-state', 'playing');
  await page.getByTestId('show-canvas').click();
  await expect(show).toHaveAttribute('data-state', 'paused');
  const place = () => page.getByTestId('show-seek').evaluate((node) => (node as HTMLInputElement).valueAsNumber);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const last = await place();
  await page.keyboard.press('ArrowLeft');
  expect(await place()).toBeLessThan(last);
  await page.getByTestId('show-seek').fill('0');
  expect(await place()).toBe(0);
  await page.getByTestId('show-speed').click();
  await expect(page.getByTestId('show-speed')).toHaveText('1.5×');
  await expect(show).toHaveAttribute('data-state', 'paused');
});

test.describe('on a tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

  test('one player stops following the ball, and follows it again', async ({ page }) => {
    const user = 'dev-e2e-follow-one';
    await start(page, user);
    await pressAndExpectCount(page, 'b', 1);
    if (await page.getByTestId('touch-exit-focus').isHidden()) await page.keyboard.press('f');
    // A tablet has "follow the ball" behind the dots of the steps.
    const follow = async () => {
      await page.getByTestId('step-options').tap();
      await page.getByTestId('motion-follow').tap();
      await page.keyboard.press('Escape');
    };
    await follow();
    await page.keyboard.press('Escape');
    await pressAndExpectCount(page, 'p', 2);
    await page.getByTestId('touch-follow').tap();
    await expect.poll(async () => (await players(page, user))[0].directionSet, { timeout: 15_000 }).toBe(true);
    await page.getByTestId('touch-follow').tap();
    await expect.poll(async () => (await players(page, user))[0].directionSet, { timeout: 15_000 }).toBe(false);
  });
});
