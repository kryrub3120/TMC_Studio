/**
 * GIF timeline builder — smooth motion between steps at the configured pace.
 */

import { easeInOutCubic } from '../hooks/useAnimationPlayback';

export interface GifTimelineFrame {
  stepIndex: number;
  progress: number;
  delayMs: number;
}

export interface BuildGifTimelineOptions {
  fps?: number;
  holdMs?: number;
}

const MAX_GIF_FRAMES = 150;

/** GIF delays are stored in centiseconds, so round to a multiple of 10 ms. */
function roundDelay(ms: number): number {
  return Math.max(10, Math.round(ms / 10) * 10);
}

export function buildGifTimeline(
  stepsCount: number,
  stepDurationSec: number,
  { fps = 12, holdMs = 600 }: BuildGifTimelineOptions = {}
): GifTimelineFrame[] {
  if (stepsCount <= 0) return [];

  const transitionCount = stepsCount - 1;
  const safeHoldMs = roundDelay(holdMs);
  const requestedFps = fps > 0 ? fps : 12;
  const durationSec = Math.max(0, stepDurationSec);

  // Frame budget: every step keeps its hold frame, the rest goes to transitions.
  let effectiveFps = requestedFps;
  if (transitionCount > 0) {
    const transitionBudget = MAX_GIF_FRAMES - stepsCount;
    const maxTransitionFrames = Math.max(1, Math.floor(transitionBudget / transitionCount));
    effectiveFps = durationSec > 0
      ? Math.min(requestedFps, maxTransitionFrames / durationSec)
      : requestedFps;
  }

  const frameIntervalMs = 1000 / effectiveFps;
  const transitionFrames = Math.max(1, Math.round((durationSec * 1000) / frameIntervalMs));
  const transitionDelayMs = roundDelay(frameIntervalMs);

  const frames: GifTimelineFrame[] = [];

  for (let stepIndex = 0; stepIndex < stepsCount; stepIndex++) {
    // First frame of each step is held still.
    frames.push({ stepIndex, progress: 0, delayMs: safeHoldMs });

    if (stepIndex < transitionCount) {
      for (let frame = 1; frame <= transitionFrames; frame++) {
        const rawProgress = frame / transitionFrames;
        frames.push({
          stepIndex,
          progress: easeInOutCubic(rawProgress),
          delayMs: transitionDelayMs,
        });
      }
    }
  }

  return frames;
}
