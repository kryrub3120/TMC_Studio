import { familyLibraries } from '../libraries';
import { loginPath, useSiteAuth } from '../auth';
import type { ReactNode } from 'react';
import { pathForLanguage, pathForRoute, tmcStudioUrl, type SiteRoute } from '../routes';
import { faqLink } from '../faq';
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

export const LEGAL_PATHS: Record<SiteLanguage, readonly string[]> = {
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
  showStudioBanner?: boolean;
  languages?: LanguageLinks;
  studioBanner?: ReactNode;
  studioHref?: string;
}

/** Shared header, footer and phone navigation. */
export function SiteChrome({ site, language, route, children, languages = languageLinksFor(route), studioBanner, studioHref = tmcStudioUrl(site, language), showStudioBanner = true }: SiteChromeProps) {
  const copy = site.copy[language];
  const nav = copy.nav;
  const home = pathForLanguage(language);
  const premium = pathForRoute(language, { name: 'premium' });
  const { session } = useSiteAuth();
  const login = loginPath(language, route.name === 'notFound' ? home : pathForRoute(language, route));
  const account = pathForRoute(language, { name: 'account' });

  const menu = site.menu?.(language, route, site.collectionCounts?.[language] ?? 0);
  const links: SiteLink[] = menu ?? [
    { label: nav.home, href: home, current: route.name === 'home' },
    ...(nav.blog
      ? [{ label: nav.blog, href: pathForRoute(language, { name: 'blog' }), current: route.name === 'blog' || route.name === 'article' }]
      : []),
    ...(copy.pricing ? [{ label: nav.premium, href: premium, current: route.name === 'premium' }] : []),
  ];

  const groups: FooterGroup[] = [
    { title: site.name, links },
    {
      title: nav.family,
      links: [
        { label: 'TMC Studio', href: studioHref },
        ...familyLibraries(site).filter(({ id }) => id !== site.id).map(({ name, url }) => ({ label: name, href: url + home })),
        { label: 'TMC Pass', href: STORE_URL + pathForRoute(language, { name: 'pass' }) },
        { label: nav.store, href: STORE_URL + home },
      ],
    },
  ];

  const help: FooterGroup = {
    title: nav.help,
    links: [
      ...faqLink(site, language),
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
        languages={languages}
        search={site.library ? {
          label: copy.notFound.searchLabel,
          href: `${home}#${site.library}-search`,
        } : undefined}
        links={links}
        navigationLabel={nav.navigation}
        account={{
          login: { label: nav.signIn, href: login },
          signup: { label: nav.signUp, href: login },
        }}
      />
      <main>{children}</main>
      {showStudioBanner && (studioBanner ?? <DrawnInStudio
        site={site}
        language={language}
        title={nav.studioTitle}
        body={nav.studioBody}
        href={studioHref}
        linkLabel={nav.openStudio}
      />)}
      <SiteFooter
        site={site}
        language={language}
        languages={languages}
        description={copy.metaDescription}
        groups={groups}
        help={help}
      />
      <MobileBottomBar
        label={nav.navigation}
        links={menu ?? [
          { label: nav.home, href: home, icon: 'grid', current: route.name === 'home' },
          ...(copy.pricing ? [{ label: nav.premium, href: premium, icon: 'heart' as const, current: route.name === 'premium' }] : []),
          { label: session ? nav.account : nav.signIn, href: session ? account : login, icon: 'user', current: route.name === 'account' },
        ]}
      />
    </div>
  );
}
