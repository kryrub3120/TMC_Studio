/** "Create an account and keep both": the new board is made after signing in. */

const KEY = 'tmc-new-after-sign-in';
const LIFETIME_MS = 60 * 60 * 1000;

export function saveNewAfterSignIn(animation: boolean): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ animation, at: Date.now() }));
  } catch {
    // Without storage the coach taps "new" once more after signing in.
  }
}

export function takeNewAfterSignIn(): { animation: boolean } | null {
  try {
    const raw = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    const value = JSON.parse(raw ?? 'null') as { animation: boolean; at: number } | null;
    return value && Date.now() - value.at < LIFETIME_MS ? { animation: value.animation === true } : null;
  } catch {
    return null;
  }
}

export function clearNewAfterSignIn(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
