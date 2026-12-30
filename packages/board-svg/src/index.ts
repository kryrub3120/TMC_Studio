import {
  DEFAULT_LINE_SETTINGS,
  getElementZIndex,
  type BoardDocument,
  type BoardElement,
} from '@tmc/core';
import { renderArrow, renderBall, renderPlayer, renderTraining } from './elements.js';
import { fittedViewBox } from './fit.js';
import { playerNames } from './names.js';
import { escapeXml, finite, paint } from './svg.js';

/** Brand colour of the attacking side per content library. */
const ACCENTS = { rondo: '#ff6b2c', throwin: '#2b5bff', defence: '#a67bff' } as const;

/** Corner arc in board units, drawn a little larger than 1 m so it survives a card-sized diagram. */
const CORNER = 12;

export interface BoardSvgOptions {
  fitToElements?: boolean;
  economy?: boolean;
  /** Black and white: ink on white, teams told apart by fill and edge, arrows by their line. */
  mono?: boolean;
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

const GRASS = '#2d8a3e';

/** The surface colour of the board, as TMC Studio draws it. */
export function pitchColor(board: Pick<BoardDocument, 'pitchSettings'>): string {
  return paint(board.pitchSettings?.primaryColor, GRASS);
}

function pitch(board: BoardDocument, economy: boolean): string {
  const width = finite(board.pitchConfig.width, 1050);
  const height = finite(board.pitchConfig.height, 680);
  const padding = finite(board.pitchConfig.padding, 40);
  const settings = board.pitchSettings;
  const surface = pitchColor(board);
  const lineColor = paint(settings?.lineColor, '#ffffff');
  // The preset white lines are see-through; `stroke-opacity` below already does that here.
  const markingColor = economy ? '#737373' : /^rgba\(255,\s*255,\s*255,/.test(lineColor) ? '#ffffff' : lineColor;
  // Published diagrams keep their slightly softer grass stripe.
  const stripe = surface.toLowerCase() === GRASS ? '#288334' : paint(settings?.stripeColor, surface);
  const stripes = economy || settings?.showStripes === false
    ? `<rect width="100%" height="100%" fill="${economy ? '#ffffff' : surface}"/>`
    : Array.from({ length: 5 }, (_, index) =>
      `<rect x="0" y="${index * (height + 2 * padding) / 5}" width="100%" height="20%" fill="${index % 2 ? stripe : surface}"/>`,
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
  /** Half of the chord that the edge of the penalty area cuts from the 9.15 m circle around the spot. */
  const arcHalf = Math.sqrt(9.15 ** 2 - 5.5 ** 2) * unit;
  /** Half boards run past the halfway line, so it sits 52.5 m from the goal instead of in the middle. */
  const halfway = view === 'half' ? 52.5 * unit : length / 2;
  const hasHalfway = view === 'half' ? length > halfway : !cropped;
  const markings = [
    // A cropped board stays open towards midfield, as in TMC Studio.
    lines.showOutline ? cropped ? `<path d="M${length} 0H0V${span}H${length}"/>` : `<rect width="${length}" height="${span}"/>` : '',
    hasHalfway && lines.showCenterLine ? `<path d="M${halfway} 0v${span}"/>` : '',
    hasHalfway && lines.showCenterCircle ? `<circle cx="${halfway}" cy="${span / 2}" r="${9.15 * unit}"/><circle cx="${halfway}" cy="${span / 2}" r="4" fill="${markingColor}" stroke="none"/>` : '',
    ...ends.map((end) => {
      const area = (depth: number, breadth: number) =>
        `<rect x="${end === 0 ? 0 : end - depth * unit}" y="${(span - breadth * unit) / 2}" width="${depth * unit}" height="${breadth * unit}"/>`;
      return [
        lines.showPenaltyAreas ? area(16.5, 40.32) : '',
        lines.showGoalAreas ? area(5.5, 18.32) : '',
        lines.showPenaltySpots ? `<circle cx="${end === 0 ? 11 * unit : end - 11 * unit}" cy="${span / 2}" r="4" fill="${markingColor}" stroke="none"/>`
          + `<path d="M${end === 0 ? 16.5 * unit : end - 16.5 * unit} ${span / 2 - arcHalf}a${9.15 * unit} ${9.15 * unit} 0 0 ${end === 0 ? 1 : 0} 0 ${2 * arcHalf}"/>` : '',
        lines.showCornerArcs ? `<path d="M${end === 0 ? CORNER : end - CORNER} 0A${CORNER} ${CORNER} 0 0 ${end === 0 ? 1 : 0} ${end} ${CORNER}M${end} ${span - CORNER}A${CORNER} ${CORNER} 0 0 ${end === 0 ? 1 : 0} ${end === 0 ? CORNER : end - CORNER} ${span}"/>` : '',
        lines.showGoals ? `<rect x="${end === 0 ? -12 : end}" y="${(span - 7.32 * unit) / 2}" width="12" height="${7.32 * unit}"/>` : '',
      ].join('');
    }),
  ].join('');
  const transform = portrait
    ? `translate(${padding + width} ${padding}) rotate(90)`
    : `translate(${padding} ${padding})`;
  // The drawing above has its goal at the start: at the top, or on the left of a lying board.
  const ownEnd = !cropped || (portrait ? !settings?.flipped : !!settings?.flipped);
  const turned = ownEnd ? '' : ` rotate(180 ${length / 2} ${span / 2})`;
  return `${stripes}<g transform="${transform}${turned}" fill="none" stroke="${markingColor}" stroke-opacity=".85" stroke-width="2.5">${markings}</g>`;
}

function renderElement(element: BoardElement, board: BoardDocument, accent: string, economy: boolean, teamColors: BoardSvgOptions['teamColors'], mono: boolean): string {
  const ink = (color?: string) => mono ? '#0b0b0b' : economy ? '#525252' : paint(color, '#ffffff');
  switch (element.type) {
    case 'player':
      return renderPlayer(element, board.teamSettings, accent, economy, board.playerOrientationSettings, teamColors, mono).body;
    case 'arrow':
      return renderArrow(element, accent, economy, mono);
    case 'ball':
      return renderBall(element, economy);
    case 'zone': {
      const x = finite(element.position.x);
      const y = finite(element.position.y);
      const border = element.borderStyle === 'none' ? 'none' : ink(element.borderColor);
      // Without colour a zone is lightly hatched.
      const fill = mono ? 'url(#mono-hatch)' : ink(element.fillColor);
      const style = `fill="${fill}" fill-opacity="${mono ? 1 : finite(element.opacity)}" stroke="${border}" stroke-width="${finite(element.borderWidth, 3)}"${element.borderStyle === 'dashed' ? ' stroke-dasharray="10 8"' : ''}`;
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
      const drawn = mono || teamColors === 'document' ? renderTraining(element, mono || economy ? ink() : undefined) : undefined;
      if (drawn) return drawn;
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
  const mono = options.mono ?? false;
  const economy = mono || (options.economy ?? false);
  const accent = ACCENTS[options.library ?? 'rondo'];
  const title = options.title === undefined ? '' : `<title>${escapeXml(options.title)}</title>`;
  const activeAction = elements.some((element) => element.type === 'arrow' && element.number === options.activeAction)
    ? options.activeAction : undefined;
  const visible = [...elements].sort((a, b) => getElementZIndex(a) - getElementZIndex(b))
    .filter((element) => !options.setupOnly || element.type !== 'arrow');
  const firstPlayer = visible.findIndex((element) => element.type === 'player');
  const visions = visible.map((element) => element.type === 'player'
    ? renderPlayer(element, board.teamSettings, accent, economy, board.playerOrientationSettings, options.teamColors, mono).vision : '').join('');
  const content = visible.map((element, index) => {
      const markup = renderElement(element, board, accent, economy, options.teamColors, mono);
      return activeAction !== undefined && element.type === 'arrow' && element.number !== activeAction
        ? `<g opacity=".25">${markup}</g>` : index === firstPlayer ? visions + markup : markup;
    }).join('');
  const names = options.teamColors === 'document' ? playerNames(visible) : { markup: '', boxes: [] };
  const fit = options.fitToElements && fittedViewBox(visible, board.playerOrientationSettings, names.boxes);
  // Keep the percentage-based pitch stripes relative to the original board.
  const background = fit
    ? `<svg width="${width + 2 * padding}" height="${height + 2 * padding}">${pitch(board, economy)}</svg>`
    : pitch(board, economy);
  const viewBox = fit || `0 0 ${width + 2 * padding} ${height + 2 * padding}`;
  const hatch = mono ? '<pattern id="mono-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="1.2" height="12" fill="#777777"/></pattern>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" font-family="sans-serif"${title ? ' role="img"' : ' aria-hidden="true"'}>${title}${hatch}${background}${content}${names.markup}</svg>`;
}

/** The page diagram centered on a 1200×630 canvas for social previews. Also rasterized in TMC Admin. */
export function boardOgSvg(board: BoardDocument, options?: BoardSvgOptions): string {
  const svg = renderBoardSvg(board, options).replace('<svg ', '<svg x="0" y="0" width="1200" height="630" ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${options?.economy || options?.mono ? '#ffffff' : pitchColor(board)}"/>${svg}</svg>`;
}
