/**
 * The stored answer of the cookie banner, the same on TMC Studio and the content sites.
 *
 * Version 2 asks about Google Analytics. An older "yes" was given to tools without cookies, so it
 * does not count and the banner asks again; an older "no" stays "no".
 */
export const CONSENT_KEY = 'tmc-cookie-consent';
export const CONSENT_VERSION = 2;

export type CookieConsent = { analytics: boolean; v?: number; ts: string };

export function readConsent(): CookieConsent | null {
  try {
    const value = JSON.parse(localStorage.getItem(CONSENT_KEY) ?? 'null') as CookieConsent | null;
    if (value?.analytics === false) return value;
    return value?.analytics === true && value.v === CONSENT_VERSION ? value : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store the answer. */
export function writeConsent(analytics: boolean): boolean {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics, v: CONSENT_VERSION, ts: new Date().toISOString() }));
    return true;
  } catch {
    return false;
  }
}
