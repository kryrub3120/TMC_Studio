/**
 * ResetPasswordPage - Set new password after clicking recovery link
 *
 * PKCE exchange happens on this page via Supabase SDK detectSessionInUrl.
 * User lands here after clicking the reset link in the email.
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { translate, useTranslation, type Language } from '@tmc/ui';
import { supabase } from '../lib/supabase';
import { logger } from '../lib/logger';
import { authErrorKey } from '../lib/authErrors';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { t, setLanguage } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const lang = new URLSearchParams(window.location.search).get('lang');
    if (lang === 'en' || lang === 'pl' || lang === 'es') setLanguage(lang as Language);
  }, [setLanguage]);

  useEffect(() => {
    const requestedLanguage = new URLSearchParams(window.location.search).get('lang');
    const linkLanguage: Language =
      requestedLanguage === 'pl' || requestedLanguage === 'es' ? requestedLanguage : 'en';
    const linkT = (key: string) => translate(key, undefined, linkLanguage);

    if (!supabase) {
      setError(linkT('auth.authNotConfigured'));
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setIsReady(true);
      } else {
        // Retry a few times to allow PKCE exchange to complete
        const retries = [500, 1500, 3000];
        let done = false;
        retries.forEach((delay) => {
          setTimeout(async () => {
            if (done) return;
            const { data: { session: retrySession } } = await supabase!.auth.getSession();
            if (retrySession?.user) {
              done = true;
              setIsReady(true);
            }
          }, delay);
        });
        setTimeout(() => {
          if (!done) {
            done = true;
            setError(linkT('auth.resetPasswordInvalid'));
          }
        }, 4000);
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password) {
      setError(t('auth.resetPasswordEnterNew'));
      return;
    }

    if (password.length < 8) {
      setError(t('auth.passwordTooShort'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('auth.passwordsMismatch'));
      return;
    }

    setIsLoading(true);

    try {
      if (!supabase) throw new Error(t('auth.authNotConfigured'));
      
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) throw updateError;

      setSuccess(true);
      logger.debug('[Auth] Password reset successful');

      setTimeout(() => {
        navigate('/board', { replace: true });
      }, 2000);
    } catch (err) {
      const key = authErrorKey(err);
      const message = t(key === 'auth.errorGeneric' ? 'auth.resetFailed' : key);
      logger.error('[Auth] Password reset error:', err);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="w-full max-w-[440px]">
        <div className="bg-surface rounded-[20px] shadow-2xl overflow-hidden border border-border">
          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-border">
            <h1 className="text-2xl font-bold text-text">
              {t('auth.resetPasswordTitle')}
            </h1>
            <p className="text-sm text-muted mt-1">
              {t('auth.resetPasswordSubtitle')}
            </p>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Success */}
            {success && (
              <div className="mb-4 p-3 bg-green-500/10 border border-green-500/40 rounded-xl text-green-800 dark:text-green-400 text-sm">
                {t('auth.resetPasswordSuccess')}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/40 rounded-xl text-red-700 dark:text-red-300 text-sm">
                {error}
              </div>
            )}

            {!isReady && !error && (
              <div className="text-center py-8">
                <div className="inline-block w-8 h-8 border-4 border-border border-t-accent rounded-full animate-spin mb-3" />
                <p className="text-muted text-sm">{t('auth.resetPasswordVerifying')}</p>
              </div>
            )}

            {isReady && !success && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-text mb-2">
                    {t('auth.newPassword')}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full min-h-[52px] px-4 bg-surface2 border border-border rounded-xl text-text placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-text mb-2">
                    {t('auth.confirmNewPassword')}
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full min-h-[52px] px-4 bg-surface2 border border-border rounded-xl text-text placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full min-h-[52px] px-4 bg-accent hover:bg-accent-hover text-[#062016] font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      {t('auth.resettingPassword')}
                    </span>
                  ) : (
                    t('auth.resetPasswordButton')
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Footer with back link (only if not success) */}
          {!success && (
            <div className="px-6 pb-6 text-center">
              <button
                onClick={() => navigate('/', { replace: true })}
                className="min-h-11 text-[15px] font-medium text-text underline decoration-accent decoration-2 underline-offset-[5px]"
              >
                {t('auth.resetPasswordBackHome')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
