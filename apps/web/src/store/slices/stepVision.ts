/**
 * Vision per player and step. `showVision` on a player: true or missing = shown
 * while the board shows vision, false = hidden in that step.
 */

import { isPlayerElement, type BoardElement, type PlayerElement } from '@tmc/core';

export type VisionScope = 'step' | 'all';

export interface VisionChange {
  /** Players to change; none = everyone. */
  ids: readonly string[];
  value: boolean;
  scope: VisionScope;
  /** Whether the board shows any vision before this change. */
  wasOn: boolean;
}

const withoutChoice = (player: PlayerElement): PlayerElement => {
  const { showVision: _choice, ...rest } = player;
  return rest as PlayerElement;
};

/** One step after the change. `current` = the step being edited. */
export function changeVision(
  elements: BoardElement[], current: boolean, { ids, value, scope, wasOn }: VisionChange,
): BoardElement[] {
  return elements.map((element) => {
    if (!isPlayerElement(element)) return element;
    const meant = (ids.length === 0 || ids.includes(element.id)) && (current || scope === 'all');
    if (!meant) {
      // The first cone on the board must not bring everybody else's along.
      return value && !wasOn ? { ...element, showVision: false } : element;
    }
    if (!value) return { ...element, showVision: false };
    return scope === 'all' ? withoutChoice(element) : { ...element, showVision: true };
  });
}

/** Vision turned on for one step stays there: the step after it starts without. */
export function visionForNextStep(element: BoardElement): BoardElement {
  return isPlayerElement(element) && element.showVision === true ? { ...element, showVision: false } : element;
}

export const showsVision = (elements: readonly BoardElement[]): boolean =>
  elements.some((element) => isPlayerElement(element) && element.showVision !== false);

/** With vision off for the whole board, old choices must not hide it when it comes back. */
export const forgetVision = (elements: BoardElement[]): BoardElement[] =>
  elements.map((element) => (isPlayerElement(element) && element.showVision !== undefined ? withoutChoice(element) : element));

/** Where only chosen players show their vision, a new player does not. */
export function withVisionLikeOthers(added: BoardElement, elements: readonly BoardElement[]): BoardElement {
  if (!isPlayerElement(added) || added.showVision !== undefined) return added;
  return elements.some((e) => isPlayerElement(e) && e.showVision === false) ? { ...added, showVision: false } : added;
}
