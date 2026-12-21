import { useEffect, useState, type ReactNode } from 'react';
import { tmcStudioUrl } from './routes';
import type { SiteConfig, SiteLanguage } from './types';

export interface LibraryDrill {
  id: string;
  code: string;
  access: 'free' | 'premium';
  ages: string[];
  goal: string;
  extraGoals: string[];
  weight: number;
  thumbnail: string | null;
  slug: string;
  title: string;
  summary: string;
  area: string | null;
  format?: string;
  level?: string | null;
  positional?: string | null;
  players: number | null;
  type: string;
  zone?: string;
  side?: string | null;
  direction?: string | null;
  /** Defensopedia section, `defence_phase`. */
  phase?: string;
}

export interface LibraryIndex {
  drills: LibraryDrill[];
  labels: Record<string, Record<string, string>>;
}

type LoadState = { status: 'loading' | 'error' } | { status: 'ready'; index: LibraryIndex };

export function useLibraryIndex(language: SiteLanguage, retry: number): LoadState {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  useEffect(() => {
    const abort = new AbortController();
    fetch(`/data/index.${language}.json`, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load the library index.');
        const index = await response.json() as LibraryIndex;
        if (!Array.isArray(index.drills) || !index.labels) throw new Error('Invalid library index.');
        if (!abort.signal.aborted) setState({ status: 'ready', index });
      })
      .catch(() => {
        if (!abort.signal.aborted) setState({ status: 'error' });
      });
    return () => abort.abort();
  }, [language, retry]);
  return state;
}

/** Query keys and values are shared between the landing pages and library routes. */
export function useLibraryQuery() {
  const [query, setQuery] = useState(() => new URLSearchParams());
  useEffect(() => {
    const sync = () => setQuery(new URLSearchParams(window.location.search));
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  function write(setValues: Readonly<Record<string, string>>) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(setValues)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    setQuery(url.searchParams);
  }

  return { query, write };
}

export function ChoiceGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

export function Choice({ selected, onClick, children }: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className="min-h-10 rounded-full border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface2 aria-pressed:border-accent-text aria-pressed:bg-[var(--site-accent-soft)] aria-pressed:text-accent-text">
      {children}
    </button>
  );
}

export function StudioBanner({ site, language, title, body, action }: {
  site: SiteConfig;
  language: SiteLanguage;
  title: string;
  body: string;
  action: string;
}) {
  return (
    <aside className="border-y border-border bg-surface2">
      <div className="site-container flex flex-col items-start justify-between gap-4 py-8 md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="mt-1 text-muted">{body}</p>
        </div>
        <a className="kit-button shrink-0 kit-button-studio" href={tmcStudioUrl(site, language)}>{action}</a>
      </div>
    </aside>
  );
}
