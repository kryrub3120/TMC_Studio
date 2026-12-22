import { useEffect, useState } from 'react';
import {
  DrillActions, DrillDiagram, DrillPrint, DrillVideo, SiteChrome, drillStudioUrl, loginPath,
  pathForRoute, premiumUrl, useDrillContent, useSiteAuth, useCheckoutReturn,
  type DefencePhase, type DrillPageData, type SitePageProps,
} from '@tmc/site-kit';
import { phases } from './phases';
import { cardCopy } from './site';

function Detail({ title, text, items }: { title: string; text?: string | null; items?: string[] }) {
  if (!text && !items?.length) return null;
  return (
    <section className="rounded-2xl border border-border p-4">
      <h2 className="font-extrabold">{title}</h2>
      {text && <p className="mt-2 whitespace-pre-line text-sm text-muted">{text}</p>}
      {items && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>}
    </section>
  );
}

export function DefenceCard({ site, language, data }: SitePageProps & { data: unknown }) {
  const drill = data as DrillPageData;
  const copy = cardCopy[language];
  const nav = site.copy[language].nav;
  const { session } = useSiteAuth();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [retry, setRetry] = useState(0);
  const checkout = useCheckoutReturn(language, 'defence_premium');
  const state = useDrillContent(drill, language, retry, checkout.active);
  const full = state.full;
  const body = full?.body;
  const board = full?.board;
  const steps = body?.steps ?? [];
  // The sheet keeps steps and roles as one text ("1) ... 2) ..."). When it is only that list, the page already shows it
  // as steps and roles. Text with an introduction stays, so nothing the coach wrote is lost.
  const description = steps.length > 0 && /^\s*1\)/.test(body?.description ?? '') ? null : body?.description;
  const setup = body?.setup?.split(';').every((part) => /^\s*\d[\d\s,i]*[-–—]/.test(part)) ? null : body?.setup;
  const summary = !description && body?.description.startsWith(drill.text.summary) ? null : drill.text.summary;
  const active = steps[step - 1];
  const last = steps.length;

  useEffect(() => {
    if (!playing || step >= last) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === last) setPlaying(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [playing, step, last]);

  function select(index: number) {
    setPlaying(false);
    setStep(index);
  }

  const route = { name: 'defenceDrill', slug: drill.text.slug } as const;
  const next = pathForRoute(language, route);
  const phase = phases.find((value): value is DefencePhase => value === drill.details.phase);
  const phasesPath = `${pathForRoute(language, { name: 'home' })}#phases`;
  const label = (list: string, value: string | number | null | undefined) => drill.labels[list]?.[String(value)];
  const phaseName = label('defence_phase', drill.details.phase);
  const facts = [
    [copy.unit, label('defence_unit', drill.details.unit)],
    [copy.format, drill.details.format],
    [copy.players, drill.details.players],
    [copy.area, drill.text.area],
    [copy.time, drill.text.duration_note],
    [copy.age, drill.ages.map((age) => label('age', age)).filter(Boolean).join(', ')],
    [copy.level, label('level', drill.level)],
    [copy.innovation, label('innovation', drill.innovation)],
    [copy.equipment, drill.text.equipment],
  ];
  const locked = drill.access === 'premium' && !full;
  const studioHref = locked ? undefined : drillStudioUrl(drill.code, language, site.domain, next);
  const drillLink = (
    <a className="kit-button ml-auto kit-button-studio"
      href={studioHref ?? premiumUrl(site, language)}>
      {locked ? copy.unlockPass : copy.editInStudio}
    </a>
  );
  return (
    <SiteChrome site={site} language={language} route={route} studioHref={studioHref} showStudioBanner={!locked}
      languages={Object.fromEntries(Object.entries(drill.slugs).map(([locale, slug]) => [
        locale, pathForRoute(locale as typeof language, { name: 'defenceDrill', slug }),
      ]))}>
      {checkout.banner}
      <div className="site-container py-5 sm:py-8">
        <nav className="mb-4 text-sm text-muted" aria-label={nav.navigation}>
          <a className="underline" href={phasesPath}>{copy.phases}</a>
          {phase && phaseName && <span> / <a className="underline" href={pathForRoute(language, { name: 'phase', phase })}>{phaseName}</a></span>}
          <span aria-current="page"> / {drill.code}</span>
        </nav>
        <div className="kit-drill-printable grid items-start gap-8 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
          <article className="min-w-0 space-y-5">
            <div className="flex flex-wrap gap-1.5">
              {[drill.code, phaseName, ...[drill.goal, ...drill.extraGoals].map((goal) => label('defence_goal', goal)), ...drill.text.tags].filter(Boolean).map((tag) => (
                <span key={tag} className="rounded-md bg-surface2 px-2 py-1 text-xs font-bold">{tag}</span>
              ))}
              <span className={`rounded-md px-2 py-1 text-xs font-bold ${drill.access === 'premium' ? 'bg-[#0B1220] text-white' : 'bg-emerald-50 text-emerald-900'}`}>
                {drill.access === 'premium' ? copy.premium : copy.free}
              </span>
            </div>
            <div>
              <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">{drill.text.title}</h1>
              {summary && <p className="mt-2 text-lg text-muted">{summary}</p>}
            </div>
            <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {facts.filter(([, value]) => value).map(([name, value]) => (
                <div key={name} className="min-w-0 rounded-xl bg-surface2 px-3 py-2">
                  <dt className="text-xs text-muted">{name}</dt>
                  <dd className="break-words text-sm font-extrabold">{value}</dd>
                </div>
              ))}
            </dl>
            {body?.signal && <div className="rounded-xl bg-[#0B1220] px-4 py-3 text-white">
              <p className="text-xs font-bold uppercase tracking-wide text-[#B99AFF]">{copy.signal}</p>
              <p className="font-extrabold">{body.signal}</p>
            </div>}
            <section aria-label={copy.sequence} className="overflow-hidden rounded-2xl border border-border">
              <div className="kit-drill-controls flex flex-wrap items-center gap-2 p-2">
                {last > 0 && <>
                  <button type="button" className="kit-button kit-button-brand" aria-label={playing ? copy.pause : copy.play}
                    onClick={() => { if (!playing && step === last) setStep(0); setPlaying(!playing); }}>
                    <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
                  </button>
                  <button type="button" className="kit-button kit-button-outline" aria-label={copy.previous}
                    disabled={step === 0} onClick={() => select(step - 1)}>‹</button>
                  <button type="button" className="kit-button kit-button-outline" aria-label={copy.next}
                    disabled={step === last} onClick={() => select(step + 1)}>›</button>
                  <label className="min-w-24 flex-1 text-xs font-bold">
                    {copy.step} {step} / {last}
                    <input type="range" className="block w-full accent-[var(--color-accent)]" min={0} max={last} value={step}
                      onChange={(event) => select(Number(event.target.value))} />
                  </label>
                </>}
                {drillLink}
              </div>
              <DrillDiagram board={board} thumbnail={drill.thumbnail} library="defence" title={copy.diagram}
                setupOnly={!active} stepIndex={board && step < board.steps.length ? step : 0} activeAction={active?.n} />
              {body && <>
                <p className="px-3 py-2 text-sm text-muted" aria-live="polite">
                  {active?.body ?? setup ?? description ?? copy.setup}
                </p>
                {last > 0 && <ol className="space-y-1 p-2">
                  <li><button type="button" onClick={() => select(0)} aria-current={step === 0 ? 'step' : undefined}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm font-bold aria-[current=step]:bg-[var(--site-accent-soft)]">{copy.setup}</button></li>
                  {steps.map((item, index) => (
                    <li key={item.n}>
                      <button type="button" onClick={() => select(index + 1)} aria-current={step === index + 1 ? 'step' : undefined}
                        className="flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm aria-[current=step]:bg-[var(--site-accent-soft)]">
                        <span className="grid min-w-6 place-items-center rounded-md bg-surface2 px-1 font-extrabold">{item.n}</span>
                        <span>{item.body}</span>
                      </button>
                    </li>
                  ))}
                </ol>}
              </>}
            </section>
            <DrillActions drill={drill} language={language} next={next} copy={copy.actions} unlocked={Boolean(full)} />
            {body ? <>
              {description && <p className="whitespace-pre-line text-muted">{description}</p>}
              {(setup || body.roles.length > 0) && <section className="rounded-2xl bg-surface2 p-4">
                <h2 className="text-xl font-extrabold">{copy.roles}</h2>
                {setup && <p className="mt-2 text-sm text-muted">{setup}</p>}
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">{body.roles.map((role, index) => (
                  <li key={index} className="flex items-start gap-2 rounded-xl bg-surface p-3 text-sm">
                    <span className="shrink-0 rounded-full bg-[var(--color-accent)] px-2 py-1 font-bold text-white">{role.no}</span>{role.task}
                  </li>
                ))}</ul>
              </section>}
              <div className="grid gap-3 sm:grid-cols-2">
                <Detail title={copy.safety} text={body.safety} />
                <Detail title={copy.coaching} items={body.coaching_points} />
                <Detail title={copy.mistakes} items={body.mistakes} />
                <Detail title={copy.easier} items={body.easier} />
                <Detail title={copy.harder} items={body.harder} />
                <Detail title={copy.variants} items={body.variants} />
                <Detail title={copy.practice} text={body.practice} />
              </div>
              {full?.video && <DrillVideo url={full.video} label={copy.video} />}
            </> : (
              <section aria-busy={state.status === 'loading'} className="grid gap-4 rounded-2xl bg-[#0B1220] p-5 text-white sm:grid-cols-2">
                <div>
                  <span className="text-sm font-bold text-[#B99AFF]">{copy.premium}</span>
                  <h2 className="mt-2 text-2xl font-extrabold">{copy.unlock}</h2>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-200">{copy.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
                </div>
                <div className="space-y-2 rounded-xl bg-[#152034] p-4">
                  <p className="text-sm text-slate-300">{copy.passBody}</p>
                  <a className="kit-button kit-button-brand w-full" href={premiumUrl(site, language)}>{copy.seePass}</a>
                  {!session && <a className="block rounded-md py-2 text-center text-sm underline" href={loginPath(language, next)}>{nav.signIn}</a>}
                  {state.status === 'error' && <button className="kit-button kit-button-outline w-full bg-white text-[#0B1220]" type="button"
                    onClick={() => setRetry(retry + 1)}>{copy.retry}</button>}
                </div>
              </section>
            )}
          </article>
          <aside className="kit-drill-sidebar min-w-0 space-y-4">
            <div className="rounded-2xl bg-surface2 p-4">
              <h2 className="font-extrabold">{copy.printCard}</h2>
              {(board || drill.thumbnail) && <div className="mx-auto my-3 max-w-48 rounded-lg bg-white p-3 shadow-md">
                <p className="mb-2 text-xs font-bold text-[#0B1220]">{drill.text.title}</p>
                <DrillDiagram board={board} thumbnail={drill.thumbnail} library="defence" title={copy.diagram} setupOnly />
              </div>}
              <div className="mt-3"><DrillPrint language={language} label={copy.actions.print} unlocked={Boolean(full)} code={drill.code} /></div>
            </div>
            {drill.related.length > 0 && <div>
              <h2 className="mb-2 font-extrabold">{copy.related}</h2>
              <ul className="space-y-2">{drill.related.map((item) => <li key={item.code}>
                <a href={pathForRoute(language, { name: 'defenceDrill', slug: item.slug })}
                  className="flex items-center gap-3 rounded-xl border border-border p-2 text-sm font-bold hover:bg-surface2">
                  <span className="shrink-0 rounded-lg bg-accent px-2 py-2 text-accent-ink">{item.code}</span>{item.title}
                </a>
              </li>)}</ul>
            </div>}
          </aside>
        </div>
      </div>
    </SiteChrome>
  );
}
