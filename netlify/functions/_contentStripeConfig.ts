/**
 * Stripe prices for the content libraries (Rondopedia, Throwinpedia) and the Pass.
 *
 * Kept apart from _stripeConfig.ts on purpose: those are the TMC Studio Pro/Team prices,
 * mirrored in apps/web and packages/ui and checked by the "Stripe Config Consistency" tests.
 * These prices are sold only on the content sites and the store.
 *
 * STATUS: empty until the products are created in Stripe (task C6-1 in
 * docs/content-sites/TASKS.md). Price IDs are public, so they belong here, not in env vars.
 * Until a price is listed here, the webhook ignores subscriptions that use it.
 */

export type ContentProduct = 'rondo_premium' | 'throwin_premium' | 'pass';
export type ContentBillingCycle = 'monthly' | 'yearly';

export const CONTENT_PRICE_DETAILS: Record<string, { product: ContentProduct; cycle: ContentBillingCycle }> = {
  // C6-1: add one entry per price, e.g.
  // ['price_…']: { product: 'rondo_premium', cycle: 'monthly' },
};

/** The Pass includes TMC Studio Pro; the two library products do not change the TMC tier. */
export const CONTENT_PRODUCT_TMC_TIER: Record<ContentProduct, 'pro' | null> = {
  rondo_premium: null,
  throwin_premium: null,
  pass: 'pro',
};

export const CONTENT_PRODUCTS: readonly ContentProduct[] = ['rondo_premium', 'throwin_premium', 'pass'];

export function isContentProduct(value: unknown): value is ContentProduct {
  return typeof value === 'string' && (CONTENT_PRODUCTS as readonly string[]).includes(value);
}

/** Price ID for a product and billing cycle, or null while the price is not configured yet. */
export function getContentPriceId(product: ContentProduct, cycle: ContentBillingCycle): string | null {
  const entry = Object.entries(CONTENT_PRICE_DETAILS)
    .find(([, details]) => details.product === product && details.cycle === cycle);
  return entry?.[0] ?? null;
}

/** Products whose active subscription already includes `product` (the Pass includes both libraries). */
export function productsCovering(product: ContentProduct): ContentProduct[] {
  return product === 'pass' ? ['pass'] : [product, 'pass'];
}

export const CONTENT_TRIAL_DAYS = 7;
