import { pathForRoute } from './routes';
import type { SiteConfig, SiteLanguage } from './types';

/** Footer link to the FAQ page, empty for sites without one. */
export function faqLink(site: SiteConfig, language: SiteLanguage): { label: string; href: string }[] {
  const copy = site.copy[language].faq;
  return copy ? [{ label: copy.navLabel, href: pathForRoute(language, { name: 'faq' }) }] : [];
}
