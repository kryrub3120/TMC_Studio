import { describe, expect, it } from 'vitest';
import { studioUrl } from './site';

describe('studioUrl', () => {
  it('includes language and UTM parameters', () => {
    const url = studioUrl('pl');
    expect(url).toContain('lang=pl');
    expect(url).toContain('utm_source=tacticsmadeclear.store');
    expect(url).toContain('utm_medium=referral');
  });
});