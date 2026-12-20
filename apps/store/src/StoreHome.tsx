import { MissingPitch, pathForRoute, priceFor, type SiteLanguage, type SitePageProps } from '@tmc/site-kit';
import { Portrait, Research } from './StoreAbout';
import { ProductLogo, StoreFrame } from './StoreFrame';
import { aboutCopy, author, career, ebookRoute, CONTACT_EMAIL, storeCopy, studioUrl, tools, toolUrl } from './site';

function Pitch({ theme }: { theme: (typeof tools)[number]['theme'] }) {
  return (
    <div className={`pitch pitch-${theme}`} aria-hidden="true">
      <div className="pitch-lines"><i /><i /><i /></div>
      <div className="pitch-run" />
      {Array.from({ length: 6 }, (_, index) => <span className="pitch-player" key={index} />)}
    </div>
  );
}

function HeroArt({ language }: { language: SiteLanguage }) {
  const copy = storeCopy[language];
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-editor">
        <div className="editor-toolbar"><span>● ● ●</span>{copy.editor}<b>{copy.editorStep}</b></div>
        <div className="editor-board">
          <div className="editor-tools"><i /><i /><i /><i /></div>
          <Pitch theme="studio" />
        </div>
      </div>
      {tools.slice(1).map((tool, index) => (
        <div className={`hero-sample sample-${tool.theme}`} key={tool.name}>
          <Pitch theme={tool.theme} />
          <div>
            <strong><ProductLogo index={index + 1} />{tool.name}</strong>
            <p>{copy.samples[index]}</p><small>{copy.freeDrill}</small>
          </div>
        </div>
      ))}
    </div>
  );
}

function NewsletterForm({ language }: { language: SiteLanguage }) {
  const copy = storeCopy[language];
  const id = 'newsletter-email';
  return (
    <form className="store-waiting">
      <label className="sr-only" htmlFor={id}>{copy.email}</label>
      <input id={id} type="email" placeholder={copy.email} disabled />
      <button type="button" className="kit-button kit-button-dark" disabled>
        {copy.subscribe} · {copy.soon}
      </button>
    </form>
  );
}

export function StoreHome({ site, language }: SitePageProps) {
  const copy = storeCopy[language];
  const about = aboutCopy[language];
  const aboutPath = pathForRoute(language, { name: 'about' });
  const passPath = pathForRoute(language, { name: 'pass' });
  const price = (cycle: 'monthly' | 'yearly') => priceFor('pass', cycle, language);

  return (
    <StoreFrame site={site} language={language} route={{ name: 'home' }}>
      <section className="store-dark store-hero">
        <div className="site-container store-hero-grid">
          <div>
            <p className="store-kicker">{copy.motto}</p>
            <h1 className="kit-display">{copy.heroLines[0]} <br />{copy.heroLines[1]}</h1>
            <p className="store-hero-intro">{copy.intro}</p>
            <div className="store-actions">
              <a className="kit-button kit-button-brand" href={studioUrl(language)}>{copy.signup}</a>
              <a className="kit-button store-outline" href={aboutPath}>{copy.byline}</a>
            </div>
            <p className="store-byline"><span aria-hidden="true">KR</span>
              <span>{copy.author} <a href={aboutPath}>{about.degree} {author}</a>{copy.authorRole}</span>
            </p>
          </div>
          <HeroArt language={language} />
        </div>
      </section>

      <section id="products" className="store-section bg-surface">
        <div className="site-container">
          <h2 className="kit-display">{copy.productsTitle}</h2>
          <p className="store-section-intro">{copy.productsIntro}</p>
          <div className="store-trio">
            {tools.map((tool, index) => {
              const [description, free, action] = copy.productsCopy[index];
              return (
                <article className={`store-card product-card product-${tool.theme}`} key={tool.name}>
                  <div className="product-preview"><Pitch theme={tool.theme} /></div>
                  <div className="product-info">
                    <h3><ProductLogo index={index} />{tool.name}</h3>
                    <p>{description}</p>
                    <div className="product-price">
                      <strong>{free}</strong>
                      {index > 0 && <span>{copy.premiumFrom.replace('{price}', priceFor('library', 'monthly', language))}</span>}
                    </div>
                    <a className={`kit-button ${tool.theme === 'studio' ? 'kit-button-studio' : 'product-button'}`} href={toolUrl(tool, language)}>{action}</a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="store-section store-soft">
        <div className="site-container">
          <h2 className="kit-display max-w-2xl">{copy.workflowTitle}</h2>
          <p className="store-section-intro">{copy.workflowIntro}</p>
          <ol className="store-trio">
            {copy.steps.map(([title, body], index) => (
              <li className="store-card workflow-card" key={title}>
                <div className="step-marks" aria-hidden="true">
                  <b>{index + 1}</b>
                  {index === 0 && <><ProductLogo index={1} /><ProductLogo index={2} /></>}
                  {index === 1 && <ProductLogo index={0} />}
                  {index === 2 && <span className="step-print">▤</span>}
                </div>
                <h3>{title}</h3><p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="store-section bg-surface">
        <div className="site-container">
          <div className="store-dark pass-banner">
            <div>
              <span className="pass-badge">Pass Tactics Made Clear</span>
              <h2 className="kit-display">{copy.passTitle}</h2>
              <ul className="pass-products">
                {[1, 2, 0].map((index) => <li key={index}><ProductLogo index={index} />{tools[index].name} {index === 0 ? 'Pro' : 'Premium'}</li>)}
              </ul>
            </div>
            <div className="pass-banner-price">
              <p><strong>{price('monthly')}</strong> / {copy.month}</p>
              <p>{copy.yearlyOption.replace('{price}', price('yearly'))}</p>
              <a href={passPath} className="kit-button kit-button-brand">{copy.passCta}</a>
            </div>
          </div>
        </div>
      </section>

      <section id="ebooks" className="store-section store-soft">
        <div className="site-container store-ebook-grid">
          <div>
            <p className="store-kicker">{copy.ebookLabel}</p>
            <h2 className="kit-display">{copy.ebookTitle}</h2>
            <p className="store-section-intro">{copy.ebookIntro}</p>
            <ul className="store-books-list">{copy.books.map(([title, subtitle]) =>
              <li key={title}>{title} {subtitle}</li>)}</ul>
            <a className="kit-button kit-button-brand mt-4" href={pathForRoute(language, ebookRoute)}>{copy.notify} · {copy.books[0][0]}</a>
            <p className="form-note">{copy.ebookNote}</p>
          </div>
          <div className="store-books" aria-hidden="true">
            {copy.books.map(([title, subtitle], index) => (
              <div className={`book book-${tools[index + 1].theme}`} key={title}>
                <div><ProductLogo index={index + 1} /><small>{copy.soon}</small></div>
                <div className="book-diagram" />
                <div><strong>{title}</strong><span>{subtitle}</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="store-section bg-surface">
        <div className="site-container">
          <div className="store-home-about">
            <Portrait language={language} variant="home" />
            <div>
              <p className="store-kicker">{copy.about}</p>
              <h2 className="kit-display store-name">{about.degree} {author}</h2>
              <p className="store-section-intro">{about.homeBio}</p>
              <ul className="store-chips">{about.bioTags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
              <div className="store-section-intro store-short-bio">
                {about.researchShort} <Research language={language} /> {about.placements}: MŠK Žilina, Slavia Praga, Cracovia, {about.nationalTeam}.
              </div>
              <div className="store-actions">
                <a className="kit-button kit-button-dark" href={`mailto:${CONTACT_EMAIL}`}>{about.invite}</a>
                <a className="kit-button kit-button-outline" href="#products">{about.homeProducts}</a>
              </div>
            </div>
          </div>
          <ol className="home-career">
            {[0, 1, 2, 3, 5].map((index) => {
              const [date, club] = career[index];
              return <li key={club}><time>{date}</time><h3>{club}</h3><p>{about.jobs[index]}</p></li>;
            })}
          </ol>
        </div>
      </section>

      <section className="store-newsletter">
        <div className="site-container store-ebook-grid">
          <div><h2 className="kit-display">{copy.newsletterTitle}</h2><p>{copy.newsletterIntro}</p></div>
          <NewsletterForm language={language} />
        </div>
      </section>
    </StoreFrame>
  );
}

export function StoreNotFound({ site, language }: SitePageProps) {
  const copy = storeCopy[language];
  return (
    <StoreFrame site={site} language={language} route={{ name: 'notFound' }}>
      <section className="store-section site-container kit-missing">
        <div>
          <p className="store-kicker">404</p>
          <h1 className="kit-display">{copy.missing[0]}</h1>
          <p className="store-section-intro">{copy.missing[1]}</p>
          <div className="store-actions">
            <a className="kit-button kit-button-brand" href={pathForRoute(language, { name: 'home' })}>{copy.home}</a>
            <a className="kit-button kit-button-outline" href={pathForRoute(language, { name: 'pass' })}>{copy.passPricing}</a>
          </div>
        </div>
        <MissingPitch />
      </section>
    </StoreFrame>
  );
}
