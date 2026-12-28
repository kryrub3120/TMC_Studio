import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-language', 'en');
  });
  // As slow as the real server: closing the sign-in window in the meantime steps back in
  // history, and that used to cancel the way to Google. An instant answer hides the bug.
  await page.route('https://mock.supabase.co/auth/v1/authorize**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.fulfill({ contentType: 'text/html', body: '<h1>Google</h1>' }).catch(() => {});
  });
});

test('"Continue with Google" leaves for Google', async ({ page, baseURL }) => {
  await page.goto('/board');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.getByRole('button', { name: 'Continue with Google' }).click();

  await expect(page.getByRole('heading', { name: 'Google', exact: true })).toBeVisible();
  const url = new URL(page.url());
  expect(url.searchParams.get('provider')).toBe('google');
  expect(url.searchParams.get('redirect_to')).toBe(new URL('/auth/callback', baseURL).href);
});

test('back from Google gives the sign-in button back', async ({ page }) => {
  // "No content" leaves the page as it is when the browser puts it away: waiting for Google.
  await page.route('https://mock.supabase.co/auth/v1/authorize**', (route) => route.fulfill({ status: 204 }));
  await page.goto('/board');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(page.getByRole('heading', { name: 'Taking you to Google' })).toBeVisible();

  // What the browser sends when it restores a page it kept in memory.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  await expect(page.getByRole('dialog')).toContainText('Signing in with Google was interrupted.');
});

for (const way of ['Cancel', 'Close'] as const) {
  test(`${way} on the way to Google gives the window back`, async ({ page }) => {
    await page.route('https://mock.supabase.co/auth/v1/authorize**', (route) => route.fulfill({ status: 204 }));
    await page.goto('/board');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    await page.getByRole('dialog').getByRole('heading', { name: 'Taking you to Google' }).waitFor();
    await page.getByRole('button', { name: way, exact: true }).click();
    if (way === 'Close') await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  });
}

/** The provider's page stays in history behind the board unless the app steps over it. */
for (const open of [0, 1] as const) {
  test(`back after signing in never lands on Google (${open ? 'after a tap' : 'straight away'})`, async ({ page }) => {
    const user = { id: '11111111-1111-1111-1111-111111111111', email: 'coach@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'google' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
    const token = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ sub: user.id, exp: 4102444800 })).toString('base64url'), 'x'].join('.');
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    await page.route('https://mock.supabase.co/**', async (route) => {
      const url = new URL(route.request().url());
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      if (url.pathname === '/auth/v1/authorize') {
        return route.fulfill({ contentType: 'text/html', body: `<h1>Google</h1><button onclick="location.href='${url.searchParams.get('redirect_to')}?code=abc'">Pick account</button>` });
      }
      if (url.pathname === '/auth/v1/token') return route.fulfill({ headers, json: { access_token: token, refresh_token: 'r', expires_in: 3600, expires_at: 4102444800, token_type: 'bearer', user } });
      if (url.pathname === '/auth/v1/user') return route.fulfill({ headers, json: user });
      const single = (route.request().headers().accept ?? '').includes('object');
      const profile = { id: user.id, email: user.email, subscription_tier: 'free' };
      if (url.pathname.endsWith('/profiles')) return route.fulfill({ headers, json: single ? profile : [profile] });
      return route.fulfill({ headers, json: single ? null : [] });
    });
    const seen: string[] = [];
    page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) seen.push(frame.url()); });

    await page.goto('/');
    await page.goto('/board');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    // The code is exchanged after the step back over Google, so wait for that first.
    const signedIn = page.waitForResponse('**/auth/v1/token**');
    await page.getByRole('button', { name: 'Pick account' }).click();
    await signedIn;
    await expect(page).toHaveURL(/\/board$/);
    await expect(page.locator('.konvajs-content').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toHaveCount(0);
    if (open) {
      await page.mouse.click(5, 300);
      await expect.poll(() => page.evaluate(() => window.history.state?.tmcLayer)).toBeGreaterThan(0);
    }

    seen.length = 0;
    await page.goBack();
    if (open) {
      await expect(page.getByTestId('leave-prompt')).toBeVisible();
      await page.goBack();
    }
    await expect(page).toHaveURL(/:3010\/$/);
    expect(seen.filter((url) => url.includes('supabase'))).toEqual([]);
  });
}
