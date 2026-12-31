/**
 * PricingPage — public `/pricing` page.
 *
 * Comparison of Guest / Free / Pro / Team built from the single source of
 * truth (`ENTITLEMENTS_BY_PLAN`). Paid CTAs route to `/board?upgrade=<plan>`,
 * which auto-opens the in-app pricing modal (PricingModal / useBillingController)
 * to start sign-in + Stripe Checkout — we don't duplicate checkout logic here.
 */
import { useState, useEffect } from 'react';
import { LocalizedLink as Link } from '../components/LocalizedLink';
import { useTranslation, LanguageSwitcher, getDisplayPrices, SAVE_PERCENT } from '@tmc/ui';
import type { Cycle, Language } from '@tmc/ui';
import { pathForRoute, priceFor } from '@tmc/site-kit';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { track, EVENTS } from '../lib/analytics';
import { ENTITLEMENTS_BY_PLAN, type Plan } from '../lib/entitlements';
import { usePublicDarkTheme, PublicBrand, PublicFooter } from './PublicPageShell';
import { ClubOffer } from './ClubOffer';

type PaidOrFree = Exclude<Plan, 'guest'>;
const PLANS: PaidOrFree[] = ['free', 'pro', 'team'];
/** Below the width of three columns in a row, Pro comes first. */
const NARROW = '(max-width: 1023px)';

/** Link to the Pass page on the store site, tagged for attribution on tmcstudio.app. */
export function passStoreUrl(lang: Language, medium: 'pricing' | 'landing' = 'pricing'): string {
  return `https://tacticsmadeclear.store${pathForRoute(lang, { name: 'pass' })}?utm_source=tmcstudio.app&utm_medium=${medium}`;
}

export function PricingPage() {
  const { t, language } = useTranslation();
  usePublicDarkTheme();
  useDocumentMeta({ title: t('seo.pricing.title'), description: t('seo.pricing.description'), path: '/pricing' });
  useEffect(() => { track(EVENTS.PRICING_VIEW); }, []);

  const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        { '@type': 'Question', name: t('pricingPage.faq.q1'), acceptedAnswer: { '@type': 'Answer', text: t('pricingPage.faq.a1') } },
        { '@type': 'Question', name: t('pricingPage.faq.q2'), acceptedAnswer: { '@type': 'Answer', text: t('pricingPage.faq.a2') } },
        { '@type': 'Question', name: t('pricingPage.faq.q3'), acceptedAnswer: { '@type': 'Answer', text: t('pricingPage.faq.a3') } },
        { '@type': 'Question', name: t('pricingPage.faq.q4'), acceptedAnswer: { '@type': 'Answer', text: t('pricingPage.faq.a4') } },
      ],
  };

  const [cycle, setCycle] = useState<Cycle>('monthly');
  // Read after mounting: the prerendered page has the wide order.
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.(NARROW);
    if (!query) return;
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const cards: PaidOrFree[] = narrow ? ['pro', 'free', 'team'] : PLANS;
  const displayPrices = getDisplayPrices(language);
  // Five Pro subscriptions, and what Team saves next to them, in the currency shown.
  const [fiveProPrice, teamSavings] = {
    pl: { monthly: ['145 zł', '46 zł'], yearly: ['1450 zł', '460 zł'] },
    es: { monthly: ['45 €', '16 €'], yearly: ['450 €', '160 €'] },
    en: { monthly: ['$45', '$16'], yearly: ['$450', '$160'] },
  }[language === 'pl' || language === 'es' ? language : 'en'][cycle];

  const num = (v: number | 'unlimited') =>
    v === 'unlimited' ? t('pricingPage.matrix.unlimited') : String(v);
  const bool = (v: boolean) => (v ? '✓' : '—');

  const rows: { label: string; render: (p: Plan) => string }[] = [
    { label: t('pricingPage.matrix.projects'), render: (p) => p === 'free' ? t('pricingPage.matrix.threePerType') : num(ENTITLEMENTS_BY_PLAN[p].maxProjects) },
    { label: t('pricingPage.matrix.steps'), render: (p) => num(ENTITLEMENTS_BY_PLAN[p].maxStepsPerProject) },
    { label: t('pricingPage.matrix.folders'), render: (p) => num(ENTITLEMENTS_BY_PLAN[p].maxFolders) },
    { label: t('pricingPage.matrix.cloudSync'), render: (p) => bool(ENTITLEMENTS_BY_PLAN[p].cloudSync) },
    { label: t('pricingPage.matrix.exportPng'), render: (p) => bool(ENTITLEMENTS_BY_PLAN[p].canExportPNG) },
    { label: t('pricingPage.matrix.preview25d'), render: () => bool(true) },
    { label: t('pricingPage.matrix.save2d'), render: (p) => bool(ENTITLEMENTS_BY_PLAN[p].canExportAnimation) },
    { label: t('pricingPage.matrix.save25d'), render: (p) => bool(ENTITLEMENTS_BY_PLAN[p].canExport25D) },
    { label: t('pricingPage.matrix.exportPdf'), render: (p) => bool(ENTITLEMENTS_BY_PLAN[p].canExportPDF) },
    { label: t('pricingPage.matrix.seats'), render: (p) => String(ENTITLEMENTS_BY_PLAN[p].maxSeats) },
    { label: t('pricingPage.matrix.invite'), render: (p) => bool(ENTITLEMENTS_BY_PLAN[p].canInviteMembers) },
  ];

  const planMeta: Record<PaidOrFree, { name: string; tagline: string; price: string; period: string; cta: string }> = {
    free: { name: t('pricingPage.plans.freeName'), tagline: t('pricingPage.plans.freeTagline'), price: t('pricingPage.plans.free'), period: '', cta: t('pricingPage.plans.freeCta') },
    pro: { name: t('pricingPage.plans.proName'), tagline: t('pricingPage.plans.proTagline'), price: displayPrices.pro[cycle], period: cycle === 'monthly' ? t('pricingPage.plans.perMonth') : t('pricingPage.plans.perYear'), cta: t('pricingPage.plans.proCta') },
    team: { name: t('pricingPage.plans.teamName'), tagline: t('pricingPage.plans.teamTagline'), price: displayPrices.team[cycle], period: cycle === 'monthly' ? t('pricingPage.plans.perMonth') : t('pricingPage.plans.perYear'), cta: t('pricingPage.plans.teamCta') },
  };

  return (
    <div className="tmc-public min-h-screen bg-bg font-sans text-text">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      {/* Header */}
      <header className="tmc-header sticky top-0 z-topbar border-b border-border bg-bg/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 px-4 py-3">
          <PublicBrand />
          <div className="flex items-center gap-1 sm:gap-3">
            <LanguageSwitcher />
            <Link to="/board" className="tmc-open-board rounded-md bg-accent px-4 py-2 text-base font-medium text-bg transition-colors hover:bg-accent-hover">
              {t('landing.nav.openBoard')}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16">
        <h1 className="tmc-display text-center text-3xl font-bold tracking-tight md:text-5xl">{t('pricingPage.hero.title')}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-muted">{t('pricingPage.hero.subtitle')}</p>

        {/* Billing cycle toggle */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <div className="inline-flex rounded-lg border border-border bg-surface p-1" role="group" aria-label={t('pricing.billingCycle')}>
            {(['monthly', 'yearly'] as Cycle[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycle(c)}
                aria-current={cycle === c ? 'true' : undefined}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-base font-medium transition-colors ${cycle === c ? 'bg-accent text-bg' : 'text-muted hover:text-text'}`}
              >
                {t(`pricingPage.billing.${c}`)}
                {c === 'yearly' && (
                  <span className="rounded-full tmc-saving px-1.5 py-0.5 text-[10px] font-bold text-white leading-tight">
                    {t('pricing.billing.savePercent', { percent: SAVE_PERCENT })}
                  </span>
                )}
              </button>
            ))}
          </div>
          {cycle === 'yearly' && (
            <span className="text-sm font-medium text-accent">{t('pricingPage.billing.yearlyHint')}</span>
          )}
        </div>

        {/* Plan cards: the lists are the ones of the home page. */}
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {cards.map((p) => {
            const m = planMeta[p];
            const highlight = p === 'pro';
            const upgradeHref = p === 'free' ? '/board' : `/board?upgrade=${p}&cycle=${cycle}`;
            return (
              <div key={p} data-testid={`pricing-card-${p}`} className={`relative flex flex-col rounded-xl border p-6 ${highlight ? 'border-accent bg-surface ring-1 ring-accent' : 'border-border bg-surface'}`}>
                {highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-bg">
                    {t('pricing.mostPopular')}
                  </span>
                )}
                <h2 className="tmc-display text-xl font-semibold">{m.name}</h2>
                <p className="mt-1 text-sm text-muted">{m.tagline}</p>
                <div className="mt-4 flex items-end gap-1">
                  <span className="text-3xl font-bold">{m.price}</span>
                  {m.period && <span className="pb-1 text-base text-muted">{m.period}</span>}
                </div>
                <ul className="mt-5 flex-1 space-y-2" role="list">
                  {String(t(`landing.plans.${p}List`)).split('|').map((item) => (
                    <li key={item} className="flex gap-2 text-sm"><span aria-hidden="true" className="text-accent">✓</span><span>{item}</span></li>
                  ))}
                </ul>
                <Link
                  to={upgradeHref}
                  className={`mt-6 inline-flex items-center justify-center rounded-md px-4 py-2.5 text-base font-medium transition-colors ${highlight ? 'bg-accent text-bg hover:bg-accent-hover' : 'border border-border text-text hover:bg-surface2'}`}
                >
                  {m.cta}
                </Link>
                {highlight && <p className="mt-3 text-center text-xs text-muted">{t('planWindow.cancel', { plan: 'Pro' })}</p>}
              </div>
            );
          })}
        </div>
        <p className="mt-6 text-center text-base text-muted">
          <Link to="/board" className="underline underline-offset-4 hover:text-text">{t('pricingPage.guestNote')}</Link>
        </p>

        {/* Comparison matrix */}
        <div className="mt-14 sm:overflow-x-auto">
          <table className="w-full table-fixed border-collapse text-sm sm:table-auto sm:text-base">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="w-[34%] px-1 py-3 text-left font-semibold sm:w-auto sm:px-3">{t('pricingPage.matrix.feature')}</th>
                {PLANS.map((p) => (
                  <th key={p} scope="col" className="px-1 py-3 text-center font-semibold sm:px-3">{planMeta[p].name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-border">
                  <th scope="row" className="px-1 py-3 text-left font-normal text-muted sm:px-3">{r.label}</th>
                  {PLANS.map((p) => (
                    <td key={p} className="px-1 py-3 text-center sm:px-3">{r.render(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-muted">{t('pricingPage.vatNote')}</p>
        {/* Same rule as netlify/functions/_ukBlock.ts; both go together. */}
        {language === 'en' && <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-muted">{t('pricingPage.ukNote')}</p>}

        <ClubOffer />

        {/* FAQ */}
        <section className="mx-auto mt-16 max-w-3xl">
          <h2 className="tmc-display text-center text-2xl font-bold tracking-tight">{t('pricingPage.faq.title')}</h2>
          <dl className="mt-8 space-y-6">
            {['1', '2', '3', '4'].map((i) => (
              <div key={i} className="rounded-lg border border-border bg-surface p-5">
                <dt className="font-semibold">{t(`pricingPage.faq.q${i}`)}</dt>
                <dd className="mt-2 text-base text-muted">{t(`pricingPage.faq.a${i}`)}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Team value calculator */}
        <section className="mx-auto mt-16 max-w-3xl rounded-xl border border-border bg-surface p-8">
          <h2 className="tmc-display text-center text-2xl font-bold tracking-tight">{t('pricingPage.teamCalc.title')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-base text-muted">{t('pricingPage.teamCalc.subtitle')}</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-border bg-surface2 p-5 text-center">
              <p className="text-sm text-muted">{t('pricingPage.teamCalc.fivePro')}</p>
              <p className="mt-1 text-2xl font-bold text-text">
                {fiveProPrice}
                <span className="text-base font-normal text-muted">{cycle === 'yearly' ? t('pricingPage.plans.perYear') : t('pricingPage.plans.perMonth')}</span>
              </p>
              <p className="mt-1 text-xs text-muted">5 × {displayPrices.pro[cycle]}{t(`pricingPage.plans.${cycle === 'yearly' ? 'perYear' : 'perMonth'}`)}</p>
            </div>
            <div className="flex items-center justify-center">
              <svg className="h-8 w-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
            <div className="rounded-lg border-2 border-accent bg-accent/5 p-5 text-center">
              <p className="text-sm font-semibold text-accent">{t('pricingPage.teamCalc.teamPlan')}</p>
              <p className="mt-1 text-2xl font-bold text-text">
                {displayPrices.team[cycle]}
                <span className="text-base font-normal text-muted">{cycle === 'yearly' ? t('pricingPage.plans.perYear') : t('pricingPage.plans.perMonth')}</span>
              </p>
              <p className="mt-1 text-xs font-medium text-accent">
                {t('pricingPage.teamCalc.savings', {
                  amount: teamSavings,
                  period: cycle === 'yearly'
                    ? t('pricingPage.plans.perYear')
                    : t('pricingPage.plans.perMonth'),
                })}
              </p>
            </div>
          </div>
          <div className="mt-6 text-center">
            <Link
              to={`/board?upgrade=team&cycle=${cycle}`}
              className="inline-flex items-center rounded-md bg-accent px-6 py-3 text-base font-medium text-bg transition-colors hover:bg-accent-hover"
            >
              {t('pricingPage.teamCalc.cta')}
            </Link>
          </div>
        </section>

        {/* Pass cross-sell — links to the store site (different domain, plain <a>) */}
        <section className="mx-auto mt-12 max-w-3xl rounded-xl border border-border bg-surface p-6 text-center">
          <h2 className="tmc-display text-xl font-bold tracking-tight">{t('pricingPage.pass.title')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-base text-muted">
            {t('pricingPage.pass.body', { price: priceFor('pass', 'monthly', language) })}
          </p>
          <div className="mt-5">
            <a
              href={passStoreUrl(language)}
              className="inline-flex items-center rounded-md bg-accent px-5 py-2.5 text-base font-medium text-bg transition-colors hover:bg-accent-hover"
            >
              {t('pricingPage.pass.cta')}
            </a>
          </div>
        </section>

        <p className="mt-12 text-center text-base text-muted">
          {t('pricing.footer')} {t('pricing.footerSecond')}
        </p>
      </main>

      {/* Footer — shared PublicFooter */}
      <PublicFooter />
    </div>
  );
}

export default PricingPage;
