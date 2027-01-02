/** The player's number and name open the properties panel, on every screen size. */
import { test, expect } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, useCloudUser } from './cloud-board';
import { openInspector } from './board-touch-helpers';

const views = [
  { name: 'computer', width: 1440, height: 900 },
  { name: 'ipad', width: 820, height: 1180 },
  { name: 'phone', width: 390, height: 844 },
];

for (const view of views) {
  test(`number and name sit above the other player settings (${view.name})`, async ({ page }) => {
    await page.setViewportSize(view);
    await useCloudUser(page, `dev-e2e-inspector-order-${view.name}`);
    await openBoard(page);
    await clearBoard(page);
    await page.keyboard.press('p');
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
    await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '1');

    const number = page.locator('input[type="number"]:visible');
    if (!(await number.isVisible())) await openInspector(page);
    const name = page.getByRole('textbox', { name: /Etykieta zawodnika|Player label/i }).locator('visible=true');
    const lock = page.getByRole('switch', { name: /Zablokuj|Lock/i }).locator('visible=true');
    await expect(number).toBeInViewport();
    await expect(name).toBeInViewport();
    await page.waitForTimeout(500);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${view.name}.png` });

    const lockBox = (await lock.boundingBox())!;
    expect((await number.boundingBox())!.y).toBeLessThan(lockBox.y);
    expect((await name.boundingBox())!.y).toBeLessThan(lockBox.y);
  });
}
