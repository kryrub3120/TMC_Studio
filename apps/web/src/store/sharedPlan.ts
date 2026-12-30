/**
 * One training plan per day, shared by every board. It lives in its own cloud
 * project of type "session"; the board being edited is not touched.
 *
 * An edit is kept as a draft (also in localStorage) until the cloud has it, and
 * every write goes through the same queue as the board saves.
 */

import { create } from 'zustand';
import {
  createDocument, DEFAULT_SESSION_PLAN_DETAILS, validateBoardDocument,
  type BoardDocument, type SessionPlanDetails,
} from '@tmc/core';
import { createProject, getProject, getProjects, openSession, patchSession, updateProject, type Project } from '../lib/supabase';
import { applyPlanChanges, hasPlanChanges, planChanges } from '../lib/documentMerge';
import { same } from '../lib/squadData';
import { logger } from '../lib/logger';
import { useBoardStore } from './index';
import { useUIStore } from './useUIStore';
import { enqueueCloudWrite } from './slices/documentSlice';

export interface PlanDraft {
  /** Null until the plan's project exists. */
  id: string | null;
  name: string;
  details: SessionPlanDetails;
  /** The coach typed the name, so it replaces the one the project has. */
  renamed?: boolean;
  /** Follows the draft when it moves to another day while being saved. */
  key?: string;
  /** The saved plan this draft started from: only what differs from it is written. */
  base?: SessionPlanDetails;
  /** The club squad whose session this is; none for my own plan. */
  squad?: string | null;
}

/** A text that I and someone else both changed before mine got through. */
export interface Clash {
  projectId: string;
  field: string;
  mine: string;
  theirs: string;
}

interface Saved {
  userId: string;
  picked: { date: string; on: string } | null;
  /** Unsaved plans by `planKey`. */
  drafts: Record<string, PlanDraft>;
  /** Days whose last upload failed. */
  failed?: Record<string, boolean>;
  /** Waiting for me to choose. */
  clashes?: Clash[];
}

export const SHARED_PLAN_STORAGE_KEY = 'tmc-studio-shared-plan';
const empty = (userId: string): Saved => ({ userId, picked: null, drafts: {} });

function read(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(SHARED_PLAN_STORAGE_KEY) ?? 'null') as Saved | null;
    if (saved?.drafts) return saved;
  } catch { /* A broken entry is the same as none. */ }
  return empty('');
}

export const useSharedPlanStore = create<Saved>(read);

useSharedPlanStore.subscribe(state => {
  try {
    localStorage.setItem(SHARED_PLAN_STORAGE_KEY, JSON.stringify(state));
  } catch { /* Private mode: the draft still lives in memory. */ }
});

/** Another account on this browser must not see or upload the previous coach's plan. */
export function claimSharedPlan(userId: string) {
  if (useSharedPlanStore.getState().userId !== userId) useSharedPlanStore.setState(empty(userId), true);
}

/** The day whose plan is open: the one picked, until it is past; otherwise the automatic one. */
export function openPlanDate(picked: Saved['picked'], today: string, auto: string): string {
  return picked && (picked.date >= today || picked.on === today) ? picked.date : auto;
}

export const planDetails = (project: Project): SessionPlanDetails =>
  ({ ...DEFAULT_SESSION_PLAN_DETAILS, ...project.document.sessionPlanDetails });

/** A day has one plan in each club squad and one of my own. */
export const planKey = (date: string, squad?: string | null) => squad ? `${squad}|${date}` : date;

/** Whether a project belongs to that squad; without one, whether it is my own. */
export const inSquad = (project: Project, squad?: string | null) =>
  squad ? Boolean(project.organization_id) && project.squad_id === squad : !project.organization_id;

/** The most recently changed plan of that day (the list comes newest first). */
export function findPlan(projects: Project[], date: string, squad?: string | null): Project | undefined {
  return projects.find(project => project.document.projectType === 'session'
    && project.document.sessionPlanDetails?.date === date && inSquad(project, squad));
}

/** Adds what `extra` has and `base` lacks. Nothing in `base` is replaced. */
export function mergePlans(base: SessionPlanDetails, extra: SessionPlanDetails): SessionPlanDetails {
  const have = new Set(base.exercises.map(item => item.id));
  const merged = { ...base, exercises: [...base.exercises, ...(extra.exercises ?? []).filter(item => !have.has(item.id))] };
  for (const key of Object.keys(extra) as Array<keyof SessionPlanDetails>) {
    if (typeof extra[key] === 'string' && !merged[key]) Object.assign(merged, { [key]: extra[key] });
  }
  return merged;
}

const timers = new Map<string, ReturnType<typeof setTimeout>>();

const markFailed = (date: string, failed: boolean) =>
  useSharedPlanStore.setState(state => ({ failed: { ...state.failed, [date]: failed } }));

/** The plan as the coach saw it before this change. While it is the open board, the list is behind it. */
function shownPlan(id: string | null): SessionPlanDetails | undefined {
  const { cloudProjectId, document, cloudProjects } = useBoardStore.getState();
  if (!id) return undefined;
  if (id === cloudProjectId && document.sessionPlanDetails) return { ...DEFAULT_SESSION_PLAN_DETAILS, ...document.sessionPlanDetails };
  const listed = cloudProjects.find(project => project.id === id);
  return listed && planDetails(listed);
}

export function changePlan(date: string, draft: PlanDraft, at?: string) {
  const key = at ?? planKey(date, draft.squad);
  markFailed(key, false);
  const shown = shownPlan(draft.id);
  useSharedPlanStore.setState(state => {
    const before = state.drafts[key];
    const base = before ? before.base : shown;
    return { drafts: { ...state.drafts, [key]: { ...draft, base, key: draft.key ?? before?.key ?? crypto.randomUUID() } } };
  });
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => void flushPlan(key), 600));
}

/** Gives the plan another day that has none yet, and saves it there right away. */
export function movePlan(from: string, to: string, draft: PlanDraft, today: string, at?: string) {
  const [source, target] = [at ?? planKey(from, draft.squad), planKey(to, draft.squad)];
  clearTimeout(timers.get(source));
  useSharedPlanStore.setState(state => {
    const drafts = { ...state.drafts };
    delete drafts[source];
    const base = state.drafts[source]?.base ?? shownPlan(draft.id);
    drafts[target] = { ...draft, base, key: draft.key ?? crypto.randomUUID(), details: { ...draft.details, date: to } };
    return { drafts, picked: { date: to, on: today }, failed: { ...state.failed, [source]: false, [target]: false } };
  });
  return flushPlan(target);
}

function dropDraft(date: string, saved: PlanDraft, id: string) {
  useSharedPlanStore.setState(state => {
    const drafts = { ...state.drafts };
    // Edited while the write was in flight: keep the newer draft and remember its project.
    if (drafts[date] === saved) delete drafts[date];
    else if (drafts[date]) drafts[date] = { ...drafts[date], id, base: saved.details };
    else {
      const moved = Object.keys(drafts).find(day => drafts[day].key === saved.key);
      if (moved) drafts[moved] = { ...drafts[moved], id, base: saved.details };
    }
    return { drafts };
  });
}

function remember(project: Project) {
  useBoardStore.setState(state => ({
    cloudProjects: [project, ...state.cloudProjects.filter(item => item.id !== project.id)],
  }));
}

/** A plan of a club squad: one session a day, and only what I changed is written. */
async function saveSquadPlan(key: string, draft: PlanDraft, squad: string, projects: Project[]): Promise<string> {
  const date = draft.details.date;
  const empty = { ...DEFAULT_SESSION_PLAN_DETAILS, date };
  let target = draft.id ? projects.find(project => project.id === draft.id) : findPlan(projects, date, squad);
  if (!target) {
    // Somebody may open the same day at this moment: the database answers with one session.
    const id = await openSession(squad, date, draft.name,
      { ...createDocument(draft.name), projectType: 'session', sessionPlanDetails: empty });
    target = (id ? await getProject(id) : null) ?? undefined;
    if (!target) throw new Error('Failed to open the session');
  }
  const base = draft.id && draft.base ? draft.base : empty;
  const changes = planChanges(base, draft.details);
  // A text somebody else changed too is not overwritten: the coach chooses.
  const was = base as unknown as Record<string, unknown>;
  const now = planDetails(target) as unknown as Record<string, unknown>;
  const clashes: Clash[] = [];
  for (const [field, mine] of Object.entries(changes.set)) {
    const theirs = now[field];
    // Already saved (a draft left over from an interrupted save): nothing to send or pick.
    if (same(theirs, mine)) {
      delete changes.set[field];
      continue;
    }
    if (typeof mine !== 'string' || typeof theirs !== 'string' || !theirs) continue;
    if (theirs === (was[field] ?? '')) continue;
    clashes.push({ projectId: target.id, field, mine, theirs });
    delete changes.set[field];
  }
  if (clashes.length) {
    useSharedPlanStore.setState(state => ({ clashes: [...(state.clashes ?? []), ...clashes] }));
  }
  const alreadySaved = !hasPlanChanges(changes)
    || same(applyPlanChanges(planDetails(target), changes), planDetails(target));
  let saved = !alreadySaved ? await patchSession(target.id, changes) : target;
  if (saved && draft.renamed) {
    saved = await updateProject(saved.id, { name: draft.name, document: { ...saved.document, name: draft.name } }, saved.version);
  }
  if (!saved) throw new Error('Failed to save the plan');
  remember(saved);
  dropDraft(key, draft, saved.id);
  return saved.id;
}

/** The coach's answer to a clash: mine, theirs, or both texts one under the other. */
export function resolveClash(clash: Clash, keep: 'mine' | 'theirs' | 'both') {
  return enqueueCloudWrite(async () => {
    try {
      if (keep !== 'theirs') {
        const value = keep === 'mine' ? clash.mine : `${clash.theirs}\n${clash.mine}`;
        const saved = await patchSession(clash.projectId, { set: { [clash.field]: value }, lists: {} });
        if (saved) remember(saved);
      }
      useSharedPlanStore.setState(state => ({ clashes: state.clashes?.filter(other => other !== clash) }));
    } catch (error) {
      logger.warn('[Shared plan] Save failed:', error);
      useUIStore.getState().showSaveFailureToast();
    }
  }).then(async () => {
    if (clash.projectId === useBoardStore.getState().cloudProjectId) await useBoardStore.getState().refreshFromCloud();
  });
}

/** Upload one day's draft. A failure keeps the draft for the next try. */
export function flushPlan(key: string): Promise<boolean> {
  let refreshId: string | null = null;
  return enqueueCloudWrite(async () => {
    const draft = useSharedPlanStore.getState().drafts[key];
    if (!draft) return true;
    try {
      const projects = await getProjects();
      const known = useBoardStore.getState();
      // getProjects answers [] on an error too; creating then could make a second plan.
      if (!projects.length && (known.cloudProjects.length || known.cloudProjectId)) throw new Error('Project list unavailable');
      if (draft.squad) {
        refreshId = await saveSquadPlan(key, draft, draft.squad, projects);
        return true;
      }
      const target = draft.id ? projects.find(project => project.id === draft.id) : findPlan(projects, key);
      // Only what the coach changed goes onto what is saved now: another device's work stays.
      const changes = target && draft.id && draft.base ? planChanges(draft.base, draft.details) : null;
      const open = target && target.id === useBoardStore.getState().cloudProjectId;
      // A plan this draft never saw (made offline, or on another device) keeps its content.
      const details = changes
        ? applyPlanChanges(open ? useBoardStore.getState().document.sessionPlanDetails ?? planDetails(target!) : planDetails(target!), changes)
        : target && !draft.id ? mergePlans(planDetails(target), draft.details) : draft.details;

      if (target && open) {
        // The plan is open as the board: the editor saves it with everything else.
        useBoardStore.setState(state => ({ document: { ...state.document, ...(draft.renamed ? { name: draft.name } : {}), sessionPlanDetails: details, updatedAt: new Date().toISOString() } }));
        useBoardStore.getState().markDirty();
        dropDraft(key, draft, target.id);
        return true;
      }

      if (target && changes && !draft.renamed) {
        const patched = hasPlanChanges(changes) ? await patchSession(target.id, changes) : target;
        if (!patched) throw new Error('Failed to save the plan');
        remember(patched);
        dropDraft(key, draft, patched.id);
        return true;
      }

      const document: BoardDocument = {
        ...(target?.document ?? createDocument(draft.name)),
        ...(draft.renamed ? { name: draft.name } : {}),
        projectType: 'session',
        sessionPlanDetails: details,
        updatedAt: new Date().toISOString(),
      };
      if (!validateBoardDocument(document).ok) throw new Error('Invalid plan document');
      const saved = target
        // Over the version just read; a save in between keeps the draft for the next try.
        ? await updateProject(target.id, draft.renamed ? { name: draft.name, document } : { document },
          ...(typeof target.version === 'number' ? [target.version] as const : []))
        : await createProject({ name: draft.name, description: null, document });
      if (!saved) throw new Error('Failed to save the plan');
      remember(saved);
      dropDraft(key, draft, saved.id);
      return true;
    } catch (error) {
      logger.warn('[Shared plan] Save failed:', error);
      markFailed(key, true);
      useUIStore.getState().showSaveFailureToast();
      return false;
    }
  }).then(async (saved) => {
    // The session is open as the board: show what is saved there now, once this write has left the queue.
    if (saved && refreshId && refreshId === useBoardStore.getState().cloudProjectId) {
      await useBoardStore.getState().refreshFromCloud();
    }
    return saved;
  });
}

export function flushAllPlans() {
  Object.keys(useSharedPlanStore.getState().drafts).forEach(date => void flushPlan(date));
}
