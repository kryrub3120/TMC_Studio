import { TEAM_ROLES, type Role, type TeamRole } from "./roles";
import {
  createClient,
  type Session,
  type SupabaseClient,
} from "@supabase/supabase-js";
import type { Translate } from "./autoTranslate";
import { isDraftKind, type Draft, type Lang } from "./types";
import { draftValidationProblem } from "./storage";

/**
 * TMC Admin cloud client.
 *
 * The browser only ever holds the public (anonymous) Supabase key. Every
 * authorization decision and every draft mutation is made by the public RPC
 * functions (`admin_access`, `admin_list_drafts`, `admin_save_draft`), which
 * check the signed-in user on the server. Drafts are never persisted in
 * browser storage here.
 */

export type Publication = {
  draftId: string;
  code: string;
  status: "reserved" | "published" | "hidden";
  revision: number | null;
  slug: string | null;
};

export type PublishRequest =
  | { action: "publish"; draftId: string; revision: number; image: string }
  | { action: "unpublish" | "status"; draftId: string };

export type PublishResult = { building?: boolean; live?: boolean };

/** Runs next to the other TMC functions; it writes the public library and rebuilds one site. */
export const PUBLISH_URL =
  "https://tmcstudio.app/.netlify/functions/admin-publish";
const FUNCTIONS_URL = "https://tmcstudio.app/.netlify/functions/";

export interface PaymentsResult {
  mrr: Record<string, number>;
  received: Record<string, number>;
  trials: { count: number; endingThisWeek: number };
  failed: { count: number; amount: Record<string, number> };
  cancellations: number;
  events: {
    id: string;
    type: "paid" | "failed" | "refund" | "cancel";
    at: number;
    customerId: string | null;
    email: string | null;
    plan: string | null;
    amount: number | null;
    currency: string | null;
    until: number | null;
  }[];
  people: Record<string, { id: string; name: string; email: string }>;
  readAt: string;
  stale: boolean;
}

export type CloudSession = {
  userId: string;
  email: string;
  owner: boolean;
  role: Role;
  /** All team roles; empty for the main admin. `role` is the first of them. */
  roles: TeamRole[];
  kinds: Draft["kind"][];
  list: () => Promise<Draft[]>;
  save: (draft: Draft) => Promise<Draft>;
  /** Deletes a saved draft that is not on a site. */
  remove: (draft: Draft) => Promise<void>;
  publications: () => Promise<Publication[]>;
  publish: (request: PublishRequest) => Promise<PublishResult>;
  /** Read-only admin RPCs (dashboard, users). The server decides who may call them. */
  read: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  payments: () => Promise<PaymentsResult>;
  checkServices: () => Promise<void>;
  newsletter: <T>(payload: Record<string, unknown>) => Promise<T>;
  /** Discount codes, refunds and cancellations (main admin, after the code from the phone). */
  billing: <T>(payload: Record<string, unknown>) => Promise<T>;
  /** Offers as PDF and their e-mail. Main admin only. */
  offers: <T>(payload: Record<string, unknown>) => Promise<T>;
  /** Publishing through Buffer. Main admin only. */
  buffer: <T>(payload: Record<string, unknown>) => Promise<T>;
  /** English or Spanish texts for the Polish ones, in the same order. */
  translate: Translate;
  invite: (email: string, roles: readonly TeamRole[], lang: string) => Promise<{ link: string; sent: boolean }>;
  /** Creates a club or invites a person to one; `link` is null when nothing had to be sent. */
  clubAction: (payload: Record<string, unknown>) => Promise<{ link: string | null; sent: boolean }>;
  signOut: () => Promise<void>;
};

export type CloudErrorCode =
  | "disabled"
  | "missing-config"
  | "insecure"
  | "invalid-input"
  | "invalid-draft"
  | "invalid-response"
  | "unauthenticated"
  | "session-expired"
  | "no-access"
  | "second-step"
  | "not-configured"
  | "stripe-unavailable"
  | "sending-off"
  | "already-sent"
  | "nobody" | "club-without-access" | "already-member" | "already-pending" | "no-seat"
  | "not-yet" | "expired" | "unknown-result" | "refused" | "not-connected" | "needs-picture" | "still-there"
  | "mfa-verify"
  | "mfa-enroll"
  | "bad-credentials"
  | "bad-code"
  | "weak-password"
  | "same-password"
  | "conflict"
  | "rate-limited"
  | "network"
  | "title-taken"
  | "incomplete"
  | "still-published"
  | "drill-in-use"
  | "unavailable";

/** Safe, value-free error. Messages are stable codes, never provider text. */
export class CloudError extends Error {
  readonly code: CloudErrorCode;

  constructor(code: CloudErrorCode, message: string = code) {
    super(message);
    this.name = "CloudError";
    this.code = code;
  }
}

export function isCloudError(error: unknown): error is CloudError {
  return error instanceof CloudError;
}

export type CloudBlockReason = "disabled" | "missing-config" | "insecure";

export type CloudConfig =
  | { ok: true; url: string; anonKey: string; redirectTo?: string }
  | { ok: false; reason: CloudBlockReason };

export interface CloudEnvironment {
  VITE_ADMIN_CLOUD?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

export interface CloudLocation {
  protocol: string;
  hostname: string;
  origin: string;
}

export interface CloudClientConfig {
  url: string;
  anonKey: string;
}

export interface EmailOtpOptions {
  redirectTo?: string;
  lang?: Lang;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSecureHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname !== "" &&
      parsed.username === "" &&
      parsed.password === ""
    );
  } catch {
    return false;
  }
}

function readBuildEnv(): CloudEnvironment {
  return {
    VITE_ADMIN_CLOUD: import.meta.env.VITE_ADMIN_CLOUD,
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  };
}

function readBrowserLocation(): CloudLocation | null {
  if (typeof window === "undefined" || !window.location) return null;
  const { protocol, hostname, origin } = window.location;
  return { protocol, hostname, origin };
}

function isSecurePage(location: CloudLocation | null): boolean {
  // Outside a browser (unit tests, SSR) there is no page origin to downgrade.
  if (!location) return true;
  return location.protocol === "https:";
}

/**
 * Resolves cloud configuration. Cloud stays disabled unless it is explicitly
 * enabled with `VITE_ADMIN_CLOUD=true` and both Supabase values are present
 * over HTTPS. The returned reason never contains configuration values.
 */
export function resolveCloudConfig(
  env: CloudEnvironment = readBuildEnv(),
  location: CloudLocation | null = readBrowserLocation(),
): CloudConfig {
  if (env.VITE_ADMIN_CLOUD !== "true") return { ok: false, reason: "disabled" };

  const rawUrl =
    typeof env.VITE_SUPABASE_URL === "string"
      ? env.VITE_SUPABASE_URL.trim()
      : "";
  const anonKey =
    typeof env.VITE_SUPABASE_ANON_KEY === "string"
      ? env.VITE_SUPABASE_ANON_KEY.trim()
      : "";
  if (!rawUrl || !anonKey) return { ok: false, reason: "missing-config" };

  if (!isSecureHttpsUrl(rawUrl)) return { ok: false, reason: "insecure" };
  if (!isSecurePage(location)) return { ok: false, reason: "insecure" };

  const url = new URL(rawUrl).origin;
  const redirectTo =
    location && location.origin && location.origin !== "null"
      ? `${location.origin}/`
      : undefined;
  return { ok: true, url, anonKey, ...(redirectTo ? { redirectTo } : {}) };
}

/** Creates the public browser client. Never pass service keys here. */
export function createCloudClient(config: CloudClientConfig): SupabaseClient {
  if (
    !config ||
    typeof config.url !== "string" ||
    !isSecureHttpsUrl(config.url)
  ) {
    throw new CloudError("insecure");
  }
  if (typeof config.anonKey !== "string" || config.anonKey.trim() === "") {
    throw new CloudError("missing-config");
  }
  return createClient(config.url, config.anonKey.trim(), {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storageKey: "tmc-admin-auth-token",
      flowType: "pkce",
    },
    global: {
      headers: {
        "X-Client-Info": "tmc-admin",
      },
    },
  });
}

interface ProviderErrorFields {
  name: string;
  message: string;
  code: string;
  status: number | null;
}

function providerErrorFields(error: unknown): ProviderErrorFields {
  if (!isRecord(error)) {
    return {
      name: "",
      message: typeof error === "string" ? error : "",
      code: "",
      status: null,
    };
  }
  return {
    name: typeof error.name === "string" ? error.name : "",
    message: typeof error.message === "string" ? error.message : "",
    code:
      typeof error.code === "string" || typeof error.code === "number"
        ? String(error.code)
        : "",
    status: typeof error.status === "number" ? error.status : null,
  };
}

export function isConflictError(error: unknown): boolean {
  const fields = providerErrorFields(error);
  return fields.code === "40001" || fields.message === "conflict";
}

export function isNoAccessError(error: unknown): boolean {
  return providerErrorFields(error).code === "42501";
}

export function isSessionExpiredError(error: unknown): boolean {
  const fields = providerErrorFields(error);
  return (
    fields.code === "PGRST301" ||
    fields.code === "PGRST303" ||
    fields.status === 401 ||
    /jwt expired|token is expired|invalid jwt/i.test(fields.message)
  );
}

/** Maps provider/SQL errors to a safe error without leaking raw details. */
export function toCloudError(
  error: unknown,
  fallback: CloudErrorCode = "unavailable",
): CloudError {
  if (isCloudError(error)) return error;
  if (isNoAccessError(error)) return new CloudError("no-access");
  if (isConflictError(error)) return new CloudError("conflict", "conflict");
  if (isSessionExpiredError(error)) return new CloudError("session-expired");

  const fields = providerErrorFields(error);
  if (
    fields.status === 429 ||
    /rate.?limit/i.test(fields.code) ||
    /rate.?limit/i.test(fields.message)
  ) {
    return new CloudError("rate-limited");
  }
  if (
    fields.name === "AuthRetryableFetchError" ||
    fields.status === 0 ||
    /failed to fetch|network|fetch/i.test(fields.message)
  ) {
    return new CloudError("network");
  }
  return new CloudError(fallback);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Sends a one-time e-mail sign-in link to an existing TMC account.
 * Account creation is disabled (`shouldCreateUser: false`).
 */
export async function requestEmailOtp(
  client: SupabaseClient,
  rawEmail: string,
  options: EmailOtpOptions = {},
): Promise<void> {
  const email = normalizeEmail(typeof rawEmail === "string" ? rawEmail : "");
  if (!isValidEmail(email)) throw new CloudError("invalid-input");
  if (options.redirectTo && !isSecureHttpsUrl(options.redirectTo)) {
    throw new CloudError("insecure");
  }

  const authOptions: {
    shouldCreateUser: false;
    emailRedirectTo?: string;
    data?: { locale: Lang };
  } = { shouldCreateUser: false };
  if (options.redirectTo) authOptions.emailRedirectTo = options.redirectTo;
  if (options.lang) authOptions.data = { locale: options.lang };

  try {
    const { error } = await client.auth.signInWithOtp({
      email,
      options: authOptions,
    });
    // Same answer for an unknown address: the panel never says who has an account.
    const code = providerErrorFields(error).code;
    if (error && code !== "otp_disabled" && code !== "signup_disabled")
      throw toCloudError(error, "unavailable");
  } catch (error) {
    throw toCloudError(error, "unavailable");
  }
}

export function sessionExpiresAtMs(
  session: Pick<Session, "expires_at">,
): number | null {
  const expiresAt = session.expires_at;
  if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt)) return null;
  return expiresAt * 1000;
}

export function isSessionExpired(
  session: Pick<Session, "expires_at"> | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!session) return true;
  const expiresAt = sessionExpiresAtMs(session);
  return expiresAt !== null && expiresAt <= nowMs;
}

interface AdminAccess {
  owner: boolean;
  role?: TeamRole;
  roles?: TeamRole[];
  kinds: Draft["kind"][];
  /** Set when the server wants the code from the phone first. */
  mfa?: "verify" | "enroll";
}

function parseAdminAccess(data: unknown): AdminAccess {
  if (
    !isRecord(data) ||
    typeof data.owner !== "boolean" ||
    !Array.isArray(data.kinds)
  ) {
    throw new CloudError("invalid-response");
  }
  const kinds: Draft["kind"][] = [];
  for (const rawKind of data.kinds) {
    if (typeof rawKind !== "string") throw new CloudError("invalid-response");
    if (
      isDraftKind(rawKind) &&
      !kinds.includes(rawKind)
    ) {
      kinds.push(rawKind);
    }
  }
  const mfa = data.mfa === "verify" || data.mfa === "enroll" ? data.mfa : undefined;
  const role = TEAM_ROLES.find((item) => item === data.role);
  const roles = Array.isArray(data.roles) ? TEAM_ROLES.filter((item) => (data.roles as unknown[]).includes(item)) : role ? [role] : [];
  return { owner: data.owner, kinds, ...(role ? { role, roles } : {}), ...(mfa ? { mfa } : {}) };
}

async function fetchAdminAccess(client: SupabaseClient): Promise<AdminAccess> {
  let result: { data: unknown; error: unknown };
  try {
    result = await client.rpc("admin_access");
  } catch (error) {
    throw toCloudError(error);
  }
  if (result.error) throw toCloudError(result.error);
  return parseAdminAccess(result.data);
}

async function requireActiveSession(
  client: SupabaseClient,
  expectedUserId: string,
): Promise<Session> {
  let session: Session | null;
  try {
    const { data, error } = await client.auth.getSession();
    if (error) throw toCloudError(error, "session-expired");
    session = data.session;
  } catch (error) {
    throw toCloudError(error, "session-expired");
  }
  if (!session) throw new CloudError("session-expired");
  if (isSessionExpired(session)) throw new CloudError("session-expired");
  if (session.user?.id !== expectedUserId)
    throw new CloudError("session-expired");
  return session;
}

function parseDraftResponse(data: unknown): Draft {
  if (draftValidationProblem(data) !== null)
    throw new CloudError("invalid-response");
  return data as Draft;
}

/**
 * Verifies the current account through `admin_access` and builds the shared
 * CloudSession. Access is denied when the account is neither an owner nor
 * assigned to any library.
 */
export async function createCloudSession(
  client: SupabaseClient,
  knownSession?: Session | null,
): Promise<CloudSession> {
  let session: Session | null;
  if (knownSession === undefined) {
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw toCloudError(error, "unauthenticated");
      session = data.session;
    } catch (error) {
      throw toCloudError(error, "unauthenticated");
    }
  } else {
    session = knownSession;
  }

  if (!session) throw new CloudError("unauthenticated");
  if (isSessionExpired(session)) throw new CloudError("session-expired");

  const userId = typeof session.user?.id === "string" ? session.user.id : "";
  const email =
    typeof session.user?.email === "string" ? session.user.email : "";
  if (!userId || !email) throw new CloudError("unauthenticated");

  const access = await fetchAdminAccess(client);
  if (access.mfa) throw new CloudError(access.mfa === "verify" ? "mfa-verify" : "mfa-enroll");
  if (!access.owner && !access.role && access.kinds.length === 0)
    throw new CloudError("no-access");

  const list = async (): Promise<Draft[]> => {
    await requireActiveSession(client, userId);
    let result: { data: unknown; error: unknown };
    try {
      result = await client.rpc("admin_list_drafts");
    } catch (error) {
      throw toCloudError(error);
    }
    if (result.error) throw toCloudError(result.error);
    if (!Array.isArray(result.data)) throw new CloudError("invalid-response");
    return result.data.map(parseDraftResponse);
  };

  const save = async (draft: Draft): Promise<Draft> => {
    if (draftValidationProblem(draft) !== null)
      throw new CloudError("invalid-draft");
    await requireActiveSession(client, userId);
    let result: { data: unknown; error: unknown };
    try {
      result = await client.rpc("admin_save_draft", { p_draft: draft });
    } catch (error) {
      throw toCloudError(error);
    }
    if (result.error) {
      if (isConflictError(result.error))
        throw new CloudError("conflict", "conflict");
      throw toCloudError(result.error);
    }
    const saved = parseDraftResponse(result.data);
    if (
      saved.id !== draft.id ||
      saved.kind !== draft.kind ||
      saved.revision !== draft.revision + 1
    ) {
      throw new CloudError("invalid-response");
    }
    return saved;
  };

  const remove = async (draft: Draft): Promise<void> => {
    await requireActiveSession(client, userId);
    let result: { error: unknown };
    try {
      result = await client.rpc("admin_delete_draft", { p_id: draft.id, p_revision: draft.revision });
    } catch (error) {
      throw toCloudError(error);
    }
    if (!result.error) return;
    const { message } = providerErrorFields(result.error);
    if (message === "still_published") throw new CloudError("still-published");
    if (message === "drill_in_use") throw new CloudError("drill-in-use");
    throw toCloudError(result.error);
  };

  const publications = async (): Promise<Publication[]> => {
    await requireActiveSession(client, userId);
    const { data, error } = await client.rpc("admin_list_publications");
    if (error) throw toCloudError(error);
    if (!Array.isArray(data)) throw new CloudError("invalid-response");
    return data as Publication[];
  };

  const publish = async (request: PublishRequest): Promise<PublishResult> => {
    const { access_token: token } = await requireActiveSession(client, userId);
    let response: Response;
    let body: unknown;
    try {
      response = await fetch(PUBLISH_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      });
      body = await response.json();
    } catch {
      throw new CloudError("network");
    }
    if (response.ok && isRecord(body)) return body;
    const code = isRecord(body) ? body.code : null;
    const known: readonly CloudErrorCode[] = [
      "conflict", "no-access", "session-expired", "rate-limited", "title-taken", "incomplete",
    ];
    throw new CloudError(known.find((item) => item === code) ?? "unavailable");
  };

  const read = async (name: string, args: Record<string, unknown>): Promise<unknown> => {
    await requireActiveSession(client, userId);
    const { data, error } = await client.rpc(name, args);
    if (error) throw toCloudError(error);
    return data;
  };

  /** Owner-only server functions; the panel never holds their keys. */
  const call = async (name: string, payload: object = {}): Promise<Record<string, unknown>> => {
    const { access_token: token } = await requireActiveSession(client, userId);
    let response: Response;
    let body: unknown;
    try {
      response = await fetch(FUNCTIONS_URL + name, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      body = await response.json();
    } catch {
      throw new CloudError("network");
    }
    if (response.ok && isRecord(body)) return body;
    const code = isRecord(body) ? body.code : null;
    const known: readonly CloudErrorCode[] = [
      "no-access", "second-step", "session-expired", "rate-limited", "not-configured", "stripe-unavailable", "invalid-input", "sending-off", "already-sent", "nobody", "club-without-access", "already-member", "already-pending", "no-seat",
      "conflict", "not-yet", "expired", "unknown-result", "refused", "not-connected", "needs-picture", "still-there",
    ];
    throw new CloudError(known.find((item) => item === code) ?? "unavailable");
  };
  const payments = async () => (await call("admin-payments")) as unknown as PaymentsResult;
  const checkServices = async () => {
    await call("admin-services");
  };

  const invite = async (address: string, roles: readonly TeamRole[], lang: string) =>
    (await call("admin-invite", { email: address, role: roles.join(","), lang })) as unknown as { link: string; sent: boolean };

  const clubAction = async (payload: Record<string, unknown>) =>
    (await call("admin-clubs", payload)) as unknown as { link: string | null; sent: boolean };

  const newsletter = async <T,>(payload: Record<string, unknown>) => (await call("admin-newsletter", payload)) as unknown as T;

  const billing = async <T,>(payload: Record<string, unknown>) => (await call("admin-billing", payload)) as unknown as T;
  const offers = async <T,>(payload: Record<string, unknown>) => (await call("admin-offers", payload)) as unknown as T;
  const buffer = async <T,>(payload: Record<string, unknown>) => (await call("admin-buffer", payload)) as unknown as T;

  const translate: Translate = async (language, items) => {
    const { texts } = await call("admin-translate", { language, items });
    if (!Array.isArray(texts) || texts.length !== items.length || texts.some((text) => typeof text !== "string")) {
      throw new CloudError("unavailable");
    }
    return texts as string[];
  };

  const signOut = async (): Promise<void> => {
    try {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw toCloudError(error, "network");
    } catch (error) {
      throw toCloudError(error, "network");
    }
  };

  return {
    userId,
    email,
    owner: access.owner,
    role: access.owner ? "owner" : access.role ?? null,
    roles: access.owner ? [] : access.roles ?? [],
    kinds: access.kinds,
    list,
    save,
    remove,
    publications,
    publish,
    read,
    payments,
    checkServices,
    invite,
    clubAction,
    newsletter,
    billing,
    offers,
    buffer,
    translate,
    signOut,
  };
}
