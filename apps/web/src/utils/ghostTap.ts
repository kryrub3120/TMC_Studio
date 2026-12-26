/**
 * A second quick tap starts nothing: when the first one opened a row or a window,
 * the button now under the finger is not the one that was tapped.
 */

const FRESH_MS = 350;
const SAME_SPOT_PX = 30;

export interface Tap {
  time: number;
  x: number;
  y: number;
  /** What the button is, so that the same one drawn anew still counts as the same. */
  button: string | null;
}

export function isGhostTap(first: Tap | null, second: Tap): boolean {
  return !!first?.button && !!second.button && first.button !== second.button &&
    second.time - first.time < FRESH_MS && Math.hypot(second.x - first.x, second.y - first.y) < SAME_SPOT_PX;
}

const nameOf = (target: EventTarget | null): string | null => {
  const button = target instanceof Element ? target.closest('button, [role="button"], a[href]') : null;
  if (!button) return null;
  return button.getAttribute('data-testid') ?? button.getAttribute('aria-label') ?? button.textContent;
};

/** Watches fingers and the pen; a ghost tap never becomes a click. A mouse double click is meant. */
export function guardGhostTaps(target: Window = window) {
  let last: Tap | null = null;
  let ghost = false;
  target.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') { ghost = false; return; }
    const tap = { time: event.timeStamp, x: event.clientX, y: event.clientY, button: nameOf(event.target) };
    ghost = isGhostTap(last, tap);
    // The first tap stays the measure: a third one on the new button is as quick.
    if (!ghost) last = tap;
  }, true);
  target.addEventListener('click', (event) => {
    // A click from the keyboard has no pointer behind it.
    if (!ghost || event.detail === 0) return;
    ghost = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}
