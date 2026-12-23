import type { Page } from '@playwright/test';

/** The tour no longer opens by itself: start it the way a coach does, from Help. */
export async function startTour(page: Page) {
  await page.getByTestId('topbar-user-button').click();
  await page.getByTestId('settings-section-pomoc').click();
  await page.locator('[data-tour="settings-modal"]').getByRole('button', { name: /^(Samouczek|Tutorial)$/ }).click();
}
