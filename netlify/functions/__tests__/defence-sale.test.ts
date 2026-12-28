/** The Defensopedia switch holds on the server too: live prices alone must not open the sale. */
import { expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  process.env.SUPABASE_URL = 'https://test.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'test-anon-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
  process.env.STRIPE_SECRET_KEY = 'sk_live_mock';
  return { sessionsCreate: vi.fn() };
});

vi.mock('../../../packages/site-kit/src/defenceSale', () => ({ DEFENCE_SALE_OPEN: false }));
vi.mock('stripe', () => {
  const MockStripe = vi.fn(function () {
    return { checkout: { sessions: { create: mocks.sessionsCreate } } };
  });
  (MockStripe as unknown as { errors: unknown }).errors = { StripeError: class extends Error {} };
  return { default: MockStripe };
});
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u1', email: 'a@example.com' } }, error: null }) } }),
}));

import { CONTENT_PRICE_DETAILS } from '../_contentStripeConfig';
import { handler } from '../create-checkout';

it('refuses a live Defensopedia purchase while the switch is off, even with a price configured', async () => {
  CONTENT_PRICE_DETAILS.price_live_defence_month = { product: 'defence_premium', cycle: 'monthly' };
  const origin = 'https://defensopedia.com';
  const res = await handler({
    httpMethod: 'POST',
    headers: { origin, authorization: 'Bearer token', 'x-forwarded-for': '10.9.0.1' },
    body: JSON.stringify({ product: 'defence_premium', cycle: 'monthly', successUrl: origin + '/premium/', cancelUrl: origin + '/premium/' }),
  } as never, {} as never) as { statusCode: number; body: string };

  expect(res.statusCode).toBe(400);
  expect(JSON.parse(res.body).error).toBe('Product not available yet');
  expect(mocks.sessionsCreate).not.toHaveBeenCalled();
});
