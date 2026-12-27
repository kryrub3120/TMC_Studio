/**
 * E2E: the print window of a session plan. A board that was not in the cloud
 * yet goes into the plan under its real id, and what is written about it later
 * reaches the pages.
 */
import { test, expect } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1366, height: 768 } });

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAX+XDSwAAAABJRU5ErkJggg==', 'base64');

test('layouts, logo and what is typed after the exercise was added', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await useCloudUser(page, 'dev-e2e-session-print');
  await openBoard(page, 'default');
  await page.getByTestId('rail-exercise').click();
  await page.getByTestId('library-describe').click();
  await page.getByTestId('rail-add-plan').click();
  // The session opens asking for its name and day; back to the plan.
  await page.getByTestId('coaching-popover').getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.getByTestId('plan-item').first()).toBeVisible();
  // Written only now, after the exercise is in the plan.
  await page.getByTestId('rail-exercise').click();
  await page.getByTestId('library-describe').click();
  await page.getByTestId('coaching-more').click();
  const panel = page.getByTestId('coaching-panel');
  await panel.getByRole('button', { name: '+ Progresja / regresja' }).click();
  await panel.locator('textarea').first().fill('Dwa kontakty po zmianie strony');
  await panel.getByRole('button', { name: 'Zamknij' }).click();
  // Added a second time, which also brings the plan back: both entries must say it.
  await page.getByTestId('rail-add-plan').click();
  // The session opens asking for its name and day; back to the plan.
  await page.getByTestId('coaching-popover').getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.getByTestId('plan-item')).toHaveCount(2);

  await page.getByTestId('rail-pdf').click();
  const window = page.getByTestId('session-pdf');
  await expect(window.getByTestId('pdf-page')).toHaveCount(1);
  await window.getByTestId('pdf-layout-full').click();
  await expect(window.getByTestId('pdf-page').locator('text', { hasText: 'Dwa kontakty' })).toHaveCount(2);
  await window.getByTestId('pdf-layout-minimal').click();
  await expect(window.getByTestId('pdf-page').first()).not.toContainText('Dwa kontakty');

  await window.getByTestId('pdf-logo-input').setInputFiles({ name: 'herb.png', mimeType: 'image/png', buffer: PNG });
  await expect(window.getByRole('button', { name: 'Logo', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await window.getByTestId('pdf-logo-input').setInputFiles({ name: 'plik.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  await expect(window.getByTestId('pdf-info')).toContainText('To nie jest obraz');

  await window.getByTestId('pdf-layout-sheet').click();
  await page.screenshot({ path: testInfo.outputPath('print-window.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(window.getByTestId('pdf-save')).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('print-window-phone.png') });
});
