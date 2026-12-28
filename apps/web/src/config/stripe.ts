/**
 * Stripe Configuration
 * TMC Studio - Centralized payment config (FRONTEND)
 *
 * STATUS: LIVE prices configured for the production Stripe account.
 *
 * MUST stay in sync with netlify/functions/_stripeConfig.ts (backend).
 * If the test "stripe price IDs are in sync" fails, fix both files.
 */

/**
 * Stripe Price IDs for subscriptions
 *
 * Retrieved from Stripe Dashboard on 2026-08-11
 * Mode: LIVE
 */
export const STRIPE_PRICES = {
  pro: {
    monthly: 'price_1U3JbYANogcZdSR3J6Nvw41T', // PLN 29 / $9 / €9 per month
    yearly: 'price_1U3JblANogcZdSR3PsBkwsqJ',  // PLN 290 / $90 / €90 per year
  },
  team: {
    monthly: 'price_1UrVPWANogcZdSR35ZJPddkC', // PLN 99 / $29 / €29 per month
    yearly: 'price_1U3Jb7ANogcZdSR32Kqr5Jx5',  // PLN 990 / $290 / €290 per year
  },
} as const;

export const LEGACY_STRIPE_PRICES = {
  pro: {
    monthly: 'price_1SnQvaANogcZdSR39JL60iCS',
    yearly: 'price_1SnQvaANogcZdSR3f6Pv3xZ8',
  },
  team: {
    monthly: 'price_1SnQvzANogcZdSR3BiUrQvqc',
    yearly: 'price_1SnQwfANogcZdSR3Kdp2j8FB',
  },
} as const;

/**
 * Map Stripe Price IDs to subscription tiers
 * Used by webhook to determine which tier to assign
 */
export const PRICE_TO_TIER: Record<string, 'free' | 'pro' | 'team'> = {
  // Pro plans
  [STRIPE_PRICES.pro.monthly]: 'pro',
  [STRIPE_PRICES.pro.yearly]: 'pro',
  
  // Team plans
  [STRIPE_PRICES.team.monthly]: 'team',
  [STRIPE_PRICES.team.yearly]: 'team',
  [LEGACY_STRIPE_PRICES.pro.monthly]: 'pro',
  [LEGACY_STRIPE_PRICES.pro.yearly]: 'pro',
  [LEGACY_STRIPE_PRICES.team.monthly]: 'team',
  [LEGACY_STRIPE_PRICES.team.yearly]: 'team',
  // The first Team monthly price: Stripe will not add euro to a used price, so a new one replaced it.
  // Subscriptions bought on it stay Team.
  price_1U3JadANogcZdSR3opimMNnN: 'team',
} as const;

/**
 * Stripe Lookup Keys (for reference)
 * These can be used instead of Price IDs if configured in Stripe
 */
export const STRIPE_LOOKUP_KEYS = {
  pro: {
    monthly: 'tmc_pro_monthly',
    yearly: 'tmc_pro_yearly',
  },
  team: {
    monthly: 'tmc_team_monthly',
    yearly: 'tmc_team_yearly',
  },
} as const;

/**
 * Helper: Get tier from Price ID
 * Returns 'free' if Price ID not found (fallback)
 */
export function getTierFromPriceId(priceId: string): 'free' | 'pro' | 'team' {
  return PRICE_TO_TIER[priceId] ?? 'free';
}

/**
 * Helper: Validate Price ID exists in config
 */
export function isValidPriceId(priceId: string): boolean {
  return priceId in PRICE_TO_TIER;
}
