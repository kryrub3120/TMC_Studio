/**
 * Origins of the content sites and the store that call the shared billing functions
 * (deployed with TMC Studio on tmcstudio.app). Used by CORS and by the redirect-URL
 * allowlists in create-checkout and create-portal-session.
 */
export const CONTENT_SITE_ORIGINS = [
  'https://rondopedia.com',
  'https://www.rondopedia.com',
  'https://throwinpedia.com',
  'https://www.throwinpedia.com',
  'https://defensopedia.com',
  'https://www.defensopedia.com',
  'https://tacticsmadeclear.store',
  'https://www.tacticsmadeclear.store',
] as const;
