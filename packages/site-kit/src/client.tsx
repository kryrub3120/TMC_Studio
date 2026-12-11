import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { createSiteAuth, SiteAuthProvider, type SiteAuthEnv } from './auth';
import { KitPage, SiteRoot } from './render';
import { languageFromPath, pathForRoute, type SiteRoute } from './routes';
import type { SiteConfig } from './types';

const kitRoutes = ['premium', 'login', 'authCallback', 'account'] as const;

/** Hydrates the same route as the build-time render, with a client-only auth session. */
export function hydrateSite(site: SiteConfig, container: HTMLElement, env: SiteAuthEnv = {}): void {
  const { pathname } = window.location;
  const language = languageFromPath(pathname);
  const normalize = (path: string) => path.replace(/\/$|\.html$/g, '');
  const name = kitRoutes.find((name) => normalize(pathForRoute(language, { name })) === normalize(pathname));
  const route: SiteRoute | undefined = name && { name };
  const payload = document.getElementById('site-page');
  const page = payload ? JSON.parse(payload.textContent ?? '') as { name: string; data: unknown } : undefined;
  const Page = page && site.interactivePages?.[page.name];
  const root = (
    <StrictMode>
      <SiteAuthProvider client={site.login ? createSiteAuth(env) : null}>
        {Page && page ? <Page site={site} language={language} data={page.data} />
          : route ? <KitPage site={site} language={language} route={route} />
          : <SiteRoot site={site} language={language} />}
      </SiteAuthProvider>
    </StrictMode>
  );
  if (container.hasChildNodes()) hydrateRoot(container, root);
  else createRoot(container).render(root);
}
