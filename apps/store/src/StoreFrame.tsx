import type { ReactNode } from 'react';
import { faqLink, languageLinksFor, loginPath, MobileBottomBar, pathForRoute, SiteFooter, SiteHeader } from '@tmc/site-kit';
import type { SitePageProps, SiteRoute } from '@tmc/site-kit';
import { ebookRoute, legalDocuments, legalPageCopy, storeCopy, tools, toolUrl } from './site';

export function StoreFrame({ site, language, route, children }: SitePageProps & {
  route: SiteRoute;
  children: ReactNode;
}) {
  const copy = storeCopy[language];
  const home = pathForRoute(language, { name: 'home' });
  const account = pathForRoute(language, { name: 'account' });
  const login = loginPath(language);
  const links = [
    { label: copy.products, href: `${home}#products` },
    { label: 'Pass', href: pathForRoute(language, { name: 'pass' }), current: route.name === 'pass' },
    { label: copy.ebooks, href: pathForRoute(language, ebookRoute), current: route.name === 'ebook' },
    { label: copy.about, href: pathForRoute(language, { name: 'about' }), current: route.name === 'about' },
  ];
  const languages = languageLinksFor(route);
  const legalLinks = legalDocuments.map((document, index) => ({
    href: pathForRoute(language, { name: 'legal', document }), label: copy.legal[index],
  }));
  const currentLabel = route.name === 'legal'
    ? copy.legal[legalDocuments.indexOf(route.document)]
    : links.find((link) => link.current)?.label;

  return (
    <div className="store kit-with-bottom-bar">
      <SiteHeader site={site} language={language} languages={languages} links={links}
        navigationLabel={copy.navigation} search={links[0]}
        account={{ login: { label: copy.login, href: login }, signup: { label: copy.signup, href: login } }} />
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
          { title: site.name, links: [links[0], { ...links[1], label: copy.passPricing }, links[2], links[3], { href: account, label: copy.account }] },
          { title: copy.family, links: [...tools.map(tool => ({ label: tool.name, href: toolUrl(tool, language) })), { label: copy.store, href: home }] },
        ]}
        help={{ title: copy.help, links: [...faqLink(site, language), ...legalLinks, { href: account, label: legalPageCopy[language].account }] }} />
      <MobileBottomBar label={copy.navigation} links={[
        { ...links[0], icon: 'search' }, { ...links[2], icon: 'grid' },
        { ...links[1], icon: 'heart' }, { href: account, label: copy.accountShort, icon: 'user' },
      ]} />
    </div>
  );
}

export function ProductLogo({ index, size = 32 }: { index: number; size?: number }) {
  return <img src={tools[index].logo} alt="" width={size} height={size} />;
}
