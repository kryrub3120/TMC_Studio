import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { logger } from '../lib/logger';
import { authErrorKey } from '../lib/authErrors';
import { EVENTS, track } from '../lib/analytics';
import { translate, useTranslation, type Language } from '@tmc/ui';

/**
 * Full-page OAuth callback — used only by the `web-redirect` surface.
 * The popup surface uses the static /auth/popup-callback.html page and
 * exchanges the PKCE code in the main window (see useAuthStore).
 */
export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { t, setLanguage } = useTranslation();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const lang = new URLSearchParams(window.location.search).get('lang');
    if (lang === 'en' || lang === 'pl' || lang === 'es') setLanguage(lang as Language);
  }, [setLanguage]);

  useEffect(() => {
    let done = false;
    const startedAt = performance.now();
    const requestedLanguage = new URLSearchParams(window.location.search).get('lang');
    const callbackLanguage: Language =
      requestedLanguage === 'pl' || requestedLanguage === 'es' ? requestedLanguage : 'en';
    const callbackT = (key: string) => translate(key, undefined, callbackLanguage);

    // Warm the editor bundle while the PKCE exchange completes.
    void import('../App');

    const finish = () => {
      if (done) return;
      done = true;
      navigate('/board', { replace: true });
    };

    const fail = (message: string) => {
      if (done) return;
      done = true;
      setError(message);
    };

    const safety = setTimeout(() => {
      fail(callbackT('auth.callbackTimeout'));
    }, 10000);

    async function handleCallback() {
      const params = new URLSearchParams(window.location.search);
      const providerError = params.get('error_description') || params.get('error');
      if (providerError) {
        clearTimeout(safety);
        const expired = params.get('error_code') === 'otp_expired';
        // Cancelled on the Google page: back to the board, with the sign-in window open.
        if (params.get('error') === 'access_denied' && !expired) {
          useAuthStore.setState({ oauthInterrupted: true });
          finish();
          return;
        }
        logger.error('[Auth] OAuth callback: provider error', providerError);
        fail(callbackT(expired ? 'auth.errorLinkExpired' : 'auth.callbackFailed'));
        return;
      }

      if (!supabase) {
        clearTimeout(safety);
        fail(callbackT('auth.callbackUnavailable'));
        return;
      }

      try {
        const code = new URLSearchParams(window.location.search).get('code');
        // Exchange this one-time PKCE code here, once. detectSessionInUrl is
        // disabled on the shared client so initialization cannot race us.
        const result = code
          ? await supabase.auth.exchangeCodeForSession(code)
          : await supabase.auth.getSession();
        const { data: { session }, error } = result;
        const elapsed = Math.round(performance.now() - startedAt);

        if (done) return;

        if (error || !session?.user) {
          logger.error(`[Auth] OAuth callback failed after ${elapsed}ms`, error);
          clearTimeout(safety);
          fail(callbackT('auth.callbackSessionFailed'));
          return;
        } else {
          // Use session metadata directly — skip extra DB round-trip.
          // onAuthStateChange in useAuthStore fetches the real profile later.
          const u = session.user;
          // The profile may already be here; never put the placeholder over it.
          if (useAuthStore.getState().user?.id !== u.id) useAuthStore.setState({
            user: {
              planPending: true,
              id: u.id,
              email: u.email ?? '',
              full_name: u.user_metadata?.full_name ?? u.user_metadata?.name ?? undefined,
              avatar_url: u.user_metadata?.avatar_url ?? u.user_metadata?.picture ?? undefined,
              subscription_tier: 'free',
            },
            isAuthenticated: true,
            isPro: false,
            isTeam: false,
            teamId: null,
            isLoading: false,
          });
          track(EVENTS.AUTH_SUCCESS, { method: u.app_metadata?.provider ?? 'google' });
          logger.debug(`[Auth] OAuth callback completed in ${elapsed}ms`);
        }
      } catch (err) {
        logger.error('[Auth] OAuth callback: unexpected error', err);
        clearTimeout(safety);
        fail(callbackT(authErrorKey(err) === 'auth.errorNetwork' ? 'auth.errorNetwork' : 'auth.callbackFailed'));
        return;
      }

      clearTimeout(safety);
      finish();
    }

    handleCallback();

    return () => {
      done = true;
      clearTimeout(safety);
    };
  }, [navigate]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg p-4 text-text">
        <section className="w-full max-w-[440px] space-y-5 rounded-[20px] border border-border bg-surface p-7 shadow-2xl" role="alert">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">{t('auth.callbackErrorTitle')}</h1>
            <p className="text-[15px] leading-6 text-muted">{t('auth.callbackErrorDescription')}</p>
          </div>
          <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/board', { replace: true })}
            className="min-h-[52px] w-full rounded-xl bg-accent px-4 font-bold text-[#062016] hover:bg-accent-hover"
          >
            {t('auth.callbackBack')}
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="flex h-screen items-center justify-center bg-bg text-base text-text">
      {t('auth.callbackLoading')}
    </div>
  );
}
