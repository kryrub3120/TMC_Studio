import { useState } from 'react';
import {
  Choice, ChoiceGroup, DrillCard, SaveDrillsError, SiteChrome, SiteIcon, StudioBanner,
  loginPath, pathForRoute, premiumUrl, useLibraryIndex, useLibraryQuery,
  type DefencePhase, type SiteConfig, type SiteLanguage,
} from '@tmc/site-kit';
import { DefencePitch, PhaseGrid, PhaseMap } from './PhaseMap';
import { phaseCopy, phases } from './phases';
import { cardCopy, homeCopy } from './site';

function searchable(text: string, language: SiteLanguage) {
  return text.toLocaleLowerCase(language).normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ł', 'l');
}

export function DefenceHome({ site, language }: { site: SiteConfig; language: SiteLanguage }) {
  const copy = homeCopy[language];
  const nav = site.copy[language].nav;
  const [retry, setRetry] = useState(0);
  const state = useLibraryIndex(language, retry);
  const { query, write } = useLibraryQuery();
  const drills = state.status === 'ready' ? state.index.drills : [];
  const labels = state.status === 'ready' ? state.index.labels : {};
  const filters = { goal: query.get('goal') ?? '', unit: query.get('unit') ?? '', q: query.get('q') ?? '' };
  const selected = phases.find(phase => phase === query.get('phase'));
  const filtering = Boolean(selected) || Object.values(filters).some(Boolean);
  /** Only offers filters that lead to at least one drill. */
  const used = (list: string, codes: (drill: (typeof drills)[number]) => (string | undefined)[]) => {
    const present = new Set(drills.flatMap(codes));
    return Object.entries(labels[list] ?? {}).filter(([code]) => present.has(code));
  };
  const words = searchable(filters.q.trim(), language).split(/\s+/).filter(Boolean);
  const phaseName = (phase?: string) => labels.defence_phase?.[phase ?? ''] ?? phaseCopy[language][phase as DefencePhase]?.name;
  const matches = drills.filter((drill) => {
    const text = searchable([
      drill.code, drill.title, drill.summary, phaseName(drill.phase), labels.defence_goal?.[drill.goal], labels.defence_unit?.[drill.type],
    ].join(' '), language);
    return (!selected || drill.phase === selected)
      && (!filters.goal || drill.goal === filters.goal || drill.extraGoals.includes(filters.goal))
      && (!filters.unit || drill.type === filters.unit)
      && words.every((word) => text.includes(word));
  });
  const results = filtering ? matches : matches.slice(0, 8);
  const choose = (key: 'goal' | 'unit', code: string) => write({ [key]: filters[key] === code ? '' : code });
  const counts: Record<string, number> = {};
  for (const { phase } of drills) if (phase) counts[phase] = (counts[phase] ?? 0) + 1;
  const path = (route: Parameters<typeof pathForRoute>[1]) => pathForRoute(language, route);

  const sections = (
    <section id="phases" className={`site-container pb-12 ${filtering ? 'pt-12' : 'pt-2'}`} aria-labelledby="phases-title">
      <h2 id="phases-title" className="kit-display text-3xl font-extrabold">{copy.phasesTitle}</h2>
      <PhaseGrid language={language} fieldTitle={copy.fieldPhases} rolesTitle={copy.rolePhases}
        counts={state.status === 'ready' ? counts : undefined} count={copy.drillCount} />
    </section>
  );

  return (
    <SiteChrome site={site} language={language} route={{ name: 'home' }}
      studioBanner={<StudioBanner site={site} language={language} title={nav.studioTitle} body={nav.studioBody} action={nav.openStudio} />}>
      <section className="kit-hero defence-hero">
        <div className="site-container grid items-center gap-8 pb-9 pt-7 lg:grid-cols-[.94fr_1fr] lg:gap-9 lg:pt-12">
          <div className="min-w-0">
            <h1 className="kit-display font-extrabold leading-[1.05]">{copy.title}</h1>
            <p className="mt-3 max-w-xl text-base leading-normal text-muted sm:text-lg">{copy.intro}</p>
            <form id="defence-search" key={filters.q} className="mt-4 flex min-w-0 items-center gap-2 rounded-xl border-2 border-text bg-surface p-1.5 shadow-md"
              onSubmit={(event) => {
                event.preventDefault();
                write({ q: String(new FormData(event.currentTarget).get('q') ?? '').trim() });
                document.getElementById('results')?.scrollIntoView();
              }}>
              <span className="pl-1 text-muted"><SiteIcon name="search" /></span>
              <input type="search" name="q" defaultValue={filters.q} placeholder={copy.searchHint} aria-label={copy.search}
                className="min-h-11 w-full min-w-0 rounded-md bg-surface px-2 text-sm sm:text-base" />
              <button className="kit-button kit-button-brand shrink-0" type="submit">{copy.search}</button>
            </form>
          </div>
          <PhaseMap language={language} title={copy.mapTitle} direction={copy.direction} hint={copy.mapHint}
            selected={selected} onSelect={phase => write({ phase: phase === selected ? '' : phase })}
            clear={copy.clearPhase} results={copy.matching} />
        </div>
      </section>

      {!filtering && sections}
      <section id="results" className="bg-surface2" aria-labelledby="results-title" aria-busy={state.status === 'loading'}>
        <div className="site-container py-12">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="results-title" className="text-2xl font-extrabold">{filtering ? copy.matching : copy.latest}</h2>
            {filtering && <button className="kit-button kit-button-outline" type="button"
              onClick={() => write({ phase: '', goal: '', unit: '', q: '' })}>{copy.clear}</button>}
          </div>
          {drills.length > 0 && <div className="mb-5 grid gap-3">
            <ChoiceGroup label={copy.goal}>
              {used('defence_goal', (drill) => [drill.goal, ...drill.extraGoals]).map(([code, label]) => (
                <Choice key={code} selected={filters.goal === code} onClick={() => choose('goal', code)}>{label}</Choice>
              ))}
            </ChoiceGroup>
            <ChoiceGroup label={copy.unit}>
              {used('defence_unit', (drill) => [drill.type]).map(([code, label]) => (
                <Choice key={code} selected={filters.unit === code} onClick={() => choose('unit', code)}>{label}</Choice>
              ))}
            </ChoiceGroup>
          </div>}
          <SaveDrillsError language={language} />
          <div aria-live="polite">
            {results.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {results.map((drill) => (
                  <DrillCard key={drill.code} savedDrill={{ id: drill.id, language }} title={drill.title}
                    href={path({ name: 'defenceDrill', slug: drill.slug })}
                    diagram={drill.thumbnail ? <img src={drill.thumbnail} alt="" loading="lazy" width="600" height="420" />
                      : <DefencePitch phase={drill.phase as DefencePhase} />}
                    tags={[labels.defence_goal?.[drill.goal]].filter(Boolean)}
                    zone={phaseName(drill.phase)}
                    facts={[labels.defence_unit?.[drill.type], drill.format, drill.players ? copy.players(drill.players) : ''].filter((fact): fact is string => Boolean(fact))}
                    premiumLabel={drill.access === 'premium' ? copy.premium : undefined} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-surface p-6 text-muted">
                <p>{state.status === 'error' ? copy.error : state.status === 'loading' ? copy.loading : filtering ? copy.noMatches : copy.empty}</p>
                {state.status === 'error' && <button className="kit-button kit-button-outline mt-3" type="button" onClick={() => setRetry(retry + 1)}>{copy.retry}</button>}
              </div>
            )}
          </div>
        </div>
      </section>

      {filtering && sections}
      <section className="site-container py-12">
        <h2 className="kit-display text-3xl font-extrabold">{copy.guideTitle}</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {copy.guide.map(([title, description], index) => (
            <li key={title} className="rounded-2xl border border-border bg-surface p-5">
              <span aria-hidden="true" className="inline-flex size-10 items-center justify-center rounded-xl bg-accent text-lg font-bold text-accent-ink">{index + 1}</span>
              <h3 className="mt-3 text-lg font-bold">{title}</h3>
              <p className="mt-1 text-muted">{description}</p>
            </li>
          ))}
        </ol>
      </section>
      <aside className="site-container pb-10">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-surface2 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-extrabold">Defensopedia Premium · TMC Pass</h2>
            <p className="mt-1 text-muted">{cardCopy[language].passBody}</p>
            <a className="mt-3 inline-block font-bold underline" href={'https://tacticsmadeclear.store' + pathForRoute(language, { name: 'ebook', slug: 'defending' })}>
              E-book · {({ pl: 'Obrona w 10 fazach', en: 'Defending in 10 phases', es: 'Defensa en 10 fases' })[language]}
            </a>
          </div>
          <a className="kit-button kit-button-brand shrink-0" href={premiumUrl(site, language)}>{nav.seePremium}</a>
        </div>
      </aside>
      <section className="bg-[#0B1220] text-white">
        <div className="site-container flex flex-col items-start justify-between gap-5 py-12 md:flex-row md:items-center">
          <div><h2 className="kit-display text-3xl font-extrabold">{copy.accountTitle}</h2><p className="mt-2 text-slate-200">{copy.accountBody}</p></div>
          <a className="kit-button kit-button-brand shrink-0" href={loginPath(language, path({ name: 'home' }))}>{nav.signUp}</a>
        </div>
      </section>
    </SiteChrome>
  );
}
