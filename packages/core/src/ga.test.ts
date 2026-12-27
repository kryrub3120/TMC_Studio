import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CONSENT_KEY, readConsent, writeConsent } from './consent.js';
import { gaEvent, gaPageView, resetGa, safePageLocation, startGa, stopGa } from './ga.js';

let scripts: { src: string }[];
let cookies: string[];
let win: Record<string, any>;

beforeEach(() => {
  scripts = [];
  cookies = [];
  resetGa();
  win = { location: { href: 'https://tmcstudio.app/board?token=secret#x', hostname: 'tmcstudio.app' } };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', {
    referrer: 'https://tmcstudio.app/invite?token=abc',
    getElementById: () => scripts[0] ?? null,
    createElement: () => ({}),
    head: { appendChild: (node: { src: string }) => scripts.push(node) },
    get cookie() { return '_ga=1; _ga_ABC=2; theme=dark'; },
    set cookie(value: string) { cookies.push(value); },
  });
});
afterEach(() => vi.unstubAllGlobals());

const events = () => (win.dataLayer ?? []).map((a: IArguments) => Array.from(a)).filter((a: unknown[]) => a[0] === 'event');

it('does nothing without a measurement id', () => {
  startGa(undefined);
  startGa('');
  gaEvent('signup');
  gaPageView();
  expect(scripts).toEqual([]);
  expect(win.dataLayer).toBeUndefined();
});

it('loads the script once, with advertising off', () => {
  startGa('G-ABC123');
  startGa('G-ABC123');
  expect(scripts.map((s) => s.src)).toEqual(['https://www.googletagmanager.com/gtag/js?id=G-ABC123']);
  const first = Array.from(win.dataLayer[0] as IArguments);
  expect(first).toEqual(['consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
});

it('counts one page view per address, without query, hash or referrer token', () => {
  startGa('G-ABC123');
  gaPageView();
  gaPageView();
  win.location.href = 'https://tmcstudio.app/pricing';
  gaPageView();
  expect(events().map((e: any[]) => [e[1], e[2].page_location])).toEqual([
    ['page_view', 'https://tmcstudio.app/board'],
    ['page_view', 'https://tmcstudio.app/pricing'],
  ]);
  expect(events()[0][2].page_referrer).toBe('https://tmcstudio.app/invite');
});

it('stops and removes the cookies when consent is withdrawn', () => {
  startGa('G-ABC123');
  stopGa();
  gaEvent('signup');
  expect(events()).toEqual([]);
  expect(win['ga-disable-G-ABC123']).toBe(true);
  expect(cookies.some((c) => c.startsWith('_ga=;') && c.includes('domain=.tmcstudio.app'))).toBe(true);
  expect(cookies.some((c) => c.startsWith('_ga_ABC=;'))).toBe(true);
  expect(cookies.some((c) => c.startsWith('theme'))).toBe(false);
});

it.each([
  ['https://tmcstudio.app/a/Xk39dLq2', 'https://tmcstudio.app/a/:id'],
  ['https://tmcstudio.app/import/plan/123', 'https://tmcstudio.app/import/plan/:id'],
  ['https://tmcstudio.app/import/drill/R-501', 'https://tmcstudio.app/import/drill/R-501'],
  ['https://rondopedia.com/pl/account/plans/12345678-0000-0000-0000-123456789abc', 'https://rondopedia.com/pl/account/plans/:id'],
  ['https://rondopedia.com/pl/ronda/rondo-4-na-2-z-jokerem/', 'https://rondopedia.com/pl/ronda/rondo-4-na-2-z-jokerem/'],
  ['https://tmcstudio.app/board?utm_source=ig&code=abc&utm_medium=a@b.pl', 'https://tmcstudio.app/board?utm_source=ig'],
])('cleans %s', (from, to) => expect(safePageLocation(from)).toBe(to));

it('asks again after an old yes and keeps an old no', () => {
  let raw: string | null = JSON.stringify({ analytics: true, ts: 'x' });
  vi.stubGlobal('localStorage', { getItem: (k: string) => (k === CONSENT_KEY ? raw : null), setItem: (_: string, v: string) => { raw = v; } });
  expect(readConsent()).toBeNull();
  raw = JSON.stringify({ analytics: false, ts: 'x' });
  expect(readConsent()?.analytics).toBe(false);
  writeConsent(true);
  expect(readConsent()?.analytics).toBe(true);
  raw = '{';
  expect(readConsent()).toBeNull();
});
