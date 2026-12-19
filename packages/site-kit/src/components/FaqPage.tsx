import type { FaqCopy, SiteConfig, SiteLanguage } from '../types';
import { SiteChrome } from './SiteChrome';
import { SiteIcon } from './SiteIcon';

interface FaqProps {
  site: SiteConfig;
  language: SiteLanguage;
}

/** Plain FAQ text that the prerender also turns into FAQPage structured data. */
export function faqEntries(copy: FaqCopy): { question: string; answer: string }[] {
  return copy.sections.flatMap((section) => section.items);
}

/**
 * Body of the FAQ page: grouped questions as `<details>`, so it works as static HTML
 * with no script. Sites with their own frame (the store) wrap it themselves.
 */
export function FaqContent({ site, language }: FaqProps) {
  const copy = site.copy[language].faq;
  if (!copy) return null;
  const [before, after = ''] = copy.contactBody.split('{email}');
  return (
    <div className="kit-faq">
      <section className="bg-[linear-gradient(var(--site-accent-soft),var(--color-bg))]">
        <div className="site-container pb-6 pt-9 md:pt-14">
          <h1 className="max-w-3xl text-balance text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">{copy.title}</h1>
          <p className="mt-3 max-w-2xl text-base text-muted md:text-lg">{copy.body}</p>
          <nav aria-label={copy.title} className="mt-5 flex flex-wrap gap-2">
            {copy.sections.map((section, index) => (
              <a key={section.title} href={`#faq-${index + 1}`}
                className="rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-semibold">
                {section.title}
              </a>
            ))}
          </nav>
        </div>
      </section>
      <div className="site-container pb-12">
        {copy.sections.map((section, index) => (
          <section key={section.title} aria-labelledby={`faq-${index + 1}`} className="mt-8">
            <h2 id={`faq-${index + 1}`} className="text-2xl font-extrabold tracking-tight">{section.title}</h2>
            <div className="mt-4 divide-y divide-border rounded-xl border border-border bg-surface">
              {section.items.map((item) => (
                <details key={item.question} className="group p-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span className="text-muted group-open:rotate-180"><SiteIcon name="chevron" /></span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <aside className="mt-10 rounded-2xl border border-[var(--site-accent-soft-border)] bg-[var(--site-accent-soft)] p-6">
          <h2 className="text-xl font-bold">{copy.contactTitle}</h2>
          <p className="mt-1 text-muted">
            {before}<a className="font-semibold text-accent-text underline underline-offset-4" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>{after}
          </p>
        </aside>
      </div>
    </div>
  );
}

/** FAQ page (`/faq/`) in the shared site frame. */
export function FaqPage({ site, language }: FaqProps) {
  return (
    <SiteChrome site={site} language={language} route={{ name: 'faq' }}>
      <FaqContent site={site} language={language} />
    </SiteChrome>
  );
}
