import { StrictMode, type ReactNode } from 'react';
import { AuthCallback, LoginPage } from './components/LoginPage';
import { PrintPage } from './components/PrintPage';
import { printCopy } from './print-copy';
import { TrainingPlanPage } from './components/TrainingPlanPage';
import { matchCopy, planCopy } from './plan-copy';
import { AccountPage } from './components/AccountPage';
import { SiteHome } from './components/SiteHome';
import { PricingPage } from './components/PricingPage';
import { NotFoundPage } from './components/NotFoundPage';
import { FaqPage } from './components/FaqPage';
import { planRoute } from './libraries';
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
  image?: string;
  /** Absolute URL of the RSS feed, linked from the head of blog pages. */
  feed?: string;
  /** ISO date of publication, used by `article:published_time`. */
  publishedTime?: string;
  article?: { headline: string; author: string };
  interactive?: { name: string; data: unknown };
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
  const copy = site.login?.[language];
  if (copy && route.name === 'login') return <LoginPage site={site} language={language} copy={copy} />;
  if (copy && route.name === 'authCallback') return <AuthCallback site={site} language={language} copy={copy} />;
  if (copy && route.name === 'account') {
    const Account = site.account ?? AccountPage;
    if (site.account || site.library) return <Account site={site} language={language} />;
  }
  if (site.library && 'id' in route && route.name === planRoute(site.library, route.id).name) {
    return <TrainingPlanPage site={site} language={language} id={route.id} />;
  }
  if (site.library && route.name === 'print') return <PrintPage site={site} language={language} route={route} />;
  if (site.library && route.name === 'printPlan') {
    return <PrintPage site={site} language={language} route={{ name: 'printPlan', id: route.id }} />;
  }
  if (route.name === 'premium') return <PricingPage site={site} language={language} />;
  if (route.name === 'faq' && site.copy[language].faq) return <FaqPage site={site} language={language} />;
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
  /** Absolute URL of the Open Graph image. */
  image?: string;
  /** Keep a public page out of search engines and the sitemap (sample drills). */
  noindex?: boolean;
  /** Absolute URL of the RSS feed, linked from the head of blog pages. */
  feed?: string;
  /** ISO date of publication, used by `article:published_time`. */
  publishedTime?: string;
  article?: { headline: string; author: string };
  interactive?: { name: string; data: unknown };
}

export type PageTranslations = Partial<Record<SiteLanguage, PageTranslation>>;

/** Register only translations that have a page ready to publish. */
export function getPrerenderPages(site: SiteConfig, entries: readonly PageTranslations[] = []): PrerenderPage[] {
  const home: PageTranslations = {};
  const premium: PageTranslations = {};
  const login: PageTranslations = {};
  const account: PageTranslations = {};
  const callback: PageTranslations = {};
  const plan: PageTranslations = {};
  const print: PageTranslations = {};
  const faq: PageTranslations = {};
  // An app that renders the FAQ in its own frame registers the page itself.
  const appFaq = entries.some((translations) => Object.values(translations).some((page) => page?.route.name === 'faq'));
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
    const faqCopy = site.copy[language].faq;
    if (faqCopy && !appFaq) {
      faq[language] = { route: { name: 'faq' }, title: faqCopy.metaTitle, description: faqCopy.metaDescription };
    }
    const copy = site.login?.[language];
    if (copy) {
      login[language] = { route: { name: 'login' }, title: `${copy.title} · ${site.name}`, description: copy.body };
      account[language] = { route: { name: 'account' }, title: `${site.copy[language].accountTitle ?? site.copy[language].nav.account} · ${site.name}`, description: copy.body };
      if (site.library) {
        const match = site.library === 'throwin';
        plan[language] = {
          route: { ...planRoute(site.library, 'new') },
          title: `${match ? matchCopy[language].title : planCopy[language].newPlan} · ${site.name}`, description: match ? matchCopy[language].zones : planCopy[language].timeline,
        };
      }
      if (site.library) {
        print[language] = {
          route: { name: 'print', code: 'card' },
          title: `${printCopy[language].card} · ${site.name}`, description: printCopy[language].card,
        };
      }
      if (language === 'en') callback.en = { route: { name: 'authCallback' }, title: copy.callbackTitle, description: copy.body };
    }
  }

  return [home, premium, faq, login, account, callback, plan, print, ...entries].flatMap((translations) => {
    const publicRoutes = Object.fromEntries(SITE_LANGUAGES.flatMap((language) => {
      const translation = translations[language];
      return translation && !translation.noindex && isIndexableRoute(translation.route) ? [[language, translation.route]] : [];
    }));
    const alternates = alternatesFor(site, publicRoutes);
    return SITE_LANGUAGES.flatMap((language) => {
      const translation = translations[language];
      if (!translation) return [];
      const path = pathForRoute(language, translation.route);
      const { noindex, ...page } = translation;
      const indexable = !noindex && isIndexableRoute(page.route);
      return [{
        ...page,
        path,
        language,
        canonical: absoluteUrl(site, path),
        alternates: indexable ? alternates : [],
        indexable,
      }];
    });
  });
}
