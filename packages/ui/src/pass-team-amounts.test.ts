import { describe, expect, it } from 'vitest';
import { CONTENT_PRICES } from '../../site-kit/src/pricing';
import { PASS_AMOUNTS, TEAM_AMOUNTS, formatAmount, getDisplayPrices } from './pricingConfig';

describe('amounts in the Pass + Team warning', () => {
  it('matches the Pass prices shown on the sites', () => {
    for (const cycle of ['monthly', 'yearly'] as const) {
      for (const currency of ['pln', 'eur', 'usd'] as const) {
        expect(PASS_AMOUNTS[currency][cycle]).toBe(CONTENT_PRICES.pass[cycle][currency.toUpperCase() as 'PLN']);
      }
    }
  });

  it('matches the Team price on the cards', () => {
    for (const cycle of ['monthly', 'yearly'] as const) {
      expect(formatAmount(TEAM_AMOUNTS.pln[cycle], 'pln', 'pl')).toBe(getDisplayPrices('pl').team[cycle]);
      expect(formatAmount(TEAM_AMOUNTS.usd[cycle], 'usd', 'en')).toBe(getDisplayPrices('en').team[cycle]);
      expect(formatAmount(TEAM_AMOUNTS.eur[cycle], 'eur', 'es')).toBe(getDisplayPrices('es').team[cycle]);
    }
  });

  it('shows every Spanish TMC Studio price in euro', () => {
    expect(getDisplayPrices('es')).toEqual({ pro: { monthly: '9 €', yearly: '90 €' }, team: { monthly: '29 €', yearly: '290 €' } });
  });

  it('writes the sums', () => {
    expect(formatAmount(99 + 49, 'pln', 'pl')).toBe('148 PLN');
    expect(formatAmount(29 + 11.99, 'usd', 'en')).toBe('$40.99');
    expect(formatAmount(29 + 11.99, 'eur', 'es')).toBe('40,99 €');
    expect(formatAmount(290 + 119, 'eur', 'en')).toBe('€409');
  });
});
