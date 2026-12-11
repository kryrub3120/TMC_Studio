import { SITE_LANGUAGES, type PageTranslations, type SiteRoute } from '@tmc/site-kit';
import { site } from './config';
import { StoreAbout } from './StoreAbout';
import { StorePass } from './StorePass';
import { legalDocumentInfo, StoreLegal } from './StoreLegal';
import { aboutCopy, author, legalDocuments, legalVersion, pricingCopy } from './site';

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

const legalPages = legalDocuments.map((document) => {
  const translations: PageTranslations = {};
  for (const language of SITE_LANGUAGES) {
    const { title, excerpts } = legalDocumentInfo(language, document);
    translations[language] = {
      route: { name: 'legal', document },
      title: `${title} | ${site.name}`,
      description: excerpts[0],
      lastModified: legalVersion,
      content: <StoreLegal site={site} language={language} document={document} />,
    };
  }
  return translations;
});

export const pageTranslations = [about, pass, ...legalPages];
