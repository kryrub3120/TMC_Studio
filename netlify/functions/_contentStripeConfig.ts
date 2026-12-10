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
