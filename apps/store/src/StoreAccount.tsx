import { useEffect, useRef, useState } from 'react';
import {
  accountCopy, accountRequest, AccountAction, downloadAccountData, loginPath, openBillingPortal, pathForRoute,
  SubscriptionRows, useMembership, useSiteAuth, type SiteLanguage, type SitePageProps,
} from '@tmc/site-kit';
import { StoreFrame } from './StoreFrame';
import { storeAccountCopy, studioUrl } from './site';

const tabs = ['subscriptions', 'billing', 'privacy', 'profile'] as const;
type Tab = (typeof tabs)[number];

export function StoreAccount({ site, language }: SitePageProps) {
  const { ready, session } = useSiteAuth();
  const copy = storeAccountCopy[language];
  const path = pathForRoute(language, { name: 'account' });

  return <StoreFrame site={site} language={language} route={{ name: 'account' }}>
    <section className="bg-[#f4f5f7]">
      <div className="site-container py-8 md:py-12">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {ready && session && <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--identity-ink)] text-xl font-bold text-[var(--site-accent-on-dark)]">
            {session.user.email?.charAt(0).toUpperCase()}
          </span>}
          <div className="min-w-0">
            <h1 className="kit-display text-3xl font-extrabold tracking-tight">{copy.title}</h1>
            {ready && session && <p className="mt-1 break-words text-sm text-muted">{session.user.email} · {copy.shared}</p>}
          </div>
        </div>
        {ready && (session ? <StoreAccountDetails key={session.user.id} site={site} language={language} />
          : <a className="kit-button kit-button-brand mt-4" href={loginPath(language, path)}>{site.copy[language].nav.signIn}</a>)}
      </div>
    </section>
  </StoreFrame>;
}

function StoreAccountDetails({ site, language }: SitePageProps) {
  const { client, session } = useSiteAuth();
  const data = useMembership();
  const [tab, setTab] = useState<Tab>('subscriptions');
  const copy = storeAccountCopy[language];
  const common = accountCopy[language];
  const token = session!.access_token;
  const portal = () => openBillingPortal(token, location.href);
  useEffect(() => {
    function sync() {
      const current = location.hash.slice(1);
      setTab(tabs.find((name) => name === current) ?? 'subscriptions');
    }
    sync();
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);

  const entitlements = data?.entitlements ?? [];
  const active = entitlements.filter(({ status, current_period_end }) =>
    ['active', 'trialing', 'past_due'].includes(status)
    && (!current_period_end || Date.parse(current_period_end) > Date.now() - 3 * 24 * 60 * 60 * 1000));
  const pass = active.some(({ product }) => product === 'pass');
  const libraryPlan = (sku: 'rondo_premium' | 'throwin_premium' | 'defence_premium') => {
    if (pass) return 'TMC Pass';
    return active.some(({ product }) => product === sku) ? 'Premium' : 'Free';
  };
  const premiumPath = pathForRoute(language, { name: 'premium' });
  const tools = [
    { name: 'Rondopedia', color: 'bg-[#ff6b2c]', plan: libraryPlan('rondo_premium'),
      href: 'https://rondopedia.com' + premiumPath, action: copy.seePremium },
    { name: 'Throwinpedia', color: 'bg-[#2b5bff]', plan: libraryPlan('throwin_premium'),
      href: 'https://throwinpedia.com' + premiumPath, action: copy.seePremium },
    { name: 'TMC Studio', color: 'bg-[var(--studio-dark-bg)]',
      plan: data ? ({ free: 'Free', pro: 'Pro', team: 'Team' })[data.studioTier] : 'Free',
      href: studioUrl(language), action: 'TMC Studio' },
    { name: 'Defensopedia', color: 'bg-[#7a3ff2]', plan: libraryPlan('defence_premium'),
      href: 'https://defensopedia.com' + premiumPath, action: copy.seePremium },
  ];

  return <div className="mt-5 grid gap-5 md:grid-cols-[minmax(10rem,15rem)_1fr]">
    <nav aria-label={copy.title} className="flex flex-wrap content-start gap-1.5 md:flex-col">
      {tabs.map((name) => <a key={name} href={`#${name}`} aria-current={tab === name ? 'location' : undefined}
        className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold hover:bg-surface2 aria-[current=location]:border-[var(--identity-ink)] aria-[current=location]:bg-[var(--identity-ink)] aria-[current=location]:text-white">
        {copy[name]}
      </a>)}
    </nav>
    <div className="min-w-0">
      <h2 className="kit-display mb-3 text-xl font-extrabold">{tab === 'subscriptions' ? copy.tools : copy[tab]}</h2>
      {(tab === 'subscriptions' || tab === 'billing') && (!data || data.error) &&
        <p role={data?.error ? 'alert' : 'status'}>{data?.error ? common.error : common.loading}</p>}
      {tab === 'subscriptions' && data && !data.error && <>
        <ul className="grid gap-3">
          {tools.map(({ name, color, plan, href, action }, index) => {
            const paid = plan !== 'Free';
            return <li key={name} className="flex gap-3 rounded-2xl border border-border bg-surface p-3 md:p-4">
              <span aria-hidden="true" className={`w-2 shrink-0 rounded-full ${color}`} />
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">{name}</h3>
                  <p className="text-sm text-muted">{paid ? plan : copy.freeDetails[index]}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-lg px-2 py-1 text-xs font-bold ${paid ? 'bg-[var(--identity-ink)] text-white' : 'bg-surface2 text-text'}`}>{paid ? plan : common.free}</span>
                  {paid && data.hasStripe ? <AccountAction label={copy.manage} errorLabel={common.error} action={portal} />
                    : !paid && <a className={`kit-button ${name === 'TMC Studio' ? 'kit-button-studio' : 'kit-button-dark'}`}
                      href={href}>{action}</a>}
                </div>
              </div>
            </li>;
          })}
        </ul>
        <div className="mt-4"><SubscriptionRows entitlements={entitlements} language={language} /></div>
        {!pass && <aside className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--identity-ink)] p-4 text-white">
          <p>{copy.pass}</p>
          <a className="kit-button kit-button-brand" href={pathForRoute(language, { name: 'pass' })}>{copy.seePass}</a>
        </aside>}
      </>}
      {tab === 'billing' && data && !data.error && (data.hasStripe
        ? <AccountAction label={common.portal} errorLabel={common.error} action={portal} />
        : <p>{copy.noBilling}</p>)}
      {tab === 'privacy' && <div className="flex flex-wrap gap-3">
        <AccountAction label={common.export} errorLabel={common.error} action={() => downloadAccountData(token)} />
        <DeleteAccount language={language} />
      </div>}
      {tab === 'profile' && <div className="grid gap-3">
        <p>{session?.user.email}</p>
        <AccountAction label={site.login![language].signOut} errorLabel={common.error} action={async () => {
          const result = await client!.auth.signOut({ scope: 'local' });
          if (result.error) throw result.error;
        }} />
      </div>}
    </div>
  </div>;
}

function DeleteAccount({ language }: { language: SiteLanguage }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { client, session } = useSiteAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const copy = storeAccountCopy[language];

  async function remove() {
    setPending(true);
    setError('');
    try {
      await accountRequest('delete-account', session!.access_token, { confirm: 'DELETE', locale: language });
      await client!.auth.signOut({ scope: 'local' });
      location.replace(pathForRoute(language, { name: 'home' }));
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      setError(code === 'ownsClubWithMembers' ? copy.studioClub : accountCopy[language].error);
    } finally {
      setPending(false);
    }
  }

  return <>
    <button className="kit-button kit-button-outline text-red-700" type="button" onClick={() => {
      setError('');
      dialog.current?.showModal();
    }}>{copy.delete}</button>
    <dialog aria-labelledby="delete-title" ref={dialog} onCancel={(event) => { if (pending) event.preventDefault(); }}
      className="m-auto w-[min(34rem,calc(100%-2rem))] rounded-2xl border border-border bg-surface p-5 text-text backdrop:bg-[#101d2699]">
      <h3 id="delete-title" className="text-xl font-extrabold">{copy.delete}</h3>
      <p className="mt-2 text-muted">{copy.deleteBody}</p>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button autoFocus disabled={pending} className="kit-button kit-button-outline" type="button" onClick={() => dialog.current?.close()}>{copy.cancel}</button>
        <button disabled={pending} className="kit-button bg-red-700 text-white disabled:opacity-70" type="button" onClick={() => void remove()}>{copy.deleteConfirm}</button>
      </div>
    </dialog>
  </>;
}
