import { gaEvent, gaPageView, readConsent, startGa, stopGa, writeConsent } from '@tmc/core';

let gaId: string | undefined;
type SiteEvent = 'signup' | 'login' | 'save_drill' | 'plan_created' | 'print'
  | 'open_tmc_studio' | 'pricing_view' | 'checkout_started';

export function consent(): boolean | null {
  return readConsent()?.analytics ?? null;
}

export function track(name: SiteEvent) {
  if (consent() !== true) return;
  gaEvent(name);
}

function pageview() {
  if (consent() !== true) return;
  startGa(gaId);
  gaPageView();
  if (/^\/(?:pl\/|es\/)?(?:premium|pass)\/?$/.test(location.pathname)) track('pricing_view');
}

export function decide(analytics: boolean) {
  const previous = consent();
  if (!writeConsent(analytics)) return;
  if (!analytics) stopGa();
  else if (!previous) pageview();
}

/** `measurementId` is VITE_GA_ID; without it nothing is loaded from Google. */
export function initAnalytics(measurementId?: string) {
  gaId = measurementId;
  pageview();
  window.addEventListener('beforeprint', () => track('print'));
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('[data-cookie-settings]')) {
      window.dispatchEvent(new Event('tmc-cookie-consent-reset'));
    }
    const link = event.target instanceof Element && event.target.closest('a');
    if (link && link.origin === 'https://tmcstudio.app' && !link.pathname.startsWith('/.netlify/')) track('open_tmc_studio');
  });
}

export async function initErrors(dsn?: string) {
  if (!dsn?.trim()) return;
  const { init } = await import('@sentry/browser');
  init({
    dsn, sendDefaultPii: false, maxBreadcrumbs: 0, sendClientReports: false,
    beforeSend(event) {
      // Keep stack locations without Supabase requests, user input or auth URLs.
      delete event.request;
      delete event.user;
      delete event.extra;
      delete event.message;
      for (const exception of event.exception?.values ?? []) {
        delete exception.value;
        for (const frame of exception.stacktrace?.frames ?? []) {
          frame.filename = frame.filename?.split(/[?#]/)[0];
        }
      }
      return event;
    },
  });
}
