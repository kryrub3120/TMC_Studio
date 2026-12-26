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
import { createProject, getProjects, updateProject, type Project } from '../lib/supabase';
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
}

interface Saved {
  userId: string;
  picked: { date: string; on: string } | null;
  /** Unsaved plans by day. */
  drafts: Record<string, PlanDraft>;
  /** Days whose last upload failed. */
  failed?: Record<string, boolean>;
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

/** The most recently changed plan of that day (the list comes newest first). */
export function findPlan(projects: Project[], date: string): Project | undefined {
  return projects.find(project => project.document.projectType === 'session'
    && project.document.sessionPlanDetails?.date === date);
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

export function changePlan(date: string, draft: PlanDraft) {
  markFailed(date, false);
  useSharedPlanStore.setState(state => ({
    drafts: { ...state.drafts, [date]: { ...draft, key: draft.key ?? state.drafts[date]?.key ?? crypto.randomUUID() } },
  }));
  clearTimeout(timers.get(date));
  timers.set(date, setTimeout(() => void flushPlan(date), 600));
}

/** Gives the plan another day that has none yet, and saves it there right away. */
export function movePlan(from: string, to: string, draft: PlanDraft, today: string) {
  clearTimeout(timers.get(from));
  useSharedPlanStore.setState(state => {
    const drafts = { ...state.drafts };
    delete drafts[from];
    drafts[to] = { ...draft, key: draft.key ?? crypto.randomUUID(), details: { ...draft.details, date: to } };
    return { drafts, picked: { date: to, on: today }, failed: { ...state.failed, [from]: false, [to]: false } };
  });
  return flushPlan(to);
}

function dropDraft(date: string, saved: PlanDraft, id: string) {
  useSharedPlanStore.setState(state => {
    const drafts = { ...state.drafts };
    // Edited while the write was in flight: keep the newer draft and remember its project.
    if (drafts[date] === saved) delete drafts[date];
    else if (drafts[date]) drafts[date] = { ...drafts[date], id };
    else {
      const moved = Object.keys(drafts).find(day => drafts[day].key === saved.key);
      if (moved) drafts[moved] = { ...drafts[moved], id };
    }
    return { drafts };
  });
}

function remember(project: Project) {
  useBoardStore.setState(state => ({
    cloudProjects: [project, ...state.cloudProjects.filter(item => item.id !== project.id)],
  }));
}

/** Upload one day's draft. A failure keeps the draft for the next try. */
export function flushPlan(date: string): Promise<boolean> {
  return enqueueCloudWrite(async () => {
    const draft = useSharedPlanStore.getState().drafts[date];
    if (!draft) return true;
    try {
      const projects = await getProjects();
      const known = useBoardStore.getState();
      // getProjects answers [] on an error too; creating then could make a second plan.
      if (!projects.length && (known.cloudProjects.length || known.cloudProjectId)) throw new Error('Project list unavailable');
      const target = draft.id ? projects.find(project => project.id === draft.id) : findPlan(projects, date);
      // A plan this draft never saw (made offline, or on another device) keeps its content.
      const details = target && !draft.id ? mergePlans(planDetails(target), draft.details) : draft.details;

      if (target && target.id === useBoardStore.getState().cloudProjectId) {
        // The plan is open as the board: the editor saves it with everything else.
        useBoardStore.setState(state => ({ document: { ...state.document, ...(draft.renamed ? { name: draft.name } : {}), sessionPlanDetails: details, updatedAt: new Date().toISOString() } }));
        useBoardStore.getState().markDirty();
        dropDraft(date, draft, target.id);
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
        ? await updateProject(target.id, draft.renamed ? { name: draft.name, document } : { document })
        : await createProject({ name: draft.name, description: null, document });
      if (!saved) throw new Error('Failed to save the plan');
      remember(saved);
      dropDraft(date, draft, saved.id);
      return true;
    } catch (error) {
      logger.warn('[Shared plan] Save failed:', error);
      markFailed(date, true);
      useUIStore.getState().showSaveFailureToast();
      return false;
    }
  });
}

export function flushAllPlans() {
  Object.keys(useSharedPlanStore.getState().drafts).forEach(date => void flushPlan(date));
}
