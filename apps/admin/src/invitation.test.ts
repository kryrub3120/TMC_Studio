import { describe, expect, it, vi } from "vitest";
import { acceptInvitation, captureInvitation, sha256Hex } from "./invitation";
import { sectionsFor } from "./roles";

const token = "a".repeat(43);
const store = () => {
  const data = new Map<string, string>();
  return {
    data,
    setItem: (k: string, v: string) => void data.set(k, v),
    getItem: (k: string) => data.get(k) ?? null,
    removeItem: (k: string) => void data.delete(k),
  };
};
const client = (error: { code: string } | null) => ({ rpc: vi.fn(async () => ({ data: null, error })) });

describe("invitation link", () => {
  it("is taken out of the address and kept for after sign-in", () => {
    const storage = store();
    const replace = vi.fn();
    captureInvitation({ href: `https://admin.example/?invite=${token}#team` }, storage, replace);
    expect(replace).toHaveBeenCalledWith("/#team");
    expect([...storage.data.values()]).toEqual([token]);
  });

  it("sends only the hash and forgets the token once used or refused", async () => {
    for (const [error, result] of [[null, "accepted"], [{ code: "P0002" }, "invalid"]] as const) {
      const storage = store();
      storage.setItem("tmc-admin:invite", token);
      const rpc = client(error);
      expect(await acceptInvitation(rpc as never, storage)).toBe(result);
      expect(rpc.rpc).toHaveBeenCalledWith("admin_accept_invitation", { p_token_hash: await sha256Hex(token) });
      expect(storage.data.size).toBe(0);
    }
  });

  it("keeps the token when the request fails for another reason", async () => {
    const storage = store();
    storage.setItem("tmc-admin:invite", token);
    expect(await acceptInvitation(client({ code: "" }) as never, storage)).toBe("none");
    expect(storage.data.size).toBe(1);
  });
});

describe("roles", () => {
  it("never shows payments or the team to anyone but the main admin", () => {
    for (const role of ["viewer", "support", "content", "newsletter", null] as const) {
      expect(sectionsFor(role)).not.toContain("payments");
      expect(sectionsFor(role)).not.toContain("team");
    }
    expect(sectionsFor("owner")).toContain("team");
  });
});
