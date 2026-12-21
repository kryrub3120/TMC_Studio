import type { Language } from '@tmc/ui';

/** Content sites that may send coaches into TMC Studio and get a "back" link. */
const SITES = {
  'rondopedia.com': 'Rondopedia',
  'throwinpedia.com': 'Throwinpedia',
  'defensopedia.com': 'Defensopedia',
} as const;

type SiteDomain = keyof typeof SITES;

export interface ContentSiteReturn {
  name: (typeof SITES)[SiteDomain];
  href: string;
}

export const CONTENT_SITE_RETURN_KEY = 'tmc-content-site-return';

function siteDomain(host: string): SiteDomain | null {
  const bare = host.toLowerCase().replace(/^www\./, '');
  return bare in SITES ? (bare as SiteDomain) : null;
}

function homePath(language: Language | null): string {
  return language && language !== 'en' ? `/${language}/` : '/';
}

/**
 * Works out where "← Rondopedia / Throwinpedia / Defensopedia" should lead. Only an entry tagged
 * `utm_source=rondopedia.com|throwinpedia.com|defensopedia.com` counts. A `from` path (the drill page that
 * sent the coach) wins; otherwise the referrer is used when it is
 * a page of that same site (sites send only the origin by default, so a bare origin
 * falls back to the home page in the link's language).
 */
export function contentSiteReturnFrom(search: string, referrer: string, language: Language | null): ContentSiteReturn | null {
  const source = new URLSearchParams(search).get('utm_source');
  const domain = source ? siteDomain(source) : null;
  if (!domain) return null;

  let href = `https://${domain}${homePath(language)}`;
  // "Edit in TMC Studio" names the drill page itself: a same-site path only.
  const from = new URLSearchParams(search).get('from');
  if (from && /^\/(?![/\\])[^\\\s]*$/.test(from)) {
    const url = new URL(from, `https://${domain}`);
    if (url.hostname === domain) return { name: SITES[domain], href: url.href };
  }
  try {
    const from = new URL(referrer);
    if (from.protocol === 'https:' && siteDomain(from.hostname) === domain && from.pathname !== '/') {
      href = `https://${domain}${from.pathname}${from.search}`;
    }
  } catch {
    // No or invalid referrer: keep the home page.
  }
  return { name: SITES[domain], href };
}

/** Called once before the first render: /import/... rewrites the address right after mounting. */
export function rememberContentSiteReturn(
  search: string,
  referrer: string,
  language: Language | null,
  storage: Storage | undefined = globalThis.sessionStorage,
): ContentSiteReturn | null {
  const target = contentSiteReturnFrom(search, referrer, language);
  if (!target) return null;
  try {
    storage?.setItem(CONTENT_SITE_RETURN_KEY, JSON.stringify(target));
  } catch {
    // Private mode: no back link this time.
  }
  return target;
}

/** The remembered back link, re-checked so a tampered value can never point elsewhere. */
export function readContentSiteReturn(storage: Storage | undefined = globalThis.sessionStorage): ContentSiteReturn | null {
  try {
    const raw = storage?.getItem(CONTENT_SITE_RETURN_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<ContentSiteReturn>;
    if (typeof value.href !== 'string') return null;
    const url = new URL(value.href);
    const domain = url.protocol === 'https:' ? siteDomain(url.hostname) : null;
    return domain ? { name: SITES[domain], href: url.href } : null;
  } catch {
    return null;
  }
}
