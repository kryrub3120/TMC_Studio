import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from './types';

/** English is the international default and lives at the root; other languages get a prefix. */
export const DEFAULT_LANGUAGE: SiteLanguage = 'en';

export function pathForLanguage(language: SiteLanguage): string {
  return language === DEFAULT_LANGUAGE ? '/' : `/${language}/`;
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

/** hreflang links for the home page in every language, plus x-default. */
export function alternatesFor(site: Pick<SiteConfig, 'domain'>): HreflangLink[] {
  const links = SITE_LANGUAGES.map((language) => ({
    hreflang: language,
    href: absoluteUrl(site, pathForLanguage(language)),
  }));
  return [...links, { hreflang: 'x-default', href: absoluteUrl(site, pathForLanguage(DEFAULT_LANGUAGE)) }];
}

/** Link to TMC Studio carrying the referring site in UTM parameters. */
export function tmcStudioUrl(site: Pick<SiteConfig, 'domain'>, language: SiteLanguage): string {
  const params = new URLSearchParams({
    utm_source: site.domain,
    utm_medium: 'referral',
    utm_campaign: 'drawn_in_tmc',
    lang: language,
  });
  return `https://tmcstudio.app/?${params.toString()}`;
}
