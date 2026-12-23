/**
 * Where the name of each player goes, so that no other player covers it.
 * The same rule places the names on the board and in the 2.5D show.
 */

export type LabelSide = 'below' | 'right' | 'left' | 'above';

/** A player or a ball, as the box it takes. Its name, if any, is placed around that box. */
export interface LabelBody {
  id: string;
  x: number;
  y: number;
  /** Half of the width and of the height. */
  rx: number;
  ry: number;
  label?: { width: number; height: number };
}

const SIDES: readonly LabelSide[] = ['below', 'right', 'left', 'above'];
/** Boxes may touch by this share of the label height before it counts as covered. */
const TOUCH = 0.12;

/** From the centre of the player to the centre of the name. */
export function labelOffset(
  side: LabelSide,
  body: { rx: number; ry: number },
  label: { width: number; height: number },
  gap: number,
): { x: number; y: number } {
  if (side === 'below') return { x: 0, y: body.ry + gap + label.height / 2 };
  if (side === 'above') return { x: 0, y: -(body.ry + gap + label.height / 2) };
  const x = body.rx + gap + label.width / 2;
  return { x: side === 'right' ? x : -x, y: 0 };
}

interface Box { x: number; y: number; rx: number; ry: number }

function covered(a: Box, b: Box, slack: number): number {
  const width = Math.min(a.x + a.rx, b.x + b.rx) - Math.max(a.x - a.rx, b.x - b.rx) - slack;
  const height = Math.min(a.y + a.ry, b.y + b.ry) - Math.max(a.y - a.ry, b.y - b.ry) - slack;
  return width > 0 && height > 0 ? width * height : 0;
}

/**
 * A side for every body with a label: under the player when there is room,
 * otherwise beside or above, otherwise where the least of it is covered.
 */
export function placeLabels(bodies: readonly LabelBody[], gap: number): Map<string, LabelSide> {
  const sides = new Map<string, LabelSide>();
  const taken: Box[] = [];
  // From the front of the pitch to the back, and the same order for the same picture.
  const named = bodies.filter((body) => body.label).sort((a, b) => b.y - a.y || a.x - b.x || a.id.localeCompare(b.id));
  for (const body of named) {
    const label = body.label!;
    let best: { side: LabelSide; box: Box; area: number } | undefined;
    for (const side of SIDES) {
      const offset = labelOffset(side, body, label, gap);
      const box = { x: body.x + offset.x, y: body.y + offset.y, rx: label.width / 2, ry: label.height / 2 };
      const slack = label.height * TOUCH;
      let area = 0;
      for (const other of bodies) if (other.id !== body.id) area += covered(box, other, slack);
      for (const other of taken) area += covered(box, other, slack);
      if (!best || area < best.area) best = { side, box, area };
      if (area === 0) break;
    }
    sides.set(body.id, best!.side);
    taken.push(best!.box);
  }
  return sides;
}
