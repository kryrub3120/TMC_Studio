import { armShape, ballArt, DEFAULT_BALL_DEFAULTS, DEFAULT_TEAM_SETTINGS, gazeOf, hurdleStripe, KEEPER_RING, mixColor, MONO_INK, monoLook, NUMBER_PLATE, playerOutline, REBOUNDER, resolveReadableTextColor } from '@tmc/core';
import type { BoardSvgOptions } from './index.js';
import type { ArrowElement, ArrowHead, BallElement, EquipmentElement, PlayerElement, PlayerOrientationSettings, Position, TeamSettings } from '@tmc/core';
import { escapeXml, finite, paint } from './svg.js';

function centeredText(label: string, x: number, y: number, size: number, color: string): string {
  return `<text x="${x}" y="${y + size * .35}" fill="${color}" font-size="${size}" font-weight="bold" text-anchor="middle">${escapeXml(label)}</text>`;
}

const f = (value: number) => Math.round(value * 100) / 100;

/** Vision wedge (60°, 6 × radius) as drawn by PlayerNode in the editor. Facing: 0° = up. */
function renderVision(radius: number, facing: number, fill: string): string {
  const reach = radius * 6;
  const point = (degrees: number) => {
    const rad = ((degrees - 90) * Math.PI) / 180;
    return `${f(Math.cos(rad) * reach)} ${f(Math.sin(rad) * reach)}`;
  };
  return `<path d="M0 0L${point(facing - 30)}A${f(reach)} ${f(reach)} 0 0 1 ${point(facing + 30)}Z" fill="${fill}" fill-opacity=".28" stroke="${fill}" stroke-width="${f(Math.max(1, radius * .08))}"/>`;
}

/** Open arms in the shirt colour, the same shape as in the editor. */
function renderArms(radius: number, facing: number, shape: PlayerElement['shape'], fill: string, stroke: string): string {
  const arms = ([-1, 1] as const).map((side) => {
    const { outline, hand } = armShape(radius, side, shape);
    const points = outline.map(f).join(' ');
    return `<polygon points="${points}"/><circle cx="${f(hand.x)}" cy="${f(hand.y)}" r="${f(radius * .19)}" fill="#ffffff"/>`;
  });
  return `<g transform="rotate(${f(facing - 90)})" fill="${fill}" stroke="${stroke}" stroke-width="${f(Math.max(1.5, radius * .11))}" stroke-linejoin="round">${arms.join('')}</g>`;
}

/** The same football as in the editor, without its light and shade. */
/** A hurdle and a rebounder on a picture of the coach's board, as in the editor. */
export function renderTraining(item: EquipmentElement, ink?: string): string | undefined {
  if (item.equipmentType !== 'hurdle' && item.equipmentType !== 'rebounder') return undefined;
  const points = (list: readonly number[]) => list.flatMap((value, i) => (i % 2 ? [] : [`${value} ${list[i + 1]}`])).join('L');
  const color = ink ?? paint(item.color, item.equipmentType === 'hurdle' ? '#dc2626' : '#38bdf8');
  let art: string;
  if (item.equipmentType === 'hurdle') {
    const legs = ink ?? '#cbd5e1';
    const stripe = ink ?? hurdleStripe(color);
    art = [-21, 17].map((x) => `<path d="M${x} -12h4v17h-4zM${x - 3} 4h10v3h-10z" fill="${legs}"/>`).join('')
      + `<path d="M-25 -15h50v6h-50z" fill="#ffffff" stroke="${legs}" stroke-width=".6"/>`
      + `<path d="M-25 -15h10v6h-10zM-5 -15h10v6h-10zM15 -15h10v6h-10z" fill="${stripe}"/>`;
  } else {
    const frame = `M${points(REBOUNDER.frame)}Z`;
    art = REBOUNDER.stand.map((leg) => `<path d="M${points(leg)}" fill="none" stroke="${ink ?? '#64748b'}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
      + `<path d="${frame}" fill="${color}" fill-opacity=".22"/>`
      + REBOUNDER.net.map((line) => `<path d="M${points(line)}" stroke="${ink ?? '#94a3b8'}" stroke-width=".8"/>`).join('')
      + `<path d="${frame}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>`;
  }
  return `<g transform="translate(${finite(item.position.x)} ${finite(item.position.y)}) rotate(${finite(item.rotation)}) scale(${finite(item.scale, 1)})">${art}</g>`;
}

export function renderBall(ball: BallElement, economy = false): string {
  const defaults = DEFAULT_BALL_DEFAULTS;
  const radius = finite(ball.radius, defaults.radius);
  const fill = economy ? '#ffffff' : paint(ball.color, defaults.color);
  const ink = economy ? '#525252' : paint(ball.strokeColor, defaults.strokeColor);
  const line = (points: number[]) => points.map((value) => Math.round(value * radius * 10) / 10).join(' ');
  const { patches, seams } = ballArt();
  return `<g transform="translate(${finite(ball.position.x)} ${finite(ball.position.y)})">`
    + `<circle r="${radius}" fill="${fill}"/>`
    + `<path d="${patches.map((points) => `M${line(points)}Z`).join('')}" fill="${ink}"/>`
    + `<path d="${seams.map((points) => `M${line(points)}`).join('')}" fill="none" stroke="${ink}" stroke-width="${f(radius * .06)}"/>`
    + `<circle r="${radius}" fill="none" stroke="${ink}" stroke-width="${finite(ball.strokeWidth, defaults.strokeWidth) / 2}"/></g>`;
}

/** The vision wedge comes apart from the player, so the board can keep every wedge under every shirt number. */
export function renderPlayer(
  player: PlayerElement,
  teams: TeamSettings | undefined,
  accent: string,
  economy = false,
  orientation?: PlayerOrientationSettings,
  teamColors: BoardSvgOptions['teamColors'] = 'brand',
  mono = false,
): { vision: string; body: string } {
  const x = finite(player.position.x);
  const y = finite(player.position.y);
  const radius = finite(player.radius, 18);
  const team = teams?.[player.team];
  let fill: string;
  let textColor: string;
  if (economy) {
    fill = player.team === 'away' ? '#404040' : '#ffffff';
    textColor = player.team === 'away' ? '#ffffff' : '#171717';
  } else if (teamColors === 'document') {
    // Match PlayerNode, including the legacy number-one goalkeeper rule.
    const defaults = DEFAULT_TEAM_SETTINGS[player.team] ?? DEFAULT_TEAM_SETTINGS.home;
    const settings = team ?? defaults;
    const isGoalkeeper = player.isGoalkeeper ?? player.number === 1;
    fill = isGoalkeeper
      ? paint(settings.goalkeeperColor, defaults.goalkeeperColor ?? '#fbbf24')
      : paint(player.color, paint(settings.primaryColor, defaults.primaryColor));
    textColor = paint(player.textColor, resolveReadableTextColor(fill, paint(settings.secondaryColor, defaults.secondaryColor)));
  } else {
    const fallback = player.team === 'home' ? accent : player.team === 'away' ? '#0b1220' : team?.primaryColor;
    fill = paint(player.color ?? (player.isGoalkeeper ? team?.goalkeeperColor : undefined), paint(fallback, '#0b1220'));
    textColor = paint(player.textColor, player.team === 'home' ? '#0b1220' : '#ffffff');
  }
  const stroke = economy ? '#404040' : player.team === 'away' ? '#ffffff' : '#0b1220';
  // As on the board of the editor, a name stands beside the player and the number stays on them.
  const label = player.showLabel && teamColors !== 'document' ? player.label : player.number?.toString();
  // Same switches as the editor: the document toggle, then per-player vision opt-out.
  const facing = finite(player.orientation, 0);
  const shapes = {
    circle: `<circle r="${radius}"/>`,
    square: `<rect x="${-radius}" y="${-radius}" width="${2 * radius}" height="${2 * radius}" rx="3"/>`,
    triangle: `<path${facing ? ` transform="rotate(${f(facing)})"` : ''} d="M0 ${-radius} ${radius} ${radius} ${-radius} ${radius}Z"/>`,
    diamond: `<path d="M0 ${-radius} ${radius} 0 0 ${radius} ${-radius} 0Z"/>`,
  };
  const place = `transform="translate(${x} ${y})" opacity="${finite(player.opacity, 1)}"`;
  const vision = orientation?.enabled && orientation.showVision && player.showVision !== false
    ? `<g ${place}>${renderVision(radius, facing + gazeOf(player, orientation), mono ? MONO_INK : fill)}</g>` : '';
  // Pictures of the coach's own board look as in the editor; the content sites keep their flat style.
  if (mono || (!economy && teamColors === 'document')) {
    const front = player.shape === 'triangle' && facing ? ` transform="rotate(${f(facing)})"` : '';
    const d = `M${playerOutline(player.shape, radius).map(([px, py]) => `${f(px)} ${f(py)}`).join('L')}Z`;
    const unit = radius / 18;
    const narrow = player.shape === 'triangle' && (player.number ?? 0) > 9;
    const size = finite(player.fontSize, radius) * (narrow ? 21 / 22 : 1);
    let body: string;
    if (mono) {
      const look = monoLook(player);
      const shirt = look.fill === MONO_INK ? MONO_INK : '#ffffff';
      const arms = orientation?.enabled && orientation.showArms ? renderArms(radius, facing, player.shape, shirt, MONO_INK) : '';
      const ring = look.keeper
        ? `<path d="${d}"${front ? ` transform="rotate(${f(facing)}) scale(${KEEPER_RING.grow})"` : ` transform="scale(${KEEPER_RING.grow})"`} fill="#ffffff" stroke="${MONO_INK}" stroke-width="${f((KEEPER_RING.width * unit) / KEEPER_RING.grow)}" stroke-linejoin="round"/>` : '';
      const stripes = look.stripes
        ? `<pattern id="mono-stripes" width="${f(6.4 * unit)}" height="${f(6.4 * unit)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${f(6.4 * unit)}" height="${f(6.4 * unit)}" fill="#ffffff"/><rect width="${f(3 * unit)}" height="${f(6.4 * unit)}" fill="${MONO_INK}"/></pattern>` : '';
      const plate = look.stripes && label
        ? `<rect x="${f((-NUMBER_PLATE.width / 2) * unit)}" y="${f((-NUMBER_PLATE.height / 2) * unit)}" width="${f(NUMBER_PLATE.width * unit)}" height="${f(NUMBER_PLATE.height * unit)}" rx="${f(NUMBER_PLATE.radius * unit)}" fill="#ffffff"/>` : '';
      body = `${stripes}${ring}${arms}<path d="${d}"${front} fill="${look.stripes ? 'url(#mono-stripes)' : look.fill}" stroke="${MONO_INK}" stroke-width="${f(look.width * unit)}" stroke-linejoin="round"${look.dash ? ` stroke-dasharray="${look.dash.map((length) => f(length * unit)).join(' ')}"` : ''}/>${plate}${label ? centeredText(label, 0, 0, size, look.number) : ''}`;
    } else {
      const arms = orientation?.enabled && orientation.showArms ? renderArms(radius, facing, player.shape, fill, mixColor(fill, 0, 0.35)) : '';
      // Named after its colour, so that players of one team share it.
      const id = `shirt-${fill.replace(/[^\w]/g, '')}`;
      const gradient = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(-10 * unit)}" y1="${f(-18 * unit)}" x2="${f(10 * unit)}" y2="${f(18 * unit)}"><stop offset="0" stop-color="${mixColor(fill, 255, 0.18)}"/><stop offset=".5" stop-color="${fill}"/><stop offset="1" stop-color="${mixColor(fill, 0, 0.12)}"/></linearGradient>`;
      const shadow = `<g transform="translate(${f(0.8 * unit)} ${f(2.4 * unit)})"><path d="${d}"${front} fill="#000000" opacity=".26"/></g>`;
      body = `${gradient}${arms}${shadow}<path d="${d}"${front} fill="url(#${id})" stroke="#ffffff" stroke-width="${f(1.8 * unit)}" stroke-linejoin="round"/>${label ? centeredText(label, 0, 0, size, textColor) : ''}`;
    }
    return { vision, body: `<g ${place}>${body}</g>` };
  }
  const arms = orientation?.enabled && orientation.showArms ? renderArms(radius, facing, player.shape, fill, stroke) : '';
  const body = `<g ${place}>${arms}<g fill="${fill}" stroke="${stroke}" stroke-width="3">${shapes[player.shape ?? 'circle']}</g>${label ? centeredText(label, 0, 0, finite(player.fontSize, radius), textColor) : ''}</g>`;
  return { vision, body };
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

/** A shot is a double line and a dribble a wavy one, so black-and-white arrows stay apart. */
function monoStroke(kind: 'shoot' | 'dribble', start: Position, end: Position, control: Position | undefined, width: number): string {
  const c = control ?? { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  const length = Math.hypot(c.x - start.x, c.y - start.y) + Math.hypot(end.x - c.x, end.y - c.y);
  const count = Math.max(2, Math.ceil(length / 4));
  const line = (offset: (along: number) => number) => Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const x = (1 - t) ** 2 * start.x + 2 * (1 - t) * t * c.x + t * t * end.x;
    const y = (1 - t) ** 2 * start.y + 2 * (1 - t) * t * c.y + t * t * end.y;
    const dx = (1 - t) * (c.x - start.x) + t * (end.x - c.x);
    const dy = (1 - t) * (c.y - start.y) + t * (end.y - c.y);
    const size = Math.hypot(dx, dy) || 1;
    // The last bit is straight, under the head.
    const shift = i === count ? 0 : offset(t * length);
    return `${i ? 'L' : 'M'}${f(x - (dy / size) * shift)} ${f(y + (dx / size) * shift)}`;
  }).join('');
  const paths = kind === 'shoot'
    ? [line(() => width * 0.9), line(() => -width * 0.9)]
    : [line((along) => Math.sin(along / 5) * width * 1.6)];
  return paths.map((d) => `<path d="${d}" fill="none" stroke="${MONO_INK}" stroke-width="${f(width * (kind === 'shoot' ? 0.75 : 1))}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
}

export function renderArrow(arrow: ArrowElement, accent: string, economy = false, mono = false): string {
  const point = ({ x, y }: Position): Position => ({ x: finite(x), y: finite(y) });
  const start = point(arrow.startPoint);
  const end = point(arrow.endPoint);
  const control = arrow.curveControl && point(arrow.curveControl);
  // Editor conventions (ArrowNode): pass = solid line, run = dashed line.
  const pass = arrow.arrowType === 'pass';
  const color = mono ? MONO_INK : economy ? '#525252' : pass ? '#ffffff' : paint(arrow.color, accent);
  const width = finite(arrow.strokeWidth, 4);
  const path = control ? `Q${control.x} ${control.y} ${end.x} ${end.y}` : `L${end.x} ${end.y}`;
  const x = control ? (start.x + 2 * control.x + end.x) / 4 : (start.x + end.x) / 2;
  const y = control ? (start.y + 2 * control.y + end.y) / 4 : (start.y + end.y) / 2;
  const number = arrow.showNumber !== false && arrow.number != null
    ? `<circle cx="${x}" cy="${y}" r="12" fill="#0b1220" stroke="#ffffff" stroke-width="2"/>${centeredText(String(arrow.number), x, y, 14, '#ffffff')}`
    : '';
  const line = mono && (arrow.arrowType === 'shoot' || arrow.arrowType === 'dribble')
    ? monoStroke(arrow.arrowType, start, end, control, width)
    : `<path d="M${start.x} ${start.y}${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${arrow.arrowType === 'run' ? ' stroke-dasharray="12 7"' : ''}/>`;
  return `${line}${arrowHead(arrow.startHead ?? 'none', start, control ?? end, color, width)}${arrowHead(arrow.endHead ?? 'arrow', end, control ?? start, color, width)}${number}`;
}
