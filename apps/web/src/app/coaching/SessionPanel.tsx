/**
 * The open training session beside the pitch: the plan, one click shows an exercise on the pitch.
 * On an upright tablet it stands under the pitch, on a phone it is the screen.
 */

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  createDocument, planFileName, takeDateFromName, DEFAULT_EXERCISE_DETAILS, DEFAULT_SESSION_PLAN_DETAILS,
  type BoardDocument, type SessionExerciseItem,
} from '@tmc/core';
import { CloseButton, ProjectPreview, useTranslation, useLayer, isDialogOpen } from '@tmc/ui';
import { createProject } from '../../lib/supabase';
import { useBoardStore } from '../../store';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import { usePlaybackStore } from '../../store/usePlaybackStore';
import { claimSharedPlan, mergePlans, useSharedPlanStore } from '../../store/sharedPlan';
import { toDateValue } from './useSharedPlan';
import { currentBoard, usePlan } from './usePlan';
import { keepStaffTasks } from './staffTasks';
import { Field, pdfFilename } from './CoachingWorkspace';
import { PlanCalendar } from './PlanCalendar';
import { AddExercisePanel } from './AddExercisePanel';
import { PlanMore } from './PlanMore';
import { PlanSheet } from './PlanSheet';
import { PlanGroups, PlanLoad, PlanStaffTable } from './PlanSections';
import { Thumb } from './PlanThumb';
import { itemKey } from './planKeys';
import { SessionPdfDialog, type SessionPrintRequest } from './SessionPdfDialog';
import { SessionLinkView } from './SessionLinkView';
import { libraryCode, type SessionSource } from '../../lib/sharedSessions';
import { Stepper, soft, chip, input } from './planUi';
import type { CoachingData } from './RailCoaching';

type Props = CoachingData & {
  onClose: () => void;
  onLimit: () => void;
  /** A new board to be drawn and put into the open session. */
  onDrawNew?: () => void;
  onSignIn: () => void;
  /** The list of all public links, in the account. */
  onAllLinks: () => void;
  /** Show "name and date" right away, e.g. after "add to the plan". */
  askName?: boolean;
  layout: 'wide' | 'portrait' | 'phone';
  /** Settings, 2.5D or the settings of an element stand where the plan was. */
  hidden: boolean;
  /** A panel on the left is open: a narrow laptop folds the plan. */
  leftOpen: boolean;
  /** Over the pitch: the whole plan, the preview of a copy and the messages. */
  sheetHost: HTMLElement | null;
  /** Where the panel goes. */
  panelHost: HTMLElement | null;
};

type View = 'list' | 'date' | 'add' | 'more' | 'link';

const FOLD_KEY = 'tmc-session-fold';
const HINT_KEY = 'tmc-session-library-hint';

/** What the board of a session looks like before anybody draws on it. */
const signature = (board: BoardDocument) => board.steps.length + JSON.stringify((board.steps[0]?.elements ?? []).map(element =>
  [element.type, 'team' in element ? element.team : '', 'number' in element ? element.number : '',
    'position' in element ? [Math.round(element.position.x), Math.round(element.position.y)] : '']).sort());
const EMPTY_SIGNATURE = signature(createDocument(''));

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

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const BIN = 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5';

export function SessionPanel({ project, projects, update, rename, createPlan, saveStatus, onClose, onLimit, onDrawNew,
  askName, panelHost, sheetHost, folders, layout, hidden, leftOpen, openBoard, onSignIn, onAllLinks }: Props) {
  const { t, language } = useTranslation();
  const session = useUIStore(s => s.session) ?? { id: null, item: null };
  const setSession = useUIStore(s => s.setSession);
  const { shared, plan, planName, items, date, save, add, editItem } = usePlan(project, update, onLimit, session.id);
  const total = items.reduce((sum, item) => sum + item.durationMinutes, 0);
  const [now] = useState(() => new Date());
  const phone = layout === 'phone';
  // A phone lying down has the list and the chosen exercise side by side.
  const lying = phone && window.innerWidth > window.innerHeight;
  const pitchId = useBoardStore(s => s.cloudProjectId) ?? 'local-current-project';
  // The thumbnail of the board on the pitch follows what is drawn there.
  useBoardStore(s => s.elements);
  const boardType = useBoardStore(s => s.document.projectType);
  const readOnly = shared.shared && shared.readOnly;
  const loading = shared.shared && !shared.ready;

  // The plan of the day becomes the open session once it has a project, so that it is followed by id.
  useEffect(() => {
    const own = boardType === 'session' && pitchId !== 'local-current-project' && project.id === pitchId;
    if (!session.id && (own || (shared.shared && shared.ready && shared.id))) setSession({ id: own ? pitchId : shared.id });
  }, [session.id, boardType, pitchId, project.id, shared.shared, shared.ready, shared.id, setSession]);

  useEffect(() => {
    if (shared.lost) setSession({ id: null, item: null });
  }, [shared.lost, setSession]);
  // Another club squad has its own session of the day.
  const squadBefore = useRef(shared.squad);
  useEffect(() => {
    if (squadBefore.current === shared.squad) return;
    squadBefore.current = shared.squad;
    setSession({ id: null, item: null });
  }, [shared.squad, setSession]);

  const [view, setView] = useState<View>('list');
  useEffect(() => { if (askName) setView('date'); }, [askName]);
  const [detail, setDetail] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [stored, setStored] = useState(() => localStorage.getItem(FOLD_KEY) === '1');
  const [peek, setPeek] = useState(false);
  useEffect(() => { if (!leftOpen) setPeek(false); }, [leftOpen]);
  const folded = layout === 'wide' && view === 'list' && (stored || (leftOpen && !peek && window.innerWidth < 1400));
  const fold = (next: boolean) => {
    setStored(next);
    setPeek(!next);
    localStorage.setItem(FOLD_KEY, next ? '1' : '0');
  };

  // A picked day that has a plan already, and the last move, so it can be taken back.
  const [clash, setClash] = useState<string>();
  const [moved, setMoved] = useState<{ from: string; to: string }>();
  useEffect(() => { if (view !== 'date') setClash(undefined); }, [view]);
  useEffect(() => {
    if (!moved) return;
    const timer = setTimeout(() => setMoved(undefined), 6000);
    return () => clearTimeout(timer);
  }, [moved]);
  const [removed, setRemoved] = useState<{ item: SessionExerciseItem; index: number; tasks: string[] }>();
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(undefined), 10_000);
    return () => clearTimeout(timer);
  }, [removed]);

  const sourceOf = (item: SessionExerciseItem) => projects.find(candidate => candidate.id === item.projectId);
  // Whether the exercise itself can be put on the pitch; without it the session has its copy.
  const available = (item: SessionExerciseItem) => item.projectId === pitchId
    || (shared.shared && navigator.onLine && Boolean(sourceOf(item)));
  const chosen = items.find(item => item.id === session.item);
  // Never a marked row beside another exercise on the pitch.
  const selected = phone ? chosen
    : chosen && (!available(chosen) || chosen.projectId === pitchId) ? chosen : items.find(item => item.projectId === pitchId);

  // One load at a time, and the last click wins.
  const wanted = useRef<string | null>(null);
  const busy = useRef(false);
  const open = useRef(openBoard);
  open.current = openBoard;
  const load = async (projectId: string) => {
    wanted.current = projectId;
    if (busy.current) return true;
    busy.current = true;
    let done = true;
    while (wanted.current) {
      const next = wanted.current;
      wanted.current = null;
      done = await open.current(next);
    }
    busy.current = false;
    return done;
  };
  // Choosing a row folds the one above, so the rows move under the pointer.
  const picked = useRef<{ id: string; at: number }>({ id: '', at: 0 });
  const secondClick = (event: MouseEvent) => {
    if (event.detail < 2 || Date.now() - picked.current.at > 500) return;
    // It is the second half of a double click: rename what was chosen, never press what moved there.
    event.preventDefault();
    event.stopPropagation();
    if (!readOnly) setRenaming(picked.current.id);
  };
  const select = (item: SessionExerciseItem) => {
    picked.current = { id: item.id, at: Date.now() };
    setSession({ item: item.id });
    if (phone) return setDetail(true);
    useBoardStore.getState().clearSelection();
    if (item.projectId && available(item) && item.projectId !== useBoardStore.getState().cloudProjectId) void load(item.projectId);
    else if (busy.current) wanted.current = null;
  };

  // Opened from a list: the first exercise goes on the pitch.
  useEffect(() => {
    if (!session.show || loading || !session.id) return;
    setSession({ show: false });
    if (items[0] && !phone) select(items[0]);
  });

  const move = (index: number, by: number) => {
    const next = [...items];
    next.splice(index + by, 0, ...next.splice(index, 1));
    save({ exercises: next });
  };
  const remove = (index: number) => {
    if (readOnly) return;
    const item = items[index];
    const rest = items.filter((_, i) => i !== index);
    setRemoved({ item, index, tasks: (plan.staffAssignments ?? []).map(row => row.exerciseResponsibilities[index] ?? '') });
    if (!save({ exercises: rest })) return;
    setDetail(false);
    if (selected?.id !== item.id) return;
    const next = rest[Math.min(index, rest.length - 1)];
    if (next) select(next);
    else setSession({ item: null });
    if (phone) setDetail(false);
  };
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
    if (!phone) select(removed.item);
  };
  const actions = {
    move: (index: number, by: number) => { if (!readOnly) move(index, by); },
    minutes: (index: number, by: number) => { if (!readOnly) editItem(index, { durationMinutes: Math.max(1, items[index].durationMinutes + by) }); },
    remove,
  };

  // A key meant for the board must not reach a row that still has the focus: Delete would take the exercise.
  useEffect(() => {
    const release = () => {
      const focused = document.activeElement as HTMLElement | null;
      if (focused?.closest('[data-plan-entry]')) focused.blur();
    };
    const onPointer = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.('[data-session]')) release();
    };
    window.addEventListener('pointerdown', onPointer, true);
    const unsubscribe = useBoardStore.subscribe((state, before) => {
      if (state.selectedIds !== before.selectedIds && state.selectedIds.length) release();
    });
    return () => {
      window.removeEventListener('pointerdown', onPointer, true);
      unsubscribe();
    };
  }, []);

  // The first change to an exercise of the session: it changes in the library too.
  const inPlan = useRef<SessionExerciseItem[]>(items);
  inPlan.current = items;
  useEffect(() => useBoardStore.subscribe((state, before) => {
    if (state.changeSeq === before.changeSeq || state.cloudProjectId !== before.cloudProjectId) return;
    if (!inPlan.current.some(item => item.projectId === state.cloudProjectId) || localStorage.getItem(HINT_KEY)) return;
    localStorage.setItem(HINT_KEY, '1');
    useUIStore.getState().showToast(t('session.changesLibrary'), 6000, 'info');
  }), [t]);

  // Back and Escape, one step a press: a view of the panel, then the session.
  const editing = phone && Boolean(session.editing);
  useLayer(!hidden, onClose, { escape: true });
  useLayer(view !== 'list' && !hidden, () => setView('list'), { escape: true });
  useLayer(phone && detail && !editing, () => setDetail(false), { escape: true });
  useLayer(editing, () => setSession({ editing: false }));
  const planFull = useUIStore(s => s.planFull);
  const full = planFull && !phone;
  const setFull = useUIStore(s => s.setPlanFull);
  useLayer(full, () => setFull(false), { escape: true });
  // Nothing stays selected under the plan, so Escape goes straight back to the board.
  useEffect(() => { if (full) useBoardStore.getState().clearSelection(); }, [full]);

  // Shift+W "name and date", Shift+E "add exercise", Shift+I "more", Shift+F the whole session.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || isDialogOpen()) return;
      const keys: Record<string, View> = { KeyW: 'date', KeyE: 'add', KeyI: 'more' };
      const next = keys[event.code];
      if (!next && event.code !== 'KeyF') return;
      if ((event.target as HTMLElement).closest?.('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!next) {
        const ui = useUIStore.getState();
        setView('list');
        ui.setPlanFull(!ui.planFull);
        return;
      }
      setView(current => current === next ? 'list' : next);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const [printing, setPrinting] = useState<SessionPrintRequest>();
  const exportPdf = () => setPrinting({ name: planName, details: { ...plan, date }, projects,
    filename: planFileName(pdfFilename(planName, 'session'), date) });
  // Shift+Cmd+P: the PDF of the session, not of the board.
  const pdfRef = useRef(exportPdf);
  pdfRef.current = exportPdf;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'KeyP' || !event.shiftKey || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      if (!event.repeat) pdfRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // From the command palette and the phone menu. The shared plan is added to only once it is loaded.
  const asked = useUIStore(s => s.planAsk);
  useEffect(() => {
    if (!asked || loading) return;
    useUIStore.setState({ planAsk: null });
    let source = project;
    // Back from drawing a board for the plan: it goes in, once.
    if (asked === 'return') {
      if (!items.some(item => item.projectId === project.id)) add(project);
      return;
    }
    if (asked === 'graphic') {
      const graphic = useUIStore.getState().planSource;
      useUIStore.setState({ planSource: null });
      if (!graphic) return;
      source = graphic;
    } else if (asked !== 'board') return setView(asked);
    // The first exercise of a day: say which day it is.
    add(source, items.length ? undefined : () => setView('date'));
  });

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
  const before = (index: number) => items.slice(0, index).reduce((sum, item) => sum + item.durationMinutes, 0);
  const startOf = (index: number) => plan.startTime ? clock(before(index)) : '';
  const span = plan.startTime ? `${clock(0)}–${clock(total)}` : '';
  const planned = shared.shared ? shared.planned : new Set(projects.filter(item => item.id !== project.id && item.projectType === 'session')
    .map(item => item.sessionPlanDetails?.date ?? item.document?.sessionPlanDetails?.date ?? ''));
  // The open board is shown with what is on the pitch now.
  const library = [{ ...project, document: currentBoard(), thumbnailUrl: undefined },
    ...projects.filter(item => item.id !== project.id && (item.projectType === 'exercise' || item.exerciseDetails))]
    .filter(item => item.projectType !== 'session');
  const signedIn = useAuthStore(s => s.isAuthenticated);
  const stepDuration = useUIStore(s => s.stepDuration);
  const coachStaff = useUIStore(s => s.coachingProfile.staff);
  const coachSquad = useUIStore(s => s.coachingProfile.squad);
  const boardSquad = useBoardStore(s => s.document.squad);
  const squad = coachSquad?.length ? coachSquad : boardSquad ?? [];
  const positionGroups = useUIStore(s => s.coachingProfile.positionGroups) ?? [];

  // Plans that boards kept for themselves stay there; the coach can copy one over.
  const legacy = shared.shared && project.sessionPlanDetails && boardType !== 'session'
    ? mergePlans(plan, { ...DEFAULT_SESSION_PLAN_DETAILS, ...project.sessionPlanDetails }) : plan;
  const toCopy = legacy.exercises.length - items.length;
  // What was drawn on the board of the session itself stays one click away.
  const sessionBoard = session.id === pitchId ? currentBoard() : projects.find(item => item.id === session.id)?.document;
  const ownDrawing = shared.shared && sessionBoard && signature(sessionBoard) !== EMPTY_SIGNATURE;

  const boardOf = (item: SessionExerciseItem) => item.projectId === pitchId ? currentBoard() : sourceOf(item)?.document ?? item.previewDocument;
  const canPlay = (item: SessionExerciseItem) => (boardOf(item)?.steps.length ?? 0) > 1;

  const linkId = shared.shared ? shared.id : project.id;
  const linkSource = (): SessionSource => ({
    date, time: plan.startTime, venue: plan.venue, stepDuration,
    items: items.map(item => {
      const board = boardOf(item);
      return {
        name: item.name, minutes: item.durationMinutes, note: item.notes, projectId: item.projectId, board,
        code: libraryCode(item.projectId ?? '', board, sourceOf(item)?.document, item.previewDocument),
      };
    }),
  });

  const saveCopy = async (item: SessionExerciseItem) => {
    if (!item.previewDocument) return;
    const document = { ...structuredClone(item.previewDocument), name: item.name, projectType: 'exercise' as const };
    // The copy of a drill of our library stays one: its drawing never goes into a public link.
    const code = libraryCode(item.projectId ?? '', document);
    if (code) document.exerciseDetails = { ...DEFAULT_EXERCISE_DETAILS, ...document.exerciseDetails, sourceDrillCode: code };
    const created = await createProject({ name: item.name, description: null, document }).catch(() => null);
    if (!created) return useUIStore.getState().showSaveFailureToast();
    useBoardStore.setState(state => ({ cloudProjects: [created, ...state.cloudProjects] }));
    editItem(items.findIndex(other => other.id === item.id), { projectId: created.id });
  };

  const editDrawing = async (item: SessionExerciseItem, play: boolean) => {
    if (!item.projectId || !(await load(item.projectId))) return;
    setSession({ editing: true });
    if (play) usePlaybackStore.getState().setShowOpen(true);
  };

  const hasBoard = useBoardStore(s => s.elements.length > 0);
  const drawNew = onDrawNew ? () => {
    // The new board is no session: the shared plan of this day is the way back.
    const owner = useAuthStore.getState().user?.id;
    if (owner) claimSharedPlan(owner);
    useSharedPlanStore.setState({ picked: { date, on: toDateValue(now) } });
    onDrawNew();
  } : undefined;

  const stepper = (item: SessionExerciseItem, index: number) => (
    <Stepper className="mr-auto !bg-surface" suffix="min" name={t('projects.session.itemDuration')} value={item.durationMinutes}
      onLess={() => actions.minutes(index, -5)} onMore={() => actions.minutes(index, 5)}
      onType={value => editItem(index, { durationMinutes: Math.max(1, Number(value) || 1) })} />
  );
  const order = (index: number) => <>
    <button type="button" className={`${soft} h-11 w-11 bg-surface`} disabled={!index} aria-label={t('boardRail.earlier')} onClick={() => actions.move(index, -1)}>↑</button>
    <button type="button" className={`${soft} h-11 w-11 bg-surface`} disabled={index === items.length - 1} aria-label={t('boardRail.later')} onClick={() => actions.move(index, 1)}>↓</button>
  </>;
  const note = (item: SessionExerciseItem, index: number) => (
    <textarea rows={2} aria-label={t('projects.session.notes')} placeholder={t('projects.session.notes')} value={item.notes ?? ''}
      readOnly={readOnly} onChange={event => editItem(index, { notes: event.target.value })}
      className="w-full shrink-0 resize-none rounded-2xl border border-border bg-bg px-3 py-2 text-sm" />
  );
  const del = (index: number) => !readOnly && (
    <button type="button" data-testid="plan-remove" onClick={() => remove(index)}
      className="flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-[#d98088] text-sm font-semibold text-[#b4232f] dark:border-[#a34b55] dark:text-[#ff9a9a]">
      <Icon d={BIN} />{t('session.remove')}
    </button>
  );
  const gone = (item: SessionExerciseItem) => !loading && !available(item) && (
    <div className="flex flex-col gap-2 text-sm text-muted">
      <p>{t(sourceOf(item) && offline ? 'session.offlinePreview' : 'session.gone')}</p>
      {shared.shared && !sourceOf(item) && item.previewDocument && !readOnly && !offline && (
        <button type="button" className={`${soft} min-h-11 bg-surface`} onClick={() => void saveCopy(item)}>{t('session.saveCopy')}</button>
      )}
    </div>
  );
  const edit = (item: SessionExerciseItem, index: number) => (
    <div data-testid="plan-item-edit" className="flex min-h-0 flex-col gap-2 px-2.5 pb-2.5 pt-1">
      {gone(item)}
      {!readOnly && <div className="flex items-center gap-2">{stepper(item, index)}{order(index)}</div>}
      {note(item, index)}
      {del(index)}
    </div>
  );

  const row = (item: SessionExerciseItem, index: number, on: boolean) => {
    const board = boardOf(item);
    const number = <span className={`w-5 shrink-0 text-center font-bold ${on ? 'text-accent' : 'text-muted'}`}>{index + 1}</span>;
    const picture = <Thumb item={board ? { ...item, previewDocument: board } : item} />;
    if (renaming === item.id) {
      return (
        <div className="flex min-h-[60px] items-center gap-3 px-1.5 py-1">
          {number}{picture}
          <input autoFocus aria-label={t('coaching.exercise.nameLabel')} className={input + ' flex-1'} value={item.name}
            onChange={event => editItem(index, { name: event.target.value })} onBlur={() => setRenaming(null)}
            onKeyDown={event => { if (event.key === 'Enter' || event.key === 'Escape') { event.stopPropagation(); setRenaming(null); } }} />
        </div>
      );
    }
    return (
      <button type="button" data-testid="plan-item" data-minutes={item.durationMinutes} data-plan-entry aria-current={on}
        aria-label={`${index + 1}. ${item.name}, ${item.durationMinutes} min`}
        onKeyDown={event => itemKey(event, index, items.length, actions, true)}
        onClick={() => select(item)}
        className={`flex w-full items-center gap-3 rounded-2xl px-1.5 py-1 text-left ${phone && !lying ? 'min-h-[72px]' : 'min-h-[60px]'}`}>
        {number}{picture}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[15px] font-semibold leading-5" onDoubleClick={() => { if (!readOnly && !phone) setRenaming(item.id); }}>{item.name}</span>
          {startOf(index) && <span className="block text-[13px] text-muted">{startOf(index)}</span>}
        </span>
        <span className="whitespace-nowrap font-bold">{item.durationMinutes} min</span>
      </button>
    );
  };

  const addButton = !readOnly && (
    <button type="button" data-testid="plan-add" data-tip={t('boardRail.addExercise')} data-tip-keys="plan-add" onClick={() => setView('add')}
      className="min-h-12 w-full shrink-0 rounded-2xl border-2 border-dashed border-accent/60 text-sm font-semibold text-accent">+ {t('boardRail.addExercise')}</button>
  );
  const list = (inline: boolean) => (
    <ol data-plan-list onClickCapture={phone ? undefined : secondClick} className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-2.5 pb-2">
      {ownDrawing && (
        <li className="shrink-0">
          <button type="button" data-testid="plan-board-row" aria-current={pitchId === session.id}
            onClick={() => { setSession({ item: null }); if (session.id) void load(session.id).then(ok => { if (ok && phone) setSession({ editing: true }); }); }}
            className={`${soft} min-h-11 w-full border-2 ${pitchId === session.id ? 'border-accent' : 'border-transparent'}`}>{t('session.boardRow')}</button>
        </li>
      )}
      {items.map((item, index) => {
        const on = selected?.id === item.id;
        return (
          <li key={item.id} data-testid="plan-row" className={`shrink-0 rounded-2xl border-2 ${on && !phone ? 'border-accent bg-surface2' : phone ? 'border-transparent bg-surface' : 'border-transparent'}`}>
            {row(item, index, on && !phone)}
            {inline && on && edit(item, index)}
          </li>
        );
      })}
      <li className="shrink-0">{addButton}</li>
    </ol>
  );

  const empty = items.length === 0 && !loading && (
    <div data-testid="session-empty" className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto px-4 py-3 text-center">
      <h3 className="text-base font-bold">{t('session.emptyTitle')}</h3>
      <p className="text-sm text-muted">{t('session.emptyText')}</p>
      {!readOnly && <>
        <button type="button" data-testid="plan-add" onClick={() => setView('add')} className="min-h-[52px] shrink-0 rounded-2xl bg-accent px-4 text-sm font-bold text-bg">+ {t('boardRail.addExercise')}</button>
        {hasBoard && project.projectType !== 'session' && <button type="button" data-testid="plan-this-board-empty" className={`${soft} min-h-11`} onClick={() => add(project)}>{t('session.addBoard')}</button>}
        {drawNew && <button type="button" data-testid="plan-draw-new-empty" className={`${soft} min-h-11`} onClick={drawNew}>{t('phoneBar.drawNew')}</button>}
      </>}
      {ownDrawing && <button type="button" className={`${soft} min-h-11`} onClick={() => { if (session.id) void load(session.id); }}>{t('session.boardRow')}</button>}
    </div>
  );

  const footButton = `${soft} flex min-h-14 flex-1 flex-col items-center justify-center gap-1 px-1 text-xs`;
  const foot = (
    <div className="flex shrink-0 gap-1.5 border-t border-border px-2.5 pb-2.5 pt-2">
      <button type="button" data-testid="coaching-more" data-tip={t('session.details')} data-tip-keys="plan-more" className={footButton} onClick={() => setView('more')}>
        <Icon d="M5 6h14M5 12h14M5 18h9" />{t('session.details')}
      </button>
      {!phone && <button type="button" data-testid="plan-full" data-tip={t('boardRail.wholePlan')} data-tip-keys="plan-full" className={footButton} onClick={() => setFull(!full)}>
        <Icon d="M4 4h5v5H4zM4 15h5v5H4zM13 6h7M13 17h7" />{t('boardRail.wholePlan')}
      </button>}
      <button type="button" data-testid="plan-link" className={footButton} onClick={() => setView('link')}>
        <Icon d="M9 15l6-6M8 11l-2 2a4 4 0 0 0 5 5l2-2M16 13l2-2a4 4 0 0 0-5-5l-2 2" />Link
      </button>
      <button type="button" data-testid="rail-pdf" aria-label={t('coaching.session.downloadPdf')} className={footButton} onClick={exportPdf}>
        <Icon d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6" />PDF
      </button>
    </div>
  );

  const head = (
    <div className="flex min-h-16 shrink-0 items-center gap-2 px-2.5 py-1">
      <button type="button" data-testid="plan-head" data-tip={t('boardRail.nameAndDate')} data-tip-keys="plan-date"
        onClick={() => setView('date')} disabled={readOnly} className="min-h-[52px] min-w-0 flex-1 rounded-2xl px-2 text-left hover:bg-surface2">
        <span className="flex items-baseline gap-2">
          <span data-testid="plan-title" className="truncate text-lg font-extrabold">{planName}</span>
          <span role="status" data-testid="plan-status" data-status={status}
            className={`shrink-0 text-xs font-semibold ${status === 'failed' ? 'text-red-400' : 'text-accent'}`}>{t(`boardRail.status.${status}`)}</span>
        </span>
        <span className="block truncate text-[13px] text-muted">
          <span data-testid="plan-date">{dayLabel}</span>{span ? `, ${span}` : ''}, <span data-testid="plan-total">{total} min</span>
        </span>
      </button>
      {layout === 'wide' && <button type="button" data-testid="plan-fold" aria-label={t('session.fold')} title={t('session.fold')} onClick={() => fold(true)}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#7f93b8] bg-[#2a3d60] text-white"><Icon d="M5 5l7 7-7 7M13 5l7 7-7 7" /></button>}
      <CloseButton data-testid="session-close" aria-label={phone ? undefined : t('boardRail.close')} back={phone ? t('common.board') : undefined} onClick={onClose} />
    </div>
  );

  const retry = status === 'failed' && shared.shared && (
    <div className="mx-2.5 mb-2 flex shrink-0 items-center gap-3 rounded-2xl bg-red-500/15 py-1 pl-3 pr-1">
      <span className="flex-1 text-sm font-bold text-red-400">{t('boardRail.status.failed')}</span>
      <button type="button" data-testid="plan-retry" className="h-11 shrink-0 rounded-xl bg-red-400 px-3 text-sm font-bold text-bg" onClick={shared.retry}>{t('boardRail.retry')}</button>
    </div>
  );

  const subTitle = view === 'link' ? t('sessionLink.title') : view === 'date' ? t('boardRail.nameAndDate') : view === 'add' ? t('boardRail.addExercise') : t('boardRail.moreTraining');
  const sub = view !== 'list' && (
    <div data-testid={view === 'date' ? 'coaching-popover' : 'coaching-panel'} role="group" aria-label={subTitle} className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-16 shrink-0 items-center gap-2 pl-4 pr-2.5">
        <h2 className="min-w-0 flex-1 truncate text-lg font-extrabold">{subTitle}</h2>
        <CloseButton back={t('boardRail.session')} aria-label={t('boardRail.close')} onClick={() => setView('list')} />
      </div>
      {view === 'date' && <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 pb-3">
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
        <div className="shrink-0">
          <PlanCalendar value={date} today={now} planned={planned} onPick={setDay} />
          <p className="mt-1 text-xs text-muted">{t(planned.size ? 'boardRail.dateDots' : 'boardRail.dateAuto')}</p>
        </div>
        <button type="button" data-testid="plan-new" className={`${soft} min-h-11 self-start px-3`} onClick={createPlan}>+ {t('projects.strip.newOf.session')}</button>
      </div>}
      {view === 'add' && <AddExercisePanel sources={library} folders={folders} openId={project.id} onAdd={source => add(source)}
        onThisBoard={phone && project.projectType !== 'session' ? () => add(project) : undefined}
        onDrawNew={phone ? drawNew : undefined}
        counts={items.reduce((map, item) => map.set(item.projectId ?? '', (map.get(item.projectId ?? '') ?? 0) + 1), new Map<string, number>())} />}
      {view === 'link' && <SessionLinkView projectId={linkId && linkId !== 'local-current-project' ? linkId : null} title={planName}
        source={linkSource()} signedIn={signedIn} readOnly={readOnly} onSignIn={onSignIn} onAllLinks={onAllLinks} />}
      {view === 'more' && (phone
        // A phone has no whole-session sheet: groups, staff and loads are here.
        ? <div className="min-h-0 flex-1 overflow-y-auto">
          <PlanMore plan={plan} staff={coachStaff} save={patch => save(patch)} note={`${planName} · ${t(shared.shared ? 'boardRail.sharedNote' : 'boardRail.projectNote')}`} />
          <PlanGroups plan={plan} squad={squad} presets={positionGroups} save={patch => void save(patch)} />
          <PlanStaffTable plan={plan} save={patch => void save(patch)} />
          <PlanLoad plan={plan} save={patch => void save(patch)} />
        </div>
        : <PlanMore plan={plan} staff={coachStaff} save={patch => save(patch)} note={`${planName} · ${t(shared.shared ? 'boardRail.sharedNote' : 'boardRail.projectNote')}`} />)}
    </div>
  );

  const phoneDetail = () => {
    const item = selected!;
    const index = items.findIndex(other => other.id === item.id);
    const board = boardOf(item);
    const picture = board && (
      <div className="pointer-events-none mx-2 aspect-[105/68] max-h-[40dvh] shrink-0 overflow-hidden rounded-xl">
        <ProjectPreview project={{ id: item.id, name: item.name, updatedAt: board.updatedAt, document: board, isCloud: false }} />
      </div>
    );
    const buttons = <div className="flex gap-2">
      {canPlay(item) && available(item) && <button type="button" data-testid="plan-play" className={`${soft} min-h-12 flex-1`} onClick={() => void editDrawing(item, true)}>▷ {t('session.play')}</button>}
      {available(item) && <button type="button" data-testid="plan-edit-drawing" className={`${soft} min-h-12 flex-1`} onClick={() => void editDrawing(item, false)}>✎ {t('session.editDrawing')}</button>}
    </div>;
    return (
      <div data-testid="session-detail" className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-16 shrink-0 items-center gap-2 pl-4 pr-2.5">
          <span className="flex-1 font-bold">{t('session.position', { number: index + 1, total: items.length })}</span>
          <CloseButton back={t('boardRail.session')} aria-label={t('boardRail.close')} onClick={() => setDetail(false)} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-3">
          {picture}
          <div className="flex flex-1 flex-col gap-3 px-3">
            <h3 className="text-xl font-bold">{item.name}</h3>
            {gone(item)}
            {!readOnly && <div className="flex items-center gap-2">{stepper(item, index)}{order(index)}</div>}
            {note(item, index)}
            {buttons}
            <div className="mt-auto">{del(index)}</div>
          </div>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border bg-surface p-3">
          <button type="button" className={`${soft} min-h-14`} disabled={!index} onClick={() => select(items[index - 1])}>‹ {t('session.previous')}</button>
          <button type="button" className={`${soft} min-h-14`} disabled={index === items.length - 1} onClick={() => select(items[index + 1])}>{t('session.next')} ›</button>
        </div>
      </div>
    );
  };

  const lyingChosen = lying ? selected ?? items[0] : undefined;
  const lyingPane = lyingChosen && (() => {
    const index = items.findIndex(other => other.id === lyingChosen.id);
    const board = boardOf(lyingChosen);
    return (
      <div data-testid="session-detail" className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto px-2 py-2">
        <h3 className="truncate text-base font-bold">{lyingChosen.name}</h3>
        {board && <div className="pointer-events-none h-24 shrink-0 overflow-hidden rounded-xl">
          <ProjectPreview project={{ id: lyingChosen.id, name: lyingChosen.name, updatedAt: board.updatedAt, document: board, isCloud: false }} />
        </div>}
        {available(lyingChosen) && <div className="flex gap-2">
          {canPlay(lyingChosen) && <button type="button" className={`${soft} min-h-11 flex-1`} onClick={() => void editDrawing(lyingChosen, true)}>▷ {t('session.play')}</button>}
          <button type="button" data-testid="plan-edit-drawing" className={`${soft} min-h-11 flex-1`} onClick={() => void editDrawing(lyingChosen, false)}>✎ {t('session.editDrawing')}</button>
        </div>}
        {edit(lyingChosen, index)}
      </div>
    );
  })();

  const frame = {
    wide: `my-2 mr-2 shrink-0 rounded-3xl border ${folded ? 'w-[76px] items-center' : 'w-[360px] [@media(pointer:fine)]:w-[400px]'}`,
    portrait: 'mx-2 mb-2 h-[460px] shrink-0 rounded-3xl border',
    phone: 'fixed inset-0 z-[150] bg-bg pb-[env(safe-area-inset-bottom)]',
  }[layout];

  const body = folded ? (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2 overflow-y-auto py-2">
      <CloseButton aria-label={t('boardRail.close')} onClick={onClose} />
      <button type="button" data-testid="plan-unfold" aria-label={t('session.unfold')} title={t('session.unfold')} onClick={() => fold(false)}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#7f93b8] bg-[#2a3d60] text-white"><Icon d="M19 5l-7 7 7 7M11 5l-7 7 7 7" /></button>
      <div data-plan-list className="flex w-full flex-col items-center gap-2">
        {items.map((item, index) => (
          <button key={item.id} type="button" data-testid="plan-item" data-plan-entry data-minutes={item.durationMinutes} aria-current={selected?.id === item.id}
            aria-label={`${index + 1}. ${item.name}, ${item.durationMinutes} min`} title={item.name}
            onKeyDown={event => itemKey(event, index, items.length, actions, true)} onClick={() => select(item)}
            className={`${soft} flex h-[60px] w-[60px] flex-col items-center justify-center border-2 ${selected?.id === item.id ? 'border-accent text-accent' : 'border-transparent'}`}>
            <b className="text-lg">{index + 1}</b><span className="text-[11px] font-medium text-muted">{item.durationMinutes} min</span>
          </button>
        ))}
      </div>
      {!readOnly && <button type="button" data-testid="plan-add" aria-label={t('boardRail.addExercise')} onClick={() => { fold(false); setView('add'); }}
        className="h-[60px] w-[60px] shrink-0 rounded-2xl border-2 border-dashed border-accent/60 text-2xl text-accent">+</button>}
    </div>
  ) : sub ? sub : phone && !lying && detail && selected ? phoneDetail() : <>
    {head}
    {retry}
    <fieldset disabled={loading} className="contents">
      {toCopy > 0 && !readOnly && <button type="button" data-testid="plan-copy-board" className={`${soft} mx-2.5 mb-2 min-h-11`} onClick={() => save(legacy)}>
        {t('boardRail.fromBoard', { count: toCopy })}
      </button>}
      {empty || (layout === 'portrait'
        ? <div className="grid min-h-0 flex-1 grid-cols-2 gap-1">
          <div className="flex min-h-0 flex-col">{list(false)}</div>
          <div className="min-h-0 overflow-y-auto">{selected && edit(selected, items.indexOf(selected))}</div>
        </div>
        : lying ? <div className="flex min-h-0 flex-1">
          <div className="flex min-h-0 w-[330px] shrink-0 flex-col border-r border-border">{list(false)}</div>
          {lyingPane}
        </div>
        : list(!phone))}
      {phone && !lying && items.length > 0 && <p className="shrink-0 px-4 pb-2 text-sm text-muted">{t('session.tapHint')}</p>}
      {foot}
    </fieldset>
  </>;

  const message = 'pointer-events-auto flex items-center gap-3 rounded-2xl bg-text py-1.5 pl-4 pr-1.5 text-sm font-semibold text-bg shadow-2xl';
  const messageAction = 'h-11 shrink-0 rounded-xl bg-surface px-3 text-accent';
  const messages = (removed || (moved && moved.to === date)) && createPortal(
    <div className="pointer-events-none fixed inset-x-2 bottom-24 z-[230] flex justify-center">
      {removed ? <div role="status" data-testid="plan-removed" className={message}>
        <span>{t('session.removed', { name: removed.item.name })}<span className="block text-xs font-medium opacity-70">{t('session.staysInLibrary')}</span></span>
        <button type="button" className={messageAction} onClick={restore}>{t('boardRail.undo')}</button>
      </div> : <div role="status" data-testid="plan-moved" className={message}>
        <span>{t('boardRail.movedTo', { date: shortDay(moved!.to) })}</span>
        <button type="button" className={messageAction} onClick={() => { setMoved(undefined); shared.pickDate(moved!.from); }}>{t('boardRail.undo')}</button>
      </div>}
    </div>,
    document.body,
  );

  // On the pitch: a copy to look at, when the exercise itself is not there.
  const preview = !phone && !loading && !hidden && selected && !available(selected) && selected.previewDocument;

  return (
    <>
      {!hidden && !editing && panelHost && createPortal(
        <aside data-session data-testid="rail-form-session" data-folded={folded} aria-label={t('boardRail.session')}
          className={`flex min-h-0 flex-col overflow-hidden border-border bg-surface text-text ${frame}`}>
          {body}
        </aside>,
        panelHost,
      )}
      {!hidden && editing && createPortal(
        <CloseButton data-testid="plan-back" back={t('boardRail.session')} className="!fixed right-2 top-14 z-[140]" onClick={() => setSession({ editing: false })} />,
        document.body,
      )}
      {preview && sheetHost && createPortal(
        <div data-testid="session-preview" className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-bg p-4 text-text">
          <p className="text-sm font-bold">{t(sourceOf(selected) && offline ? 'session.offlinePreview' : 'session.copy')}</p>
          <div className="pointer-events-none aspect-[105/68] max-h-full w-full max-w-4xl overflow-hidden rounded-2xl">
            <ProjectPreview project={{ id: selected.id, name: selected.name, updatedAt: preview.updatedAt, document: preview, isCloud: false }} />
          </div>
        </div>,
        sheetHost,
      )}
      {!hidden && messages}
      {!hidden && full && sheetHost && <PlanSheet host={sheetHost} name={planName} plan={{ ...DEFAULT_SESSION_PLAN_DETAILS, ...plan }}
        subtitle={[dayDate.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), span, plan.venue].filter(Boolean).join(' · ')}
        times={items.map((_, index) => startOf(index))}
        squad={squad} presets={positionGroups} save={patch => void save(patch)} actions={actions}
        note={(index, notes) => editItem(index, { notes })} onPrint={exportPdf} onBack={() => setFull(false)} />}
      {printing && <SessionPdfDialog request={printing} onClose={() => setPrinting(undefined)} />}
    </>
  );
}
