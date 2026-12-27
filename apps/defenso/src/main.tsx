/// <reference types="vite/client" />
import { hydrateSite } from '@tmc/site-kit';
import { site } from './config';
import './index.css';

const container = document.getElementById('root');
if (container) {
  hydrateSite(site, container, {
    VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN,
    VITE_GA_ID: import.meta.env.VITE_GA_ID,
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  });
}
