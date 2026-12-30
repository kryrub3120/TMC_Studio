/** E2E: the whole plan in place of the pitch, its keys, and the way back. */
import { test, expect } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1440, height: 820 } });

test('the whole plan edits exercises from the keyboard without touching the board', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-konspekt-full');
  await openBoard(page, 'default');
  const count = await boardViewport(page).getAttribute('data-element-count');
  await page.keyboard.press('Shift+T');
  await page.keyboard.press('Shift+E');
  await page.getByTestId('plan-source').first().click();
  await page.getByTestId('plan-source').first().click();
  await page.getByTestId('coaching-panel').getByRole('button', { name: 'Zamknij' }).click();

  // On the bar: minutes and order with the keyboard.
  const items = page.getByTestId('plan-item');
  await items.first().focus();
  await page.keyboard.press('Equal');
  await expect(items.first()).toHaveAttribute('data-minutes', '20');
  await page.keyboard.press('Alt+ArrowDown');
  await expect(items.nth(1)).toHaveAttribute('data-minutes', '20');
  await items.nth(1).focus();
  await page.keyboard.press('Alt+ArrowLeft');
  await expect(items.first()).toHaveAttribute('data-minutes', '20');
  await items.first().focus();
  await page.keyboard.press('Alt+ArrowRight');
  await expect(items.nth(1)).toHaveAttribute('data-minutes', '20');

  await page.keyboard.press('Shift+F');
  const sheet = page.getByTestId('plan-sheet');
  const rows = sheet.getByTestId('plan-row');
  await expect(rows).toHaveCount(2);
  await rows.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(rows).toHaveCount(1);
  await page.keyboard.press('p');
  await sheet.getByText('Obciążenie i mikrocykl').click();
  await sheet.getByLabel('TD').fill('5 km');

  await page.getByTestId('plan-back').click();
  await expect(sheet).toBeHidden();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', count!);
  await page.keyboard.press('Shift+F');
  await expect(sheet.getByTestId('plan-row')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('a taken day asks first and a move can be taken back', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-konspekt-move');
  await openBoard(page, 'default');
  await page.keyboard.press('Shift+T');
  await page.keyboard.press('Shift+E');
  await page.getByTestId('plan-source').first().click();
  await page.getByTestId('coaching-panel').getByRole('button', { name: 'Zamknij' }).click();
  await page.getByTestId('plan-head').click();
  const popover = page.getByTestId('coaching-popover');
  // Arrows walk the calendar and stay out of the board.
  const today = popover.locator('[data-date][aria-pressed="true"]');
  const start = (await today.getAttribute('data-date'))!;
  await today.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(popover.locator('[data-date]:focus')).not.toHaveAttribute('data-date', start);
  await popover.getByRole('button', { name: 'Za tydzień' }).click();
  await expect(page.getByTestId('plan-moved')).toBeVisible();
  const moved = await popover.getByTestId('plan-day').innerText();
  await page.getByTestId('plan-moved').getByRole('button', { name: 'Cofnij' }).click();
  await expect(popover.getByTestId('plan-day')).not.toHaveText(moved);

  // Another plan a week from now.
  await popover.getByRole('button', { name: 'Za tydzień' }).click();
  await popover.getByRole('button', { name: 'Dziś' }).click();
  await expect(popover.getByTestId('plan-clash')).toBeHidden();
});

for (const [device, size] of [['phone', { width: 390, height: 844 }], ['tablet', { width: 820, height: 1180 }]] as const) {
  test.describe(device, () => {
    test.use({ viewport: size, hasTouch: true });
    test(`the plan and its panels fit a ${device}`, async ({ page }, testInfo) => {
      await useCloudUser(page, `dev-e2e-konspekt-${device}`);
      await openBoard(page, 'default');
      await page.keyboard.press('Shift+T');
      const sheet = page.getByTestId('plan-sheet');
      const panel = page.getByTestId('rail-form-session');
      await expect(panel).toBeVisible();
      await page.getByTestId('plan-add').first().click();
      await page.getByTestId('plan-source').first().click();
      await page.screenshot({ path: testInfo.outputPath(`${device}-add.png`) });
      await page.getByTestId('coaching-panel').getByRole('button', { name: 'Zamknij' }).click();
      await expect(panel.getByTestId('plan-row')).toHaveCount(1);
      await page.screenshot({ path: testInfo.outputPath(`${device}-plan.png`) });
      await page.getByTestId('plan-head').click();
      await expect(page.getByTestId('plan-name')).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath(`${device}-date.png`) });
      await page.getByTestId('coaching-popover').getByRole('button', { name: 'Zamknij' }).click();
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(wide).toBeLessThanOrEqual(0);
      if (device === 'tablet') {
        await page.getByTestId('plan-full').click();
        await expect(sheet.getByTestId('plan-row')).toHaveCount(1);
        await page.getByTestId('plan-back').click();
        await expect(sheet).toBeHidden();
      }
      await page.getByTestId('session-close').click();
      await expect(panel).toBeHidden();
    });
  });
}

test.describe('phone menu', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('adds the open board to the plan', async ({ page }) => {
    await useCloudUser(page, 'dev-e2e-konspekt-menu');
    await openBoard(page, 'default');
    await page.getByTestId('phone-menu').click();
    await page.getByTestId('phone-menu-add-to-plan').click();
    await expect(page.getByTestId('plan-name')).toBeVisible();
    await page.getByTestId('coaching-popover').getByRole('button', { name: 'Zamknij' }).click();
    await expect(page.getByTestId('rail-form-session').getByTestId('plan-row')).toHaveCount(1);
  });
});
