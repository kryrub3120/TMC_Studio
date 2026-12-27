/**
 * TMC Admin: discount codes, refunds and cancellations. Main admin only, and only a session that
 * passed the code from the phone.
 *
 * Uses STRIPE_ADMIN_WRITE_KEY, a restricted key (rk_…) limited to coupons, promotion codes, credit
 * notes, refunds and subscriptions. The server computes what can be refunded; the panel only asks.
 * Every change is logged before and after, and carries the panel's request id to Stripe, so a
 * repeated click does nothing twice.
 */
import type { Handler, HandlerEvent } from '@netlify/functions';
import Stripe from 'stripe';
import { requireOwner } from './_adminAuth';
import { planName } from './_adminPayments';
import { panelSecret } from './_panelSecrets';
import { selectContentPriceDetails } from './_contentStripeConfig';
import { PRICE_DETAILS } from './_stripeConfig';

class Invalid extends Error {}

const text = (value: unknown, pattern: RegExp): string => {
  if (typeof value !== 'string' || !pattern.test(value)) throw new Invalid();
  return value;
};
const whole = (value: unknown, min: number, max: number): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw new Invalid();
  return value;
};

const REQUEST_ID = /^[0-9a-f-]{36}$/;
const idOf = (value: string | { id: string } | null | undefined) => (typeof value === 'string' ? value : value?.id ?? null);

/** True when the token says the second step was passed. Its signature was checked by the database. */
export function passedSecondStep(authorization: string | undefined): boolean {
  try {
    const payload = authorization!.slice('Bearer '.length).split('.')[1]!;
    return (JSON.parse(Buffer.from(payload, 'base64url').toString()) as { aal?: string }).aal === 'aal2';
  } catch {
    return false;
  }
}

/** What is left to give back: paid, minus what earlier credit notes already returned. */
export const refundable = (invoice: Pick<Stripe.Invoice, 'status' | 'amount_paid' | 'post_payment_credit_notes_amount'>) =>
  invoice.status === 'paid' ? Math.max(0, invoice.amount_paid - invoice.post_payment_credit_notes_amount) : 0;

async function listCodes(stripe: Stripe) {
  const list = await stripe.promotionCodes.list({ limit: 50, expand: ['data.promotion.coupon'] });
  return list.data.map((item) => {
    const coupon = typeof item.promotion.coupon === 'object' ? item.promotion.coupon : null;
    return {
      id: item.id,
      code: item.code,
      // Stripe turns a code off itself when its date or limit is reached.
      active: item.active && (!item.expires_at || item.expires_at * 1000 > Date.now()),
      percent: coupon?.percent_off ?? null,
      duration: coupon?.duration ?? null,
      months: coupon?.duration_in_months ?? null,
      used: item.times_redeemed,
      limit: item.max_redemptions,
      expiresAt: item.expires_at,
      firstOnly: item.restrictions.first_time_transaction,
      product: item.metadata?.product ?? 'all',
    };
  });
}

/** The Stripe products behind one of our plans, so a code can be limited to it. */
async function productsOf(stripe: Stripe, plan: string, key: string): Promise<string[]> {
  const prices = [
    ...Object.entries(PRICE_DETAILS).filter(([, d]) => d.tier === plan).map(([id]) => id),
    ...Object.entries(selectContentPriceDetails(key)).filter(([, d]) => d.product === plan).map(([id]) => id),
  ];
  const found = await Promise.all(prices.map(async (id) => {
    try {
      return idOf((await stripe.prices.retrieve(id)).product);
    } catch {
      return null; // A price of the other Stripe mode.
    }
  }));
  const products = [...new Set(found.filter((id): id is string => id !== null))];
  if (!products.length) throw new Invalid();
  return products;
}

async function createCode(stripe: Stripe, input: Record<string, unknown>, key: string) {
  const code = text(input.code, /^[A-Z0-9-]{3,30}$/);
  const percent = whole(input.percent, 1, 100);
  const duration = text(input.duration, /^(once|repeating|forever)$/) as Stripe.CouponCreateParams.Duration;
  const product = text(input.product, /^(all|pro|team|rondo_premium|throwin_premium|defence_premium|pass)$/);
  const requestId = text(input.requestId, REQUEST_ID);
  const limit = input.limit == null ? undefined : whole(input.limit, 1, 100_000);
  const expiresAt = input.expiresAt == null ? undefined : whole(input.expiresAt, Math.floor(Date.now() / 1000) + 60, 4_000_000_000);
  const coupon = await stripe.coupons.create({
    percent_off: percent,
    duration,
    ...(duration === 'repeating' ? { duration_in_months: whole(input.months, 1, 36) } : {}),
    ...(product === 'all' ? {} : { applies_to: { products: await productsOf(stripe, product, key) } }),
    name: code,
  }, { idempotencyKey: `coupon-${requestId}` });
  await stripe.promotionCodes.create({
    promotion: { type: 'coupon', coupon: coupon.id },
    code,
    max_redemptions: limit,
    expires_at: expiresAt,
    restrictions: { first_time_transaction: input.firstOnly === true },
    metadata: { product },
  }, { idempotencyKey: `code-${requestId}` });
}

async function customerOf(stripe: Stripe, input: Record<string, unknown>, key: string) {
  let ids: string[];
  if (input.customerId) ids = [text(input.customerId, /^cus_[A-Za-z0-9]+$/)];
  else {
    const email = text(input.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/).toLowerCase();
    ids = (await stripe.customers.list({ email, limit: 5 })).data.map((c) => c.id);
  }
  const invoices = [];
  const subscriptions = [];
  for (const customer of ids) {
    for (const item of (await stripe.invoices.list({ customer, status: 'paid', limit: 12 })).data) {
      if (!item.amount_paid) continue;
      invoices.push({
        id: item.id, number: item.number, at: item.created, amount: item.amount_paid,
        refundable: refundable(item), currency: item.currency.toUpperCase(),
      });
    }
    for (const item of (await stripe.subscriptions.list({ customer, status: 'all', limit: 10 })).data) {
      if (item.status === 'canceled' || item.status === 'incomplete_expired') continue;
      const first = item.items.data[0];
      subscriptions.push({
        id: item.id, status: item.status, plan: planName(first?.price.id, key),
        periodEnd: first?.current_period_end ?? null, cancelAtPeriodEnd: item.cancel_at_period_end,
      });
    }
  }
  return { found: ids.length > 0, invoices, subscriptions };
}

/** Returns what was done, or `stale` when the invoice no longer allows that amount. */
async function refund(stripe: Stripe, input: Record<string, unknown>) {
  const invoiceId = text(input.invoiceId, /^in_[A-Za-z0-9]+$/);
  const amount = whole(input.amount, 1, 100_000_000);
  const access = text(input.access, /^(keep|end)$/);
  const requestId = text(input.requestId, REQUEST_ID);
  const invoice = await stripe.invoices.retrieve(invoiceId);
  // The same request again: the money already went back, only the access step may be left.
  const earlier = (await stripe.creditNotes.list({ invoice: invoiceId, limit: 100 })).data
    .some((note) => note.metadata?.request === requestId);
  if (!earlier) {
    if (amount > refundable(invoice)) return { stale: true as const };
    await stripe.creditNotes.create(
      { invoice: invoiceId, amount, refund_amount: amount, metadata: { request: requestId } },
      { idempotencyKey: `refund-${requestId}` },
    );
  }
  if (access === 'keep') return { accessEnded: false };
  const subscription = idOf(invoice.parent?.subscription_details?.subscription);
  if (!subscription) return { accessEnded: false, accessFailed: true };
  try {
    const current = await stripe.subscriptions.retrieve(subscription);
    // The webhook takes the access away when Stripe reports the end.
    if (current.status !== 'canceled') await stripe.subscriptions.cancel(subscription);
    return { accessEnded: true };
  } catch {
    return { accessEnded: false, accessFailed: true };
  }
}

export const handler: Handler = async (event: HandlerEvent) => {
  const request = await requireOwner('admin-billing', event);
  if (!('reply' in request)) return request;
  const { user, service, reply } = request;
  if (!passedSecondStep(event.headers.authorization)) return reply(403, { code: 'second-step' });

  const key = await panelSecret(service, 'STRIPE_ADMIN_WRITE_KEY');
  if (!key?.startsWith('rk_')) {
    if (key) console.error('admin-billing: STRIPE_ADMIN_WRITE_KEY must be a restricted key (rk_…)');
    return reply(503, { code: 'not-configured' });
  }
  const stripe = new Stripe(key, { timeout: 8_000, maxNetworkRetries: 1 });

  const log = async (action: string, target: string, details: object) => {
    const { error } = await user.rpc('admin_money_log', { p_action: action, p_target: target, p_details: details });
    if (error) console.error(`admin-billing: log ${action}: ${error.code}`);
    return !error;
  };
  /** No change without its entry in the log. */
  const change = async <T extends object>(action: string, target: string, details: object, task: () => Promise<T>) => {
    if (!(await log(`${action}_requested`, target, details))) return reply(500, { code: 'unavailable' });
    try {
      const result = await task();
      await log(`${action}_done`, target, { ...details, ...result });
      return reply(200, result);
    } catch (error) {
      await log(`${action}_failed`, target, details);
      throw error;
    }
  };

  try {
    const input = JSON.parse(event.body ?? '{}') as Record<string, unknown>;
    switch (input.action) {
      case 'codes':
        return reply(200, { codes: await listCodes(stripe) });
      case 'customer':
        return reply(200, await customerOf(stripe, input, key));
      case 'create-code':
        return await change('money_code', String(input.code), {
          percent: input.percent, duration: input.duration, months: input.months, product: input.product,
          limit: input.limit, expiresAt: input.expiresAt, firstOnly: input.firstOnly,
        }, async () => {
          await createCode(stripe, input, key);
          return {};
        });
      case 'end-code': {
        const id = text(input.id, /^promo_[A-Za-z0-9]+$/);
        return await change('money_code_end', id, {}, async () => {
          await stripe.promotionCodes.update(id, { active: false });
          return {};
        });
      }
      case 'refund':
        return await change('money_refund', String(input.invoiceId), { amount: input.amount, access: input.access },
          () => refund(stripe, input));
      case 'cancel': {
        const id = text(input.subscriptionId, /^sub_[A-Za-z0-9]+$/);
        const end = input.atPeriodEnd === true;
        return await change(end ? 'money_cancel' : 'money_resume', id, {}, async () => {
          await stripe.subscriptions.update(id, { cancel_at_period_end: end });
          return {};
        });
      }
      default:
        return reply(400, { code: 'invalid-input' });
    }
  } catch (error) {
    if (error instanceof Invalid || error instanceof SyntaxError) return reply(400, { code: 'invalid-input' });
    // The type only: Stripe messages can quote parts of a key.
    console.error('admin-billing: Stripe failed:', error instanceof Error ? error.name : 'unknown');
    return reply(502, { code: 'stripe-unavailable' });
  }
};
