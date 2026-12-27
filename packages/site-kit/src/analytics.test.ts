import { resetGa } from '@tmc/core';
import { afterEach, expect, it, vi } from 'vitest';
import { decide, initAnalytics, track } from './analytics';

afterEach(() => vi.unstubAllGlobals());

function setup(initial?: string, id: string | undefined = 'G-TEST123') {
  resetGa();
  let raw = initial;
  const scripts: { src: string }[] = [];
  const location = { pathname: '/pl/premium', href: 'https://rondopedia.com/pl/premium?token=private', hostname: 'rondopedia.com' };
  const win = Object.assign(new EventTarget(), { location }) as EventTarget & { location: typeof location; dataLayer?: IArguments[] };
  vi.stubGlobal('localStorage', { getItem: () => raw ?? null, setItem: (_: string, value: string) => { raw = value; } });
  vi.stubGlobal('location', location);
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', Object.assign(new EventTarget(), {
    referrer: '', cookie: '', getElementById: () => scripts[0] ?? null, createElement: () => ({}),
    head: { appendChild: (node: { src: string }) => scripts.push(node) },
  }));
  initAnalytics(id);
  const names = () => (win.dataLayer ?? []).map((a) => Array.from(a)).filter((a) => a[0] === 'event').map((a) => a[1]);
  return { scripts, names, win };
}

it.each([undefined, '{', '{"analytics":false}', '{"analytics":"true"}', '{"analytics":true}'])('loads nothing from Google before opt-in (%s)', (raw) => {
  const { scripts, names } = setup(raw);
  track('signup');
  window.dispatchEvent(new Event('beforeprint'));
  decide(false);
  track('login');
  expect(scripts).toEqual([]);
  expect(names()).toEqual([]);
});

it('counts the page once on opt-in and stops on withdrawal', () => {
  const { scripts, names } = setup();
  decide(true);
  decide(true);
  decide(false);
  track('save_drill');
  expect(scripts).toHaveLength(1);
  expect(names()).toEqual(['page_view', 'pricing_view']);
});

it('uses saved consent on reload and keeps tokens out of the address', () => {
  const { names, win } = setup('{"analytics":true,"v":2}');
  track('checkout_started');
  expect(names()).toEqual(['page_view', 'pricing_view', 'checkout_started']);
  expect(JSON.stringify(win.dataLayer!.map((a) => Array.from(a)))).not.toContain('private');
});

it('does nothing when the id is not set', () => {
  const { scripts, names } = setup('{"analytics":true,"v":2}', '');
  expect(scripts).toEqual([]);
  expect(names()).toEqual([]);
});
