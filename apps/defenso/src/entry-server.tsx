export { getPrerenderPages, renderPage, renderPrerenderPage, renderNotFoundPage } from '@tmc/site-kit/server';
export { buildBlogPages, blogFeedPath, postsForFeed, parseBlogPost } from '@tmc/site-kit/server';
export { site } from './config';
export { pathForRoute, SITE_LANGUAGES, PRIVATE_PATHS } from '@tmc/site-kit';

import { SITE_LANGUAGES } from '@tmc/site-kit';
import { phaseTranslation } from './DefencePhasePage';
import { collectionsTranslation } from './DefenceCollections';
import { phases } from './phases';

const phasePages = phases.map((phase) =>
  Object.fromEntries(SITE_LANGUAGES.map((language) => [language, phaseTranslation(language, phase)])));

export const pageTranslations = [...phasePages, Object.fromEntries(SITE_LANGUAGES.map(language => [language, collectionsTranslation(language)]))];
