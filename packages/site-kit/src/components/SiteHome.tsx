import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from '../types';
import { pathForLanguage, tmcStudioUrl } from '../routes';

const LANGUAGE_NAMES: Record<SiteLanguage, string> = {
  en: 'English',
  pl: 'Polski',
  es: 'Español',
};

interface SiteHomeProps {
  site: SiteConfig;
  language: SiteLanguage;
}

/** Home page of a content site: header, hero, features, status, TMC Studio call to action, footer. */
export function SiteHome({ site, language }: SiteHomeProps) {
  const copy = site.copy[language];

  return (
    <div className="min-h-screen bg-bg text-text font-sans antialiased">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <a
            href={pathForLanguage(language)}
            aria-label={site.name}
            className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight"
          >
            <img src={site.logoMark} alt="" width={32} height={32} className="h-8 w-8" />
            <span aria-hidden="true">
              {site.wordmark[0]}
              <span className="text-accent-text">{site.wordmark[1]}</span>
            </span>
          </a>
          <nav aria-label={copy.languageLabel} className="flex gap-3 text-sm">
            {SITE_LANGUAGES.map((code) => (
              <a
                key={code}
                href={pathForLanguage(code)}
                hrefLang={code}
                lang={code}
                aria-current={code === language ? 'page' : undefined}
                className={code === language ? 'font-semibold text-text' : 'text-muted hover:text-text'}
              >
                {LANGUAGE_NAMES[code]}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-6 pb-12 pt-16">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted">{copy.tagline}</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">{copy.heroTitle}</h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">{copy.heroBody}</p>
        </section>

        <section aria-labelledby="features" className="mx-auto max-w-5xl px-6 pb-12">
          <h2 id="features" className="text-2xl font-semibold">{copy.featuresTitle}</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {copy.features.map((feature) => (
              <li key={feature.title} className="rounded-lg border border-border bg-surface p-5">
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted">{feature.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="status" className="mx-auto max-w-5xl px-6 pb-12">
          <div className="rounded-lg border border-border bg-surface2 p-6">
            <h2 id="status" className="text-xl font-semibold">{copy.statusTitle}</h2>
            <p className="mt-2 text-muted">{copy.statusBody}</p>
          </div>
        </section>

        <section aria-label="TMC Studio" className="mx-auto max-w-5xl px-6 pb-16">
          <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-text">{copy.tmcCtaBody}</p>
            <a
              href={tmcStudioUrl(site, language)}
              className="inline-flex shrink-0 items-center rounded-md bg-tmc px-4 py-2 font-semibold text-[#0B1220] hover:opacity-90"
            >
              {copy.tmcCtaButton}
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-6 py-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>
            <a href={tmcStudioUrl(site, language)} className="underline hover:text-text">{copy.footerFamily}</a>
          </p>
          <p>
            {copy.footerContact}{' '}
            <a href={`mailto:${site.contactEmail}`} className="underline hover:text-text">{site.contactEmail}</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
