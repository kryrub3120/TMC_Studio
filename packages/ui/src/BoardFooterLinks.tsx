/** The slim row under the board's bottom bar: version, legal pages, contact and social links. */

import React from 'react';
import { useTranslation } from './i18n.js';

const FOOTER_ROW_HEIGHT = 22;

export const BoardFooterLinks: React.FC<{
  version?: string;
  onNavigate?: (path: string) => void;
}> = ({ version, onNavigate }) => {
  const { t } = useTranslation();
  return (
    <div
      className="shrink-0 flex items-center justify-center gap-3 px-3 text-[10px] text-muted border-t border-border/50 overflow-hidden"
      style={{ height: FOOTER_ROW_HEIGHT }}
    >
      <div className="flex items-center gap-1.5 truncate shrink-0">
        <span className="font-semibold text-text">TMC Studio</span>
        {version && <a href="/changelog" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/changelog'); } }} className="opacity-70 hover:text-accent">v{version}</a>}
      </div>
      <span className="hidden sm:inline w-px h-3 bg-border shrink-0" />
      <div className="hidden sm:flex items-center gap-3 shrink-0">
        <a href="/privacy" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/privacy'); } }} className="hover:text-text transition-colors cursor-pointer">
          {t('footer.privacy')}
        </a>
        <a href="/terms" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/terms'); } }} className="hover:text-text transition-colors cursor-pointer">
          {t('footer.terms')}
        </a>
        <a href="/cookies" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/cookies'); } }} className="hover:text-text transition-colors cursor-pointer">
          {t('footer.cookies')}
        </a>
        <a href="mailto:support@tacticsmadeclear.store" className="hover:text-text transition-colors">
          {t('footer.contact')}
        </a>
        <a href="/report-bug" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/report-bug'); } }} className="hover:text-text transition-colors">
          {t('footer.reportBug')}
        </a>
        <a href="https://x.com/tmcstudio" target="_blank" rel="noopener noreferrer" className="hover:text-text transition-colors" aria-label={t('footer.social.x')}>
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
        <a href="https://www.linkedin.com/company/tmcstudio" target="_blank" rel="noopener noreferrer" className="hover:text-text transition-colors" aria-label={t('footer.social.linkedin')}>
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
        </a>
      </div>
    </div>
  );
};
