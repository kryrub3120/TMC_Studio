import { useTranslation } from '@tmc/ui';
import { legalLocales } from '@tmc/ui/legal-locales';
import { LegalDocPage } from './LegalDocPage';
import { LegalLink } from './PublicPageShell';

export function PrivacyPolicy() {
  const { language } = useTranslation();
  return (
    <LegalDocPage document="privacy" path="/privacy">
      <p><LegalLink href="/cookies">{legalLocales[language].cookies.title}</LegalLink></p>
    </LegalDocPage>
  );
}
