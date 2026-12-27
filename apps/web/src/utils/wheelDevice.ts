/**
 * Tells a mouse wheel from two fingers on a trackpad. Browsers do not say which
 * it was, so this reads the shape of the event and keeps the answer for the
 * whole gesture.
 */
export type WheelDevice = 'mouse' | 'trackpad';

export interface WheelSample {
  deltaX: number;
  deltaY: number;
  deltaMode: number;
  /** Not in the standard; Chrome and Safari count a wheel notch as 120. */
  wheelDeltaY?: number;
  timeStamp: number;
}

/** A longer pause starts a new gesture. */
const GESTURE_GAP_MS = 250;

function looksLikeNotch({ deltaX, deltaY, deltaMode, wheelDeltaY }: WheelSample): boolean {
  if (deltaX !== 0) return false;
  // Lines or pages: only a wheel counts that way.
  if (deltaMode !== 0) return true;
  // Two fingers report exactly three times their pixels, so a 120 from them is chance.
  return !!wheelDeltaY && wheelDeltaY % 120 === 0 && wheelDeltaY !== -3 * deltaY;
}

export function createWheelDeviceReader(): (sample: WheelSample) => WheelDevice {
  let device: WheelDevice = 'trackpad';
  let last = -Infinity;
  return (sample) => {
    if (sample.timeStamp - last > GESTURE_GAP_MS) device = looksLikeNotch(sample) ? 'mouse' : 'trackpad';
    // A wheel never moves sideways.
    else if (sample.deltaX !== 0) device = 'trackpad';
    last = sample.timeStamp;
    return device;
  };
}
