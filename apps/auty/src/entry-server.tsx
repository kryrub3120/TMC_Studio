export { getPrerenderPages, renderPage, renderPrerenderPage, renderNotFoundPage } from '@tmc/site-kit/server';
export { buildBlogPages, blogFeedPath, postsForFeed, parseBlogPost } from '@tmc/site-kit/server';
import { site as config } from './config';
export { pathForRoute, SITE_LANGUAGES, PRIVATE_PATHS } from '@tmc/site-kit';

import { SITE_LANGUAGES } from '@tmc/site-kit';
import { withZonePages, zoneTranslation } from './ThrowinZone';
import { pitchZones } from './ZoneMap';

export const pageTranslations = pitchZones.map((zone) =>
  Object.fromEntries(SITE_LANGUAGES.map((language) => [language, zoneTranslation(language, zone)])));

export const site = withZonePages(config);
