import type { Language } from '@tmc/ui';

const LANGUAGES: readonly Language[] = ['en', 'pl', 'es'];

/**
 * Rondopedia and Throwinpedia always add `lang=pl|en|es` to links into TMC Studio
 * (drill and plan imports, "Open TMC Studio"). Read it before the first render:
 * /import/... rewrites the address to /board right after mounting.
 */
export function languageFromSearch(search: string): Language | null {
  const lang = new URLSearchParams(search).get('lang');
  return lang && (LANGUAGES as readonly string[]).includes(lang) ? (lang as Language) : null;
}

/**
 * On the board a `lang` has done its job once remembered. Left in the address it
 * would win over a language chosen later, on every reload.
 */
export function dropBoardLanguageFromUrl(): void {
  const url = new URL(window.location.href);
  if (url.pathname !== '/board' || !languageFromSearch(url.search)) return;
  url.searchParams.delete('lang');
  window.history.replaceState(window.history.state, '', url);
}

/** Remembers the language so later visits and non-React helpers (translate()) use it too. */
export function rememberLanguageFromUrl(search: string, storage: Storage | undefined = globalThis.localStorage): Language | null {
  const language = languageFromSearch(search);
  if (!language) return null;
  try {
    storage?.setItem('tmc-language', language);
  } catch {
    // Private mode: the language still applies to this visit.
  }
  return language;
}
