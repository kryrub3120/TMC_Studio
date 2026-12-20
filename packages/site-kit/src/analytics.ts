import { languageFromPath } from './routes';

const key = 'tmc-cookie-consent';
/** Umami Cloud (EU region, free Hobby plan): one website for all three sites, split by hostname. */
export const UMAMI_ENDPOINT = 'https://cloud.umami.is/api/send';
export const UMAMI_WEBSITE_ID = '0d614c5f-3a14-4c2b-9b89-913e17e539f0';
let domain = '';
type SiteEvent = 'pageview' | 'signup' | 'login' | 'save_drill' | 'plan_created' | 'print'
  | 'open_tmc_studio' | 'pricing_view' | 'checkout_started';

export function consent(): boolean | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')?.analytics;
    return typeof value === 'boolean' ? value : null;
  } catch { return null; }
}

export function track(name: SiteEvent) {
  if (!domain || consent() !== true) return;
  // Never send callback parameters, account identifiers, referrers, titles or screen sizes.
  const path = location.pathname.replace(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi, ':id');
  const payload = {
    website: UMAMI_WEBSITE_ID, hostname: domain, url: path, language: languageFromPath(location.pathname),
    ...(name === 'pageview' ? {} : { name }),
  };
  void fetch(UMAMI_ENDPOINT, {
    method: 'POST', credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'event', payload }),
  }).catch(() => undefined);
}

function pageview() {
  track('pageview');
  if (/^\/(?:pl\/|es\/)?(?:premium|pass)\/?$/.test(location.pathname)) track('pricing_view');
}

export function decide(analytics: boolean) {
  const previous = consent();
  try { localStorage.setItem(key, JSON.stringify({ analytics, ts: new Date().toISOString() })); }
  catch { return; }
  if (analytics && !previous) pageview();
}

export function initAnalytics(siteDomain: string) {
  domain = siteDomain;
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
