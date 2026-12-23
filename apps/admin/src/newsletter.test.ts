import { describe, expect, it, vi } from "vitest";
import { sendAll, type BatchResult } from "./Newsletter";
import { sectionsFor } from "./roles";

describe("newsletter sending", () => {
  it("sends batch after batch with the stored message until nobody waits", async () => {
    const answers: BatchResult[] = [{ id: "n", sent: 200, failed: 0, left: 3 }, { id: "n", sent: 2, failed: 1, left: 0 }];
    const send = vi.fn(async (_payload: Record<string, unknown>) => answers.shift()!);
    const progress = vi.fn();
    expect(await sendAll(send, { action: "send", subject: "s" }, progress)).toEqual({ sent: 202, failed: 1 });
    expect(send.mock.calls[1]![0]).toEqual({ action: "send", id: "n" });
    expect(progress).toHaveBeenCalledWith(3);
  });

  it("stops when a batch moves nobody", async () => {
    const send = vi.fn(async () => ({ id: "n", sent: 0, failed: 0, left: 5 }));
    await sendAll(send, { action: "send" }, () => {});
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("is open to the owner, the viewer and the newsletter role only", () => {
    expect(sectionsFor("newsletter")).toEqual(["newsletter"]);
    expect(sectionsFor("support")).not.toContain("newsletter");
    expect(sectionsFor("content")).not.toContain("newsletter");
  });
});
