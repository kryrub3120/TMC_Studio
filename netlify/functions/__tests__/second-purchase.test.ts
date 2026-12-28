/**
 * create-checkout refuses a second TMC Studio subscription for a plan already paid for.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  sessionsCreate: vi.fn(),
  subscriptionsList: vi.fn(),
  getUser: vi.fn(),
  customerId: 'cus_1' as string | null,
  portalCreate: vi.fn(),
  configurationsList: vi.fn(),
  configurationsCreate: vi.fn(),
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
    return {
      checkout: { sessions: { create: mocks.sessionsCreate } },
      subscriptions: { list: mocks.subscriptionsList },
      prices: { retrieve: async (id: string) => ({ product: CONTENT_PRICE_DETAILS[id] ? 'prod_pass' : 'prod_team' }) },
      billingPortal: {
        sessions: { create: mocks.portalCreate },
        configurations: { list: mocks.configurationsList, create: mocks.configurationsCreate },
      },
    };
  });
  (MockStripe as unknown as { errors: unknown }).errors = { StripeError };
  return { default: MockStripe };
});

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: mocks.getUser },
    from: () => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        single: async () => ({ data: { stripe_customer_id: mocks.customerId }, error: null }),
        then: (resolve: (value: unknown) => void) => resolve({ data: mocks.entitlements, error: null }),
      };
      return chain;
    },
  })),
}));

import Stripe from 'stripe';
import { CONTENT_PRICE_DETAILS, getContentPriceId } from '../_contentStripeConfig';
import { LEGACY_STRIPE_PRICES, STRIPE_PRICES } from '../_stripeConfig';
import { handler } from '../create-checkout';

CONTENT_PRICE_DETAILS.price_test_pass = { product: 'pass', cycle: 'monthly' };
CONTENT_PRICE_DETAILS.price_test_rondo = { product: 'rondo_premium', cycle: 'monthly' };

let ip = 0;
async function buy(priceId: string, locale = 'pl', passConfirmed?: boolean) {
  const response = await handler({
    httpMethod: 'POST',
    headers: { origin: 'https://tmcstudio.app', authorization: 'Bearer token', 'x-forwarded-for': `10.2.${++ip}.1` },
    body: JSON.stringify({ priceId, locale, passConfirmed, successUrl: '/board?checkout=success', cancelUrl: '/board?checkout=cancelled' }),
  } as never, {} as never) as { statusCode: number; body: string };
  return { status: response.statusCode, ...JSON.parse(response.body) };
}

const has = (price: string, status = 'active') =>
  mocks.subscriptionsList.mockResolvedValue({ data: [{ id: 'sub_1', status, items: { data: [{ id: 'si_1', price: { id: price } }] } }] });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.customerId = 'cus_1';
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'user-1', email: 'coach@example.com' } }, error: null });
  mocks.sessionsCreate.mockResolvedValue({ id: 'cs_1', url: 'https://checkout.stripe.com/c/cs_1' });
  mocks.subscriptionsList.mockResolvedValue({ data: [] });
  mocks.entitlements = [];
  mocks.portalCreate.mockResolvedValue({ url: 'https://billing.stripe.com/p/session/x' });
  mocks.configurationsList.mockResolvedValue({ data: [] });
  mocks.configurationsCreate.mockResolvedValue({ id: 'bpc_1' });
});

describe('a second purchase', () => {
  it.each([
    ['Pro, monthly again as yearly', STRIPE_PRICES.pro.monthly, STRIPE_PRICES.pro.yearly, 'active'],
    ['Pro on an old price', LEGACY_STRIPE_PRICES.pro.monthly, STRIPE_PRICES.pro.monthly, 'active'],
    ['Pro in trial', STRIPE_PRICES.pro.monthly, STRIPE_PRICES.pro.monthly, 'trialing'],
    ['Pro with a failed renewal', STRIPE_PRICES.pro.monthly, STRIPE_PRICES.pro.monthly, 'past_due'],
    ['Pro through the Pass', 'price_test_pass', STRIPE_PRICES.pro.monthly, 'active'],
    ['Pro while on Team', STRIPE_PRICES.team.monthly, STRIPE_PRICES.pro.monthly, 'active'],
    ['Team again', STRIPE_PRICES.team.monthly, STRIPE_PRICES.team.yearly, 'active'],
    ['Team while on the replaced Team monthly price', 'price_1U3JadANogcZdSR3opimMNnN', STRIPE_PRICES.team.monthly, 'active'],
  ])('refuses %s', async (_name, owned, wanted, status) => {
    has(owned, status);
    const result = await buy(wanted);
    expect(result).toMatchObject({ status: 409, code: 'already_subscribed' });
    expect(result.error).toContain('nie pobierzemy opłaty drugi raz');
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
  });

  it.each([
    ['Pro again after it ended', STRIPE_PRICES.pro.monthly, STRIPE_PRICES.pro.monthly, 'canceled'],
    ['Pro after a payment that never went through', STRIPE_PRICES.pro.monthly, STRIPE_PRICES.pro.monthly, 'incomplete_expired'],
    ['Pro next to a library subscription', 'price_test_rondo', STRIPE_PRICES.pro.monthly, 'active'],
  ])('allows %s', async (_name, owned, wanted, status) => {
    has(owned, status);
    expect(await buy(wanted)).toMatchObject({ status: 200 });
  });

  it('allows a first purchase without asking Stripe for subscriptions', async () => {
    mocks.customerId = null;
    expect(await buy(STRIPE_PRICES.pro.monthly)).toMatchObject({ status: 200 });
    expect(mocks.subscriptionsList).not.toHaveBeenCalled();
  });

  it('lets a customer left from Test Mode through', async () => {
    mocks.subscriptionsList.mockRejectedValue(Object.assign(new (Stripe.errors.StripeError as unknown as typeof Error)('No such customer'), { code: 'resource_missing', param: 'customer' }));
    expect(await buy(STRIPE_PRICES.pro.monthly)).toMatchObject({ status: 200 });
  });

  it('does not sell when Stripe cannot say what is already paid for', async () => {
    mocks.subscriptionsList.mockRejectedValue(new Error('network'));
    expect(await buy(STRIPE_PRICES.pro.monthly)).toMatchObject({ status: 500 });
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
  });
});

describe('Team next to a Pass', () => {
  const paysFor = (...subscriptions: Array<[price: string, currency: string, status?: string]>) =>
    mocks.subscriptionsList.mockResolvedValue({ data: subscriptions.map(([price, currency, status = 'active'], i) => (
      { id: `sub_${i}`, status, currency, items: { data: [{ id: `si_${i}`, price: { id: price } }] } })) });

  it.each(['active', 'trialing', 'past_due'])('asks for confirmation first (%s Pass)', async (status) => {
    paysFor(['price_test_pass', 'eur', status]);
    expect(await buy(STRIPE_PRICES.team.yearly, 'es')).toMatchObject({ status: 409, code: 'pass_held', currency: 'eur', passCycle: 'monthly' });
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
  });

  it('asks before changing a Pro plan that sits next to the Pass', async () => {
    paysFor(['price_test_pass', 'pln'], [STRIPE_PRICES.pro.monthly, 'pln']);
    expect(await buy(STRIPE_PRICES.team.monthly)).toMatchObject({ status: 409, code: 'pass_held' });
    expect(mocks.portalCreate).not.toHaveBeenCalled();
    expect(await buy(STRIPE_PRICES.team.monthly, 'pl', true)).toMatchObject({ status: 200 });
    expect(mocks.portalCreate).toHaveBeenCalled();
  });

  it.each([
    ['pln', 'en'],
    ['eur', 'en'],
    ['usd', 'es'],
  ])('sells Team in the Pass currency (%s, app in %s) once confirmed', async (currency, locale) => {
    paysFor(['price_test_pass', currency]);
    expect(await buy(STRIPE_PRICES.team.monthly, locale, true)).toMatchObject({ status: 200 });
    expect(mocks.sessionsCreate.mock.calls[0][0]).toMatchObject({ currency, metadata: expect.objectContaining({ checkout_currency: currency }) });
  });
});

describe('the currency of a first purchase', () => {
  it.each([
    ['Team', STRIPE_PRICES.team.monthly, 'es', 'eur'],
    ['Team', STRIPE_PRICES.team.yearly, 'es', 'eur'],
    ['Team', STRIPE_PRICES.team.monthly, 'en', 'usd'],
    ['Team', STRIPE_PRICES.team.monthly, 'pl', 'pln'],
    ['Pro', STRIPE_PRICES.pro.monthly, 'es', 'eur'],
    ['Pro', STRIPE_PRICES.pro.yearly, 'es', 'eur'],
    ['Pro', STRIPE_PRICES.pro.monthly, 'en', 'usd'],
  ])('%s %s in %s is %s', async (_name, price, locale, currency) => {
    mocks.customerId = null;
    await buy(price, locale);
    expect(mocks.sessionsCreate.mock.calls[0][0].currency).toBe(currency);
  });
});

/** A content-site purchase sends absolute URLs on its own domain. */
async function buyPass() {
  const response = await handler({
    httpMethod: 'POST',
    headers: { origin: 'https://tacticsmadeclear.store', authorization: 'Bearer token', 'x-forwarded-for': `10.3.${++ip}.1` },
    body: JSON.stringify({ product: 'pass', cycle: 'monthly', locale: 'pl', successUrl: 'https://tacticsmadeclear.store/pl/premium?checkout=success&product=pass', cancelUrl: 'https://tacticsmadeclear.store/pl/premium' }),
  } as never, {} as never) as { statusCode: number; body: string };
  return { status: response.statusCode, ...JSON.parse(response.body) };
}

describe('a Pro subscriber moving up', () => {
  it.each([
    ['Team, monthly', STRIPE_PRICES.pro.monthly, STRIPE_PRICES.team.monthly, 'active'],
    ['Team, yearly from an old price', LEGACY_STRIPE_PRICES.pro.monthly, STRIPE_PRICES.team.yearly, 'trialing'],
  ])('changes the subscription for %s', async (_name, owned, wanted, status) => {
    has(owned, status);
    expect(await buy(wanted)).toMatchObject({ status: 200, url: 'https://billing.stripe.com/p/session/x' });
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
    expect(mocks.portalCreate).toHaveBeenCalledWith(expect.objectContaining({
      customer: 'cus_1',
      configuration: 'bpc_1',
      return_url: 'https://tmcstudio.app/board?checkout=cancelled',
      flow_data: {
        type: 'subscription_update_confirm',
        after_completion: { type: 'redirect', redirect: { return_url: 'https://tmcstudio.app/board?checkout=success&plan=team' } },
        subscription_update_confirm: { subscription: 'sub_1', items: [{ id: 'si_1', price: wanted, quantity: 1 }] },
      },
    }));
    expect(mocks.configurationsCreate).toHaveBeenCalledWith(expect.objectContaining({
      features: expect.objectContaining({ subscription_update: expect.objectContaining({ proration_behavior: 'always_invoice' }) }),
    }));
  });

  it('changes the subscription for the Pass', async () => {
    has(STRIPE_PRICES.pro.yearly);
    expect(await buyPass()).toMatchObject({ status: 200, url: 'https://billing.stripe.com/p/session/x' });
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
    expect(mocks.portalCreate.mock.calls[0][0].flow_data.subscription_update_confirm.items[0].price).toBe(getContentPriceId('pass', 'monthly'));
  });

  it.each([
    ['a library Premium', 'price_test_rondo', 'active'],
    ['a library Premium in its trial', 'price_test_rondo', 'trialing'],
  ])('changes %s to the Pass', async (_name, owned, status) => {
    has(owned, status);
    expect(await buyPass()).toMatchObject({ status: 200, url: 'https://billing.stripe.com/p/session/x' });
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
    expect(mocks.configurationsCreate.mock.calls[0][0].features.subscription_update.trial_update_behavior).toBe('continue_trial');
  });

  it('changes Pro first when a library is paid for too', async () => {
    mocks.subscriptionsList.mockResolvedValue({ data: [
      { id: 'sub_rondo', status: 'active', items: { data: [{ id: 'si_r', price: { id: 'price_test_rondo' } }] } },
      { id: 'sub_pro', status: 'active', items: { data: [{ id: 'si_p', price: { id: STRIPE_PRICES.pro.monthly } }] } },
    ] });
    await buyPass();
    expect(mocks.portalCreate.mock.calls[0][0].flow_data.subscription_update_confirm.subscription).toBe('sub_pro');
  });

  it('sells the Pass as before to a coach who pays for nothing', async () => {
    expect(await buyPass()).toMatchObject({ status: 200 });
    expect(mocks.portalCreate).not.toHaveBeenCalled();
  });

  it('reuses the plan-change page settings', async () => {
    has(STRIPE_PRICES.pro.monthly);
    await buy(STRIPE_PRICES.team.monthly);
    mocks.configurationsList.mockResolvedValue({ data: [{ id: 'bpc_old', metadata: mocks.configurationsCreate.mock.calls[0][0].metadata }] });
    mocks.configurationsCreate.mockClear();
    await buy(STRIPE_PRICES.team.monthly);
    expect(mocks.configurationsCreate).not.toHaveBeenCalled();
    expect(mocks.portalCreate.mock.calls[1][0].configuration).toBe('bpc_old');
  });

  it('asks for a failed payment first, and sells nothing', async () => {
    has(STRIPE_PRICES.pro.monthly, 'past_due');
    expect(await buy(STRIPE_PRICES.team.monthly)).toMatchObject({ status: 409, code: 'payment_due' });
    expect(mocks.sessionsCreate).not.toHaveBeenCalled();
    expect(mocks.portalCreate).not.toHaveBeenCalled();
  });
});
