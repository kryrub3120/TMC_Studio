/**
 * Stripe prices for the content libraries (Rondopedia, Throwinpedia, Defensopedia) and the Pass.
 *
 * Kept apart from _stripeConfig.ts on purpose: those are the TMC Studio Pro/Team prices,
 * mirrored in apps/web and packages/ui and checked by the "Stripe Config Consistency" tests.
 * These prices are sold only on the content sites and the store.
 *
 * Price IDs are public, so they belong here, not in env vars. Test-mode (Sandbox) and live
 * prices have different IDs; the set in use follows STRIPE_SECRET_KEY (sk_test_… → test).
 * A price that is not listed for the current mode is ignored by the webhook and refused
 * by create-checkout ("Product not available yet").
 *
 * Every price is multi-currency (PLN default, EUR and USD as currency options):
 *   individual libraries: 19 PLN · 4.99 EUR · 4.99 USD per month; 190 PLN · 49 EUR · 49 USD per year
 *   pass:                             49 PLN · 11.99 EUR · 11.99 USD per month; 490 PLN · 119 EUR · 119 USD per year
 */

export type ContentProduct = 'rondo_premium' | 'throwin_premium' | 'defence_premium' | 'pass';
export type ContentBillingCycle = 'monthly' | 'yearly';
type ContentPriceDetails = Record<string, { product: ContentProduct; cycle: ContentBillingCycle }>;

/** Stripe Sandbox (test mode), created 2026-12-10 (task C6-1). */
export const CONTENT_PRICE_DETAILS_TEST: ContentPriceDetails = {
  price_1UlFrZANogcZdSR3ub1pWxyk: { product: 'rondo_premium', cycle: 'monthly' },
  price_1UlFrZANogcZdSR3WQm1s3pf: { product: 'rondo_premium', cycle: 'yearly' },
  price_1UlFt3ANogcZdSR3GQcbUQIa: { product: 'throwin_premium', cycle: 'monthly' },
  price_1UlFt3ANogcZdSR3qXsBbIVn: { product: 'throwin_premium', cycle: 'yearly' },
  price_1UpGO6ANogcZdSR3mLWzKAbH: { product: 'defence_premium', cycle: 'monthly' },
  price_1UpGO7ANogcZdSR3z7F98GGR: { product: 'defence_premium', cycle: 'yearly' },
  price_1UlFtxANogcZdSR3i52VdNOo: { product: 'pass', cycle: 'monthly' },
  price_1UlFtxANogcZdSR35qEAR3OP: { product: 'pass', cycle: 'yearly' },
};

/** Live mode, copied from the Sandbox with "Copy to live mode" on 2026-12-16 (task C6-1). */
export const CONTENT_PRICE_DETAILS_LIVE: ContentPriceDetails = {
  price_1UnFqCANogcZdSR3jpj9w4lJ: { product: 'rondo_premium', cycle: 'monthly' },
  price_1UnFqCANogcZdSR3JT11v9Vr: { product: 'rondo_premium', cycle: 'yearly' },
  price_1UnFqdANogcZdSR34dk1ud0H: { product: 'throwin_premium', cycle: 'monthly' },
  price_1UnFqdANogcZdSR3x46kDOkT: { product: 'throwin_premium', cycle: 'yearly' },
  price_1UnFr1ANogcZdSR3d4RyY9cH: { product: 'pass', cycle: 'monthly' },
  price_1UnFr1ANogcZdSR3dRSnbYqO: { product: 'pass', cycle: 'yearly' },
};

export function isStripeTestKey(secretKey: string | undefined): boolean {
  return !!secretKey && /^(sk|rk)_test_/.test(secretKey);
}

export function selectContentPriceDetails(secretKey: string | undefined): ContentPriceDetails {
  return isStripeTestKey(secretKey) ? CONTENT_PRICE_DETAILS_TEST : CONTENT_PRICE_DETAILS_LIVE;
}

/** Prices for the Stripe mode of this deployment (a copy, so tests can change it safely). */
export const CONTENT_PRICE_DETAILS: ContentPriceDetails = {
  ...selectContentPriceDetails(process.env.STRIPE_SECRET_KEY),
};

/** The Pass includes TMC Studio Pro; the individual library products do not change the TMC tier. */
export const CONTENT_PRODUCT_TMC_TIER: Record<ContentProduct, 'pro' | null> = {
  rondo_premium: null,
  throwin_premium: null,
  defence_premium: null,
  pass: 'pro',
};

export const CONTENT_PRODUCTS: readonly ContentProduct[] = ['rondo_premium', 'throwin_premium', 'defence_premium', 'pass'];

export function isContentProduct(value: unknown): value is ContentProduct {
  return typeof value === 'string' && (CONTENT_PRODUCTS as readonly string[]).includes(value);
}

/** Price ID for a product and billing cycle, or null while the price is not configured yet. */
export function getContentPriceId(product: ContentProduct, cycle: ContentBillingCycle): string | null {
  const entry = Object.entries(CONTENT_PRICE_DETAILS)
    .find(([, details]) => details.product === product && details.cycle === cycle);
  return entry?.[0] ?? null;
}

/** Products whose active subscription already includes `product` (the Pass includes all three libraries). */
export function productsCovering(product: ContentProduct): ContentProduct[] {
  return product === 'pass' ? ['pass'] : [product, 'pass'];
}

export const CONTENT_TRIAL_DAYS = 7;
