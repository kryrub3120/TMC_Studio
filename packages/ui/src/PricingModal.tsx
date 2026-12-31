/**
 * Pricing Modal - Subscription plans with Stripe checkout
 */

import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from './i18n.js';
import { CloseButton } from './CloseButton.js';
import { useDialog } from './useDialog.js';
import { BACKDROP, TEXT, TITLE } from './dialogStyles.js';
import { createCheckoutUrl, passHeld, type PassHeld } from './checkout.js';
import { PassTeamWarning } from './PassTeamWarning.js';
import { STRIPE_PRICES, SAVE_PERCENT, getDisplayPrices } from './pricingConfig.js';
import type { Cycle } from './pricingConfig.js';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: 'guest' | 'free' | 'pro' | 'team';
  isAuthenticated: boolean;
  onSignUp: (plan: 'free' | 'pro' | 'team', cycle: Cycle) => void;
  /** Supabase access token for Authorization header in checkout requests */
  accessToken?: string | null;
  /** Initial billing cycle (from /pricing page link). Defaults to 'monthly'. */
  initialCycle?: Cycle;
  /** The coach's own animation, shown in the Pro card. */
  proPreview?: ReactNode;
  onPlanSelected?: (plan: 'free' | 'pro' | 'team', cycle: Cycle, isAuthenticated: boolean) => void;
  onCheckoutStarted?: (plan: 'pro' | 'team', cycle: Cycle) => void;
  onCheckoutFailed?: (plan: 'pro' | 'team', cycle: Cycle) => void;
}

interface Plan {
  id: string;
  name: string;
  price: string;
  priceId: string;
  period: string;
  microcopy?: string;
  features: string[];
  highlighted?: boolean;
  cta: string;
}

/** Public Pass page on the store site, localized to the user's studio language. */
function getPassUrl(language: string): string {
  if (language === 'pl') return 'https://tacticsmadeclear.store/pl/pass/';
  if (language === 'es') return 'https://tacticsmadeclear.store/es/pass/';
  return 'https://tacticsmadeclear.store/pass/';
}

function getPlans(cycle: Cycle, language: string, t: (key: string) => string): Plan[] {
  const prices = getDisplayPrices(language);
  return [
    {
      id: 'free',
      name: t('pricing.plans.free.name'),
      price: t('pricing.plans.free.price'),
      priceId: '',
      period: t('pricing.plans.free.period'),
      microcopy: t('pricing.plans.free.microcopy'),
      features: t('pricing.plans.free.features').split('|'),
      cta: t('pricing.plans.free.cta'),
    },
    {
      id: 'pro',
      name: t('pricing.plans.pro.name'),
      price: prices.pro[cycle],
      priceId: cycle === 'yearly' ? STRIPE_PRICES.pro.yearly : STRIPE_PRICES.pro.monthly,
      period: cycle === 'yearly' ? t('pricing.billing.perYear') : t('pricing.billing.perMonth'),
      microcopy: t('pricing.plans.pro.microcopy'),
      features: t('pricing.plans.pro.features').split('|'),
      highlighted: true,
      cta: t('pricing.plans.pro.cta'),
    },
    {
      id: 'team',
      name: t('pricing.plans.team.name'),
      price: prices.team[cycle],
      priceId: cycle === 'yearly' ? STRIPE_PRICES.team.yearly : STRIPE_PRICES.team.monthly,
      period: cycle === 'yearly' ? t('pricing.billing.perYear') : t('pricing.billing.perMonth'),
      microcopy: t('pricing.plans.team.microcopy'),
      features: t('pricing.plans.team.features').split('|'),
      highlighted: false,
      cta: t('pricing.plans.team.cta'),
    },
  ];
}

export function PricingModal({
  isOpen,
  onClose,
  currentPlan,
  isAuthenticated,
  onSignUp,
  accessToken,
  initialCycle,
  proPreview,
  onPlanSelected,
  onCheckoutStarted,
  onCheckoutFailed,
}: PricingModalProps) {
  const { t, language } = useTranslation();
  const [cycle, setCycle] = useState<Cycle>(initialCycle ?? 'monthly');
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<(PassHeld & { plan: Plan; teamCycle: Cycle }) | null>(null);

  const dialogRef = useDialog(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setCycle(initialCycle ?? 'monthly');
      setWarning(null);
    }
  }, [initialCycle, isOpen]);

  if (!isOpen) return null;

  const plans = getPlans(cycle, language, t);

  const handleSelectPlan = async (plan: Plan) => {
    const planId = plan.id as 'free' | 'pro' | 'team';
    onPlanSelected?.(planId, cycle, isAuthenticated);

    // Free plan: Sign up for guests, no-op for existing Free users
    if (plan.id === 'free') {
      if (!isAuthenticated) {
        onSignUp('free', cycle);
      }
      return;
    }

    // Pro/Team plan: Sign up if guest, otherwise start checkout
    if (!isAuthenticated) {
      onSignUp(planId as 'pro' | 'team', cycle);
      return;
    }

    onCheckoutStarted?.(planId as 'pro' | 'team', cycle);
    await startCheckout(plan, cycle);
  };

  const startCheckout = async (plan: Plan, chosenCycle: Cycle, passConfirmed?: boolean) => {
    setIsLoading(plan.id);
    setError(null);

    try {
      window.location.href = await createCheckoutUrl({
        priceId: plan.priceId!,
        language,
        accessToken,
        passConfirmed,
        messages: { failed: t('pricing.checkoutFailed'), session: t('pricing.checkoutSessionFailed') },
      });
    } catch (err) {
      const pass = passHeld(err);
      if (pass) {
        setWarning({ ...pass, plan, teamCycle: chosenCycle });
      } else {
        setWarning(null);
        onCheckoutFailed?.(plan.id as 'pro' | 'team', chosenCycle);
        setError(err instanceof Error ? err.message : t('pricing.genericError'));
      }
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div data-pricing-layer="" className="fixed inset-0 z-modal flex items-center justify-center min-[1032px]:p-4">
      {/* Backdrop */}
      <div
        className={BACKDROP}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative flex h-full w-full flex-col overflow-hidden bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl outline-none min-[1032px]:h-auto min-[1032px]:max-h-full min-[1032px]:max-w-4xl min-[1032px]:rounded-[20px] min-[1032px]:border min-[1032px]:border-border"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pricing-modal-title"
      >
        {/* Header: stays in place, the rest scrolls */}
        <div className="shrink-0 border-b border-border px-5 pb-4 pt-[calc(64px+env(safe-area-inset-top))] sm:pl-7 sm:pr-16 sm:pt-[calc(16px+env(safe-area-inset-top))] min-[1032px]:py-5">
          <div>
            <h2 id="pricing-modal-title" className={TITLE}>{t('pricing.title')}</h2>
            <p className={`mt-1 ${TEXT}`}>
              {t('pricing.subtitle')}
            </p>
          </div>
          <CloseButton corner onClick={onClose} />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-testid="pricing-scroll">
        {/* Billing cycle toggle */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 px-4 pt-5">
          <div className="inline-flex rounded-lg border border-border bg-surface2 p-1" role="group" aria-label={t('pricing.billingCycle')}>
            {(['monthly', 'yearly'] as Cycle[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycle(c)}
                aria-current={cycle === c ? 'true' : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-medium transition-colors ${cycle === c ? 'bg-accent text-[#062016]' : 'text-muted hover:text-text'}`}
              >
                {t(`pricing.billing.${c}`)}
                {c === 'yearly' && (
                  <span className="rounded-full bg-[#062016] px-1.5 py-0.5 text-[10px] font-bold leading-tight text-white">
                    {t('pricing.billing.savePercent', { percent: SAVE_PERCENT })}
                  </span>
                )}
              </button>
            ))}
          </div>
          {cycle === 'yearly' && (
            <span className="text-xs font-medium text-text">{t('pricing.billing.yearlyHint')}</span>
          )}
        </div>

        {/* Plans */}
        <div className="p-4 pt-6 sm:p-6 md:pt-8">
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </div>
          )}

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const planKey = plan.id as 'free' | 'pro' | 'team';
              const planName = plan.name;
              const planPrice = plan.price;
              const planPeriod = plan.period;
              const planMicrocopy = plan.microcopy;
              const planFeatures = plan.features;
              const isCurrent = currentPlan === plan.id;
              const isHighlighted = plan.highlighted;
              
              // Free plan logic: Guest sees active CTA, authenticated sees Current Plan
              let buttonLabel = t(`pricing.plans.${planKey}.cta`);
              let buttonDisabled = isLoading === plan.id;
              
              if (plan.id === 'free') {
                if (isAuthenticated) {
                  // Authenticated user on Free → Current Plan (disabled)
                  buttonLabel = t('pricing.currentPlan');
                  buttonDisabled = true;
                } else {
                  // Guest → Continue for free (active)
                  buttonLabel = t('pricing.plans.free.cta');
                  buttonDisabled = false;
                }
              } else if (isCurrent) {
                // Pro/Team current plan
                buttonLabel = t('pricing.currentPlan');
                buttonDisabled = true;
              }

              return (
                <div
                  key={plan.id}
                  data-testid={`plan-${plan.id}`}
                  className={`relative rounded-xl p-6 transition-all ${
                    isHighlighted
                      // Pro comes first where the cards are scrolled: phone and iPad.
                      ? 'order-first lg:order-none [@media(pointer:coarse)]:!order-first bg-accent/10 border-2 border-accent shadow-lg md:scale-105 shadow-accent/20'
                      : 'bg-surface2 border border-border'
                  }`}
                >
                  {isHighlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-accent text-[#062016] text-xs font-semibold rounded-full whitespace-nowrap">
                      {t('pricing.mostPopular')}
                    </div>
                  )}

                  <div className="text-center mb-6">
                    <h3 className="text-lg font-semibold text-text">
                      {planName}
                    </h3>
                    <div className="mt-2">
                      <span className="text-4xl font-bold text-text">
                        {planPrice}
                      </span>
                      <span className="text-muted">{planPeriod}</span>
                    </div>
                    {planMicrocopy && (
                      <p className="text-xs text-muted/70 mt-2 italic">
                        {planMicrocopy}
                      </p>
                    )}
                  </div>

                  {isHighlighted && proPreview && (
                    <div className="mb-6 hidden max-lg:block [@media(pointer:coarse)]:block">{proPreview}</div>
                  )}

                  <ul className="space-y-3 mb-6">
                    {planFeatures.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <svg
                          className={`w-5 h-5 flex-shrink-0 ${
                            isHighlighted ? 'text-accent' : 'text-green-500'
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <span className="text-muted">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Someone who pays has nothing to choose on Free: no second "current plan". */}
                  <div hidden={plan.id === 'free' && (currentPlan === 'pro' || currentPlan === 'team')}>
                    <button
                      onClick={() => handleSelectPlan(plan)}
                      disabled={buttonDisabled}
                      className={`min-h-[52px] w-full rounded-xl px-4 text-base font-bold transition-all ${
                        buttonDisabled
                          ? 'bg-surface border border-border text-muted cursor-default'
                          : isHighlighted
                            ? 'bg-accent hover:bg-accent-hover text-[#062016]'
                            : 'bg-surface hover:bg-surface2 border border-border text-text'
                      } ${isLoading === plan.id ? 'opacity-50' : ''}`}
                    >
                      {isLoading === plan.id ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                              fill="none"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                            />
                          </svg>
                          {t('pricing.processing')}
                        </span>
                      ) : (
                        buttonLabel
                      )}
                    </button>
                    {plan.id === 'free' && !isAuthenticated && (
                      <p className="text-xs text-muted/60 text-center mt-2">
                        {t('pricing.signInHint')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border bg-surface2/50 p-4 text-center sm:p-6">
          <p className="text-sm text-muted">
            {t('pricing.footer')}<br />
            {t('pricing.footerSecond')}
          </p>
          <p className="mt-2 text-sm text-muted">
            <a
              href={getPassUrl(language)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-text transition-colors"
            >
              {t('pricing.passLink')}
            </a>
          </p>
        </div>
        </div>
      </div>

      {warning && (
        <PassTeamWarning
          currency={warning.currency}
          passCycle={warning.passCycle}
          teamCycle={warning.teamCycle}
          busy={isLoading !== null}
          onStay={() => setWarning(null)}
          onAddTeam={() => startCheckout(warning.plan, warning.teamCycle, true)}
        />
      )}
    </div>
  );
}
