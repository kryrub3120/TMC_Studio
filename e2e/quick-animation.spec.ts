/**
 * E2E: a drag in a later step is recorded as a run (AN-6).
 *
 * The mode is behind a build flag, so this runs only when the app under test
 * was built with it: `VITE_QUICK_ANIMATION=true pnpm e2e quick-animation`.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardOrigin, boardScale, nextFrame } from './board-touch-helpers';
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

test.skip(process.env.VITE_QUICK_ANIMATION !== 'true', 'needs a build with VITE_QUICK_ANIMATION=true');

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
