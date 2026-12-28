/**
 * Stripe webhook: TMC tier recalculation and content-library entitlements (task C6-3).
 *
 * Supabase is replaced with a small in-memory fake, so the tests assert on the resulting
 * rows (profiles, entitlements) instead of on the exact sequence of client calls.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Row = Record<string, unknown>;

const mocks = vi.hoisted(() => ({
  constructEvent: vi.fn(),
  subscriptionsRetrieve: vi.fn(),
  subscriptionsUpdate: vi.fn(),
  subscriptionsList: vi.fn(),
  subscriptionsCancel: vi.fn(),
  customersRetrieve: vi.fn(),
  sendCancellation: vi.fn(async () => true),
  db: {} as Record<string, Row[]>,
}));

vi.hoisted(() => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_mock';
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_mock';
  process.env.SUPABASE_URL = 'https://test.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
});

vi.mock('stripe', () => ({
  default: vi.fn(function () {
    return {
      webhooks: { constructEvent: mocks.constructEvent },
      subscriptions: { retrieve: mocks.subscriptionsRetrieve, list: mocks.subscriptionsList, cancel: mocks.subscriptionsCancel, update: mocks.subscriptionsUpdate },
      customers: { retrieve: mocks.customersRetrieve },
    };
  }),
}));

vi.mock('../_billingEmails', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../_billingEmails')>()),
  sendCancellationScheduledEmail: mocks.sendCancellation,
}));

vi.mock('../_contentStripeConfig', () => ({
  CONTENT_PRICE_DETAILS: {
    price_test_rondo_month: { product: 'rondo_premium', cycle: 'monthly' },
    price_test_defence_year: { product: 'defence_premium', cycle: 'yearly' },
    price_test_throwin_year: { product: 'throwin_premium', cycle: 'yearly' },
    price_test_pass_month: { product: 'pass', cycle: 'monthly' },
  },
  CONTENT_PRODUCT_TMC_TIER: { rondo_premium: null, throwin_premium: null, defence_premium: null, pass: 'pro' },
}));

const UNIQUE_KEYS: Record<string, string> = {
  stripe_webhook_events: 'event_id',
  entitlements: 'stripe_subscription_id',
};

/** Minimal chainable query builder over mocks.db, covering the calls the webhook makes. */
function fakeFrom(table: string) {
  const filters: Array<[string, unknown]> = [];
  let op: 'select' | 'insert' | 'update' | 'upsert' = 'select';
  let payload: Row | null = null;
  let returnRows = false;

  const rows = () => (mocks.db[table] ??= []);
  const matches = (row: Row) => filters.every(([col, val]) => row[col] === val);

  function run(): { data: Row[] | null; error: { code: string; message: string } | null } {
    const key = UNIQUE_KEYS[table];
    if (op === 'insert' && payload) {
      if (key && rows().some((r) => r[key] === payload![key])) {
        return { data: null, error: { code: '23505', message: 'duplicate key value' } };
      }
      const row = { id: `${table}-${rows().length + 1}`, ...payload };
      rows().push(row);
      return { data: [row], error: null };
    }
    if (op === 'upsert' && payload) {
      const existing = key ? rows().find((r) => r[key] === payload![key]) : undefined;
      if (existing) Object.assign(existing, payload);
      else rows().push({ id: `${table}-${rows().length + 1}`, ...payload });
      return { data: null, error: null };
    }
    if (op === 'update' && payload) {
      const hit = rows().filter(matches);
      hit.forEach((r) => Object.assign(r, payload));
      return { data: returnRows ? hit : null, error: null };
    }
    return { data: rows().filter(matches), error: null };
  }

  const builder = {
    select() { if (op !== 'select') returnRows = true; return builder; },
    insert(row: Row) { op = 'insert'; payload = row; return builder; },
    update(patch: Row) { op = 'update'; payload = patch; return builder; },
    upsert(row: Row) { op = 'upsert'; payload = row; return builder; },
    eq(col: string, val: unknown) { filters.push([col, val]); return builder; },
    async maybeSingle() { const r = run(); return { data: r.data?.[0] ?? null, error: r.error }; },
    async single() {
      const r = run();
      return r.data?.[0] ? { data: r.data[0], error: null } : { data: null, error: r.error ?? { code: 'PGRST116', message: 'no rows' } };
    },
    then(resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) {
      return Promise.resolve(run()).then(resolve, reject);
    },
  };
  return builder;
}

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({ from: (table: string) => fakeFrom(table) })),
}));

import { handler, pickTierSubscription } from '../stripe-webhook';

const TMC_PRO_MONTH = 'price_1U3JbYANogcZdSR3J6Nvw41T';
const TMC_TEAM_MONTH = 'price_1U3JadANogcZdSR3opimMNnN';
const PERIOD_END = 1_789_146_158; // 2026-09-11T17:02:38Z
const LATER_PERIOD_END = 1_791_824_558; // 2026-10-12T17:02:38Z

function sub(id: string, priceId: string, status = 'active', overrides: Record<string, unknown> = {}) {
  return {
    id,
    status,
    customer: 'cus_1',
    start_date: 1_786_467_758,
    trial_end: null,
    cancel_at_period_end: false,
    items: {
      data: [{
        id: `si_${id}`,
        current_period_end: PERIOD_END,
        price: { id: priceId, recurring: { interval: 'month', interval_count: 1 } },
      }],
    },
    ...overrides,
  } as any;
}

let eventCounter = 0;
async function send(
  type: string,
  object: Record<string, unknown>,
  eventId = `evt_${++eventCounter}`,
  previousAttributes?: Record<string, unknown>,
) {
  mocks.constructEvent.mockReturnValue({
    id: eventId, type, data: { object, ...(previousAttributes ? { previous_attributes: previousAttributes } : {}) },
  });
  return handler({
    httpMethod: 'POST',
    headers: { 'stripe-signature': 'sig', 'x-forwarded-for': `10.0.${eventCounter % 250}.1` },
    body: '{}',
  } as any, {} as any) as Promise<{ statusCode: number; body: string }>;
}

function customerHas(...subscriptions: unknown[]) {
  mocks.subscriptionsList.mockResolvedValue({ data: subscriptions });
}

const profile = () => mocks.db.profiles[0];
const entitlement = (subId: string) => mocks.db.entitlements?.find((e) => e.stripe_subscription_id === subId);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.db = {
    profiles: [{ id: 'user-1', email: 'coach@example.com', stripe_customer_id: 'cus_1', subscription_tier: 'free', subscription_expires_at: null }],
  };
});

describe('Pass and library Premium', () => {
  it('cancels at once when the billing address is in the UK', async () => {
    customerHas(sub('sub_uk', 'price_test_pass_month', 'canceled'));

    const res = await send('checkout.session.completed', {
      id: 'cs_uk', customer: 'cus_1', subscription: 'sub_uk', client_reference_id: 'user-1',
      customer_details: { address: { country: 'GB' } },
    });

    expect(res.statusCode).toBe(200);
    expect(mocks.subscriptionsCancel).toHaveBeenCalledWith('sub_uk');
    expect(profile().subscription_tier).toBe('free');
  });

  it('Pass gives TMC Pro and a pass entitlement', async () => {
    customerHas(sub('sub_pass', 'price_test_pass_month'));

    const res = await send('checkout.session.completed', {
      id: 'cs_1', customer: 'cus_1', subscription: 'sub_pass', client_reference_id: 'user-1',
    });

    expect(res.statusCode).toBe(200);
    expect(profile()).toMatchObject({ subscription_tier: 'pro', subscription_expires_at: '2026-09-11T17:02:38.000Z' });
    expect(entitlement('sub_pass')).toMatchObject({
      user_id: 'user-1', product: 'pass', status: 'active', billing_cycle: 'monthly',
      stripe_price_id: 'price_test_pass_month', current_period_end: '2026-09-11T17:02:38.000Z',
    });
  });

  it('Defensopedia Premium grants only the defence entitlement', async () => {
    const tier = profile().subscription_tier;
    const subscription = sub('sub_defence', 'price_test_defence_year', 'active');
    customerHas(subscription);
    expect((await send('customer.subscription.created', subscription)).statusCode).toBe(200);
    expect(entitlement('sub_defence')).toMatchObject({ product: 'defence_premium', billing_cycle: 'yearly' });
    expect(profile().subscription_tier).toBe(tier);
  });

  it('library Premium writes an entitlement and leaves a hand-set tier alone', async () => {
    mocks.db.profiles[0].subscription_tier = 'pro'; // e.g. complimentary Pro, no Stripe subscription
    customerHas(sub('sub_rondo', 'price_test_rondo_month', 'trialing', { trial_end: PERIOD_END }));

    const res = await send('customer.subscription.created', sub('sub_rondo', 'price_test_rondo_month', 'trialing'));

    expect(res.statusCode).toBe(200);
    expect(entitlement('sub_rondo')).toMatchObject({ product: 'rondo_premium', status: 'trialing', trial_end: '2026-09-11T17:02:38.000Z' });
    expect(profile().subscription_tier).toBe('pro');
  });

  it('cancelling the Pass keeps a paid TMC Pro', async () => {
    customerHas(
      sub('sub_pass', 'price_test_pass_month', 'canceled'),
      sub('sub_tmc', TMC_PRO_MONTH, 'active', { items: { data: [{ id: 'si', current_period_end: LATER_PERIOD_END, price: { id: TMC_PRO_MONTH } }] } }),
    );

    const res = await send('customer.subscription.deleted', sub('sub_pass', 'price_test_pass_month', 'canceled'));

    expect(res.statusCode).toBe(200);
    expect(profile()).toMatchObject({ subscription_tier: 'pro', subscription_expires_at: '2026-10-12T17:02:38.000Z' });
    expect(entitlement('sub_pass')?.status).toBe('canceled');
  });

  it('cancelling the only Pass drops to Free', async () => {
    mocks.db.profiles[0].subscription_tier = 'pro';
    customerHas(sub('sub_pass', 'price_test_pass_month', 'canceled'));

    await send('customer.subscription.deleted', sub('sub_pass', 'price_test_pass_month', 'canceled'));

    expect(profile()).toMatchObject({ subscription_tier: 'free', subscription_expires_at: null });
  });

  it('Team wins over Pass and leaves the old team tables alone', async () => {
    customerHas(sub('sub_pass', 'price_test_pass_month'), sub('sub_team', TMC_TEAM_MONTH));

    await send('customer.subscription.updated', sub('sub_pass', 'price_test_pass_month'));

    expect(profile().subscription_tier).toBe('team');
    expect(mocks.db.teams ?? []).toHaveLength(0);
    expect(mocks.db.team_members ?? []).toHaveLength(0);
  });

  it('past_due keeps access while Stripe retries the card', async () => {
    mocks.db.profiles[0].subscription_tier = 'pro';
    customerHas(sub('sub_pass', 'price_test_pass_month', 'past_due'));

    await send('invoice.payment_failed', {
      id: 'in_1', customer: 'cus_1', attempt_count: 1,
      lines: { data: [{ parent: { subscription_item_details: { subscription: 'sub_pass' } } }] },
    });

    expect(profile().subscription_tier).toBe('pro');
    expect(entitlement('sub_pass')?.status).toBe('past_due');
  });

  it('trial_will_end refreshes the entitlement', async () => {
    customerHas(sub('sub_throwin', 'price_test_throwin_year', 'trialing', { trial_end: PERIOD_END, cancel_at_period_end: true }));

    const res = await send('customer.subscription.trial_will_end', sub('sub_throwin', 'price_test_throwin_year', 'trialing'));

    expect(res.statusCode).toBe(200);
    expect(entitlement('sub_throwin')).toMatchObject({ product: 'throwin_premium', billing_cycle: 'yearly', cancel_at_period_end: true });
  });

  it('an update with previous attributes hands the change to the cancellation e-mail', async () => {
    const cancelled = sub('sub_rondo', 'price_test_rondo_month', 'active', { cancel_at_period_end: true });
    customerHas(cancelled);

    const res = await send('customer.subscription.updated', cancelled, undefined, { cancel_at_period_end: false });
    await send('customer.subscription.created', cancelled);

    expect(res.statusCode).toBe(200);
    expect(entitlement('sub_rondo')).toMatchObject({ cancel_at_period_end: true });
    expect(mocks.sendCancellation).toHaveBeenCalledTimes(1);
    expect(mocks.sendCancellation).toHaveBeenCalledWith(
      expect.anything(), expect.objectContaining({ id: 'sub_rondo' }), { cancel_at_period_end: false },
    );
  });

  it('unknown prices are ignored instead of failing the event', async () => {
    customerHas(sub('sub_other', 'price_unknown_external'));

    const res = await send('customer.subscription.updated', sub('sub_other', 'price_unknown_external'));

    expect(res.statusCode).toBe(200);
    expect(mocks.db.entitlements ?? []).toHaveLength(0);
    expect(profile().subscription_tier).toBe('free');
  });
});

describe('a Pass covers what is already paid for', () => {
  const stopped = () => mocks.subscriptionsUpdate.mock.calls.map(([id, params]) => {
    expect(params).toEqual({ cancel_at_period_end: true });
    return id;
  });
  const others = () => [
    sub('sub_rondo', 'price_test_rondo_month', 'trialing'),
    sub('sub_defence', 'price_test_defence_year', 'past_due'),
    sub('sub_pro', TMC_PRO_MONTH),
    sub('sub_team', TMC_TEAM_MONTH),
    sub('sub_ending', 'price_test_throwin_year', 'active', { cancel_at_period_end: true }),
  ];

  it('stops the renewal of libraries and TMC Pro, not of Team', async () => {
    customerHas(sub('sub_pass', 'price_test_pass_month'), ...others());
    await send('customer.subscription.updated', sub('sub_pass', 'price_test_pass_month'));
    expect(stopped()).toEqual(['sub_rondo', 'sub_defence', 'sub_pro']);
    expect(entitlement('sub_rondo')).toMatchObject({ cancel_at_period_end: true });
  });

  it.each(['past_due', 'canceled', 'incomplete'])('ends nothing while the Pass is %s', async (status) => {
    customerHas(sub('sub_pass', 'price_test_pass_month', status), ...others());
    await send('customer.subscription.updated', sub('sub_pass', 'price_test_pass_month', status));
    expect(mocks.subscriptionsUpdate).not.toHaveBeenCalled();
  });
});

describe('idempotency', () => {
  it('the same event twice writes one entitlement row and is processed once', async () => {
    customerHas(sub('sub_pass', 'price_test_pass_month'));
    const object = sub('sub_pass', 'price_test_pass_month');

    const first = await send('customer.subscription.updated', object, 'evt_same');
    const second = await send('customer.subscription.updated', object, 'evt_same');

    expect(first.statusCode).toBe(200);
    expect(JSON.parse(second.body)).toMatchObject({ duplicate: true });
    expect(mocks.subscriptionsList).toHaveBeenCalledTimes(1);
    expect(mocks.db.entitlements).toHaveLength(1);
    expect(mocks.db.stripe_webhook_events).toEqual([expect.objectContaining({ event_id: 'evt_same', status: 'success' })]);
  });

  it('two different events for one subscription update the same row', async () => {
    customerHas(sub('sub_pass', 'price_test_pass_month', 'trialing'));
    await send('customer.subscription.created', sub('sub_pass', 'price_test_pass_month', 'trialing'));
    customerHas(sub('sub_pass', 'price_test_pass_month', 'active'));
    await send('invoice.payment_succeeded', {
      id: 'in_2', customer: 'cus_1', amount_paid: 4900, currency: 'pln',
      lines: { data: [{ parent: { subscription_item_details: { subscription: 'sub_pass' } } }] },
    });

    expect(mocks.db.entitlements).toHaveLength(1);
    expect(entitlement('sub_pass')?.status).toBe('active');
  });
});

describe('user lookup', () => {
  it('falls back to the Stripe customer e-mail and stores the customer ID', async () => {
    mocks.db.profiles[0].stripe_customer_id = null;
    customerHas(sub('sub_tmc', TMC_PRO_MONTH));
    mocks.customersRetrieve.mockResolvedValue({ deleted: false, email: 'coach@example.com' });

    await send('customer.subscription.updated', sub('sub_tmc', TMC_PRO_MONTH));

    expect(profile()).toMatchObject({ stripe_customer_id: 'cus_1', subscription_tier: 'pro' });
  });

  it('returns 500 so Stripe retries when no user matches', async () => {
    mocks.db.profiles = [];
    customerHas(sub('sub_tmc', TMC_PRO_MONTH));
    mocks.customersRetrieve.mockResolvedValue({ deleted: false, email: 'nobody@example.com' });

    const res = await send('customer.subscription.updated', sub('sub_tmc', TMC_PRO_MONTH));

    expect(res.statusCode).toBe(500);
    expect(mocks.db.stripe_webhook_events[0]).toMatchObject({ status: 'error' });
  });
});

describe('pickTierSubscription', () => {
  it('prefers team over pro, then the later period end', () => {
    const pro = sub('a', TMC_PRO_MONTH);
    const passLater = sub('b', 'price_test_pass_month', 'active', {
      items: { data: [{ id: 'si', current_period_end: LATER_PERIOD_END, price: { id: 'price_test_pass_month' } }] },
    });
    const team = sub('c', TMC_TEAM_MONTH, 'trialing');

    expect(pickTierSubscription([pro, passLater])?.subscription.id).toBe('b');
    expect(pickTierSubscription([pro, team, passLater])?.tier).toBe('team');
    expect(pickTierSubscription([sub('d', 'price_test_rondo_month')])).toBeNull();
    expect(pickTierSubscription([sub('e', TMC_PRO_MONTH, 'canceled')])).toBeNull();
  });
});
