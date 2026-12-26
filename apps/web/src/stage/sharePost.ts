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

/** X's own "new post" page. It takes text and the link to the animation, but no file. */
export const xPostUrl = (text: string, url?: string): string =>
  `https://x.com/intent/tweet?${new URLSearchParams({ text: text.trim(), ...(url ? { url } : {}) })}`;
