import { legalEn } from './locales/legal/en.js';
import { legalEs } from './locales/legal/es.js';
import { legalPl } from './locales/legal/pl.js';
import type { LegalContent } from './locales/legal/types.js';

export type { LegalContent, LegalDoc, LegalSection } from './locales/legal/types.js';
export type LegalDocKey = 'terms' | 'privacy' | 'cookies' | 'refunds';
export type LegalLocale = LegalContent;

export const legalLocales: Record<'en' | 'pl' | 'es', LegalContent> = { en: legalEn, pl: legalPl, es: legalEs };
