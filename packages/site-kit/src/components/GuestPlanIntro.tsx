import { loginPath } from '../auth';
import { guestPlanCopy } from '../plan-copy';
import type { SitePageProps } from '../types';

export function GuestPlanIntro({ site, language, next }: SitePageProps & { next: string }) {
  const copy = guestPlanCopy[language];
  const plan = copy[site.library ?? 'rondo'];
  const login = loginPath(language, next);
  return <div className="mx-auto my-6 max-w-xl rounded-2xl border border-border bg-surface p-6 md:p-8">
    <svg aria-hidden="true" viewBox="0 0 64 44" fill="none" stroke="currentColor" strokeWidth="2"
      className="mb-4 w-20 text-accent-text">
      <rect x="1" y="1" width="62" height="42" rx="4" />
      <path d="M32 1v42M1 12h10v20H1m62 0H53V12h10" />
      <circle cx="32" cy="22" r="7" />
      <path d="M15 33Q17 14 42 10m-7-5 7 5-5 7" strokeDasharray="4 2" />
      <circle cx="15" cy="33" r="3" fill="currentColor" />
    </svg>
    <h1 className="text-3xl font-extrabold tracking-tight">{plan.title}</h1>
    <p className="mt-2 text-muted">{plan.intro}</p>
    <ul className="my-6 list-disc space-y-2 pl-5 marker:text-accent-text">
      <li>{copy.save}</li>
      <li>{plan.print}</li>
      <li>{copy.export}</li>
    </ul>
    <div className="flex flex-wrap gap-3">
      <a className="kit-button kit-button-brand" href={login}>{copy.signUp}</a>
      <a className="kit-button kit-button-outline" href={login}>{site.copy[language].nav.signIn}</a>
    </div>
  </div>;
}
