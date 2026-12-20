import { useState } from 'react';
import {
  CheckoutButton, useCheckoutReturn, DrillActions, DrillDiagram, DrillPrint, DrillVideo, SiteChrome, drillStudioUrl, loginPath,
  pathForRoute, priceFor, useDrillContent, useSiteAuth,
  type DrillPageData, type SitePageProps,
} from '@tmc/site-kit';
import { kitCopy, rondoCardCopy } from './site';

function Notes({ title, items, className = '' }: { title: string; items: string[]; className?: string }) {
  return items.length > 0 && (
    <section className={`rounded-2xl border border-border p-4 ${className}`}>
      <h2 className="text-lg font-extrabold">{title}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
    </section>
  );
}

export function RondoCard({ site, language, data }: SitePageProps & { data: unknown }) {
  const drill = data as DrillPageData;
  const copy = rondoCardCopy[language];
  const kit = kitCopy[language];
  const nav = site.copy[language].nav;
  const [step, setStep] = useState(0);
  const [retry, setRetry] = useState(0);
  const { session } = useSiteAuth();
  const checkout = useCheckoutReturn(language, 'rondo_premium');
  const state = useDrillContent(drill, language, retry, checkout.active);
  const full = state.full;
  const body = full?.body;
  const board = full?.board;
  const route = { name: 'rondo', slug: drill.text.slug } as const;
  const next = pathForRoute(language, route);
  const libraryPath = pathForRoute(language, { name: 'rondos' });
  const type = drill.labels.rondo_type?.[String(drill.details.rondo_type)];
  const mainGoal = drill.labels.rondo_goal?.[drill.goal];
  const labels = (list: string, codes: string[]) => codes.map((code) => drill.labels[list]?.[code]).filter(Boolean);
  const extraGoals = [...labels('rondo_goal', drill.extraGoals), ...drill.text.tags];
  const facts = [
    [copy.players, drill.details.players],
    [copy.area, drill.text.area],
    [copy.age, labels('age', drill.ages).join(', ')],
    [copy.level, drill.level && drill.labels.level?.[drill.level]],
    [copy.time, drill.text.duration_note],
    [copy.equipment, drill.text.equipment],
  ];
  const stepCount = Math.max(board?.steps.length ?? 0, (body?.steps.length ?? 0) + 1);
  const steps = Array.from({ length: stepCount }, (_, index) => index === 0 ? copy.setup : `${copy.step} ${index}`);
  const locked = drill.access === 'premium' && !full;
  const drillLink = (
    <a className="kit-button kit-drill-controls bg-tmc text-[#0B1220]"
      href={locked ? pathForRoute(language, { name: 'premium' }) : drillStudioUrl(drill.code, language, site.domain, next)}>
      {locked ? copy.unlockPremium : copy.editInStudio}
    </a>
  );
  const pricing = site.copy[language].pricing!;
  return (
    <SiteChrome site={site} language={language} route={route}
      languages={Object.fromEntries(Object.entries(drill.slugs).map(([locale, slug]) => [
        locale, pathForRoute(locale as typeof language, { name: 'rondo', slug }),
      ]))}
      libraryLinks={[
        { label: nav.library, href: libraryPath },
        { label: kit.browse, href: pathForRoute(language, { name: 'collections' }) },
      ]}>
      {checkout.banner}
      <div className="site-container py-5 sm:py-8">
        <nav className="mb-4 text-sm text-muted" aria-label={nav.navigation}>
          <a href={libraryPath} className="underline">{nav.library}</a>
          {type && <span> / {type}</span>}
          <span aria-current="page"> / {drill.details.format}</span>
        </nav>
        <div className="kit-drill-printable grid items-start gap-8 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
          <article className="min-w-0 space-y-5">
            <div className="flex flex-wrap gap-1.5">
              {[drill.details.format, type, mainGoal].filter(Boolean).map((tag) => (
                <span key={tag} className="rounded-md bg-surface2 px-2 py-1 text-xs font-bold">{tag}</span>
              ))}
              <span className={`rounded-md px-2 py-1 text-xs font-bold ${drill.access === 'premium' ? 'bg-[#0B1220] text-white' : 'bg-emerald-50 text-emerald-900'}`}>
                {drill.access === 'premium' ? copy.premium : copy.free}
              </span>
            </div>
            <div>
              <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">{drill.text.title}</h1>
              <p className="mt-2 max-w-prose text-lg text-muted">{drill.text.summary}</p>
            </div>
            <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {facts.filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-xl bg-surface2 px-3 py-2">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="break-words text-sm font-extrabold">{value}</dd>
                </div>
              ))}
            </dl>
            {(board || drill.thumbnail) && (
              <figure className="overflow-hidden rounded-2xl border border-border">
                <div className="kit-drill-controls flex flex-wrap gap-2 p-2" role="group" aria-label={copy.diagram}>
                  {steps.map((label, index) => (
                    <button className={`rounded-lg px-3 py-2 text-sm font-bold ${step === index ? 'bg-[#0B1220] text-white' : 'bg-surface2'}`}
                      key={index} type="button" aria-pressed={step === index} onClick={() => setStep(index)}>{label}</button>
                  ))}
                </div>
                <DrillDiagram board={board} thumbnail={drill.thumbnail} library="rondo" title={copy.diagram}
                  stepIndex={step} setupOnly={step === 0 && steps.length > 1} />
                <figcaption className="flex flex-wrap items-center justify-between gap-3 p-3">
                  <p className="text-sm text-muted">{body?.steps[step - 1]?.body ?? body?.setup ?? (step === 0 ? copy.setup : steps[step])}</p>
                  {drillLink}
                </figcaption>
              </figure>
            )}
            {!(board || drill.thumbnail) && drillLink}
            <DrillActions drill={drill} language={language} next={next} copy={copy.actions} unlocked={Boolean(full)} />
            {extraGoals.length > 0 && <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
              <span>{copy.goals}</span>
              {extraGoals.map((goal, index) => <span className="rounded-full border border-border px-2 py-1 font-semibold" key={index}>{goal}</span>)}
            </div>}
            {body ? <>
              <section>
                <h2 className="text-xl font-extrabold">{copy.description}</h2>
                <p className="mt-2 whitespace-pre-line text-muted">{body.description}</p>
                {body.steps.length > 0 && <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
                  {body.steps.map((item, index) => <li key={index} value={item.n}>{item.body}</li>)}
                </ol>}
              </section>
              <div className="grid gap-3 sm:grid-cols-2">
                <Notes title={copy.coaching} items={body.coaching_points} />
                <Notes title={copy.mistakes} items={body.mistakes} />
              </div>
              {(body.easier.length > 0 || body.harder.length > 0) && (
                <section className="rounded-2xl bg-[var(--site-accent-soft)] p-4">
                  <h2 className="mb-2 text-lg font-extrabold">{copy.progression}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Notes title={copy.easier} items={body.easier} className="bg-surface" />
                    <Notes title={copy.harder} items={body.harder} className="bg-surface" />
                  </div>
                </section>
              )}
              {full?.video && <DrillVideo url={full.video} label={copy.video} />}
            </> : (
              <section aria-busy={state.status === 'loading'} className="grid gap-4 rounded-2xl bg-[#0B1220] p-5 text-white sm:grid-cols-2">
                <div>
                  <span className="text-sm font-bold text-[var(--site-accent-on-dark)]">{copy.premium}</span>
                  <h2 className="mt-2 text-2xl font-extrabold">{copy.unlock}</h2>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-200">{copy.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
                </div>
                <div className="space-y-2 rounded-xl bg-[#152034] p-4">
                  <p className="text-sm text-slate-300">{pricing.library.name}</p>
                  <p><strong className="text-2xl">{priceFor('library', 'monthly', language)}</strong> {pricing.perMonth}</p>
                  <CheckoutButton language={language} product="rondo_premium" cycle="monthly"
                    className="kit-button kit-button-brand w-full" disabled={checkout.pending || state.status !== 'locked'} />
                  <a className="block rounded-md py-2 text-center text-sm underline" href={pathForRoute(language, { name: 'premium' })}>{nav.seePremium}</a>
                  {!session && <a className="block rounded-md py-2 text-center text-sm underline" href={loginPath(language, next)}>{nav.signIn}</a>}
                  {state.status === 'error' && <button className="kit-button kit-button-outline w-full bg-white text-[#0B1220]" type="button"
                    onClick={() => setRetry(retry + 1)}>{copy.retry}</button>}
                </div>
              </section>
            )}
            <p className="border-t border-border pt-3 text-xs font-bold text-muted">{drill.code}</p>
          </article>
          <aside className="kit-drill-sidebar min-w-0 space-y-4">
            <div className="rounded-2xl bg-surface2 p-4">
              <h2 className="font-extrabold">{copy.printCard}</h2>
              {(board || drill.thumbnail) && (
                <div className="mx-auto my-3 max-w-48 rounded-lg bg-white p-3 shadow-md">
                  <p className="mb-2 text-xs font-bold text-[#0B1220]">{drill.text.title}</p>
                  <DrillDiagram board={board} thumbnail={drill.thumbnail} library="rondo" title={copy.diagram} setupOnly />
                </div>
              )}
              <div className="mt-3"><DrillPrint language={language} label={copy.actions.print} unlocked={Boolean(full)} code={drill.code} /></div>
            </div>
            {drill.related.length > 0 && <div>
              <h2 className="mb-2 font-extrabold">{copy.related}</h2>
              <ul className="space-y-2">
                {drill.related.map((item) => <li key={item.code}>
                  <a href={pathForRoute(language, { name: 'rondo', slug: item.slug })}
                    className="flex items-center gap-3 rounded-xl border border-border p-2 text-sm font-bold hover:bg-surface2">
                    <span className="shrink-0 rounded-lg bg-[#267634] px-2 py-2 text-white">{item.format}</span>{item.title}
                  </a>
                </li>)}
              </ul>
            </div>}
          </aside>
        </div>
      </div>
    </SiteChrome>
  );
}
