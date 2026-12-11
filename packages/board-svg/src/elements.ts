import type { ArrowElement, ArrowHead, PlayerElement, Position, TeamSettings } from '@tmc/core';
import { escapeXml, finite, paint } from './svg.js';

function centeredText(label: string, x: number, y: number, size: number, color: string): string {
  return `<text x="${x}" y="${y + size * .35}" fill="${color}" font-size="${size}" font-weight="bold" text-anchor="middle">${escapeXml(label)}</text>`;
}

export function renderPlayer(player: PlayerElement, teams: TeamSettings | undefined, accent: string, economy = false): string {
  const x = finite(player.position.x);
  const y = finite(player.position.y);
  const radius = finite(player.radius, 18);
  const team = teams?.[player.team];
  const fallback = player.team === 'home' ? accent : player.team === 'away' ? '#0b1220' : team?.primaryColor;
  const fill = economy ? (player.team === 'away' ? '#404040' : '#ffffff') : paint(player.color ?? (player.isGoalkeeper ? team?.goalkeeperColor : undefined), paint(fallback, '#0b1220'));
  const stroke = economy ? '#404040' : player.team === 'away' ? '#ffffff' : '#0b1220';
  const textColor = economy ? (player.team === 'away' ? '#ffffff' : '#171717')
    : paint(player.textColor, player.team === 'home' ? '#0b1220' : '#ffffff');
  const label = player.showLabel ? player.label : player.number?.toString();
  const shapes = {
    circle: `<circle r="${radius}"/>`,
    square: `<rect x="${-radius}" y="${-radius}" width="${2 * radius}" height="${2 * radius}" rx="3"/>`,
    triangle: `<path d="M0 ${-radius} ${radius} ${radius} ${-radius} ${radius}Z"/>`,
    diamond: `<path d="M0 ${-radius} ${radius} 0 0 ${radius} ${-radius} 0Z"/>`,
  };
  return `<g transform="translate(${x} ${y})" opacity="${finite(player.opacity, 1)}"><g fill="${fill}" stroke="${stroke}" stroke-width="3">${shapes[player.shape ?? 'circle']}</g>${label ? centeredText(label, 0, 0, finite(player.fontSize, radius), textColor) : ''}</g>`;
}

function arrowHead(head: ArrowHead, tip: Position, from: Position, color: string, width: number): string {
  if (head === 'none') return '';
  const size = Math.max(width * 3, 10);
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x) * 180 / Math.PI;
  const shape = head === 'dot' ? `<circle r="${width * 1.5}"/>`
    : head === 'bar' ? `<path d="M0 ${-size / 2}v${size}" stroke="${color}" stroke-width="${width}"/>`
    : `<path d="M0 0 ${-size} ${-size / 2} ${-size} ${size / 2}Z"/>`;
  return `<g transform="translate(${tip.x} ${tip.y}) rotate(${angle})" fill="${color}">${shape}</g>`;
}

export function renderArrow(arrow: ArrowElement, accent: string, economy = false): string {
  const point = ({ x, y }: Position): Position => ({ x: finite(x), y: finite(y) });
  const start = point(arrow.startPoint);
  const end = point(arrow.endPoint);
  const control = arrow.curveControl && point(arrow.curveControl);
  const pass = arrow.arrowType === 'pass';
  const color = economy ? '#525252' : pass ? '#ffffff' : paint(arrow.color, accent);
  const width = finite(arrow.strokeWidth, 4);
  const path = control ? `Q${control.x} ${control.y} ${end.x} ${end.y}` : `L${end.x} ${end.y}`;
  const x = control ? (start.x + 2 * control.x + end.x) / 4 : (start.x + end.x) / 2;
  const y = control ? (start.y + 2 * control.y + end.y) / 4 : (start.y + end.y) / 2;
  const number = arrow.showNumber !== false && arrow.number != null
    ? `<circle cx="${x}" cy="${y}" r="12" fill="#0b1220" stroke="#ffffff" stroke-width="2"/>${centeredText(String(arrow.number), x, y, 14, '#ffffff')}`
    : '';
  return `<path d="M${start.x} ${start.y}${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${pass ? ' stroke-dasharray="10 8"' : ''}/>${arrowHead(arrow.startHead ?? 'none', start, control ?? end, color, width)}${arrowHead(arrow.endHead ?? 'arrow', end, control ?? start, color, width)}${number}`;
}
