/**
 * TMC Admin: Payments screen. Read only, owner only.
 *
 * Uses STRIPE_ADMIN_READONLY_KEY, a restricted key (rk_…) that cannot change anything. A secret key
 * is refused. Results are kept for a few minutes; when Stripe does not answer, the last successful
 * read is returned with its time and `stale: true`.
 */
import type { Handler, HandlerEvent } from '@netlify/functions';
import Stripe from 'stripe';
import { requireOwner, type OwnerRequest } from './_adminAuth';
import { readStripe, summarize, type PaymentSummary } from './_adminPayments';

const CACHE_MS = 5 * 60_000;
type Read = { data: PaymentSummary; readAt: string };
let cache: (Read & { key: string }) | null = null;

/** For tests. */
export function clearCache(): void {
  cache = null;
}

const withoutEmails = (data: PaymentSummary): PaymentSummary =>
  ({ ...data, events: data.events.map((event) => ({ ...event, email: null })) });

async function withPeople({ user, reply }: OwnerRequest, read: Read, stale: boolean) {
  const ids = [...new Set(read.data.events.map((event) => event.customerId).filter(Boolean))];
  const { data: people, error } = await user.rpc('admin_people_by_customer', { p_customer_ids: ids });
  if (error) {
    console.error(`admin-payments: admin_people_by_customer: ${error.code}`);
    return reply(500, { code: 'unavailable' });
  }
  return reply(200, { ...read.data, people, readAt: read.readAt, stale });
}

export const handler: Handler = async (event: HandlerEvent) => {
  const request = await requireOwner('admin-payments', event);
  if (!('reply' in request)) return request;
  const { service, reply } = request;

  const key = process.env.STRIPE_ADMIN_READONLY_KEY;
  if (!key?.startsWith('rk_')) {
    if (key) console.error('admin-payments: STRIPE_ADMIN_READONLY_KEY must be a restricted key (rk_…)');
    return reply(503, { code: 'not-configured' });
  }
  if (cache && cache.key === key && Date.now() - Date.parse(cache.readAt) < CACHE_MS) {
    return withPeople(request, cache, false);
  }

  try {
    const now = Math.floor(Date.now() / 1000);
    const stripe = new Stripe(key, { timeout: 8_000, maxNetworkRetries: 1 });
    const read: Read = { data: summarize(await readStripe(stripe, now), now, key), readAt: new Date().toISOString() };
    cache = { ...read, key };
    const saved = await service.from('admin_payment_snapshot')
      .upsert({ id: true, data: withoutEmails(read.data), read_at: read.readAt });
    if (saved.error) console.error(`admin-payments: snapshot not saved: ${saved.error.code}`);
    return withPeople(request, read, false);
  } catch (error) {
    // The type only: Stripe messages can quote parts of a key.
    console.error('admin-payments: Stripe failed:', error instanceof Error ? error.name : 'unknown');
    if (cache && cache.key === key) return withPeople(request, cache, true);
    const last = await service.from('admin_payment_snapshot').select('data,read_at').maybeSingle();
    if (!last.data) return reply(502, { code: 'stripe-unavailable' });
    return withPeople(request, { data: last.data.data as PaymentSummary, readAt: last.data.read_at as string }, true);
  }
};
