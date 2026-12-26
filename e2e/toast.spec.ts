import { expect, test } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test('the first element brings no confetti, and a message stays long enough to read', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-toast');
  await openBoard(page, 'default');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await page.keyboard.press('p');
  await expect(page.locator('[style*="confettiDrop"]')).toHaveCount(0);
  await page.keyboard.press('g');
  const toast = page.getByTestId('toast');
  await expect(toast).toBeVisible();
  await page.waitForTimeout(3000);
  await expect(toast).toBeVisible();
});
