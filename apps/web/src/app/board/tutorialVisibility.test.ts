import { describe, expect, it } from 'vitest';
import { shouldShowTutorial, type TutorialVisibilityInput } from './tutorialVisibility';

const base: TutorialVisibilityInput = {
  forceVisible: false,
  isPrintMode: false,
  cheatSheetVisible: false,
  modalOpen: false,
};

describe('shouldShowTutorial', () => {
  it('never opens by itself', () => {
    expect(shouldShowTutorial(base)).toBe(false);
  });

  it('opens when asked for in Help', () => {
    expect(shouldShowTutorial({ ...base, forceVisible: true })).toBe(true);
  });

  it('does not cover a dialog, the shortcuts or the print view', () => {
    expect(shouldShowTutorial({ ...base, forceVisible: true, modalOpen: true })).toBe(false);
    expect(shouldShowTutorial({ ...base, forceVisible: true, cheatSheetVisible: true })).toBe(false);
    expect(shouldShowTutorial({ ...base, forceVisible: true, isPrintMode: true })).toBe(false);
  });
});
