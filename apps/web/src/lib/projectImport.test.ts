import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument, DEFAULT_EXERCISE_DETAILS } from '@tmc/core';
import { savePendingContentImport, takePendingContentImport } from './contentImport';
import { checkProjectCreation, takeImportForSession, type ProjectImport } from './projectImport';

const drill: ProjectImport = {
  request: { kind: 'drill', code: 'R-001', language: 'pl' },
  seed: { type: 'exercise', name: 'Rondo', description: '', board: null, exerciseDetails: DEFAULT_EXERCISE_DETAILS },
};
const session: ProjectImport = {
  request: { kind: 'plan', id: '0d9f5c1e-1111-4111-8111-111111111111', language: 'es' },
  seed: { type: 'session', name: 'Plan', description: '', board: null, sessionPlanDetails: {} },
};

describe('project imports at the limit', () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it.each([
    [4, true],
    [5, 'hard-block'],
  ] as const)('checks the guest import baseline before replacing at sequence %i', (changeSeq, expected) => {
    const current = {
      document: {
        ...createDocument(), projectType: 'exercise' as const,
        exerciseDetails: { ...DEFAULT_EXERCISE_DETAILS, sourceDrillCode: 'A-001' },
      },
      cloudProjectId: null, guestImportSeq: 4, changeSeq,
    };
    expect(checkProjectCreation('guest', 1, drill, current)).toBe(expected);
    expect(takePendingContentImport()).toEqual(expected === true ? null : drill.request);
    expect(checkProjectCreation('guest', 1, undefined, current)).toBe('hard-block');
    expect(checkProjectCreation('guest', 1, session, current)).toBe('hard-block');
    expect(checkProjectCreation('guest', 1, drill, { ...current, guestImportSeq: null })).toBe('hard-block');
  });

  it('keeps the guest drill for sign-in exactly once', () => {
    expect(checkProjectCreation('guest', 1, drill)).toBe('hard-block');
    expect(takeImportForSession(false, false, null)).toBeNull();
    expect(takeImportForSession(true, false, null)).toEqual(drill.request);
    expect(checkProjectCreation('free', 1, drill)).toBe(true);
    expect(takeImportForSession(true, false, null)).toBeNull();
  });

  it.each([drill, session])('keeps a Free import until a slot opens or the account upgrades ($seed.type)', (content) => {
    expect(checkProjectCreation('free', 3, content)).toBe('hard-block');
    expect(takeImportForSession(true, true, null)).toBeNull();
    expect(takeImportForSession(true, true, content.request)).toEqual(content.request);
    expect(takeImportForSession(true, true, content.request)).toBeNull();
    expect(checkProjectCreation('free', 2, content)).toBe('soft-prompt');
    expect(checkProjectCreation('pro', 3, content)).toBe(true);
    expect(takePendingContentImport()).toBeNull();
  });

  it('does not replay the same link after opening it directly with space available', () => {
    checkProjectCreation('free', 3, drill);
    expect(takeImportForSession(true, false, null, drill.request)).toEqual(drill.request);
    expect(takeImportForSession(true, false, null)).toBeNull();
  });

  it('allows only one confirmed guest replacement and no Free bypass', () => {
    checkProjectCreation('guest', 1, drill);
    expect(checkProjectCreation('free', 3, drill, undefined, true)).toBe('cancel');
    expect(checkProjectCreation('guest', 1, drill, undefined, true)).toBe(true);
    expect(checkProjectCreation('guest', 1, drill, undefined, true)).toBe('cancel');
    expect(takePendingContentImport()).toBeNull();
    // A new blank board has nothing waiting.
    expect(checkProjectCreation('guest', 1, undefined, undefined, true)).toBe(true);
  });

  it('does not consume another tab’s newer plan or overwrite it on ordinary creation', () => {
    savePendingContentImport(session.request);
    expect(checkProjectCreation('guest', 1)).toBe('hard-block');
    expect(checkProjectCreation('guest', 1, drill, undefined, true)).toBe('cancel');
    expect(takePendingContentImport()).toEqual(session.request);
  });
});
