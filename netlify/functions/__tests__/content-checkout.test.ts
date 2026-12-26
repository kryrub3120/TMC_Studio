/**
 * create-checkout for content-library products (task C6-2):
 * { product, cycle } → configured price, 7-day trial once per product,
 * refusal when access already exists, content-site origins allowed.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  sessionsCreate: vi.fn(),
  getUser: vi.fn(),
  entitlements: [] as Array<{ product: string; status: string }>,
}));

vi.hoisted(() => {
  process.env.SUPABASE_URL = 'https://test.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'test-anon-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
  process.env.STRIPE_SECRET_KEY = 'sk_test_mock';
});

vi.mock('stripe', () => {
  class StripeError extends Error {}
  const MockStripe = vi.fn(function () {
    return { checkout: { sessions: { create: mocks.sessionsCreate } } };
  });
  (MockStripe as unknown as { errors: unknown }).errors = { StripeError };
  return { default: MockStripe };
});

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: mocks.getUser },
    from: (table: string) => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        single: async () => ({ data: { stripe_customer_id: null }, error: null }),
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve(
            table === 'entitlements' ? { data: mocks.entitlements, error: null } : { data: null, error: null },
          ).then(resolve),
      };
      return chain;
    },
  })),
}));

import { CONTENT_PRICE_DETAILS } from '../_contentStripeConfig';
import { handler } from '../create-checkout';

// Replace the configured prices with fixed fakes, so the tests do not depend on real Stripe IDs.
for (const key of Object.keys(CONTENT_PRICE_DETAILS)) delete CONTENT_PRICE_DETAILS[key];
Object.assign(CONTENT_PRICE_DETAILS, {
  price_test_rondo_month: { product: 'rondo_premium', cycle: 'monthly' },
  price_test_rondo_year: { product: 'rondo_premium', cycle: 'yearly' },
  price_test_defence_month: { product: 'defence_premium', cycle: 'monthly' },
  price_test_defence_year: { product: 'defence_premium', cycle: 'yearly' },
  price_test_pass_month: { product: 'pass', cycle: 'monthly' },
});

let ip = 0;
function request(body: Record<string, unknown>, origin = 'https://rondopedia.com') {
  return handler({
    httpMethod: 'POST',
    headers: { origin, authorization: 'Bearer token', 'x-forwarded-for': `10.1.${++ip}.1` },
    body: JSON.stringify({
      successUrl: 'https://rondopedia.com/pl/welcome?product=rondo_premium',
      cancelUrl: 'https://rondopedia.com/pl/premium/',
      locale: 'pl',
      ...body,
    }),
  } as never, {} as never) as Promise<{ statusCode: number; body: string; headers: Record<string, string> }>;
}

const sessionParams = () => mocks.sessionsCreate.mock.calls[0][0];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.entitlements = [];
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'user-1', email: 'coach@example.com' } }, error: null });
  mocks.sessionsCreate.mockResolvedValue({ id: 'cs_1', url: 'https://checkout.stripe.com/c/cs_1' });
});

describe('content checkout', () => {
  it('first purchase: configured price, 7-day trial, metadata, content origin allowed', async () => {
    const res = await request({ product: 'rondo_premium', cycle: 'yearly' });

    expect(res.statusCode).toBe(200);
    expect(res.headers['Access-Control-Allow-Origin']).toBe('https://rondopedia.com');
    expect(sessionParams()).toMatchObject({
      mode: 'subscription',
      currency: 'pln',
      line_items: [{ price: 'price_test_rondo_year', quantity: 1 }],
      client_reference_id: 'user-1',
      success_url: 'https://rondopedia.com/pl/welcome?product=rondo_premium',
      subscription_data: { trial_period_days: 7, metadata: { product: 'rondo_premium', source: 'content-site' } },
    });
  });

  it('second trial for the same product is refused (checkout without trial)', async () => {
    mocks.entitlements = [{ product: 'rondo_premium', status: 'canceled' }];

    const res = await request({ product: 'rondo_premium', cycle: 'monthly' });

    expect(res.statusCode).toBe(200);
    expect(sessionParams().subscription_data.trial_period_days).toBeUndefined();
  });

  it('a past Pass does not use up the library trial', async () => {
    mocks.entitlements = [{ product: 'pass', status: 'canceled' }];

    await request({ product: 'rondo_premium', cycle: 'monthly' });

    expect(sessionParams().subscription_data.trial_period_days).toBe(7);
  });

  it('refuses a library when an active Pass already covers it', async () => {
    mocks.entitlements = [{ product: 'pass', status: 'active' }];

    const res = await request({ product: 'rondo_premium', cycle: 'monthly' });

    expect(res.statusCode).toBe(409);
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
  });

  it('uses EUR for Spanish and USD for English', async () => {
    await request({ product: 'pass', cycle: 'monthly', locale: 'es' });
    await request({ product: 'pass', cycle: 'monthly', locale: 'en' });

    expect(mocks.sessionsCreate.mock.calls.map((c) => c[0].currency)).toEqual(['eur', 'usd']);
  });

  it('rejects unknown products, cycles and unconfigured prices', async () => {
    expect((await request({ product: 'gold', cycle: 'monthly' })).statusCode).toBe(400);
    expect((await request({ product: 'rondo_premium', cycle: 'weekly' })).statusCode).toBe(400);
    const notYet = await request({ product: 'throwin_premium', cycle: 'monthly' });
    expect(notYet.statusCode).toBe(400);
    expect(JSON.parse(notYet.body).error).toBe('Product not available yet');
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
  });

  it('rejects a success URL on a foreign origin', async () => {
    const res = await request({ product: 'rondo_premium', cycle: 'monthly', successUrl: 'https://evil.example/welcome' });

    expect(res.statusCode).toBe(400);
  });

  it('requires absolute success and cancel URLs on a content site', async () => {
    expect((await request({ product: 'rondo_premium', cycle: 'monthly', successUrl: '/pl/welcome' })).statusCode).toBe(400);
    expect((await request({ product: 'rondo_premium', cycle: 'monthly', cancelUrl: 'https://tmcstudio.app/pricing' })).statusCode).toBe(400);
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
  });

  it('asks for consent to the Tactics Made Clear Terms in the checkout language', async () => {
    await request({ product: 'rondo_premium', cycle: 'monthly' });
    await request({ product: 'pass', cycle: 'monthly', locale: 'es' });

    const [pl, es] = mocks.sessionsCreate.mock.calls.map((c) => c[0]);
    expect(pl.consent_collection).toEqual({ terms_of_service: 'required' });
    expect(pl.custom_text.terms_of_service_acceptance.message).toContain('https://tacticsmadeclear.store/pl/prawne/regulamin/');
    expect(pl.custom_text.terms_of_service_acceptance.message).not.toContain('tmcstudio.app');
    expect(es.custom_text.terms_of_service_acceptance.message).toContain('https://tacticsmadeclear.store/es/legal/terms/');
    expect(pl.metadata.terms_consent_version).toBe('2026-12-26');
  });

  it('refuses an origin that is not ours', async () => {
    const res = await request({ product: 'rondo_premium', cycle: 'monthly' }, 'https://evil.example');

    expect(res.statusCode).toBe(403);
  });

  it('a content-library price ID cannot be bought through the TMC priceId path', async () => {
    const res = await request({ priceId: 'price_test_rondo_month' });

    expect(res.statusCode).toBe(400);
  });
});

it.each(['monthly', 'yearly'])('sells only the selected Defensopedia cycle (%s) and respects Pass', async cycle => {
  const origin = 'https://defensopedia.com';
  const body = { product: 'defence_premium', cycle, successUrl: origin + '/pl/premium/?checkout=success', cancelUrl: origin + '/pl/premium/' };
  expect((await request(body, origin)).statusCode).toBe(200);
  expect(sessionParams().line_items[0].price).toBe(cycle === 'monthly' ? 'price_test_defence_month' : 'price_test_defence_year');
  expect(sessionParams().subscription_data.metadata.product).toBe('defence_premium');
  for (const product of ['pass', 'defence_premium']) {
    mocks.entitlements = [{ product, status: 'active' }];
    expect((await request(body, origin)).statusCode).toBe(409);
  }
  expect(mocks.sessionsCreate).toHaveBeenCalledTimes(1);
});

describe('UK sales block', () => {
  const from = (headers: Record<string, string>) => handler({
    httpMethod: 'POST',
    headers: { origin: 'https://rondopedia.com', authorization: 'Bearer token', 'x-forwarded-for': `10.2.${++ip}.1`, ...headers },
    body: JSON.stringify({
      product: 'rondo_premium', cycle: 'monthly', locale: 'pl',
      successUrl: 'https://rondopedia.com/pl/welcome', cancelUrl: 'https://rondopedia.com/pl/premium/',
    }),
  } as never, {} as never) as Promise<{ statusCode: number; body: string }>;

  it.each([
    ['x-country', { 'x-country': 'GB' }],
    ['x-nf-geo', { 'x-nf-geo': Buffer.from(JSON.stringify({ country: { code: 'GB' } })).toString('base64') }],
  ])('refuses a UK visitor (%s)', async (_name, headers) => {
    const res = await from(headers as Record<string, string>);
    expect(res.statusCode).toBe(403);
    expect(JSON.parse(res.body).code).toBe('country_unavailable');
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
  });

  it('lets other countries through', async () => {
    mocks.sessionsCreate.mockResolvedValue({ id: 'cs_1', url: 'https://checkout.stripe.com/x' });
    expect((await from({ 'x-country': 'PL' })).statusCode).toBe(200);
  });
});
