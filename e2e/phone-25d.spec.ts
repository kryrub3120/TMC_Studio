import { test, expect, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 393, height: 663 } });

const sizes = [{ width: 393, height: 663 }, { width: 715, height: 328 }];

const box = async (page: Page, id: string) => (await page.getByTestId(id).boundingBox())!;

for (const viewport of sizes) {
  test(`2.5D lies between the bars at ${viewport.width}x${viewport.height} and "2D" goes back`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await useCloudUser(page, `dev-e2e-25d-${viewport.width}`);
    await openBoard(page);
    await page.getByTestId('motion-add').tap();
    await page.getByTestId('open-show').tap();
    await expect(page.getByTestId('show-canvas')).toBeVisible();
    await expect(page.getByTestId('show-play')).toBeVisible();
    // Nothing but the two circles lies on the pitch.
    await expect(page.getByTestId('show-close')).toBeHidden();
    await expect(page.getByTestId('show-flat')).toBeHidden();
    await expect(page.getByTestId('show-view-turn')).toBeVisible();
    const show = await box(page, 'show');
    const top = await box(page, 'phone-bar');
    expect(show.y + show.height).toBeLessThanOrEqual(top.y + 1);
    // "2D" lies where "2,5D" was: two quick taps in one place are one gesture to the browser.
    await page.waitForTimeout(500);
    await page.getByTestId('show-back-2d').tap();
    await expect(page.getByTestId('show')).toHaveCount(0);
    await expect(page.getByTestId('motion-add')).toBeVisible();
  });
}

test('"Save" of the top bar opens the save window over the 2.5D view and "Show" comes back to it', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-25d-save');
  await openBoard(page);
  await page.getByTestId('open-show').tap();
  await page.getByTestId('phone-save').tap();
  await expect(page.locator('.tmc-show[data-sheet=export]')).toBeVisible();
  await page.getByRole('button', { name: /Show|Pokaz/ }).tap();
  await expect(page.locator('.tmc-show-inplace')).toBeVisible();
});
