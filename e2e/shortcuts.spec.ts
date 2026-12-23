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

test('the shortcuts strip and the other bottom strips replace each other', async ({ page }) => {
  const shortcuts = page.getByTestId('shortcuts-strip');
  const view = page.getByTestId('view-strip');
  const squad = page.getByTestId('squad-strip');

  await page.getByRole('button', { name: /Accept all|Akceptuj|Aceptar/ }).click();
  await page.getByTestId('view-button').first().click();
  await expect(view).toBeVisible();
  await page.getByTestId('shortcut-trigger').click();
  await expect(shortcuts).toBeVisible();
  await expect(view).toBeHidden();

  await page.getByTestId('rail-squad').click();
  await expect(squad).toBeVisible();
  await expect(shortcuts).toBeHidden();
  await page.keyboard.press('?');
  await expect(shortcuts).toBeVisible();
  await expect(squad).toBeHidden();

  await page.getByTestId('rail-library').click();
  await expect(shortcuts).toBeHidden();
});

test('Escape closes the shortcuts strip before it clears the selection', async ({ page }) => {
  await page.keyboard.press('p');
  const strip = page.getByTestId('shortcuts-strip');
  await page.keyboard.press('?');
  await expect(strip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(strip).toBeHidden();
  await expect(page.locator('[data-tour="inspector"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-tour="inspector"]')).toBeHidden();
});

test('the new top bar buttons take no room from the project name', async ({ page }) => {
  // The guided tour keeps the tools in the top bar, where the name has the least room.
  await page.addInitScript(() => localStorage.setItem('tmc-ui-settings', JSON.stringify({
    state: { tutorialCompleted: false, hasSeenShortcutsHint: true }, version: 0,
  })));
  for (const language of ['en', 'pl', 'es']) {
    await page.evaluate((lang) => localStorage.setItem('tmc-language', lang), language);
    await page.reload();
    await page.waitForSelector('canvas');
    for (const width of [1024, 1100, 1180, 1280, 1366, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const name = page.locator('[data-tour="projects"] button.truncate');
      const now = (await name.boundingBox())!.width;
      // The bar as it was: the key written beside ⌘K, and no shortcuts button.
      const before = await page.addStyleTag({ content: '[data-testid="shortcut-trigger"]{display:none!important}[data-tour="shortcuts"] span{display:inline!important}' });
      const old = (await name.boundingBox())!.width;
      await before.evaluate((style) => (style as HTMLStyleElement).remove());
      expect(now, `${language} ${width}px`).toBeGreaterThanOrEqual(old - 0.5);
    }
  }
});
