import { describe, expect, it } from 'vitest';
import { shouldShowTutorial, type TutorialVisibilityInput } from './tutorialVisibility';

const base: TutorialVisibilityInput = {
  tutorialCompleted: false,
  forceVisible: false,
  isPrintMode: false,
  cheatSheetVisible: false,
  helpSidebarOpen: false,
  modalOpen: false,
  startedFromContentImport: false,
  coarsePointer: false,
  focusMode: false,
};

describe('shouldShowTutorial', () => {
  it('shows once for a new user on a desktop board', () => {
    expect(shouldShowTutorial(base)).toBe(true);
    expect(shouldShowTutorial({ ...base, tutorialCompleted: true })).toBe(false);
  });

  it('never covers the sign-in or limit dialog, even when opened with "?"', () => {
    expect(shouldShowTutorial({ ...base, modalOpen: true })).toBe(false);
    expect(shouldShowTutorial({ ...base, modalOpen: true, forceVisible: true })).toBe(false);
  });

  it('does not open by itself over a drill or plan opened from a site', () => {
    expect(shouldShowTutorial({ ...base, startedFromContentImport: true })).toBe(false);
    expect(shouldShowTutorial({ ...base, startedFromContentImport: true, forceVisible: true })).toBe(true);
  });

  it('does not open by itself on a touch screen', () => {
    expect(shouldShowTutorial({ ...base, coarsePointer: true })).toBe(false);
    expect(shouldShowTutorial({ ...base, coarsePointer: true, forceVisible: true })).toBe(true);
  });

  it('stays hidden in print mode and behind the cheat sheet or help', () => {
    expect(shouldShowTutorial({ ...base, isPrintMode: true, forceVisible: true })).toBe(false);
    expect(shouldShowTutorial({ ...base, cheatSheetVisible: true })).toBe(false);
    expect(shouldShowTutorial({ ...base, helpSidebarOpen: true })).toBe(false);
  });
});

describe('tutorial in Focus', () => {
  it('does not open by itself where the menus it shows are hidden', () => {
    expect(shouldShowTutorial({ ...base, focusMode: true })).toBe(false);
  });
});
