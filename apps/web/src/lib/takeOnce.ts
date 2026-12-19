/**
 * Lets an effect act on a value only once, even if the effect runs again before its own
 * "clear the value" state update has rendered.
 *
 * Why: AppShell creates the imported drill from `pendingContentSeed` in a setTimeout and then
 * clears the seed with setState. Creating the project updates the zustand store, and React
 * renders store updates first (sync lane), before the pending clear. That render still holds the
 * old seed and a new `createProject`, so the effect ran a second time and the second call hit the
 * guest limit on top of the imported drill (CI, guest-import "fresh guest · free").
 */
export function takeOnce<T extends object>(seen: { current: T | null }, value: T | null): value is T {
  if (!value || seen.current === value) return false;
  seen.current = value;
  return true;
}
