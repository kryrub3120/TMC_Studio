import type { Currency, Cycle } from './pricingConfig.js';

/** What the server says about the Pass when it wants Team confirmed first (code `pass_held`). */
export interface PassHeld {
  currency: Currency;
  passCycle: Cycle;
}

export function passHeld(error: unknown): PassHeld | null {
  const { code, currency, passCycle } = (error ?? {}) as { code?: string } & Partial<PassHeld>;
  return code === 'pass_held' && currency && passCycle ? { currency, passCycle } : null;
}

/**
 * Start a Stripe Checkout session. Only trusted fields are sent: the user, the e-mail
 * and the customer are read from the access token by the server.
 */
export async function createCheckoutUrl({ priceId, language, accessToken, messages, passConfirmed }: {
  priceId: string;
  language: string;
  accessToken?: string | null;
  messages: { failed: string; session: string };
  passConfirmed?: boolean;
}): Promise<string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;

  const response = await fetch('/.netlify/functions/create-checkout', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      priceId,
      locale: language,
      successUrl: `${window.location.origin}/board?checkout=success`,
      cancelUrl: `${window.location.origin}/board?checkout=cancelled`,
      passConfirmed,
    }),
  });

  let data: { url?: string; error?: string; code?: string } & Partial<PassHeld>;
  try {
    data = await response.json();
  } catch {
    throw new Error(messages.failed);
  }
  // With a code the server's message is written for the buyer, in their language.
  if (!response.ok) {
    throw Object.assign(new Error(data.error || messages.session), {
      code: data.code, currency: data.currency, passCycle: data.passCycle,
    });
  }
  if (!data.url) throw new Error(messages.failed);
  return data.url;
}
