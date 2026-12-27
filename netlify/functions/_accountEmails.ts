/** Welcome e-mail of a new account (e-mail 9): transactional, no marketing, terms attached. */

import { termsUrl } from './_checkoutConsent';
import { EMAIL_SITES, sendTransactionalEmail, siteHomeUrl, type EmailLanguage, type EmailSite, type SendEmailInput } from './_postmark';
import { termsAttachment } from './_termsText';

export function privacyUrl(site: EmailSite, language: EmailLanguage): string {
  if (site !== 'tmc') {
    const path = { en: 'legal/privacy/', pl: 'pl/prawne/prywatnosc/', es: 'es/legal/privacy/' }[language];
    return `https://tacticsmadeclear.store/${path}`;
  }
  return `${EMAIL_SITES.tmc.origin}${language === 'en' ? '' : `/${language}`}/privacy/`;
}

export function sendWelcomeAccountEmail(
  to: string,
  language: EmailLanguage,
  site: EmailSite,
  send: (input: SendEmailInput) => Promise<boolean> = sendTransactionalEmail,
): Promise<boolean> {
  return send({
    to,
    template: 'account-welcome',
    language,
    site,
    vars: {
      base_url: siteHomeUrl(site, language),
      terms_url: termsUrl(site !== 'tmc', language),
      privacy_url: privacyUrl(site, language),
    },
    attachments: [termsAttachment(language)],
  });
}
