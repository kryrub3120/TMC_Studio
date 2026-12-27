/// <reference types="vite/client" />
import { hydrateSite, languageFromPath } from '@tmc/site-kit';
import { site } from './config';
import './index.css';

const container = document.getElementById('root');
if (container) {
  if (import.meta.env.DEV && /^\/(?:(?:pl|es)\/)?_kit\/?$/.test(window.location.pathname)) {
    void import('./kit').then(({ renderKit }) => renderKit(container));
  } else {
    const language = languageFromPath(window.location.pathname);
    const collectionCounts = { [language]: Number(container.dataset.collectionCount ?? 0) };
    hydrateSite({ ...site, collectionCounts }, container, {
      VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN,
      VITE_GA_ID: import.meta.env.VITE_GA_ID,
      VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
      VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
    });
  }
}
