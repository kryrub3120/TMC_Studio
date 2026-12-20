import { useSiteAuth } from '../auth';
import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from '../types';
import { pathForLanguage, pathForRoute, tmcStudioUrl } from '../routes';
import { SiteIcon, type SiteIconName } from './SiteIcon';

const languageNames: Record<SiteLanguage, string> = { en: 'English', pl: 'Polski', es: 'Español' };

export interface SiteLink {
  label: string;
  href: string;
  current?: boolean;
}

export type LanguageLinks = Partial<Record<SiteLanguage, string>>;

type AccountNavigation = { account: SiteLink } | { login: SiteLink; signup: SiteLink };

interface HeaderProps {
  site: SiteConfig;
  language: SiteLanguage;
  languages?: LanguageLinks;
  links?: readonly SiteLink[];
  account?: AccountNavigation;
  search?: SiteLink;
  navigationLabel?: string;
}

export function Wordmark({ site, language, onDark = false }: {
  site: SiteConfig;
  language: SiteLanguage;
  onDark?: boolean;
}) {
  return (
    <a href={pathForLanguage(language)} aria-label={site.name}
      className="inline-flex min-w-0 items-center gap-2.5 text-xl font-extrabold tracking-tight">
      {site.wordmarkSvg ? (
        <span className="kit-brand-lockup">
          <img src={site.logoMark} alt="" width={32} height={32} />
          <img className="kit-brand-wordmark" src={onDark ? site.wordmarkSvg.dark : site.wordmarkSvg.light} alt=""
            width={site.wordmarkSvg.width} height={site.wordmarkSvg.height} />
        </span>
      ) : (
        <>
          <img src={site.logoMark} alt="" width={32} height={32} />
          <span aria-hidden="true">
            {site.wordmark[0]}
            {onDark
              ? <span className="text-[var(--site-accent-on-dark)]">{site.wordmark[1]}</span>
              : <span className="text-accent-text">{site.wordmark[1]}</span>}
          </span>
        </>
      )}
    </a>
  );
}

function LanguageLinksList({ site, language, languages, footer }: Pick<HeaderProps, 'site' | 'language' | 'languages'> & { footer?: boolean }) {
  return (
    <nav aria-label={site.copy[language].languageLabel}>
      <ul className="flex flex-wrap gap-x-3 gap-y-2">
        {SITE_LANGUAGES.map((code) => {
          const href = languages ? languages[code] : pathForLanguage(code);
          if (footer && site.menu && code === language && href) {
            return <li key={code}><span lang={code} aria-current="page" className="font-bold">{languageNames[code]}</span></li>;
          }
          return href && (
            <li key={code}>
              <a href={href} hrefLang={code} lang={code} aria-current={code === language ? 'page' : undefined}
                className="underline-offset-4 hover:underline aria-[current=page]:font-bold">
                {languageNames[code]}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteHeader({ site, language, languages, links = [], account, search, navigationLabel }: HeaderProps) {
  const menuLabel = navigationLabel ?? site.copy[language].languageLabel;
  const { session } = useSiteAuth();
  if (session && site.login) {
    account = { account: { label: site.copy[language].nav.account, href: pathForRoute(language, { name: 'account' }) } };
  }
  const accountLinks = account && ('account' in account ? [account.account] : [account.login, account.signup]);
  return (
    <header className="border-b border-border bg-surface">
      <div className="site-container flex min-h-16 items-center gap-3 lg:gap-8">
        <Wordmark site={site} language={language} />
        {links.length > 0 && (
          <nav aria-label={navigationLabel} className="hidden lg:block">
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
              {links.map((link) => (
                <li key={`${link.href}:${link.label}`}>
                  <a href={link.href} aria-current={link.current ? 'page' : undefined}
                    className="block rounded-md py-2 hover:text-accent-text aria-[current=page]:text-accent-text">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="ml-auto flex items-center gap-2 text-sm sm:gap-3">
          {search && (
            <a href={search.href} aria-label={search.label} className="kit-icon-button lg:hidden">
              <SiteIcon name="search" />
            </a>
          )}
          <details data-site-menu className="relative">
            <summary className="kit-icon-button cursor-pointer list-none [&::-webkit-details-marker]:hidden lg:min-w-0 lg:border-0 lg:px-2">
              <span className="lg:hidden"><SiteIcon name="menu" /><span className="sr-only">{menuLabel}</span></span>
              <span className="sr-only hidden lg:inline">{site.copy[language].languageLabel} </span>
              <span className="hidden font-semibold uppercase text-muted lg:inline">{language}</span>
            </summary>
            <div className="absolute right-0 top-full z-40 mt-2 max-h-[calc(100dvh-6rem)] w-52 overflow-y-auto rounded-lg border border-border bg-surface p-4 shadow-lg">
              {(links.length > 0 || accountLinks) && (
                <nav aria-label={navigationLabel} className="mb-3 border-b border-border pb-3 lg:hidden">
                  <ul className="space-y-1">
                    {[...links, ...(accountLinks ?? [])].map((link) => (
                      <li key={`${link.href}:${link.label}`}>
                        <a className="block rounded-md px-2 py-2 hover:bg-surface2" href={link.href} aria-current={link.current ? 'page' : undefined}>{link.label}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
              <LanguageLinksList site={site} language={language} languages={languages} />
            </div>
          </details>
          {accountLinks?.map((link, index) => (
            <a key={`${link.href}:${link.label}`} href={link.href}
              className={index === accountLinks.length - 1 ? 'kit-button kit-button-dark hidden lg:inline-flex' : 'hidden px-1 py-2 font-semibold lg:inline-flex'}>
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}

export interface FooterGroup {
  title: string;
  links: readonly SiteLink[];
}

interface FooterProps {
  site: SiteConfig;
  language: SiteLanguage;
  languages?: LanguageLinks;
  description: string;
  copyright?: string;
  groups?: readonly FooterGroup[];
  help: FooterGroup;
}

export function SiteFooter({ site, language, languages, description, copyright, groups = [], help }: FooterProps) {
  const copy = site.copy[language];
  return (
    <footer className="bg-[#0B1220] text-[#CBD5E1]">
      <div className="site-container grid grid-cols-2 gap-x-8 gap-y-7 py-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="col-span-2 min-w-0 md:col-span-1">
          <div className="text-white"><Wordmark site={site} language={language} onDark /></div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{description}</p>
          <p className="mt-3 text-xs text-[#A7B3C9]">{copy.footerFamily}</p>
        </div>
        {[...groups, help].map((group) => (
          <div key={group.title} className="min-w-0">
            <h2 className="mb-2 text-sm font-bold text-white">{group.title}</h2>
            <ul className="space-y-2 text-sm">
              {group.links.map(({ href, label }) => (
                <li key={`${href}:${label}`}><a className="rounded-sm hover:text-white hover:underline" href={href}>{label}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#233047]">
        <div className="site-container flex flex-wrap items-center justify-between gap-4 py-4 text-xs text-[#A7B3C9]">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {copyright && <span>{copyright}</span>}
            <a href={`mailto:${site.contactEmail}`} className="break-all hover:underline">{site.contactEmail}</a>
          </div>
          <LanguageLinksList footer site={site} language={language} languages={languages} />
        </div>
      </div>
      <div className="site-container pb-4">
        <button type="button" className="text-sm underline" data-cookie-settings>
          {({ en: 'Cookie settings', pl: 'Ustawienia cookies', es: 'Configurar cookies' })[language]}
        </button>
      </div>
    </footer>
  );
}

export interface MobileNavItem extends SiteLink {
  icon: SiteIconName;
}

export function MobileBottomBar({ label, links }: { label: string; links: readonly MobileNavItem[] }) {
  return (
    <nav aria-label={label} className="kit-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface shadow-sm lg:hidden">
      <ul className="mx-auto flex max-w-lg items-stretch">
        {links.map((link) => (
          <li key={`${link.href}:${link.label}`} className="min-w-0 flex-1 basis-[calc(100%_-_4rem)] md:basis-auto">
            <a href={link.href} aria-current={link.current ? 'page' : undefined}
              className="flex h-full min-h-[3.5rem] flex-col items-center justify-center gap-1 [overflow-wrap:anywhere] px-1 text-center text-xs font-semibold text-muted hover:text-accent-text aria-[current=page]:text-accent-text">
              <SiteIcon name={link.icon} />{link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function DrawnInStudio({ site, language, title, body, linkLabel, href = tmcStudioUrl(site, language) }: {
  site: SiteConfig;
  language: SiteLanguage;
  title: string;
  body?: string;
  linkLabel?: string;
  href?: string;
}) {
  return (
    <section className="border-t border-border bg-surface2">
      <div className="site-container flex flex-wrap items-center gap-4 py-6 md:flex-nowrap">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-[#0B1220] text-tmc">
          <SiteIcon name="studio" />
        </span>
        <div className="min-w-0 flex-1 basis-[calc(100%_-_4rem)] md:basis-auto">
          <h2 className="font-bold">{title}</h2>
          {body && <p className="mt-1 text-sm text-muted">{body}</p>}
        </div>
        <a href={href} className="kit-button bg-tmc text-[#0B1220] hover:bg-[#0FB58C] md:ml-auto">
          {linkLabel ?? site.copy[language].tmcCtaButton}
        </a>
      </div>
    </section>
  );
}
