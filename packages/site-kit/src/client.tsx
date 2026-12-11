import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { createSiteAuth, SiteAuthProvider, type SiteAuthEnv } from './auth';
import { SavedDrillsProvider } from './saved-drills';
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
  const localPath = pathname.replace(/^\/(pl|es)\//, '/');
  const drill = localPath.match(/^\/(rondos|ronda|throw-ins|auty|saques)\/([a-z0-9-]+)\/?$/);
  let route: SiteRoute | undefined = name && { name };
  if (drill && site.library) route = { name: site.library === 'rondo' ? 'rondo' : 'throwIn', slug: drill[2] };
  const page = route ? <KitPage site={site} language={language} route={route} /> : <SiteRoot site={site} language={language} />;
  const withSaved = site.library && route?.name !== 'authCallback' && route?.name !== 'login';
  const root = (
    <StrictMode>
      <SiteAuthProvider client={site.login ? createSiteAuth(env) : null}>
        {withSaved ? <SavedDrillsProvider>{page}</SavedDrillsProvider> : page}
      </SiteAuthProvider>
    </StrictMode>
  );
  if (container.hasChildNodes()) hydrateRoot(container, root);
  else createRoot(container).render(root);
}
