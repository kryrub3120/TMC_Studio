import { describe, expect, it } from 'vitest';
import { createDocument, DEFAULT_SESSION_PLAN_DETAILS, type BoardDocument, type SessionPlanDetails } from '@tmc/core';
import { applyPlanChanges, mergeDocuments, planChanges } from '../documentMerge';

const item = (id: string, durationMinutes = 10) => ({ id, projectId: id, name: id, durationMinutes, notes: '' });
const plan = (patch: Partial<SessionPlanDetails>): SessionPlanDetails => ({ ...DEFAULT_SESSION_PLAN_DETAILS, ...patch });
const board = (patch: Partial<BoardDocument> = {}): BoardDocument => ({ ...createDocument('Board'), createdAt: 'x', updatedAt: 'x', ...patch });

describe('plan changes', () => {
  it('name fields, changed, removed and reordered items', () => {
    const base = plan({ venue: 'A', exercises: [item('a'), item('b'), item('c')] });
    const next = plan({ venue: 'B', exercises: [item('c'), item('a', 25)] });
    const changes = planChanges(base, next);
    expect(changes).toEqual({ set: { venue: 'B' }, lists: { exercises: { put: [item('a', 25)], del: ['b'], order: ['c', 'a'] } } });
    expect(applyPlanChanges(base, changes).exercises).toEqual(next.exercises);
  });
});

describe('an item put in the middle', () => {
  it('keeps its place', () => {
    const base = plan({ exercises: [item('a')] });
    const next = plan({ exercises: [item('new'), item('a')] });
    expect(applyPlanChanges(base, planChanges(base, next)).exercises.map((e) => e.id)).toEqual(['new', 'a']);
  });
});

describe('two devices', () => {
  const base = board({ sessionPlanDetails: plan({ exercises: [item('a')] }) });

  it('take the other drawing when only the plan changed here', () => {
    const server = { ...base, name: 'Renamed there' };
    const local = { ...base, sessionPlanDetails: plan({ venue: 'Here', exercises: [item('a')] }) };
    const merged = mergeDocuments(base, local, server)!;
    expect(merged.name).toBe('Renamed there');
    expect(merged.sessionPlanDetails?.venue).toBe('Here');
  });

  it('keep the other plan items when the drawing changed here', () => {
    const server = { ...base, sessionPlanDetails: plan({ exercises: [item('a'), item('there')] }) };
    const local = { ...base, name: 'Here' };
    const merged = mergeDocuments(base, local, server)!;
    expect(merged.name).toBe('Here');
    expect(merged.sessionPlanDetails?.exercises.map((e) => e.id)).toEqual(['a', 'there']);
  });

  it('cannot merge when both changed the drawing', () => {
    expect(mergeDocuments(base, { ...base, name: 'Here' }, { ...base, name: 'There' })).toBeNull();
  });
});
