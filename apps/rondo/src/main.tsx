/// <reference types="vite/client" />
import { hydrateSite } from '@tmc/site-kit';
import { site } from './config';
import './index.css';

const container = document.getElementById('root');
if (container) {
  if (import.meta.env.DEV && /^\/(?:(?:pl|es)\/)?_kit\/?$/.test(window.location.pathname)) {
    void import('./kit').then(({ renderKit }) => renderKit(container));
  } else {
    hydrateSite(site, container);
  }
}
