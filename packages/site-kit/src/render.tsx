import { StrictMode, type ReactNode } from 'react';
import { SiteHome } from './components/SiteHome';
import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from './types';
import { absoluteUrl, alternatesFor, isIndexableRoute, pathForRoute, type HreflangLink, type SiteRoute } from './routes';

export interface PrerenderPage {
  path: string;
  language: SiteLanguage;
  title: string;
  description: string;
  alternates: HreflangLink[];
  canonical: string;
  indexable: boolean;
  lastModified?: string;
  route: SiteRoute;
  content?: ReactNode;
}

export function SiteRoot({ site, language }: { site: SiteConfig; language: SiteLanguage }) {
  const Home = site.home ?? SiteHome;
  return (
    <StrictMode>
      <Home site={site} language={language} />
    </StrictMode>
  );
}

export interface PageTranslation {
  route: SiteRoute;
  title: string;
  description: string;
  content?: ReactNode;
  lastModified?: string;
}

export type PageTranslations = Partial<Record<SiteLanguage, PageTranslation>>;

/** Register only translations that have a page ready to publish. */
export function getPrerenderPages(site: SiteConfig, entries: readonly PageTranslations[] = []): PrerenderPage[] {
  const home: PageTranslations = {};
  for (const language of SITE_LANGUAGES) {
    home[language] = {
      route: { name: 'home' },
      title: site.copy[language].metaTitle,
      description: site.copy[language].metaDescription,
    };
  }

  return [home, ...entries].flatMap((translations) => {
    const publicRoutes = Object.fromEntries(SITE_LANGUAGES.flatMap((language) => {
      const route = translations[language]?.route;
      return route && isIndexableRoute(route) ? [[language, route]] : [];
    }));
    const alternates = alternatesFor(site, publicRoutes);
    return SITE_LANGUAGES.flatMap((language) => {
      const translation = translations[language];
      if (!translation) return [];
      const path = pathForRoute(language, translation.route);
      const indexable = isIndexableRoute(translation.route);
      return [{
        ...translation,
        path,
        language,
        canonical: absoluteUrl(site, path),
        alternates: indexable ? alternates : [],
        indexable,
      }];
    });
  });
}
