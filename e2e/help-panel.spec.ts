import { expect, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tmc-language', 'pl');
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, hasSeenShortcutsHint: true }, version: 0 }));
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: new Date().toISOString() }));
  });
  await page.goto('/board');
  await page.waitForSelector('canvas');
});

for (const printMode of [false, true]) {
  test(`Help opens the side panel and shows the real button${printMode ? ' (print friendly)' : ''}`, async ({ page }) => {
    if (printMode) await page.keyboard.press('w');
    await page.getByTestId('topbar-help').click();
    const panel = page.locator('[data-tour="settings-modal"]');
    await expect(panel.getByTestId('help-search')).toBeVisible();
    await panel.getByTestId('help-search').fill('strzalke');
    await panel.getByTestId('help-q-arrow').click();
    await expect(panel.getByTestId('help-answer')).toContainText('strzałk');
    await panel.getByTestId('help-back').click();
    await panel.getByTestId('help-search').fill('');
    await panel.getByTestId('help-q-anim').click();
    await panel.getByTestId('help-show').click();
    await expect(page.getByTestId('spotlight')).toBeVisible();
  });
}

test('Help is in Focus too, and opens the shortcuts', async ({ page }) => {
  await page.keyboard.press('f');
  await page.getByTestId('focus-help-panel').click();
  const panel = page.locator('[data-tour="settings-modal"]');
  await panel.getByTestId('help-shortcuts').click();
  await expect(page.getByTestId('shortcuts-strip')).toBeVisible();
});
