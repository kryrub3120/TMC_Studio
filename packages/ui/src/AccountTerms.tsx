/** The sentence next to every button that can create an account: terms, age, privacy information. */

import { useTranslation } from './i18n.js';

export function AccountTerms({ className }: { className?: string }) {
  const { t, language } = useTranslation();
  const prefix = language === 'en' ? '' : `/${language}`;
  const link = (path: 'terms' | 'privacy', key: string) => (
    <a className="text-text underline" href={`${prefix}/${path}/`} target="_blank" rel="noopener">{t(key)}</a>
  );
  return (
    <p className={className ?? 'text-center text-[13px] leading-5 text-muted'} data-testid="account-terms">
      {t('auth.legalPrefix')} {link('terms', 'auth.legalTerms')} {t('auth.legalAge')} {link('privacy', 'auth.legalPrivacy')}.
    </p>
  );
}
