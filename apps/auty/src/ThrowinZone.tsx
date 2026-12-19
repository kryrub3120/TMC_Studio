import { useState } from 'react';
import { DrillCard, FilteredLibrary, SiteChrome, pathForRoute, useLibraryIndex, useLibraryQuery, type LibraryFilter, type SiteConfig, type SitePageProps } from '@tmc/site-kit';
import { Pitch, pitchZones, type PitchZone } from './ZoneMap';
import { homeCopy, kitCopy, throwinZoneCopy } from './site';

export function ThrowinZone({ site, language, data }: SitePageProps & { data: unknown }) {
  const zone = data as PitchZone;
  const copy = throwinZoneCopy[language];
  const home = homeCopy[language];
  const kit = kitCopy[language];
  const index = pitchZones.indexOf(zone);
  const title = copy.titles[index];
  const route = { name: 'zone', zone } as const;
  const path = pathForRoute(language, route);
  const zoneMap = `${pathForRoute(language, { name: 'home' })}#throwin-zones`;
  const [attempt, setAttempt] = useState(0);
  const state = useLibraryIndex(language, attempt);
  const { query } = useLibraryQuery();
  const onlySeveral = query.get('scope') === 'several';
  const labels = state.status === 'ready' ? state.index.labels : {};
  const drills = state.status === 'ready' ? state.index.drills.filter((drill) =>
    drill.zone === 'several' || (!onlySeveral && drill.zone === zone)) : [];
  const filters: LibraryFilter[] = [
    { key: 'side', label: copy.side, options: Object.entries(labels.side ?? {}),
      matches: (drill, value) => drill.side === value || drill.side === 'both' },
    { key: 'goal', label: copy.goal, options: Object.entries(labels.throwin_goal ?? {}),
      matches: (drill, value) => drill.goal === value || drill.extraGoals.includes(value) },
    { key: 'type', label: copy.type, options: Object.entries(labels.solution_type ?? {}), matches: (drill, value) => drill.type === value },
    { key: 'direction', label: copy.direction, options: Object.entries(labels.throw_direction ?? {}), matches: (drill, value) => drill.direction === value },
    { key: 'level', label: copy.level, options: Object.entries(labels.level ?? {}), matches: (drill, value) => drill.level === value },
    { key: 'age', label: copy.age, options: Object.entries(labels.age ?? {}), matches: (drill, value) => drill.ages.includes(value) },
    { key: 'access', label: copy.access, options: Object.entries(labels.access ?? { free: copy.free, premium: copy.premium }),
      matches: (drill, value) => drill.access === value },
  ];
  return (
    <SiteChrome site={site} language={language} route={route} libraryLinks={[
      { label: home.zones, href: zoneMap, current: true },
    ]}>
      <FilteredLibrary language={language} filters={filters} drills={drills} status={state.status}
        copy={{ ...copy, clear: home.clear, loading: home.loading, error: home.error, retry: home.retry, empty: home.noMatches, searchHint: home.search }}
        retry={() => setAttempt(attempt + 1)}
        searchText={(drill) => [drill.code, drill.title, drill.summary, labels.throwin_goal?.[drill.goal], labels.solution_type?.[drill.type]].join(' ')}
        renderIntro={(search) => <section className="throwin-hero border-b border-border">
          <div className="site-container py-5 sm:py-7">
            <nav aria-label={kit.navigation} className="mb-3 text-sm text-muted">
              <a href={zoneMap} className="underline">{home.zones}</a> / <span aria-current="page">{title}</span>
            </nav>
            <nav aria-label={home.zoneTitle} className="mb-4 flex flex-wrap gap-2">
              {pitchZones.map((item, position) => (
                <a key={item} href={pathForRoute(language, { name: 'zone', zone: item })}
                  aria-current={item === zone && !onlySeveral ? 'page' : undefined}
                  className="rounded-full border border-border bg-surface px-3 py-2 text-sm font-bold aria-[current=page]:bg-[#0B1220] aria-[current=page]:text-white">
                  {home.zoneNames[position]}
                </a>
              ))}
              <a href={onlySeveral ? path : `${path}?scope=several`} aria-current={onlySeveral ? 'true' : undefined}
                className="rounded-full border border-border bg-surface px-3 py-2 text-sm font-bold aria-[current=true]:bg-[#0B1220] aria-[current=true]:text-white">{home.several}</a>
            </nav>
            <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
              <div>
                <p className="text-sm font-bold text-accent-text">{home.zoneDescriptions[index]}</p>
                <h1 className="kit-display mt-1 text-4xl font-extrabold tracking-tight">{title}</h1>
                <p className="mt-2 text-muted">{copy.intros[index]}</p>
                <dl className="mt-4 grid gap-2 sm:grid-cols-3">
                  {copy.focus.map(([name, text]) => <div key={name} className="rounded-xl border border-border bg-surface p-3 text-sm">
                    <dt className="font-bold">{name}</dt><dd className="text-muted">{text}</dd>
                  </div>)}
                </dl>
              </div>
              <figure className="overflow-hidden rounded-2xl bg-[#0B1220]">
                <Pitch highlight={zone} />
                <figcaption className="flex flex-wrap justify-between gap-2 p-3 text-xs text-white">
                  <span>{home.direction}</span>{state.status === 'ready' && <span>{copy.results(drills.length)}</span>}
                </figcaption>
              </figure>
            </div>
            <div className="mt-4 max-w-md">{search}</div>
          </div>
        </section>}
        renderCard={(drill) => <DrillCard key={drill.code} title={drill.title} href={pathForRoute(language, { name: 'throwIn', slug: drill.slug })}
          savedDrill={{ id: drill.id, language }} zone={drill.zone === 'several' ? labels.zone?.several ?? home.several : drill.code}
          premiumLabel={drill.access === 'premium' ? copy.premium : undefined}
          diagram={drill.thumbnail ? <img src={drill.thumbnail} alt="" width={600} height={420} loading="lazy" /> : <Pitch highlight={zone} />}
          tags={[labels.solution_type?.[drill.type]].filter(Boolean)}
          facts={[
            labels.throwin_goal?.[drill.goal],
            drill.side ? labels.side?.[drill.side] : '',
            drill.direction ? labels.throw_direction?.[drill.direction] : '',
          ].filter(Boolean)} />}
      />
    </SiteChrome>
  );
}

export function zoneTranslation(language: keyof typeof throwinZoneCopy, zone: PitchZone) {
  const index = pitchZones.indexOf(zone);
  const copy = throwinZoneCopy[language];
  return { route: { name: 'zone', zone } as const, title: copy.titles[index], description: copy.intros[index],
    interactive: { name: 'zone', data: zone } };
}

export function withZonePages(site: SiteConfig): SiteConfig {
  return { ...site, interactivePages: { ...site.interactivePages, zone: ThrowinZone } };
}
