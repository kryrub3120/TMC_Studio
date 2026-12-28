import { track } from '../analytics';
import { useEffect, useState } from 'react';
import { checkoutLocales } from '@tmc/ui/checkout-locales';
import { accountRequest, products, useMembership, type Entitlement } from '../account';
import { loginPath, useSiteAuth } from '../auth';
import type { PricingCycle } from '../pricing';
import { pathForRoute } from '../routes';
import type { SiteLanguage } from '../types';

type Product = Entitlement['product'];

// Match the grace period in has_library_access.
const GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000;

interface CheckoutButtonProps {
  language: SiteLanguage;
  product: Product;
  cycle: PricingCycle;
  className: string;
  disabled?: boolean;
  loginReturnPath?: string;
}

export function CheckoutButton({ language, product, cycle, className, disabled, loginReturnPath }: CheckoutButtonProps) {
  const { session } = useSiteAuth();
  const [status, setStatus] = useState<'idle' | 'busy' | 'error' | 'unavailable'>('idle');
  const copy = checkoutLocales[language];
  // Activate only after the backend has prices for the target Stripe mode.
  if (product === 'defence_premium' && (import.meta as ImportMeta & { env?: Record<string, string> }).env?.VITE_DEFENCE_CHECKOUT !== 'true') {
    return <button type="button" className={className} disabled>
      {{ en: 'Coming soon', pl: 'Wkrótce', es: 'Próximamente' }[language]}
    </button>;
  }
  if (!session) {
    return <a className={className} href={loginPath(language, loginReturnPath ?? pathForRoute(language, { name: 'premium' }))}>{copy.choose}</a>;
  }

  async function start(token: string) {
    setStatus('busy');
    try {
      const cancelUrl = new URL(location.href);
      cancelUrl.search = '';
      cancelUrl.hash = '';
      const successUrl = new URL(cancelUrl);
      successUrl.searchParams.set('checkout', 'success');
      successUrl.searchParams.set('product', product);
      const response = await accountRequest('create-checkout', token, {
        product, cycle, locale: language, successUrl: successUrl.href, cancelUrl: cancelUrl.href,
      });
      const destination = new URL((await response.json()).url);
      // billing.stripe.com: a TMC Studio Pro subscription being changed to the Pass.
      if (!['https://checkout.stripe.com', 'https://billing.stripe.com'].includes(destination.origin)) throw new Error('Invalid Stripe Checkout URL');
      track('checkout_started');
      location.assign(destination.href);
    } catch (error) {
      setStatus((error as { code?: string }).code === 'country_unavailable' ? 'unavailable' : 'error');
    }
  }

  return <>
    <button type="button" className={className} disabled={disabled || status === 'busy'}
      aria-busy={status === 'busy'} onClick={() => void start(session.access_token)}>{copy.choose}</button>
    {(status === 'error' || status === 'unavailable') && <p role="alert" className="mt-2 text-sm">{status === 'error' ? copy.error : copy.unavailable}</p>}
  </>;
}

// A return URL only starts polling. Access to drill content is always checked by RLS.
export function useCheckoutReturn(language: SiteLanguage, fallback: Product) {
  const { session } = useSiteAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('checkout') !== 'success') return;
    const requested = params.get('product');
    setProduct(requested === 'pass' || requested === 'defence_premium' || requested === 'throwin_premium' || requested === 'rondo_premium'
      ? requested : fallback);
  }, [fallback]);

  const membership = useMembership({ enabled: Boolean(product), refresh });
  const active = Boolean(product && membership?.entitlements.some((entry) =>
    entry.product === product && ['trialing', 'active', 'past_due'].includes(entry.status)
    && (!entry.current_period_end || Date.parse(entry.current_period_end) > Date.now() - GRACE_PERIOD_MS)));
  const pending = Boolean(product && session && !active && !expired);
  useEffect(() => {
    if (!pending) return;
    const timeout = window.setTimeout(() => setExpired(true), 30000);
    return () => window.clearTimeout(timeout);
  }, [pending]);
  useEffect(() => {
    if (!pending || !membership) return;
    const retry = window.setTimeout(() => setRefresh(value => value + 1), 2000);
    return () => window.clearTimeout(retry);
  }, [pending, membership]);

  const copy = checkoutLocales[language];
  const banner = product && session && (
    <p role="status" className="site-container rounded-xl bg-[var(--site-accent-soft)] p-4 font-bold">
      {products[product]} — {active ? copy.active : pending ? copy.pending : copy.timeout}
    </p>
  );
  return { active, pending, banner };
}
