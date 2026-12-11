import type { ReactNode } from 'react';
import { languageLinksFor, MobileBottomBar, pathForRoute, SiteFooter, SiteHeader } from '@tmc/site-kit';
import type { SitePageProps, SiteRoute } from '@tmc/site-kit';
import { storeCopy, STUDIO_URL, tools } from './site';

export function StoreFrame({ site, language, route, children }: SitePageProps & {
  route: SiteRoute;
  children: ReactNode;
}) {
  const copy = storeCopy[language];
  const home = pathForRoute(language, { name: 'home' });
  const links = [
    { label: copy.products, href: `${home}#products` },
    { label: 'Pass', href: pathForRoute(language, { name: 'pass' }), current: route.name === 'pass' },
    { label: copy.ebooks, href: `${home}#ebooks` },
    { label: copy.about, href: pathForRoute(language, { name: 'about' }), current: route.name === 'about' },
  ];
  const languages = languageLinksFor(route);
  const documents = ['terms', 'privacy', 'cookies', 'refunds', 'company'] as const;
  const studioDocuments = [`${STUDIO_URL}/terms`, `${STUDIO_URL}/privacy`, `${STUDIO_URL}/cookies`];
  const legalLinks = studioDocuments.map((href, index) => ({ href, label: copy.legal[index] }));
  const currentLabel = route.name === 'legal'
    ? copy.legal[documents.indexOf(route.document)]
    : links.find((link) => link.current)?.label;

  return (
    <div className="store kit-with-bottom-bar">
      <SiteHeader site={site} language={language} languages={languages} links={links}
        navigationLabel={copy.navigation} search={links[0]}
        account={{ login: { label: copy.login, href: STUDIO_URL }, signup: { label: copy.signup, href: STUDIO_URL } }} />
      <main>
        {currentLabel && (
          <div itemScope itemType="https://schema.org/BreadcrumbList">
            {[{ label: copy.home, href: home }, { label: currentLabel, href: pathForRoute(language, route) }].map((link, index) => (
              <span key={link.href} itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                <meta itemProp="name" content={link.label} />
                <link itemProp="item" href={`https://${site.domain}${link.href}`} />
                <meta itemProp="position" content={String(index + 1)} />
              </span>
            ))}
          </div>
        )}
        {children}
      </main>
      <SiteFooter site={site} language={language} languages={languages} description={copy.description}
        copyright="© 2026 SPORTPREDICTOR sp. z o.o. · NIP 8982272393"
        groups={[
          { title: site.name, links: [links[0], { ...links[1], label: copy.passPricing }, links[2], links[3], { href: STUDIO_URL, label: copy.account }] },
          { title: copy.family, links: [...tools.map(({ name, url }) => ({ label: name, href: url })), { label: copy.store, href: home }] },
        ]}
        help={{ title: copy.help, links: [...legalLinks, { href: `mailto:${site.contactEmail}`, label: copy.contact }] }} />
      <MobileBottomBar label={copy.navigation} links={[
        { ...links[0], icon: 'search' }, { ...links[2], icon: 'grid' },
        { ...links[1], icon: 'heart' }, { href: STUDIO_URL, label: copy.accountShort, icon: 'user' },
      ]} />
    </div>
  );
}

export function ProductLogo({ index, size = 32 }: { index: number; size?: number }) {
  return <img src={tools[index].logo} alt="" width={size} height={size} />;
}
