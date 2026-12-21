import { premiumUrl } from '../libraries';
import { pathForLanguage, pathForRoute } from '../routes';
import type { SiteConfig, SiteLanguage } from '../types';
import { SiteChrome } from './SiteChrome';
import { SiteIcon } from './SiteIcon';

interface NotFoundPageProps {
  site: SiteConfig;
  language: SiteLanguage;
}

/**
 * 404 page. Netlify serves `404.html` for every unknown path, so the page is
 * rendered once per language at build time and the language is picked in the
 * browser from the requested path. Without JavaScript the English version stays,
 * which is why every link here is absolute.
 *
 * The search box posts to the library page with the `q` parameter, the same key
 * the library filters use, so a query typed here lands in a working search.
 */
export function NotFoundPage({ site, language }: NotFoundPageProps) {
  const copy = site.copy[language].notFound;
  const nav = site.copy[language].nav;
  const home = pathForLanguage(language);
  const library = site.library === 'rondo' ? pathForRoute(language, { name: 'rondos' }) : home;
  const premium = site.library || site.copy[language].pricing ? premiumUrl(site, language) : undefined;
  const sibling = (site.id === 'rondopedia' ? 'https://throwinpedia.com' : 'https://rondopedia.com') + home;

  return (
    <SiteChrome site={site} language={language} route={{ name: 'notFound' }}>
      <section className="site-container py-10 md:py-16">
        <div className="kit-missing">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-accent-text">404</p>
            <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {copy.title}
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted">{copy.body}</p>

            <form action={library} method="get" role="search" className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row">
              <label htmlFor="not-found-search" className="sr-only">{copy.searchLabel}</label>
              <input
                id="not-found-search"
                type="search"
                name="q"
                placeholder={copy.searchPlaceholder}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-text placeholder:text-muted"
              />
              <button type="submit" className="kit-button kit-button-brand shrink-0">
                <SiteIcon name="search" />
                {copy.searchButton}
              </button>
            </form>

          </div>
          <MissingPitch />
        </div>
        <h2 className="mt-10 text-xl font-bold">{copy.suggestionsTitle}</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          <Suggestion href={home} title={copy.suggestionHome} body={nav.home} />
          <Suggestion href={site.library === 'defence' ? home + '#results' : library} title={nav.library} body={site.copy[language].tagline} />
          {premium && <Suggestion href={premium} title={copy.suggestionPremium} body={nav.seePremium} />}
        </ul>
        <p className="mt-6 text-sm text-muted">
          <a href={sibling} className="font-semibold text-accent-text underline underline-offset-4">
            {copy.suggestionSibling}
          </a>
        </p>
      </section>
    </SiteChrome>
  );
}

function Suggestion({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <li className="min-w-0">
      <a href={href} className="flex h-full flex-col rounded-xl border border-border bg-surface p-4 hover:bg-surface2">
        <span className="font-bold">{title}</span>
        <span className="mt-1 text-sm text-muted">{body}</span>
      </a>
    </li>
  );
}

export function MissingPitch() {
  return (
    <svg viewBox="0 0 500 320" aria-hidden="true" className="w-full rounded-3xl">
      <rect width="500" height="320" fill="#27843b" />
      {[0, 80, 160, 240].map(y => <rect key={y} y={y} width="500" height="40" fill="#2c903f" />)}
      <g fill="none" stroke="white" strokeWidth="2" opacity=".8">
        <rect x="24" y="24" width="452" height="272" />
        <path d="M250 24v272M24 96h70v128H24M476 96h-70v128h70" />
        <circle cx="250" cy="160" r="44" />
        <path d="M118 160Q195 36 360 112" strokeDasharray="7 6" />
      </g>
      <circle cx="118" cy="160" r="13" fill="var(--color-accent)" stroke="#0b1220" strokeWidth="3" />
      <circle cx="360" cy="112" r="8" fill="white" stroke="#0b1220" strokeWidth="3" />
      <text x="44" y="280" fontSize="76" fontWeight="800" fill="white">404</text>
    </svg>
  );
}
