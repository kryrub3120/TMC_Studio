import './public-identity.css';
/**
 * LandingPage — public marketing page at `/`.
 *
 * The films are made by TMC Studio itself (scripts/landing/media.mjs), so the
 * page shows what a coach really gets. No fabricated metrics or reviews.
 */
import { useState, useEffect, type ReactNode } from 'react';
import { LocalizedLink as Link } from '../components/LocalizedLink';
import { useTranslation, LanguageSwitcher, getDisplayPrices } from '@tmc/ui';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { track, EVENTS } from '../lib/analytics';
import { usePublicDarkTheme, PublicBrand, PublicFooter } from './PublicPageShell';
import { passStoreUrl } from './PricingPage';
import { Film } from './landing/Film';
import { HeroFilms } from './landing/HeroFilms';
import { KeyboardDemo } from './landing/KeyboardDemo';

/* ---------- micro components ---------- */

const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-flex items-center rounded-md border border-border bg-surface2 px-2 py-1 font-mono text-xs font-medium text-text">
    {children}
  </kbd>
);

const I = ({ d, className = 'h-5 w-5' }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.split('|').map((p, i) => <path key={i} d={p} />)}
  </svg>
);

const ICONS = {
  players: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2|M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8|M22 21v-2a4 4 0 0 0-3-3.87|M16 3.13a4 4 0 0 1 0 7.75',
  movement: 'M5 19 19 5|M12 5h7v7',
  check: 'M20 6L9 17l-5-5',
  arrowRight: 'M5 12h14M12 5l7 7-7 7',
  keyboard: 'M4 6h16v12H4z|M6 10h.01|M10 10h.01|M14 10h.01|M18 10h.01|M6 14h.01|M10 14h.01M14 14h.01|M18 14h.01|M6 18h12',
  layers: 'M12 2l9 5-9 5-9-5z|M3 12l9 5 9-5|M3 17l9 5 9-5',
  touch: 'M9 11V5a2 2 0 0 1 4 0v6|M13 10.500a2 2 0 0 1 4 0V12|M17 11.500a2 2 0 0 1 4 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.600-2.800L4 14.500a2 2 0 0 1 3.200-2.400L9 14',
  video: 'M3 6h12v12H3z|M15 10.500l6-3.500v10l-6-3.500',
} as const;

const IconTile = ({ d }: { d: string }) => (
  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
    <I d={d} />
  </span>
);

const Eyebrow = ({ children }: { children: ReactNode }) => (
  <p className="text-sm font-semibold text-accent">{children}</p>
);

const H2 = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <h2 className={`tmc-display mt-3 text-3xl font-bold tracking-tight md:text-5xl ${className}`}>{children}</h2>
);

function Section({ id, className = '', children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`scroll-mt-16 border-t border-border py-16 md:py-24 ${className}`}>
      <div className="mx-auto max-w-7xl px-4 md:px-8">{children}</div>
    </section>
  );
}

const DETAILS = ['arms', 'vision', 'outline', 'caption'] as const;

const LIBRARIES = [
  { key: 'rondo', name: 'Rondopedia', url: 'https://rondopedia.com', mark: 'rondopedia' },
  { key: 'throwin', name: 'Throwinpedia', url: 'https://throwinpedia.com', mark: 'throwinpedia' },
  { key: 'defence', name: 'Defensopedia', url: 'https://defensopedia.com', mark: 'defensopedia' },
] as const;

/* ---------- Main page ---------- */

export function LandingPage() {
  const { t, language } = useTranslation();
  const displayPrices = getDisplayPrices(language);
  const structuredPriceCurrency = language === 'pl' ? 'PLN' : 'USD';
  const structuredMonthlyPrices = language === 'pl'
    ? { pro: '29', team: '99' }
    : { pro: '9', team: '29' };
  usePublicDarkTheme();
  useDocumentMeta({ title: t('seo.landing.title'), description: t('seo.landing.description'), path: '/' });
  useEffect(() => { track(EVENTS.LANDING_VIEW); }, []);

  const [openFaq, setOpenFaq] = useState<string | null>(null);

  const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          name: 'TMC Studio',
          applicationCategory: 'Multimedia',
          operatingSystem: 'Web',
          offers: {
            '@type': 'AggregateOffer',
            offer: [
              { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: structuredPriceCurrency },
              { '@type': 'Offer', name: 'Pro', price: structuredMonthlyPrices.pro, priceCurrency: structuredPriceCurrency },
              { '@type': 'Offer', name: 'Team', price: structuredMonthlyPrices.team, priceCurrency: language === 'es' ? 'EUR' : structuredPriceCurrency },
            ],
            priceCurrency: structuredPriceCurrency,
          },
          description: t('seo.landing.description'),
          featureList: [
            t('landing.facts.f1Title'),
            t('landing.facts.f2Title'),
            t('landing.facts.f3Title'),
            t('landing.facts.f4Title'),
            t('landing.workflow.graphicTitle'),
            t('landing.workflow.exerciseTitle'),
            t('landing.workflow.sessionTitle'),
            t('landing.workflow.presetTitle'),
            t('coaching.exercise.downloadPdf'),
            t('coaching.session.downloadPdf'),
          ],
          url: language === 'en' ? 'https://tmcstudio.app/' : `https://tmcstudio.app/${language}/`,
        },
        {
          '@type': 'FAQPage',
          mainEntity: ['1','2','3','4','5','6','7','8'].map((i) => ({
            '@type': 'Question',
            name: t(`landing.faq.q${i}`),
            acceptedAnswer: { '@type': 'Answer', text: t(`landing.faq.a${i}`) },
          })),
        },
      ],
  };

  const sitePrefix = language === 'en' ? '/' : `/${language}/`;

  const BoardLink = ({ children }: { children: ReactNode }) => (
    <Link to="/board" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-6 py-3 text-base font-semibold text-bg transition-colors hover:bg-accent-hover">
      {children}
      <I d={ICONS.arrowRight} className="h-4 w-4" />
    </Link>
  );
  const PlansLink = () => (
    <Link to="/pricing" className="inline-flex min-h-12 items-center rounded-lg border border-border px-6 py-3 text-base font-semibold text-text transition-colors hover:bg-surface">
      {t('landing.hero.ctaSecondary')}
    </Link>
  );

  return (
    <div className="tmc-public min-h-screen bg-bg font-sans text-text">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-modal focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        {t('landing.hero.ctaPrimary')}
      </a>

      <header className="tmc-header sticky top-0 z-topbar border-b border-border bg-bg/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-4 py-3 md:px-8">
          <PublicBrand />
          <nav className="hidden items-center gap-8 md:flex" aria-label={t('common.mainNavigation')}>
            <a href="#features" className="text-sm font-medium text-muted hover:text-text">{t('landing.nav.features')}</a>
            <Link to="/pricing" className="text-sm font-medium text-muted hover:text-text">{t('landing.nav.pricing')}</Link>
          </nav>
          <div className="flex items-center gap-1 sm:gap-3">
            <LanguageSwitcher />
            <Link to="/board" className="tmc-open-board rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-bg transition-colors hover:bg-accent-hover">
              {t('landing.nav.openBoard')}
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* 1. The product in motion */}
        <section className="mx-auto max-w-7xl px-4 pb-14 pt-10 md:px-8 md:pb-20 md:pt-14">
          <div className="grid items-end gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
            <div>
              <Eyebrow>{t('landing.hero.badge')}</Eyebrow>
              <h1 className="tmc-display mt-3 text-5xl font-bold tracking-tight sm:text-6xl xl:text-7xl">
                {t('landing.hero.titlePre')}
                <span className="text-accent">{t('landing.hero.titleHighlight')}</span>
              </h1>
            </div>
            <div>
              <p className="max-w-xl text-lg leading-relaxed text-muted">{t('landing.hero.subtitle')}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <BoardLink>{t('landing.hero.ctaPrimary')}</BoardLink>
                <PlansLink />
              </div>
              <p className="mt-3 text-sm text-muted">{t('landing.hero.trustLine')}</p>
            </div>
          </div>
          <HeroFilms />
        </section>

        {/* 2. The four values */}
        <section id="features" className="scroll-mt-16 border-t border-border bg-surface/40" aria-label={t('landing.facts.title')}>
          <ul className="mx-auto grid max-w-7xl gap-x-8 gap-y-7 px-4 py-10 sm:grid-cols-2 md:px-8 lg:grid-cols-4" role="list">
            {[ICONS.movement, ICONS.touch, ICONS.keyboard, ICONS.video].map((icon, i) => (
              <li key={icon} className="flex gap-4">
                <I d={icon} className="mt-0.5 h-6 w-6 shrink-0 text-accent" />
                <div>
                  <h2 className="text-lg font-semibold text-text">{t(`landing.facts.f${i + 1}Title`)}</h2>
                  <p className="mt-1 text-base leading-relaxed text-muted">{t(`landing.facts.f${i + 1}Desc`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* 3. iPad and touch: the real board */}
        <Section id="ipad">
          <div className="max-w-3xl">
            <Eyebrow>{t('landing.touch.eyebrow')}</Eyebrow>
            <H2>{t('landing.touch.title')}</H2>
            <p className="mt-5 text-lg leading-relaxed text-muted">{t('landing.touch.desc')}</p>
          </div>
          <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1.75fr_1fr]">
            <Film name={`ipad-${language}`} width={1194} height={834} label={t('landing.touch.filmAlt')} note={t('landing.touch.note')}
              frame="rounded-[1.75rem] border border-border bg-black p-2.5 shadow-2xl sm:rounded-[2.25rem] sm:p-4" className="rounded-2xl sm:rounded-3xl" />
            <div>
              <ul className="divide-y divide-border border-y border-border" role="list">
                {[1, 2, 3, 4].map((i) => (
                  <li key={i} className="py-4">
                    <h3 className="text-lg font-semibold text-text">{t(`landing.touch.p${i}Title`)}</h3>
                    <p className="mt-1 text-base leading-relaxed text-muted">{t(`landing.touch.p${i}Desc`)}</p>
                  </li>
                ))}
              </ul>
              <Link to="/board" className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-accent hover:text-accent-hover">
                {t('landing.touch.cta')} <I d={ICONS.arrowRight} className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Section>

        {/* 4. Keyboard: try it on the page */}
        <Section id="keyboard" className="bg-surface/40">
          <div className="max-w-3xl">
            <Eyebrow>{t('landing.keys.eyebrow')}</Eyebrow>
            <H2>{t('landing.keys.title')}</H2>
            <p className="mt-5 text-lg leading-relaxed text-muted">{t('landing.keys.desc')}</p>
          </div>
          <KeyboardDemo />
          <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted" role="list">
            <li><Kbd>⌘K</Kbd> / <Kbd>Ctrl K</Kbd> {t('landing.keys.morePalette')}</li>
            <li><Kbd>N</Kbd> {t('landing.keys.moreStep')}</li>
            <li><Kbd>?</Kbd> {t('landing.keys.moreHelp')}</li>
          </ul>
        </Section>

        {/* 5. The video for the players */}
        <Section id="video">
          <div className="grid items-center gap-10 md:grid-cols-[1fr_auto] md:gap-16">
            <div className="max-w-2xl">
              <Eyebrow>{t('landing.video.eyebrow')}</Eyebrow>
              <H2>{t('landing.video.title')}</H2>
              <p className="mt-5 text-lg leading-relaxed text-muted">{t('landing.video.desc')}</p>
              <ul className="mt-6 space-y-3 text-base text-text" role="list">
                {[1, 2, 3, 4].map((i) => (
                  <li key={i} className="flex gap-3"><I d={ICONS.check} className="mt-0.5 h-5 w-5 shrink-0 text-accent" /> {t(`landing.video.p${i}`)}</li>
                ))}
              </ul>
              <div className="mt-8"><BoardLink>{t('landing.video.cta')}</BoardLink></div>
            </div>
            <div className="mx-auto w-64 rounded-[2.5rem] border border-border bg-black p-2.5 shadow-2xl sm:w-72">
              <Film name={`phone-match-${language}`} width={540} height={960} label={t('landing.video.alt')} className="rounded-[2rem]" />
            </div>
          </div>
        </Section>

        {/* 6. What the animation can show */}
        <Section id="details" className="bg-surface/40">
          <Eyebrow>{t('landing.details.eyebrow')}</Eyebrow>
          <H2 className="max-w-3xl">{t('landing.details.title')}</H2>
          <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4" role="list">
            {DETAILS.map((key) => (
              <li key={key}>
                <img src={`/landing/detail-${key}${key === 'caption' ? `-${language}` : ''}.webp`} width={560} height={420} loading="lazy" alt="" className="w-full rounded-xl" />
                <h3 className="mt-4 text-lg font-semibold text-text">{t(`landing.details.${key}Title`)}</h3>
                <p className="mt-1 text-base leading-relaxed text-muted">{t(`landing.details.${key}Desc`)}</p>
              </li>
            ))}
          </ul>
        </Section>

        {/* 7. Complete coaching workflow */}
        <Section>
            <Eyebrow>{t('landing.workflow.eyebrow')}</Eyebrow>
            <H2 className="max-w-4xl">{t('landing.workflow.title')}</H2>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-muted">
              {t('landing.workflow.desc')}
            </p>
            <ol className="mt-12 grid border-y border-border sm:grid-cols-2 lg:grid-cols-4" role="list">
              {[
                { icon: ICONS.movement, key: 'graphic' },
                { icon: ICONS.players, key: 'exercise' },
                { icon: ICONS.layers, key: 'session' },
                { icon: ICONS.players, key: 'preset' },
              ].map((item, index) => (
                <li
                  key={item.key}
                  className={`py-7 sm:px-7 ${index > 0 ? 'border-t border-border sm:border-l' : ''} ${index === 2 ? 'sm:border-l-0 lg:border-l' : ''} ${index > 1 ? 'lg:border-t-0' : ''}`}
                >
                  <IconTile d={item.icon} />
                  <h3 className="mt-5 text-xl font-semibold text-text">
                    {t(`landing.workflow.${item.key}Title`)}
                  </h3>
                  <p className="mt-3 text-base leading-7 text-muted">
                    {t(`landing.workflow.${item.key}Desc`)}
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-8">
              <Link
                to="/board"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-accent-hover"
              >
                {t('landing.workflow.cta')}
                <I d={ICONS.arrowRight} className="h-4 w-4" />
              </Link>
            </div>
        </Section>

        {/* 8. The drill libraries */}
        <Section id="libraries" className="bg-surface/40">
          <div className="max-w-3xl">
            <Eyebrow>{t('landing.libraries.eyebrow')}</Eyebrow>
            <H2>{t('landing.libraries.title')}</H2>
            <p className="mt-5 text-lg leading-relaxed text-muted">{t('landing.libraries.desc')}</p>
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-3" role="list">
            {LIBRARIES.map(({ key, name, url, mark }) => (
              <li key={key}>
                <a href={`${url}${sitePrefix}?utm_source=tmcstudio.app&utm_medium=landing`}
                  className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-accent/60">
                  <img src={`/landing/${mark}.svg`} height={28} alt={name} loading="lazy" className="h-7 w-auto self-start" />
                  <p className="mt-4 flex-1 text-base leading-relaxed text-muted">{t(`landing.libraries.${key}`)}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent">
                    {t('landing.libraries.visit')} <I d={ICONS.arrowRight} className="h-4 w-4" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-base text-muted">
            {t('landing.libraries.pass')}.{' '}
            <a href={passStoreUrl(language, 'landing')} className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover">{t('landing.libraries.passCta')}</a>
          </p>
        </Section>

        {/* 9. Pricing teaser */}
        <Section id="pricing">
          <div className="text-center">
            <h2 className="tmc-display text-3xl font-bold tracking-tight md:text-4xl">{t('landing.pricingTeaser.title')}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{t('landing.pricingTeaser.desc')}</p>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-surface p-6 text-left">
                <h3 className="text-xl font-semibold text-text">{t('pricingPage.plans.freeName')}</h3>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-3xl font-bold text-text">{t('pricingPage.plans.free')}</span>
                  <span className="pb-1 text-sm text-muted">{t('pricingPage.plans.perMonth')}</span>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-muted" role="list">
                  {String(t('pricing.plans.free.features')).split('|').map((f) => (
                    <li key={f} className="flex items-start gap-2"><I d={ICONS.check} className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {f}</li>
                  ))}
                </ul>
                <Link to="/board" className="mt-6 inline-flex w-full items-center justify-center rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-text transition-colors hover:bg-surface">
                  {t('pricingPage.plans.freeCta')}
                </Link>
              </div>
              <div className="relative rounded-2xl border-2 border-accent bg-surface p-6 text-left shadow-lg ring-1 ring-accent/30">
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-bg">
                  {t('pricing.mostPopular')}
                </span>
                <h3 className="text-xl font-semibold text-text">{t('pricingPage.plans.proName')}</h3>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-3xl font-bold text-text">{displayPrices.pro.monthly}</span>
                  <span className="pb-1 text-sm text-muted">{t('pricingPage.plans.perMonth')}</span>
                </div>
                <p className="mt-1 text-xs text-accent">{t('pricingPage.billing.yearlyHint')} — {displayPrices.pro.yearly}{t('pricingPage.plans.perYear')}</p>
                <ul className="mt-4 space-y-2 text-sm text-muted" role="list">
                  {String(t('pricing.plans.pro.features')).split('|').map((f) => (
                    <li key={f} className="flex items-start gap-2"><I d={ICONS.check} className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {f}</li>
                  ))}
                </ul>
                <Link to="/board?upgrade=pro" className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-accent-hover">
                  {t('pricingPage.plans.proCta')}
                </Link>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-6 text-left">
                <h3 className="text-xl font-semibold text-text">{t('pricingPage.plans.teamName')}</h3>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-3xl font-bold text-text">{displayPrices.team.monthly}</span>
                  <span className="pb-1 text-sm text-muted">{t('pricingPage.plans.perMonth')}</span>
                </div>
                <p className="mt-1 text-xs text-muted">{t('pricingPage.billing.yearlyHint')} — {displayPrices.team.yearly}{t('pricingPage.plans.perYear')}</p>
                <ul className="mt-4 space-y-2 text-sm text-muted" role="list">
                  {String(t('pricing.plans.team.features')).split('|').map((f) => (
                    <li key={f} className="flex items-start gap-2"><I d={ICONS.check} className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {f}</li>
                  ))}
                </ul>
                <Link to="/pricing" className="mt-6 inline-flex w-full items-center justify-center rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-text transition-colors hover:bg-surface">
                  {t('landing.pricingTeaser.cta')}
                </Link>
              </div>
            </div>
          </div>
        </Section>

        {/* 10. FAQ */}
        <Section className="bg-surface/40">
          <div className="mx-auto max-w-3xl">
            <h2 className="tmc-display text-center text-3xl font-bold tracking-tight md:text-4xl">{t('landing.faq.title')}</h2>
            <dl className="mt-12 space-y-4">
              {['1','2','3','4','5','6','7','8'].map((i) => {
                const isOpen = openFaq === i;
                return (
                  <div key={i} className="rounded-2xl border border-border bg-surface">
                    <dt>
                      <button type="button" onClick={() => setOpenFaq(isOpen ? null : i)}
                        className="flex w-full items-center justify-between px-6 py-4 text-left text-base font-semibold text-text" aria-expanded={isOpen}>
                        {t(`landing.faq.q${i}`)}
                        <span className={`ml-4 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden>▼</span>
                      </button>
                    </dt>
                    {isOpen && (
                      <dd className="border-t border-border px-6 pb-4 pt-3 text-base leading-relaxed text-muted">
                        {t(`landing.faq.a${i}`)}
                      </dd>
                    )}
                  </div>
                );
              })}
            </dl>
            <p className="mt-8 text-center text-sm text-muted">
              <Link to="/pricing" className="font-medium text-accent hover:text-accent-hover">{t('pricingPage.faq.title')}</Link> — {t('pricingPage.teamCalc.subtitle')}
            </p>
          </div>
        </Section>

        {/* 11. Final CTA */}
        <Section>
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="tmc-display text-4xl font-bold tracking-tight md:text-6xl">{t('landing.finalCta.title')}</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted">{t('landing.finalCta.desc')}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <BoardLink>{t('landing.finalCta.cta')}</BoardLink>
              <PlansLink />
            </div>
            <p className="mt-4 text-sm text-muted">{t('landing.hero.trustLine')}</p>
          </div>
        </Section>
      </main>

      <PublicFooter />
    </div>
  );
}

export default LandingPage;
