/**
 * analytics — privacy-aware, consent-gated event tracking with Google Analytics 4.
 *
 * Nothing is loaded from Google and no events are sent unless the user granted analytics consent
 * via the cookie banner (see components/CookieConsentBanner). The id is VITE_GA_ID.
 *
 * Key product metric: time-to-first-export (TTFE) — proves the "30 seconds"
 * promise. We start a timer when the editor mounts and record the delta on the
 * first export of a session.
 */
import { gaEvent, gaPageView, readConsent, startGa } from '@tmc/core';
import { logger } from './logger';
export const EVENTS = {
  LANDING_VIEW: 'landing_view',
  OPEN_BOARD: 'open_board',
  FIRST_ELEMENT_ADDED: 'first_element_added',
  SHARE_OPENED: 'share_opened',
  SHARE_PREPARED: 'share_prepared',
  SHARE_LINK_MADE: 'share_link_made',
  FIRST_EXPORT: 'first_export',
  EXPORT: 'export',
  SIGNUP: 'signup',
  AUTH_SUCCESS: 'auth_success',
  LIMIT_HIT: 'limit_hit',
  PRICING_VIEW: 'pricing_view',
  PLAN_SELECTED: 'plan_selected',
  CHECKOUT_STARTED: 'checkout_started',
  CHECKOUT_FAILED: 'checkout_failed',
  CHECKOUT_CANCELLED: 'checkout_cancelled',
  BILLING_PORTAL_OPENED: 'billing_portal_opened',
  BILLING_PORTAL_FAILED: 'billing_portal_failed',
  UPGRADE: 'upgrade',
  DEMO_MOVED: 'demo_moved',
  DEMO_SAVE_OPENED: 'demo_save_opened',
  DEMO_SAVE_CHOSEN: 'demo_save_chosen',
  PLAN_WINDOW_VIEWED: 'plan_window_viewed',
  CONTENT_VIEW: 'content_view',
  CONTENT_OPEN_BOARD: 'content_open_board',
} as const;

type ExportType = 'png' | 'jpg' | 'gif' | 'pdf' | 'svg' | 'video';

let boardSessionStart: number | null = null;
let firstExportFired = false;

function analyticsAllowed(): boolean {
  return readConsent()?.analytics === true;
}

/** Loads Google Analytics if the visitor agreed, and counts the current page. Safe to call often. */
export function startAnalytics(): void {
  // The desktop app has no web pages to count.
  if (!analyticsAllowed() || '__TAURI__' in window) return;
  startGa(import.meta.env.VITE_GA_ID);
  gaPageView();
}

/** Track an event (no-op unless analytics consent was granted). */
export function track(event: string, props: Record<string, unknown> = {}): void {
  if (!analyticsAllowed()) return;
  gaEvent(event, props);
  logger.debug('[analytics]', event, props);
}

/** Start the time-to-first-export timer (call when the editor mounts). */
export function startBoardSession(): void {
  if (boardSessionStart === null) boardSessionStart = Date.now();
}

/** Record an export; fires first_export with TTFE once per session. */
export function trackExport(type: ExportType): void {
  track(EVENTS.EXPORT, { type });
  if (!firstExportFired) {
    firstExportFired = true;
    const ttfeMs = boardSessionStart !== null ? Date.now() - boardSessionStart : null;
    track(EVENTS.FIRST_EXPORT, { type, ttfeMs });
  }
}
