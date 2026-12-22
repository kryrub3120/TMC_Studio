import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BoardDocument } from '@tmc/core';
import type { Draft } from './types';
import {
  DRAFT_STORAGE_PREFIX,
  DraftConflictError,
  DraftStorageError,
  draftStorageKey,
  isValidDraft,
  loadDrafts,
  saveDraft,
} from './storage';

class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();

  get length(): number {
    return this.items.size;
  }

  clear(): void {
    this.items.clear();
  }

  getItem(key: string): string | null {
    return this.items.has(key) ? (this.items.get(key) as string) : null;
  }

  key(index: number): string | null {
    return Array.from(this.items.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.items.delete(key);
  }

  setItem(key: string, value: string): void {
    this.items.set(key, String(value));
  }

  seed(key: string, value: string): void {
    this.items.set(key, value);
  }

  snapshot(): Record<string, string> {
    return Object.fromEntries(this.items);
  }
}

const sampleBoard: BoardDocument = {
  version: '1.0.0',
  name: 'Rondo 4v2 board',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  currentStepIndex: 0,
  steps: [{ id: 'step-1', name: 'Setup', elements: [], duration: 0 }],
  pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
};

function makeDraft(overrides: Partial<Draft> = {}): Draft {
  return {
    id: 'draft-1',
    kind: 'rondo',
    revision: 0,
    title: 'Rondo 4v2',
    description: 'Passing under pressure',
    players: '4v2 + 2 neutrals',
    zone: 'middle third',
    steps: ['Pass around the square'],
    coaching: ['Scan shoulders'],
    mistakes: ['First touch too heavy'],
    easier: ['Larger square'],
    harder: ['One-touch limit'],
    variants: ['6v2'],
    access: 'free',
    projectId: null,
    board: null,
    ...overrides,
  };
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal('localStorage', storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadDrafts', () => {
  it('round-trips defence metadata and the board, rejecting incorrect dictionary codes', () => {
    const draft = makeDraft({ kind: 'defence', phase: 'high', unit: 'team', goal: 'cover',
      age: 'senior', level: 'advanced', players: '11', board: sampleBoard });
    const saved = saveDraft(draft);
    expect(loadDrafts()).toEqual([saved]);
    expect(isValidDraft({ ...draft, phase: 'team' })).toBe(false);
    expect(isValidDraft({ ...draft, kind: 'rondo' })).toBe(false);
  });

  it('returns an empty list when nothing is stored', () => {
    expect(loadDrafts()).toEqual([]);
  });

  it('saves a new draft at revision 0 and loads it back', () => {
    const draft = makeDraft();
    const saved = saveDraft(draft);

    expect(saved).toEqual(draft);
    expect(saved.revision).toBe(0);
    expect(loadDrafts()).toEqual([draft]);
    expect(storage.getItem(draftStorageKey(draft.id))).toBe(JSON.stringify(draft));
  });

  it('keeps drafts isolated per id and ignores unrelated localStorage keys', () => {
    const first = makeDraft({ id: 'first', title: 'First' });
    const second = makeDraft({ id: 'second', kind: 'throwin', title: 'Second' });
    storage.seed('tmc-admin:lang', 'pl');
    storage.seed(`${DRAFT_STORAGE_PREFIX}unrelated`, 'not-a-draft');

    saveDraft(first);
    saveDraft(second);
    const updated = saveDraft({ ...first, revision: 0, title: 'First updated' });

    expect(updated.revision).toBe(1);
    expect(loadDrafts()).toEqual([{ ...first, title: 'First updated', revision: 1 }, second]);
  });

  it('round-trips a board document without sharing references with the input', () => {
    const draft = makeDraft({ id: 'with-board', board: sampleBoard });
    const saved = saveDraft(draft);

    expect(saved.board).toEqual(sampleBoard);
    expect(saved.board).not.toBe(sampleBoard);
    expect(saved.steps).not.toBe(draft.steps);

    saved.board!.name = 'Changed outside storage';
    expect(loadDrafts()[0].board!.name).toBe('Rondo 4v2 board');
  });
});

describe('saveDraft revisions and conflicts', () => {
  it('increments the revision on every update when the caller sends the current one', () => {
    const created = saveDraft(makeDraft());

    const first = saveDraft({ ...created, title: 'Rondo 4v2 v2' });
    expect(first.revision).toBe(1);

    const second = saveDraft({ ...first, title: 'Rondo 4v2 v3' });
    expect(second.revision).toBe(2);
    expect(loadDrafts()).toEqual([second]);
  });

  it('throws a conflict on a stale revision and leaves stored data unchanged', () => {
    const created = saveDraft(makeDraft());
    const updated = saveDraft({ ...created, title: 'Newest' });

    let caught: unknown;
    try {
      saveDraft({ ...created, title: 'Stale write' });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(DraftConflictError);
    expect(caught).toBeInstanceOf(DraftStorageError);
    const conflict = caught as DraftConflictError;
    expect(conflict.code).toBe('conflict');
    expect(conflict.expectedRevision).toBe(1);
    expect(conflict.receivedRevision).toBe(0);
    expect(storage.getItem(draftStorageKey('draft-1'))).toBe(JSON.stringify(updated));
  });

  it('rejects a new id saved with a non-zero revision and writes nothing', () => {
    expect(() => saveDraft(makeDraft({ id: 'fresh', revision: 2 }))).toThrow(DraftConflictError);
    expect(storage.length).toBe(0);
  });
});

describe('saveDraft validation', () => {
  const invalidCases: Array<[string, unknown]> = [
    ['not an object', null],
    ['blank id', makeDraft({ id: '   ' })],
    ['unknown kind', { ...makeDraft(), kind: 'corner' }],
    ['negative revision', makeDraft({ revision: -1 })],
    ['fractional revision', makeDraft({ revision: 1.5 })],
    ['non-string title', { ...makeDraft(), title: 12 }],
    ['non-array steps', { ...makeDraft(), steps: 'step' }],
    ['non-string step', { ...makeDraft(), steps: ['ok', 7] }],
    ['unknown access', { ...makeDraft(), access: 'pro' }],
    ['non-string projectId', { ...makeDraft(), projectId: 42 }],
    ['invalid board', makeDraft({ board: { ...sampleBoard, steps: [] } })],
  ];

  it.each(invalidCases)('rejects %s without touching localStorage', (_label, value) => {
    let caught: unknown;
    try {
      saveDraft(value as Draft);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(DraftStorageError);
    expect((caught as DraftStorageError).code).toBe('invalid-draft');
    expect(storage.length).toBe(0);
  });

  it('validates drafts with the exported guard', () => {
    expect(isValidDraft(makeDraft())).toBe(true);
    expect(isValidDraft(makeDraft({ board: sampleBoard }))).toBe(true);
    expect(isValidDraft({ ...makeDraft(), mistakes: [1] })).toBe(false);
    expect(isValidDraft(null)).toBe(false);
  });
});

describe('corrupted localStorage entries', () => {
  const brokenJsonKey = draftStorageKey('broken-json');
  const brokenShapeKey = draftStorageKey('broken-shape');
  const wrongIdKey = draftStorageKey('wrong-id');

  it('skips corrupted entries in loadDrafts and never repairs or removes them', () => {
    const valid = saveDraft(makeDraft({ id: 'valid' }));
    const brokenJson = '{"id":"broken-json"';
    const brokenShape = JSON.stringify({ ...makeDraft({ id: 'broken-shape' }), kind: 'corner' });
    const wrongId = JSON.stringify(makeDraft({ id: 'someone-else' }));
    storage.seed(brokenJsonKey, brokenJson);
    storage.seed(brokenShapeKey, brokenShape);
    storage.seed(wrongIdKey, wrongId);

    expect(loadDrafts()).toEqual([valid]);
    expect(storage.getItem(brokenJsonKey)).toBe(brokenJson);
    expect(storage.getItem(brokenShapeKey)).toBe(brokenShape);
    expect(storage.getItem(wrongIdKey)).toBe(wrongId);
  });

  it('refuses to overwrite a corrupted entry for the same id', () => {
    const cases: Array<[string, string]> = [
      [brokenJsonKey, '{"id":"broken-json"'],
      [brokenShapeKey, JSON.stringify({ ...makeDraft({ id: 'broken-shape' }), kind: 'corner' })],
      [wrongIdKey, JSON.stringify(makeDraft({ id: 'someone-else' }))],
    ];
    for (const [key, raw] of cases) storage.seed(key, raw);

    for (const [key, raw] of cases) {
      const id = decodeURIComponent(key.slice(DRAFT_STORAGE_PREFIX.length));
      let caught: unknown;
      try {
        saveDraft(makeDraft({ id, title: 'Attempted overwrite' }));
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(DraftStorageError);
      expect((caught as DraftStorageError).code).toBe('corrupted');
      expect(storage.getItem(key)).toBe(raw);
    }
    expect(loadDrafts()).toEqual([]);
  });

  it('does not overwrite a corrupted entry when the draft itself is invalid', () => {
    storage.seed(brokenJsonKey, 'not-json');
    expect(() => saveDraft(makeDraft({ id: 'broken-json', title: 5 as unknown as string }))).toThrow(
      DraftStorageError,
    );
    expect(storage.getItem(brokenJsonKey)).toBe('not-json');
  });
});

describe('unavailable storage', () => {
  it('throws a typed error when localStorage is missing', () => {
    vi.stubGlobal('localStorage', undefined);

    let caughtLoad: unknown;
    try {
      loadDrafts();
    } catch (error) {
      caughtLoad = error;
    }
    expect(caughtLoad).toBeInstanceOf(DraftStorageError);
    expect((caughtLoad as DraftStorageError).code).toBe('unavailable');

    let caughtSave: unknown;
    try {
      saveDraft(makeDraft());
    } catch (error) {
      caughtSave = error;
    }
    expect(caughtSave).toBeInstanceOf(DraftStorageError);
    expect((caughtSave as DraftStorageError).code).toBe('unavailable');
  });
});
