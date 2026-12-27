/**
 * E2E: quick animation — a drag in a later step is recorded as a run, and a
 * whole animation is made, shown in 2.5D and saved as a video from Focus.
 */

import { stat } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { boardOrigin, boardScale, nextFrame, fromRail } from './board-touch-helpers';
import {
  boardViewport,
  clearBoard,
  expectSavedAfterEdit,
  expectSingleCloudProject,
  openBoard,
  pressAndExpectCount,
  useCloudUser,
  type StoredPosition,
} from './cloud-board';

/** An arc: ends 200 px to the right, swings 90 px down on the way. */
const ARC = Array.from({ length: 20 }, (_, i) => ({
  dx: (i + 1) * 10,
  dy: Math.sin(((i + 1) / 20) * Math.PI) * 90,
}));

type StoredPlayer = { type: string; position: StoredPosition; motionPath?: StoredPosition[] };

async function dragAlongArc(page: Page, from: { x: number; y: number }, touch: boolean): Promise<void> {
  if (!touch) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (const { dx, dy } of ARC) await page.mouse.move(from.x + dx, from.y + dy);
    await page.mouse.up();
    return;
  }
  const input = await page.context().newCDPSession(page);
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from, id: 1 }] });
  for (const { dx, dy } of ARC) {
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: from.x + dx, y: from.y + dy, id: 1 }],
    });
  }
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

for (const touch of [false, true]) {
  test.describe(touch ? 'finger' : 'mouse', () => {
    test.use({ hasTouch: touch, viewport: { width: 1194, height: 834 } });

    test('a drag in the second step keeps the way of the run', async ({ page, browserName }) => {
      test.skip(touch && browserName !== 'chromium', 'touch path needs CDP');
      const user = `dev-e2e-quick-${touch ? 'finger' : 'mouse'}`;
      await useCloudUser(page, user);
      await openBoard(page);
      await clearBoard(page);
      await pressAndExpectCount(page, 'p', 1);
      await page.keyboard.press('Escape');
      await page.keyboard.press('n');
      await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
      await expectSavedAfterEdit(page);

      const players = async () =>
        (await expectSingleCloudProject(page, user)).document.steps.map(
          (step) => step.elements[0] as unknown as StoredPlayer,
        );
      const [start] = await players();
      const [scale, origin] = [await boardScale(page), await boardOrigin(page)];
      await nextFrame(page);
      await dragAlongArc(page, { x: origin.x + start.position.x * scale, y: origin.y + start.position.y * scale }, touch);
      await expectSavedAfterEdit(page);

      const [first, second] = await players();
      expect(first).toEqual(start);
      expect(second.position.x).toBeGreaterThan(start.position.x + 100 / scale);
      const lowest = Math.max(...(second.motionPath ?? []).map((point) => point.y));
      expect(lowest).toBeGreaterThan(start.position.y + 60 / scale);
    });
  });
}

test.describe('Focus', () => {
  test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

  test('formation, move, second formation and playback without leaving Focus', async ({ page }) => {
    const user = 'dev-e2e-quick-focus';
    await useCloudUser(page, user);
    await openBoard(page);
    await clearBoard(page);
    if (await page.getByTestId('touch-exit-focus').isHidden()) await page.keyboard.press('f');
    const viewport = boardViewport(page);
    const formation = async (id: string) => {
      await fromRail(page, 'formations', () => page.getByTestId(`focus-formation-${id}`).tap());
    };

    await expect(page.getByTestId('motion-play')).toBeDisabled();
    await formation('4-3-3');
    await expect(viewport).toHaveAttribute('data-element-count', '11');
    await page.getByTestId('motion-add').tap();
    await expect(viewport).toHaveAttribute('data-step-index', '1');
    await formation('4-4-2');
    await expect(viewport).toHaveAttribute('data-element-count', '11');
    await page.getByTestId('motion-arms').tap();
    await page.getByTestId('motion-vision').tap();
    await expect(page.getByTestId('motion-vision')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved', { timeout: 15_000 });
    await expect.poll(async () => {
      const { document } = await expectSingleCloudProject(page, user);
      return [document.steps.length, document.steps[1]?.elements.length];
    }, { timeout: 15_000 }).toEqual([2, 11]);

    const { document } = await expectSingleCloudProject(page, user);
    const ids = document.steps.map((step) => step.elements.map((e) => e.id).sort());
    expect(ids[1]).toEqual(ids[0]);

    await page.getByTestId('motion-vision').tap();
    await expect(page.getByTestId('motion-vision')).toHaveAttribute('aria-pressed', 'false');
    await page.getByTestId('motion-outline').tap();
    await page.getByTestId('motion-caption').tap();
    // The formation is already the caption; the coach's own words replace it.
    await expect(page.getByTestId('motion-caption-input')).toHaveText('4-4-2');
    await page.getByTestId('motion-caption-input').fill('Szukaj trzeciego');
    await page.keyboard.press('Enter');
    await expect.poll(async () => {
      const step = (await expectSingleCloudProject(page, user)).document.steps[1] as unknown as { name: string; outline?: string[] };
      return [step.name, step.outline?.length];
    }, { timeout: 15_000 }).toEqual(['Szukaj trzeciego', 10]);

    // The play button moves the players on the board; 2.5D has its own switch.
    await page.getByTestId('view-tilted').tap();
    const show = page.getByTestId('show');
    await expect(show).toHaveAttribute('data-state', 'playing');
    await page.getByTestId('show-canvas').tap();
    await expect(show).toHaveAttribute('data-state', 'paused');
    await page.getByTestId('show-play').tap();
    await expect(show).toHaveAttribute('data-state', 'ended', { timeout: 20_000 });
    // A tablet's 2.5D stands where the pitch was: "2D" of the header goes back.
    await page.getByTestId('view-flat').filter({ visible: true }).first().tap();
    await expect(show).toHaveCount(0);
    await expect(viewport).toHaveAttribute('data-step-index', '1');
  });

  test('a turn over the back and a look over the shoulder are recorded', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'touch path needs CDP');
    const user = 'dev-e2e-quick-turn';
    await useCloudUser(page, user);
    await openBoard(page);
    await clearBoard(page);
    await pressAndExpectCount(page, 'p', 1);
    if (await page.getByTestId('touch-exit-focus').isHidden()) await page.keyboard.press('f');
    await page.getByTestId('motion-vision').tap();
    await page.getByTestId('motion-vision-all').tap();
    await expect(page.getByTestId('motion-vision-all')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('motion-separate').tap();
    await expect(page.getByTestId('motion-separate')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('motion-add').tap();
    await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
    await nextFrame(page);

    type Turned = { position: StoredPosition; radius?: number; orientation?: number; turnPath?: number[]; gaze?: number; gazePath?: number[] };
    const players = async () =>
      (await expectSingleCloudProject(page, user)).document.steps.map((step) => step.elements[0] as unknown as Turned);
    await expect.poll(async () => (await players()).length, { timeout: 15_000 }).toBe(2);
    const [start] = await players();
    const [scale, origin] = [await boardScale(page), await boardOrigin(page)];
    const center = { x: origin.x + start.position.x * scale, y: origin.y + start.position.y * scale };
    if ((await boardViewport(page).getAttribute('data-selected-count')) !== '1') {
      await page.touchscreen.tap(center.x, center.y);
      // The wheel of the tapped player covers the grips.
      await page.keyboard.press('Escape');
    }
    const input = await page.context().newCDPSession(page);
    /** Move a finger round the player; degrees, 0 = up, clockwise. */
    const turn = async (radius: number, stops: number[]) => {
      const at = (degrees: number) => ({
        x: center.x + radius * scale * Math.sin((degrees * Math.PI) / 180),
        y: center.y - radius * scale * Math.cos((degrees * Math.PI) / 180),
        id: 1,
      });
      let angle = stops[0];
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(angle)] });
      for (const stop of stops.slice(1)) {
        while (angle !== stop) {
          angle += Math.sign(stop - angle) * Math.min(10, Math.abs(stop - angle));
          await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(angle)] });
        }
      }
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await nextFrame(page);
    };
    const r = start.radius ?? 18;
    const facing = start.orientation ?? 0;

    // Look over the left shoulder, then over the right one, and leave the body alone.
    await turn(r * 6, [facing, facing - 120, facing + 90]);
    await expect.poll(async () => Math.round(((await players())[1].gaze ?? 0) / 10), { timeout: 15_000 }).toBe(9);
    const looked = (await players())[1];
    expect(Math.round(looked.gazePath![0] / 10)).toBe(-12);
    expect(looked.orientation ?? 0).toBe(facing);

    // Turn the body to the left the long way round.
    await turn(r * 2.6, [facing, facing - 270]);
    await expect.poll(async () => Math.round((((await players())[1].orientation ?? 0) - facing) / 10), { timeout: 15_000 }).toBe(9);
    const [first, turned] = await players();
    expect(turned.turnPath).toHaveLength(1);
    expect(Math.round(turned.turnPath![0] / 10)).toBe(-27);
    expect(first).toEqual(start);

    await page.getByTestId('motion-remove').tap();
    await page.getByRole('button', { name: 'Usuń krok', exact: true }).last().tap();
    await expect(boardViewport(page)).toHaveAttribute('data-step-count', '1');
  });

  test('the show is saved as a video that has all its moves', async ({ page }) => {
    test.slow();
    await useCloudUser(page, 'dev-e2e-quick-video');
    // A desktop saves the file; a touch device offers sharing, which a test cannot open.
    await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
    await openBoard(page);
    await clearBoard(page);
    await pressAndExpectCount(page, 'p', 1);
    await page.keyboard.press('Escape');
    await page.keyboard.press('n');
    await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
    await page.getByTestId('view-tilted').tap();
    await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'playing');
    await page.getByTestId('show-canvas').tap();
    const saved = page.waitForEvent('download', { timeout: 100_000 });
    await page.getByTestId('show-save').or(page.getByTestId('topbar-save-image')).filter({ visible: true }).first().tap();
    await page.getByTestId('show-do-save').tap();
    const file = await saved;
    expect(file.suggestedFilename()).toMatch(/\.(mp4|webm|gif)$/);
    const { size } = await stat(await file.path());
    expect(size).toBeGreaterThan(50_000);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
