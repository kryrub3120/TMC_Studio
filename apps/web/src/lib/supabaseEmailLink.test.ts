import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  signInWithOtp: vi.fn(),
}));

vi.unmock('./supabase');
vi.unmock('../lib/supabase');

vi.mock('@supabase/supabase-js', () => ({
  createClient: mocks.createClient,
}));

vi.mock('./logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock('../auth/authEmailLocale', () => ({
  buildLocalizedAuthUrl: (path: string) => `https://tmcstudio.test${path}?lang=es`,
  getAuthEmailLocale: () => 'es',
}));

describe('signInWithEmailLink', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');
    mocks.signInWithOtp.mockReset();
    mocks.createClient.mockReset();
    mocks.createClient.mockReturnValue({ auth: { signInWithOtp: mocks.signInWithOtp } });
  });

  it('sends a one-time link that returns to the localized auth callback', async () => {
    mocks.signInWithOtp.mockResolvedValue({ data: {}, error: null });
    const { signInWithEmailLink } = await import('./supabase');

    await signInWithEmailLink('coach@example.com');

    expect(mocks.signInWithOtp).toHaveBeenCalledWith({
      email: 'coach@example.com',
      options: {
        data: { locale: 'es' },
        emailRedirectTo: 'https://tmcstudio.test/auth/callback?lang=es',
      },
    });
  });

  it('surfaces the provider error', async () => {
    mocks.signInWithOtp.mockResolvedValue({ data: null, error: new Error('rate limited') });
    const { signInWithEmailLink } = await import('./supabase');

    await expect(signInWithEmailLink('coach@example.com')).rejects.toThrow('rate limited');
  });
});
