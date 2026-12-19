import { Choice, ChoiceGroup, SiteChrome, pathForRoute, useLibraryQuery, type LibraryDrill, type SiteLanguage, type SitePageProps } from '@tmc/site-kit';
import { kitCopy, rondoCollectionCopy, rondoLibraryCopy } from './site';

interface CollectionSummary {
  slug: string;
  title: string;
  intro: string;
  access: 'free' | 'premium';
  ages: string[];
  featured: boolean;
  cover: string | null;
  count: number;
}

interface CollectionListData {
  entries: CollectionSummary[];
  ages: Record<string, string>;
}

interface CollectionData {
  summary: CollectionSummary;
  slugs: Partial<Record<SiteLanguage, string>>;
  items: { position: number; drill: LibraryDrill; why: string | null }[];
  ages: Record<string, string>;
}

const list = { name: 'collections' } as const;

function Cover({ cover, dark }: { cover: string | null; dark?: boolean }) {
  return cover
    ? <img src={cover} alt="" width={600} height={300} loading="lazy" className="h-full w-full object-cover" />
    : <div aria-hidden="true" className={`collection-cover grid h-full min-h-28 place-items-center ${dark ? 'bg-[#152034] text-[var(--site-accent-on-dark)]' : 'bg-[var(--site-accent-soft)] text-accent-text'}`}>
      <span className="collection-mark relative block h-20 w-20 rounded-full border border-current" />
    </div>;
}

export function RondoCollections({ site, language, data }: SitePageProps & { data: unknown }) {
  const { entries, ages } = data as CollectionListData;
  const copy = rondoCollectionCopy[language];
  const kit = kitCopy[language];
  const { query, write } = useLibraryQuery();
  const access = query.get('access') ?? '';
  const age = query.get('age') ?? '';
  const results = entries.filter((entry) => (!access || entry.access === access) && (!age || entry.ages.includes(age)));
  const featured = results.find((entry) => entry.featured);
  const ageLabels = (keys: string[]) => keys.map((key) => ages[key]).filter(Boolean).join(' · ');
  const path = (slug: string) => pathForRoute(language, { name: 'collection', slug });
  return (
    <SiteChrome site={site} language={language} route={list} libraryLinks={[
      { label: rondoLibraryCopy[language].title, href: pathForRoute(language, { name: 'rondos' }) },
      { label: copy.collections, href: pathForRoute(language, list), current: true },
    ]}>
      <div className="rondo-hero">
        <div className="site-container py-7">
          <nav aria-label={kit.navigation} className="mb-3 text-sm text-muted">
            <a className="underline" href={pathForRoute(language, { name: 'home' })}>{site.name}</a> / <span aria-current="page">{copy.collections}</span>
          </nav>
          <h1 className="kit-display max-w-3xl text-4xl font-extrabold tracking-tight md:text-5xl">{copy.title}</h1>
          <p className="mt-3 max-w-prose text-lg text-muted">{copy.intro}</p>
          <div className="mt-4 flex flex-wrap justify-between gap-3">
            <ChoiceGroup label={copy.access}>
              {([['', copy.all], ['free', copy.free], ['premium', copy.premium]] as const).map(([code, label]) => (
                <Choice key={code} selected={access === code} onClick={() => write({ access: code })}>{label}</Choice>
              ))}
            </ChoiceGroup>
            {Object.keys(ages).length > 0 && <ChoiceGroup label={copy.age}>
              {Object.entries(ages).map(([code, label]) => (
                <Choice key={code} selected={age === code} onClick={() => write({ age: age === code ? '' : code })}>{label}</Choice>
              ))}
            </ChoiceGroup>}
          </div>
          {featured && <section className="mt-6 grid overflow-hidden rounded-3xl bg-[#0B1220] text-white md:grid-cols-2">
            <div className="p-6 md:p-8">
              <p className="text-sm font-bold text-[var(--site-accent-on-dark)]">{copy.featured} · {copy[featured.access]}</p>
              <h2 className="mt-2 text-2xl font-extrabold">{featured.title}</h2>
              <p className="mt-2 text-slate-200">{featured.intro}</p>
              <p className="mt-2 text-sm text-slate-300">{[copy.count(featured.count), ageLabels(featured.ages)].filter(Boolean).join(' · ')}</p>
              <a className="kit-button kit-button-brand mt-4" href={path(featured.slug)}>{copy.open}</a>
            </div>
            <Cover cover={featured.cover} dark />
          </section>}
        </div>
      </div>
      <section className="site-container pb-12">
        <h2 className="mb-4 text-xl font-extrabold" aria-live="polite">{copy.collectionsCount(results.length)}</h2>
        {results.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((entry) => <article key={entry.slug} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface">
            <a href={path(entry.slug)} className="block h-full focus-visible:-outline-offset-4">
              <div className="relative aspect-[5/2] min-h-28 overflow-hidden">
                <Cover cover={entry.cover} dark={entry.access === 'premium'} />
                <span className="absolute left-3 top-3 rounded-md bg-[#0B1220] px-2 py-1 text-xs font-bold text-white">{copy[entry.access]}</span>
              </div>
              <div className="p-4">
                <h3 className="break-words font-extrabold">{entry.title}</h3>
                <p className="mt-2 text-sm text-muted">{entry.intro}</p>
                <p className="mt-2 text-xs text-muted">{[copy.count(entry.count), ageLabels(entry.ages)].filter(Boolean).join(' · ')}</p>
              </div>
            </a>
          </article>)}
        </div> : <p className="rounded-2xl border border-border bg-surface2 p-5 text-muted">{copy.empty}</p>}
      </section>
    </SiteChrome>
  );
}

function PlanButton({ language, items }: { language: SiteLanguage; items: CollectionData['items'] }) {
  if (!items.length) return null;
  const ids = [...items].sort((a, b) => a.position - b.position)
    .map(({ drill }) => encodeURIComponent(drill.id)).join(',');
  const href = `${pathForRoute(language, { name: 'trainingPlan', id: 'new' })}?drills=${ids}`;
  return <a className="kit-button kit-button-brand" href={href}>{rondoCollectionCopy[language].plan}</a>;
}

export function RondoCollection({ site, language, data }: SitePageProps & { data: unknown }) {
  const { summary, slugs, items, ages } = data as CollectionData;
  const copy = rondoCollectionCopy[language];
  const kit = kitCopy[language];
  const route = { name: 'collection', slug: summary.slug } as const;
  const index = pathForRoute(language, list);
  const isFree = summary.access === 'free';
  return (
    <SiteChrome site={site} language={language} route={route} libraryLinks={[
      { label: rondoLibraryCopy[language].title, href: pathForRoute(language, { name: 'rondos' }) },
      { label: copy.collections, href: index, current: true },
    ]} languages={Object.fromEntries(Object.entries(slugs).map(([locale, slug]) => [
      locale, pathForRoute(locale as SiteLanguage, { name: 'collection', slug }),
    ]))}>
      <section className="bg-[#0B1220] text-white">
        <div className="site-container py-8">
          <nav aria-label={kit.navigation} className="mb-3 text-sm text-slate-300">
            <a className="underline" href={index}>{copy.collections}</a> / <span aria-current="page">{summary.title}</span>
          </nav>
          <div className="grid gap-5 md:grid-cols-[3fr_1fr] md:items-end">
            <div>
              <p className="text-sm font-bold text-[var(--site-accent-on-dark)]">{[copy[summary.access], ...summary.ages.map((age) => ages[age]).filter(Boolean)].join(' · ')}</p>
              <h1 className="kit-display mt-2 text-4xl font-extrabold tracking-tight md:text-5xl">{summary.title}</h1>
              <p className="mt-3 max-w-prose text-lg text-slate-200">{summary.intro}</p>
              <p className="mt-3 text-sm text-slate-300">{copy.count(summary.count)}</p>
            </div>
            {isFree && <PlanButton language={language} items={items} />}
          </div>
        </div>
      </section>
      <section className="bg-surface">
        <div className="site-container grid items-start gap-6 py-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {isFree ? <>
            {items.length > 0 ? <ol className="space-y-4">
              {items.map(({ position, drill, why }) => <li key={drill.code} value={position} className="flex min-w-0 items-start gap-3">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0B1220] font-extrabold text-white">{position}</span>
                <article className="grid min-w-0 flex-1 overflow-hidden rounded-2xl border border-border bg-surface sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                  <div className="aspect-[10/7] overflow-hidden sm:aspect-auto">
                    <Cover cover={drill.thumbnail} />
                  </div>
                  <div className="min-w-0 p-4">
                    <p className="break-words text-xs font-semibold text-muted">
                      {[drill.format, drill.area, drill.access === 'premium' ? copy.premium : ''].filter(Boolean).join(' · ')}
                    </p>
                    <h2 className="mt-1 break-words font-extrabold"><a className="hover:underline" href={pathForRoute(language, { name: 'rondo', slug: drill.slug })}>{drill.title}</a></h2>
                    {why && <p className="mt-2 text-sm text-muted"><strong className="text-text">{copy.why}</strong> {why}</p>}
                  </div>
                </article>
              </li>)}
            </ol> : <p className="rounded-xl border border-border p-4 text-muted">{copy.noItems}</p>}
            <aside className="rounded-2xl bg-[var(--site-accent-soft)] p-5">
              <h2 className="font-extrabold">{copy.guide}</h2>
              <ul className="mt-2 list-disc space-y-2 pl-4 text-sm text-muted">{copy.guideItems.map((item) => <li key={item}>{item}</li>)}</ul>
            </aside>
          </> : <aside className="rounded-2xl bg-[#0B1220] p-6 text-white">
            <h2 className="text-xl font-extrabold">{copy.locked}</h2>
            <a className="kit-button kit-button-brand mt-4" href={pathForRoute(language, { name: 'premium' })}>{site.copy[language].nav.seePremium}</a>
          </aside>}
        </div>
      </section>
    </SiteChrome>
  );
}

export function collectionsTranslation(language: SiteLanguage) {
  const copy = rondoCollectionCopy[language];
  return { route: list, title: copy.title, description: copy.intro,
    interactive: { name: 'collections', data: { entries: [], ages: {} } } };
}
