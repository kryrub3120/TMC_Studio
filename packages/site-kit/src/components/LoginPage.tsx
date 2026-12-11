import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AUTH_RETURN_KEY, loginPath, safeNext, useSiteAuth } from '../auth';
import { languageFromPath, pathForLanguage, pathForRoute } from '../routes';
import type { LoginCopy, SiteConfig, SiteLanguage } from '../types';
import { Wordmark } from './SiteNavigation';
import { SiteChrome } from './SiteChrome';

const STORE = 'https://tacticsmadeclear.store';
const PRODUCTS = ['Rondopedia', 'Throwinpedia', 'TMC Studio'] as const;
const MARKS = ['rondo', 'throwin', 'studio'] as const;

interface AuthPageProps {
  site: SiteConfig;
  language: SiteLanguage;
  copy: LoginCopy;
}

export function LoginPage({ site, language, copy }: AuthPageProps) {
  const { client, ready } = useSiteAuth();
  const [next, setNext] = useState(pathForLanguage(language));
  const [status, setStatus] = useState<'idle' | 'pending' | 'sent' | 'error'>('idle');
  // The prerendered page has no client, and React keeps server attributes on hydration,
  // so the buttons must stay disabled until the provider is ready in the browser.
  const disabled = !ready || !client || status === 'pending';

  useEffect(() => {
    setNext(safeNext(new URLSearchParams(location.search).get('next'), pathForLanguage(language)));
  }, [language]);

  async function signIn(email?: string) {
    if (!client || status === 'pending') return;
    setStatus('pending');
    try {
      const fallback = pathForRoute(language, { name: 'account' });
      const params = new URLSearchParams(location.search);
      localStorage.setItem(AUTH_RETURN_KEY, safeNext(params.get('next'), fallback));
      const redirectTo = location.origin + pathForRoute(language, { name: 'authCallback' });
      const { error } = email
        ? await client.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, data: { locale: language } } })
        : await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
      if (error) throw error;
      if (email) setStatus('sent');
    } catch {
      setStatus('error');
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email');
    if (typeof email === 'string') void signIn(email.trim());
  }

  const nav = site.copy[language].nav;
  const terms = `${STORE}${pathForRoute(language, { name: 'legal', document: 'terms' })}`;
  const privacy = `${STORE}${pathForRoute(language, { name: 'legal', document: 'privacy' })}`;

  return (
    <div className="bg-bg text-text">
      <header className="border-b border-border bg-surface">
        <div className="site-container flex min-h-16 items-center justify-between gap-4">
          <Wordmark site={site} language={language} />
          <a className="rounded px-1 py-3 text-sm font-semibold text-muted hover:underline" href={next}>{copy.back}</a>
        </div>
      </header>
      <main className="site-container grid max-w-[934px] items-center gap-10 py-12 md:grid-cols-[1.05fr_1fr]">
        <section className="rounded-3xl border border-border bg-surface p-[30px] shadow-[0_20px_40px_-24px_#0b122066]">
          <h1 className="text-[28px] font-extrabold leading-[1.12] tracking-tight">{copy.title}</h1>
          <p className="mt-4 leading-relaxed text-muted">{copy.body}</p>
          <button type="button" disabled={disabled} onClick={() => void signIn()}
            className="kit-button kit-button-outline mt-3 min-h-[52px] w-full disabled:opacity-70">
            <GoogleMark />{copy.google}
          </button>
          <p className="my-3 flex items-center gap-3 text-center text-sm text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">{copy.divider}</p>
          <form onSubmit={submit} className="grid gap-3">
            <label htmlFor="login-email" className="text-sm font-bold">{copy.email}</label>
            <input id="login-email" name="email" type="email" autoComplete="email" required
              placeholder={copy.emailPlaceholder} className="min-h-[52px] w-full rounded-xl border border-border bg-surface px-3" />
            <button type="submit" disabled={disabled} className="kit-button kit-button-brand min-h-[52px] w-full disabled:opacity-70">
              {status === 'pending' ? copy.pending : copy.send}
            </button>
          </form>
          {status === 'sent' && <p role="status" className="mt-3 text-sm font-semibold text-accent-text">{copy.emailSent}</p>}
          {status === 'error' && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{copy.error}</p>}
          {ready && !client && <p role="status" className="mt-3 text-sm text-muted">{copy.unavailable}</p>}
          <p className="mt-3 text-sm leading-5 text-muted">
            {copy.finePrint} {copy.consent} <a className="underline" href={terms}>{nav.legal[0]}</a>{' '}
            {copy.consentAnd} <a className="underline" href={privacy}>{nav.legal[1]}</a>.
          </p>
        </section>
        <aside>
          <h2 className="text-2xl font-extrabold leading-tight">{copy.familyTitle}</h2>
          <ul className="mt-4 grid gap-2.5">
            {PRODUCTS.map((name, index) => (
              <li key={name} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5">
                <img src={`/auth-marks/${MARKS[index]}.svg`} alt="" width={32} height={32} />
                <div>
                  <p className="font-bold leading-tight">{name}</p>
                  <p className="text-sm leading-tight text-muted">{copy.familyDescriptions[index]}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-muted">{copy.familyNote}{' '}
            <a className="break-words font-bold text-accent-text hover:underline" href={`${STORE}/account`}>tacticsmadeclear.store/account</a>.
          </p>
        </aside>
      </main>
      <footer className="site-container py-5 text-center text-sm text-muted">
        {copy.company} · <a href={terms} className="hover:underline">{nav.legal[0]}</a> ·{' '}
        <a href={privacy} className="hover:underline">{nav.legal[1]}</a> ·{' '}
        <a href={`mailto:${site.contactEmail}`} className="break-all hover:underline">{site.contactEmail}</a>
      </footer>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width="18" height="18">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.23 5.48-4.74 7.18l7.73 6C44.45 38 46.98 31.85 46.98 24.55Z" />
      <path fill="#FBBC05" d="M10.53 28.59a14.39 14.39 0 0 1 0-9.18l-7.98-6.19a24.05 24.05 0 0 0 0 21.56l7.98-6.19Z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.93-5.8l-7.73-6c-2.15 1.45-4.93 2.3-8.2 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
    </svg>
  );
}

export function AuthCallback({ site, copy }: AuthPageProps) {
  const { client, ready } = useSiteAuth();
  const [failed, setFailed] = useState(false);
  const [next, setNext] = useState('/');
  const exchangeStarted = useRef(false);

  useEffect(() => {
    if (!ready || exchangeStarted.current) return;
    exchangeStarted.current = true;
    const complete = async () => {
      const params = new URLSearchParams(location.search);
      const target = safeNext(localStorage.getItem(AUTH_RETURN_KEY) ?? params.get('next'), '/');
      setNext(target);
      const code = params.get('code');
      if (!client || !code) throw new Error('Missing PKCE code');
      const { error } = await client.auth.exchangeCodeForSession(code);
      if (error) throw error;
      localStorage.removeItem(AUTH_RETURN_KEY);
      location.replace(target);
    };
    void complete().catch(() => {
      history.replaceState(null, '', location.pathname);
      setFailed(true);
    });
  }, [client, ready]);

  const language = languageFromPath(next);
  const localized = site.login?.[language] ?? copy;
  return (
    <main className="site-container py-12">
      <Wordmark site={site} language={language} />
      <h1 className="mt-6 text-2xl font-extrabold">{localized.callbackTitle}</h1>
      {failed ? (
        <div role="alert" className="mt-4 space-y-4">
          <p>{localized.callbackError}</p>
          <a className="kit-button kit-button-brand" href={loginPath(language, next)}>{site.copy[language].nav.signIn}</a>
        </div>
      ) : <p role="status" className="mt-4">{localized.pending}</p>}
    </main>
  );
}

export function AccountPage({ site, language, copy }: AuthPageProps) {
  const { client, session, ready } = useSiteAuth();
  const [error, setError] = useState(false);
  const path = pathForRoute(language, { name: 'account' });
  return (
    <SiteChrome site={site} language={language} route={{ name: 'account' }}>
      <section className="site-container py-12">
        <h1 className="text-3xl font-extrabold">{site.copy[language].nav.account}</h1>
        {ready && (session ? (
          <div className="mt-4 space-y-4">
            <p>{session.user.email}</p>
            <button className="kit-button kit-button-outline" type="button" onClick={async () => {
              try {
                const result = await client?.auth.signOut({ scope: 'local' });
                setError(Boolean(result?.error));
              } catch {
                setError(true);
              }
            }}>{copy.signOut}</button>
            {error && <p role="alert">{copy.error}</p>}
          </div>
        ) : (
          <a className="kit-button kit-button-brand mt-4" href={loginPath(language, path)}>{site.copy[language].nav.signIn}</a>
        ))}
      </section>
    </SiteChrome>
  );
}
