import { isArrowElement, isPlayerElement } from '@tmc/core';
import type { Draft } from './types';

/**
 * Numbers of arrows that stay pale on Throwinpedia and Defensopedia. Step 3 of the text lights up arrow 3,
 * so an arrow without its step is never lit. 0 stands for arrows without a number. Rondopedia shows every arrow of a frame at once.
 */
export function arrowsWithoutStep(draft: Draft): number[] {
  const frames = draft.board?.steps ?? [];
  const count = draft.steps.filter((step) => step.trim()).length;
  if (draft.kind === 'rondo' || !count || !frames.length) return [];
  const drawn = new Set<number>();
  const lit = new Set<number>();
  for (let step = 1; step <= count; step += 1) {
    const numbers = frames[step < frames.length ? step : 0]!.elements
      .flatMap((element) => isArrowElement(element) ? [element.number ?? 0] : []);
    numbers.forEach((number) => drawn.add(number));
    (numbers.includes(step) ? [step] : numbers).forEach((number) => lit.add(number));
  }
  return [...drawn].filter((number) => !lit.has(number)).sort((a, b) => a - b);
}

/** Players on the drawing when that differs from the form. A throw-in counts only those in action. */
export function drawnPlayers(draft: Draft): number | null {
  if (draft.kind === 'throwin' || !/^\d{1,2}$/.test(draft.players.trim())) return null;
  const drawn = draft.board?.steps[0]?.elements.filter(isPlayerElement).length ?? 0;
  return drawn && drawn !== Number(draft.players) ? drawn : null;
}
