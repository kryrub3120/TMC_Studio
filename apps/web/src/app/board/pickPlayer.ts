import { isPlayerElement, type BoardElement, type PlayerElement, type Position } from '@tmc/core';

/** Room for a finger around a player. */
const REACH = 26;

/** The player under a tap, or the nearest one within a finger's width. `scale` = screen pixels per board pixel. */
export function playerAt(elements: readonly BoardElement[], place: Position, scale: number): PlayerElement | undefined {
  let best: PlayerElement | undefined;
  let distance = Infinity;
  for (const element of elements) {
    if (!isPlayerElement(element)) continue;
    const away = Math.hypot(element.position.x - place.x, element.position.y - place.y);
    if (away < distance && away <= Math.max(element.radius ?? 18, REACH / scale)) {
      best = element;
      distance = away;
    }
  }
  return best;
}

/** The outfield players the automatic outline joins. */
export const teamOf = (elements: readonly BoardElement[]): string[] =>
  elements.filter(isPlayerElement).filter((p) => p.team === 'home' && !p.isGoalkeeper).map((p) => p.id);
