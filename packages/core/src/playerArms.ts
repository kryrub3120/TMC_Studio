import type { PlayerShape, Position } from './types.js';

/** Shoulder, elbow and hand of one arm, in player radii, for a player facing right. */
const SHOULDER = [-0.05, 0.75] as const;
const ELBOW = [0.12, 1.42] as const;
const HAND = [0.86, 1.7] as const;
const SHOULDER_WIDTH = 0.46;
const HAND_WIDTH = 0.28;
const SEGMENTS = 8;

/** Shapes that fill less or more of the circle need slightly longer arms. */
const REACH: Partial<Record<PlayerShape, number>> = { triangle: 1.12, diamond: 1.08, square: 1.03 };

/**
 * One bent, tapering arm of a player facing right (side 1 = the player's
 * right-hand side on the board, -1 = the other one).
 */
export function armShape(
  radius: number,
  side: 1 | -1,
  shape: PlayerShape = 'circle',
): { outline: number[]; hand: Position } {
  const reach = REACH[shape] ?? 1;
  const curve = (axis: 0 | 1, t: number) =>
    (1 - t) ** 2 * SHOULDER[axis] + 2 * (1 - t) * t * ELBOW[axis] + t ** 2 * HAND[axis];
  const slope = (axis: 0 | 1, t: number) =>
    2 * (1 - t) * (ELBOW[axis] - SHOULDER[axis]) + 2 * t * (HAND[axis] - ELBOW[axis]);

  // Start near the centre: a triangle or diamond body does not reach the shoulder.
  const half0 = (SHOULDER_WIDTH / 2) * radius;
  const outer: number[] = [SHOULDER[0] * radius - half0, 0];
  const inner: number[][] = [[SHOULDER[0] * radius + half0, 0]];
  for (let i = 0; i <= SEGMENTS; i += 1) {
    const t = i / SEGMENTS;
    const x = curve(0, t);
    const y = curve(1, t) * reach;
    const dx = slope(0, t);
    const dy = slope(1, t) * reach;
    const half = (SHOULDER_WIDTH + (HAND_WIDTH - SHOULDER_WIDTH) * t) / 2 / Math.hypot(dx, dy);
    outer.push((x - dy * half) * radius, (y + dx * half) * radius * side);
    inner.unshift([(x + dy * half) * radius, (y - dx * half) * radius * side]);
  }
  return {
    outline: [...outer, ...inner.flat()],
    hand: { x: HAND[0] * radius, y: HAND[1] * reach * radius * side },
  };
}
