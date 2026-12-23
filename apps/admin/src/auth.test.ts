import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { setPassword, signInWithPassword, signedInAtMs, verifyCode } from "./auth";
import { createCloudSession } from "./cloud";

const session = {
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: { id: "u1", email: "owner@example.test" },
} as never;

const client = (parts: object) => parts as unknown as SupabaseClient;

describe("admin sign-in", () => {
  it.each([
    ["verify", "mfa-verify"],
    ["enroll", "mfa-enroll"],
  ])("asks for the code when the server says %s", async (mfa, code) => {
    const rpc = vi.fn().mockResolvedValue({ data: { owner: false, kinds: [], mfa }, error: null });
    await expect(createCloudSession(client({ rpc }), session)).rejects.toMatchObject({ code });
  });

  it("reports a wrong password without provider text", async () => {
    const signIn = vi.fn().mockResolvedValue({ data: {}, error: { code: "invalid_credentials", message: "secret" } });
    await expect(
      signInWithPassword(client({ auth: { signInWithPassword: signIn } }), "a@b.test", "x"),
    ).rejects.toMatchObject({ code: "bad-credentials", message: "bad-credentials" });
  });

  it("refuses a short password before sending it", async () => {
    const updateUser = vi.fn();
    await expect(setPassword(client({ auth: { updateUser } }), "short")).rejects.toMatchObject({ code: "weak-password" });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("accepts a code from the second device and records it", async () => {
    const listFactors = vi.fn().mockResolvedValue({ data: { totp: [{ id: "a" }, { id: "b" }] }, error: null });
    const challengeAndVerify = vi.fn(async ({ factorId }: { factorId: string }) =>
      factorId === "b" ? { data: {}, error: null } : { data: null, error: { code: "mfa_verification_failed" } });
    const rpc = vi.fn().mockResolvedValue({ data: null, error: null });
    await verifyCode(client({ rpc, auth: { mfa: { listFactors, challengeAndVerify } } }), "123 456");
    expect(challengeAndVerify).toHaveBeenCalledTimes(2);
    expect(rpc).toHaveBeenCalledWith("admin_sync_security_log");
  });

  it("reads the sign-in time from the token", () => {
    const token = `x.${btoa(JSON.stringify({ amr: [{ timestamp: 100 }, { timestamp: 200 }] }))}.y`;
    expect(signedInAtMs(token)).toBe(200_000);
    expect(signedInAtMs("not-a-token")).toBe(0);
  });
});
