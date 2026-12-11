import type { SiteLanguage } from './types';

/**
 * Single source of truth for the prices shown on the content sites.
 *
 * The amounts mirror the Stripe prices in `netlify/functions/_contentStripeConfig.ts`
 * (task C6-1): every price is multi-currency, PLN is the default, EUR and USD are
 * currency options. The pricing page never hardcodes a number; it reads this file.
 *
 * Amounts are in major units (19, not 1900) because they are only displayed here.
 * Stripe keeps the authoritative minor units.
 */

export type PricingCurrency = 'PLN' | 'EUR' | 'USD';
export type PricingCycle = 'monthly' | 'yearly';
/** `library` is the Premium of the site you are on, `pass` covers both libraries. */
export type PricingProduct = 'library' | 'pass';

/** Each language shows the price in the currency of its market. */
export const PRICING_CURRENCY: Record<SiteLanguage, PricingCurrency> = {
  en: 'USD',
  pl: 'PLN',
  es: 'EUR',
};

export const CONTENT_PRICES: Record<
  PricingProduct,
  Record<PricingCycle, Record<PricingCurrency, number>>
> = {
  library: {
    monthly: { PLN: 19, EUR: 4.99, USD: 4.99 },
    yearly: { PLN: 190, EUR: 49, USD: 49 },
  },
  pass: {
    monthly: { PLN: 49, EUR: 11.99, USD: 11.99 },
    yearly: { PLN: 490, EUR: 119, USD: 119 },
  },
};

interface CurrencyFormat {
  symbol: string;
  position: 'before' | 'after';
  decimal: ',' | '.';
  /** Non-breaking space between the amount and the symbol. */
  space: string;
}

const CURRENCY_FORMAT: Record<PricingCurrency, CurrencyFormat> = {
  PLN: { symbol: 'zł', position: 'after', decimal: ',', space: '\u00A0' },
  EUR: { symbol: '€', position: 'after', decimal: ',', space: '\u00A0' },
  USD: { symbol: '$', position: 'before', decimal: '.', space: '' },
};

function formatAmount(amount: number, decimal: ',' | '.'): string {
  const fixed = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return decimal === ',' ? fixed.replace('.', ',') : fixed;
}

/** `19 zł`, `4,99 €`, `$4.99` — deterministic, so prerender and tests agree. */
export function formatPrice(amount: number, currency: PricingCurrency): string {
  const format = CURRENCY_FORMAT[currency];
  const value = formatAmount(amount, format.decimal);
  return format.position === 'before'
    ? `${format.symbol}${value}`
    : `${value}${format.space}${format.symbol}`;
}

/** Price of a product in the currency of `language`, ready to print. */
export function priceFor(
  product: PricingProduct,
  cycle: PricingCycle,
  language: SiteLanguage,
): string {
  const currency = PRICING_CURRENCY[language];
  return formatPrice(CONTENT_PRICES[product][cycle][currency], currency);
}

/** Whole percent saved by paying yearly instead of twelve monthly payments. */
export function yearlySavingPercent(product: PricingProduct, language: SiteLanguage): number {
  const currency = PRICING_CURRENCY[language];
  const monthly = CONTENT_PRICES[product].monthly[currency];
  const yearly = CONTENT_PRICES[product].yearly[currency];
  return Math.round((1 - yearly / (monthly * 12)) * 100);
}
