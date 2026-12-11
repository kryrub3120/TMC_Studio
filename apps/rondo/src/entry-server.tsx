export { getPrerenderPages, renderPage, renderPrerenderPage, renderNotFoundPage } from '@tmc/site-kit/server';
export { site } from './config';
export { pathForRoute, SITE_LANGUAGES, PRIVATE_PATHS } from '@tmc/site-kit';

import { SITE_LANGUAGES } from '@tmc/site-kit';
import { rondoLibraryTranslation } from './RondoLibrary';

export const pageTranslations = [Object.fromEntries(SITE_LANGUAGES.map((language) => [language, rondoLibraryTranslation(language)]))];
