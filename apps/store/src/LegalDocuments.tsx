import type { ReactNode } from 'react';
import { pathForRoute, type SiteLanguage } from '@tmc/site-kit';
import { COMPANY_DETAILS, CONTACT_EMAILS } from '@tmc/ui/legal-details';
import type { LegalDoc, LegalLocale } from '@tmc/ui/legal-locales';
import { legalPageCopy, storeCopy } from './site';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="legal-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function ContactSection({ title, email }: { title: string; email: string }) {
  return (
    <Section title={title}>
      <p><a href={`mailto:${email}`}>{email}</a></p>
    </Section>
  );
}

function Sections({ doc }: { doc: LegalDoc }) {
  return (
    <>
      {doc.sections.map((section) => (
        <Section key={section.title} title={section.title}>
          {section.paragraphs?.map((text) => <p key={text}>{text}</p>)}
          {section.items && <ul>{section.items.map((text) => <li key={text}>{text}</li>)}</ul>}
        </Section>
      ))}
    </>
  );
}

export function TermsDocument({ copy }: { copy: LegalDoc }) {
  return <Sections doc={copy} />;
}

export function PrivacyDocument({ copy, language }: { copy: LegalDoc; language: SiteLanguage }) {
  return (
    <>
      <Sections doc={copy} />
      <p><a href={pathForRoute(language, { name: 'legal', document: 'cookies' })}>{storeCopy[language].legal[2]}</a></p>
    </>
  );
}

export function CookiesDocument({ copy }: { copy: LegalLocale['cookies'] }) {
  return (
    <>
      <Sections doc={copy} />
      <p><button type="button" className="kit-button kit-button-outline" data-cookie-settings>{copy.changeConsent}</button></p>
    </>
  );
}

export function RefundsDocument({ copy }: { copy: LegalDoc }) {
  return <Sections doc={copy} />;
}

export function CompanyDocument({ copy, language }: { copy: LegalLocale; language: SiteLanguage }) {
  return (
    <>
      <Section title={legalPageCopy[language].details}>
        <p><strong>{COMPANY_DETAILS.name}</strong></p>
        <p>{COMPANY_DETAILS.address}</p>
        <p>KRS: {COMPANY_DETAILS.krs} · NIP: {COMPANY_DETAILS.nip} · REGON: {COMPANY_DETAILS.regon}</p>
      </Section>
      <ContactSection title={copy.legalNotice.contactTitle} email={CONTACT_EMAILS.legal} />
      <ContactSection title={copy.privacy.title} email={CONTACT_EMAILS.privacy} />
    </>
  );
}
