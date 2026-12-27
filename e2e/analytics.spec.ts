import { expect, test } from '@playwright/test';

/** Without VITE_GA_ID nothing may reach Google; with it, only after "Accept". */
const google = /googletagmanager\.com|google-analytics\.com/;

test('nothing goes to Google before consent or after a refusal, and the old answer is asked again', async ({ page }) => {
  const calls: string[] = [];
  await page.route(google, (route) => {
    calls.push(route.request().url());
    return route.fulfill({ contentType: 'text/javascript', body: '' });
  });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: true, ts: 'old' }));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/board');
  const banner = page.getByRole('region', { name: 'Cookie consent' });
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('Google Analytics');
  await banner.getByRole('button', { name: 'Reject' }).click();
  await page.reload();
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect(banner).toBeHidden();
  expect(calls).toEqual([]);
});

test('accepting loads Google only when the id is set, with a clean address', async ({ page }) => {
  const calls: string[] = [];
  await page.route(google, (route) => {
    calls.push(route.request().url());
    return route.fulfill({ contentType: 'text/javascript', body: '' });
  });
  await page.goto('/board?token=secret');
  await page.getByRole('region', { name: 'Cookie consent' }).getByRole('button', { name: 'Accept' }).click();
  await expect(page.locator('canvas').first()).toBeVisible();
  if (!process.env.VITE_GA_ID) {
    expect(calls).toEqual([]);
    return;
  }
  await expect.poll(() => calls.length).toBe(1);
  const sent = await page.evaluate(() => JSON.stringify((window as any).dataLayer.map((a: IArguments) => Array.from(a))));
  expect(sent).toContain('page_view');
  expect(sent).not.toContain('secret');
});
