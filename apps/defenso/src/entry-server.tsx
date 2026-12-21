export { getPrerenderPages, renderPage, renderPrerenderPage, renderNotFoundPage } from '@tmc/site-kit/server';
export { buildBlogPages, blogFeedPath, postsForFeed, parseBlogPost } from '@tmc/site-kit/server';
export { site } from './config';
export { pathForRoute, SITE_LANGUAGES, PRIVATE_PATHS } from '@tmc/site-kit';

import { SITE_LANGUAGES } from '@tmc/site-kit';
import { phaseTranslation } from './DefencePhasePage';
import { phases } from './phases';

export const pageTranslations = phases.map((phase) =>
  Object.fromEntries(SITE_LANGUAGES.map((language) => [language, phaseTranslation(language, phase)])));
