import { describe, expect, it } from 'vitest';
import { authErrorKey } from './authErrors';

describe('authErrorKey', () => {
  it.each([
    [{ code: 'invalid_credentials', message: 'Invalid login credentials' }, 'auth.errorBadCredentials'],
    [{ message: 'Email not confirmed' }, 'auth.errorEmailNotConfirmed'],
    [{ status: 429, message: 'For security purposes, you can only request this after 30 seconds.' }, 'auth.errorTooMany'],
    [{ code: 'weak_password', message: 'Password should be at least 8 characters.' }, 'auth.errorWeakPassword'],
    [new Error('Failed to fetch'), 'auth.errorNetwork'],
    [new Error('auth.errorOfflineMode'), 'auth.errorOfflineMode'],
    [new Error('User already registered'), 'auth.errorGeneric'],
  ])('%o', (error, key) => {
    expect(authErrorKey(error)).toBe(key);
  });
});
