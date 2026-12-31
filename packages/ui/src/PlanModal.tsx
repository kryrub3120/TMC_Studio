/** Buying one plan: price, account and payment in a single window. */

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from './i18n.js';
import { AccountTerms } from './AccountTerms.js';
import { CloseButton } from './CloseButton.js';
import { PassTeamWarning } from './PassTeamWarning.js';
import { useDialog } from './useDialog.js';
import { createCheckoutUrl, passHeld, type PassHeld } from './checkout.js';
import { SAVE_PERCENT, STRIPE_PRICES, getDisplayPrices, type Cycle } from './pricingConfig.js';

export interface PlanModalProps {
  plan: 'pro' | 'team';
  initialCycle: Cycle;
  /** Back from signing in with this plan chosen: straight to payment. */
  autoPay: boolean;
  isAuthenticated: boolean;
  /** Signed in, but the account's plan is not known yet. */
  planPending: boolean;
  currentPlan: 'guest' | 'free' | 'pro' | 'team';
  getAccessToken: () => Promise<string | null | undefined>;
  onClose: () => void;
  onComparePlans: (cycle: Cycle) => void;
  onGoogle: (cycle: Cycle) => Promise<void>;
  onSendLink: (email: string, cycle: Cycle) => Promise<void>;
  onPassword: (cycle: Cycle) => void;
  /** Keeps the board: Stripe loads the page anew. */
  onBeforeCheckout: () => Promise<void>;
  onPlanSelected: (cycle: Cycle) => void;
  onCheckoutStarted: (cycle: Cycle) => void;
  onCheckoutFailed: (cycle: Cycle) => void;
}

const PRIMARY = 'w-full min-h-[52px] rounded-xl bg-accent px-4 text-base font-bold text-[#062016] hover:bg-accent-hover disabled:opacity-50';
const PROVIDER = 'w-full min-h-[52px] rounded-xl border border-border bg-white px-4 text-base font-semibold text-[#0b1220] hover:bg-gray-100 disabled:opacity-50';
const LINK = 'min-h-11 px-1 text-sm font-medium text-text underline decoration-accent decoration-2 underline-offset-4';

export function PlanModal(props: PlanModalProps) {
  const { plan, autoPay, isAuthenticated, planPending, currentPlan, onClose } = props;
  const { t, language } = useTranslation();
  const [cycle, setCycle] = useState<Cycle>(props.initialCycle);
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<PassHeld | null>(null);
  const dialogRef = useDialog(true, onClose);
  const prices = getDisplayPrices(language)[plan];
  const name = plan === 'pro' ? 'Pro' : 'Team';
  const ready = isAuthenticated && !planPending;
  const owned = ready && (currentPlan === 'team' || (plan === 'pro' && currentPlan === 'pro'));
  const benefits = plan === 'pro'
    ? String(t('planWindow.proBenefits')).split('|')
    : String(t('landing.plans.teamList')).split('|').slice(0, 3);

  const pay = async (passConfirmed?: boolean) => {
    setState('busy');
    setError(null);
    props.onCheckoutStarted(cycle);
    try {
      await props.onBeforeCheckout();
      window.location.href = await createCheckoutUrl({
        priceId: STRIPE_PRICES[plan][cycle],
        language,
        accessToken: await props.getAccessToken(),
        passConfirmed,
        messages: { failed: t('pricing.checkoutFailed'), session: t('pricing.checkoutSessionFailed') },
      });
    } catch (failure) {
      const pass = passHeld(failure);
      if (pass) setWarning(pass);
      else {
        setWarning(null);
        props.onCheckoutFailed(cycle);
        setError(failure instanceof Error ? failure.message : t('pricing.genericError'));
      }
      setState('idle');
    }
  };

  const paid = useRef(false);
  useEffect(() => {
    if (!autoPay || !ready || owned || paid.current) return;
    paid.current = true;
    void pay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPay, ready, owned]);

  // "Back" from Stripe or Google can bring this very page out of the browser's memory.
  useEffect(() => {
    const back = (event: PageTransitionEvent) => { if (event.persisted) setState('idle'); };
    window.addEventListener('pageshow', back);
    return () => window.removeEventListener('pageshow', back);
  }, []);

  const attempt = async (action: () => Promise<void>, done: 'idle' | 'sent') => {
    setState('busy');
    setError(null);
    try {
      await action();
      setState(done);
    } catch {
      setState('idle');
      setError(t('showSheet.signInFailed'));
    }
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    void attempt(() => props.onSendLink(email.trim(), cycle), 'sent');
  };

  return (
    <div data-pricing-layer="" className="fixed inset-0 z-modal flex items-center justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="plan-window-title" data-testid="plan-window"
        className="relative flex max-h-full w-full max-w-[440px] flex-col gap-4 overflow-y-auto overscroll-contain rounded-[20px] border border-border bg-surface p-6 shadow-2xl outline-none [&>*]:shrink-0">
        <CloseButton corner onClick={onClose} />
        <h2 id="plan-window-title" className="px-8 text-center text-2xl font-bold text-text">TMC Studio {name}</h2>

        <div className="grid grid-cols-2 gap-3" role="group" aria-label={t('pricing.billingCycle')}>
          {(['monthly', 'yearly'] as const).map((option) => (
            <button key={option} type="button" aria-pressed={cycle === option} onClick={() => setCycle(option)}
              className={`min-h-[64px] rounded-xl border-2 px-2 py-2 text-center ${cycle === option ? 'border-accent bg-accent/10' : 'border-border bg-surface2'}`}>
              <b className="block text-lg text-text">{prices[option]}</b>
              <small className="text-xs text-muted">{option === 'monthly' ? t('showSheet.perMonth') : t('showSheet.perYear', { percent: SAVE_PERCENT })}</small>
            </button>
          ))}
        </div>

        <ul className="space-y-2">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2 text-sm text-text">
              <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              <span>{benefit}</span>
            </li>
          ))}
        </ul>

        {!isAuthenticated && <p className="text-sm text-muted">{t('planWindow.account')}</p>}
        <p className="text-sm text-muted">{t('planWindow.cancel', { plan: name })}</p>

        {error && <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-3 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}

        {owned ? (
          <p className="text-center text-sm font-semibold text-text" role="status">{t('planWindow.owned', { plan: currentPlan === 'team' ? 'Team' : 'Pro' })}</p>
        ) : isAuthenticated ? (
          <button type="button" className={PRIMARY} disabled={!ready || state === 'busy'} onClick={() => { props.onPlanSelected(cycle); void pay(); }}>
            {state === 'busy' || !ready ? t('pricing.processing') : t('planWindow.pay')}
          </button>
        ) : state === 'sent' ? (
          <p className="text-center text-sm font-semibold text-text" role="status">{t('showSheet.linkSent', { email })}</p>
        ) : (
          <>
            <button type="button" className={PROVIDER} disabled={state === 'busy'} onClick={() => void attempt(() => props.onGoogle(cycle), 'idle')}>{t('showSheet.google')}</button>
            <form onSubmit={send} className="flex flex-col gap-3">
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} aria-label={t('auth.email')} placeholder={t('auth.email')}
                className="w-full min-h-[52px] rounded-xl border border-border bg-surface2 px-4 text-base text-text placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent" />
              <button type="submit" className={PRIMARY} disabled={state === 'busy'}>{t('showSheet.sendLink')}</button>
            </form>
            <button type="button" className={LINK} onClick={() => props.onPassword(cycle)}>{t('planWindow.password')}</button>
            <AccountTerms />
          </>
        )}

        <button type="button" className="min-h-11 text-sm text-muted hover:text-text" onClick={() => props.onComparePlans(cycle)}>{t('limits.comparePlans')}</button>
      </div>

      {warning && (
        <PassTeamWarning currency={warning.currency} passCycle={warning.passCycle} teamCycle={cycle} busy={state === 'busy'}
          onStay={() => setWarning(null)} onAddTeam={() => void pay(true)} />
      )}
    </div>
  );
}
