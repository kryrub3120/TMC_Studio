import { expect, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tmc-ui-settings', JSON.stringify({
    state: { tutorialCompleted: true, hasSeenShortcutsHint: true }, version: 0,
  })));
  await page.goto('/board');
  await page.waitForSelector('canvas');
});

for (const printMode of [false, true]) {
  test(`shortcuts strip replaces the bottom bar and keeps the pitch${printMode ? ' (print friendly)' : ''}`, async ({ page }) => {
    if (printMode) await page.keyboard.press('w');
    await page.waitForTimeout(400);
    const canvas = page.locator('canvas').first();
    const before = await canvas.boundingBox();

    await page.keyboard.press('?');
    const strip = page.getByTestId('shortcuts-strip');
    await expect(strip).toBeVisible();
    await expect(strip).not.toContainText('shortcut');
    expect(await canvas.boundingBox()).toEqual(before);
    for (const tab of await strip.getByRole('tab').all()) {
      await tab.click();
      await expect(strip).not.toContainText('shortcut');
    }

    await page.keyboard.press('Escape');
    await expect(strip).toBeHidden();
  });
}

test('a tooltip names the button and its keys', async ({ page }) => {
  await page.getByTestId('shortcut-trigger').hover();
  const tip = page.getByTestId('tooltip');
  await expect(tip).toBeVisible();
  await expect(tip.locator('kbd')).toHaveText('?');
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
});
