/** The thin coaching bar under the pitch: the session plan and the exercise fields. */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import {
  newSessionDate, DEFAULT_EXERCISE_DETAILS, DEFAULT_SESSION_PLAN_DETAILS,
  type ExerciseDetails, type SessionExerciseItem, type SessionPlanDetails,
} from '@tmc/core';
import { ProjectPreview, useTranslation, type ProjectItem } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import { withCurrentStepElements } from '../../store/slices/documentSlice';
import { mergePlans } from '../../store/sharedPlan';
import { toDateValue, useSharedPlan } from './useSharedPlan';
import { downloadElementAsPdf, Field, GraphicPreview, pdfFilename, TextArea } from './CoachingWorkspace';

export interface CoachingData {
  project: ProjectItem;
  projects: ProjectItem[];
  update: (patch: { exerciseDetails?: ExerciseDetails; description?: string; sessionPlanDetails?: SessionPlanDetails }) => void;
}

type Props = CoachingData & {
  kind: 'exercise' | 'session';
  onBrowse: () => void;
  onPlan: () => void;
  onClose: () => void;
  onLimit: () => void;
};

const soft = 'shrink-0 rounded-2xl bg-surface2 text-sm font-semibold hover:text-accent disabled:opacity-40';
const primary = 'h-11 shrink-0 rounded-2xl bg-accent px-4 text-sm font-bold text-bg disabled:opacity-60';
const round = 'h-11 w-11 shrink-0 rounded-full bg-surface2 text-xl hover:text-accent';
const input = 'h-11 min-w-0 rounded-2xl border border-border bg-surface2 px-3 text-sm';
const chip = (on: boolean) => `min-h-11 rounded-2xl px-3 text-sm font-semibold ${on ? 'bg-accent text-bg' : 'bg-surface2 hover:text-accent'}`;

function currentBoard() {
  const { document, elements, currentStepIndex } = useBoardStore.getState();
  return { ...document, currentStepIndex, steps: withCurrentStepElements(document.steps, currentStepIndex, elements) };
}

const timing = ['date', 'startTime', 'microcycleDay', 'venue'] as const;
const notes = ['staff', 'objectives', 'organizationNotes', 'equipmentNotes', 'lineupNotes'] as const;

function Stepper({ name, value, placeholder, onLess, onMore, onType, type = 'number' }: {
  name: string; value: string | number; onLess: () => void; onMore: () => void;
  onType: (value: string) => void; type?: 'number' | 'text'; placeholder?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex h-11 shrink-0 items-center rounded-2xl bg-surface2">
      <button type="button" className="h-11 w-11 text-xl" aria-label={t('boardRail.less', { name })} onClick={onLess}>−</button>
      <input type={type} aria-label={name} value={value} placeholder={placeholder} onChange={event => onType(event.target.value)}
        className="h-11 w-14 bg-transparent text-center text-base font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
      <button type="button" className="h-11 w-11 text-xl" aria-label={t('boardRail.plus', { name })} onClick={onMore}>+</button>
    </div>
  );
}

function Popover({ title, onClose, side, children }: { title: string; onClose: () => void; side: 'left' | 'center' | 'right'; children: ReactNode }) {
  const { t } = useTranslation();
  const place = { left: 'left-3', center: 'left-1/2 -translate-x-1/2', right: 'right-3' }[side];
  return (
    <div role="dialog" aria-label={title} data-testid="coaching-popover"
      className={`absolute bottom-full z-50 mb-2 flex max-h-[min(60vh,520px)] w-[390px] max-w-[calc(100vw-24px)] flex-col gap-2 overflow-y-auto rounded-3xl border border-border bg-surface p-3 shadow-2xl ${place}`}>
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-base font-extrabold uppercase italic">{title}</h2>
        <button type="button" className={round} aria-label={t('boardRail.close')} onClick={onClose}>×</button>
      </div>
      {children}
    </div>
  );
}

function Calendar({ value, today, planned, onPick }: { value: string; today: Date; planned: Set<string>; onPick: (value: string) => void }) {
  const { t, language } = useTranslation();
  const [month, setMonth] = useState(() => {
    const [year, m] = value.split('-').map(Number);
    return new Date(year, m - 1, 1);
  });
  const lead = (month.getDay() + 6) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) =>
    new Date(month.getFullYear(), month.getMonth(), 1 - lead + i));
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  return (
    <div data-testid="plan-calendar">
      <div className="flex items-center">
        <button type="button" className={round} aria-label={t('boardRail.prevMonth')} onClick={() => shift(-1)}>‹</button>
        <span className="flex-1 text-center text-sm font-bold capitalize">{month.toLocaleDateString(language, { month: 'long', year: 'numeric' })}</span>
        <button type="button" className={round} aria-label={t('boardRail.nextMonth')} onClick={() => shift(1)}>›</button>
      </div>
      <div className="mt-1 grid grid-cols-7 gap-0.5 text-center">
        {days.slice(0, 7).map(day => <span key={day.getDay()} className="text-xs text-muted">{day.toLocaleDateString(language, { weekday: 'short' })}</span>)}
        {days.map(day => {
          const key = toDateValue(day);
          const on = key === value;
          return (
            <button key={key} type="button" data-date={key} aria-pressed={on} onClick={() => onPick(key)}
              aria-label={day.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' })}
              className={`flex h-11 flex-col items-center justify-center rounded-xl text-sm ${on ? 'bg-accent font-bold text-bg' : 'hover:bg-surface2'} ${key === toDateValue(today) && !on ? 'ring-2 ring-inset ring-accent' : ''} ${day.getMonth() === month.getMonth() || on ? '' : 'text-muted/60'}`}>
              {day.getDate()}
              <span className={`h-1 w-1 rounded-full ${planned.has(key) ? (on ? 'bg-bg' : 'bg-accent') : ''}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Thumb({ item }: { item: SessionExerciseItem }) {
  if (!item.previewDocument) return null;
  return (
    <span className="pointer-events-none block h-11 w-[68px] shrink-0 overflow-hidden rounded-lg">
      <ProjectPreview project={{ id: item.id, name: item.name, updatedAt: item.previewDocument.updatedAt,
        document: item.previewDocument, isCloud: false }} />
    </span>
  );
}

export function RailCoaching({ project, projects, update, kind, onBrowse, onPlan, onClose, onLimit }: Props) {
  const { t, language } = useTranslation();
  const shared = useSharedPlan(project.projectType, onLimit);
  const own = { ...DEFAULT_SESSION_PLAN_DETAILS, ...project.sessionPlanDetails };
  const plan = shared.shared ? shared.details : own;
  const planName = shared.shared ? shared.name : project.name;
  const items = plan.exercises ?? [];
  const total = items.reduce((sum, item) => sum + item.durationMinutes, 0);
  const [now] = useState(() => new Date());
  const sessionDefaults = useUIStore(s => s.coachingProfile.sessionDefaults);
  // An undated plan shows the date from Settings; the date is stored with the first change to the plan.
  const date = shared.shared ? shared.date : own.date || toDateValue(newSessionDate(sessionDefaults, now));
  // Plans that boards kept for themselves stay there; the coach can copy one over.
  const legacy = shared.shared && project.sessionPlanDetails ? mergePlans(plan, own) : plan;
  const toCopy = legacy.exercises.length - items.length;
  const details = { ...DEFAULT_EXERCISE_DETAILS, ...project.exerciseDetails };
  const boardPlayers = useBoardStore(s => s.elements.filter(element => element.type === 'player').length);
  const pdfRef = useRef<HTMLDivElement>(null);
  const [snapshot, setSnapshot] = useState<ProjectItem>();
  const exercise = { ...DEFAULT_EXERCISE_DETAILS, ...snapshot?.exerciseDetails };
  const [pdfError, setPdfError] = useState(false);
  const [pop, setPop] = useState<'date' | 'more' | 'item' | 'add' | null>(null);
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [removed, setRemoved] = useState<{ item: SessionExerciseItem; index: number }>();
  const [opened, setOpened] = useState<string[]>([]);
  const current = items.findIndex(item => item.id === selected);
  const toggle = (next: NonNullable<typeof pop>) => setPop(pop === next ? null : next);
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(undefined), 6000);
    return () => clearTimeout(timer);
  }, [removed]);
  const exportPdf = async () => {
    if (snapshot) return;
    setPdfError(false);
    try {
      // Only mount the print layout for the synchronous DOM clone, never on every edit.
      flushSync(() => setSnapshot({ ...project, name: kind === 'session' ? planName : project.name, document: currentBoard(), thumbnailUrl: undefined }));
      if (!pdfRef.current) throw new Error('Missing PDF layout');
      await downloadElementAsPdf(pdfRef.current, pdfFilename((kind === 'session' ? planName : project.name) + ' - ' + t(`boardRail.${kind}`), kind));
    } catch {
      setPdfError(true);
    } finally {
      setSnapshot(undefined);
    }
  };
  const save = (patch: Partial<SessionPlanDetails>) => {
    if (shared.shared) return shared.change(patch);
    update({ sessionPlanDetails: { ...plan, date, ...patch } });
    return true;
  };
  const add = (source: ProjectItem) => {
    const sourceDetails = source.exerciseDetails;
    const board = source.id === project.id ? currentBoard() : source.document;
    // A snapshot must never include its parent plan or any nested exercise previews.
    const previewDocument = board ? structuredClone({ ...board, sessionPlanDetails: undefined }) : undefined;
    const added = save({ exercises: [...items, {
      id: crypto.randomUUID(), projectId: source.id, name: source.name,
      durationMinutes: sourceDetails?.durationMinutes ?? 15,
      intervalSets: sourceDetails?.intervalSets, intervalWorkMinutes: sourceDetails?.intervalWorkMinutes,
      intervalRestMinutes: sourceDetails?.intervalRestMinutes, notes: '', previewDocument,
    }] });
    if (added && kind === 'exercise') onPlan();
  };
  const editItem = (index: number, patch: Partial<SessionPlanDetails['exercises'][number]>) =>
    save({ exercises: items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  const move = (index: number, by: number) => {
    const next = [...items];
    next.splice(index + by, 0, ...next.splice(index, 1));
    save({ exercises: next });
  };
  const remove = (index: number) => {
    setRemoved({ item: items[index], index });
    setPop(null);
    save({ exercises: items.filter((_, i) => i !== index) });
  };
  const restore = () => {
    if (!removed) return;
    const next = [...items];
    next.splice(removed.index, 0, removed.item);
    save({ exercises: next });
    setRemoved(undefined);
  };

  const [year, month, day] = date.split('-').map(Number);
  const dayDate = new Date(year, month - 1, day);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const relative = date === toDateValue(now) ? t('boardRail.today') + ', ' : date === toDateValue(tomorrow) ? t('boardRail.tomorrow') + ', ' : '';
  const dayLabel = relative + dayDate.toLocaleDateString(language, { weekday: 'short', day: 'numeric', month: 'numeric' });
  const clock = (offset: number) => {
    const [h, m] = plan.startTime.split(':').map(Number);
    const at = h * 60 + m + offset;
    return `${String(Math.floor(at / 60) % 24).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
  };
  const span = (from: number, length: number) => plan.startTime ? `${clock(from)} – ${clock(from + length)}` : '';
  const planned = shared.shared ? shared.planned : new Set(projects.filter(item => item.id !== project.id && item.projectType === 'session')
    .map(item => item.sessionPlanDetails?.date ?? item.document?.sessionPlanDetails?.date ?? ''));
  const library = [project, ...projects.filter(item => item.id !== project.id && (item.projectType === 'exercise' || item.exerciseDetails))]
    .filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase()));

  const setExercise = (patch: Partial<ExerciseDetails>, description = project.description) =>
    update({ exerciseDetails: { ...details, ...patch }, description });
  const series = (details.intervalSets ?? 0) > 0;
  const setSeries = (sets: number, work: number, rest: number) => setExercise({
    intervalSets: sets, intervalWorkMinutes: work, intervalRestMinutes: rest,
    durationMinutes: sets * work + Math.max(0, sets - 1) * rest,
  });
  const duration = (value: number) => setExercise({
    durationMinutes: Math.max(1, value || 1), intervalSets: undefined, intervalWorkMinutes: undefined, intervalRestMinutes: undefined,
  });
    const playerStep = (by: number) => setExercise({ players: String(Math.max(1, (parseInt(details.players, 10) || boardPlayers) + by)) });
  const categories = t('boardRail.categories').split('|');
  const textFields = ['objective', 'description', 'organization', 'coachingPoints', 'progression', 'equipment'] as const;
  const fieldValue = (key: typeof textFields[number]) => key === 'description' ? project.description ?? '' : details[key];
  const shown = textFields.filter(key => fieldValue(key) || opened.includes(key));
  const pdfButton = (
    <button type="button" className={primary} data-testid="rail-pdf" disabled={!!snapshot} onClick={exportPdf}
      aria-label={t(kind === 'exercise' ? 'coaching.exercise.downloadPdf' : 'coaching.session.downloadPdf')}>
      {snapshot ? '…' : 'PDF'}
    </button>
  );
  const browse = <button type="button" className={`${soft} min-h-11 px-3`} data-testid="rail-browse" onClick={onBrowse}>{t('boardRail.library')}</button>;

  return (
    <section data-testid={'rail-form-' + kind} aria-label={t(`boardRail.${kind}`)}
      onKeyDown={event => { if (event.key === 'Escape' && pop) { event.stopPropagation(); setPop(null); } }}
      className={`relative flex h-20 w-full shrink-0 items-center gap-2 border-t border-border bg-surface px-3 text-text ${pop ? 'z-[200]' : 'z-30'}`}>
      {snapshot && <div hidden>
        <div ref={pdfRef} data-pdf-kind={kind} className="space-y-4">
          <h1 className="break-words text-2xl font-bold">{t(`boardRail.${kind}`)} · {snapshot.name}</h1>
          {kind === 'exercise' ? <>
            <div className="pt-4">
              <GraphicPreview project={snapshot} projects={[]} emptyLabel={project.name} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <p><b>{t('coaching.exercise.duration')}</b> · {exercise.durationMinutes}</p>
              {exercise.intervalSets && <p><b>{t('coaching.exercise.intervals')}</b> · {exercise.intervalSets} × {exercise.intervalWorkMinutes} min · {t('coaching.exercise.restMinutes')} {exercise.intervalRestMinutes ?? 0}</p>}
              {(['players', 'category', 'objective', 'description', 'organization', 'coachingPoints', 'progression', 'equipment'] as const).map(key => {
                const value = key === 'description' ? snapshot.description : exercise[key];
                return value && <div key={key} data-pdf-keep className="whitespace-pre-wrap break-words">
                  <b className="block">{t(`coaching.exercise.${key}`)}</b>{value}
                </div>;
              })}
            </div>
          </> : <>
            <h2 className="text-xl">{t('projects.session.total', { minutes: total })}</h2>
            {[...timing, ...notes].map(key => (key === 'date' ? date : plan[key]) && (
              <div key={key} className="whitespace-pre-wrap break-words"><b>{t(`coaching.session.${key}`)}</b> · {key === 'date' ? date : plan[key]}</div>
            ))}
            {items.map((item, index) => (
              <section key={item.id} data-pdf-keep className="flex items-start gap-5 border-t border-border py-3">
                {item.previewDocument && <div className="w-80 shrink-0">
                  <GraphicPreview project={{ id: item.id, name: item.name, updatedAt: item.previewDocument.updatedAt,
                    document: item.previewDocument, isCloud: false }} projects={[]} emptyLabel={item.name} />
                </div>}
                <div className="min-w-0 whitespace-pre-wrap break-words">
                  <h3 className="text-lg font-bold">{index + 1}. {item.name} · {item.durationMinutes} min</h3>
                  <p>{item.previewDocument?.exerciseDetails?.objective}</p>
                  <p>{item.previewDocument?.description}</p>
                  <p>{item.notes}</p>
                </div>
              </section>
            ))}
          </>}
        </div>
      </div>}
      {pdfError && <p role="alert" className="absolute bottom-full right-3 mb-2 rounded-xl bg-surface px-3 py-2 text-sm text-red-400">{t('coaching.exercise.pdfError')}</p>}

      <fieldset disabled={kind === 'session' && shared.shared && !shared.ready} className="contents">
      {kind === 'session' ? <>
        <button type="button" data-testid="plan-date" aria-expanded={pop === 'date'} onClick={() => toggle('date')}
          className={`${soft} h-14 px-4 text-left leading-5 ${pop === 'date' ? 'ring-2 ring-inset ring-accent' : ''}`}>
          <span className="block font-extrabold">{dayLabel}</span>
          <span className="block text-xs font-medium text-muted">{span(0, total) || t('coaching.session.startTime') + ' —'}</span>
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {items.map((item, index) => (
            <button key={item.id} type="button" data-testid="plan-item" data-minutes={item.durationMinutes}
              aria-label={`${index + 1}. ${item.name}, ${item.durationMinutes} min`} title={item.name}
              aria-expanded={pop === 'item' && selected === item.id}
              onClick={() => { setSelected(item.id); setPop(pop === 'item' && selected === item.id ? null : 'item'); }}
              className={`${soft} flex h-14 items-center gap-2 border-2 pl-1.5 pr-3 ${pop === 'item' && selected === item.id ? 'border-accent' : 'border-transparent'}`}>
              <Thumb item={item} />
              <span className="whitespace-nowrap font-extrabold">{item.durationMinutes} min</span>
            </button>
          ))}
          {items.length === 0 && <span className="truncate text-sm text-muted">{t('projects.session.empty')}</span>}
          <button type="button" data-testid="plan-add" aria-label={t('boardRail.addExercise')} aria-expanded={pop === 'add'}
            onClick={() => { setQuery(''); toggle('add'); }}
            className="h-14 w-14 shrink-0 rounded-2xl border-2 border-dashed border-accent/60 text-2xl text-accent">+</button>
        </div>
        {toCopy > 0 && <button type="button" data-testid="plan-copy-board" className={`${soft} h-11 px-3`} onClick={() => save(legacy)}>
          {t('boardRail.fromBoard', { count: toCopy })}
        </button>}
        {shared.shared && shared.unsaved && <span role="status" title={t('projects.unsaved')} aria-label={t('projects.unsaved')} className="h-2 w-2 shrink-0 rounded-full bg-yellow-400" />}
        <span data-testid="plan-total" className="shrink-0 whitespace-nowrap px-1 text-base font-extrabold text-accent">{total} min</span>
      </> : <>
        <span className="min-w-0 flex-1 truncate text-sm font-bold" title={project.name}>{project.name}</span>
        <Stepper name={t('coaching.exercise.duration')} value={details.durationMinutes}
          onLess={() => duration(details.durationMinutes - 5)} onMore={() => duration(details.durationMinutes + 5)}
          onType={value => duration(Number(value))} />
        <span className="hidden shrink-0 text-xs text-muted xl:block">{t('coaching.exercise.players')}</span>
        <Stepper name={t('coaching.exercise.players')} type="text" value={details.players} placeholder={String(boardPlayers)}
          onLess={() => playerStep(-1)} onMore={() => playerStep(1)} onType={players => setExercise({ players })} />
      </>}
      <button type="button" data-testid="coaching-more" aria-expanded={pop === 'more'} onClick={() => toggle('more')}
        className={`${soft} h-11 px-3 ${pop === 'more' ? 'ring-2 ring-inset ring-accent' : ''}`}>{t('boardRail.more')}</button>
      {kind === 'exercise' && <button type="button" data-testid="rail-add-plan" className={primary} onClick={() => add(project)}>+ {t('boardRail.addToPlan')}</button>}
      {pdfButton}
      </fieldset>
      <button type="button" className={round} aria-label={t('boardRail.close')} onClick={onClose}>×</button>

      {removed && kind === 'session' && <div role="status" className="absolute bottom-full left-1/2 z-40 mb-2 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-text py-1.5 pl-4 pr-1.5 text-sm font-semibold text-bg">
        <span className="whitespace-nowrap">{t('boardRail.removed', { name: removed.item.name })}</span>
        <button type="button" className="h-11 rounded-xl bg-surface px-3 text-accent" onClick={restore}>{t('boardRail.undo')}</button>
      </div>}

      {kind === 'session' && pop === 'date' && <Popover side="left" title={t('boardRail.pickDate')} onClose={() => setPop(null)}>
        <Calendar value={date} today={now} planned={planned} onPick={value => shared.shared ? shared.pickDate(value) : save({ date: value })} />
        <div className="grid grid-cols-3 gap-2">
          <Field type="time" label={t('coaching.session.startTime')} value={plan.startTime} onChange={startTime => save({ startTime })} />
          <Field label={t('coaching.session.venue')} value={plan.venue} onChange={venue => save({ venue })} />
          <Field label={t('coaching.session.microcycleDay')} value={plan.microcycleDay} onChange={microcycleDay => save({ microcycleDay })} />
        </div>
        <p className="text-xs text-muted">{planName}</p>
        <p className="text-xs text-muted">{t(planned.size ? 'boardRail.dateDots' : 'boardRail.dateAuto')}</p>
      </Popover>}

      {kind === 'session' && pop === 'item' && current >= 0 && <Popover side="center" title={`${current + 1}. ${items[current].name}`} onClose={() => setPop(null)}>
        {plan.startTime && <span className="text-sm text-muted">{span(items.slice(0, current).reduce((sum, item) => sum + item.durationMinutes, 0), items[current].durationMinutes)}</span>}
        <input aria-label={t('coaching.exercise.nameLabel')} className={input} value={items[current].name}
          onChange={event => editItem(current, { name: event.target.value })} />
        <div className="flex items-center justify-between gap-1.5">
          <Stepper name={t('projects.session.itemDuration')} value={items[current].durationMinutes}
            onLess={() => editItem(current, { durationMinutes: Math.max(1, items[current].durationMinutes - 5) })}
            onMore={() => editItem(current, { durationMinutes: items[current].durationMinutes + 5 })}
            onType={value => editItem(current, { durationMinutes: Math.max(1, Number(value) || 1) })} />
          <button type="button" className={`${soft} h-11 w-11`} disabled={!current} aria-label={t('boardRail.earlier')} onClick={() => move(current, -1)}>←</button>
          <button type="button" className={`${soft} h-11 w-11`} disabled={current === items.length - 1} aria-label={t('boardRail.later')} onClick={() => move(current, 1)}>→</button>
          <button type="button" className={`${soft} h-11 px-3`} aria-label={t('projects.session.remove')} onClick={() => remove(current)}>×</button>
        </div>
        <TextArea label={t('projects.session.notes')} rows={2} value={items[current].notes ?? ''} onChange={notes => editItem(current, { notes })} />
      </Popover>}

      {kind === 'session' && pop === 'add' && <Popover side="center" title={t('boardRail.addExercise')} onClose={() => setPop(null)}>
        <input aria-label={t('coaching.session.searchExercises')} placeholder={t('coaching.session.searchExercises')} className={input}
          value={query} onChange={event => setQuery(event.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          {library.map(source => {
            const count = items.filter(item => item.projectId === source.id).length;
            return (
              <button key={source.id} type="button" data-testid="plan-source" onClick={() => add(source)}
                className={`${soft} flex min-w-0 flex-col gap-1 border-2 p-1.5 text-left ${count ? 'border-accent' : 'border-transparent'}`}>
                <span className="pointer-events-none block h-24 w-full overflow-hidden rounded-lg"><ProjectPreview project={source.id === project.id ? { ...source, document: currentBoard(), thumbnailUrl: undefined } : source} /></span>
                <span className="w-full truncate">{source.name}</span>
                <span className="text-xs font-medium text-muted">
                  {source.id === project.id ? t('boardRail.thisBoard') + ' · ' : ''}{source.exerciseDetails?.durationMinutes ?? 15} min
                  {count > 0 && <span className="text-accent"> · {t('boardRail.inPlan')}{count > 1 ? ` ×${count}` : ''}</span>}
                </span>
              </button>
            );
          })}
        </div>
        <button type="button" className={primary} onClick={() => setPop(null)}>{t('boardRail.done')}</button>
      </Popover>}

      {kind === 'session' && pop === 'more' && <Popover side="right" title={t('boardRail.more')} onClose={() => setPop(null)}>
        {notes.map(key =>
          <TextArea key={key} label={t(`coaching.session.${key}`)} rows={2} value={plan[key]} onChange={value => save({ [key]: value })} />)}
        <p className="text-xs text-muted">{planName} · {t(shared.shared ? 'boardRail.sharedNote' : 'boardRail.projectNote')}</p>
        {browse}
      </Popover>}

      {kind === 'exercise' && pop === 'more' && <Popover side="right" title={t('boardRail.more')} onClose={() => setPop(null)}>
        {series ? <>
          <div className="flex flex-col gap-2">
            {([
              ['sets', details.intervalSets ?? 1, 1],
              ['workMinutes', details.intervalWorkMinutes ?? details.durationMinutes, 1],
              ['restMinutes', details.intervalRestMinutes ?? 0, 0],
            ] as const).map(([key, value, min], index) => {
              const set = (next: number) => {
                const values: [number, number, number] = [details.intervalSets ?? 1, details.intervalWorkMinutes ?? details.durationMinutes, details.intervalRestMinutes ?? 0];
                values[index] = Math.max(min, next || 0);
                setSeries(...values);
              };
              return <div key={key} className="flex items-center justify-between gap-2 text-sm">
                {t(`coaching.exercise.${key}`)}
                <Stepper name={t(`coaching.exercise.${key}`)} value={value} onLess={() => set(value - 1)} onMore={() => set(value + 1)} onType={next => set(Number(next))} />
              </div>;
            })}
          </div>
          <button type="button" className={`${soft} min-h-11`} onClick={() => duration(details.durationMinutes)}>{t('boardRail.noSeries')}</button>
        </> : <button type="button" className={`${soft} min-h-11`} onClick={() => setSeries(3, 5, 1)}>+ {t('boardRail.addSeries')}</button>}
        <div className="flex flex-wrap gap-1.5">
          {categories.map(category => <button key={category} type="button" className={chip(details.category === category)}
            aria-pressed={details.category === category} onClick={() => setExercise({ category: details.category === category ? '' : category })}>{category}</button>)}
          <input aria-label={t('boardRail.ownCategory')} placeholder={t('boardRail.ownCategory')} className={input + ' w-40'}
            value={categories.includes(details.category) ? '' : details.category} onChange={event => setExercise({ category: event.target.value })} />
        </div>
        {shown.map(key => <TextArea key={key} label={t(`coaching.exercise.${key}`)} rows={2} value={fieldValue(key)}
          onChange={value => {
            // Keep the field open while it is being cleared and retyped.
            if (!opened.includes(key)) setOpened([...opened, key]);
            if (key === 'description') setExercise({}, value);
            else setExercise({ [key]: value });
          }} />)}
        <div className="flex flex-wrap gap-1.5">
          {textFields.filter(key => !shown.includes(key)).map(key => <button key={key} type="button" className={chip(false)}
            onClick={() => setOpened([...opened, key])}>+ {t(`coaching.exercise.${key}`)}</button>)}
        </div>
        {browse}
      </Popover>}
    </section>
  );
}
