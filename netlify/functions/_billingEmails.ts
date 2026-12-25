/**
 * Billing e-mails for the content products (Rondopedia / Throwinpedia Premium, Pass), C6-5:
 *   2 welcome         checkout.session.completed
 *   3 trial ending    customer.subscription.trial_will_end (Stripe sends it 3 days before)
 *   4 payment failed  invoice.payment_failed, only while Stripe will retry
 *   7 cancellation    customer.subscription.updated, when cancel_at_period_end turns on
 *   8 confirmation    checkout.session.completed, every plan (TMC Studio Pro/Team too)
 *
 * TMC Studio Pro/Team subscriptions get only the confirmation (the other copy is about the libraries).
 * The site and language come from the checkout metadata that create-checkout copies to the
 * subscription. Everything is best effort: errors are logged, never thrown.
 */

import { legalEn } from '../../packages/ui/src/locales/legal/en';
import { legalEs } from '../../packages/ui/src/locales/legal/es';
import { legalPl } from '../../packages/ui/src/locales/legal/pl';
import { LEGAL_VERSION } from '../../packages/ui/src/legal-details';
import { CONSENT_STATEMENT, termsUrl } from './_checkoutConsent';
import { unsubscribeUrl } from './_subscriptions';
import { isContentProduct, type ContentProduct } from './_contentStripeConfig';
import {
  formatEmailAmount,
  formatEmailDate,
  isEmailLanguage,
  sendTransactionalEmail,
  siteAccountUrl,
  siteLibraryUrl,
  type EmailLanguage,
  type EmailSite,
  type SendEmailInput,
} from './_postmark';

type Metadata = Record<string, string> | null | undefined;

export interface ContentEmailContext {
  product: ContentProduct;
  site: EmailSite;
  language: EmailLanguage;
}

const PRODUCT_SITE: Record<ContentProduct, EmailSite> = {
  rondo_premium: 'rondo',
  throwin_premium: 'throwin',
  defence_premium: 'defence',
  pass: 'store',
};

/** Button of e-mail 2: where the welcome sends the buyer, per product and language. */
export const WELCOME_CTA: Record<ContentProduct, Record<EmailLanguage, string>> = {
  rondo_premium: { pl: 'Otwórz ronda Premium', en: 'Open Premium rondos', es: 'Abrir rondos Premium' },
  throwin_premium: { pl: 'Otwórz auty Premium', en: 'Open Premium throw-ins', es: 'Abrir saques Premium' },
  defence_premium: { pl: 'Otwórz ćwiczenia obronne Premium', en: 'Open Premium defending drills', es: 'Abrir ejercicios defensivos Premium' },
  pass: { pl: 'Zobacz swoje narzędzia', en: 'See your tools', es: 'Ver tus herramientas' },
};

export const PRODUCT_NAMES: Record<ContentProduct, string> = {
  rondo_premium: 'Rondopedia Premium',
  throwin_premium: 'Throwinpedia Premium',
  defence_premium: 'Defensopedia Premium',
  pass: 'Tactics Made Clear Pass',
};

/** Content product, site and language of a checkout or subscription, or null for TMC Studio plans. */
export function contentEmailContext(metadata: Metadata): ContentEmailContext | null {
  const product = metadata?.product;
  if (!isContentProduct(product)) return null;
  const locale = metadata?.locale;
  const currency = metadata?.checkout_currency;
  const language: EmailLanguage = isEmailLanguage(locale)
    ? locale
    : currency === 'pln' ? 'pl' : currency === 'eur' ? 'es' : 'en';
  return { product, site: PRODUCT_SITE[product], language };
}

type Send = (input: SendEmailInput) => Promise<boolean>;

interface StripeCustomerLike {
  deleted?: boolean;
  email?: string | null;
  invoice_settings?: { default_payment_method?: string | { id: string } | null } | null;
}

interface StripePaymentMethodLike {
  card?: { brand?: string | null; last4?: string | null } | null;
}

/** The few Stripe calls these e-mails need (the webhook passes its client). */
export interface BillingEmailStripe {
  customers: { retrieve(id: string): Promise<unknown> };
  paymentMethods: { retrieve(id: string): Promise<unknown> };
  subscriptions: { retrieve(id: string): Promise<unknown> };
  invoices: { createPreview(params: { subscription: string }): Promise<unknown> };
}

export interface CheckoutSessionLike {
  id: string;
  created?: number;
  amount_total?: number | null;
  currency?: string | null;
  subscription?: string | { id: string } | null;
  metadata?: Metadata;
  customer_details?: { email?: string | null } | null;
  customer_email?: string | null;
}

export interface SubscriptionLike {
  id: string;
  customer: string | { id: string };
  metadata?: Metadata;
  trial_end?: number | null;
  currency?: string | null;
  default_payment_method?: string | { id: string } | null;
  cancel_at_period_end?: boolean | null;
  cancel_at?: number | null;
  current_period_end?: number | null;
  items?: {
    data?: Array<{
      price?: { unit_amount?: number | null; currency?: string | null } | null;
      current_period_end?: number | null;
    }>;
  };
}

export interface InvoiceLike {
  id?: string;
  customer?: string | { id: string } | null;
  customer_email?: string | null;
  amount_due: number;
  currency: string;
  next_payment_attempt?: number | null;
}

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === 'string' ? value : value.id;
}

async function customerOf(stripe: BillingEmailStripe, customerId: string | null): Promise<StripeCustomerLike | null> {
  if (!customerId) return null;
  const customer = (await stripe.customers.retrieve(customerId)) as StripeCustomerLike;
  return customer.deleted ? null : customer;
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

async function cardOf(
  stripe: BillingEmailStripe,
  subscription: SubscriptionLike,
  customer: StripeCustomerLike | null,
): Promise<{ brand: string; last4: string }> {
  const paymentMethodId = idOf(subscription.default_payment_method)
    ?? idOf(customer?.invoice_settings?.default_payment_method ?? null);
  if (paymentMethodId) {
    const paymentMethod = (await stripe.paymentMethods.retrieve(paymentMethodId)) as StripePaymentMethodLike;
    if (paymentMethod.card?.last4) {
      return { brand: capitalize(paymentMethod.card.brand ?? 'card'), last4: paymentMethod.card.last4 };
    }
  }
  return { brand: '—', last4: '····' };
}

async function firstPaymentOf(
  stripe: BillingEmailStripe,
  subscription: SubscriptionLike,
): Promise<{ amount: number; currency: string } | null> {
  try {
    const preview = (await stripe.invoices.createPreview({ subscription: subscription.id })) as {
      amount_due?: number;
      currency?: string;
    };
    if (typeof preview.amount_due === 'number' && preview.currency) {
      return { amount: preview.amount_due, currency: preview.currency };
    }
  } catch (error) {
    console.warn('Invoice preview for the trial e-mail failed:', error instanceof Error ? error.message : error);
  }
  const price = subscription.items?.data?.[0]?.price;
  if (typeof price?.unit_amount === 'number' && price.currency) {
    return { amount: price.unit_amount, currency: subscription.currency ?? price.currency };
  }
  return null;
}

async function bestEffort(label: string, task: () => Promise<boolean>): Promise<boolean> {
  try {
    return await task();
  } catch (error) {
    console.error(`${label} e-mail not sent:`, error instanceof Error ? error.message : error);
    return false;
  }
}

const TERMS_TEXT: Record<EmailLanguage, typeof legalPl> = { pl: legalPl, en: legalEn, es: legalEs };

/** The terms in force, as plain text attached to the confirmation. */
export function termsAsText(language: EmailLanguage): string {
  const { terms, updated } = TERMS_TEXT[language];
  const blocks = [terms.title, updated.replace('{{date}}', LEGAL_VERSION), terms.intro];
  for (const section of terms.sections) {
    blocks.push(section.title, ...(section.paragraphs ?? []));
    if (section.items) blocks.push(section.items.map((item) => `- ${item}`).join('\n'));
  }
  return `${blocks.join('\n\n')}\n`;
}

const TERMS_FILE: Record<EmailLanguage, string> = { pl: 'regulamin', en: 'terms', es: 'condiciones' };

const STUDIO_PLAN_NAMES: Record<string, string> = { pro: 'TMC Studio Pro', team: 'TMC Studio Team' };

const PERIOD: Record<EmailLanguage, Record<'monthly' | 'yearly', string>> = {
  pl: { monthly: 'miesiąc', yearly: 'rok' },
  en: { monthly: 'month', yearly: 'year' },
  es: { monthly: 'mes', yearly: 'año' },
};

interface PriceFacts {
  period: string;
  paid: string | null;
  next: string | null;
  trialEnd: string | null;
}

const PRICE_LINE: Record<EmailLanguage, (facts: PriceFacts) => string> = {
  pl: ({ period, paid, next, trialEnd }) => trialEnd
    ? `Dziś nic nie płacisz. Okres próbny trwa do ${trialEnd}, potem ${next ? `pobierzemy ${next}` : 'pobierzemy cenę z cennika'} i subskrypcja odnawia się co ${period}.`
    : `${paid ? `Zapłacono dziś: ${paid}. ` : ''}Subskrypcja odnawia się automatycznie co ${period}${next ? `; następna płatność: ${next}` : ''}.`,
  en: ({ period, paid, next, trialEnd }) => trialEnd
    ? `You pay nothing today. The trial lasts until ${trialEnd}, then ${next ? `we charge ${next}` : 'we charge the listed price'} and the subscription renews every ${period}.`
    : `${paid ? `Paid today: ${paid}. ` : ''}The subscription renews automatically every ${period}${next ? `; next payment: ${next}` : ''}.`,
  es: ({ period, paid, next, trialEnd }) => trialEnd
    ? `Hoy no pagas nada. La prueba dura hasta el ${trialEnd}; después ${next ? `cobraremos ${next}` : 'cobraremos el precio de la lista'} y la suscripción se renueva cada ${period}.`
    : `${paid ? `Pagado hoy: ${paid}. ` : ''}La suscripción se renueva automáticamente cada ${period}${next ? `; próximo pago: ${next}` : ''}.`,
};

/**
 * E-mail 8: confirmation of the contract on a durable medium (Consumer Rights Act art. 21),
 * with the consent the buyer gave and the terms attached.
 */
export function sendPurchaseConfirmationEmail(
  stripe: BillingEmailStripe,
  session: CheckoutSessionLike,
  send: Send = sendTransactionalEmail,
): Promise<boolean> {
  return bestEffort('Purchase confirmation', async () => {
    const metadata = session.metadata ?? {};
    const content = contentEmailContext(metadata);
    const planName = content ? PRODUCT_NAMES[content.product] : STUDIO_PLAN_NAMES[metadata.plan ?? ''];
    if (!planName) return false;
    const language: EmailLanguage = content?.language
      ?? (isEmailLanguage(metadata.locale) ? metadata.locale : 'en');
    const site: EmailSite = content?.site ?? 'tmc';

    let trialEnd: string | null = null;
    let next: string | null = null;
    // The price details are a courtesy: the confirmation goes out even when Stripe cannot give them.
    try {
      const subscriptionId = idOf(session.subscription);
      if (subscriptionId) {
        const subscription = (await stripe.subscriptions.retrieve(subscriptionId)) as SubscriptionLike;
        if (subscription.trial_end) trialEnd = formatEmailDate(subscription.trial_end, language);
        const payment = await firstPaymentOf(stripe, subscription);
        if (payment) next = formatEmailAmount(payment.amount, payment.currency, language);
      }
    } catch (error) {
      console.warn('Subscription lookup for the confirmation failed:', error instanceof Error ? error.message : error);
    }

    const cycle = metadata.billing_cycle === 'yearly' ? 'yearly' : 'monthly';
    const paid = session.amount_total && session.currency
      ? formatEmailAmount(session.amount_total, session.currency, language)
      : null;

    return send({
      to: session.customer_details?.email ?? session.customer_email ?? '',
      template: 'purchase-confirmation',
      language,
      site,
      vars: {
        plan_name: planName,
        contract_date: formatEmailDate(session.created ?? Math.floor(Date.now() / 1000), language),
        price_line: PRICE_LINE[language]({ period: PERIOD[language][cycle], paid, next, trialEnd }),
        consent_statement: CONSENT_STATEMENT[language],
        account_url: siteAccountUrl(site, language),
        terms_url: termsUrl(Boolean(content), language),
      },
      metadata: { plan: planName },
      attachments: [{ name: `${TERMS_FILE[language]}-${LEGAL_VERSION}.txt`, content: termsAsText(language) }],
    });
  });
}

/** E-mail 2 after a content checkout. */
export function sendWelcomeEmail(session: CheckoutSessionLike, send: Send = sendTransactionalEmail): Promise<boolean> {
  return bestEffort('Welcome', async () => {
    const context = contentEmailContext(session.metadata);
    if (!context) return false;
    const to = session.customer_details?.email ?? session.customer_email ?? '';
    return send({
      to,
      template: 'welcome',
      language: context.language,
      site: context.site,
      vars: {
        plan_name: PRODUCT_NAMES[context.product],
        cta_label: WELCOME_CTA[context.product][context.language],
        // The Pass covers every tool; the account page lists all of them.
        base_url: context.product === 'pass'
          ? siteAccountUrl(context.site, context.language)
          : siteLibraryUrl(context.site, context.language),
        unsubscribe_url: unsubscribeUrl(to, context.language, 'all'),
      },
      metadata: { product: context.product },
    });
  });
}

/** E-mail 3, three days before a content trial ends. */
export function sendTrialEndingEmail(
  stripe: BillingEmailStripe,
  subscription: SubscriptionLike,
  send: Send = sendTransactionalEmail,
): Promise<boolean> {
  return bestEffort('Trial ending', async () => {
    const context = contentEmailContext(subscription.metadata);
    if (!context || !subscription.trial_end) return false;
    const customer = await customerOf(stripe, idOf(subscription.customer));
    if (!customer?.email) return false;
    const [card, payment] = await Promise.all([
      cardOf(stripe, subscription, customer),
      firstPaymentOf(stripe, subscription),
    ]);
    if (!payment) {
      console.warn(`Trial e-mail for ${context.product} skipped: no amount for the first payment`);
      return false;
    }
    return send({
      to: customer.email,
      template: 'trial-ending',
      language: context.language,
      site: context.site,
      vars: {
        plan_name: PRODUCT_NAMES[context.product],
        first_payment_amount: formatEmailAmount(payment.amount, payment.currency, context.language),
        first_payment_date: formatEmailDate(subscription.trial_end, context.language),
        card_brand: card.brand,
        card_last4: card.last4,
        portal_url: siteAccountUrl(context.site, context.language),
      },
      metadata: { product: context.product },
    });
  });
}

/** E-mail 4 when a content renewal fails and Stripe will try again. */
export function sendPaymentFailedEmail(
  stripe: BillingEmailStripe,
  invoice: InvoiceLike,
  subscriptionId: string,
  send: Send = sendTransactionalEmail,
): Promise<boolean> {
  return bestEffort('Payment failed', async () => {
    if (!invoice.next_payment_attempt) return false;
    const subscription = (await stripe.subscriptions.retrieve(subscriptionId)) as SubscriptionLike;
    const context = contentEmailContext(subscription.metadata);
    if (!context) return false;
    const to = invoice.customer_email
      ?? (await customerOf(stripe, idOf(invoice.customer ?? subscription.customer)))?.email
      ?? '';
    return send({
      to,
      template: 'payment-failed',
      language: context.language,
      site: context.site,
      vars: {
        plan_name: PRODUCT_NAMES[context.product],
        amount_due: formatEmailAmount(invoice.amount_due, invoice.currency, context.language),
        retry_date: formatEmailDate(invoice.next_payment_attempt, context.language),
        portal_url: siteAccountUrl(context.site, context.language),
      },
      metadata: { product: context.product },
    });
  });
}

/**
 * E-mail 7 when a content subscriber cancels: Stripe keeps access until the period ends
 * (`cancel_at_period_end`). Sent only on the update that turns the flag on, so replays of
 * other updates and resumes do not send it again.
 */
export function sendCancellationScheduledEmail(
  stripe: BillingEmailStripe,
  subscription: SubscriptionLike,
  previous: { cancel_at_period_end?: boolean | null } | null | undefined,
  send: Send = sendTransactionalEmail,
): Promise<boolean> {
  return bestEffort('Cancellation', async () => {
    if (!subscription.cancel_at_period_end || previous?.cancel_at_period_end !== false) return false;
    const context = contentEmailContext(subscription.metadata);
    if (!context) return false;
    const accessUntil = subscription.cancel_at
      ?? subscription.items?.data?.[0]?.current_period_end
      ?? subscription.current_period_end
      ?? subscription.trial_end;
    if (!accessUntil) return false;
    const customer = await customerOf(stripe, idOf(subscription.customer));
    if (!customer?.email) return false;
    return send({
      to: customer.email,
      template: 'cancellation-scheduled',
      language: context.language,
      site: context.site,
      vars: {
        plan_name: PRODUCT_NAMES[context.product],
        access_until: formatEmailDate(accessUntil, context.language),
        portal_url: siteAccountUrl(context.site, context.language),
      },
      metadata: { product: context.product },
    });
  });
}
