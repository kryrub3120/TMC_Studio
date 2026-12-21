import { pathForRoute, type LocalizedRoutes } from './route-map';
export * from './route-map';
import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from './types';

/** English is the international default and lives at the root; other languages get a prefix. */
export const DEFAULT_LANGUAGE: SiteLanguage = 'en';

export function pathForLanguage(language: SiteLanguage): string {
  return pathForRoute(language, { name: 'home' });
}

export function languageFromPath(pathname: string): SiteLanguage {
  const segment = pathname.split('/').filter(Boolean)[0];
  return SITE_LANGUAGES.find((language) => language !== DEFAULT_LANGUAGE && language === segment) ?? DEFAULT_LANGUAGE;
}

export function absoluteUrl(site: Pick<SiteConfig, 'domain'>, path: string): string {
  return `https://${site.domain}${path}`;
}

export interface HreflangLink {
  hreflang: string;
  href: string;
}

/** Links only to translations that are actually published. */
export function alternatesFor(
  site: Pick<SiteConfig, 'domain'>,
  routes: LocalizedRoutes = {
    en: { name: 'home' },
    pl: { name: 'home' },
    es: { name: 'home' },
  },
): HreflangLink[] {
  const links: HreflangLink[] = [];
  for (const language of SITE_LANGUAGES) {
    const route = routes[language];
    if (route) links.push({ hreflang: language, href: absoluteUrl(site, pathForRoute(language, route)) });
  }
  const english = links.find((link) => link.hreflang === DEFAULT_LANGUAGE);
  if (english) links.push({ hreflang: 'x-default', href: english.href });
  return links;
}

/** Link to TMC Studio carrying the referring site in UTM parameters. */
export function tmcStudioUrl(site: Pick<SiteConfig, 'domain'>, language: SiteLanguage): string {
  const params = new URLSearchParams({
    utm_source: site.domain,
    utm_medium: 'referral',
    utm_campaign: 'drawn_in_tmc',
    lang: language,
  });
  // "Open TMC Studio" opens the board straight away, also for a guest, not the marketing page.
  return `https://tmcstudio.app/board?${params.toString()}`;
}
