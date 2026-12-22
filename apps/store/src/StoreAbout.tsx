import { pathForRoute, type SiteLanguage, type SitePageProps } from '@tmc/site-kit';
import { ProductLogo, StoreFrame } from './StoreFrame';
import { aboutCopy, author, career, CONTACT_EMAIL, journals, photoCredit, storeCopy, tools, toolUrl } from './site';

declare const __HAS_PORTRAIT__: boolean;
const authorPhoto = '/img/krystian.jpg';
const scholar = 'https://scholar.google.com/scholar?q=author%3A%22Krystian+Rubajczyk%22';

export function Portrait({ language, variant }: { language: SiteLanguage; variant: 'home' | 'about' }) {
  const [licence, description] = aboutCopy[language].highlights[0];
  return (
    <figure className={`store-portrait portrait-${variant}`}>
      <div className="portrait-frame">
        {__HAS_PORTRAIT__ && (
          <img src={authorPhoto} width="400" height="500" alt={author}
            loading={variant === 'home' ? 'lazy' : 'eager'} />
        )}
      </div>
      <div className="portrait-badge"><strong>{licence}</strong><span>{description}</span></div>
      <figcaption>{photoCredit}</figcaption>
    </figure>
  );
}

export function Research({ language }: { language: SiteLanguage }) {
  return <>{aboutCopy[language].articles
    .replace('{first}', journals[0]).replace('{second}', journals[1]).replace('{third}', journals[2])}</>;
}

export function StoreAbout({ site, language }: SitePageProps) {
  const copy = aboutCopy[language];
  const home = pathForRoute(language, { name: 'home' });
  const mailto = `mailto:${CONTACT_EMAIL}`;
  const [organisation, email, message, send, note] = copy.trainingForm;
  return (
    <StoreFrame site={site} language={language} route={{ name: 'about' }}>
      <section className="store-dark about-hero" itemScope itemType="https://schema.org/Person">
        <div className="site-container about-hero-grid">
          <Portrait language={language} variant="about" />
          <div>
            <p className="store-kicker">{storeCopy[language].about}</p>
            <h1 className="kit-display" itemProp="name">{copy.degree} {author}</h1>
            <p className="store-hero-intro" itemProp="description">{copy.intro}</p>
            <div className="store-actions">
              <a className="kit-button kit-button-brand" href={mailto}>{copy.invite}</a>
              <a className="kit-button store-outline" href={`${home}#products`}>{copy.products}</a>
            </div>
            <ul className="about-highlights">
              {copy.highlights.map(([name, description]) => <li key={name}><strong>{name}</strong><span>{description}</span></li>)}
            </ul>
          </div>
        </div>
      </section>
      <section className="store-section bg-surface">
        <div className="site-container">
          <h2 className="kit-display">{copy.rolesTitle}</h2>
          <div className="store-trio">{copy.roles.map(([role, title, body]) => (
            <article className="role-card store-soft" key={role}>
              <p className="store-kicker">{role}</p><h3>{title}</h3><p>{body}</p>
            </article>
          ))}</div>
        </div>
      </section>
      <section className="store-section store-soft">
        <div className="site-container about-career">
          <div>
            <h2 className="kit-display">{copy.career}</h2>
            <ol className="career-timeline">
              {career.map(([date, club], index) => (
                <li key={date}><time>{date}</time><h3>{club}</h3><p>{copy.jobs[index]}</p></li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="kit-display">{copy.education}</h2>
            <ul className="about-education">{copy.qualifications.map(([title, body]) => (
              <li className="store-card" key={title}><strong>{title}</strong><span>{body}</span></li>
            ))}</ul>
            <h3>{copy.placements}</h3>
            <ul className="store-chips">
              {['MŠK Žilina', 'Slavia Praga', 'Cracovia', copy.nationalTeam].map((name) => <li key={name}>{name}</li>)}
            </ul>
            <h3>{copy.research}</h3>
            <p><Research language={language} /></p>
            <a className="store-scholar" href={scholar}>{copy.scholar}</a>
          </div>
        </div>
      </section>
      <section className="store-section bg-surface">
        <div className="site-container">
          <h2 className="kit-display">{copy.tools}</h2>
          <div className="store-tools">
            {tools.map((tool, index) => (
              <a className="store-card about-tool" href={toolUrl(tool, language)} key={tool.name}>
                <ProductLogo index={index} size={48} />
                <span><strong>{tool.name}</strong><small>{copy.toolsDescriptions[index]}</small></span>
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="store-dark store-section">
        <div className="site-container about-training">
          <div>
            <p className="store-kicker">{copy.training}</p>
            <h2 className="kit-display">{copy.trainingTitle}</h2>
            <p>{copy.trainingBody}</p>
          </div>
          <form className="training-contact" action={mailto} method="get" data-training-contact>
            <label>{organisation}<input name="subject" required /></label>
            <label>{email}<input name="email" type="email" autoComplete="email" required /></label>
            <label>{message}<textarea name="body" rows={3} required /></label>
            <button type="submit" className="kit-button kit-button-brand">{send}</button>
            <p>{note} <a href={mailto}>{CONTACT_EMAIL}</a></p>
          </form>
          <script src="/training-contact.js" defer />
        </div>
      </section>
    </StoreFrame>
  );
}
