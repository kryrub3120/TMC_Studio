/** Back and close sit in one place: the top right corner, 48 px high. */
import { test, expect, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false });

/** `edge`: distance from the right of the screen; the middle is 28 px from the top. */
async function inCorner(page: Page, testid: string, edge: number) {
  await expect(async () => {
    const box = (await page.getByTestId(testid).boundingBox())!;
    const { width } = page.viewportSize()!;
    expect(box.height).toBeGreaterThanOrEqual(48);
    expect(Math.abs(width - box.x - box.width - edge)).toBeLessThanOrEqual(2);
    expect(Math.abs(box.y + box.height / 2 - 28)).toBeLessThanOrEqual(2);
  }).toPass({ timeout: 5000 });
}

for (const [width, height, edge] of [[1440, 820, 10], [1180, 820, 10], [820, 1180, 10]] as const) {
  test(`the show and its windows are left from the corner at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await useCloudUser(page, 'dev-e2e-corner');
    await openBoard(page, 'default');
    await page.getByTestId('view-tilted').filter({ visible: true }).first().click();
    const show = page.getByTestId('show');
    await inCorner(page, 'show-close', edge);
    await page.getByTestId('show-save').click();
    await inCorner(page, 'show-sheet-close', edge);
    await expect(page.getByTestId('show-sheet-close')).toHaveText('Pokaz');
    await page.getByTestId('show-sheet-close').click();
    await page.getByTestId('show-share').click();
    await inCorner(page, 'show-sheet-close', edge);
    await page.getByTestId('show-sheet-close').click();
    await page.getByTestId('show-close').click();
    await expect(show).toBeHidden();
  });
}

test('a window opened from the board leads back to the board', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 820 });
  await useCloudUser(page, 'dev-e2e-corner');
  await openBoard(page, 'default');
  await page.getByTestId('topbar-share').click();
  await expect(page.getByTestId('show-sheet-close')).toHaveText('Tablica');
  await page.getByTestId('show-sheet-close').click();
  await expect(page.getByTestId('show')).toBeHidden();
});

test('the show on an upright phone: "← Tablica" in the corner, Save and Share at the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await useCloudUser(page, 'dev-e2e-corner');
  await openBoard(page, 'default');
  await page.getByTestId('open-show').click();
  await inCorner(page, 'show-close', 6);
  for (const name of ['show-save', 'show-share']) {
    expect((await page.getByTestId(name).boundingBox())!.y).toBeGreaterThan(700);
  }
});

test('"Dodaj" and "Boisko" open on the right, with X at the edge of the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 820 });
  await useCloudUser(page, 'dev-e2e-corner');
  await openBoard(page, 'default');
  for (const rail of ['rail-add', 'rail-pitch']) {
    await page.getByTestId(rail).click();
    const panel = (await page.getByTestId('board-panel').boundingBox())!;
    expect(panel.x + panel.width).toBeGreaterThanOrEqual(1438);
    const x = (await page.getByTestId('board-panel').getByRole('button', { name: 'Zamknij' }).first().boundingBox())!;
    expect(x.height).toBeGreaterThanOrEqual(48);
    expect(1440 - x.x - x.width).toBeLessThanOrEqual(12);
  }
});
