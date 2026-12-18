import { useState } from 'react';
import { DrillCard, FilteredLibrary, SiteChrome, pathForRoute, useLibraryIndex, type LibraryFilter, type SitePageProps } from '@tmc/site-kit';
import { homeCopy, kitCopy, rondoLibraryCopy } from './site';

const route = { name: 'rondos' } as const;

export function playerFilterCode(value: string) {
  return value === '13+' ? '13_up' : value.replace('-', '_');
}

export function matchesPlayers(players: number | null, filter: string) {
  if (!filter) return true;
  if (players == null) return false;
  const code = playerFilterCode(filter);
  if (code === '13_up') return players >= 13;
  const [min, max = min] = code.split('_').map(Number);
  return players >= min && players <= max;
}

export function RondoLibrary({ site, language }: SitePageProps) {
  const copy = rondoLibraryCopy[language];
  const home = homeCopy[language];
  const kit = kitCopy[language];
  const [attempt, setAttempt] = useState(0);
  const state = useLibraryIndex(language, attempt);
  const terms = state.status === 'ready' ? state.index.labels : {};
  const filters: LibraryFilter[] = [
    { key: 'players', label: copy.players, options: Object.entries(terms.players ?? {
      '4_6': '4–6', '7_9': '7–9', '10_12': '10–12', '13_up': copy.morePlayers,
    }), matches: (drill, value) => matchesPlayers(drill.players, value), normalize: playerFilterCode },
    { key: 'age', label: copy.age, options: Object.entries(terms.age ?? {}), matches: (drill, value) => drill.ages.includes(value) },
    { key: 'goal', label: copy.goal, options: Object.entries(terms.rondo_goal ?? {}), matches: (drill, value) => drill.goal === value || drill.extraGoals.includes(value) },
    { key: 'type', label: copy.type, options: Object.entries(terms.rondo_type ?? {}), matches: (drill, value) => drill.type === value },
    { key: 'level', label: copy.level, options: Object.entries(terms.level ?? {}), matches: (drill, value) => drill.level === value },
    { key: 'positional', label: copy.positional, options: Object.entries(terms.positional ?? {}),
      matches: (drill, value) => (drill.positional ?? 'unspecified') === value || (drill.positional === 'both' && ['positional', 'non_positional'].includes(value)) },
    { key: 'access', label: copy.access, options: Object.entries(terms.access ?? { free: copy.free, premium: copy.premium }), matches: (drill, value) => drill.access === value },
  ];
  return (
    <SiteChrome site={site} language={language} route={route} libraryLinks={[
      { label: copy.title, href: pathForRoute(language, route), current: true },
      { label: kit.browse, href: pathForRoute(language, { name: 'collections' }) },
    ]}>
      <FilteredLibrary language={language} filters={filters} copy={{ ...copy, loading: home.loading, error: home.error, retry: home.retry }}
        drills={state.status === 'ready' ? state.index.drills : []} status={state.status} retry={() => setAttempt(attempt + 1)}
        searchText={(drill) => [drill.title, drill.format, drill.summary, terms.rondo_goal?.[drill.goal], terms.rondo_type?.[drill.type]].join(' ')}
        renderIntro={(search) => <section className="border-b border-border bg-surface2">
          <div className="site-container py-7">
            <nav aria-label={kit.navigation} className="mb-2 text-sm text-muted">
              <a href={pathForRoute(language, { name: 'home' })} className="underline">{site.name}</a> / <span aria-current="page">{copy.title}</span>
            </nav>
            <div className="grid items-end gap-4 md:grid-cols-[3fr_2fr]">
              <div>
                <h1 className="kit-display text-4xl font-extrabold tracking-tight">{copy.title}</h1>
                <p className="mt-2 max-w-prose text-muted">{copy.intro}</p>
              </div>
              {search}
            </div>
          </div>
        </section>}
        renderCard={(drill) => <DrillCard key={drill.code} title={drill.title} href={pathForRoute(language, { name: 'rondo', slug: drill.slug })}
          savedDrill={{ id: drill.id, language }} zone={drill.format} premiumLabel={drill.access === 'premium' ? copy.premium : undefined}
          diagram={drill.thumbnail ? <img src={drill.thumbnail} alt="" width={600} height={420} loading="lazy" /> : undefined}
          tags={[terms.rondo_type?.[drill.type], terms.rondo_goal?.[drill.goal]].filter(Boolean)}
          facts={[
            drill.players ? `${drill.players} ${home.playerFact}` : '',
            drill.ages.map((age) => terms.age?.[age]).filter(Boolean).join(' · '),
            drill.level ? terms.level?.[drill.level] : '',
          ].filter(Boolean)} />}
      />
    </SiteChrome>
  );
}

export function rondoLibraryTranslation(language: keyof typeof rondoLibraryCopy) {
  const { title, intro } = rondoLibraryCopy[language];
  return { route, title, description: intro, interactive: { name: 'library', data: null } };
}
