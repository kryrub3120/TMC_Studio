import { track } from './analytics';
import { useEffect, useState } from 'react';
import { useSiteAuth } from './auth';
import type { EntitlementStatus } from './account-copy';

export interface Entitlement {
  id: string;
  product: 'rondo_premium' | 'throwin_premium' | 'pass';
  status: EntitlementStatus;
  billing_cycle: 'monthly' | 'yearly' | null;
  trial_end: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export const products = {
  rondo_premium: 'Rondopedia Premium',
  throwin_premium: 'Throwinpedia Premium',
  pass: 'TMC Pass',
};

export function useMembership({ enabled = true, refresh = 0 } = {}) {
  const { client, ready, session } = useSiteAuth();
  const userId = session?.user.id;
  const [result, setResult] = useState<{
    userId: string;
    entitlements: Entitlement[];
    hasStripe: boolean;
    studioTier: 'free' | 'pro' | 'team';
    error: boolean;
  } | null>(null);
  useEffect(() => {
    if (!enabled || !client || !ready || !userId) return;
    const abort = new AbortController();
    void Promise.all([
      client.from('entitlements').select('id,product,status,billing_cycle,trial_end,current_period_end,cancel_at_period_end')
        .eq('user_id', userId).order('created_at', { ascending: false }).abortSignal(abort.signal),
      client.from('profiles').select('stripe_customer_id,subscription_tier').eq('id', userId).abortSignal(abort.signal).single(),
    ]).then(([entitlements, profile]) => {
      if (abort.signal.aborted) return;
      setResult({ userId, entitlements: entitlements.data ?? [], hasStripe: Boolean(profile.data?.stripe_customer_id),
        studioTier: profile.data?.subscription_tier ?? 'free', error: Boolean(entitlements.error || profile.error) });
    }).catch(() => {
      if (!abort.signal.aborted) setResult({ userId, entitlements: [], hasStripe: false, studioTier: 'free', error: true });
    });
    return () => abort.abort();
  }, [client, ready, userId, enabled, refresh]);

  return result?.userId === userId ? result : null;
}

type AccountAction = 'create-checkout' | 'create-portal-session' | 'export-account-data' | 'delete-account';

export async function accountRequest(action: AccountAction, token: string, body?: object) {
  const response = await fetch(`https://tmcstudio.app/.netlify/functions/${action}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw Object.assign(new Error(`Account request failed: ${response.status}`), { code: result.code });
  }
  if (action === 'create-checkout') track('checkout_started');
  return response;
}

export async function openBillingPortal(token: string, returnUrl: string) {
  const response = await accountRequest('create-portal-session', token, { returnUrl });
  const { url } = await response.json();
  const destination = new URL(url);
  if (destination.origin !== 'https://billing.stripe.com') throw new Error('Invalid Stripe portal URL');
  location.assign(destination.href);
}

export async function downloadAccountData(token: string) {
  const response = await accountRequest('export-account-data', token);
  const objectUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = 'tmc-account-data.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
