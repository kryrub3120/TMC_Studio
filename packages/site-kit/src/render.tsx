import { StrictMode, type ReactNode } from 'react';
import { SiteHome } from './components/SiteHome';
import { PricingPage } from './components/PricingPage';
import { NotFoundPage } from './components/NotFoundPage';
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

/** Pages the kit renders itself, without an app-supplied `content` node. */
export function KitPage({ site, language, route }: {
  site: SiteConfig;
  language: SiteLanguage;
  route: SiteRoute;
}) {
  if (route.name === 'premium') return <PricingPage site={site} language={language} />;
  if (route.name === 'notFound') {
    const NotFound = site.notFound ?? NotFoundPage;
    return <NotFound site={site} language={language} />;
  }
  return <SiteHome site={site} language={language} />;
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
  const premium: PageTranslations = {};
  for (const language of SITE_LANGUAGES) {
    home[language] = {
      route: { name: 'home' },
      title: site.copy[language].metaTitle,
      description: site.copy[language].metaDescription,
    };
    const pricing = site.copy[language].pricing;
    if (pricing) {
      premium[language] = {
        route: { name: 'premium' },
        title: pricing.metaTitle,
        description: pricing.metaDescription,
      };
    }
  }

  return [home, premium, ...entries].flatMap((translations) => {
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
