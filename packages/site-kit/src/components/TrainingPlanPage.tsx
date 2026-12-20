import { useEffect, useRef, useState, type FormEvent } from 'react';
import { accountCopy } from '../account-copy';
import { loginPath, useSiteAuth } from '../auth';
import { useLibraryIndex, type LibraryDrill, type LibraryIndex } from '../library';
import { printCopy } from '../print-copy';
import { planStudioUrl } from '../drill-detail';
import { matchCopy, planCopy } from '../plan-copy';
import { drillIdsFromSearch } from '../plan-prefill';
import { pathForRoute } from '../routes';
import { useSavedDrills } from '../saved-drills';
import { assignZone, newItem, movePlanItem, readTrainingPlan, saveTrainingPlan, type PlanItem, type TrainingPlan } from '../training-plan';
import type { SitePageProps } from '../types';
import { MatchZones } from './MatchZones';
import { PlanCounter } from './Membership';
import { SiteChrome } from './SiteChrome';

const emptyPlan: TrainingPlan = { id: null, updated_at: null, name: '', plan_date: null, age_group: null, goal: null, items: [] };
const inputClass = 'min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text';

export function TrainingPlanPage({ site, language, id }: SitePageProps & { id: string }) {
  const { ready, session } = useSiteAuth();
  const match = site.library === 'throwin';
  const labels = matchCopy[language];
  const copy = planCopy[language];
  const common = accountCopy[language];
  const route = { name: match ? 'matchPlan' : 'trainingPlan', id } as const;

  return <SiteChrome site={site} language={language} route={route} showStudioBanner={false}>
    <section className="site-container py-8 md:py-12">
      <a className="text-sm font-bold text-accent-text hover:underline" href={`${pathForRoute(language, { name: 'account' })}#plans`}>
        {copy.close}
      </a>
      {ready && session
        ? <PlanWorkspace key={session.user.id} site={site} language={language} id={id} />
        : <div className="mt-4">
          <h1 className="text-2xl font-extrabold">{match ? labels.title : copy.newPlan}</h1>
          {ready ? <GuestPlanIntro site={site} language={language} match={match} />
            : <p role="status">{common.loading}</p>}
        </div>}
    </section>
  </SiteChrome>;
}

/** Guests see what the plan is for and can start with a free account (UX-9). */
function GuestPlanIntro({ site, language, match }: SitePageProps & { match: boolean }) {
  const nav = site.copy[language].nav;
  const login = loginPath(language, location.pathname + location.search);
  return <div className="mt-3 max-w-prose">
    <p className="text-muted">{match ? matchCopy[language].guestIntro : planCopy[language].guestIntro}</p>
    <div className="mt-4 flex flex-wrap gap-3">
      <a className="kit-button kit-button-brand" href={login}>{nav.signUp}</a>
      <a className="kit-button kit-button-outline" href={login}>{planCopy[language].haveAccount}</a>
    </div>
  </div>;
}

function PlanWorkspace({ site, language, id }: SitePageProps & { id: string }) {
  const { client, session } = useSiteAuth();
  const [initial, setInitial] = useState<TrainingPlan | null>(null);
  const [error, setError] = useState(false);
  const [quota, setQuota] = useState<{ used: number; premium: boolean } | null>(null);
  const [retry, setRetry] = useState(0);
  const state = useLibraryIndex(language, retry);
  const userId = session!.user.id;
  const common = accountCopy[language];

  useEffect(() => {
    if (!client) return;
    const abort = new AbortController();
    const db = client;
    async function load() {
      const [plan, count, access] = await Promise.all([
        id === 'new' ? emptyPlan : readTrainingPlan(db, id, abort.signal, site.library),
        db.from('training_plans').select('id', { head: true, count: 'exact' })
          .eq('library', site.library).eq('user_id', userId).abortSignal(abort.signal),
        db.rpc('has_library_access', { p_library: site.library }).abortSignal(abort.signal),
      ]);
      if (count.error || access.error) throw count.error ?? access.error;
      if (abort.signal.aborted) return;
      setInitial(plan);
      setQuota({ used: count.count ?? 0, premium: access.data === true });
    }
    void load().catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => abort.abort();
  }, [client, id, retry, userId, site.library]);

  if (error || state.status === 'error') return <div className="mt-4">
    <p role="alert">{common.error}</p>
    <button type="button" className="kit-button kit-button-outline mt-3" onClick={() => {
      setError(false);
      setRetry(retry + 1);
    }}>{({ en: 'Retry', pl: 'Ponów', es: 'Reintentar' })[language]}</button>
  </div>;
  if (!initial || !quota || state.status !== 'ready') return <p role="status" className="mt-4">{common.loading}</p>;
  return <PlanEditor site={site} language={language} initial={initial} quota={quota} index={state.index} />;
}

function PlanEditor({ site, language, initial, quota, index }: SitePageProps & {
  initial: TrainingPlan; quota: { used: number; premium: boolean }; index: LibraryIndex;
}) {
  const match = site.library === 'throwin';
  const labels = matchCopy[language];
  const copy = planCopy[language];
  const common = accountCopy[language];
  const { client } = useSiteAuth();
  const saved = useSavedDrills();
  const [plan, setPlan] = useState<TrainingPlan>(initial);
  const [source, setSource] = useState<'saved' | 'matching'>('saved');
  const [status, setStatus] = useState<'idle' | 'dirty' | 'saving' | 'saved' | 'deleting'>('idle');
  const [used, setUsed] = useState(quota.used);
  const [error, setError] = useState('');
  const drag = useRef<string | null>(null);
  const addedFromCard = useRef(false);
  const busy = status === 'saving' || status === 'deleting';
  const dirty = status === 'dirty';
  const total = plan.items.reduce((sum, item) => sum + (item.minutes ?? 0), 0);
  const drills = new Map(index.drills.map((drill) => [drill.id, drill]));
  const goalLabels = index.labels.rondo_goal ?? {};
  const matches = index.drills.filter((drill) => source === 'saved'
    ? saved?.ids?.has(drill.id)
    : plan.goal && (drill.goal === plan.goal || drill.extraGoals.includes(plan.goal)));

  useEffect(() => {
    if (addedFromCard.current) return;
    addedFromCard.current = true;
    const ids = drillIdsFromSearch(location.search);
    if (!ids.length) return;
    const existing = new Set(initial.items.map(({ drill_id }) => drill_id));
    if (match) {
      const drill = index.drills.find(({ id }) => id === ids[0]);
      if (!drill?.zone || existing.has(drill.id) || (drill.access === 'premium' && !quota.premium)) return;
      const zone = drill.zone;
      if (initial.items.some(item => item.zone === zone) && !confirm(labels.replace)) return;
      const item = newItem(drill);
      setPlan((current) => ({ ...current, items: assignZone(current.items, zone, item) }));
    } else {
      const items = ids.flatMap((id) => {
        const drill = index.drills.find((entry) => entry.id === id);
        return drill && !existing.has(id) ? [newItem(drill)] : [];
      });
      if (!items.length) return;
      setPlan((current) => ({ ...current, items: [...current.items, ...items] }));
    }
    setStatus('dirty');
  }, [index, initial.items, match, labels, quota.premium]);

  useEffect(() => {
    if (!dirty) return;
    function protect(event: BeforeUnloadEvent) { event.preventDefault(); }
    addEventListener('beforeunload', protect);
    return () => removeEventListener('beforeunload', protect);
  }, [dirty]);

  function update(patch: Partial<TrainingPlan>) {
    setPlan((current) => ({ ...current, ...patch }));
    setStatus('dirty');
    setError('');
  }

  function editItem(id: string, patch: Partial<PlanItem>) {
    update({ items: plan.items.map((item) => item.id === id ? { ...item, ...patch } : item) });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!client || busy || !plan.name.trim()) return;
    setStatus('saving');
    setError('');
    try {
      const persisted = await saveTrainingPlan(client, plan, match);
      if (!plan.id) setUsed((count) => count + 1);
      const path = pathForRoute(language, { name: match ? 'matchPlan' : 'trainingPlan', id: persisted.id });
      history.replaceState(null, '', path);
      setPlan({ ...plan, ...persisted, name: plan.name.trim() });
      setStatus('saved');
    } catch (failure) {
      const message = (failure as { message?: string }).message;
      if (message === 'plan_limit_reached') setUsed((count) => Math.max(count, 3));
      setError(message === 'plan_limit_reached' ? copy.limit : message === 'plan_changed' ? copy.changed : common.error);
      setStatus('dirty');
    }
  }

  async function removePlan() {
    if (!client || !plan.id || busy || !confirm(copy.confirm)) return;
    setStatus('deleting');
    const { error } = await client.from('training_plans').delete().eq('id', plan.id);
    if (error) {
      setError(common.error);
      setStatus('idle');
      return;
    }
    location.assign(`${pathForRoute(language, { name: 'account' })}#plans`);
  }

  return <form className="mt-4" onSubmit={(event) => void save(event)}>
    <fieldset disabled={busy} className="min-w-0">
      <div className={match ? "kit-match-header rounded-2xl bg-[#0B1220] p-5 text-white" : "rounded-2xl border border-border bg-surface p-4 md:p-6"}>
        <h1 className="mb-4 text-2xl font-extrabold tracking-tight">{plan.id ? (plan.name || copy.title) : match ? labels.title : copy.newPlan}</h1>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-sm font-bold md:col-span-3">{copy.title}
            <input required maxLength={120} className={`${inputClass} mt-1`} value={plan.name} onChange={(event) => update({ name: event.target.value })} />
          </label>
          <label className="min-w-0 text-sm font-bold">{copy.date}
            <input type="date" className={`${inputClass} mt-1`} value={plan.plan_date ?? ''} onChange={(event) => update({ plan_date: event.target.value || null })} />
          </label>
          {match ? <>
            <label className="text-sm font-bold">{labels.opponent}
              <input className={inputClass} maxLength={120} value={plan.opponent ?? ''} onChange={e => update({ opponent: e.target.value })} />
            </label>
            <label className="text-sm font-bold">{labels.notes}
              <input className={inputClass} maxLength={4000} value={plan.notes ?? ''} onChange={e => update({ notes: e.target.value })} />
            </label>
          </> : <>
          <label className="text-sm font-bold">{copy.group}
            <input maxLength={120} className={`${inputClass} mt-1`} value={plan.age_group ?? ''} onChange={(event) => update({ age_group: event.target.value || null })} />
          </label>
          <label className="text-sm font-bold">{copy.goal}
            <select className={`${inputClass} mt-1`} value={plan.goal ?? ''} onChange={(event) => update({ goal: event.target.value || null })}>
              <option value="">{copy.noGoal}</option>
              {Object.entries(goalLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label></>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="submit" className="kit-button kit-button-brand disabled:opacity-70">{status === 'saving' ? copy.saving : copy.save}</button>
          {plan.id && !dirty && <a className="kit-button kit-button-outline"
            href={pathForRoute(language, { name: 'printPlan', id: plan.id })}>{printCopy[language].print} A4</a>}
          {plan.id && !dirty && <a className={`kit-button ${match ? 'kit-button-studio-dark' : 'kit-button-studio'}`}
            href={planStudioUrl(plan.id, language, site.domain)}>{copy.openInStudio}</a>}
          {plan.id && <button type="button" className="kit-button kit-button-outline text-red-700" onClick={() => void removePlan()}>{copy.delete}</button>}
          <span role="status" className="text-sm text-muted">{dirty ? copy.unsaved : status === 'saved' ? copy.saved : ''}</span>
        </div>
        {error && <p className={match ? 'mt-3 font-semibold text-red-200' : 'mt-3 font-semibold text-red-700'} role="alert">{error}</p>}
      </div>
      {match ? <>
        <MatchZones language={language} index={index} items={plan.items} premium={quota.premium} onChange={items => update({ items })} />
        <PlanCounter used={used} allowance={quota.premium ? { limit: null, label: copy.unlimited(used) } :
          { limit: 3, label: copy.count(used), atLimitMessage: copy.limit }} />
      </> : <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-extrabold">{copy.timeline}</h2><p aria-live="polite" className="font-bold">{total} min</p>
          </div>
          <div className="mb-3 mt-2 flex h-2.5 overflow-hidden rounded-full bg-surface2" aria-hidden="true">
            {plan.items.map((item, position) => <span key={item.id} className={['bg-[#087a5e]', 'bg-[#ff6b2c]', 'bg-[#2b5bff]'][position % 3]}
              style={{ flexGrow: item.minutes ?? 0 }} />)}
          </div>
          <ol className="grid gap-3">
            {plan.items.map((item, position) => {
              const drill = item.drill_id ? drills.get(item.drill_id) : undefined;
              return <li key={item.id} className="grid min-w-0 overflow-hidden rounded-xl border border-border bg-surface sm:grid-cols-[9rem_1fr]"
                onDragOver={(event) => { if (drag.current && !busy) event.preventDefault(); }}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = plan.items.findIndex(({ id }) => id === drag.current);
                  if (from !== -1) update({ items: movePlanItem(plan.items, from, position) });
                  drag.current = null;
                }}>
                <div draggable={!busy} onDragStart={(event) => {
                  drag.current = item.id;
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', item.id);
                }} onDragEnd={() => { drag.current = null; }}
                  className={`relative grid min-h-16 cursor-grab place-items-center overflow-hidden font-bold ${drill ? 'bg-[#24713a] text-white' : 'bg-surface2'}`}>
                  <span className="absolute left-2 top-2 rounded-md bg-[#0b1220] px-2 py-1 text-xs text-white">{position + 1}</span>
                  {drill?.thumbnail ? <img alt="" src={drill.thumbnail} draggable={false} className="h-full max-h-40 w-full object-cover" />
                    : drill?.format ?? (item.drill_id ? copy.unavailable : copy.custom)}
                </div>
                <div className="min-w-0 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    {item.drill_id ? <h3 className="font-bold">{drill?.title ?? item.custom_title ?? copy.unavailable}</h3>
                      : <input required aria-label={copy.custom} maxLength={120} placeholder={copy.custom}
                        className={`${inputClass} max-w-60 font-bold`} value={item.custom_title ?? ''} onChange={(event) => editItem(item.id, { custom_title: event.target.value })} />}
                    <div className="flex gap-1">
                      <button type="button" aria-label={copy.earlier} disabled={position === 0} className="kit-icon-button disabled:opacity-40"
                        onClick={() => update({ items: movePlanItem(plan.items, position, position - 1) })}>↑</button>
                      <button type="button" aria-label={copy.later} disabled={position === plan.items.length - 1} className="kit-icon-button disabled:opacity-40"
                        onClick={() => update({ items: movePlanItem(plan.items, position, position + 1) })}>↓</button>
                      <button type="button" aria-label={common.remove} className="kit-icon-button text-red-700"
                        onClick={() => update({ items: plan.items.filter(({ id }) => id !== item.id) })}>×</button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button type="button" aria-label={copy.less} disabled={(item.minutes ?? 1) <= 1} className="kit-icon-button disabled:opacity-40"
                      onClick={() => editItem(item.id, { minutes: (item.minutes ?? 1) - 1 })}>−</button>
                    <span className="font-semibold">{item.minutes ?? 0} min</span>
                    <button type="button" aria-label={copy.more} disabled={(item.minutes ?? 0) >= 120} className="kit-icon-button disabled:opacity-40"
                      onClick={() => editItem(item.id, { minutes: (item.minutes ?? 0) + 1 })}>+</button>
                    {drill && <a className="ml-auto text-sm font-bold text-accent-text hover:underline"
                      href={pathForRoute(language, { name: 'rondo', slug: drill.slug })}>{copy.openCard}</a>}
                  </div>
                </div>
              </li>;
            })}
          </ol>
          <button type="button" className="kit-button kit-button-outline mt-3"
            onClick={() => update({ items: [...plan.items, newItem(null)] })}>+ {copy.addCustom}</button>
        </section>
        <aside className="grid min-w-0 gap-3">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <h2 className="font-extrabold">{copy.addDrill}</h2>
            <div className="my-3 flex rounded-xl bg-surface2 p-1">
              {(['saved', 'matching'] as const).map((value) => <button key={value} type="button" aria-pressed={source === value}
                className="kit-button min-w-0 flex-1 px-2 aria-pressed:bg-surface" onClick={() => setSource(value)}>
                {value === 'saved' ? common.saved : copy.matching}
              </button>)}
            </div>
            {source === 'matching' && !plan.goal ? <p>{copy.pickGoal}</p>
              : source === 'saved' && !saved?.ids ? <p role="status">{saved?.error ? common.error : common.loading}</p>
              : matches.length ? <ul className="grid gap-2">
                {matches.map((drill) => <Candidate key={drill.id} drill={drill} language={language}
                  added={plan.items.some(({ drill_id }) => drill_id === drill.id)}
                  onAdd={() => update({ items: [...plan.items, newItem(drill)] })} />)}
              </ul> : <p>{copy.noMatches}</p>}
            <a className="mt-3 inline-block text-sm font-bold text-accent-text hover:underline"
              href={`${pathForRoute(language, { name: 'home' })}#results`}>{copy.search}</a>
          </div>
          <PlanCounter used={used} allowance={quota.premium ? { limit: null, label: copy.unlimited(used) } :
            { limit: 3, label: `${common.free} · ${copy.count(used)}`, atLimitMessage: copy.limit }} />
          {!quota.premium && <a className="text-sm font-bold text-accent-text hover:underline"
            href={pathForRoute(language, { name: 'premium' })}>{site.copy[language].nav.seePremium}</a>}
        </aside>
      </div>}
    </fieldset>
  </form>;
}


function Candidate({ drill, language, added, onAdd }: { drill: LibraryDrill; language: SitePageProps['language']; added: boolean; onAdd: () => void }) {
  const copy = planCopy[language];
  return <li className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface2 p-2">
    <span className="rounded-md bg-[#24713a] p-2 text-xs font-bold text-white">{drill.format ?? drill.code}</span>
    <p className="min-w-[7rem] flex-1 break-words text-sm font-bold">{drill.title}</p>
    <button type="button" className="kit-button kit-button-dark px-2 disabled:bg-surface disabled:text-muted" disabled={added} onClick={onAdd}>
      {added ? copy.inPlan : `+ ${copy.add}`}
    </button>
  </li>;
}
