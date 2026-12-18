import { useState } from 'react';
import {
  SiteIcon, loginPath, useSiteAuth, SaveDrillsError, Choice, ChoiceGroup, DrillCard, MobileBottomBar, SiteFooter, SiteHeader, StudioBanner,
  pathForRoute, tmcStudioUrl, useLibraryIndex, useLibraryQuery,
  type SiteConfig, type SiteLanguage,
} from '@tmc/site-kit';
import { Pitch, pitchZones, ZoneMap } from './ZoneMap';
import { homeCopy, kitCopy } from './site';

const mainGoals = ['possession', 'beat_press', 'territory', 'cross_box_entry', 'chance_shot'];
const typeGroups = {
  short: ['short_back', 'short_forward_line', 'short_inside'],
  long: ['direct_long_box', 'long_flick_behind'],
  combination: ['combination'],
} as const;

function matchesType(type: string, filter: string) {
  if (!filter) return true;
  if (filter === 'short' || filter === 'long' || filter === 'combination') {
    return (typeGroups[filter] as readonly string[]).includes(type);
  }
  return type === filter;
}

function searchable(text: string, language: SiteLanguage) {
  return text.toLocaleLowerCase(language).normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ł', 'l');
}

export function ThrowinHome({ site, language }: { site: SiteConfig; language: SiteLanguage }) {
  const copy = homeCopy[language];
  const kit = kitCopy[language];
  const [retry, setRetry] = useState(0);
  const state = useLibraryIndex(language, retry);
  const { query, write } = useLibraryQuery();
  const drills = state.status === 'ready' ? state.index.drills : [];
  const labels = state.status === 'ready' ? state.index.labels : {};
  const filters = {
    zone: query.get('zone') ?? '', goal: query.get('goal') ?? '', type: query.get('type') ?? '', q: query.get('q') ?? '',
  };
  const filtering = Object.values(filters).some(Boolean);
  const words = searchable(filters.q.trim(), language).split(/\s+/).filter(Boolean);
  const matches = drills.filter((drill) => {
    const text = searchable([drill.title, drill.summary, labels.throwin_goal?.[drill.goal], labels.solution_type?.[drill.type]].join(' '), language);
    return (!filters.zone || drill.zone === filters.zone || drill.zone === 'several')
      && (!filters.goal || drill.goal === filters.goal || drill.extraGoals.includes(filters.goal))
      && matchesType(drill.type, filters.type)
      && words.every((word) => text.includes(word));
  });
  const results = filtering ? matches : matches.slice(0, 8);
  const choose = (key: 'zone' | 'goal' | 'type', code: string) => write({ [key]: filters[key] === code ? '' : code });
  const zoneNames = Object.fromEntries(pitchZones.map((code, index) => [code, copy.zoneNames[index]]));
  const path = (route: Parameters<typeof pathForRoute>[1]) => pathForRoute(language, route);
  const { session } = useSiteAuth();
  const login = loginPath(language, path({ name: 'home' }));
  const account = path({ name: 'account' });
  const links = [
    { label: kit.library, href: '#results' },
    { label: kit.browse, href: '#throwin-zones' },
    { label: kit.plan, href: path({ name: 'account' }) },
    { label: copy.blog, href: path({ name: 'blog' }) },
    { label: copy.premium, href: path({ name: 'premium' }) },
  ];

  return (
    <div className="kit-with-bottom-bar min-h-screen bg-bg text-text antialiased">
      <SiteHeader site={site} language={language} links={links} navigationLabel={kit.navigation}
        search={{ label: kit.search, href: '#throwin-search' }}
        account={{ login: { label: kit.signIn, href: login }, signup: { label: kit.signUp, href: login } }} />
      <main>
        <section className="kit-hero throwin-hero">
          <div className="site-container grid items-center gap-4 pb-6 pt-5 lg:grid-cols-[.94fr_1fr] lg:gap-9 lg:py-12">
            <div className="min-w-0">
              <div className="mb-4 hidden items-center gap-2 text-xs font-extrabold uppercase tracking-[.14em] text-accent-text lg:flex"><span className="h-0.5 w-8 bg-accent" />{kit.library}</div>
              <h1 className="font-extrabold leading-[1.05]">{copy.title}</h1>
              <p className="mt-3 hidden max-w-xl text-base sm:block leading-normal text-muted sm:text-lg">{copy.intro}</p>
              <form id="throwin-search" key={filters.q} className="mt-4 flex min-w-0 items-center gap-2 rounded-xl border border-border bg-surface p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-accent"
                onSubmit={(event) => {
                  event.preventDefault();
                  write({ q: String(new FormData(event.currentTarget).get('q') ?? '').trim() });
                }}>
                <span className="pl-1 text-muted"><SiteIcon name="search" /></span>
                <input type="search" name="q" defaultValue={filters.q} placeholder={copy.search} aria-label={kit.search}
                  className="min-h-11 w-full min-w-0 rounded-md bg-surface px-2 text-sm sm:text-base" />
                <button className="kit-button kit-button-brand shrink-0" type="submit">{kit.search}</button>
              </form>
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-bold text-accent-text">{kit.moreFilters} {filters.goal || filters.type ? "●" : ""}</summary>
                <div className="mt-3 grid gap-3">
                  <ChoiceGroup label={kit.goals}>
                    {mainGoals.map((code, index) => (
                      <Choice key={code} selected={filters.goal === code} onClick={() => choose('goal', code)}>{copy.goals[index]}</Choice>
                    ))}
                  </ChoiceGroup>
                  <ChoiceGroup label={copy.solution}>
                    {Object.keys(typeGroups).map((code, index) => (
                      <Choice key={code} selected={filters.type === code} onClick={() => choose('type', code)}>{copy.types[index]}</Choice>
                    ))}
                  </ChoiceGroup>
                  {state.status === 'ready' && Object.keys(labels.solution_type ?? {}).length > 0 && (
                      <div className="mt-3 grid gap-3">
                        <ChoiceGroup label={kit.goals}>
                          {Object.entries(labels.throwin_goal ?? {}).filter(([code]) => !mainGoals.includes(code)).map(([code, label]) => (
                            <Choice key={code} selected={filters.goal === code} onClick={() => choose('goal', code)}>{label}</Choice>
                          ))}
                        </ChoiceGroup>
                        <ChoiceGroup label={copy.solution}>
                          {Object.entries(labels.solution_type ?? {}).filter(([code]) => code !== 'combination').map(([code, label]) => (
                            <Choice key={code} selected={filters.type === code} onClick={() => choose('type', code)}>{label}</Choice>
                          ))}
                        </ChoiceGroup>
                      </div>
                  )}
                </div>
              </details>
            </div>
            <ZoneMap title={copy.zoneTitle} direction={copy.direction} hint={copy.mapHint} names={copy.zoneNames}
              descriptions={copy.zoneDescriptions} selected={filters.zone} onSelect={(zone) => choose('zone', zone)} />

          </div>
        </section>

        <section id="results" className="site-container pb-14 pt-6" aria-labelledby="results-title" aria-busy={state.status === 'loading'}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="results-title" className="text-2xl font-extrabold">{filtering ? copy.matching : kit.latest}{filtering && state.status === 'ready' && <span className="ml-2 text-accent-text">{matches.length}</span>}</h2>
            {filtering && <button className="kit-button kit-button-outline" type="button"
              onClick={() => write({ zone: '', goal: '', type: '', q: '' })}>{copy.clear}</button>}
          </div>

          <SaveDrillsError language={language} />
          <div aria-live="polite">
            {results.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {results.map((drill) => (
                  <DrillCard key={drill.code} savedDrill={{ id: drill.id, language }} title={drill.title} href={path({ name: 'throwIn', slug: drill.slug })}
                    diagram={drill.thumbnail ? <img src={drill.thumbnail} alt="" loading="lazy" width="600" height="420" /> : <Pitch />}
                    tags={[
                      labels.throwin_goal?.[drill.goal] ?? copy.goals[mainGoals.indexOf(drill.goal)],
                      labels.solution_type?.[drill.type],
                    ].filter((tag): tag is string => Boolean(tag))}
                    zone={drill.zone === 'several' ? copy.several : zoneNames[drill.zone ?? '']}
                    facts={drill.players ? [`${drill.players} ${copy.players}`] : []}
                    premiumLabel={drill.access === 'premium' ? copy.premium : undefined} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-surface2 p-6 text-muted">
                <p>{state.status === 'error' ? copy.error : state.status === 'loading' ? copy.loading : filtering ? copy.noMatches : copy.empty}</p>
                {state.status === 'error' && <button className="kit-button kit-button-outline mt-3" type="button" onClick={() => setRetry(retry + 1)}>{copy.retry}</button>}
              </div>
            )}
          </div>
            <nav aria-label={copy.zones} className="mt-5 flex flex-wrap gap-2">
              {pitchZones.map((zone, index) => <a key={zone}
                className="rounded-full border border-border bg-surface px-3 py-2 text-sm font-semibold hover:bg-surface2"
                href={path({ name: 'zone', zone })}>{copy.zoneNames[index]}</a>)}
            </nav>
        </section>

        <section className="bg-surface2">
          <div className="site-container py-12">
            <h2 className="text-3xl font-extrabold">{copy.guideTitle}</h2>
            <ol className="mt-5 grid gap-4 md:grid-cols-3">
              {copy.guide.map(([title, description], index) => (
                <li key={title} className="rounded-2xl border border-border bg-surface p-5">
                  <span aria-hidden="true" className="inline-flex size-10 items-center justify-center rounded-xl bg-accent text-lg font-bold text-accent-ink">{index + 1}</span>
                  <h3 className="mt-3 text-lg font-bold">{title}</h3>
                  <p className="mt-1 text-muted">{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="bg-[#0B1220] text-white">
          <div className="site-container flex flex-col items-start justify-between gap-5 py-12 md:flex-row md:items-center">
            <div><h2 className="text-3xl font-extrabold">{copy.accountTitle}</h2><p className="mt-2 text-slate-200">{copy.accountBody}</p></div>
            <a className="kit-button kit-button-brand shrink-0" href={login}>{kit.signUp}</a>
          </div>
        </section>
        <aside className="site-container py-12">
          <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[var(--site-accent-soft-border)] bg-[var(--site-accent-soft)] p-6 md:flex-row md:items-center">
            <div><h2 className="text-xl font-bold">{kit.premiumTitle}</h2><p className="mt-1 text-muted">{kit.premiumBody}</p></div>
            <a className="kit-button kit-button-brand shrink-0" href={path({ name: 'premium' })}>{kit.seePremium}</a>
          </div>
        </aside>
      </main>
      <StudioBanner site={site} language={language} title={kit.studioTitle} body={kit.studioBody} action={kit.openStudio} />
      <SiteFooter site={site} language={language} description={site.copy[language].metaDescription}
        groups={[{ title: site.name, links }, { title: kit.family, links: [
          { label: 'TMC Studio', href: tmcStudioUrl(site, language) }, { label: 'Rondopedia', href: 'https://rondopedia.com' },
        ] }]}
        help={{ title: kit.help, links: (['terms', 'privacy', 'cookies', 'refunds', 'company'] as const).map((document, index) => ({
          label: kit.legal[index], href: `https://tacticsmadeclear.store${path({ name: 'legal', document })}`,
        })) }} />
      <MobileBottomBar label={kit.navigation} links={[
        { label: kit.search, href: '#throwin-search', icon: 'search' },
        { label: kit.browse, href: '#throwin-zones', icon: 'grid' },
        { label: kit.saved, href: session ? `${account}#saved` : loginPath(language, `${account}#saved`), icon: 'heart' },
        { label: session ? kit.account : kit.signIn, href: session ? account : login, icon: 'user' },
      ]} />
    </div>
  );
}
