/**
 * Google Analytics 4 in basic consent mode, shared by TMC Studio and the content sites.
 *
 * Nothing is requested from Google until `startGa` runs, and callers run it only after the visitor
 * accepted. Addresses are rebuilt here: no query (except utm_*), no hash, no identifiers or tokens.
 */

const SCRIPT_ID = 'tmc-ga';
/** utm_* are the campaign tags of our own links; everything else in a query may carry a token. */
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const UUID = /[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi;

type GaWindow = Window & { dataLayer?: unknown[]; [key: string]: unknown };

let id = '';
let lastPage = '';

export function safePageLocation(href: string): string {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return '';
  }
  const parts = url.pathname.replace(UUID, ':id').split('/');
  const path = parts
    .map((part, i) => {
      // The part after these names is a share link, an invitation or an imported drill.
      if (part && ['a', 'invite', 'shared', 'plan'].includes(parts[i - 1] ?? '')) return ':id';
      // Any other long mixed string is treated as a token.
      return part.length >= 16 && /\d/.test(part) && !/^[a-z0-9]+(-[a-z0-9]+){2,}$/.test(part) ? ':id' : part;
    })
    .join('/');
  const query = new URLSearchParams();
  for (const key of UTM) {
    const value = url.searchParams.get(key);
    if (value && !value.includes('@')) query.set(key, value.slice(0, 100));
  }
  const tail = query.toString();
  return `${url.origin}${path}${tail ? `?${tail}` : ''}`;
}

/** gtag.js reads the `arguments` object itself, so an array would be ignored. */
function gtag(..._args: unknown[]): void {
  const target = window as unknown as GaWindow;
  // eslint-disable-next-line prefer-rest-params
  (target.dataLayer ??= []).push(arguments);
}

const enabled = () => id !== '' && (window as unknown as GaWindow)[`ga-disable-${id}`] !== true;

/** Where we are now, without anything personal. Also used by Google's own automatic events. */
function page() {
  return {
    page_location: safePageLocation(window.location.href),
    page_referrer: document.referrer ? safePageLocation(document.referrer) : '',
    // A constant: the title of the editor can contain the name of a project.
    page_title: window.location.hostname,
  };
}

/** Loads Google's script once. No id (the variable is not set) = nothing happens. */
export function startGa(measurementId: string | undefined): void {
  if (!measurementId || !/^G-[A-Z0-9]+$/.test(measurementId)) return;
  if (id === measurementId) {
    (window as unknown as GaWindow)[`ga-disable-${id}`] = false;
    return;
  }
  id = measurementId;
  (window as unknown as GaWindow)[`ga-disable-${id}`] = false;
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  gtag('js', new Date());
  gtag('config', id, {
    ...page(),
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  if (!document.getElementById(SCRIPT_ID)) {
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(script);
  }
}

export function gaEvent(name: string, params: Record<string, unknown> = {}): void {
  if (!enabled()) return;
  gtag('event', name, { ...params, ...page() });
}

/** One page view per address, however many times the router reports it. */
export function gaPageView(): void {
  if (!enabled()) return;
  const current = page();
  if (current.page_location === lastPage) return;
  lastPage = current.page_location;
  gtag('set', current);
  gtag('event', 'page_view', current);
}

/** Withdrawal of consent: stop sending and remove Google's cookies. */
export function stopGa(): void {
  if (id) (window as unknown as GaWindow)[`ga-disable-${id}`] = true;
  lastPage = '';
  const host = window.location.hostname;
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`];
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0]!.trim();
    if (name !== '_ga' && !name.startsWith('_ga_')) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
    }
  }
}

/** For tests. */
export function resetGa(): void {
  id = '';
  lastPage = '';
}
