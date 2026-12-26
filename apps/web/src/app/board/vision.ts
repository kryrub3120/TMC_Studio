/** One rule for the "Vision" button and the V key. */

import { isPlayerElement } from '@tmc/core';
import { useBoardStore } from '../../store';
import { showsVision } from '../../store/slices/stepVision';

type Board = Pick<ReturnType<typeof useBoardStore.getState>, 'elements' | 'selectedIds' | 'document'>;

/** Whether the chosen players, or anybody when none are chosen, show their field of view. */
export function visionShown({ elements, selectedIds, document }: Board): boolean {
  const settings = document.playerOrientationSettings;
  if (!settings?.enabled || settings.showVision !== true) return false;
  const players = elements.filter(isPlayerElement);
  const chosen = players.filter((p) => selectedIds.includes(p.id));
  return showsVision(chosen.length ? chosen : players);
}

/** Turns it on or off in this step. Returns the new state, or null on a board without players. */
export function toggleVision(): boolean | null {
  const board = useBoardStore.getState();
  const players = board.elements.filter(isPlayerElement);
  if (players.length === 0) return null;
  const next = !visionShown(board);
  board.showVision(players.filter((p) => board.selectedIds.includes(p.id)).map((p) => p.id), next, 'step');
  return next;
}
