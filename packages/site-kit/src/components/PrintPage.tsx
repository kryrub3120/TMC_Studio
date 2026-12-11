import { useEffect, useRef, useState, type ReactNode } from 'react';
import { accountCopy } from '../account-copy';
import { loginPath, useSiteAuth } from '../auth';
import { useLibraryIndex, type LibraryDrill, type LibraryIndex } from '../library';
import { planCopy } from '../plan-copy';
import { printCopy } from '../print-copy';
import { printQr, readPrintDrill, type PrintDrillData } from '../print-data';
import { pathForRoute, type SiteRoute } from '../routes';
import { readTrainingPlan, type TrainingPlan } from '../training-plan';
import type { SiteLanguage, SitePageProps } from '../types';
import { Wordmark } from './SiteNavigation';

type Mode = 'color' | 'economy';
type PrintRoute = { name: 'print'; code: string } | { name: 'printPlan'; id: string };
type PrintRecord =
  | { kind: 'drill'; drill: LibraryDrill; content: PrintDrillData }
  | { kind: 'plan'; plan: TrainingPlan };

export function PrintPage({ site, language, route }: SitePageProps & { route: PrintRoute }) {
  const { ready, session } = useSiteAuth();
  const common = accountCopy[language];
  const copy = printCopy[language];
  const title = route.name === 'print' ? copy.card : copy.plan;
  return <main className="print-a4-view">
    {ready && session
      ? <PrintWorkspace key={session.user.id} site={site} language={language} route={route} />
      : <section className="site-container py-8">
        <Wordmark site={site} language={language} />
        <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
        {ready ? <a href={loginPath(language, pathForRoute(language, route))} className="kit-button kit-button-brand mt-4">
          {site.copy[language].nav.signIn}</a> : <p role="status">{common.loading}</p>}
      </section>}
  </main>;
}

function PrintWorkspace({ site, language, route }: SitePageProps & { route: PrintRoute }) {
  const { client } = useSiteAuth();
  const index = useLibraryIndex(language, 0);
  const [record, setRecord] = useState<PrintRecord | null>(null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<Mode>('color');
  const [qr, setQr] = useState<string | null>(null);
  const library = site.library!;
  const common = accountCopy[language];
  const copy = printCopy[language];
  const drillKey = route.name === 'print' ? route.code.toLowerCase() : null;
  const planId = route.name === 'printPlan' ? route.id : null;
  const found = index.status === 'ready' && drillKey
    ? index.index.drills.find(({ code }) => code.toLowerCase() === drillKey)
      ?? index.index.drills.find(({ slug }) => slug === drillKey) : undefined;
  const backRoute: SiteRoute = planId && library === 'rondo' ? { name: 'trainingPlan', id: planId }
    : planId ? { name: 'account' }
      : found ? { name: library === 'rondo' ? 'rondo' : 'throwIn', slug: found.slug }
        : { name: 'home' };
  const backPath = pathForRoute(language, backRoute);
  const destination = `https://${site.domain}${planId && library === 'throwin' ? pathForRoute(language, route) : backPath}`;

  useEffect(() => {
    if (!client || index.status !== 'ready') return;
    if (!planId && !found) {
      setError(site.copy[language].notFound.title);
      return;
    }
    const abort = new AbortController();
    const db = client;
    async function read() {
      if (planId) {
        const plan = await readTrainingPlan(db, planId, abort.signal, library);
        if (!abort.signal.aborted) setRecord({ kind: 'plan', plan });
      } else if (found) {
        const content = await readPrintDrill(db, found, language, library, abort.signal);
        if (abort.signal.aborted) return;
        if (content) setRecord({ kind: 'drill', drill: found, content });
        else setError(found.access === 'premium' ? copy.premium : site.copy[language].notFound.title);
      }
    }
    void read().catch(() => { if (!abort.signal.aborted) setError(common.error); });
    return () => abort.abort();
  }, [client, common.error, copy.premium, found, index.status, language, library, planId, site]);

  useEffect(() => {
    if (!record) return;
    let active = true;
    void printQr(destination).then((image) => { if (active) setQr(image); })
      .catch(() => { if (active) setError(common.error); });
    return () => { active = false; };
  }, [common.error, destination, record]);

  const title = route.name === 'print' ? copy.card : copy.plan;
  const message = index.status === 'error' ? common.error : error;
  return <>
    <header className="print-a4-toolbar">
      <div className="site-container flex flex-wrap items-center gap-2 py-2">
        <a className="kit-button kit-button-outline" href={backPath}>{copy.back}</a>
        <h1 className="mr-auto text-base font-extrabold">{title}</h1>
        <div role="group" aria-label={copy.mode} className="flex items-center rounded-xl bg-surface2 p-1">
          {(['color', 'economy'] as const).map((value) => <button key={value} type="button" aria-pressed={mode === value}
            className="kit-button min-h-9 px-2 aria-pressed:bg-surface" onClick={() => setMode(value)}>{copy[value]}</button>)}
        </div>
        <button type="button" className="kit-button kit-button-outline disabled:opacity-50" disabled={!qr || Boolean(message)} onClick={() => window.print()}>{copy.pdf}</button>
        <button type="button" className="kit-button kit-button-brand disabled:opacity-50" disabled={!qr || Boolean(message)} onClick={() => window.print()}>{copy.print}</button>
      </div>
    </header>
    {message ? <p className="site-container py-8" role="alert">{message}</p>
      : record && qr && index.status === 'ready'
        ? <PrintPaper site={site} language={language} mode={mode} qr={qr} destination={destination} record={record} index={index.index} />
        : <p className="site-container py-8" role="status">{common.loading}</p>}
  </>;
}

function PrintPaper({ site, language, mode, qr, destination, record, index }: SitePageProps & {
  mode: Mode; qr: string; destination: string; record: PrintRecord; index: LibraryIndex;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const copy = printCopy[language];

  useEffect(() => {
    const stageNode = stage.current!;
    const paperNode = paper.current!;
    const frameNode = frame.current!;
    const contentNode = content.current!;
    function measure() {
      const scale = Math.min(1, stageNode.clientWidth / paperNode.offsetWidth);
      const fit = Math.min(1, frameNode.clientHeight / Math.max(1, contentNode.scrollHeight));
      stageNode.style.setProperty('--a4-preview-scale', String(scale));
      stageNode.style.setProperty('--a4-content-scale', String(fit));
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stageNode);
    observer.observe(frameNode);
    observer.observe(contentNode);
    addEventListener('beforeprint', measure);
    return () => { observer.disconnect(); removeEventListener('beforeprint', measure); };
  }, []);

  const isDrill = record.kind === 'drill';
  return <div ref={stage} className="print-a4-stage">
    <article ref={paper} className="print-a4-paper" data-mode={mode}>
      <div ref={frame} className="print-a4-frame">
        <div ref={content} className="print-a4-content">
          <header className="print-a4-letterhead">
            <Wordmark site={site} language={language} />
            <p>{isDrill && record.drill.code + ' · '}{site.domain}<br />{copy.page}</p>
          </header>
          {isDrill ? <DrillSheet language={language} mode={mode} drill={record.drill} content={record.content} labels={index.labels} />
            : <PlanSheet language={language} plan={record.plan} index={index} />}
          <section className="print-a4-notes"><h3>{copy.notes}</h3></section>
          <footer className="print-a4-qr">
            <img src={qr} width={66} height={66} alt="" />
            <div><strong>{isDrill ? copy.scan : copy.scanPlan}</strong><br /><a href={destination}>{destination.replace(/^https:\/\//, '')}</a>
              {isDrill && <><br />{site.copy[language].nav.studioTitle}</>}</div>
          </footer>
        </div>
      </div>
    </article>
  </div>;
}

function DrillSheet({ language, mode, drill, content, labels }: {
  language: SiteLanguage; mode: Mode; drill: LibraryDrill; content: PrintDrillData; labels: LibraryIndex['labels'];
}) {
  const copy = printCopy[language];
  const isThrow = Boolean(drill.zone);
  const goal = labels[isThrow ? 'throwin_goal' : 'rondo_goal']?.[drill.goal];
  const type = labels[isThrow ? 'solution_type' : 'rondo_type']?.[drill.type];
  const chips = [drill.format, drill.zone && labels.zone?.[drill.zone], type, goal].filter(Boolean);
  const facts = [
    [copy.players, drill.players && String(drill.players)], [copy.area, drill.area], [copy.duration, content.duration_note],
    [copy.equipment, content.equipment], [copy.age, drill.ages.map((age) => labels.age?.[age] ?? age).join(', ')],
    [copy.safety, content.safety],
  ];
  const image = content.diagrams?.[mode] ?? (mode === 'color' ? drill.thumbnail : null);

  return <>
    <div className="print-a4-chips">{chips.map((chip, position) => <span key={position}>{chip}</span>)}</div>
    <h2>{drill.title}</h2>
    <div className={`print-a4-drill-layout ${image ? 'print-a4-with-diagram' : ''}`}>
      {image && <img className="print-a4-diagram" src={image} alt={copy.diagram} />}
      <div>
        {content.signal && <div className="print-a4-signal"><h3>{copy.signal}</h3><p>{content.signal}</p></div>}
        <dl className="print-a4-facts">
          {facts.map(([label, value]) => value ? <div key={label}><dt>{label}</dt><dd>{value}</dd></div> : null)}
        </dl>
      </div>
    </div>
    <section className="print-a4-section"><h3>{copy.rules}</h3><p>{content.description}</p></section>
    {content.steps.length > 0 && <section className="print-a4-section">
      <h3>{copy.steps}</h3>
      <ol className="print-a4-steps">{content.steps.map((step, index) => <li key={index}>
        <span>{step.n}</span><p>{step.body}</p>
      </li>)}</ol>
    </section>}
    <div className="print-a4-panels">
      {content.setup && <PrintPanel title={copy.setup}><p>{content.setup}</p></PrintPanel>}
      {content.roles.length > 0 && <PrintPanel title={copy.roles}>
        <ul>{content.roles.map((role, index) => <li key={index}>{role.no} · {role.task}</li>)}</ul>
      </PrintPanel>}
      {content.coaching_points.length > 0 && <PrintPanel title={copy.points}><TextList items={content.coaching_points} /></PrintPanel>}
      {content.mistakes.length > 0 && <PrintPanel title={copy.mistakes}><TextList items={content.mistakes} /></PrintPanel>}
      {(content.easier.length > 0 || content.harder.length > 0) && <PrintPanel title={copy.progress}>
        {content.easier.length > 0 && <p><strong>{copy.easier}</strong> · {content.easier.join(' · ')}</p>}
        {content.harder.length > 0 && <p><strong>{copy.harder}</strong> · {content.harder.join(' · ')}</p>}
      </PrintPanel>}
      {content.variants.length > 0 && <PrintPanel title={copy.variants}><TextList items={content.variants} /></PrintPanel>}
      {content.practice && <PrintPanel title={copy.practice}><p>{content.practice}</p></PrintPanel>}
    </div>
  </>;
}

function PlanSheet({ language, plan, index }: { language: SiteLanguage; plan: TrainingPlan; index: LibraryIndex }) {
  const copy = planCopy[language];
  const print = printCopy[language];
  const total = plan.items.reduce((sum, item) => sum + (item.minutes ?? 0), 0);
  const drills = new Map(index.drills.map((drill) => [drill.id, drill]));
  const goal = plan.goal ? index.labels.rondo_goal?.[plan.goal] : null;
  const facts = [
    plan.plan_date && new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(plan.plan_date)),
    plan.age_group, plan.opponent, goal, total > 0 ? `${total} min` : null,
  ].filter(Boolean);
  return <section className="print-a4-plan">
    <h2>{plan.name}</h2>
    {facts.length > 0 && <p className="print-a4-plan-facts">{facts.join(' · ')}</p>}
    <ol>{plan.items.map((item, position) => {
      const drill = item.drill_id ? drills.get(item.drill_id) : undefined;
      const title = drill?.title ?? item.custom_title ?? copy.unavailable;
      return <li key={item.id}>
        <span className="print-a4-position">{position + 1}</span>
        <div><strong>{title}</strong>
          {item.zone && <p>{index.labels.zone?.[item.zone] ?? item.zone}</p>}
          {item.signal && <p>{print.signal} · {item.signal}</p>}
          {item.notes && <p>{item.notes}</p>}
        </div>
        {item.minutes && <span>{item.minutes} min</span>}
      </li>;
    })}</ol>
    {plan.notes && <p className="print-a4-plan-facts">{plan.notes}</p>}
  </section>;
}

function TextList({ items }: { items: string[] }) {
  return <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>;
}

function PrintPanel({ title, children }: { title: string; children: ReactNode }) {
  return <section><h3>{title}</h3>{children}</section>;
}
