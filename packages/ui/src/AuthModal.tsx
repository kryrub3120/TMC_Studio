/**
 * AuthModal - Login/Register Modal
 * TMC Studio - Authentication UI
 */

import React, { useState, useEffect } from 'react';
import { useTranslation } from './i18n.js';
import { CloseButton } from './CloseButton.js';
import { useDialog } from './useDialog.js';

/** Apple sign-in is ready but hidden until the Apple developer account exists
 *  (and the provider is switched on in Supabase). This is the only switch. */
const APPLE_SIGN_IN_ENABLED = false;

type AuthMode = 'login' | 'register' | 'forgot';
/** What was mailed, so that "send again" repeats the same thing. */
type Sent = 'confirmation' | 'reset' | 'link';
type OAuthStatus =
  | 'idle'
  | 'emailSubmitting'
  | 'oauthOpening'
  | 'oauthWaitingForProvider'
  | 'oauthCallbackReceived'
  | 'sessionReady'
  | 'profileHydrating'
  | 'done'
  | 'cancelled'
  | 'error';

interface AuthModalProps {
  isOpen: boolean;
  premiumDrill?: { library: string; href: string };
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onSignInWithGoogle?: () => Promise<void>;
  onSignInWithApple?: () => Promise<void>;
  /** Leave the way to Google or Apple and give the window back. */
  onCancelOAuth?: () => void;
  /** Google or Apple sign-in was started and not finished. */
  oauthInterrupted?: boolean;
  onSendResetLink?: (email: string) => Promise<void>;
  /** One-time sign-in link by e-mail (accounts from Rondopedia / Throwinpedia have no password). */
  onSendSignInLink?: (email: string) => Promise<void>;
  onResendConfirmation?: (email: string) => Promise<void>;
  error?: string | null;
  onClearError?: () => void;
  isLoading?: boolean;
  oauthStatus?: OAuthStatus;
  oauthProvider?: 'google' | 'apple' | null;
  /** DEV-ONLY: instantly sign in as a fake free/pro/team user for testing.
   *  Only pass this in when import.meta.env.DEV is true - safe to remove
   *  later along with the matching block in useAuthStore. */
  onDevLogin?: (tier: 'free' | 'pro' | 'team') => void;
}

const LINK = 'min-h-11 px-1 text-[15px] font-medium text-text underline decoration-accent decoration-2 underline-offset-[5px] hover:decoration-accent-hover disabled:opacity-50';
const PRIMARY = 'w-full min-h-[52px] rounded-xl bg-accent px-4 text-base font-bold text-[#062016] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50';
const PROVIDER = 'flex w-full min-h-[60px] items-center justify-center gap-3 rounded-xl border border-border bg-white px-4 text-base font-semibold text-[#0b1220] transition-colors hover:bg-gray-100 disabled:opacity-50';
const INPUT = 'w-full min-h-[52px] rounded-xl border border-border bg-surface2 px-4 text-base text-text placeholder:text-muted/60 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent';
const ERROR = 'rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-3 text-sm text-red-700 dark:text-red-300';
const TITLE = 'text-2xl font-bold leading-tight text-text';
const TEXT = 'text-[15px] leading-6 text-muted';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  premiumDrill,
  onClose,
  onSignIn,
  onSignUp,
  onSignInWithGoogle,
  onSignInWithApple,
  onCancelOAuth,
  oauthInterrupted = false,
  onSendResetLink,
  onSendSignInLink,
  onResendConfirmation,
  onDevLogin,
  error,
  onClearError,
  isLoading = false,
  oauthStatus = 'idle',
  oauthProvider,
}) => {
  const { t } = useTranslation();
  const dialogRef = useDialog(isOpen, onClose);
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const [resent, setResent] = useState(false);
  // The forgot-password screen only asks for the e-mail.
  const emailOnly = mode === 'forgot';

  // The window stays mounted: the next opening starts at the sign-in form.
  useEffect(() => {
    if (isOpen) return;
    setMode('login');
    setPassword('');
    setSent(null);
    setLocalError(null);
  }, [isOpen]);

  const reset = () => {
    setLocalError(null);
    setSent(null);
    setResent(false);
    onClearError?.();
  };

  // The e-mail stays: a coach types it once.
  const handleModeChange = (newMode: AuthMode) => {
    reset();
    setPassword('');
    setMode(newMode);
  };

  /** Returns true when the address is usable; otherwise says what is wrong. */
  const checkEmail = () => {
    const problem = !email ? 'auth.requiredFields' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'auth.errorBadEmail' : null;
    if (problem) setLocalError(t(problem));
    return !problem;
  };

  const send = async (kind: Sent) => {
    if (kind === 'confirmation') await onResendConfirmation?.(email);
    else if (kind === 'reset') await onSendResetLink?.(email);
    else await onSendSignInLink?.(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    reset();
    if (!checkEmail()) return;
    if (!emailOnly && !password) {
      setLocalError(t('auth.requiredFields'));
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setLocalError(t('auth.passwordTooShort'));
      return;
    }

    try {
      if (mode === 'login') {
        await onSignIn(email, password);
        onClose();
      } else if (mode === 'register') {
        await onSignUp(email, password);
        setPassword('');
        setSent('confirmation');
      } else {
        await send('reset');
        setSent('reset');
      }
    } catch {
      // Error is handled by parent via error prop
    }
  };

  const handleSignInLink = async () => {
    reset();
    if (!checkEmail()) return;
    try {
      await send('link');
      setSent('link');
    } catch {
      // Error is handled by parent via error prop
    }
  };

  const handleResend = async (kind: Sent) => {
    // Not reset(): this screen stays.
    setResent(false);
    onClearError?.();
    try {
      await send(kind);
      setResent(true);
    } catch {
      // Error is handled by parent via error prop
    }
  };

  const handleProvider = async (signIn?: () => Promise<void>) => {
    if (!signIn) return;
    reset();
    try {
      await signIn();
    } catch {
      // Error handled by parent
    }
  };

  if (!isOpen) return null;

  // The store emits translation keys (auth.error…).
  const translatedError = error && error.startsWith('auth.error') ? t(error) : error;
  const isUnconfirmedError = error === 'auth.errorEmailNotConfirmed';
  const displayError = localError || (isUnconfirmedError ? null : translatedError);
  const leaving =
    oauthStatus === 'oauthOpening' ||
    oauthStatus === 'oauthWaitingForProvider' ||
    oauthStatus === 'oauthCallbackReceived';
  const providerName = oauthProvider === 'apple' ? 'Apple' : 'Google';
  const title = premiumDrill
    ? t('contentImport.premiumTitle', { library: premiumDrill.library })
    : t(mode === 'register' ? 'auth.createAccount' : 'auth.loginTitle');

  const errorBox = displayError && <p className={ERROR} role="alert">{displayError}</p>;

  let content: React.ReactNode;
  if (leaving) {
    content = (
      <>
        <div className="space-y-2">
          <h2 id="auth-modal-title" className={TITLE}>{t('auth.goingTo', { provider: providerName })}</h2>
          <p className={TEXT}>{t('auth.goingDescription')}</p>
        </div>
        <div role="status" aria-label={t('auth.loading')} className="h-1.5 overflow-hidden rounded-full bg-border">
          <div className="h-full w-[45%] animate-pulse rounded-full bg-accent" />
        </div>
        <div className="flex flex-wrap justify-between gap-x-4">
          <button type="button" className={LINK} onClick={onCancelOAuth}>{t('auth.cancel')}</button>
          <button type="button" className={LINK} onClick={() => handleProvider(oauthProvider === 'apple' ? onSignInWithApple : onSignInWithGoogle)}>
            {t('auth.openAgain')}
          </button>
        </div>
      </>
    );
  } else if (sent) {
    content = (
      <>
        <div className="space-y-2">
          <h2 id="auth-modal-title" className={TITLE}>{t('auth.checkInbox')}</h2>
          <p className={TEXT}>
            {t('auth.linkSentTo')} <strong className="break-all text-text">{email}</strong>. {t('auth.linkSentHint')}
          </p>
        </div>
        {errorBox}
        <button type="button" className={PRIMARY} onClick={onClose}>{t('auth.backToBoard')}</button>
        <div className="flex flex-wrap justify-between gap-x-4">
          <button type="button" className={LINK} onClick={() => handleModeChange(sent === 'confirmation' ? 'register' : 'forgot')}>
            {t('auth.changeEmail')}
          </button>
          <button type="button" className={LINK} disabled={isLoading} onClick={() => handleResend(sent)}>
            {t(resent ? 'auth.resent' : 'auth.resend')}
          </button>
        </div>
      </>
    );
  } else {
    content = (
      <>
        <div className="space-y-2">
          <h2 id="auth-modal-title" className={TITLE}>{emailOnly ? t('auth.resetPassword') : title}</h2>
          <p className={TEXT}>
            {t(emailOnly ? 'auth.resetSubtitle' : premiumDrill ? 'contentImport.premiumSignIn' : 'auth.subtitle')}
          </p>
          {premiumDrill && (
            <a className="inline-block text-sm text-text underline decoration-accent decoration-2 underline-offset-4 hover:decoration-accent-hover" href={premiumDrill.href}
              target="_blank" rel="noopener noreferrer">
              {t('contentImport.premiumLink')}
            </a>
          )}
        </div>

          {/* DEV-ONLY: Test login buttons - bypass Google/Supabase entirely.
              onDevLogin is only passed in from the app when
              import.meta.env.DEV is true. Safe to delete this block +
              onDevLogin prop + useAuthStore.devLogin once real-auth
              testing is done. */}
          {onDevLogin && !emailOnly && (
            <div className="p-3 border border-dashed border-yellow-500/50 rounded-lg bg-yellow-500/5">
              <p className="text-[11px] uppercase tracking-wide text-yellow-700 dark:text-yellow-400 font-semibold mb-2">
                {t('auth.devLogin')}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onDevLogin('free')}
                  className="flex-1 px-2 py-1.5 text-xs font-medium bg-surface2 hover:bg-surface text-text border border-border rounded-md transition-colors"
                >
                  {t('auth.freeTier')}
                </button>
                <button
                  type="button"
                  onClick={() => onDevLogin('pro')}
                  className="flex-1 px-2 py-1.5 text-xs font-medium bg-surface2 hover:bg-surface text-text border border-border rounded-md transition-colors"
                >
                  {t('auth.proTier')}
                </button>
                <button
                  type="button"
                  onClick={() => onDevLogin('team')}
                  className="flex-1 px-2 py-1.5 text-xs font-medium bg-surface2 hover:bg-surface text-text border border-border rounded-md transition-colors"
                >
                  {t('auth.teamTier')}
                </button>
              </div>
            </div>
          )}

          {!emailOnly && oauthInterrupted && (
            <p className={ERROR} role="status">{t('auth.errorGoogle', { provider: providerName })}</p>
          )}

          {!emailOnly && onSignInWithGoogle && (
            <>
              <div className="space-y-3">
                <button type="button" className={PROVIDER} disabled={isLoading} onClick={() => handleProvider(onSignInWithGoogle)}>
                  <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                  {t('auth.continueGoogle')}
                </button>
                {APPLE_SIGN_IN_ENABLED && onSignInWithApple && (
                  <button type="button" className={PROVIDER} disabled={isLoading} onClick={() => handleProvider(onSignInWithApple)}>
                    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24"><path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" /></svg>
                    {t('auth.continueApple')}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm text-muted">
                <div className="h-px flex-1 bg-border" />
                {t('auth.orEmail')}
                <div className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          {errorBox}

          {/* Resend confirmation (shown when login fails with unconfirmed email) */}
          {isUnconfirmedError && !emailOnly && (
            <div className="space-y-2 rounded-xl border border-yellow-500/50 bg-yellow-500/10 p-3 text-sm text-yellow-800 dark:text-yellow-400" role="alert">
              <p>{t('auth.emailNotConfirmed')}</p>
              {onResendConfirmation && email && (
                <button type="button" className={LINK} disabled={isLoading}
                  onClick={async () => {
                    try {
                      await onResendConfirmation(email);
                      onClearError?.();
                      setSent('confirmation');
                    } catch {
                      // Error shown via parent error prop
                    }
                  }}>
                  {t('auth.resendConfirmation')}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-text">{t('auth.email')}</span>
              <input type="email" inputMode="email" autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} className={INPUT} />
            </label>
            {!emailOnly && (
              <label className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-text">{t(mode === 'register' ? 'auth.passwordMin' : 'auth.password')}</span>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className={INPUT} />
              </label>
            )}
            <button type="submit" disabled={isLoading} className={PRIMARY}>
              {isLoading
                ? t('auth.loading')
                : t(mode === 'login' ? 'auth.signIn' : mode === 'register' ? 'auth.createAccount' : 'auth.sendResetLink')}
            </button>
          </form>

          {emailOnly && onSendSignInLink && (
            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-sm leading-5 text-muted">{t('auth.signInLinkSubtitle')}</p>
              <button type="button" className={LINK} disabled={isLoading} onClick={handleSignInLink}>
                {t('auth.useSignInLink')}
              </button>
            </div>
          )}

          <div className={`flex flex-wrap gap-x-4 ${mode === 'login' ? 'justify-between' : 'justify-center'}`}>
            {mode === 'login' && (
              <>
                <button type="button" className={LINK} onClick={() => handleModeChange('register')}>{t('auth.signUp')}</button>
                <button type="button" className={LINK} onClick={() => handleModeChange('forgot')}>{t('auth.forgotPassword')}</button>
              </>
            )}
            {mode === 'register' && (
              <button type="button" className={LINK} onClick={() => handleModeChange('login')}>{t('auth.alreadyAccount')}</button>
            )}
            {emailOnly && (
              <button type="button" className={LINK} onClick={() => handleModeChange('login')}>← {t('auth.backToSignIn')}</button>
            )}
          </div>

          {!emailOnly && (
            <p className="text-center text-[13px] leading-5 text-muted">
              {t('auth.legalPrefix')}{' '}
              <a className="text-text underline" href="/terms" target="_blank" rel="noopener">{t('auth.legalTerms')}</a>{' '}
              {t('auth.legalAnd')}{' '}
              <a className="text-text underline" href="/privacy" target="_blank" rel="noopener">{t('auth.legalPrivacy')}</a>.
            </p>
          )}
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center p-4 max-sm:p-0">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* On a phone the window is the whole screen, with the close button above the title. */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative flex max-h-full w-full max-w-[440px] flex-col gap-5 overflow-y-auto overscroll-contain rounded-[20px] border border-border bg-surface p-7 shadow-2xl outline-none max-sm:h-full max-sm:max-w-none max-sm:rounded-none max-sm:border-0 max-sm:pt-16 [&>*]:shrink-0"
      >
        {/* First in the window, so that Tab reaches it. */}
        <CloseButton corner onClick={onClose} />
        {content}
      </div>
    </div>
  );
};
