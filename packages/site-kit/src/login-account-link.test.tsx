import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LoginPage } from './components/LoginPage';
import { siteLoginCopy } from './login-copy';
import type { SiteConfig, SiteLanguage, SiteNavCopy } from './types';

const loginCopy = siteLoginCopy({ en: 'Sign in', pl: 'Zaloguj się', es: 'Inicia sesión' });

function siteFor(language: SiteLanguage): SiteConfig {
  return {
    id: 'rondopedia',
    domain: 'rondopedia.com',
    name: 'Rondopedia',
    wordmark: ['Rondo', 'pedia'],
    logoMark: '/logo-mark.svg',
    contactEmail: 'support@tacticsmadeclear.store',
    copy: {
      [language]: {
        nav: { legal: ['Terms', 'Privacy'] } as unknown as SiteNavCopy,
      },
    } as unknown as SiteConfig['copy'],
  } as SiteConfig;
}

describe('LoginPage account link', () => {
  it.each([
    ['en', '/account'],
    ['pl', '/pl/account'],
    ['es', '/es/account'],
  ] as const)('points the %s account link to the localized store path', (language, path) => {
    const markup = renderToStaticMarkup(
      <LoginPage site={siteFor(language)} language={language} copy={loginCopy[language]} />,
    );
    expect(markup).toContain(`href="https://tacticsmadeclear.store${path}">tacticsmadeclear.store${path}</a>`);
  });
});
