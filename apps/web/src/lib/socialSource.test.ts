import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn().mockResolvedValue({ error: null });
const consent = vi.fn();
vi.mock('./supabase', () => ({ supabase: { rpc: (...args: unknown[]) => rpc(...args) } }));
vi.mock('../components/CookieConsentBanner', () => ({ getCookieConsent: () => consent() }));

const store = new Map<string, string>();

beforeEach(() => {
  vi.resetModules();
  rpc.mockClear();
  store.clear();
  consent.mockReturnValue({ analytics: true });
  vi.stubGlobal('window', { addEventListener: vi.fn() });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function visit(search: string) {
  const source = await import('./socialSource');
  source.rememberSocialSource(search);
  await source.claimSocialSource();
}

describe('source of a new account', () => {
  it('does nothing while switched off', async () => {
    await visit('?z=plecy-ig');
    expect(store.size).toBe(0);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('stores nothing without the consent', async () => {
    vi.stubEnv('VITE_SOCIAL_SOURCE', 'true');
    consent.mockReturnValue({ analytics: false });
    await visit('?z=plecy-ig');
    expect(store.size).toBe(0);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('sends the code once when on and allowed', async () => {
    vi.stubEnv('VITE_SOCIAL_SOURCE', 'true');
    await visit('?z=plecy-ig');
    expect(rpc).toHaveBeenCalledWith('claim_signup_source', expect.objectContaining({ p_code: 'plecy-ig' }));
    expect(store.size).toBe(0);
  });
});
