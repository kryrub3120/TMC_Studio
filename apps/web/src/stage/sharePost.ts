/**
 * A post about the animation: what goes with the film to X or another app.
 * Player names stay behind unless the coach asks for them.
 */

import { isPlayerElement } from '@tmc/core';
import type { Show } from './ShowRenderer';

export const hasNames = (show: Show): boolean =>
  show.steps.some((step) => step.elements.some((e) => isPlayerElement(e) && e.showLabel === true && !!e.label));

/** The names are taken out of the data, not only hidden. */
export function withoutNames(show: Show): Show {
  return {
    ...show,
    steps: show.steps.map((step) => ({
      ...step,
      elements: step.elements.map((e) => (isPlayerElement(e) ? { ...e, label: undefined, showLabel: false } : e)),
    })),
  };
}

/**
 * X's own "new post" page. It takes text, but no file. No link is added: until
 * an animation has a page of its own, there is nothing of the coach's to lead to.
 */
export const xPostUrl = (text: string): string =>
  `https://x.com/intent/tweet?${new URLSearchParams({ text: text.trim() })}`;
