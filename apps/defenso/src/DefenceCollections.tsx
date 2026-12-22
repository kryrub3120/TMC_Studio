import { useEffect, useState } from 'react';
import { useSiteAuth, useLibraryIndex, Choice, ChoiceGroup, SiteChrome, pathForRoute, useLibraryQuery, type LibraryDrill, type SiteLanguage, type SitePageProps } from '@tmc/site-kit';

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
  collectionId?: string;
  summary: CollectionSummary;
  slugs: Partial<Record<SiteLanguage, string>>;
  items: { position: number; drill: LibraryDrill; why: string | null }[];
  ages: Record<string, string>;
}

const list = { name: 'collections' } as const;

const defenceCollectionCopy = {
  en: {
    title: 'Defence collections for a full training block',
    intro: 'Find defending drills in a planned sequence so you can build your next training block.',
    comingSoon: 'Coming soon',
    collections: 'Collections', all: 'All', free: 'Free', premium: 'Premium', age: 'Age', access: 'Access',
    featured: 'Featured collection', open: 'Open collection',
    empty: 'No collections match your filters.', noItems: 'The defending drills in this collection will appear after publication.',
    why: 'Why it’s here', plan: 'Make a training plan from this',
    guide: 'How to use the collection',
    guideItems: ['Follow the order of the drills.', 'Repeat a drill when the group needs more practice before progressing.'],
    locked: 'Unlock with Defensopedia Premium or TMC Pass',
    collectionsCount: (count: number) => `${count} ${count === 1 ? 'collection' : 'collections'}`,
    count: (count: number) => `${count} ${count === 1 ? 'drill' : 'drills'}`,
  },
  pl: {
    title: 'Kolekcje ćwiczeń obronnych na cały blok treningowy',
    intro: 'Wybierz serię ćwiczeń obronnych z ustaloną kolejnością i ułóż z niej następny blok treningowy.',
    comingSoon: 'Wkrótce',
    collections: 'Kolekcje', all: 'Wszystkie', free: 'Darmowe', premium: 'Premium', age: 'Wiek', access: 'Dostęp',
    featured: 'Polecana kolekcja', open: 'Otwórz kolekcję',
    empty: 'Brak kolekcji pasujących do filtrów.', noItems: 'Ćwiczenia z tej kolekcji pojawią się po publikacji.',
    why: 'Dlaczego tutaj', plan: 'Zrób z tego plan treningu',
    guide: 'Jak używać kolekcji',
    guideItems: ['Wykonuj ćwiczenia w podanej kolejności.', 'Powtórz ćwiczenie, jeśli grupa potrzebuje więcej czasu przed przejściem dalej.'],
    locked: 'Odblokuj kolekcję z Defensopedia Premium lub TMC Pass',
    collectionsCount: (count: number) => `${count} ${({ one: 'kolekcja', few: 'kolekcje' } as Record<string, string>)[new Intl.PluralRules('pl').select(count)] ?? 'kolekcji'}`,
    count: (count: number) => `${count} ${({ one: 'ćwiczenie', few: 'ćwiczenia' } as Record<string, string>)[new Intl.PluralRules('pl').select(count)] ?? 'ćwiczeń'}`,
  },
  es: {
    title: 'Colecciones de ejercicios defensivos para un bloque de entrenamiento',
    intro: 'Elige una serie de ejercicios defensivos en orden para preparar tu próximo bloque de entrenamiento.',
    comingSoon: 'Próximamente',
    collections: 'Colecciones', all: 'Todas', free: 'Gratis', premium: 'Premium', age: 'Edad', access: 'Acceso',
    featured: 'Colección destacada', open: 'Abrir colección',
    empty: 'Ninguna colección coincide con los filtros.', noItems: 'Los ejercicios de esta colección aparecerán tras su publicación.',
    why: 'Por qué está aquí', plan: 'Crea un plan de entrenamiento con esta',
    guide: 'Cómo usar la colección',
    guideItems: ['Sigue el orden de los ejercicios.', 'Repite un ejercicio si el grupo necesita más práctica antes de avanzar.'],
    locked: 'Desbloquea la colección con Defensopedia Premium o TMC Pass',
    collectionsCount: (count: number) => `${count} ${count === 1 ? 'colección' : 'colecciones'}`,
    count: (count: number) => `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`,
  },
} as const;

function Cover({ cover, dark }: { cover: string | null; dark?: boolean }) {
  return cover
    ? <img src={cover} alt="" width={600} height={300} loading="lazy" className="h-full w-full object-cover" />
    : <div aria-hidden="true" className={`collection-cover grid h-full min-h-28 place-items-center ${dark ? 'bg-[#152034] text-[var(--site-accent-on-dark)]' : 'bg-[var(--site-accent-soft)] text-accent-text'}`}>
      <span className="collection-mark relative block h-20 w-20 rounded-full border border-current" />
    </div>;
}

export function DefenceCollections({ site, language, data }: SitePageProps & { data: unknown }) {
  const { entries, ages } = data as CollectionListData;
  const copy = defenceCollectionCopy[language];
  const navigation = site.copy[language].nav.navigation;
  const { query, write } = useLibraryQuery();
  if (!entries.length) {
    return (
      <SiteChrome site={site} language={language} route={list}>
        <section className="site-container py-12">
          <h1 className="kit-display text-4xl font-extrabold">{copy.collections}</h1>
          <p className="mt-3 text-lg text-muted">{copy.comingSoon}</p>
        </section>
      </SiteChrome>
    );
  }
  const access = query.get('access') ?? '';
  const age = query.get('age') ?? '';
  const results = entries.filter((entry) => (!access || entry.access === access) && (!age || entry.ages.includes(age)));
  const featured = results.find((entry) => entry.featured);
  const ageLabels = (keys: string[]) => keys.map((key) => ages[key]).filter(Boolean).join(' · ');
  const path = (slug: string) => pathForRoute(language, { name: 'collection', slug });
  return (
    <SiteChrome site={site} language={language} route={list}>
      <div className="defence-hero">
        <div className="site-container py-7">
          <nav aria-label={navigation} className="mb-3 text-sm text-muted">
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
              <p className="mt-2 text-sm text-slate-300">{[featured.count ? copy.count(featured.count) : null, ageLabels(featured.ages)].filter(Boolean).join(' · ')}</p>
              <a className="kit-button kit-button-brand mt-4" href={path(featured.slug)}>{copy.open}</a>
            </div>
            <Cover cover={featured.cover} dark />
          </section>}
        </div>
      </div>
      <section className="site-container pb-12">
        <h2 className="mb-4 text-xl font-extrabold" aria-live="polite">{copy.collectionsCount(results.length)}</h2>
        {results.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.filter(entry => entry !== featured).map((entry) => <article key={entry.slug} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface">
            <a href={path(entry.slug)} className="block h-full focus-visible:-outline-offset-4">
              <div className="relative aspect-[5/2] min-h-28 overflow-hidden">
                <Cover cover={entry.cover} dark={entry.access === 'premium'} />
                <span className="absolute left-3 top-3 rounded-md bg-[#0B1220] px-2 py-1 text-xs font-bold text-white">{copy[entry.access]}</span>
              </div>
              <div className="p-4">
                <h3 className="break-words font-extrabold">{entry.title}</h3>
                <p className="mt-2 text-sm text-muted">{entry.intro}</p>
                <p className="mt-2 text-xs text-muted">{[entry.count ? copy.count(entry.count) : null, ageLabels(entry.ages)].filter(Boolean).join(' · ')}</p>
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
  return <a className="kit-button kit-button-brand" href={href}>{defenceCollectionCopy[language].plan}</a>;
}

// The static page never embeds Premium items. Supabase authorizes this read
// for the current user, including subscribers with a Pass.
function useCollectionItems(collection: CollectionData, language: SiteLanguage) {
  const { client, session } = useSiteAuth();
  const state = useLibraryIndex(language, 0);
  const { collectionId, summary } = collection;
  const [loaded, setLoaded] = useState<{ key: string; items: CollectionData['items'] }>();
  const key = session && collectionId ? [session.user.id, collectionId, language].join('/') : null;
  useEffect(() => {
    setLoaded(undefined);
    if (!client || !key || !collectionId || state.status !== 'ready' || summary.access !== 'premium') return;
    let disposed = false;
    const drills = new Map(state.index.drills.map(drill => [drill.id, drill]));
    void client.from('collection_items').select('position,drill_id,why')
      .eq('collection_id', collectionId).order('position').then(({ data, error }) => {
        if (disposed || error) return;
        const items = (data ?? []).flatMap(row => {
          const drill = drills.get(row.drill_id);
          const why = row.why?.[language];
          return drill ? [{ drill, position: row.position, why: typeof why === 'string' ? why : null }] : [];
        });
        setLoaded({ key, items });
      });
    return () => { disposed = true; };
  }, [client, key, collectionId, state, summary.access, language]);
  if (summary.access === 'free') return collection.items;
  return loaded?.key === key && loaded.items.length ? loaded.items : null;
}

export function DefenceCollection({ site, language, data }: SitePageProps & { data: unknown }) {
  const collection = data as CollectionData;
  const { summary, slugs, ages } = collection;
  const unlocked = useCollectionItems(collection, language);
  const items = unlocked ?? [];
  const copy = defenceCollectionCopy[language];
  const navigation = site.copy[language].nav.navigation;
  const route = { name: 'collection', slug: summary.slug } as const;
  const index = pathForRoute(language, list);
  const accessible = unlocked !== null;
  return (
    <SiteChrome site={site} language={language} route={route} languages={Object.fromEntries(Object.entries(slugs).map(([locale, slug]) => [
      locale, pathForRoute(locale as SiteLanguage, { name: 'collection', slug }),
    ]))}>
      <section className="bg-[#0B1220] text-white">
        <div className="site-container py-8">
          <nav aria-label={navigation} className="mb-3 text-sm text-slate-300">
            <a className="underline" href={index}>{copy.collections}</a> / <span aria-current="page">{summary.title}</span>
          </nav>
          <div className="grid gap-5 md:grid-cols-[3fr_1fr] md:items-end">
            <div>
              <p className="text-sm font-bold text-[var(--site-accent-on-dark)]">{[copy[summary.access], ...summary.ages.map((age) => ages[age]).filter(Boolean)].join(' · ')}</p>
              <h1 className="kit-display mt-2 text-4xl font-extrabold tracking-tight md:text-5xl">{summary.title}</h1>
              <p className="mt-3 max-w-prose text-lg text-slate-200">{summary.intro}</p>
              <p className="mt-3 text-sm text-slate-300">{summary.count || items.length ? copy.count(summary.count || items.length) : null}</p>
            </div>
            {accessible && <PlanButton language={language} items={items} />}
          </div>
        </div>
      </section>
      <section className="bg-surface">
        <div className="site-container grid items-start gap-6 py-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {accessible ? <>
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
                    <h2 className="mt-1 break-words font-extrabold"><a className="hover:underline" href={pathForRoute(language, { name: 'defenceDrill', slug: drill.slug })}>{drill.title}</a></h2>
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
  const copy = defenceCollectionCopy[language];
  return { route: list, title: copy.title, description: copy.intro,
    interactive: { name: 'collections', data: { entries: [], ages: {} } } };
}
