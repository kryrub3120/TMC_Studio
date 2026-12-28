/**
 * Netlify Function: Create Stripe Checkout Session
 * TMC Studio - Subscription checkout with auth verification
 *
 * Security:
 * - Requires valid Supabase JWT (Authorization header)
 * - client_reference_id set from authenticated user, NOT from body
 * - customer_id/email from user profile, NOT from body
 * - priceId validated against allowlist in _stripeConfig.ts
 * - no second TMC Studio subscription: a customer paying for the plan or a higher one is refused (409);
 *   a Pro subscriber buying Team or the Pass, and a library Premium subscriber buying the Pass,
 *   change that subscription instead (_planChange.ts)
 * - content products ({ product, cycle }) map to prices in _contentStripeConfig.ts;
 *   7-day trial once per user and product, no second subscription for access the user already has
 * - successUrl/cancelUrl validated against CORS allowlist (content checkout: absolute URLs on a content site)
 * - checkout shows the withdrawal consent and the Terms link (_checkoutConsent.ts)
 * - CORS restricted to allowed origins
 */

import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { checkRateLimit } from './_rateLimit';
import { getCorsHeaders, handlePreflight } from './_cors';
import { verifyAuth, AuthError } from './_auth';
import {
  STRIPE_PRICES,
  getBillingCycleFromPriceId,
  getTierFromPriceId,
} from './_stripeConfig';
import {
  CONTENT_PRICE_DETAILS,
  CONTENT_PRODUCT_TMC_TIER,
  CONTENT_TRIAL_DAYS,
  getContentPriceId,
  isContentProduct,
  isStripeTestKey,
  productsCovering,
  type ContentBillingCycle,
  type ContentProduct,
} from './_contentStripeConfig';
import { CONTENT_SITE_ORIGINS } from './_contentSites';
import { DEFENCE_SALE_OPEN } from '../../packages/site-kit/src/defenceSale';
import {
  SUBMIT_NOTE,
  TERMS_CONSENT_VERSION,
  consentMessage,
  type CheckoutLocale,
} from './_checkoutConsent';
import { UK_UNAVAILABLE_MESSAGE, isUkCountry, requestCountry } from './_ukBlock';
import { createPlanChangeSession } from './_planChange';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-12-15.clover',
});

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

/**
 * Validated price IDs from backend config.
 * Keys are the actual price IDs that are allowed.
 */
const ALLOWED_PRICE_IDS: ReadonlySet<string> = new Set([
  STRIPE_PRICES.pro.monthly,
  STRIPE_PRICES.pro.yearly,
  STRIPE_PRICES.team.monthly,
  STRIPE_PRICES.team.yearly,
]);

/**
 * Allowed origins for success/cancel URLs.
 * Only path-based URLs under these origins are accepted.
 */
const ALLOWED_URL_ORIGINS: ReadonlySet<string> = new Set([
  'https://tmcstudio.app',
  'https://www.tmcstudio.app',
  ...CONTENT_SITE_ORIGINS,
  'http://localhost:5173',
  'http://localhost:8888',
]);

/**
 * Validate that a redirect URL is safe to use.
 * Accepts only paths (e.g. /app?checkout=success) or full URLs
 * whose origin is in the allowlist.
 */
function isValidRedirectUrl(url: string): boolean {
  try {
    const parsed = new URL(url, 'https://tmcstudio.app'); // base for relative

    // Relative URL (no protocol) — always safe, use as-is
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return true;
    }

    // Full URL — must be in allowlist
    return ALLOWED_URL_ORIGINS.has(parsed.origin);
  } catch {
    return false;
  }
}

function isMissingStripeCustomer(error: unknown): error is Stripe.errors.StripeError {
  return (
    error instanceof Stripe.errors.StripeError &&
    error.code === 'resource_missing' &&
    (error.param === 'customer' || error.message.includes('No such customer'))
  );
}

const ACCESS_STATUSES = new Set(['active', 'trialing', 'past_due']);

const TIER_RANK = { free: 0, pro: 1, team: 2 } as const;

const ALREADY_PAID_MESSAGE: Record<CheckoutLocale, string> = {
  pl: 'To konto ma już ten plan, więc nie pobierzemy opłaty drugi raz. Szczegóły są w „Konto i ustawienia”.',
  en: 'This account already has this plan, so you will not be charged twice. See “Account and settings”.',
  es: 'Esta cuenta ya tiene este plan, así que no se te cobrará dos veces. Míralo en «Cuenta y ajustes».',
};

const PAYMENT_DUE_MESSAGE: Record<CheckoutLocale, string> = {
  pl: 'Ostatnia płatność nie przeszła. Uregulujesz ją w „Zarządzaj subskrypcją”, a potem zmienisz plan.',
  en: 'The last payment failed. Settle it under “Manage subscription”, then change your plan.',
  es: 'El último pago ha fallado. Resuélvelo en «Gestionar suscripción» y después cambia de plan.',
};

/** Shown only by an app loaded before the warning existed; a current one draws its own window. */
const PASS_HELD_MESSAGE: Record<CheckoutLocale, string> = {
  pl: 'Masz Tactics Made Clear Pass, a Team go nie zastępuje. Odśwież stronę, żeby potwierdzić zakup.',
  en: 'You have Tactics Made Clear Pass and Team does not replace it. Reload the page to confirm the purchase.',
  es: 'Tienes Tactics Made Clear Pass y Team no lo sustituye. Recarga la página para confirmar la compra.',
};

/**
 * What this customer is paying for now. Asked of Stripe, not of the profile:
 * a plan set by hand has no subscription to double.
 */
async function paidSubscriptions(customerId: string): Promise<Stripe.Subscription[]> {
  try {
    const { data } = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 100 });
    return data.filter((subscription) => ACCESS_STATUSES.has(subscription.status));
  } catch (error) {
    // A customer left from Test Mode pays for nothing; the checkout below replaces it.
    if (isMissingStripeCustomer(error)) return [];
    throw error;
  }
}

/** The TMC Studio plan those subscriptions give, the Pass counted as Pro. */
function paidPlanRank(subscriptions: Stripe.Subscription[]): number {
  return Math.max(0, ...subscriptions.flatMap((subscription) => subscription.items.data.map(({ price }) => {
    const content = CONTENT_PRICE_DETAILS[price.id];
    const tier = content ? CONTENT_PRODUCT_TMC_TIER[content.product] : getTierFromPriceId(price.id);
    return TIER_RANK[tier ?? 'free'];
  })));
}

type ContentCheckout =
  | { ok: true; priceId: string; trialDays: number | null }
  | { ok: false; statusCode: number; error: string };

/**
 * Resolve a content-library checkout: price for product + cycle, trial eligibility
 * (once per user and product, judged from every entitlements row ever written for them),
 * and refusal when an active subscription already covers the product.
 */
async function resolveContentCheckout(
  userId: string,
  product: unknown,
  cycle: unknown
): Promise<ContentCheckout> {
  if (!isContentProduct(product) || (cycle !== 'monthly' && cycle !== 'yearly')) {
    return { ok: false, statusCode: 400, error: 'Invalid product' };
  }
  const priceId = getContentPriceId(product as ContentProduct, cycle as ContentBillingCycle);
  // Hidden buttons are not enough: live prices may be configured before the sale opens. Sandbox stays buyable.
  const closed = product === 'defence_premium' && !DEFENCE_SALE_OPEN && !isStripeTestKey(process.env.STRIPE_SECRET_KEY);
  if (!priceId || closed) {
    return { ok: false, statusCode: 400, error: 'Product not available yet' };
  }

  const { data: rows, error } = await supabase
    .from('entitlements')
    .select('product, status')
    .eq('user_id', userId);
  if (error) throw error;

  const entitlements = (rows ?? []) as Array<{ product: string; status: string }>;
  const covering = productsCovering(product);
  if (entitlements.some((e) => covering.includes(e.product as ContentProduct) && ACCESS_STATUSES.has(e.status))) {
    return { ok: false, statusCode: 409, error: 'Already subscribed' };
  }

  const hadProductBefore = entitlements.some((e) => e.product === product);
  return { ok: true, priceId, trialDays: hadProductBefore ? null : CONTENT_TRIAL_DAYS };
}

/** Content sites send full URLs on their own domains; Stripe needs absolute URLs anyway. */
function isAbsoluteContentUrl(url: string): boolean {
  try {
    return (CONTENT_SITE_ORIGINS as readonly string[]).includes(new URL(url).origin)
      || (url.startsWith('http://localhost') && ALLOWED_URL_ORIGINS.has(new URL(url).origin));
  } catch {
    return false;
  }
}

function getCheckoutLocale(value: unknown): CheckoutLocale {
  return value === 'pl' || value === 'es' ? value : 'en';
}

const handler: Handler = async (event: HandlerEvent, _context: HandlerContext) => {
  // ── CORS ──────────────────────────────────────────────────────
  const origin =
    typeof event.headers.origin === 'string'
      ? event.headers.origin
      : undefined;
  const corsHeaders = getCorsHeaders(origin);
  if (!corsHeaders) {
    return {
      statusCode: 403,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Origin not allowed' }),
    };
  }

  const preflight = handlePreflight(event);
  if (preflight) return preflight;

  // ── Rate limiting ─────────────────────────────────────────────
  const clientIp =
    event.headers['x-forwarded-for'] ||
    event.headers['client-ip'] ||
    'unknown';
  const rateCheck = checkRateLimit(
    typeof clientIp === 'string' ? clientIp : clientIp[0],
    { maxRequests: 5, windowMs: 60_000 }
  );
  if (!rateCheck.allowed) {
    return {
      statusCode: 429,
      headers: {
        'Retry-After': String(rateCheck.retryAfter),
        ...corsHeaders.headers,
      },
      body: JSON.stringify({ error: 'Too many requests. Please try again later.' }),
    };
  }

  // ── Method check ──────────────────────────────────────────────
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      ...corsHeaders,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  // ── Stripe key check ──────────────────────────────────────────
  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('STRIPE_SECRET_KEY not configured');
    return {
      statusCode: 500,
      ...corsHeaders,
      body: JSON.stringify({ error: 'Payment system not configured' }),
    };
  }

  try {
    // ══════════════════════════════════════════════════════════════
    // SECURITY: Verify auth FIRST — all subsequent data comes from
    // the authenticated user, not from the request body.
    // ══════════════════════════════════════════════════════════════
    const authUser = await verifyAuth(event.headers.authorization);

    // ── Parse body (only trusted fields) ─────────────────────────
    const body: {
      priceId?: string;
      product?: string;
      cycle?: string;
      successUrl?: string;
      cancelUrl?: string;
      locale?: string;
      /** The buyer has seen the Pass + Team warning and wants both. */
      passConfirmed?: boolean;
    } = JSON.parse(event.body || '{}');

    const { successUrl, cancelUrl } = body;
    const checkoutLocale = getCheckoutLocale(body.locale);
    const isContentCheckout = body.product !== undefined;
    // Content and Team prices carry PLN, EUR and USD; the Pro price PLN and USD.
    const hasEuroPrice = isContentCheckout
      || body.priceId === STRIPE_PRICES.team.monthly || body.priceId === STRIPE_PRICES.team.yearly;
    let checkoutCurrency: string = checkoutLocale === 'pl'
      ? 'pln'
      : hasEuroPrice && checkoutLocale === 'es' ? 'eur' : 'usd';

    // ── No UK sales until UK VAT registration (webhook re-checks the billing address) ──
    if (isUkCountry(requestCountry(event.headers))) {
      return {
        statusCode: 403,
        ...corsHeaders,
        body: JSON.stringify({ error: UK_UNAVAILABLE_MESSAGE[checkoutLocale], code: 'country_unavailable' }),
      };
    }

    // ── Content products (Rondopedia / Throwinpedia Premium, Pass) ──
    let priceId = body.priceId;
    let trialDays: number | null = null;
    if (isContentCheckout) {
      const content = await resolveContentCheckout(authUser.id, body.product, body.cycle);
      if (!content.ok) {
        return {
          statusCode: content.statusCode,
          ...corsHeaders,
          body: JSON.stringify({ error: content.error }),
        };
      }
      priceId = content.priceId;
      trialDays = content.trialDays;
    }

    // ── Validate priceId ─────────────────────────────────────────
    if (!priceId) {
      return {
        statusCode: 400,
        ...corsHeaders,
        body: JSON.stringify({ error: 'Price ID is required' }),
      };
    }

    if (!isContentCheckout && !ALLOWED_PRICE_IDS.has(priceId)) {
      return {
        statusCode: 400,
        ...corsHeaders,
        body: JSON.stringify({ error: 'Invalid price ID' }),
      };
    }

    // ── Validate redirect URLs ───────────────────────────────────
    if (!successUrl || !cancelUrl) {
      return {
        statusCode: 400,
        ...corsHeaders,
        body: JSON.stringify({ error: 'Success and cancel URLs are required' }),
      };
    }

    if (
      !isValidRedirectUrl(successUrl) || !isValidRedirectUrl(cancelUrl)
      || (isContentCheckout && (!isAbsoluteContentUrl(successUrl) || !isAbsoluteContentUrl(cancelUrl)))
    ) {
      return {
        statusCode: 400,
        ...corsHeaders,
        body: JSON.stringify({ error: 'Invalid redirect URL' }),
      };
    }

    // ── Get user profile for stripe_customer_id ──────────────────
    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id')
      .eq('id', authUser.id)
      .single();

    // ── No second subscription for a plan already paid for ───────
    const customerId = profile?.stripe_customer_id;
    const paid = customerId && (!isContentCheckout || body.product === 'pass')
      ? await paidSubscriptions(customerId)
      : [];
    if (!isContentCheckout && paidPlanRank(paid) >= TIER_RANK[getTierFromPriceId(priceId)]) {
      return {
        statusCode: 409,
        ...corsHeaders,
        body: JSON.stringify({ error: ALREADY_PAID_MESSAGE[checkoutLocale], code: 'already_subscribed' }),
      };
    }

    // ── Team next to a Pass: both stay, so the buyer confirms that first ──
    const pass = paid.find((subscription) =>
      CONTENT_PRICE_DETAILS[subscription.items.data[0]?.price.id ?? '']?.product === 'pass');
    if (!isContentCheckout && pass && getTierFromPriceId(priceId) === 'team' && body.passConfirmed !== true) {
      return {
        statusCode: 409,
        ...corsHeaders,
        body: JSON.stringify({
          error: PASS_HELD_MESSAGE[checkoutLocale],
          code: 'pass_held',
          currency: pass.currency,
          passCycle: CONTENT_PRICE_DETAILS[pass.items.data[0].price.id].cycle,
        }),
      };
    }

    // Stripe refuses a second subscription in another currency, so the one already paid in wins.
    const paidCurrency = paid[0]?.currency;
    if (!isContentCheckout && paidCurrency && (paidCurrency !== 'eur' || hasEuroPrice)) {
      checkoutCurrency = paidCurrency;
    }

    // ── Moving to a plan that includes what is paid: change that subscription ──
    // Team includes TMC Studio Pro. The Pass includes Pro and the libraries. A Pass is never
    // replaced by Team, because it also pays for the libraries. Pro goes first (it costs more);
    // the webhook ends whatever else the Pass covers.
    const owned = (matches: (priceId: string) => boolean) =>
      paid.filter((subscription) => matches(subscription.items.data[0]?.price.id ?? ''));
    const pro = owned((id) => getTierFromPriceId(id) === 'pro');
    const covered = isContentCheckout
      ? [...pro, ...owned((id) => (CONTENT_PRICE_DETAILS[id]?.product ?? 'pass') !== 'pass')]
      : getTierFromPriceId(priceId) === 'team' ? pro : [];
    if (customerId && covered.length > 0) {
      if (covered.some((subscription) => subscription.status === 'past_due')) {
        return {
          statusCode: 409,
          ...corsHeaders,
          body: JSON.stringify({ error: PAYMENT_DUE_MESSAGE[checkoutLocale], code: 'payment_due' }),
        };
      }
      const absolute = (url: string) => new URL(url, origin ?? 'https://tmcstudio.app');
      const done = absolute(successUrl);
      // The app waits for this plan: the account is already paid, so "not Free" says nothing.
      if (!isContentCheckout) done.searchParams.set('plan', 'team');
      const change = await createPlanChangeSession(stripe, {
        customerId,
        subscription: covered[0],
        priceId,
        locale: checkoutLocale,
        returnUrl: absolute(cancelUrl).href,
        doneUrl: done.href,
      });
      return { statusCode: 200, ...corsHeaders, body: JSON.stringify({ url: change.url }) };
    }

    // ── Determine tier from priceId ──────────────────────────────
    const tier = isContentCheckout ? 'content' : getTierFromPriceId(priceId);
    const billingCycle = isContentCheckout ? (body.cycle as ContentBillingCycle) : getBillingCycleFromPriceId(priceId);
    if (!billingCycle) {
      return {
        statusCode: 400,
        ...corsHeaders,
        body: JSON.stringify({ error: 'Invalid price ID' }),
      };
    }

    // ── Build session params ─────────────────────────────────────
    // NOTE: client_reference_id is set from AUTH, not from body.
    // customer and customer_email are set from the profile/auth.
    const checkoutMetadata = {
      source: isContentCheckout ? 'content-site' : 'tmc-studio-web',
      user_id: authUser.id,
      plan: tier,
      ...(isContentCheckout ? { product: String(body.product) } : {}),
      billing_cycle: billingCycle,
      checkout_currency: checkoutCurrency,
      locale: checkoutLocale,
      terms_consent_version: TERMS_CONSENT_VERSION,
      withdrawal_consent_required: 'true',
      created_at: new Date().toISOString(),
    };

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: 'subscription',
      locale: checkoutLocale,
      currency: checkoutCurrency,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
      automatic_tax: { enabled: true },
      billing_address_collection: 'required',
      tax_id_collection: { enabled: true },
      consent_collection: { terms_of_service: 'required' },
      custom_text: {
        terms_of_service_acceptance: {
          message: consentMessage(isContentCheckout, checkoutLocale),
        },
        submit: { message: SUBMIT_NOTE[checkoutLocale] },
      },
      metadata: checkoutMetadata,
      // CRITICAL: client_reference_id = auth user ID (for webhook)
      client_reference_id: authUser.id,
      // Use existing Stripe customer if available
      ...(profile?.stripe_customer_id
        ? {
            customer: profile.stripe_customer_id,
            customer_update: {
              address: 'auto',
              name: 'auto',
            },
          }
        : { customer_email: authUser.email || undefined }),
      subscription_data: {
        metadata: checkoutMetadata,
        ...(trialDays ? { trial_period_days: trialDays } : {}),
      },
    };

    // ── Create checkout session ──────────────────────────────────
    // Accounts used before the LIVE migration can still reference a Test Mode
    // customer. Recover once by clearing that stale ID and letting Checkout
    // create a customer in the current Stripe mode.
    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.create(sessionParams);
    } catch (error) {
      if (!profile?.stripe_customer_id || !isMissingStripeCustomer(error)) {
        throw error;
      }

      const { error: profileUpdateError } = await supabase
        .from('profiles')
        .update({ stripe_customer_id: null })
        .eq('id', authUser.id);
      if (profileUpdateError) throw profileUpdateError;

      const retryParams: Stripe.Checkout.SessionCreateParams = {
        ...sessionParams,
        customer_email: authUser.email || undefined,
      };
      delete retryParams.customer;
      delete retryParams.customer_update;
      session = await stripe.checkout.sessions.create(retryParams);
    }

    return {
      statusCode: 200,
      ...corsHeaders,
      body: JSON.stringify({
        sessionId: session.id,
        url: session.url,
      }),
    };
  } catch (error) {
    console.error('Checkout error:', error);

    if (error instanceof AuthError) {
      return {
        statusCode: error.statusCode,
        ...corsHeaders,
        body: JSON.stringify({ error: error.message }),
      };
    }

    if (error instanceof Stripe.errors.StripeError) {
      return {
        statusCode: 400,
        ...corsHeaders,
        body: JSON.stringify({ error: error.message }),
      };
    }

    return {
      statusCode: 500,
      ...corsHeaders,
      body: JSON.stringify({ error: 'Failed to create checkout session' }),
    };
  }
};

export { handler };
