/**
 * A second quick tap starts nothing. A tap can put another button under the
 * finger (a new row, a new window); the next one, meant for the first button,
 * would press it. The same button tapped again works as before, and so do the
 * pitch and anything a mouse does.
 */
const FRESH_MS = 350;
const SAME_SPOT_PX = 30;
const CONTROLS = 'button, a[href], input, select, label, [role="button"], [role="menuitem"]';

interface Tap {
  x: number;
  y: number;
  time: number;
  control: Element | null;
}

export function installGhostTapGuard(target: Window = window): () => void {
  let last: Tap | undefined;
  let ghost: number | undefined;
  let swallowClick = false;

  const stop = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const down = (event: PointerEvent) => {
    swallowClick = false;
    ghost = undefined;
    if (event.pointerType === 'mouse' || !event.isPrimary) return;
    const control = (event.target as Element | null)?.closest?.(CONTROLS) ?? null;
    if (
      last && control && control !== last.control &&
      event.timeStamp - last.time < FRESH_MS &&
      Math.hypot(event.clientX - last.x, event.clientY - last.y) < SAME_SPOT_PX
    ) {
      ghost = event.pointerId;
      swallowClick = true;
      stop(event);
      return;
    }
    last = { x: event.clientX, y: event.clientY, time: event.timeStamp, control };
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId === ghost) stop(event);
    // The wait starts when the finger leaves, which is when a click acts.
    else if (last && event.pointerType !== 'mouse' && event.isPrimary) last.time = event.timeStamp;
  };
  const click = (event: Event) => {
    if (!swallowClick) return;
    swallowClick = false;
    stop(event);
  };
  const key = () => { swallowClick = false; };

  target.addEventListener('pointerdown', down, true);
  target.addEventListener('pointerup', up, true);
  target.addEventListener('click', click, true);
  target.addEventListener('keydown', key, true);
  return () => {
    target.removeEventListener('pointerdown', down, true);
    target.removeEventListener('pointerup', up, true);
    target.removeEventListener('click', click, true);
    target.removeEventListener('keydown', key, true);
  };
}
