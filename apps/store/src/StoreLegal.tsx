import { pathForRoute, type SiteLanguage, type SitePageProps } from '@tmc/site-kit';
import { COMPANY_DETAILS } from '@tmc/ui/legal-details';
import { legalLocales } from '@tmc/ui/legal-locales';
import { ProductLogo, StoreFrame } from './StoreFrame';
import { CompanyDocument, CookiesDocument, PrivacyDocument, RefundsDocument, TermsDocument } from './LegalDocuments';
import { legalDocuments, legalPageCopy, legalVersion, storeCopy, type LegalDocument } from './site';

export function legalDocumentInfo(language: SiteLanguage, document: LegalDocument) {
  const { terms, privacy, cookies, refunds } = legalLocales[language];
  const { legal } = storeCopy[language];
  const documents = {
    terms: { title: terms.title, excerpts: [terms.intro, ...terms.sections[6].paragraphs!.slice(0, 1), ...terms.sections[7].paragraphs!.slice(0, 1)] },
    privacy: { title: privacy.title, excerpts: [privacy.intro, privacy.sections[0].paragraphs![0]] },
    cookies: { title: cookies.title, excerpts: [cookies.intro, cookies.sections[2].paragraphs![0]] },
    refunds: { title: legal[3], excerpts: [refunds.sections[0].paragraphs![0], refunds.sections[1].paragraphs![0]] },
    company: { title: legal[4], excerpts: [COMPANY_DETAILS.displayName, COMPANY_DETAILS.address] },
  };
  return documents[document];
}

export function StoreLegal({ site, language, document }: SitePageProps & { document: LegalDocument }) {
  const copy = legalPageCopy[language];
  const source = legalLocales[language];
  const { title, excerpts } = legalDocumentInfo(language, document);
  const content = {
    terms: <TermsDocument copy={source.terms} />,
    privacy: <PrivacyDocument copy={source.privacy} language={language} />,
    cookies: <CookiesDocument copy={source.cookies} />,
    refunds: <RefundsDocument copy={source.refunds} />,
    company: <CompanyDocument copy={source} language={language} />,
  };
  return (
    <StoreFrame site={site} language={language} route={{ name: 'legal', document }}>
      <div className="site-container legal-page">
        <h1 className="kit-display">{copy.title}</h1>
        <p className="store-section-intro">{copy.intro}</p>
        <div className="legal-version">
          <ProductLogo index={0} /><ProductLogo index={1} /><ProductLogo index={2} />
          <time dateTime={legalVersion}>{copy.version}</time>
        </div>
        {copy.translation && <p className="legal-translation">{copy.translation}</p>}

        <div className="legal-layout">
          <nav aria-label={copy.title}>
            <ul className="legal-nav">
              {legalDocuments.map((item, index) => (
                <li key={item}><a href={pathForRoute(language, { name: 'legal', document: item })}
                  aria-current={item === document ? 'page' : undefined}>{storeCopy[language].legal[index]}</a></li>
              ))}
            </ul>
          </nav>
          <article className="legal-document">
            <h2 className="kit-display">{title}</h2>
            <div className="legal-summary">
              <h3>{copy.summary}</h3>
              <ul>
                {excerpts.map((text) => <li key={text}><span aria-hidden="true">✓</span>{text}</li>)}
              </ul>
            </div>
            {content[document]}
            <div className="legal-print">
              <button type="button" className="kit-button kit-button-outline" data-print-legal hidden>{copy.print}</button>
              <script src="/print-legal.js" defer />
            </div>
          </article>
        </div>
      </div>
    </StoreFrame>
  );
}
