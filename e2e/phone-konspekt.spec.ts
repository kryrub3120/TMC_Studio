import { test, expect } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ viewport: { width: 393, height: 663 }, hasTouch: true, isMobile: true });

test('a new plan from the menu, a board drawn for it and back with "← Trening"', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-phone-plan');
  await openBoard(page);
  await page.getByTestId('phone-menu').tap();
  await page.getByTestId('phone-menu-new-plan').tap();
  await page.getByTestId('new-plan-create').tap();
  await expect(page.getByTestId('rail-form-session')).toBeVisible();
  await page.getByTestId('plan-add').tap();
  await page.getByTestId('plan-draw-new').tap();
  await expect(page.getByTestId('phone-back-to-plan')).toBeVisible();
  await expect(boardViewport(page)).toBeVisible();
  await page.getByTestId('phone-back-to-plan').tap();
  await expect(page.getByTestId('rail-form-session').getByTestId('plan-row')).toHaveCount(1);
});

test('the language is changed in the menu', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-phone-language');
  await openBoard(page);
  await page.getByTestId('phone-menu').tap();
  await page.getByTestId('phone-language-es').tap();
  await expect(page.getByTestId('phone-menu-new-plan')).toHaveText('Nueva sesión');
});
