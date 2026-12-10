import { StrictMode } from 'react';
import { SiteHome } from './components/SiteHome';
import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from './types';
import { alternatesFor, pathForLanguage, type HreflangLink } from './routes';

export interface PrerenderPage {
  path: string;
  language: SiteLanguage;
  title: string;
  description: string;
  alternates: HreflangLink[];
}

export function SiteRoot({ site, language }: { site: SiteConfig; language: SiteLanguage }) {
  return (
    <StrictMode>
      <SiteHome site={site} language={language} />
    </StrictMode>
  );
}

/** Every page to prerender, with its SEO metadata. */
export function getPrerenderPages(site: SiteConfig): PrerenderPage[] {
  return SITE_LANGUAGES.map((language) => ({
    path: pathForLanguage(language),
    language,
    title: site.copy[language].metaTitle,
    description: site.copy[language].metaDescription,
    alternates: alternatesFor(site),
  }));
}
