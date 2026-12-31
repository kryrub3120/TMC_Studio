import { beforeEach, describe, expect, it } from 'vitest';
import { useBoardStore } from '../../index';

describe('setStepMoveSeconds', () => {
  const times = () => useBoardStore.getState().document.steps.map((step) => step.moveSeconds);

  beforeEach(() => {
    useBoardStore.getState().newDocument(true);
    useBoardStore.getState().addStep();
    useBoardStore.getState().addStep();
  });

  it('sets the time of one step only, and takes it back', () => {
    const before = useBoardStore.getState().changeSeq;
    useBoardStore.getState().setStepMoveSeconds(1, 3);
    expect(times()).toEqual([undefined, 3, undefined]);
    expect(useBoardStore.getState().changeSeq).toBeGreaterThan(before);
    useBoardStore.getState().setStepMoveSeconds(1, undefined);
    expect(useBoardStore.getState().document.steps[1]).not.toHaveProperty('moveSeconds');
  });

  it('keeps it within limits and leaves the first step alone', () => {
    useBoardStore.getState().setStepMoveSeconds(2, 99);
    useBoardStore.getState().setStepMoveSeconds(0, 2);
    expect(times()).toEqual([undefined, undefined, 4]);
  });

  it('travels with its step and survives other edits', () => {
    useBoardStore.getState().setStepMoveSeconds(2, 2);
    useBoardStore.getState().moveStep(2, 1);
    expect(times()).toEqual([undefined, 2, undefined]);
    useBoardStore.getState().addBallAtCursor();
    useBoardStore.getState().undo();
    expect(times()).toEqual([undefined, 2, undefined]);
  });
});
