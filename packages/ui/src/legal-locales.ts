import { en } from './locales/en.js';
import { es } from './locales/es.js';
import { pl } from './locales/pl.js';

export const legalLocales = { en: en.legal, pl: pl.legal, es: es.legal };
export type LegalLocale = (typeof legalLocales)['en'];
