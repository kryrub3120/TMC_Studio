/// <reference types="vite/client" />
import { hydrateSite } from '@tmc/site-kit';
import { site } from './config';
import { withZonePages } from './ThrowinZone';
import './index.css';

const container = document.getElementById('root');
if (container) {
  if (import.meta.env.DEV && /^\/(?:(?:pl|es)\/)?_kit\/?$/.test(window.location.pathname)) {
    void import('./kit').then(({ renderKit }) => renderKit(container));
  } else {
    hydrateSite(withZonePages(site), container, {
      VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN,
      VITE_GA_ID: import.meta.env.VITE_GA_ID,
      VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
      VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
    });
  }
}
