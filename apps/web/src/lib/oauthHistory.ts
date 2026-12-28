/**
 * Signing in at Google (or Apple) leaves the app and comes back as a new page, so the
 * provider's pages stay in history right behind the board and "back" lands on them.
 * On the way back we first return to the entry we left from and open the callback
 * address there, which drops the provider's pages from the back history.
 */
import { entriesAhead } from '@tmc/ui';

const LEFT_KEY = 'tmc-oauth-left';
const RETURN_KEY = 'tmc-oauth-return';
const CALLBACK_PATH = '/auth/callback';
/** A sign-in takes a minute or two; anything older is left over from an abandoned one. */
const MAX_AGE_MS = 10 * 60_000;
/** Browsers keep at most this many entries, after which the count says nothing. */
const HISTORY_CAP = 50;

const read = (key: string): string | null => {
  try { return window.sessionStorage.getItem(key); } catch { return null; }
};
const forget = (key: string) => {
  try { window.sessionStorage.removeItem(key); } catch { /* private mode */ }
};

/** Call right before the page leaves for the provider. */
export function rememberEntryBeforeProvider(): void {
  if (window.history.length >= HISTORY_CAP) return forget(LEFT_KEY);
  const left = {
    // Entries up to the one we are on; those in front of it are dropped by leaving.
    length: window.history.length - entriesAhead(),
    // Open windows each hold an entry above the board's own.
    level: Number(window.history.state?.tmcLayer) || 0,
    at: Date.now(),
  };
  try { window.sessionStorage.setItem(LEFT_KEY, JSON.stringify(left)); } catch { /* private mode */ }
}

export function forgetEntryBeforeProvider(): void {
  forget(LEFT_KEY);
}

/** Opens the callback address on the entry we left from, if we are on our way back there. */
function finishReturn(): boolean {
  const target = read(RETURN_KEY);
  if (!target) return false;
  forget(RETURN_KEY);
  if (!target.startsWith(CALLBACK_PATH)) return false;
  window.location.replace(target);
  return true;
}

/**
 * Call before the app renders. True means this page is about to be left, so there
 * is nothing to render.
 */
export function returnFromProvider(render: () => void): boolean {
  // Back can bring the page we left from out of the browser's memory.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    if (!finishReturn()) forget(LEFT_KEY);
  });

  if (finishReturn()) return true;

  const raw = read(LEFT_KEY);
  forget(LEFT_KEY);
  const { pathname, search, hash } = window.location;
  const params = new URLSearchParams(search);
  if (!raw || pathname !== CALLBACK_PATH || !(params.has('code') || params.has('error'))) return false;

  let delta = 0;
  try {
    const left = JSON.parse(raw) as { length: number; level: number; at: number };
    if (Date.now() - left.at > MAX_AGE_MS || window.history.length >= HISTORY_CAP) return false;
    delta = window.history.length - left.length + left.level;
    window.sessionStorage.setItem(RETURN_KEY, pathname + search + hash);
  } catch {
    return false;
  }
  if (!(delta > 0)) { forget(RETURN_KEY); return false; }

  // A browser that does not move still has to sign the coach in, here.
  const stuck = window.setTimeout(() => { forget(RETURN_KEY); render(); }, 5000);
  window.addEventListener('pagehide', () => window.clearTimeout(stuck), { once: true });
  window.history.go(-delta);
  return true;
}
