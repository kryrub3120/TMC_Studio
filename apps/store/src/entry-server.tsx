import { FaqContent, SITE_LANGUAGES, type PageTranslations, type SiteRoute } from '@tmc/site-kit';
import { StoreFrame } from './StoreFrame';
import { storeFaq } from './faq-copy';
import { site } from './config';
import { book, editionCopy, StoreEbook } from './StoreEbook';
import { StoreEbookConfirm } from './StoreEbookConfirm';
import { StoreAbout } from './StoreAbout';
import { StorePass } from './StorePass';
import { legalDocumentInfo, StoreLegal } from './StoreLegal';
import { aboutCopy, author, ebookRoutes, legalDocuments, legalVersion, pricingCopy } from './site';

export { getPrerenderPages, renderPage, renderPrerenderPage, renderNotFoundPage } from '@tmc/site-kit/server';
export { SITE_LANGUAGES, PRIVATE_PATHS, pathForRoute } from '@tmc/site-kit';
export { site };

const ebookConfirm: PageTranslations = {};
const ebooks: PageTranslations[] = ebookRoutes.map(() => ({}));
const about: PageTranslations = {};
const pass: PageTranslations = {};
const faq: PageTranslations = {};
const aboutRoute: SiteRoute = { name: 'about' };
const passRoute: SiteRoute = { name: 'pass' };

for (const language of SITE_LANGUAGES) {
  ebookConfirm[language] = {
    route: { name: 'ebookConfirm' },
    title: book[language].confirm + ' | ' + site.name,
    description: book[language].consent,
    content: <StoreEbookConfirm site={site} language={language} />,
    interactive: { name: 'ebookConfirm', data: null },
  };
  ebookRoutes.forEach((route, index) => {
    const copy = editionCopy(language, index);
    ebooks[index][language] = {
      route, title: copy.title + ' | ' + site.name, description: copy.body,
      content: <StoreEbook site={site} language={language} data={index} />,
      interactive: { name: 'ebook', data: index },
    };
  });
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
    interactive: { name: 'pass', data: null },
  };
  faq[language] = {
    route: { name: 'faq' },
    title: storeFaq[language].metaTitle,
    description: storeFaq[language].metaDescription,
    content: (
      <StoreFrame site={site} language={language} route={{ name: 'faq' }}>
        <FaqContent site={site} language={language} />
      </StoreFrame>
    ),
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

export const pageTranslations = [about, ...ebooks, ebookConfirm, pass, faq, ...legalPages];
