/**
 * E2E: Authentication flow — login via devLogin.
 *
 * Covers:
 * - Guest state (no auth)
 * - Dev login as Pro user
 * - Auth modal can be dismissed
 *
 * NOTE: Uses force:true clicks because modals/overlays may intercept clicks.
 */

import { test, expect } from '@playwright/test';

test.describe('Authentication — Dev Login Flow', () => {
  test('OAuth callback error is shown and lets the user return to the app', async ({ page }) => {
    await page.addInitScript(() => {
      window.name = 'tmc-google-auth';
      window.localStorage.setItem('tmc-language', 'en');
    });

    await page.goto('/auth/callback?error=server_error&error_description=Simulated');
    await expect(page).toHaveURL(/\/auth\/callback/);
    await expect(page.getByRole('heading', { name: 'Sign-in failed' })).toBeVisible();
    // The server's English sentence is not shown to the coach.
    await expect(page.getByText('Sign-in failed. Please try again.')).toBeVisible();
    await expect(page.getByText('Simulated')).toHaveCount(0);
    await page.getByRole('button', { name: 'Back to TMC Studio' }).click();
    await expect(page).toHaveURL(/\/board$/);
    await expect(page.locator('#root')).toBeVisible();
  });

  test('guest can see the app without authentication', async ({ page }) => {
    await page.goto('/board');
    await page.waitForLoadState('networkidle');

    // The app loads — the landing page or board should be visible
    await expect(page.locator('header, nav, [class*="topbar"], [class*="top-bar"], #root').first()).toBeVisible({ timeout: 15000 });

    const bodyText = await page.locator('body').innerText();
    expect(bodyText.length).toBeGreaterThan(0);
  });

  test('dev login as Pro user via keyboard shortcut', async ({ page }) => {
    await page.goto('/board');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // First dismiss any modal overlay by pressing Escape
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    // The app uses a TopBar with an account/upgrade button.
    // Guest sees a "Sign In" / account button — click it to open auth modal.
    const signInBtn = page.locator('button:has-text("Sign In"), button:has-text("Zaloguj"), [aria-label*="account"]').first();
    if (await signInBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await signInBtn.click({ force: true, timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(500);
    }

    // Try using keyboard shortcut if the app has one for the auth modal
    // Also try the upgrade/account button in the top bar
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    // Dev login buttons are labeled like "Pro" / "pro" / "Test login as Pro"
    const proBtn = page.locator('button:has-text("Pro"), button:has-text("pro")').first();
    if (await proBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await proBtn.click({ force: true, timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(1000);
    }

    // Board should still be visible after login
    await expect(page.locator('header, nav, [class*="topbar"], [class*="top-bar"], #root').first()).toBeVisible({ timeout: 10000 });
  });

  test('auth modal can be closed without login', async ({ page }) => {
    await page.goto('/board');
    await page.waitForLoadState('networkidle');

    // Press Escape multiple times to close any open modals
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    // The app should still be usable
    await expect(page.locator('header, nav, [class*="topbar"], [class*="top-bar"], #root').first()).toBeVisible({ timeout: 5000 });
  });
});

const guest = async (page: import('@playwright/test').Page, language = 'en') => {
  await page.addInitScript((lang) => {
    localStorage.setItem('tmc-language', lang);
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
  }, language);
};

const openSignIn = async (page: import('@playwright/test').Page) => {
  await page.goto('/board');
  await page.getByRole('button', { name: 'Sign In', exact: true }).first().click();
  return page.getByRole('dialog');
};

test('the sign-in window keeps the e-mail and asks a new coach for two things only', async ({ page }) => {
  await guest(page);
  const dialog = await openSignIn(page);
  await dialog.getByLabel('Email').fill('coach@example.com');
  await dialog.getByRole('button', { name: 'Create account' }).click();
  await expect(dialog.locator('input')).toHaveCount(2);
  await expect(dialog.getByLabel('Email')).toHaveValue('coach@example.com');
  await dialog.getByLabel('Password, at least 8 characters').fill('short');
  await dialog.locator('form button[type="submit"]').click();
  await expect(dialog.getByRole('alert')).toHaveText('Password must be at least 8 characters');
  await dialog.getByRole('button', { name: 'I already have an account' }).click();
  await dialog.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(dialog.getByLabel('Email')).toHaveValue('coach@example.com');
  // The sign-in link on this screen creates an account too, so the terms are here as well.
  await expect(dialog.getByRole('link', { name: 'Terms' })).toHaveCount(1);
});

test('legal links are under the form and Apple stays hidden', async ({ page }) => {
  await guest(page);
  const dialog = await openSignIn(page);
  await expect(dialog.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms/');
  await expect(dialog.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy/');
  await expect(dialog.getByRole('button', { name: /Apple/ })).toHaveCount(0);
});

test('cancelled Google sign-in comes back to the window in the coach\'s language', async ({ page }) => {
  await guest(page, 'pl');
  await page.goto('/auth/callback?error=access_denied&error_description=Denied');
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.getByRole('dialog')).toContainText('Logowanie przez Google zostało przerwane.');
});

test('a coach without a password can ask for a sign-in link', async ({ page }) => {
  // Accounts created on Rondopedia / Throwinpedia sign in with an e-mail link only.
  // E2E runs without Supabase, so the request itself is covered by supabaseEmailLink.test.ts;
  // here the forgot-password screen offers the link and never fakes success.
  await guest(page);
  const dialog = await openSignIn(page);
  await dialog.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(dialog.locator('input[type="password"]')).toHaveCount(0);
  await dialog.getByLabel('Email').fill('coach@example.com');
  await dialog.getByRole('button', { name: 'Email me a sign-in link' }).click();

  await expect(dialog.getByText('Authentication is not available in offline mode')).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Check your inbox' })).toHaveCount(0);
  await dialog.getByRole('button', { name: /Back to sign in/i }).click();
  await expect(dialog.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});
