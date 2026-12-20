import { useEffect, useState } from 'react';
import { loginPath, useSiteAuth } from '../auth';
import { printCopy } from '../print-copy';
import { matchCopy, planCopy } from '../plan-copy';
import { accountCopy } from '../account-copy';
import { downloadAccountData, openBillingPortal, products, useMembership, type Entitlement } from '../account';
import { useLibraryIndex } from '../library';
import { useSavedDrills } from '../saved-drills';
import { pathForRoute } from '../routes';
import type { SiteLanguage, SitePageProps } from '../types';
import { GuestPlanIntro } from './GuestPlanIntro';
import { SiteChrome } from './SiteChrome';

export function AccountAction({ label, action, errorLabel }: { label: string; action: () => Promise<void>; errorLabel: string }) {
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
  return <div>
    <button className="kit-button kit-button-outline disabled:opacity-70" type="button" disabled={pending} onClick={() => void run()}>{label}</button>
    {failed && <p role="alert" className="mt-1 text-sm text-red-700">{errorLabel}</p>}
  </div>;
}

export function SubscriptionRows({ entitlements, language }: { entitlements: Entitlement[]; language: SiteLanguage }) {
  const copy = accountCopy[language];
  const format = new Intl.DateTimeFormat(language, { dateStyle: 'medium' });
  return entitlements.length ? <ul className="grid gap-3">
    {entitlements.map((item) => {
      const end = item.status === 'trialing' ? item.trial_end ?? item.current_period_end : item.current_period_end;
      return <li key={item.id} className="rounded-xl border border-border bg-surface p-4">
        <h3 className="font-bold">{products[item.product]}</h3>
        <p className="mt-1 text-sm text-muted">{copy.statuses[item.status]}{item.billing_cycle && ` · ${copy[item.billing_cycle]}`}</p>
        {end && <p className="mt-1 text-sm">{item.cancel_at_period_end ? copy.accessEnds : copy.billingDate} · {format.format(new Date(end))}</p>}
      </li>;
    })}
  </ul> : <p>{copy.noSubscriptions}</p>;
}

type AccountTab = 'saved' | 'plans' | 'subscription' | 'settings';

export function AccountPage({ site, language }: SitePageProps) {
  const { client, session, ready } = useSiteAuth();
  const path = pathForRoute(language, { name: 'account' });
  const copy = accountCopy[language];
  const nav = site.copy[language].nav;
  if (ready && !session && site.library) {
    return <SiteChrome site={site} language={language} route={{ name: 'account' }} showStudioBanner={false}>
      <section className="site-container py-8 md:py-12">
        <GuestPlanIntro site={site} language={language} next={path} />
      </section>
    </SiteChrome>;
  }
  return (
    <SiteChrome site={site} language={language} route={{ name: 'account' }} showStudioBanner={false}>
      <section className="site-container py-8 md:py-12">
        <div className="flex flex-wrap items-center gap-4">
          {ready && session && <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-2xl bg-[#0B1220] text-xl font-bold text-white">
            {session.user.email?.charAt(0).toUpperCase()}
          </span>}
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight">{nav.account}</h1>
            {ready && session && <p className="mt-1 break-all text-sm text-muted">{session.user.email} · {copy.since}{' '}
              {new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(new Date(session.user.created_at))}
            </p>}
          </div>
          {ready && session && site.library && <a className="kit-button kit-button-brand md:ml-auto"
            href={pathForRoute(language, { name: site.library === 'throwin' ? 'matchPlan' : 'trainingPlan', id: 'new' })}>{site.library === 'throwin' ? matchCopy[language].title : planCopy[language].newPlan}</a>}
        </div>
        {ready && client && session ? <AccountDetails key={session.user.id} site={site} language={language} />
          : ready && <a className="kit-button kit-button-brand mt-4" href={loginPath(language, path)}>{nav.signIn}</a>}
      </section>
    </SiteChrome>
  );
}

function AccountDetails({ site, language }: SitePageProps) {
  const [tab, setTab] = useState<AccountTab>('saved');
  const copy = accountCopy[language];
  const { client, session } = useSiteAuth();
  const membership = useMembership();
  const token = session?.access_token ?? '';
  const library = site.library!;
  const tabs: AccountTab[] = ['saved', 'plans', 'subscription', 'settings'];

  useEffect(() => {
    function sync() {
      const value = location.hash.slice(1);
      setTab(value === 'plans' || value === 'subscription' || value === 'settings' ? value : 'saved');
    }
    sync();
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);

  return <div className="mt-5 grid gap-5 md:grid-cols-[minmax(10rem,15rem)_1fr]">
    <nav aria-label={site.copy[language].nav.account} className="flex flex-wrap content-start gap-1.5 md:flex-col">
      {tabs.map((name) => <a key={name} href={`#${name}`} aria-current={tab === name ? 'location' : undefined}
        className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold hover:bg-surface2 aria-[current=location]:border-[#0B1220] aria-[current=location]:bg-[#0B1220] aria-[current=location]:text-white">
        {copy[name]}
      </a>)}
    </nav>
    <div className="min-w-0">
      <h2 className="mb-3 text-xl font-extrabold">{copy[tab]}</h2>
      {tab === 'saved' && <SavedPanel library={library} language={language} />}
      {tab === 'plans' && <PlansPanel library={library} language={language} />}
      {tab === 'subscription' && (
        <div className="grid gap-4">
          {!membership ? <p role="status">{copy.loading}</p> : membership.error
            ? <p role="alert">{copy.error}</p> : <SubscriptionRows entitlements={membership.entitlements} language={language} />}
          {membership?.hasStripe && <AccountAction label={copy.portal} errorLabel={copy.error} action={() => openBillingPortal(token, location.href)} />}
        </div>
      )}
      {tab === 'settings' && <div className="flex flex-wrap items-start gap-3">
        <AccountAction label={site.login![language].signOut} errorLabel={copy.error} action={async () => {
          const result = await client!.auth.signOut({ scope: 'local' });
          if (result.error) throw result.error;
        }} />
        <AccountAction label={copy.export} errorLabel={copy.error} action={() => downloadAccountData(token)} />
        <a href="https://tmcstudio.app/app?settings=profile" className="kit-button kit-button-outline text-red-700">{copy.deleteInStudio}</a>
      </div>}
    </div>
  </div>;
}

function SavedPanel({ language, library }: { language: SiteLanguage; library: 'rondo' | 'throwin' }) {
  const saved = useSavedDrills();
  const state = useLibraryIndex(language, 0);
  const copy = accountCopy[language];
  if (state.status === 'error' || (saved?.error && !saved.ids)) return <p role="alert">{copy.error}</p>;
  if (state.status !== 'ready' || !saved?.ids) return <p role="status">{copy.loading}</p>;
  const drills = state.index.drills.filter(({ id }) => saved.ids?.has(id));
  return <>
    {saved.error && <p role="alert" className="mb-2 text-sm text-red-700">{copy.error}</p>}
    {drills.length ? <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {drills.map((drill) => <li key={drill.id} className="overflow-hidden rounded-2xl border border-border bg-surface">
        <a href={pathForRoute(language, { name: library === 'rondo' ? 'rondo' : 'throwIn', slug: drill.slug })}
          className="flex min-h-20 items-center gap-3 p-3 hover:underline">
          <span className="grid h-12 min-w-12 place-items-center rounded-lg bg-[#24713a] px-1 text-xs font-bold text-white">{drill.format ?? drill.code}</span>
          <div className="min-w-0">
            <h3 className="break-words text-sm font-bold leading-tight">{drill.title}</h3>
            <p className="mt-1 text-xs text-muted">
              {[...drill.ages.map((age) => state.index.labels.age?.[age] ?? age),
                state.index.labels[library === 'rondo' ? 'rondo_goal' : 'throwin_goal']?.[drill.goal]].filter(Boolean).join(' · ')}
            </p>
          </div>
        </a>
        <div className="flex border-t border-border">
          <a className="inline-flex min-h-10 flex-1 items-center justify-center border-r border-border text-sm font-semibold hover:bg-surface2"
            href={pathForRoute(language, { name: 'print', code: drill.code })}>{printCopy[language].print}</a>
          <a className="inline-flex min-h-10 flex-1 items-center justify-center border-r border-border text-sm font-semibold hover:bg-surface2"
            href={`${pathForRoute(language, { name: library === 'throwin' ? 'matchPlan' : 'trainingPlan', id: 'new' })}?drill=${encodeURIComponent(drill.id)}`}>{planCopy[language].toPlan}</a>
          <button type="button" className="min-h-10 flex-1 text-sm font-semibold text-red-700 hover:bg-surface2"
            disabled={saved.pending.has(drill.id)} onClick={() => void saved.toggle(drill.id)}>{copy.remove}</button>
        </div>
      </li>)}
    </ul> : <p>{copy.noSaved}</p>}
  </>;
}

function PlansPanel({ language, library }: { language: SiteLanguage; library: 'rondo' | 'throwin' }) {
  const { client, session } = useSiteAuth();
  const [plans, setPlans] = useState<{ id: string; name: string }[] | null>(null);
  const [error, setError] = useState(false);
  const userId = session?.user.id;
  const copy = accountCopy[language];
  useEffect(() => {
    if (!client || !userId) return;
    const abort = new AbortController();
    void client.from('training_plans').select('id,name').eq('user_id', userId).eq('library', library)
      .order('updated_at', { ascending: false }).abortSignal(abort.signal).then(({ data, error }) => {
        if (abort.signal.aborted) return;
        setPlans(data);
        setError(Boolean(error));
      });
    return () => abort.abort();
  }, [client, library, userId]);

  if (error) return <p role="alert">{copy.error}</p>;
  if (!plans) return <p role="status">{copy.loading}</p>;
  if (!plans.length) return <p>{copy.noPlans}</p>;
  return <ul className="grid gap-2">{plans.map(({ id, name }) => <li className="flex flex-wrap items-center justify-between rounded-xl border border-border bg-surface font-bold" key={id}>
    <a href={pathForRoute(language, { name: library === 'throwin' ? 'matchPlan' : 'trainingPlan', id })} className="block p-4 hover:underline">{name}</a>
    <a className="kit-button kit-button-outline m-2"
      href={pathForRoute(language, { name: 'printPlan', id })}>{printCopy[language].print}</a>
  </li>)}</ul>;
}
