import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { BoardDocument } from "@tmc/core";
import type { Draft } from "./types";
import {
  CloudDraftController,
  DELETE_CONFLICT_ERROR,
  normalizeKinds,
  type CloudDraftControllerOptions,
} from "./useCloudDrafts";
import { CLOUD_COPY } from "./CloudWorkspace";
import { BoardDialog } from "./BoardDialog";
import { tools } from "./boardCopy";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function makeDraft(overrides: Partial<Draft> = {}): Draft {
  return {
    id: "draft-1",
    kind: "rondo",
    revision: 1,
    title: "Rondo 4v2",
    description: "Quick passing under pressure",
    players: "4v2 + 2 neutrals",
    zone: "middle third",
    steps: ["Pass around the square"],
    coaching: ["Scan shoulders"],
    mistakes: ["Heavy first touch"],
    easier: ["Bigger square"],
    harder: ["One-touch limit"],
    variants: ["6v2"],
    access: "free",
    projectId: null,
    board: null,
    ...overrides,
  };
}

const sampleBoard: BoardDocument = {
  version: "1.0.0",
  name: "Rondo 4v2 board",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  currentStepIndex: 0,
  steps: [{ id: "step-1", name: "Setup", elements: [], duration: 0 }],
  pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function flush(times = 8): Promise<void> {
  for (let index = 0; index < times; index += 1) await Promise.resolve();
}

async function settle(
  condition: () => boolean,
  message = "condition was not met",
): Promise<void> {
  for (let index = 0; index < 80; index += 1) {
    if (condition()) return;
    await Promise.resolve();
  }
  throw new Error(message);
}

/** In-memory fake of the cloud RPC contract ({list, save}) for offline tests. */
class FakeCloud {
  server = new Map<string, Draft>();
  saveCalls: Draft[] = [];
  listCalls = 0;
  userId = "user-1";
  email = "owner@example.test";
  owner = true;
  kinds: Draft["kind"][] = ["rondo", "throwin"];
  signOutCalls = 0;
  listImpl: (() => Promise<Draft[]>) | null = null;
  saveImpl: ((draft: Draft) => Promise<Draft>) | null = null;
  removeCalls: Draft[] = [];
  removeError: Error | null = null;

  seed(draft: Draft): void {
    this.server.set(draft.id, clone(draft));
  }

  list = async (): Promise<Draft[]> => {
    this.listCalls += 1;
    if (this.listImpl) return this.listImpl();
    return Array.from(this.server.values()).map(clone);
  };

  save = async (draft: Draft): Promise<Draft> => {
    this.saveCalls.push(clone(draft));
    if (this.saveImpl) return this.saveImpl(draft);
    return this.defaultSave(draft);
  };

  remove = async (draft: Draft): Promise<void> => {
    this.removeCalls.push(clone(draft));
    if (this.removeError) throw this.removeError;
    if (this.server.get(draft.id)?.revision !== draft.revision) throw new Error("conflict");
    this.server.delete(draft.id);
  };

  defaultSave(draft: Draft): Draft {
    const existing = this.server.get(draft.id);
    if (!existing) {
      if (draft.revision !== 0) throw new Error("conflict");
      const saved = { ...clone(draft), revision: 1 };
      this.server.set(draft.id, clone(saved));
      return clone(saved);
    }
    if (draft.revision !== existing.revision) throw new Error("conflict");
    const saved = { ...clone(draft), revision: existing.revision + 1 };
    this.server.set(draft.id, clone(saved));
    return clone(saved);
  }

  session() {
    return {
      userId: this.userId,
      email: this.email,
      owner: this.owner,
      role: this.owner ? "owner" as const : null,
      roles: [],
      billing: async <T,>() => ({}) as T,
      offers: async <T,>() => ({}) as T,
      buffer: async <T,>() => ({}) as T,
      translate: async () => [],
      kinds: this.kinds,
      list: this.list,
      save: this.save,
      remove: this.remove,
      publications: async () => [],
      publish: async () => ({}),
      read: async () => ({}),
      payments: async () => { throw new Error("unused"); },
      checkServices: async () => {},
      newsletter: async () => { throw new Error("unused"); },
      invite: async () => { throw new Error("unused"); },
      clubAction: async () => { throw new Error("unused"); },
      signOut: async () => {
        this.signOutCalls += 1;
      },
    };
  }
}

function makeController(
  cloud: FakeCloud,
  options: CloudDraftControllerOptions = {},
): CloudDraftController {
  return new CloudDraftController(cloud.session(), options);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("normalizeKinds", () => {
  it("keeps only known unique library kinds", () => {
    expect(
      normalizeKinds(["rondo", "throwin", "defence", "defence", "rondo", "other", null]),
    ).toEqual(["rondo", "throwin", "defence"]);
    expect(normalizeKinds([])).toEqual([]);
  });
});

describe("CloudDraftController loading", () => {
  it("loads only drafts from allowed libraries and selects the first one", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 2 }));
    cloud.seed(makeDraft({ id: "b", kind: "throwin", revision: 1 }));
    cloud.seed(makeDraft({ id: "c", kind: "throwin", revision: 4 }));
    cloud.kinds = ["rondo"];
    const controller = makeController(cloud);

    await controller.start();

    const snap = controller.getSnapshot();
    expect(cloud.listCalls).toBe(1);
    expect(snap.drafts.map((draft) => draft.id)).toEqual(["a"]);
    expect(snap.selectedId).toBe("a");
    expect(snap.draft?.revision).toBe(2);
    expect(snap.loading).toBe(false);
    expect(snap.status.state).toBe("idle");
    expect(cloud.saveCalls).toHaveLength(0);
    controller.dispose();
  });

  it("exposes load errors, keeps them on screen and retries on demand", async () => {
    const cloud = new FakeCloud();
    let fail = true;
    cloud.listImpl = async () => {
      if (fail) throw new Error("list offline");
      return [makeDraft({ id: "a" })];
    };
    const controller = makeController(cloud);

    await controller.start();
    expect(controller.getSnapshot().loading).toBe(false);
    expect(controller.getSnapshot().loadError).toBe("list offline");

    fail = false;
    await controller.retryLoad();
    const snap = controller.getSnapshot();
    expect(snap.loadError).toBeNull();
    expect(snap.selectedId).toBe("a");
    controller.dispose();
  });
});

describe("CloudDraftController deletes drafts", () => {
  const two = async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 2 }));
    cloud.seed(makeDraft({ id: "b", revision: 4 }));
    const controller = makeController(cloud);
    await controller.start();
    return { cloud, controller };
  };

  it("removes the selected draft and opens the next one", async () => {
    const { cloud, controller } = await two();
    expect(await controller.deleteSelected()).toBe(true);
    expect(cloud.removeCalls.map(({ id, revision }) => [id, revision])).toEqual([["a", 2]]);
    expect(controller.getSnapshot().selectedId).toBe("b");
    expect(await controller.deleteSelected()).toBe(true);
    expect(controller.getSnapshot().selectedId).toBeNull();
    expect(cloud.server.size).toBe(0);
    controller.dispose();
  });

  it("keeps the draft and its unsaved text when the server refuses", async () => {
    const { cloud, controller } = await two();
    cloud.removeError = new Error("drill-in-use");
    controller.updateDraft({ ...controller.getSnapshot().draft!, title: "Edited" });
    expect(await controller.deleteSelected()).toBe(false);
    expect(controller.getSnapshot().actionError).toBe("drill-in-use");
    expect(controller.getSnapshot().draft?.title).toBe("Edited");
    controller.saveNow();
    await settle(() => cloud.server.get("a")?.title === "Edited");
    controller.dispose();
  });

  it("does not delete a version changed elsewhere", async () => {
    const { cloud, controller } = await two();
    cloud.seed(makeDraft({ id: "a", revision: 3 }));
    expect(await controller.deleteSelected()).toBe(false);
    expect(controller.getSnapshot().actionError).toBe(DELETE_CONFLICT_ERROR);
    expect(cloud.server.has("a")).toBe(true);
    controller.dispose();
  });

  it("waits for a save in flight, then deletes the saved revision without saving again", async () => {
    const { cloud, controller } = await two();
    let release = () => {};
    const gate = new Promise<void>((resolve) => { release = resolve; });
    cloud.saveImpl = async (draft) => { await gate; return cloud.defaultSave(draft); };
    controller.updateDraft({ ...controller.getSnapshot().draft!, title: "One" });
    controller.saveNow();
    controller.updateDraft({ ...controller.getSnapshot().draft!, title: "Two" });
    const deleting = controller.deleteSelected();
    await flush();
    expect(cloud.removeCalls).toHaveLength(0);
    release();
    expect(await deleting).toBe(true);
    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.removeCalls[0].revision).toBe(3);
    expect(cloud.server.has("a")).toBe(false);
    controller.dispose();
  });

  it("drops a draft that never reached the server and lets the others save", async () => {
    const { cloud, controller } = await two();
    cloud.saveImpl = async () => { throw new Error("offline"); };
    controller.createDraft("rondo");
    await settle(() => controller.getSnapshot().status.state === "error");
    cloud.saveImpl = null;
    expect(await controller.deleteSelected()).toBe(true);
    expect(cloud.removeCalls).toHaveLength(0);
    controller.updateDraft({ ...controller.getSnapshot().draft!, title: "Next" });
    await controller.saveSelected();
    expect(Array.from(cloud.server.values()).some((draft) => draft.title === "Next")).toBe(true);
    controller.dispose();
  });
});

describe("CloudDraftController creates drafts at revision 0", () => {
  it("sends a new draft at revision 0 and adopts the returned revision 1", async () => {
    const cloud = new FakeCloud();
    const controller = makeController(cloud);
    await controller.start();

    controller.createDraft("rondo");
    const created = controller.getSnapshot().draft;
    expect(created).not.toBeNull();
    expect(created?.revision).toBe(0);
    expect(created?.kind).toBe("rondo");
    expect(controller.getSnapshot().drafts).toHaveLength(1);

    await settle(() => controller.getSnapshot().status.state === "saved");
    const snap = controller.getSnapshot();
    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.saveCalls[0].id).toBe(created?.id);
    expect(cloud.saveCalls[0].revision).toBe(0);
    expect(snap.draft?.revision).toBe(1);
    expect(snap.drafts[0].revision).toBe(1);
    expect(snap.pendingCount).toBe(0);
    expect(cloud.server.get(created!.id)?.revision).toBe(1);
    controller.dispose();
  });

  it("duplicates the selected draft as a new revision 0 sent to the server", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 5, title: "Rondo 4v2" }));
    const controller = makeController(cloud);
    await controller.start();

    controller.duplicateSelected(" (copy)", "Untitled");
    const duplicate = controller.getSnapshot().draft;
    expect(duplicate?.id).not.toBe("a");
    expect(duplicate?.title).toBe("Rondo 4v2 (copy)");
    expect(duplicate?.revision).toBe(0);

    await settle(() => controller.getSnapshot().status.state === "saved");
    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.saveCalls[0].id).toBe(duplicate?.id);
    expect(cloud.saveCalls[0].revision).toBe(0);
    expect(controller.getSnapshot().draft?.revision).toBe(1);
    expect(controller.getSnapshot().drafts).toHaveLength(2);
    controller.dispose();
  });

  it("rejects creating or duplicating a library that is not allowed", async () => {
    const cloud = new FakeCloud();
    cloud.kinds = ["rondo"];
    cloud.seed(makeDraft({ id: "a", revision: 1 }));
    const controller = makeController(cloud);
    await controller.start();

    controller.createDraft("throwin");
    expect(controller.getSnapshot().drafts).toHaveLength(1);
    expect(controller.getSnapshot().actionError).toBe("forbidden");
    expect(cloud.saveCalls).toHaveLength(0);

    controller.duplicateSelected(" (copy)", "Untitled");
    await settle(() => controller.getSnapshot().status.state === "saved");
    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.saveCalls[0].kind).toBe("rondo");
    controller.dispose();
  });
});

describe("CloudDraftController autosave and write queue", () => {
  it("debounces autosave and coalesces rapid edits into one write", async () => {
    vi.useFakeTimers();
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Base" }));
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();
    const base = controller.getSnapshot().draft!;

    controller.updateDraft({ ...base, title: "First" });
    await vi.advanceTimersByTimeAsync(300);
    expect(cloud.saveCalls).toHaveLength(0);
    expect(controller.getSnapshot().status.state).toBe("pending");
    expect(controller.getSnapshot().pendingCount).toBe(1);

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "Second",
    });
    await vi.advanceTimersByTimeAsync(599);
    expect(cloud.saveCalls).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    await flush();
    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.saveCalls[0].title).toBe("Second");
    expect(cloud.saveCalls[0].revision).toBe(1);
    const snap = controller.getSnapshot();
    expect(snap.draft?.title).toBe("Second");
    expect(snap.draft?.revision).toBe(2);
    expect(snap.status.state).toBe("saved");
    expect(snap.pendingCount).toBe(0);
    controller.dispose();
  });

  it("saves immediately on manual save and queues edits made while saving", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Base" }));
    const first = deferred<Draft>();
    let call = 0;
    cloud.saveImpl = async (draft) => {
      call += 1;
      if (call === 1) return first.promise;
      return cloud.defaultSave(draft);
    };
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "Edit 1",
    });
    controller.saveNow();
    await flush();
    expect(cloud.saveCalls).toHaveLength(1);
    expect(controller.getSnapshot().status.state).toBe("saving");

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "Edit 2",
    });
    expect(controller.getSnapshot().draft?.title).toBe("Edit 2");

    const firstSaved: Draft = { ...clone(cloud.saveCalls[0]), revision: 2 };
    cloud.server.set("a", clone(firstSaved));
    first.resolve(firstSaved);
    await settle(() => controller.getSnapshot().draft?.revision === 3);

    expect(cloud.saveCalls).toHaveLength(2);
    expect(cloud.saveCalls[1].title).toBe("Edit 2");
    expect(cloud.saveCalls[1].revision).toBe(2);
    const snap = controller.getSnapshot();
    expect(snap.draft?.title).toBe("Edit 2");
    expect(snap.status.state).toBe("saved");
    expect(snap.pendingCount).toBe(0);
    controller.dispose();
  });

  it("serializes writes for multiple drafts through a single queue", async () => {
    const cloud = new FakeCloud();
    const gates: Array<{
      draft: Draft;
      deferred: ReturnType<typeof deferred<Draft>>;
    }> = [];
    cloud.saveImpl = (draft) => {
      const gate = deferred<Draft>();
      gates.push({ draft: clone(draft), deferred: gate });
      return gate.promise;
    };
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.createDraft("rondo");
    await flush();
    expect(gates).toHaveLength(1);

    controller.createDraft("throwin");
    await flush();
    expect(gates).toHaveLength(1);
    expect(controller.getSnapshot().pendingCount).toBe(2);

    const savedA: Draft = { ...clone(gates[0].draft), revision: 1 };
    cloud.server.set(savedA.id, clone(savedA));
    gates[0].deferred.resolve(savedA);
    await settle(() => gates.length === 2);
    expect(gates[1].draft.id).toBe(controller.getSnapshot().selectedId);
    expect(gates[1].draft.kind).toBe("throwin");
    expect(gates[1].draft.revision).toBe(0);

    const savedB: Draft = { ...clone(gates[1].draft), revision: 1 };
    cloud.server.set(savedB.id, clone(savedB));
    gates[1].deferred.resolve(savedB);
    await settle(() => controller.getSnapshot().status.state === "saved");
    const snap = controller.getSnapshot();
    expect(snap.pendingCount).toBe(0);
    expect(snap.drafts.map((draft) => draft.revision)).toEqual([1, 1]);
    controller.dispose();
  });
});

describe("CloudDraftController conflicts and offline failures", () => {
  it("keeps local edits on conflict and can save the local version", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Server v1" }));
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    cloud.seed(makeDraft({ id: "a", revision: 2, title: "Server v2" }));
    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "Local edit",
    });
    controller.saveNow();
    await settle(() => controller.getSnapshot().status.state === "conflict");

    let snap = controller.getSnapshot();
    expect(snap.conflictId).toBe("a");
    expect(snap.draft?.title).toBe("Local edit");
    expect(snap.pendingCount).toBe(1);
    expect(cloud.server.get("a")?.title).toBe("Server v2");

    await controller.resolveConflict("keep-local");
    await settle(() => controller.getSnapshot().status.state === "saved");
    expect(cloud.saveCalls[cloud.saveCalls.length - 1]).toMatchObject({
      id: "a",
      title: "Local edit",
      revision: 2,
    });
    snap = controller.getSnapshot();
    expect(snap.draft?.title).toBe("Local edit");
    expect(snap.draft?.revision).toBe(3);
    expect(snap.conflictId).toBeNull();
    expect(snap.pendingCount).toBe(0);
    expect(cloud.server.get("a")?.title).toBe("Local edit");
    controller.dispose();
  });

  it("can explicitly load the cloud version to resolve a conflict", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Server v1" }));
    const controller = makeController(cloud);
    await controller.start();

    cloud.seed(makeDraft({ id: "a", revision: 2, title: "Server v2" }));
    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "Local edit",
    });
    controller.saveNow();
    await settle(() => controller.getSnapshot().status.state === "conflict");

    await controller.resolveConflict("use-server");
    const snap = controller.getSnapshot();
    expect(snap.status.state).toBe("idle");
    expect(snap.draft?.title).toBe("Server v2");
    expect(snap.draft?.revision).toBe(2);
    expect(snap.pendingCount).toBe(0);
    expect(snap.conflictId).toBeNull();
    controller.dispose();
  });

  it("queues writes after a network failure and retries on resume", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Base" }));
    let offline = true;
    cloud.saveImpl = async (draft) => {
      if (offline) throw new Error("network down");
      return cloud.defaultSave(draft);
    };
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "Offline edit",
    });
    controller.saveNow();
    await settle(() => controller.getSnapshot().status.state === "error");

    let snap = controller.getSnapshot();
    expect(snap.status.message).toBe("network down");
    expect(snap.draft?.title).toBe("Offline edit");
    expect(snap.pendingCount).toBe(1);
    expect(snap.drafts[0].title).toBe("Offline edit");
    const callsWhileOffline = cloud.saveCalls.length;
    expect(callsWhileOffline).toBe(1);

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      description: "More offline",
    });
    expect(controller.getSnapshot().draft?.description).toBe("More offline");
    expect(controller.getSnapshot().pendingCount).toBe(1);
    expect(cloud.saveCalls).toHaveLength(callsWhileOffline);

    offline = false;
    controller.resume();
    await settle(() => controller.getSnapshot().status.state === "saved");
    snap = controller.getSnapshot();
    expect(snap.pendingCount).toBe(0);
    expect(cloud.server.get("a")?.title).toBe("Offline edit");
    expect(cloud.server.get("a")?.description).toBe("More offline");
    expect(cloud.server.get("a")?.revision).toBe(2);
    controller.dispose();
  });

  it("flushes pending edits when switching drafts and keeps every draft intact", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "A" }));
    cloud.seed(makeDraft({ id: "b", revision: 3, title: "B" }));
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "A edited",
    });
    controller.selectDraft("b");
    expect(controller.getSnapshot().draft?.id).toBe("b");
    expect(controller.getSnapshot().draft?.title).toBe("B");

    await settle(() => cloud.server.get("a")?.title === "A edited");
    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.saveCalls[0]).toMatchObject({
      id: "a",
      revision: 1,
      title: "A edited",
    });

    controller.selectDraft("a");
    expect(controller.getSnapshot().draft?.title).toBe("A edited");
    expect(controller.getSnapshot().draft?.revision).toBe(2);
    controller.dispose();
  });

  it("keeps unsaved edits when switching drafts while the network is down", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "A" }));
    cloud.seed(makeDraft({ id: "b", revision: 1, title: "B" }));
    let offline = true;
    cloud.saveImpl = async (draft) => {
      if (offline) throw new Error("offline");
      return cloud.defaultSave(draft);
    };
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "A unsaved",
    });
    controller.selectDraft("b");
    await settle(() => cloud.saveCalls.length === 1);
    controller.selectDraft("a");
    await settle(() => controller.getSnapshot().status.state === "error");
    expect(controller.getSnapshot().draft?.title).toBe("A unsaved");
    expect(controller.getSnapshot().pendingCount).toBe(1);

    offline = false;
    controller.resume();
    await settle(() => controller.getSnapshot().pendingCount === 0);
    expect(controller.getSnapshot().draft?.title).toBe("A unsaved");
    expect(cloud.server.get("a")?.title).toBe("A unsaved");
    controller.dispose();
  });
});

describe("CloudDraftController boards, isolation and disposal", () => {
  it("saves a diagram into the draft and keeps it in the payload", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Rondo" }));
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      board: sampleBoard,
      projectId: null,
    });
    controller.saveNow();
    await settle(() => controller.getSnapshot().status.state === "saved");

    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.saveCalls[0].board?.name).toBe("Rondo 4v2 board");
    expect(cloud.saveCalls[0].revision).toBe(1);
    expect(cloud.server.get("a")?.board?.steps[0].name).toBe("Setup");
    expect(controller.getSnapshot().draft?.revision).toBe(2);
    controller.dispose();
  });

  it("isolates users: other accounts' drafts and sessions never leak in", async () => {
    const cloudA = new FakeCloud();
    cloudA.kinds = ["rondo"];
    cloudA.seed(makeDraft({ id: "a", revision: 1, title: "User A draft" }));
    const cloudB = new FakeCloud();
    cloudB.userId = "user-2";
    cloudB.email = "editor@example.test";
    cloudB.owner = false;
    cloudB.kinds = ["throwin"];
    cloudB.seed(makeDraft({ id: "b", kind: "throwin", revision: 2 }));

    const controller = makeController(cloudA);
    await controller.start();
    controller.setSession(cloudB.session());

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      title: "A saved by A",
    });
    controller.saveNow();
    await settle(() => controller.getSnapshot().status.state === "saved");
    expect(cloudA.saveCalls).toHaveLength(1);
    expect(cloudB.saveCalls).toHaveLength(0);

    const other = makeController(cloudB);
    await other.start();
    expect(other.getSnapshot().drafts.map((draft) => draft.id)).toEqual(["b"]);
    expect(
      other.getSnapshot().drafts.every((draft) => draft.kind === "throwin"),
    ).toBe(true);
    expect(other.getSnapshot().draft?.title).not.toBe("A saved by A");
    controller.dispose();
    other.dispose();
  });

  it("ignores late responses after disposal and stops notifying listeners", async () => {
    const cloud = new FakeCloud();
    const gate = deferred<Draft>();
    cloud.saveImpl = () => gate.promise;
    const controller = makeController(cloud);
    await controller.start();
    const listener = vi.fn();
    controller.subscribe(listener);

    controller.createDraft("rondo");
    await flush();
    const created = controller.getSnapshot().draft!;
    const beforeDispose = listener.mock.calls.length;
    const snapshotBefore = controller.getSnapshot();

    controller.dispose();
    gate.resolve({ ...clone(created), revision: 1 });
    await flush(10);
    expect(controller.isDisposed).toBe(true);
    expect(controller.getSnapshot()).toBe(snapshotBefore);
    expect(listener.mock.calls.length).toBe(beforeDispose);
    expect(controller.subscribe(listener)).toBeTypeOf("function");
  });
});

describe("CloudDraftController confirmed board saves", () => {
  it("confirms a board save only after the cloud acknowledges it", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Rondo" }));
    const gate = deferred<Draft>();
    let call = 0;
    cloud.saveImpl = (draft) => {
      call += 1;
      if (call === 1) return gate.promise;
      return Promise.resolve(cloud.defaultSave(draft));
    };
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      board: sampleBoard,
      projectId: null,
    });
    let settled = false;
    const pending = controller.saveSelected().then((outcome) => {
      settled = true;
      return outcome;
    });
    await flush();

    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.saveCalls[0].board?.name).toBe("Rondo 4v2 board");
    expect(settled).toBe(false);
    expect(controller.getSnapshot().draft?.board?.name).toBe("Rondo 4v2 board");

    const saved: Draft = { ...clone(cloud.saveCalls[0]), revision: 2 };
    cloud.server.set("a", clone(saved));
    gate.resolve(saved);

    await expect(pending).resolves.toBe("saved");
    const snap = controller.getSnapshot();
    expect(snap.status.state).toBe("saved");
    expect(snap.draft?.board?.name).toBe("Rondo 4v2 board");
    expect(snap.draft?.revision).toBe(2);
    expect(snap.pendingCount).toBe(0);
    controller.dispose();
  });

  it("keeps the drawing in the draft when the cloud save fails and retries later", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Rondo" }));
    let offline = true;
    cloud.saveImpl = async (draft) => {
      if (offline) throw new Error("network down");
      return cloud.defaultSave(draft);
    };
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      board: sampleBoard,
      projectId: null,
    });
    await expect(controller.saveSelected()).resolves.toBe("error");

    let snap = controller.getSnapshot();
    expect(snap.status.state).toBe("error");
    expect(snap.status.message).toBe("network down");
    expect(snap.pendingCount).toBe(1);
    expect(snap.draft?.board?.name).toBe("Rondo 4v2 board");
    expect(snap.drafts[0].board?.name).toBe("Rondo 4v2 board");
    expect(cloud.saveCalls).toHaveLength(1);
    expect(cloud.server.get("a")?.board).toBeNull();

    offline = false;
    controller.resume();
    await settle(() => controller.getSnapshot().status.state === "saved");
    snap = controller.getSnapshot();
    expect(snap.pendingCount).toBe(0);
    expect(snap.draft?.board?.name).toBe("Rondo 4v2 board");
    expect(cloud.server.get("a")?.board?.steps[0].name).toBe("Setup");
    controller.dispose();
  });
});

describe("CloudDraftController board conflicts and duplicate saves", () => {
  it("reports a conflict and keeps the local drawing until it is resolved", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Server v1" }));
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    cloud.seed(makeDraft({ id: "a", revision: 2, title: "Server v2" }));
    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      board: sampleBoard,
      projectId: null,
    });
    await expect(controller.saveSelected()).resolves.toBe("conflict");
    let snap = controller.getSnapshot();
    expect(snap.status.state).toBe("conflict");
    expect(snap.draft?.board?.name).toBe("Rondo 4v2 board");
    expect(snap.pendingCount).toBe(1);

    await expect(controller.saveSelected()).resolves.toBe("conflict");
    expect(cloud.saveCalls).toHaveLength(1);

    await controller.resolveConflict("keep-local");
    await settle(() => controller.getSnapshot().status.state === "saved");
    snap = controller.getSnapshot();
    expect(snap.draft?.board?.name).toBe("Rondo 4v2 board");
    expect(cloud.server.get("a")?.board?.name).toBe("Rondo 4v2 board");
    controller.dispose();
  });

  it("coalesces repeated save requests into a single in-flight cloud write", async () => {
    const cloud = new FakeCloud();
    cloud.seed(makeDraft({ id: "a", revision: 1, title: "Rondo" }));
    const gates: Array<{
      draft: Draft;
      deferred: ReturnType<typeof deferred<Draft>>;
    }> = [];
    cloud.saveImpl = (draft) => {
      const gate = deferred<Draft>();
      gates.push({ draft: clone(draft), deferred: gate });
      return gate.promise;
    };
    const controller = makeController(cloud, { autosaveDelayMs: 600 });
    await controller.start();

    controller.updateDraft({
      ...controller.getSnapshot().draft!,
      board: sampleBoard,
      projectId: null,
    });
    const first = controller.saveSelected();
    const second = controller.saveSelected();
    await flush();
    expect(gates).toHaveLength(1);
    expect(cloud.saveCalls).toHaveLength(1);

    const saved: Draft = { ...clone(gates[0].draft), revision: 2 };
    cloud.server.set("a", clone(saved));
    gates[0].deferred.resolve(saved);

    await expect(Promise.all([first, second])).resolves.toEqual([
      "saved",
      "saved",
    ]);
    expect(cloud.saveCalls).toHaveLength(1);
    expect(controller.getSnapshot().draft?.revision).toBe(2);
    controller.dispose();
  });
});

describe("board dialog copy and storage note", () => {
  it("covers PL, EN and ES with the same shape and no empty texts", () => {
    const shape = (copy: Record<string, unknown>) => Object.keys(copy).sort();
    const base = shape(tools.pl as unknown as Record<string, unknown>);
    for (const lang of ["pl", "en", "es"] as const) {
      expect(shape(tools[lang] as unknown as Record<string, unknown>)).toEqual(
        base,
      );
      for (const [key, value] of Object.entries(tools[lang])) {
        expect(value.trim(), `${lang}.${key}`).not.toBe("");
      }
    }
  });

  it("shows the cloud note in cloud mode and the local note in the local prototype", () => {
    const common = {
      draft: makeDraft({ board: sampleBoard }),
      lang: "pl" as const,
      close: () => undefined,
      save: () => undefined,
    };
    const localHtml = renderToStaticMarkup(createElement(BoardDialog, common));
    expect(localHtml).toContain(tools.pl.local);

    const cloudHtml = renderToStaticMarkup(
      createElement(BoardDialog, {
        ...common,
        note: CLOUD_COPY.pl.boardNote,
      }),
    );
    expect(cloudHtml).toContain(CLOUD_COPY.pl.boardNote);
    expect(cloudHtml).not.toContain(tools.pl.local);
  });

  it("never labels the cloud storage note as local in any language", () => {
    for (const lang of ["pl", "en", "es"] as const) {
      const note = CLOUD_COPY[lang].boardNote.toLowerCase();
      expect(note).not.toBe(tools[lang].local.toLowerCase());
      expect(note).not.toContain("lokaln");
      expect(note).not.toContain("local");
    }
  });
});

describe("cloud copy", () => {
  it("covers PL, EN and ES with the same shape and no empty texts", () => {
    const shape = (copy: Record<string, unknown>) => Object.keys(copy).sort();
    const base = shape(CLOUD_COPY.pl as unknown as Record<string, unknown>);
    for (const lang of ["pl", "en", "es"] as const) {
      expect(
        shape(CLOUD_COPY[lang] as unknown as Record<string, unknown>),
      ).toEqual(base);
      for (const [key, value] of Object.entries(CLOUD_COPY[lang])) {
        if (typeof value === "string")
          expect(value.trim(), `${lang}.${key}`).not.toBe("");
      }
      expect(CLOUD_COPY[lang].queue(2)).toContain("2");
    }
  });
});
