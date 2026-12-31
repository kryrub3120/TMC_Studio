import './public-identity.css';
import './landing/landing.css';
/**
 * LandingPage — public marketing page at `/`: a pitch to try first, then what
 * one move gives, the board on an iPad, the plans and the questions.
 *
 * The films and pictures are made by TMC Studio itself, so the page shows what
 * a coach really gets. No fabricated metrics or reviews.
 */
import { useState, useEffect } from 'react';
import { LocalizedLink as Link } from '../components/LocalizedLink';
import { useTranslation, LanguageSwitcher, getDisplayPrices } from '@tmc/ui';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { track, EVENTS } from '../lib/analytics';
import { CLUB_CONTACT, whatsappUrl } from '../config/clubContact';
import { usePublicDarkTheme, PublicBrand, PublicFooter } from './PublicPageShell';
import { passStoreUrl } from './PricingPage';
import { Film } from './landing/Film';
import { PitchHero } from './landing/PitchHero';

const LIBRARIES = [
  { name: 'Rondopedia', url: 'https://rondopedia.com', mark: 'rondopedia' },
  { name: 'Throwinpedia', url: 'https://throwinpedia.com', mark: 'throwinpedia' },
  { name: 'Defensopedia', url: 'https://defensopedia.com', mark: 'defensopedia' },
] as const;

const FAQ = ['1', '2', '3', '4', '5', '6', '7', '8'];
const CLUB_FEATURES = ['squads', 'banks', 'coordinator', 'lineups', 'modules'];
const OFFERS = ['own', 'staff', 'club'] as const;

/** The monthly share of a price such as "290 PLN" or "$99", written the same way. */
export function share(price: string, parts: number, language: string): string {
  const amount = Number(price.replace(/[^0-9.]/g, '')) / parts;
  const currency = language === 'pl' ? 'PLN' : language === 'es' ? 'EUR' : 'USD';
  return new Intl.NumberFormat(language, {
    style: 'currency', currency,
    minimumFractionDigits: Number.isInteger(amount) || amount >= 20 ? 0 : 2,
    maximumFractionDigits: amount >= 20 ? 0 : 2,
  }).format(amount);
}

export function LandingPage() {
  const { t, language } = useTranslation();
  const displayPrices = getDisplayPrices(language);
  const structuredPriceCurrency = language === 'pl' ? 'PLN' : language === 'es' ? 'EUR' : 'USD';
  const structuredMonthlyPrices = language === 'pl'
    ? { pro: '29', team: '99' }
    : { pro: '9', team: '29' };
  usePublicDarkTheme();
  useDocumentMeta({ title: t('seo.landing.title'), description: t('seo.landing.description'), path: '/' });
  useEffect(() => { track(EVENTS.LANDING_VIEW); }, []);

  const [offer, setOffer] = useState<(typeof OFFERS)[number]>('own');
  const list = (key: string) => (
    <ul className="tmc-ok" role="list">{String(t(key)).split('|').map((item) => <li key={item}>{item}</li>)}</ul>
  );
  const sitePrefix = language === 'en' ? '/' : `/${language}/`;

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
              { '@type': 'Offer', name: 'Team', price: structuredMonthlyPrices.team, priceCurrency: structuredPriceCurrency },
            ],
            priceCurrency: structuredPriceCurrency,
          },
          description: t('seo.landing.description'),
          featureList: [
            t('landing.results.filmTitle'),
            t('landing.results.linkTitle'),
            t('landing.results.sessionTitle'),
            t('landing.results.pdfTitle'),
            t('coaching.exercise.downloadPdf'),
            t('coaching.session.downloadPdf'),
          ],
          url: language === 'en' ? 'https://tmcstudio.app/' : `https://tmcstudio.app/${language}/`,
        },
        {
          '@type': 'FAQPage',
          mainEntity: FAQ.map((i) => ({
            '@type': 'Question',
            name: t(`landing.faq.q${i}`),
            acceptedAnswer: { '@type': 'Answer', text: t(`landing.faq.a${i}`) },
          })),
        },
      ],
  };

  const header = (
    <header className="tmc-header tmc-top">
      <PublicBrand />
      <nav aria-label={t('common.mainNavigation')}>
        <a href="#features">{t('landing.nav.features')}</a>
        <Link to="/pricing">{t('landing.nav.pricing')}</Link>
        <a href="#plans" onClick={() => setOffer('club')}>{t('landing.nav.club')}</a>
      </nav>
      <div className="tmc-top-end">
        <LanguageSwitcher />
        <Link to="/board" className="tmc-btn tmc-open-board">{t('landing.nav.openBoard')}</Link>
      </div>
    </header>
  );

  return (
    <div className="tmc-public tmc-home min-h-screen font-sans">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-modal focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:text-text">
        {t('landing.hero.openFull')}
      </a>

      <main id="main">
        <PitchHero header={header} />

        <section id="features">
          <div className="tmc-wrap">
            <h2 className="tmc-display">{t('landing.results.title')}</h2>
            <div className="tmc-results">
              <figure className="is-film">
                <div className="tmc-shot">
                  <Film name={`show-attract-${language}`} width={1280} height={720} label={t('landing.results.filmAlt')} className="h-full w-full" />
                </div>
                <figcaption><h3>{t('landing.results.filmTitle')}</h3><p>{t('landing.results.filmDesc')}</p></figcaption>
              </figure>
              {([['link', 'is-phone', 540, 1169], ['session', 'is-screen', 1440, 860], ['pdf', 'is-sheet', 794, 1123]] as const).map(([key, kind, width, height]) => (
                <figure key={key}>
                  <div className="tmc-shot">
                    <img className={kind} src={`/landing/app-${key}-${language}.webp`} width={width} height={height} loading="lazy" alt={t(`landing.results.${key}Alt`)} />
                  </div>
                  <figcaption><h3>{t(`landing.results.${key}Title`)}</h3><p>{t(`landing.results.${key}Desc`)}</p></figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="ipad" className="tmc-dark">
          <div className="tmc-wrap">
            <h2 className="tmc-display">{t('landing.devices.title')}</h2>
            <div className="tmc-split">
              <div className="tmc-device">
                <Film name={`ipad-${language}`} width={1194} height={834} label={t('landing.devices.filmAlt')} />
              </div>
              <div>
                <ul className="tmc-ok" role="list" style={{ gap: 18, fontSize: 18, marginBottom: 28 }}>
                  {[1, 2, 3, 4].map((i) => <li key={i}>{t(`landing.devices.p${i}`)}</li>)}
                </ul>
                <Link to="/board" className="tmc-btn">{t('landing.devices.cta')}</Link>
              </div>
            </div>
          </div>
        </section>

        <section id="plans" className="tmc-plans">
          <div className="tmc-wrap">
            <h2 className="tmc-display">{t('landing.plans.title')}</h2>
            <div className="tmc-choice">
              {OFFERS.map((key) => (
                <button key={key} type="button" aria-pressed={offer === key} onClick={() => setOffer(key)}>{t(`landing.plans.${key}`)}</button>
              ))}
            </div>

            <div className="tmc-offer" hidden={offer !== 'own'}>
              <div>
                <h3>{t('pricingPage.plans.freeName')}</h3>
                <span className="tmc-price">{share('0', 1, language)}</span>
                {list('landing.plans.freeList')}
                <Link to="/board" className="tmc-btn is-ghost">{t('landing.plans.freeCta')}</Link>
              </div>
              <div className="is-lime">
                <h3>{t('pricingPage.plans.proName')}</h3>
                <span className="tmc-price">{share(displayPrices.pro.yearly, 1, language)} <small>{t('landing.plans.perYear')}</small></span>
                <p>{t('landing.plans.proNote', { month: share(displayPrices.pro.yearly, 12, language), monthly: share(displayPrices.pro.monthly, 1, language) })}</p>
                {list('landing.plans.proList')}
                <Link to="/board?upgrade=pro&cycle=yearly" className="tmc-btn">{t('landing.plans.proCta')}</Link>
              </div>
            </div>

            <div className="tmc-offer" hidden={offer !== 'staff'}>
              <div className="is-lime">
                <h3>{t('pricingPage.plans.teamName')}</h3>
                <span className="tmc-price">{share(displayPrices.team.monthly, 1, language)} <small>{t('landing.plans.teamUnit')}</small></span>
                <p>{t('landing.plans.teamNote', { person: share(displayPrices.team.monthly, 5, language), yearly: share(displayPrices.team.yearly, 1, language) })}</p>
                {list('landing.plans.teamList')}
                <Link to="/board?upgrade=team" className="tmc-btn">{t('landing.plans.teamCta')}</Link>
              </div>
              <div className="is-picture">
                <img src={`/landing/app-session-${language}.webp`} width={1440} height={860} loading="lazy" alt={t('landing.plans.teamAlt')} />
              </div>
            </div>

            <div className="tmc-offer" hidden={offer !== 'club'}>
              <div className="is-lime">
                <h3>{t('pricingPage.club.name')}</h3>
                <span className="tmc-price">{t('pricingPage.club.price')}</span>
                <ul className="tmc-ok" role="list">{CLUB_FEATURES.map((key) => <li key={key}>{t(`pricingPage.club.features.${key}`)}</li>)}</ul>
                <div className="flex flex-wrap gap-3">
                  <a href={`${sitePrefix}pricing#club`} className="tmc-btn">{t('pricingPage.club.cta')}</a>
                  <a href={whatsappUrl(t('pricingPage.club.whatsappMessage', { club: '…', teams: '…' }))} target="_blank" rel="noopener noreferrer" className="tmc-btn is-ghost">
                    {t('pricingPage.club.whatsapp')} {CLUB_CONTACT.whatsappShown}
                  </a>
                </div>
              </div>
              <div className="is-picture">
                <img src={`/landing/app-library-${language}.webp`} width={1440} height={860} loading="lazy" alt={t('landing.plans.clubAlt')} />
              </div>
            </div>

            <Link to="/pricing" className="tmc-compare">{t('landing.plans.compare')}</Link>
          </div>
        </section>

        <section>
          <div className="tmc-author">
            <img src="/landing/krystian.webp" width={640} height={800} loading="lazy" alt="Krystian Rubajczyk" />
            <div>
              <h2 className="tmc-display">{t('landing.author.title')}</h2>
              <p>{t('landing.author.body')}</p>
              <p className="is-credit">{t('landing.author.credit')}</p>
            </div>
          </div>
        </section>

        <section className="tmc-faq">
          <h2 className="tmc-display">{t('landing.faq.title')}</h2>
          <div>
            {FAQ.map((i) => (
              <details key={i} open={i === '1'}>
                <summary>{t(`landing.faq.q${i}`)}</summary>
                <p>{t(`landing.faq.a${i}`)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="tmc-end">
          <h2 className="tmc-display">{t('landing.final.title')}</h2>
          <Link to="/board" className="tmc-btn">{t('landing.final.cta')}</Link>
        </section>

        <section className="tmc-libraries" aria-label={t('landing.libraries.label')}>
          <div className="tmc-wrap">
            <ul role="list">
              {LIBRARIES.map(({ name, url, mark }) => (
                <li key={mark}>
                  <a href={`${url}${sitePrefix}?utm_source=tmcstudio.app&utm_medium=landing`}>
                    <img src={`/landing/${mark}.svg`} width={160} height={28} alt={name} loading="lazy" />
                  </a>
                </li>
              ))}
            </ul>
            <p>
              {t('landing.libraries.pass')}.{' '}
              <a href={passStoreUrl(language, 'landing')} className="font-semibold text-accent underline underline-offset-4">{t('landing.libraries.passCta')}</a>
            </p>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

export default LandingPage;
