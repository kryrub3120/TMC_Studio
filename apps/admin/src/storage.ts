import { validateBoardDocument } from '@tmc/core';
import { CHOICE_FIELDS, CHOICES, hasOption } from './fields';
import { isDraftKind, type Draft } from './types';

/**
 * Local draft storage for the TMC Admin working prototype.
 *
 * Every draft lives under its own localStorage key. The stored revision is the
 * optimistic-concurrency token: a new draft starts at revision 0, every update
 * requires the caller to send the currently stored revision and returns the
 * incremented one. Corrupted entries are never repaired or overwritten.
 */

export const DRAFT_STORAGE_PREFIX = 'tmc-admin:draft:';

export type DraftStorageErrorCode =
  | 'invalid-draft'
  | 'conflict'
  | 'corrupted'
  | 'unavailable'
  | 'read-failed'
  | 'write-failed';

export class DraftStorageError extends Error {
  readonly code: DraftStorageErrorCode;

  constructor(code: DraftStorageErrorCode, message: string) {
    super(message);
    this.name = 'DraftStorageError';
    this.code = code;
  }
}

export class DraftConflictError extends DraftStorageError {
  readonly draftId: string;
  readonly expectedRevision: number;
  readonly receivedRevision: number;

  constructor(draftId: string, expectedRevision: number, receivedRevision: number) {
    super(
      'conflict',
      `Draft "${draftId}" revision conflict: stored revision is ${expectedRevision}, received ${receivedRevision}`,
    );
    this.name = 'DraftConflictError';
    this.draftId = draftId;
    this.expectedRevision = expectedRevision;
    this.receivedRevision = receivedRevision;
  }
}

const STRING_FIELDS = ['title', 'description', 'players', 'zone'] as const;
const LIST_FIELDS = ['steps', 'coaching', 'mistakes', 'easier', 'harder', 'variants'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Returns the first validation problem of a draft, or null when it is valid. */
export function draftValidationProblem(value: unknown): string | null {
  if (!isRecord(value)) return 'draft must be an object';
  if (typeof value.id !== 'string' || value.id.trim() === '') return 'id must be a non-empty string';
  if (!isDraftKind(value.kind)) return 'invalid draft kind';
  const choices = CHOICES[value.kind];
  for (const field of CHOICE_FIELDS) {
    const code = value[field];
    // zone is free text in rondo and defence drafts, and in throw-in drafts saved before it became a list.
    if (field === 'zone' || code === undefined || code === '') continue;
    if (!choices.some((choice) => choice.field === field && hasOption(choice.options, code))) return 'invalid ' + field;
  }
  if (value.format !== undefined && typeof value.format !== 'string') return 'format must be a string';
  if (
    typeof value.revision !== 'number' ||
    !Number.isInteger(value.revision) ||
    value.revision < 0
  ) {
    return 'revision must be a non-negative integer';
  }
  for (const field of STRING_FIELDS) {
    if (typeof value[field] !== 'string') return `${field} must be a string`;
  }
  for (const field of LIST_FIELDS) {
    if (!isStringArray(value[field])) return `${field} must be an array of strings`;
  }
  if (value.access !== 'free' && value.access !== 'premium') {
    return 'access must be "free" or "premium"';
  }
  if (value.projectId !== null && typeof value.projectId !== 'string') {
    return 'projectId must be a string or null';
  }
  if (value.board !== null) {
    if (!isRecord(value.board)) return 'board must be an object or null';
    const result = validateBoardDocument(value.board);
    if (!result.ok) return `board is invalid: ${result.errors.join('; ')}`;
  }
  return null;
}

/** Type guard for a complete, valid Draft object. */
export function isValidDraft(value: unknown): value is Draft {
  return draftValidationProblem(value) === null;
}

/** localStorage key used for a single draft id. */
export function draftStorageKey(id: string): string {
  return `${DRAFT_STORAGE_PREFIX}${encodeURIComponent(id)}`;
}

function getStorage(): Storage {
  let storage: Storage | undefined;
  try {
    storage = typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch (error) {
    throw new DraftStorageError(
      'unavailable',
      `localStorage is not available: ${describeError(error)}`,
    );
  }
  if (!storage) throw new DraftStorageError('unavailable', 'localStorage is not available');
  return storage;
}

function readItem(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch (error) {
    throw new DraftStorageError(
      'read-failed',
      `Could not read localStorage entry "${key}": ${describeError(error)}`,
    );
  }
}

function parseStoredDraft(raw: string, key: string): Draft | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (draftValidationProblem(parsed) !== null) return null;
  const draft = parsed as Draft;
  if (draftStorageKey(draft.id) !== key) return null;
  return draft;
}

function serializeDraft(draft: Draft, revision: number): string {
  const payload: Draft = {
    id: draft.id,
    kind: draft.kind,
    ...Object.fromEntries([...CHOICE_FIELDS, 'format' as const]
      .filter((field) => field !== 'zone' && draft[field]).map((field) => [field, draft[field]])),
    revision,
    title: draft.title,
    description: draft.description,
    players: draft.players,
    zone: draft.zone,
    steps: [...draft.steps],
    coaching: [...draft.coaching],
    mistakes: [...draft.mistakes],
    easier: [...draft.easier],
    harder: [...draft.harder],
    variants: [...draft.variants],
    access: draft.access,
    projectId: draft.projectId,
    board: draft.board,
    ...(draft.translations ? { translations: draft.translations } : {}),
  };
  try {
    return JSON.stringify(payload);
  } catch (error) {
    throw new DraftStorageError(
      'invalid-draft',
      `Draft cannot be serialized to JSON: ${describeError(error)}`,
    );
  }
}

/**
 * Loads all valid drafts from localStorage.
 *
 * Corrupted entries are skipped and left untouched in localStorage. If storage
 * itself cannot be accessed the error is thrown so the caller can show it.
 */
export function loadDrafts(): Draft[] {
  const storage = getStorage();
  const keys: string[] = [];
  try {
    const length = storage.length;
    for (let index = 0; index < length; index += 1) {
      const key = storage.key(index);
      if (key !== null && key.startsWith(DRAFT_STORAGE_PREFIX)) keys.push(key);
    }
  } catch (error) {
    throw new DraftStorageError(
      'read-failed',
      `Could not list localStorage entries: ${describeError(error)}`,
    );
  }

  const drafts: Draft[] = [];
  for (const key of keys) {
    const raw = readItem(storage, key);
    if (raw === null) continue;
    const draft = parseStoredDraft(raw, key);
    if (draft) drafts.push(draft);
  }
  return drafts;
}

/**
 * Validates and saves a draft.
 *
 * - A new draft must have revision 0 and is returned with revision 0.
 * - An existing draft must carry the currently stored revision and is returned
 *   with revision incremented by one.
 * - Any revision mismatch throws DraftConflictError.
 * - A corrupted entry for the same id throws and is never overwritten.
 */
export function saveDraft(draft: Draft): Draft {
  const problem = draftValidationProblem(draft);
  if (problem !== null) {
    throw new DraftStorageError('invalid-draft', `Invalid draft: ${problem}`);
  }

  const storage = getStorage();
  const key = draftStorageKey(draft.id);
  const raw = readItem(storage, key);

  let nextRevision: number;
  if (raw === null) {
    if (draft.revision !== 0) {
      throw new DraftConflictError(draft.id, 0, draft.revision);
    }
    nextRevision = 0;
  } else {
    const existing = parseStoredDraft(raw, key);
    if (!existing) {
      throw new DraftStorageError(
        'corrupted',
        `Stored draft "${draft.id}" is corrupted; refusing to overwrite it`,
      );
    }
    if (draft.revision !== existing.revision) {
      throw new DraftConflictError(draft.id, existing.revision, draft.revision);
    }
    nextRevision = existing.revision + 1;
  }

  const serialized = serializeDraft(draft, nextRevision);
  try {
    storage.setItem(key, serialized);
  } catch (error) {
    throw new DraftStorageError(
      'write-failed',
      `Could not save draft "${draft.id}": ${describeError(error)}`,
    );
  }
  return JSON.parse(serialized) as Draft;
}
