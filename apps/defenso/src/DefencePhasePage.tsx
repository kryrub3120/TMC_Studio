import { useEffect, useRef, useState } from 'react';
import {
  DrillCard, FilteredLibrary, SiteChrome, pathForRoute, useLibraryIndex,
  type DefencePhase, type LibraryFilter, type SiteLanguage, type SitePageProps,
} from '@tmc/site-kit';
import { DefencePitch } from './PhaseMap';
import { phaseCopy, phases } from './phases';
import { homeCopy, phasePageCopy } from './site';

export function DefencePhasePage({ site, language, data }: SitePageProps & { data: unknown }) {
  const phase = data as DefencePhase;
  const copy = phasePageCopy[language];
  const home = homeCopy[language];
  const text = phaseCopy[language][phase];
  const route = { name: 'phase', phase } as const;
  const index = phases.indexOf(phase);
  const pills = useRef<HTMLElement>(null);
  // On a phone the sections are one scrolling row; start it at the open one.
  useEffect(() => {
    const row = pills.current;
    const current = row?.querySelector<HTMLElement>('[aria-current]');
    if (row && current) row.scrollLeft = current.offsetLeft - row.offsetLeft - 16;
  }, [phase]);
  const [attempt, setAttempt] = useState(0);
  const state = useLibraryIndex(language, attempt);
  const labels = state.status === 'ready' ? state.index.labels : {};
  const drills = state.status === 'ready' ? state.index.drills.filter((drill) => drill.phase === phase) : [];
  const formats = [...new Set(drills.flatMap(({ format }) => format ? [format] : []))]
    .sort((a, b) => a.localeCompare(b, language, { numeric: true }));
  const allFilters: LibraryFilter[] = [
    { key: 'unit', label: home.unit, options: Object.entries(labels.defence_unit ?? {}), matches: (drill, value) => drill.type === value },
    { key: 'goal', label: home.goal, options: Object.entries(labels.defence_goal ?? {}),
      matches: (drill, value) => drill.goal === value || drill.extraGoals.includes(value) },
    { key: 'format', label: copy.format, options: formats.map((format) => [format, format]), matches: (drill, value) => drill.format === value },
    { key: 'level', label: copy.level, options: Object.entries(labels.level ?? {}), matches: (drill, value) => drill.level === value },
    { key: 'age', label: copy.age, options: Object.entries(labels.age ?? {}), matches: (drill, value) => drill.ages.includes(value) },
    { key: 'access', label: copy.access, options: Object.entries(labels.access ?? {}), matches: (drill, value) => drill.access === value },
  ];
  /** A filter without a drill behind it only makes the list longer. */
  const filters = allFilters
    .map((filter) => ({ ...filter, options: filter.options.filter(([value]) => drills.some((drill) => filter.matches(drill, value))) }))
    .filter(({ options }) => options.length > 0);
  const neighbour = (step: 1 | -1) => {
    const target = phases[index + step];
    return target && (
      <a className="kit-button kit-button-outline" rel={step === 1 ? 'next' : 'prev'} href={pathForRoute(language, { name: 'phase', phase: target })}>
        {step === -1 && <span aria-hidden="true">‹ </span>}{phaseCopy[language][target].name}{step === 1 && <span aria-hidden="true"> ›</span>}
      </a>
    );
  };
  return (
    <SiteChrome site={site} language={language} route={route}>
      <FilteredLibrary language={language} filters={filters} drills={drills} status={state.status}
        copy={{ ...copy, results: home.drillCount, clear: home.clear, loading: home.loading, error: home.error, retry: home.retry,
          empty: state.status === 'ready' && drills.length === 0 ? copy.emptyPhase : home.noMatches, search: home.search, searchHint: home.searchHint }}
        retry={() => setAttempt(attempt + 1)}
        searchText={(drill) => [drill.code, drill.title, drill.summary, labels.defence_goal?.[drill.goal], labels.defence_unit?.[drill.type]].join(' ')}
        renderIntro={(search) => <section className="defence-hero border-b border-border">
          <div className="site-container py-5 sm:py-7">
            <nav aria-label={site.copy[language].nav.navigation} className="mb-3 text-sm text-muted">
              <a href={`${pathForRoute(language, { name: 'home' })}#phases`} className="underline">{home.phases}</a> / <span aria-current="page">{text.name}</span>
            </nav>
            <nav aria-label={home.phasesTitle} ref={pills} className="defence-pills mb-5 flex gap-2 overflow-x-auto sm:flex-wrap">
              {phases.map((item, position) => (
                <a key={item} href={pathForRoute(language, { name: 'phase', phase: item })} aria-current={item === phase ? 'page' : undefined}
                  className="shrink-0 rounded-full border border-border bg-surface px-3 py-2 text-sm font-bold aria-[current=page]:bg-[#0B1220] aria-[current=page]:text-white">
                  {position + 1}. {phaseCopy[language][item].name}
                </a>
              ))}
            </nav>
            <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
              <div>
                <p className="text-sm font-bold text-accent-text">{text.short}</p>
                <h1 className="kit-display mt-1 text-4xl font-extrabold tracking-tight">{text.title}</h1>
                <p className="mt-2 text-muted sm:text-lg">{text.intro}</p>
                <div className="mt-4 max-w-md">{search}</div>
              </div>
              <figure className="overflow-hidden rounded-2xl bg-[#0B1220]">
                <DefencePitch phase={phase} />
                <figcaption className="p-3 text-xs text-white">{home.direction}</figcaption>
              </figure>
            </div>
          </div>
        </section>}
        renderCard={(drill) => <DrillCard key={drill.code} title={drill.title} href={pathForRoute(language, { name: 'defenceDrill', slug: drill.slug })}
          savedDrill={{ id: drill.id, language }} zone={drill.code}
          premiumLabel={drill.access === 'premium' ? home.premium : undefined}
          diagram={drill.thumbnail ? <img src={drill.thumbnail} alt="" width={600} height={420} loading="lazy" /> : <DefencePitch phase={phase} />}
          tags={[labels.defence_goal?.[drill.goal]].filter(Boolean)}
          facts={[labels.defence_unit?.[drill.type], drill.format, drill.players ? home.players(drill.players) : '']
            .filter((fact): fact is string => Boolean(fact))} />}
      />
      <nav aria-label={copy.otherPhases} className="site-container flex flex-wrap justify-between gap-3 pb-10">
        {neighbour(-1) ?? <span />}{neighbour(1)}
      </nav>
    </SiteChrome>
  );
}

export function phaseTranslation(language: SiteLanguage, phase: DefencePhase) {
  const { title, intro } = phaseCopy[language][phase];
  return { route: { name: 'phase', phase } as const, title, description: intro, interactive: { name: 'phase', data: phase } };
}
