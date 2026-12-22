import { test, expect } from '@playwright/test';
import { boardOrigin, boardScale, fingerDrag, nextFrame } from './board-touch-helpers';
import { boardViewport, clearBoard, expectSavedAfterEdit, expectSingleCloudProject, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

test.beforeEach(async ({ page }, info) => {
  await useCloudUser(page, 'dev-e2e-focus-' + info.title.split(' ')[0]);
  await openBoard(page);
  await clearBoard(page);
  await page.getByTestId('touch-enter-focus').tap();
  await nextFrame(page);
});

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
  await page.setViewportSize({ width: 834, height: 1194 });
  await page.getByTestId('focus-motion-settings').tap();
  await expect(page.getByTestId('motion-follow')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('motion-duration')).toHaveValue('1.5');
  await page.getByTestId('motion-delete').tap();
  await page.getByRole('button', { name: 'Usuń krok', exact: true }).tap();
  await expect(boardViewport(page)).toHaveAttribute('data-step-count', '1');
  await page.getByTestId('focus-pitch-settings').tap();
  await expect(panel.locator('[data-board-id]')).toHaveCount(4);
  await panel.locator('[data-board-id="plain"]').tap();
  await page.getByTestId('focus-pitch-settings').tap();
  await expect(panel.locator('[data-board-id="plain"]')).toHaveAttribute('aria-pressed', 'true');
});

for (const kind of ['zone', 'ladder']) {
  test(kind + ' touch edits persist', async ({ page, browserName }) => {
    const scale = await boardScale(page);
    const origin = await boardOrigin(page);
    const x = origin.x + 420 * scale, y = origin.y + 310 * scale;
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    if (kind === 'zone') await page.getByRole('button', { name: 'Strefa', exact: true }).tap();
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
