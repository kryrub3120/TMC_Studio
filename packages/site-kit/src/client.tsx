import { initAnalytics, initErrors } from './analytics';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { createSiteAuth, SiteAuthProvider, type SiteAuthEnv } from './auth';
import { SavedDrillsProvider } from './saved-drills';
import { KitPage, SiteRoot } from './render';
import { planRoute } from './libraries';
import { languageFromPath, pathForRoute, type SiteRoute } from './routes';
import type { SiteConfig } from './types';

const kitRoutes = ['premium', 'login', 'authCallback', 'account'] as const;

/** Hydrates the same route as the build-time render, with a client-only auth session. */
export function hydrateSite(site: SiteConfig, container: HTMLElement, env: SiteAuthEnv & { VITE_SENTRY_DSN?: string; VITE_GA_ID?: string } = {}): void {
  const { pathname } = window.location;
  const language = languageFromPath(pathname);
  initAnalytics(env.VITE_GA_ID);
  void initErrors(env.VITE_SENTRY_DSN).catch(() => undefined);
  const banner = document.createElement('div');
  container.before(banner);
  createRoot(banner).render(<CookieConsentBanner language={language} />);
  // The same native disclosure is also present on non-hydrated pages.
  container.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || !(event.target instanceof Element)) return;
    const menu = event.target.closest<HTMLDetailsElement>('details[data-site-menu][open]');
    if (!menu) return;
    event.preventDefault();
    menu.open = false;
    menu.querySelector('summary')?.focus();
  });
  container.addEventListener('focusin', event => {
    const menu = container.querySelector<HTMLDetailsElement>('details[data-site-menu][open]');
    if (menu && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
  });
  if (container.hasAttribute('data-static')) return;
  const normalize = (path: string) => path.replace(/\/$|\.html$/g, '');
  const name = kitRoutes.find((name) => normalize(pathForRoute(language, { name })) === normalize(pathname));
  const localPath = pathname.replace(/^\/(pl|es)\//, '/');
  const plan = localPath.match(/^\/account\/(match-)?plans\/(new|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/?$/i);
  const printDrill = localPath.match(/^\/print\/([rad]-[0-9]{3,4})\/?$/i);
  const printPlan = localPath.match(/^\/print\/plan\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/?$/i);
  let route: SiteRoute | undefined = name && { name };
  if (plan && site.library && planRoute(site.library, 'new').name === (plan[1] ? 'matchPlan' : 'trainingPlan')) route = planRoute(site.library, plan[2]);
  if (site.library && printDrill) route = { name: 'print', code: printDrill[1] };
  if (site.library && printPlan) route = { name: 'printPlan', id: printPlan[1] };
  const payload = document.getElementById('site-page');
  const data = payload ? JSON.parse(payload.textContent ?? '') as { name: string; data: unknown } : undefined;
  const Page = data && site.interactivePages?.[data.name];
  const page = Page && data ? <Page site={site} language={language} data={data.data} />
    : route ? <KitPage site={site} language={language} route={route} />
    : <SiteRoot site={site} language={language} />;
  const withSaved = site.library && route?.name !== 'authCallback' && route?.name !== 'login' && route?.name !== 'print' && route?.name !== 'printPlan';
  const root = (
    <StrictMode>
      <SiteAuthProvider client={site.login ? createSiteAuth(env) : null}>
        {withSaved ? <SavedDrillsProvider>{page}</SavedDrillsProvider> : page}
      </SiteAuthProvider>
    </StrictMode>
  );
  const dynamic = route?.name === 'print' || route?.name === 'printPlan' || (plan && plan[2] !== 'new');
  if (container.hasChildNodes() && !dynamic) hydrateRoot(container, root);
  else createRoot(container).render(root);
}
