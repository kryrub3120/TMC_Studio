import { pathForRoute } from '../routes';
import { priceFor, yearlySavingPercent } from '../pricing';
import type { PricingPlanCopy, SiteConfig, SiteLanguage } from '../types';
import { SiteChrome } from './SiteChrome';
import { SiteIcon } from './SiteIcon';

interface PricingPageProps {
  site: SiteConfig;
  language: SiteLanguage;
}

/**
 * Pricing page (`/premium/`), built from the [Cennik] and [T-Cennik] artboards:
 * hero, four plan cards, the payment row, the plan comparison table, the club
 * banner and the FAQ.
 *
 * Prices come from `pricing.ts`, the copy from `site.ts`. The monthly/yearly
 * switch is two radio inputs plus CSS (`:has()`), not React state: the page is
 * prerendered without a client bundle, so it has to work in plain HTML and
 * without JavaScript. Both cycles are in the markup and the CSS shows one.
 */
export function PricingPage({ site, language }: PricingPageProps) {
  const copy = site.copy[language].pricing;
  const login = pathForRoute(language, { name: 'login' });
  const librarySaving = yearlySavingPercent('library', language);
  const passSaving = yearlySavingPercent('pass', language);
  const monthlyEquivalent = (product: 'library' | 'pass') =>
    copy.monthlyEquivalent.replace('{price}', priceFor(product, 'monthly', language));

  return (
    <SiteChrome site={site} language={language} route={{ name: 'premium' }}>
      <div className="kit-pricing">
        <section className="bg-[linear-gradient(var(--site-accent-soft),var(--color-bg))]">
          <div className="site-container py-10 text-center md:py-14">
            <p className="text-sm font-bold text-accent-text">{copy.eyebrow}</p>
            <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {copy.title}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{copy.body}</p>
          </div>
        </section>

        <section aria-labelledby="plans" className="site-container pb-8">
          <h2 id="plans" className="sr-only">{copy.title}</h2>
          <div className="flex justify-center">
            <fieldset className="inline-flex rounded-lg border border-border bg-surface p-1">
              <legend className="sr-only">{copy.cycleLabel}</legend>
              {(['monthly', 'yearly'] as const).map((option) => (
                <label
                  key={option}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold has-[:checked]:bg-[#0B1220] has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text"
                >
                  <input
                    type="radio"
                    name="billing-cycle"
                    id={`cycle-${option}`}
                    value={option}
                    defaultChecked={option === 'yearly'}
                    className="sr-only"
                  />
                  {option === 'monthly' ? copy.monthly : copy.yearly}
                  {option === 'yearly' && (
                    <span className="rounded bg-tmc px-1.5 py-0.5 text-xs font-bold text-[#0B1220]">
                      {copy.yearlyBadge}
                    </span>
                  )}
                </label>
              ))}
            </fieldset>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <PlanCard plan={copy.free} price={copy.freePrice} href={login} tone="plain" />
            <PlanCard
              plan={copy.library}
              price={priceFor('library', 'monthly', language)}
              yearlyPrice={priceFor('library', 'yearly', language)}
              monthlyNote={monthlyEquivalent('library')}
              href={login}
              tone="brand"
              logo={site.logoMark}
            />
            <PlanCard
              plan={copy.otherLibrary}
              price={priceFor('library', 'monthly', language)}
              yearlyPrice={priceFor('library', 'yearly', language)}
              monthlyNote={monthlyEquivalent('library')}
              href={login}
              tone="plain"
              logo={site.siblingLogoMark}
            />
            <PlanCard
              plan={copy.pass}
              price={priceFor('pass', 'monthly', language)}
              yearlyPrice={priceFor('pass', 'yearly', language)}
              monthlyNote={monthlyEquivalent('pass')}
              href={login}
              tone="dark"
              badge={copy.passBadge}
              note={copy.yearlyHint.replace('{percent}', String(passSaving))}
            />
          </div>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted">
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="text-accent-text">✓</span>{copy.paymentMethods}
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="text-accent-text">✓</span>{copy.vatNote}
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="text-accent-text">✓</span>{copy.trialNote}
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="text-accent-text">✓</span>{copy.cancelNote}
            </li>
          </ul>
          <p className="mt-2 text-center text-xs text-muted">
            <span data-cycle="yearly">{copy.yearlyHint.replace('{percent}', String(librarySaving))}</span>
          </p>
        </section>

        <section aria-labelledby="comparison" className="bg-surface2 py-10 md:py-14">
          <div className="site-container">
            <h2 id="comparison" className="text-2xl font-extrabold tracking-tight md:text-3xl">
              {copy.comparisonTitle}
            </h2>
            <div className="relative mt-5 overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full min-w-[36rem] border-collapse text-sm">
                <caption className="sr-only">{copy.comparisonTitle}</caption>
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="p-4 font-bold">{copy.comparisonFeature}</th>
                    <th scope="col" className="p-4 font-bold">{copy.comparisonFree}</th>
                    <th scope="col" className="p-4 font-bold">{copy.comparisonPremium}</th>
                    <th scope="col" className="p-4 font-bold">{copy.comparisonPass}</th>
                  </tr>
                </thead>
                <tbody>
                  {copy.comparison.map((row) => (
                    <tr key={row.label} className="border-b border-border last:border-0">
                      <th scope="row" className="p-4 text-left font-semibold">{row.label}</th>
                      <Cell value={row.free} />
                      <Cell value={row.premium} />
                      <Cell value={row.pass} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <aside className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5 md:flex-row md:items-center">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0B1220] text-tmc">
                  <SiteIcon name="studio" />
                </span>
                <div>
                  <h3 className="font-bold">{copy.clubTitle}</h3>
                  <p className="mt-1 text-sm text-muted">{copy.clubBody}</p>
                </div>
              </div>
              <a href={`mailto:${site.contactEmail}`} className="kit-button kit-button-dark shrink-0">
                {copy.clubCta}
              </a>
            </aside>
          </div>
        </section>

        <section aria-labelledby="faq" className="site-container py-10 md:py-14">
          <div className="grid gap-6 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:gap-10">
            <div>
              <h2 id="faq" className="text-2xl font-extrabold tracking-tight md:text-3xl">{copy.faqTitle}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {copy.faqBody}{' '}
                <a href={`mailto:${site.contactEmail}`} className="font-semibold text-accent-text underline underline-offset-4">
                  {site.contactEmail}
                </a>
              </p>
            </div>
            <div className="space-y-2">
              {copy.faq.map((item) => (
                <details key={item.question} className="group rounded-lg border border-border bg-surface p-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span className="text-muted group-open:rotate-180"><SiteIcon name="chevron" /></span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
          <p className="mt-8">
            <a href={pathForRoute(language, { name: 'home' })} className="font-semibold text-accent-text underline underline-offset-4">
              {copy.backToLibrary}
            </a>
          </p>
        </section>
      </div>
    </SiteChrome>
  );
}

function Cell({ value }: { value: string }) {
  const isCheck = value === '✓';
  return (
    <td className="p-4">
      {isCheck
        ? <span className="text-accent-text"><span aria-hidden="true">✓</span><span className="sr-only">Yes</span></span>
        : <span className="text-muted">{value}</span>}
    </td>
  );
}

interface PlanCardProps {
  plan: PricingPlanCopy;
  price: string;
  yearlyPrice?: string;
  monthlyNote?: string;
  href: string;
  tone: 'plain' | 'brand' | 'dark';
  badge?: string;
  note?: string;
  logo?: string;
}

const TONE: Record<PlanCardProps['tone'], { card: string; button: string; muted: string }> = {
  plain: { card: 'border-border bg-surface', button: 'kit-button-outline', muted: 'text-muted' },
  brand: {
    card: 'border-accent bg-surface ring-1 ring-accent',
    button: 'kit-button-brand',
    muted: 'text-muted',
  },
  dark: {
    card: 'border-[#0B1220] bg-[#0B1220] text-white',
    button: 'bg-tmc text-[#0B1220] hover:bg-[#0FB58C]',
    muted: 'text-[#CBD5E1]',
  },
};

function PlanCard({ plan, price, yearlyPrice, monthlyNote, href, tone, badge, note, logo }: PlanCardProps) {
  const styles = TONE[tone];
  return (
    <article className={`relative flex min-w-0 flex-col rounded-xl border p-5 ${styles.card}`}>
      {badge && (
        <p className="absolute -top-3 left-4 inline-flex items-center gap-1 rounded-md bg-tmc px-2 py-1 text-xs font-bold text-[#0B1220]">
          {badge}
        </p>
      )}
      <h3 className="flex items-center gap-2 text-lg font-extrabold leading-tight">
        {logo && <img src={logo} alt="" width={24} height={24} className="h-6 w-6 shrink-0" />}
        {plan.name}
      </h3>
      <p className={`mt-1 text-sm leading-relaxed ${styles.muted}`}>{plan.tagline}</p>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-1">
        <span className="text-3xl font-extrabold tracking-tight" data-cycle="monthly">{price}</span>
        {yearlyPrice && (
          <span className="text-3xl font-extrabold tracking-tight" data-cycle="yearly">{yearlyPrice}</span>
        )}
        {yearlyPrice && (
          <span className={`text-sm font-semibold ${styles.muted}`}>
            <span data-cycle="monthly">{plan.periodMonthly}</span>
            <span data-cycle="yearly">{plan.periodYearly}</span>
          </span>
        )}
      </p>
      {monthlyNote && (
        <p className={`mt-1 text-xs ${styles.muted}`} data-cycle="yearly">{monthlyNote}</p>
      )}
      {note && <p className="mt-1 text-xs font-semibold text-tmc" data-cycle="yearly">{note}</p>}
      <a href={href} className={`kit-button mt-4 w-full ${styles.button}`}>{plan.cta}</a>
      <ul className={`mt-4 flex-1 space-y-2 text-sm ${styles.muted}`}>
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <span aria-hidden="true" className="mt-0.5 shrink-0 text-accent-text">✓</span>
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
