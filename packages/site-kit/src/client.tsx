import { createRoot, hydrateRoot } from 'react-dom/client';
import { SiteRoot } from './render';
import { languageFromPath } from './routes';
import type { SiteConfig } from './types';

/** Hydrates the prerendered page in the browser. */
export function hydrateSite(site: SiteConfig, container: HTMLElement): void {
  const language = languageFromPath(window.location.pathname);
  const root = <SiteRoot site={site} language={language} />;
  if (container.hasChildNodes()) hydrateRoot(container, root);
  else createRoot(container).render(root);
}
