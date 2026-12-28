/** E2E: the panel on the right of the pitch, "add exercise" and "more about the training". */
import { test, expect } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1280, height: 720 } });

test('the panel sits beside the whole pitch, finds an exercise and needs no scrolling for the texts', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-konspekt-panels');
  await openBoard(page, 'default');
  await page.keyboard.press('Shift+T');
  await expect(page.getByTestId('rail-form-session')).toBeVisible();

  await page.keyboard.press('Shift+E');
  const panel = page.getByTestId('coaching-panel');
  await expect(panel).toBeVisible();
  const pitch = (await boardViewport(page).boundingBox())!;
  expect(pitch.x + pitch.width).toBeLessThanOrEqual((await panel.boundingBox())!.x + 1);

  const search = panel.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('nic takiego');
  await expect(panel.getByTestId('plan-source')).toHaveCount(0);
  await search.fill('');
  await expect(panel.getByTestId('plan-source')).toHaveCount(1);
  await search.press('Enter');
  await expect(panel.getByTestId('plan-source')).toContainText('✓');
  await panel.getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.getByTestId('plan-item')).toHaveCount(1);

  await page.keyboard.press('Shift+I');
  await expect(panel.locator('textarea')).toHaveCount(4);
  const scrolls = await panel.locator('textarea').first().evaluate(node => {
    const list = node.closest('label')!.parentElement!;
    return list.scrollHeight > list.clientHeight + 1;
  });
  expect(scrolls).toBe(false);
  await panel.getByRole('button', { name: 'Zamknij' }).click();
  await expect(panel).toBeHidden();
});
