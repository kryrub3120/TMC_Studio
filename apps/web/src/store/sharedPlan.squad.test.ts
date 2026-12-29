import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument, DEFAULT_SESSION_PLAN_DETAILS, type SessionPlanDetails } from '@tmc/core';
import type { Project } from '../lib/supabase';
import { applyPlanChanges, type PlanChanges } from '../lib/documentMerge';

const api = vi.hoisted(() => ({
  getProjects: vi.fn(),
  getProject: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
  patchSession: vi.fn(),
  openSession: vi.fn(),
}));
vi.mock('../lib/supabase', async (original) => ({
  ...(await original<object>()),
  ...api,
}));

const {
  flushPlan, planKey, planDetails, SHARED_PLAN_STORAGE_KEY, useSharedPlanStore,
} = await import('./sharedPlan');
const { useBoardStore } = await import('./index');

const DAY = '2026-12-29';
const SQUAD = 'sq-1';
const KEY = planKey(DAY, SQUAD);
const item = (id: string) => ({ id, projectId: id, name: id, durationMinutes: 10, notes: '' });
const details = (patch: Partial<SessionPlanDetails>): SessionPlanDetails =>
  ({ ...DEFAULT_SESSION_PLAN_DETAILS, date: DAY, ...patch });

let server = new Map<string, Project>();
let nextId = 1;

const clone = <T,>(value: T): T => structuredClone(value);
const project = (id: string, plan: SessionPlanDetails, version = 1): Project => ({
  id, name: id, version, organization_id: 'org-1', squad_id: SQUAD,
  document: { ...createDocument(id), projectType: 'session', sessionPlanDetails: plan },
}) as unknown as Project;
const putProject = (id: string, plan: SessionPlanDetails, version = 1) => {
  const created = project(id, plan, version);
  server.set(id, created);
  return created;
};
const serverPlan = (id: string) => planDetails(server.get(id)!);
const draft = (id: string, base: SessionPlanDetails, plan: SessionPlanDetails, key = 'draft-1') => ({
  [KEY]: { id, name: id, details: plan, base, squad: SQUAD, key },
});
const flushWithLimit = async (key = KEY) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), 300);
  });
  const result = await Promise.race([flushPlan(key), timeout]);
  if (timer) clearTimeout(timer);
  return result;
};

beforeEach(() => {
  server = new Map();
  nextId = 1;
  Object.values(api).forEach((mock) => mock.mockReset());
  api.getProjects.mockImplementation(async () => [...server.values()].map(clone));
  api.getProject.mockImplementation(async (id: string) => (server.has(id) ? clone(server.get(id)!) : null));
  api.patchSession.mockImplementation(async (id: string, changes: PlanChanges) => {
    const current = server.get(id);
    if (!current) return null;
    const plan = applyPlanChanges(planDetails(current), changes);
    const updated: Project = {
      ...current,
      version: current.version + 1,
      document: { ...current.document, sessionPlanDetails: plan },
    };
    server.set(id, updated);
    return clone(updated);
  });
  api.updateProject.mockImplementation(async (id: string, updates: Partial<Project>, ifVersion?: number) => {
    const current = server.get(id);
    if (!current || (ifVersion !== undefined && current.version !== ifVersion)) return null;
    const updated: Project = { ...current, ...updates, version: current.version + 1 };
    server.set(id, updated);
    return clone(updated);
  });
  api.createProject.mockImplementation(async (input: { name: string; document: Project['document'] }) => {
    const id = `new-${nextId++}`;
    const created = project(id, input.document.sessionPlanDetails ?? details({}));
    created.name = input.name;
    created.document = input.document;
    server.set(id, created);
    return clone(created);
  });
  api.openSession.mockImplementation(async (_squad: string, _date: string, name: string) => {
    const id = `open-${nextId++}`;
    putProject(id, details({}), 1);
    server.get(id)!.name = name;
    return id;
  });
  localStorage.removeItem(SHARED_PLAN_STORAGE_KEY);
  useSharedPlanStore.setState({ userId: 'coach', picked: null, drafts: {}, failed: {}, clashes: [] });
  useBoardStore.setState({
    cloudProjectId: null, cloudProjects: [], document: createDocument('board'), isDirty: false,
  });
});

describe('club plan save inside the cloud write queue', () => {
  it('B1: an open session saves, drops the draft and does not block the next save', async () => {
    const id = `b1-${nextId++}`;
    const old = details({});
    const opened = putProject(id, old, 2);
    useBoardStore.setState({
      cloudProjectId: id, cloudProjects: [clone(opened)], document: clone(opened.document), isDirty: false,
    });
    useSharedPlanStore.setState({ drafts: draft(id, old, details({ venue: 'Orlik' })) });

    expect(await flushWithLimit()).toBe(true);
    expect(serverPlan(id).venue).toBe('Orlik');
    expect(useSharedPlanStore.getState().drafts[KEY]).toBeUndefined();
    expect(useBoardStore.getState().document.sessionPlanDetails?.venue).toBe('Orlik');

    const saved = serverPlan(id);
    useSharedPlanStore.setState({ drafts: draft(id, saved, details({ venue: 'Hala' }), 'draft-2') });

    expect(await flushWithLimit()).toBe(true);
    expect(serverPlan(id).venue).toBe('Hala');
    expect(useSharedPlanStore.getState().drafts[KEY]).toBeUndefined();
    expect(useBoardStore.getState().document.sessionPlanDetails?.venue).toBe('Hala');
  });

  it('B2: two people writing different fields keep both after the refresh', async () => {
    const id = `b2-${nextId++}`;
    const old = details({});
    const opened = putProject(id, old, 1);
    useBoardStore.setState({
      cloudProjectId: id, cloudProjects: [clone(opened)], document: clone(opened.document), isDirty: false,
    });
    useSharedPlanStore.setState({ drafts: draft(id, old, details({ venue: 'Orlik' })) });
    // The other coach has just saved another field of the same plan.
    const other = project(id, details({ staff: 'Jan' }), 2);
    server.set(id, other);

    expect(await flushWithLimit()).toBe(true);

    const saved = serverPlan(id);
    expect(saved.venue).toBe('Orlik');
    expect(saved.staff).toBe('Jan');
    expect(useBoardStore.getState().document.sessionPlanDetails?.venue).toBe('Orlik');
    expect(useBoardStore.getState().document.sessionPlanDetails?.staff).toBe('Jan');
    expect(useSharedPlanStore.getState().drafts[KEY]).toBeUndefined();
    expect(useSharedPlanStore.getState().clashes).toEqual([]);
  });

  it('B3: a draft left stuck in localStorage sends and disappears without a conflict', async () => {
    const id = `b3-${nextId++}`;
    const old = details({ exercises: [item('a')] });
    // The old version saved one field before hanging; the draft is still there, with a newer edit too.
    putProject(id, details({ exercises: [item('a')], venue: 'Orlik' }), 2);
    const stuck = {
      userId: 'coach', picked: null,
      drafts: draft(id, old, details({ venue: 'Orlik', staff: 'Jan', exercises: [item('a'), item('new')] }), 'stuck'),
      failed: {}, clashes: [],
    };
    localStorage.setItem(SHARED_PLAN_STORAGE_KEY, JSON.stringify(stuck));
    useSharedPlanStore.setState(stuck);
    // Starting the app and flushing what localStorage kept.
    expect(JSON.parse(localStorage.getItem(SHARED_PLAN_STORAGE_KEY)!).drafts[KEY]).toBeTruthy();

    expect(await flushWithLimit()).toBe(true);

    const saved = serverPlan(id);
    expect(saved.venue).toBe('Orlik');
    expect(saved.staff).toBe('Jan');
    expect(saved.exercises.map((e) => e.id)).toEqual(['a', 'new']);
    expect(useSharedPlanStore.getState().drafts).toEqual({});
    expect(useSharedPlanStore.getState().clashes).toEqual([]);
    expect(JSON.parse(localStorage.getItem(SHARED_PLAN_STORAGE_KEY)!).drafts).toEqual({});
  });
});
