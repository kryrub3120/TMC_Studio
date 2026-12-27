import { expect, test, type Page } from '@playwright/test';

const rondo = 'http://127.0.0.1:4273/pl/ronda/premium-test/';
const throwin = 'http://127.0.0.1:4274/pl/auty/premium-test/';
const pricing = 'http://127.0.0.1:4273/pl/premium/';
const checkout = 'https://tmcstudio.app/.netlify/functions/create-checkout';
const choose = { name: 'Wybierz', exact: true };

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  // Vite dev serves an empty shell. Supply only the public prerender payload.
  await page.route('**/premium-test/**', async route => {
    const response = await route.fetch();
    const isRondo = route.request().url().startsWith(rondo);
    const data = {
      id: isRondo ? 'rondo' : 'throwin', library: isRondo ? 'rondo' : 'throwin',
      code: isRondo ? 'R-999' : 'A-999', access: 'premium', ages: [], extraGoals: [],
      details: {}, labels: {}, related: [], slugs: { pl: 'premium-test' }, full: null,
      text: { title: 'Premium', slug: 'premium-test', summary: 'Zajawka', tags: [] },
    };
    const payload = JSON.stringify({ name: 'drill', data });
    const body = (await response.text()).replace('</head>', `<script type="application/json" id="site-page">${payload}</script></head>`);
    await route.fulfill({ response, body });
  });
});

async function signIn(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('sb-mock-auth-token', JSON.stringify({
      access_token: 'mock-token', refresh_token: 'mock-refresh', expires_at: Date.now() / 1000 + 3600,
      user: { id: 'coach', email: 'coach@example.org' },
    }));
  });
}

test('guest returns to localized pricing after login', async ({ page }) => {
  for (const url of [rondo, pricing]) {
    await page.goto(url);
    await page.getByRole('link', choose).first().click();
    await expect(page).toHaveURL('http://127.0.0.1:4273/pl/login?next=%2Fpl%2Fpremium%2F');
  }
});

for (const [product, start, cycle] of [
  ['rondo_premium', rondo, 'monthly'],
  ['throwin_premium', throwin, 'monthly'],
  ['pass', pricing, 'yearly'],
] as const) {
  test(`${product} unlocks only the purchased libraries after a delayed webhook`, async ({ page }) => {
    await signIn(page);
    // Google's script is replaced by nothing; every event the page asks to send is reported here.
    const events: string[] = [];
    await page.exposeFunction('gaSeen', (name: string) => { events.push(name); });
    await page.addInitScript(() => {
      const layer: unknown[] = [];
      layer.push = (...items: IArguments[]) => {
        for (const item of items) if (item[0] === 'event') void (window as unknown as { gaSeen: (name: string) => void }).gaSeen(item[1]);
        return Array.prototype.push.apply(layer, items);
      };
      (window as unknown as { dataLayer: unknown[] }).dataLayer = layer;
    });
    await page.route('https://www.googletagmanager.com/**', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
    let purchased = '';
    let reads = 0;
    let successUrl = '';
    await page.route(checkout, async route => {
      const request = route.request();
      expect(request.headers().authorization).toBe('Bearer mock-token');
      const body = request.postDataJSON();
      successUrl = start + '?checkout=success&product=' + product;
      expect(body).toEqual({ product, cycle, locale: 'pl', successUrl, cancelUrl: start });
      purchased = body.product;
      await route.fulfill({ json: { url: 'https://checkout.stripe.com/test' } });
    });
    await page.route('https://checkout.stripe.com/test', route =>
      route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(successUrl)})</script>` }));
    await page.route('https://mock.supabase.co/rest/v1/**', async route => {
      const url = new URL(route.request().url());
      const table = url.pathname.split('/').pop();
      if (table === 'profiles') return route.fulfill({ json: { subscription_tier: 'free' } });
      if (table === 'entitlements') {
        reads++;
        return route.fulfill({ json: reads < 2 ? [] : [{ product: purchased, status: 'trialing' }] });
      }
      if (table === 'drill_contents') {
        expect(route.request().headers().authorization).toBe('Bearer mock-token');
        const library = url.searchParams.get('drill_id')?.slice(3);
        const allowed = reads >= 2 && (purchased === 'pass' || purchased === library + '_premium');
        const content = { setup: 'Setup', description: 'Protected ' + library, steps: [], roles: [], coaching_points: [],
          mistakes: [], easier: [], harder: [], variants: [] };
        return route.fulfill({ json: allowed ? [content] : [] });
      }
      return route.fulfill({ json: [] });
    });
    await page.goto(start);
    const accept = page.getByRole('button', { name: 'Akceptuję', exact: true });
    await expect(accept).toBeVisible();
    expect(events).toEqual([]);
    await accept.click();
    await expect.poll(() => events.includes('page_view')).toBe(true);
    if (product === 'pass') {
      await page.getByText('Rocznie', { exact: true }).click();
      await page.locator('article').filter({ hasText: 'Tactics Made Clear Pass' }).getByRole('button', choose).click();
    } else {
      await page.getByRole('button', choose).click();
    }
    await expect(page.getByText(/Sprawdzamy dostęp/)).toBeVisible();
    await expect(page.getByText(/Premium aktywne/)).toBeVisible({ timeout: 10000 });
    expect(events.filter(name => name === 'checkout_started')).toHaveLength(1);
    const cards = [[rondo, 'rondo'], [throwin, 'throwin']];
    if (start === throwin) cards.reverse();
    for (const [url, library] of cards) {
      if (url !== start) await page.goto(url);
      const full = page.getByText('Protected ' + library, { exact: true });
      if (product === 'pass' || product === library + '_premium') {
        await expect(full).toBeVisible();
      } else {
        await expect(page.getByRole('button', choose)).toBeEnabled();
        await expect(full).toHaveCount(0);
      }
    }
  });
}

test('a success URL alone cannot confirm Premium and polling stops after 30 seconds', async ({ page }) => {
  await signIn(page);
  await page.clock.install();
  let reads = 0;
  await page.route('https://mock.supabase.co/rest/v1/**', route => {
    if (route.request().url().includes('/entitlements?')) {
      reads++;
      return route.fulfill({ json: [{ product: 'throwin_premium', status: 'active' }] });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto(rondo + '?checkout=success');
  await expect(page.getByText(/Sprawdzamy dostęp/)).toBeVisible();
  await expect.poll(() => reads).toBeGreaterThan(0);
  await page.clock.fastForward(31000);
  await expect(page.getByText(/Odśwież stronę/)).toBeVisible();
  await expect(page.getByText(/Premium aktywne/)).toHaveCount(0);
  await expect(page.getByRole('button', choose)).toBeEnabled();
  const stopped = reads;
  await page.clock.fastForward(10000);
  expect(reads).toBe(stopped);
});

test('sibling offer sends its own product and rejects a non-Stripe redirect', async ({ page }) => {
  await signIn(page);
  await page.route('https://mock.supabase.co/rest/v1/**', route => route.fulfill({ json: [] }));
  await page.route(checkout, route => {
    expect(route.request().postDataJSON()).toMatchObject({ product: 'throwin_premium', cycle: 'monthly' });
    return route.fulfill({ json: { url: 'https://checkout.stripe.com.example.org/' } });
  });
  await page.goto(pricing);
  const card = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Throwinpedia Premium' }) });
  await card.getByRole('button', choose).click();
  await expect(card.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(pricing);
});
