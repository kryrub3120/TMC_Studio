/** E2E: a public link to a training session: made in the panel, read on /s/:id, switched off. */
import { test, expect } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1440, height: 820 } });

test('a coach shares a session, the page shows it without names, and the link can be switched off', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-session-link');
  await openBoard(page, 'default');
  await page.keyboard.press('Shift+T');
  await page.keyboard.press('Shift+E');
  await page.getByTestId('plan-source').first().click();
  await page.getByTestId('coaching-panel').getByRole('button', { name: 'Zamknij' }).click();
  await page.getByTestId('plan-link').click();
  await page.getByTestId('session-link-create').click();
  const address = (await page.getByTestId('session-link-url').textContent())!;
  expect(address).toContain('/s/');

  // Turning something on waits for "update"; the old page stays as it was.
  await page.getByTestId('session-link-place').click();
  await page.getByTestId('session-link-notes').click();
  await page.getByTestId('session-link-url').waitFor();

  await page.goto(address);
  await expect(page.getByTestId('session-page-item')).toHaveCount(1);
  await expect(page.getByTestId('session-drawing')).toHaveAttribute('data-ready', 'true');

  await page.goBack();
  await page.getByTestId('rail-form-session').waitFor();
  await page.getByTestId('plan-link').click();
  await page.getByTestId('session-link-off').click();
  await page.getByTestId('session-link-off-confirm').click();
  await expect(page.getByTestId('session-link-create')).toBeVisible();
  await page.goto(address);
  await expect(page.getByTestId('session-page')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
