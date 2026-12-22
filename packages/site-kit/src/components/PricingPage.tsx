import { useState } from 'react';
import { CheckoutButton, useCheckoutReturn } from './Checkout';
import type { Entitlement } from '../account';
import { loginPath, useSiteAuth } from '../auth';
import { pathForRoute } from '../routes';
import { priceFor, yearlySavingPercent, type PricingCycle } from '../pricing';
import type { PricingPlanCopy, SiteConfig, SiteLanguage } from '../types';
import { SiteChrome } from './SiteChrome';
import { SiteIcon } from './SiteIcon';

interface PricingPageProps {
  site: SiteConfig;
  language: SiteLanguage;
}

/**
 * Pricing page (`/premium/`): free account, the Premium of this library, the
 * Premium of the sibling library and the Pass, with a monthly/yearly switch and
 * an FAQ.
 *
 * Prices come from `pricing.ts`, the copy from `site.ts`. The switch is two radio
 * inputs plus CSS (`:has()`). The prerendered pricing page needs no
 * script for the price selector, so it works in plain HTML. Both
 * cycles are in the markup and the CSS shows one of them.
 */
export function PricingPage({ site, language }: PricingPageProps) {
  const copy = site.copy[language].pricing;
  const { session } = useSiteAuth();
  const [cycle, setCycle] = useState<PricingCycle>('monthly');
  const library = site.library === 'defence' ? 'defence_premium' : site.library === 'throwin' ? 'throwin_premium' : 'rondo_premium';
  const otherLibrary = library === 'rondo_premium' ? 'throwin_premium' : 'rondo_premium';
  const checkout = useCheckoutReturn(language, library);
  const payment = { language, cycle, disabled: checkout.pending };
  if (!copy) return null;
  const actionHref = session
    ? pathForRoute(language, { name: 'account' })
    : loginPath(language, pathForRoute(language, { name: 'premium' }));
  const librarySaving = yearlySavingPercent('library', language);
  const passSaving = yearlySavingPercent('pass', language);

  return (
    <SiteChrome site={site} language={language} route={{ name: 'premium' }}>
      {checkout.banner}
      <div className="kit-pricing">
        <section className="bg-[linear-gradient(var(--site-accent-soft),var(--color-bg))]">
          <div className="site-container pb-5 pt-9 text-center md:pt-14">
            <p className="text-sm font-bold uppercase tracking-wide text-accent-text">{copy.eyebrow}</p>
            <h1 className="mx-auto mt-2 max-w-3xl text-balance text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {copy.title}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base md:text-lg text-muted">{copy.body}</p>
          </div>
        </section>

        <section aria-labelledby="plans" className="site-container pb-10">
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 id="plans" className="sr-only">{copy.title}</h2>
            <fieldset className="inline-flex rounded-xl bg-surface2 p-1">
              <legend className="sr-only">{copy.cycleLabel}</legend>
              {(['monthly', 'yearly'] as const).map((option) => (
                <label
                  key={option}
                  className="cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold has-[:checked]:bg-[#0B1220] has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text"
                >
                  <input
                    type="radio"
                    name="billing-cycle"
                    id={`cycle-${option}`}
                    value={option}
                    checked={cycle === option}
                    onChange={() => setCycle(option)}
                    className="sr-only"
                  />
                  {option === 'monthly' ? copy.monthly : copy.yearly}
                </label>
              ))}
            </fieldset>
            <p className="text-sm font-semibold text-accent-text">
              <span data-cycle="monthly">{copy.trialNote}</span>
              <span data-cycle="yearly">{copy.yearlyHint.replace('{percent}', String(librarySaving))}</span>
            </p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <PlanCard plan={copy.free} price={copy.freePrice} href={actionHref} tone="plain" />
            <PlanCard
              plan={copy.library}
              price={priceFor('library', 'monthly', language)}
              yearlyPrice={priceFor('library', 'yearly', language)}
              checkout={{ ...payment, product: library }}
              tone="brand"
              badge={copy.libraryBadge}
            />
            <PlanCard
              plan={copy.otherLibrary}
              price={priceFor('library', 'monthly', language)}
              yearlyPrice={priceFor('library', 'yearly', language)}
              checkout={{ ...payment, product: otherLibrary }}
              tone="plain"
            />
            <PlanCard
              plan={{
                name: site.library === 'defence' ? 'Throwinpedia Premium' : 'Defensopedia Premium',
                tagline: (site.library === 'defence'
                  ? { en: 'Throw-in routines and match plans', pl: 'Schematy autów i plany na mecz', es: 'Saques de banda y planes de partido' }
                  : { en: 'Defending drills and training plans', pl: 'Ćwiczenia obronne i plany treningu', es: 'Ejercicios defensivos y planes de entrenamiento' })[language],
                features: (site.library === 'defence'
                  ? { en: ['Every Premium throw-in routine', 'Match plans with no limit'], pl: ['Wszystkie schematy autów Premium', 'Plany na mecz bez limitu'], es: ['Todas las jugadas Premium', 'Planes de partido sin límite'] }
                  : { en: ['Every Premium defending drill', 'Training plans with no limit'], pl: ['Wszystkie ćwiczenia obronne Premium', 'Plany treningu bez limitu'], es: ['Todos los ejercicios defensivos Premium', 'Planes de entrenamiento sin límite'] })[language],
                cta: copy.library.cta,
              }}
              price={priceFor('library', 'monthly', language)}
              yearlyPrice={priceFor('library', 'yearly', language)}
              checkout={{ ...payment, product: site.library === 'defence' ? 'throwin_premium' : 'defence_premium' }}
              tone="plain"
            />
            <PlanCard
              plan={copy.pass}
              price={priceFor('pass', 'monthly', language)}
              yearlyPrice={priceFor('pass', 'yearly', language)}
              checkout={{ ...payment, product: 'pass' }}
              tone="dark"
              badge={copy.passBadge}
              note={copy.yearlyHint.replace('{percent}', String(passSaving))}
            />
          </div>

          <p className="mt-4 text-sm text-muted">{copy.vatNote}</p>
        </section>

        <section aria-labelledby="faq" className="site-container pb-12">
          <h2 id="faq" className="text-2xl font-extrabold tracking-tight">{copy.faqTitle}</h2>
          <div className="mt-4 divide-y divide-border rounded-xl border border-border bg-surface">
            {copy.faq.map((item) => (
              <details key={item.question} className="group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span className="text-muted group-open:rotate-180"><SiteIcon name="chevron" /></span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-6">
            <a href={pathForRoute(language, { name: 'home' })} className="font-semibold text-accent-text underline underline-offset-4">
              {copy.backToLibrary}
            </a>
          </p>
        </section>
      </div>
    </SiteChrome>
  );
}

interface PlanCardProps {
  plan: PricingPlanCopy;
  price: string;
  yearlyPrice?: string;
  href?: string;
  checkout?: { language: SiteLanguage; product: Entitlement['product']; cycle: PricingCycle; disabled: boolean };
  tone: 'plain' | 'brand' | 'dark';
  badge?: string;
  note?: string;
}

const TONE: Record<PlanCardProps['tone'], { card: string; button: string; muted: string }> = {
  plain: { card: 'border-border bg-surface', button: 'kit-button-outline', muted: 'text-muted' },
  brand: {
    card: 'border-[var(--site-accent-soft-border)] bg-[var(--site-accent-soft)]',
    button: 'kit-button-brand',
    muted: 'text-muted',
  },
  dark: {
    card: 'border-[#0B1220] bg-[#0B1220] text-white',
    button: 'kit-button-studio-dark',
    muted: 'text-[#CBD5E1]',
  },
};

function PlanCard({ plan, price, yearlyPrice, href, checkout, tone, badge, note }: PlanCardProps) {
  const styles = TONE[tone];
  return (
    <article className={`flex min-w-0 flex-col rounded-xl border p-5 ${styles.card}`}>
      {badge && (
        <p className="mb-2 inline-flex w-fit items-center gap-1 rounded-md bg-[#0B1220] px-2 py-1 text-xs font-bold text-white">
          <span aria-hidden="true" className="text-[var(--site-accent-on-dark)]">★</span>
          {badge}
        </p>
      )}
      <h3 className="text-lg font-extrabold leading-tight">{plan.name}</h3>
      <p className={`mt-1 text-sm leading-relaxed ${styles.muted}`}>{plan.tagline}</p>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-1">
        <span className="text-3xl font-extrabold tracking-tight" data-cycle="monthly">{price}</span>
        {yearlyPrice && (
          <span className="text-3xl font-extrabold tracking-tight" data-cycle="yearly">{yearlyPrice}</span>
        )}
      </p>
      {note && <p className="mt-1 text-xs font-semibold text-accent-text" data-cycle="yearly">{note}</p>}
      <ul className={`mt-4 flex-1 space-y-2 text-sm ${styles.muted}`}>
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <span aria-hidden="true" className="mt-0.5 shrink-0 text-accent-text">✓</span>
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      {checkout
        ? <CheckoutButton {...checkout} className={`kit-button mt-5 w-full ${styles.button}`} />
        : <a href={href} className={`kit-button mt-5 w-full ${styles.button}`}>{plan.cta}</a>}
    </article>
  );
}
