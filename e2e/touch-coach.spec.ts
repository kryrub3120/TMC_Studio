import { test, expect } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';
import { settled, fromRail } from './board-touch-helpers';

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

test('tablet starts in Focus, shows help and clears the current step with undo and redo', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-coach');
  await openBoard(page, 'default');
  const board = boardViewport(page);
  const count = (await board.getAttribute('data-element-count'))!;
  expect(Number(count)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 834, height: 1194 });
  for (const action of ['Anuluj', 'Wyczyść tablicę']) {
    await expect(board).toHaveAttribute('data-element-count', count);
    await fromRail(page, 'formations', async () => {
      await page.getByTestId('focus-clear').tap();
      await page.getByRole('alertdialog').getByRole('button', { name: action }).tap();
    });
  }
  await expect(board).toHaveAttribute('data-element-count', '0');
  await page.getByTestId('focus-undo').tap();
  await expect(board).toHaveAttribute('data-element-count', count);
  await page.getByTestId('focus-redo').tap();
  await expect(board).toHaveAttribute('data-element-count', '0');
  await fromRail(page, 'formations', async () => {
    await page.getByTestId('focus-team-away').tap();
    await page.getByTestId('focus-formation-4-3-3').tap();
  });
  await expect(board).toHaveAttribute('data-element-count', '11');
  await page.getByTestId('focus-undo').tap();
  await expect(board).toHaveAttribute('data-element-count', '0');
});

test('place individual squad and saved lineup players in Focus', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-coach-lineup');
  await openBoard(page, 'default');
  const board = boardViewport(page);
  const count = Number(await board.getAttribute('data-element-count'));
  // A tablet's Focus hides the left menu; the squad is opened from it.
  await page.getByTestId('focus-menu').tap();
  await page.getByTestId('rail-squad').tap();
  await page.getByTestId('strip-paste').tap();
  await page.getByTestId('strip-bulk').fill('25 Jan Kowalski');
  await page.getByTestId('strip-bulk-add').tap();
  await page.getByTestId('strip-done').tap();
  await page.getByRole('button', { name: /Jan Kowalski/ }).tap();
  await expect(board).toHaveAttribute('data-element-count', String(count + 1));
  await page.getByTestId('strip-close').tap();
  await page.getByTestId('rail-formations').tap();
  await settled(page);
  await page.getByTestId('strip-saved').tap();
  await page.getByTestId('strip-lineup-name').fill('Low block');
  await page.getByTestId('strip-lineup-save').tap();
  await page.getByTestId('strip-lineup-edit').tap();
  await page.getByTestId('focus-lineup-player').first().tap();
  await expect(board).toHaveAttribute('data-element-count', String(count + 2));
});

test('after clearing in portrait the middle of the pitch accepts a double tap', async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 1194 });
  await useCloudUser(page, 'dev-e2e-clear-pitch');
  await openBoard(page, 'default');
  const board = boardViewport(page);
  await fromRail(page, 'formations', async () => {
    await page.getByTestId('focus-clear').tap();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Wyczyść tablicę' }).tap();
  });
  await expect(board).toHaveAttribute('data-element-count', '0');
  await expect(page.getByText('Zacznij grafikę', { exact: true })).toBeHidden();
  const box = (await board.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId('touch-field-more').tap();
  await page.getByTestId('touch-ink-start').tap();
  await expect(page.getByTestId('touch-ink')).toBeVisible();
  await expect(board).toHaveAttribute('data-element-count', '0');
});
