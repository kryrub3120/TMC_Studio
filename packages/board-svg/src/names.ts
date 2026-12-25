/** The names of players beside them, placed by the same rule as on the board of the editor. */

import { labelOffset, placeLabels, type BoardElement, type LabelBody, type PlayerElement } from '@tmc/core';
import { escapeXml, finite } from './svg.js';

const FONT_SIZE = 11;
const HEIGHT = 18;
const GAP = 4;
const MAX_WIDTH = 160;
/** A bold letter, as a share of the font size: nothing can be measured here. */
const LETTER = 0.62;
const AROUND = 14;

export function playerNames(elements: BoardElement[]): { markup: string; boxes: { x: number; y: number; rx: number; ry: number }[] } {
  const room = Math.floor((MAX_WIDTH - AROUND) / (FONT_SIZE * LETTER));
  const texts = new Map<string, { text: string; player: PlayerElement }>();
  const bodies = elements.flatMap((element): LabelBody[] => {
    if (element.type !== 'player' && element.type !== 'ball') return [];
    const radius = finite(element.radius, element.type === 'player' ? 18 : 8);
    const body = { id: element.id, x: finite(element.position.x), y: finite(element.position.y), rx: radius, ry: radius };
    if (element.type !== 'player' || !element.showLabel || !element.label) return [body];
    const text = element.label.length > room ? `${element.label.slice(0, room - 1)}…` : element.label;
    texts.set(element.id, { text, player: element });
    return [{ ...body, label: { width: text.length * FONT_SIZE * LETTER + AROUND, height: HEIGHT } }];
  });
  const sides = placeLabels(bodies, GAP);
  const boxes: { x: number; y: number; rx: number; ry: number }[] = [];
  const markup = bodies.map((body) => {
    const named = texts.get(body.id);
    if (!named || !body.label) return '';
    const offset = labelOffset(sides.get(body.id)!, body, body.label, GAP);
    const x = body.x + offset.x;
    const y = body.y + offset.y;
    const { width, height } = body.label;
    boxes.push({ x, y, rx: width / 2, ry: height / 2 });
    return `<g opacity="${finite(named.player.opacity, 1)}"><rect x="${x - width / 2}" y="${y - height / 2}" width="${width}" height="${height}" rx="5" fill="#08101e" fill-opacity=".88"/>`
      + `<text x="${x}" y="${y + FONT_SIZE * 0.35}" fill="#ffffff" font-size="${FONT_SIZE}" font-weight="bold" text-anchor="middle">${escapeXml(named.text)}</text></g>`;
  }).join('');
  return { markup, boxes };
}
