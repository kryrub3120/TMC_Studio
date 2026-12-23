import { D as DEFAULT_TEAM_SETTINGS, a as DEFAULT_BALL_DEFAULTS, g as getElementZIndex, b as DEFAULT_LINE_SETTINGS } from "../entry-server.js";
import { r as resolveReadableTextColor, g as gazeOf, a as armShape, b as ballArt } from "./colorUtils-tp4_PFnP.js";
import "react/jsx-dev-runtime";
import "react/jsx-runtime";
import "react";
import "react-dom/server";
function escapeXml(value) {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]);
}
function paint(value, fallback) {
  return value && /^(?:#[\da-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d.,%+\s-]+\))$/i.test(value) ? value : fallback;
}
function finite(value, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function centeredText(label, x, y, size, color) {
  return `<text x="${x}" y="${y + size * 0.35}" fill="${color}" font-size="${size}" font-weight="bold" text-anchor="middle">${escapeXml(label)}</text>`;
}
const f = (value) => Math.round(value * 100) / 100;
function renderVision(radius, facing, fill) {
  const reach = radius * 6;
  const point = (degrees) => {
    const rad = (degrees - 90) * Math.PI / 180;
    return `${f(Math.cos(rad) * reach)} ${f(Math.sin(rad) * reach)}`;
  };
  return `<path d="M0 0L${point(facing - 30)}A${f(reach)} ${f(reach)} 0 0 1 ${point(facing + 30)}Z" fill="${fill}" fill-opacity=".28" stroke="${fill}" stroke-width="${f(Math.max(1, radius * 0.08))}"/>`;
}
function renderArms(radius, facing, shape, fill, stroke) {
  const arms = [-1, 1].map((side) => {
    const { outline, hand } = armShape(radius, side, shape);
    const points = outline.map(f).join(" ");
    return `<polygon points="${points}"/><circle cx="${f(hand.x)}" cy="${f(hand.y)}" r="${f(radius * 0.19)}" fill="#ffffff"/>`;
  });
  return `<g transform="rotate(${f(facing - 90)})" fill="${fill}" stroke="${stroke}" stroke-width="${f(Math.max(1.5, radius * 0.11))}" stroke-linejoin="round">${arms.join("")}</g>`;
}
function renderBall(ball, economy = false) {
  const defaults = DEFAULT_BALL_DEFAULTS;
  const radius = finite(ball.radius, defaults.radius);
  const fill = economy ? "#ffffff" : paint(ball.color, defaults.color);
  const ink = economy ? "#525252" : paint(ball.strokeColor, defaults.strokeColor);
  const line = (points) => points.map((value) => Math.round(value * radius * 10) / 10).join(" ");
  const { patches, seams } = ballArt();
  return `<g transform="translate(${finite(ball.position.x)} ${finite(ball.position.y)})"><circle r="${radius}" fill="${fill}"/><path d="${patches.map((points) => `M${line(points)}Z`).join("")}" fill="${ink}"/><path d="${seams.map((points) => `M${line(points)}`).join("")}" fill="none" stroke="${ink}" stroke-width="${f(radius * 0.06)}"/><circle r="${radius}" fill="none" stroke="${ink}" stroke-width="${finite(ball.strokeWidth, defaults.strokeWidth) / 2}"/></g>`;
}
function renderPlayer(player, teams, accent, economy = false, orientation, teamColors = "brand") {
  var _a;
  const x = finite(player.position.x);
  const y = finite(player.position.y);
  const radius = finite(player.radius, 18);
  const team = teams == null ? void 0 : teams[player.team];
  let fill;
  let textColor;
  if (economy) {
    fill = player.team === "away" ? "#404040" : "#ffffff";
    textColor = player.team === "away" ? "#ffffff" : "#171717";
  } else if (teamColors === "document") {
    const defaults = DEFAULT_TEAM_SETTINGS[player.team] ?? DEFAULT_TEAM_SETTINGS.home;
    const settings = team ?? defaults;
    const isGoalkeeper = player.isGoalkeeper ?? player.number === 1;
    fill = isGoalkeeper ? paint(settings.goalkeeperColor, defaults.goalkeeperColor ?? "#fbbf24") : paint(player.color, paint(settings.primaryColor, defaults.primaryColor));
    textColor = paint(player.textColor, resolveReadableTextColor(fill, paint(settings.secondaryColor, defaults.secondaryColor)));
  } else {
    const fallback = player.team === "home" ? accent : player.team === "away" ? "#0b1220" : team == null ? void 0 : team.primaryColor;
    fill = paint(player.color ?? (player.isGoalkeeper ? team == null ? void 0 : team.goalkeeperColor : void 0), paint(fallback, "#0b1220"));
    textColor = paint(player.textColor, player.team === "home" ? "#0b1220" : "#ffffff");
  }
  const stroke = economy ? "#404040" : player.team === "away" ? "#ffffff" : "#0b1220";
  const label = player.showLabel ? player.label : (_a = player.number) == null ? void 0 : _a.toString();
  const facing = finite(player.orientation, 0);
  const shapes = {
    circle: `<circle r="${radius}"/>`,
    square: `<rect x="${-radius}" y="${-radius}" width="${2 * radius}" height="${2 * radius}" rx="3"/>`,
    triangle: `<path${facing ? ` transform="rotate(${f(facing)})"` : ""} d="M0 ${-radius} ${radius} ${radius} ${-radius} ${radius}Z"/>`,
    diamond: `<path d="M0 ${-radius} ${radius} 0 0 ${radius} ${-radius} 0Z"/>`
  };
  const place = `transform="translate(${x} ${y})" opacity="${finite(player.opacity, 1)}"`;
  const vision = (orientation == null ? void 0 : orientation.enabled) && orientation.showVision && player.showVision !== false ? `<g ${place}>${renderVision(radius, facing + gazeOf(player, orientation), fill)}</g>` : "";
  const arms = (orientation == null ? void 0 : orientation.enabled) && orientation.showArms ? renderArms(radius, facing, player.shape, fill, stroke) : "";
  const body = `<g ${place}>${arms}<g fill="${fill}" stroke="${stroke}" stroke-width="3">${shapes[player.shape ?? "circle"]}</g>${label ? centeredText(label, 0, 0, finite(player.fontSize, radius), textColor) : ""}</g>`;
  return { vision, body };
}
function arrowHead(head, tip, from, color, width) {
  if (head === "none")
    return "";
  const size = Math.max(width * 3, 10);
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x) * 180 / Math.PI;
  const shape = head === "dot" ? `<circle r="${width * 1.5}"/>` : head === "bar" ? `<path d="M0 ${-size / 2}v${size}" stroke="${color}" stroke-width="${width}"/>` : `<path d="M0 0 ${-size} ${-size / 2} ${-size} ${size / 2}Z"/>`;
  return `<g transform="translate(${tip.x} ${tip.y}) rotate(${angle})" fill="${color}">${shape}</g>`;
}
function renderArrow(arrow, accent, economy = false) {
  const point = ({ x: x2, y: y2 }) => ({ x: finite(x2), y: finite(y2) });
  const start = point(arrow.startPoint);
  const end = point(arrow.endPoint);
  const control = arrow.curveControl && point(arrow.curveControl);
  const pass = arrow.arrowType === "pass";
  const color = economy ? "#525252" : pass ? "#ffffff" : paint(arrow.color, accent);
  const width = finite(arrow.strokeWidth, 4);
  const path = control ? `Q${control.x} ${control.y} ${end.x} ${end.y}` : `L${end.x} ${end.y}`;
  const x = control ? (start.x + 2 * control.x + end.x) / 4 : (start.x + end.x) / 2;
  const y = control ? (start.y + 2 * control.y + end.y) / 4 : (start.y + end.y) / 2;
  const number = arrow.showNumber !== false && arrow.number != null ? `<circle cx="${x}" cy="${y}" r="12" fill="#0b1220" stroke="#ffffff" stroke-width="2"/>${centeredText(String(arrow.number), x, y, 14, "#ffffff")}` : "";
  return `<path d="M${start.x} ${start.y}${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${arrow.arrowType === "run" ? ' stroke-dasharray="12 7"' : ""}/>${arrowHead(arrow.startHead ?? "none", start, control ?? end, color, width)}${arrowHead(arrow.endHead ?? "arrow", end, control ?? start, color, width)}${number}`;
}
function fittedViewBox(elements, orientation) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  function include(x, y, radius = 0) {
    if (!Number.isFinite(x) || !Number.isFinite(y))
      return;
    left = Math.min(left, x - radius);
    top = Math.min(top, y - radius);
    right = Math.max(right, x + radius);
    bottom = Math.max(bottom, y + radius);
  }
  for (const element of elements) {
    if (element.type === "arrow") {
      for (const point of [element.startPoint, element.endPoint, element.curveControl]) {
        if (point)
          include(point.x, point.y);
      }
    } else if (element.type === "drawing") {
      for (let i = 0; i + 1 < element.points.length; i += 2) {
        include(element.points[i], element.points[i + 1], finite(element.strokeWidth) / 2);
      }
    } else {
      const { x, y } = element.position;
      include(x, y);
      switch (element.type) {
        case "zone":
          include(x + element.width, y + element.height);
          break;
        case "player": {
          const vision = (orientation == null ? void 0 : orientation.enabled) && orientation.showVision && element.showVision !== false;
          const arms = (orientation == null ? void 0 : orientation.enabled) && orientation.showArms;
          include(x, y, finite(element.radius, 18) * (vision ? 6 : arms ? 2.3 : 1));
          break;
        }
        case "text":
          include(x + element.content.length * element.fontSize, y + element.fontSize);
          break;
        case "ball":
          include(x, y, finite(element.radius, 8));
          break;
        case "equipment":
          include(x, y, 10 * finite(element.scale, 1));
          break;
      }
    }
  }
  if (!Number.isFinite(left))
    return void 0;
  const margin = 32;
  return [left - margin, top - margin, right - left + 2 * margin, bottom - top + 2 * margin].join(" ");
}
const ACCENTS = { rondo: "#ff6b2c", throwin: "#2b5bff", defence: "#a67bff" };
const CORNER = 12;
function pitch(board, economy) {
  const width = finite(board.pitchConfig.width, 1050);
  const height = finite(board.pitchConfig.height, 680);
  const padding = finite(board.pitchConfig.padding, 40);
  const settings = board.pitchSettings;
  const markingColor = economy ? "#737373" : "#ffffff";
  const stripes = economy ? '<rect width="100%" height="100%" fill="#ffffff"/>' : Array.from({ length: 5 }, (_, index) => `<rect x="0" y="${index * (height + 2 * padding) / 5}" width="100%" height="20%" fill="${index % 2 ? "#288334" : "#2d8a3e"}"/>`).join("");
  if ((settings == null ? void 0 : settings.view) === "plain")
    return stripes;
  const lines = (settings == null ? void 0 : settings.lines) ?? DEFAULT_LINE_SETTINGS;
  const portrait = ((settings == null ? void 0 : settings.orientation) ?? (height > width ? "portrait" : "landscape")) === "portrait";
  const length = portrait ? height : width;
  const span = portrait ? width : height;
  const view = (settings == null ? void 0 : settings.view) ?? "full";
  const cropped = view === "half" || view === "penalty-area";
  const ends = view === "half-right" || view === "attacking-third" ? [length] : cropped || view === "half-left" || view === "defensive-third" ? [0] : view === "center" ? [] : [0, length];
  const unit = span / 68;
  const arcHalf = Math.sqrt(9.15 ** 2 - 5.5 ** 2) * unit;
  const halfway = view === "half" ? 52.5 * unit : length / 2;
  const hasHalfway = view === "half" ? length > halfway : !cropped;
  const markings = [
    // A cropped board stays open towards midfield, as in TMC Studio.
    lines.showOutline ? cropped ? `<path d="M${length} 0H0V${span}H${length}"/>` : `<rect width="${length}" height="${span}"/>` : "",
    hasHalfway && lines.showCenterLine ? `<path d="M${halfway} 0v${span}"/>` : "",
    hasHalfway && lines.showCenterCircle ? `<circle cx="${halfway}" cy="${span / 2}" r="${9.15 * unit}"/><circle cx="${halfway}" cy="${span / 2}" r="4" fill="${markingColor}" stroke="none"/>` : "",
    ...ends.map((end) => {
      const area = (depth, breadth) => `<rect x="${end === 0 ? 0 : end - depth * unit}" y="${(span - breadth * unit) / 2}" width="${depth * unit}" height="${breadth * unit}"/>`;
      return [
        lines.showPenaltyAreas ? area(16.5, 40.32) : "",
        lines.showGoalAreas ? area(5.5, 18.32) : "",
        lines.showPenaltySpots ? `<circle cx="${end === 0 ? 11 * unit : end - 11 * unit}" cy="${span / 2}" r="4" fill="${markingColor}" stroke="none"/><path d="M${end === 0 ? 16.5 * unit : end - 16.5 * unit} ${span / 2 - arcHalf}a${9.15 * unit} ${9.15 * unit} 0 0 ${end === 0 ? 1 : 0} 0 ${2 * arcHalf}"/>` : "",
        lines.showCornerArcs ? `<path d="M${end === 0 ? CORNER : end - CORNER} 0A${CORNER} ${CORNER} 0 0 ${end === 0 ? 1 : 0} ${end} ${CORNER}M${end} ${span - CORNER}A${CORNER} ${CORNER} 0 0 ${end === 0 ? 1 : 0} ${end === 0 ? CORNER : end - CORNER} ${span}"/>` : "",
        lines.showGoals ? `<rect x="${end === 0 ? -12 : end}" y="${(span - 7.32 * unit) / 2}" width="12" height="${7.32 * unit}"/>` : ""
      ].join("");
    })
  ].join("");
  const transform = portrait ? `translate(${padding + width} ${padding}) rotate(90)` : `translate(${padding} ${padding})`;
  const ownEnd = !cropped || (portrait ? !(settings == null ? void 0 : settings.flipped) : !!(settings == null ? void 0 : settings.flipped));
  const turned = ownEnd ? "" : ` rotate(180 ${length / 2} ${span / 2})`;
  return `${stripes}<g transform="${transform}${turned}" fill="none" stroke="${markingColor}" stroke-opacity=".85" stroke-width="2.5">${markings}</g>`;
}
function renderElement(element, board, accent, economy, teamColors) {
  var _a;
  const ink = (color) => economy ? "#525252" : paint(color, "#ffffff");
  switch (element.type) {
    case "player":
      return renderPlayer(element, board.teamSettings, accent, economy, board.playerOrientationSettings, teamColors).body;
    case "arrow":
      return renderArrow(element, accent, economy);
    case "ball":
      return renderBall(element, economy);
    case "zone": {
      const x = finite(element.position.x);
      const y = finite(element.position.y);
      const border = element.borderStyle === "none" ? "none" : ink(element.borderColor);
      const style = `fill="${ink(element.fillColor)}" fill-opacity="${finite(element.opacity)}" stroke="${border}" stroke-width="${finite(element.borderWidth, 3)}"${element.borderStyle === "dashed" ? ' stroke-dasharray="10 8"' : ""}`;
      if (element.shape === "ellipse") {
        return `<ellipse cx="${x + element.width / 2}" cy="${y + element.height / 2}" rx="${element.width / 2}" ry="${element.height / 2}" ${style}/>`;
      }
      if (element.shape === "polygon" && ((_a = element.points) == null ? void 0 : _a.length)) {
        return `<polygon transform="translate(${x} ${y})" points="${element.points.map((value) => finite(value)).join(" ")}" ${style}/>`;
      }
      return `<rect x="${x}" y="${y}" width="${finite(element.width)}" height="${finite(element.height)}" ${style}/>`;
    }
    case "text":
      return `<text x="${finite(element.position.x)}" y="${finite(element.position.y) + finite(element.fontSize)}" fill="${ink(element.color)}" font-size="${finite(element.fontSize)}" font-weight="${element.bold ? "bold" : "normal"}" font-style="${element.italic ? "italic" : "normal"}">${escapeXml(element.content)}</text>`;
    case "drawing":
      return `<polyline points="${element.points.map((value) => finite(value)).join(" ")}" fill="none" stroke="${ink(element.color)}" stroke-width="${finite(element.strokeWidth)}" opacity="${finite(element.opacity)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    case "equipment": {
      const shape = element.equipmentType === "cone" ? '<path d="M0 -9 8 7H-8Z"/>' : '<rect x="-8" y="-6" width="16" height="12" rx="2"/>';
      return `<g transform="translate(${finite(element.position.x)} ${finite(element.position.y)}) rotate(${finite(element.rotation)}) scale(${finite(element.scale, 1)})" fill="${ink(element.color)}">${shape}</g>`;
    }
    default:
      return "";
  }
}
function renderBoardSvg(board, options = {}) {
  var _a, _b;
  const stepIndex = options.setupOnly ? 0 : options.stepIndex ?? board.currentStepIndex;
  const elements = ((_a = board.steps[stepIndex]) == null ? void 0 : _a.elements) ?? ((_b = board.steps[0]) == null ? void 0 : _b.elements) ?? [];
  const width = finite(board.pitchConfig.width, 1050);
  const height = finite(board.pitchConfig.height, 680);
  const padding = finite(board.pitchConfig.padding, 40);
  const economy = options.economy ?? false;
  const accent = ACCENTS[options.library ?? "rondo"];
  const title = options.title === void 0 ? "" : `<title>${escapeXml(options.title)}</title>`;
  const activeAction = elements.some((element) => element.type === "arrow" && element.number === options.activeAction) ? options.activeAction : void 0;
  const visible = [...elements].sort((a, b) => getElementZIndex(a) - getElementZIndex(b)).filter((element) => !options.setupOnly || element.type !== "arrow");
  const firstPlayer = visible.findIndex((element) => element.type === "player");
  const visions = visible.map((element) => element.type === "player" ? renderPlayer(element, board.teamSettings, accent, economy, board.playerOrientationSettings, options.teamColors).vision : "").join("");
  const content = visible.map((element, index) => {
    const markup = renderElement(element, board, accent, economy, options.teamColors);
    return activeAction !== void 0 && element.type === "arrow" && element.number !== activeAction ? `<g opacity=".25">${markup}</g>` : index === firstPlayer ? visions + markup : markup;
  }).join("");
  const fit = options.fitToElements && fittedViewBox(visible, board.playerOrientationSettings);
  const background = fit ? `<svg width="${width + 2 * padding}" height="${height + 2 * padding}">${pitch(board, economy)}</svg>` : pitch(board, economy);
  const viewBox = fit || `0 0 ${width + 2 * padding} ${height + 2 * padding}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" font-family="sans-serif"${title ? ' role="img"' : ' aria-hidden="true"'}>${title}${background}${content}</svg>`;
}
function boardOgSvg(board, options) {
  const svg = renderBoardSvg(board, options).replace("<svg ", '<svg x="0" y="0" width="1200" height="630" ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#2d8a3e"/>${svg}</svg>`;
}
export {
  boardOgSvg,
  renderBoardSvg
};
