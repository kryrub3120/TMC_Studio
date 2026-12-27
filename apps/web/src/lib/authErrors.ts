/**
 * Supabase Auth errors are English sentences: turn them into translation keys.
 * A wrong password and an unknown address give the same answer on purpose.
 */
export function authErrorKey(error: unknown): string {
  const e = (error ?? {}) as { message?: string; code?: string; status?: number; name?: string };
  const text = `${e.code ?? ''} ${e.name ?? ''} ${e.message ?? ''}`.toLowerCase();
  const has = (...parts: string[]) => parts.some((part) => text.includes(part));
  if (e.message?.startsWith('auth.error')) return e.message;
  if (has('invalid_credentials', 'invalid login credentials')) return 'auth.errorBadCredentials';
  if (has('email_not_confirmed', 'email not confirmed')) return 'auth.errorEmailNotConfirmed';
  if (e.status === 429 || has('rate limit', 'rate_limit', 'for security purposes')) return 'auth.errorTooMany';
  if (has('same_password', 'should be different')) return 'auth.errorSamePassword';
  if (has('weak_password', 'password should')) return 'auth.errorWeakPassword';
  if (has('email_address_invalid', 'validate email', 'invalid format')) return 'auth.errorBadEmail';
  if (has('failed to fetch', 'network', 'load failed', 'authretryablefetcherror')) return 'auth.errorNetwork';
  return 'auth.errorGeneric';
}
