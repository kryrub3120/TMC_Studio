/**
 * Transactional e-mails (C6-5) sent through the Postmark /email API.
 *
 * Templates live in docs/content-sites/emails and are compiled into
 * _emailTemplates.ts (pnpm emails:build). Values are formatted here, never in
 * the template: amounts with currency, dates in the recipient's language.
 *
 * Sending is best effort: a missing token or a Postmark error is logged and returns false,
 * so a webhook or an account deletion never fails because of an e-mail.
 */

import {
  EMAIL_TEMPLATES,
  type EmailLanguage,
  type EmailTemplateName,
} from './_emailTemplates';

export type { EmailLanguage, EmailTemplateName };
export type EmailSite = 'rondo' | 'throwin' | 'defence' | 'store' | 'tmc';

export const EMAIL_FROM_ADDRESS = 'support@tacticsmadeclear.store';

interface SiteBrand {
  name: string;
  origin: string;
  accent: string;
  buttonText: string;
  /** Library path segment per language ('' = home page). */
  library: Record<EmailLanguage, string>;
}

export const EMAIL_SITES: Record<EmailSite, SiteBrand> = {
  rondo: {
    name: 'Rondopedia',
    origin: 'https://rondopedia.com',
    accent: '#FF6B2C',
    buttonText: '#0B1220',
    library: { pl: 'ronda/', en: 'rondos/', es: 'rondos/' },
  },
  throwin: {
    name: 'Throwinpedia',
    origin: 'https://throwinpedia.com',
    accent: '#2B5BFF',
    buttonText: '#FFFFFF',
    library: { pl: '', en: '', es: '' },
  },
  defence: {
    name: 'Defensopedia',
    origin: 'https://defensopedia.com',
    accent: '#7A3FF2',
    buttonText: '#FFFFFF',
    library: { pl: '', en: '', es: '' },
  },
  store: {
    name: 'Tactics Made Clear',
    origin: 'https://tacticsmadeclear.store',
    accent: '#12CFA0',
    buttonText: '#0B1220',
    library: { pl: '', en: '', es: '' },
  },
  tmc: {
    name: 'TMC Studio',
    origin: 'https://tmcstudio.app',
    accent: '#12CFA0',
    buttonText: '#0B1220',
    library: { pl: '', en: '', es: '' },
  },
};

const INTL_LOCALE: Record<EmailLanguage, string> = { pl: 'pl-PL', en: 'en-GB', es: 'es-ES' };

export function isEmailLanguage(value: unknown): value is EmailLanguage {
  return value === 'pl' || value === 'en' || value === 'es';
}

/** First supported language in an Accept-Language header, else English. */
export function languageFromAcceptLanguage(header: string | undefined): EmailLanguage {
  for (const part of (header ?? '').split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isEmailLanguage(code)) return code;
  }
  return 'en';
}

/** Site that a browser request came from (Origin header), defaulting to TMC Studio. */
export function siteFromOrigin(origin: string | undefined): EmailSite {
  let host = '';
  try {
    host = origin ? new URL(origin).hostname : '';
  } catch {
    host = '';
  }
  if (host === 'rondopedia.com' || host.endsWith('.rondopedia.com') || host.includes('rondopedia')) return 'rondo';
  if (host === 'throwinpedia.com' || host.endsWith('.throwinpedia.com') || host.includes('throwinpedia')) return 'throwin';
  if (host === 'defensopedia.com' || host.endsWith('.defensopedia.com') || host.includes('defensopedia')) return 'defence';
  if (host === 'tacticsmadeclear.store' || host.endsWith('.tacticsmadeclear.store') || host.includes('tmc-store')) return 'store';
  return 'tmc';
}

function languagePrefix(site: EmailSite, language: EmailLanguage): string {
  if (site === 'tmc' || language === 'en') return '/';
  return `/${language}/`;
}

export function siteHomeUrl(site: EmailSite, language: EmailLanguage): string {
  return `${EMAIL_SITES[site].origin}${languagePrefix(site, language)}`;
}

export function siteLibraryUrl(site: EmailSite, language: EmailLanguage): string {
  return `${siteHomeUrl(site, language)}${EMAIL_SITES[site].library[language]}`;
}

/** Account page, which opens the Stripe customer portal (portal sessions expire, so no direct link). */
export function siteAccountUrl(site: EmailSite, language: EmailLanguage): string {
  if (site === 'tmc') return `${EMAIL_SITES.tmc.origin}/board`;
  return `${siteHomeUrl(site, language)}account`;
}

/** Amount in minor units → "19 zł", "4,99 €", "$4.99" (no trailing ,00). */
export function formatEmailAmount(amountMinor: number, currency: string, language: EmailLanguage): string {
  const amount = amountMinor / 100;
  return new Intl.NumberFormat(INTL_LOCALE[language], {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Unix seconds → "17 grudnia 2026" / "17 December 2026" / "17 de diciembre de 2026" (Warsaw time). */
export function formatEmailDate(unixSeconds: number, language: EmailLanguage): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[language], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Warsaw',
  }).format(new Date(unixSeconds * 1000));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fill(template: string, vars: Record<string, string>, escape: (value: string) => string): string {
  return template.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/g, (_, key: string) => {
    const value = vars[key];
    if (value === undefined) throw new Error(`Missing e-mail variable: ${key}`);
    return escape(value);
  });
}

export interface RenderedEmail {
  subject: string;
  htmlBody: string;
  textBody: string;
}

/**
 * Fills a template. Site variables (site_name, colours, lang) are added here; the caller
 * gives the template-specific ones. Throws on a missing variable.
 */
export function renderEmail(
  template: EmailTemplateName,
  language: EmailLanguage,
  site: EmailSite,
  vars: Record<string, string>,
): RenderedEmail {
  const brand = EMAIL_SITES[site];
  const all = {
    site_name: brand.name,
    accent_color: brand.accent,
    button_text_color: brand.buttonText,
    lang: language,
    ...vars,
  };
  const source = EMAIL_TEMPLATES[template][language];
  return {
    subject: fill(source.subject, all, (value) => value),
    htmlBody: fill(source.html, all, escapeHtml),
    textBody: fill(source.text, all, (value) => value),
  };
}

const TAGS: Record<EmailTemplateName, string> = {
  welcome: 'welcome',
  'trial-ending': 'trial-ending',
  'payment-failed': 'payment-failed',
  'confirm-subscription': 'confirm-subscription',
  'account-deleted': 'account-deleted',
  'cancellation-scheduled': 'cancellation-scheduled',
  'purchase-confirmation': 'purchase-confirmation',
  'account-welcome': 'account-welcome',
};

export interface SendEmailInput {
  to: string;
  template: EmailTemplateName;
  language: EmailLanguage;
  site: EmailSite;
  vars: Record<string, string>;
  metadata?: Record<string, string>;
  /** Plain-text files (the terms, as a durable copy of the contract). */
  attachments?: Array<{ name: string; content: string }>;
}

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) =>
  Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

/** Sends one e-mail. Returns true when Postmark accepted it. Never throws. */
export async function sendTransactionalEmail(
  input: SendEmailInput,
  options: { token?: string; fetchImpl?: FetchLike } = {},
): Promise<boolean> {
  const token = options.token ?? process.env.POSTMARK_SERVER_TOKEN;
  if (!token) {
    console.warn(`E-mail ${input.template} skipped: POSTMARK_SERVER_TOKEN is not set`);
    return false;
  }
  if (!input.to || !input.to.includes('@')) {
    console.warn(`E-mail ${input.template} skipped: no recipient address`);
    return false;
  }

  try {
    const email = renderEmail(input.template, input.language, input.site, input.vars);
    const fetchImpl = options.fetchImpl ?? (fetch as unknown as FetchLike);
    const response = await fetchImpl('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Postmark-Server-Token': token,
      },
      body: JSON.stringify({
        From: `${EMAIL_SITES[input.site].name} <${EMAIL_FROM_ADDRESS}>`,
        To: input.to,
        ReplyTo: EMAIL_FROM_ADDRESS,
        Subject: email.subject,
        HtmlBody: email.htmlBody,
        TextBody: email.textBody,
        MessageStream: 'outbound',
        Tag: TAGS[input.template],
        TrackOpens: false,
        TrackLinks: 'None',
        Metadata: { locale: input.language, site: input.site, ...(input.metadata ?? {}) },
        ...(input.attachments?.length
          ? {
              Attachments: input.attachments.map((file) => ({
                Name: file.name,
                Content: Buffer.from(file.content, 'utf8').toString('base64'),
                ContentType: 'text/plain; charset=utf-8',
              })),
            }
          : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error(`E-mail ${input.template} failed: Postmark ${response.status}`, detail.slice(0, 300));
      return false;
    }
    console.log(`E-mail ${input.template} (${input.language}, ${input.site}) sent`);
    return true;
  } catch (error) {
    console.error(`E-mail ${input.template} failed:`, error instanceof Error ? error.message : error);
    return false;
  }
}
