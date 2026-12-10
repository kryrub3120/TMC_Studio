import { describe, expect, it } from 'vitest';
import { CONTENT_PRICES, PRICING_CURRENCY, formatPrice, priceFor, yearlySavingPercent } from './pricing';

describe('content prices', () => {
  it('matches the Stripe prices from _contentStripeConfig.ts', () => {
    expect(CONTENT_PRICES.library.monthly).toEqual({ PLN: 19, EUR: 4.99, USD: 4.99 });
    expect(CONTENT_PRICES.library.yearly).toEqual({ PLN: 190, EUR: 49, USD: 49 });
    expect(CONTENT_PRICES.pass.monthly).toEqual({ PLN: 49, EUR: 11.99, USD: 11.99 });
    expect(CONTENT_PRICES.pass.yearly).toEqual({ PLN: 490, EUR: 119, USD: 119 });
  });

  it('shows each language in the currency of its market', () => {
    expect(PRICING_CURRENCY).toEqual({ en: 'USD', pl: 'PLN', es: 'EUR' });
  });

  it('formats amounts the way each market writes them', () => {
    expect(formatPrice(19, 'PLN')).toBe('19\u00A0zł');
    expect(formatPrice(190, 'PLN')).toBe('190\u00A0zł');
    expect(formatPrice(4.99, 'EUR')).toBe('4,99\u00A0€');
    expect(formatPrice(49, 'EUR')).toBe('49\u00A0€');
    expect(formatPrice(4.99, 'USD')).toBe('$4.99');
    expect(formatPrice(119, 'USD')).toBe('$119');
  });

  it('prints the price of a product for a language', () => {
    expect(priceFor('library', 'monthly', 'pl')).toBe('19\u00A0zł');
    expect(priceFor('library', 'yearly', 'pl')).toBe('190\u00A0zł');
    expect(priceFor('pass', 'monthly', 'pl')).toBe('49\u00A0zł');
    expect(priceFor('pass', 'yearly', 'pl')).toBe('490\u00A0zł');
    expect(priceFor('library', 'monthly', 'es')).toBe('4,99\u00A0€');
    expect(priceFor('library', 'yearly', 'es')).toBe('49\u00A0€');
    expect(priceFor('pass', 'monthly', 'es')).toBe('11,99\u00A0€');
    expect(priceFor('pass', 'yearly', 'es')).toBe('119\u00A0€');
    expect(priceFor('library', 'monthly', 'en')).toBe('$4.99');
    expect(priceFor('library', 'yearly', 'en')).toBe('$49');
    expect(priceFor('pass', 'monthly', 'en')).toBe('$11.99');
    expect(priceFor('pass', 'yearly', 'en')).toBe('$119');
  });

  it('reports the yearly saving as a whole percent', () => {
    expect(yearlySavingPercent('library', 'pl')).toBe(17);
    expect(yearlySavingPercent('pass', 'pl')).toBe(17);
    expect(yearlySavingPercent('library', 'es')).toBe(18);
    expect(yearlySavingPercent('pass', 'es')).toBe(17);
  });
});
