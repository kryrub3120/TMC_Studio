/**
 * A post about the animation: what goes with the film to X or another app.
 * Player names stay behind unless the coach asks for them.
 */

import { isPlayerElement } from '@tmc/core';
import type { Show } from './ShowRenderer';

/** Until the animation has a page of its own, the post leads to the product. */
export const SHARE_LINK = 'https://tmcstudio.app';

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

export const postWithLink = (text: string): string => [text.trim(), SHARE_LINK].filter(Boolean).join(' ');

/** X's own "new post" page. It takes text and a link, but no file. */
export const xPostUrl = (text: string): string =>
  `https://x.com/intent/tweet?${new URLSearchParams({ text: text.trim(), url: SHARE_LINK })}`;
