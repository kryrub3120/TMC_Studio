import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  contentEmailContext,
  sendCancellationScheduledEmail,
  sendPaymentFailedEmail,
  sendTrialEndingEmail,
  sendPurchaseConfirmationEmail,
  sendWelcomeEmail,
  type BillingEmailStripe,
} from '../_billingEmails';
import {
  formatEmailAmount,
  formatEmailDate,
  languageFromAcceptLanguage,
  renderEmail,
  sendTransactionalEmail,
  siteAccountUrl,
  siteFromOrigin,
  siteLibraryUrl,
  type SendEmailInput,
} from '../_postmark';
// @ts-expect-error plain ESM build script without types
import { buildEmailTemplatesModule } from '../../../scripts/build-email-templates.mjs';
import { CONTENT_PRICE_DETAILS } from '../_contentStripeConfig';

afterEach(() => vi.unstubAllEnvs());

const TRIAL_END = Date.UTC(2026, 11, 17, 12) / 1000;

function stripeStub(overrides: Partial<Record<string, unknown>> = {}): BillingEmailStripe {
  return {
    customers: { retrieve: vi.fn(async () => ({ email: 'coach@example.com', invoice_settings: {} })) },
    paymentMethods: { retrieve: vi.fn(async () => ({ card: { brand: 'visa', last4: '4242' } })) },
    subscriptions: {
      retrieve: vi.fn(async () => ({
        id: 'sub_1',
        customer: 'cus_1',
        metadata: { product: 'throwin_premium', locale: 'en' },
      })),
    },
    invoices: { createPreview: vi.fn(async () => ({ amount_due: 1900, currency: 'pln' })) },
    ...overrides,
  } as BillingEmailStripe;
}

describe('e-mail templates module', () => {
  it('matches docs/content-sites/emails (run pnpm emails:build after editing a template)', () => {
    const current = readFileSync(join(__dirname, '../_emailTemplates.ts'), 'utf8');
    expect(current).toBe(buildEmailTemplatesModule());
  });

  it('renders every template and language with the variables the senders give', () => {
    const vars = {
      base_url: 'https://rondopedia.com/pl/ronda/',
      unsubscribe_url: 'https://tmcstudio.app/.netlify/functions/unsubscribe?token=test',
      book_title: 'Defensopedia',
      confirm_url: 'https://tmcstudio.app/.netlify/functions/confirm-subscription?token=test',
      plan_name: 'Rondopedia Premium',
      first_payment_amount: '19 zł',
      first_payment_date: '17 grudnia 2026',
      card_brand: 'Visa',
      card_last4: '4242',
      portal_url: 'https://rondopedia.com/pl/account',
      amount_due: '19 zł',
      retry_date: '14 grudnia 2026',
      cta_label: 'Otwórz ronda Premium',
      access_until: '17 grudnia 2026',
      contract_date: '10 grudnia 2026',
      price_line: 'Zapłacono dziś: 19 zł.',
      consent_statement: 'Żądam…',
      account_url: 'https://rondopedia.com/pl/account',
      terms_url: 'https://tacticsmadeclear.store/pl/prawne/regulamin/',
      privacy_url: 'https://tacticsmadeclear.store/pl/prawne/prywatnosc/',
    };
    for (const template of ['welcome', 'trial-ending', 'payment-failed', 'confirm-subscription', 'account-deleted', 'cancellation-scheduled', 'purchase-confirmation', 'account-welcome'] as const) {
      for (const language of ['pl', 'en', 'es'] as const) {
        const email = renderEmail(template, language, 'rondo', vars);
        expect(email.subject).not.toMatch(/\{\{/);
        expect(email.htmlBody).not.toMatch(/\{\{/);
        expect(email.textBody).not.toMatch(/\{\{/);
        expect(email.htmlBody).toContain('#FF6B2C');
      }
    }
  });

  it('escapes values in HTML but not in the subject or text', () => {
    const email = renderEmail('payment-failed', 'en', 'throwin', {
      plan_name: 'A & B <x>',
      amount_due: '$4.99',
      retry_date: '14 December 2026',
      portal_url: 'https://throwinpedia.com/account',
    });
    expect(email.subject).toContain('A & B <x>');
    expect(email.htmlBody).toContain('A &amp; B &lt;x&gt;');
    expect(email.htmlBody).not.toContain('<x>');
  });

  it('throws on a missing variable', () => {
    expect(() => renderEmail('trial-ending', 'pl', 'rondo', {})).toThrow(/Missing e-mail variable/);
  });
});

describe('formatting and site helpers', () => {
  it('formats amounts per language without trailing zeros (non-breaking space before the currency)', () => {
    expect(formatEmailAmount(1900, 'pln', 'pl')).toBe('19\u00a0zł');
    expect(formatEmailAmount(499, 'eur', 'es')).toBe('4,99\u00a0€');
    expect(formatEmailAmount(499, 'usd', 'en')).toBe('US$4.99');
  });

  it('formats dates in Warsaw time per language', () => {
    expect(formatEmailDate(TRIAL_END, 'pl')).toBe('17 grudnia 2026');
    expect(formatEmailDate(TRIAL_END, 'en')).toBe('17 December 2026');
    expect(formatEmailDate(TRIAL_END, 'es')).toBe('17 de diciembre de 2026');
  });

  it('maps origins, languages and URLs', () => {
    expect(siteFromOrigin('https://rondopedia.com')).toBe('rondo');
    expect(siteFromOrigin('https://throwinpedia.com')).toBe('throwin');
    expect(siteFromOrigin('https://defensopedia.com')).toBe('defence');
    expect(siteFromOrigin('https://tacticsmadeclear.store')).toBe('store');
    expect(siteFromOrigin('https://tmcstudio.app')).toBe('tmc');
    expect(siteFromOrigin(undefined)).toBe('tmc');
    expect(languageFromAcceptLanguage('es-ES,es;q=0.9,en;q=0.8')).toBe('es');
    expect(languageFromAcceptLanguage('de-DE')).toBe('en');
    expect(siteLibraryUrl('rondo', 'pl')).toBe('https://rondopedia.com/pl/ronda/');
    expect(siteLibraryUrl('rondo', 'en')).toBe('https://rondopedia.com/rondos/');
    expect(siteAccountUrl('throwin', 'es')).toBe('https://throwinpedia.com/es/account');
  });

  it('reads product, site and language from checkout metadata', () => {
    expect(contentEmailContext({ product: 'pass', locale: 'es' })).toEqual({ product: 'pass', site: 'store', language: 'es' });
    expect(contentEmailContext({ product: 'rondo_premium', checkout_currency: 'pln' })?.language).toBe('pl');
    expect(contentEmailContext({ plan: 'pro' })).toBeNull();
    expect(contentEmailContext(null)).toBeNull();
  });
});

describe('sendTransactionalEmail', () => {
  const input: SendEmailInput = {
    to: 'coach@example.com',
    template: 'account-deleted',
    language: 'pl',
    site: 'throwin',
    vars: { base_url: 'https://throwinpedia.com/pl/' },
  };

  it('posts one message to Postmark without tracking', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true, status: 200, text: async () => '{}' }));
    expect(await sendTransactionalEmail(input, { token: 'test-token', fetchImpl })).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, { headers: Record<string, string>; body: string }];
    expect(url).toBe('https://api.postmarkapp.com/email');
    expect(init.headers['X-Postmark-Server-Token']).toBe('test-token');
    const body = JSON.parse(init.body);
    expect(body.From).toBe('Throwinpedia <support@tacticsmadeclear.store>');
    expect(body.Subject).toBe('Twoje konto zostało usunięte');
    expect(body.TrackOpens).toBe(false);
    expect(body.TrackLinks).toBe('None');
    expect(body.MessageStream).toBe('outbound');
    expect(body.Tag).toBe('account-deleted');
    expect(body.HtmlBody).toContain('#2B5BFF');
  });

  it('skips without a token and never throws on Postmark errors', async () => {
    expect(await sendTransactionalEmail(input, { token: '' })).toBe(false);
    const failing = vi.fn(async () => ({ ok: false, status: 422, text: async () => 'bad' }));
    expect(await sendTransactionalEmail(input, { token: 't', fetchImpl: failing })).toBe(false);
    const throwing = vi.fn(async () => { throw new Error('network'); });
    expect(await sendTransactionalEmail(input, { token: 't', fetchImpl: throwing })).toBe(false);
  });
});

describe('billing e-mails', () => {
  it('confirms every paid plan with the consent given and the terms attached', async () => {
    const send = vi.fn(async (_input: SendEmailInput) => true);
    const stripe = stripeStub({
      subscriptions: { retrieve: vi.fn(async () => ({ id: 'sub_1', customer: 'cus_1', trial_end: null })) },
    });
    await sendPurchaseConfirmationEmail(stripe, {
      id: 'cs_9', subscription: 'sub_1', created: TRIAL_END, amount_total: 4900, currency: 'pln',
      metadata: { source: 'tmc-studio-web', plan: 'pro', locale: 'pl', billing_cycle: 'monthly' },
      customer_details: { email: 'coach@example.com' },
    }, send);
    const [input] = send.mock.calls[0];
    expect(input).toMatchObject({ to: 'coach@example.com', template: 'purchase-confirmation', site: 'tmc', language: 'pl' });
    expect(input.vars.plan_name).toBe('TMC Studio Pro');
    expect(input.vars.price_line).toContain('Zapłacono dziś: 49\u00a0zł');
    expect(input.vars.terms_url).toBe('https://tmcstudio.app/pl/terms/');
    expect(input.vars.consent_statement).toContain('Żądam rozpoczęcia świadczenia');
    expect(input.attachments?.[0].content).toContain('Odstąpienie od umowy');
    expect(() => renderEmail(input.template, input.language, input.site, input.vars)).not.toThrow();
  });

  it('confirms a trial with its end date even when the price preview fails', async () => {
    const send = vi.fn(async (_input: SendEmailInput) => true);
    const stripe = stripeStub({
      subscriptions: { retrieve: vi.fn(async () => ({ id: 'sub_2', customer: 'cus_1', trial_end: TRIAL_END })) },
      invoices: { createPreview: vi.fn(async () => { throw new Error('down'); }) },
    });
    await sendPurchaseConfirmationEmail(stripe, {
      id: 'cs_10', subscription: 'sub_2', amount_total: 0, currency: 'eur',
      metadata: { source: 'content-site', plan: 'content', product: 'pass', locale: 'en', billing_cycle: 'yearly' },
      customer_email: 'coach@example.com',
    }, send);
    const [input] = send.mock.calls[0];
    expect(input.vars.price_line).toContain('You pay nothing today. The trial lasts until 17 December 2026');
    expect(input.vars.price_line).toContain('every year');
  });

  it('welcome goes only to content checkouts, in the checkout language', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'local-test');
    const send = vi.fn(async () => true);
    await sendWelcomeEmail({ id: 'cs_1', metadata: { plan: 'pro', source: 'tmc-studio-web' }, customer_email: 'a@b.c' }, send);
    expect(send).not.toHaveBeenCalled();

    await sendWelcomeEmail(
      { id: 'cs_2', metadata: { product: 'rondo_premium', locale: 'pl' }, customer_details: { email: 'coach@example.com' } },
      send,
    );
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      to: 'coach@example.com',
      template: 'welcome',
      language: 'pl',
      site: 'rondo',
      vars: expect.objectContaining({ base_url: 'https://rondopedia.com/pl/ronda/',
        plan_name: 'Rondopedia Premium', cta_label: 'Otwórz ronda Premium',
        unsubscribe_url: expect.stringContaining('/unsubscribe?token=') }),
    }));
  });

  it('welcome names the product the coach bought, not always rondos', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'local-test');
    const send = vi.fn(async (_input: SendEmailInput) => true);
    await sendWelcomeEmail(
      { id: 'cs_3', metadata: { product: 'throwin_premium', locale: 'es' }, customer_email: 'coach@example.com' },
      send,
    );
    await sendWelcomeEmail(
      { id: 'cs_4', metadata: { product: 'pass', locale: 'en' }, customer_email: 'coach@example.com' },
      send,
    );
    const [throwin, pass] = send.mock.calls.map(([input]) => input);
    expect(throwin.vars).toMatchObject({ plan_name: 'Throwinpedia Premium', cta_label: 'Abrir saques Premium' });
    expect(pass.vars).toMatchObject({ plan_name: 'Tactics Made Clear Pass', base_url: 'https://tacticsmadeclear.store/account' });
    const email = renderEmail('welcome', 'es', 'throwin', throwin.vars);
    expect(email.subject).toBe('Tu acceso a Throwinpedia Premium está activo');
    expect(email.htmlBody).not.toMatch(/\brondos?\b/i);
  });

  it('cancellation goes once, when cancel_at_period_end turns on, with the last day of access', async () => {
    const send = vi.fn(async (_input: SendEmailInput) => true);
    const stripe = stripeStub();
    const subscription = {
      id: 'sub_1', customer: 'cus_1', cancel_at_period_end: true, cancel_at: TRIAL_END,
      metadata: { product: 'rondo_premium', locale: 'pl' },
    };
    expect(await sendCancellationScheduledEmail(stripe, subscription, { cancel_at_period_end: false }, send)).toBe(true);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      to: 'coach@example.com',
      template: 'cancellation-scheduled',
      language: 'pl',
      site: 'rondo',
      vars: { plan_name: 'Rondopedia Premium', access_until: '17 grudnia 2026', portal_url: 'https://rondopedia.com/pl/account' },
    }));

    send.mockClear();
    // Other updates of a cancelled subscription, a resume, and TMC Studio plans send nothing.
    await sendCancellationScheduledEmail(stripe, subscription, { metadata: {} } as never, send);
    await sendCancellationScheduledEmail(stripe, { ...subscription, cancel_at_period_end: false }, { cancel_at_period_end: true }, send);
    await sendCancellationScheduledEmail(stripe, { ...subscription, metadata: { plan: 'pro' } }, { cancel_at_period_end: false }, send);
    expect(send).not.toHaveBeenCalled();
  });

  it('a Pro subscription moved to the Pass is e-mailed about the Pass', async () => {
    CONTENT_PRICE_DETAILS.price_moved_pass = { product: 'pass', cycle: 'monthly' };
    const send = vi.fn(async (_input: SendEmailInput) => true);
    await sendCancellationScheduledEmail(stripeStub(), {
      id: 'sub_1', customer: 'cus_1', cancel_at_period_end: true, cancel_at: TRIAL_END,
      metadata: { plan: 'pro', locale: 'pl' }, items: { data: [{ price: { id: 'price_moved_pass' } }] },
    }, { cancel_at_period_end: false }, send);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ site: 'store', metadata: { product: 'pass' } }));
  });

  it('trial ending carries the first payment, date and card', async () => {
    const send = vi.fn(async () => true);
    const stripe = stripeStub();
    await sendTrialEndingEmail(stripe, {
      id: 'sub_1',
      customer: 'cus_1',
      metadata: { product: 'rondo_premium', locale: 'pl' },
      trial_end: TRIAL_END,
      default_payment_method: 'pm_1',
    }, send);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      to: 'coach@example.com',
      template: 'trial-ending',
      vars: {
        plan_name: 'Rondopedia Premium',
        first_payment_amount: '19\u00a0zł',
        first_payment_date: '17 grudnia 2026',
        card_brand: 'Visa',
        card_last4: '4242',
        portal_url: 'https://rondopedia.com/pl/account',
      },
    }));
  });

  it('trial ending is skipped for TMC Studio plans', async () => {
    const send = vi.fn(async () => true);
    await sendTrialEndingEmail(stripeStub(), { id: 'sub_1', customer: 'cus_1', metadata: { plan: 'pro' }, trial_end: TRIAL_END }, send);
    expect(send).not.toHaveBeenCalled();
  });

  it('payment failed is sent while Stripe will retry, never after the last attempt', async () => {
    const send = vi.fn(async () => true);
    const stripe = stripeStub();
    await sendPaymentFailedEmail(stripe, { amount_due: 499, currency: 'usd', next_payment_attempt: null }, 'sub_1', send);
    expect(send).not.toHaveBeenCalled();

    await sendPaymentFailedEmail(stripe, {
      amount_due: 499,
      currency: 'usd',
      customer_email: 'coach@example.com',
      next_payment_attempt: TRIAL_END,
    }, 'sub_1', send);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      template: 'payment-failed',
      language: 'en',
      site: 'throwin',
      vars: expect.objectContaining({ amount_due: 'US$4.99', retry_date: '17 December 2026' }),
    }));
  });

  it('a Stripe error does not escape', async () => {
    const stripe = stripeStub({ subscriptions: { retrieve: vi.fn(async () => { throw new Error('stripe down'); }) } });
    await expect(sendPaymentFailedEmail(stripe, { amount_due: 1, currency: 'usd', next_payment_attempt: TRIAL_END }, 'sub_1'))
      .resolves.toBe(false);
  });
});
