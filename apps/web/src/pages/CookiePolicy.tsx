import { useTranslation } from '@tmc/ui';
import { legalLocales } from '@tmc/ui/legal-locales';
import { resetCookieConsent } from '../components/CookieConsentBanner';
import { LegalDocPage } from './LegalDocPage';

export function CookiePolicy() {
  const { language } = useTranslation();
  return (
    <LegalDocPage document="cookies" path="/cookies">
      <button
        type="button"
        onClick={resetCookieConsent}
        className="rounded-md border border-border bg-surface2 px-4 py-2 font-medium text-text transition-colors hover:border-accent hover:text-accent"
      >
        {legalLocales[language].cookies.changeConsent}
      </button>
    </LegalDocPage>
  );
}
