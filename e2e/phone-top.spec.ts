import { test, expect, type Page } from '@playwright/test';
import { openBoard, useCloudUser, boardViewport } from './cloud-board';

test.use({ hasTouch: true });

async function open(page: Page, id: string, size = { width: 390, height: 844 }) {
  await page.setViewportSize(size);
  await useCloudUser(page, id);
  await openBoard(page);
  await expect(page.getByTestId('phone-top-bar')).toBeVisible();
}

for (const size of [{ width: 360, height: 640 }, { width: 430, height: 932 }]) {
  test(`${size.width}: the top of a phone is one row, with Save and Share on screen`, async ({ page }) => {
    await open(page, `phone-top-${size.width}`, size);
    expect((await page.getByTestId('phone-top-bar').boundingBox())!.height).toBeLessThanOrEqual(57);
    for (const id of ['phone-menu', 'project-name', 'phone-save', 'topbar-share']) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.x, id).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, id).toBeLessThanOrEqual(size.width);
    }
    await page.getByTestId('phone-save').tap();
    const menu = (await page.getByTestId('show-sheet').boundingBox())!;
    expect(menu.x).toBeGreaterThanOrEqual(0);
    expect(menu.x + menu.width).toBeLessThanOrEqual(size.width);
  });
}

test('the menu takes the place of Save and Share with a close button, and back closes it', async ({ page }) => {
  await open(page, 'phone-menu');
  await page.getByTestId('phone-menu').tap();
  await expect(page.getByTestId('phone-save')).toHaveCount(0);
  await page.getByTestId('phone-menu-close').tap();
  await expect(page.getByTestId('phone-menu-panel')).toHaveCount(0);
  await page.getByTestId('phone-menu').tap();
  await page.goBack();
  await expect(page.getByTestId('phone-menu-panel')).toHaveCount(0);
  await expect(page.getByTestId('phone-bar')).toBeVisible();
});

test('back and Escape close the open tool row', async ({ page }) => {
  await open(page, 'phone-back');
  await page.getByTestId('phone-add').tap();
  await page.goBack();
  await expect(page.getByTestId('phone-tools')).toHaveAttribute('data-row', 'main');
  await page.getByTestId('phone-pitch').tap();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('phone-tools')).toHaveAttribute('data-row', 'main');
});

test('a new animation on an upright phone starts on an upright pitch', async ({ page }) => {
  await open(page, 'phone-new');
  await page.getByTestId('phone-menu').tap();
  await page.getByTestId('phone-menu-new').tap();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '0');
  await page.getByTestId('motion-add').tap();
  await expect.poll(() => page.evaluate(() => Object.values(localStorage).join().includes('"orientation":"portrait"'))).toBe(true);
});

test('the pitch tile shows that the printout is on', async ({ page }) => {
  await open(page, 'phone-print');
  const tile = page.getByTestId('phone-pitch');
  await tile.click();
  await page.getByTestId('phone-print').click();
  await page.getByTestId('phone-row-close').click();
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
});

test("only a phone's Focus zooms out past the whole pitch, to clear it from the controls", async ({ page }) => {
  await open(page, 'phone-zoom-floor');
  const zoom = () => boardViewport(page).getAttribute('data-user-zoom');
  await page.keyboard.press('Control+-');
  expect(await zoom()).toBe('1.000');
  await page.keyboard.press('f');
  const out = page.getByTestId('focus-zoom').getByRole('button').first();
  await out.tap();
  await expect.poll(zoom).toBe('0.750');
  await page.keyboard.press('f');
  await expect.poll(zoom).toBe('1.000');
});
