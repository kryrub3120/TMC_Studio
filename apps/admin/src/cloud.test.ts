import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import type { BoardDocument } from "@tmc/core";
import type { Draft } from "./types";
import { CloudGate, type CloudGateProps } from "./CloudGate";

const mocks = vi.hoisted(() => ({ createClient: vi.fn() }));

vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }));

import {
  CloudError,
  createCloudClient,
  createCloudSession,
  isCloudError,
  isSessionExpired,
  requestEmailOtp,
  resolveCloudConfig,
  sessionExpiresAtMs,
  toCloudError,
} from "./cloud";

const secureLocation = {
  protocol: "https:",
  hostname: "admin.example.test",
  origin: "https://admin.example.test",
};
const insecureLocation = {
  protocol: "http:",
  hostname: "admin.example.test",
  origin: "http://admin.example.test",
};
const baseEnv = {
  VITE_ADMIN_CLOUD: "true",
  VITE_SUPABASE_URL: "https://project.supabase.test",
  VITE_SUPABASE_ANON_KEY: "synthetic-anon-key",
};

const sampleBoard: BoardDocument = {
  version: "1.0.0",
  name: "Synthetic rondo board",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  currentStepIndex: 0,
  steps: [{ id: "step-1", name: "Setup", elements: [], duration: 0 }],
  pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
};

function makeDraft(overrides: Partial<Draft> = {}): Draft {
  return {
    id: "local-draft-1",
    kind: "rondo",
    revision: 0,
    title: "Synthetic rondo 4v2",
    description: "Synthetic description",
    players: "4v2 + 2 neutrals",
    zone: "middle third",
    steps: ["Bounce pass around the square"],
    coaching: ["Scan shoulders"],
    mistakes: ["First touch too heavy"],
    easier: ["Larger square"],
    harder: ["One-touch limit"],
    variants: ["6v2"],
    access: "free",
    projectId: null,
    board: null,
    ...overrides,
  };
}

function futureSeconds(): number {
  return Math.floor(Date.now() / 1000) + 3600;
}

function pastSeconds(): number {
  return Math.floor(Date.now() / 1000) - 10;
}

function makeSession(
  overrides: {
    expires_at?: number | null;
    user?: { id?: string; email?: string };
  } = {},
): Session {
  return {
    access_token: "synthetic-access-token",
    refresh_token: "synthetic-refresh-token",
    expires_in: 3600,
    expires_at:
      overrides.expires_at === null
        ? undefined
        : (overrides.expires_at ?? futureSeconds()),
    token_type: "bearer",
    user: {
      id: overrides.user?.id ?? "user-owner-1",
      email: overrides.user?.email ?? "owner@example.test",
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: "2026-01-01T00:00:00.000Z",
    },
  } as Session;
}

function makeClient() {
  const auth = {
    getSession: vi.fn(
      async (): Promise<{
        data: { session: Session | null };
        error: unknown;
      }> => ({
        data: { session: makeSession() },
        error: null,
      }),
    ),
    signOut: vi.fn(async (): Promise<{ error: unknown }> => ({ error: null })),
    signInWithOtp: vi.fn(
      async (): Promise<{ data: unknown; error: unknown }> => ({
        data: {},
        error: null,
      }),
    ),
    onAuthStateChange: vi.fn(),
  };
  const rpc = vi.fn();
  const client = { auth, rpc } as unknown as SupabaseClient;
  return { client, auth, rpc };
}

type RpcMock = ReturnType<typeof vi.fn>;

function routeRpc(
  rpc: RpcMock,
  routes: {
    access?: { data: unknown; error: unknown };
    list?: { data: unknown; error: unknown };
    save?: { data: unknown; error: unknown };
  } = {},
) {
  rpc.mockImplementation(async (name: string) => {
    if (name === "admin_access") {
      return (
        routes.access ?? {
          data: { owner: true, kinds: ["rondo", "throwin"] },
          error: null,
        }
      );
    }
    if (name === "admin_list_drafts")
      return routes.list ?? { data: [], error: null };
    if (name === "admin_save_draft")
      return routes.save ?? { data: null, error: null };
    return { data: null, error: { message: "unexpected rpc" } };
  });
}

async function expectCloudError(
  promise: Promise<unknown>,
): Promise<CloudError> {
  try {
    await promise;
  } catch (error) {
    expect(isCloudError(error)).toBe(true);
    return error as CloudError;
  }
  throw new Error("Expected a CloudError");
}

function expectSyncCloudError(action: () => unknown): CloudError {
  try {
    action();
  } catch (error) {
    expect(isCloudError(error)).toBe(true);
    return error as CloudError;
  }
  throw new Error("Expected a CloudError");
}

async function openTestSession(
  routes: Parameters<typeof routeRpc>[1] = {},
  session: Session = makeSession(),
) {
  const fake = makeClient();
  fake.auth.getSession.mockResolvedValue({ data: { session }, error: null });
  routeRpc(fake.rpc, routes);
  const cloud = await createCloudSession(fake.client, session);
  fake.rpc.mockClear();
  return { ...fake, cloud };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("cloud configuration", () => {
  it("keeps cloud disabled unless explicitly enabled with VITE_ADMIN_CLOUD=true", () => {
    expect(
      resolveCloudConfig({ ...baseEnv, VITE_ADMIN_CLOUD: "" }, secureLocation),
    ).toEqual({
      ok: false,
      reason: "disabled",
    });
    expect(
      resolveCloudConfig(
        { ...baseEnv, VITE_ADMIN_CLOUD: "TRUE" },
        secureLocation,
      ),
    ).toEqual({
      ok: false,
      reason: "disabled",
    });
    expect(
      resolveCloudConfig(
        {
          VITE_SUPABASE_URL: baseEnv.VITE_SUPABASE_URL,
          VITE_SUPABASE_ANON_KEY: baseEnv.VITE_SUPABASE_ANON_KEY,
        },
        secureLocation,
      ),
    ).toEqual({ ok: false, reason: "disabled" });
  });

  it("blocks when the Supabase URL or public key is missing, without echoing values", () => {
    const missingUrl = resolveCloudConfig(
      { ...baseEnv, VITE_SUPABASE_URL: "" },
      secureLocation,
    );
    const missingKey = resolveCloudConfig(
      { ...baseEnv, VITE_SUPABASE_ANON_KEY: "   " },
      secureLocation,
    );
    expect(missingUrl).toEqual({ ok: false, reason: "missing-config" });
    expect(missingKey).toEqual({ ok: false, reason: "missing-config" });
    expect(JSON.stringify(missingUrl)).not.toContain("synthetic-anon-key");
  });

  it("requires HTTPS for the Supabase URL and for the page origin", () => {
    expect(
      resolveCloudConfig(
        { ...baseEnv, VITE_SUPABASE_URL: "http://project.supabase.test" },
        secureLocation,
      ),
    ).toEqual({ ok: false, reason: "insecure" });
    expect(
      resolveCloudConfig(
        {
          ...baseEnv,
          VITE_SUPABASE_URL: "https://user:pass@project.supabase.test",
        },
        secureLocation,
      ),
    ).toEqual({ ok: false, reason: "insecure" });
    expect(resolveCloudConfig(baseEnv, insecureLocation)).toEqual({
      ok: false,
      reason: "insecure",
    });
    expect(
      resolveCloudConfig(
        { ...baseEnv, VITE_SUPABASE_URL: "not-a-url" },
        secureLocation,
      ),
    ).toEqual({ ok: false, reason: "insecure" });
  });

  it("resolves an HTTPS configuration with an explicit redirect origin", () => {
    const config = resolveCloudConfig(baseEnv, secureLocation);
    expect(config).toEqual({
      ok: true,
      url: "https://project.supabase.test",
      anonKey: "synthetic-anon-key",
      redirectTo: "https://admin.example.test/",
    });
    expect(resolveCloudConfig(baseEnv, null)).toEqual({
      ok: true,
      url: "https://project.supabase.test",
      anonKey: "synthetic-anon-key",
    });
  });

  it("creates the browser client with PKCE and an admin-specific storage key", () => {
    mocks.createClient.mockReset();
    const fake = { auth: {} };
    mocks.createClient.mockReturnValue(fake);
    const client = createCloudClient({
      url: "https://project.supabase.test",
      anonKey: " synthetic-anon-key ",
    });
    expect(client).toBe(fake);
    expect(mocks.createClient).toHaveBeenCalledWith(
      "https://project.supabase.test",
      "synthetic-anon-key",
      expect.objectContaining({
        auth: expect.objectContaining({
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
          flowType: "pkce",
          storageKey: "tmc-admin-auth-token",
        }),
      }),
    );
    expect(
      expectSyncCloudError(() =>
        createCloudClient({
          url: "http://project.supabase.test",
          anonKey: "synthetic-anon-key",
        }),
      ).code,
    ).toBe("insecure");
    expect(
      expectSyncCloudError(() =>
        createCloudClient({
          url: "https://project.supabase.test",
          anonKey: " ",
        }),
      ).code,
    ).toBe("missing-config");
  });
});

describe("email OTP sign-in", () => {
  it("sends a one-time link without creating an account", async () => {
    const { client, auth } = makeClient();
    await requestEmailOtp(client, " Owner@Example.TEST ", {
      redirectTo: "https://admin.example.test/",
      lang: "pl",
    });
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "owner@example.test",
      options: {
        shouldCreateUser: false,
        emailRedirectTo: "https://admin.example.test/",
        data: { locale: "pl" },
      },
    });
  });

  it("omits optional redirect and locale fields and never signs up", async () => {
    const { client, auth } = makeClient();
    await requestEmailOtp(client, "owner@example.test");
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "owner@example.test",
      options: { shouldCreateUser: false },
    });
    expect(auth.signInWithOtp).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed emails and insecure redirects before contacting the provider", async () => {
    const { client, auth } = makeClient();
    expect(
      (await expectCloudError(requestEmailOtp(client, "not-an-email"))).code,
    ).toBe("invalid-input");
    expect(
      (
        await expectCloudError(
          requestEmailOtp(client, "owner@example.test", {
            redirectTo: "http://admin.example.test/",
          }),
        )
      ).code,
    ).toBe("insecure");
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it("maps provider failures to safe codes without leaking raw messages", async () => {
    const { client, auth } = makeClient();
    auth.signInWithOtp.mockResolvedValueOnce({
      data: null,
      error: {
        name: "AuthApiError",
        message: "Email rate limit exceeded",
        status: 429,
      },
    });
    const limited = await expectCloudError(
      requestEmailOtp(client, "owner@example.test"),
    );
    expect(limited.code).toBe("rate-limited");
    expect(limited.message).toBe("rate-limited");

    auth.signInWithOtp.mockResolvedValueOnce({
      data: null,
      error: {
        name: "AuthApiError",
        message: "Unexpected failure for user owner@example.test",
        status: 500,
        code: "unexpected_failure",
      },
    });
    const unavailable = await expectCloudError(
      requestEmailOtp(client, "owner@example.test"),
    );
    expect(unavailable.code).toBe("unavailable");
    expect(unavailable.message).not.toContain("owner@example.test");
    expect(unavailable.message).not.toContain("Unexpected");

    // An unknown address looks the same as a known one.
    for (const code of ["otp_disabled", "signup_disabled"]) {
      auth.signInWithOtp.mockResolvedValueOnce({
        data: null,
        error: { name: "AuthApiError", message: "Signups not allowed for otp", status: 422, code },
      });
      await expect(requestEmailOtp(client, "stranger@example.test")).resolves.toBeUndefined();
    }

    auth.signInWithOtp.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const network = await expectCloudError(
      requestEmailOtp(client, "owner@example.test"),
    );
    expect(network.code).toBe("network");
  });

  it("maps SQL and auth errors safely", () => {
    const conflict = toCloudError({
      code: "40001",
      message: "could not serialize access",
    });
    expect(conflict.code).toBe("conflict");
    expect(conflict.message).toBe("conflict");
    expect(
      toCloudError({ code: "42501", message: "permission denied for function" })
        .code,
    ).toBe("no-access");
    expect(
      toCloudError({ code: "PGRST303", message: "JWT expired" }).code,
    ).toBe("session-expired");
    expect(toCloudError({ status: 401, message: "Unauthorized" }).code).toBe(
      "session-expired",
    );
    const unknown = toCloudError({
      message: 'relation "private_table" does not exist',
    });
    expect(unknown.code).toBe("unavailable");
    expect(unknown.message).toBe("unavailable");
    expect(new CloudError("conflict", "conflict").message).toBe("conflict");
  });
});

describe("access control and session lifecycle", () => {
  it("reads the auth session and checks authorization through admin_access", async () => {
    const fake = makeClient();
    const session = makeSession({
      user: { id: "user-owner-1", email: "owner@example.test" },
    });
    fake.auth.getSession.mockResolvedValue({ data: { session }, error: null });
    routeRpc(fake.rpc, {
      access: {
        data: { owner: true, kinds: ["rondo", "throwin"] },
        error: null,
      },
    });
    const cloud = await createCloudSession(fake.client);
    expect(fake.auth.getSession).toHaveBeenCalledTimes(1);
    expect(fake.rpc).toHaveBeenCalledTimes(1);
    expect(fake.rpc).toHaveBeenCalledWith("admin_access");
    expect(cloud).toMatchObject({
      userId: "user-owner-1",
      email: "owner@example.test",
      owner: true,
      kinds: ["rondo", "throwin"],
    });
    expect(typeof cloud.list).toBe("function");
    expect(typeof cloud.save).toBe("function");
    expect(typeof cloud.signOut).toBe("function");
  });

  it("exposes owner flags and filters/dedupes library kinds", async () => {
    const owner = await openTestSession({
      access: {
        data: { owner: true, kinds: ["throwin", "rondo", "rondo", "unknown"] },
        error: null,
      },
    });
    expect(owner.cloud.kinds).toEqual(["throwin", "rondo"]);

    const editor = await createCloudSession(
      (() => {
        const fake = makeClient();
        routeRpc(fake.rpc, {
          access: { data: { owner: false, kinds: ["rondo"] }, error: null },
        });
        return fake.client;
      })(),
      makeSession(),
    );
    expect(editor.owner).toBe(false);
    expect(editor.kinds).toEqual(["rondo"]);
  });

  it("denies accounts without owner rights or library access", async () => {
    const empty = makeClient();
    routeRpc(empty.rpc, {
      access: { data: { owner: false, kinds: [] }, error: null },
    });
    const denied = await expectCloudError(
      createCloudSession(empty.client, makeSession()),
    );
    expect(denied.code).toBe("no-access");
    expect(denied.message).toBe("no-access");

    const forbidden = makeClient();
    routeRpc(forbidden.rpc, {
      access: {
        data: null,
        error: { code: "42501", message: "permission denied for function" },
      },
    });
    const rpcDenied = await expectCloudError(
      createCloudSession(forbidden.client, makeSession()),
    );
    expect(rpcDenied.code).toBe("no-access");
    expect(rpcDenied.message).not.toContain("permission");
  });

  it("rejects malformed admin_access payloads", async () => {
    const payloads: unknown[] = [
      null,
      [],
      { owner: "true", kinds: [] },
      { owner: true, kinds: "rondo" },
      { owner: true, kinds: [1] },
    ];
    for (const data of payloads) {
      const fake = makeClient();
      routeRpc(fake.rpc, { access: { data, error: null } });
      const error = await expectCloudError(
        createCloudSession(fake.client, makeSession()),
      );
      expect(error.code).toBe("invalid-response");
    }
  });

  it("rejects expired, missing, anonymous or mismatched sessions before RPC calls", async () => {
    const expired = makeClient();
    const expiredError = await expectCloudError(
      createCloudSession(
        expired.client,
        makeSession({ expires_at: pastSeconds() }),
      ),
    );
    expect(expiredError.code).toBe("session-expired");
    expect(expired.rpc).not.toHaveBeenCalled();

    const missing = makeClient();
    missing.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    routeRpc(missing.rpc);
    const missingError = await expectCloudError(
      createCloudSession(missing.client),
    );
    expect(missingError.code).toBe("unauthenticated");
    expect(missing.rpc).not.toHaveBeenCalled();

    const noEmail = makeClient();
    const noEmailError = await expectCloudError(
      createCloudSession(
        noEmail.client,
        makeSession({ user: { id: "u1", email: "" } }),
      ),
    );
    expect(noEmailError.code).toBe("unauthenticated");

    const { auth, rpc, cloud } = await openTestSession();
    auth.getSession.mockResolvedValueOnce({
      data: { session: makeSession({ user: { id: "user-other" } }) },
      error: null,
    });
    expect((await expectCloudError(cloud.list())).code).toBe("session-expired");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("detects session expiry at a point in time", () => {
    const now = 1_800_000_000_000;
    expect(isSessionExpired(null, now)).toBe(true);
    expect(
      isSessionExpired(makeSession({ expires_at: now / 1000 - 1 }), now),
    ).toBe(true);
    expect(isSessionExpired(makeSession({ expires_at: now / 1000 }), now)).toBe(
      true,
    );
    expect(
      isSessionExpired(makeSession({ expires_at: now / 1000 + 1 }), now),
    ).toBe(false);
    expect(isSessionExpired(makeSession({ expires_at: null }), now)).toBe(
      false,
    );
    expect(sessionExpiresAtMs(makeSession({ expires_at: 1234 }))).toBe(
      1_234_000,
    );
    expect(sessionExpiresAtMs(makeSession({ expires_at: null }))).toBeNull();
  });
});

describe("listing drafts", () => {
  it("returns validated drafts from admin_list_drafts, including local ids and boards", async () => {
    const rondo = makeDraft({
      id: "local-dr-1",
      revision: 2,
      board: sampleBoard,
    });
    const throwin = makeDraft({
      id: "local-th-2",
      kind: "throwin",
      revision: 5,
      title: "Synthetic throw-in",
    });
    const { cloud, rpc } = await openTestSession({
      list: { data: [rondo, throwin], error: null },
    });
    await expect(cloud.list()).resolves.toEqual([rondo, throwin]);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("admin_list_drafts");
  });

  it("rejects malformed list payloads and invalid drafts or boards", async () => {
    const badPayloads: unknown[] = [
      null,
      { drafts: [] },
      "not-an-array",
      [{ ...makeDraft(), kind: "unknown" }],
      [makeDraft({ id: "" })],
      [{ ...makeDraft(), board: { ...sampleBoard, pitchConfig: undefined } }],
      [{ ...makeDraft(), title: 42 }],
    ];
    for (const data of badPayloads) {
      const { cloud } = await openTestSession({ list: { data, error: null } });
      expect((await expectCloudError(cloud.list())).code).toBe(
        "invalid-response",
      );
    }
  });

  it("maps list RPC failures to safe errors", async () => {
    const denied = await openTestSession({
      list: {
        data: null,
        error: { code: "42501", message: "permission denied" },
      },
    });
    expect((await expectCloudError(denied.cloud.list())).code).toBe(
      "no-access",
    );

    const expired = await openTestSession({
      list: { data: null, error: { code: "PGRST303", message: "JWT expired" } },
    });
    expect((await expectCloudError(expired.cloud.list())).code).toBe(
      "session-expired",
    );

    const failed = await openTestSession({
      list: {
        data: null,
        error: { code: "XX000", message: 'relation "private_table" missing' },
      },
    });
    const error = await expectCloudError(failed.cloud.list());
    expect(error.code).toBe("unavailable");
    expect(error.message).not.toContain("private_table");
  });

  it("blocks listing when the session has expired or disappeared", async () => {
    const first = await openTestSession();
    first.auth.getSession.mockResolvedValueOnce({
      data: { session: makeSession({ expires_at: pastSeconds() }) },
      error: null,
    });
    expect((await expectCloudError(first.cloud.list())).code).toBe(
      "session-expired",
    );
    expect(first.rpc).not.toHaveBeenCalled();

    const second = await openTestSession();
    second.auth.getSession.mockResolvedValueOnce({
      data: { session: null },
      error: null,
    });
    expect((await expectCloudError(second.cloud.list())).code).toBe(
      "session-expired",
    );
    expect(second.rpc).not.toHaveBeenCalled();
  });
});

describe("saving drafts", () => {
  it("saves a new draft with revision 0 and returns the full revision-1 draft", async () => {
    const input = makeDraft({
      id: "local-new-1",
      revision: 0,
      board: sampleBoard,
    });
    const saved: Draft = { ...input, revision: 1 };
    const { cloud, rpc } = await openTestSession({
      save: { data: saved, error: null },
    });

    await expect(cloud.save(input)).resolves.toEqual(saved);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("admin_save_draft", { p_draft: input });
  });

  it("returns the complete Draft echoed by admin_save_draft for updates", async () => {
    const input = makeDraft({
      id: "legacy-text-id",
      revision: 3,
      kind: "throwin",
    });
    const saved: Draft = {
      ...input,
      revision: 4,
      title: "Updated synthetic title",
    };
    const { cloud } = await openTestSession({
      save: { data: saved, error: null },
    });

    const result = await cloud.save(input);
    expect(result).toEqual(saved);
    expect(result.revision).toBe(4);
    expect(result.steps).toEqual(input.steps);
  });

  it('maps SQLSTATE 40001 to an Error with message "conflict"', async () => {
    const input = makeDraft({ revision: 2 });
    const { cloud } = await openTestSession({
      save: {
        data: null,
        error: {
          code: "40001",
          message: "could not serialize access due to concurrent update",
        },
      },
    });

    const error = await expectCloudError(cloud.save(input));
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("conflict");
    expect(error.code).toBe("conflict");
    await expect(cloud.save(input)).rejects.toThrow("conflict");
  });

  it("maps no-access and malformed save responses to safe errors", async () => {
    const input = makeDraft();
    const denied = await openTestSession({
      save: {
        data: null,
        error: { code: "42501", message: "permission denied" },
      },
    });
    expect((await expectCloudError(denied.cloud.save(input))).code).toBe(
      "no-access",
    );

    for (const data of [
      null,
      { ...input, revision: 1, id: "other" },
      { ...input, revision: 3 },
      { ...input, title: 5 },
      { ...input, revision: "1" },
      "saved",
    ]) {
      const { cloud } = await openTestSession({ save: { data, error: null } });
      expect((await expectCloudError(cloud.save(input))).code).toBe(
        "invalid-response",
      );
    }
  });

  it("validates draft fields and the board through @tmc/core before calling RPC", async () => {
    const { cloud, rpc } = await openTestSession();
    const invalidBoards: Draft[] = [
      { ...makeDraft(), id: "   " },
      { ...makeDraft(), kind: "other" as Draft["kind"] },
      { ...makeDraft(), revision: -1 },
      { ...makeDraft(), access: "vip" as Draft["access"] },
      { ...makeDraft(), steps: "not-an-array" as unknown as string[] },
      {
        ...makeDraft(),
        board: {
          ...sampleBoard,
          pitchConfig: undefined,
        } as unknown as BoardDocument,
      },
      {
        ...makeDraft(),
        board: { ...sampleBoard, steps: [] } as unknown as BoardDocument,
      },
    ];

    for (const invalid of invalidBoards) {
      expect((await expectCloudError(cloud.save(invalid))).code).toBe(
        "invalid-draft",
      );
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("blocks saving when the session expires before the call", async () => {
    const input = makeDraft({ revision: 1 });
    const { cloud, auth, rpc } = await openTestSession();
    auth.getSession.mockResolvedValueOnce({
      data: { session: makeSession({ expires_at: pastSeconds() }) },
      error: null,
    });
    expect((await expectCloudError(cloud.save(input))).code).toBe(
      "session-expired",
    );
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("sign out and storage hygiene", () => {
  it("signs out the local Supabase session", async () => {
    const { cloud, auth } = await openTestSession();
    const result = await cloud.signOut();
    expect(result).toBeUndefined();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("maps sign-out failures to safe errors", async () => {
    const { cloud, auth } = await openTestSession();
    auth.signOut.mockResolvedValueOnce({
      error: {
        message: "Failed to fetch https://project.supabase.test/logout",
      },
    });
    const error = await expectCloudError(cloud.signOut());
    expect(error.code).toBe("network");
    expect(error.message).not.toContain("supabase.test");
  });

  it("never persists drafts to localStorage", async () => {
    const storage = {
      length: 0,
      clear: vi.fn(),
      getItem: vi.fn(),
      key: vi.fn(),
      removeItem: vi.fn(),
      setItem: vi.fn(),
    };
    vi.stubGlobal("localStorage", storage);
    const draft = makeDraft({ id: "local-persist-check" });
    const { cloud } = await openTestSession({
      list: { data: [draft], error: null },
      save: { data: { ...draft, revision: 1 }, error: null },
    });

    await cloud.list();
    await cloud.save(draft);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.getItem).not.toHaveBeenCalled();
    expect(storage.removeItem).not.toHaveBeenCalled();
  });
});

describe("CloudGate component", () => {
  const renderGate = (lang: "pl" | "en" | "es") => {
    const children = () => null;
    const props: CloudGateProps = { lang, children };
    return renderToStaticMarkup(createElement(CloudGate, props));
  };

  it("renders localized blocked screens without creating a client", () => {
    vi.stubEnv("VITE_ADMIN_CLOUD", "");
    mocks.createClient.mockReset();

    expect(renderGate("pl")).toContain("Chmura TMC Admin jest wyłączona");
    expect(renderGate("en")).toContain("TMC Admin cloud is turned off");
    expect(renderGate("es")).toContain("La nube de TMC Admin está desactivada");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("blocks insecure configuration without exposing configuration values", () => {
    vi.stubEnv("VITE_ADMIN_CLOUD", "true");
    vi.stubEnv("VITE_SUPABASE_URL", "http://project.supabase.test");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "synthetic-anon-key");
    mocks.createClient.mockReset();

    const html = renderGate("en");
    expect(html).toContain("Cloud requires HTTPS");
    expect(html).not.toContain("synthetic-anon-key");
    expect(html).not.toContain("project.supabase.test");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });
});
