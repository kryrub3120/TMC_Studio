import React, { Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { LANGUAGES, useTranslation, type Language } from "@tmc/ui";
import {
  AuthCallbackPage,
  InvitePage,
  NotFoundPage,
  ResetPasswordPage,
} from "../pages";
import { CookieConsentBanner } from "../components/CookieConsentBanner";
import { startAnalytics } from "../lib/analytics";
import { renderPublicRouteElements } from "./PublicRoutes";

const App = React.lazy(() => import("../App"));
const SharedAnimationPage = React.lazy(() => import("../pages/SharedAnimationPage"));
const SharedSessionPage = React.lazy(() => import("../pages/SharedSessionPage"));

const isTauri =
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

function Editor() {
  const { setLanguage } = useTranslation();
  // A public page speaks the language of its address, and keeps it on the way here
  // without a reload. The editor speaks the one that was chosen, if one was.
  useEffect(() => {
    let chosen: string | null = null;
    try {
      chosen = window.localStorage.getItem("tmc-language");
    } catch {
      // Private mode: nothing was remembered.
    }
    if (LANGUAGES.includes(chosen as Language)) setLanguage(chosen as Language);
  }, [setLanguage]);

  return (
    <Suspense fallback={null}>
      <App />
    </Suspense>
  );
}

function LegacyAppRedirect() {
  const location = useLocation();
  return <Navigate to={`/board${location.search}${location.hash}`} replace />;
}

export function WebApp() {
  const { pathname } = useLocation();
  // Counts a page view on every change of page, only after consent.
  useEffect(() => startAnalytics(), [pathname]);

  return (
    <>
      <Routes>
        {renderPublicRouteElements(isTauri ? <Editor /> : undefined)}
        <Route path="/board" element={<Editor />} />
        <Route path="/import/drill/:code" element={<Editor />} />
        <Route path="/import/plan/:id" element={<Editor />} />
        <Route path="/import/shared/:id" element={<Editor />} />
        <Route path="/import/demo/:id" element={<Editor />} />
        <Route path="/a/:id" element={<Suspense fallback={null}><SharedAnimationPage /></Suspense>} />
        <Route path="/s/:id" element={<Suspense fallback={null}><SharedSessionPage /></Suspense>} />
        <Route path="/app" element={<LegacyAppRedirect />} />
        <Route path="/invite" element={<InvitePage />} />
        <Route path="/download" element={<Navigate to="/board" replace />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <CookieConsentBanner />
    </>
  );
}
