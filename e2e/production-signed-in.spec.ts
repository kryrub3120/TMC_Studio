import { test, expect, type Page } from '@playwright/test';
import type { LibraryIndex } from '../packages/site-kit/src/library';
import { pathForRoute } from '../packages/site-kit/src/route-map';

const { SMOKE_TEST_EMAIL: email, SMOKE_TEST_PASSWORD: password, SUPABASE_ANON_KEY: apikey } = process.env;
const project = 'pgacjczecyfnwsaadyvj';
const api = 'https://' + project + '.supabase.co';
const rondo = 'https://rondopedia.com';
const auty = 'https://throwinpedia.com';

test.skip(!email || !password || !apikey, 'Requires smoke account credentials and the public Supabase key');
test.use({ trace: 'off', screenshot: 'off', video: 'off' });

async function signedIn(page: Page, origin: string) {
  const response = await fetch(api + '/auth/v1/token?grant_type=password', {
    method: 'POST', redirect: 'error',
    headers: { apikey: apikey!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('Smoke sign-in failed (HTTP ' + response.status + ')');
  const session = await response.json();
  if (!session.user?.id || session.user.email !== email || !session.access_token) {
    throw new Error('Unexpected smoke session');
  }
  await page.addInitScript(({ origin, key, value }) => {
    if (location.origin !== origin || window !== window.top) return;
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false }));
  }, { origin, key: 'sb-' + project + '-auth-token', value: JSON.stringify(session) });
  await page.goto(origin + '/account');
  await expect(page.locator('a[href="#saved"]')).toHaveAttribute('aria-current', 'location');
  return { userId: session.user.id as string, headers: { apikey: apikey!, Authorization: 'Bearer ' + session.access_token } };
}

test('Rondopedia: save a free drill, find it in the account and remove it', async ({ page, request }) => {
  const index = await request.get(rondo + '/data/index.en.json');
  expect(index.ok()).toBe(true);
  const { drills }: LibraryIndex = await index.json();
  const free = drills.filter(d => d.access === 'free');
  const drill = free.find(d => d.code === 'R-901') ?? free[0];
  if (!drill) throw new Error('No free rondo available');
  const path = pathForRoute('en', { name: 'rondo', slug: drill.slug });
  const { userId, headers } = await signedIn(page, rondo);
  await page.goto(rondo + path);
  const save = page.locator('.kit-drill-controls button[aria-pressed][aria-label]:visible').first();
  await expect(save).toBeEnabled();
  // Never remove a favourite already present before this run.
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  const query = new URLSearchParams({ user_id: 'eq.' + userId, drill_id: 'eq.' + drill.id });
  const url = api + '/rest/v1/saved_drills?' + query;
  const before = await fetch(url, { headers });
  expect(before.ok).toBe(true);
  expect(await before.json()).toHaveLength(0);
  const row = page.getByRole('listitem').filter({ has: page.locator('a[href="' + path + '"]') });
  try {
    await save.click();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    await page.goto(rondo + '/account');
    await expect(row.getByRole('heading', { name: drill.title, exact: true })).toBeVisible();
    await row.getByRole('button').click();
    await expect(row).toHaveCount(0);
  } finally {
    const check = await fetch(url, { headers });
    expect(check.ok).toBe(true);
    if ((await check.json()).length) {
      const cleanup = await fetch(url, { headers, method: 'DELETE' });
      expect(cleanup.ok).toBe(true);
      throw new Error('Saved drill required fallback cleanup');
    }
  }
});

test('Throwinpedia: the Free account opens the match plan with a quota', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  await signedIn(page, auty);
  await page.locator('a[href="/account/match-plans/new"]').first().click();
  await expect(page).toHaveURL(auty + '/account/match-plans/new');
  const counter = page.getByRole('meter', { name: /^[0-3] of 3 plans$/ });
  await expect(counter).toBeVisible();
  await expect(counter).toHaveAttribute('max', '3');
  await expect(counter).toHaveAccessibleName((await counter.getAttribute('value')) + ' of 3 plans');
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(errors).toHaveLength(0);
});
