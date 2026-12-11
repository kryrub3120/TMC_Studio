import { SITE_LANGUAGES, type PageTranslations, type SiteRoute } from '@tmc/site-kit';
import { site } from './config';
import { StoreAbout } from './StoreAbout';
import { StorePass } from './StorePass';
import { aboutCopy, author, pricingCopy } from './site';

export { getPrerenderPages, renderPage, renderPrerenderPage, renderNotFoundPage } from '@tmc/site-kit/server';
export { SITE_LANGUAGES, PRIVATE_PATHS, pathForRoute } from '@tmc/site-kit';
export { site };

const about: PageTranslations = {};
const pass: PageTranslations = {};
const aboutRoute: SiteRoute = { name: 'about' };
const passRoute: SiteRoute = { name: 'pass' };

for (const language of SITE_LANGUAGES) {
  about[language] = {
    route: aboutRoute,
    title: `${aboutCopy[language].degree} ${author} | ${site.name}`,
    description: aboutCopy[language].intro,
    content: <StoreAbout site={site} language={language} />,
  };
  pass[language] = {
    route: passRoute,
    title: `Pass | ${site.name}`,
    description: pricingCopy[language].body,
    content: <StorePass site={site} language={language} />,
  };
}

export const pageTranslations = [about, pass];
