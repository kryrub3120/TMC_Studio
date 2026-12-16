import { afterEach, expect, it, vi } from 'vitest';
import { decide, initAnalytics, track } from './analytics';
import { accountRequest } from './account';

afterEach(() => vi.unstubAllGlobals());

function setup(initial?: string) {
  let raw = initial;
  const fetch = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_: string, value: string) => { raw = value; } });
  vi.stubGlobal('location', { pathname: '/pl/account/plans/12345678-0000-0000-0000-123456789abc', search: '?token=private' });
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', new EventTarget());
  vi.stubGlobal('fetch', fetch);
  initAnalytics('rondopedia.com');
  return fetch;
}

it.each([undefined, '{', '{"analytics":false}', '{"analytics":"true"}'])('sends nothing before opt-in (%s)', raw => {
  const fetch = setup(raw);
  track('signup');
  window.dispatchEvent(new Event('beforeprint'));
  decide(false);
  track('login');
  expect(fetch).not.toHaveBeenCalled();
});

it('sends one anonymous pageview on opt-in and stops immediately on withdrawal', () => {
  const fetch = setup();
  decide(true);
  decide(true);
  decide(false);
  track('save_drill');
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith('https://plausible.io/api/event', expect.objectContaining({
    credentials: 'omit', referrerPolicy: 'no-referrer',
    body: JSON.stringify({ domain: 'rondopedia.com', name: 'pageview', url: 'https://rondopedia.com/pl/account/plans/:id' }),
  }));
});

it('uses saved consent on reload and records successful checkout creation', async () => {
  const fetch = setup('{"analytics":true}');
  await accountRequest('create-checkout', 'secret');
  expect(fetch.mock.calls.map(([, options]) => JSON.parse(options.body).name)).toEqual(['pageview', undefined, 'checkout_started']);
});
