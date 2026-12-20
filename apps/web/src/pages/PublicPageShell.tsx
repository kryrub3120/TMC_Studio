import './public-identity.css';
import { useEffect, useCallback, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LanguageSwitcher, useTranslation } from '@tmc/ui';
import { COMPANY_DETAILS } from '@tmc/ui/legal-details';
import { LocalizedLink as Link } from '../components/LocalizedLink';
import appPackage from '../../package.json';

export const LEGAL_UPDATED_AT = '2026-06-16';

export function formatLegalDate(date: string, language: string) {
  return new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));
}

export { COMPANY_DETAILS, CONTACT_EMAILS } from '@tmc/ui/legal-details';

/**
 * Force DARK theme while mounted (brand v1.1 is dark-first).
 * Restores the previous theme on unmount.
 */
export function usePublicDarkTheme() {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const html = document.documentElement;
    const body = document.body;
    const hadDark = html.classList.contains('dark');
    const previousColorScheme = html.style.colorScheme;

    html.classList.add('dark');
    html.style.colorScheme = 'dark';
    body.classList.remove('bg-surface', 'text-text');

    return () => {
      if (hadDark) html.classList.add('dark');
      else html.classList.remove('dark');
      html.style.colorScheme = previousColorScheme;
    };
  }, []);
}

export function usePublicLightTheme() {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const html = document.documentElement;
    const body = document.body;
    const hadDark = html.classList.contains('dark');
    const previousColorScheme = html.style.colorScheme;

    html.classList.remove('dark');
    html.style.colorScheme = 'light';
    body.classList.remove('bg-gray-900', 'text-white');
    body.classList.add('bg-surface', 'text-text');

    return () => {
      if (hadDark) html.classList.add('dark');
      else html.classList.remove('dark');
      html.style.colorScheme = previousColorScheme;
      body.classList.remove('bg-surface', 'text-text');
    };
  }, []);
}

export function PublicBrand() {
  return (
    <Link to="/" className="tmc-brand" aria-label="TMC Studio">
      <img src="/brand/mark-on-dark.svg" width="36" height="36" alt="" />
      <img src="/brand/tmc-studio-on-dark.svg" width="138" height="24" alt="" />
    </Link>
  );
}

interface PublicPageShellProps {
  title: string;
  description?: string;
  updatedAt?: string;
  children: ReactNode;
}

export function PublicPageShell({ title, description, updatedAt, children }: PublicPageShellProps) {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  usePublicDarkTheme();

  const handleBack = useCallback(() => {
    // If document referrer is within this app, use browser history;
    // otherwise go to the board (/board) since that's where users
    // typically come from (footer links on the editor).
    if (document.referrer && new URL(document.referrer).hostname === window.location.hostname) {
      navigate(-1);
    } else {
      navigate('/board', { replace: true });
    }
  }, [navigate]);

  return (
    <div className="tmc-public min-h-screen bg-bg font-sans text-text">
      <header className="tmc-header sticky top-0 z-topbar border-b border-border bg-surface/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 px-4 py-3">
          <PublicBrand />
          <nav className="hidden items-center gap-5 md:flex" aria-label={t('common.mainNavigation')}>
            <Link to="/pricing" className="text-sm font-medium text-muted hover:text-text">
              {t('landing.nav.pricing')}
            </Link>
            <Link to="/privacy" className="text-sm font-medium text-muted hover:text-text">
              {t('footer.privacy')}
            </Link>
            <Link to="/terms" className="text-sm font-medium text-muted hover:text-text">
              {t('footer.terms')}
            </Link>
          </nav>
          <div className="flex items-center gap-1 sm:gap-3">
            <LanguageSwitcher />
            <Link to="/board" className="tmc-open-board rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg transition-colors hover:bg-accent-hover">
              {t('landing.nav.openBoard')}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 border-b border-border pb-8">
          <button onClick={handleBack} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-text">
            <span aria-hidden="true">←</span>
            {t('legal.back')}
          </button>
          <h1 className="tmc-display text-3xl font-bold tracking-tight text-text sm:text-5xl">{title}</h1>
          {description && <p className="mt-4 max-w-2xl text-base leading-7 text-muted">{description}</p>}
          {updatedAt && <p className="mt-4 text-sm text-muted">{t('legal.updated', { date: formatLegalDate(updatedAt, language) })}</p>}
        </div>

        <div className="space-y-8">
          {updatedAt && <LegalReviewBanner />}
          {children}
        </div>

        <CompanyPanel />
      </main>

      <PublicFooter />
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-surface p-5 shadow-sm">
      <h2 className="text-xl font-semibold tracking-tight text-text">{title}</h2>
      <div className="mt-3 space-y-3 text-base leading-7 text-muted">{children}</div>
    </section>
  );
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5 text-muted">{children}</ul>;
}

export function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="font-medium text-accent hover:text-accent-hover hover:underline">
      {children}
    </a>
  );
}

/**
 * LegalReviewBanner — visible draft marker for legal pages pending lawyer review.
 */
export function LegalReviewBanner() {
  const { t } = useTranslation();
  return (
    <div className="mb-6 rounded-lg border border-accent/40 bg-accent/5 p-4 text-sm text-text" role="alert">
      <p className="font-medium">⚠ {t('legal.draftBanner')}</p>
    </div>
  );
}

function CompanyPanel() {
  return (
    <aside className="mt-10 rounded-lg border border-border bg-surface p-5 text-sm leading-6 text-muted shadow-sm">
      <p className="font-semibold text-text">{COMPANY_DETAILS.displayName}</p>
      <p>{COMPANY_DETAILS.address}</p>
      <p>KRS: {COMPANY_DETAILS.krs} · NIP: {COMPANY_DETAILS.nip} · REGON: {COMPANY_DETAILS.regon}</p>
    </aside>
  );
}

/** Shared public footer used across all public pages. */
export function PublicFooter() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-border bg-surface/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between">
        <div>
          <PublicBrand />
          <p className="mt-2 max-w-xs text-base text-muted">{t('landing.footer.tagline')}</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label={t('footer.label')}>
          <Link to="/privacy" className="text-base text-muted hover:text-text">{t('footer.privacy')}</Link>
          <Link to="/terms" className="text-base text-muted hover:text-text">{t('footer.terms')}</Link>
          <Link to="/cookies" className="text-base text-muted hover:text-text">{t('footer.cookies')}</Link>
          <Link to="/refunds" className="text-base text-muted hover:text-text">{t('landing.footer.refunds')}</Link>
          <Link to="/legal" className="text-base text-muted hover:text-text">{t('landing.footer.legalNotice')}</Link>
          <Link to="/accessibility" className="text-base text-muted hover:text-text">{t('landing.footer.accessibility')}</Link>
          <Link to="/changelog" className="text-base text-muted hover:text-text">{t('footer.changelog')}</Link>
          <Link to="/report-bug" className="text-base text-muted hover:text-text">{t('footer.reportBug')}</Link>
        </nav>
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-sm text-muted">
        © {new Date().getFullYear()} TMC Studio · <Link to="/changelog" className="hover:text-accent">v{appPackage.version}</Link> · {t('landing.footer.rights')}
      </div>
    </footer>
  );
}
