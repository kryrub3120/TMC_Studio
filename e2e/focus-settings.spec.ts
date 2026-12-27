import { test, expect } from '@playwright/test';
import { boardOrigin, boardScale, fingerDrag, nextFrame, settled } from './board-touch-helpers';
import { boardViewport, clearBoard, expectSavedAfterEdit, expectSingleCloudProject, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

test.beforeEach(async ({ page }, info) => {
  await useCloudUser(page, 'dev-e2e-focus-' + info.title.split(' ')[0]);
  await openBoard(page);
  await clearBoard(page);
  await page.keyboard.press('f');
  await nextFrame(page);
});

// A tablet's Focus keeps the bars of the editor (tablet-layout.spec); Focus's own menus live on a phone.
test.describe('Focus on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('director controls and pitch views survive rotation', async ({ page }) => {
    const panel = page.getByTestId('focus-dialog');
    await page.getByTestId('focus-motion-settings').tap();
    await expect(page.getByTestId('motion-delete')).toBeDisabled();
    await expect(page.getByTestId('motion-follow')).toHaveAttribute('aria-pressed', 'false');
    await page.getByTestId('motion-follow').tap();
    await page.getByTestId('motion-duration').fill('1.5');
    await panel.locator('button').first().tap();
    await page.getByTestId('motion-add').tap();
    await page.getByTestId('motion-caption').tap();
    await expect(page.getByTestId('motion-caption-input')).toBeFocused();
    await page.getByTestId('motion-caption-input').fill('Rondo');
    await page.getByTestId('motion-caption-input').press('Enter');
    await page.setViewportSize({ width: 430, height: 932 });
    await page.getByTestId('focus-motion-settings').tap();
    await expect(page.getByTestId('motion-follow')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('motion-duration')).toHaveValue('1.5');
    await page.getByTestId('motion-delete').tap();
    await settled(page);
    await page.getByRole('button', { name: 'Usuń krok', exact: true }).tap();
    await expect(boardViewport(page)).toHaveAttribute('data-step-count', '1');
    await page.getByTestId('focus-pitch-settings').tap();
    const quick = page.getByTestId('pitch-quick');
    await expect(quick.locator('[data-board-id]')).toHaveCount(4);
    await quick.locator('[data-board-id="plain"]').tap();
    await expect(quick.locator('[data-board-id="plain"]')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('pitch-more').tap();
    await expect(panel.locator('[data-board-id="plain"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('drawing stays when the pitch view is changed and turned', async ({ page }) => {
    const user = 'dev-e2e-focus-drawing';
    await page.keyboard.press('p');
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
    await page.getByTestId('focus-pitch-settings').tap();
    const quick = page.getByTestId('pitch-quick');
    const saved = async () => {
      const { document } = await expectSingleCloudProject(page, user);
      const { orientation, view } = (document as unknown as { pitchSettings: { orientation: string; view: string } }).pitchSettings;
      return [orientation, view, document.steps[0].elements.length];
    };
    await quick.locator('[data-board-id="plain"]').tap();
    await expect.poll(saved, { timeout: 15_000 }).toEqual(['landscape', 'plain', 1]);
    await page.getByTestId('pitch-rotate').tap();
    await expect.poll(saved, { timeout: 15_000 }).toEqual(['portrait', 'plain', 1]);
  });

  test('a finger never drags the page, but still scrolls a list and moves a slider', async ({ page }) => {
    await page.getByTestId('focus-motion-settings').tap();
    /** Would the browser itself react to a finger moving here? */
    const reacts = (selector: string) => page.locator(selector).first().evaluate((node) => {
      const touch = new Touch({ identifier: 1, target: node, clientX: 5, clientY: 5 });
      return node.dispatchEvent(new TouchEvent('touchmove', { touches: [touch], bubbles: true, cancelable: true }));
    });
    expect(await reacts('[data-testid="focus-motion"]')).toBe(false);
    expect(await reacts('[data-testid="board-viewport"]')).toBe(false);
    expect(await reacts('[data-testid="motion-duration"]')).toBe(true);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  });
});

for (const kind of ['zone', 'ladder']) {
  test(kind + ' touch edits persist', async ({ page, browserName }) => {
    const scale = await boardScale(page);
    const origin = await boardOrigin(page);
    const x = origin.x + 420 * scale, y = origin.y + 310 * scale;
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    if (kind === 'zone') {
      await page.getByTestId('touch-zones').tap();
      await page.getByTestId('touch-zone').tap();
    }
    else {
      await page.getByTestId('touch-equipment').tap();
      await page.getByTestId('touch-equipment-ladder').tap();
    }
    await nextFrame(page);
    const point = kind === 'zone' ? { x: x + 60 * scale, y: y + 40 * scale } : { x, y };
    await page.touchscreen.tap(point.x, point.y);
    if (kind === 'zone') {
      await page.getByTestId('zone-tools-color-3b82f6').tap();
      await page.getByTestId('zone-tools-opacity-75').tap();
      if (browserName === 'chromium') await fingerDrag(await page.context().newCDPSession(page), point, 110, 30);
    } else {
      await page.getByTestId('equipment-tools-rotate-right').tap();
      await page.getByTestId('equipment-tools-larger').tap();
    }
    await page.getByTestId('touch-exit-focus').tap();
    await expectSavedAfterEdit(page);
    const saved = await expectSingleCloudProject(page, 'dev-e2e-focus-' + kind);
    const item = saved.document.steps[0].elements[0];
    if (kind === 'zone') {
      expect(item).toMatchObject({ fillColor: '#3b82f6', opacity: 0.75 });
      if (browserName === 'chromium') expect(item.position!.x).toBeGreaterThan(460);
    } else expect(item).toMatchObject({ rotation: 15, scale: 1.1 });
  });
}
