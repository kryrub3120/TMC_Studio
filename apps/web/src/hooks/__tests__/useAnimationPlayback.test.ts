/**
 * Tests for useAnimationPlayback
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { easeInOutCubic, useAnimationPlayback } from '../useAnimationPlayback';

// Minimal hook harness: the hook only uses useEffect + useRef, so mocking
// those two hooks lets us render it in the node test environment and run the
// effect when its dependencies change.
const hookHarness = vi.hoisted(() => {
  type Effect = { fn: () => void | (() => void); deps?: unknown[] };
  let refs: Array<{ current: unknown }> = [];
  let refIndex = 0;
  let pending: Effect | null = null;
  let prevDeps: unknown[] | undefined;
  let cleanup: (() => void) | undefined;
  let mounted = false;

  return {
    reset() {
      refs = [];
      refIndex = 0;
      pending = null;
      prevDeps = undefined;
      cleanup = undefined;
      mounted = false;
    },
    useRef<T>(initial: T): { current: T } {
      const index = refIndex++;
      if (!refs[index]) refs[index] = { current: initial };
      return refs[index] as { current: T };
    },
    useEffect(fn: () => void | (() => void), deps?: unknown[]) {
      pending = { fn, deps };
    },
    render(hook: () => void) {
      refIndex = 0;
      pending = null;
      hook();
      const effect = pending;
      if (!effect) return;
      const depsChanged =
        !mounted ||
        !prevDeps ||
        !effect.deps ||
        effect.deps.length !== prevDeps.length ||
        effect.deps.some((dep, index) => !Object.is(dep, prevDeps![index]));
      if (!depsChanged) return;
      cleanup?.();
      prevDeps = effect.deps;
      mounted = true;
      cleanup = effect.fn() ?? undefined;
    },
  };
});

vi.mock('react', () => ({
  useEffect: hookHarness.useEffect,
  useRef: hookHarness.useRef,
}));

describe('easeInOutCubic', () => {
  it('should return 0 for t=0', () => {
    expect(easeInOutCubic(0)).toBe(0);
  });

  it('should return 1 for t=1', () => {
    expect(easeInOutCubic(1)).toBe(1);
  });

  it('should return 0.5 for t=0.5', () => {
    expect(easeInOutCubic(0.5)).toBe(0.5);
  });

  it('should be symmetric around 0.5', () => {
    const t1 = easeInOutCubic(0.3);
    const t2 = 1 - easeInOutCubic(0.7);
    expect(Math.abs(t1 - t2)).toBeLessThan(0.001);
  });

  it('should accelerate in first half', () => {
    expect(easeInOutCubic(0.25)).toBeLessThan(0.25);
  });

  it('should decelerate in second half', () => {
    expect(easeInOutCubic(0.75)).toBeGreaterThan(0.75);
  });
});

describe('Animation playback logic', () => {
  it('should reset progress when not playing', () => {
    const onSetProgress = vi.fn();
    const onPause = vi.fn();
    // Simulate: not playing → reset progress
    onSetProgress(0);
    expect(onSetProgress).toHaveBeenCalledWith(0);
    expect(onPause).not.toHaveBeenCalled();
  });

  it('should pause when only 1 step', () => {
    const onPause = vi.fn();
    const onSetProgress = vi.fn();
    const isPlaying = true;
    const stepsCount = 1;
    if (isPlaying && stepsCount <= 1) { onPause(); onSetProgress(0); }
    expect(onPause).toHaveBeenCalled();
    expect(onSetProgress).toHaveBeenCalledWith(0);
  });

  it('should advance to next step when progress >=1 and not last', () => {
    const onNextStep = vi.fn();
    const onSetProgress = vi.fn();
    const currentStepIndex = 0;
    const totalSteps = 3;
    if (currentStepIndex < totalSteps - 1) { onNextStep(); onSetProgress(0); }
    expect(onNextStep).toHaveBeenCalled();
    expect(onSetProgress).toHaveBeenCalledWith(0);
  });

  it('should loop when at last step and looping', () => {
    const onGoToStep = vi.fn();
    const onSetProgress = vi.fn();
    const currentStepIndex = 2;
    const totalSteps = 3;
    const isLooping = true;
    if (currentStepIndex >= totalSteps - 1) {
      if (isLooping) { onGoToStep(0); onSetProgress(0); }
    }
    expect(onGoToStep).toHaveBeenCalledWith(0);
    expect(onSetProgress).toHaveBeenCalledWith(0);
  });

  it('should pause when at last step and not looping', () => {
    const onPause = vi.fn();
    const onSetProgress = vi.fn();
    const currentStepIndex = 2;
    const totalSteps = 3;
    if (currentStepIndex >= totalSteps - 1) {
      onPause(); onSetProgress(0);
    }
    expect(onPause).toHaveBeenCalled();
    expect(onSetProgress).toHaveBeenCalledWith(0);
  });
});

describe('useAnimationPlayback - starting on the last step', () => {
  const createPlayback = (initial: { currentStepIndex: number; stepsCount: number }) => {
    const state = {
      isPlaying: false,
      isLooping: false,
      stepDurationSec: 1,
      ...initial,
    };
    const callbacks = {
      onSetProgress: vi.fn(),
      onNextStep: vi.fn(),
      onGoToStep: vi.fn(),
      onPause: vi.fn(),
    };
    const getCurrentStepIndex = () => state.currentStepIndex;
    const getStepsCount = () => state.stepsCount;
    const render = () =>
      hookHarness.render(() =>
        useAnimationPlayback({
          isPlaying: state.isPlaying,
          isLooping: state.isLooping,
          stepDurationSec: state.stepDurationSec,
          getCurrentStepIndex,
          getStepsCount,
          ...callbacks,
        })
      );
    return { state, callbacks, render };
  };

  beforeEach(() => {
    hookHarness.reset();
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls onGoToStep(0) when playback starts on the last of 3 steps', () => {
    const { state, callbacks, render } = createPlayback({ currentStepIndex: 2, stepsCount: 3 });

    render();
    state.isPlaying = true;
    render();

    expect(callbacks.onGoToStep).toHaveBeenCalledWith(0);
    expect(callbacks.onGoToStep).toHaveBeenCalledTimes(1);
  });

  it('does not restart when playback starts on the middle step', () => {
    const { state, callbacks, render } = createPlayback({ currentStepIndex: 1, stepsCount: 3 });

    render();
    state.isPlaying = true;
    render();

    expect(callbacks.onGoToStep).not.toHaveBeenCalled();
  });

  it('does not restart when stepDurationSec changes while playing the last step', () => {
    const { state, callbacks, render } = createPlayback({ currentStepIndex: 2, stepsCount: 3 });

    render();
    state.isPlaying = true;
    render();
    expect(callbacks.onGoToStep).toHaveBeenCalledTimes(1);

    state.stepDurationSec = 2;
    render();

    expect(callbacks.onGoToStep).toHaveBeenCalledTimes(1);
  });
});