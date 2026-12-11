import type { ReactNode } from 'react';
import { pathForLanguage, pathForRoute, type SiteRoute } from '../routes';
import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from '../types';
import {
  DrawnInStudio,
  MobileBottomBar,
  SiteFooter,
  SiteHeader,
  type FooterGroup,
  type LanguageLinks,
  type SiteLink,
} from './SiteNavigation';

/** The store owns the legal documents for all three sites (plan §16). */
const STORE_URL = 'https://tacticsmadeclear.store';

const LEGAL_PATHS: Record<SiteLanguage, readonly string[]> = {
  en: ['legal/terms/', 'legal/privacy/', 'legal/cookies/', 'legal/refunds/', 'legal/company/'],
  pl: ['pl/prawne/regulamin/', 'pl/prawne/prywatnosc/', 'pl/prawne/cookies/', 'pl/prawne/zwroty/', 'pl/prawne/dane-firmy/'],
  es: ['es/legal/terms/', 'es/legal/privacy/', 'es/legal/cookies/', 'es/legal/refunds/', 'es/legal/company/'],
};

/**
 * Language switcher targets for a page. The 404 page has no translations, so its
 * switcher sends the visitor to the home page of each language instead.
 */
export function languageLinksFor(route: SiteRoute): LanguageLinks {
  const links: LanguageLinks = {};
  for (const code of SITE_LANGUAGES) {
    links[code] = route.name === 'notFound'
      ? pathForLanguage(code)
      : pathForRoute(code, route);
  }
  return links;
}

interface SiteChromeProps {
  site: SiteConfig;
  language: SiteLanguage;
  /** Route of the page inside the chrome, used for the language switcher and `aria-current`. */
  route: SiteRoute;
  children: ReactNode;
}

/**
 * Header, footer and phone bottom bar shared by every page that is not the home
 * page. The home page keeps its own layout until it is rebuilt in C4-1/C4-8.
 */
export function SiteChrome({ site, language, route, children }: SiteChromeProps) {
  const copy = site.copy[language];
  const nav = copy.nav;
  const library = pathForRoute(language, { name: 'rondos' });
  const collections = pathForRoute(language, { name: 'collections' });
  const premium = pathForRoute(language, { name: 'premium' });
  const login = pathForRoute(language, { name: 'login' });
  const account = pathForRoute(language, { name: 'account' });

  const links: SiteLink[] = [
    { label: nav.library, href: library, current: route.name === 'rondos' },
    { label: nav.collections, href: collections, current: route.name === 'collections' },
    { label: nav.premium, href: premium, current: route.name === 'premium', star: true },
  ];

  const groups: FooterGroup[] = [
    {
      title: site.name,
      links: [
        { label: nav.library, href: library },
        { label: nav.collections, href: collections },
        { label: nav.premium, href: premium },
      ],
    },
    {
      title: nav.family,
      links: [
        { label: 'TMC Studio', href: 'https://tmcstudio.app/' },
        { label: 'Rondopedia', href: 'https://rondopedia.com/' },
        { label: 'Throwinpedia', href: 'https://throwinpedia.com/' },
        { label: nav.store, href: STORE_URL },
      ],
    },
  ];

  const help: FooterGroup = {
    title: nav.help,
    links: [
      ...nav.legal.map((label, index) => ({
        label,
        href: `${STORE_URL}/${LEGAL_PATHS[language][index]}`,
      })),
      { label: nav.account, href: account },
    ],
  };

  return (
    <div className="kit-with-bottom-bar min-h-screen bg-bg text-text">
      <SiteHeader
        site={site}
        language={language}
        languages={languageLinksFor(route)}
        links={links}
        navigationLabel={nav.navigation}
        account={{
          login: { label: nav.signIn, href: login },
          signup: { label: nav.signUp, href: login },
        }}
      />
      <main>{children}</main>
      <DrawnInStudio
        site={site}
        language={language}
        title={nav.studioTitle}
        body={nav.studioBody}
        linkLabel={nav.openStudio}
      />
      <SiteFooter
        site={site}
        language={language}
        languages={languageLinksFor(route)}
        description={copy.metaDescription}
        groups={groups}
        help={help}
        company={nav.company}
        copyright={nav.copyright}
      />
      <MobileBottomBar
        label={nav.navigation}
        links={[
          { label: nav.library, href: library, icon: 'grid', current: route.name === 'rondos' },
          { label: nav.collections, href: collections, icon: 'search', current: route.name === 'collections' },
          { label: nav.premium, href: premium, icon: 'heart', current: route.name === 'premium' },
          { label: nav.account, href: account, icon: 'user' },
        ]}
      />
    </div>
  );
}
