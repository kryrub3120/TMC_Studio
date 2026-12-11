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
  const plan = localPath.match(/^\/account\/plans\/(new|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/?$/i);
  const route: SiteRoute | undefined = site.library === 'rondo' && plan
    ? { name: 'trainingPlan', id: plan[1] } : name && { name };
  const payload = document.getElementById('site-page');
  const data = payload ? JSON.parse(payload.textContent ?? '') as { name: string; data: unknown } : undefined;
  const Page = data && site.interactivePages?.[data.name];
  const page = Page && data ? <Page site={site} language={language} data={data.data} />
    : route ? <KitPage site={site} language={language} route={route} />
    : <SiteRoot site={site} language={language} />;
  const withSaved = site.library && route?.name !== 'authCallback' && route?.name !== 'login';
  const root = (
    <StrictMode>
      <SiteAuthProvider client={site.login ? createSiteAuth(env) : null}>
        {withSaved ? <SavedDrillsProvider>{page}</SavedDrillsProvider> : page}
      </SiteAuthProvider>
    </StrictMode>
  );
  if (container.hasChildNodes() && !(plan && plan[1] !== 'new')) hydrateRoot(container, root);
  else createRoot(container).render(root);
}
