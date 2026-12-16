import { useState, type ReactNode } from 'react';
import { useLibraryQuery, type LibraryDrill } from '../library';
import { Choice, ChoiceGroup } from '../library';
import { FilterChip, FilterSheet } from './Filters';
import type { SiteLanguage } from '../types';

export interface LibraryFilter {
  key: string;
  label: string;
  options: [string, string][];
  matches: (drill: LibraryDrill, value: string) => boolean;
  normalize?: (value: string) => string;
}

export interface LibraryFilterCopy {
  filters: string;
  clear: string;
  apply: string;
  close: string;
  sort: string;
  newest: string;
  best: string;
  alphabetical: string;
  results: (count: number) => string;
  loading: string;
  error: string;
  retry: string;
  empty: string;
  suggest: string;
  more: string;
  search: string;
  searchHint?: string;
  remove: (label: string) => string;
}

function searchable(value: string, language: SiteLanguage) {
  return value.toLocaleLowerCase(language).normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ł', 'l');
}

export function FilteredLibrary({
  language, filters, copy, drills, status, retry, searchText, renderCard, renderIntro, columns = 'sm:grid-cols-2 xl:grid-cols-3',
}: {
  language: SiteLanguage;
  filters: LibraryFilter[];
  copy: LibraryFilterCopy;
  drills: LibraryDrill[];
  status: 'loading' | 'ready' | 'error';
  retry: () => void;
  searchText: (drill: LibraryDrill) => string;
  renderCard: (drill: LibraryDrill) => ReactNode;
  renderIntro?: (search: ReactNode) => ReactNode;
  columns?: string;
}) {
  const { query, write } = useLibraryQuery();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState<{ query: string; count: number }>();
  const q = query.get('q') ?? '';
  const sort = query.get('sort') ?? 'newest';
  const queryKey = query.toString();
  const limit = 24 + (extra?.query === queryKey ? extra.count : 0);
  const values = Object.fromEntries(filters.map((filter) => {
    const value = query.get(filter.key) ?? '';
    return [filter.key, filter.normalize?.(value) ?? value];
  }));
  const clear = Object.fromEntries(filters.map(({ key }) => [key, '']));
  const active = filters.flatMap((filter) => {
    const match = filter.options.find(([code]) => code === values[filter.key]);
    return values[filter.key] ? [{ key: filter.key, label: match?.[1] ?? values[filter.key] }] : [];
  });
  const words = searchable(q.trim(), language).split(/\s+/).filter(Boolean);
  const results = drills.filter((drill) => {
    const haystack = searchable(searchText(drill), language);
    return filters.every((filter) => !values[filter.key] || filter.matches(drill, values[filter.key]))
      && words.every((word) => haystack.includes(word));
  });
  if (sort === 'best') results.sort((a, b) => b.weight - a.weight);
  if (sort === 'title') results.sort((a, b) => a.title.localeCompare(b.title, language));
  const search = (
    <form key={q} className="flex items-center gap-2" onSubmit={(event) => {
      event.preventDefault();
      write({ q: String(new FormData(event.currentTarget).get('q') ?? '').trim() });
    }}>
      <input className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm"
        name="q" type="search" defaultValue={q} placeholder={copy.searchHint ?? copy.search} aria-label={copy.search} />
      <button className="kit-button kit-button-outline" type="submit">{copy.search}</button>
    </form>
  );

  function groups(current: Record<string, string>, choose: (key: string, value: string) => void) {
    return filters.map(({ key, label, options }) => options.length > 0 && (
      <div className="border-b border-border py-3 last:border-0" key={key}>
        <ChoiceGroup label={label}>{options.map(([code, name]) => (
          <Choice key={code} selected={current[key] === code} onClick={() => choose(key, current[key] === code ? '' : code)}>{name}</Choice>
        ))}</ChoiceGroup>
      </div>
    ));
  }

  return <div className="bg-surface">
    {renderIntro?.(search)}
    <div className="site-container grid items-start gap-6 py-6 lg:grid-cols-[minmax(12rem,1fr)_minmax(0,3fr)]">
      <aside className="hidden min-w-0 lg:block">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold">{copy.filters}</h2>
          {active.length > 0 && <button className="p-2 text-sm font-bold text-accent-text" type="button" onClick={() => write(clear)}>{copy.clear}</button>}
        </div>
        {groups(values, (key, value) => write({ [key]: value }))}
      </aside>
      <section className="min-w-0" aria-busy={status === 'loading'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="lg:hidden">
            <FilterSheet title={copy.filters} triggerLabel={active.length ? `${copy.filters} (${active.length})` : copy.filters}
              closeLabel={copy.close} clearLabel={copy.clear} applyLabel={copy.apply} onOpen={() => setDraft(values)}
              onClear={() => setDraft(clear)} onApply={() => write(draft)}>
              {groups(draft, (key, value) => setDraft({ ...draft, [key]: value }))}
            </FilterSheet>
          </div>
          <h2 className="order-last w-full text-xl font-extrabold lg:order-none lg:w-auto" aria-live="polite">
            {status === 'ready' ? copy.results(results.length) : copy.results(drills.length)}
          </h2>
          <label className="flex items-center gap-2 text-sm text-muted">
            <span className="sr-only sm:not-sr-only">{copy.sort}</span>
            <select className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-text"
              value={['newest', 'best', 'title'].includes(sort) ? sort : 'newest'}
              onChange={(event) => write({ sort: event.target.value })}>
              <option value="newest">{copy.newest}</option>
              <option value="best">{copy.best}</option>
              <option value="title">{copy.alphabetical}</option>
            </select>
          </label>
        </div>
        {(active.length > 0 || q) && <div className="my-3 flex flex-wrap gap-2">
          {active.map(({ key, label }) => <FilterChip key={key} label={label} removeLabel={copy.remove(label)} onRemove={() => write({ [key]: '' })} />)}
          {q && <FilterChip label={q} removeLabel={copy.remove(q)} onRemove={() => write({ q: '' })} />}
        </div>}
        {status !== 'ready' ? <div className="mt-4 rounded-xl border border-border p-5 text-muted" role="status">
          {status === 'loading' ? copy.loading : copy.error}
          {status === 'error' && <button type="button" className="kit-button kit-button-outline mt-3 block" onClick={retry}>{copy.retry}</button>}
        </div> : results.length > 0 ? <>
          <div className={`mt-4 grid gap-4 ${columns}`}>{results.slice(0, limit).map(renderCard)}</div>
          {results.length > limit && <div className="mt-4 text-center">
            <button type="button" className="kit-button kit-button-outline" onClick={() => setExtra({ query: queryKey, count: limit })}>{copy.more}</button>
          </div>}
        </> : <div className="mt-4 rounded-xl border border-border bg-surface2 p-6">
          <p className="font-bold">{copy.empty}</p>
          {(active.length > 0 || q) && <>
            <p className="mt-2 text-muted">{copy.suggest}</p>
            <button type="button" className="kit-button kit-button-outline mt-3" onClick={() => write({ ...clear, q: '' })}>{copy.clear}</button>
          </>}
        </div>}
      </section>
    </div>
  </div>;
}
