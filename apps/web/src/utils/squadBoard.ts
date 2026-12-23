import { isPlayerElement, type BoardElement, type PlayerElement, type Position, type SquadPlayer } from '@tmc/core';

export const isKeeper = (player: Pick<SquadPlayer, 'isGoalkeeper' | 'number'>) => player.isGoalkeeper ?? player.number === 1;

/**
 * Who plays where in a formation: the goalkeeper in goal, then the players whose
 * number the place carries, then the others in squad order. Places without one stay free.
 */
export function fillFormation(
  places: ReadonlyArray<{ role: string; number: number }>,
  roster: SquadPlayer[],
): Array<SquadPlayer | undefined> {
  const left = [...roster];
  const take = (fits: (player: SquadPlayer) => boolean) => {
    const index = left.findIndex(fits);
    return index < 0 ? undefined : left.splice(index, 1)[0];
  };
  const filled = places.map((place) =>
    place.role === 'GK' ? take(isKeeper) : undefined);
  places.forEach((place, i) => {
    if (place.role !== 'GK') filled[i] = take((p) => !isKeeper(p) && p.number === place.number);
  });
  places.forEach((place, i) => {
    if (place.role !== 'GK' && !filled[i]) filled[i] = take((p) => !isKeeper(p));
  });
  return filled;
}

/**
 * The element that stands for a squad player. Elements carry no squad id,
 * so the team, the number and the name have to agree.
 */
export function findOnBoard(elements: BoardElement[], player: SquadPlayer): PlayerElement | undefined {
  return elements.filter(isPlayerElement).find(
    (el) => el.team === player.team && el.number === player.number && el.label === player.name,
  );
}

/** A player of the board without a name who already wears this number. */
export function findUnnamed(elements: BoardElement[], player: SquadPlayer): PlayerElement | undefined {
  return elements.filter(isPlayerElement).find(
    (el) => el.team === player.team && el.number === player.number && !el.label,
  );
}

/** The first place of the formation that nobody of the team is standing on. */
export function freePlace(
  places: ReadonlyArray<Position & { role: string }>,
  elements: BoardElement[],
  player: SquadPlayer,
): Position {
  const team = elements.filter(isPlayerElement).filter((el) => el.team === player.team);
  const free = (place: Position) => team.every((el) => Math.hypot(el.position.x - place.x, el.position.y - place.y) > 40);
  const goal = isKeeper(player);
  const place = places.find((p) => (p.role === 'GK') === goal && free(p)) ?? places.find(free);
  const fallback = places[places.length - 1]!;
  return place
    ? { x: place.x, y: place.y }
    // Everything is taken: beside the last place, a step further for each extra player.
    : { x: fallback.x, y: fallback.y + 30 * (team.length - places.length + 1) };
}
