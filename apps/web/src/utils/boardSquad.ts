import type { BoardDocument, SquadPlayer } from '@tmc/core';

/**
 * The players a coach can put on this board: those kept with the board, or,
 * on a board without its own, the team saved in the coach's profile.
 */
export function boardSquad(document: Pick<BoardDocument, 'squad'>, saved: SquadPlayer[] | undefined): SquadPlayer[] {
  return document.squad?.length ? document.squad : saved ?? [];
}
