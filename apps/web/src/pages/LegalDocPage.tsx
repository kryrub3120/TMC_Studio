import type { ReactNode } from 'react';
import { useTranslation } from '@tmc/ui';
import { legalLocales, type LegalDocKey } from '@tmc/ui/legal-locales';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { LEGAL_UPDATED_AT, LegalList, LegalSection, PublicPageShell } from './PublicPageShell';

/** One legal document from the shared texts: the same words the store shows. */
export function LegalDocPage({ document, path, children }: { document: LegalDocKey; path: string; children?: ReactNode }) {
  const { language } = useTranslation();
  const { title, intro, sections } = legalLocales[language][document];
  useDocumentMeta({ title: `${title} | TMC Studio`, description: intro, path });

  return (
    <PublicPageShell title={title} description={intro} updatedAt={LEGAL_UPDATED_AT}>
      {sections.map((section) => (
        <LegalSection key={section.title} title={section.title}>
          {section.paragraphs?.map((text) => <p key={text}>{text}</p>)}
          {section.items && <LegalList>{section.items.map((text) => <li key={text}>{text}</li>)}</LegalList>}
        </LegalSection>
      ))}
      {children}
    </PublicPageShell>
  );
}
