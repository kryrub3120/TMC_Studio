import { expect, test, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const origin = 'http://site.test';

// Guest plan pages live only in the two libraries, and the store has none.
const libraries = {
  rondo: {
    plan: 'account/plans/new',
    menu: { en: 'Training planner', pl: 'Plan treningu', es: 'Plan de entrenamiento' },
    title: { en: 'Training plan', pl: 'Plan treningu', es: 'Plan de entrenamiento' },
  },
  auty: {
    plan: 'account/match-plans/new',
    menu: { en: 'Match plan', pl: 'Plan na mecz', es: 'Plan de partido' },
    title: { en: 'Match plan', pl: 'Plan na mecz', es: 'Plan de partido' },
  },
} as const;

type LibraryName = keyof typeof libraries;
type Language = 'en' | 'pl' | 'es';

const copy = {
  en: {
    menuSignUp: 'Create a free account', menuSignIn: 'Sign in',
    signUp: 'Create a free account', signIn: 'Sign in',
    back: 'Back', loginTitle: 'Sign in or create a free account',
  },
  pl: {
    menuSignUp: 'Zacznij za darmo', menuSignIn: 'Zaloguj',
    signUp: 'Załóż darmowe konto', signIn: 'Zaloguj',
    back: 'Wróć', loginTitle: 'Zaloguj się albo załóż darmowe konto',
  },
  es: {
    menuSignUp: 'Crear una cuenta gratis', menuSignIn: 'Iniciar sesión',
    signUp: 'Crear una cuenta gratis', signIn: 'Iniciar sesión',
    back: 'Volver', loginTitle: 'Inicia sesión o crea una cuenta gratis',
  },
} as const;

/** Serve the prerendered build exactly as the host does; never touch the network. */
async function serveDist(page: Page, app: string) {
  const dist = join(process.cwd(), 'apps', app, 'dist');
  const pages = readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.html'));
  const routes = new Map(pages.map(file => {
    const path = file.endsWith('404.html') ? file : file.replace(/(index)?\.html$/, '');
    return ['/' + path, file];
  }));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const path = routes.get(url.pathname) ?? url.pathname;
    return route.fulfill({ path: join(dist, path) });
  });
  return routes;
}

/** Query parameter `next` as the browser parses it from an href or the address bar. */
function nextOf(href: string | null) {
  return new URL(href ?? '', origin).searchParams.get('next');
}

for (const language of ['en', 'pl', 'es'] as const satisfies readonly Language[]) {
  test(`plan gościa z mobilnego menu (${language})`, async ({ page }, testInfo) => {
    const app = testInfo.project.name;
    const library = libraries[app as LibraryName];
    test.skip(!library, 'sklep nie ma planu gościa');
    if (!library) return;

    const prefix = language === 'en' ? '' : '/' + language;
    const home = prefix + '/';
    const planPath = `${prefix}/${library.plan}`;
    const loginPath = `${prefix}/login`;
    const loginWithNext = `${loginPath}?next=${encodeURIComponent(planPath)}`;

    const routes = await serveDist(page, app);
    for (const required of [home, planPath, loginPath]) {
      expect(routes.has(required), required).toBe(true);
    }

    await test.step('mobilne menu prowadzi do gościa', async () => {
      await page.goto(origin + home);
      await expect(page.locator('#root')).not.toBeEmpty();

      const menu = page.locator('details[data-site-menu]');
      await menu.locator('summary').click();
      await expect(menu).toHaveAttribute('open', '');

      // Signing in and signing up from the menu return to the page the visitor is on.
      for (const label of [copy[language].menuSignIn, copy[language].menuSignUp]) {
        const link = menu.getByRole('link', { name: label, exact: true });
        await expect(link, label).toBeVisible();
        await expect(link, label).toHaveAttribute('href', `${loginPath}?next=${encodeURIComponent(home)}`);
        expect(nextOf(await link.getAttribute('href')), label).toBe(home);
      }

      const plan = menu.getByRole('link', { name: library.menu[language], exact: true });
      await expect(plan).toBeVisible();
      await plan.click();
      await expect(page).toHaveURL(origin + planPath);
    });

    await test.step('gość widzi plan i akcje konta', async () => {
      const main = page.locator('main');
      const signUp = main.getByRole('link', { name: copy[language].signUp, exact: true });
      const signIn = main.getByRole('link', { name: copy[language].signIn, exact: true });
      await expect(signUp).toBeVisible();
      await expect(signIn).toBeVisible();
      await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(main.getByRole('heading', { level: 1 })).toHaveText(library.title[language]);
      await expect(main.locator('ul > li')).toHaveCount(3);

      for (const [label, link] of [[copy[language].signUp, signUp], [copy[language].signIn, signIn]] as const) {
        await expect(link, label).toHaveAttribute('href', loginWithNext);
        expect(nextOf(await link.getAttribute('href')), label).toBe(planPath);
      }
    });

    await test.step('logowanie niesie next z planu', async () => {
      const main = page.locator('main');
      await main.getByRole('link', { name: copy[language].signIn, exact: true }).click();
      await expect(page).toHaveURL(url => url.pathname === loginPath && url.searchParams.get('next') === planPath);
      // No sign-in is attempted: only the public login view is checked.
      await expect(page.locator('main h1')).toHaveText(copy[language].loginTitle);
      const back = page.locator('header').getByRole('link', { name: copy[language].back, exact: true });
      await expect(back).toHaveAttribute('href', planPath);
    });
  });
}
