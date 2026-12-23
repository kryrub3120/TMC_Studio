import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const stripeCalls: string[] = [];
let stripeFails = false;
let stripeData: Record<string, unknown[]>;

vi.mock('stripe', () => ({
  default: class {
    constructor() {
      const list = (name: string) => () => {
        stripeCalls.push(name);
        return { autoPagingToArray: async () => { if (stripeFails) throw new Error('down'); return stripeData[name]; } };
      };
      Object.assign(this, {
        subscriptions: { list: list('subscriptions') }, charges: { list: list('charges') },
        invoices: { list: list('invoices') }, refunds: { list: list('refunds') },
      });
    }
  },
}));

import { clearCache, handler } from '../admin-payments';
import { summarize, type StripeData } from '../_adminPayments';
import { STRIPE_PRICES } from '../_stripeConfig';

const now = Date.UTC(2026, 11, 20) / 1000;
const day = 86_400;
const subscription = (status: string, priceId: string, amount: number, interval: string, extra: object = {}) => ({
  id: `sub_${status}_${priceId}`, customer: 'cus_1', status, canceled_at: null, cancel_at: null, ended_at: null, trial_end: null,
  items: { data: [{ quantity: 1, price: { id: priceId, currency: 'pln', unit_amount: amount, recurring: { interval, interval_count: 1 } } }] },
  ...extra,
});
const data = {
  subscriptions: [
    subscription('active', STRIPE_PRICES.pro.monthly, 2900, 'month'),
    subscription('active', STRIPE_PRICES.pro.yearly, 29000, 'year'),
    subscription('trialing', STRIPE_PRICES.pro.monthly, 2900, 'month', { trial_end: now + 2 * day }),
    subscription('canceled', STRIPE_PRICES.team.monthly, 9900, 'month', { canceled_at: now - day, ended_at: now - day }),
    subscription('incomplete_expired', STRIPE_PRICES.team.yearly, 99000, 'year', { canceled_at: now - day }),
  ],
  charges: [
    { id: 'ch_1', status: 'succeeded', paid: true, created: now - day, customer: 'cus_1', currency: 'pln', amount_captured: 2900, amount_refunded: 900, billing_details: { email: 'guest@example.org' } },
    { id: 'ch_old', status: 'succeeded', paid: true, created: now - 40 * day, customer: null, currency: 'pln', amount_captured: 5000, amount_refunded: 0, billing_details: { email: null } },
    { id: 'ch_bad', status: 'failed', paid: false, created: now - day, customer: 'cus_1', currency: 'pln', amount_captured: 0, amount_refunded: 0, billing_details: { email: null } },
  ],
  openInvoices: [
    { id: 'in_1', customer: 'cus_2', customer_email: 'late@example.org', currency: 'eur', amount_due: 899, attempt_count: 1, created: now - 2 * day, next_payment_attempt: now + day },
    { id: 'in_draft', customer: 'cus_3', customer_email: null, currency: 'eur', amount_due: 899, attempt_count: 0, created: now, next_payment_attempt: null },
  ],
  refunds: [{ id: 're_1', status: 'succeeded', created: now - day, amount: 900, currency: 'pln', charge: { customer: 'cus_1', billing_details: { email: null } } }],
} as unknown as StripeData;

describe('summarize', () => {
  const summary = summarize(data, now, 'rk_live_x');

  it('counts monthly revenue from active plans only, yearly divided by 12', () => {
    expect(summary.mrr).toEqual({ PLN: 2900 + Math.round(29000 / 12) });
  });

  it('counts this month without refunds, trials, failures and cancellations', () => {
    expect(summary.received).toEqual({ PLN: 2000 });
    expect(summary.trials).toEqual({ count: 1, endingThisWeek: 1 });
    expect(summary.failed).toEqual({ count: 1, amount: { EUR: 899 } });
    expect(summary.cancellations).toBe(1);
  });

  it('lists events newest first with the plan of the customer', () => {
    expect(summary.events.map((event) => event.type).sort()).toEqual(['cancel', 'failed', 'paid', 'refund']);
    expect(summary.events.find((event) => event.type === 'paid')).toMatchObject({ plan: 'pro', amount: 2900 });
    expect(summary.events.at(-1)!.type).toBe('failed');
  });
});

describe('admin-payments', () => {
  let access: () => Response;
  let writes: string[];
  let snapshot: object | null;

  const call = async (headers: Record<string, string> = { authorization: 'Bearer user-token' }) => {
    const result = await handler({ httpMethod: 'POST', headers: { origin: 'https://admin.tmcstudio.app', ...headers }, body: '{}' } as never, {} as never);
    return { status: result!.statusCode, body: JSON.parse(result!.body!) };
  };

  beforeEach(() => {
    clearCache();
    stripeCalls.length = 0;
    stripeFails = false;
    stripeData = { subscriptions: data.subscriptions, charges: data.charges, invoices: data.openInvoices, refunds: data.refunds };
    writes = [];
    snapshot = null;
    access = () => Response.json({ cus_1: { id: 'u1', name: 'Anna', email: 'anna@example.org' } });
    vi.stubEnv('SUPABASE_URL', 'https://db.example.org');
    vi.stubEnv('SUPABASE_ANON_KEY', 'anon');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service');
    vi.stubEnv('STRIPE_ADMIN_READONLY_KEY', 'rk_live_x');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const path = new URL(String(input)).pathname;
      if (path.endsWith('/rpc/admin_people_by_customer')) return access();
      if (path.endsWith('/admin_payment_snapshot')) {
        if ((init.method ?? 'GET') === 'GET') return Response.json(snapshot ? [snapshot] : []);
        writes.push(String(init.body));
        return new Response(null, { status: 201 });
      }
      throw new Error(`unexpected ${path}`);
    }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('asks Stripe nothing unless the database confirms the owner', async () => {
    access = () => Response.json({ code: '42501', message: 'admin_access_denied' }, { status: 403 });
    expect(await call()).toMatchObject({ status: 403, body: { code: 'no-access' } });
    expect((await call({})).status).toBe(401);
    expect(stripeCalls).toEqual([]);
  });

  it('refuses to work with a secret key', async () => {
    vi.stubEnv('STRIPE_ADMIN_READONLY_KEY', 'sk_live_x');
    expect(await call()).toMatchObject({ status: 503, body: { code: 'not-configured' } });
    expect(stripeCalls).toEqual([]);
  });

  it('returns names, stores a snapshot without e-mails and reuses it for a few minutes', async () => {
    const first = await call();
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ stale: false, people: { cus_1: { name: 'Anna' } } });
    expect(writes).toHaveLength(1);
    expect(writes[0]).not.toContain('@example.org');
    await call();
    expect(stripeCalls).toHaveLength(4);
  });

  it('shows the last stored numbers when Stripe does not answer', async () => {
    stripeFails = true;
    expect(await call()).toMatchObject({ status: 502, body: { code: 'stripe-unavailable' } });
    snapshot = { data: summarize(data, now, 'rk_live_x'), read_at: '2026-12-19T10:00:00.000Z' };
    expect(await call()).toMatchObject({ status: 200, body: { stale: true, readAt: '2026-12-19T10:00:00.000Z' } });
  });
});
