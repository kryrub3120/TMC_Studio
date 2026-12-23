import { jsxDEV, Fragment as Fragment$1 } from "react/jsx-dev-runtime";
import { jsx, jsxs, Fragment } from "react/jsx-runtime";
import { useContext, createContext, useState, useEffect, useRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
const SITE_LANGUAGES = ["en", "pl", "es"];
const segments = {
  home: ["", "", ""],
  rondos: ["rondos/", "ronda/", "rondos/"],
  rondo: ["rondos/:slug/", "ronda/:slug/", "rondos/:slug/"],
  collections: ["collections/", "kolekcje/", "colecciones/"],
  collection: ["collections/:slug/", "kolekcje/:slug/", "colecciones/:slug/"],
  zone: ["zones/:zone/", "strefy/:zone/", "zonas/:zone/"],
  throwIn: ["throw-ins/:slug/", "auty/:slug/", "saques/:slug/"],
  phase: ["phases/:phase/", "dzialy/:phase/", "fases/:phase/"],
  defenceDrill: ["drills/:slug/", "cwiczenia/:slug/", "ejercicios/:slug/"],
  blog: ["blog/", "blog/", "blog/"],
  article: ["blog/:slug/", "blog/:slug/", "blog/:slug/"],
  premium: ["premium/", "premium/", "premium/"],
  about: ["about/", "o-mnie/", "sobre-mi/"],
  faq: ["faq/", "faq/", "preguntas-frecuentes/"],
  ebookConfirm: ["en/ebook/confirm", "ebook/confirm", "ebook/confirm"],
  ebook: ["ebooks/:slug/", "e-booki/:slug/", "ebooks/:slug/"],
  pass: ["pass/", "pass/", "pass/"],
  legal: ["legal/:document/", "prawne/:document/", "legal/:document/"],
  login: ["login", "login", "login"],
  authCallback: ["auth/callback", "auth/callback", "auth/callback"],
  account: ["account", "account", "account"],
  trainingPlan: ["account/plans/:id", "account/plans/:id", "account/plans/:id"],
  matchPlan: ["account/match-plans/:id", "account/match-plans/:id", "account/match-plans/:id"],
  print: ["print/:code", "print/:code", "print/:code"],
  printPlan: ["print/plan/:id", "print/plan/:id", "print/plan/:id"],
  welcome: ["welcome", "welcome", "welcome"],
  notFound: ["404.html", "404.html", "404.html"]
};
const zones$1 = {
  high: ["high", "wysoka", "alta"],
  middle: ["middle", "srednia", "media"],
  low: ["low", "niska", "baja"],
  ultra_low: ["ultra-low", "ultraniska", "ultrabaja"]
};
const phases = {
  goal_kick: ["opponent-goal-kick", "rzut-od-bramki-rywala", "saque-de-meta-rival"],
  high: ["high-press", "obrona-wysoka", "presion-alta"],
  middle_to_high: ["mid-to-high", "skok-ze-sredniej-do-wysokiej", "salto-de-media-a-alta"],
  middle: ["mid-block", "obrona-srednia", "bloque-medio"],
  low_to_middle: ["low-to-mid", "skok-z-niskiej-do-sredniej", "salto-de-baja-a-media"],
  low: ["low-block", "obrona-niska", "bloque-bajo"],
  box: ["defending-the-box", "obrona-pola-karnego", "defensa-del-area"],
  transition: ["attack-to-defence", "przejscie-do-obrony", "transicion-a-defensa"],
  individual: ["individual-defending", "zachowania-indywidualne", "defensa-individual"],
  goalkeeper: ["goalkeeper", "rola-bramkarza", "portero"]
};
const documents = {
  terms: ["terms", "regulamin", "terms"],
  privacy: ["privacy", "prywatnosc", "privacy"],
  cookies: ["cookies", "cookies", "cookies"],
  refunds: ["refunds", "zwroty", "refunds"],
  company: ["company", "dane-firmy", "company"]
};
const PRIVATE_PATHS = ["account", "print", "login", "auth/callback"];
const technicalRoutes = /* @__PURE__ */ new Set([
  "ebookConfirm",
  "login",
  "authCallback",
  "account",
  "trainingPlan",
  "matchPlan",
  "print",
  "printPlan",
  "welcome",
  "notFound"
]);
function isIndexableRoute(route) {
  return !technicalRoutes.has(route.name);
}
function pathForRoute(language, route) {
  const index = SITE_LANGUAGES.indexOf(language);
  const template = segments[route.name][index];
  let path = template;
  if ("slug" in route)
    path = template.replace(":slug", encodeSegment(route.slug));
  if ("id" in route)
    path = template.replace(":id", encodeSegment(route.id));
  if ("code" in route)
    path = template.replace(":code", encodeSegment(route.code.toLowerCase()));
  if ("zone" in route)
    path = template.replace(":zone", zones$1[route.zone][index]);
  if ("phase" in route)
    path = template.replace(":phase", phases[route.phase][index]);
  if ("document" in route)
    path = template.replace(":document", documents[route.document][index]);
  return route.name === "notFound" || route.name === "authCallback" || language === "en" ? `/${path}` : `/${language}/${path}`;
}
function encodeSegment(value) {
  if (!value || value === "." || value === ".." || /[/\\]/.test(value)) {
    throw new Error(`Invalid route segment: ${value}`);
  }
  return encodeURIComponent(value);
}
const DEFAULT_LANGUAGE = "en";
function pathForLanguage(language) {
  return pathForRoute(language, { name: "home" });
}
function languageFromPath(pathname) {
  const segment = pathname.split("/").filter(Boolean)[0];
  return SITE_LANGUAGES.find((language) => language !== DEFAULT_LANGUAGE && language === segment) ?? DEFAULT_LANGUAGE;
}
function absoluteUrl(site2, path) {
  return `https://${site2.domain}${path}`;
}
function alternatesFor(site2, routes = {
  en: { name: "home" },
  pl: { name: "home" },
  es: { name: "home" }
}) {
  const links = [];
  for (const language of SITE_LANGUAGES) {
    const route = routes[language];
    if (route)
      links.push({ hreflang: language, href: absoluteUrl(site2, pathForRoute(language, route)) });
  }
  const english = links.find((link) => link.hreflang === DEFAULT_LANGUAGE);
  if (english)
    links.push({ hreflang: "x-default", href: english.href });
  return links;
}
function tmcStudioUrl(site2, language) {
  const params = new URLSearchParams({
    utm_source: site2.domain,
    utm_medium: "referral",
    utm_campaign: "drawn_in_tmc",
    lang: language
  });
  return `https://tmcstudio.app/board?${params.toString()}`;
}
const AuthContext = createContext({ client: null, session: null, ready: false });
function useSiteAuth() {
  return useContext(AuthContext);
}
function loginPath(language, next) {
  const path = pathForRoute(language, { name: "login" });
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}
function safeNext(value, fallback) {
  if (!(value == null ? void 0 : value.startsWith("/")) || value.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(value))
    return fallback;
  const origin = "https://site.invalid";
  const url = new URL(value, origin);
  const { pathname, search, hash } = url;
  if (url.origin !== origin || pathname.startsWith("//"))
    return fallback;
  if (/^\/(?:(?:en|pl|es)\/)?(?:login|auth\/callback)\/?$/.test(pathname))
    return fallback;
  return pathname + search + hash;
}
const AUTH_RETURN_KEY = "tmc-site-auth-next";
const paths = {
  search: jsxs(Fragment, { children: [jsx("circle", { cx: "11", cy: "11", r: "6" }), jsx("path", { d: "m16 16 4 4" })] }),
  menu: jsx("path", { d: "M4 6h16M4 12h16M4 18h16" }),
  grid: jsxs(Fragment, { children: [jsx("rect", { x: "4", y: "4", width: "6", height: "6", rx: "1" }), jsx("rect", { x: "14", y: "4", width: "6", height: "6", rx: "1" }), jsx("rect", { x: "4", y: "14", width: "6", height: "6", rx: "1" }), jsx("rect", { x: "14", y: "14", width: "6", height: "6", rx: "1" })] }),
  heart: jsx("path", { d: "M20.8 8.6c0 3.8-8.8 9.4-8.8 9.4s-8.8-5.6-8.8-9.4a4.5 4.5 0 0 1 8.8-1 4.5 4.5 0 0 1 8.8 1Z" }),
  user: jsxs(Fragment, { children: [jsx("circle", { cx: "12", cy: "7", r: "3" }), jsx("path", { d: "M5 21v-2a7 7 0 0 1 14 0v2" })] }),
  filter: jsx("path", { d: "M4 6h16M7 12h10m-7 6h4" }),
  close: jsx("path", { d: "m6 6 12 12M18 6 6 18" }),
  star: jsx("path", { d: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z" }),
  chevron: jsx("path", { d: "m6 9 6 6 6-6" }),
  rss: jsxs(Fragment, { children: [jsx("path", { d: "M5 19a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" }), jsx("path", { d: "M5 12a7 7 0 0 1 7 7M5 5a14 14 0 0 1 14 14" })] }),
  studio: jsxs(Fragment, { children: [jsx("rect", { x: "3", y: "5", width: "18", height: "14", rx: "1" }), jsx("path", { d: "M12 5v14M3 9h3v6H3m18-6h-3v6h3M7 15l4-4 3 2 3-4" })] })
};
function SiteIcon({ name, filled = false }) {
  return jsx("svg", { "aria-hidden": "true", focusable: "false", width: "20", height: "20", viewBox: "0 0 24 24", fill: filled ? "currentColor" : "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", className: "shrink-0", children: paths[name] });
}
const languageNames = { en: "English", pl: "Polski", es: "Español" };
function Wordmark({ site: site2, language, onDark = false }) {
  return jsx("a", { href: pathForLanguage(language), "aria-label": site2.name, className: "inline-flex min-w-0 items-center gap-2.5 text-xl font-extrabold tracking-tight", children: site2.wordmarkSvg ? jsxs("span", { className: "kit-brand-lockup", children: [jsx("img", { src: site2.logoMark, alt: "", width: 32, height: 32 }), jsx("img", { className: "kit-brand-wordmark", src: onDark ? site2.wordmarkSvg.dark : site2.wordmarkSvg.light, alt: "", width: site2.wordmarkSvg.width, height: site2.wordmarkSvg.height })] }) : jsxs(Fragment, { children: [jsx("img", { src: site2.logoMark, alt: "", width: 32, height: 32 }), jsxs("span", { "aria-hidden": "true", children: [site2.wordmark[0], onDark ? jsx("span", { className: "text-[var(--site-accent-on-dark)]", children: site2.wordmark[1] }) : jsx("span", { className: "text-accent-text", children: site2.wordmark[1] })] })] }) });
}
function LanguageLinksList({ site: site2, language, languages, footer }) {
  return jsx("nav", { "aria-label": site2.copy[language].languageLabel, children: jsx("ul", { className: "flex flex-wrap gap-x-3 gap-y-2", children: SITE_LANGUAGES.map((code) => {
    const href = languages ? languages[code] : pathForLanguage(code);
    if (footer && site2.menu && code === language && href) {
      return jsx("li", { children: jsx("span", { lang: code, "aria-current": "page", className: "font-bold", children: languageNames[code] }) }, code);
    }
    return href && jsx("li", { children: jsx("a", { href, hrefLang: code, lang: code, "aria-current": code === language ? "page" : void 0, className: "underline-offset-4 hover:underline aria-[current=page]:font-bold", children: languageNames[code] }) }, code);
  }) }) });
}
function SiteHeader({ site: site2, language, languages, links = [], account, search, navigationLabel }) {
  const menuLabel = navigationLabel ?? site2.copy[language].languageLabel;
  const { session } = useSiteAuth();
  if (session && site2.login) {
    account = { account: { label: site2.copy[language].nav.account, href: pathForRoute(language, { name: "account" }) } };
  }
  const accountLinks = account && ("account" in account ? [account.account] : [account.login, account.signup]);
  return jsx("header", { className: "border-b border-border bg-surface", children: jsxs("div", { className: "site-container flex min-h-16 items-center gap-3 lg:gap-8", children: [jsx(Wordmark, { site: site2, language }), links.length > 0 && jsx("nav", { "aria-label": navigationLabel, className: "hidden lg:block", children: jsx("ul", { className: "flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold", children: links.map((link) => jsx("li", { children: jsx("a", { href: link.href, "aria-current": link.current ? "page" : void 0, className: "block rounded-md py-2 hover:text-accent-text aria-[current=page]:text-accent-text", children: link.label }) }, `${link.href}:${link.label}`)) }) }), jsxs("div", { className: "ml-auto flex items-center gap-2 text-sm sm:gap-3", children: [search && jsx("a", { href: search.href, "aria-label": search.label, className: "kit-icon-button lg:hidden", children: jsx(SiteIcon, { name: "search" }) }), jsxs("details", { "data-site-menu": true, className: "relative", children: [jsxs("summary", { className: "kit-icon-button cursor-pointer list-none [&::-webkit-details-marker]:hidden lg:min-w-0 lg:border-0 lg:px-2", children: [jsxs("span", { className: "lg:hidden", children: [jsx(SiteIcon, { name: "menu" }), jsx("span", { className: "sr-only", children: menuLabel })] }), jsxs("span", { className: "sr-only hidden lg:inline", children: [site2.copy[language].languageLabel, " "] }), jsx("span", { className: "hidden font-semibold uppercase text-muted lg:inline", children: language })] }), jsxs("div", { className: "absolute right-0 top-full z-40 mt-2 max-h-[calc(100dvh-6rem)] w-52 overflow-y-auto rounded-lg border border-border bg-surface p-4 shadow-lg", children: [(links.length > 0 || accountLinks) && jsx("nav", { "aria-label": navigationLabel, className: "mb-3 border-b border-border pb-3 lg:hidden", children: jsx("ul", { className: "space-y-1", children: [...links, ...accountLinks ?? []].map((link) => jsx("li", { children: jsx("a", { className: "block rounded-md px-2 py-2 hover:bg-surface2", href: link.href, "aria-current": link.current ? "page" : void 0, children: link.label }) }, `${link.href}:${link.label}`)) }) }), jsx(LanguageLinksList, { site: site2, language, languages })] })] }), accountLinks == null ? void 0 : accountLinks.map((link, index) => jsx("a", { href: link.href, className: index === accountLinks.length - 1 ? "kit-button kit-button-dark hidden lg:inline-flex" : "hidden px-1 py-2 font-semibold lg:inline-flex", children: link.label }, `${link.href}:${link.label}`))] })] }) });
}
function SiteFooter({ site: site2, language, languages, description, copyright, groups = [], help }) {
  const copy = site2.copy[language];
  return jsxs("footer", { className: "bg-[#0B1220] text-[#CBD5E1]", children: [jsxs("div", { className: "site-container grid grid-cols-2 gap-x-8 gap-y-7 py-10 md:grid-cols-[1.4fr_repeat(3,1fr)]", children: [jsxs("div", { className: "col-span-2 min-w-0 md:col-span-1", children: [jsx("div", { className: "text-white", children: jsx(Wordmark, { site: site2, language, onDark: true }) }), jsx("p", { className: "mt-4 max-w-xs text-sm leading-relaxed", children: description }), jsx("p", { className: "mt-3 text-xs text-[#A7B3C9]", children: copy.footerFamily })] }), [...groups, help].map((group) => jsxs("div", { className: "min-w-0", children: [jsx("h2", { className: "mb-2 text-sm font-bold text-white", children: group.title }), jsx("ul", { className: "space-y-2 text-sm", children: group.links.map(({ href, label }) => jsx("li", { children: jsx("a", { className: "rounded-sm hover:text-white hover:underline", href, children: label }) }, `${href}:${label}`)) })] }, group.title))] }), jsx("div", { className: "border-t border-[#233047]", children: jsxs("div", { className: "site-container flex flex-wrap items-center justify-between gap-4 py-4 text-xs text-[#A7B3C9]", children: [jsxs("div", { className: "flex flex-wrap gap-x-6 gap-y-2", children: [copyright && jsx("span", { children: copyright }), jsx("a", { href: `mailto:${site2.contactEmail}`, className: "break-all hover:underline", children: site2.contactEmail })] }), jsx(LanguageLinksList, { footer: true, site: site2, language, languages })] }) }), jsx("div", { className: "site-container pb-4", children: jsx("button", { type: "button", className: "text-sm underline", "data-cookie-settings": true, children: { en: "Cookie settings", pl: "Ustawienia cookies", es: "Configurar cookies" }[language] }) })] });
}
function MobileBottomBar({ label, links }) {
  return jsx("nav", { "aria-label": label, className: "kit-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface shadow-sm lg:hidden", children: jsx("ul", { className: "mx-auto flex max-w-lg items-stretch", children: links.map((link) => jsx("li", { className: "min-w-0 flex-1 basis-[calc(100%_-_4rem)] md:basis-auto", children: jsxs("a", { href: link.href, "aria-current": link.current ? "page" : void 0, className: "flex h-full min-h-[3.5rem] flex-col items-center justify-center gap-1 [overflow-wrap:anywhere] px-1 text-center text-xs font-semibold text-muted hover:text-accent-text aria-[current=page]:text-accent-text", children: [jsx(SiteIcon, { name: link.icon }), link.label] }) }, `${link.href}:${link.label}`)) }) });
}
function DrawnInStudio({ site: site2, language, title, body, linkLabel, href = tmcStudioUrl(site2, language) }) {
  return jsx("section", { className: "border-t border-border bg-surface2", children: jsxs("div", { className: "site-container flex flex-wrap items-center gap-4 py-6 md:flex-nowrap", children: [jsx("span", { className: "grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-[var(--identity-ink)] text-tmc", children: jsx(SiteIcon, { name: "studio" }) }), jsxs("div", { className: "min-w-0 flex-1 basis-[calc(100%_-_4rem)] md:basis-auto", children: [jsx("h2", { className: "font-bold", children: title }), body && jsx("p", { className: "mt-1 text-sm text-muted", children: body })] }), jsx("a", { href, className: "kit-button kit-button-studio md:ml-auto", children: linkLabel ?? site2.copy[language].tmcCtaButton })] }) });
}
const libraries$1 = {
  rondo: { drill: "rondo", plan: "trainingPlan", goals: "rondo_goal", types: "rondo_type" },
  throwin: { drill: "throwIn", plan: "matchPlan", goals: "throwin_goal", types: "solution_type" },
  defence: { drill: "defenceDrill", plan: "trainingPlan", goals: "defence_goal", types: "defence_unit" }
};
function libraryLists(library) {
  const { goals, types } = libraries$1[library];
  return { goals, types };
}
function drillRoute(library, slug) {
  return { name: libraries$1[library].drill, slug };
}
function planRoute(library, id) {
  return { name: libraries$1[library].plan, id };
}
const family = [
  { id: "rondopedia", name: "Rondopedia", mark: "rondo", url: "https://rondopedia.com", published: true },
  { id: "throwinpedia", name: "Throwinpedia", mark: "throwin", url: "https://throwinpedia.com", published: true },
  { id: "defensopedia", name: "Defensopedia", mark: "defence", url: "https://defensopedia.com", published: true }
];
function familyLibraries(site2) {
  return family.filter(({ id, published }) => published || id === site2.id);
}
function premiumUrl(site2, language) {
  const prefix = language === "en" ? "" : `/${language}`;
  return site2.copy[language].pricing ? `${prefix}/premium/` : `https://tacticsmadeclear.store${prefix}/pass/`;
}
function faqLink(site2, language) {
  const copy = site2.copy[language].faq;
  return copy ? [{ label: copy.navLabel, href: pathForRoute(language, { name: "faq" }) }] : [];
}
const STORE_URL = "https://tacticsmadeclear.store";
const LEGAL_PATHS = {
  en: ["legal/terms/", "legal/privacy/", "legal/cookies/", "legal/refunds/", "legal/company/"],
  pl: ["pl/prawne/regulamin/", "pl/prawne/prywatnosc/", "pl/prawne/cookies/", "pl/prawne/zwroty/", "pl/prawne/dane-firmy/"],
  es: ["es/legal/terms/", "es/legal/privacy/", "es/legal/cookies/", "es/legal/refunds/", "es/legal/company/"]
};
function languageLinksFor(route) {
  const links = {};
  for (const code of SITE_LANGUAGES) {
    links[code] = route.name === "notFound" ? pathForLanguage(code) : pathForRoute(code, route);
  }
  return links;
}
function SiteChrome({ site: site2, language, route, children, languages = languageLinksFor(route), studioBanner, studioHref = tmcStudioUrl(site2, language), showStudioBanner = true }) {
  var _a, _b;
  const copy = site2.copy[language];
  const nav = copy.nav;
  const home = pathForLanguage(language);
  const premium = pathForRoute(language, { name: "premium" });
  const { session } = useSiteAuth();
  const login = loginPath(language, route.name === "notFound" ? home : pathForRoute(language, route));
  const account = pathForRoute(language, { name: "account" });
  const menu = (_b = site2.menu) == null ? void 0 : _b.call(site2, language, route, ((_a = site2.collectionCounts) == null ? void 0 : _a[language]) ?? 0);
  const links = menu ?? [
    { label: nav.home, href: home, current: route.name === "home" },
    ...nav.blog ? [{ label: nav.blog, href: pathForRoute(language, { name: "blog" }), current: route.name === "blog" || route.name === "article" }] : [],
    ...copy.pricing ? [{ label: nav.premium, href: premium, current: route.name === "premium" }] : []
  ];
  const groups = [
    { title: site2.name, links },
    {
      title: nav.family,
      links: [
        { label: "TMC Studio", href: studioHref },
        ...familyLibraries(site2).filter(({ id }) => id !== site2.id).map(({ name, url }) => ({ label: name, href: url + home })),
        { label: "TMC Pass", href: STORE_URL + pathForRoute(language, { name: "pass" }) },
        { label: nav.store, href: STORE_URL + home }
      ]
    }
  ];
  const help = {
    title: nav.help,
    links: [
      ...faqLink(site2, language),
      ...nav.legal.map((label, index) => ({
        label,
        href: `${STORE_URL}/${LEGAL_PATHS[language][index]}`
      })),
      { label: nav.account, href: account }
    ]
  };
  return jsxs("div", { className: "kit-with-bottom-bar min-h-screen bg-bg text-text", children: [jsx(SiteHeader, { site: site2, language, languages, search: site2.library ? {
    label: copy.notFound.searchLabel,
    href: `${home}#${site2.library}-search`
  } : void 0, links, navigationLabel: nav.navigation, account: {
    login: { label: nav.signIn, href: login },
    signup: { label: nav.signUp, href: login }
  } }), jsx("main", { children }), showStudioBanner && (studioBanner ?? jsx(DrawnInStudio, { site: site2, language, title: nav.studioTitle, body: nav.studioBody, href: studioHref, linkLabel: nav.openStudio })), jsx(SiteFooter, { site: site2, language, languages, description: copy.metaDescription, groups, help }), jsx(MobileBottomBar, { label: nav.navigation, links: menu ?? [
    { label: nav.home, href: home, icon: "grid", current: route.name === "home" },
    ...copy.pricing ? [{ label: nav.premium, href: premium, icon: "heart", current: route.name === "premium" }] : [],
    { label: session ? nav.account : nav.signIn, href: session ? account : login, icon: "user", current: route.name === "account" }
  ] })] });
}
function track(name) {
  return;
}
const en = {
  legal: {
    draftBanner: "⚠ This is a draft — waiting for legal review.",
    updated: "Last updated: {{date}}",
    back: "Back to TMC Studio",
    privacy: {
      title: "Privacy Policy",
      intro: {
        title: "1. Introduction",
        body: 'TMC Studio ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our tactical board application.'
      },
      collect: {
        title: "2. Information We Collect",
        providedTitle: "2.1 Information You Provide",
        automaticTitle: "2.2 Automatically Collected Information",
        provided: {
          account: "Account information (email, name)",
          project: "Project data (tactical boards, formations, annotations)",
          payment: "Payment information (processed securely by Stripe)"
        },
        automatic: {
          usage: "Usage data and analytics",
          device: "Device and browser information",
          location: "IP address and location data"
        }
      },
      use: {
        title: "3. How We Use Your Information",
        items: {
          maintain: "Provide and maintain our service",
          payments: "Process your payments and subscriptions",
          updates: "Send you updates and notifications",
          improve: "Improve our application and user experience",
          legal: "Comply with legal obligations"
        }
      },
      storage: {
        title: "4. Data Storage and Security",
        body: "Your data is stored securely using Supabase (PostgreSQL database) with encryption at rest and in transit. We implement industry-standard security measures to protect your information."
      },
      sharing: {
        title: "5. Data Sharing",
        body: "We do not sell your personal information. We may share your data with:",
        stripe: "for payment processing",
        supabase: "for data hosting and authentication",
        netlify: "for application hosting",
        sentry: "for error monitoring (technical error reports, without the content of your boards)",
        postmark: "for sending transactional e-mails (club invitations, replies to bug reports)",
        google: "for signing in with a Google account, if you choose it",
        plausible: "for privacy-friendly usage statistics, only after you consent to analytics",
        umami: "for anonymous visit statistics on Rondopedia, Throwinpedia, Defensopedia and the store (EU servers, no cookies), only after you consent to analytics"
      },
      rights: {
        title: "6. Your Rights",
        body: "You have the right to:",
        items: {
          access: "Access your personal data",
          correct: "Correct inaccurate data",
          delete: "Request deletion of your data",
          export: "Export your data",
          optOut: "Opt out of marketing communications"
        }
      },
      cookies: {
        title: "7. Cookies",
        before: "We use essential cookies for authentication and preference storage. You can control cookies through your browser settings. See our",
        link: "Cookie Policy",
        after: "for more details."
      },
      children: {
        title: "8. Children's Privacy",
        body: "Our service is not intended for children under 13. We do not knowingly collect personal information from children."
      },
      changes: {
        title: "9. Changes to This Policy",
        body: 'We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the "Last updated" date.'
      },
      contact: {
        title: "10. Contact Us",
        body: "If you have any questions about this Privacy Policy, please contact us at:"
      }
    },
    terms: {
      title: "Terms of Service",
      acceptance: {
        title: "1. Acceptance of Terms",
        body: 'By accessing and using TMC Studio ("Service"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these Terms of Service, please do not use our Service.'
      },
      description: {
        title: "2. Description of Service",
        body: "TMC Studio is a web-based tactical board application for sports coaches and analysts. The Service allows users to create, edit, and share tactical diagrams, formations, and animated sequences."
      },
      accounts: {
        title: "3. User Accounts",
        registrationTitle: "3.1 Registration",
        registration: "To access certain features, you must create an account. You agree to provide accurate, current, and complete information during registration.",
        securityTitle: "3.2 Account Security",
        security: "You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use of your account.",
        terminationTitle: "3.3 Account Termination",
        termination: "We reserve the right to suspend or terminate your account if you violate these Terms or engage in fraudulent or illegal activity."
      },
      payments: {
        title: "4. Subscription and Payments",
        pricingTitle: "4.1 Pricing",
        pricing: "We offer both free and paid subscription plans. Pricing is displayed on our website and may be changed with 30 days notice.",
        billingTitle: "4.2 Billing",
        billing: "Paid subscriptions are billed monthly or annually in advance. Payments are processed securely through Stripe.",
        refundsTitle: "4.3 Refunds",
        refunds: "Refund requests are handled on a case-by-case basis. Please contact support if you believe you are entitled to a refund.",
        cancellationTitle: "4.4 Cancellation",
        cancellation: "You may cancel your subscription at any time. Cancellations take effect at the end of your current billing period."
      },
      content: {
        title: "5. User Content",
        ownershipTitle: "5.1 Ownership",
        ownership: "You retain all rights to the tactical boards and content you create using our Service. We do not claim ownership of your user content.",
        licenseTitle: "5.2 License",
        license: "By using our Service, you grant us a limited license to host, store, and display your content solely for the purpose of providing the Service to you.",
        prohibitedTitle: "5.3 Prohibited Content",
        prohibitedIntro: "You agree not to upload or share content that:",
        prohibited: {
          laws: "Violates any laws or regulations",
          ip: "Infringes on intellectual property rights",
          malware: "Contains malware or harmful code",
          offensive: "Is offensive, harassing, or discriminatory"
        }
      },
      acceptable: {
        title: "6. Acceptable Use",
        intro: "You agree not to:",
        items: {
          reverse: "Reverse engineer or attempt to extract source code",
          automated: "Use automated tools to access the Service (bots, scrapers)",
          disrupt: "Interfere with or disrupt the Service",
          share: "Share your account with others",
          illegal: "Use the Service for any illegal purpose"
        }
      },
      ip: {
        title: "7. Intellectual Property",
        body: "The Service, including its software, design, graphics, and content (excluding user content), is owned by TMC Studio and protected by copyright, trademark, and other intellectual property laws."
      },
      disclaimers: {
        title: "8. Disclaimers",
        body: 'THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. We do not guarantee that the Service will be uninterrupted, secure, or error-free.'
      },
      liability: {
        title: "9. Limitation of Liability",
        body: "TO THE MAXIMUM EXTENT PERMITTED BY LAW, TMC Studio shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the Service."
      },
      backup: {
        title: "10. Data Backup",
        body: "While we implement backup procedures, you are responsible for maintaining your own backups of your content. We are not liable for data loss."
      },
      changes: {
        title: "11. Changes to Terms",
        body: "We reserve the right to modify these Terms at any time. We will notify users of significant changes via email or in-app notification. Continued use of the Service constitutes acceptance of modified Terms."
      },
      law: {
        title: "12. Governing Law",
        body: "These Terms shall be governed by and construed in accordance with the laws of Poland, without regard to conflict of law provisions."
      },
      contact: {
        title: "13. Contact Information",
        body: "If you have any questions about these Terms, please contact us at:"
      }
    },
    cookies: {
      title: "Cookie Policy",
      what: {
        title: "1. What Are Cookies?",
        body: "Cookies are small text files that are placed on your device when you visit our website. They help us provide you with a better experience by remembering your preferences and understanding how you use our Service."
      },
      use: {
        title: "2. How We Use Cookies",
        body: "TMC Studio uses cookies for the following purposes:"
      },
      types: {
        title: "3. Types of Cookies We Use",
        essentialTitle: "3.1 Essential Cookies",
        essentialBody: "These cookies are necessary for the Service to function properly. They cannot be disabled.",
        essential: {
          authentication: { label: "Authentication", body: "Keeps you signed in to your account" },
          session: { label: "Session Management", body: "Maintains your session while you use the app" },
          security: { label: "Security", body: "Protects against CSRF attacks and ensures secure communication" }
        },
        preferenceTitle: "3.2 Preference Cookies",
        preferenceBody: "These cookies remember your settings and preferences:",
        preference: {
          theme: { label: "Theme", body: "Remembers your dark/light mode preference" },
          language: { label: "Language", body: "Stores your language selection" },
          ui: { label: "UI Settings", body: "Saves inspector panel state, zoom level, etc." }
        },
        analyticsTitle: "3.3 Analytics Cookies (Optional)",
        analyticsBody: "These cookies help us understand how visitors use our Service:",
        analytics: {
          usage: { label: "Usage Patterns", body: "Which features are most popular" },
          performance: { label: "Performance", body: "How fast pages load" },
          errors: { label: "Error Tracking", body: "Identifies technical issues" }
        },
        analyticsNote: "With your consent, we use privacy-focused Plausible analytics to measure product usage and errors. We do not build advertising profiles."
      },
      thirdParty: {
        title: "4. Third-Party Cookies",
        body: "We use the following third-party services that may set cookies:",
        supabase: "for authentication and data storage",
        stripe: "for secure payment processing",
        policies: "These services have their own privacy and cookie policies:",
        supabasePolicy: "Supabase Privacy Policy",
        stripePolicy: "Stripe Privacy Policy"
      },
      localStorage: {
        title: "5. Local Storage",
        body: "In addition to cookies, we use browser local storage to:",
        items: {
          cache: "Cache your tactical boards for offline access",
          state: "Store application state between sessions",
          project: "Remember your last edited project"
        }
      },
      manage: {
        title: "6. Managing Cookies",
        browserTitle: "6.1 Browser Controls",
        browserBody: "Most browsers allow you to control cookies through their settings. You can:",
        browser: {
          blockAll: "Block all cookies",
          blockThirdParty: "Block third-party cookies only",
          deleteSession: "Delete cookies after each session",
          viewDelete: "View and delete specific cookies"
        },
        impactTitle: "6.2 Impact of Blocking Cookies",
        important: "Important:",
        impactBody: "If you block essential cookies, you will not be able to sign in or use cloud features. Preference cookies can be blocked with minimal impact on functionality.",
        changeConsent: "Change analytics consent"
      },
      duration: {
        title: "7. Cookie Duration",
        sessionTitle: "Session Cookies",
        sessionBody: "Deleted when you close your browser",
        persistentTitle: "Persistent Cookies",
        persistentBody: "Remain for up to 1 year, or until you delete them"
      },
      updates: {
        title: "8. Updates to This Policy",
        body: 'We may update this Cookie Policy from time to time. We will notify you of any significant changes by updating the "Last updated" date at the top of this page.'
      },
      contact: {
        title: "9. Contact Us",
        body: "If you have questions about our use of cookies, please contact us at:"
      }
    },
    refunds: {
      title: "Refunds and cancellation",
      intro: "This page explains cancellation, withdrawal rights and payment support for TMC Studio subscriptions.",
      withdrawalTitle: "Right of withdrawal",
      withdrawalBody: "If you contract as a consumer in the European Union, you may have a 14-day right of withdrawal unless you consent to the digital service starting before that period ends.",
      waiverTitle: "Starting the digital service",
      waiverBody: "Paid features may become available immediately after purchase. In that case, under applicable law, withdrawal rights may expire once the service starts with your consent.",
      cancelTitle: "Cancelling a subscription",
      cancelBody: "You can cancel your subscription at any time from account and billing settings. Paid access remains active until the end of the already paid billing period.",
      refundTitle: "Refunds",
      refundBody: "Refunds are reviewed case by case, especially for incorrect charges, technical issues or duplicate payments. Payments are processed by Stripe.",
      contactTitle: "Payment support",
      contactBody: "Contact us if you need help with cancellation, invoices or refunds:"
    },
    legalNotice: {
      title: "Legal notice",
      intro: "Information about the entity responsible for TMC Studio and official contact details.",
      providerTitle: "Service provider",
      registeredAt: "Registration date: {{date}}",
      contactTitle: "Contact",
      contactBody: "For legal and formal matters, contact us at:",
      vatTitle: "Tax identification",
      vatBody: "Tax ID/NIP: {{nip}}. Online payments are processed by Stripe.",
      responsibleTitle: "Responsibility for content",
      responsibleBody: "We work to keep information on the service accurate and up to date. User-created content remains the responsibility of its authors."
    },
    accessibility: {
      title: "Accessibility",
      commitmentTitle: "Our commitment",
      commitmentBody: "We want TMC Studio to be as accessible as possible for coaches, analysts and creators using different devices and assistive technologies.",
      statusTitle: "Current status",
      statusBody: "The app is under active development. We are improving interface readability, keyboard support, contrast and layout stability on smaller screens.",
      feedbackTitle: "Feedback",
      feedbackBody: "If you notice an accessibility barrier or anything that makes the app harder to use, contact us:"
    }
  }
};
const checkout$2 = {
  choose: "Choose",
  active: "Premium is active",
  pending: "Checking Premium access…",
  timeout: "We could not confirm access yet. Refresh the page in a moment.",
  error: "Unable to open checkout. Please try again."
};
const es = {
  legal: {
    draftBanner: "⚠ Este es un borrador — pendiente de revisión legal.",
    updated: "Última actualización: {{date}}",
    back: "Volver a TMC Studio",
    privacy: {
      title: "Política de privacidad",
      intro: {
        title: "1. Introducción",
        body: 'TMC Studio ("nosotros", "nuestro" o "nos") se compromete a proteger tu privacidad. Esta Política de privacidad explica cómo recopilamos, usamos, divulgamos y protegemos tu información cuando utilizas nuestra aplicación de pizarra táctica.'
      },
      collect: {
        title: "2. Información que recopilamos",
        providedTitle: "2.1 Información que proporcionas",
        automaticTitle: "2.2 Información recopilada automáticamente",
        provided: {
          account: "Información de cuenta (email, nombre)",
          project: "Datos de proyectos (pizarras tácticas, formaciones, anotaciones)",
          payment: "Información de pago (procesada de forma segura por Stripe)"
        },
        automatic: {
          usage: "Datos de uso y analítica",
          device: "Información del dispositivo y del navegador",
          location: "Dirección IP y datos de ubicación"
        }
      },
      use: {
        title: "3. Cómo usamos tu información",
        items: {
          maintain: "Proporcionar y mantener nuestro servicio",
          payments: "Procesar tus pagos y suscripciones",
          updates: "Enviarte actualizaciones y notificaciones",
          improve: "Mejorar nuestra aplicación y la experiencia de usuario",
          legal: "Cumplir obligaciones legales"
        }
      },
      storage: {
        title: "4. Almacenamiento y seguridad de datos",
        body: "Tus datos se almacenan de forma segura con Supabase (base de datos PostgreSQL), con cifrado en reposo y en tránsito. Implementamos medidas de seguridad estándar del sector para proteger tu información."
      },
      sharing: {
        title: "5. Compartición de datos",
        body: "No vendemos tu información personal. Podemos compartir tus datos con:",
        stripe: "para el procesamiento de pagos",
        supabase: "para alojamiento de datos y autenticación",
        netlify: "para el alojamiento de la aplicación",
        sentry: "para la supervisión de errores (informes técnicos de errores, sin el contenido de tus pizarras)",
        postmark: "para enviar correos transaccionales (invitaciones al club, respuestas a informes de errores)",
        google: "para iniciar sesión con una cuenta de Google, si la eliges",
        plausible: "para estadísticas de uso respetuosas con la privacidad, solo con tu consentimiento de analítica",
        umami: "para estadísticas anónimas de visitas en Rondopedia, Throwinpedia, Defensopedia y la tienda (servidores en la UE, sin cookies), solo con tu consentimiento de analítica"
      },
      rights: {
        title: "6. Tus derechos",
        body: "Tienes derecho a:",
        items: {
          access: "Acceder a tus datos personales",
          correct: "Corregir datos inexactos",
          delete: "Solicitar la eliminación de tus datos",
          export: "Exportar tus datos",
          optOut: "Oponerte a comunicaciones de marketing"
        }
      },
      cookies: {
        title: "7. Cookies",
        before: "Usamos cookies esenciales para autenticación y almacenamiento de preferencias. Puedes controlar las cookies desde la configuración de tu navegador. Consulta nuestra",
        link: "Política de cookies",
        after: "para más detalles."
      },
      children: {
        title: "8. Privacidad de menores",
        body: "Nuestro servicio no está destinado a menores de 13 años. No recopilamos conscientemente información personal de menores."
      },
      changes: {
        title: "9. Cambios en esta política",
        body: 'Podemos actualizar esta Política de privacidad de vez en cuando. Te notificaremos los cambios publicando la nueva política en esta página y actualizando la fecha de "Última actualización".'
      },
      contact: {
        title: "10. Contacto",
        body: "Si tienes preguntas sobre esta Política de privacidad, contáctanos en:"
      }
    },
    terms: {
      title: "Términos del servicio",
      acceptance: {
        title: "1. Aceptación de los términos",
        body: 'Al acceder y utilizar TMC Studio ("Servicio"), aceptas y te comprometes a cumplir los términos y disposiciones de este acuerdo. Si no aceptas estos Términos del servicio, no utilices nuestro Servicio.'
      },
      description: {
        title: "2. Descripción del servicio",
        body: "TMC Studio es una aplicación web de pizarra táctica para entrenadores y analistas deportivos. El Servicio permite crear, editar y compartir diagramas tácticos, formaciones y secuencias animadas."
      },
      accounts: {
        title: "3. Cuentas de usuario",
        registrationTitle: "3.1 Registro",
        registration: "Para acceder a ciertas funciones, debes crear una cuenta. Aceptas proporcionar información precisa, actual y completa durante el registro.",
        securityTitle: "3.2 Seguridad de la cuenta",
        security: "Eres responsable de mantener la confidencialidad de tus credenciales. Aceptas notificarnos inmediatamente cualquier uso no autorizado de tu cuenta.",
        terminationTitle: "3.3 Terminación de la cuenta",
        termination: "Nos reservamos el derecho de suspender o terminar tu cuenta si incumples estos Términos o realizas actividades fraudulentas o ilegales."
      },
      payments: {
        title: "4. Suscripciones y pagos",
        pricingTitle: "4.1 Precios",
        pricing: "Ofrecemos planes de suscripción gratuitos y de pago. Los precios se muestran en nuestro sitio web y pueden cambiar con 30 días de aviso.",
        billingTitle: "4.2 Facturación",
        billing: "Las suscripciones de pago se facturan mensual o anualmente por adelantado. Los pagos se procesan de forma segura mediante Stripe.",
        refundsTitle: "4.3 Reembolsos",
        refunds: "Las solicitudes de reembolso se gestionan caso por caso. Contacta con soporte si crees que tienes derecho a un reembolso.",
        cancellationTitle: "4.4 Cancelación",
        cancellation: "Puedes cancelar tu suscripción en cualquier momento. Las cancelaciones surten efecto al final del periodo de facturación actual."
      },
      content: {
        title: "5. Contenido de usuario",
        ownershipTitle: "5.1 Propiedad",
        ownership: "Conservas todos los derechos sobre las pizarras tácticas y el contenido que creas usando nuestro Servicio. No reclamamos propiedad sobre tu contenido de usuario.",
        licenseTitle: "5.2 Licencia",
        license: "Al usar nuestro Servicio, nos otorgas una licencia limitada para alojar, almacenar y mostrar tu contenido únicamente con el fin de prestarte el Servicio.",
        prohibitedTitle: "5.3 Contenido prohibido",
        prohibitedIntro: "Aceptas no subir ni compartir contenido que:",
        prohibited: {
          laws: "Infrinja leyes o regulaciones",
          ip: "Vulnere derechos de propiedad intelectual",
          malware: "Contenga malware o código dañino",
          offensive: "Sea ofensivo, acosador o discriminatorio"
        }
      },
      acceptable: {
        title: "6. Uso aceptable",
        intro: "Aceptas no:",
        items: {
          reverse: "Realizar ingeniería inversa o intentar extraer código fuente",
          automated: "Usar herramientas automatizadas para acceder al Servicio (bots, scrapers)",
          disrupt: "Interferir con el Servicio o interrumpirlo",
          share: "Compartir tu cuenta con otras personas",
          illegal: "Usar el Servicio con cualquier propósito ilegal"
        }
      },
      ip: {
        title: "7. Propiedad intelectual",
        body: "El Servicio, incluido su software, diseño, gráficos y contenido (excluido el contenido de usuario), es propiedad de TMC Studio y está protegido por derechos de autor, marcas comerciales y otras leyes de propiedad intelectual."
      },
      disclaimers: {
        title: "8. Descargos de responsabilidad",
        body: 'EL SERVICIO SE PROPORCIONA "TAL CUAL", SIN GARANTÍAS DE NINGÚN TIPO. No garantizamos que el Servicio sea ininterrumpido, seguro o libre de errores.'
      },
      liability: {
        title: "9. Limitación de responsabilidad",
        body: "EN LA MÁXIMA MEDIDA PERMITIDA POR LA LEY, TMC Studio no será responsable de daños indirectos, incidentales, especiales o consecuentes derivados de tu uso del Servicio."
      },
      backup: {
        title: "10. Copia de seguridad de datos",
        body: "Aunque implementamos procedimientos de copia de seguridad, eres responsable de mantener tus propias copias de tu contenido. No somos responsables de la pérdida de datos."
      },
      changes: {
        title: "11. Cambios en los términos",
        body: "Nos reservamos el derecho de modificar estos Términos en cualquier momento. Notificaremos a los usuarios los cambios importantes por email o notificación dentro de la aplicación. El uso continuado del Servicio constituye aceptación de los Términos modificados."
      },
      law: {
        title: "12. Ley aplicable",
        body: "Estos Términos se regirán e interpretarán de acuerdo con las leyes de Polonia, sin tener en cuenta sus disposiciones sobre conflictos de leyes."
      },
      contact: {
        title: "13. Información de contacto",
        body: "Si tienes preguntas sobre estos Términos, contáctanos en:"
      }
    },
    cookies: {
      title: "Política de cookies",
      what: {
        title: "1. ¿Qué son las cookies?",
        body: "Las cookies son pequeños archivos de texto que se colocan en tu dispositivo cuando visitas nuestro sitio web. Nos ayudan a ofrecerte una mejor experiencia recordando tus preferencias y entendiendo cómo usas nuestro Servicio."
      },
      use: {
        title: "2. Cómo usamos las cookies",
        body: "TMC Studio usa cookies para los siguientes fines:"
      },
      types: {
        title: "3. Tipos de cookies que usamos",
        essentialTitle: "3.1 Cookies esenciales",
        essentialBody: "Estas cookies son necesarias para que el Servicio funcione correctamente. No se pueden desactivar.",
        essential: {
          authentication: { label: "Autenticación", body: "Mantiene tu sesión iniciada en la cuenta" },
          session: { label: "Gestión de sesión", body: "Mantiene tu sesión mientras usas la app" },
          security: { label: "Seguridad", body: "Protege contra ataques CSRF y garantiza comunicación segura" }
        },
        preferenceTitle: "3.2 Cookies de preferencias",
        preferenceBody: "Estas cookies recuerdan tus ajustes y preferencias:",
        preference: {
          theme: { label: "Tema", body: "Recuerda tu preferencia de modo oscuro/claro" },
          language: { label: "Idioma", body: "Guarda tu selección de idioma" },
          ui: { label: "Ajustes de UI", body: "Guarda el estado del panel inspector, el nivel de zoom, etc." }
        },
        analyticsTitle: "3.3 Cookies analíticas (opcionales)",
        analyticsBody: "Estas cookies nos ayudan a entender cómo los visitantes usan nuestro Servicio:",
        analytics: {
          usage: { label: "Patrones de uso", body: "Qué funciones son más populares" },
          performance: { label: "Rendimiento", body: "Qué tan rápido cargan las páginas" },
          errors: { label: "Seguimiento de errores", body: "Identifica problemas técnicos" }
        },
        analyticsNote: "Con tu consentimiento, usamos Plausible, una analítica centrada en la privacidad, para medir el uso del producto y los errores. No creamos perfiles publicitarios."
      },
      thirdParty: {
        title: "4. Cookies de terceros",
        body: "Usamos los siguientes servicios de terceros que pueden establecer cookies:",
        supabase: "para autenticación y almacenamiento de datos",
        stripe: "para procesamiento seguro de pagos",
        policies: "Estos servicios tienen sus propias políticas de privacidad y cookies:",
        supabasePolicy: "Política de privacidad de Supabase",
        stripePolicy: "Política de privacidad de Stripe"
      },
      localStorage: {
        title: "5. Almacenamiento local",
        body: "Además de las cookies, usamos el almacenamiento local del navegador para:",
        items: {
          cache: "Guardar en caché tus pizarras tácticas para acceso offline",
          state: "Guardar el estado de la aplicación entre sesiones",
          project: "Recordar tu último proyecto editado"
        }
      },
      manage: {
        title: "6. Gestión de cookies",
        browserTitle: "6.1 Controles del navegador",
        browserBody: "La mayoría de navegadores permite controlar cookies desde sus ajustes. Puedes:",
        browser: {
          blockAll: "Bloquear todas las cookies",
          blockThirdParty: "Bloquear solo cookies de terceros",
          deleteSession: "Eliminar cookies después de cada sesión",
          viewDelete: "Ver y eliminar cookies específicas"
        },
        impactTitle: "6.2 Impacto de bloquear cookies",
        important: "Importante:",
        impactBody: "Si bloqueas cookies esenciales, no podrás iniciar sesión ni usar funciones en la nube. Las cookies de preferencias pueden bloquearse con un impacto mínimo en la funcionalidad.",
        changeConsent: "Cambiar el consentimiento de analítica"
      },
      duration: {
        title: "7. Duración de las cookies",
        sessionTitle: "Cookies de sesión",
        sessionBody: "Se eliminan cuando cierras el navegador",
        persistentTitle: "Cookies persistentes",
        persistentBody: "Permanecen hasta 1 año o hasta que las elimines"
      },
      updates: {
        title: "8. Actualizaciones de esta política",
        body: 'Podemos actualizar esta Política de cookies de vez en cuando. Te notificaremos cualquier cambio importante actualizando la fecha de "Última actualización" en la parte superior de esta página.'
      },
      contact: {
        title: "9. Contacto",
        body: "Si tienes preguntas sobre nuestro uso de cookies, contáctanos en:"
      }
    },
    refunds: {
      title: "Reembolsos y cancelación",
      intro: "Esta página explica la cancelación, el derecho de desistimiento y el soporte de pagos para las suscripciones de TMC Studio.",
      withdrawalTitle: "Derecho de desistimiento",
      withdrawalBody: "Si contratas como consumidor en la Unión Europea, puedes tener un derecho de desistimiento de 14 días salvo que aceptes que el servicio digital comience antes de que finalice ese plazo.",
      waiverTitle: "Inicio del servicio digital",
      waiverBody: "Las funciones de pago pueden activarse inmediatamente después de la compra. En ese caso, según la legislación aplicable, el derecho de desistimiento puede expirar cuando el servicio comience con tu consentimiento.",
      cancelTitle: "Cancelar una suscripción",
      cancelBody: "Puedes cancelar tu suscripción en cualquier momento desde la configuración de cuenta y facturación. El acceso de pago permanece activo hasta el final del periodo ya abonado.",
      refundTitle: "Reembolsos",
      refundBody: "Los reembolsos se revisan caso por caso, especialmente ante cargos incorrectos, problemas técnicos o pagos duplicados. Los pagos son procesados por Stripe.",
      contactTitle: "Soporte de pagos",
      contactBody: "Contáctanos si necesitas ayuda con cancelaciones, facturas o reembolsos:"
    },
    legalNotice: {
      title: "Aviso legal",
      intro: "Información sobre la entidad responsable de TMC Studio y datos oficiales de contacto.",
      providerTitle: "Proveedor del servicio",
      registeredAt: "Fecha de registro: {{date}}",
      contactTitle: "Contacto",
      contactBody: "Para asuntos legales y formales, contáctanos en:",
      vatTitle: "Identificación fiscal",
      vatBody: "NIP/ID fiscal: {{nip}}. Los pagos online son procesados por Stripe.",
      responsibleTitle: "Responsabilidad sobre contenidos",
      responsibleBody: "Trabajamos para mantener la información del servicio precisa y actualizada. El contenido creado por usuarios sigue siendo responsabilidad de sus autores."
    },
    accessibility: {
      title: "Accesibilidad",
      commitmentTitle: "Nuestro compromiso",
      commitmentBody: "Queremos que TMC Studio sea lo más accesible posible para entrenadores, analistas y creadores que utilizan distintos dispositivos y tecnologías de asistencia.",
      statusTitle: "Estado actual",
      statusBody: "La aplicación está en desarrollo activo. Estamos mejorando la legibilidad de la interfaz, el soporte de teclado, el contraste y la estabilidad del diseño en pantallas pequeñas.",
      feedbackTitle: "Comentarios",
      feedbackBody: "Si detectas una barrera de accesibilidad o algo que dificulte el uso de la aplicación, contáctanos:"
    }
  }
};
const checkout$1 = {
  choose: "Elegir",
  active: "Premium activo",
  pending: "Comprobando el acceso a Premium…",
  timeout: "Aún no hemos podido confirmar el acceso. Actualiza la página en unos instantes.",
  error: "No se ha podido abrir el pago. Inténtalo de nuevo."
};
const pl = {
  legal: {
    draftBanner: "⚠ To jest szkic — oczekuje na przegląd prawny.",
    updated: "Ostatnia aktualizacja: {{date}}",
    back: "Wróć do TMC Studio",
    privacy: {
      title: "Polityka prywatności",
      intro: {
        title: "1. Wprowadzenie",
        body: "TMC Studio („my”, „nasze” lub „nas”) zobowiązuje się chronić Twoją prywatność. Ta Polityka prywatności wyjaśnia, jak zbieramy, używamy, ujawniamy i chronimy Twoje informacje podczas korzystania z naszej aplikacji tablicy taktycznej."
      },
      collect: {
        title: "2. Informacje, które zbieramy",
        providedTitle: "2.1 Informacje podawane przez Ciebie",
        automaticTitle: "2.2 Informacje zbierane automatycznie",
        provided: {
          account: "Informacje o koncie (email, imię i nazwisko)",
          project: "Dane projektów (tablice taktyczne, formacje, adnotacje)",
          payment: "Informacje płatnicze (przetwarzane bezpiecznie przez Stripe)"
        },
        automatic: {
          usage: "Dane użycia i analityka",
          device: "Informacje o urządzeniu i przeglądarce",
          location: "Adres IP i dane lokalizacyjne"
        }
      },
      use: {
        title: "3. Jak używamy Twoich informacji",
        items: {
          maintain: "Świadczymy i utrzymujemy naszą usługę",
          payments: "Przetwarzamy płatności i subskrypcje",
          updates: "Wysyłamy aktualizacje i powiadomienia",
          improve: "Ulepszamy aplikację i doświadczenie użytkownika",
          legal: "Spełniamy obowiązki prawne"
        }
      },
      storage: {
        title: "4. Przechowywanie i bezpieczeństwo danych",
        body: "Twoje dane są przechowywane bezpiecznie w Supabase (baza PostgreSQL) z szyfrowaniem w spoczynku i podczas przesyłania. Stosujemy standardowe środki bezpieczeństwa, aby chronić Twoje informacje."
      },
      sharing: {
        title: "5. Udostępnianie danych",
        body: "Nie sprzedajemy Twoich danych osobowych. Możemy udostępniać Twoje dane:",
        stripe: "do przetwarzania płatności",
        supabase: "do hostingu danych i uwierzytelniania",
        netlify: "do hostingu aplikacji",
        sentry: "do monitorowania błędów (techniczne raporty błędów, bez treści Twoich plansz)",
        postmark: "do wysyłki wiadomości transakcyjnych (zaproszenia do klubu, odpowiedzi na zgłoszenia błędów)",
        google: "do logowania kontem Google, jeśli je wybierzesz",
        plausible: "do anonimowych statystyk użycia, wyłącznie po wyrażeniu zgody na analitykę",
        umami: "do anonimowych statystyk odwiedzin stron Rondopedia, Throwinpedia, Defensopedia i sklepu (serwery w UE, bez cookies), wyłącznie po wyrażeniu zgody na analitykę"
      },
      rights: {
        title: "6. Twoje prawa",
        body: "Masz prawo do:",
        items: {
          access: "Dostępu do swoich danych osobowych",
          correct: "Poprawienia nieprawidłowych danych",
          delete: "Żądania usunięcia swoich danych",
          export: "Eksportu swoich danych",
          optOut: "Rezygnacji z komunikacji marketingowej"
        }
      },
      cookies: {
        title: "7. Pliki cookie",
        before: "Używamy niezbędnych plików cookie do uwierzytelniania i zapisywania preferencji. Możesz kontrolować pliki cookie w ustawieniach przeglądarki. Więcej informacji znajdziesz w naszej",
        link: "Polityce plików cookie",
        after: "."
      },
      children: {
        title: "8. Prywatność dzieci",
        body: "Nasza usługa nie jest przeznaczona dla dzieci poniżej 13 lat. Nie zbieramy świadomie danych osobowych od dzieci."
      },
      changes: {
        title: "9. Zmiany w tej polityce",
        body: "Możemy od czasu do czasu aktualizować tę Politykę prywatności. Poinformujemy o zmianach, publikując nową politykę na tej stronie i aktualizując datę „Ostatnia aktualizacja”."
      },
      contact: {
        title: "10. Kontakt",
        body: "Jeśli masz pytania dotyczące tej Polityki prywatności, skontaktuj się z nami pod adresem:"
      }
    },
    terms: {
      title: "Regulamin usługi",
      acceptance: {
        title: "1. Akceptacja warunków",
        body: "Uzyskując dostęp do TMC Studio („Usługa”) i korzystając z niej, akceptujesz warunki tej umowy i zgadzasz się nimi związany. Jeśli nie zgadzasz się z Regulaminem usługi, nie korzystaj z naszej Usługi."
      },
      description: {
        title: "2. Opis usługi",
        body: "TMC Studio to webowa aplikacja tablicy taktycznej dla trenerów i analityków sportowych. Usługa pozwala tworzyć, edytować i udostępniać diagramy taktyczne, formacje oraz sekwencje animowane."
      },
      accounts: {
        title: "3. Konta użytkowników",
        registrationTitle: "3.1 Rejestracja",
        registration: "Aby uzyskać dostęp do niektórych funkcji, musisz utworzyć konto. Zgadzasz się podać dokładne, aktualne i kompletne informacje podczas rejestracji.",
        securityTitle: "3.2 Bezpieczeństwo konta",
        security: "Odpowiadasz za zachowanie poufności danych logowania do konta. Zgadzasz się niezwłocznie powiadomić nas o każdym nieautoryzowanym użyciu konta.",
        terminationTitle: "3.3 Zamknięcie konta",
        termination: "Zastrzegamy sobie prawo do zawieszenia lub zamknięcia konta, jeśli naruszysz te Warunki albo podejmiesz działania oszukańcze lub nielegalne."
      },
      payments: {
        title: "4. Subskrypcje i płatności",
        pricingTitle: "4.1 Cennik",
        pricing: "Oferujemy darmowe i płatne plany subskrypcji. Ceny są widoczne na naszej stronie i mogą zostać zmienione z 30-dniowym wyprzedzeniem.",
        billingTitle: "4.2 Rozliczenia",
        billing: "Płatne subskrypcje są rozliczane miesięcznie lub rocznie z góry. Płatności są przetwarzane bezpiecznie przez Stripe.",
        refundsTitle: "4.3 Zwroty",
        refunds: "Prośby o zwrot rozpatrujemy indywidualnie. Skontaktuj się z pomocą techniczną, jeśli uważasz, że przysługuje Ci zwrot.",
        cancellationTitle: "4.4 Anulowanie",
        cancellation: "Możesz anulować subskrypcję w dowolnym momencie. Anulowanie zaczyna obowiązywać na koniec bieżącego okresu rozliczeniowego."
      },
      content: {
        title: "5. Treści użytkownika",
        ownershipTitle: "5.1 Własność",
        ownership: "Zachowujesz wszystkie prawa do tablic taktycznych i treści tworzonych w naszej Usłudze. Nie rościmy sobie praw własności do treści użytkownika.",
        licenseTitle: "5.2 Licencja",
        license: "Korzystając z naszej Usługi, udzielasz nam ograniczonej licencji na hosting, przechowywanie i wyświetlanie Twoich treści wyłącznie w celu świadczenia Usługi.",
        prohibitedTitle: "5.3 Treści zabronione",
        prohibitedIntro: "Zgadzasz się nie przesyłać ani nie udostępniać treści, które:",
        prohibited: {
          laws: "Naruszają przepisy prawa lub regulacje",
          ip: "Naruszają prawa własności intelektualnej",
          malware: "Zawierają malware lub szkodliwy kod",
          offensive: "Są obraźliwe, nękające lub dyskryminujące"
        }
      },
      acceptable: {
        title: "6. Dopuszczalne użycie",
        intro: "Zgadzasz się nie:",
        items: {
          reverse: "Dokonywać inżynierii wstecznej ani próbować pozyskać kodu źródłowego",
          automated: "Używać narzędzi automatycznych do dostępu do Usługi (boty, scrapery)",
          disrupt: "Zakłócać działania Usługi",
          share: "Udostępniać swojego konta innym osobom",
          illegal: "Używać Usługi w jakimkolwiek nielegalnym celu"
        }
      },
      ip: {
        title: "7. Własność intelektualna",
        body: "Usługa, w tym jej oprogramowanie, projekt, grafiki i treści (z wyłączeniem treści użytkownika), należy do TMC Studio i jest chroniona prawem autorskim, znakami towarowymi oraz innymi przepisami dotyczącymi własności intelektualnej."
      },
      disclaimers: {
        title: "8. Zastrzeżenia",
        body: "USŁUGA JEST DOSTARCZANA „TAKA, JAKA JEST”, BEZ JAKICHKOLWIEK GWARANCJI. Nie gwarantujemy, że Usługa będzie działać nieprzerwanie, bezpiecznie lub bez błędów."
      },
      liability: {
        title: "9. Ograniczenie odpowiedzialności",
        body: "W MAKSYMALNYM ZAKRESIE DOZWOLONYM PRZEZ PRAWO TMC Studio nie ponosi odpowiedzialności za szkody pośrednie, przypadkowe, szczególne lub wynikowe powstałe w związku z korzystaniem z Usługi."
      },
      backup: {
        title: "10. Kopie zapasowe danych",
        body: "Chociaż stosujemy procedury kopii zapasowych, odpowiadasz za utrzymywanie własnych kopii swoich treści. Nie ponosimy odpowiedzialności za utratę danych."
      },
      changes: {
        title: "11. Zmiany regulaminu",
        body: "Zastrzegamy sobie prawo do zmiany tych Warunków w dowolnym momencie. O istotnych zmianach poinformujemy użytkowników emailem lub powiadomieniem w aplikacji. Dalsze korzystanie z Usługi oznacza akceptację zmienionych Warunków."
      },
      law: {
        title: "12. Prawo właściwe",
        body: "Te Warunki podlegają prawu polskiemu i będą interpretowane zgodnie z nim, bez względu na przepisy kolizyjne."
      },
      contact: {
        title: "13. Informacje kontaktowe",
        body: "Jeśli masz pytania dotyczące tych Warunków, skontaktuj się z nami pod adresem:"
      }
    },
    cookies: {
      title: "Polityka plików cookie",
      what: {
        title: "1. Czym są pliki cookie?",
        body: "Pliki cookie to małe pliki tekstowe zapisywane na Twoim urządzeniu podczas odwiedzania naszej strony. Pomagają nam zapewnić lepsze doświadczenie, zapamiętując preferencje i rozumiejąc, jak korzystasz z naszej Usługi."
      },
      use: {
        title: "2. Jak używamy plików cookie",
        body: "TMC Studio używa plików cookie w następujących celach:"
      },
      types: {
        title: "3. Rodzaje plików cookie, których używamy",
        essentialTitle: "3.1 Niezbędne pliki cookie",
        essentialBody: "Te pliki cookie są konieczne do prawidłowego działania Usługi. Nie można ich wyłączyć.",
        essential: {
          authentication: { label: "Uwierzytelnianie", body: "Utrzymuje zalogowanie na koncie" },
          session: { label: "Zarządzanie sesją", body: "Utrzymuje sesję podczas korzystania z aplikacji" },
          security: { label: "Bezpieczeństwo", body: "Chroni przed atakami CSRF i zapewnia bezpieczną komunikację" }
        },
        preferenceTitle: "3.2 Pliki cookie preferencji",
        preferenceBody: "Te pliki cookie zapamiętują Twoje ustawienia i preferencje:",
        preference: {
          theme: { label: "Motyw", body: "Zapamiętuje preferencję trybu ciemnego/jasnego" },
          language: { label: "Język", body: "Przechowuje wybrany język" },
          ui: { label: "Ustawienia UI", body: "Zapisuje stan panelu inspektora, poziom zoomu itp." }
        },
        analyticsTitle: "3.3 Analityczne pliki cookie (opcjonalne)",
        analyticsBody: "Te pliki cookie pomagają nam zrozumieć, jak odwiedzający korzystają z naszej Usługi:",
        analytics: {
          usage: { label: "Wzorce użycia", body: "Które funkcje są najpopularniejsze" },
          performance: { label: "Wydajność", body: "Jak szybko ładują się strony" },
          errors: { label: "Śledzenie błędów", body: "Identyfikuje problemy techniczne" }
        },
        analyticsNote: "Za Twoją zgodą używamy dbającej o prywatność analityki Plausible do pomiaru użycia produktu i błędów. Nie tworzymy profili reklamowych."
      },
      thirdParty: {
        title: "4. Pliki cookie stron trzecich",
        body: "Korzystamy z następujących usług stron trzecich, które mogą ustawiać pliki cookie:",
        supabase: "do uwierzytelniania i przechowywania danych",
        stripe: "do bezpiecznego przetwarzania płatności",
        policies: "Te usługi mają własne polityki prywatności i plików cookie:",
        supabasePolicy: "Polityka prywatności Supabase",
        stripePolicy: "Polityka prywatności Stripe"
      },
      localStorage: {
        title: "5. Local storage",
        body: "Oprócz plików cookie używamy local storage przeglądarki, aby:",
        items: {
          cache: "Cache’ować tablice taktyczne do dostępu offline",
          state: "Przechowywać stan aplikacji między sesjami",
          project: "Zapamiętywać ostatnio edytowany projekt"
        }
      },
      manage: {
        title: "6. Zarządzanie plikami cookie",
        browserTitle: "6.1 Kontrola w przeglądarce",
        browserBody: "Większość przeglądarek pozwala kontrolować pliki cookie w ustawieniach. Możesz:",
        browser: {
          blockAll: "Blokować wszystkie pliki cookie",
          blockThirdParty: "Blokować tylko pliki cookie stron trzecich",
          deleteSession: "Usuwać pliki cookie po każdej sesji",
          viewDelete: "Wyświetlać i usuwać konkretne pliki cookie"
        },
        impactTitle: "6.2 Skutki blokowania plików cookie",
        important: "Ważne:",
        impactBody: "Jeśli zablokujesz niezbędne pliki cookie, nie będzie można się zalogować ani korzystać z funkcji chmurowych. Pliki cookie preferencji można blokować z minimalnym wpływem na działanie aplikacji.",
        changeConsent: "Zmień zgodę na analitykę"
      },
      duration: {
        title: "7. Czas przechowywania plików cookie",
        sessionTitle: "Sesyjne pliki cookie",
        sessionBody: "Usuwane po zamknięciu przeglądarki",
        persistentTitle: "Trwałe pliki cookie",
        persistentBody: "Pozostają do 1 roku albo do czasu ich usunięcia"
      },
      updates: {
        title: "8. Aktualizacje tej polityki",
        body: "Możemy od czasu do czasu aktualizować tę Politykę plików cookie. O istotnych zmianach poinformujemy, aktualizując datę „Ostatnia aktualizacja” u góry tej strony."
      },
      contact: {
        title: "9. Kontakt",
        body: "Jeśli masz pytania dotyczące używania przez nas plików cookie, skontaktuj się z nami pod adresem:"
      }
    },
    refunds: {
      title: "Zwroty i anulowanie",
      intro: "Ta strona wyjaśnia zasady anulowania subskrypcji, prawa odstąpienia od umowy oraz kontaktu w sprawach płatności za TMC Studio.",
      withdrawalTitle: "Prawo odstąpienia",
      withdrawalBody: "Jeżeli zawierasz umowę jako konsument w Unii Europejskiej, możesz mieć prawo odstąpić od umowy w terminie 14 dni, chyba że wyrazisz zgodę na rozpoczęcie świadczenia usługi cyfrowej przed upływem tego terminu.",
      waiverTitle: "Rozpoczęcie świadczenia usługi cyfrowej",
      waiverBody: "Dostęp do funkcji płatnych może rozpocząć się od razu po zakupie. W takim przypadku, zgodnie z obowiązującymi przepisami, prawo odstąpienia może wygasnąć po rozpoczęciu świadczenia usługi za Twoją zgodą.",
      cancelTitle: "Anulowanie subskrypcji",
      cancelBody: "Subskrypcję możesz anulować w dowolnym momencie w panelu konta i płatności. Dostęp do płatnych funkcji pozostaje aktywny do końca opłaconego okresu rozliczeniowego.",
      refundTitle: "Zwroty",
      refundBody: "Zwroty rozpatrujemy indywidualnie, szczególnie przy błędnym obciążeniu, problemach technicznych lub zdublowanej płatności. Płatności są obsługiwane przez Stripe.",
      contactTitle: "Kontakt w sprawie płatności",
      contactBody: "Napisz do nas, jeśli potrzebujesz pomocy z anulowaniem, fakturą lub zwrotem:"
    },
    legalNotice: {
      title: "Nota prawna",
      intro: "Informacje o podmiocie odpowiedzialnym za TMC Studio i dane kontaktowe.",
      providerTitle: "Usługodawca",
      registeredAt: "Data rejestracji: {{date}}",
      contactTitle: "Kontakt",
      contactBody: "W sprawach prawnych i formalnych skontaktuj się z nami pod adresem:",
      vatTitle: "Identyfikacja podatkowa",
      vatBody: "Numer NIP: {{nip}}. Płatności online są przetwarzane przez Stripe.",
      responsibleTitle: "Odpowiedzialność za treści",
      responsibleBody: "Dokładamy starań, aby informacje w serwisie były aktualne i rzetelne. Treści tworzone przez użytkowników pozostają odpowiedzialnością ich autorów."
    },
    accessibility: {
      title: "Dostępność",
      commitmentTitle: "Nasze zobowiązanie",
      commitmentBody: "Chcemy, aby TMC Studio było możliwie dostępne dla trenerów, analityków i twórców korzystających z różnych urządzeń oraz technologii wspomagających.",
      statusTitle: "Aktualny status",
      statusBody: "Aplikacja jest stale rozwijana. Pracujemy nad czytelnością interfejsu, obsługą klawiatury, kontrastem oraz stabilnością układów na mniejszych ekranach.",
      feedbackTitle: "Uwagi i zgłoszenia",
      feedbackBody: "Jeśli zauważysz barierę dostępności albo element, który utrudnia korzystanie z aplikacji, napisz do nas:"
    }
  }
};
const checkout = {
  choose: "Wybierz",
  active: "Premium aktywne",
  pending: "Sprawdzamy dostęp do Premium…",
  timeout: "Nie udało się jeszcze potwierdzić dostępu. Odśwież stronę za chwilę.",
  error: "Nie udało się otworzyć płatności. Spróbuj ponownie."
};
const checkoutLocales = { en: checkout$2, es: checkout$1, pl: checkout };
const products = {
  rondo_premium: "Rondopedia Premium",
  throwin_premium: "Throwinpedia Premium",
  defence_premium: "Defensopedia Premium",
  pass: "TMC Pass"
};
function useMembership({ enabled = true, refresh = 0 } = {}) {
  const { client, ready, session } = useSiteAuth();
  const userId = session == null ? void 0 : session.user.id;
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!enabled || !client || !ready || !userId)
      return;
    const abort = new AbortController();
    void Promise.all([
      client.from("entitlements").select("id,product,status,billing_cycle,trial_end,current_period_end,cancel_at_period_end").eq("user_id", userId).order("created_at", { ascending: false }).abortSignal(abort.signal),
      client.from("profiles").select("stripe_customer_id,subscription_tier").eq("id", userId).abortSignal(abort.signal).single()
    ]).then(([entitlements, profile]) => {
      var _a, _b;
      if (abort.signal.aborted)
        return;
      setResult({
        userId,
        entitlements: entitlements.data ?? [],
        hasStripe: Boolean((_a = profile.data) == null ? void 0 : _a.stripe_customer_id),
        studioTier: ((_b = profile.data) == null ? void 0 : _b.subscription_tier) ?? "free",
        error: Boolean(entitlements.error || profile.error)
      });
    }).catch(() => {
      if (!abort.signal.aborted)
        setResult({ userId, entitlements: [], hasStripe: false, studioTier: "free", error: true });
    });
    return () => abort.abort();
  }, [client, ready, userId, enabled, refresh]);
  return (result == null ? void 0 : result.userId) === userId ? result : null;
}
async function accountRequest(action, token, body) {
  const response = await fetch(`https://tmcstudio.app/.netlify/functions/${action}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {})
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw Object.assign(new Error(`Account request failed: ${response.status}`), { code: result.code });
  }
  return response;
}
async function openBillingPortal(token, returnUrl) {
  const response = await accountRequest("create-portal-session", token, { returnUrl });
  const { url } = await response.json();
  const destination = new URL(url);
  if (destination.origin !== "https://billing.stripe.com")
    throw new Error("Invalid Stripe portal URL");
  location.assign(destination.href);
}
async function downloadAccountData(token) {
  const response = await accountRequest("export-account-data", token);
  const objectUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = "tmc-account-data.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1e3);
}
const __vite_import_meta_env__ = {};
const GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1e3;
function CheckoutButton({ language, product, cycle, className, disabled, loginReturnPath }) {
  const { session } = useSiteAuth();
  const [status, setStatus] = useState("idle");
  const copy = checkoutLocales[language];
  if (product === "defence_premium" && (__vite_import_meta_env__ == null ? void 0 : __vite_import_meta_env__.VITE_DEFENCE_CHECKOUT) !== "true") {
    return jsx("button", { type: "button", className, disabled: true, children: { en: "Coming soon", pl: "Wkrótce", es: "Próximamente" }[language] });
  }
  if (!session) {
    return jsx("a", { className, href: loginPath(language, loginReturnPath ?? pathForRoute(language, { name: "premium" })), children: copy.choose });
  }
  async function start(token) {
    setStatus("busy");
    try {
      const cancelUrl = new URL(location.href);
      cancelUrl.search = "";
      cancelUrl.hash = "";
      const successUrl = new URL(cancelUrl);
      successUrl.searchParams.set("checkout", "success");
      successUrl.searchParams.set("product", product);
      const response = await accountRequest("create-checkout", token, {
        product,
        cycle,
        locale: language,
        successUrl: successUrl.href,
        cancelUrl: cancelUrl.href
      });
      const destination = new URL((await response.json()).url);
      if (destination.origin !== "https://checkout.stripe.com")
        throw new Error("Invalid Stripe Checkout URL");
      track("checkout_started");
      location.assign(destination.href);
    } catch {
      setStatus("error");
    }
  }
  return jsxs(Fragment, { children: [jsx("button", { type: "button", className, disabled: disabled || status === "busy", "aria-busy": status === "busy", onClick: () => void start(session.access_token), children: copy.choose }), status === "error" && jsx("p", { role: "alert", className: "mt-2 text-sm", children: copy.error })] });
}
function useCheckoutReturn(language, fallback) {
  const { session } = useSiteAuth();
  const [product, setProduct] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("checkout") !== "success")
      return;
    const requested = params.get("product");
    setProduct(requested === "pass" || requested === "defence_premium" || requested === "throwin_premium" || requested === "rondo_premium" ? requested : fallback);
  }, [fallback]);
  const membership = useMembership({ enabled: Boolean(product), refresh });
  const active = Boolean(product && (membership == null ? void 0 : membership.entitlements.some((entry) => entry.product === product && ["trialing", "active", "past_due"].includes(entry.status) && (!entry.current_period_end || Date.parse(entry.current_period_end) > Date.now() - GRACE_PERIOD_MS))));
  const pending = Boolean(product && session && !active && !expired);
  useEffect(() => {
    if (!pending)
      return;
    const timeout = window.setTimeout(() => setExpired(true), 3e4);
    return () => window.clearTimeout(timeout);
  }, [pending]);
  useEffect(() => {
    if (!pending || !membership)
      return;
    const retry = window.setTimeout(() => setRefresh((value) => value + 1), 2e3);
    return () => window.clearTimeout(retry);
  }, [pending, membership]);
  const copy = checkoutLocales[language];
  const banner = product && session && jsxs("p", { role: "status", className: "site-container rounded-xl bg-[var(--site-accent-soft)] p-4 font-bold", children: [products[product], " — ", active ? copy.active : pending ? copy.pending : copy.timeout] });
  return { active, pending, banner };
}
const PRICING_CURRENCY = {
  en: "USD",
  pl: "PLN",
  es: "EUR"
};
const CONTENT_PRICES = {
  library: {
    monthly: { PLN: 19, EUR: 4.99, USD: 4.99 },
    yearly: { PLN: 190, EUR: 49, USD: 49 }
  },
  pass: {
    monthly: { PLN: 49, EUR: 11.99, USD: 11.99 },
    yearly: { PLN: 490, EUR: 119, USD: 119 }
  }
};
const CURRENCY_FORMAT = {
  PLN: { symbol: "zł", position: "after", decimal: ",", space: " " },
  EUR: { symbol: "€", position: "after", decimal: ",", space: " " },
  USD: { symbol: "$", position: "before", decimal: ".", space: "" }
};
function formatAmount(amount, decimal) {
  const fixed = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return decimal === "," ? fixed.replace(".", ",") : fixed;
}
function formatPrice(amount, currency) {
  const format = CURRENCY_FORMAT[currency];
  const value = formatAmount(amount, format.decimal);
  return format.position === "before" ? `${format.symbol}${value}` : `${value}${format.space}${format.symbol}`;
}
function priceFor(product, cycle, language) {
  const currency = PRICING_CURRENCY[language];
  return formatPrice(CONTENT_PRICES[product][cycle][currency], currency);
}
function yearlySavingPercent(product, language) {
  const currency = PRICING_CURRENCY[language];
  const monthly = CONTENT_PRICES[product].monthly[currency];
  const yearly = CONTENT_PRICES[product].yearly[currency];
  return Math.round((1 - yearly / (monthly * 12)) * 100);
}
function PricingPage({ site: site2, language }) {
  const copy = site2.copy[language].pricing;
  const { session } = useSiteAuth();
  const [cycle, setCycle] = useState("monthly");
  const library = site2.library === "defence" ? "defence_premium" : site2.library === "throwin" ? "throwin_premium" : "rondo_premium";
  const otherLibrary = library === "rondo_premium" ? "throwin_premium" : "rondo_premium";
  const checkout2 = useCheckoutReturn(language, library);
  const payment = { language, cycle, disabled: checkout2.pending };
  if (!copy)
    return null;
  const actionHref = session ? pathForRoute(language, { name: "account" }) : loginPath(language, pathForRoute(language, { name: "premium" }));
  const librarySaving = yearlySavingPercent("library", language);
  const passSaving = yearlySavingPercent("pass", language);
  return jsxs(SiteChrome, { site: site2, language, route: { name: "premium" }, children: [checkout2.banner, jsxs("div", { className: "kit-pricing", children: [jsx("section", { className: "bg-[linear-gradient(var(--site-accent-soft),var(--color-bg))]", children: jsxs("div", { className: "site-container pb-5 pt-9 text-center md:pt-14", children: [jsx("p", { className: "text-sm font-bold uppercase tracking-wide text-accent-text", children: copy.eyebrow }), jsx("h1", { className: "mx-auto mt-2 max-w-3xl text-balance text-3xl font-extrabold leading-tight tracking-tight md:text-5xl", children: copy.title }), jsx("p", { className: "mx-auto mt-3 max-w-2xl text-base md:text-lg text-muted", children: copy.body })] }) }), jsxs("section", { "aria-labelledby": "plans", className: "site-container pb-10", children: [jsxs("div", { className: "flex flex-col items-center gap-3 text-center", children: [jsx("h2", { id: "plans", className: "sr-only", children: copy.title }), jsxs("fieldset", { className: "inline-flex rounded-xl bg-surface2 p-1", children: [jsx("legend", { className: "sr-only", children: copy.cycleLabel }), ["monthly", "yearly"].map((option) => jsxs("label", { className: "cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold has-[:checked]:bg-[#0B1220] has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text", children: [jsx("input", { type: "radio", name: "billing-cycle", id: `cycle-${option}`, value: option, checked: cycle === option, onChange: () => setCycle(option), className: "sr-only" }), option === "monthly" ? copy.monthly : copy.yearly] }, option))] }), jsxs("p", { className: "text-sm font-semibold text-accent-text", children: [jsx("span", { "data-cycle": "monthly", children: copy.trialNote }), jsx("span", { "data-cycle": "yearly", children: copy.yearlyHint.replace("{percent}", String(librarySaving)) })] })] }), jsxs("div", { className: "mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5", children: [jsx(PlanCard, { plan: copy.free, price: copy.freePrice, href: actionHref, tone: "plain" }), jsx(PlanCard, { plan: copy.library, price: priceFor("library", "monthly", language), yearlyPrice: priceFor("library", "yearly", language), checkout: { ...payment, product: library }, tone: "brand", badge: copy.libraryBadge }), jsx(PlanCard, { plan: copy.otherLibrary, price: priceFor("library", "monthly", language), yearlyPrice: priceFor("library", "yearly", language), checkout: { ...payment, product: otherLibrary }, tone: "plain" }), jsx(PlanCard, { plan: {
    name: site2.library === "defence" ? "Throwinpedia Premium" : "Defensopedia Premium",
    tagline: (site2.library === "defence" ? { en: "Throw-in routines and match plans", pl: "Schematy autów i plany na mecz", es: "Saques de banda y planes de partido" } : { en: "Defending drills and training plans", pl: "Ćwiczenia obronne i plany treningu", es: "Ejercicios defensivos y planes de entrenamiento" })[language],
    features: (site2.library === "defence" ? { en: ["Every Premium throw-in routine", "Match plans with no limit"], pl: ["Wszystkie schematy autów Premium", "Plany na mecz bez limitu"], es: ["Todas las jugadas Premium", "Planes de partido sin límite"] } : { en: ["Every Premium defending drill", "Training plans with no limit"], pl: ["Wszystkie ćwiczenia obronne Premium", "Plany treningu bez limitu"], es: ["Todos los ejercicios defensivos Premium", "Planes de entrenamiento sin límite"] })[language],
    cta: copy.library.cta
  }, price: priceFor("library", "monthly", language), yearlyPrice: priceFor("library", "yearly", language), checkout: { ...payment, product: site2.library === "defence" ? "throwin_premium" : "defence_premium" }, tone: "plain" }), jsx(PlanCard, { plan: copy.pass, price: priceFor("pass", "monthly", language), yearlyPrice: priceFor("pass", "yearly", language), checkout: { ...payment, product: "pass" }, tone: "dark", badge: copy.passBadge, note: copy.yearlyHint.replace("{percent}", String(passSaving)) })] }), jsx("p", { className: "mt-4 text-sm text-muted", children: copy.vatNote })] }), jsxs("section", { "aria-labelledby": "faq", className: "site-container pb-12", children: [jsx("h2", { id: "faq", className: "text-2xl font-extrabold tracking-tight", children: copy.faqTitle }), jsx("div", { className: "mt-4 divide-y divide-border rounded-xl border border-border bg-surface", children: copy.faq.map((item) => jsxs("details", { className: "group p-4", children: [jsxs("summary", { className: "flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden", children: [item.question, jsx("span", { className: "text-muted group-open:rotate-180", children: jsx(SiteIcon, { name: "chevron" }) })] }), jsx("p", { className: "mt-2 text-sm leading-relaxed text-muted", children: item.answer })] }, item.question)) }), jsx("p", { className: "mt-6", children: jsx("a", { href: pathForRoute(language, { name: "home" }), className: "font-semibold text-accent-text underline underline-offset-4", children: copy.backToLibrary }) })] })] })] });
}
const TONE = {
  plain: { card: "border-border bg-surface", button: "kit-button-outline", muted: "text-muted" },
  brand: {
    card: "border-[var(--site-accent-soft-border)] bg-[var(--site-accent-soft)]",
    button: "kit-button-brand",
    muted: "text-muted"
  },
  dark: {
    card: "border-[#0B1220] bg-[#0B1220] text-white",
    button: "kit-button-studio-dark",
    muted: "text-[#CBD5E1]"
  }
};
function PlanCard({ plan, price, yearlyPrice, href, checkout: checkout2, tone, badge, note }) {
  const styles = TONE[tone];
  return jsxs("article", { className: `flex min-w-0 flex-col rounded-xl border p-5 ${styles.card}`, children: [badge && jsxs("p", { className: "mb-2 inline-flex w-fit items-center gap-1 rounded-md bg-[#0B1220] px-2 py-1 text-xs font-bold text-white", children: [jsx("span", { "aria-hidden": "true", className: "text-[var(--site-accent-on-dark)]", children: "★" }), badge] }), jsx("h3", { className: "text-lg font-extrabold leading-tight", children: plan.name }), jsx("p", { className: `mt-1 text-sm leading-relaxed ${styles.muted}`, children: plan.tagline }), jsxs("p", { className: "mt-4 flex flex-wrap items-baseline gap-x-1", children: [jsx("span", { className: "text-3xl font-extrabold tracking-tight", "data-cycle": "monthly", children: price }), yearlyPrice && jsx("span", { className: "text-3xl font-extrabold tracking-tight", "data-cycle": "yearly", children: yearlyPrice })] }), note && jsx("p", { className: "mt-1 text-xs font-semibold text-accent-text", "data-cycle": "yearly", children: note }), jsx("ul", { className: `mt-4 flex-1 space-y-2 text-sm ${styles.muted}`, children: plan.features.map((feature) => jsxs("li", { className: "flex gap-2", children: [jsx("span", { "aria-hidden": "true", className: "mt-0.5 shrink-0 text-accent-text", children: "✓" }), jsx("span", { children: feature })] }, feature)) }), checkout2 ? jsx(CheckoutButton, { ...checkout2, className: `kit-button mt-5 w-full ${styles.button}` }) : jsx("a", { href, className: `kit-button mt-5 w-full ${styles.button}`, children: plan.cta })] });
}
function FaqContent({ site: site2, language }) {
  const copy = site2.copy[language].faq;
  if (!copy)
    return null;
  const [before, after = ""] = copy.contactBody.split("{email}");
  return jsxs("div", { className: "kit-faq", children: [jsx("section", { className: "bg-[linear-gradient(var(--site-accent-soft),var(--color-bg))]", children: jsxs("div", { className: "site-container pb-6 pt-9 md:pt-14", children: [jsx("h1", { className: "max-w-3xl text-balance text-3xl font-extrabold leading-tight tracking-tight md:text-5xl", children: copy.title }), jsx("p", { className: "mt-3 max-w-2xl text-base text-muted md:text-lg", children: copy.body }), jsx("nav", { "aria-label": copy.title, className: "mt-5 flex flex-wrap gap-2", children: copy.sections.map((section, index) => jsx("a", { href: `#faq-${index + 1}`, className: "rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-semibold", children: section.title }, section.title)) })] }) }), jsxs("div", { className: "site-container pb-12", children: [copy.sections.map((section, index) => jsxs("section", { "aria-labelledby": `faq-${index + 1}`, className: "mt-8", children: [jsx("h2", { id: `faq-${index + 1}`, className: "text-2xl font-extrabold tracking-tight", children: section.title }), jsx("div", { className: "mt-4 divide-y divide-border rounded-xl border border-border bg-surface", children: section.items.map((item) => jsxs("details", { className: "group p-4", children: [jsxs("summary", { className: "flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden", children: [item.question, jsx("span", { className: "text-muted group-open:rotate-180", children: jsx(SiteIcon, { name: "chevron" }) })] }), jsx("p", { className: "mt-2 text-sm leading-relaxed text-muted", children: item.answer })] }, item.question)) })] }, section.title)), jsxs("aside", { className: "mt-10 rounded-2xl border border-[var(--site-accent-soft-border)] bg-[var(--site-accent-soft)] p-6", children: [jsx("h2", { className: "text-xl font-bold", children: copy.contactTitle }), jsxs("p", { className: "mt-1 text-muted", children: [before, jsx("a", { className: "font-semibold text-accent-text underline underline-offset-4", href: `mailto:${site2.contactEmail}`, children: site2.contactEmail }), after] })] })] })] });
}
function FaqPage({ site: site2, language }) {
  return jsx(SiteChrome, { site: site2, language, route: { name: "faq" }, children: jsx(FaqContent, { site: site2, language }) });
}
function NotFoundPage({ site: site2, language }) {
  const copy = site2.copy[language].notFound;
  const nav = site2.copy[language].nav;
  const home = pathForLanguage(language);
  const library = site2.library === "rondo" ? pathForRoute(language, { name: "rondos" }) : home;
  const premium = site2.library || site2.copy[language].pricing ? premiumUrl(site2, language) : void 0;
  const sibling = (site2.id === "rondopedia" ? "https://throwinpedia.com" : "https://rondopedia.com") + home;
  return jsx(SiteChrome, { site: site2, language, route: { name: "notFound" }, children: jsxs("section", { className: "site-container py-10 md:py-16", children: [jsxs("div", { className: "kit-missing", children: [jsxs("div", { children: [jsx("p", { className: "text-sm font-bold uppercase tracking-wide text-accent-text", children: "404" }), jsx("h1", { className: "mt-2 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight md:text-5xl", children: copy.title }), jsx("p", { className: "mt-4 max-w-2xl text-lg text-muted", children: copy.body }), jsxs("form", { action: library, method: "get", role: "search", className: "mt-8 flex max-w-xl flex-col gap-2 sm:flex-row", children: [jsx("label", { htmlFor: "not-found-search", className: "sr-only", children: copy.searchLabel }), jsx("input", { id: "not-found-search", type: "search", name: "q", placeholder: copy.searchPlaceholder, className: "min-h-11 w-full rounded-md border border-border bg-surface px-3 py-2 text-text placeholder:text-muted" }), jsxs("button", { type: "submit", className: "kit-button kit-button-brand shrink-0", children: [jsx(SiteIcon, { name: "search" }), copy.searchButton] })] })] }), jsx(MissingPitch, {})] }), jsx("h2", { className: "mt-10 text-xl font-bold", children: copy.suggestionsTitle }), jsxs("ul", { className: "mt-3 grid gap-3 sm:grid-cols-3", children: [jsx(Suggestion, { href: home, title: copy.suggestionHome, body: nav.home }), jsx(Suggestion, { href: site2.library === "defence" ? home + "#results" : library, title: nav.library, body: site2.copy[language].tagline }), premium && jsx(Suggestion, { href: premium, title: copy.suggestionPremium, body: nav.seePremium })] }), jsx("p", { className: "mt-6 text-sm text-muted", children: jsx("a", { href: sibling, className: "font-semibold text-accent-text underline underline-offset-4", children: copy.suggestionSibling }) })] }) });
}
function Suggestion({ href, title, body }) {
  return jsx("li", { className: "min-w-0", children: jsxs("a", { href, className: "flex h-full flex-col rounded-xl border border-border bg-surface p-4 hover:bg-surface2", children: [jsx("span", { className: "font-bold", children: title }), jsx("span", { className: "mt-1 text-sm text-muted", children: body })] }) });
}
function MissingPitch() {
  return jsxs("svg", { viewBox: "0 0 500 320", "aria-hidden": "true", className: "w-full rounded-3xl", children: [jsx("rect", { width: "500", height: "320", fill: "#27843b" }), [0, 80, 160, 240].map((y) => jsx("rect", { y, width: "500", height: "40", fill: "#2c903f" }, y)), jsxs("g", { fill: "none", stroke: "white", strokeWidth: "2", opacity: ".8", children: [jsx("rect", { x: "24", y: "24", width: "452", height: "272" }), jsx("path", { d: "M250 24v272M24 96h70v128H24M476 96h-70v128h70" }), jsx("circle", { cx: "250", cy: "160", r: "44" }), jsx("path", { d: "M118 160Q195 36 360 112", strokeDasharray: "7 6" })] }), jsx("circle", { cx: "118", cy: "160", r: "13", fill: "var(--color-accent)", stroke: "#0b1220", strokeWidth: "3" }), jsx("circle", { cx: "360", cy: "112", r: "8", fill: "white", stroke: "#0b1220", strokeWidth: "3" }), jsx("text", { x: "44", y: "280", fontSize: "76", fontWeight: "800", fill: "white", children: "404" })] });
}
const accountCopy = {
  en: {
    saved: "Saved",
    plans: "Plans",
    subscription: "Subscription",
    settings: "Settings",
    save: "Save",
    remove: "Remove",
    savePrompt: "Sign in to save this drill.",
    loading: "Loading…",
    error: "Something went wrong. Try again.",
    noSaved: "You haven’t saved any drills yet.",
    noPlans: "You haven’t created any plans yet.",
    noSubscriptions: "You have no subscriptions.",
    portal: "Manage in Stripe",
    export: "Download my data",
    deleteInStudio: "Delete account in TMC Studio",
    free: "Free plan",
    since: "Member since",
    monthly: "Monthly",
    yearly: "Yearly",
    billingDate: "Current period ends",
    accessEnds: "Access ends",
    statuses: {
      active: "Active",
      trialing: "Trial",
      past_due: "Payment overdue",
      canceled: "Canceled",
      incomplete: "Incomplete",
      incomplete_expired: "Expired",
      unpaid: "Unpaid",
      paused: "Paused"
    }
  },
  pl: {
    saved: "Zapisane",
    plans: "Plany",
    subscription: "Subskrypcja",
    settings: "Ustawienia",
    save: "Zapisz",
    remove: "Usuń",
    savePrompt: "Zaloguj się, aby zapisać ćwiczenie.",
    loading: "Wczytywanie…",
    error: "Coś poszło nie tak. Spróbuj ponownie.",
    noSaved: "Nie masz jeszcze zapisanych ćwiczeń.",
    noPlans: "Nie masz jeszcze planów.",
    noSubscriptions: "Nie masz subskrypcji.",
    portal: "Zarządzaj w Stripe",
    export: "Pobierz moje dane",
    deleteInStudio: "Usuń konto w TMC Studio",
    free: "Plan darmowy",
    since: "Konto od",
    monthly: "Co miesiąc",
    yearly: "Co rok",
    billingDate: "Koniec okresu rozliczeniowego",
    accessEnds: "Dostęp do",
    statuses: {
      active: "Aktywna",
      trialing: "Okres próbny",
      past_due: "Zaległa płatność",
      canceled: "Anulowana",
      incomplete: "Niedokończona",
      incomplete_expired: "Wygasła",
      unpaid: "Nieopłacona",
      paused: "Wstrzymana"
    }
  },
  es: {
    saved: "Guardados",
    plans: "Planes",
    subscription: "Suscripción",
    settings: "Configuración",
    save: "Guardar",
    remove: "Quitar",
    savePrompt: "Inicia sesión para guardar el ejercicio.",
    loading: "Cargando…",
    error: "Algo salió mal. Inténtalo de nuevo.",
    noSaved: "Aún no tienes ejercicios guardados.",
    noPlans: "Aún no has creado planes.",
    noSubscriptions: "No tienes suscripciones.",
    portal: "Gestionar en Stripe",
    export: "Descargar mis datos",
    deleteInStudio: "Eliminar cuenta en TMC Studio",
    free: "Plan gratuito",
    since: "Miembro desde",
    monthly: "Mensual",
    yearly: "Anual",
    billingDate: "Fin del período de facturación",
    accessEnds: "Acceso hasta",
    statuses: {
      active: "Activa",
      trialing: "En prueba",
      past_due: "Pago vencido",
      canceled: "Cancelada",
      incomplete: "Incompleta",
      incomplete_expired: "Vencida",
      unpaid: "Impagada",
      paused: "En pausa"
    }
  }
};
const SavedContext = createContext(null);
function useSavedDrills() {
  return useContext(SavedContext);
}
function PlanCounter({ used, allowance }) {
  const { limit, label } = allowance;
  const atLimitMessage = limit !== null && used >= limit ? allowance.atLimitMessage : void 0;
  return jsxs("div", { role: "status", className: "rounded-xl border border-border bg-surface p-4", children: [jsx("p", { className: "text-sm font-bold", children: label }), limit !== null && jsx("meter", { "aria-label": label, min: 0, max: limit, value: Math.min(used, limit), className: "kit-plan-meter mt-2 w-full" }), atLimitMessage && jsx("p", { className: "mt-2 text-sm text-muted", children: atLimitMessage })] });
}
const LANGUAGE_NAMES = {
  en: "English",
  pl: "Polski",
  es: "Español"
};
function SiteHome({ site: site2, language }) {
  const copy = site2.copy[language];
  return jsxs("div", { className: "min-h-screen bg-bg text-text font-sans antialiased", children: [jsx("header", { className: "border-b border-border bg-surface", children: jsxs("div", { className: "mx-auto flex max-w-5xl items-center justify-between px-6 py-4", children: [jsxs("a", { href: pathForLanguage(language), "aria-label": site2.name, className: "flex items-center gap-2.5 text-xl font-extrabold tracking-tight", children: [jsx("img", { src: site2.logoMark, alt: "", width: 32, height: 32, className: "h-8 w-8" }), jsxs("span", { "aria-hidden": "true", children: [site2.wordmark[0], jsx("span", { className: "text-accent-text", children: site2.wordmark[1] })] })] }), jsx("nav", { "aria-label": copy.languageLabel, className: "flex gap-3 text-sm", children: SITE_LANGUAGES.map((code) => jsx("a", { href: pathForLanguage(code), hrefLang: code, lang: code, "aria-current": code === language ? "page" : void 0, className: code === language ? "font-semibold text-text" : "text-muted hover:text-text", children: LANGUAGE_NAMES[code] }, code)) })] }) }), jsxs("main", { children: [jsxs("section", { className: "mx-auto max-w-5xl px-6 pb-12 pt-16", children: [jsx("p", { className: "text-sm font-semibold uppercase tracking-wide text-muted", children: copy.tagline }), jsx("h1", { className: "mt-3 text-4xl font-bold leading-tight sm:text-5xl", children: copy.heroTitle }), jsx("p", { className: "mt-5 max-w-2xl text-lg text-muted", children: copy.heroBody })] }), jsxs("section", { "aria-labelledby": "features", className: "mx-auto max-w-5xl px-6 pb-12", children: [jsx("h2", { id: "features", className: "text-2xl font-semibold", children: copy.featuresTitle }), jsx("ul", { className: "mt-6 grid gap-4 sm:grid-cols-2", children: copy.features.map((feature) => jsxs("li", { className: "rounded-lg border border-border bg-surface p-5", children: [jsx("h3", { className: "font-semibold", children: feature.title }), jsx("p", { className: "mt-2 text-sm text-muted", children: feature.body })] }, feature.title)) })] }), jsx("section", { "aria-labelledby": "status", className: "mx-auto max-w-5xl px-6 pb-12", children: jsxs("div", { className: "rounded-lg border border-border bg-surface2 p-6", children: [jsx("h2", { id: "status", className: "text-xl font-semibold", children: copy.statusTitle }), jsx("p", { className: "mt-2 text-muted", children: copy.statusBody })] }) }), jsx("section", { "aria-label": "TMC Studio", className: "mx-auto max-w-5xl px-6 pb-16", children: jsxs("div", { className: "flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between", children: [jsx("p", { className: "text-text", children: copy.tmcCtaBody }), jsx("a", { href: tmcStudioUrl(site2, language), className: "inline-flex shrink-0 items-center rounded-md kit-button-studio px-4 py-2 font-semibold", children: copy.tmcCtaButton })] }) })] }), jsx("footer", { className: "border-t border-border", children: jsxs("div", { className: "mx-auto flex max-w-5xl flex-col gap-2 px-6 py-6 text-sm text-muted sm:flex-row sm:justify-between", children: [jsx("p", { children: jsx("a", { href: tmcStudioUrl(site2, language), className: "underline hover:text-text", children: copy.footerFamily }) }), jsxs("p", { children: [copy.footerContact, " ", jsx("a", { href: `mailto:${site2.contactEmail}`, className: "underline hover:text-text", children: site2.contactEmail })] })] }) })] });
}
const STORE = "https://tacticsmadeclear.store";
const STUDIO = { name: "TMC Studio", mark: "studio" };
function LoginPage({ site: site2, language, copy }) {
  const { client, ready } = useSiteAuth();
  const [next, setNext] = useState(pathForLanguage(language));
  const [status, setStatus] = useState("idle");
  const disabled = !ready || !client || status === "pending";
  useEffect(() => {
    setNext(safeNext(new URLSearchParams(location.search).get("next"), pathForLanguage(language)));
  }, [language]);
  async function signIn(email) {
    if (!client || status === "pending")
      return;
    setStatus("pending");
    try {
      const fallback = pathForRoute(language, { name: "account" });
      const params = new URLSearchParams(location.search);
      localStorage.setItem(AUTH_RETURN_KEY, safeNext(params.get("next"), fallback));
      const redirectTo = location.origin + pathForRoute(language, { name: "authCallback" });
      const { error } = email ? await client.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, data: { locale: language } } }) : await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
      if (error)
        throw error;
      if (email)
        setStatus("sent");
    } catch {
      setStatus("error");
    }
  }
  function submit(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    if (typeof email === "string")
      void signIn(email.trim());
  }
  const nav = site2.copy[language].nav;
  const terms = `${STORE}${pathForRoute(language, { name: "legal", document: "terms" })}`;
  const privacy = `${STORE}${pathForRoute(language, { name: "legal", document: "privacy" })}`;
  const account = `${STORE}${pathForRoute(language, { name: "account" })}`;
  return jsxs("div", { className: "bg-bg text-text", children: [jsx("header", { className: "border-b border-border bg-surface", children: jsxs("div", { className: "site-container flex min-h-16 items-center justify-between gap-4", children: [jsx(Wordmark, { site: site2, language }), jsx("a", { className: "rounded px-1 py-3 text-sm font-semibold text-muted hover:underline", href: next, children: copy.back })] }) }), jsxs("main", { className: "site-container grid max-w-[934px] items-center gap-10 py-12 md:grid-cols-[1.05fr_1fr]", children: [jsxs("section", { className: "rounded-3xl border border-border bg-surface p-[30px] shadow-[0_20px_40px_-24px_#0b122066]", children: [jsx("h1", { className: "text-[28px] font-extrabold leading-[1.12] tracking-tight", children: copy.title }), jsx("p", { className: "mt-4 leading-relaxed text-muted", children: copy.body }), jsxs("button", { type: "button", disabled, onClick: () => void signIn(), className: "kit-button kit-button-outline mt-3 min-h-[52px] w-full disabled:opacity-70", children: [jsx(GoogleMark, {}), copy.google] }), jsx("p", { className: "my-3 flex items-center gap-3 text-center text-sm text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border", children: copy.divider }), jsxs("form", { onSubmit: submit, className: "grid gap-3", children: [jsx("label", { htmlFor: "login-email", className: "text-sm font-bold", children: copy.email }), jsx("input", { id: "login-email", name: "email", type: "email", autoComplete: "email", required: true, placeholder: copy.emailPlaceholder, className: "min-h-[52px] w-full rounded-xl border border-border bg-surface px-3" }), jsx("button", { type: "submit", disabled, className: "kit-button kit-button-brand min-h-[52px] w-full disabled:opacity-70", children: status === "pending" ? copy.pending : copy.send })] }), status === "sent" && jsx("p", { role: "status", className: "mt-3 text-sm font-semibold text-accent-text", children: copy.emailSent }), status === "error" && jsx("p", { role: "alert", className: "mt-3 text-sm font-semibold text-red-700", children: copy.error }), ready && !client && jsx("p", { role: "status", className: "mt-3 text-sm text-muted", children: copy.unavailable }), jsxs("p", { className: "mt-3 text-sm leading-5 text-muted", children: [copy.finePrint, " ", copy.consent, " ", jsx("a", { className: "underline", href: terms, children: nav.legal[0] }), " ", copy.consentAnd, " ", jsx("a", { className: "underline", href: privacy, children: nav.legal[1] }), "."] })] }), jsxs("aside", { children: [jsx("h2", { className: "text-2xl font-extrabold leading-tight", children: copy.familyTitle }), jsx("ul", { className: "mt-4 grid gap-2.5", children: [...familyLibraries(site2), STUDIO].map(({ name, mark }) => jsxs("li", { className: "flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5", children: [jsx("img", { src: `/auth-marks/${mark}.svg`, alt: "", width: 32, height: 32 }), jsxs("div", { children: [jsx("p", { className: "font-bold leading-tight", children: name }), jsx("p", { className: "text-sm leading-tight text-muted", children: copy.familyDescriptions[mark] })] })] }, name)) }), jsxs("p", { className: "mt-4 text-sm leading-relaxed text-muted", children: [copy.familyNote, " ", jsx("a", { className: "break-words font-bold text-accent-text hover:underline", href: account, children: account.replace(/^https:\/\//, "") }), "."] })] })] }), jsxs("footer", { className: "site-container py-5 text-center text-sm text-muted", children: [copy.company, " · ", jsx("a", { href: terms, className: "hover:underline", children: nav.legal[0] }), " ·", " ", jsx("a", { href: privacy, className: "hover:underline", children: nav.legal[1] }), " ·", " ", jsx("a", { href: `mailto:${site2.contactEmail}`, className: "break-all hover:underline", children: site2.contactEmail })] })] });
}
function GoogleMark() {
  return jsxs("svg", { "aria-hidden": "true", viewBox: "0 0 48 48", width: "18", height: "18", children: [jsx("path", { fill: "#EA4335", d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" }), jsx("path", { fill: "#4285F4", d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.23 5.48-4.74 7.18l7.73 6C44.45 38 46.98 31.85 46.98 24.55Z" }), jsx("path", { fill: "#FBBC05", d: "M10.53 28.59a14.39 14.39 0 0 1 0-9.18l-7.98-6.19a24.05 24.05 0 0 0 0 21.56l7.98-6.19Z" }), jsx("path", { fill: "#34A853", d: "M24 48c6.48 0 11.93-2.13 15.93-5.8l-7.73-6c-2.15 1.45-4.93 2.3-8.2 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" })] });
}
function AuthCallback({ site: site2, copy }) {
  var _a;
  const { client, ready } = useSiteAuth();
  const [failed, setFailed] = useState(false);
  const [next, setNext] = useState("/");
  const exchangeStarted = useRef(false);
  useEffect(() => {
    if (!ready || exchangeStarted.current)
      return;
    exchangeStarted.current = true;
    const complete = async () => {
      const params = new URLSearchParams(location.search);
      const target = safeNext(localStorage.getItem(AUTH_RETURN_KEY) ?? params.get("next"), "/");
      setNext(target);
      const code = params.get("code");
      if (!client || !code)
        throw new Error("Missing PKCE code");
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      if (error)
        throw error;
      const user = data.user;
      (user == null ? void 0 : user.last_sign_in_at) && Math.abs(Date.parse(user.last_sign_in_at) - Date.parse(user.created_at)) < 1e3;
      localStorage.removeItem(AUTH_RETURN_KEY);
      location.replace(target);
    };
    void complete().catch(() => {
      history.replaceState(null, "", location.pathname);
      setFailed(true);
    });
  }, [client, ready]);
  const language = languageFromPath(next);
  const localized = ((_a = site2.login) == null ? void 0 : _a[language]) ?? copy;
  return jsxs("main", { className: "site-container py-12", children: [jsx(Wordmark, { site: site2, language }), jsx("h1", { className: "mt-6 text-2xl font-extrabold", children: localized.callbackTitle }), failed ? jsxs("div", { role: "alert", className: "mt-4 space-y-4", children: [jsx("p", { children: localized.callbackError }), jsx("a", { className: "kit-button kit-button-brand", href: loginPath(language, next), children: site2.copy[language].nav.signIn })] }) : jsx("p", { role: "status", className: "mt-4", children: localized.pending })] });
}
function useLibraryIndex(language, retry) {
  const [state, setState] = useState({ status: "loading" });
  useEffect(() => {
    const abort = new AbortController();
    fetch(`/data/index.${language}.json`, { signal: abort.signal }).then(async (response) => {
      if (!response.ok)
        throw new Error("Could not load the library index.");
      const index = await response.json();
      if (!Array.isArray(index.drills) || !index.labels)
        throw new Error("Invalid library index.");
      if (!abort.signal.aborted)
        setState({ status: "ready", index });
    }).catch(() => {
      if (!abort.signal.aborted)
        setState({ status: "error" });
    });
    return () => abort.abort();
  }, [language, retry]);
  return state;
}
const planCopy = {
  en: {
    newPlan: "New training plan",
    title: "Plan name",
    date: "Date",
    group: "Group",
    goal: "Training goal",
    noGoal: "Select a goal",
    timeline: "Training sequence",
    addDrill: "Add a rondo",
    matching: "Match the goal",
    custom: "Custom block",
    addCustom: "Add custom block",
    add: "Add",
    inPlan: "In plan",
    noMatches: "No matching rondos.",
    pickGoal: "Choose a training goal first.",
    earlier: "Move up",
    later: "Move down",
    less: "One minute less",
    more: "One minute more",
    minutes: "Minutes",
    save: "Save plan",
    saving: "Saving…",
    saved: "Plan saved",
    unsaved: "Unsaved changes",
    unavailable: "Unavailable rondo",
    limit: "Your Free account has reached the limit of 3 plans in this library.",
    changed: "This plan has changed. Reload it to see the latest version.",
    count: (used) => `${used} of 3 plans`,
    unlimited: (used) => `${used} plans · Premium`,
    search: "Browse the library",
    openCard: "Rondo card",
    toPlan: "Add to plan",
    openInStudio: "Open in TMC Studio",
    delete: "Delete plan",
    confirm: "Permanently delete this plan?",
    close: "Back to plans"
  },
  pl: {
    newPlan: "Nowy plan treningu",
    title: "Nazwa planu",
    date: "Data",
    group: "Grupa",
    goal: "Cel treningu",
    noGoal: "Wybierz cel",
    timeline: "Przebieg treningu",
    addDrill: "Dodaj rondo",
    matching: "Pasują do celu",
    custom: "Własny blok",
    addCustom: "Dodaj własny blok",
    add: "Dodaj",
    inPlan: "W planie",
    noMatches: "Nie ma pasujących rond.",
    pickGoal: "Najpierw wybierz cel treningu.",
    earlier: "Przesuń w górę",
    later: "Przesuń w dół",
    less: "Minuta mniej",
    more: "Minuta więcej",
    minutes: "Minuty",
    save: "Zapisz plan",
    saving: "Zapisywanie…",
    saved: "Plan zapisany",
    unsaved: "Niezapisane zmiany",
    unavailable: "Rondo niedostępne",
    limit: "Darmowe konto ma limit 3 planów w tej bibliotece.",
    changed: "Plan się zmienił. Odśwież stronę, aby wczytać najnowszą wersję.",
    count: (used) => `${used} z 3 planów`,
    unlimited: (used) => `${used} planów · Premium`,
    search: "Szukaj w całej bibliotece",
    openCard: "Karta ronda",
    toPlan: "Do planu",
    openInStudio: "Otwórz w TMC Studio",
    delete: "Usuń plan",
    confirm: "Usunąć ten plan na stałe?",
    close: "Wróć do planów"
  },
  es: {
    newPlan: "Nuevo plan de entrenamiento",
    title: "Nombre del plan",
    date: "Fecha",
    group: "Grupo",
    goal: "Objetivo",
    noGoal: "Elige un objetivo",
    timeline: "Secuencia de entrenamiento",
    addDrill: "Añadir un rondo",
    matching: "Según el objetivo",
    custom: "Bloque propio",
    addCustom: "Añadir bloque propio",
    add: "Añadir",
    inPlan: "En el plan",
    noMatches: "No hay rondos que coincidan.",
    pickGoal: "Primero elige un objetivo.",
    earlier: "Mover arriba",
    later: "Mover abajo",
    less: "Un minuto menos",
    more: "Un minuto más",
    minutes: "Minutos",
    save: "Guardar plan",
    saving: "Guardando…",
    saved: "Plan guardado",
    unsaved: "Cambios sin guardar",
    unavailable: "Rondo no disponible",
    limit: "La cuenta gratuita permite hasta 3 planes en esta biblioteca.",
    changed: "El plan ha cambiado. Recarga para ver la última versión.",
    count: (used) => `${used} de 3 planes`,
    unlimited: (used) => `${used} planes · Premium`,
    search: "Explorar la biblioteca",
    openCard: "Ficha del rondo",
    toPlan: "Añadir al plan",
    openInStudio: "Abrir en TMC Studio",
    delete: "Eliminar plan",
    confirm: "¿Eliminar este plan definitivamente?",
    close: "Volver a los planes"
  }
};
const defencePlanCopy = {
  en: { addDrill: "Add a drill", noMatches: "No matching drills.", unavailable: "Unavailable drill", openCard: "Drill card" },
  pl: { addDrill: "Dodaj ćwiczenie", noMatches: "Nie ma pasujących ćwiczeń.", unavailable: "Ćwiczenie niedostępne", openCard: "Karta ćwiczenia" },
  es: { addDrill: "Añadir un ejercicio", noMatches: "No hay ejercicios que coincidan.", unavailable: "Ejercicio no disponible", openCard: "Ficha del ejercicio" }
};
function planCopyFor(library, language) {
  return library === "defence" ? { ...planCopy[language], ...defencePlanCopy[language] } : planCopy[language];
}
const matchCopy = {
  pl: { replace: "Zastąpić schemat w tej strefie?", title: "Plan autów na mecz", opponent: "Rywal", notes: "Jak rywal broni przy aucie?", zones: "Po jednym schemacie na strefę", conflict: "Ten sygnał występuje w kilku strefach.", sheet: "Ściąga sygnałów dla drużyny", practice: "Przećwicz w tygodniu", choose: "Wybierz schemat", empty: "Wybierz schematy, aby zobaczyć ćwiczenia.", several: "Wiele stref", hint: "Wskazówka dla drużyny" },
  en: { replace: "Replace the routine in this zone?", title: "Match throw-in plan", opponent: "Opponent", notes: "How do they defend throw-ins?", zones: "One routine per zone", conflict: "This signal is used in multiple zones.", sheet: "Team signal sheet", practice: "Practise this week", choose: "Choose a routine", empty: "Choose routines to see practice ideas.", several: "Several zones", hint: "Team cue" },
  es: { replace: "¿Sustituir la jugada de esta zona?", title: "Plan de saques de banda", opponent: "Rival", notes: "¿Cómo defiende los saques de banda?", zones: "Una jugada por zona", conflict: "Esta señal se usa en varias zonas.", sheet: "Señales del equipo", practice: "Entrena esta semana", choose: "Elige una jugada", empty: "Elige jugadas para ver los ejercicios.", several: "Varias zonas", hint: "Indicación para el equipo" }
};
const guestPlanCopy = {
  pl: {
    rondo: { title: "Plan treningu", intro: "Ułóż ronda w kolejności i ustaw czas każdego ćwiczenia.", print: "Wydrukuj przebieg treningu na A4." },
    throwin: { title: "Plan na mecz", intro: "Wybierz po jednym schemacie autu na każdą strefę boiska i ustal sygnały dla drużyny.", print: "Wydrukuj ściągę z sygnałami na A4." },
    defence: { title: "Plan treningu", intro: "Ułóż ćwiczenia obronne w kolejności i ustaw czas każdego z nich.", print: "Wydrukuj przebieg treningu na A4." },
    save: "Zapisz do 3 planów na darmowym koncie.",
    export: "Wyeksportuj plan do TMC Studio.",
    signUp: "Załóż darmowe konto"
  },
  en: {
    rondo: { title: "Training plan", intro: "Put your rondos in order and set the time for each drill.", print: "Print your training schedule on A4 paper." },
    throwin: { title: "Match plan", intro: "Pick one throw-in routine for each zone of the pitch and agree on signals with your team.", print: "Print an A4 signal sheet for your team." },
    defence: { title: "Training plan", intro: "Put your defending drills in order and set the time for each one.", print: "Print your training schedule on A4 paper." },
    save: "Save up to 3 plans with a free account.",
    export: "Export your plan to TMC Studio.",
    signUp: "Create a free account"
  },
  es: {
    rondo: { title: "Plan de entrenamiento", intro: "Ordena los rondos y define la duración de cada ejercicio.", print: "Imprime la sesión en una hoja A4." },
    throwin: { title: "Plan de partido", intro: "Elige una jugada de saque de banda por zona del campo y acuerda las señales con tu equipo.", print: "Imprime las señales del equipo en una hoja A4." },
    defence: { title: "Plan de entrenamiento", intro: "Ordena los ejercicios defensivos y define la duración de cada uno.", print: "Imprime la sesión en una hoja A4." },
    save: "Guarda hasta 3 planes con una cuenta gratuita.",
    export: "Exporta tu plan a TMC Studio.",
    signUp: "Crear una cuenta gratis"
  }
};
const printCopy = {
  en: {
    card: "A4 drill preview",
    plan: "A4 plan preview",
    back: "Back",
    color: "Color",
    economy: "Economy",
    mode: "Print mode",
    pdf: "Download PDF",
    print: "Print",
    notes: "Coach’s notes",
    page: "Page 1 of 1",
    scan: "Scan to open the drill",
    scanPlan: "Scan to open the plan",
    diagram: "Drill diagram",
    players: "Players",
    area: "Area",
    duration: "Time",
    equipment: "Equipment",
    age: "Age",
    rules: "Description and rules",
    points: "Coaching points",
    mistakes: "Common mistakes",
    progress: "Progressions",
    easier: "Easier",
    harder: "Harder",
    steps: "Step by step",
    roles: "Roles",
    setup: "Setup",
    signal: "Signal",
    safety: "Cover",
    variants: "Variations",
    practice: "Practice",
    premium: "A Premium subscription is required to print this drill."
  },
  pl: {
    card: "Podgląd karty A4",
    plan: "Podgląd planu A4",
    back: "Wróć",
    color: "Kolor",
    economy: "Oszczędny",
    mode: "Tryb druku",
    pdf: "Pobierz PDF",
    print: "Drukuj",
    notes: "Notatki trenera · Data · Grupa",
    page: "Strona 1 z 1",
    scan: "Zeskanuj, żeby otworzyć ćwiczenie",
    scanPlan: "Zeskanuj, żeby otworzyć plan",
    diagram: "Diagram ćwiczenia",
    players: "Zawodnicy",
    area: "Pole",
    duration: "Czas",
    equipment: "Sprzęt",
    age: "Wiek",
    rules: "Opis i zasady",
    points: "Punkty coachingowe",
    mistakes: "Typowe błędy",
    progress: "Progresja",
    easier: "Łatwiej",
    harder: "Trudniej",
    steps: "Przebieg krok po kroku",
    roles: "Role",
    setup: "Ustawienie",
    signal: "Sygnał",
    safety: "Zabezpieczenie",
    variants: "Warianty",
    practice: "Ćwiczenie treningowe",
    premium: "Do wydruku tego ćwiczenia potrzebna jest subskrypcja Premium."
  },
  es: {
    card: "Vista previa de ficha A4",
    plan: "Vista previa de plan A4",
    back: "Volver",
    color: "Color",
    economy: "Económico",
    mode: "Modo de impresión",
    pdf: "Descargar PDF",
    print: "Imprimir",
    notes: "Notas del entrenador",
    page: "Página 1 de 1",
    scan: "Escanea para abrir el ejercicio",
    scanPlan: "Escanea para abrir el plan",
    diagram: "Diagrama del ejercicio",
    players: "Jugadores",
    area: "Espacio",
    duration: "Tiempo",
    equipment: "Material",
    age: "Edad",
    rules: "Descripción y reglas",
    points: "Puntos clave",
    mistakes: "Errores comunes",
    progress: "Progresiones",
    easier: "Más fácil",
    harder: "Más difícil",
    steps: "Paso a paso",
    roles: "Funciones",
    setup: "Colocación",
    signal: "Señal",
    safety: "Cobertura",
    variants: "Variantes",
    practice: "Cómo entrenarlo",
    premium: "Necesitas una suscripción Premium para imprimir este ejercicio."
  }
};
async function readPrintDrill(client, drill, language, library, signal) {
  var _a;
  const [translation, content, asset] = await Promise.all([
    client.from("drill_translations").select("equipment,duration_note").eq("drill_id", drill.id).eq("locale", language).abortSignal(signal).maybeSingle(),
    client.from("drill_contents").select("description,setup,steps,roles,signal,coaching_points,mistakes,easier,harder,variants,safety,practice").eq("drill_id", drill.id).eq("locale", language).abortSignal(signal).maybeSingle(),
    client.from("drill_assets").select("board_document").eq("drill_id", drill.id).abortSignal(signal).maybeSingle()
  ]);
  if (translation.error || content.error || asset.error)
    throw translation.error ?? content.error ?? asset.error;
  if (!translation.data || !content.data)
    return null;
  let diagrams = null;
  if ((_a = asset.data) == null ? void 0 : _a.board_document) {
    const [{ renderBoardSvg }, { validateBoardDocument }] = await Promise.all([import("./assets/dist-SUQhhQy_.js"), import("./assets/dist-Sg-qu3VB.js")]);
    const document2 = asset.data.board_document;
    if (validateBoardDocument(document2).ok) {
      const url = (economy) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderBoardSvg(document2, { library, economy }))}`;
      diagrams = { color: url(false), economy: url(true) };
    }
  }
  return { ...translation.data, ...content.data, diagrams };
}
async function printQr(url) {
  const { toDataURL } = await import("./assets/index-DEPYZSMd.js").then((n) => n.i);
  return toDataURL(url, { width: 256, errorCorrectionLevel: "M" });
}
async function readTrainingPlan(client, id, signal, library = "rondo") {
  const { data: plan, error } = await client.from("training_plans").select("id,updated_at,name,plan_date,age_group,goal,notes,opponent").eq("id", id).eq("library", library).abortSignal(signal).single();
  if (error)
    throw error;
  const items = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error: itemError } = await client.from("training_plan_items").select("id,drill_id,minutes,custom_title,notes,zone,signal").eq("plan_id", id).order("position").range(offset, offset + 499).abortSignal(signal);
    if (itemError)
      throw itemError;
    items.push(...data);
    if (data.length < 500)
      break;
  }
  return { ...plan, items };
}
async function saveTrainingPlan(client, plan, library = "rondo") {
  const match = library === "throwin";
  const { data, error } = await client.rpc(match ? "save_match_plan" : "save_training_plan", {
    p_id: plan.id,
    p_expected_updated_at: plan.updated_at,
    p_name: plan.name,
    p_date: plan.plan_date,
    p_items: plan.items,
    ...match ? { p_opponent: plan.opponent ?? null, p_notes: plan.notes ?? null } : { p_group: plan.age_group, p_goal: plan.goal, ...library === "rondo" ? {} : { p_library: library } }
  });
  if (error)
    throw error;
  if (!plan.id)
    ;
  return { id: data.id, updated_at: data.updated_at };
}
function movePlanItem(items, from, to) {
  if (from === to || from < 0 || from >= items.length || to < 0 || to >= items.length)
    return items;
  const reordered = [...items];
  const [item] = reordered.splice(from, 1);
  reordered.splice(to, 0, item);
  return reordered;
}
const zones = ["ultra_low", "low", "middle", "high", "several"];
function assignZone(items, zone, item) {
  const next = items.filter((i) => i.zone !== zone);
  if (item)
    next.push({ ...item, minutes: null, zone, signal: null });
  return next.sort((a, b) => zones.indexOf(a.zone) - zones.indexOf(b.zone));
}
function signalConflict(items, item) {
  const key = (i) => {
    var _a;
    return (_a = i.signal) == null ? void 0 : _a.trim().toLowerCase().replace(/\s+/g, " ");
  };
  return Boolean(key(item) && items.some((i) => i.zone !== item.zone && key(i) === key(item)));
}
function newItem(drill) {
  return {
    id: crypto.randomUUID(),
    drill_id: (drill == null ? void 0 : drill.id) ?? null,
    minutes: 10,
    custom_title: drill ? Array.from(drill.title).slice(0, 120).join("") : null,
    notes: null
  };
}
function PrintPage({ site: site2, language, route }) {
  const { ready, session } = useSiteAuth();
  const common = accountCopy[language];
  const copy = printCopy[language];
  const title = route.name === "print" ? copy.card : copy.plan;
  return jsx("main", { className: "print-a4-view", children: ready && session ? jsx(PrintWorkspace, { site: site2, language, route }, session.user.id) : jsxs("section", { className: "site-container py-8", children: [jsx(Wordmark, { site: site2, language }), jsx("h1", { className: "mt-4 text-2xl font-extrabold", children: title }), ready ? jsx("a", { href: loginPath(language, pathForRoute(language, route)), className: "kit-button kit-button-brand mt-4", children: site2.copy[language].nav.signIn }) : jsx("p", { role: "status", children: common.loading })] }) });
}
function PrintWorkspace({ site: site2, language, route }) {
  const { client } = useSiteAuth();
  const index = useLibraryIndex(language, 0);
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("color");
  const [qr, setQr] = useState(null);
  const library = site2.library;
  const common = accountCopy[language];
  const copy = printCopy[language];
  const drillCode = route.name === "print" ? route.code.toUpperCase() : null;
  const planId = route.name === "printPlan" ? route.id : null;
  const found = index.status === "ready" && drillCode ? index.index.drills.find(({ code }) => code === drillCode) : void 0;
  const backRoute = planId ? planRoute(library, planId) : found ? drillRoute(library, found.slug) : { name: "home" };
  const backPath = pathForRoute(language, backRoute);
  const destination = `https://${site2.domain}${backPath}`;
  useEffect(() => {
    if (!client || index.status !== "ready")
      return;
    if (!planId && !found) {
      setError(site2.copy[language].notFound.title);
      return;
    }
    const abort = new AbortController();
    const db = client;
    async function read() {
      if (planId) {
        const plan = await readTrainingPlan(db, planId, abort.signal, library);
        if (!abort.signal.aborted)
          setRecord({ kind: "plan", plan });
      } else if (found) {
        const content = await readPrintDrill(db, found, language, library, abort.signal);
        if (abort.signal.aborted)
          return;
        if (content)
          setRecord({ kind: "drill", drill: found, content });
        else
          setError(found.access === "premium" ? copy.premium : site2.copy[language].notFound.title);
      }
    }
    void read().catch(() => {
      if (!abort.signal.aborted)
        setError(common.error);
    });
    return () => abort.abort();
  }, [client, common.error, copy.premium, found, index.status, language, library, planId, site2]);
  useEffect(() => {
    if (!record)
      return;
    let active = true;
    void printQr(destination).then((image) => {
      if (active)
        setQr(image);
    }).catch(() => {
      if (active)
        setError(common.error);
    });
    return () => {
      active = false;
    };
  }, [common.error, destination, record]);
  const title = route.name === "print" ? copy.card : copy.plan;
  const message = index.status === "error" ? common.error : error;
  return jsxs(Fragment, { children: [jsx("header", { className: "print-a4-toolbar", children: jsxs("div", { className: "site-container flex flex-wrap items-center gap-2 py-2", children: [jsx("a", { className: "kit-button kit-button-outline", href: backPath, children: copy.back }), jsx("h1", { className: "mr-auto text-base font-extrabold", children: title }), jsx("div", { role: "group", "aria-label": copy.mode, className: "flex items-center rounded-xl bg-surface2 p-1", children: ["color", "economy"].map((value) => jsx("button", { type: "button", "aria-pressed": mode === value, className: "kit-button min-h-9 px-2 aria-pressed:bg-surface", onClick: () => setMode(value), children: copy[value] }, value)) }), jsx("button", { type: "button", className: "kit-button kit-button-outline disabled:opacity-50", disabled: !qr || Boolean(message), onClick: () => window.print(), children: copy.pdf }), jsx("button", { type: "button", className: "kit-button kit-button-brand disabled:opacity-50", disabled: !qr || Boolean(message), onClick: () => window.print(), children: copy.print })] }) }), message ? jsx("p", { className: "site-container py-8", role: "alert", children: message }) : record && qr && index.status === "ready" ? jsx(PrintPaper, { site: site2, language, mode, qr, destination, record, index: index.index }) : jsx("p", { className: "site-container py-8", role: "status", children: common.loading })] });
}
function PrintPaper({ site: site2, language, mode, qr, destination, record, index }) {
  const stage = useRef(null);
  const frame = useRef(null);
  const content = useRef(null);
  const paper = useRef(null);
  const copy = printCopy[language];
  useEffect(() => {
    const stageNode = stage.current;
    const paperNode = paper.current;
    const frameNode = frame.current;
    const contentNode = content.current;
    function measure() {
      const scale = Math.min(1, stageNode.clientWidth / paperNode.offsetWidth);
      const fit = Math.min(1, frameNode.clientHeight / Math.max(1, contentNode.scrollHeight));
      stageNode.style.setProperty("--a4-preview-scale", String(scale));
      stageNode.style.setProperty("--a4-content-scale", String(fit));
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stageNode);
    observer.observe(frameNode);
    observer.observe(contentNode);
    addEventListener("beforeprint", measure);
    return () => {
      observer.disconnect();
      removeEventListener("beforeprint", measure);
    };
  }, []);
  const isDrill = record.kind === "drill";
  return jsx("div", { ref: stage, className: "print-a4-stage", children: jsx("article", { ref: paper, className: "print-a4-paper", "data-mode": mode, children: jsx("div", { ref: frame, className: "print-a4-frame", children: jsxs("div", { ref: content, className: "print-a4-content", children: [jsxs("header", { className: "print-a4-letterhead", children: [jsx(Wordmark, { site: site2, language }), jsxs("p", { children: [isDrill && record.drill.code + " · ", site2.domain, jsx("br", {}), copy.page] })] }), isDrill ? jsx(DrillSheet, { library: site2.library, language, mode, drill: record.drill, content: record.content, labels: index.labels }) : jsx(PlanSheet, { library: site2.library, language, plan: record.plan, index }), jsx("section", { className: "print-a4-notes", children: jsx("h3", { children: copy.notes }) }), jsxs("footer", { className: "print-a4-qr", children: [jsx("img", { src: qr, width: 66, height: 66, alt: "" }), jsxs("div", { children: [jsx("strong", { children: isDrill ? copy.scan : copy.scanPlan }), jsx("br", {}), jsx("a", { href: destination, children: destination.replace(/^https:\/\//, "") }), isDrill && jsxs(Fragment, { children: [jsx("br", {}), site2.copy[language].nav.studioTitle] })] })] })] }) }) }) });
}
function DrillSheet({ library, language, mode, drill, content, labels }) {
  var _a, _b, _c, _d, _e;
  const copy = printCopy[language];
  const lists = libraryLists(library);
  const goal = (_a = labels[lists.goals]) == null ? void 0 : _a[drill.goal];
  const type = (_b = labels[lists.types]) == null ? void 0 : _b[drill.type];
  const chips = [drill.format, drill.zone && ((_c = labels.zone) == null ? void 0 : _c[drill.zone]), drill.phase && ((_d = labels.defence_phase) == null ? void 0 : _d[drill.phase]), type, goal].filter(Boolean);
  const facts = [
    [copy.players, drill.players && String(drill.players)],
    [copy.area, drill.area],
    [copy.duration, content.duration_note],
    [copy.equipment, content.equipment],
    [copy.age, drill.ages.map((age) => {
      var _a2;
      return ((_a2 = labels.age) == null ? void 0 : _a2[age]) ?? age;
    }).join(", ")],
    [copy.safety, content.safety]
  ];
  const image = ((_e = content.diagrams) == null ? void 0 : _e[mode]) ?? (mode === "color" ? drill.thumbnail : null);
  return jsxs(Fragment, { children: [jsx("div", { className: "print-a4-chips", children: chips.map((chip, position) => jsx("span", { children: chip }, position)) }), jsx("h2", { children: drill.title }), jsxs("div", { className: `print-a4-drill-layout ${image ? "print-a4-with-diagram" : ""}`, children: [image && jsx("img", { className: "print-a4-diagram", src: image, alt: copy.diagram }), jsxs("div", { children: [content.signal && jsxs("div", { className: "print-a4-signal", children: [jsx("h3", { children: copy.signal }), jsx("p", { children: content.signal })] }), jsx("dl", { className: "print-a4-facts", children: facts.map(([label, value]) => value ? jsxs("div", { children: [jsx("dt", { children: label }), jsx("dd", { children: value })] }, label) : null) })] })] }), jsxs("section", { className: "print-a4-section", children: [jsx("h3", { children: copy.rules }), jsx("p", { children: content.description })] }), content.steps.length > 0 && jsxs("section", { className: "print-a4-section", children: [jsx("h3", { children: copy.steps }), jsx("ol", { className: "print-a4-steps", children: content.steps.map((step, index) => jsxs("li", { children: [jsx("span", { children: step.n }), jsx("p", { children: step.body })] }, index)) })] }), jsxs("div", { className: "print-a4-panels", children: [content.setup && jsx(PrintPanel, { title: copy.setup, children: jsx("p", { children: content.setup }) }), content.roles.length > 0 && jsx(PrintPanel, { title: copy.roles, children: jsx("ul", { children: content.roles.map((role, index) => jsxs("li", { children: [role.no, " · ", role.task] }, index)) }) }), content.coaching_points.length > 0 && jsx(PrintPanel, { title: copy.points, children: jsx(TextList, { items: content.coaching_points }) }), content.mistakes.length > 0 && jsx(PrintPanel, { title: copy.mistakes, children: jsx(TextList, { items: content.mistakes }) }), (content.easier.length > 0 || content.harder.length > 0) && jsxs(PrintPanel, { title: copy.progress, children: [content.easier.length > 0 && jsxs("p", { children: [jsx("strong", { children: copy.easier }), " · ", content.easier.join(" · ")] }), content.harder.length > 0 && jsxs("p", { children: [jsx("strong", { children: copy.harder }), " · ", content.harder.join(" · ")] })] }), content.variants.length > 0 && jsx(PrintPanel, { title: copy.variants, children: jsx(TextList, { items: content.variants }) }), content.practice && jsx(PrintPanel, { title: copy.practice, children: jsx("p", { children: content.practice }) })] })] });
}
function PlanSheet({ library, language, plan, index }) {
  var _a;
  const copy = planCopyFor(library, language);
  const print = printCopy[language];
  const total = plan.items.reduce((sum, item) => sum + (item.minutes ?? 0), 0);
  const drills = new Map(index.drills.map((drill) => [drill.id, drill]));
  const goal = plan.goal ? (_a = index.labels[libraryLists(library).goals]) == null ? void 0 : _a[plan.goal] : null;
  const facts = [
    plan.plan_date && new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(plan.plan_date)),
    plan.age_group,
    plan.opponent,
    goal,
    total > 0 ? `${total} min` : null
  ].filter(Boolean);
  return jsxs("section", { className: "print-a4-plan", children: [jsx("h2", { children: plan.name }), facts.length > 0 && jsx("p", { className: "print-a4-plan-facts", children: facts.join(" · ") }), jsx("ol", { children: plan.items.map((item, position) => {
    var _a2;
    const drill = item.drill_id ? drills.get(item.drill_id) : void 0;
    const title = (drill == null ? void 0 : drill.title) ?? item.custom_title ?? copy.unavailable;
    return jsxs("li", { children: [jsx("span", { className: "print-a4-position", children: position + 1 }), jsxs("div", { children: [jsx("strong", { children: title }), item.zone && jsx("p", { children: ((_a2 = index.labels.zone) == null ? void 0 : _a2[item.zone]) ?? item.zone }), item.signal && jsxs("p", { children: [print.signal, " · ", item.signal] }), item.notes && jsx("p", { children: item.notes })] }), item.minutes && jsxs("span", { children: [item.minutes, " min"] })] }, item.id);
  }) }), plan.notes && jsx("p", { className: "print-a4-plan-facts", children: plan.notes })] });
}
function TextList({ items }) {
  return jsx("ul", { children: items.map((item, index) => jsx("li", { children: item }, index)) });
}
function PrintPanel({ title, children }) {
  return jsxs("section", { children: [jsx("h3", { children: title }), children] });
}
const DEFAULT_PITCH_CONFIG = {
  width: 1050,
  // Standard pitch ratio (105m x 68m scaled)
  height: 680,
  padding: 40,
  gridSize: 10
};
const HALF_BOARD_DEPTH_M = 64;
const PENALTY_BOARD_DEPTH_M = 43;
const DEFAULT_TEAM_SETTINGS = {
  // Goalkeeper colors are deliberately distinct from every team's outfield
  // color (and from each other) so the GK always stands out on the pitch.
  home: { name: "Team 1", primaryColor: "#ef4444", secondaryColor: "#ffffff", goalkeeperColor: "#fbbf24" },
  // red outfield → amber/yellow GK
  away: { name: "Team 2", primaryColor: "#3b82f6", secondaryColor: "#ffffff", goalkeeperColor: "#f97316" },
  // blue outfield → orange GK
  team3: { name: "Team 3", primaryColor: "#22c55e", secondaryColor: "#ffffff", goalkeeperColor: "#ec4899" },
  // green outfield → pink GK
  team4: { name: "Team 4", primaryColor: "#f97316", secondaryColor: "#ffffff", goalkeeperColor: "#06b6d4" }
  // orange outfield → cyan GK
};
function getPitchDimensions(orientation, view = "full") {
  const metresToPx = DEFAULT_PITCH_CONFIG.width / 105;
  const fullWidthPx = DEFAULT_PITCH_CONFIG.height;
  const halfLengthPx = HALF_BOARD_DEPTH_M * metresToPx;
  const penaltyDepthPx = PENALTY_BOARD_DEPTH_M * metresToPx;
  if (view === "half") {
    return orientation === "portrait" ? {
      width: fullWidthPx,
      height: halfLengthPx,
      padding: DEFAULT_PITCH_CONFIG.padding,
      gridSize: DEFAULT_PITCH_CONFIG.gridSize
    } : {
      width: halfLengthPx,
      height: fullWidthPx,
      padding: DEFAULT_PITCH_CONFIG.padding,
      gridSize: DEFAULT_PITCH_CONFIG.gridSize
    };
  }
  if (view === "penalty-area") {
    return orientation === "portrait" ? {
      width: fullWidthPx,
      height: penaltyDepthPx,
      padding: DEFAULT_PITCH_CONFIG.padding,
      gridSize: DEFAULT_PITCH_CONFIG.gridSize
    } : {
      width: penaltyDepthPx,
      height: fullWidthPx,
      padding: DEFAULT_PITCH_CONFIG.padding,
      gridSize: DEFAULT_PITCH_CONFIG.gridSize
    };
  }
  if (orientation === "portrait") {
    return {
      width: DEFAULT_PITCH_CONFIG.height,
      // Swap width and height
      height: DEFAULT_PITCH_CONFIG.width,
      padding: DEFAULT_PITCH_CONFIG.padding,
      gridSize: DEFAULT_PITCH_CONFIG.gridSize
    };
  }
  return DEFAULT_PITCH_CONFIG;
}
const DEFAULT_LINE_SETTINGS = {
  showOutline: true,
  showCenterLine: true,
  showCenterCircle: true,
  showPenaltyAreas: true,
  showGoalAreas: true,
  showCornerArcs: true,
  showPenaltySpots: true,
  showGoals: true
};
const PITCH_THEMES = {
  grass: {
    primaryColor: "#2d8a3e",
    stripeColor: "#268735",
    lineColor: "rgba(255, 255, 255, 0.85)",
    showStripes: true,
    orientation: "landscape",
    view: "full",
    lines: DEFAULT_LINE_SETTINGS
  },
  indoor: {
    primaryColor: "#c4a35a",
    stripeColor: "#b8974d",
    lineColor: "rgba(255, 255, 255, 0.9)",
    showStripes: false,
    orientation: "landscape",
    view: "full",
    lines: DEFAULT_LINE_SETTINGS
  },
  chalk: {
    primaryColor: "#3b5249",
    stripeColor: "#334944",
    lineColor: "rgba(255, 255, 255, 0.95)",
    showStripes: true,
    orientation: "landscape",
    view: "full",
    lines: DEFAULT_LINE_SETTINGS
  },
  futsal: {
    primaryColor: "#2563eb",
    stripeColor: "#1d4ed8",
    lineColor: "rgba(255, 255, 255, 0.9)",
    showStripes: false,
    orientation: "landscape",
    view: "full",
    lines: DEFAULT_LINE_SETTINGS
  },
  custom: {
    primaryColor: "#2d8a3e",
    stripeColor: "#268735",
    lineColor: "rgba(255, 255, 255, 0.85)",
    showStripes: true,
    orientation: "landscape",
    view: "full",
    lines: DEFAULT_LINE_SETTINGS
  }
};
const DEFAULT_PITCH_SETTINGS = {
  theme: "grass",
  ...PITCH_THEMES.grass
};
const PLAIN_PITCH_LINES = {
  showOutline: false,
  showCenterLine: false,
  showCenterCircle: false,
  showPenaltyAreas: false,
  showGoalAreas: false,
  showCornerArcs: false,
  showPenaltySpots: false,
  showGoals: false
};
function isPlainPitchLines(lines) {
  return Object.values(lines).every((visible) => visible === false);
}
const PITCH_BOARDS = [
  { id: "full", labelKey: "pitchPanel.boardFull", view: "full", orientation: "landscape", projection: "flat" },
  { id: "half-2d", labelKey: "pitchPanel.boardHalf2d", view: "half", orientation: "portrait", projection: "flat" },
  { id: "penalty-2d", labelKey: "pitchPanel.boardPenalty2d", view: "penalty-area", orientation: "portrait", projection: "flat" },
  { id: "plain", labelKey: "pitchPanel.boardPlain", view: "plain", orientation: "landscape", projection: "flat", lines: PLAIN_PITCH_LINES }
];
const DEFAULT_PITCH_BOARD_ID = "full";
function getPitchBoardId(settings) {
  if (settings.view === "plain")
    return "plain";
  if (settings.view === "half")
    return "half-2d";
  if (settings.view === "penalty-area")
    return "penalty-2d";
  if (settings.lines && isPlainPitchLines(settings.lines))
    return "plain";
  return "full";
}
const DEFAULT_PLAYER_ORIENTATION_SETTINGS = {
  enabled: false,
  showArms: false,
  showVision: false,
  zoomThreshold: 40
};
const DEFAULT_ARROW_DEFAULTS = {
  strokeWidth: { pass: 4, run: 3, shoot: 5, dribble: 4 },
  color: { pass: "#1a1a1a", run: "#f97316", shoot: "#ef4444", dribble: "#1d4ed8" },
  startHead: "none",
  endHead: "arrow"
};
const DEFAULT_ZONE_DEFAULTS = {
  borderStyle: "none",
  borderWidth: 3,
  showCorners: false,
  fillColor: "#ef4444",
  opacity: 0.25
};
const DEFAULT_BALL_DEFAULTS = {
  color: "#ffffff",
  strokeColor: "#1a1a1a",
  strokeWidth: 2,
  radius: 12
};
const DEFAULT_TEXT_DEFAULTS = {
  fontSize: 22,
  fontFamily: "Inter",
  color: "#ffffff",
  backgroundColor: "#ef4444",
  bold: false,
  italic: false,
  textAlign: "left"
};
const DEFAULT_EQUIPMENT_DEFAULTS = {};
const FREE_SQUAD_LIMIT = 5;
const PREMIUM_SQUAD_PER_TEAM_LIMIT = 35;
const PREMIUM_SQUAD_TOTAL_LIMIT = PREMIUM_SQUAD_PER_TEAM_LIMIT * 4;
const DEFAULT_SQUAD = [];
const DEFAULT_PLAYER_DEFAULTS = {
  autoNumber: false,
  numberOffset: 0
};
const DEFAULT_COACHING_PROFILE = {
  clubName: "",
  staff: [],
  squad: [],
  positionGroups: [],
  sessionDefaults: {
    dateOffsetDays: 1,
    nameTemplate: "",
    venue: "",
    startTime: "",
    microcycleDay: ""
  }
};
const DEFAULT_EXERCISE_DETAILS = {
  durationMinutes: 15,
  players: "",
  category: "",
  objective: "",
  organization: "",
  coachingPoints: "",
  progression: "",
  equipment: ""
};
const DEFAULT_SESSION_PLAN_DETAILS = {
  date: "",
  microcycleDay: "",
  venue: "",
  startTime: "",
  staff: "",
  objectives: "",
  totalDistance: "",
  highSpeedDistance: "",
  sprintDistance: "",
  microcycle: "",
  mesocycle: "",
  playerCount: "",
  squadGroups: [],
  exercises: [],
  staffAssignments: [],
  organizationNotes: "",
  equipmentNotes: "",
  lineupNotes: ""
};
function isPlayerElement(element) {
  return element.type === "player";
}
function isBallElement(element) {
  return element.type === "ball";
}
function isArrowElement(element) {
  return element.type === "arrow";
}
function isZoneElement(element) {
  return element.type === "zone";
}
function isTextElement(element) {
  return element.type === "text";
}
function isDrawingElement(element) {
  return element.type === "drawing";
}
function isEquipmentElement(element) {
  return element.type === "equipment";
}
function hasPosition(element) {
  return "position" in element;
}
const DEFAULT_Z_INDEXES = {
  zone: 10,
  arrow: 20,
  drawing: 30,
  player: 40,
  ball: 50,
  equipment: 60,
  text: 70
};
function getElementZIndex(element) {
  return element.zIndex ?? DEFAULT_Z_INDEXES[element.type] ?? 0;
}
function planStudioUrl(id, language, source) {
  const url = new URL(`/import/plan/${encodeURIComponent(id)}`, "https://tmcstudio.app");
  url.search = new URLSearchParams({ lang: language, utm_source: source }).toString();
  return url.href;
}
function drillIdsFromSearch(search) {
  var _a;
  const params = new URLSearchParams(search);
  const values = ((_a = params.get("drills")) == null ? void 0 : _a.split(",")) ?? [params.get("drill") ?? ""];
  const ids = /* @__PURE__ */ new Set();
  for (const value of values) {
    const id = value.trim();
    if (id)
      ids.add(id);
    if (ids.size === 30)
      break;
  }
  return [...ids];
}
function GuestPlanIntro({ site: site2, language, next }) {
  const copy = guestPlanCopy[language];
  const plan = copy[site2.library ?? "rondo"];
  const login = loginPath(language, next);
  return jsxs("div", { className: "mx-auto my-6 max-w-xl rounded-2xl border border-border bg-surface p-6 md:p-8", children: [jsxs("svg", { "aria-hidden": "true", viewBox: "0 0 64 44", fill: "none", stroke: "currentColor", strokeWidth: "2", className: "mb-4 w-20 text-accent-text", children: [jsx("rect", { x: "1", y: "1", width: "62", height: "42", rx: "4" }), jsx("path", { d: "M32 1v42M1 12h10v20H1m62 0H53V12h10" }), jsx("circle", { cx: "32", cy: "22", r: "7" }), jsx("path", { d: "M15 33Q17 14 42 10m-7-5 7 5-5 7", strokeDasharray: "4 2" }), jsx("circle", { cx: "15", cy: "33", r: "3", fill: "currentColor" })] }), jsx("h1", { className: "text-3xl font-extrabold tracking-tight", children: plan.title }), jsx("p", { className: "mt-2 text-muted", children: plan.intro }), jsxs("ul", { className: "my-6 list-disc space-y-2 pl-5 marker:text-accent-text", children: [jsx("li", { children: copy.save }), jsx("li", { children: plan.print }), jsx("li", { children: copy.export })] }), jsxs("div", { className: "flex flex-wrap gap-3", children: [jsx("a", { className: "kit-button kit-button-brand", href: login, children: copy.signUp }), jsx("a", { className: "kit-button kit-button-outline", href: login, children: site2.copy[language].nav.signIn })] })] });
}
function MatchZones({ language, items, index, premium, onChange }) {
  const { client } = useSiteAuth();
  const copy = matchCopy[language];
  const zoneName = (zone) => {
    var _a;
    return zone === "several" ? copy.several : ((_a = index.labels.zone) == null ? void 0 : _a[zone]) ?? zone;
  };
  const ids = items.map((i) => i.drill_id).filter(Boolean).join(",");
  const [details, setDetails] = useState({});
  useEffect(() => {
    setDetails({});
    if (!client || !ids)
      return;
    const abort = new AbortController();
    void client.from("drill_contents").select("drill_id,practice,signal").eq("locale", language).in("drill_id", ids.split(",")).abortSignal(abort.signal).then(({ data }) => {
      if (data && !abort.signal.aborted)
        setDetails(Object.fromEntries(data.map((row) => [row.drill_id, row])));
    });
    return () => abort.abort();
  }, [client, ids, language]);
  const card = "min-w-0 rounded-2xl border border-border bg-surface p-4";
  const field = "mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-2 font-normal";
  const drills = new Map(index.drills.map((d) => [d.id, d]));
  return jsxs("section", { className: "my-5 space-y-4", children: [jsx("h2", { className: "text-xl font-extrabold", children: copy.zones }), jsx("div", { "aria-hidden": "true", className: "rounded-2xl bg-[#258544] p-3 text-white", children: jsxs("div", { className: "relative grid h-20 grid-cols-4 items-center border-2 text-center text-[10px] font-bold uppercase md:h-40 md:text-sm", children: [jsx("span", { className: "absolute left-1/2 h-full border-l-2" }), jsx("span", { className: "absolute left-1/2 aspect-square h-1/3 -translate-x-1/2 rounded-full border-2" }), zones.slice(0, 4).map((zone) => jsx("span", { className: "z-10 flex h-full items-center justify-center border-dashed border-white/60 last:border-0 border-r-2", children: zoneName(zone) }, zone))] }) }), jsx("div", { className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-4", children: zones.map((zone) => {
    var _a;
    const item = items.find((i) => i.zone === zone);
    const choices = index.drills.filter((d) => (d.zone === zone || d.zone === "several") && (premium || d.access === "free"));
    const edit = (patch) => onChange(items.map((i) => i === item ? { ...i, ...patch } : i));
    const suggestion = (_a = details[(item == null ? void 0 : item.drill_id) ?? ""]) == null ? void 0 : _a.signal;
    return jsxs("div", { className: card + " space-y-3 text-sm", children: [jsxs("label", { className: "block font-bold", children: [jsx("span", { className: "text-accent-text", children: "■ " }), zoneName(zone), jsxs("select", { className: field, value: (item == null ? void 0 : item.drill_id) ?? "", onChange: (e) => {
      const drill = drills.get(e.target.value);
      onChange(assignZone(items, zone, drill && newItem(drill)));
    }, children: [jsx("option", { value: "", children: copy.choose }), item && !choices.some((d) => d.id === item.drill_id) && jsx("option", { value: item.drill_id ?? "", children: item.custom_title ?? item.zone }), choices.map((d) => jsxs("option", { value: d.id, children: [d.code, " · ", d.title] }, d.id))] })] }), item && jsxs(Fragment, { children: [jsxs("label", { className: "block font-bold", children: [printCopy[language].signal, jsx("input", { className: field, maxLength: 120, value: item.signal ?? "", onChange: (e) => edit({ signal: e.target.value }) })] }), suggestion && !item.signal && suggestion.length <= 120 && jsxs("button", { type: "button", className: "text-accent-text underline", onClick: () => edit({ signal: suggestion }), children: ["+ ", suggestion] }), signalConflict(items, item) && jsx("p", { role: "alert", className: "font-bold text-red-700", children: copy.conflict }), jsxs("label", { className: "block font-bold", children: [copy.hint, jsx("textarea", { className: field, maxLength: 1e3, value: item.notes ?? "", onChange: (e) => edit({ notes: e.target.value }) })] })] })] }, zone);
  }) }), jsxs("div", { className: "grid gap-4 md:grid-cols-2", children: [jsxs("section", { className: card, children: [jsx("h3", { className: "font-extrabold", children: copy.sheet }), jsx("table", { className: "w-full table-fixed break-words text-sm", children: jsx("tbody", { children: items.map((i) => {
    var _a;
    return jsxs("tr", { className: "border-b border-border", children: [jsx("th", { className: "py-3 text-left", children: i.signal || "—" }), jsx("td", { children: zoneName(i.zone) }), jsx("td", { children: ((_a = drills.get(i.drill_id ?? "")) == null ? void 0 : _a.title) ?? i.custom_title })] }, i.id);
  }) }) })] }), jsxs("section", { className: card, children: [jsx("h3", { className: "font-extrabold", children: copy.practice }), !items.length && jsx("p", { children: copy.empty }), items.map((i) => {
    var _a;
    const drill = drills.get(i.drill_id ?? "");
    return drill && jsxs("div", { className: "mt-3 text-sm", children: [jsxs("a", { className: "font-bold text-accent-text underline", href: pathForRoute(language, { name: "throwIn", slug: drill.slug }), children: [drill.code, " · ", drill.title] }), jsx("p", { children: (_a = details[drill.id]) == null ? void 0 : _a.practice })] }, i.id);
  })] })] })] });
}
const emptyPlan = { id: null, updated_at: null, name: "", plan_date: null, age_group: null, goal: null, items: [] };
const inputClass = "min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text";
function TrainingPlanPage({ site: site2, language, id }) {
  const { ready, session } = useSiteAuth();
  const match = site2.library === "throwin";
  const labels = matchCopy[language];
  const copy = planCopyFor(site2.library, language);
  const common = accountCopy[language];
  const route = planRoute(site2.library, id);
  return jsx(SiteChrome, { site: site2, language, route, showStudioBanner: false, children: jsxs("section", { className: "site-container py-8 md:py-12", children: [jsx("a", { className: "text-sm font-bold text-accent-text hover:underline", href: `${pathForRoute(language, { name: "account" })}#plans`, children: copy.close }), ready && session ? jsx(PlanWorkspace, { site: site2, language, id }, session.user.id) : ready ? jsx(GuestPlanIntro, { site: site2, language, next: location.pathname + location.search }) : jsxs("div", { className: "mt-4", children: [jsx("h1", { className: "text-2xl font-extrabold", children: match ? labels.title : copy.newPlan }), jsx("p", { role: "status", children: common.loading })] })] }) });
}
function PlanWorkspace({ site: site2, language, id }) {
  const { client, session } = useSiteAuth();
  const [initial, setInitial] = useState(null);
  const [error, setError] = useState(false);
  const [quota, setQuota] = useState(null);
  const [retry, setRetry] = useState(0);
  const state = useLibraryIndex(language, retry);
  const userId = session.user.id;
  const common = accountCopy[language];
  useEffect(() => {
    if (!client)
      return;
    const abort = new AbortController();
    const db = client;
    async function load() {
      const [plan, count, access] = await Promise.all([
        id === "new" ? emptyPlan : readTrainingPlan(db, id, abort.signal, site2.library),
        db.from("training_plans").select("id", { head: true, count: "exact" }).eq("library", site2.library).eq("user_id", userId).abortSignal(abort.signal),
        db.rpc("has_library_access", { p_library: site2.library }).abortSignal(abort.signal)
      ]);
      if (count.error || access.error)
        throw count.error ?? access.error;
      if (abort.signal.aborted)
        return;
      setInitial(plan);
      setQuota({ used: count.count ?? 0, premium: access.data === true });
    }
    void load().catch(() => {
      if (!abort.signal.aborted)
        setError(true);
    });
    return () => abort.abort();
  }, [client, id, retry, userId, site2.library]);
  if (error || state.status === "error")
    return jsxs("div", { className: "mt-4", children: [jsx("p", { role: "alert", children: common.error }), jsx("button", { type: "button", className: "kit-button kit-button-outline mt-3", onClick: () => {
      setError(false);
      setRetry(retry + 1);
    }, children: { en: "Retry", pl: "Ponów", es: "Reintentar" }[language] })] });
  if (!initial || !quota || state.status !== "ready")
    return jsx("p", { role: "status", className: "mt-4", children: common.loading });
  return jsx(PlanEditor, { site: site2, language, initial, quota, index: state.index });
}
function PlanEditor({ site: site2, language, initial, quota, index }) {
  const library = site2.library;
  const match = site2.library === "throwin";
  const labels = matchCopy[language];
  const copy = planCopyFor(library, language);
  const common = accountCopy[language];
  const { client } = useSiteAuth();
  const saved = useSavedDrills();
  const [plan, setPlan] = useState(initial);
  const [source, setSource] = useState("saved");
  const [status, setStatus] = useState("idle");
  const [used, setUsed] = useState(quota.used);
  const [error, setError] = useState("");
  const drag = useRef(null);
  const addedFromCard = useRef(false);
  const busy = status === "saving" || status === "deleting";
  const dirty = status === "dirty";
  const total = plan.items.reduce((sum, item) => sum + (item.minutes ?? 0), 0);
  const drills = new Map(index.drills.map((drill) => [drill.id, drill]));
  const goalLabels = index.labels[libraryLists(library).goals] ?? {};
  const matches = index.drills.filter((drill) => {
    var _a;
    return source === "saved" ? (_a = saved == null ? void 0 : saved.ids) == null ? void 0 : _a.has(drill.id) : plan.goal && (drill.goal === plan.goal || drill.extraGoals.includes(plan.goal));
  });
  useEffect(() => {
    if (addedFromCard.current)
      return;
    addedFromCard.current = true;
    const ids = drillIdsFromSearch(location.search);
    if (!ids.length)
      return;
    const existing = new Set(initial.items.map(({ drill_id }) => drill_id));
    if (match) {
      const drill = index.drills.find(({ id }) => id === ids[0]);
      if (!(drill == null ? void 0 : drill.zone) || existing.has(drill.id) || drill.access === "premium" && !quota.premium)
        return;
      const zone = drill.zone;
      if (initial.items.some((item2) => item2.zone === zone) && !confirm(labels.replace))
        return;
      const item = newItem(drill);
      setPlan((current) => ({ ...current, items: assignZone(current.items, zone, item) }));
    } else {
      const items = ids.flatMap((id) => {
        const drill = index.drills.find((entry) => entry.id === id);
        return drill && !existing.has(id) ? [newItem(drill)] : [];
      });
      if (!items.length)
        return;
      setPlan((current) => ({ ...current, items: [...current.items, ...items] }));
    }
    setStatus("dirty");
  }, [index, initial.items, match, labels, quota.premium]);
  useEffect(() => {
    if (!dirty)
      return;
    function protect(event) {
      event.preventDefault();
    }
    addEventListener("beforeunload", protect);
    return () => removeEventListener("beforeunload", protect);
  }, [dirty]);
  function update(patch) {
    setPlan((current) => ({ ...current, ...patch }));
    setStatus("dirty");
    setError("");
  }
  function editItem(id, patch) {
    update({ items: plan.items.map((item) => item.id === id ? { ...item, ...patch } : item) });
  }
  async function save(event) {
    event.preventDefault();
    if (!client || busy || !plan.name.trim())
      return;
    setStatus("saving");
    setError("");
    try {
      const persisted = await saveTrainingPlan(client, plan, library);
      if (!plan.id)
        setUsed((count) => count + 1);
      const path = pathForRoute(language, planRoute(library, persisted.id));
      history.replaceState(null, "", path);
      setPlan({ ...plan, ...persisted, name: plan.name.trim() });
      setStatus("saved");
    } catch (failure) {
      const message = failure.message;
      if (message === "plan_limit_reached")
        setUsed((count) => Math.max(count, 3));
      setError(message === "plan_limit_reached" ? copy.limit : message === "plan_changed" ? copy.changed : common.error);
      setStatus("dirty");
    }
  }
  async function removePlan() {
    if (!client || !plan.id || busy || !confirm(copy.confirm))
      return;
    setStatus("deleting");
    const { error: error2 } = await client.from("training_plans").delete().eq("id", plan.id);
    if (error2) {
      setError(common.error);
      setStatus("idle");
      return;
    }
    location.assign(`${pathForRoute(language, { name: "account" })}#plans`);
  }
  return jsx("form", { className: "mt-4", onSubmit: (event) => void save(event), children: jsxs("fieldset", { disabled: busy, className: "min-w-0", children: [jsxs("div", { className: match ? "kit-match-header rounded-2xl bg-[#0B1220] p-5 text-white" : "rounded-2xl border border-border bg-surface p-4 md:p-6", children: [jsx("h1", { className: "mb-4 text-2xl font-extrabold tracking-tight", children: plan.id ? plan.name || copy.title : match ? labels.title : copy.newPlan }), jsxs("div", { className: "grid gap-3 md:grid-cols-3", children: [jsxs("label", { className: "text-sm font-bold md:col-span-3", children: [copy.title, jsx("input", { required: true, maxLength: 120, className: `${inputClass} mt-1`, value: plan.name, onChange: (event) => update({ name: event.target.value }) })] }), jsxs("label", { className: "min-w-0 text-sm font-bold", children: [copy.date, jsx("input", { type: "date", className: `${inputClass} mt-1`, value: plan.plan_date ?? "", onChange: (event) => update({ plan_date: event.target.value || null }) })] }), match ? jsxs(Fragment, { children: [jsxs("label", { className: "text-sm font-bold", children: [labels.opponent, jsx("input", { className: inputClass, maxLength: 120, value: plan.opponent ?? "", onChange: (e) => update({ opponent: e.target.value }) })] }), jsxs("label", { className: "text-sm font-bold", children: [labels.notes, jsx("input", { className: inputClass, maxLength: 4e3, value: plan.notes ?? "", onChange: (e) => update({ notes: e.target.value }) })] })] }) : jsxs(Fragment, { children: [jsxs("label", { className: "text-sm font-bold", children: [copy.group, jsx("input", { maxLength: 120, className: `${inputClass} mt-1`, value: plan.age_group ?? "", onChange: (event) => update({ age_group: event.target.value || null }) })] }), jsxs("label", { className: "text-sm font-bold", children: [copy.goal, jsxs("select", { className: `${inputClass} mt-1`, value: plan.goal ?? "", onChange: (event) => update({ goal: event.target.value || null }), children: [jsx("option", { value: "", children: copy.noGoal }), Object.entries(goalLabels).map(([code, label]) => jsx("option", { value: code, children: label }, code))] })] })] })] }), jsxs("div", { className: "mt-4 flex flex-wrap items-center gap-2", children: [jsx("button", { type: "submit", className: "kit-button kit-button-brand disabled:opacity-70", children: status === "saving" ? copy.saving : copy.save }), plan.id && !dirty && jsxs("a", { className: "kit-button kit-button-outline", href: pathForRoute(language, { name: "printPlan", id: plan.id }), children: [printCopy[language].print, " A4"] }), plan.id && !dirty && jsx("a", { className: `kit-button ${match ? "kit-button-studio-dark" : "kit-button-studio"}`, href: planStudioUrl(plan.id, language, site2.domain), children: copy.openInStudio }), plan.id && jsx("button", { type: "button", className: "kit-button kit-button-outline text-red-700", onClick: () => void removePlan(), children: copy.delete }), jsx("span", { role: "status", className: "text-sm text-muted", children: dirty ? copy.unsaved : status === "saved" ? copy.saved : "" })] }), error && jsx("p", { className: match ? "mt-3 font-semibold text-red-200" : "mt-3 font-semibold text-red-700", role: "alert", children: error })] }), match ? jsxs(Fragment, { children: [jsx(MatchZones, { language, index, items: plan.items, premium: quota.premium, onChange: (items) => update({ items }) }), jsx(PlanCounter, { used, allowance: quota.premium ? { limit: null, label: copy.unlimited(used) } : { limit: 3, label: copy.count(used), atLimitMessage: copy.limit } })] }) : jsxs("div", { className: "mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]", children: [jsxs("section", { className: "min-w-0", children: [jsxs("div", { className: "flex flex-wrap items-baseline justify-between gap-2", children: [jsx("h2", { className: "text-xl font-extrabold", children: copy.timeline }), jsxs("p", { "aria-live": "polite", className: "font-bold", children: [total, " min"] })] }), jsx("div", { className: "mb-3 mt-2 flex h-2.5 overflow-hidden rounded-full bg-surface2", "aria-hidden": "true", children: plan.items.map((item, position) => jsx("span", { className: ["bg-[#087a5e]", "bg-[#ff6b2c]", "bg-[#2b5bff]"][position % 3], style: { flexGrow: item.minutes ?? 0 } }, item.id)) }), jsx("ol", { className: "grid gap-3", children: plan.items.map((item, position) => {
    const drill = item.drill_id ? drills.get(item.drill_id) : void 0;
    return jsxs("li", { className: "grid min-w-0 overflow-hidden rounded-xl border border-border bg-surface sm:grid-cols-[9rem_1fr]", onDragOver: (event) => {
      if (drag.current && !busy)
        event.preventDefault();
    }, onDrop: (event) => {
      event.preventDefault();
      const from = plan.items.findIndex(({ id }) => id === drag.current);
      if (from !== -1)
        update({ items: movePlanItem(plan.items, from, position) });
      drag.current = null;
    }, children: [jsxs("div", { draggable: !busy, onDragStart: (event) => {
      drag.current = item.id;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", item.id);
    }, onDragEnd: () => {
      drag.current = null;
    }, className: `relative grid min-h-16 cursor-grab place-items-center overflow-hidden font-bold ${drill ? "bg-accent text-accent-ink" : "bg-surface2"}`, children: [jsx("span", { className: "absolute left-2 top-2 rounded-md bg-[#0b1220] px-2 py-1 text-xs text-white", children: position + 1 }), (drill == null ? void 0 : drill.thumbnail) ? jsx("img", { alt: "", src: drill.thumbnail, draggable: false, className: "h-full max-h-40 w-full object-cover" }) : (drill == null ? void 0 : drill.format) ?? (item.drill_id ? copy.unavailable : copy.custom)] }), jsxs("div", { className: "min-w-0 p-3", children: [jsxs("div", { className: "flex flex-wrap items-start justify-between gap-2", children: [item.drill_id ? jsx("h3", { className: "font-bold", children: (drill == null ? void 0 : drill.title) ?? item.custom_title ?? copy.unavailable }) : jsx("input", { required: true, "aria-label": copy.custom, maxLength: 120, placeholder: copy.custom, className: `${inputClass} max-w-60 font-bold`, value: item.custom_title ?? "", onChange: (event) => editItem(item.id, { custom_title: event.target.value }) }), jsxs("div", { className: "flex gap-1", children: [jsx("button", { type: "button", "aria-label": copy.earlier, disabled: position === 0, className: "kit-icon-button disabled:opacity-40", onClick: () => update({ items: movePlanItem(plan.items, position, position - 1) }), children: "↑" }), jsx("button", { type: "button", "aria-label": copy.later, disabled: position === plan.items.length - 1, className: "kit-icon-button disabled:opacity-40", onClick: () => update({ items: movePlanItem(plan.items, position, position + 1) }), children: "↓" }), jsx("button", { type: "button", "aria-label": common.remove, className: "kit-icon-button text-red-700", onClick: () => update({ items: plan.items.filter(({ id }) => id !== item.id) }), children: "×" })] })] }), jsxs("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: [jsx("button", { type: "button", "aria-label": copy.less, disabled: (item.minutes ?? 1) <= 1, className: "kit-icon-button disabled:opacity-40", onClick: () => editItem(item.id, { minutes: (item.minutes ?? 1) - 1 }), children: "−" }), jsxs("span", { className: "font-semibold", children: [item.minutes ?? 0, " min"] }), jsx("button", { type: "button", "aria-label": copy.more, disabled: (item.minutes ?? 0) >= 120, className: "kit-icon-button disabled:opacity-40", onClick: () => editItem(item.id, { minutes: (item.minutes ?? 0) + 1 }), children: "+" }), drill && jsx("a", { className: "ml-auto text-sm font-bold text-accent-text hover:underline", href: pathForRoute(language, drillRoute(library, drill.slug)), children: copy.openCard })] })] })] }, item.id);
  }) }), jsxs("button", { type: "button", className: "kit-button kit-button-outline mt-3", onClick: () => update({ items: [...plan.items, newItem(null)] }), children: ["+ ", copy.addCustom] })] }), jsxs("aside", { className: "grid min-w-0 gap-3", children: [jsxs("div", { className: "rounded-2xl border border-border bg-surface p-4", children: [jsx("h2", { className: "font-extrabold", children: copy.addDrill }), jsx("div", { className: "my-3 flex rounded-xl bg-surface2 p-1", children: ["saved", "matching"].map((value) => jsx("button", { type: "button", "aria-pressed": source === value, className: "kit-button min-w-0 flex-1 px-2 aria-pressed:bg-surface", onClick: () => setSource(value), children: value === "saved" ? common.saved : copy.matching }, value)) }), source === "matching" && !plan.goal ? jsx("p", { children: copy.pickGoal }) : source === "saved" && !(saved == null ? void 0 : saved.ids) ? jsx("p", { role: "status", children: (saved == null ? void 0 : saved.error) ? common.error : common.loading }) : matches.length ? jsx("ul", { className: "grid gap-2", children: matches.map((drill) => jsx(Candidate, { drill, library, language, added: plan.items.some(({ drill_id }) => drill_id === drill.id), onAdd: () => update({ items: [...plan.items, newItem(drill)] }) }, drill.id)) }) : jsx("p", { children: copy.noMatches }), jsx("a", { className: "mt-3 inline-block text-sm font-bold text-accent-text hover:underline", href: `${pathForRoute(language, { name: "home" })}#results`, children: copy.search })] }), jsx(PlanCounter, { used, allowance: quota.premium ? { limit: null, label: copy.unlimited(used) } : { limit: 3, label: `${common.free} · ${copy.count(used)}`, atLimitMessage: copy.limit } }), !quota.premium && jsx("a", { className: "text-sm font-bold text-accent-text hover:underline", href: premiumUrl(site2, language), children: site2.copy[language].nav.seePremium })] })] })] }) });
}
function Candidate({ drill, library, language, added, onAdd }) {
  const copy = planCopyFor(library, language);
  return jsxs("li", { className: "flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface2 p-2", children: [jsx("span", { className: "rounded-md bg-accent p-2 text-xs font-bold text-accent-ink", children: drill.format ?? drill.code }), jsx("p", { className: "min-w-[7rem] flex-1 break-words text-sm font-bold", children: drill.title }), jsx("button", { type: "button", className: "kit-button kit-button-dark px-2 disabled:bg-surface disabled:text-muted", disabled: added, onClick: onAdd, children: added ? copy.inPlan : `+ ${copy.add}` })] });
}
function AccountAction({ label, action, errorLabel }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function run() {
    setPending(true);
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }
  return jsxs("div", { children: [jsx("button", { className: "kit-button kit-button-outline disabled:opacity-70", type: "button", disabled: pending, onClick: () => void run(), children: label }), failed && jsx("p", { role: "alert", className: "mt-1 text-sm text-red-700", children: errorLabel })] });
}
function SubscriptionRows({ entitlements, language }) {
  const copy = accountCopy[language];
  const format = new Intl.DateTimeFormat(language, { dateStyle: "medium" });
  return entitlements.length ? jsx("ul", { className: "grid gap-3", children: entitlements.map((item) => {
    const end = item.status === "trialing" ? item.trial_end ?? item.current_period_end : item.current_period_end;
    return jsxs("li", { className: "rounded-xl border border-border bg-surface p-4", children: [jsx("h3", { className: "font-bold", children: products[item.product] }), jsxs("p", { className: "mt-1 text-sm text-muted", children: [copy.statuses[item.status], item.billing_cycle && ` · ${copy[item.billing_cycle]}`] }), end && jsxs("p", { className: "mt-1 text-sm", children: [item.cancel_at_period_end ? copy.accessEnds : copy.billingDate, " · ", format.format(new Date(end))] })] }, item.id);
  }) }) : jsx("p", { children: copy.noSubscriptions });
}
function AccountPage({ site: site2, language }) {
  var _a;
  const { client, session, ready } = useSiteAuth();
  const path = pathForRoute(language, { name: "account" });
  const copy = accountCopy[language];
  const nav = site2.copy[language].nav;
  if (ready && !session && site2.library) {
    return jsx(SiteChrome, { site: site2, language, route: { name: "account" }, showStudioBanner: false, children: jsx("section", { className: "site-container py-8 md:py-12", children: jsx(GuestPlanIntro, { site: site2, language, next: path }) }) });
  }
  return jsx(SiteChrome, { site: site2, language, route: { name: "account" }, showStudioBanner: false, children: jsxs("section", { className: "site-container py-8 md:py-12", children: [jsxs("div", { className: "flex flex-wrap items-center gap-4", children: [ready && session && jsx("span", { "aria-hidden": "true", className: "grid h-14 w-14 place-items-center rounded-2xl bg-[#0B1220] text-xl font-bold text-white", children: (_a = session.user.email) == null ? void 0 : _a.charAt(0).toUpperCase() }), jsxs("div", { className: "min-w-0", children: [jsx("h1", { className: "text-3xl font-extrabold tracking-tight", children: nav.account }), ready && session && jsxs("p", { className: "mt-1 break-all text-sm text-muted", children: [session.user.email, " · ", copy.since, " ", new Intl.DateTimeFormat(language, { month: "long", year: "numeric" }).format(new Date(session.user.created_at))] })] }), ready && session && site2.library && jsx("a", { className: "kit-button kit-button-brand md:ml-auto", href: pathForRoute(language, planRoute(site2.library, "new")), children: site2.library === "throwin" ? matchCopy[language].title : planCopy[language].newPlan })] }), ready && client && session ? jsx(AccountDetails, { site: site2, language }, session.user.id) : ready && jsx("a", { className: "kit-button kit-button-brand mt-4", href: loginPath(language, path), children: nav.signIn })] }) });
}
function AccountDetails({ site: site2, language }) {
  const [tab, setTab] = useState("saved");
  const copy = accountCopy[language];
  const { client, session } = useSiteAuth();
  const membership = useMembership();
  const token = (session == null ? void 0 : session.access_token) ?? "";
  const library = site2.library;
  const tabs2 = ["saved", "plans", "subscription", "settings"];
  useEffect(() => {
    function sync() {
      const value = location.hash.slice(1);
      setTab(value === "plans" || value === "subscription" || value === "settings" ? value : "saved");
    }
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);
  return jsxs("div", { className: "mt-5 grid gap-5 md:grid-cols-[minmax(10rem,15rem)_1fr]", children: [jsx("nav", { "aria-label": site2.copy[language].nav.account, className: "flex flex-wrap content-start gap-1.5 md:flex-col", children: tabs2.map((name) => jsx("a", { href: `#${name}`, "aria-current": tab === name ? "location" : void 0, className: "rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold hover:bg-surface2 aria-[current=location]:border-[#0B1220] aria-[current=location]:bg-[#0B1220] aria-[current=location]:text-white", children: copy[name] }, name)) }), jsxs("div", { className: "min-w-0", children: [jsx("h2", { className: "mb-3 text-xl font-extrabold", children: copy[tab] }), tab === "saved" && jsx(SavedPanel, { library, language }), tab === "plans" && jsx(PlansPanel, { library, language }), tab === "subscription" && jsxs("div", { className: "grid gap-4", children: [!membership ? jsx("p", { role: "status", children: copy.loading }) : membership.error ? jsx("p", { role: "alert", children: copy.error }) : jsx(SubscriptionRows, { entitlements: membership.entitlements, language }), (membership == null ? void 0 : membership.hasStripe) && jsx(AccountAction, { label: copy.portal, errorLabel: copy.error, action: () => openBillingPortal(token, location.href) })] }), tab === "settings" && jsxs("div", { className: "flex flex-wrap items-start gap-3", children: [jsx(AccountAction, { label: site2.login[language].signOut, errorLabel: copy.error, action: async () => {
    const result = await client.auth.signOut({ scope: "local" });
    if (result.error)
      throw result.error;
  } }), jsx(AccountAction, { label: copy.export, errorLabel: copy.error, action: () => downloadAccountData(token) }), jsx("a", { href: "https://tmcstudio.app/app?settings=profile", className: "kit-button kit-button-outline text-red-700", children: copy.deleteInStudio })] })] })] });
}
function SavedPanel({ language, library }) {
  const saved = useSavedDrills();
  const state = useLibraryIndex(language, 0);
  const copy = accountCopy[language];
  if (state.status === "error" || (saved == null ? void 0 : saved.error) && !saved.ids)
    return jsx("p", { role: "alert", children: copy.error });
  if (state.status !== "ready" || !(saved == null ? void 0 : saved.ids))
    return jsx("p", { role: "status", children: copy.loading });
  const drills = state.index.drills.filter(({ id }) => {
    var _a;
    return (_a = saved.ids) == null ? void 0 : _a.has(id);
  });
  return jsxs(Fragment, { children: [saved.error && jsx("p", { role: "alert", className: "mb-2 text-sm text-red-700", children: copy.error }), drills.length ? jsx("ul", { className: "grid gap-3 sm:grid-cols-2 xl:grid-cols-3", children: drills.map((drill) => {
    var _a;
    return jsxs("li", { className: "overflow-hidden rounded-2xl border border-border bg-surface", children: [jsxs("a", { href: pathForRoute(language, drillRoute(library, drill.slug)), className: "flex min-h-20 items-center gap-3 p-3 hover:underline", children: [jsx("span", { className: "grid h-12 min-w-12 place-items-center rounded-lg bg-accent px-1 text-xs font-bold text-accent-ink", children: drill.format ?? drill.code }), jsxs("div", { className: "min-w-0", children: [jsx("h3", { className: "break-words text-sm font-bold leading-tight", children: drill.title }), jsx("p", { className: "mt-1 text-xs text-muted", children: [
      ...drill.ages.map((age) => {
        var _a2;
        return ((_a2 = state.index.labels.age) == null ? void 0 : _a2[age]) ?? age;
      }),
      (_a = state.index.labels[libraryLists(library).goals]) == null ? void 0 : _a[drill.goal]
    ].filter(Boolean).join(" · ") })] })] }), jsxs("div", { className: "flex border-t border-border", children: [jsx("a", { className: "inline-flex min-h-10 flex-1 items-center justify-center border-r border-border text-sm font-semibold hover:bg-surface2", href: pathForRoute(language, { name: "print", code: drill.code }), children: printCopy[language].print }), jsx("a", { className: "inline-flex min-h-10 flex-1 items-center justify-center border-r border-border text-sm font-semibold hover:bg-surface2", href: `${pathForRoute(language, planRoute(library, "new"))}?drill=${encodeURIComponent(drill.id)}`, children: planCopy[language].toPlan }), jsx("button", { type: "button", className: "min-h-10 flex-1 text-sm font-semibold text-red-700 hover:bg-surface2", disabled: saved.pending.has(drill.id), onClick: () => void saved.toggle(drill.id), children: copy.remove })] })] }, drill.id);
  }) }) : jsx("p", { children: copy.noSaved })] });
}
function PlansPanel({ language, library }) {
  const { client, session } = useSiteAuth();
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState(false);
  const userId = session == null ? void 0 : session.user.id;
  const copy = accountCopy[language];
  useEffect(() => {
    if (!client || !userId)
      return;
    const abort = new AbortController();
    void client.from("training_plans").select("id,name").eq("user_id", userId).eq("library", library).order("updated_at", { ascending: false }).abortSignal(abort.signal).then(({ data, error: error2 }) => {
      if (abort.signal.aborted)
        return;
      setPlans(data);
      setError(Boolean(error2));
    });
    return () => abort.abort();
  }, [client, library, userId]);
  if (error)
    return jsx("p", { role: "alert", children: copy.error });
  if (!plans)
    return jsx("p", { role: "status", children: copy.loading });
  if (!plans.length)
    return jsx("p", { children: copy.noPlans });
  return jsx("ul", { className: "grid gap-2", children: plans.map(({ id, name }) => jsxs("li", { className: "flex flex-wrap items-center justify-between rounded-xl border border-border bg-surface font-bold", children: [jsx("a", { href: pathForRoute(language, planRoute(library, id)), className: "block p-4 hover:underline", children: name }), jsx("a", { className: "kit-button kit-button-outline m-2", href: pathForRoute(language, { name: "printPlan", id }), children: printCopy[language].print })] }, id)) });
}
function SiteRoot({ site: site2, language }) {
  const Home = site2.home ?? SiteHome;
  return jsx(StrictMode, { children: jsx(Home, { site: site2, language }) });
}
function KitPage({ site: site2, language, route }) {
  var _a;
  const copy = (_a = site2.login) == null ? void 0 : _a[language];
  if (copy && route.name === "login")
    return jsx(LoginPage, { site: site2, language, copy });
  if (copy && route.name === "authCallback")
    return jsx(AuthCallback, { site: site2, language, copy });
  if (copy && route.name === "account") {
    const Account = site2.account ?? AccountPage;
    if (site2.account || site2.library)
      return jsx(Account, { site: site2, language });
  }
  if (site2.library && "id" in route && route.name === planRoute(site2.library, route.id).name) {
    return jsx(TrainingPlanPage, { site: site2, language, id: route.id });
  }
  if (site2.library && route.name === "print")
    return jsx(PrintPage, { site: site2, language, route });
  if (site2.library && route.name === "printPlan") {
    return jsx(PrintPage, { site: site2, language, route: { name: "printPlan", id: route.id } });
  }
  if (route.name === "premium")
    return jsx(PricingPage, { site: site2, language });
  if (route.name === "faq" && site2.copy[language].faq)
    return jsx(FaqPage, { site: site2, language });
  if (route.name === "notFound") {
    const NotFound = site2.notFound ?? NotFoundPage;
    return jsx(NotFound, { site: site2, language });
  }
  return jsx(SiteHome, { site: site2, language });
}
function getPrerenderPages(site2, entries = []) {
  var _a;
  const home = {};
  const premium = {};
  const login = {};
  const account = {};
  const callback = {};
  const plan = {};
  const print = {};
  const faq2 = {};
  const appFaq = entries.some((translations) => Object.values(translations).some((page) => (page == null ? void 0 : page.route.name) === "faq"));
  for (const language of SITE_LANGUAGES) {
    home[language] = {
      route: { name: "home" },
      title: site2.copy[language].metaTitle,
      description: site2.copy[language].metaDescription
    };
    const pricing = site2.copy[language].pricing;
    if (pricing) {
      premium[language] = {
        route: { name: "premium" },
        title: pricing.metaTitle,
        description: pricing.metaDescription
      };
    }
    const faqCopy = site2.copy[language].faq;
    if (faqCopy && !appFaq) {
      faq2[language] = { route: { name: "faq" }, title: faqCopy.metaTitle, description: faqCopy.metaDescription };
    }
    const copy = (_a = site2.login) == null ? void 0 : _a[language];
    if (copy) {
      login[language] = { route: { name: "login" }, title: `${copy.title} · ${site2.name}`, description: copy.body };
      account[language] = { route: { name: "account" }, title: `${site2.copy[language].accountTitle ?? site2.copy[language].nav.account} · ${site2.name}`, description: copy.body };
      if (site2.library) {
        const match = site2.library === "throwin";
        plan[language] = {
          route: { ...planRoute(site2.library, "new") },
          title: `${match ? matchCopy[language].title : planCopy[language].newPlan} · ${site2.name}`,
          description: match ? matchCopy[language].zones : planCopy[language].timeline
        };
      }
      if (site2.library) {
        print[language] = {
          route: { name: "print", code: "card" },
          title: `${printCopy[language].card} · ${site2.name}`,
          description: printCopy[language].card
        };
      }
      if (language === "en")
        callback.en = { route: { name: "authCallback" }, title: copy.callbackTitle, description: copy.body };
    }
  }
  return [home, premium, faq2, login, account, callback, plan, print, ...entries].flatMap((translations) => {
    const publicRoutes = Object.fromEntries(SITE_LANGUAGES.flatMap((language) => {
      const translation = translations[language];
      return translation && !translation.noindex && isIndexableRoute(translation.route) ? [[language, translation.route]] : [];
    }));
    const alternates = alternatesFor(site2, publicRoutes);
    return SITE_LANGUAGES.flatMap((language) => {
      const translation = translations[language];
      if (!translation)
        return [];
      const path = pathForRoute(language, translation.route);
      const { noindex, ...page } = translation;
      const indexable = !noindex && isIndexableRoute(page.route);
      return [{
        ...page,
        path,
        language,
        canonical: absoluteUrl(site2, path),
        alternates: indexable ? alternates : [],
        indexable
      }];
    });
  });
}
function siteLoginCopy(body) {
  return {
    en: {
      body: body.en,
      title: "Sign in or create a free account",
      google: "Continue with Google",
      divider: "or use email",
      email: "Email address",
      emailPlaceholder: "coach@club.com",
      send: "Send sign-in link",
      emailSent: "Check your inbox and open the sign-in link in this browser.",
      finePrint: "Password-free. The link is valid for one hour. No card needed.",
      consent: "By creating an account, you agree to the",
      consentAnd: "and",
      back: "Back",
      familyTitle: "One account for all your tools",
      familyDescriptions: {
        rondo: "Saved rondos and training plans",
        throwin: "Throw-in routines and match plans",
        defence: "Defending drills and training plans",
        studio: "Tactics, drills and animations editor"
      },
      familyNote: "Use the same email to sign in once on each site. Manage subscriptions and invoices at",
      pending: "Please wait…",
      error: "Something went wrong. Please try again.",
      unavailable: "Sign-in is currently unavailable.",
      callbackTitle: "Finishing sign-in",
      callbackError: "This sign-in link could not be opened. Request a new link and open it in the same browser.",
      signOut: "Sign out",
      company: "© 2026 SPORTPREDICTOR sp. z o.o."
    },
    pl: {
      body: body.pl,
      title: "Zaloguj się albo załóż darmowe konto",
      google: "Kontynuuj z Google",
      divider: "albo e-mailem",
      email: "Adres e-mail",
      emailPlaceholder: "trener@klub.pl",
      send: "Wyślij link do logowania",
      emailSent: "Sprawdź skrzynkę i otwórz link do logowania w tej samej przeglądarce.",
      finePrint: "Bez hasła: dostaniesz link ważny 1 godzinę. Bez karty płatniczej.",
      consent: "Zakładając konto, akceptujesz",
      consentAnd: "i",
      back: "Wróć",
      familyTitle: "Jedno konto we wszystkich narzędziach",
      familyDescriptions: {
        rondo: "zapisane ronda i plany treningu",
        throwin: "schematy autów i plany na mecz",
        defence: "ćwiczenia obronne i plany treningu",
        studio: "edytor taktyki, ćwiczenia i animacje"
      },
      familyNote: "Logujesz się raz na każdej stronie tym samym adresem. Subskrypcje i faktury są w jednym miejscu:",
      pending: "Chwileczkę…",
      error: "Coś poszło nie tak. Spróbuj ponownie.",
      unavailable: "Logowanie jest teraz niedostępne.",
      callbackTitle: "Kończymy logowanie",
      callbackError: "Nie udało się otworzyć linku. Poproś o nowy link i otwórz go w tej samej przeglądarce.",
      signOut: "Wyloguj się",
      company: "© 2026 SPORTPREDICTOR sp. z o.o."
    },
    es: {
      body: body.es,
      title: "Inicia sesión o crea una cuenta gratis",
      google: "Continuar con Google",
      divider: "o por correo electrónico",
      email: "Correo electrónico",
      emailPlaceholder: "entrenador@club.es",
      send: "Enviar enlace de acceso",
      emailSent: "Revisa tu correo y abre el enlace en este mismo navegador.",
      finePrint: "Sin contraseña. El enlace caduca en una hora. No necesitas tarjeta.",
      consent: "Al crear una cuenta, aceptas las",
      consentAnd: "y la",
      back: "Volver",
      familyTitle: "Una cuenta para todas tus herramientas",
      familyDescriptions: {
        rondo: "Rondos guardados y planes de entrenamiento",
        throwin: "Jugadas de saque y planes de partido",
        defence: "Ejercicios defensivos y planes de entrenamiento",
        studio: "Editor de tácticas, ejercicios y animaciones"
      },
      familyNote: "Entra una vez en cada sitio con el mismo correo. Consulta tus suscripciones y facturas en",
      pending: "Un momento…",
      error: "Ha ocurrido un error. Inténtalo de nuevo.",
      unavailable: "El acceso no está disponible en este momento.",
      callbackTitle: "Completando el inicio de sesión",
      callbackError: "No se pudo abrir el enlace. Solicita otro y ábrelo en el mismo navegador.",
      signOut: "Cerrar sesión",
      company: "© 2026 SPORTPREDICTOR sp. z o.o."
    }
  };
}
const storeFaq = {
  en: {
    metaTitle: "Questions and answers | Tactics Made Clear",
    metaDescription: "One account for TMC Studio and the three libraries — Rondopedia, Throwinpedia and Defensopedia: what is free, what the Pass includes, invoices for clubs, the e-book and how to contact us.",
    navLabel: "Questions and answers",
    title: "Questions and answers",
    body: "Tactics Made Clear is a family of tools for football coaches. Here is how they fit together and how to buy, manage and cancel.",
    sections: [
      {
        title: "Tools and account",
        items: [
          {
            question: "What is Tactics Made Clear?",
            answer: "TMC Studio, a tactics board and drill editor with animation, and three free libraries: Rondopedia with rondos, Throwinpedia with throw-in routines by pitch zone and Defensopedia with defending drills in ten sections. This store is where the account, the Pass and the e-books live."
          },
          {
            question: "Do I need a separate account for each tool?",
            answer: "No. One account works in TMC Studio, all three libraries and here. You sign in separately on each site, but it is the same account, the same subscriptions and the same invoices."
          },
          {
            question: "What can I do for free?",
            answer: "Use every free rondo, throw-in routine and defending drill in full without signing in. With a free account you also save drills, print A4 cards, build up to 3 plans per library and draw your own drills in TMC Studio Free (up to 3 projects)."
          },
          {
            question: "How do I sign in?",
            answer: "With Google or with a link sent to your e-mail address. There is no password to remember. The link works once, for one hour."
          }
        ]
      },
      {
        title: "Pass and subscriptions",
        items: [
          {
            question: "What does the Pass include?",
            answer: "Rondopedia Premium, Throwinpedia Premium, Defensopedia Premium and TMC Studio Pro in one subscription, with one invoice. Each library also has its own Premium plan."
          },
          {
            question: "I already pay for TMC Studio Pro. Can I switch to the Pass?",
            answer: "Yes. Write to us before you buy and we will move you over so you do not pay twice for TMC Studio Pro."
          },
          {
            question: "How do the 7 free days work?",
            answer: "Premium and the Pass start with 7 free days, once per person and product. We e-mail you 3 days before the first payment, and cancelling before then costs nothing."
          },
          {
            question: "Where do I manage or cancel a subscription?",
            answer: "On your account page, under Manage in Stripe. You can switch between monthly and yearly, change the card, download invoices and cancel. After cancelling, access lasts until the end of the paid period."
          }
        ]
      },
      {
        title: "Payments and invoices",
        items: [
          {
            question: "How can I pay?",
            answer: "By card through Stripe. We never see or store your card number."
          },
          {
            question: "Can I get an invoice for my club or company?",
            answer: "Yes. Enter the company name, address and tax ID at checkout and they appear on the invoice. Invoices are issued automatically after each payment."
          },
          {
            question: "We are a club or academy. Is there a team offer?",
            answer: "TMC Studio Team gives the whole staff accounts, shared libraries and one invoice for the club. Write to us and we will set it up with you."
          },
          {
            question: "Can I get a refund?",
            answer: "Write to us from the e-mail address of your account. Refund requests are handled individually; the details are in the Refunds document."
          }
        ]
      },
      {
        title: "E-books, workshops and contact",
        items: [
          {
            question: "When will the e-book be out?",
            answer: "Join the list on the e-book page and confirm your address. You will get one e-mail with the launch date and price. Joining is free and you can leave with one click."
          },
          {
            question: "Do you run workshops for coaches?",
            answer: "Yes: rondo and set-piece workshops, rolling out TMC Studio in an academy and team analysis, in Polish, English or Spanish. Write to us with the date and the size of the group."
          },
          {
            question: "Who is behind Tactics Made Clear?",
            answer: "Krystian Rubajczyk, a UEFA A coach, analyst and PhD, together with SPORTPREDICTOR sp. z o.o. in Wrocław, which runs the store. Company details are on the Company details page."
          }
        ]
      }
    ],
    contactTitle: "No answer here?",
    contactBody: "Write to {email}. Every message is read, and we usually reply within two working days."
  },
  pl: {
    metaTitle: "Pytania i odpowiedzi | Tactics Made Clear",
    metaDescription: "Jedno konto do TMC Studio i trzech bibliotek — Rondopedii, Throwinpedii i Defensopedii: co jest za darmo, co obejmuje Pass, faktury dla klubów, e-book i kontakt.",
    navLabel: "Pytania i odpowiedzi",
    title: "Pytania i odpowiedzi",
    body: "Tactics Made Clear to rodzina narzędzi dla trenerów piłki nożnej. Tu sprawdzisz, jak się łączą i jak kupić, zarządzać i anulować.",
    sections: [
      {
        title: "Narzędzia i konto",
        items: [
          {
            question: "Czym jest Tactics Made Clear?",
            answer: "TMC Studio, czyli tablica taktyczna i edytor ćwiczeń z animacją, oraz trzy darmowe biblioteki: Rondopedia z rondami, Throwinpedia ze schematami autów według stref boiska i Defensopedia z ćwiczeniami obronnymi w dziesięciu działach. W tym sklepie są konto, Pass i e-booki."
          },
          {
            question: "Czy potrzebuję osobnego konta do każdego narzędzia?",
            answer: "Nie. Jedno konto działa w TMC Studio, we wszystkich trzech bibliotekach i tutaj. Na każdej stronie logujesz się osobno, ale to to samo konto, te same subskrypcje i te same faktury."
          },
          {
            question: "Co mogę robić za darmo?",
            answer: "Korzystać w całości ze wszystkich darmowych rond, schematów autów i ćwiczeń obronnych, bez logowania. Z darmowym kontem dodatkowo zapisujesz ćwiczenia, drukujesz karty A4, układasz do 3 planów w każdej bibliotece i rysujesz własne ćwiczenia w TMC Studio Free (do 3 projektów)."
          },
          {
            question: "Jak się zalogować?",
            answer: "Przez Google albo linkiem wysłanym na adres e-mail. Nie ma hasła do zapamiętania. Link działa raz, przez godzinę."
          }
        ]
      },
      {
        title: "Pass i subskrypcje",
        items: [
          {
            question: "Co obejmuje Pass?",
            answer: "Rondopedię Premium, Throwinpedię Premium, Defensopedię Premium i TMC Studio Pro w jednej subskrypcji, z jedną fakturą. Każda biblioteka ma też własny plan Premium."
          },
          {
            question: "Płacę już za TMC Studio Pro. Mogę przejść na Pass?",
            answer: "Tak. Napisz do nas przed zakupem, a przeniesiemy Cię tak, żebyś nie płacił dwa razy za TMC Studio Pro."
          },
          {
            question: "Jak działa 7 dni za darmo?",
            answer: "Premium i Pass zaczynają się od 7 darmowych dni, raz na osobę i produkt. 3 dni przed pierwszą płatnością wyślemy przypomnienie, a anulowanie przed tym terminem nic nie kosztuje."
          },
          {
            question: "Gdzie zarządzam subskrypcją albo ją anuluję?",
            answer: "Na stronie konta, przyciskiem Zarządzaj w Stripe. Zmienisz tam okres na miesięczny albo roczny, kartę, pobierzesz faktury i anulujesz subskrypcję. Po anulowaniu dostęp trwa do końca opłaconego okresu."
          }
        ]
      },
      {
        title: "Płatności i faktury",
        items: [
          {
            question: "Jak mogę zapłacić?",
            answer: "Kartą przez Stripe. Nie widzimy ani nie przechowujemy numeru Twojej karty."
          },
          {
            question: "Czy dostanę fakturę na klub albo firmę?",
            answer: "Tak. Przy płatności wpisz nazwę firmy, adres i NIP, a znajdą się na fakturze. Faktury wystawiają się automatycznie po każdej płatności."
          },
          {
            question: "Jesteśmy klubem albo akademią. Macie ofertę dla zespołu?",
            answer: "TMC Studio Team daje konta całemu sztabowi, wspólne biblioteki i jedną fakturę na klub. Napisz do nas, a ustawimy to razem."
          },
          {
            question: "Czy mogę dostać zwrot pieniędzy?",
            answer: "Napisz do nas z adresu e-mail, na który masz konto. Prośby o zwrot rozpatrujemy indywidualnie, szczegóły są w dokumencie Zwroty."
          }
        ]
      },
      {
        title: "E-booki, szkolenia i kontakt",
        items: [
          {
            question: "Kiedy będzie e-book?",
            answer: "Zapisz się na liście na stronie e-booka i potwierdź adres. Dostaniesz jedną wiadomość z datą premiery i ceną. Zapis jest bezpłatny, a wypiszesz się jednym kliknięciem."
          },
          {
            question: "Czy prowadzicie szkolenia dla trenerów?",
            answer: "Tak: warsztaty z rond i stałych fragmentów, wdrożenie TMC Studio w akademii i analiza gry drużyny, po polsku, angielsku albo hiszpańsku. Napisz do nas z terminem i liczbą osób."
          },
          {
            question: "Kto stoi za Tactics Made Clear?",
            answer: "Krystian Rubajczyk, trener UEFA A, analityk i doktor nauk o kulturze fizycznej, razem ze spółką SPORTPREDICTOR sp. z o.o. z Wrocławia, która prowadzi sklep. Dane firmy są na stronie Dane firmy."
          }
        ]
      }
    ],
    contactTitle: "Nie ma tu odpowiedzi?",
    contactBody: "Napisz na {email}. Czytamy każdą wiadomość i zwykle odpowiadamy w ciągu dwóch dni roboczych."
  },
  es: {
    metaTitle: "Preguntas frecuentes | Tactics Made Clear",
    metaDescription: "Una cuenta para TMC Studio y las tres bibliotecas — Rondopedia, Throwinpedia y Defensopedia: qué es gratis, qué incluye el Pass, facturas para clubes, el libro digital y cómo contactarnos.",
    navLabel: "Preguntas frecuentes",
    title: "Preguntas frecuentes",
    body: "Tactics Made Clear es una familia de herramientas para entrenadores de fútbol. Aquí verás cómo encajan y cómo comprar, gestionar y cancelar.",
    sections: [
      {
        title: "Herramientas y cuenta",
        items: [
          {
            question: "¿Qué es Tactics Made Clear?",
            answer: "TMC Studio, una pizarra táctica y editor de ejercicios con animación, y tres bibliotecas gratuitas: Rondopedia con rondos, Throwinpedia con jugadas de saque de banda por zona del campo y Defensopedia con ejercicios defensivos en diez fases. En esta tienda están la cuenta, el Pass y los libros digitales."
          },
          {
            question: "¿Necesito una cuenta para cada herramienta?",
            answer: "No. Una cuenta sirve para TMC Studio, las tres bibliotecas y esta tienda. Inicias sesión en cada sitio por separado, pero es la misma cuenta, las mismas suscripciones y las mismas facturas."
          },
          {
            question: "¿Qué puedo hacer gratis?",
            answer: "Usar completos todos los rondos, jugadas de saque y ejercicios defensivos gratuitos, sin iniciar sesión. Con una cuenta gratuita además guardas ejercicios, imprimes fichas A4, preparas hasta 3 planes por biblioteca y dibujas tus propios ejercicios en TMC Studio Free (hasta 3 proyectos)."
          },
          {
            question: "¿Cómo inicio sesión?",
            answer: "Con Google o con un enlace que te enviamos al correo. No hay contraseña que recordar. El enlace sirve una vez, durante una hora."
          }
        ]
      },
      {
        title: "Pass y suscripciones",
        items: [
          {
            question: "¿Qué incluye el Pass?",
            answer: "Rondopedia Premium, Throwinpedia Premium, Defensopedia Premium y TMC Studio Pro en una sola suscripción, con una sola factura. Cada biblioteca tiene su propio plan Premium."
          },
          {
            question: "Ya pago TMC Studio Pro. ¿Puedo pasarme al Pass?",
            answer: "Sí. Escríbenos antes de comprar y te cambiamos para que no pagues dos veces TMC Studio Pro."
          },
          {
            question: "¿Cómo funcionan los 7 días gratis?",
            answer: "Premium y el Pass empiezan con 7 días gratis, una vez por persona y producto. Te avisamos por correo 3 días antes del primer pago, y cancelar antes no cuesta nada."
          },
          {
            question: "¿Dónde gestiono o cancelo una suscripción?",
            answer: "En la página de tu cuenta, con el botón Gestionar en Stripe. Allí cambias entre mensual y anual, cambias la tarjeta, descargas facturas y cancelas. Tras cancelar, el acceso dura hasta el final del periodo pagado."
          }
        ]
      },
      {
        title: "Pagos y facturas",
        items: [
          {
            question: "¿Cómo puedo pagar?",
            answer: "Con tarjeta a través de Stripe. Nunca vemos ni guardamos el número de tu tarjeta."
          },
          {
            question: "¿Puedo recibir factura a nombre de mi club o empresa?",
            answer: "Sí. Introduce el nombre de la empresa, la dirección y el número fiscal al pagar y aparecerán en la factura. Las facturas se emiten automáticamente tras cada pago."
          },
          {
            question: "Somos un club o una academia. ¿Hay oferta para equipos?",
            answer: "TMC Studio Team da cuentas a todo el cuerpo técnico, bibliotecas compartidas y una sola factura para el club. Escríbenos y lo configuramos contigo."
          },
          {
            question: "¿Puedo pedir un reembolso?",
            answer: "Escríbenos desde el correo de tu cuenta. Las solicitudes de reembolso se estudian caso por caso; los detalles están en el documento de Reembolsos."
          }
        ]
      },
      {
        title: "Libros digitales, formación y contacto",
        items: [
          {
            question: "¿Cuándo sale el libro digital?",
            answer: "Apúntate en la página del libro digital y confirma tu correo. Recibirás un único mensaje con la fecha de lanzamiento y el precio. Apuntarse es gratis y puedes darte de baja con un clic."
          },
          {
            question: "¿Organizáis formación para entrenadores?",
            answer: "Sí: talleres de rondos y balón parado, implantación de TMC Studio en una academia y análisis del juego del equipo, en polaco, inglés o español. Escríbenos con la fecha y el tamaño del grupo."
          },
          {
            question: "¿Quién está detrás de Tactics Made Clear?",
            answer: "Krystian Rubajczyk, entrenador UEFA A, analista y doctor en ciencias de la actividad física, junto con SPORTPREDICTOR sp. z o.o. de Breslavia (Polonia), que gestiona la tienda. Los datos de la empresa están en la página de Datos de la empresa."
          }
        ]
      }
    ],
    contactTitle: "¿No encuentras la respuesta?",
    contactBody: "Escribe a {email}. Leemos todos los mensajes y solemos responder en dos días laborables."
  }
};
const STUDIO_URL = "https://tmcstudio.app";
function studioUrl(language) {
  const params = new URLSearchParams({
    utm_source: "tacticsmadeclear.store",
    utm_medium: "referral",
    utm_campaign: "store",
    lang: language
  });
  return `${STUDIO_URL}/?${params.toString()}`;
}
const CONTACT_EMAIL = "support@tacticsmadeclear.store";
const tools = [
  { name: "TMC Studio", url: STUDIO_URL, logo: "/logo-mark.svg", theme: "studio" },
  { name: "Rondopedia", url: "https://rondopedia.com/", logo: "/rondopedia.svg", theme: "rondo" },
  { name: "Throwinpedia", url: "https://throwinpedia.com/", logo: "/throwinpedia.svg", theme: "throwin" },
  { name: "Defensopedia", url: "https://defensopedia.com/", logo: "/defensopedia.svg", theme: "defence" }
];
function toolUrl(tool, language) {
  return tool.theme === "studio" ? studioUrl(language) : new URL(pathForLanguage(language), tool.url).href;
}
const storeCopy = {
  pl: {
    description: "Narzędzia i wiedza dla trenerów piłki nożnej. Od trenera, dla trenerów.",
    motto: "Od trenera, dla trenerów",
    title: "Taktyka, którą widać.",
    heroLines: ["Taktyka,", "którą widać."],
    intro: "Rysuj ćwiczenia w TMC Studio, bierz gotowe ronda z Rondopedii, schematy autów z Throwinpedii i ćwiczenia obronne z Defensopedii. Za darmo na start. Jedno konto do wszystkiego.",
    author: "Tworzy",
    authorRole: ", trener UEFA A i analityk",
    byline: "Kim jestem",
    products: "Produkty",
    ebooks: "E-booki",
    about: "O mnie",
    passPricing: "Pass i cennik",
    login: "Zaloguj",
    signup: "Zacznij za darmo",
    account: "Moje konto",
    accountShort: "Konto",
    language: "Język",
    navigation: "Nawigacja po stronie",
    home: "Start",
    family: "Rodzina TMC",
    footerFamily: "Część rodziny Tactics Made Clear",
    help: "Pomoc i prawo",
    legal: ["Regulamin", "Prywatność", "Cookies", "Zwroty", "Dane firmy i kontakt"],
    store: "Sklep i e-booki",
    contact: "Kontakt",
    search: "Szukaj",
    saved: "Zapisane",
    productsTitle: "Cztery narzędzia na trening. Zacznij za darmo.",
    productsIntro: "Zacznij od tego, czego potrzebujesz na najbliższy trening. Premium dokładasz dopiero, gdy chcesz więcej.",
    productsCopy: [
      ["Rysuj, animuj i drukuj własne ćwiczenia i konspekty. W przeglądarce, na tablecie i na komputerze.", "Free na zawsze", "Otwórz TMC Studio"],
      ["Biblioteka rond z diagramami, progresjami i wersjami wiekowymi. Filtrujesz po liczbie zawodników i celu.", "Darmowe ronda w całości", "Przeglądaj ronda"],
      ["Schematy rzutów z autu krok po kroku, z animacją, rolami i sygnałem. Wybierasz strefę boiska i cel.", "Darmowe schematy w całości", "Przeglądaj auty"],
      ["Ćwiczenia obronne w dziesięciu działach, od wysokiego pressingu po obronę pola karnego i grę bramkarza.", "Darmowe ćwiczenia w całości", "Przeglądaj ćwiczenia"]
    ],
    workflowTitle: "Jedno konto. Narzędzia, które ze sobą rozmawiają.",
    workflowIntro: "Ćwiczenie z biblioteki otwierasz w TMC Studio jednym kliknięciem i dopasowujesz do swojej drużyny. Zapisane ćwiczenia, plany i subskrypcje są w jednym miejscu.",
    steps: [
      ["Znajdź", "Rondo, schemat autu albo ćwiczenie obronne w bibliotece, po liczbie zawodników, celu i strefie."],
      ["Dopasuj", "Otwórz w TMC Studio, zmień ustawienie, pole i liczbę zawodników pod swój zespół."],
      ["Poprowadź", "Wydrukuj kartę A4 na boisko albo pokaż animację zawodnikom na tablecie."]
    ],
    passTitle: "Trzy biblioteki i TMC Studio Pro.",
    month: "miesiąc",
    year: "rok",
    yearlyOption: "{price} rocznie",
    premiumFrom: "Premium od {price} / mies.",
    passCta: "Wypróbuj 7 dni za darmo",
    ebookLabel: "E-booki · wkrótce",
    ebookTitle: "Cała metodyka w trzech książkach.",
    ebookIntro: "Trzy praktyczne przewodniki: jak budować ronda w całym procesie szkolenia, jak zamieniać auty w okazje bramkowe i jak bronić w dziesięciu fazach gry. Dla zapisanych na listę: wcześniejszy dostęp i niższa cena.",
    books: [["Ronda.", "Przewodnik trenera"], ["Auty w ataku.", "Od schematu do bramki"], ["Obrona w 10 fazach.", "Od pressingu po grę bramkarza"]],
    notify: "Powiadom mnie",
    soon: "wkrótce",
    email: "Twój e-mail",
    ebookNote: "Jeden e-mail, gdy e-book będzie gotowy. Bez spamu.",
    freeDrill: "Za darmo, w całości",
    samples: ["Ronda z diagramem i progresjami", "Auty ze schematem i wariantami", "Obrona krok po kroku"],
    editor: "TMC Studio · Trening wtorek",
    editorStep: "Krok 2 z 3",
    missing: ["Tej strony nie ma.", "Wróć na start lub zobacz narzędzia i Pass."]
  },
  en: {
    description: "Tools and knowledge for football coaches. From a coach, for coaches.",
    motto: "From a coach, for coaches",
    title: "Tactics you can see.",
    heroLines: ["Tactics you", "can see."],
    intro: "Draw drills in TMC Studio, find ready-to-use rondos on Rondopedia, throw-in routines on Throwinpedia and defending drills on Defensopedia. Start free with one account for everything.",
    author: "Built by",
    authorRole: ", UEFA A coach and analyst",
    byline: "About me",
    products: "Products",
    ebooks: "E-books",
    about: "About",
    passPricing: "Pass and pricing",
    login: "Log in",
    signup: "Start for free",
    account: "My account",
    accountShort: "Account",
    language: "Language",
    navigation: "Site navigation",
    home: "Home",
    family: "TMC family",
    footerFamily: "Part of the Tactics Made Clear family",
    help: "Help and legal",
    legal: ["Terms", "Privacy", "Cookies", "Refunds", "Company details and contact"],
    store: "Shop and e-books",
    contact: "Contact",
    search: "Search",
    saved: "Saved",
    productsTitle: "Four coaching tools. Start free.",
    productsIntro: "Start with what you need for your next session. Add Premium when you want more.",
    productsCopy: [
      ["Draw, animate and print your drills and session plans on a tablet or computer, in your browser.", "Free forever", "Open TMC Studio"],
      ["A rondo library with diagrams, progressions and age-group variations. Filter by players and goal.", "Complete free rondos", "Browse rondos"],
      ["Step-by-step throw-in routines with animation, roles and cues. Choose a pitch zone and goal.", "Complete free routines", "Browse throw-ins"],
      ["Defending drills in ten sections, from high pressing to defending the box and goalkeeping.", "Free drills in full", "Browse defending drills"]
    ],
    workflowTitle: "One account. Tools that work together.",
    workflowIntro: "Open a drill from the library in TMC Studio in one click and adapt it to your squad. Find saved drills, plans and subscriptions together.",
    steps: [
      ["Find", "Find a rondo, throw-in routine or defending drill by player count, goal and zone."],
      ["Adapt", "Open it in TMC Studio and adjust the setup, area and player count for your team."],
      ["Coach", "Print an A4 card for the pitch or show your players the animation on a tablet."]
    ],
    passTitle: "Three libraries and TMC Studio Pro.",
    month: "month",
    year: "year",
    yearlyOption: "{price} a year",
    premiumFrom: "Premium from {price} / month",
    passCta: "Try 7 days free",
    ebookLabel: "E-books · coming soon",
    ebookTitle: "A complete coaching approach in three books.",
    ebookIntro: "Three practical guides to building rondos through the training process, turning throw-ins into scoring chances and defending across ten phases of play. Join the list for early access and a lower price.",
    books: [["Rondos.", "A coach’s guide"], ["Attacking throw-ins.", "From routine to goal"], ["Defending in 10 phases.", "From pressing to goalkeeping"]],
    notify: "Notify me",
    soon: "coming soon",
    email: "Your email",
    ebookNote: "One email when the e-book is ready. No spam.",
    freeDrill: "Free in full",
    samples: ["Rondos with diagrams and progressions", "Throw-ins with set-ups and variations", "Defending step by step"],
    editor: "TMC Studio · Tuesday training",
    editorStep: "Step 2 of 3",
    missing: ["This page is missing.", "Return to the home page or explore the tools and the Pass."]
  },
  es: {
    description: "Herramientas y conocimiento para entrenadores de fútbol. De un entrenador, para entrenadores.",
    motto: "De un entrenador, para entrenadores",
    title: "Táctica que se ve.",
    heroLines: ["Táctica", "que se ve."],
    intro: "Dibuja ejercicios en TMC Studio y encuentra rondos en Rondopedia, jugadas de saque de banda en Throwinpedia y ejercicios defensivos en Defensopedia. Empieza gratis con una sola cuenta.",
    author: "Creado por",
    authorRole: ", entrenador UEFA A y analista",
    byline: "Quién soy",
    products: "Productos",
    ebooks: "Libros digitales",
    about: "Sobre mí",
    passPricing: "Pass y precios",
    login: "Iniciar sesión",
    signup: "Empieza gratis",
    account: "Mi cuenta",
    accountShort: "Cuenta",
    language: "Idioma",
    navigation: "Navegación del sitio",
    home: "Inicio",
    family: "Familia TMC",
    footerFamily: "Parte de la familia Tactics Made Clear",
    help: "Ayuda y avisos legales",
    legal: ["Condiciones", "Privacidad", "Cookies", "Reembolsos", "Datos de la empresa y contacto"],
    store: "Tienda y libros digitales",
    contact: "Contacto",
    search: "Buscar",
    saved: "Guardados",
    productsTitle: "Cuatro herramientas. Empieza gratis.",
    productsIntro: "Empieza por lo que necesitas para tu próximo entrenamiento. Añade Premium cuando quieras más.",
    productsCopy: [
      ["Dibuja, anima e imprime tus ejercicios y planes en el navegador, desde la tableta o el ordenador.", "Gratis para siempre", "Abrir TMC Studio"],
      ["Biblioteca de rondos con diagramas, progresiones y variantes por categoría. Filtra por jugadores y objetivo.", "Rondos gratis completos", "Ver rondos"],
      ["Jugadas de saque de banda paso a paso, con animación, funciones y señales. Elige la zona y el objetivo.", "Jugadas gratis completas", "Ver saques de banda"],
      ["Ejercicios defensivos en diez fases, desde la presión alta hasta la defensa del área y el papel del portero.", "Ejercicios gratuitos completos", "Ver ejercicios defensivos"]
    ],
    workflowTitle: "Una cuenta. Herramientas que funcionan juntas.",
    workflowIntro: "Abre un ejercicio de la biblioteca en TMC Studio con un clic y adáptalo a tu equipo. Tus ejercicios guardados, planes y suscripciones están en un mismo lugar.",
    steps: [
      ["Encuentra", "Busca un rondo, un saque de banda o un ejercicio defensivo por número de jugadores, objetivo y zona."],
      ["Adapta", "Ábrelo en TMC Studio y ajusta la colocación, el espacio y el número de jugadores."],
      ["Entrena", "Imprime una ficha A4 para el campo o muestra la animación a tus jugadores en una tableta."]
    ],
    passTitle: "Tres bibliotecas y TMC Studio Pro.",
    month: "mes",
    year: "año",
    yearlyOption: "{price} al año",
    premiumFrom: "Premium desde {price} / mes",
    passCta: "Prueba 7 días gratis",
    ebookLabel: "Libros digitales · próximamente",
    ebookTitle: "Toda la metodología en tres libros.",
    ebookIntro: "Tres guías prácticas para desarrollar rondos en el proceso formativo, convertir los saques de banda en ocasiones de gol y defender en diez fases del juego. Apúntate a la lista para tener acceso anticipado y un precio menor.",
    books: [["Rondos.", "Guía del entrenador"], ["Saques de banda en ataque.", "De la jugada al gol"], ["Defensa en 10 fases.", "De la presión al portero"]],
    notify: "Avísame",
    soon: "próximamente",
    email: "Tu correo electrónico",
    ebookNote: "Un correo cuando el libro esté listo. Sin spam.",
    freeDrill: "Gratis y completo",
    samples: ["Rondos con diagrama y progresiones", "Saques de banda con esquema y variantes", "Defensa paso a paso"],
    editor: "TMC Studio · Entrenamiento del martes",
    editorStep: "Paso 2 de 3",
    missing: ["Esta página no existe.", "Vuelve al inicio o explora las herramientas y el Pass."]
  }
};
const storeAccountCopy = {
  en: {
    title: "Account and payments",
    tools: "Your tools",
    subscriptions: "Subscriptions",
    billing: "Payments and invoices",
    privacy: "Data and privacy",
    profile: "Profile",
    shared: "One account for TMC Studio, Rondopedia, Throwinpedia and Defensopedia",
    manage: "Manage",
    seePremium: "See Premium",
    seePass: "Explore TMC Pass",
    pass: "All three Premium libraries — Rondopedia, Throwinpedia and Defensopedia — and TMC Studio Pro with TMC Pass.",
    freeDetails: ["Free rondos, saved drills and A4 printing", "Free routines, saved drills and A4 printing", "Tactics and drill editor", "Free defending drills, saving and A4 printing"],
    noBilling: "You do not have a Stripe billing account yet.",
    delete: "Delete my account",
    cancel: "Cancel",
    deleteBody: "This permanently deletes your account across all TMC sites and cancels your subscriptions.",
    deleteConfirm: "Permanently delete account",
    studioClub: "Transfer ownership of your club in TMC Studio before deleting your account."
  },
  pl: {
    title: "Konto i płatności",
    tools: "Twoje narzędzia",
    subscriptions: "Subskrypcje",
    billing: "Płatności i faktury",
    privacy: "Dane i prywatność",
    profile: "Profil",
    shared: "Jedno konto dla TMC Studio, Rondopedii, Throwinpedii i Defensopedii",
    manage: "Zarządzaj",
    seePremium: "Zobacz Premium",
    seePass: "Zobacz TMC Pass",
    pass: "TMC Pass obejmuje trzy biblioteki Premium i TMC Studio Pro.",
    freeDetails: ["Darmowe ronda w całości, zapis i druk", "Darmowe schematy w całości, zapis i druk", "Edytor taktyki i ćwiczeń", "Darmowe ćwiczenia obronne, zapis i druk"],
    noBilling: "Nie masz jeszcze konta rozliczeniowego w Stripe.",
    delete: "Usuń moje konto",
    cancel: "Anuluj",
    deleteBody: "To trwale usunie konto we wszystkich serwisach TMC i anuluje Twoje subskrypcje.",
    deleteConfirm: "Usuń konto na stałe",
    studioClub: "Przekaż własność klubu w TMC Studio, zanim usuniesz konto."
  },
  es: {
    title: "Cuenta y pagos",
    tools: "Tus herramientas",
    subscriptions: "Suscripciones",
    billing: "Pagos y facturas",
    privacy: "Datos y privacidad",
    profile: "Perfil",
    shared: "Una cuenta para TMC Studio, Rondopedia, Throwinpedia y Defensopedia",
    manage: "Gestionar",
    seePremium: "Ver Premium",
    seePass: "Explorar TMC Pass",
    pass: "Las tres bibliotecas Premium — Rondopedia, Throwinpedia y Defensopedia — y TMC Studio Pro con TMC Pass.",
    freeDetails: ["Rondos gratuitos, ejercicios guardados e impresión A4", "Jugadas gratuitas, ejercicios guardados e impresión A4", "Editor de tácticas y ejercicios", "Ejercicios defensivos gratuitos, guardado e impresión A4"],
    noBilling: "Todavía no tienes una cuenta de facturación en Stripe.",
    delete: "Eliminar mi cuenta",
    cancel: "Cancelar",
    deleteBody: "Esto elimina tu cuenta de forma permanente en todos los sitios de TMC y cancela tus suscripciones.",
    deleteConfirm: "Eliminar cuenta definitivamente",
    studioClub: "Transfiere la propiedad de tu club en TMC Studio antes de eliminar tu cuenta."
  }
};
function sharedCopy(language) {
  const c = storeCopy[language];
  return {
    metaTitle: `Tactics Made Clear | ${c.title}`,
    metaDescription: c.description,
    tagline: c.motto,
    heroTitle: c.title,
    heroBody: c.intro,
    featuresTitle: c.productsTitle,
    features: [],
    statusTitle: c.soon,
    statusBody: c.ebookNote,
    tmcCtaBody: c.description,
    tmcCtaButton: c.signup,
    accountTitle: storeAccountCopy[language].title,
    faq: storeFaq[language],
    footerFamily: c.footerFamily,
    footerContact: c.contact,
    languageLabel: c.language,
    nav: {
      navigation: c.navigation,
      home: c.home,
      library: c.products,
      premium: "Pass",
      account: c.account,
      signIn: c.login,
      signUp: c.signup,
      help: c.help,
      legal: c.legal,
      family: c.family,
      store: c.store,
      seePremium: c.passPricing,
      studioTitle: "TMC Studio",
      openStudio: c.productsCopy[0][2],
      studioBody: c.productsCopy[0][0]
    },
    notFound: {
      metaTitle: `404 | ${c.missing[0]}`,
      metaDescription: c.missing[1],
      title: c.missing[0],
      body: c.missing[1],
      searchLabel: c.search,
      searchPlaceholder: c.search,
      searchButton: c.search,
      suggestionsTitle: c.products,
      suggestionHome: c.home,
      suggestionPremium: c.passPricing,
      suggestionSibling: "Rondopedia"
    }
  };
}
const metadata = {
  id: "store",
  domain: "tacticsmadeclear.store",
  name: "Tactics Made Clear",
  wordmark: ["Tactics Made Clear", ""],
  logoMark: "/logo-mark.svg",
  wordmarkSvg: { light: "/brand/tactics-made-clear-on-light.svg", dark: "/brand/tactics-made-clear-on-dark.svg", width: 252, height: 24 },
  contactEmail: CONTACT_EMAIL,
  login: siteLoginCopy({
    en: "One account for TMC Studio, Rondopedia, Throwinpedia and Defensopedia. Manage your subscriptions here too.",
    pl: "Jedno konto do TMC Studio, Rondopedii, Throwinpedii i Defensopedii. Tu zarządzasz też subskrypcjami.",
    es: "Una cuenta para TMC Studio, Rondopedia, Throwinpedia y Defensopedia. Gestiona también tus suscripciones aquí."
  }),
  copy: { en: sharedCopy("en"), pl: sharedCopy("pl"), es: sharedCopy("es") }
};
const ebookRoutes = [
  { name: "ebook", slug: "50-rondos" },
  { name: "ebook", slug: "throw-ins" },
  { name: "ebook", slug: "defending" }
];
const ebookRoute = ebookRoutes[0];
const author = "Krystian Rubajczyk";
const photoCredit = "fot. Śląsk Wrocław";
const career = [
  ["2026/27", "Śląsk Wrocław II"],
  ["2025/26", "Śląsk Wrocław S.A."],
  ["2025–2026", "Szkoła Trenerów PZPN"],
  ["2024–2026", "Śląsk Wrocław, Akademia"],
  ["2023–2024", "Śląsk Wrocław"],
  ["2022–2023", "Albacete Balompié"],
  ["2021", "Bytovia Bytów"],
  ["2018–2020", "Śląsk Wrocław"],
  ["2016–2018", "Polonia Wrocław"]
];
const journals = ["Journal of Human Kinetics", "Journal of Sports Science and Medicine", "Frontiers in Psychology"];
const aboutCopy = {
  pl: {
    degree: "dr",
    intro: "Trener z licencją UEFA A, analityk i doktor AWF we Wrocławiu. Pracowałem w akademiach i sztabach w Polsce i w Hiszpanii. Tactics Made Clear to narzędzia, których sam potrzebowałem: proste, czytelne i gotowe na boisko.",
    invite: "Zaproś mnie na szkolenie",
    products: "Moje narzędzia",
    highlights: [["UEFA A", "licencja trenerska"], ["dr", "AWF Wrocław"], ["PZPN", "wykładowca Szkoły Trenerów"], ["PL · ES", "praca w dwóch krajach"]],
    rolesTitle: "Trzy role, jedno podejście",
    roles: [
      ["Trener", "Od akademii do sztabu seniorów", "Prowadziłem grupy młodzieżowe, w sezonie 2025/26 byłem trenerem analitykiem pierwszej drużyny Śląska Wrocław (awans do Ekstraklasy), a dziś jestem drugim trenerem drugiej drużyny Śląska. Ćwiczenia w Rondopedii, Throwinpedii i Defensopedii opisuję tak, jak prowadzę je na boisku."],
      ["Analityk", "Gra opisana tak, żeby zawodnik zrozumiał", "Założyłem i jako pierwszy koordynowałem dział analiz w Akademii Śląska Wrocław. Uczę na kursie Trener Analityk w Szkole Trenerów PZPN. Stąd diagramy krok po kroku i jeden sygnał zamiast trzech stron tekstu."],
      ["Naukowiec", "Rozwój i selekcja młodych zawodników", "Doktorat na AWF we Wrocławiu. Zajmuję się rozwojem i selekcją młodych zawodników, w tym efektem daty urodzenia."]
    ],
    career: "Kariera",
    jobs: ["II trener drugiej drużyny (obecnie)", "trener analityk pierwszej drużyny · awans do Ekstraklasy", "wykładowca na kursie Trener Analityk (edycje 2025 i 2026)", "założyciel i pierwszy koordynator działu analiz", "II trener U19", "trener-analityk w akademii, Hiszpania", "II trener, II liga · doktorat na AWF Wrocław", "II trener CLJ U18", "koordynator i trener U15"],
    education: "Wykształcenie i licencje",
    qualifications: [["Doktor nauk o kulturze fizycznej", "Akademia Wychowania Fizycznego we Wrocławiu"], ["Licencja UEFA A", "Polski Związek Piłki Nożnej"], ["Trener Analityk", "Szkoła Trenerów PZPN"]],
    placements: "Staże",
    nationalTeam: "Reprezentacja Polski U16",
    research: "Publikacje naukowe",
    articles: "Artykuły m.in. w {first}, {second} i {third}.",
    scholar: "Pełna lista publikacji (Google Scholar)",
    tools: "Co stworzyłem",
    toolsDescriptions: ["Edytor taktyki i ćwiczeń z animacją", "Darmowa biblioteka rond", "Schematy rzutów z autu", "Ćwiczenia obronne"],
    training: "Szkolenia i współpraca",
    trainingTitle: "Szkolenie dla trenerów klubu albo konsultacja analityczna",
    trainingBody: "Warsztaty z rond i stałych fragmentów, wdrożenie TMC Studio w akademii, analiza gry drużyny. Po polsku, angielsku albo hiszpańsku.",
    homeBio: "Trener UEFA A, analityk i naukowiec z AWF Wrocław. Pracowałem w akademiach i sztabach w Polsce i w Hiszpanii. Tactics Made Clear to narzędzia, których sam potrzebowałem na co dzień: proste, czytelne i gotowe na boisko.",
    bioTags: ["Licencja UEFA A", "Doktor nauk o kulturze fizycznej, AWF Wrocław", "Wykładowca Szkoły Trenerów PZPN (kurs Trener Analityk)", "Założyciel działu analiz Akademii Śląska Wrocław", "Hiszpański i angielski"],
    researchShort: "W badaniach zajmuję się rozwojem i selekcją młodych zawodników, w tym efektem daty urodzenia.",
    homeProducts: "Zobacz narzędzia",
    trainingForm: ["Klub lub organizacja", "E-mail", "Czego potrzebujesz?", "Wyślij zapytanie", "Formularz otworzy szkic wiadomości w Twojej poczcie."]
  },
  en: {
    degree: "Dr",
    intro: "I am a UEFA A licensed coach, analyst and PhD graduate of Wrocław University of Health and Sport Sciences. I have worked in academies and coaching staffs in Poland and Spain. Tactics Made Clear builds the tools I needed myself: simple, clear and ready for the pitch.",
    invite: "Invite me to run a workshop",
    products: "My tools",
    highlights: [["UEFA A", "coaching licence"], ["PhD", "AWF Wrocław"], ["PZPN", "Coaching School lecturer"], ["PL · ES", "worked in two countries"]],
    rolesTitle: "Three roles, one approach",
    roles: [
      ["Coach", "From the academy to the senior staff", "I coached youth teams and served as first-team analyst at Śląsk Wrocław in 2025/26, when the team earned promotion to the Ekstraklasa. I am now assistant coach of the reserves. I describe drills in Rondopedia, Throwinpedia and Defensopedia the way I coach them on the pitch."],
      ["Analyst", "Explain the game so players understand it", "I founded and was the first coordinator of the analysis department at Śląsk Wrocław Academy. I teach on the Coach Analyst course at the PZPN Coaching School. That is why the diagrams go step by step and use a single cue instead of three pages of text."],
      ["Researcher", "Development and selection of young players", "I earned a PhD at the Wrocław University of Health and Sport Sciences. I study the development and selection of young players, including the relative age effect."]
    ],
    career: "Career",
    jobs: ["reserve-team assistant coach (current)", "first-team coach analyst · promotion to the Ekstraklasa", "Coach Analyst course lecturer (2025 and 2026 editions)", "founder and first coordinator of the analysis department", "U19 assistant coach", "academy coach analyst, Spain", "assistant coach, second league · PhD at AWF Wrocław", "CLJ U18 assistant coach", "coordinator and U15 coach"],
    education: "Education and licences",
    qualifications: [["PhD in physical culture sciences", "Wrocław University of Health and Sport Sciences"], ["UEFA A licence", "Polish Football Association"], ["Coach Analyst", "PZPN Coaching School"]],
    placements: "Placements",
    nationalTeam: "Poland U16 national team",
    research: "Research publications",
    articles: "Articles include work in {first}, {second} and {third}.",
    scholar: "Full publication list (Google Scholar)",
    tools: "What I built",
    toolsDescriptions: ["Animated tactics and drill editor", "Free rondo library", "Throw-in routines", "Defending drills"],
    training: "Workshops and collaboration",
    trainingTitle: "A workshop for club coaches or an analysis consultation",
    trainingBody: "Workshops on rondos and set pieces, TMC Studio implementation at an academy, and analysis of team play. In Polish, English or Spanish.",
    homeBio: "UEFA A coach, analyst and researcher from AWF Wrocław. I have worked in academies and coaching staffs in Poland and Spain. Tactics Made Clear builds the tools I needed every day: simple, clear and ready for the pitch.",
    bioTags: ["UEFA A licence", "PhD in physical culture sciences, AWF Wrocław", "PZPN Coaching School lecturer (Coach Analyst course)", "Founded Śląsk Wrocław Academy’s analysis department", "Spanish and English"],
    researchShort: "I study the development and selection of young players, including the relative age effect.",
    homeProducts: "Explore the tools",
    trainingForm: ["Club or organisation", "Email", "What do you need?", "Send an enquiry", "The form opens a draft in your email app."]
  },
  es: {
    degree: "Dr.",
    intro: "Entrenador con licencia UEFA A, analista y doctor por la Universidad de Ciencias de la Salud y del Deporte de Breslavia. He trabajado en canteras y cuerpos técnicos de Polonia y España. Tactics Made Clear reúne las herramientas que yo necesitaba: sencillas, claras y listas para el campo.",
    invite: "Invítame a impartir un taller",
    products: "Mis herramientas",
    highlights: [["UEFA A", "licencia de entrenador"], ["Dr.", "AWF Wrocław"], ["PZPN", "docente de la Escuela de Entrenadores"], ["PL · ES", "trabajo en dos países"]],
    rolesTitle: "Tres funciones, un enfoque",
    roles: [
      ["Entrenador", "De la cantera al cuerpo técnico sénior", "Entrené a equipos juveniles y fui entrenador analista del primer equipo del Śląsk Wrocław en 2025/26, la temporada del ascenso a la Ekstraklasa. Ahora soy segundo entrenador del filial. Describo los ejercicios de Rondopedia, Throwinpedia y Defensopedia tal como los dirijo en el campo."],
      ["Analista", "Explicar el juego para que el jugador lo entienda", "Fundé el departamento de análisis de la Academia del Śląsk Wrocław y fui su primer coordinador. Doy clases en el curso de Entrenador Analista de la Escuela de Entrenadores de la PZPN. De ahí los diagramas paso a paso y una señal en lugar de tres páginas de texto."],
      ["Investigador", "Desarrollo y selección de jóvenes futbolistas", "Me doctoré en la Universidad de Ciencias de la Salud y del Deporte de Breslavia. Estudio el desarrollo y la selección de jugadores jóvenes, incluido el efecto de la edad relativa."]
    ],
    career: "Trayectoria",
    jobs: ["segundo entrenador del filial (actualmente)", "entrenador analista del primer equipo · ascenso a la Ekstraklasa", "docente del curso de Entrenador Analista (ediciones de 2025 y 2026)", "fundador y primer coordinador del departamento de análisis", "segundo entrenador sub-19", "entrenador analista en la cantera, España", "segundo entrenador, segunda liga · doctorado en AWF Wrocław", "segundo entrenador sub-18 en la CLJ", "coordinador y entrenador sub-15"],
    education: "Formación y licencias",
    qualifications: [["Doctor en ciencias de la cultura física", "Universidad de Ciencias de la Salud y del Deporte de Breslavia"], ["Licencia UEFA A", "Federación Polaca de Fútbol"], ["Entrenador Analista", "Escuela de Entrenadores de la PZPN"]],
    placements: "Estancias",
    nationalTeam: "Selección polaca sub-16",
    research: "Publicaciones científicas",
    articles: "Artículos publicados, entre otras revistas, en {first}, {second} y {third}.",
    scholar: "Lista completa de publicaciones (Google Scholar)",
    tools: "Qué he creado",
    toolsDescriptions: ["Editor animado de táctica y ejercicios", "Biblioteca gratuita de rondos", "Jugadas de saque de banda", "Ejercicios defensivos"],
    training: "Formación y colaboración",
    trainingTitle: "Taller para entrenadores de club o consulta de análisis",
    trainingBody: "Talleres de rondos y balón parado, implantación de TMC Studio en la cantera y análisis del juego del equipo. En polaco, inglés o español.",
    homeBio: "Entrenador UEFA A, analista e investigador de AWF Wrocław. He trabajado en canteras y cuerpos técnicos de Polonia y España. Tactics Made Clear reúne las herramientas que necesitaba a diario: sencillas, claras y listas para el campo.",
    bioTags: ["Licencia UEFA A", "Doctor en ciencias de la cultura física, AWF Wrocław", "Docente de la Escuela de Entrenadores de la PZPN (curso de Entrenador Analista)", "Fundador del departamento de análisis de la Academia del Śląsk Wrocław", "Español e inglés"],
    researchShort: "Estudio el desarrollo y la selección de jóvenes futbolistas, incluido el efecto de la edad relativa.",
    homeProducts: "Ver las herramientas",
    trainingForm: ["Club u organización", "Correo electrónico", "¿Qué necesitas?", "Enviar consulta", "El formulario abre un borrador en tu aplicación de correo."]
  }
};
const pricingCopy = {
  pl: {
    eyebrow: "Premium jest dodatkiem, nie warunkiem",
    title: "Za darmo znaczy za darmo. Premium, gdy chcesz więcej.",
    body: "Każde darmowe ćwiczenie jest dostępne w całości, bez logowania. Premium dodaje kolekcje z wideo i plany na sezon. Jedno konto działa na wszystkich stronach.",
    cycle: "Okres rozliczeniowy",
    monthly: "Miesięcznie",
    yearly: "Rocznie",
    saving: "{percent}% taniej rocznie",
    free: "Darmowy",
    freeBody: "Dla każdego trenera, na zawsze.",
    freeFeatures: ["Wszystkie darmowe ronda, auty i ćwiczenia obronne w całości, bez logowania", "Zapisywanie, karty A4 i plan treningu", "TMC Studio Free: rysuj własne ćwiczenia (do 3 projektów)"],
    libraryBodies: ["Dla trenerów, którzy prowadzą ronda co tydzień.", "Dla trenerów, którzy grają o każdy stały fragment.", "Dla trenerów pracujących nad obroną zespołową i indywidualną."],
    libraryFeatures: [["Wszystko z planu Darmowy", "Kolekcje Premium rond z wideo z treningu", "Plan rond na cały sezon i progresje wiekowe"], ["Wszystko z planu Darmowy", "Schematy Premium z wideo meczowym", "Plan autów na sezon dla Twojej drużyny"], ["Wszystko z planu Darmowy", "Ćwiczenia i kolekcje Premium z obrony", "Plany treningowe bez limitu"]],
    badge: "Najlepsza wartość",
    passBody: "Wszystkie trzy biblioteki i TMC Studio Pro w jednym.",
    studioFeature: "TMC Studio Pro: bez limitu projektów, zapis animacji w 2,5D i eksport PDF",
    notes: ["Faktura VAT automatycznie", "Przypomnienie e-mailem przed końcem próby", "Anulujesz jednym kliknięciem"],
    comparison: "Porównanie planów",
    features: "Co dostajesz",
    withAccount: "z kontem",
    oneLibrary: "jedna biblioteka",
    allLibraries: "wszystkie trzy biblioteki",
    season: "Plan na sezon i kolejność ćwiczeń",
    trial: "Okres próbny",
    days: "7 dni",
    yes: "Tak",
    no: "Brak",
    club: "Klub albo akademia?",
    clubBody: "Konta dla całego sztabu, wspólne biblioteki i faktura na klub: TMC Studio Team.",
    write: "Napisz do nas",
    faq: "Pytania przed zakupem",
    questions: [
      ["Czy darmowe ćwiczenia kiedyś staną się płatne?", "Darmowe ćwiczenia są w całości dostępne bez logowania. Premium dodaje osobne kolekcje."],
      ["Jak działa 7 dni za darmo?", "Możesz wypróbować Premium lub Pass przez 7 dni. Przed końcem próby wyślemy przypomnienie."],
      ["Czy jedno konto działa na Rondopedii, Throwinpedii, Defensopedii i w TMC Studio?", "Tak, wszystkie narzędzia korzystają z jednego konta TMC."],
      ["Mam już TMC Studio Pro. Co z Passem?", "Pass obejmuje TMC Studio Pro. Jeśli masz już subskrypcję, skontaktuj się z nami."],
      ["Jak anulować subskrypcję?", "Subskrypcję możesz anulować w ustawieniach konta."],
      ["Czy dostanę fakturę?", "Fakturę VAT otrzymasz automatycznie."]
    ]
  },
  en: {
    eyebrow: "Premium is optional",
    title: "Free means free. Premium when you want more.",
    body: "Every free drill is available in full without signing in. Premium adds video collections and season plans. One account works across the sites.",
    cycle: "Billing cycle",
    monthly: "Monthly",
    yearly: "Yearly",
    saving: "Save {percent}% annually",
    free: "Free",
    freeBody: "For every coach, forever.",
    freeFeatures: ["All free rondos, throw-ins and defending drills in full without signing in", "Saving, A4 drill cards and training plans", "TMC Studio Free: draw your own drills (up to 3 projects)"],
    libraryBodies: ["For coaches who run rondos every week.", "For coaches who work on every set piece.", "For coaches working on team and individual defending."],
    libraryFeatures: [["Everything in Free", "Premium rondo collections with training videos", "Season-long rondo plans and age progressions"], ["Everything in Free", "Premium routines with match videos", "A season-long throw-in plan for your team"], ["Everything in Free", "Premium defending drills and collections", "Unlimited training plans"]],
    badge: "Best value",
    passBody: "All three libraries and TMC Studio Pro in one.",
    studioFeature: "TMC Studio Pro: unlimited projects, animations saved in 2.5D and PDF export",
    notes: ["Automatic VAT invoice", "Email reminder before your trial ends", "Cancel in one click"],
    comparison: "Compare plans",
    features: "What you get",
    withAccount: "with an account",
    oneLibrary: "one library",
    allLibraries: "all three libraries",
    season: "Season plan and drill sequence",
    trial: "Trial period",
    days: "7 days",
    yes: "Yes",
    no: "No",
    club: "Club or academy?",
    clubBody: "Accounts for the whole staff, shared libraries and club invoicing with TMC Studio Team.",
    write: "Contact us",
    faq: "Questions before buying",
    questions: [
      ["Will free drills ever become paid?", "Free drills are available in full without signing in. Premium adds separate collections."],
      ["How do the 7 free days work?", "Try Premium or Pass for 7 days. We send a reminder before the trial ends."],
      ["Does one account work on Rondopedia, Throwinpedia, Defensopedia and TMC Studio?", "Yes. All the tools use one TMC account."],
      ["I already have TMC Studio Pro. What about Pass?", "Pass includes TMC Studio Pro. If you already subscribe, contact us."],
      ["How do I cancel?", "You can cancel your subscription in your account settings."],
      ["Will I get an invoice?", "You receive a VAT invoice automatically."]
    ]
  },
  es: {
    eyebrow: "Premium es opcional",
    title: "Gratis significa gratis. Premium cuando quieras más.",
    body: "Cada ejercicio gratuito está disponible completo sin iniciar sesión. Premium añade colecciones con vídeo y planes de temporada. Una cuenta sirve para todos los sitios.",
    cycle: "Periodo de facturación",
    monthly: "Mensual",
    yearly: "Anual",
    saving: "Ahorra un {percent}% al año",
    free: "Gratis",
    freeBody: "Para todos los entrenadores, para siempre.",
    freeFeatures: ["Todos los rondos, saques y ejercicios defensivos gratuitos, completos y sin iniciar sesión", "Guardado, fichas A4 y planes de entrenamiento", "TMC Studio Free: dibuja tus propios ejercicios (hasta 3 proyectos)"],
    libraryBodies: ["Para entrenadores que trabajan rondos cada semana.", "Para entrenadores que trabajan todas las jugadas a balón parado.", "Para entrenadores que trabajan la defensa colectiva e individual."],
    libraryFeatures: [["Todo lo del plan Gratis", "Colecciones Premium de rondos con vídeos de entrenamiento", "Plan de rondos para la temporada y progresiones por edad"], ["Todo lo del plan Gratis", "Jugadas Premium con vídeos de partidos", "Plan de saques de banda de temporada para tu equipo"], ["Todo lo del plan Gratis", "Ejercicios y colecciones de defensa Premium", "Planes de entrenamiento ilimitados"]],
    badge: "Mejor opción",
    passBody: "Las tres bibliotecas y TMC Studio Pro en un solo plan.",
    studioFeature: "TMC Studio Pro: proyectos ilimitados, animaciones guardadas en 2,5D y exportación PDF",
    notes: ["Factura con IVA automática", "Recordatorio por correo antes del fin de la prueba", "Cancela con un clic"],
    comparison: "Compara los planes",
    features: "Qué incluye",
    withAccount: "con una cuenta",
    oneLibrary: "una biblioteca",
    allLibraries: "las tres bibliotecas",
    season: "Plan de temporada y secuencia de ejercicios",
    trial: "Periodo de prueba",
    days: "7 días",
    yes: "Sí",
    no: "No",
    club: "¿Club o academia?",
    clubBody: "Cuentas para todo el cuerpo técnico, bibliotecas compartidas y facturación al club con TMC Studio Team.",
    write: "Escríbenos",
    faq: "Preguntas antes de comprar",
    questions: [
      ["¿Los ejercicios gratuitos pasarán a ser de pago?", "Los ejercicios gratuitos están disponibles completos sin iniciar sesión. Premium añade colecciones independientes."],
      ["¿Cómo funcionan los 7 días gratis?", "Prueba Premium o Pass durante 7 días. Te avisamos antes de que termine la prueba."],
      ["¿Una cuenta sirve para Rondopedia, Throwinpedia, Defensopedia y TMC Studio?", "Sí. Todas las herramientas utilizan la misma cuenta TMC."],
      ["Ya tengo TMC Studio Pro. ¿Y el Pass?", "Pass incluye TMC Studio Pro. Si ya tienes una suscripción, escríbenos."],
      ["¿Cómo cancelo la suscripción?", "Puedes cancelar la suscripción desde los ajustes de tu cuenta."],
      ["¿Recibiré una factura?", "Recibirás una factura con IVA automáticamente."]
    ]
  }
};
const legalDocuments = ["terms", "privacy", "cookies", "refunds", "company"];
const legalVersion = "2026-12-11";
const legalPageCopy = {
  pl: {
    title: "Dokumenty i zasady",
    version: "Wersja z 11.12.2026",
    translation: "",
    intro: "Dokumenty TMC Studio, Rondopedii, Throwinpedii i sklepu.",
    summary: "W skrócie",
    print: "Drukuj lub zapisz PDF",
    details: "Dane firmy",
    account: "Konto i subskrypcje"
  },
  en: {
    title: "Legal documents and policies",
    version: "Version dated 11.12.2026",
    translation: "This is a translation. The Polish version is binding.",
    intro: "Documents for TMC Studio, Rondopedia, Throwinpedia and the store.",
    summary: "At a glance",
    print: "Print or save as PDF",
    details: "Company details",
    account: "Account and subscriptions"
  },
  es: {
    title: "Documentos y políticas",
    version: "Versión del 11.12.2026",
    translation: "Esta es una traducción. La versión en polaco es vinculante.",
    intro: "Documentos de TMC Studio, Rondopedia, Throwinpedia y la tienda.",
    summary: "En resumen",
    print: "Imprimir o guardar como PDF",
    details: "Datos de la empresa",
    account: "Cuenta y suscripciones"
  }
};
function StoreFrame({ site: site2, language, route, children }) {
  var _a;
  const copy = storeCopy[language];
  const home = pathForRoute(language, { name: "home" });
  const account = pathForRoute(language, { name: "account" });
  const login = loginPath(language);
  const links = [
    { label: copy.products, href: `${home}#products` },
    { label: "Pass", href: pathForRoute(language, { name: "pass" }), current: route.name === "pass" },
    { label: copy.ebooks, href: pathForRoute(language, ebookRoute), current: route.name === "ebook" },
    { label: copy.about, href: pathForRoute(language, { name: "about" }), current: route.name === "about" }
  ];
  const languages = languageLinksFor(route);
  const legalLinks = legalDocuments.map((document2, index) => ({
    href: pathForRoute(language, { name: "legal", document: document2 }),
    label: copy.legal[index]
  }));
  const currentLabel = route.name === "legal" ? copy.legal[legalDocuments.indexOf(route.document)] : (_a = links.find((link) => link.current)) == null ? void 0 : _a.label;
  return /* @__PURE__ */ jsxDEV("div", { className: "store kit-with-bottom-bar", children: [
    /* @__PURE__ */ jsxDEV(
      SiteHeader,
      {
        site: site2,
        language,
        languages,
        links,
        navigationLabel: copy.navigation,
        search: links[0],
        account: { login: { label: copy.login, href: login }, signup: { label: copy.signup, href: login } }
      },
      void 0,
      false,
      {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
        lineNumber: 30,
        columnNumber: 7
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("main", { children: [
      currentLabel && /* @__PURE__ */ jsxDEV("div", { itemScope: true, itemType: "https://schema.org/BreadcrumbList", children: [{ label: copy.home, href: home }, { label: currentLabel, href: pathForRoute(language, route) }].map((link, index) => /* @__PURE__ */ jsxDEV("span", { itemProp: "itemListElement", itemScope: true, itemType: "https://schema.org/ListItem", children: [
        /* @__PURE__ */ jsxDEV("meta", { itemProp: "name", content: link.label }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
          lineNumber: 38,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV("link", { itemProp: "item", href: `https://${site2.domain}${link.href}` }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
          lineNumber: 39,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV("meta", { itemProp: "position", content: String(index + 1) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
          lineNumber: 40,
          columnNumber: 17
        }, this)
      ] }, link.href, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
        lineNumber: 37,
        columnNumber: 15
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
        lineNumber: 35,
        columnNumber: 11
      }, this),
      children
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
      lineNumber: 33,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(
      SiteFooter,
      {
        site: site2,
        language,
        languages,
        description: copy.description,
        copyright: "© 2026 SPORTPREDICTOR sp. z o.o. · NIP 8982272393",
        groups: [
          { title: site2.name, links: [links[0], { ...links[1], label: copy.passPricing }, links[2], links[3], { href: account, label: copy.account }] },
          { title: copy.family, links: [...tools.map((tool) => ({ label: tool.name, href: toolUrl(tool, language) })), { label: copy.store, href: home }] }
        ],
        help: { title: copy.help, links: [...faqLink(site2, language), ...legalLinks, { href: account, label: legalPageCopy[language].account }] }
      },
      void 0,
      false,
      {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
        lineNumber: 47,
        columnNumber: 7
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(MobileBottomBar, { label: copy.navigation, links: [
      { ...links[0], icon: "search" },
      { ...links[2], icon: "grid" },
      { ...links[1], icon: "heart" },
      { href: account, label: copy.accountShort, icon: "user" }
    ] }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
      lineNumber: 54,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
    lineNumber: 29,
    columnNumber: 5
  }, this);
}
function ProductLogo({ index, size = 32 }) {
  return /* @__PURE__ */ jsxDEV("img", { src: tools[index].logo, alt: "", width: size, height: size }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreFrame.tsx",
    lineNumber: 63,
    columnNumber: 10
  }, this);
}
const libraries = [
  { name: "Rondopedia Premium", sku: "rondo_premium" },
  { name: "Throwinpedia Premium", sku: "throwin_premium" },
  { name: "Defensopedia Premium", sku: "defence_premium" }
];
function StorePass({ site: site2, language }) {
  const copy = pricingCopy[language];
  const common = storeCopy[language];
  const currency = PRICING_CURRENCY[language];
  const [cycle, setCycle] = useState("yearly");
  const checkout2 = useCheckoutReturn(language, "pass");
  const passPath = pathForRoute(language, { name: "pass" });
  useEffect(() => {
    if (new URLSearchParams(location.search).get("cycle") === "monthly") setCycle("monthly");
  }, []);
  const plans = [
    { name: copy.free, description: copy.freeBody, features: copy.freeFeatures },
    ...libraries.map(({ name, sku }, index) => ({
      name,
      sku,
      description: copy.libraryBodies[index],
      features: copy.libraryFeatures[index],
      logo: index + 1,
      product: "library"
    })),
    { name: "Pass", description: copy.passBody, features: [...libraries.map((library) => library.name), copy.studioFeature], logo: 0, product: "pass", sku: "pass" }
  ];
  const comparison = [
    [copy.freeFeatures[0], true, true, true],
    [copy.freeFeatures[1], copy.withAccount, true, true],
    [{ pl: "Treści Premium", en: "Premium content", es: "Contenido Premium" }[language], false, copy.oneLibrary, copy.allLibraries],
    [copy.season, false, true, true],
    ["TMC Studio", "Free", "Free", "Pro"],
    [copy.trial, false, copy.days, copy.days]
  ];
  return /* @__PURE__ */ jsxDEV(StoreFrame, { site: site2, language, route: { name: "pass" }, children: [
    checkout2.banner,
    /* @__PURE__ */ jsxDEV("section", { className: "store-section pass-page kit-pricing", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "pass-heading", children: [
        /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: copy.eyebrow }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 48,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "kit-display", children: copy.title }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 49,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: copy.body }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 50,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("fieldset", { children: [
          /* @__PURE__ */ jsxDEV("legend", { className: "sr-only", children: copy.cycle }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
            lineNumber: 52,
            columnNumber: 15
          }, this),
          ["monthly", "yearly"].map((option) => /* @__PURE__ */ jsxDEV("label", { children: [
            /* @__PURE__ */ jsxDEV("input", { className: "sr-only", type: "radio", name: "billing-cycle", id: `cycle-${option}`, checked: cycle === option, onChange: () => setCycle(option) }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 55,
              columnNumber: 19
            }, this),
            copy[option]
          ] }, option, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
            lineNumber: 54,
            columnNumber: 17
          }, this))
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 51,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 47,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "pass-plans", children: plans.map((plan) => /* @__PURE__ */ jsxDEV(
        "article",
        {
          id: plan.sku,
          className: `store-card pass-plan ${plan.product === "pass" ? "store-dark featured-plan" : ""}`,
          itemScope: true,
          itemType: "https://schema.org/Product",
          children: [
            plan.product === "pass" && /* @__PURE__ */ jsxDEV("p", { className: "pass-badge", children: copy.badge }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 67,
              columnNumber: 45
            }, this),
            /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", itemProp: "name", children: [
              plan.logo !== void 0 && /* @__PURE__ */ jsxDEV(ProductLogo, { index: plan.logo }, void 0, false, {
                fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
                lineNumber: 68,
                columnNumber: 89
              }, this),
              plan.name
            ] }, void 0, true, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 68,
              columnNumber: 17
            }, this),
            /* @__PURE__ */ jsxDEV("p", { itemProp: "description", children: plan.description }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 69,
              columnNumber: 17
            }, this),
            plan.product ? /* @__PURE__ */ jsxDEV(PlanPrices, { product: plan.product, language }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 71,
              columnNumber: 19
            }, this) : /* @__PURE__ */ jsxDEV("p", { className: "plan-amount", children: /* @__PURE__ */ jsxDEV("strong", { children: formatPrice(0, currency) }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 72,
              columnNumber: 48
            }, this) }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 72,
              columnNumber: 21
            }, this),
            plan.sku ? /* @__PURE__ */ jsxDEV(
              CheckoutButton,
              {
                language,
                product: plan.sku,
                cycle,
                disabled: checkout2.pending,
                loginReturnPath: `${passPath}?cycle=${cycle}#${plan.sku}`,
                className: `kit-button ${plan.product === "pass" ? "kit-button-brand" : "kit-button-outline"}`
              },
              void 0,
              false,
              {
                fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
                lineNumber: 74,
                columnNumber: 19
              },
              this
            ) : /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-outline", href: studioUrl(language), children: common.signup }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 77,
              columnNumber: 21
            }, this),
            /* @__PURE__ */ jsxDEV("ul", { children: plan.features.map((feature) => /* @__PURE__ */ jsxDEV("li", { children: [
              /* @__PURE__ */ jsxDEV("span", { "aria-hidden": "true", children: "✓" }, void 0, false, {
                fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
                lineNumber: 79,
                columnNumber: 69
              }, this),
              feature
            ] }, feature, true, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 79,
              columnNumber: 51
            }, this)) }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 78,
              columnNumber: 17
            }, this)
          ]
        },
        plan.name,
        true,
        {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 64,
          columnNumber: 15
        },
        this
      )) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 62,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("ul", { className: "pass-notes", children: copy.notes.map((note) => /* @__PURE__ */ jsxDEV("li", { children: [
        /* @__PURE__ */ jsxDEV("span", { "aria-hidden": "true", children: "✓" }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 85,
          columnNumber: 54
        }, this),
        note
      ] }, note, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 85,
        columnNumber: 39
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 84,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
      lineNumber: 46,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
      lineNumber: 45,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section store-soft", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", id: "comparison-heading", children: copy.comparison }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 92,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "store-card comparison-card", children: /* @__PURE__ */ jsxDEV("table", { "aria-labelledby": "comparison-heading", children: [
        /* @__PURE__ */ jsxDEV("thead", { children: /* @__PURE__ */ jsxDEV("tr", { children: [copy.features, copy.free, "Premium", "Pass"].map((plan) => /* @__PURE__ */ jsxDEV("th", { scope: "col", children: plan }, plan, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 95,
          columnNumber: 87
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 95,
          columnNumber: 22
        }, this) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 95,
          columnNumber: 15
        }, this),
        /* @__PURE__ */ jsxDEV("tbody", { children: comparison.map(([feature, ...values]) => /* @__PURE__ */ jsxDEV("tr", { children: [
          /* @__PURE__ */ jsxDEV("th", { scope: "row", children: feature }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
            lineNumber: 98,
            columnNumber: 45
          }, this),
          values.map((value, index) => /* @__PURE__ */ jsxDEV("td", { children: typeof value === "boolean" ? /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
            /* @__PURE__ */ jsxDEV("span", { "aria-hidden": "true", children: value ? "✓" : "—" }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 101,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("span", { className: "sr-only", children: value ? copy.yes : copy.no }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
              lineNumber: 101,
              columnNumber: 78
            }, this)
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
            lineNumber: 101,
            columnNumber: 25
          }, this) : value }, index, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
            lineNumber: 100,
            columnNumber: 23
          }, this))
        ] }, String(feature), true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 98,
          columnNumber: 19
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 96,
          columnNumber: 15
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 94,
        columnNumber: 13
      }, this) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 93,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "store-card pass-club", children: [
        /* @__PURE__ */ jsxDEV(ProductLogo, { index: 0 }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 110,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: [
          /* @__PURE__ */ jsxDEV("strong", { children: copy.club }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
            lineNumber: 110,
            columnNumber: 41
          }, this),
          " ",
          copy.clubBody
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 110,
          columnNumber: 38
        }, this),
        /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-dark", href: `mailto:${CONTACT_EMAIL}`, children: copy.write }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 111,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 109,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
      lineNumber: 91,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
      lineNumber: 90,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section bg-surface", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container pass-faq", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.faq }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 118,
          columnNumber: 16
        }, this),
        /* @__PURE__ */ jsxDEV("a", { href: `mailto:${CONTACT_EMAIL}`, children: CONTACT_EMAIL }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 118,
          columnNumber: 59
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 118,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { children: copy.questions.map(([question, answer]) => /* @__PURE__ */ jsxDEV("details", { className: "store-card", children: [
        /* @__PURE__ */ jsxDEV("summary", { children: question }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 121,
          columnNumber: 15
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: answer }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
          lineNumber: 121,
          columnNumber: 44
        }, this)
      ] }, question, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 120,
        columnNumber: 13
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 119,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
      lineNumber: 117,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
      lineNumber: 116,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
    lineNumber: 43,
    columnNumber: 5
  }, this);
}
function PlanPrices({ product, language }) {
  const copy = pricingCopy[language];
  const common = storeCopy[language];
  const currency = PRICING_CURRENCY[language];
  const percent = yearlySavingPercent(product, language);
  return /* @__PURE__ */ jsxDEV("div", { className: "plan-prices", children: [
    ["monthly", "yearly"].map((cycle) => /* @__PURE__ */ jsxDEV("p", { "data-cycle": cycle, className: "plan-amount", itemProp: "offers", itemScope: true, itemType: "https://schema.org/Offer", children: [
      /* @__PURE__ */ jsxDEV("meta", { itemProp: "price", content: String(CONTENT_PRICES[product][cycle][currency]) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 139,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("meta", { itemProp: "priceCurrency", content: currency }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 140,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("strong", { children: priceFor(product, cycle, language) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
        lineNumber: 141,
        columnNumber: 11
      }, this),
      " / ",
      cycle === "monthly" ? common.month : common.year
    ] }, cycle, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
      lineNumber: 138,
      columnNumber: 9
    }, this)),
    /* @__PURE__ */ jsxDEV("p", { className: "plan-saving", "data-cycle": "yearly", children: copy.saving.replace("{percent}", String(percent)) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
      lineNumber: 144,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StorePass.tsx",
    lineNumber: 136,
    columnNumber: 5
  }, this);
}
const book = {
  pl: {
    confirm: "Potwierdź zapis",
    title: "50 rond na cały sezon",
    wait: "Wkrótce · lista oczekujących",
    body: "Od U9 do seniorów. Dobierz rondo do celu treningu i dnia mikrocyklu. Przy każdym znajdziesz diagram, progresję i pytania do zawodników.",
    features: ["PDF do czytania i druku", "50 kart A4 na boisko", "Po polsku, angielsku i hiszpańsku"],
    language: "Język e-booka",
    consent: "Chcę otrzymać e-mail o premierze wybranej wersji e-booka.",
    privacy: "Polityka prywatności",
    submit: "Zapisz mnie",
    sent: "Sprawdź pocztę. Jeśli adres nie jest jeszcze na liście, potwierdź zapis w ciągu 48 godzin.",
    failed: "Nie udało się wysłać potwierdzenia. Spróbuj ponownie później.",
    limit: "Za dużo prób. Odczekaj minutę.",
    chapters: "Spis treści",
    contents: ["Jak prowadzić rondo", "Ronda dla U9–U11", "Ronda dla U12–U15", "Ronda dla U16 i seniorów", "Ronda pozycyjne", "Przejścia i pressing", "Plany na mikrocykl", "Karty do druku"],
    preview: "Zajrzyj do środka",
    sample: "Zobacz darmowe ronda",
    questions: "Pytania",
    faq: [["Kiedy premiera i ile będzie kosztować e-book?", "Datę i cenę podamy w wiadomości o premierze. Zapis jest bezpłatny."], ["Czy muszę mieć konto?", "Nie. Wybierz język i potwierdź adres e-mail."], ["Jak się wypisać?", "Kliknij link wypisu na dole wiadomości."]]
  },
  en: {
    confirm: "Confirm subscription",
    title: "50 Rondos for the Whole Season",
    wait: "Coming soon · waiting list",
    body: "From U9s to senior teams. Choose a rondo for your training goal and the day of the week. Each includes a diagram, a progression and questions for your players.",
    features: ["PDF for reading and printing", "50 A4 pitch cards", "In English, Spanish and Polish"],
    language: "E-book language",
    consent: "I want an email when the selected edition launches.",
    privacy: "Privacy policy",
    submit: "Join the list",
    sent: "Check your inbox. If you’re new to the list, confirm your email within 48 hours.",
    failed: "We couldn’t send a confirmation. Please try again later.",
    limit: "Too many attempts. Wait a minute.",
    chapters: "Contents",
    contents: ["How to coach a rondo", "U9–U11 rondos", "U12–U15 rondos", "U16 and senior rondos", "Positional rondos", "Transitions and pressing", "Weekly plans", "Printable cards"],
    preview: "Look inside",
    sample: "Explore free rondos",
    questions: "Questions",
    faq: [["When will it launch and what will it cost?", "The launch email will include the date and price. Joining the list is free."], ["Do I need an account?", "No. Select a language and confirm your email address."], ["How do I unsubscribe?", "Use the unsubscribe link at the bottom of the email."]]
  },
  es: {
    confirm: "Confirmar suscripción",
    title: "50 rondos para toda la temporada",
    wait: "Próximamente · lista de espera",
    body: "De sub-9 a sénior. Elige un rondo según el objetivo de la sesión y el día del microciclo. Cada uno incluye un diagrama, una progresión y preguntas para tus jugadores.",
    features: ["PDF para leer e imprimir", "50 fichas A4 para el campo", "En español, inglés y polaco"],
    language: "Idioma del libro",
    consent: "Quiero recibir un correo cuando se publique la edición elegida.",
    privacy: "Política de privacidad",
    submit: "Apuntarme",
    sent: "Revisa tu correo. Si aún no estás en la lista, confirma tu dirección en las próximas 48 horas.",
    failed: "No se pudo enviar la confirmación. Inténtalo más tarde.",
    limit: "Demasiados intentos. Espera un minuto.",
    chapters: "Índice",
    contents: ["Cómo dirigir un rondo", "Rondos de sub-9 a sub-11", "Rondos de sub-12 a sub-15", "Rondos para sub-16 y sénior", "Rondos posicionales", "Transiciones y presión", "Planes de microciclo", "Fichas para imprimir"],
    preview: "Por dentro",
    sample: "Ver rondos gratuitos",
    questions: "Preguntas",
    faq: [["¿Cuándo saldrá y cuánto costará?", "Indicaremos la fecha y el precio en el correo de lanzamiento. Apuntarse es gratis."], ["¿Necesito una cuenta?", "No. Elige un idioma y confirma tu correo."], ["¿Cómo me doy de baja?", "Usa el enlace al final del correo."]]
  }
};
const editions = [
  { list: "ebook_rondo_50", chapters: { pl: [], en: [], es: [] } },
  { list: "ebook_throwin", chapters: {
    pl: ["Ustawienie przy aucie", "Sygnały i role", "Warianty w ataku", "Zabezpieczenie po stracie"],
    en: ["Throw-in setup", "Signals and roles", "Attacking variations", "Cover after losing possession"],
    es: ["Colocación en el saque", "Señales y roles", "Variantes de ataque", "Cobertura tras pérdida"]
  } },
  { list: "ebook_defence", chapters: {
    pl: ["Rzut od bramki rywala", "Obrona wysoka", "Skok ze średniej do wysokiej", "Obrona średnia", "Skok z niskiej do średniej", "Obrona niska", "Obrona pola karnego", "Przejście do obrony", "Obrona indywidualna", "Rola bramkarza"],
    en: ["Opponent’s goal kick", "High press", "Mid block to high press", "Mid block", "Low to mid block", "Low block", "Defending the box", "Defensive transition", "Individual defending", "Goalkeeping"],
    es: ["Saque de meta rival", "Presión alta", "Del bloque medio al alto", "Bloque medio", "Del bloque bajo al medio", "Bloque bajo", "Defensa del área", "Transición defensiva", "Defensa individual", "El portero"]
  } }
];
function editionCopy(language, index) {
  const base = book[language];
  if (!index) return base;
  const [title, body] = storeCopy[language].books[index];
  return {
    ...base,
    title: title.replace(/\.$/, ""),
    body,
    contents: editions[index].chapters[language],
    features: [base.features[0], base.features[2]],
    sample: { pl: "Zobacz ćwiczenia", en: "See the drills", es: "Ver ejercicios" }[language]
  };
}
function Waitlist({ language, index }) {
  const copy = book[language];
  const [status, setStatus] = useState("idle");
  async function submit(event) {
    event.preventDefault();
    if (status === "busy") return;
    const data = new FormData(event.currentTarget);
    setStatus("busy");
    try {
      const result = await fetch(STUDIO_URL + "/.netlify/functions/subscribe", {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ list: editions[index].list, email: data.get("email"), locale: data.get("locale"), website: data.get("website"), consent: data.has("consent") })
      });
      setStatus(result.status === 202 ? "sent" : result.status === 429 ? "limit" : "failed");
    } catch {
      setStatus("failed");
    }
  }
  return /* @__PURE__ */ jsxDEV("form", { className: "store-card mt-5 bg-white p-5 shadow-lg", method: "post", onSubmit: submit, children: status === "sent" ? /* @__PURE__ */ jsxDEV("p", { role: "status", children: copy.sent }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
    lineNumber: 85,
    columnNumber: 26
  }, this) : /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
    /* @__PURE__ */ jsxDEV("fieldset", { disabled: status === "busy", children: [
      /* @__PURE__ */ jsxDEV("legend", { className: "font-bold", children: copy.language }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 87,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "my-3 flex flex-wrap gap-2", children: ["pl", "en", "es"].map((locale) => /* @__PURE__ */ jsxDEV("label", { lang: locale, children: [
        /* @__PURE__ */ jsxDEV("input", { className: "peer sr-only", type: "radio", name: "locale", value: locale, defaultChecked: language === locale, required: true }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 90,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "block cursor-pointer rounded-full border px-3 py-2 text-sm font-bold peer-checked:bg-[var(--identity-ink)] peer-checked:text-white peer-focus-visible:ring", children: { pl: "Polski", en: "English", es: "Español" }[locale] }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 91,
          columnNumber: 13
        }, this)
      ] }, locale, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 89,
        columnNumber: 54
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 88,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("input", { hidden: true, tabIndex: -1, autoComplete: "off", name: "website" }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 96,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("label", { className: "flex items-start gap-2 text-sm", children: [
        /* @__PURE__ */ jsxDEV("input", { type: "checkbox", className: "mt-1", name: "consent", required: true }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 97,
          columnNumber: 59
        }, this),
        copy.consent
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 97,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "store-waiting", children: [
        /* @__PURE__ */ jsxDEV("input", { type: "email", name: "email", autoComplete: "email", "aria-label": storeCopy[language].email, placeholder: storeCopy[language].email, maxLength: 254, required: true }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 99,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV("button", { type: "submit", className: "kit-button kit-button-brand", children: status === "busy" ? "…" : copy.submit }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 100,
          columnNumber: 11
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 98,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 86,
      columnNumber: 7
    }, this),
    (status === "limit" || status === "failed") && /* @__PURE__ */ jsxDEV("p", { role: "alert", className: "mt-2 text-red-700", children: copy[status] }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 103,
      columnNumber: 55
    }, this),
    /* @__PURE__ */ jsxDEV("a", { className: "mt-3 inline-block text-xs underline", href: pathForRoute(language, { name: "legal", document: "privacy" }), children: copy.privacy }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 104,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
    lineNumber: 85,
    columnNumber: 61
  }, this) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
    lineNumber: 84,
    columnNumber: 10
  }, this);
}
function StoreEbook({ site: site2, language, data }) {
  const index = data === 1 || data === 2 ? data : 0;
  const copy = editionCopy(language, index);
  const tool = tools[index + 1];
  return /* @__PURE__ */ jsxDEV(StoreFrame, { site: site2, language, route: ebookRoutes[index], children: [
    /* @__PURE__ */ jsxDEV("nav", { className: "site-container flex flex-wrap gap-4 py-4", "aria-label": storeCopy[language].ebooks, children: ebookRoutes.map((route, i) => /* @__PURE__ */ jsxDEV(
      "a",
      {
        href: pathForRoute(language, route),
        "aria-current": index === i ? "page" : void 0,
        className: "underline underline-offset-4 aria-[current=page]:font-bold",
        children: tools[i + 1].name
      },
      route.slug,
      false,
      {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 115,
        columnNumber: 38
      },
      this
    )) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 114,
      columnNumber: 5
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section bg-gradient-to-b from-[var(--store-lime-soft)] to-white", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container grid items-center gap-8 md:grid-cols-[2fr_3fr]", children: [
      /* @__PURE__ */ jsxDEV("div", { className: `ebook-cover ebook-cover-${tool.theme} store-dark mx-auto`, children: [
        /* @__PURE__ */ jsxDEV("strong", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxDEV("img", { src: tool.logo, alt: "", width: "24", height: "24" }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
            lineNumber: 123,
            columnNumber: 55
          }, this),
          tool.name
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 123,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "my-5 text-2xl font-extrabold leading-tight md:text-4xl", children: copy.title }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 124,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV("small", { children: author }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 125,
          columnNumber: 11
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 122,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: copy.wait }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 128,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "kit-display", children: copy.title }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 128,
          columnNumber: 54
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: copy.body }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 129,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV("ul", { className: "mt-4 flex flex-wrap gap-3 text-sm", children: copy.features.map((f) => /* @__PURE__ */ jsxDEV("li", { children: [
          /* @__PURE__ */ jsxDEV("b", { className: "text-accent-text", children: "✓ " }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
            lineNumber: 130,
            columnNumber: 97
          }, this),
          f
        ] }, f, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 130,
          columnNumber: 85
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 130,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV(Waitlist, { language, index }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 131,
          columnNumber: 11
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 127,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 121,
      columnNumber: 7
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 120,
      columnNumber: 5
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "site-container store-section store-ebook-grid", children: [
      /* @__PURE__ */ jsxDEV("section", { children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.chapters }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 136,
          columnNumber: 16
        }, this),
        /* @__PURE__ */ jsxDEV("ol", { className: "store-card mt-5 divide-y", children: copy.contents.map((name, i) => /* @__PURE__ */ jsxDEV("li", { className: "flex gap-4 p-3 font-bold", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "text-accent-text", children: String(i + 1).padStart(2, "0") }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
            lineNumber: 137,
            columnNumber: 92
          }, this),
          name
        ] }, name, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 137,
          columnNumber: 40
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 136,
          columnNumber: 64
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 136,
        columnNumber: 7
      }, this),
      /* @__PURE__ */ jsxDEV("section", { children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.preview }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 139,
          columnNumber: 16
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "my-5 grid grid-cols-3 gap-3", "aria-hidden": "true", children: [1, 2, 3].map((i) => /* @__PURE__ */ jsxDEV("div", { className: "ebook-page", children: [
          /* @__PURE__ */ jsxDEV("div", {}, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
            lineNumber: 141,
            columnNumber: 65
          }, this),
          /* @__PURE__ */ jsxDEV("div", {}, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
            lineNumber: 141,
            columnNumber: 72
          }, this)
        ] }, i, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 141,
          columnNumber: 29
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 140,
          columnNumber: 9
        }, this),
        /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-outline", href: new URL(tool.url).origin + pathForRoute(language, { name: "home" }), children: copy.sample }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 143,
          columnNumber: 9
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 139,
        columnNumber: 7
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 135,
      columnNumber: 5
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section store-soft px-4", children: /* @__PURE__ */ jsxDEV("div", { className: "mx-auto max-w-3xl", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "kit-display mb-5", children: copy.questions }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 147,
        columnNumber: 7
      }, this),
      copy.faq.map(([q, a]) => /* @__PURE__ */ jsxDEV("details", { className: "store-card mb-2 bg-white p-4", children: [
        /* @__PURE__ */ jsxDEV("summary", { className: "cursor-pointer font-bold", children: q }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 148,
          columnNumber: 90
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "mt-3", children: a }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
          lineNumber: 148,
          columnNumber: 149
        }, this)
      ] }, q, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
        lineNumber: 148,
        columnNumber: 32
      }, this))
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 146,
      columnNumber: 56
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
      lineNumber: 146,
      columnNumber: 5
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbook.tsx",
    lineNumber: 113,
    columnNumber: 10
  }, this);
}
function StoreEbookConfirm({ site: site2, language }) {
  const [list, setList] = useState("ebook_rondo_50");
  useEffect(() => {
    setList(new URLSearchParams(location.search).get("list") ?? "ebook_rondo_50");
  }, []);
  const copy = editionCopy(language, list === "ebook_defence" ? 2 : list === "ebook_throwin" ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  async function confirm2() {
    setBusy(true);
    setMessage("");
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    try {
      const response = await fetch(STUDIO_URL + "/.netlify/functions/confirm-subscription", {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        body: new URLSearchParams({ token, lang: language, list })
      });
      if (response.status === 200 || response.status === 400) {
        setMessage(await response.text());
        setDone(true);
        history.replaceState(history.state, "", location.pathname);
      } else {
        setMessage(response.status === 503 ? await response.text() : copy.failed);
      }
    } catch {
      setMessage(copy.failed);
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ jsxDEV(StoreFrame, { site: site2, language, route: { name: "ebookConfirm" }, children: /* @__PURE__ */ jsxDEV("section", { className: "site-container store-section text-center", children: [
    /* @__PURE__ */ jsxDEV("h1", { className: "kit-display", children: copy.title }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbookConfirm.tsx",
      lineNumber: 42,
      columnNumber: 7
    }, this),
    !done && /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
      /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: copy.consent }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbookConfirm.tsx",
        lineNumber: 44,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("button", { type: "button", className: "kit-button kit-button-brand mt-4", disabled: busy, onClick: confirm2, children: busy ? "…" : copy.confirm }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbookConfirm.tsx",
        lineNumber: 45,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbookConfirm.tsx",
      lineNumber: 43,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV("p", { className: "mt-4", role: "status", children: message }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbookConfirm.tsx",
      lineNumber: 49,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbookConfirm.tsx",
    lineNumber: 41,
    columnNumber: 5
  }, this) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreEbookConfirm.tsx",
    lineNumber: 40,
    columnNumber: 10
  }, this);
}
const tabs = ["subscriptions", "billing", "privacy", "profile"];
function StoreAccount({ site: site2, language }) {
  var _a;
  const { ready, session } = useSiteAuth();
  const copy = storeAccountCopy[language];
  const path = pathForRoute(language, { name: "account" });
  return /* @__PURE__ */ jsxDEV(StoreFrame, { site: site2, language, route: { name: "account" }, children: /* @__PURE__ */ jsxDEV("section", { className: "bg-[#f4f5f7]", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container py-8 md:py-12", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "flex flex-col gap-3 md:flex-row md:items-center", children: [
      ready && session && /* @__PURE__ */ jsxDEV("span", { "aria-hidden": "true", className: "grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--identity-ink)] text-xl font-bold text-[var(--site-accent-on-dark)]", children: (_a = session.user.email) == null ? void 0 : _a.charAt(0).toUpperCase() }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 21,
        columnNumber: 32
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxDEV("h1", { className: "kit-display text-3xl font-extrabold tracking-tight", children: copy.title }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 25,
          columnNumber: 13
        }, this),
        ready && session && /* @__PURE__ */ jsxDEV("p", { className: "mt-1 break-words text-sm text-muted", children: [
          session.user.email,
          " · ",
          copy.shared
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 26,
          columnNumber: 34
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 24,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
      lineNumber: 20,
      columnNumber: 9
    }, this),
    ready && (session ? /* @__PURE__ */ jsxDEV(StoreAccountDetails, { site: site2, language }, session.user.id, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
      lineNumber: 29,
      columnNumber: 30
    }, this) : /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-brand mt-4", href: loginPath(language, path), children: site2.copy[language].nav.signIn }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
      lineNumber: 30,
      columnNumber: 13
    }, this))
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
    lineNumber: 19,
    columnNumber: 7
  }, this) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
    lineNumber: 18,
    columnNumber: 5
  }, this) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
    lineNumber: 17,
    columnNumber: 10
  }, this);
}
function StoreAccountDetails({ site: site2, language }) {
  const { client, session } = useSiteAuth();
  const data = useMembership();
  const [tab, setTab] = useState("subscriptions");
  const copy = storeAccountCopy[language];
  const common = accountCopy[language];
  const token = session.access_token;
  const portal = () => openBillingPortal(token, location.href);
  useEffect(() => {
    function sync() {
      const current = location.hash.slice(1);
      setTab(tabs.find((name) => name === current) ?? "subscriptions");
    }
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);
  const entitlements = (data == null ? void 0 : data.entitlements) ?? [];
  const active = entitlements.filter(({ status, current_period_end }) => ["active", "trialing", "past_due"].includes(status) && (!current_period_end || Date.parse(current_period_end) > Date.now() - 3 * 24 * 60 * 60 * 1e3));
  const pass2 = active.some(({ product }) => product === "pass");
  const libraryPlan = (sku) => {
    if (pass2) return "TMC Pass";
    return active.some(({ product }) => product === sku) ? "Premium" : "Free";
  };
  const premiumPath = pathForRoute(language, { name: "premium" });
  const tools2 = [
    {
      name: "Rondopedia",
      color: "bg-[#ff6b2c]",
      plan: libraryPlan("rondo_premium"),
      href: "https://rondopedia.com" + premiumPath,
      action: copy.seePremium
    },
    {
      name: "Throwinpedia",
      color: "bg-[#2b5bff]",
      plan: libraryPlan("throwin_premium"),
      href: "https://throwinpedia.com" + premiumPath,
      action: copy.seePremium
    },
    {
      name: "TMC Studio",
      color: "bg-[var(--studio-dark-bg)]",
      plan: data ? { free: "Free", pro: "Pro", team: "Team" }[data.studioTier] : "Free",
      href: studioUrl(language),
      action: "TMC Studio"
    },
    {
      name: "Defensopedia",
      color: "bg-[#7a3ff2]",
      plan: libraryPlan("defence_premium"),
      href: "https://defensopedia.com" + premiumPath,
      action: copy.seePremium
    }
  ];
  return /* @__PURE__ */ jsxDEV("div", { className: "mt-5 grid gap-5 md:grid-cols-[minmax(10rem,15rem)_1fr]", children: [
    /* @__PURE__ */ jsxDEV("nav", { "aria-label": copy.title, className: "flex flex-wrap content-start gap-1.5 md:flex-col", children: tabs.map((name) => /* @__PURE__ */ jsxDEV(
      "a",
      {
        href: `#${name}`,
        "aria-current": tab === name ? "location" : void 0,
        className: "rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold hover:bg-surface2 aria-[current=location]:border-[var(--identity-ink)] aria-[current=location]:bg-[var(--identity-ink)] aria-[current=location]:text-white",
        children: copy[name]
      },
      name,
      false,
      {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 78,
        columnNumber: 27
      },
      this
    )) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
      lineNumber: 77,
      columnNumber: 5
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "min-w-0", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "kit-display mb-3 text-xl font-extrabold", children: tab === "subscriptions" ? copy.tools : copy[tab] }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 84,
        columnNumber: 7
      }, this),
      (tab === "subscriptions" || tab === "billing") && (!data || data.error) && /* @__PURE__ */ jsxDEV("p", { role: (data == null ? void 0 : data.error) ? "alert" : "status", children: (data == null ? void 0 : data.error) ? common.error : common.loading }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 86,
        columnNumber: 9
      }, this),
      tab === "subscriptions" && data && !data.error && /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
        /* @__PURE__ */ jsxDEV("ul", { className: "grid gap-3", children: tools2.map(({ name, color, plan, href, action }, index) => {
          const paid = plan !== "Free";
          return /* @__PURE__ */ jsxDEV("li", { className: "flex gap-3 rounded-2xl border border-border bg-surface p-3 md:p-4", children: [
            /* @__PURE__ */ jsxDEV("span", { "aria-hidden": "true", className: `w-2 shrink-0 rounded-full ${color}` }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
              lineNumber: 92,
              columnNumber: 15
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxDEV("div", { children: [
                /* @__PURE__ */ jsxDEV("h3", { className: "font-bold", children: name }, void 0, false, {
                  fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
                  lineNumber: 95,
                  columnNumber: 19
                }, this),
                /* @__PURE__ */ jsxDEV("p", { className: "text-sm text-muted", children: paid ? plan : copy.freeDetails[index] }, void 0, false, {
                  fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
                  lineNumber: 96,
                  columnNumber: 19
                }, this)
              ] }, void 0, true, {
                fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
                lineNumber: 94,
                columnNumber: 17
              }, this),
              /* @__PURE__ */ jsxDEV("div", { className: "flex flex-wrap items-center gap-2", children: [
                /* @__PURE__ */ jsxDEV("span", { className: `rounded-lg px-2 py-1 text-xs font-bold ${paid ? "bg-[var(--identity-ink)] text-white" : "bg-surface2 text-text"}`, children: paid ? plan : common.free }, void 0, false, {
                  fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
                  lineNumber: 99,
                  columnNumber: 19
                }, this),
                paid && data.hasStripe ? /* @__PURE__ */ jsxDEV(AccountAction, { label: copy.manage, errorLabel: common.error, action: portal }, void 0, false, {
                  fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
                  lineNumber: 100,
                  columnNumber: 45
                }, this) : !paid && /* @__PURE__ */ jsxDEV(
                  "a",
                  {
                    className: `kit-button ${name === "TMC Studio" ? "kit-button-studio" : "kit-button-dark"}`,
                    href,
                    children: action
                  },
                  void 0,
                  false,
                  {
                    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
                    lineNumber: 101,
                    columnNumber: 32
                  },
                  this
                )
              ] }, void 0, true, {
                fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
                lineNumber: 98,
                columnNumber: 17
              }, this)
            ] }, void 0, true, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
              lineNumber: 93,
              columnNumber: 15
            }, this)
          ] }, name, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
            lineNumber: 91,
            columnNumber: 20
          }, this);
        }) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 88,
          columnNumber: 9
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "mt-4", children: /* @__PURE__ */ jsxDEV(SubscriptionRows, { entitlements, language }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 108,
          columnNumber: 31
        }, this) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 108,
          columnNumber: 9
        }, this),
        !pass2 && /* @__PURE__ */ jsxDEV("aside", { className: "mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--identity-ink)] p-4 text-white", children: [
          /* @__PURE__ */ jsxDEV("p", { children: copy.pass }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
            lineNumber: 110,
            columnNumber: 11
          }, this),
          /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-brand", href: pathForRoute(language, { name: "pass" }), children: copy.seePass }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
            lineNumber: 111,
            columnNumber: 11
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 109,
          columnNumber: 19
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 87,
        columnNumber: 58
      }, this),
      tab === "billing" && data && !data.error && (data.hasStripe ? /* @__PURE__ */ jsxDEV(AccountAction, { label: common.portal, errorLabel: common.error, action: portal }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 115,
        columnNumber: 11
      }, this) : /* @__PURE__ */ jsxDEV("p", { children: copy.noBilling }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 116,
        columnNumber: 11
      }, this)),
      tab === "privacy" && /* @__PURE__ */ jsxDEV("div", { className: "flex flex-wrap gap-3", children: [
        /* @__PURE__ */ jsxDEV(AccountAction, { label: common.export, errorLabel: common.error, action: () => downloadAccountData(token) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 118,
          columnNumber: 9
        }, this),
        /* @__PURE__ */ jsxDEV(DeleteAccount, { language }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 119,
          columnNumber: 9
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 117,
        columnNumber: 29
      }, this),
      tab === "profile" && /* @__PURE__ */ jsxDEV("div", { className: "grid gap-3", children: [
        /* @__PURE__ */ jsxDEV("p", { children: session == null ? void 0 : session.user.email }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 122,
          columnNumber: 9
        }, this),
        /* @__PURE__ */ jsxDEV(AccountAction, { label: site2.login[language].signOut, errorLabel: common.error, action: async () => {
          const result = await client.auth.signOut({ scope: "local" });
          if (result.error) throw result.error;
        } }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
          lineNumber: 123,
          columnNumber: 9
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 121,
        columnNumber: 29
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
      lineNumber: 83,
      columnNumber: 5
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
    lineNumber: 76,
    columnNumber: 10
  }, this);
}
function DeleteAccount({ language }) {
  const dialog = useRef(null);
  const { client, session } = useSiteAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const copy = storeAccountCopy[language];
  async function remove() {
    setPending(true);
    setError("");
    try {
      await accountRequest("delete-account", session.access_token, { confirm: "DELETE", locale: language });
      await client.auth.signOut({ scope: "local" });
      location.replace(pathForRoute(language, { name: "home" }));
    } catch (failure) {
      const code = failure.code;
      setError(code === "ownsClubWithMembers" ? copy.studioClub : accountCopy[language].error);
    } finally {
      setPending(false);
    }
  }
  return /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
    /* @__PURE__ */ jsxDEV("button", { className: "kit-button kit-button-outline text-red-700", type: "button", onClick: () => {
      var _a;
      setError("");
      (_a = dialog.current) == null ? void 0 : _a.showModal();
    }, children: copy.delete }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
      lineNumber: 155,
      columnNumber: 5
    }, this),
    /* @__PURE__ */ jsxDEV(
      "dialog",
      {
        "aria-labelledby": "delete-title",
        ref: dialog,
        onCancel: (event) => {
          if (pending) event.preventDefault();
        },
        className: "m-auto w-[min(34rem,calc(100%-2rem))] rounded-2xl border border-border bg-surface p-5 text-text backdrop:bg-[#101d2699]",
        children: [
          /* @__PURE__ */ jsxDEV("h3", { id: "delete-title", className: "text-xl font-extrabold", children: copy.delete }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
            lineNumber: 161,
            columnNumber: 7
          }, this),
          /* @__PURE__ */ jsxDEV("p", { className: "mt-2 text-muted", children: copy.deleteBody }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
            lineNumber: 162,
            columnNumber: 7
          }, this),
          error && /* @__PURE__ */ jsxDEV("p", { role: "alert", className: "mt-2 text-red-700", children: error }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
            lineNumber: 163,
            columnNumber: 17
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "mt-4 flex flex-wrap gap-2", children: [
            /* @__PURE__ */ jsxDEV("button", { autoFocus: true, disabled: pending, className: "kit-button kit-button-outline", type: "button", onClick: () => {
              var _a;
              return (_a = dialog.current) == null ? void 0 : _a.close();
            }, children: copy.cancel }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
              lineNumber: 165,
              columnNumber: 9
            }, this),
            /* @__PURE__ */ jsxDEV("button", { disabled: pending, className: "kit-button bg-red-700 text-white disabled:opacity-70", type: "button", onClick: () => void remove(), children: copy.deleteConfirm }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
              lineNumber: 166,
              columnNumber: 9
            }, this)
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
            lineNumber: 164,
            columnNumber: 7
          }, this)
        ]
      },
      void 0,
      true,
      {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
        lineNumber: 159,
        columnNumber: 5
      },
      this
    )
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAccount.tsx",
    lineNumber: 154,
    columnNumber: 10
  }, this);
}
const authorPhoto = "/img/krystian.jpg";
const scholar = "https://scholar.google.com/scholar?q=author%3A%22Krystian+Rubajczyk%22";
function Portrait({ language, variant }) {
  const [licence, description] = aboutCopy[language].highlights[0];
  return /* @__PURE__ */ jsxDEV("figure", { className: `store-portrait portrait-${variant}`, children: [
    /* @__PURE__ */ jsxDEV("div", { className: "portrait-frame", children: /* @__PURE__ */ jsxDEV(
      "img",
      {
        src: authorPhoto,
        width: "400",
        height: "500",
        alt: author,
        loading: variant === "home" ? "lazy" : "eager"
      },
      void 0,
      false,
      {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 15,
        columnNumber: 11
      },
      this
    ) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 13,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "portrait-badge", children: [
      /* @__PURE__ */ jsxDEV("strong", { children: licence }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 19,
        columnNumber: 39
      }, this),
      /* @__PURE__ */ jsxDEV("span", { children: description }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 19,
        columnNumber: 65
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 19,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("figcaption", { children: photoCredit }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 20,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
    lineNumber: 12,
    columnNumber: 5
  }, this);
}
function Research({ language }) {
  return /* @__PURE__ */ jsxDEV(Fragment$1, { children: aboutCopy[language].articles.replace("{first}", journals[0]).replace("{second}", journals[1]).replace("{third}", journals[2]) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
    lineNumber: 26,
    columnNumber: 10
  }, this);
}
function StoreAbout({ site: site2, language }) {
  const copy = aboutCopy[language];
  const home = pathForRoute(language, { name: "home" });
  const mailto = `mailto:${CONTACT_EMAIL}`;
  const [organisation, email, message, send, note] = copy.trainingForm;
  return /* @__PURE__ */ jsxDEV(StoreFrame, { site: site2, language, route: { name: "about" }, children: [
    /* @__PURE__ */ jsxDEV("section", { className: "store-dark about-hero", itemScope: true, itemType: "https://schema.org/Person", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container about-hero-grid", children: [
      /* @__PURE__ */ jsxDEV(Portrait, { language, variant: "about" }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 39,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: storeCopy[language].about }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 41,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "kit-display", itemProp: "name", children: [
          copy.degree,
          " ",
          author
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 42,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "store-hero-intro", itemProp: "description", children: copy.intro }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 43,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "store-actions", children: [
          /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-brand", href: mailto, children: copy.invite }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 45,
            columnNumber: 15
          }, this),
          /* @__PURE__ */ jsxDEV("a", { className: "kit-button store-outline", href: `${home}#products`, children: copy.products }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 46,
            columnNumber: 15
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 44,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("ul", { className: "about-highlights", children: copy.highlights.map(([name, description]) => /* @__PURE__ */ jsxDEV("li", { children: [
          /* @__PURE__ */ jsxDEV("strong", { children: name }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 49,
            columnNumber: 76
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: description }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 49,
            columnNumber: 99
          }, this)
        ] }, name, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 49,
          columnNumber: 61
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 48,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 40,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 38,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 37,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section bg-surface", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.rolesTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 56,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "store-trio", children: copy.roles.map(([role, title, body]) => /* @__PURE__ */ jsxDEV("article", { className: "role-card store-soft", children: [
        /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: role }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 59,
          columnNumber: 15
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { children: title }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 59,
          columnNumber: 53
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: body }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 59,
          columnNumber: 69
        }, this)
      ] }, role, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 58,
        columnNumber: 13
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 57,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 55,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 54,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section store-soft", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container about-career", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.career }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 67,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("ol", { className: "career-timeline", children: career.map(([date, club], index) => /* @__PURE__ */ jsxDEV("li", { children: [
          /* @__PURE__ */ jsxDEV("time", { children: date }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 70,
            columnNumber: 32
          }, this),
          /* @__PURE__ */ jsxDEV("h3", { children: club }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 70,
            columnNumber: 51
          }, this),
          /* @__PURE__ */ jsxDEV("p", { children: copy.jobs[index] }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 70,
            columnNumber: 66
          }, this)
        ] }, date, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 70,
          columnNumber: 17
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 68,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 66,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.education }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 75,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("ul", { className: "about-education", children: copy.qualifications.map(([title, body]) => /* @__PURE__ */ jsxDEV("li", { className: "store-card", children: [
          /* @__PURE__ */ jsxDEV("strong", { children: title }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 77,
            columnNumber: 54
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: body }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 77,
            columnNumber: 78
          }, this)
        ] }, title, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 77,
          columnNumber: 15
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 76,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { children: copy.placements }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 79,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("ul", { className: "store-chips", children: ["MŠK Žilina", "Slavia Praga", "Cracovia", copy.nationalTeam].map((name) => /* @__PURE__ */ jsxDEV("li", { children: name }, name, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 81,
          columnNumber: 92
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 80,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { children: copy.research }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 83,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: /* @__PURE__ */ jsxDEV(Research, { language }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 84,
          columnNumber: 16
        }, this) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 84,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("a", { className: "store-scholar", href: scholar, children: copy.scholar }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 85,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 74,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 65,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 64,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section bg-surface", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.tools }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 91,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "store-tools", children: tools.map((tool, index) => /* @__PURE__ */ jsxDEV("a", { className: "store-card about-tool", href: toolUrl(tool, language), children: [
        /* @__PURE__ */ jsxDEV(ProductLogo, { index, size: 48 }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 95,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: [
          /* @__PURE__ */ jsxDEV("strong", { children: tool.name }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 96,
            columnNumber: 23
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: copy.toolsDescriptions[index] }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 96,
            columnNumber: 51
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 96,
          columnNumber: 17
        }, this)
      ] }, tool.name, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 94,
        columnNumber: 15
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 92,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 90,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 89,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-dark store-section", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container about-training", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: copy.training }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 105,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.trainingTitle }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 106,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: copy.trainingBody }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 107,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 104,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("form", { className: "training-contact", action: mailto, method: "get", "data-training-contact": true, children: [
        /* @__PURE__ */ jsxDEV("label", { children: [
          organisation,
          /* @__PURE__ */ jsxDEV("input", { name: "subject", required: true }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 110,
            columnNumber: 34
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 110,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("label", { children: [
          email,
          /* @__PURE__ */ jsxDEV("input", { name: "email", type: "email", autoComplete: "email", required: true }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 111,
            columnNumber: 27
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 111,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("label", { children: [
          message,
          /* @__PURE__ */ jsxDEV("textarea", { name: "body", rows: 3, required: true }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 112,
            columnNumber: 29
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 112,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("button", { type: "submit", className: "kit-button kit-button-brand", children: send }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 113,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: [
          note,
          " ",
          /* @__PURE__ */ jsxDEV("a", { href: mailto, children: CONTACT_EMAIL }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
            lineNumber: 114,
            columnNumber: 23
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
          lineNumber: 114,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 109,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("script", { src: "/training-contact.js", defer: true }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
        lineNumber: 116,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 103,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
      lineNumber: 102,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreAbout.tsx",
    lineNumber: 36,
    columnNumber: 5
  }, this);
}
function Pitch({ theme }) {
  return /* @__PURE__ */ jsxDEV("div", { className: `pitch pitch-${theme}`, "aria-hidden": "true", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "pitch-lines", children: [
      /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 9,
        columnNumber: 36
      }, this),
      /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 9,
        columnNumber: 41
      }, this),
      /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 9,
        columnNumber: 46
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 9,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "pitch-run" }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 10,
      columnNumber: 7
    }, this),
    Array.from({ length: 6 }, (_, index) => /* @__PURE__ */ jsxDEV("span", { className: "pitch-player" }, index, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 11,
      columnNumber: 48
    }, this))
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
    lineNumber: 8,
    columnNumber: 5
  }, this);
}
function HeroArt({ language }) {
  const copy = storeCopy[language];
  return /* @__PURE__ */ jsxDEV("div", { className: "hero-art", "aria-hidden": "true", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "hero-editor", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "editor-toolbar", children: [
        /* @__PURE__ */ jsxDEV("span", { children: "● ● ●" }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 21,
          columnNumber: 41
        }, this),
        copy.editor,
        /* @__PURE__ */ jsxDEV("b", { children: copy.editorStep }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 21,
          columnNumber: 72
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 21,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "editor-board", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "editor-tools", children: [
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 23,
            columnNumber: 41
          }, this),
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 23,
            columnNumber: 46
          }, this),
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 23,
            columnNumber: 51
          }, this),
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 23,
            columnNumber: 56
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 23,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV(Pitch, { theme: "studio" }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 24,
          columnNumber: 11
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 22,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 20,
      columnNumber: 7
    }, this),
    tools.slice(1).map((tool, index) => /* @__PURE__ */ jsxDEV("div", { className: `hero-sample sample-${tool.theme}`, children: [
      /* @__PURE__ */ jsxDEV(Pitch, { theme: tool.theme }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 29,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("strong", { children: [
          /* @__PURE__ */ jsxDEV(ProductLogo, { index: index + 1 }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 31,
            columnNumber: 21
          }, this),
          tool.name
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 31,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: copy.samples[index] }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 32,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("small", { children: copy.freeDrill }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 32,
          columnNumber: 41
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 30,
        columnNumber: 11
      }, this)
    ] }, tool.name, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 28,
      columnNumber: 9
    }, this))
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
    lineNumber: 19,
    columnNumber: 5
  }, this);
}
function StoreHome({ site: site2, language }) {
  const copy = storeCopy[language];
  const about2 = aboutCopy[language];
  const aboutPath = pathForRoute(language, { name: "about" });
  const passPath = pathForRoute(language, { name: "pass" });
  const price = (cycle) => priceFor("pass", cycle, language);
  return /* @__PURE__ */ jsxDEV(StoreFrame, { site: site2, language, route: { name: "home" }, children: [
    /* @__PURE__ */ jsxDEV("section", { className: "store-dark store-hero", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container store-hero-grid", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: copy.motto }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 52,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "kit-display", children: [
          copy.heroLines[0],
          " ",
          /* @__PURE__ */ jsxDEV("br", {}, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 53,
            columnNumber: 61
          }, this),
          copy.heroLines[1]
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 53,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "store-hero-intro", children: copy.intro }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 54,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "store-actions", children: [
          /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-brand", href: studioUrl(language), children: copy.signup }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 56,
            columnNumber: 15
          }, this),
          /* @__PURE__ */ jsxDEV("a", { className: "kit-button store-outline", href: aboutPath, children: copy.byline }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 57,
            columnNumber: 15
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 55,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "store-byline", children: [
          /* @__PURE__ */ jsxDEV("span", { "aria-hidden": "true", children: "KR" }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 59,
            columnNumber: 41
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: [
            copy.author,
            " ",
            /* @__PURE__ */ jsxDEV("a", { href: aboutPath, children: [
              about2.degree,
              " ",
              author
            ] }, void 0, true, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 60,
              columnNumber: 35
            }, this),
            copy.authorRole
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 60,
            columnNumber: 15
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 59,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 51,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV(HeroArt, { language }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 63,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 50,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 49,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { id: "products", className: "store-section bg-surface", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.productsTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 69,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: copy.productsIntro }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 70,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "store-tools", children: tools.map((tool, index) => {
        const [description, free, action] = copy.productsCopy[index];
        return /* @__PURE__ */ jsxDEV("article", { className: `store-card product-card product-${tool.theme}`, children: [
          /* @__PURE__ */ jsxDEV("div", { className: "product-preview", children: /* @__PURE__ */ jsxDEV(Pitch, { theme: tool.theme }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 76,
            columnNumber: 52
          }, this) }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 76,
            columnNumber: 19
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "product-info", children: [
            /* @__PURE__ */ jsxDEV("h3", { children: [
              /* @__PURE__ */ jsxDEV(ProductLogo, { index }, void 0, false, {
                fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
                lineNumber: 78,
                columnNumber: 25
              }, this),
              tool.name
            ] }, void 0, true, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 78,
              columnNumber: 21
            }, this),
            /* @__PURE__ */ jsxDEV("p", { children: description }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 79,
              columnNumber: 21
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-price", children: [
              /* @__PURE__ */ jsxDEV("strong", { children: free }, void 0, false, {
                fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
                lineNumber: 81,
                columnNumber: 23
              }, this),
              index > 0 && /* @__PURE__ */ jsxDEV("span", { children: copy.premiumFrom.replace("{price}", priceFor("library", "monthly", language)) }, void 0, false, {
                fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
                lineNumber: 82,
                columnNumber: 37
              }, this)
            ] }, void 0, true, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 80,
              columnNumber: 21
            }, this),
            /* @__PURE__ */ jsxDEV("a", { className: `kit-button ${tool.theme === "studio" ? "kit-button-studio" : "product-button"}`, href: toolUrl(tool, language), children: action }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 84,
              columnNumber: 21
            }, this)
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 77,
            columnNumber: 19
          }, this)
        ] }, tool.name, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 75,
          columnNumber: 17
        }, this);
      }) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 71,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 68,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 67,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section store-soft", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "kit-display max-w-2xl", children: copy.workflowTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 95,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: copy.workflowIntro }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 96,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("ol", { className: "store-trio", children: copy.steps.map(([title, body], index) => /* @__PURE__ */ jsxDEV("li", { className: "store-card workflow-card", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "step-marks", "aria-hidden": "true", children: [
          /* @__PURE__ */ jsxDEV("b", { children: index + 1 }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 101,
            columnNumber: 19
          }, this),
          index === 0 && /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
            /* @__PURE__ */ jsxDEV(ProductLogo, { index: 1 }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 102,
              columnNumber: 37
            }, this),
            /* @__PURE__ */ jsxDEV(ProductLogo, { index: 2 }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 102,
              columnNumber: 62
            }, this),
            /* @__PURE__ */ jsxDEV(ProductLogo, { index: 3 }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 102,
              columnNumber: 87
            }, this)
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 102,
            columnNumber: 35
          }, this),
          index === 1 && /* @__PURE__ */ jsxDEV(ProductLogo, { index: 0 }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 103,
            columnNumber: 35
          }, this),
          index === 2 && /* @__PURE__ */ jsxDEV("span", { className: "step-print", children: "▤" }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 104,
            columnNumber: 35
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 100,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { children: title }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 106,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: body }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 106,
          columnNumber: 33
        }, this)
      ] }, title, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 99,
        columnNumber: 15
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 97,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 94,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 93,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section bg-surface", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container", children: /* @__PURE__ */ jsxDEV("div", { className: "store-dark pass-banner", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("span", { className: "pass-badge", children: "Pass Tactics Made Clear" }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 117,
          columnNumber: 15
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.passTitle }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 118,
          columnNumber: 15
        }, this),
        /* @__PURE__ */ jsxDEV("ul", { className: "pass-products", children: [1, 2, 3, 0].map((index) => /* @__PURE__ */ jsxDEV("li", { children: [
          /* @__PURE__ */ jsxDEV(ProductLogo, { index }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 120,
            columnNumber: 62
          }, this),
          tools[index].name,
          " ",
          index === 0 ? "Pro" : "Premium"
        ] }, index, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 120,
          columnNumber: 46
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 119,
          columnNumber: 15
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 116,
        columnNumber: 13
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "pass-banner-price", children: [
        /* @__PURE__ */ jsxDEV("p", { children: [
          /* @__PURE__ */ jsxDEV("strong", { children: price("monthly") }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 124,
            columnNumber: 18
          }, this),
          " / ",
          copy.month
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 124,
          columnNumber: 15
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: copy.yearlyOption.replace("{price}", price("yearly")) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 125,
          columnNumber: 15
        }, this),
        /* @__PURE__ */ jsxDEV("a", { href: passPath, className: "kit-button kit-button-brand", children: copy.passCta }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 126,
          columnNumber: 15
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 123,
        columnNumber: 13
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 115,
      columnNumber: 11
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 114,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 113,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { id: "ebooks", className: "store-section store-soft", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container store-ebook-grid", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: copy.ebookLabel }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 135,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: copy.ebookTitle }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 136,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: copy.ebookIntro }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 137,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("ul", { className: "store-books-list", children: copy.books.map(([title, subtitle], index) => /* @__PURE__ */ jsxDEV("li", { children: /* @__PURE__ */ jsxDEV("a", { className: "font-bold underline underline-offset-4", href: pathForRoute(language, ebookRoutes[index]), children: [
          title,
          " ",
          subtitle
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 139,
          columnNumber: 31
        }, this) }, title, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 139,
          columnNumber: 15
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 138,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "mt-4 font-bold", children: copy.notify }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 140,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "form-note", children: copy.ebookNote }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 141,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 134,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "store-books", "aria-hidden": "true", children: copy.books.map(([title, subtitle], index) => /* @__PURE__ */ jsxDEV("div", { className: `book book-${tools[index + 1].theme}`, children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV(ProductLogo, { index: index + 1 }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 146,
            columnNumber: 22
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: copy.soon }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 146,
            columnNumber: 55
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 146,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "book-diagram" }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 147,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("strong", { children: title }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 148,
            columnNumber: 22
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: subtitle }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 148,
            columnNumber: 46
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 148,
          columnNumber: 17
        }, this)
      ] }, title, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 145,
        columnNumber: 15
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 143,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 133,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 132,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "store-section bg-surface", children: /* @__PURE__ */ jsxDEV("div", { className: "site-container", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "store-home-about", children: [
        /* @__PURE__ */ jsxDEV(Portrait, { language, variant: "home" }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 158,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: copy.about }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 160,
            columnNumber: 15
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "kit-display store-name", children: [
            about2.degree,
            " ",
            author
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 161,
            columnNumber: 15
          }, this),
          /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: about2.homeBio }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 162,
            columnNumber: 15
          }, this),
          /* @__PURE__ */ jsxDEV("ul", { className: "store-chips", children: about2.bioTags.map((tag) => /* @__PURE__ */ jsxDEV("li", { children: tag }, tag, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 163,
            columnNumber: 71
          }, this)) }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 163,
            columnNumber: 15
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "store-section-intro store-short-bio", children: [
            about2.researchShort,
            " ",
            /* @__PURE__ */ jsxDEV(Research, { language }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 165,
              columnNumber: 39
            }, this),
            " ",
            about2.placements,
            ": MŠK Žilina, Slavia Praga, Cracovia, ",
            about2.nationalTeam,
            "."
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 164,
            columnNumber: 15
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "store-actions", children: [
            /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-dark", href: `mailto:${CONTACT_EMAIL}`, children: about2.invite }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 168,
              columnNumber: 17
            }, this),
            /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-outline", href: "#products", children: about2.homeProducts }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
              lineNumber: 169,
              columnNumber: 17
            }, this)
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 167,
            columnNumber: 15
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 159,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 157,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("ol", { className: "home-career", children: [0, 1, 2, 3, 5].map((index) => {
        const [date, club] = career[index];
        return /* @__PURE__ */ jsxDEV("li", { children: [
          /* @__PURE__ */ jsxDEV("time", { children: date }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 176,
            columnNumber: 37
          }, this),
          /* @__PURE__ */ jsxDEV("h3", { children: club }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 176,
            columnNumber: 56
          }, this),
          /* @__PURE__ */ jsxDEV("p", { children: about2.jobs[index] }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
            lineNumber: 176,
            columnNumber: 71
          }, this)
        ] }, club, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 176,
          columnNumber: 22
        }, this);
      }) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 173,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 156,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 155,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
    lineNumber: 48,
    columnNumber: 5
  }, this);
}
function StoreNotFound({ site: site2, language }) {
  const copy = storeCopy[language];
  return /* @__PURE__ */ jsxDEV(StoreFrame, { site: site2, language, route: { name: "notFound" }, children: /* @__PURE__ */ jsxDEV("section", { className: "store-section site-container kit-missing", children: [
    /* @__PURE__ */ jsxDEV("div", { children: [
      /* @__PURE__ */ jsxDEV("p", { className: "store-kicker", children: "404" }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 191,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("h1", { className: "kit-display", children: copy.missing[0] }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 192,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: copy.missing[1] }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 193,
        columnNumber: 11
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "store-actions", children: [
        /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-brand", href: pathForRoute(language, { name: "home" }), children: copy.home }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 195,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("a", { className: "kit-button kit-button-outline", href: pathForRoute(language, { name: "pass" }), children: copy.passPricing }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
          lineNumber: 196,
          columnNumber: 13
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
        lineNumber: 194,
        columnNumber: 11
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 190,
      columnNumber: 9
    }, this),
    /* @__PURE__ */ jsxDEV(MissingPitch, {}, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
      lineNumber: 199,
      columnNumber: 9
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
    lineNumber: 189,
    columnNumber: 7
  }, this) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreHome.tsx",
    lineNumber: 188,
    columnNumber: 5
  }, this);
}
const site = { ...metadata, interactivePages: { ...metadata.interactivePages, pass: StorePass, ebook: StoreEbook, ebookConfirm: StoreEbookConfirm }, account: StoreAccount, home: StoreHome, notFound: StoreNotFound };
const CONTACT_EMAILS = {
  support: "support@tacticsmadeclear.store",
  privacy: "privacy@tacticsmadeclear.store",
  legal: "legal@tacticsmadeclear.store"
};
const COMPANY_DETAILS = {
  name: "SPORTPREDICTOR SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ",
  displayName: "SPORTPREDICTOR SP. Z O.O.",
  krs: "0000945245",
  nip: "8982272393",
  regon: "520952838",
  address: "Marii Curie-Skłodowskiej 12, 50-381 Wrocław, Polska"
};
const legalLocales = { en: en.legal, pl: pl.legal, es: es.legal };
function Section({ title, children }) {
  return /* @__PURE__ */ jsxDEV("section", { className: "legal-section", children: [
    /* @__PURE__ */ jsxDEV("h3", { children: title }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 10,
      columnNumber: 7
    }, this),
    children
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 9,
    columnNumber: 5
  }, this);
}
function TextSection({ title, body }) {
  return /* @__PURE__ */ jsxDEV(Section, { title, children: /* @__PURE__ */ jsxDEV("p", { children: body }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 17,
    columnNumber: 33
  }, this) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 17,
    columnNumber: 10
  }, this);
}
function List({ items }) {
  return /* @__PURE__ */ jsxDEV("ul", { children: Object.values(items).map((text) => /* @__PURE__ */ jsxDEV("li", { children: text }, text, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 21,
    columnNumber: 50
  }, this)) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 21,
    columnNumber: 10
  }, this);
}
function ContactSection({ copy, email }) {
  return /* @__PURE__ */ jsxDEV(Section, { title: copy.title, children: /* @__PURE__ */ jsxDEV("p", { children: [
    copy.body,
    " ",
    /* @__PURE__ */ jsxDEV("a", { href: `mailto:${email}`, children: email }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 27,
      columnNumber: 22
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 27,
    columnNumber: 7
  }, this) }, void 0, false, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 26,
    columnNumber: 5
  }, this);
}
function TermsDocument({ copy }) {
  return /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.acceptance }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 35,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.description }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 36,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.accounts.title, children: [
      /* @__PURE__ */ jsxDEV("h4", { children: copy.accounts.registrationTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 38,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.accounts.registration }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 39,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: copy.accounts.securityTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 40,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.accounts.security }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 41,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: copy.accounts.terminationTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 42,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.accounts.termination }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 43,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 37,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.payments.title, children: [
      /* @__PURE__ */ jsxDEV("h4", { children: copy.payments.pricingTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 46,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.payments.pricing }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 47,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: copy.payments.billingTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 48,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.payments.billing }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 49,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: copy.payments.refundsTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 50,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.payments.refunds }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 51,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: copy.payments.cancellationTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 52,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.payments.cancellation }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 53,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 45,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.content.title, children: [
      /* @__PURE__ */ jsxDEV("h4", { children: copy.content.ownershipTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 56,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.content.ownership }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 57,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: copy.content.licenseTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 58,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.content.license }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 59,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: copy.content.prohibitedTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 60,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: copy.content.prohibitedIntro }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 61,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(List, { items: copy.content.prohibited }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 62,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 55,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.acceptable.title, children: [
      /* @__PURE__ */ jsxDEV("p", { children: copy.acceptable.intro }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 65,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(List, { items: copy.acceptable.items }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 66,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 64,
      columnNumber: 7
    }, this),
    [copy.ip, copy.disclaimers, copy.liability, copy.backup, copy.changes, copy.law].map((section) => /* @__PURE__ */ jsxDEV(TextSection, { ...section }, section.title, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 69,
      columnNumber: 9
    }, this)),
    /* @__PURE__ */ jsxDEV(ContactSection, { copy: copy.contact, email: CONTACT_EMAILS.legal }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 71,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 34,
    columnNumber: 5
  }, this);
}
function PrivacyDocument({ copy, language }) {
  const { sharing } = copy;
  const processors = {
    Stripe: sharing.stripe,
    Supabase: sharing.supabase,
    Netlify: sharing.netlify,
    Sentry: sharing.sentry,
    Postmark: sharing.postmark,
    Google: sharing.google,
    Plausible: sharing.plausible,
    Umami: sharing.umami
  };
  return /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.intro }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 83,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.collect.title, children: [
      /* @__PURE__ */ jsxDEV("h4", { children: copy.collect.providedTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 85,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(List, { items: copy.collect.provided }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 86,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: copy.collect.automaticTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 87,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(List, { items: copy.collect.automatic }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 88,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 84,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.use.title, children: /* @__PURE__ */ jsxDEV(List, { items: copy.use.items }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 90,
      columnNumber: 39
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 90,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.storage }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 91,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: sharing.title, children: [
      /* @__PURE__ */ jsxDEV("p", { children: sharing.body }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 93,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("ul", { children: Object.entries(processors).map(([name, purpose]) => /* @__PURE__ */ jsxDEV("li", { children: [
        /* @__PURE__ */ jsxDEV("strong", { children: name }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 95,
          columnNumber: 26
        }, this),
        " - ",
        purpose
      ] }, name, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 95,
        columnNumber: 11
      }, this)) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 94,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 92,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.rights.title, children: [
      /* @__PURE__ */ jsxDEV("p", { children: copy.rights.body }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 99,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(List, { items: copy.rights.items }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 100,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 98,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.cookies.title, children: /* @__PURE__ */ jsxDEV("p", { children: [
      copy.cookies.before,
      " ",
      /* @__PURE__ */ jsxDEV("a", { href: pathForRoute(language, { name: "legal", document: "cookies" }), children: copy.cookies.link }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 103,
        columnNumber: 34
      }, this),
      copy.cookies.after
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 103,
      columnNumber: 9
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 102,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.children }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 107,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.changes }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 108,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(ContactSection, { copy: copy.contact, email: CONTACT_EMAILS.privacy }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 109,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 82,
    columnNumber: 5
  }, this);
}
function CookieTypes({ title, body, entries }) {
  return /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
    /* @__PURE__ */ jsxDEV("h4", { children: title }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 121,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("p", { children: body }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 122,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("ul", { children: Object.values(entries).map((item) => /* @__PURE__ */ jsxDEV("li", { children: [
      /* @__PURE__ */ jsxDEV("strong", { children: item.label }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 123,
        columnNumber: 70
      }, this),
      " - ",
      item.body
    ] }, item.label, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 123,
      columnNumber: 49
    }, this)) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 123,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 120,
    columnNumber: 5
  }, this);
}
function CookiesDocument({ copy, language }) {
  const { types, thirdParty, localStorage: localStorage2, manage, duration } = copy;
  const studioCookies = `${STUDIO_URL}${language === "en" ? "" : `/${language}`}/cookies`;
  return /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.what }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 133,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.use }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 134,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: types.title, children: [
      /* @__PURE__ */ jsxDEV(CookieTypes, { title: types.essentialTitle, body: types.essentialBody, entries: types.essential }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 136,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(CookieTypes, { title: types.preferenceTitle, body: types.preferenceBody, entries: types.preference }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 137,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(CookieTypes, { title: types.analyticsTitle, body: types.analyticsBody, entries: types.analytics }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 138,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: types.analyticsNote }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 139,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 135,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: thirdParty.title, children: [
      /* @__PURE__ */ jsxDEV("p", { children: thirdParty.body }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 142,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("ul", { children: [
        /* @__PURE__ */ jsxDEV("li", { children: [
          /* @__PURE__ */ jsxDEV("strong", { children: "Supabase" }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
            lineNumber: 144,
            columnNumber: 15
          }, this),
          " - ",
          thirdParty.supabase
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 144,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV("li", { children: [
          /* @__PURE__ */ jsxDEV("strong", { children: "Stripe" }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
            lineNumber: 145,
            columnNumber: 15
          }, this),
          " - ",
          thirdParty.stripe
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 145,
          columnNumber: 11
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 143,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: thirdParty.policies }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 147,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("ul", { children: [
        /* @__PURE__ */ jsxDEV("li", { children: /* @__PURE__ */ jsxDEV("a", { href: "https://supabase.com/privacy", children: thirdParty.supabasePolicy }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 149,
          columnNumber: 15
        }, this) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 149,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV("li", { children: /* @__PURE__ */ jsxDEV("a", { href: "https://stripe.com/privacy", children: thirdParty.stripePolicy }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 150,
          columnNumber: 15
        }, this) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 150,
          columnNumber: 11
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 148,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 141,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: localStorage2.title, children: [
      /* @__PURE__ */ jsxDEV("p", { children: localStorage2.body }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 154,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(List, { items: localStorage2.items }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 155,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 153,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: manage.title, children: [
      /* @__PURE__ */ jsxDEV("h4", { children: manage.browserTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 158,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: manage.browserBody }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 159,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV(List, { items: manage.browser }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 160,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("h4", { children: manage.impactTitle }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 161,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: [
        /* @__PURE__ */ jsxDEV("strong", { children: manage.important }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 162,
          columnNumber: 12
        }, this),
        " ",
        manage.impactBody
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 162,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: /* @__PURE__ */ jsxDEV("a", { href: studioCookies, children: [
        manage.changeConsent,
        " · TMC Studio"
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 163,
        columnNumber: 12
      }, this) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 163,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 157,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: duration.title, children: [
      /* @__PURE__ */ jsxDEV("p", { children: [
        /* @__PURE__ */ jsxDEV("strong", { children: duration.sessionTitle }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 166,
          columnNumber: 12
        }, this),
        " - ",
        duration.sessionBody
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 166,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: [
        /* @__PURE__ */ jsxDEV("strong", { children: duration.persistentTitle }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
          lineNumber: 167,
          columnNumber: 12
        }, this),
        " - ",
        duration.persistentBody
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 167,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 165,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(TextSection, { ...copy.updates }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 169,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(ContactSection, { copy: copy.contact, email: CONTACT_EMAILS.privacy }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 170,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 132,
    columnNumber: 5
  }, this);
}
function RefundsDocument({ copy }) {
  return /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
    /* @__PURE__ */ jsxDEV(Section, { title: copy.payments.refundsTitle, children: [
      /* @__PURE__ */ jsxDEV("p", { children: copy.payments.refunds }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 179,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: /* @__PURE__ */ jsxDEV("a", { href: `mailto:${CONTACT_EMAILS.support}`, children: CONTACT_EMAILS.support }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 180,
        columnNumber: 12
      }, this) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 180,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 178,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(Section, { title: copy.payments.cancellationTitle, children: /* @__PURE__ */ jsxDEV("p", { children: copy.payments.cancellation }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 182,
      columnNumber: 56
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 182,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 177,
    columnNumber: 5
  }, this);
}
function CompanyDocument({ copy, language }) {
  return /* @__PURE__ */ jsxDEV(Fragment$1, { children: [
    /* @__PURE__ */ jsxDEV(Section, { title: legalPageCopy[language].details, children: [
      /* @__PURE__ */ jsxDEV("p", { children: /* @__PURE__ */ jsxDEV("strong", { children: COMPANY_DETAILS.name }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 191,
        columnNumber: 12
      }, this) }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 191,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: COMPANY_DETAILS.address }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 192,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { children: [
        "KRS: ",
        COMPANY_DETAILS.krs,
        " · NIP: ",
        COMPANY_DETAILS.nip,
        " · REGON: ",
        COMPANY_DETAILS.regon
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
        lineNumber: 193,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 190,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(ContactSection, { copy: copy.terms.contact, email: CONTACT_EMAILS.legal }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 195,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV(ContactSection, { copy: copy.privacy.contact, email: CONTACT_EMAILS.privacy }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
      lineNumber: 196,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/LegalDocuments.tsx",
    lineNumber: 189,
    columnNumber: 5
  }, this);
}
function legalDocumentInfo(language, document2) {
  const { terms, privacy, cookies } = legalLocales[language];
  const { legal } = storeCopy[language];
  const documents2 = {
    terms: { title: terms.title, excerpts: [terms.description.body, terms.payments.billing, terms.payments.cancellation] },
    privacy: { title: privacy.title, excerpts: [privacy.intro.body, privacy.storage.body] },
    cookies: { title: cookies.title, excerpts: [cookies.what.body, cookies.types.analyticsNote] },
    refunds: { title: legal[3], excerpts: [terms.payments.refunds, terms.payments.cancellation] },
    company: { title: legal[4], excerpts: [COMPANY_DETAILS.displayName, COMPANY_DETAILS.address] }
  };
  return documents2[document2];
}
function StoreLegal({ site: site2, language, document: document2 }) {
  const copy = legalPageCopy[language];
  const source = legalLocales[language];
  const { title, excerpts } = legalDocumentInfo(language, document2);
  const content = {
    terms: /* @__PURE__ */ jsxDEV(TermsDocument, { copy: source.terms }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
      lineNumber: 26,
      columnNumber: 12
    }, this),
    privacy: /* @__PURE__ */ jsxDEV(PrivacyDocument, { copy: source.privacy, language }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
      lineNumber: 27,
      columnNumber: 14
    }, this),
    cookies: /* @__PURE__ */ jsxDEV(CookiesDocument, { copy: source.cookies, language }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
      lineNumber: 28,
      columnNumber: 14
    }, this),
    refunds: /* @__PURE__ */ jsxDEV(RefundsDocument, { copy: source.terms }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
      lineNumber: 29,
      columnNumber: 14
    }, this),
    company: /* @__PURE__ */ jsxDEV(CompanyDocument, { copy: source, language }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
      lineNumber: 30,
      columnNumber: 14
    }, this)
  };
  return /* @__PURE__ */ jsxDEV(StoreFrame, { site: site2, language, route: { name: "legal", document: document2 }, children: [
    /* @__PURE__ */ jsxDEV("div", { className: "legal-draft", children: /* @__PURE__ */ jsxDEV("p", { className: "site-container", children: source.draftBanner }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
      lineNumber: 34,
      columnNumber: 36
    }, this) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
      lineNumber: 34,
      columnNumber: 7
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "site-container legal-page", children: [
      /* @__PURE__ */ jsxDEV("h1", { className: "kit-display", children: copy.title }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
        lineNumber: 36,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "store-section-intro", children: copy.intro }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
        lineNumber: 37,
        columnNumber: 9
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "legal-version", children: [
        /* @__PURE__ */ jsxDEV(ProductLogo, { index: 0 }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
          lineNumber: 39,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV(ProductLogo, { index: 1 }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
          lineNumber: 39,
          columnNumber: 36
        }, this),
        /* @__PURE__ */ jsxDEV(ProductLogo, { index: 2 }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
          lineNumber: 39,
          columnNumber: 61
        }, this),
        /* @__PURE__ */ jsxDEV("time", { dateTime: legalVersion, children: copy.version }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
          lineNumber: 40,
          columnNumber: 11
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
        lineNumber: 38,
        columnNumber: 9
      }, this),
      copy.translation && /* @__PURE__ */ jsxDEV("p", { className: "legal-translation", children: copy.translation }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
        lineNumber: 42,
        columnNumber: 30
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "legal-layout", children: [
        /* @__PURE__ */ jsxDEV("nav", { "aria-label": copy.title, children: /* @__PURE__ */ jsxDEV("ul", { className: "legal-nav", children: legalDocuments.map((item, index) => /* @__PURE__ */ jsxDEV("li", { children: /* @__PURE__ */ jsxDEV(
          "a",
          {
            href: pathForRoute(language, { name: "legal", document: item }),
            "aria-current": item === document2 ? "page" : void 0,
            children: storeCopy[language].legal[index]
          },
          void 0,
          false,
          {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
            lineNumber: 48,
            columnNumber: 32
          },
          this
        ) }, item, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
          lineNumber: 48,
          columnNumber: 17
        }, this)) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
          lineNumber: 46,
          columnNumber: 13
        }, this) }, void 0, false, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
          lineNumber: 45,
          columnNumber: 11
        }, this),
        /* @__PURE__ */ jsxDEV("article", { className: "legal-document", children: [
          /* @__PURE__ */ jsxDEV("h2", { className: "kit-display", children: title }, void 0, false, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
            lineNumber: 54,
            columnNumber: 13
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "legal-summary", children: [
            /* @__PURE__ */ jsxDEV("h3", { children: copy.summary }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
              lineNumber: 56,
              columnNumber: 15
            }, this),
            /* @__PURE__ */ jsxDEV("ul", { children: excerpts.map((text) => /* @__PURE__ */ jsxDEV("li", { children: [
              /* @__PURE__ */ jsxDEV("span", { "aria-hidden": "true", children: "✓" }, void 0, false, {
                fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
                lineNumber: 58,
                columnNumber: 56
              }, this),
              text
            ] }, text, true, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
              lineNumber: 58,
              columnNumber: 41
            }, this)) }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
              lineNumber: 57,
              columnNumber: 15
            }, this)
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
            lineNumber: 55,
            columnNumber: 13
          }, this),
          content[document2],
          /* @__PURE__ */ jsxDEV("div", { className: "legal-print", children: [
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: "kit-button kit-button-outline", "data-print-legal": true, hidden: true, children: copy.print }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
              lineNumber: 63,
              columnNumber: 15
            }, this),
            /* @__PURE__ */ jsxDEV("script", { src: "/print-legal.js", defer: true }, void 0, false, {
              fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
              lineNumber: 64,
              columnNumber: 15
            }, this)
          ] }, void 0, true, {
            fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
            lineNumber: 62,
            columnNumber: 13
          }, this)
        ] }, void 0, true, {
          fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
          lineNumber: 53,
          columnNumber: 11
        }, this)
      ] }, void 0, true, {
        fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
        lineNumber: 44,
        columnNumber: 9
      }, this)
    ] }, void 0, true, {
      fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
      lineNumber: 35,
      columnNumber: 7
    }, this)
  ] }, void 0, true, {
    fileName: "/home/user/TMC_Studio/apps/store/src/StoreLegal.tsx",
    lineNumber: 33,
    columnNumber: 5
  }, this);
}
function renderPage(site2, language) {
  return renderToString(jsx(SiteRoot, { site: site2, language }));
}
function renderPrerenderPage(site2, page) {
  var _a;
  if (page.route.name === "home")
    return renderPage(site2, page.language);
  if (page.interactive) {
    const Page = (_a = site2.interactivePages) == null ? void 0 : _a[page.interactive.name];
    if (!Page)
      throw new Error(`Unknown interactive page: ${page.interactive.name}`);
    return renderToString(jsx(Page, { site: site2, language: page.language, data: page.interactive.data }));
  }
  if (page.content)
    return renderToString(page.content);
  return renderToString(jsx(KitPage, { site: site2, language: page.language, route: page.route }));
}
function renderNotFoundPage(site2, language) {
  return renderToString(jsx(KitPage, { site: site2, language, route: { name: "notFound" } }));
}
const ebookConfirm = {};
const ebooks = ebookRoutes.map(() => ({}));
const about = {};
const pass = {};
const faq = {};
const aboutRoute = { name: "about" };
const passRoute = { name: "pass" };
for (const language of SITE_LANGUAGES) {
  ebookConfirm[language] = {
    route: { name: "ebookConfirm" },
    title: book[language].confirm + " | " + site.name,
    description: book[language].consent,
    content: /* @__PURE__ */ jsxDEV(StoreEbookConfirm, { site, language }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/entry-server.tsx",
      lineNumber: 29,
      columnNumber: 14
    }, void 0),
    interactive: { name: "ebookConfirm", data: null }
  };
  ebookRoutes.forEach((route, index) => {
    const copy = editionCopy(language, index);
    ebooks[index][language] = {
      route,
      title: copy.title + " | " + site.name,
      description: copy.body,
      content: /* @__PURE__ */ jsxDEV(StoreEbook, { site, language, data: index }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/entry-server.tsx",
        lineNumber: 36,
        columnNumber: 16
      }, void 0),
      interactive: { name: "ebook", data: index }
    };
  });
  about[language] = {
    route: aboutRoute,
    title: `${aboutCopy[language].degree} ${author} | ${site.name}`,
    description: aboutCopy[language].intro,
    content: /* @__PURE__ */ jsxDEV(StoreAbout, { site, language }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/entry-server.tsx",
      lineNumber: 44,
      columnNumber: 14
    }, void 0)
  };
  pass[language] = {
    route: passRoute,
    title: `Pass | ${site.name}`,
    description: pricingCopy[language].body,
    content: /* @__PURE__ */ jsxDEV(StorePass, { site, language }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/entry-server.tsx",
      lineNumber: 50,
      columnNumber: 14
    }, void 0),
    interactive: { name: "pass", data: null }
  };
  faq[language] = {
    route: { name: "faq" },
    title: storeFaq[language].metaTitle,
    description: storeFaq[language].metaDescription,
    content: /* @__PURE__ */ jsxDEV(StoreFrame, { site, language, route: { name: "faq" }, children: /* @__PURE__ */ jsxDEV(FaqContent, { site, language }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/entry-server.tsx",
      lineNumber: 59,
      columnNumber: 9
    }, void 0) }, void 0, false, {
      fileName: "/home/user/TMC_Studio/apps/store/src/entry-server.tsx",
      lineNumber: 58,
      columnNumber: 7
    }, void 0)
  };
}
const legalPages = legalDocuments.map((document2) => {
  const translations = {};
  for (const language of SITE_LANGUAGES) {
    const { title, excerpts } = legalDocumentInfo(language, document2);
    translations[language] = {
      route: { name: "legal", document: document2 },
      title: `${title} | ${site.name}`,
      description: excerpts[0],
      lastModified: legalVersion,
      content: /* @__PURE__ */ jsxDEV(StoreLegal, { site, language, document: document2 }, void 0, false, {
        fileName: "/home/user/TMC_Studio/apps/store/src/entry-server.tsx",
        lineNumber: 74,
        columnNumber: 16
      }, void 0)
    };
  }
  return translations;
});
const pageTranslations = [about, ...ebooks, ebookConfirm, pass, faq, ...legalPages];
export {
  getPitchDimensions as A,
  hasPosition as B,
  isDrawingElement as C,
  DEFAULT_TEAM_SETTINGS as D,
  isEquipmentElement as E,
  FREE_SQUAD_LIMIT as F,
  isPlainPitchLines as G,
  HALF_BOARD_DEPTH_M as H,
  isTextElement as I,
  isZoneElement as J,
  PENALTY_BOARD_DEPTH_M as P,
  PRIVATE_PATHS,
  SITE_LANGUAGES,
  DEFAULT_BALL_DEFAULTS as a,
  DEFAULT_LINE_SETTINGS as b,
  DEFAULT_PITCH_CONFIG as c,
  isBallElement as d,
  isPlayerElement as e,
  DEFAULT_SQUAD as f,
  getElementZIndex as g,
  getPrerenderPages,
  DEFAULT_PLAYER_DEFAULTS as h,
  isArrowElement as i,
  DEFAULT_ARROW_DEFAULTS as j,
  DEFAULT_COACHING_PROFILE as k,
  DEFAULT_EQUIPMENT_DEFAULTS as l,
  DEFAULT_EXERCISE_DETAILS as m,
  DEFAULT_PITCH_BOARD_ID as n,
  DEFAULT_PITCH_SETTINGS as o,
  DEFAULT_PLAYER_ORIENTATION_SETTINGS as p,
  pageTranslations,
  pathForRoute,
  DEFAULT_SESSION_PLAN_DETAILS as q,
  DEFAULT_TEXT_DEFAULTS as r,
  renderNotFoundPage,
  renderPage,
  renderPrerenderPage,
  DEFAULT_ZONE_DEFAULTS as s,
  site,
  DEFAULT_Z_INDEXES as t,
  PITCH_BOARDS as u,
  PITCH_THEMES as v,
  PLAIN_PITCH_LINES as w,
  PREMIUM_SQUAD_PER_TEAM_LIMIT as x,
  PREMIUM_SQUAD_TOTAL_LIMIT as y,
  getPitchBoardId as z
};
