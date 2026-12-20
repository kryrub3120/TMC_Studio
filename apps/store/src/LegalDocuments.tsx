import type { ReactNode } from 'react';
import { pathForRoute, type SiteLanguage } from '@tmc/site-kit';
import { COMPANY_DETAILS, CONTACT_EMAILS } from '@tmc/ui/legal-details';
import type { LegalLocale } from '@tmc/ui/legal-locales';
import { legalPageCopy, STUDIO_URL } from './site';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="legal-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function TextSection({ title, body }: { title: string; body: string }) {
  return <Section title={title}><p>{body}</p></Section>;
}

function List({ items }: { items: Record<string, string> }) {
  return <ul>{Object.values(items).map((text) => <li key={text}>{text}</li>)}</ul>;
}

function ContactSection({ copy, email }: { copy: { title: string; body: string }; email: string }) {
  return (
    <Section title={copy.title}>
      <p>{copy.body} <a href={`mailto:${email}`}>{email}</a></p>
    </Section>
  );
}

export function TermsDocument({ copy }: { copy: LegalLocale['terms'] }) {
  return (
    <>
      <TextSection {...copy.acceptance} />
      <TextSection {...copy.description} />
      <Section title={copy.accounts.title}>
        <h4>{copy.accounts.registrationTitle}</h4>
        <p>{copy.accounts.registration}</p>
        <h4>{copy.accounts.securityTitle}</h4>
        <p>{copy.accounts.security}</p>
        <h4>{copy.accounts.terminationTitle}</h4>
        <p>{copy.accounts.termination}</p>
      </Section>
      <Section title={copy.payments.title}>
        <h4>{copy.payments.pricingTitle}</h4>
        <p>{copy.payments.pricing}</p>
        <h4>{copy.payments.billingTitle}</h4>
        <p>{copy.payments.billing}</p>
        <h4>{copy.payments.refundsTitle}</h4>
        <p>{copy.payments.refunds}</p>
        <h4>{copy.payments.cancellationTitle}</h4>
        <p>{copy.payments.cancellation}</p>
      </Section>
      <Section title={copy.content.title}>
        <h4>{copy.content.ownershipTitle}</h4>
        <p>{copy.content.ownership}</p>
        <h4>{copy.content.licenseTitle}</h4>
        <p>{copy.content.license}</p>
        <h4>{copy.content.prohibitedTitle}</h4>
        <p>{copy.content.prohibitedIntro}</p>
        <List items={copy.content.prohibited} />
      </Section>
      <Section title={copy.acceptable.title}>
        <p>{copy.acceptable.intro}</p>
        <List items={copy.acceptable.items} />
      </Section>
      {[copy.ip, copy.disclaimers, copy.liability, copy.backup, copy.changes, copy.law].map((section) => (
        <TextSection key={section.title} {...section} />
      ))}
      <ContactSection copy={copy.contact} email={CONTACT_EMAILS.legal} />
    </>
  );
}

export function PrivacyDocument({ copy, language }: { copy: LegalLocale['privacy']; language: SiteLanguage }) {
  const { sharing } = copy;
  const processors = { Stripe: sharing.stripe, Supabase: sharing.supabase, Netlify: sharing.netlify,
    Sentry: sharing.sentry, Postmark: sharing.postmark, Google: sharing.google, Plausible: sharing.plausible,
    Umami: sharing.umami };
  return (
    <>
      <TextSection {...copy.intro} />
      <Section title={copy.collect.title}>
        <h4>{copy.collect.providedTitle}</h4>
        <List items={copy.collect.provided} />
        <h4>{copy.collect.automaticTitle}</h4>
        <List items={copy.collect.automatic} />
      </Section>
      <Section title={copy.use.title}><List items={copy.use.items} /></Section>
      <TextSection {...copy.storage} />
      <Section title={sharing.title}>
        <p>{sharing.body}</p>
        <ul>{Object.entries(processors).map(([name, purpose]) => (
          <li key={name}><strong>{name}</strong> - {purpose}</li>
        ))}</ul>
      </Section>
      <Section title={copy.rights.title}>
        <p>{copy.rights.body}</p>
        <List items={copy.rights.items} />
      </Section>
      <Section title={copy.cookies.title}>
        <p>{copy.cookies.before} <a href={pathForRoute(language, { name: 'legal', document: 'cookies' })}>
          {copy.cookies.link}
        </a>{copy.cookies.after}</p>
      </Section>
      <TextSection {...copy.children} />
      <TextSection {...copy.changes} />
      <ContactSection copy={copy.contact} email={CONTACT_EMAILS.privacy} />
    </>
  );
}

function CookieTypes({ title, body, entries }: {
  title: string;
  body: string;
  entries: Record<string, { label: string; body: string }>;
}) {
  return (
    <>
      <h4>{title}</h4>
      <p>{body}</p>
      <ul>{Object.values(entries).map((item) => <li key={item.label}><strong>{item.label}</strong> - {item.body}</li>)}</ul>
    </>
  );
}

export function CookiesDocument({ copy, language }: { copy: LegalLocale['cookies']; language: SiteLanguage }) {
  const { types, thirdParty, localStorage, manage, duration } = copy;
  const studioCookies = `${STUDIO_URL}${language === 'en' ? '' : `/${language}`}/cookies`;
  return (
    <>
      <TextSection {...copy.what} />
      <TextSection {...copy.use} />
      <Section title={types.title}>
        <CookieTypes title={types.essentialTitle} body={types.essentialBody} entries={types.essential} />
        <CookieTypes title={types.preferenceTitle} body={types.preferenceBody} entries={types.preference} />
        <CookieTypes title={types.analyticsTitle} body={types.analyticsBody} entries={types.analytics} />
        <p>{types.analyticsNote}</p>
      </Section>
      <Section title={thirdParty.title}>
        <p>{thirdParty.body}</p>
        <ul>
          <li><strong>Supabase</strong> - {thirdParty.supabase}</li>
          <li><strong>Stripe</strong> - {thirdParty.stripe}</li>
        </ul>
        <p>{thirdParty.policies}</p>
        <ul>
          <li><a href="https://supabase.com/privacy">{thirdParty.supabasePolicy}</a></li>
          <li><a href="https://stripe.com/privacy">{thirdParty.stripePolicy}</a></li>
        </ul>
      </Section>
      <Section title={localStorage.title}>
        <p>{localStorage.body}</p>
        <List items={localStorage.items} />
      </Section>
      <Section title={manage.title}>
        <h4>{manage.browserTitle}</h4>
        <p>{manage.browserBody}</p>
        <List items={manage.browser} />
        <h4>{manage.impactTitle}</h4>
        <p><strong>{manage.important}</strong> {manage.impactBody}</p>
        <p><a href={studioCookies}>{manage.changeConsent} · TMC Studio</a></p>
      </Section>
      <Section title={duration.title}>
        <p><strong>{duration.sessionTitle}</strong> - {duration.sessionBody}</p>
        <p><strong>{duration.persistentTitle}</strong> - {duration.persistentBody}</p>
      </Section>
      <TextSection {...copy.updates} />
      <ContactSection copy={copy.contact} email={CONTACT_EMAILS.privacy} />
    </>
  );
}

export function RefundsDocument({ copy }: { copy: LegalLocale['terms'] }) {
  return (
    <>
      <Section title={copy.payments.refundsTitle}>
        <p>{copy.payments.refunds}</p>
        <p><a href={`mailto:${CONTACT_EMAILS.support}`}>{CONTACT_EMAILS.support}</a></p>
      </Section>
      <Section title={copy.payments.cancellationTitle}><p>{copy.payments.cancellation}</p></Section>
    </>
  );
}

export function CompanyDocument({ copy, language }: { copy: LegalLocale; language: SiteLanguage }) {
  return (
    <>
      <Section title={legalPageCopy[language].details}>
        <p><strong>{COMPANY_DETAILS.name}</strong></p>
        <p>{COMPANY_DETAILS.address}</p>
        <p>KRS: {COMPANY_DETAILS.krs} · NIP: {COMPANY_DETAILS.nip} · REGON: {COMPANY_DETAILS.regon}</p>
      </Section>
      <ContactSection copy={copy.terms.contact} email={CONTACT_EMAILS.legal} />
      <ContactSection copy={copy.privacy.contact} email={CONTACT_EMAILS.privacy} />
    </>
  );
}
