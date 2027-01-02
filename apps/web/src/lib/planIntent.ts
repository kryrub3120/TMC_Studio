/**
 * The plan a guest chose, kept while they sign in: the page loads anew, and a
 * sign-in link even opens in another tab. It is read once, so "back" from Stripe
 * never sends anyone there again.
 */

export interface PlanIntent {
  plan: 'pro' | 'team';
  cycle: 'monthly' | 'yearly';
}

const KEY = 'tmc-plan-intent';
const LIFETIME_MS = 60 * 60 * 1000;

export function savePlanIntent(intent: PlanIntent): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...intent, at: Date.now() }));
  } catch {
    // Without storage the coach picks the plan once more after coming back.
  }
}

export function takePlanIntent(): PlanIntent | null {
  try {
    const raw = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    const value = JSON.parse(raw ?? 'null') as (PlanIntent & { at: number }) | null;
    if (!value || !(Date.now() - value.at < LIFETIME_MS)) return null;
    if ((value.plan !== 'pro' && value.plan !== 'team') || (value.cycle !== 'monthly' && value.cycle !== 'yearly')) return null;
    return { plan: value.plan, cycle: value.cycle };
  } catch {
    return null;
  }
}

export function clearPlanIntent(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
