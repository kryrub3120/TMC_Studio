import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { welcomeNewAccount } from '@tmc/ui/welcome-account';
import { pathForRoute } from './routes';
import type { SiteLanguage } from './types';

export interface SiteAuthEnv {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

export function createSiteAuth(env: SiteAuthEnv) {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = env;
  return url && key ? createClient(url, key, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  }) : null;
}

const AuthContext = createContext<{
  client: SupabaseClient | null;
  session: Session | null;
  ready: boolean;
}>({ client: null, session: null, ready: false });

export function SiteAuthProvider({ client, children }: { client: SupabaseClient | null; children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!client) {
      setReady(true);
      return;
    }
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, currentSession) => {
      // Records the accepted terms and welcomes a new account; the function lives with TMC Studio.
      void welcomeNewAccount(currentSession, document.documentElement.lang, 'https://tmcstudio.app');
      setSession(currentSession);
      setReady(true);
    });
    return () => subscription.unsubscribe();
  }, [client]);

  return <AuthContext.Provider value={{ client, session, ready }}>{children}</AuthContext.Provider>;
}

export function useSiteAuth() {
  return useContext(AuthContext);
}

export function loginPath(language: SiteLanguage, next?: string) {
  const path = pathForRoute(language, { name: 'login' });
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

/** Validate the destination as it will be parsed by the browser. */
export function safeNext(value: string | null, fallback: string): string {
  // The URL parser strips ASCII whitespace and controls before parsing.
  // eslint-disable-next-line no-control-regex
  if (!value?.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020\u007f]/.test(value)) return fallback;
  const origin = 'https://site.invalid';
  const url = new URL(value, origin);
  const { pathname, search, hash } = url;
  if (url.origin !== origin || pathname.startsWith('//')) return fallback;
  if (/^\/(?:(?:en|pl|es)\/)?(?:login|auth\/callback)\/?$/.test(pathname)) return fallback;
  return pathname + search + hash;
}

// Supabase's allowlist can use the exact callback URL. PKCE already needs the
// initiating origin's storage, so keep the return path there with the verifier.
export const AUTH_RETURN_KEY = 'tmc-site-auth-next';
