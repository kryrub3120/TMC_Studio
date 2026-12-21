import {
  DEFAULT_BALL_DEFAULTS,
  DEFAULT_LINE_SETTINGS,
  getElementZIndex,
  type BoardDocument,
  type BoardElement,
} from '@tmc/core';
import { renderArrow, renderPlayer } from './elements.js';
import { fittedViewBox } from './fit.js';
import { escapeXml, finite, paint } from './svg.js';

/** Brand colour of the attacking side per content library. */
const ACCENTS = { rondo: '#ff6b2c', throwin: '#2b5bff', defence: '#a67bff' } as const;

export interface BoardSvgOptions {
  fitToElements?: boolean;
  economy?: boolean;
  /** Use Studio player colors instead of the default library branding. */
  teamColors?: 'brand' | 'document';
  library?: keyof typeof ACCENTS;
  /** Defaults to the board's active step. */
  stepIndex?: number;
  /** Emphasize the numbered action when a board shares one frame across steps. */
  activeAction?: number;
  /** Render the first step without arrows. Suitable for public Premium previews. */
  setupOnly?: boolean;
  /** Optional localized accessible name. */
  title?: string;
}

function pitch(board: BoardDocument, economy: boolean): string {
  const width = finite(board.pitchConfig.width, 1050);
  const height = finite(board.pitchConfig.height, 680);
  const padding = finite(board.pitchConfig.padding, 40);
  const settings = board.pitchSettings;
  const markingColor = economy ? '#737373' : '#ffffff';
  const stripes = economy ? '<rect width="100%" height="100%" fill="#ffffff"/>' : Array.from({ length: 5 }, (_, index) =>
    `<rect x="0" y="${index * (height + 2 * padding) / 5}" width="100%" height="20%" fill="${index % 2 ? '#288334' : '#2d8a3e'}"/>`,
  ).join('');
  if (settings?.view === 'plain') return stripes;

  const lines = settings?.lines ?? DEFAULT_LINE_SETTINGS;
  const portrait = (settings?.orientation ?? (height > width ? 'portrait' : 'landscape')) === 'portrait';
  const length = portrait ? height : width;
  const span = portrait ? width : height;
  const view = settings?.view ?? 'full';
  const cropped = view === 'half' || view === 'penalty-area';
  const ends = view === 'half-right' || view === 'attacking-third' ? [length]
    : cropped || view === 'half-left' || view === 'defensive-third' ? [0]
    : view === 'center' ? [] : [0, length];
  const unit = span / 68;
  const markings = [
    lines.showOutline ? `<rect width="${length}" height="${span}"/>` : '',
    !cropped && lines.showCenterLine ? `<path d="M${length / 2} 0v${span}"/>` : '',
    !cropped && lines.showCenterCircle ? `<circle cx="${length / 2}" cy="${span / 2}" r="${9.15 * unit}"/>` : '',
    ...ends.map((end) => {
      const area = (depth: number, breadth: number) =>
        `<rect x="${end === 0 ? 0 : end - depth * unit}" y="${(span - breadth * unit) / 2}" width="${depth * unit}" height="${breadth * unit}"/>`;
      return [
        lines.showPenaltyAreas ? area(16.5, 40.32) : '',
        lines.showGoalAreas ? area(5.5, 18.32) : '',
        lines.showPenaltySpots ? `<circle cx="${end === 0 ? 11 * unit : end - 11 * unit}" cy="${span / 2}" r="2" fill="${markingColor}"/>` : '',
        lines.showGoals ? `<rect x="${end === 0 ? -12 : end}" y="${(span - 7.32 * unit) / 2}" width="12" height="${7.32 * unit}"/>` : '',
      ].join('');
    }),
  ].join('');
  const transform = portrait
    ? `translate(${padding + width} ${padding}) rotate(90)`
    : `translate(${padding} ${padding})`;
  return `${stripes}<g transform="${transform}" fill="none" stroke="${markingColor}" stroke-opacity=".7" stroke-width="2">${markings}</g>`;
}

function renderElement(element: BoardElement, board: BoardDocument, accent: string, economy: boolean, teamColors: BoardSvgOptions['teamColors']): string {
  const ink = (color?: string) => economy ? '#525252' : paint(color, '#ffffff');
  switch (element.type) {
    case 'player':
      return renderPlayer(element, board.teamSettings, accent, economy, board.playerOrientationSettings, teamColors);
    case 'arrow':
      return renderArrow(element, accent, economy);
    case 'ball': {
      const ball = DEFAULT_BALL_DEFAULTS;
      return `<circle cx="${finite(element.position.x)}" cy="${finite(element.position.y)}" r="${finite(element.radius, ball.radius)}" fill="${(economy ? '#ffffff' : paint(element.color, ball.color))}" stroke="${(economy ? '#525252' : paint(element.strokeColor, ball.strokeColor))}" stroke-width="${finite(element.strokeWidth, ball.strokeWidth)}"/>`;
    }
    case 'zone': {
      const x = finite(element.position.x);
      const y = finite(element.position.y);
      const border = element.borderStyle === 'none' ? 'none' : ink(element.borderColor);
      const style = `fill="${ink(element.fillColor)}" fill-opacity="${finite(element.opacity)}" stroke="${border}" stroke-width="${finite(element.borderWidth, 3)}"${element.borderStyle === 'dashed' ? ' stroke-dasharray="10 8"' : ''}`;
      if (element.shape === 'ellipse') {
        return `<ellipse cx="${x + element.width / 2}" cy="${y + element.height / 2}" rx="${element.width / 2}" ry="${element.height / 2}" ${style}/>`;
      }
      if (element.shape === 'polygon' && element.points?.length) {
        return `<polygon transform="translate(${x} ${y})" points="${element.points.map((value) => finite(value)).join(' ')}" ${style}/>`;
      }
      return `<rect x="${x}" y="${y}" width="${finite(element.width)}" height="${finite(element.height)}" ${style}/>`;
    }
    case 'text':
      return `<text x="${finite(element.position.x)}" y="${finite(element.position.y) + finite(element.fontSize)}" fill="${ink(element.color)}" font-size="${finite(element.fontSize)}" font-weight="${element.bold ? 'bold' : 'normal'}" font-style="${element.italic ? 'italic' : 'normal'}">${escapeXml(element.content)}</text>`;
    case 'drawing':
      return `<polyline points="${element.points.map((value) => finite(value)).join(' ')}" fill="none" stroke="${ink(element.color)}" stroke-width="${finite(element.strokeWidth)}" opacity="${finite(element.opacity)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'equipment': {
      const shape = element.equipmentType === 'cone' ? '<path d="M0 -9 8 7H-8Z"/>' : '<rect x="-8" y="-6" width="16" height="12" rx="2"/>';
      return `<g transform="translate(${finite(element.position.x)} ${finite(element.position.y)}) rotate(${finite(element.rotation)}) scale(${finite(element.scale, 1)})" fill="${ink(element.color)}">${shape}</g>`;
    }
    default:
      return '';
  }
}

export function renderBoardSvg(board: BoardDocument, options: BoardSvgOptions = {}): string {
  const stepIndex = options.setupOnly ? 0 : options.stepIndex ?? board.currentStepIndex;
  const elements = board.steps[stepIndex]?.elements ?? board.steps[0]?.elements ?? [];
  const width = finite(board.pitchConfig.width, 1050);
  const height = finite(board.pitchConfig.height, 680);
  const padding = finite(board.pitchConfig.padding, 40);
  const economy = options.economy ?? false;
  const accent = ACCENTS[options.library ?? 'rondo'];
  const title = options.title === undefined ? '' : `<title>${escapeXml(options.title)}</title>`;
  const activeAction = elements.some((element) => element.type === 'arrow' && element.number === options.activeAction)
    ? options.activeAction : undefined;
  const visible = [...elements].sort((a, b) => getElementZIndex(a) - getElementZIndex(b))
    .filter((element) => !options.setupOnly || element.type !== 'arrow');
  const content = visible.map((element) => {
      const markup = renderElement(element, board, accent, economy, options.teamColors);
      return activeAction !== undefined && element.type === 'arrow' && element.number !== activeAction
        ? `<g opacity=".25">${markup}</g>` : markup;
    }).join('');
  const fit = options.fitToElements && fittedViewBox(visible, board.playerOrientationSettings);
  // Keep the percentage-based pitch stripes relative to the original board.
  const background = fit
    ? `<svg width="${width + 2 * padding}" height="${height + 2 * padding}">${pitch(board, economy)}</svg>`
    : pitch(board, economy);
  const viewBox = fit || `0 0 ${width + 2 * padding} ${height + 2 * padding}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" font-family="sans-serif"${title ? ' role="img"' : ' aria-hidden="true"'}>${title}${background}${content}</svg>`;
}
