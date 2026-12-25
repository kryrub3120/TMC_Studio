/**
 * What the buyer ticks in Stripe Checkout (and gets back in the purchase confirmation e-mail).
 * One set of terms covers TMC Studio and the libraries; only the address of its page differs.
 * The version is the date of the legal texts (packages/ui LEGAL_VERSION).
 */

import { LEGAL_VERSION } from '../../packages/ui/src/legal-details';

export type CheckoutLocale = 'en' | 'pl' | 'es';

export const TERMS_CONSENT_VERSION = LEGAL_VERSION;

const TERMS_URL: Record<'studio' | 'content', Record<CheckoutLocale, string>> = {
  studio: {
    en: 'https://tmcstudio.app/terms/',
    pl: 'https://tmcstudio.app/pl/terms/',
    es: 'https://tmcstudio.app/es/terms/',
  },
  content: {
    en: 'https://tacticsmadeclear.store/legal/terms/',
    pl: 'https://tacticsmadeclear.store/pl/prawne/regulamin/',
    es: 'https://tacticsmadeclear.store/es/legal/terms/',
  },
};

/** Express request and acknowledgment (Consumer Rights Act art. 15(3), 21(2), 35, 38(1)(1)). */
export const CONSENT_STATEMENT: Record<CheckoutLocale, string> = {
  en: 'I request that the service starts immediately, before the 14-day withdrawal period ends. I understand that if I withdraw, I pay for the time during which I had access, and that once the service has been fully performed I lose the right of withdrawal.',
  pl: 'Żądam rozpoczęcia świadczenia od razu, przed upływem 14 dni na odstąpienie od umowy. Przyjmuję do wiadomości, że w razie odstąpienia zapłacę za czas, przez który dostęp był udostępniony, a po pełnym wykonaniu usługi utracę prawo odstąpienia.',
  es: 'Solicito que el servicio comience de inmediato, antes de que termine el plazo de desistimiento de 14 días. Entiendo que, si desisto, pagaré por el tiempo en que tuve acceso y que, una vez prestado el servicio por completo, pierdo el derecho de desistimiento.',
};

const ACCEPT_TERMS: Record<CheckoutLocale, string> = {
  en: 'I accept the Terms:',
  pl: 'Akceptuję Regulamin:',
  es: 'Acepto las Condiciones:',
};

/** Shown next to the Stripe pay button, whose label Stripe does not let us change for subscriptions. */
export const SUBMIT_NOTE: Record<CheckoutLocale, string> = {
  en: 'Clicking the button places an order with an obligation to pay.',
  pl: 'Kliknięcie przycisku to zamówienie z obowiązkiem zapłaty.',
  es: 'Al pulsar el botón haces un pedido con obligación de pago.',
};

export function termsUrl(isContent: boolean, locale: CheckoutLocale): string {
  return TERMS_URL[isContent ? 'content' : 'studio'][locale];
}

export function consentMessage(isContent: boolean, locale: CheckoutLocale): string {
  return `${CONSENT_STATEMENT[locale]} ${ACCEPT_TERMS[locale]} ${termsUrl(isContent, locale)}`;
}
