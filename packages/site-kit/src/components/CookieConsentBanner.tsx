import { useEffect, useState } from 'react';
import { consent, decide } from '../analytics';
import { pathForRoute } from '../routes';
import type { SiteLanguage } from '../types';

const labels = {
  pl: ['Używamy niezbędnych plików cookies. Czy możemy też mierzyć odwiedziny w Plausible?', 'Polityka cookies', 'Odrzucam', 'Akceptuję'],
  en: ['We use essential cookies. May we also measure visits with Plausible?', 'Cookie policy', 'Reject', 'Accept'],
  es: ['Usamos cookies necesarias. ¿Podemos medir también las visitas con Plausible?', 'Política de cookies', 'Rechazar', 'Aceptar'],
};

export function CookieConsentBanner({ language }: { language: SiteLanguage }) {
  const [visible, show] = useState(() => consent() === null);
  const [body, policy, reject, accept] = labels[language];
  useEffect(() => {
    const open = () => show(true);
    window.addEventListener('tmc-cookie-consent-reset', open);
    return () => window.removeEventListener('tmc-cookie-consent-reset', open);
  }, []);
  if (!visible) return null;
  const url = 'https://tacticsmadeclear.store' + pathForRoute(language, { name: 'legal', document: 'cookies' });
  return <aside aria-label={policy} className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-3xl rounded-xl border border-border bg-surface p-4 text-sm text-text shadow-lg print:hidden">
    <p>{body} <a className="underline" href={url}>{policy}</a></p>
    <div className="mt-3 flex gap-2">
      {[reject, accept].map((label, i) => <button key={label} type="button" className="kit-button kit-button-outline flex-1"
        onClick={() => { decide(i === 1); show(false); }}>{label}</button>)}
    </div>
  </aside>;
}
