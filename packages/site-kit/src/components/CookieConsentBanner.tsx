import { useEffect, useRef, useState } from 'react';
import { consent, decide } from '../analytics';
import { pathForRoute } from '../routes';
import type { SiteLanguage } from '../types';

const labels = {
  pl: ['Używamy niezbędnych plików cookies. Czy możemy też mierzyć odwiedziny przez Google Analytics? Używa własnych cookies.', 'Polityka cookies', 'Odrzucam', 'Akceptuję'],
  en: ['We use essential cookies. May we also measure visits with Google Analytics? It sets its own cookies.', 'Cookie policy', 'Reject', 'Accept'],
  es: ['Usamos cookies necesarias. ¿Podemos medir también las visitas con Google Analytics? Usa sus propias cookies.', 'Política de cookies', 'Rechazar', 'Aceptar'],
};

export function CookieConsentBanner({ language }: { language: SiteLanguage }) {
  const policyLink = useRef<HTMLAnchorElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [visible, show] = useState(() => consent() === null);
  const [body, policy, reject, accept] = labels[language];
  useEffect(() => {
    const open = () => {
      opener.current = document.querySelector<HTMLElement>('[data-cookie-settings]');
      show(true);
      policyLink.current?.focus();
    };
    window.addEventListener('tmc-cookie-consent-reset', open);
    return () => window.removeEventListener('tmc-cookie-consent-reset', open);
  }, []);
  useEffect(() => {
    if (visible && opener.current) policyLink.current?.focus();
  }, [visible]);

  function choose(analytics: boolean) {
    decide(analytics);
    show(false);
    opener.current?.focus();
    opener.current = null;
  }

  if (!visible) return null;
  const url = 'https://tacticsmadeclear.store' + pathForRoute(language, { name: 'legal', document: 'cookies' });
  return <aside aria-label={policy} className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-3xl rounded-xl border border-border bg-surface p-3 sm:p-4 text-xs sm:text-sm text-text shadow-lg print:hidden">
    <p>{body} <a ref={policyLink} className="underline" href={url}>{policy}</a></p>
    <div className="mt-2 sm:mt-3 flex gap-2">
      {[reject, accept].map((label, i) => <button key={label} type="button" className="kit-button kit-button-outline flex-1"
        onClick={() => choose(i === 1)}>{label}</button>)}
    </div>
  </aside>;
}
