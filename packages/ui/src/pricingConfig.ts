/**
 * Shared Pricing Configuration for TMC Studio
 *
 * Single source of truth for:
 *   - Display prices (PricingPage, PricingModal)
 *   - Stripe Price IDs (must mirror netlify/functions/_stripeConfig.ts)
 *
 * STATUS: LIVE prices configured for the production Stripe account.
 */

export type Cycle = 'monthly' | 'yearly';

/**
 * Stripe Price IDs — must stay in sync with:
 *   - netlify/functions/_stripeConfig.ts  (backend)
 *   - apps/web/src/config/stripe.ts       (frontend config)
 * If the "stripe price IDs are in sync" test fails, fix all three.
 */
export const STRIPE_PRICES = {
  pro: {
    monthly: 'price_1U3JbYANogcZdSR3J6Nvw41T', // PLN 29 / $9 per month
    yearly: 'price_1U3JblANogcZdSR3PsBkwsqJ',  // PLN 290 / $90 per year
  },
  team: {
    monthly: 'price_1U3JadANogcZdSR3opimMNnN', // PLN 99 / $29 / €29 per month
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
 * Display prices (USD). EU consumers see VAT-inclusive amounts
 * via Stripe at checkout (see docs/STRIPE_TAX_SETUP.md).
 */
export const DISPLAY_PRICES: Record<'pro' | 'team', Record<Cycle, string>> = {
  pro: { monthly: '$9', yearly: '$90' },
  team: { monthly: '$29', yearly: '$290' },
};

export const DISPLAY_PRICES_PLN: Record<'pro' | 'team', Record<Cycle, string>> = {
  pro: { monthly: '29 PLN', yearly: '290 PLN' },
  team: { monthly: '99 PLN', yearly: '990 PLN' },
};

/** Spanish shows the Team price in euro. Pro has no euro price, so it stays in dollars. */
export const DISPLAY_PRICES_ES: Record<'pro' | 'team', Record<Cycle, string>> = {
  pro: DISPLAY_PRICES.pro,
  team: { monthly: '29 €', yearly: '290 €' },
};

export function getDisplayPrices(language: string) {
  if (language === 'pl') return DISPLAY_PRICES_PLN;
  return language === 'es' ? DISPLAY_PRICES_ES : DISPLAY_PRICES;
}

export type Currency = 'pln' | 'eur' | 'usd';

/** The two prices the Pass + Team warning adds up. The Pass mirrors packages/site-kit/src/pricing.ts. */
export const PASS_AMOUNTS: Record<Currency, Record<Cycle, number>> = {
  pln: { monthly: 49, yearly: 490 },
  eur: { monthly: 11.99, yearly: 119 },
  usd: { monthly: 11.99, yearly: 119 },
};

export const TEAM_AMOUNTS: Record<Currency, Record<Cycle, number>> = {
  pln: { monthly: 99, yearly: 990 },
  eur: { monthly: 29, yearly: 290 },
  usd: { monthly: 29, yearly: 290 },
};

/** `148 PLN`, `$40.99`, `40,99 €`: in the currency being charged, written for `language`. */
export function formatAmount(amount: number, currency: Currency, language: string): string {
  const fixed = Number.isInteger(Math.round(amount * 100) / 100) ? String(Math.round(amount)) : amount.toFixed(2);
  const value = language === 'en' ? fixed : fixed.replace('.', ',');
  if (currency === 'pln') return `${value} PLN`;
  if (currency === 'usd') return `$${value}`;
  return language === 'en' ? `€${value}` : `${value} €`;
}

/**
 * Annual savings calculation.
 * Pro:  $9/mo × 12 = $108 → $90/yr = saves $18 (17%)
 * Team: $29/mo × 12 = $348 → $290/yr = saves $58 (17%)
 */
export const SAVE_PERCENT = 17;

/** Monthly price used to calculate annual savings for display */
export const ANNUAL_SAVINGS: Record<'pro' | 'team', number> = {
  pro: 12 * 9 - 90,   // $18
  team: 12 * 29 - 290, // $58
};

/**
 * Get a readable savings string like "Save $18/yr (17%)"
 */
export function getSavingsText(plan: 'pro' | 'team'): string {
  const saved = ANNUAL_SAVINGS[plan];
  return `Save $${saved}/yr (${SAVE_PERCENT}%)`;
}
