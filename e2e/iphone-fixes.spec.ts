/**
 * E2E: faults found on an iPhone (27.12.2026).
 */

import { test, expect, devices } from '@playwright/test';
import { clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

test('right after signing in, a Pro coach is not offered Pro while the plan is on its way', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-ios-plan', 'pro');
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tmc-studio-board') ?? 'null')?.steps[0].elements.length))
    .toBe(1);

  // Back from Google with "save the 2.5D film" kept: signed in, but the profile has not arrived.
  await page.evaluate(() => {
    const board = JSON.parse(localStorage.getItem('tmc-studio-board')!);
    localStorage.setItem('tmc-show-intent', JSON.stringify({
      doc: board.createdAt, step: 0, format: 'film25', flat: false, cycle: 'monthly', via: 'login', at: Date.now(),
    }));
  });
  // Runs after the signed-in setup on the next load: the same coach, plan unknown.
  await page.addInitScript(() => {
    const auth = JSON.parse(localStorage.getItem('tmc-auth')!);
    auth.state.isPro = false;
    auth.state.user = { ...auth.state.user, subscription_tier: 'free', planPending: true };
    localStorage.setItem('tmc-auth', JSON.stringify(auth));
  });
  await page.reload();

  await expect(page.getByTestId('show')).toBeVisible();
  await expect(page.getByTestId('show-sheet')).toBeVisible();
  await expect(page.getByTestId('show')).not.toHaveAttribute('data-state', 'loading');
  // Give the wrong offer a chance to appear.
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'account');
  await expect(page.getByTestId('show-buy')).toHaveCount(0);
});

test.describe('phone', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13'];
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

  test('a field takes the keyboard without the page zooming in', async ({ page }) => {
    await useCloudUser(page, 'dev-e2e-ios-zoom', 'pro');
    await openBoard(page);
    await page.getByTestId('project-name').tap();
    // Under 16px iOS zooms the page and leaves it zoomed, cut off on the right.
    await expect(page.getByRole('textbox', { name: 'Nazwa projektu' })).toHaveCSS('font-size', '16px');
  });
});
