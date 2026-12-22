import type { BoardDocument } from '@tmc/core';

/** Adding a step must never change where the players face. */
export function hasAutoFacing(document: BoardDocument): boolean {
  return document.playerOrientationSettings?.followBall === true;
}
