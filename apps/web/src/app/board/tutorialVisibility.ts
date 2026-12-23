/**
 * When the tutorial may appear on the board.
 *
 * Never by itself: the coach opens it from Help (forceVisible), and even then
 * it does not cover a dialog, the shortcuts or the print view.
 */
export interface TutorialVisibilityInput {
  /** Asked for in Help. */
  forceVisible: boolean;
  isPrintMode: boolean;
  cheatSheetVisible: boolean;
  /** Sign-in or limit dialog is open. */
  modalOpen: boolean;
}

export function shouldShowTutorial(input: TutorialVisibilityInput): boolean {
  if (input.isPrintMode || input.cheatSheetVisible || input.modalOpen) return false;
  return input.forceVisible;
}

export function hasCoarsePointer(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches;
}
