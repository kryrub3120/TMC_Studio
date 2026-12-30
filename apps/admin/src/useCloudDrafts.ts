import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { CloudSession } from "./cloud";
import {
  newDraft,
  draftFingerprint,
  duplicateDraft,
  newDraftId,
} from "./site";
import { isDraftKind, type Draft } from "./types";

export const FORBIDDEN_ACTION_ERROR = "forbidden";
export const CONFLICT_NOT_FOUND_ERROR = "conflict-not-found";
export const DELETE_CONFLICT_ERROR = "delete-conflict";

/** Keeps only known library kinds and removes duplicates. */
export function normalizeKinds(kinds: readonly unknown[]): Draft["kind"][] {
  const result: Draft["kind"][] = [];
  for (const kind of kinds) {
    if (isDraftKind(kind) && !result.includes(kind)) {
      result.push(kind);
    }
  }
  return result;
}

export type CloudSaveState =
  "idle" | "pending" | "saving" | "saved" | "error" | "conflict";

export interface CloudDraftStatus {
  state: CloudSaveState;
  message?: string;
}

export interface CloudDraftsSnapshot {
  loading: boolean;
  loadError: string | null;
  actionError: string | null;
  selectedId: string | null;
  draft: Draft | null;
  drafts: Draft[];
  status: CloudDraftStatus;
  pendingCount: number;
  conflictId: string | null;
  resolvingConflict: boolean;
}

export const EMPTY_CLOUD_SNAPSHOT: CloudDraftsSnapshot = {
  loading: true,
  loadError: null,
  actionError: null,
  selectedId: null,
  draft: null,
  drafts: [],
  status: { state: "idle" },
  pendingCount: 0,
  conflictId: null,
  resolvingConflict: false,
};

type RecordStatus =
  "clean" | "pending" | "saving" | "saved" | "error" | "conflict";

interface DraftRecord {
  /** Last version confirmed by the server (or the revision-0 placeholder). */
  base: Draft;
  /** Latest working copy, including unsaved local edits. */
  current: Draft;
  /** False until a new draft has been stored by the server at least once. */
  persisted: boolean;
  dirty: boolean;
  status: RecordStatus;
  error?: string;
}

export interface CloudDraftControllerOptions {
  autosaveDelayMs?: number;
}

export type ConflictStrategy = "keep-local" | "use-server";

export type CloudSaveOutcome = "saved" | "error" | "conflict";

function cloneDraft(draft: Draft): Draft {
  let board = draft.board;
  if (board) {
    try {
      board =
        typeof structuredClone === "function"
          ? structuredClone(board)
          : (JSON.parse(JSON.stringify(board)) as Draft["board"]);
    } catch {
      /* keep the original board when it cannot be cloned */
    }
  }
  return {
    ...draft,
    steps: [...draft.steps],
    coaching: [...draft.coaching],
    mistakes: [...draft.mistakes],
    easier: [...draft.easier],
    harder: [...draft.harder],
    variants: [...draft.variants],
    board,
  };
}

function sameContent(a: Draft, b: Draft): boolean {
  return draftFingerprint(a) === draftFingerprint(b);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isConflictError(error: unknown): boolean {
  return (
    error instanceof Error && error.message.trim().toLowerCase() === "conflict"
  );
}

/**
 * Framework-agnostic async engine for cloud drafts.
 *
 * - One serialized write queue shared by all drafts; edits made while a save
 *   is in flight are coalesced and saved with the revision returned by the
 *   server, so no keystroke is ever dropped.
 * - Autosave is debounced per draft; switching drafts flushes scheduled writes
 *   but never discards working copies kept in memory.
 * - A conflict (`Error("conflict")`) keeps the local copy, marks the draft as
 *   conflicted and waits for an explicit `resolveConflict` decision.
 * - Any other save failure pauses the queue, keeps the draft dirty and retries
 *   on `resume()` (browser online event or manual save).
 * - State is scoped to one user id; `dispose()` ignores late responses.
 */
export class CloudDraftController {
  readonly userId: string;
  private session: CloudSession;
  private readonly autosaveDelayMs: number;
  private readonly records = new Map<string, DraftRecord>();
  private order: string[] = [];
  private selectedId: string | null = null;
  private queue: string[] = [];
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private pumping = false;
  private paused = false;
  private loading = false;
  private loaded = false;
  private loadError: string | null = null;
  private actionError: string | null = null;
  private resolvingId: string | null = null;
  private readonly saveWaiters = new Map<
    string,
    Array<(outcome: CloudSaveOutcome) => void>
  >();
  private deletingId: string | null = null;
  private saving: Promise<void> = Promise.resolve();
  private generation = 0;
  private disposed = false;
  private snapshot: CloudDraftsSnapshot;
  private readonly listeners = new Set<() => void>();

  constructor(
    session: CloudSession,
    options: CloudDraftControllerOptions = {},
  ) {
    this.session = session;
    this.userId = session.userId;
    this.autosaveDelayMs = options.autosaveDelayMs ?? 600;
    this.snapshot = this.buildSnapshot();
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  /** Accepts fresh callbacks for the same user only; other users are ignored. */
  setSession(session: CloudSession): void {
    if (session.userId !== this.userId) return;
    const before = normalizeKinds(this.session.kinds).join(",");
    this.session = session;
    const after = normalizeKinds(session.kinds).join(",");
    if (before !== after) this.emit();
  }

  subscribe(listener: () => void): () => void {
    if (this.disposed) return () => undefined;
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): CloudDraftsSnapshot {
    return this.snapshot;
  }

  start(): Promise<void> {
    if (this.disposed) return Promise.resolve();
    if (this.loaded) return Promise.resolve();
    this.loaded = true;
    return this.load();
  }

  retryLoad(): Promise<void> {
    if (this.disposed) return Promise.resolve();
    return this.load();
  }

  private async load(): Promise<void> {
    const gen = ++this.generation;
    this.loading = true;
    this.loadError = null;
    this.emit();
    try {
      const drafts = await this.session.list();
      if (gen !== this.generation || this.disposed) return;
      this.settleAllWaiters("error");
      this.clearTimers();
      this.records.clear();
      this.order = [];
      this.queue = [];
      const allowed = new Set(normalizeKinds(this.session.kinds));
      for (const draft of drafts) {
        if (!draft || typeof draft.id !== "string") continue;
        if (!allowed.has(draft.kind)) continue;
        if (this.records.has(draft.id)) continue;
        const base = cloneDraft(draft);
        this.records.set(draft.id, {
          base,
          current: cloneDraft(base),
          persisted: true,
          dirty: false,
          status: "clean",
        });
        this.order.push(draft.id);
      }
      this.selectedId = this.order[0] ?? null;
      this.loading = false;
      this.loadError = null;
      this.emit();
    } catch (error) {
      if (gen !== this.generation || this.disposed) return;
      this.loading = false;
      this.loadError = describeError(error);
      this.emit();
    }
  }

  selectDraft(id: string): void {
    if (this.disposed || id === this.selectedId) return;
    if (!this.records.has(id)) return;
    // Switching must never lose edits: flush scheduled writes before moving on.
    this.flushScheduled();
    this.actionError = null;
    this.selectedId = id;
    this.emit();
  }

  createDraft(kind: Draft["kind"]): void {
    if (this.loading || this.loadError || this.disposed) return;
    const allowed = normalizeKinds(this.session.kinds);
    if (!allowed.includes(kind)) {
      this.actionError = FORBIDDEN_ACTION_ERROR;
      this.emit();
      return;
    }
    this.actionError = null;
    const fresh = newDraft(kind);
    const base = cloneDraft(fresh);
    this.records.set(fresh.id, {
      base,
      current: fresh,
      persisted: false,
      dirty: true,
      status: "pending",
    });
    this.order.push(fresh.id);
    this.selectedId = fresh.id;
    this.enqueue(fresh.id);
    this.emit();
    void this.pump();
  }

  duplicateSelected(copySuffix: string, untitled: string): void {
    if (this.disposed) return;
    const source = this.selectedId
      ? this.records.get(this.selectedId)
      : undefined;
    if (!source) return;
    const allowed = normalizeKinds(this.session.kinds);
    if (!allowed.includes(source.current.kind)) {
      this.actionError = FORBIDDEN_ACTION_ERROR;
      this.emit();
      return;
    }
    this.actionError = null;
    const cloned = duplicateDraft(
      source.current,
      newDraftId(),
      copySuffix,
      untitled,
    );
    const current = cloneDraft({ ...cloned, revision: 0 });
    const base = cloneDraft(current);
    this.records.set(current.id, {
      base,
      current,
      persisted: false,
      dirty: true,
      status: "pending",
    });
    this.order.push(current.id);
    this.selectedId = current.id;
    this.enqueue(current.id);
    this.emit();
    void this.pump();
  }

  /** Deletes the selected draft on the server first, so a failure leaves it in the list. */
  async deleteSelected(): Promise<boolean> {
    const id = this.selectedId;
    const record = id ? this.records.get(id) : undefined;
    if (this.disposed || !id || !record || this.deletingId || this.resolvingId) return false;
    this.deletingId = id;
    this.actionError = null;
    this.clearTimer(id);
    this.emit();
    try {
      // Unsaved text goes with the draft. A save already on its way must finish, as it moves the revision.
      await this.saving;
      if (this.disposed) return false;
      if (record.persisted) await this.session.remove(record.base);
      if (this.disposed) return false;
      const index = this.order.indexOf(id);
      this.order = this.order.filter((item) => item !== id);
      this.queue = this.queue.filter((item) => item !== id);
      this.records.delete(id);
      this.clearTimer(id);
      // A failed save of this draft no longer holds back the others.
      if (record.status === "error") this.paused = false;
      this.settleWaiters(id, "error");
      if (this.selectedId === id) this.selectedId = this.order[index] ?? this.order[index - 1] ?? null;
      return true;
    } catch (error) {
      if (this.disposed) return false;
      this.actionError = isConflictError(error) ? DELETE_CONFLICT_ERROR : describeError(error);
      if (record.dirty && record.status !== "conflict") this.scheduleAutosave(id);
      return false;
    } finally {
      this.deletingId = null;
      this.emit();
      void this.pump();
    }
  }

  updateDraft(next: Draft): void {
    if (this.disposed || next.id === this.deletingId) return;
    const record = this.records.get(next.id);
    if (!record) return;
    record.current = { ...next, revision: record.base.revision };
    record.dirty =
      !record.persisted || !sameContent(record.current, record.base);
    if (!record.dirty) {
      record.status = "clean";
      record.error = undefined;
      this.clearTimer(next.id);
    } else if (record.status === "conflict") {
      // Keep the conflict visible; the user decides which version wins.
    } else if (record.status === "saving") {
      // The in-flight save will enqueue a follow-up with the latest content.
    } else if (this.paused) {
      record.status = "error";
    } else {
      record.status = "pending";
      this.scheduleAutosave(next.id);
    }
    this.emit();
  }

  private scheduleAutosave(id: string): void {
    this.clearTimer(id);
    const timer = setTimeout(() => {
      this.timers.delete(id);
      this.flush(id);
    }, this.autosaveDelayMs);
    this.timers.set(id, timer);
  }

  private clearTimer(id: string): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }

  private clearTimers(): void {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }

  private flushScheduled(): void {
    for (const id of Array.from(this.timers.keys())) {
      this.clearTimer(id);
      this.flush(id);
    }
  }

  private flush(id: string): void {
    if (this.disposed) return;
    const record = this.records.get(id);
    if (!record || !record.dirty) return;
    if (record.status === "conflict" || this.paused) return;
    if (record.status === "error") record.status = "pending";
    this.enqueue(id);
    this.emit();
    void this.pump();
  }

  private enqueue(id: string): void {
    if (!this.queue.includes(id)) this.queue.push(id);
  }

  private async pump(): Promise<void> {
    if (this.pumping || this.disposed || this.paused) return;
    this.pumping = true;
    try {
      while (!this.disposed && !this.paused) {
        const id = this.queue.shift();
        if (id === undefined) break;
        // An edit made during a save would otherwise be written again while the draft is being deleted.
        if (id === this.deletingId) continue;
        const record = this.records.get(id);
        if (!record) {
          this.settleWaiters(id, "error");
          continue;
        }
        if (record.status === "conflict") {
          this.settleWaiters(id, "conflict");
          continue;
        }
        if (!record.dirty) {
          this.settleWaiters(id, "saved");
          continue;
        }

        const payload: Draft = {
          ...record.current,
          revision: record.base.revision,
        };
        record.status = "saving";
        record.error = undefined;
        this.emit();

        let saved: Draft | undefined;
        try {
          const request = this.session.save(cloneDraft(payload));
          this.saving = request.then(() => undefined, () => undefined);
          saved = await request;
        } catch (error) {
          if (this.disposed) return;
          if (isConflictError(error)) {
            record.status = "conflict";
            record.error = "conflict";
            record.dirty = true;
            this.emit();
            this.settleWaiters(id, "conflict");
            continue;
          }
          record.status = "error";
          record.error = describeError(error);
          record.dirty = true;
          this.paused = true;
          this.queue.unshift(id);
          this.emit();
          this.settleAllWaiters("error");
          break;
        }
        if (this.disposed) return;
        if (
          !saved ||
          saved.id !== payload.id ||
          typeof saved.revision !== "number"
        ) {
          record.status = "error";
          record.error = "invalid save response";
          record.dirty = true;
          this.paused = true;
          this.queue.unshift(id);
          this.emit();
          this.settleAllWaiters("error");
          break;
        }

        const savedCopy = cloneDraft(saved);
        record.base = savedCopy;
        record.persisted = true;
        if (sameContent(record.current, payload)) {
          record.current = cloneDraft(savedCopy);
        } else {
          record.current = { ...record.current, revision: savedCopy.revision };
        }
        record.dirty = !sameContent(record.current, record.base);
        record.error = undefined;
        if (record.dirty) {
          record.status = "pending";
          this.enqueue(id);
        } else {
          record.status = "saved";
        }
        this.emit();
        if (!record.dirty) this.settleWaiters(id, "saved");
      }
    } finally {
      this.pumping = false;
      this.emit();
    }
  }

  /** Manual save: saves the selected draft now and retries the paused queue. */
  saveNow(): void {
    if (this.disposed) return;
    const id = this.selectedId;
    if (!id) return;
    this.clearTimer(id);
    const record = this.records.get(id);
    if (!record) return;
    if (record.status === "conflict") return;
    if (!record.dirty) {
      record.status = "saved";
      record.error = undefined;
      this.emit();
      return;
    }
    this.paused = false;
    for (const [recordId, item] of this.records) {
      if (!item.dirty || item.status === "conflict") continue;
      if (item.status === "error") item.status = "pending";
      this.enqueue(recordId);
    }
    this.emit();
    void this.pump();
  }

  /**
   * Manual save that resolves only when the selected draft is confirmed by the
   * server (or fails / conflicts). Used before closing the board dialog: the
   * local working copy (including a new drawing) stays in memory either way.
   */
  async saveSelected(): Promise<CloudSaveOutcome> {
    if (this.disposed) return "error";
    const id = this.selectedId;
    if (!id) return "error";
    const record = this.records.get(id);
    if (!record) return "error";
    if (record.status === "conflict") return "conflict";
    if (!record.dirty) {
      record.status = "saved";
      record.error = undefined;
      this.emit();
      return "saved";
    }
    const outcome = this.waitForSave(id);
    this.saveNow();
    return outcome;
  }

  private waitForSave(id: string): Promise<CloudSaveOutcome> {
    return new Promise((resolve) => {
      const waiters = this.saveWaiters.get(id);
      if (waiters) waiters.push(resolve);
      else this.saveWaiters.set(id, [resolve]);
    });
  }

  private settleWaiters(id: string, outcome: CloudSaveOutcome): void {
    const waiters = this.saveWaiters.get(id);
    if (!waiters) return;
    this.saveWaiters.delete(id);
    for (const resolve of waiters) resolve(outcome);
  }

  private settleAllWaiters(outcome: CloudSaveOutcome): void {
    const pending = Array.from(this.saveWaiters.values());
    this.saveWaiters.clear();
    for (const waiters of pending) {
      for (const resolve of waiters) resolve(outcome);
    }
  }

  /** Retries queued and failed writes (browser online event or manual retry). */
  resume(): void {
    if (this.disposed) return;
    this.paused = false;
    for (const [id, record] of this.records) {
      if (!record.dirty || record.status === "conflict") continue;
      if (record.status === "saving") continue;
      this.clearTimer(id);
      if (record.status === "error") record.status = "pending";
      this.enqueue(id);
    }
    this.emit();
    void this.pump();
  }

  async resolveConflict(strategy: ConflictStrategy): Promise<void> {
    if (this.disposed) return;
    const id = this.selectedId;
    if (!id) return;
    const record = this.records.get(id);
    if (!record || record.status !== "conflict" || this.resolvingId) return;
    this.resolvingId = id;
    this.actionError = null;
    this.emit();
    try {
      const drafts = await this.session.list();
      if (this.disposed) return;
      const allowed = new Set(normalizeKinds(this.session.kinds));
      const server = drafts.find(
        (item) => item && item.id === id && allowed.has(item.kind),
      );
      if (!server) {
        this.actionError = CONFLICT_NOT_FOUND_ERROR;
        return;
      }
      const serverCopy = cloneDraft(server);
      if (strategy === "use-server") {
        record.base = serverCopy;
        record.current = cloneDraft(serverCopy);
        record.persisted = true;
        record.dirty = false;
        record.status = "clean";
        record.error = undefined;
        this.paused = false;
        return;
      }
      // keep-local: adopt the latest revision, then save the local content.
      record.base = serverCopy;
      record.persisted = true;
      record.current = { ...record.current, revision: serverCopy.revision };
      record.dirty = !sameContent(record.current, record.base);
      record.error = undefined;
      this.paused = false;
      if (record.dirty) {
        record.status = "pending";
        this.enqueue(id);
        this.emit();
        void this.pump();
      } else {
        record.status = "saved";
      }
    } catch (error) {
      if (this.disposed) return;
      this.actionError = describeError(error);
    } finally {
      if (this.resolvingId === id) this.resolvingId = null;
      this.emit();
    }
  }

  /** Drops timers, ignores in-flight responses and detaches all listeners. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.generation += 1;
    this.clearTimers();
    this.queue = [];
    this.resolvingId = null;
    this.settleAllWaiters("error");
    this.listeners.clear();
  }

  private buildSnapshot(): CloudDraftsSnapshot {
    const selected = this.selectedId
      ? this.records.get(this.selectedId)
      : undefined;
    const allowed = new Set(normalizeKinds(this.session.kinds));
    const drafts: Draft[] = [];
    let pendingCount = 0;
    let conflictId: string | null = null;
    for (const id of this.order) {
      const record = this.records.get(id);
      if (!record) continue;
      if (allowed.has(record.current.kind)) drafts.push(record.current);
      if (record.dirty) pendingCount += 1;
      if (record.status === "conflict" && conflictId === null) {
        conflictId = id;
      }
    }
    const status: CloudDraftStatus = selected
      ? {
          state: selected.status === "clean" ? "idle" : selected.status,
          message: selected.error,
        }
      : { state: "idle" };
    return {
      loading: this.loading,
      loadError: this.loadError,
      actionError: this.actionError,
      selectedId: this.selectedId,
      draft: selected ? selected.current : null,
      drafts,
      status,
      pendingCount,
      conflictId,
      resolvingConflict: this.resolvingId !== null,
    };
  }

  private emit(): void {
    if (this.disposed) return;
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) listener();
  }
}

export interface UseCloudDraftsOptions {
  autosaveDelayMs?: number;
}

export interface CloudDraftsHookResult extends CloudDraftsSnapshot {
  allowedKinds: Draft["kind"][];
  selectDraft: (id: string) => void;
  createDraft: (kind: Draft["kind"]) => void;
  duplicateSelected: (copySuffix: string, untitled: string) => void;
  updateDraft: (next: Draft) => void;
  deleteSelected: () => Promise<boolean>;
  saveNow: () => void;
  saveSelected: () => Promise<CloudSaveOutcome>;
  /** Saves the selected draft and returns it as the server has it, or null when that failed. */
  saveForPublish: () => Promise<Draft | null>;
  retryLoad: () => void;
  resolveConflictKeepLocal: () => void;
  resolveConflictUseServer: () => void;
}

/**
 * React binding for one signed-in user: creates a controller per `userId`
 * (so switching accounts never leaks drafts), subscribes to its snapshots and
 * forwards browser online/offline and unload signals.
 */
export function useCloudDrafts(
  session: CloudSession,
  options: UseCloudDraftsOptions = {},
): CloudDraftsHookResult {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const [controller, setController] = useState<CloudDraftController | null>(
    null,
  );

  useEffect(() => {
    const engine = new CloudDraftController(sessionRef.current, {
      autosaveDelayMs: optionsRef.current.autosaveDelayMs,
    });
    const handleOnline = () => engine.resume();
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (engine.getSnapshot().pendingCount > 0) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("beforeunload", handleBeforeUnload);
    setController(engine);
    void engine.start();
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      engine.dispose();
      setController((current) => (current === engine ? null : current));
    };
  }, [session.userId]);

  // Never expose a controller that belongs to a different signed-in user.
  const activeController =
    controller && controller.userId === session.userId ? controller : null;

  useEffect(() => {
    activeController?.setSession(session);
  }, [activeController, session]);

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!activeController) return () => undefined;
      return activeController.subscribe(onStoreChange);
    },
    [activeController],
  );
  const getSnapshot = useCallback(
    () =>
      activeController ? activeController.getSnapshot() : EMPTY_CLOUD_SNAPSHOT,
    [activeController],
  );
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const actions = useMemo(
    () => ({
      selectDraft: (id: string) => activeController?.selectDraft(id),
      createDraft: (kind: Draft["kind"]) => activeController?.createDraft(kind),
      duplicateSelected: (copySuffix: string, untitled: string) =>
        activeController?.duplicateSelected(copySuffix, untitled),
      updateDraft: (next: Draft) => activeController?.updateDraft(next),
      deleteSelected: async () => (await activeController?.deleteSelected()) ?? false,
      saveNow: () => activeController?.saveNow(),
      saveSelected: () =>
        activeController
          ? activeController.saveSelected()
          : Promise.resolve<CloudSaveOutcome>("error"),
      saveForPublish: async () => {
        if (!activeController) return null;
        const id = activeController.getSnapshot().selectedId;
        const outcome = await activeController.saveSelected();
        const { draft } = activeController.getSnapshot();
        return outcome === "saved" && draft?.id === id ? draft : null;
      },
      retryLoad: () => {
        void activeController?.retryLoad();
      },
      resolveConflictKeepLocal: () => {
        void activeController?.resolveConflict("keep-local");
      },
      resolveConflictUseServer: () => {
        void activeController?.resolveConflict("use-server");
      },
    }),
    [activeController],
  );

  const allowedKinds = useMemo(
    () => normalizeKinds(session.kinds),
    [session.kinds],
  );

  return { ...snapshot, allowedKinds, ...actions };
}
