/**
 * Stripe Webhook Handler
 * TMC Studio - Netlify Function
 * 
 * Handles Stripe subscription events and updates Supabase:
 * - profiles.subscription_tier (TMC Studio: team > pro > free; the Pass counts as pro)
 * - entitlements (Rondopedia / Throwinpedia Premium and the Pass)
 *
 * Every subscription event recalculates the customer from ALL of their Stripe subscriptions
 * (syncCustomer), so the order and number of events do not matter.
 *
 * Events handled:
 * - checkout.session.completed → New subscription
 * - customer.subscription.created / updated / deleted → Plan change, cancellation
 * - customer.subscription.trial_will_end → Trial ends in 3 days
 * - invoice.payment_succeeded → Renewal
 * - invoice.payment_failed → Payment issue (subscription goes past_due)
 * 
 * Features:
 * - Idempotency (INSERT-first claim with safe retry recovery)
 * - client_reference_id for reliable user lookup
 * - Audit trail in stripe_webhook_events table
 */

import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import { isUkCountry } from './_ukBlock';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { getBillingCycleFromPriceId, getTierFromPriceId } from './_stripeConfig';
import {
  CONTENT_PRICE_DETAILS,
  CONTENT_PRODUCT_TMC_TIER,
  type ContentProduct,
} from './_contentStripeConfig';
import { checkRateLimit } from './_rateLimit';
import {
  sendCancellationScheduledEmail,
  sendPaymentFailedEmail,
  sendTrialEndingEmail,
  sendPurchaseConfirmationEmail,
  sendWelcomeEmail,
  type BillingEmailStripe,
} from './_billingEmails';

// Environment variables
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY!;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET!;
const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Initialize clients
const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2025-12-15.clover',
});

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

type SubscriptionTier = 'free' | 'pro' | 'team';
type StripeSubscriptionWithLegacyPeriod = Stripe.Subscription & {
  current_period_end?: number | null;
  current_period_start?: number | null;
};
type StripeSubscriptionItemWithPeriod = Stripe.SubscriptionItem & {
  current_period_end?: number | null;
  current_period_start?: number | null;
};
type StripeInvoiceWithSubscription = Stripe.Invoice & {
  subscription?: string | Stripe.Subscription | null;
  period_end?: number | null;
  lines?: Stripe.ApiList<Stripe.InvoiceLineItem>;
};

function maskId(id: string | null | undefined): string {
  if (!id) return 'unknown';
  if (id.length <= 12) return `${id.slice(0, 4)}...`;
  return `${id.slice(0, 8)}...${id.slice(-4)}`;
}

function isActivePaidStatus(status: Stripe.Subscription.Status): boolean {
  return status === 'active' || status === 'trialing';
}

function getPrimarySubscriptionItem(
  subscription: Stripe.Subscription
): StripeSubscriptionItemWithPeriod | null {
  return (subscription.items.data[0] as StripeSubscriptionItemWithPeriod | undefined) ?? null;
}

function getSubscriptionPriceId(subscription: Stripe.Subscription): string | null {
  return getPrimarySubscriptionItem(subscription)?.price?.id ?? null;
}

type PaidTier = Exclude<SubscriptionTier, 'free'>;

/** What a subscription sells, read from its primary price. */
type SubscriptionPlan =
  | { kind: 'tmc'; tier: PaidTier; cycle: 'monthly' | 'yearly' | null }
  | { kind: 'content'; product: ContentProduct; cycle: 'monthly' | 'yearly' };

/**
 * Statuses that keep a paid TMC tier. past_due is included so a single failed renewal
 * does not drop a paying customer to Free while Stripe retries the card; Stripe moves
 * the subscription to canceled/unpaid when retries run out. Same set as has_library_access().
 */
const TIER_GRANTING_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set([
  'active',
  'trialing',
  'past_due',
]);

const TIER_RANK: Record<PaidTier, number> = { pro: 1, team: 2 };

function getSubscriptionPlan(subscription: Stripe.Subscription): SubscriptionPlan | null {
  const priceId = getSubscriptionPriceId(subscription);
  if (!priceId) return null;

  const tmcTier = getTierFromPriceId(priceId);
  if (tmcTier !== 'free') {
    return { kind: 'tmc', tier: tmcTier, cycle: getBillingCycleFromPriceId(priceId) };
  }

  const content = CONTENT_PRICE_DETAILS[priceId];
  if (content) {
    return { kind: 'content', product: content.product, cycle: content.cycle };
  }

  return null;
}

/** TMC Studio tier a plan grants: TMC Pro/Team directly, the Pass as Pro, library Premium none. */
function getPlanTier(plan: SubscriptionPlan | null): PaidTier | null {
  if (!plan) return null;
  if (plan.kind === 'tmc') return plan.tier;
  return CONTENT_PRODUCT_TMC_TIER[plan.product];
}

function getCustomerId(subscription: Stripe.Subscription): string {
  const customer = subscription.customer;
  return typeof customer === 'string' ? customer : customer.id;
}

function toIso(seconds: number | null | undefined): string | null {
  return typeof seconds === 'number' ? new Date(seconds * 1000).toISOString() : null;
}

function getOptionalPeriodEnd(subscription: Stripe.Subscription): string | null {
  try {
    return getSubscriptionPeriodEnd(subscription).toISOString();
  } catch {
    return null;
  }
}

function calculatePeriodEndFromStartAndPrice(subscription: Stripe.Subscription): number | null {
  const startedAt = subscription.start_date;
  const price = getPrimarySubscriptionItem(subscription)?.price;
  const interval = price?.recurring?.interval;
  const intervalCount = price?.recurring?.interval_count ?? 1;

  if (!startedAt || !interval) return null;

  const end = new Date(startedAt * 1000);
  if (interval === 'month') {
    end.setMonth(end.getMonth() + intervalCount);
  } else if (interval === 'year') {
    end.setFullYear(end.getFullYear() + intervalCount);
  } else if (interval === 'week') {
    end.setDate(end.getDate() + (7 * intervalCount));
  } else if (interval === 'day') {
    end.setDate(end.getDate() + intervalCount);
  } else {
    return null;
  }

  return Math.floor(end.getTime() / 1000);
}

function getSubscriptionPeriodEnd(subscription: Stripe.Subscription): Date {
  const subscriptionWithLegacyPeriod = subscription as StripeSubscriptionWithLegacyPeriod;
  const primaryItem = getPrimarySubscriptionItem(subscription);
  const expandedInvoice = typeof subscription.latest_invoice === 'object'
    ? subscription.latest_invoice as StripeInvoiceWithSubscription
    : null;

  const periodEnd =
    primaryItem?.current_period_end ??
    subscriptionWithLegacyPeriod.current_period_end ??
    expandedInvoice?.period_end ??
    calculatePeriodEndFromStartAndPrice(subscription);

  if (!periodEnd || typeof periodEnd !== 'number') {
    throw new Error(`Could not determine subscription period end. Status: ${subscription.status}`);
  }

  const expiresAt = new Date(periodEnd * 1000);
  if (Number.isNaN(expiresAt.getTime())) {
    throw new Error(`Invalid subscription period end: ${periodEnd}`);
  }

  return expiresAt;
}

function getSubscriptionIdFromInvoice(invoice: StripeInvoiceWithSubscription): string | null {
  const invoiceSubscription = invoice.subscription;
  if (typeof invoiceSubscription === 'string') return invoiceSubscription;
  if (invoiceSubscription && typeof invoiceSubscription === 'object') return invoiceSubscription.id;

  for (const line of invoice.lines?.data ?? []) {
    const lineParent = line.parent as unknown as {
      subscription_item_details?: { subscription?: string | null };
    } | null;
    const subscriptionId = lineParent?.subscription_item_details?.subscription;
    if (subscriptionId) return subscriptionId;
  }

  return null;
}

async function retrieveSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
  return stripe.subscriptions.retrieve(subscriptionId, {
    expand: ['items.data.price', 'latest_invoice'],
  });
}

async function listCustomerSubscriptions(customerId: string): Promise<Stripe.Subscription[]> {
  const subscriptions = await stripe.subscriptions.list({
    customer: customerId,
    status: 'all',
    limit: 100,
    expand: ['data.items.data.price'],
  });
  return subscriptions.data;
}

/**
 * Pick the subscription that decides the TMC tier: highest tier wins (team > pro),
 * then the one paid furthest ahead. Returns null when nothing grants a paid tier.
 */
function pickTierSubscription(
  subscriptions: Stripe.Subscription[]
): { subscription: Stripe.Subscription; tier: PaidTier } | null {
  let best: { subscription: Stripe.Subscription; tier: PaidTier; periodEnd: number } | null = null;

  for (const subscription of subscriptions) {
    if (!TIER_GRANTING_STATUSES.has(subscription.status)) continue;
    const tier = getPlanTier(getSubscriptionPlan(subscription));
    if (!tier) continue;

    const periodEndIso = getOptionalPeriodEnd(subscription);
    const periodEnd = periodEndIso ? Date.parse(periodEndIso) : 0;
    if (
      !best ||
      TIER_RANK[tier] > TIER_RANK[best.tier] ||
      (TIER_RANK[tier] === TIER_RANK[best.tier] && periodEnd > best.periodEnd)
    ) {
      best = { subscription, tier, periodEnd };
    }
  }

  return best ? { subscription: best.subscription, tier: best.tier } : null;
}

/**
 * Find the Supabase user for a Stripe customer.
 * Order: client_reference_id from checkout, stored stripe_customer_id, then the Stripe customer's e-mail.
 */
async function resolveUserId(customerId: string, preferredUserId?: string | null): Promise<string> {
  if (preferredUserId) return preferredUserId;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();

  if (error) throw error;
  if (profile) return profile.id as string;

  console.warn(`User not found for customer ${maskId(customerId)}, trying email lookup...`);

  const customer = await stripe.customers.retrieve(customerId);
  if (customer.deleted) {
    throw new Error('Customer deleted in Stripe');
  }
  const email = customer.email;
  if (!email) {
    throw new Error('No email found for customer');
  }

  const { data: profileByEmail, error: emailError } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (emailError) throw emailError;
  if (!profileByEmail) {
    throw new Error(`User not found for customer ${maskId(customerId)} (email lookup)`);
  }

  return profileByEmail.id as string;
}

/** Write one content-library subscription to entitlements (upsert by stripe_subscription_id). */
async function upsertEntitlement(
  userId: string,
  subscription: Stripe.Subscription,
  plan: Extract<SubscriptionPlan, { kind: 'content' }>
): Promise<void> {
  const { error } = await supabase
    .from('entitlements')
    .upsert(
      {
        user_id: userId,
        product: plan.product,
        status: subscription.status,
        stripe_subscription_id: subscription.id,
        stripe_price_id: getSubscriptionPriceId(subscription),
        billing_cycle: plan.cycle,
        trial_end: toIso(subscription.trial_end),
        current_period_end: getOptionalPeriodEnd(subscription),
        cancel_at_period_end: subscription.cancel_at_period_end ?? false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'stripe_subscription_id' }
    );

  if (error) throw error;
  console.log(`Entitlement ${plan.product} for user ${maskId(userId)} is ${subscription.status}`);
}

/**
 * Recalculate everything a Stripe customer is entitled to from ALL of their subscriptions:
 * - every content-library subscription (Rondopedia/Throwinpedia Premium, Pass) → entitlements row;
 * - profiles.subscription_tier = team > pro (TMC Pro or Pass) > free.
 *
 * Working from the full list (not from the single event) keeps a paid TMC Pro when a Pass is
 * cancelled, and is safe against events arriving out of order or twice.
 *
 * If the customer has never had a subscription that affects the TMC tier (only library Premium,
 * or prices this backend does not know), subscription_tier is left alone, so a tier set by hand
 * (e.g. a complimentary Pro) is not wiped by buying a library.
 */
async function syncCustomer(customerId: string, preferredUserId?: string | null): Promise<void> {
  const subscriptions = await listCustomerSubscriptions(customerId);
  const userId = await resolveUserId(customerId, preferredUserId);

  let hasTierSubscription = false;
  for (const subscription of subscriptions) {
    const plan = getSubscriptionPlan(subscription);
    if (!plan) {
      console.log(`Ignoring subscription ${maskId(subscription.id)} with an unknown price`);
      continue;
    }
    if (getPlanTier(plan)) hasTierSubscription = true;
    if (plan.kind === 'content') {
      await upsertEntitlement(userId, subscription, plan);
    }
  }

  const profileUpdate: Record<string, string | null> = { stripe_customer_id: customerId };
  const best = pickTierSubscription(subscriptions);
  if (hasTierSubscription) {
    profileUpdate.subscription_tier = best?.tier ?? 'free';
    profileUpdate.subscription_expires_at = best ? getSubscriptionPeriodEnd(best.subscription).toISOString() : null;
  }

  const { error } = await supabase.from('profiles').update(profileUpdate).eq('id', userId);
  if (error) throw error;

  if (hasTierSubscription) {
    console.log(
      `User ${maskId(userId)} tier ${profileUpdate.subscription_tier} (expires: ${profileUpdate.subscription_expires_at ?? 'never'})`
    );
  }

  if (best?.tier === 'team') {
    await ensureTeamForUser(userId, customerId);
  }
}

/**
 * Claim event for processing (INSERT-first idempotency pattern)
 * 
 * Returns { claimed: true } if we successfully claimed this event
 * Returns { claimed: false } if event was already processed (duplicate)
 * Throws on unexpected database errors
 */
const STALE_PROCESSING_MS = 5 * 60 * 1000;

async function claimEvent(eventId: string, eventType: string): Promise<{ claimed: boolean }> {
  const { error } = await supabase
    .from('stripe_webhook_events')
    .insert({
      event_id: eventId,
      event_type: eventType,
      status: 'processing',
    });

  if (!error) {
    return { claimed: true };
  }

  // Check if it's a duplicate key violation
  const isDuplicate = error.message?.toLowerCase().includes('duplicate') ||
                      error.code === '23505'; // PostgreSQL unique violation code

  if (isDuplicate) {
    const { data: existing, error: lookupError } = await supabase
      .from('stripe_webhook_events')
      .select('status, created_at')
      .eq('event_id', eventId)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    const processingStartedAt = existing?.created_at
      ? new Date(existing.created_at).getTime()
      : Number.NaN;
    const isStaleProcessing = existing?.status === 'processing' &&
      Number.isFinite(processingStartedAt) &&
      Date.now() - processingStartedAt >= STALE_PROCESSING_MS;
    const canRetry = existing?.status === 'error' || isStaleProcessing;

    if (!existing || !canRetry) {
      console.log(`Event ${eventId} already processing/processed (duplicate)`);
      return { claimed: false };
    }

    const retryStartedAt = new Date().toISOString();
    const { data: reclaimed, error: reclaimError } = await supabase
      .from('stripe_webhook_events')
      .update({
        status: 'processing',
        error_message: null,
        processed_at: null,
        created_at: retryStartedAt,
      })
      .eq('event_id', eventId)
      .eq('status', existing.status)
      .eq('created_at', existing.created_at)
      .select('event_id')
      .maybeSingle();

    if (reclaimError) {
      throw reclaimError;
    }

    if (reclaimed) {
      console.log(`Reclaimed ${existing.status} event ${eventId} for retry`);
      return { claimed: true };
    }

    console.log(`Event ${eventId} was claimed by another retry`);
    return { claimed: false };
  }

  // Unknown database error
  console.error('Unexpected error claiming event:', error);
  throw error;
}

/**
 * Mark event as successfully processed
 */
async function markEventSuccess(eventId: string): Promise<void> {
  await supabase
    .from('stripe_webhook_events')
    .update({
      status: 'success',
      processed_at: new Date().toISOString(),
    })
    .eq('event_id', eventId);
}

/**
 * Mark event as failed
 */
async function markEventError(eventId: string, errorMessage: string): Promise<void> {
  await supabase
    .from('stripe_webhook_events')
    .update({
      status: 'error',
      error_message: errorMessage,
      processed_at: new Date().toISOString(),
    })
    .eq('event_id', eventId);
}

/**
 * Create a team + team_members row for Club Premium checkout.
 * Idempotent — checks stripe_customer_id before creating.
 */
async function ensureTeamForUser(userId: string, customerId: string): Promise<void> {
  // Check if team already exists for this customer (idempotent)
  const { data: existingTeam } = await supabase
    .from('teams')
    .select('id')
    .eq('stripe_customer_id', customerId)
    .single();

  if (existingTeam) {
    console.log(`Team already exists for customer ${maskId(customerId)}, skipping creation`);
    return;
  }

  // Create team
  const { data: team, error: teamError } = await supabase
    .from('teams')
    .insert({
      name: 'My Club',
      owner_id: userId,
      stripe_customer_id: customerId,
      max_members: 5,
    })
    .select('id')
    .single();

  if (teamError || !team) {
    console.error('Failed to create team:', teamError);
    throw teamError;
  }

  console.log(`Created team ${maskId(team.id)} for user ${maskId(userId)}`);

  // Add owner as admin member
  const { error: memberError } = await supabase
    .from('team_members')
    .insert({
      team_id: team.id,
      user_id: userId,
      role: 'admin',
    });

  if (memberError) {
    console.error('Failed to add admin member:', memberError);
    throw memberError;
  }

  console.log(`Added user ${maskId(userId)} as admin of team ${maskId(team.id)}`);

  // Update user's team_id in profiles
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ team_id: team.id })
    .eq('id', userId);

  if (profileError) {
    console.error('Failed to update profile team_id:', profileError);
    throw profileError;
  }

  console.log(`Updated profile team_id for user ${maskId(userId)}`);
}

/**
 * Handle checkout.session.completed event
 * Uses client_reference_id (Supabase user ID set by create-checkout) as the primary lookup.
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
  console.log('Processing checkout session:', maskId(session.id));

  const subscriptionId = typeof session.subscription === 'string'
    ? session.subscription
    : session.subscription?.id;

  if (!subscriptionId) {
    console.log('No subscription in session, skipping');
    return;
  }

  const customerId = typeof session.customer === 'string'
    ? session.customer
    : session.customer?.id ?? getCustomerId(await retrieveSubscription(subscriptionId));

  // A UK billing address got past the visitor-country check: end the subscription before
  // it renews or the trial is charged. Money already taken is refunded by hand.
  if (isUkCountry(session.customer_details?.address?.country)) {
    await stripe.subscriptions.cancel(subscriptionId);
    console.warn(`UK billing address: cancelled ${maskId(subscriptionId)}, amount to refund ${session.amount_total ?? 0}`);
    await syncCustomer(customerId, session.client_reference_id);
    return;
  }

  await syncCustomer(customerId, session.client_reference_id);
  await sendPurchaseConfirmationEmail(stripe as unknown as BillingEmailStripe, session);
  await sendWelcomeEmail(session);
}

/** customer.subscription.created / updated / deleted */
async function handleSubscriptionChanged(
  subscription: Stripe.Subscription,
  previous?: Partial<Stripe.Subscription> | null,
): Promise<void> {
  console.log(`Processing subscription ${maskId(subscription.id)} (${subscription.status})`);
  await syncCustomer(getCustomerId(subscription));
  // E-mail 7 (docs/content-sites/emails) when a content subscriber cancels at period end.
  if (previous) {
    await sendCancellationScheduledEmail(
      stripe as unknown as BillingEmailStripe,
      subscription,
      previous,
    );
  }
}

/**
 * customer.subscription.trial_will_end (3 days before the trial ends).
 * Content subscriptions get e-mail 3 (docs/content-sites/emails).
 */
async function handleTrialWillEnd(subscription: Stripe.Subscription): Promise<void> {
  console.log(`Trial ends soon for subscription ${maskId(subscription.id)} (${toIso(subscription.trial_end) ?? 'unknown'})`);
  await syncCustomer(getCustomerId(subscription));
  await sendTrialEndingEmail(stripe as unknown as BillingEmailStripe, subscription);
}

/** invoice.payment_succeeded: renewal → refresh period end and access. */
async function handleInvoicePaid(invoice: Stripe.Invoice): Promise<void> {
  console.log('Processing paid invoice:', maskId(invoice.id));

  const customerId = invoice.customer as string;
  console.log(`Invoice paid: ${invoice.amount_paid / 100} ${invoice.currency?.toUpperCase()} from customer ${maskId(customerId)}`);

  if (!getSubscriptionIdFromInvoice(invoice as StripeInvoiceWithSubscription)) {
    console.log(`Invoice ${maskId(invoice.id)} is not for a subscription; skipping entitlement sync`);
    return;
  }

  await syncCustomer(customerId);
}

/**
 * invoice.payment_failed: Stripe retries the card; the subscription becomes past_due,
 * which keeps access for a short grace period (see has_library_access()).
 * Content subscriptions get e-mail 4 while Stripe will retry.
 */
async function handleInvoiceFailed(invoice: Stripe.Invoice): Promise<void> {
  console.log('Processing failed invoice:', maskId(invoice.id));

  const customerId = invoice.customer as string;
  console.warn(`Payment failed for customer ${maskId(customerId)}, attempt ${invoice.attempt_count}`);

  const subscriptionId = getSubscriptionIdFromInvoice(invoice as StripeInvoiceWithSubscription);
  if (!subscriptionId) return;
  await syncCustomer(customerId);
  await sendPaymentFailedEmail(stripe as unknown as BillingEmailStripe, invoice, subscriptionId);
}

/**
 * Main webhook handler
 */
const handler: Handler = async (event: HandlerEvent, _context: HandlerContext) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  // Verify required environment variables
  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Missing required environment variables');
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server configuration error' }),
    };
  }

  // Get signature header
  const signature = event.headers['stripe-signature'];
  if (!signature) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing signature' }),
    };
  }

  let stripeEvent: Stripe.Event;

  // Verify webhook signature
  try {
    stripeEvent = stripe.webhooks.constructEvent(
      event.body!,
      signature,
      STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('❌ Webhook signature verification failed:', message);
    return {
      statusCode: 400,
      body: JSON.stringify({ error: `Webhook Error: ${message}` }),
    };
  }

  // Rate limiting: max 20 webhook events per IP per minute
  // Liberal limit — Stripe retries legitimate events
  const clientIp = event.headers['x-forwarded-for'] || event.headers['client-ip'] || 'unknown';
  const rateCheck = checkRateLimit(
    typeof clientIp === 'string' ? clientIp : clientIp[0],
    { maxRequests: 20, windowMs: 60_000 }
  );
  if (!rateCheck.allowed) {
    console.warn(`Webhook rate limit exceeded for ${stripeEvent.type}`);
    return {
      statusCode: 429,
      body: JSON.stringify({ error: 'Rate limit exceeded' }),
    };
  }

  console.log(`📨 Received event: ${stripeEvent.type} (${stripeEvent.id})`);

  // IDEMPOTENCY CHECK - claim event first (INSERT-first pattern)
  let claimed = false;
  try {
    const result = await claimEvent(stripeEvent.id, stripeEvent.type);
    claimed = result.claimed;
    
    if (!claimed) {
      // Already processed - return success to prevent Stripe retries
      return {
        statusCode: 200,
        body: JSON.stringify({ received: true, duplicate: true }),
      };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('❌ Error claiming event:', message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Database error' }),
    };
  }

  // Process event
  try {
    switch (stripeEvent.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(stripeEvent.data.object as Stripe.Checkout.Session);
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionChanged(
          stripeEvent.data.object as Stripe.Subscription,
          stripeEvent.data.previous_attributes as Partial<Stripe.Subscription> | undefined,
        );
        break;

      case 'customer.subscription.created':
      case 'customer.subscription.deleted':
        await handleSubscriptionChanged(stripeEvent.data.object as Stripe.Subscription);
        break;

      case 'customer.subscription.trial_will_end':
        await handleTrialWillEnd(stripeEvent.data.object as Stripe.Subscription);
        break;

      case 'invoice.payment_succeeded':
        await handleInvoicePaid(stripeEvent.data.object as Stripe.Invoice);
        break;

      case 'invoice.payment_failed':
        await handleInvoiceFailed(stripeEvent.data.object as Stripe.Invoice);
        break;

      default:
        console.log(`ℹ️ Unhandled event type: ${stripeEvent.type}`);
    }

    // Mark as successfully processed
    await markEventSuccess(stripeEvent.id);

    return {
      statusCode: 200,
      body: JSON.stringify({ received: true }),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('❌ Error processing webhook:', message);
    
    // Mark as error
    await markEventError(stripeEvent.id, message);
    
    // Return 500 so Stripe retries
    return {
      statusCode: 500,
      body: JSON.stringify({ error: message }),
    };
  }
};

export {
  claimEvent,
  getSubscriptionPlan,
  getSubscriptionIdFromInvoice,
  getSubscriptionPeriodEnd,
  getSubscriptionPriceId,
  handler,
  isActivePaidStatus,
  pickTierSubscription,
};
