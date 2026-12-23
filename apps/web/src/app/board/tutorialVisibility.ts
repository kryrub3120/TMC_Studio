/**
 * When the first-run tutorial may appear on the board.
 *
 * The tour opens by itself once per user, but never over another dialog, never
 * when the coach arrived with a drill or plan from Rondopedia / Throwinpedia
 * (they came to see that content), and never by itself on touch screens, where
 * its keyboard steps (P, Shift+P …) do not apply. "?" (forceVisible) still
 * opens it in the last two cases.
 */
export interface TutorialVisibilityInput {
  tutorialCompleted: boolean;
  forceVisible: boolean;
  isPrintMode: boolean;
  cheatSheetVisible: boolean;
  helpSidebarOpen: boolean;
  /** Sign-in or limit dialog is open. */
  modalOpen: boolean;
  /** Session started from /import/... (content opened from a site). */
  startedFromContentImport: boolean;
  /** Primary pointer is coarse (phone, tablet). */
  coarsePointer: boolean;
  /** Focus has none of the menus that the tour shows. */
  focusMode: boolean;
}

export function shouldShowTutorial(input: TutorialVisibilityInput): boolean {
  if (input.isPrintMode || input.cheatSheetVisible || input.helpSidebarOpen || input.modalOpen) return false;
  if (input.forceVisible) return true;
  if (input.tutorialCompleted) return false;
  return !input.startedFromContentImport && !input.coarsePointer && !input.focusMode;
}

export function hasCoarsePointer(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches;
}
