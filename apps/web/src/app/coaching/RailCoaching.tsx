/** The thin coaching bar under the pitch: the session plan and the exercise fields. */

import { useAuthStore } from '../../store/useAuthStore';
import { claimSharedPlan, useSharedPlanStore } from '../../store/sharedPlan';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  newSessionDate, planFileName, takeDateFromName, DEFAULT_EXERCISE_DETAILS, DEFAULT_SESSION_PLAN_DETAILS,
  type ExerciseDetails, type SessionExerciseItem, type SessionPlanDetails,
} from '@tmc/core';
import { CloseButton, useTranslation, type ProjectItem, useLayer, isDialogOpen } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { UndoRedo } from '../board/UndoRedo';
import { useUIStore } from '../../store/useUIStore';
import { withCurrentStepElements } from '../../store/slices/documentSlice';
import { mergePlans } from '../../store/sharedPlan';
import { downloadExercisePdf } from '../../utils/sessionPdf';
import { keepStaffTasks } from './staffTasks';
import { SessionPdfDialog, type SessionPrintRequest } from './SessionPdfDialog';
import { toDateValue, useSharedPlan } from './useSharedPlan';
import { Field, pdfFilename, TextArea } from './CoachingWorkspace';
import { PlanCalendar } from './PlanCalendar';
import { SidePanel } from './SidePanel';
import { AddExercisePanel } from './AddExercisePanel';
import { PlanMore } from './PlanMore';
import { PlanSheet } from './PlanSheet';
import { Thumb } from './PlanThumb';
import { itemKey } from './planKeys';

export interface CoachingData {
  project: ProjectItem;
  projects: ProjectItem[];
  update: (patch: { exerciseDetails?: ExerciseDetails; description?: string; sessionPlanDetails?: SessionPlanDetails }) => void;
  /** Renames the open project. */
  rename: (name: string) => void;
  /** A new, empty session plan on the pitch. */
  createPlan: () => void;
  saveStatus?: string;
  folders: { id: string; name: string }[];
}

type Props = CoachingData & {
  kind: 'exercise' | 'session';
  onBrowse: () => void;
  /** A new board to be drawn and put into the open plan. */
  onDrawNew?: () => void;
  onPlan: () => void;
  onClose: () => void;
  onLimit: () => void;
  /** Show "name and date" right away, e.g. after "add to the plan". */
  askName?: boolean;
  /** Beside the board, under it (an upright tablet), or the whole screen (a phone). */
  layout: 'wide' | 'portrait' | 'phone';
  /** Where the whole plan goes, over the pitch. */
  sheetHost: HTMLElement | null;
  /** Where the panel on the right of the pitch goes. */
  panelHost: HTMLElement | null;
  onPanel: (open: boolean) => void;
};

const soft = 'shrink-0 rounded-2xl bg-surface2 text-sm font-semibold hover:text-accent disabled:opacity-40';
const primary = 'h-11 shrink-0 rounded-2xl bg-accent px-4 text-sm font-bold text-bg disabled:opacity-60';
const input = 'h-11 min-w-0 rounded-2xl border border-border bg-surface2 px-3 text-sm';
const chip = (on: boolean) => `min-h-11 rounded-2xl px-3 text-sm font-semibold ${on ? 'bg-accent text-bg' : 'bg-surface2 hover:text-accent'}`;

function currentBoard() {
  const { document, elements, currentStepIndex } = useBoardStore.getState();
  return { ...document, currentStepIndex, steps: withCurrentStepElements(document.steps, currentStepIndex, elements) };
}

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

/** Name of the plan. It is stored when the field is left, and a date typed in it goes to the calendar. */
function PlanName({ name, onCommit }: { name: string; onCommit: (name: string, date?: string) => void }) {
  const { t } = useTranslation();
  const [value, setValue] = useState(name);
  useEffect(() => setValue(name), [name]);
  const commit = () => {
    const next = takeDateFromName(value);
    setValue(next.name || name);
    if (next.date || (next.name && next.name !== name)) onCommit(next.name || name, next.date);
  };
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{t('boardRail.planName')}</span>
      <input data-testid="plan-name" className={input + ' w-full font-bold'} value={value} maxLength={120}
        onChange={event => setValue(event.target.value)} onBlur={commit}
        onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
    </label>
  );
}

function Popover({ title, onClose, side, wide, phone, children }: { title: string; onClose: () => void; side: 'left' | 'center' | 'right'; wide?: boolean; phone?: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  const place = { left: 'left-3', center: 'left-1/2 -translate-x-1/2', right: 'right-3' }[side];
  return (
    <div role="dialog" aria-label={title} data-testid="coaching-popover"
      className={`z-50 flex flex-col gap-2 overflow-y-auto border border-border bg-surface p-3 shadow-2xl ${phone
        ? 'fixed inset-x-0 bottom-0 max-h-[85dvh] rounded-t-3xl pb-[calc(12px+env(safe-area-inset-bottom))]'
        : `absolute bottom-full mb-2 max-h-[min(70vh,560px)] ${wide ? 'w-[600px]' : 'w-[390px]'} max-w-[calc(100vw-24px)] rounded-3xl ${place}`}`}>
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-base font-extrabold uppercase italic">{title}</h2>
        <CloseButton aria-label={t('boardRail.close')} onClick={onClose} />
      </div>
      {children}
    </div>
  );
}

export function RailCoaching({ project, projects, update, rename, createPlan, saveStatus, kind, onBrowse, onPlan, onClose, onLimit, onDrawNew, askName, panelHost, onPanel, folders, sheetHost, layout }: Props) {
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
  const [pdfError, setPdfError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<'date' | 'more' | 'item' | 'add' | null>(askName ? 'date' : null);
  // A picked day that has a plan already, and the last move, so it can be taken back.
  const [clash, setClash] = useState<string>();
  const [moved, setMoved] = useState<{ from: string; to: string }>();
  useEffect(() => { if (pop !== 'date') setClash(undefined); }, [pop]);
  useEffect(() => {
    if (!moved) return;
    const timer = setTimeout(() => setMoved(undefined), 6000);
    return () => clearTimeout(timer);
  }, [moved]);
  useLayer(pop !== null, () => setPop(null));
  const [selected, setSelected] = useState('');
  const [removed, setRemoved] = useState<{ item: SessionExerciseItem; index: number; tasks: string[] }>();
  const [opened, setOpened] = useState<string[]>([]);
  const current = items.findIndex(item => item.id === selected);
  const asked = useUIStore(s => s.planAsk);
  const toggle = (next: NonNullable<typeof pop>) => setPop(pop === next ? null : next);
  const panelOpen = pop === 'add' || pop === 'more';
  useEffect(() => {
    onPanel(panelOpen);
    return () => onPanel(false);
  }, [panelOpen, onPanel]);
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(undefined), 6000);
    return () => clearTimeout(timer);
  }, [removed]);
  // Shift+W "name and date", Shift+E "add exercise", Shift+I "more". The code, so that the layout does not matter.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || isDialogOpen()) return;
      const keys: Record<string, 'date' | 'add' | 'more'> = kind === 'session' ? { KeyW: 'date', KeyE: 'add', KeyI: 'more' } : { KeyI: 'more' };
      const next = keys[event.code];
      if (!next && !(kind === 'session' && event.code === 'KeyF')) return;
      if ((event.target as HTMLElement).closest?.('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!next) {
        const ui = useUIStore.getState();
        setPop(null);
        ui.setPlanFull(!ui.planFull);
        return;
      }
      setPop(open => open === next ? null : next);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [kind]);
  const phone = layout === 'phone';
  // A phone has no room for the pitch beside a plan: the plan is the screen.
  const full = (useUIStore(s => s.planFull) || phone) && kind === 'session';
  const [ownSheet, setOwnSheet] = useState<HTMLDivElement | null>(null);
  const setFull = useUIStore(s => s.setPlanFull);
  useLayer(full, () => phone ? onClose() : setFull(false), { escape: true });
  // Nothing stays selected under the plan, so Escape goes straight back to the board.
  useEffect(() => { if (full) useBoardStore.getState().clearSelection(); }, [full]);
  const [printing, setPrinting] = useState<SessionPrintRequest>();
  const exportPdf = async () => {
    if (busy) return;
    setPdfError(false);
    if (kind === 'session') {
      // Printing a plan goes through its window: layout, what to show, save or print.
      setPop(null);
      setPrinting({ name: planName, details: { ...plan, date }, projects,
        filename: planFileName(pdfFilename(planName, kind), date) });
      return;
    }
    setBusy(true);
    try {
      await downloadExercisePdf(
        { name: project.name, details, description: project.description ?? '', board: currentBoard(),
          profile: useUIStore.getState().coachingProfile, t },
        { filename: pdfFilename(project.name + ' - ' + t(`boardRail.${kind}`), kind), forPrint: useUIStore.getState().isPrintMode },
      );
    } catch {
      setPdfError(true);
    } finally {
      setBusy(false);
    }
  };
  const save = (change: Partial<SessionPlanDetails>) => {
    // The tasks of the staff belong to an exercise, not to its number.
    const patch = change.exercises && !change.staffAssignments
      ? { ...change, staffAssignments: keepStaffTasks(plan.staffAssignments ?? [], items, change.exercises) }
      : change;
    if (shared.shared) return shared.change(patch);
    update({ sessionPlanDetails: { ...plan, date, ...patch } });
    return true;
  };
  const saving = useRef(false);
  const addRef = useRef<(source: ProjectItem) => void>(() => {});
  const add = (source: ProjectItem) => {
    // A board that is not in the cloud yet has no id the plan could follow: it
    // is saved first, so that what is written about it later reaches the PDF.
    if (source.id === 'local-current-project' && useAuthStore.getState().isAuthenticated && navigator.onLine) {
      if (saving.current) return;
      saving.current = true;
      void useBoardStore.getState().saveToCloud().finally(() => {
        saving.current = false;
        const id = useBoardStore.getState().cloudProjectId;
        // Offline or refused: it goes in as a copy of what is on the pitch.
        addRef.current({ ...source, id: id ?? `unsaved-${crypto.randomUUID()}` });
      });
      return;
    }
    const sourceDetails = source.exerciseDetails;
    const board = source.id === project.id || source.id.startsWith('unsaved-') ? currentBoard() : source.document;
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
  addRef.current = add;
  const editItem = (index: number, patch: Partial<SessionPlanDetails['exercises'][number]>) =>
    save({ exercises: items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  const move = (index: number, by: number) => {
    const next = [...items];
    next.splice(index + by, 0, ...next.splice(index, 1));
    save({ exercises: next });
  };
  const remove = (index: number) => {
    setRemoved({ item: items[index], index, tasks: (plan.staffAssignments ?? []).map(row => row.exerciseResponsibilities[index] ?? '') });
    setPop(null);
    save({ exercises: items.filter((_, i) => i !== index) });
  };
  const actions = {
    move,
    minutes: (index: number, by: number) => editItem(index, { durationMinutes: Math.max(1, items[index].durationMinutes + by) }),
    remove,
  };
  // From the command palette and the phone menu. The shared plan is added to only once it is loaded.
  const loading = shared.shared && !shared.ready;
  useEffect(() => {
    if (!asked || kind !== 'session' || loading) return;
    useUIStore.setState({ planAsk: null });
    // Back from drawing a board for the plan: it goes in, once.
    if (asked === 'return') {
      if (!items.some(item => item.projectId === project.id)) add(project);
      return;
    }
    if (asked === 'graphic') {
      const source = useUIStore.getState().planSource;
      useUIStore.setState({ planSource: null });
      if (!source) return;
      add(source);
    } else {
      if (asked !== 'board') return setPop(asked);
      add(project);
    }
    // The first exercise of a day: say which day it is.
    if (!items.length) setPop('date');
  });
  // Shift+Cmd+P: the PDF of the plan, not of the board.
  const pdfRef = useRef(exportPdf);
  pdfRef.current = exportPdf;
  useEffect(() => {
    if (kind !== 'session') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'KeyP' || !event.shiftKey || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      if (!event.repeat) void pdfRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [kind]);
  const restore = () => {
    if (!removed) return;
    const next = [...items];
    next.splice(removed.index, 0, removed.item);
    const staffAssignments = keepStaffTasks(plan.staffAssignments ?? [], items, next).map((row, at) => {
      const exerciseResponsibilities = [...row.exerciseResponsibilities];
      exerciseResponsibilities[removed.index] = removed.tasks[at] ?? '';
      return { ...row, exerciseResponsibilities };
    });
    save({ exercises: next, staffAssignments });
    setRemoved(undefined);
  };

  const [year, month, day] = date.split('-').map(Number);
  const dayDate = new Date(year, month - 1, day);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const relative = date === toDateValue(now) ? t('boardRail.today') + ', ' : date === toDateValue(tomorrow) ? t('boardRail.tomorrow') + ', ' : '';
  const dayLabel = relative + dayDate.toLocaleDateString(language, { weekday: 'short', day: 'numeric', month: 'numeric' });
  const after = (days: number) => toDateValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
  const moveTo = (value: string, name?: string) => {
    if (shared.clashes(value)) {
      if (name !== undefined) shared.rename(name);
      setClash(value);
      return;
    }
    setClash(undefined);
    if (shared.moves(value)) setMoved({ from: date, to: value });
    shared.pickDate(value, name);
  };
  const setDay = (value: string) => shared.shared ? moveTo(value) : save({ date: value });
  const shortDay = (value: string) => new Date(value + 'T00:00').toLocaleDateString(language, { day: 'numeric', month: 'numeric' });
  const setName = (next: string, day?: string) => {
    if (shared.shared) {
      if (day) moveTo(day, next);
      else shared.rename(next);
      return;
    }
    if (next !== planName) rename(next);
    if (day) save({ date: day });
  };
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;
  const failed = shared.shared ? shared.failed : saveStatus === 'error';
  const unsaved = shared.shared ? shared.unsaved : saveStatus === 'saving' || saveStatus === 'unsaved' || saveStatus === 'offline';
  const status = unsaved && offline ? 'offline' : failed ? 'failed' : unsaved ? 'saving' : 'saved';
  const clock = (offset: number) => {
    const [h, m] = plan.startTime.split(':').map(Number);
    const at = h * 60 + m + offset;
    return `${String(Math.floor(at / 60) % 24).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
  };
  const span = (from: number, length: number) => plan.startTime ? `${clock(from)} – ${clock(from + length)}` : '';
  const planned = shared.shared ? shared.planned : new Set(projects.filter(item => item.id !== project.id && item.projectType === 'session')
    .map(item => item.sessionPlanDetails?.date ?? item.document?.sessionPlanDetails?.date ?? ''));
  // The open board is shown with what is on the pitch now.
  const library = [{ ...project, document: currentBoard(), thumbnailUrl: undefined },
    ...projects.filter(item => item.id !== project.id && (item.projectType === 'exercise' || item.exerciseDetails))]
    .filter(item => item.projectType !== 'session');
  const coachStaff = useUIStore(s => s.coachingProfile.staff);
  const coachSquad = useUIStore(s => s.coachingProfile.squad);
  const boardSquad = useBoardStore(s => s.document.squad);
  const squad = coachSquad?.length ? coachSquad : boardSquad ?? [];
  const positionGroups = useUIStore(s => s.coachingProfile.positionGroups) ?? [];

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
    <button type="button" className={primary} data-testid="rail-pdf" disabled={busy} onClick={() => void exportPdf()}
      aria-label={t(kind === 'exercise' ? 'coaching.exercise.downloadPdf' : 'coaching.session.downloadPdf')}>
      {busy ? '…' : 'PDF'}
    </button>
  );
  const browse = <button type="button" className={`${soft} min-h-11 px-3`} data-testid="rail-browse" onClick={onBrowse}>{t('boardRail.library')}</button>;

  const bar = (
    <section data-testid={'rail-form-' + kind} aria-label={t(`boardRail.${kind}`)}
      onKeyDown={event => { if (event.key === 'Escape' && pop) { event.stopPropagation(); setPop(null); } }}
      className={`relative flex w-full shrink-0 items-center gap-2 border-t border-border bg-surface px-3 text-text ${phone ? 'min-h-[72px] pb-[env(safe-area-inset-bottom)]' : 'h-20'} ${pop ? 'z-[200]' : 'z-30'}`}>
      {pdfError && <p role="alert" className="absolute bottom-full right-3 mb-2 rounded-xl bg-surface px-3 py-2 text-sm text-red-400">{t('coaching.exercise.pdfError')}</p>}

      <fieldset disabled={kind === 'session' && shared.shared && !shared.ready} className="contents">
      {kind === 'session' ? <>
        {!phone && <><button type="button" data-testid="plan-head" aria-expanded={pop === 'date'} onClick={() => toggle('date')}
          data-tip={t('boardRail.nameAndDate')} data-tip-keys="plan-date"
          className={`${soft} h-14 max-w-[260px] px-4 text-left leading-5 ${pop === 'date' ? 'ring-2 ring-inset ring-accent' : ''}`}>
          <span data-testid="plan-title" className="block truncate font-extrabold">{planName}</span>
          <span data-testid="plan-date" className="block truncate text-xs font-medium text-muted">
            {dayLabel}{plan.startTime ? ` · ${span(0, total)}` : ''}
          </span>
        </button>
        <div data-plan-list className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {items.map((item, index) => (
            <button key={item.id} type="button" data-testid="plan-item" data-minutes={item.durationMinutes} data-plan-entry
              onKeyDown={event => itemKey(event, index, items.length, actions)}
              aria-label={`${index + 1}. ${item.name}, ${item.durationMinutes} min`} title={item.name}
              aria-expanded={pop === 'item' && selected === item.id}
              onClick={() => { setSelected(item.id); setPop(pop === 'item' && selected === item.id ? null : 'item'); }}
              className={`${soft} flex h-14 items-center gap-2 border-2 pl-1.5 pr-3 ${pop === 'item' && selected === item.id ? 'border-accent' : 'border-transparent'}`}>
              <Thumb item={item} />
              <span className="whitespace-nowrap font-extrabold">{item.durationMinutes} min</span>
            </button>
          ))}
          {items.length === 0 && <span className="truncate text-sm text-muted">{t('projects.session.empty')}</span>}
          <button type="button" data-testid="plan-add" aria-label={t('boardRail.addExercise')} aria-expanded={pop === 'add'} data-tip={t('boardRail.addExercise')} data-tip-keys="plan-add"
            onClick={() => toggle('add')}
            className="h-14 w-14 shrink-0 rounded-2xl border-2 border-dashed border-accent/60 text-2xl text-accent">+</button>
        </div></>}
        {phone && <button type="button" data-testid="plan-add" aria-label={t('boardRail.addExercise')} aria-expanded={pop === 'add'}
          onClick={() => toggle('add')} className="h-12 w-12 shrink-0 rounded-2xl border-2 border-dashed border-accent/60 text-2xl text-accent">+</button>}
        {toCopy > 0 && <button type="button" data-testid="plan-copy-board" className={`${soft} h-11 px-3`} onClick={() => save(legacy)}>
          {t('boardRail.fromBoard', { count: toCopy })}
        </button>}
        <div className={`shrink-0 whitespace-nowrap px-1 leading-5 ${phone ? 'mr-auto text-left' : 'text-right'}`}>
          <span data-testid="plan-total" className="block text-base font-extrabold text-accent">{total} min</span>
          <span role="status" data-testid="plan-status" data-status={status} className={`block text-xs ${status === 'failed' ? 'text-red-400' : 'text-muted'}`}>
            {t(`boardRail.status.${status}`)}
          </span>
        </div>
        {status === 'failed' && shared.shared && <button type="button" data-testid="plan-retry" className="h-11 shrink-0 rounded-2xl bg-red-400 px-3 text-sm font-bold text-bg" onClick={shared.retry}>
          {t('boardRail.retry')}
        </button>}
      </> : <>
        <span className="min-w-0 flex-1 truncate text-sm font-bold" title={project.name}>{project.name}</span>
        <Stepper name={t('coaching.exercise.duration')} value={details.durationMinutes}
          onLess={() => duration(details.durationMinutes - 5)} onMore={() => duration(details.durationMinutes + 5)}
          onType={value => duration(Number(value))} />
        <span className="hidden shrink-0 text-xs text-muted xl:block">{t('coaching.exercise.players')}</span>
        <Stepper name={t('coaching.exercise.players')} type="text" value={details.players} placeholder={String(boardPlayers)}
          onLess={() => playerStep(-1)} onMore={() => playerStep(1)} onType={players => setExercise({ players })} />
      </>}
      {kind === 'session' && !full && <button type="button" data-testid="plan-full" data-tip={t('boardRail.wholePlan')} data-tip-keys="plan-full"
        className={`${soft} h-11 px-3`} onClick={() => { setPop(null); setFull(true); }}>{t('boardRail.wholePlan')}</button>}
      <button type="button" data-testid="coaching-more" aria-expanded={pop === 'more'} data-tip={t('boardRail.more')} data-tip-keys={kind === 'session' ? 'plan-more' : undefined} onClick={() => toggle('more')}
        className={`${soft} h-11 px-3 ${pop === 'more' ? 'ring-2 ring-inset ring-accent' : ''}`}>{t('boardRail.more')}</button>
      {kind === 'exercise' && <button type="button" data-testid="rail-add-plan" className={primary} onClick={() => add(project)}>+ {t('boardRail.addToPlan')}</button>}
      {pdfButton}
      </fieldset>
      {!full && <UndoRedo className={`${soft} h-11 min-w-11 shrink-0 text-lg disabled:opacity-40`} />}
      {!full && <CloseButton aria-label={t('boardRail.close')} onClick={onClose} />}

      {full && (phone ? ownSheet : sheetHost) && <PlanSheet host={(phone ? ownSheet : sheetHost)!} name={planName} plan={{ ...DEFAULT_SESSION_PLAN_DETAILS, ...plan }}
        subtitle={[dayDate.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
          span(0, total), plan.venue].filter(Boolean).join(' · ')}
        times={items.map((_, index) => plan.startTime ? clock(items.slice(0, index).reduce((sum, item) => sum + item.durationMinutes, 0)) : '')}
        squad={squad} presets={positionGroups} save={patch => void save(patch)} actions={actions}
        note={(index, notes) => editItem(index, { notes })} onPrint={() => void exportPdf()} onBack={() => phone ? onClose() : setFull(false)}
        // One way back at a time: a panel or a sheet on a phone brings its own.
        hideBack={phone && pop !== null} onHead={phone ? () => toggle('date') : undefined} />}

      {printing && <SessionPdfDialog request={printing} onClose={() => setPrinting(undefined)} />}

      {removed && kind === 'session' && <div role="status" className="absolute bottom-full left-1/2 z-40 mb-2 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-text py-1.5 pl-4 pr-1.5 text-sm font-semibold text-bg">
        <span className="whitespace-nowrap">{t('boardRail.removed', { name: removed.item.name })}</span>
        <button type="button" className="h-11 rounded-xl bg-surface px-3 text-accent" onClick={restore}>{t('boardRail.undo')}</button>
      </div>}

      {moved && moved.to === date && !removed && <div role="status" data-testid="plan-moved" className="absolute bottom-full left-1/2 z-40 mb-2 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-text py-1.5 pl-4 pr-1.5 text-sm font-semibold text-bg">
        <span className="whitespace-nowrap">{t('boardRail.movedTo', { date: shortDay(moved.to) })}</span>
        <button type="button" className="h-11 rounded-xl bg-surface px-3 text-accent" onClick={() => { setMoved(undefined); shared.pickDate(moved.from); }}>{t('boardRail.undo')}</button>
      </div>}

      {kind === 'session' && pop === 'date' && <Popover side="left" wide phone={phone} title={t('boardRail.nameAndDate')} onClose={() => setPop(null)}>
        <div className={`grid gap-3 ${phone ? 'grid-cols-1' : 'grid-cols-2'}`}>
          <div className="flex min-w-0 flex-col gap-2">
            <PlanName name={planName} onCommit={setName} />
            <p data-testid="plan-day" className="text-sm font-bold first-letter:uppercase">
              {dayDate.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {([['today', 0], ['tomorrow', 1], ['inAWeek', 7]] as const).map(([key, days]) => (
                <button key={key} type="button" className={chip(date === after(days))} aria-pressed={date === after(days)} onClick={() => setDay(after(days))}>
                  {t(`boardRail.${key}`)}
                </button>
              ))}
            </div>
            {clash && <div role="alert" data-testid="plan-clash" className="flex flex-col gap-2 rounded-2xl border border-accent/60 p-2.5">
              <p className="text-sm font-semibold">{t('boardRail.dayTaken', { date: shortDay(clash) })}</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" className={chip(true)} onClick={() => { shared.pickDate(clash); setClash(undefined); }}>{t('boardRail.openOther')}</button>
                <button type="button" className={chip(false)} onClick={() => setClash(undefined)}>{t('boardRail.keepDay', { date: shortDay(date) })}</button>
              </div>
            </div>}
            <div className="grid grid-cols-2 gap-2">
              <Field type="time" label={t('coaching.session.startTime')} value={plan.startTime} onChange={startTime => save({ startTime })} />
              <Field label={t('coaching.session.venue')} value={plan.venue} onChange={venue => save({ venue })} />
            </div>
            <Field label={t('coaching.session.microcycleDay')} value={plan.microcycleDay} onChange={microcycleDay => save({ microcycleDay })} />
            <button type="button" data-testid="plan-new" className={`${soft} min-h-11 self-start px-3`} onClick={createPlan}>+ {t('projects.strip.newOf.session')}</button>
          </div>
          <div className="min-w-0">
            <PlanCalendar value={date} today={now} planned={planned} onPick={setDay} />
            <p className="mt-1 text-xs text-muted">{t(planned.size ? 'boardRail.dateDots' : 'boardRail.dateAuto')}</p>
          </div>
        </div>
      </Popover>}

      {kind === 'session' && pop === 'item' && current >= 0 && <Popover side="center" phone={phone} title={`${current + 1}. ${items[current].name}`} onClose={() => setPop(null)}>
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

      {kind === 'session' && pop === 'add' && panelHost && <SidePanel host={panelHost} title={t('boardRail.addExercise')} keys="⇧ E" layout={layout} onClose={() => setPop(null)}>
        <AddExercisePanel sources={library} folders={folders} openId={project.id} onAdd={add}
          onThisBoard={phone && project.projectType !== 'session' ? () => add(project) : undefined}
          onDrawNew={phone && onDrawNew ? () => {
            // The new board is no plan: the shared plan of this day is the way back.
            const owner = useAuthStore.getState().user?.id;
            if (owner) claimSharedPlan(owner);
            useSharedPlanStore.setState({ picked: { date, on: toDateValue(now) } });
            onDrawNew();
          } : undefined}
          counts={items.reduce((map, item) => map.set(item.projectId ?? '', (map.get(item.projectId ?? '') ?? 0) + 1), new Map<string, number>())} />
      </SidePanel>}

      {kind === 'session' && pop === 'more' && panelHost && <SidePanel host={panelHost} title={t('boardRail.moreTraining')} keys="⇧ I" layout={layout} onClose={() => setPop(null)}>
        <PlanMore plan={plan} staff={coachStaff} save={patch => save(patch)}
          note={`${planName} · ${t(shared.shared ? 'boardRail.sharedNote' : 'boardRail.projectNote')}`} />
      </SidePanel>}

      {kind === 'exercise' && pop === 'more' && panelHost && <SidePanel host={panelHost} title={t('boardRail.more')} keys="⇧ I" layout={layout} onClose={() => setPop(null)}>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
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
        </div>
      </SidePanel>}
    </section>
  );
  if (!phone) return bar;
  return (
    <div data-testid="plan-phone" className="fixed inset-0 z-[150] flex flex-col bg-bg">
      <div ref={setOwnSheet} className="relative min-h-0 flex-1" />
      {bar}
    </div>
  );
}
