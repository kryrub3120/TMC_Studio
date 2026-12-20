import { afterEach, expect, it, vi } from 'vitest';
import { decide, initAnalytics, track } from './analytics';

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
  expect(fetch).toHaveBeenCalledWith('https://cloud.umami.is/api/send', expect.objectContaining({
    credentials: 'omit', referrerPolicy: 'no-referrer',
  }));
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ type: 'event', payload: {
    website: '0d614c5f-3a14-4c2b-9b89-913e17e539f0', hostname: 'rondopedia.com', url: '/pl/account/plans/:id', language: 'pl',
  } });
});

it('uses saved consent on reload', () => {
  const fetch = setup('{"analytics":true}');
  expect(fetch.mock.calls.map(([, options]) => JSON.parse(options.body).payload.name ?? 'pageview')).toEqual(['pageview']);
});

it('sends custom events by name on the same website, split by hostname', () => {
  const fetch = setup('{"analytics":true}');
  track('checkout_started');
  expect(JSON.parse(fetch.mock.calls[1][1].body).payload).toMatchObject({ name: 'checkout_started', hostname: 'rondopedia.com' });
});
