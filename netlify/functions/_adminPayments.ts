/**
 * Turns raw Stripe lists into the numbers of the Payments screen. Pure: no network, no secrets.
 * Amounts stay in minor units and are never added across currencies.
 */
import type Stripe from 'stripe';
import { selectContentPriceDetails } from './_contentStripeConfig';
import { PRICE_DETAILS } from './_stripeConfig';

export type Money = Record<string, number>;
export type EventType = 'paid' | 'failed' | 'refund' | 'cancel';

export interface PaymentEvent {
  id: string;
  type: EventType;
  /** Unix seconds. */
  at: number;
  customerId: string | null;
  /** Only for payers without an account; never stored. */
  email: string | null;
  plan: string | null;
  amount: number | null;
  currency: string | null;
  /** failed: next attempt; cancel: access ends. */
  until: number | null;
}

export interface PaymentSummary {
  /** Active subscriptions per month, list price before discounts, yearly divided by 12. No trials. */
  mrr: Money;
  /** Successful charges this calendar month (UTC), minus their refunds. */
  received: Money;
  trials: { count: number; endingThisWeek: number };
  failed: { count: number; amount: Money };
  /** Cancellations in the last 30 days. */
  cancellations: number;
  events: PaymentEvent[];
}

export interface StripeData {
  subscriptions: Stripe.Subscription[];
  charges: Stripe.Charge[];
  openInvoices: Stripe.Invoice[];
  refunds: Stripe.Refund[];
}

const DAY = 86_400;
const MONTHS_PER_PERIOD = { day: 12 / 365, week: 12 / 52, month: 1, year: 12 } as const;

const idOf = (value: string | { id: string } | null | undefined): string | null =>
  typeof value === 'string' ? value : value?.id ?? null;

function add(total: Money, currency: string, amount: number): void {
  const key = currency.toUpperCase();
  total[key] = (total[key] ?? 0) + amount;
}

export function planName(priceId: string | undefined, key: string): string | null {
  if (!priceId) return null;
  return PRICE_DETAILS[priceId]?.tier ?? selectContentPriceDetails(key)[priceId]?.product ?? null;
}

export function monthStart(now: number): number {
  const date = new Date(now * 1000);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1) / 1000;
}

export function summarize(data: StripeData, now: number, key: string): PaymentSummary {
  const since = now - 30 * DAY;
  const mrr: Money = {};
  const received: Money = {};
  const failedAmount: Money = {};
  const events: PaymentEvent[] = [];
  const planOf = new Map<string, string>();
  let trials = 0;
  let endingThisWeek = 0;
  let cancellations = 0;

  for (const subscription of data.subscriptions) {
    const customerId = idOf(subscription.customer);
    const item = subscription.items.data[0];
    const plan = planName(item?.price.id, key);
    if (customerId && plan && (subscription.status === 'active' || !planOf.has(customerId))) planOf.set(customerId, plan);
    if (subscription.status === 'trialing') {
      trials += 1;
      if (subscription.trial_end && subscription.trial_end <= now + 7 * DAY) endingThisWeek += 1;
    }
    if (subscription.status === 'active') {
      for (const { price, quantity } of subscription.items.data) {
        if (!price.recurring || price.unit_amount === null) continue;
        const months = MONTHS_PER_PERIOD[price.recurring.interval] * price.recurring.interval_count;
        add(mrr, price.currency, (price.unit_amount * (quantity ?? 1)) / months);
      }
    }
    // incomplete_expired is an abandoned checkout, not a customer who left.
    if (subscription.canceled_at && subscription.canceled_at >= since && subscription.status !== 'incomplete_expired') {
      cancellations += 1;
      events.push({
        id: subscription.id, type: 'cancel', at: subscription.canceled_at, customerId, email: null, plan,
        amount: null, currency: null, until: subscription.cancel_at ?? subscription.ended_at,
      });
    }
  }
  for (const currency of Object.keys(mrr)) mrr[currency] = Math.round(mrr[currency]!);

  const plan = (customerId: string | null) => (customerId ? planOf.get(customerId) ?? null : null);

  for (const charge of data.charges) {
    if (charge.status !== 'succeeded' || !charge.paid) continue;
    const customerId = idOf(charge.customer);
    if (charge.created >= monthStart(now)) add(received, charge.currency, charge.amount_captured - charge.amount_refunded);
    if (charge.created >= since) {
      events.push({
        id: charge.id, type: 'paid', at: charge.created, customerId, email: charge.billing_details.email,
        plan: plan(customerId), amount: charge.amount_captured, currency: charge.currency.toUpperCase(), until: null,
      });
    }
  }

  let failedCount = 0;
  for (const invoice of data.openInvoices) {
    if (!invoice.attempt_count) continue;
    const customerId = idOf(invoice.customer);
    failedCount += 1;
    add(failedAmount, invoice.currency, invoice.amount_due);
    events.push({
      id: invoice.id!, type: 'failed', at: invoice.created, customerId, email: invoice.customer_email,
      plan: plan(customerId), amount: invoice.amount_due, currency: invoice.currency.toUpperCase(),
      until: invoice.next_payment_attempt,
    });
  }

  for (const refund of data.refunds) {
    if (refund.status === 'failed' || refund.status === 'canceled') continue;
    const charge = typeof refund.charge === 'object' ? refund.charge : null;
    const customerId = idOf(charge?.customer);
    events.push({
      id: refund.id, type: 'refund', at: refund.created, customerId, email: charge?.billing_details.email ?? null,
      plan: plan(customerId), amount: refund.amount, currency: refund.currency.toUpperCase(), until: null,
    });
  }

  events.sort((a, b) => b.at - a.at);
  return {
    mrr,
    received,
    trials: { count: trials, endingThisWeek },
    failed: { count: failedCount, amount: failedAmount },
    cancellations,
    events: events.slice(0, 100),
  };
}

/** Reads with the restricted read-only key. Each list is capped, so one screen cannot run forever. */
export async function readStripe(stripe: Stripe, now: number): Promise<StripeData> {
  const limit = { limit: 5000 };
  const since = now - 30 * DAY;
  const [subscriptions, charges, openInvoices, refunds] = await Promise.all([
    stripe.subscriptions.list({ status: 'all', limit: 100 }).autoPagingToArray(limit),
    stripe.charges.list({ created: { gte: Math.min(since, monthStart(now)) }, limit: 100 }).autoPagingToArray(limit),
    stripe.invoices.list({ status: 'open', limit: 100 }).autoPagingToArray(limit),
    stripe.refunds.list({ created: { gte: since }, limit: 100, expand: ['data.charge'] }).autoPagingToArray(limit),
  ]);
  return { subscriptions, charges, openInvoices, refunds };
}
