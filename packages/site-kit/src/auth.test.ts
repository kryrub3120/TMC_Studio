import { describe, expect, it } from 'vitest';
import { safeNext } from './auth';

describe('sign-in destination', () => {
  it('keeps a local path with its query and fragment', () => {
    expect(safeNext('/pl/premium/?source=home#plans', '/')).toBe('/pl/premium/?source=home#plans');
  });

  it.each([
    'https://zla-strona.com',
    '//zla-strona.com',
    '/\\zla-strona.com',
    '/ /zla-strona.com',
    '/%2e%2e//zla-strona.com',
    '/pl/login/',
    '/auth/callback',
  ])('falls back for %s', (value) => {
    expect(safeNext(value, '/pl/account')).toBe('/pl/account');
  });
});
