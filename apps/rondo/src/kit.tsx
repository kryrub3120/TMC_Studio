import { createRoot } from 'react-dom/client';
import { languageFromPath } from '@tmc/site-kit';
import { KitPreview } from '@tmc/site-kit/preview';
import '@tmc/site-kit/preview.css';
import { kitCopy, site } from './site';

export function renderKit(container: HTMLElement) {
  const language = languageFromPath(window.location.pathname);
  document.documentElement.lang = language;
  createRoot(container).render(<KitPreview site={site} language={language} copy={kitCopy[language]} />);
}
