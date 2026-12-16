import { track } from './analytics';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { loginPath, useSiteAuth } from './auth';
import { accountCopy } from './account-copy';
import { SiteIcon } from './components/SiteIcon';
import type { SiteLanguage } from './types';

const SavedContext = createContext<{
  ids: ReadonlySet<string> | null;
  pending: ReadonlySet<string>;
  error: boolean;
  toggle: (id: string) => Promise<void>;
} | null>(null);

export function SavedDrillsProvider({ children }: { children: ReactNode }) {
  const { session } = useSiteAuth();
  return <SavedDrillsState key={session?.user.id} userId={session?.user.id}>{children}</SavedDrillsState>;
}

function SavedDrillsState({ userId, children }: { userId?: string; children: ReactNode }) {
  const { client, ready } = useSiteAuth();
  const [ids, setIds] = useState<ReadonlySet<string> | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const inFlight = useRef(new Set<string>());
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!ready || !client || !userId) return;
    const abort = new AbortController();
    async function load() {
      if (!client || !userId) return;
      const saved = new Set<string>();
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await client.from('saved_drills').select('drill_id').eq('user_id', userId)
          .order('drill_id').range(offset, offset + 499).abortSignal(abort.signal);
        if (error) throw error;
        for (const row of data) saved.add(row.drill_id);
        if (data.length < 500) break;
      }
      if (!abort.signal.aborted) setIds(saved);
    }
    void load().catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => abort.abort();
  }, [client, ready, userId]);

  async function toggle(id: string) {
    if (!ids || !client || !userId || inFlight.current.has(id)) return;
    inFlight.current.add(id);
    setPending(new Set(inFlight.current));
    setError(false);
    const remove = ids.has(id);
    try {
      const result = remove
        ? await client.from('saved_drills').delete().eq('user_id', userId).eq('drill_id', id)
        : await client.from('saved_drills').upsert({ user_id: userId, drill_id: id }, { ignoreDuplicates: true });
      if (result.error) throw result.error;
      if (!remove) track('save_drill');
      setIds((current) => {
        const next = new Set(current);
        if (remove) next.delete(id);
        else next.add(id);
        return next;
      });
    } catch {
      setError(true);
    } finally {
      inFlight.current.delete(id);
      setPending(new Set(inFlight.current));
    }
  }

  return <SavedContext.Provider value={{ ids, error, pending, toggle }}>{children}</SavedContext.Provider>;
}

export function useSavedDrills() {
  return useContext(SavedContext);
}

export function SaveDrillButton({ id, language, compact = false }: { id: string; language: SiteLanguage; compact?: boolean }) {
  const { ready, session, client } = useSiteAuth();
  const saved = useSavedDrills();
  const [prompt, setPrompt] = useState(false);
  const copy = accountCopy[language];
  const pressed = Boolean(saved?.ids?.has(id));
  const className = compact ? 'kit-icon-button aria-pressed:text-accent-text' : 'kit-button kit-button-outline aria-pressed:text-accent-text';
  return (
    <>
      <button type="button" className={className} aria-label={copy.save} aria-pressed={pressed}
        disabled={!ready || !client || (Boolean(session) && (!saved?.ids || saved.pending.has(id)))}
        onClick={() => session ? void saved?.toggle(id) : setPrompt(!prompt)}>
        <SiteIcon name="heart" filled={pressed} />{!compact && copy.save}
      </button>
      {ready && !session && prompt && (
        <p role="status" className="absolute right-0 top-full z-10 mt-1 w-52 rounded-lg border border-border bg-surface p-3 text-sm shadow-lg">
          {copy.savePrompt}{' '}
          <a className="font-bold text-accent-text underline" href={loginPath(language, location.pathname + location.search + location.hash)}>
            {({ en: 'Sign in', pl: 'Zaloguj się', es: 'Inicia sesión' })[language]}
          </a>
        </p>
      )}
    </>
  );
}

export function SaveDrillsError({ language }: { language: SiteLanguage }) {
  return useSavedDrills()?.error ? <p role="alert" className="text-sm text-red-700">{accountCopy[language].error}</p> : null;
}
