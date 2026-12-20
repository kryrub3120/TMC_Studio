import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { AccountPage } from './components/AccountPage';
import type { SiteConfig } from './types';

vi.mock('./auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('./auth')>(),
  useSiteAuth: () => ({ ready: true, session: null, client: null }),
}));
vi.mock('./components/SiteChrome', () => ({
  SiteChrome: ({ children }: { children: ReactNode }) => children,
}));

it.each([
  ['rondo', 'pl', 'Plan treningu', 'Załóż darmowe konto', 'Zaloguj'],
  ['throwin', 'pl', 'Plan na mecz', 'Załóż darmowe konto', 'Zaloguj'],
  ['rondo', 'en', 'Training plan', 'Create a free account', 'Sign in'],
  ['throwin', 'en', 'Match plan', 'Create a free account', 'Sign in'],
  ['rondo', 'es', 'Plan de entrenamiento', 'Crear una cuenta gratis', 'Iniciar sesión'],
  ['throwin', 'es', 'Plan de partido', 'Crear una cuenta gratis', 'Iniciar sesión'],
] as const)('shows guests the %s plan on the %s account page', (library, language, title, signup, signIn) => {
  const site = { library, copy: { [language]: { nav: { signIn } } } } as unknown as SiteConfig;
  const html = renderToStaticMarkup(<AccountPage site={site} language={language} />);
  const prefix = language === 'en' ? '' : '/' + language;
  const login = prefix + '/login?next=' + encodeURIComponent(prefix + '/account');
  expect(html).toContain('>' + title + '</h1>');
  expect(html.match(/<li\b/g)).toHaveLength(3);
  expect(html).toContain('A4');
  expect(html).toContain('TMC Studio');
  expect(html).toContain(`href="${login}">${signup}</a>`);
  expect(html).toContain(`href="${login}">${signIn}</a>`);
});
