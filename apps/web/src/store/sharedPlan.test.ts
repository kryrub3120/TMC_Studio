import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument, DEFAULT_SESSION_PLAN_DETAILS, type SessionPlanDetails } from '@tmc/core';
import type { Project } from '../lib/supabase';

const api = vi.hoisted(() => ({ getProjects: vi.fn(), createProject: vi.fn(), updateProject: vi.fn(), patchSession: vi.fn() }));
vi.mock('../lib/supabase', async (original) => ({ ...await original<object>(), ...api }));

const { changePlan, claimSharedPlan, flushPlan, mergePlans, movePlan, openPlanDate, useSharedPlanStore } = await import('./sharedPlan');
const { useBoardStore } = await import('./index');

const DAY = '2026-12-23';
const item = (id: string) => ({ id, projectId: id, name: id, durationMinutes: 10, notes: '' });
const details = (patch: Partial<SessionPlanDetails>): SessionPlanDetails => ({ ...DEFAULT_SESSION_PLAN_DETAILS, date: DAY, ...patch });
const project = (id: string, plan: SessionPlanDetails) => ({
  id, name: id, document: { ...createDocument(id), projectType: 'session', sessionPlanDetails: plan },
}) as unknown as Project;
const savedDocument = () => api.updateProject.mock.calls[0][1].document;

beforeEach(() => {
  vi.useFakeTimers();
  Object.values(api).forEach(mock => mock.mockReset());
  api.getProjects.mockResolvedValue([]);
  api.createProject.mockImplementation(async input => ({ id: 'new', ...input }));
  api.updateProject.mockImplementation(async (id, input) => ({ id, ...input }));
  api.patchSession.mockImplementation(async id => project(id, details({})));
  useSharedPlanStore.setState({ userId: 'coach', picked: null, drafts: {}, failed: {} });
  useBoardStore.setState({ cloudProjectId: null, cloudProjects: [] });
});

describe('shared plan', () => {
  it('creates one session project and leaves the open board alone', async () => {
    const board = useBoardStore.getState().document;
    changePlan(DAY, { id: null, name: 'Trening', details: details({ exercises: [item('a')] }) });
    expect(await flushPlan(DAY)).toBe(true);
    expect(api.createProject.mock.calls[0][0].document).toMatchObject({ projectType: 'session', sessionPlanDetails: { date: DAY } });
    expect(useBoardStore.getState().document).toBe(board);
    expect(useBoardStore.getState().cloudProjectId).toBeNull();
    expect(useSharedPlanStore.getState().drafts).toEqual({});
  });

  it('never drops a plan of that day that the draft did not see', async () => {
    api.getProjects.mockResolvedValue([project('plan', details({ exercises: [item('old')], staff: 'Jan' }))]);
    changePlan(DAY, { id: null, name: 'Trening', details: details({ exercises: [item('new')] }) });
    await flushPlan(DAY);
    expect(api.createProject).not.toHaveBeenCalled();
    expect(savedDocument().sessionPlanDetails.exercises.map((e: { id: string }) => e.id)).toEqual(['old', 'new']);
    expect(savedDocument().sessionPlanDetails.staff).toBe('Jan');
  });

  it('writes only what the coach changed, so another device keeps its work', async () => {
    const seen = project('plan', details({ exercises: [item('a')] }));
    useBoardStore.setState({ cloudProjects: [seen] });
    // Meanwhile the phone added a goal and an exercise.
    api.getProjects.mockResolvedValue([project('plan', details({ objectives: 'Press', exercises: [item('a'), item('phone')] }))]);
    changePlan(DAY, { id: 'plan', name: 'Trening', details: details({ venue: 'Orlik', exercises: [item('a'), item('mac')] }) });
    expect(await flushPlan(DAY)).toBe(true);
    expect(api.updateProject).not.toHaveBeenCalled();
    expect(api.patchSession.mock.calls).toEqual([['plan', { set: { venue: 'Orlik' }, lists: { exercises: { put: [item('mac')], del: [] } } }]]);
  });

  it('removes an exercise added a moment ago when the session itself is the open board', async () => {
    // The list still has the session from before the exercises were added.
    const listed = project('plan', details({}));
    api.getProjects.mockResolvedValue([listed]);
    const board = { ...listed.document, sessionPlanDetails: details({ exercises: [item('a'), item('b')] }) };
    useBoardStore.setState({ cloudProjects: [listed], cloudProjectId: 'plan', document: board });
    changePlan(DAY, { id: 'plan', name: 'Trening', details: details({ exercises: [item('a')] }) });
    expect(await flushPlan(DAY)).toBe(true);
    expect(useBoardStore.getState().document.sessionPlanDetails?.exercises.map(e => e.id)).toEqual(['a']);
    useBoardStore.getState().clearAutoSaveTimer();
  });

  it('keeps the draft when the save fails', async () => {
    api.createProject.mockRejectedValue(new Error('offline'));
    changePlan(DAY, { id: null, name: 'Trening', details: details({ exercises: [item('a')] }) });
    expect(await flushPlan(DAY)).toBe(false);
    expect(useSharedPlanStore.getState().drafts[DAY].details.exercises).toHaveLength(1);
  });

  it('does not create a second plan when the project list cannot be read', async () => {
    useBoardStore.setState({ cloudProjectId: 'board' });
    changePlan(DAY, { id: null, name: 'Trening', details: details({}) });
    expect(await flushPlan(DAY)).toBe(false);
    expect(api.createProject).not.toHaveBeenCalled();
  });

  it('forgets the previous account', () => {
    changePlan(DAY, { id: null, name: 'Trening', details: details({}) });
    claimSharedPlan('someone-else');
    expect(useSharedPlanStore.getState().drafts).toEqual({});
  });

  it('keeps a picked day until it is past', () => {
    expect(openPlanDate({ date: '2026-12-30', on: DAY }, '2026-12-24', '2026-12-24')).toBe('2026-12-30');
    expect(openPlanDate({ date: DAY, on: DAY }, '2026-12-24', '2026-12-24')).toBe('2026-12-24');
    expect(openPlanDate({ date: '2026-12-01', on: DAY }, DAY, DAY)).toBe('2026-12-01');
  });

  it('merges without replacing what is already there', () => {
    const merged = mergePlans(details({ exercises: [item('a')], venue: 'Orlik' }), details({ exercises: [item('a'), item('b')], venue: 'Hala', staff: 'Jan' }));
    expect(merged.exercises.map(e => e.id)).toEqual(['a', 'b']);
    expect(merged.venue).toBe('Orlik');
    expect(merged.staff).toBe('Jan');
  });
});

describe('moving and renaming a shared plan', () => {
  it('moves the saved plan to the new day and keeps one project', async () => {
    api.getProjects.mockResolvedValue([project('plan', details({ exercises: [item('a')] }))]);
    await movePlan(DAY, '2026-12-28', { id: 'plan', name: 'Trening', details: details({ exercises: [item('a')] }) }, DAY);
    expect(api.createProject).not.toHaveBeenCalled();
    expect(savedDocument().sessionPlanDetails.date).toBe('2026-12-28');
    expect(useSharedPlanStore.getState().picked?.date).toBe('2026-12-28');
    expect(useSharedPlanStore.getState().drafts).toEqual({});
  });

  it('does not create a second plan when a new one moves while it is being saved', async () => {
    let finish!: () => void;
    api.createProject.mockImplementationOnce(input => new Promise(resolve => { finish = () => resolve({ id: 'new', ...input }); }));
    changePlan(DAY, { id: null, name: 'Trening', details: details({ exercises: [item('a')] }) });
    const first = flushPlan(DAY);
    await vi.waitFor(() => expect(api.createProject).toHaveBeenCalled());
    api.getProjects.mockResolvedValue([project('new', details({ exercises: [item('a')] }))]);
    const second = movePlan(DAY, '2026-12-28', useSharedPlanStore.getState().drafts[DAY], DAY);
    finish();
    await first;
    await second;
    expect(api.createProject).toHaveBeenCalledTimes(1);
    // Only the day changed since the plan was saved.
    expect(api.patchSession.mock.calls).toEqual([['new', { set: { date: '2026-12-28' }, lists: {} }]]);
  });

  it('sends a typed name to the project and remembers a failed save', async () => {
    api.getProjects.mockResolvedValue([project('plan', details({}))]);
    api.updateProject.mockRejectedValueOnce(new Error('offline'));
    changePlan(DAY, { id: 'plan', name: 'Pressing', renamed: true, details: details({}) });
    expect(await flushPlan(DAY)).toBe(false);
    expect(useSharedPlanStore.getState().failed?.[DAY]).toBe(true);
    expect(await flushPlan(DAY)).toBe(true);
    expect(api.updateProject.mock.calls[1][1]).toMatchObject({ name: 'Pressing', document: { name: 'Pressing' } });
  });
});
