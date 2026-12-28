/** The plan the coaching views work on: the open session, the plan of the day, or the one a guest's board keeps. */
import { useRef } from 'react';
import { DEFAULT_SESSION_PLAN_DETAILS, newSessionDate, type SessionExerciseItem, type SessionPlanDetails } from '@tmc/core';
import type { ProjectItem } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import { withCurrentStepElements } from '../../store/slices/documentSlice';
import { keepStaffTasks } from './staffTasks';
import { toDateValue, useSharedPlan } from './useSharedPlan';

export function currentBoard() {
  const { document, elements, currentStepIndex } = useBoardStore.getState();
  return { ...document, currentStepIndex, steps: withCurrentStepElements(document.steps, currentStepIndex, elements) };
}

export function usePlan(project: ProjectItem, update: (patch: { sessionPlanDetails?: SessionPlanDetails }) => void,
  onLimit: () => void, sessionId: string | null = null) {
  const shared = useSharedPlan(project.projectType, onLimit, sessionId);
  const own = { ...DEFAULT_SESSION_PLAN_DETAILS, ...project.sessionPlanDetails };
  const plan = shared.shared ? shared.details : own;
  const planName = shared.shared ? shared.name : project.name;
  const items = plan.exercises ?? [];
  const sessionDefaults = useUIStore(s => s.coachingProfile.sessionDefaults);
  // An undated plan shows the date from Settings; the date is stored with the first change to the plan.
  const date = shared.shared ? shared.date : own.date || toDateValue(newSessionDate(sessionDefaults, new Date()));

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
  const addRef = useRef<(source: ProjectItem, then?: () => void) => void>(() => {});
  /** Puts a board into the plan; `then` runs once it is there. */
  const add = (source: ProjectItem, then?: () => void) => {
    // A board that is not in the cloud yet has no id the plan could follow: it
    // is saved first, so that what is written about it later reaches the PDF.
    if (source.id === 'local-current-project' && useAuthStore.getState().isAuthenticated && navigator.onLine) {
      if (saving.current) return;
      saving.current = true;
      void useBoardStore.getState().saveToCloud().finally(() => {
        saving.current = false;
        const id = useBoardStore.getState().cloudProjectId;
        // Offline or refused: it goes in as a copy of what is on the pitch.
        addRef.current({ ...source, id: id ?? `unsaved-${crypto.randomUUID()}` }, then);
      });
      return;
    }
    const details = source.exerciseDetails;
    const board = source.id === project.id || source.id.startsWith('unsaved-') ? currentBoard() : source.document;
    // A snapshot must never include its parent plan or any nested exercise previews.
    const previewDocument = board ? structuredClone({ ...board, sessionPlanDetails: undefined }) : undefined;
    const added = save({ exercises: [...items, {
      id: crypto.randomUUID(), projectId: source.id, name: source.name,
      durationMinutes: details?.durationMinutes ?? 15,
      intervalSets: details?.intervalSets, intervalWorkMinutes: details?.intervalWorkMinutes,
      intervalRestMinutes: details?.intervalRestMinutes, notes: '', previewDocument,
    }] });
    if (added) then?.();
  };
  addRef.current = add;

  const editItem = (index: number, patch: Partial<SessionExerciseItem>) =>
    save({ exercises: items.map((item, i) => i === index ? { ...item, ...patch } : item) });

  return { shared, plan, planName, items, date, save, add, editItem };
}
