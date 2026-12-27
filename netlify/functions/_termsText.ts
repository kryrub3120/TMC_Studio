/** The terms in force as a text file, the durable copy that goes with contract e-mails. */

import { LEGAL_VERSION } from '../../packages/ui/src/legal-details';
import { legalEn } from '../../packages/ui/src/locales/legal/en';
import { legalEs } from '../../packages/ui/src/locales/legal/es';
import { legalPl } from '../../packages/ui/src/locales/legal/pl';
import type { EmailLanguage } from './_postmark';

const TERMS_TEXT: Record<EmailLanguage, typeof legalPl> = { pl: legalPl, en: legalEn, es: legalEs };

/** The terms in force, as plain text attached to the confirmation. */
export function termsAsText(language: EmailLanguage): string {
  const { terms, updated } = TERMS_TEXT[language];
  const blocks = [terms.title, updated.replace('{{date}}', LEGAL_VERSION), terms.intro];
  for (const section of terms.sections) {
    blocks.push(section.title, ...(section.paragraphs ?? []));
    if (section.items) blocks.push(section.items.map((item) => `- ${item}`).join('\n'));
  }
  return `${blocks.join('\n\n')}\n`;
}

const TERMS_FILE: Record<EmailLanguage, string> = { pl: 'regulamin', en: 'terms', es: 'condiciones' };

export function termsAttachment(language: EmailLanguage): { name: string; content: string } {
  return { name: `${TERMS_FILE[language]}-${LEGAL_VERSION}.txt`, content: termsAsText(language) };
}
