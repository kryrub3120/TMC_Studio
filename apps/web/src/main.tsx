import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { LanguageProvider, type Language } from "@tmc/ui";
import { WebApp } from "./app/WebApp";
import { guardGhostTaps } from "./utils/ghostTap";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { UpdatePrompt } from "./components/UpdatePrompt";
import { initializeMonitoring } from "./lib/monitoring";
import { getPublicRoute, localizePublicPath } from "./seo/publicSeo";
import { dropBoardLanguageFromUrl, rememberLanguageFromUrl } from "./lib/languageFromUrl";
import { rememberContentSiteReturn } from "./lib/contentSiteReturn";
import { rememberSocialSource } from "./lib/socialSource";
import { returnFromProvider } from "./lib/oauthHistory";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./index.css";

const isTauri =
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
const Router = isTauri ? HashRouter : BrowserRouter;
const publicRoute = isTauri ? null : getPublicRoute(window.location.pathname);
// Links from the content sites carry ?lang=; a localized public path (/pl/...) still wins.
const urlLanguage = isTauri ? null : rememberLanguageFromUrl(window.location.search);
if (!isTauri) rememberContentSiteReturn(window.location.search, document.referrer, urlLanguage);
if (!isTauri) dropBoardLanguageFromUrl();

if (!isTauri) rememberSocialSource(window.location.search);

void initializeMonitoring();

function handleLanguageChange(language: Language) {
  // The app can navigate from a public page to /board without a reload. Resolve
  // the route at click time so changing the editor language never returns home.
  const currentPublicRoute = getPublicRoute(window.location.pathname);
  if (!currentPublicRoute) return;
  const nextPath = localizePublicPath(currentPublicRoute.basePath, language);
  if (nextPath !== window.location.pathname) window.location.assign(nextPath);
}

const tree = (
  <React.StrictMode>
    <AppErrorBoundary>
      <LanguageProvider
        initialLanguage={publicRoute?.language ?? urlLanguage ?? undefined}
        onLanguageChange={isTauri ? undefined : handleLanguageChange}
      >
        <Router>
          <WebApp />
        </Router>
        <UpdatePrompt />
      </LanguageProvider>
    </AppErrorBoundary>
  </React.StrictMode>
);

// "Open TMC Studio" on a site links to /?lang=es: open the public page in that language.
const localizedPath = publicRoute && urlLanguage && urlLanguage !== publicRoute.language
  ? localizePublicPath(publicRoute.basePath, urlLanguage)
  : null;

guardGhostTaps();

const root = document.getElementById("root")!;
function start() {
  if (localizedPath && localizedPath !== window.location.pathname) {
    window.location.replace(localizedPath + window.location.search + window.location.hash);
  } else if (publicRoute && root.hasChildNodes()) {
    hydrateRoot(root, tree);
  } else {
    createRoot(root).render(tree);
  }
}
// Back from Google: first step back over its pages, then sign in (see oauthHistory).
if (isTauri || !returnFromProvider(start)) start();
