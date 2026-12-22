import { useEffect, useState } from 'react';
import {
  CheckoutButton, useCheckoutReturn, pathForRoute, type PricingCycle, CONTENT_PRICES, formatPrice, PRICING_CURRENCY, priceFor, yearlySavingPercent,
  type PricingProduct, type SitePageProps,
} from '@tmc/site-kit';
import { ProductLogo, StoreFrame } from './StoreFrame';
import { CONTACT_EMAIL, pricingCopy, storeCopy, studioUrl } from './site';

const libraries = [
  { name: 'Rondopedia Premium', sku: 'rondo_premium' },
  { name: 'Throwinpedia Premium', sku: 'throwin_premium' },
  { name: 'Defensopedia Premium', sku: 'defence_premium' },
] as const;

export function StorePass({ site, language }: SitePageProps) {
  const copy = pricingCopy[language];
  const common = storeCopy[language];
  const currency = PRICING_CURRENCY[language];
  const [cycle, setCycle] = useState<PricingCycle>('yearly');
  const checkout = useCheckoutReturn(language, 'pass');
  const passPath = pathForRoute(language, { name: 'pass' });
  useEffect(() => {
    if (new URLSearchParams(location.search).get('cycle') === 'monthly') setCycle('monthly');
  }, []);
  const plans = [
    { name: copy.free, description: copy.freeBody, features: copy.freeFeatures },
    ...libraries.map(({ name, sku }, index) => ({
      name, sku, description: copy.libraryBodies[index], features: copy.libraryFeatures[index],
      logo: index + 1, product: 'library' as const,
    })),
    { name: 'Pass', description: copy.passBody, features: [...libraries.map(library => library.name), copy.studioFeature], logo: 0, product: 'pass' as const, sku: 'pass' as const },
  ];
  const comparison = [
    [copy.freeFeatures[0], true, true, true],
    [copy.freeFeatures[1], copy.withAccount, true, true],
    [({ pl: 'Treści Premium', en: 'Premium content', es: 'Contenido Premium' })[language], false, copy.oneLibrary, copy.allLibraries],
    [copy.season, false, true, true],
    ['TMC Studio', 'Free', 'Free', 'Pro'],
    [copy.trial, false, copy.days, copy.days],
  ];

  return (
    <StoreFrame site={site} language={language} route={{ name: 'pass' }}>
      {checkout.banner}
      <section className="store-section pass-page kit-pricing">
        <div className="site-container">
          <div className="pass-heading">
            <p className="store-kicker">{copy.eyebrow}</p>
            <h1 className="kit-display">{copy.title}</h1>
            <p className="store-section-intro">{copy.body}</p>
            <fieldset>
              <legend className="sr-only">{copy.cycle}</legend>
              {(['monthly', 'yearly'] as const).map((option) => (
                <label key={option}>
                  <input className="sr-only" type="radio" name="billing-cycle" id={`cycle-${option}`} checked={cycle === option} onChange={() => setCycle(option)} />
                  {copy[option]}
                </label>
              ))}
            </fieldset>
          </div>

          <div className="pass-plans">
            {plans.map((plan) => (
              <article key={plan.name} id={plan.sku}
                className={`store-card pass-plan ${plan.product === 'pass' ? 'store-dark featured-plan' : ''}`}
                itemScope itemType="https://schema.org/Product">
                {plan.product === 'pass' && <p className="pass-badge">{copy.badge}</p>}
                <h2 className="kit-display" itemProp="name">{plan.logo !== undefined && <ProductLogo index={plan.logo} />}{plan.name}</h2>
                <p itemProp="description">{plan.description}</p>
                {plan.product ? (
                  <PlanPrices product={plan.product} language={language} />
                ) : <p className="plan-amount"><strong>{formatPrice(0, currency)}</strong></p>}
                {plan.sku ? (
                  <CheckoutButton language={language} product={plan.sku} cycle={cycle} disabled={checkout.pending}
                    loginReturnPath={`${passPath}?cycle=${cycle}#${plan.sku}`}
                    className={`kit-button ${plan.product === 'pass' ? 'kit-button-brand' : 'kit-button-outline'}`} />
                ) : <a className="kit-button kit-button-outline" href={studioUrl(language)}>{common.signup}</a>}
                <ul>
                  {plan.features.map((feature) => <li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}
                </ul>
              </article>
            ))}
          </div>
          <ul className="pass-notes">
            {copy.notes.map((note) => <li key={note}><span aria-hidden="true">✓</span>{note}</li>)}
          </ul>
        </div>
      </section>

      <section className="store-section store-soft">
        <div className="site-container">
          <h2 className="kit-display" id="comparison-heading">{copy.comparison}</h2>
          <div className="store-card comparison-card">
            <table aria-labelledby="comparison-heading">
              <thead><tr>{[copy.features, copy.free, 'Premium', 'Pass'].map((plan) => <th scope="col" key={plan}>{plan}</th>)}</tr></thead>
              <tbody>
                {comparison.map(([feature, ...values]) => (
                  <tr key={String(feature)}><th scope="row">{feature}</th>
                    {values.map((value, index) => (
                      <td key={index}>{typeof value === 'boolean' ? (
                        <><span aria-hidden="true">{value ? '✓' : '—'}</span><span className="sr-only">{value ? copy.yes : copy.no}</span></>
                      ) : value}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="store-card pass-club">
            <ProductLogo index={0} /><p><strong>{copy.club}</strong> {copy.clubBody}</p>
            <a className="kit-button kit-button-dark" href={`mailto:${CONTACT_EMAIL}`}>{copy.write}</a>
          </div>
        </div>
      </section>

      <section className="store-section bg-surface">
        <div className="site-container pass-faq">
          <div><h2 className="kit-display">{copy.faq}</h2><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></div>
          <div>{copy.questions.map(([question, answer]) => (
            <details className="store-card" key={question}>
              <summary>{question}</summary><p>{answer}</p>
            </details>
          ))}</div>
        </div>
      </section>
    </StoreFrame>
  );
}

function PlanPrices({ product, language }: { product: PricingProduct; language: SitePageProps['language'] }) {
  const copy = pricingCopy[language];
  const common = storeCopy[language];
  const currency = PRICING_CURRENCY[language];
  const percent = yearlySavingPercent(product, language);
  return (
    <div className="plan-prices">
      {(['monthly', 'yearly'] as const).map((cycle) => (
        <p data-cycle={cycle} className="plan-amount" key={cycle} itemProp="offers" itemScope itemType="https://schema.org/Offer">
          <meta itemProp="price" content={String(CONTENT_PRICES[product][cycle][currency])} />
          <meta itemProp="priceCurrency" content={currency} />
          <strong>{priceFor(product, cycle, language)}</strong> / {cycle === 'monthly' ? common.month : common.year}
        </p>
      ))}
      <p className="plan-saving" data-cycle="yearly">{copy.saving.replace('{percent}', String(percent))}</p>
    </div>
  );
}
