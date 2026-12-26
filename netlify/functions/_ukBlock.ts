/**
 * No sales to UK customers until the company has a UK VAT number: a non-UK seller of
 * digital services owes UK VAT from the first sale. Delete this file (and its two uses)
 * once the number is registered and added to Stripe Tax.
 */
import type { CheckoutLocale } from './_checkoutConsent';

/** The Isle of Man is inside the UK VAT area. */
const UK_VAT_COUNTRIES = new Set(['GB', 'IM']);

export function isUkCountry(country: string | null | undefined): boolean {
  return UK_VAT_COUNTRIES.has((country ?? '').toUpperCase());
}

/** Visitor country as reported by Netlify, or null when the headers are missing. */
export function requestCountry(headers: Record<string, string | undefined>): string | null {
  if (headers['x-country']) return headers['x-country'];
  const geo = headers['x-nf-geo'];
  if (!geo) return null;
  try {
    return JSON.parse(Buffer.from(geo, 'base64').toString('utf8'))?.country?.code ?? null;
  } catch {
    return null;
  }
}

export const UK_UNAVAILABLE_MESSAGE: Record<CheckoutLocale, string> = {
  en: 'Paid plans are not yet available in the United Kingdom.',
  pl: 'Płatne plany nie są jeszcze dostępne w Wielkiej Brytanii.',
  es: 'Los planes de pago todavía no están disponibles en el Reino Unido.',
};
