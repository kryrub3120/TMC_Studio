/**
 * Moving a paid subscription to a plan that includes it: TMC Studio Pro to Team or the Pass,
 * a library Premium to the Pass.
 *
 * A second Checkout would leave the first subscription running and charge for both. Instead the
 * customer confirms a price change of the subscription they already have, on Stripe's own page,
 * which shows the amount due (the difference for the rest of the period, charged at once).
 */

import type Stripe from 'stripe';
import { getContentPriceId } from './_contentStripeConfig';
import { STRIPE_PRICES } from './_stripeConfig';

const PURPOSE = 'plan-change';

/** Prices a subscription may be moved to. */
function targetPrices(): string[] {
  return [
    STRIPE_PRICES.team.monthly,
    STRIPE_PRICES.team.yearly,
    getContentPriceId('pass', 'monthly'),
    getContentPriceId('pass', 'yearly'),
  ].filter((price): price is string => Boolean(price));
}

/**
 * The portal configuration used only for this page: the account's default portal keeps its
 * own settings, so nobody can switch plans from "Manage subscription". Made on first use,
 * and again when the list of prices changes.
 */
async function planChangeConfiguration(stripe: Stripe): Promise<string> {
  const prices = targetPrices();
  const key = [...prices].sort().join(',');
  const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const existing = data.find(({ metadata }) => metadata?.purpose === PURPOSE && metadata.prices === key);
  if (existing) return existing.id;

  const byProduct = new Map<string, string[]>();
  for (const id of prices) {
    const { product } = await stripe.prices.retrieve(id);
    const productId = typeof product === 'string' ? product : product.id;
    byProduct.set(productId, [...(byProduct.get(productId) ?? []), id]);
  }

  const configuration = await stripe.billingPortal.configurations.create({
    metadata: { purpose: PURPOSE, prices: key },
    features: {
      payment_method_update: { enabled: true },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ['price'],
        proration_behavior: 'always_invoice',
        // Only libraries have a trial. Moving during it must not take money early.
        trial_update_behavior: 'continue_trial',
        products: [...byProduct].map(([product, ids]) => ({ product, prices: ids })),
      },
    },
  });
  return configuration.id;
}

export async function createPlanChangeSession(stripe: Stripe, change: {
  customerId: string;
  subscription: Stripe.Subscription;
  priceId: string;
  locale: 'pl' | 'en' | 'es';
  returnUrl: string;
  doneUrl: string;
}): Promise<Stripe.BillingPortal.Session> {
  return stripe.billingPortal.sessions.create({
    customer: change.customerId,
    configuration: await planChangeConfiguration(stripe),
    locale: change.locale,
    return_url: change.returnUrl,
    flow_data: {
      type: 'subscription_update_confirm',
      after_completion: { type: 'redirect', redirect: { return_url: change.doneUrl } },
      subscription_update_confirm: {
        subscription: change.subscription.id,
        items: [{ id: change.subscription.items.data[0].id, price: change.priceId, quantity: 1 }],
      },
    },
  });
}
