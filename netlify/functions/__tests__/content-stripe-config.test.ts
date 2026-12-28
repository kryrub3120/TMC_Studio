/**
 * Content-library price configuration (task C6-1): test-mode and live price sets,
 * chosen by the Stripe secret key of the deployment.
 */
import { describe, expect, it } from 'vitest';
import {
  CONTENT_PRICE_DETAILS_LIVE,
  CONTENT_PRICE_DETAILS_TEST,
  CONTENT_PRODUCTS,
  isStripeTestKey,
  selectContentPriceDetails,
} from '../_contentStripeConfig';
import { PRICE_DETAILS } from '../_stripeConfig';
import { DEFENCE_SALE_OPEN } from '../../../packages/site-kit/src/defenceSale';

describe('content Stripe prices', () => {
  it('recognises test keys only', () => {
    expect(isStripeTestKey('sk_test_abc')).toBe(true);
    expect(isStripeTestKey('rk_test_abc')).toBe(true);
    expect(isStripeTestKey('sk_live_abc')).toBe(false);
    expect(isStripeTestKey('')).toBe(false);
    expect(isStripeTestKey(undefined)).toBe(false);
  });

  it('uses test prices with a test key and live prices otherwise', () => {
    expect(selectContentPriceDetails('sk_test_abc')).toBe(CONTENT_PRICE_DETAILS_TEST);
    expect(selectContentPriceDetails('sk_live_abc')).toBe(CONTENT_PRICE_DETAILS_LIVE);
    expect(selectContentPriceDetails(undefined)).toBe(CONTENT_PRICE_DETAILS_LIVE);
  });

  it.each([
    ['test', CONTENT_PRICE_DETAILS_TEST],
    ['live', CONTENT_PRICE_DETAILS_LIVE],
  ])('%s set has at most one price per product and cycle', (_mode, details) => {
    const pairs = Object.values(details).map((d) => `${d.product}/${d.cycle}`);
    expect(new Set(pairs).size).toBe(pairs.length);
    for (const id of Object.keys(details)) expect(id).toMatch(/^price_/);
  });

  it.each([
    ['test', CONTENT_PRICE_DETAILS_TEST],
    ['live', CONTENT_PRICE_DETAILS_LIVE],
  ])('%s set covers both cycles for released products', (mode, details) => {
    const pairs = new Set(Object.values(details).map((d) => `${d.product}/${d.cycle}`));
    for (const product of CONTENT_PRODUCTS) {
      // Opening the Defensopedia sale requires its live prices; they may be registered earlier.
      if (mode === 'live' && product === 'defence_premium' && !DEFENCE_SALE_OPEN) continue;
      expect(pairs.has(`${product}/monthly`)).toBe(true);
      expect(pairs.has(`${product}/yearly`)).toBe(true);
    }
  });

  it('never reuses a TMC Studio price', () => {
    const tmc = new Set(Object.keys(PRICE_DETAILS));
    for (const id of [...Object.keys(CONTENT_PRICE_DETAILS_TEST), ...Object.keys(CONTENT_PRICE_DETAILS_LIVE)]) {
      expect(tmc.has(id)).toBe(false);
    }
  });
});
