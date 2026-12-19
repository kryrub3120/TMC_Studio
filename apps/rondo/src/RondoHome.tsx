import { useState } from 'react';
import {
  SiteIcon, faqLink, loginPath, useSiteAuth, SaveDrillsError, Choice, ChoiceGroup, DrillCard, MobileBottomBar, SiteFooter, SiteHeader, StudioBanner,
  pathForRoute, tmcStudioUrl, useLibraryIndex, useLibraryQuery,
  type LibraryDrill, type SiteConfig, type SiteLanguage,
} from '@tmc/site-kit';
import { matchesPlayers } from './RondoLibrary';
import { homeCopy, kitCopy } from './site';

const playerRanges = [['4_6', '4–6'], ['7_9', '7–9'], ['10_12', '10–12'], ['13_up', '']] as const;
const ages = [['u6_u8', 'U6–U8'], ['u9_u11', 'U9–U11'], ['u12_u13', 'U12–U13'],
  ['u14_u15', 'U14–U15'], ['u16_u19', 'U16–U19'], ['senior', '']] as const;
const goals = ['possession', 'between_lines', 'press_win_ball', 'transitions'];

function goalMatches(drill: LibraryDrill, goal: string) {
  return !goal || drill.goal === goal || drill.extraGoals.includes(goal);
}

function searchable(text: string, language: SiteLanguage) {
  return text.toLocaleLowerCase(language).normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ł', 'l');
}

function HeroPitch() {
  return (
    <div aria-hidden="true" className="rondo-pitch relative aspect-[10/7] overflow-hidden">
      <div className="absolute inset-y-[9%] left-[18%] right-[18%] border-2 border-dashed border-white/80" />
      {['left-[18%] top-1/2', 'left-[68%] top-[10%]', 'left-1/2 top-[90%]', 'left-[82%] top-1/2', 'left-1/2 top-1/2'].map((spot) => (
        <span key={spot} className={`rondo-marker bg-accent ${spot}`} />
      ))}
      <span className="rondo-marker rondo-defender left-[37%] top-[33%]" />
      <span className="rondo-marker rondo-defender left-[63%] top-[66%]" />
    </div>
  );
}

export function RondoHome({ site, language }: { site: SiteConfig; language: SiteLanguage }) {
  const copy = homeCopy[language];
  const kit = kitCopy[language];
  const [retry, setRetry] = useState(0);
  const state = useLibraryIndex(language, retry);
  const { query, write } = useLibraryQuery();
  const drills = state.status === 'ready' ? state.index.drills : [];
  const labels = state.status === 'ready' ? state.index.labels : {};
  const filters = {
    players: query.get('players') ?? '', age: query.get('age') ?? '',
    goal: query.get('goal') ?? '', q: query.get('q') ?? '',
  };
  const sortedByNewest = query.get('sort') === 'newest';
  const filtering = Object.values(filters).some(Boolean);
  const words = searchable(filters.q.trim(), language).split(/\s+/).filter(Boolean);
  const matches = drills.filter((drill) => {
    const text = searchable([drill.title, drill.format, drill.summary, labels.rondo_goal?.[drill.goal]].join(' '), language);
    return matchesPlayers(drill.players, filters.players)
      && (!filters.age || drill.ages.includes(filters.age))
      && goalMatches(drill, filters.goal)
      && words.every((word) => text.includes(word));
  });
  // R2: while filtering, the highlighted rondo is the best free one among the results. With no free
  // match nothing is highlighted, so a drill that does not fit the filters never looks like a result.
  const featured = (filtering ? matches : drills).reduce<LibraryDrill | undefined>((best, drill) =>
    drill.access === 'free' && (!best || drill.weight > best.weight) ? drill : best, undefined);
  const [moreFilters, setMoreFilters] = useState(false);
  const showMoreFilters = moreFilters || Boolean(filters.age || filters.goal);
  const results = sortedByNewest ? matches : matches.sort((a, b) => b.weight - a.weight);
  const choose = (key: 'players' | 'age' | 'goal', code: string) => write({ [key]: filters[key] === code ? '' : code });
  const path = (route: Parameters<typeof pathForRoute>[1]) => pathForRoute(language, route);
  const facts = (drill: LibraryDrill) => [
    drill.players ? `${drill.players} ${copy.playerFact}` : '',
    drill.area,
    drill.ages.map((code) => labels.age?.[code] ?? (code === 'senior' ? copy.allAges : ages.find(([age]) => age === code)?.[1])).filter(Boolean).join(' · '),
  ].filter((fact): fact is string => Boolean(fact));
  const links = [
    { label: kit.library, href: path({ name: 'rondos' }) },
    { label: kit.browse, href: path({ name: 'collections' }) },
    { label: kit.plan, href: path({ name: 'account' }) },
    { label: copy.blog, href: path({ name: 'blog' }) },
    { label: copy.premium, href: path({ name: 'premium' }) },
  ];
  const { session } = useSiteAuth();
  const login = loginPath(language, path({ name: 'home' }));
  const account = path({ name: 'account' });
  return (
    <div className="kit-with-bottom-bar min-h-screen bg-bg text-text antialiased">
      <SiteHeader site={site} language={language} links={links} navigationLabel={kit.navigation}
        search={{ label: kit.search, href: '#rondo-search' }}
        account={{ login: { label: kit.signIn, href: login }, signup: { label: kit.signUp, href: login } }} />
      <main>
        <section className="kit-hero rondo-hero">
          <div className="site-container grid items-center gap-8 pb-9 pt-7 lg:grid-cols-[1.15fr_1fr] lg:gap-9 lg:pt-12">
            <div className="min-w-0">
              <h1 className="kit-display max-w-[17ch] font-extrabold leading-[1.05]">{copy.title}</h1>
              <p className="mt-3 max-w-xl text-base leading-normal text-muted sm:text-lg">{copy.intro}</p>
              <form id="rondo-search" key={filters.q} className="mt-4 flex min-w-0 items-center gap-2 rounded-xl border-2 border-text bg-surface p-1.5 shadow-md"
                onSubmit={(event) => {
                  event.preventDefault();
                  write({ q: String(new FormData(event.currentTarget).get('q') ?? '').trim() });
                }}>
                <span className="pl-1 text-muted"><SiteIcon name="search" /></span>
                <input type="search" name="q" defaultValue={filters.q} placeholder={copy.search} aria-label={kit.search}
                  className="min-h-11 w-full min-w-0 rounded-md bg-surface px-2 text-sm sm:text-base" />
                <button className="kit-button kit-button-brand shrink-0" type="submit">{kit.search}</button>
              </form>
              <div className="mt-4 grid gap-3">
                <ChoiceGroup label={copy.players}>
                  {playerRanges.map(([code, label]) => (
                    <Choice key={code} selected={filters.players === code} onClick={() => choose('players', code)}>{label || copy.morePlayers}</Choice>
                  ))}
                </ChoiceGroup>
                {/* R2: on phones the player count stays in view; age and goal open on demand. */}
                <button type="button" className="kit-button kit-button-outline justify-self-start sm:hidden" aria-expanded={showMoreFilters}
                  aria-controls="rondo-more-filters" onClick={() => setMoreFilters(!showMoreFilters)}>
                  {copy.ageGoal}{filters.age || filters.goal ? ` (${[filters.age, filters.goal].filter(Boolean).length})` : ''}
                  <span aria-hidden="true">{showMoreFilters ? '▴' : '▾'}</span>
                </button>
                <div id="rondo-more-filters" className={`${showMoreFilters ? 'grid' : 'hidden'} gap-3 sm:grid`}>
                <ChoiceGroup label={copy.age}>
                  {ages.map(([code, label]) => (
                    <Choice key={code} selected={filters.age === code} onClick={() => choose('age', code)}>{labels.age?.[code] ?? (label || copy.allAges)}</Choice>
                  ))}
                </ChoiceGroup>
                <ChoiceGroup label={kit.goals}>
                  {goals.map((code, index) => (
                    <Choice key={code} selected={filters.goal === code} onClick={() => choose('goal', code)}>{copy.goalLabels[index]}</Choice>
                  ))}
                </ChoiceGroup>
                </div>
              </div>
            </div>
            <div className="overflow-hidden rounded-3xl border border-[var(--site-accent-soft-border)] bg-surface shadow-xl">
              {featured && (
                <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="font-bold text-accent-text">{filtering ? copy.featuredMatch : copy.featured}</span>
                  <span className="text-muted">{copy.free}</span>
                </div>
              )}
              {featured?.thumbnail ? <img src={featured.thumbnail} alt={featured.title} width="600" height="420" className="aspect-[10/7] w-full object-cover" /> : <HeroPitch />}
              {featured && (
                <div className="p-4">
                  <h2 className="break-words text-xl font-bold">{featured.title}</h2>
                  <p className="mt-1 text-sm text-muted">{facts(featured).join(' · ')}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={path({ name: 'rondo', slug: featured.slug })} className="kit-button kit-button-outline">{copy.open}</a>
                    <a href={tmcStudioUrl(site, language)} className="kit-button bg-tmc text-[#0B1220]">TMC Studio</a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section id="results" className="site-container pb-14 pt-2" aria-labelledby="results-title" aria-busy={state.status === 'loading'}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="results-title" className="text-2xl font-extrabold">{filtering ? copy.matching : kit.latest}</h2>
            <div className="flex flex-wrap gap-2">
              {filtering && <button type="button" className="kit-button kit-button-outline"
                onClick={() => write({ q: '', goal: '', players: '', age: '' })}>{copy.clear}</button>}
              <a href={`${path({ name: 'rondos' })}${query.size ? `?${query}` : ''}`} className="kit-button kit-button-outline">{copy.more}</a>
              <select aria-label={copy.sort} className="min-h-11 rounded-md border border-border bg-surface px-3 text-sm font-semibold"
                value={sortedByNewest ? 'newest' : 'best'} onChange={(event) => write({ sort: event.target.value === 'newest' ? 'newest' : '' })}>
                <option value="best">{copy.best}</option>
                <option value="newest">{copy.newest}</option>
              </select>
            </div>
          </div>
          <SaveDrillsError language={language} />
          <div aria-live="polite">
            {results.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {results.map((drill) => (
                  <DrillCard key={drill.code} savedDrill={{ id: drill.id, language }} title={drill.title} href={path({ name: 'rondo', slug: drill.slug })}
                    diagram={drill.thumbnail ? <img src={drill.thumbnail} alt="" loading="lazy" width="600" height="420" /> : <HeroPitch />}
                    tags={[drill.format ?? '', labels.rondo_type?.[drill.type] ?? ''].filter(Boolean)}
                    facts={facts(drill)} premiumLabel={drill.access === 'premium' ? copy.premium : undefined} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-surface2 p-6 text-muted">
                <p>{state.status === 'error' ? copy.error : state.status === 'loading' ? copy.loading : filtering ? copy.noMatches : copy.empty}</p>
                {state.status === 'error' && <button className="kit-button kit-button-outline mt-3" type="button" onClick={() => setRetry(retry + 1)}>{copy.retry}</button>}
                {state.status === 'ready' && filtering && <button className="kit-button kit-button-outline mt-3" type="button"
                  onClick={() => write({ q: '', goal: '', players: '', age: '' })}>{copy.clear}</button>}
              </div>
            )}
          </div>
        </section>

        <section className="bg-surface2">
          <div className="site-container py-12">
            <h2 className="kit-display text-3xl font-extrabold">{copy.collectionsTitle}</h2>
            <p className="mt-2 text-muted">{copy.collectionsBody}</p>
            <a className="kit-button kit-button-outline mt-4" href={path({ name: 'collections' })}>{kit.browse}</a>
          </div>
        </section>
        <section className="bg-[#0B1220] text-white">
          <div className="site-container flex flex-col items-start justify-between gap-5 py-12 md:flex-row md:items-center">
            <div><h2 className="kit-display text-3xl font-extrabold">{copy.accountTitle}</h2><p className="mt-2 text-slate-200">{copy.accountBody}</p></div>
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
          { label: 'TMC Studio', href: tmcStudioUrl(site, language) }, { label: 'Throwinpedia', href: 'https://throwinpedia.com' },
        ] }]}
        help={{ title: kit.help, links: [...faqLink(site, language), ...(['terms', 'privacy', 'cookies', 'refunds', 'company'] as const).map((document, index) => ({
          label: kit.legal[index], href: `https://tacticsmadeclear.store${path({ name: 'legal', document })}`,
        }))] }} />
      <MobileBottomBar label={kit.navigation} links={[
        { label: kit.search, href: '#rondo-search', icon: 'search' },
        { label: kit.library, href: '#results', icon: 'grid' },
        { label: kit.saved, href: session ? `${account}#saved` : loginPath(language, `${account}#saved`), icon: 'heart' },
        { label: session ? kit.account : kit.signIn, href: session ? account : login, icon: 'user' },
      ]} />
    </div>
  );
}
