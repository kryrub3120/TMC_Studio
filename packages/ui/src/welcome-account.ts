/**
 * After a sign-in, asks the server to record the accepted terms and send the welcome e-mail
 * of a new account (netlify/functions/welcome-account.ts). The server decides; this only
 * skips the request for accounts that cannot get it. Best effort: never throws.
 */

/** Accounts created before this are never welcomed. */
export const WELCOME_SINCE = '2026-12-28T00:00:00Z';

interface SessionLike {
  access_token: string;
  user: { id: string; created_at?: string; app_metadata?: Record<string, unknown> };
}

const asked = new Set<string>();

export async function welcomeNewAccount(
  session: SessionLike | null | undefined,
  locale: string,
  origin = '',
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const user = session?.user;
  if (!session || !user?.created_at || user.app_metadata?.welcomed_at) return;
  if (!(Date.parse(user.created_at) >= Date.parse(WELCOME_SINCE)) || asked.has(user.id)) return;
  asked.add(user.id);
  try {
    const response = await fetchImpl(`${origin}/.netlify/functions/welcome-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ locale }),
    });
    if (!response.ok) asked.delete(user.id);
  } catch {
    asked.delete(user.id); // the next sign-in event tries again
  }
}
