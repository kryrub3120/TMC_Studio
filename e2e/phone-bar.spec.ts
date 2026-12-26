import { test, expect } from '@playwright/test';
import { boardViewport, clearBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: true, isMobile: true });

for (const size of [{ width: 390, height: 750 }, { width: 320, height: 568 }, { width: 844, height: 390 }]) {
  test(`phone ${size.width}x${size.height}: moves and tools fit, a move goes only after a question`, async ({ page }) => {
    await page.setViewportSize(size);
    await useCloudUser(page, `dev-e2e-phone-bar-${size.width}`);
    await page.goto('/board');
    const bar = page.getByTestId('phone-bar');
    await expect(bar).toBeVisible();
    const inside = async () => {
      for (const button of await bar.locator('.phone-tools > button, .phone-moves button, .phone-play').all()) {
        const box = (await button.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(size.width + 0.5);
        expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      }
    };
    await inside();
    // Upright, Focus is in the menu; lying down it keeps its button.
    for (const id of ['topbar-share', size.width < 768 ? 'phone-menu' : 'touch-enter-focus']) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    }

    await page.getByTestId('motion-add').tap();
    await expect(page.getByTestId('step-chip-1')).toHaveAttribute('aria-current', 'step');
    await page.getByTestId('step-chip-1').tap();
    await expect(page.getByTestId('step-remove')).toBeVisible();
    await inside();
    await page.getByTestId('motion-caption').tap();
    await page.keyboard.type('Atak');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('step-title')).toHaveText('Atak');
    await page.getByTestId('phone-row-close').tap();

    const board = boardViewport(page);
    const elements = Number(await board.getAttribute('data-element-count'));
    await page.getByTestId('phone-add').tap();
    await inside();
    // A person needs a moment; a second tap sooner than this is ignored.
    await page.waitForTimeout(400);
    await page.getByTestId('phone-add-ball').tap();
    await expect(board).toHaveAttribute('data-element-count', String(elements + 1));

    await page.getByTestId('motion-remove').tap();
    await expect(page.getByText('Usunąć ruch 2?')).toBeVisible();
    await page.getByRole('button', { name: 'Anuluj' }).tap();
    await expect(page.getByTestId('step-chip-1')).toBeVisible();
    await page.getByTestId('motion-remove').tap();
    await page.getByRole('button', { name: 'Usuń ruch' }).tap();
    await expect(page.getByTestId('step-chip-1')).toHaveCount(0);

    // A half pitch does not hold two teams, and would ask first.
    await clearBoard(page);
    await page.getByTestId('phone-pitch').tap();
    await inside();
    await page.getByTestId('phone-pitch-half-2d').tap();
    await expect(board).toHaveAttribute('data-pitch-view', 'half');
  });
}
