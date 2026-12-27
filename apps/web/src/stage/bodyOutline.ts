import { playerOutline, type PlayerElement } from '@tmc/core';
import type { Camera } from './camera';

/** Corners of a body as [right, away] on the screen; null = round. The apex of a triangle is the front. */
export function bodyOutline(
  shape: PlayerElement['shape'],
  facing: number,
  look: Camera['look'],
): readonly (readonly [number, number])[] | null {
  switch (shape) {
    case 'square': return [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    case 'triangle': return [0, 120, 240].map((corner) => {
      const angle = ((facing + corner) * Math.PI) / 180;
      const { right, away } = look(Math.sin(angle) * 1.11, -Math.cos(angle) * 1.11);
      return [right, away] as const;
    });
    case 'diamond': return [[0, 1], [1, 0], [0, -1], [-1, 0]];
    default: return null;
  }
}

/** The same seen from straight above: the rounded shapes of the board; null = round. */
export function flatOutline(
  shape: PlayerElement['shape'],
  facing: number,
  look: Camera['look'],
): readonly (readonly [number, number])[] | null {
  if (!shape || shape === 'circle') return null;
  const angle = shape === 'triangle' ? (facing * Math.PI) / 180 : 0;
  return playerOutline(shape, 1).map(([x, y]) => {
    const boardX = x * Math.cos(angle) - y * Math.sin(angle);
    const boardY = x * Math.sin(angle) + y * Math.cos(angle);
    if (shape !== 'triangle') return [boardX, -boardY] as const;
    const { right, away } = look(boardX, boardY);
    return [right, away] as const;
  });
}
