/**
 * CookieConsentBanner — GDPR/ePrivacy compliant opt-in consent.
 *
 * Non-essential (analytics) cookies stay OFF until the user explicitly accepts.
 * Accept and Reject are given equal prominence (no dark pattern). The choice is
 * stored in localStorage and can be changed later from the Cookie Policy page.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@tmc/ui';

const STORAGE_KEY = 'tmc-cookie-consent';
const RESET_EVENT = 'tmc-cookie-consent-reset';

export type CookieConsent = { analytics: boolean; ts: string };

export function getCookieConsent(): CookieConsent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CookieConsent) : null;
  } catch {
    return null;
  }
}

export function resetCookieConsent(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
  window.dispatchEvent(new Event(RESET_EVENT));
}

export function CookieConsentBanner() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (getCookieConsent() === null) setVisible(true);

    const showBanner = () => setVisible(true);
    window.addEventListener(RESET_EVENT, showBanner);
    return () => window.removeEventListener(RESET_EVENT, showBanner);
  }, []);

  const decide = (analytics: boolean) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ analytics, ts: new Date().toISOString() }));
    } catch {
      /* ignore storage errors */
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label={t('cookieBanner.label')}
      className="tmc-cookie fixed inset-x-0 bottom-0 z-toast border-t border-border bg-surface/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between py-3 sm:py-4">
        <p className="text-sm sm:text-base text-muted">
          {t('cookieBanner.message')}{' '}
          <Link to="/cookies" className="text-accent hover:underline">{t('cookieBanner.policy')}</Link>
        </p>
        <div className="flex shrink-0 gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => decide(false)}
            className="rounded-md border border-border px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-base font-medium text-text transition-colors hover:bg-surface2 flex-1 sm:flex-none"
          >
            {t('cookieBanner.reject')}
          </button>
          <button
            type="button"
            onClick={() => decide(true)}
            className="rounded-md bg-accent px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-base font-medium text-[color:var(--cookie-accent-ink,white)] transition-colors hover:bg-accent-hover flex-1 sm:flex-none"
          >
            {t('cookieBanner.accept')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CookieConsentBanner;
