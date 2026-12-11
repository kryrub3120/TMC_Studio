import { useState } from 'react';
import { loginPath, useSiteAuth } from '../auth';
import type { DrillPageData } from '../drill-detail';
import { planCopy } from '../plan-copy';
import { SaveDrillButton, SaveDrillsError } from '../saved-drills';
import { pathForRoute } from '../routes';
import type { SiteLanguage } from '../types';

export interface DrillActionCopy {
  save: string;
  saved: string;
  plan: string;
  print: string;
  choosePlan: string;
  add: string;
  added: string;
  noPlans: string;
  error: string;
}

export function DrillPrint({ language, next, label, unlocked, code }: {
  language: SiteLanguage; next: string; label: string; unlocked: boolean; code?: string;
}) {
  const { session } = useSiteAuth();
  const className = 'kit-button kit-button-dark';
  // Some card layouts pass only their canonical path, including the localized slug.
  const slug = next.split('/').filter(Boolean).at(-1);
  const target = code ?? slug;
  const printPath = target ? pathForRoute(language, { name: 'print', code: target }) : next;
  if (!session) return <a className={className} href={loginPath(language, printPath)}>{label}</a>;
  return unlocked ? <a className={className} href={printPath}>{label}</a>
    : <button type="button" className={className} disabled>{label}</button>;
}

export function DrillActions({ drill, language, next, copy, unlocked }: {
  drill: DrillPageData; language: SiteLanguage; next: string; copy: DrillActionCopy; unlocked: boolean;
}) {
  const { client, session } = useSiteAuth();
  const user = session?.user.id;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showPlans, setShowPlans] = useState(false);
  const [plans, setPlans] = useState<{ id: string; name: string }[]>();
  const [plan, setPlan] = useState('');
  async function openPlans() {
    if (!client || !user || busy) return;
    setShowPlans(!showPlans);
    if (showPlans) return;
    setMessage('');
    setPlans(undefined);
    setPlan('');
    const { data, error } = await client.from('training_plans').select('id,name')
      .eq('user_id', user).eq('library', drill.library).order('updated_at', { ascending: false });
    if (error) {
      setShowPlans(false);
      setMessage(copy.error);
    } else {
      setPlans(data);
      setPlan(data[0]?.id ?? '');
    }
  }

  const planUrl = (id: string) => `${pathForRoute(language, { name: 'trainingPlan', id })}?drill=${encodeURIComponent(drill.id)}`;

  async function addToPlan() {
    if (!client || !plan || busy) return;
    if (drill.library === 'rondo') {
      location.assign(planUrl(plan));
      return;
    }
    setBusy(true);
    setMessage('');
    const { data, error } = await client.from('training_plan_items').select('position,drill_id').eq('plan_id', plan);
    const alreadyAdded = data?.some((item) => item.drill_id === drill.id);
    const position = (data ?? []).reduce((last, item) => Math.max(last, item.position), 0) + 1;
    const insert = error || alreadyAdded ? undefined : await client.from('training_plan_items').insert({
      plan_id: plan, drill_id: drill.id, position, minutes: 12, zone: drill.details.zone ?? null,
    });
    if (error || insert?.error) setMessage(copy.error);
    else {
      setShowPlans(false);
      setMessage(copy.added);
    }
    setBusy(false);
  }

  const login = loginPath(language, next);
  return (
    <div className="kit-drill-controls">
      <div className="flex flex-wrap gap-2">
        <DrillPrint language={language} next={next} label={copy.print} unlocked={unlocked} code={drill.code} />
        <div className="relative"><SaveDrillButton id={drill.id} language={language} /></div>
        {user ? <button type="button" className="kit-button kit-button-outline" aria-expanded={showPlans}
          disabled={busy || !unlocked} onClick={() => void openPlans()}>{copy.plan}</button>
          : <a className="kit-button kit-button-outline" href={login}>{copy.plan}</a>}
      </div>
      {user && unlocked && showPlans && plans && (
        <div className="mt-3 rounded-xl border border-border p-3">
          {plans.length > 0 && (
            <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
              event.preventDefault();
              void addToPlan();
            }}>
              <label className="grid min-w-0 flex-1 gap-1 text-sm font-bold">
                {copy.choosePlan}
                <select className="min-h-11 w-full rounded-md border border-border bg-surface px-2"
                  value={plan} onChange={(event) => setPlan(event.target.value)} disabled={busy}>
                  {plans.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <button type="submit" className="kit-button kit-button-brand" disabled={busy || !plan}>{copy.add}</button>
            </form>
          )}
          {drill.library === 'rondo' ? <a className="mt-2 inline-block font-semibold underline" href={planUrl('new')}>{planCopy[language].newPlan}</a>
            : plans.length === 0 && <a className="font-semibold underline" href={`${pathForRoute(language, { name: 'account' })}#plans`}>{copy.noPlans}</a>}
        </div>
      )}
      <SaveDrillsError language={language} />
      <p className="text-sm text-muted" role="status">{message}</p>
    </div>
  );
}
