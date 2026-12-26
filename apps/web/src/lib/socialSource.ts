/**
 * Which social post a new account came from. A short link arrives with ?z=<code>.
 *
 * SWITCHED OFF until the legal basis is confirmed: without VITE_SOCIAL_SOURCE=true nothing is
 * read or stored. When on, the code is stored only with the analytics consent, and the database
 * links it once per account, for a click of the last 7 days (claim_signup_source).
 */
import { getCookieConsent } from '../components/CookieConsentBanner';
import { supabase } from './supabase';

const KEY = 'tmc-social-source';
const WEEK = 7 * 24 * 60 * 60 * 1000;
const on = () => import.meta.env.VITE_SOCIAL_SOURCE === 'true';

/** Waits in memory until the consent is given. */
let clicked: { code: string; at: string } | null = null;

export function keepSocialSource(): void {
  if (!on() || !clicked || getCookieConsent()?.analytics !== true) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(clicked));
    clicked = null;
  } catch {
    // Storage blocked: the account stays "unknown".
  }
}

export function rememberSocialSource(search: string): void {
  if (!on()) return;
  const code = new URLSearchParams(search).get('z');
  if (!code || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(code)) return;
  clicked = { code, at: new Date().toISOString() };
  keepSocialSource();
  // The banner may be answered later; keep the code before the page is left.
  window.addEventListener('pagehide', keepSocialSource);
}

/** Call with a signed-in person. The database decides whether the account is new enough. */
export async function claimSocialSource(): Promise<void> {
  if (!on() || !supabase || getCookieConsent()?.analytics !== true) return;
  keepSocialSource();
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { code: string; at: string } | null;
    if (!stored) return;
    if (Date.now() - Date.parse(stored.at) <= WEEK) {
      const { error } = await supabase.rpc('claim_signup_source', { p_code: stored.code, p_clicked_at: stored.at });
      if (error) return; // Tried again at the next sign-in.
    }
    localStorage.removeItem(KEY);
  } catch {
    // Never in the way of signing in.
  }
}
