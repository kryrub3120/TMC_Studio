/** An invitation link (?invite=…) survives the sign-in redirect in this tab only. */
import type { SupabaseClient } from "@supabase/supabase-js";

const KEY = "tmc-admin:invite";

/** Moves the token out of the address bar, so it is not bookmarked or shared by accident. */
export function captureInvitation(
  location: Pick<Location, "href"> = window.location,
  storage: Pick<Storage, "setItem"> = window.sessionStorage,
  replace: (url: string) => void = (url) => window.history.replaceState(null, "", url),
): void {
  const url = new URL(location.href);
  const token = url.searchParams.get("invite");
  if (!token) return;
  url.searchParams.delete("invite");
  if (/^[A-Za-z0-9_-]{20,128}$/.test(token)) storage.setItem(KEY, token);
  replace(url.pathname + url.search + url.hash);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Uses the waiting invitation for the signed-in account. Returns "invalid" when the link is used,
 * expired or meant for another address. A network failure keeps the token for the next try.
 */
export async function acceptInvitation(
  client: SupabaseClient,
  storage: Pick<Storage, "getItem" | "removeItem"> = window.sessionStorage,
): Promise<"none" | "accepted" | "invalid"> {
  const token = storage.getItem(KEY);
  if (!token) return "none";
  const { error } = await client.rpc("admin_accept_invitation", { p_token_hash: await sha256Hex(token) });
  if (error && error.code !== "P0002") return "none";
  storage.removeItem(KEY);
  return error ? "invalid" : "accepted";
}
