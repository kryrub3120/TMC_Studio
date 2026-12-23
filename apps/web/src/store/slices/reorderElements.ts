import type { BoardElement } from '@tmc/core';

export type ReorderDirection = 'front' | 'forward' | 'backward' | 'back';

/**
 * Changes what covers what. The board draws kind by kind (zones under players,
 * and so on), so an element only moves among the others of its own kind, and
 * the places the other kinds hold in the array stay as they are.
 * Returns the same array when nothing changes.
 */
export function reorderElements(
  elements: BoardElement[],
  ids: ReadonlySet<string>,
  direction: ReorderDirection,
): BoardElement[] {
  const result = [...elements];
  const kinds = new Set(elements.filter((e) => ids.has(e.id)).map((e) => e.type));

  for (const kind of kinds) {
    const places = elements.flatMap((e, i) => (e.type === kind ? [i] : []));
    let same = places.map((i) => elements[i]);
    const chosen = (e: BoardElement) => ids.has(e.id);

    if (direction === 'front' || direction === 'back') {
      const moved = same.filter(chosen);
      const rest = same.filter((e) => !chosen(e));
      same = direction === 'front' ? [...rest, ...moved] : [...moved, ...rest];
    } else {
      const step = direction === 'forward' ? 1 : -1;
      // Start at the end being moved towards, so two neighbours do not swap back.
      for (let n = 0; n < same.length; n++) {
        const i = step === 1 ? same.length - 1 - n : n;
        const to = i + step;
        if (chosen(same[i]) && same[to] && !chosen(same[to])) [same[i], same[to]] = [same[to], same[i]];
      }
    }

    places.forEach((place, i) => { result[place] = same[i]; });
  }

  return result.every((e, i) => e === elements[i]) ? elements : result;
}
