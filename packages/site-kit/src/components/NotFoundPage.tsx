import { pathForLanguage, pathForRoute } from '../routes';
import type { SiteConfig, SiteLanguage } from '../types';
import { SiteChrome } from './SiteChrome';

interface NotFoundPageProps {
  site: SiteConfig;
  language: SiteLanguage;
}

/**
 * 404 page, built from the [R-404] and [T-404] artboards: the copy and the search
 * on the left, a pitch illustration with the 404 mark on the right.
 *
 * Netlify serves `404.html` for every unknown path, so the page is rendered once
 * per language at build time and the language is picked in the browser from the
 * requested path. Without JavaScript the English version stays, which is why
 * every link here is absolute.
 *
 * The search box posts to the library page with the `q` parameter, the same key
 * the library filters use, so a query typed here lands in a working search.
 */
export function NotFoundPage({ site, language }: NotFoundPageProps) {
  const copy = site.copy[language].notFound;
  const home = pathForLanguage(language);
  const library = pathForRoute(language, { name: 'rondos' });
  const collections = pathForRoute(language, { name: 'collections' });
  const premium = pathForRoute(language, { name: 'premium' });
  const sibling = site.id === 'rondopedia' ? 'https://throwinpedia.com/' : 'https://rondopedia.com/';
  const throwIn = site.id === 'throwinpedia';

  return (
    <SiteChrome site={site} language={language} route={{ name: 'notFound' }}>
      <section className="site-container grid items-center gap-8 py-10 md:grid-cols-2 md:gap-12 md:py-16">
        <div className="min-w-0">
          <p className="text-sm font-bold text-accent-text">{copy.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {copy.title}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">{copy.body}</p>

          <form action={library} method="get" role="search" className="mt-6 flex max-w-xl flex-col gap-2 sm:flex-row">
            <label htmlFor="not-found-search" className="sr-only">{copy.searchLabel}</label>
            <input
              id="not-found-search"
              type="search"
              name="q"
              placeholder={copy.searchPlaceholder}
              className="min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-text placeholder:text-muted"
            />
            <button type="submit" className="kit-button kit-button-brand shrink-0">
              {copy.searchButton}
            </button>
          </form>

          <ul className="mt-4 flex flex-wrap gap-2">
            <Chip href={library} label={copy.chips[0]} />
            <Chip href={throwIn ? pathForRoute(language, { name: 'zone', zone: 'high' }) : collections} label={copy.chips[1]} />
            <Chip href={premium} label={copy.chips[2]} />
            <Chip href={home} label={copy.chips[3]} />
          </ul>

          <p className="mt-6 text-sm text-muted">
            <a href={sibling} className="font-semibold text-accent-text underline underline-offset-4">
              {copy.suggestionSibling}
            </a>
          </p>
        </div>

        <div className="min-w-0">
          <PitchIllustration throwIn={throwIn} label={copy.illustrationLabel} />
        </div>
      </section>
    </SiteChrome>
  );
}

function Chip({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <a href={href} className="inline-flex min-h-10 items-center rounded-full border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface2">
        {label}
      </a>
    </li>
  );
}

/**
 * The pitch drawing from the artboards: a green field with the 404 mark, a few
 * players and a dashed pass. Decorative, so it is hidden from assistive tech and
 * the page keeps its meaning without it.
 */
function PitchIllustration({ throwIn, label }: { throwIn: boolean; label: string }) {
  return (
    <figure className="overflow-hidden rounded-xl bg-[#2D8A3E]">
      <svg viewBox="0 0 400 300" role="img" aria-label={label} className="block h-auto w-full">
        <defs>
          <pattern id="not-found-stripes" width="400" height="60" patternUnits="userSpaceOnUse">
            <rect width="400" height="30" fill="#2D8A3E" />
            <rect y="30" width="400" height="30" fill="#2A8038" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="url(#not-found-stripes)" />

        {throwIn ? (
          <>
            {/* Penalty area and the throw-in line from [T-404]. */}
            <rect x="40" y="40" width="150" height="110" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2" />
            <line x1="40" y1="20" x2="40" y2="280" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2" />
            <path d="M40 250 L300 60" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="8 7" strokeLinecap="round" />
            <circle cx="40" cy="250" r="11" fill="var(--color-accent)" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="150" cy="95" r="9" fill="#0B1220" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="205" cy="95" r="9" fill="#0B1220" stroke="#FFFFFF" strokeWidth="2" />
            <text x="300" y="70" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="800" fontFamily="Inter, sans-serif">AUT!</text>
          </>
        ) : (
          <>
            {/* Rondo grid and the pass from [R-404]. */}
            <rect x="120" y="60" width="160" height="160" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2" strokeDasharray="8 7" />
            <path d="M280 120 L360 70" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="8 7" strokeLinecap="round" />
            <circle cx="200" cy="60" r="11" fill="var(--color-accent)" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="120" cy="140" r="11" fill="var(--color-accent)" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="280" cy="140" r="11" fill="var(--color-accent)" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="200" cy="220" r="11" fill="var(--color-accent)" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="185" cy="130" r="9" fill="#0B1220" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="215" cy="160" r="9" fill="#0B1220" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="360" cy="70" r="9" fill="#FFFFFF" stroke="#0B1220" strokeWidth="2" />
          </>
        )}

        <text x="40" y="270" fill="#FFFFFF" fillOpacity="0.9" fontSize="72" fontWeight="800" fontFamily="Inter, sans-serif">404</text>
      </svg>
    </figure>
  );
}
