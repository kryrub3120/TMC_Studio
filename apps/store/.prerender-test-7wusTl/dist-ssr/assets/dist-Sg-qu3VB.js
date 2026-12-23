import { c as DEFAULT_PITCH_CONFIG, i as isArrowElement, d as isBallElement, e as isPlayerElement, D as DEFAULT_TEAM_SETTINGS, f as DEFAULT_SQUAD, h as DEFAULT_PLAYER_DEFAULTS } from "../entry-server.js";
import { j, a, k, l, m, b, n, o, p, q, r, s, t, F, H, P, u, v, w, x, y, g, z, A, B, C, E, G, I, J } from "../entry-server.js";
import { d as directionTo } from "./colorUtils-tp4_PFnP.js";
import { M, c, a as a2, b as b2, e, f, h, i, j as j2, k as k2, g as g2, l as l2, m as m2, n as n2, o as o2, p as p2, q as q2, s as s2, r as r2, t as t2, u as u2, v as v2, w as w2, x as x2, y as y2, z as z2 } from "./colorUtils-tp4_PFnP.js";
import "react/jsx-dev-runtime";
import "react/jsx-runtime";
import "react";
import "react-dom/server";
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
function snapToGrid(position, gridSize) {
  return {
    x: Math.round(position.x / gridSize) * gridSize,
    y: Math.round(position.y / gridSize) * gridSize
  };
}
function createPlayer(options) {
  const { position, team, number, isGoalkeeper, shape, color, orientation, radius, label, showLabel, fontSize, textColor, opacity, gridSize = DEFAULT_PITCH_CONFIG.gridSize } = options;
  const result = {
    id: generateId(),
    type: "player",
    position: snapToGrid(position, gridSize),
    team,
    number: number ?? void 0,
    shape: shape ?? (team === "home" ? "triangle" : team === "away" ? "circle" : team === "team3" ? "square" : "diamond"),
    isGoalkeeper: isGoalkeeper ?? false,
    orientation: orientation ?? 0
    // Explicit default (north/up) — required for deterministic orientation transforms on pitch flip
  };
  if (color !== void 0)
    result.color = color;
  if (radius !== void 0)
    result.radius = radius;
  if (label !== void 0)
    result.label = label;
  if (showLabel !== void 0)
    result.showLabel = showLabel;
  if (fontSize !== void 0)
    result.fontSize = fontSize;
  if (textColor !== void 0)
    result.textColor = textColor;
  if (opacity !== void 0)
    result.opacity = opacity;
  if (orientation === null)
    result.orientation = void 0;
  return result;
}
function generateSquadId() {
  return `squad-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
function createSquadPlayer(name, number, team, isGoalkeeper) {
  return {
    id: generateSquadId(),
    name,
    number,
    team,
    isGoalkeeper: isGoalkeeper ?? number === 1
  };
}
function createBall(position, gridSize = DEFAULT_PITCH_CONFIG.gridSize, variant = "single") {
  return {
    id: generateId(),
    type: "ball",
    position: snapToGrid(position, gridSize),
    color: "#ffffff",
    strokeColor: "#1a1a1a",
    strokeWidth: 2,
    variant
  };
}
function createArrow(startPoint, arrowType = "pass", gridSize = DEFAULT_PITCH_CONFIG.gridSize) {
  const snappedStart = snapToGrid(startPoint, gridSize);
  let defaultColor;
  let defaultStroke;
  switch (arrowType) {
    case "pass":
      defaultColor = "#1a1a1a";
      defaultStroke = 4;
      break;
    case "run":
      defaultColor = "#f97316";
      defaultStroke = 3;
      break;
    case "shoot":
      defaultColor = "#ef4444";
      defaultStroke = 5;
      break;
    case "dribble":
      defaultColor = "#1d4ed8";
      defaultStroke = 4;
      break;
    default:
      defaultColor = "#1a1a1a";
      defaultStroke = 4;
  }
  return {
    id: generateId(),
    type: "arrow",
    arrowType,
    startPoint: snappedStart,
    endPoint: {
      x: snappedStart.x + 80,
      y: snappedStart.y
    },
    color: defaultColor,
    strokeWidth: defaultStroke,
    showNumber: false
  };
}
function createZone(position, shape = "rect", gridSize = DEFAULT_PITCH_CONFIG.gridSize) {
  const base = {
    id: generateId(),
    type: "zone",
    position: snapToGrid(position, gridSize),
    width: 120,
    height: 80,
    shape,
    fillColor: "#ef4444",
    // Red default
    opacity: 0.25,
    borderStyle: "none"
  };
  if (shape === "polygon") {
    base.points = [0, 0, 120, 0, 60, 80];
  }
  return base;
}
function createPolygonZone(absolutePoints) {
  const xs = [];
  const ys = [];
  for (let i2 = 0; i2 < absolutePoints.length; i2 += 2) {
    xs.push(absolutePoints[i2]);
    ys.push(absolutePoints[i2 + 1]);
  }
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  const relative = [];
  for (let i2 = 0; i2 < absolutePoints.length; i2 += 2) {
    relative.push(absolutePoints[i2] - minX, absolutePoints[i2 + 1] - minY);
  }
  return {
    id: generateId(),
    type: "zone",
    position: { x: minX, y: minY },
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
    shape: "polygon",
    fillColor: "#ef4444",
    opacity: 0.25,
    borderStyle: "solid",
    borderColor: "#ef4444",
    points: relative
  };
}
function createText(position, content = "Text", options) {
  return {
    id: generateId(),
    type: "text",
    position,
    content,
    fontSize: (options == null ? void 0 : options.fontSize) ?? 22,
    fontFamily: (options == null ? void 0 : options.fontFamily) ?? "Inter",
    color: (options == null ? void 0 : options.color) ?? "#ffffff",
    backgroundColor: (options == null ? void 0 : options.backgroundColor) ?? "#ef4444",
    borderColor: options == null ? void 0 : options.borderColor,
    borderWidth: options == null ? void 0 : options.borderWidth,
    bold: (options == null ? void 0 : options.bold) ?? false,
    italic: (options == null ? void 0 : options.italic) ?? false,
    textAlign: (options == null ? void 0 : options.textAlign) ?? "left"
  };
}
const DRAWING_DEFAULTS = {
  freehand: { color: "#ff0000", strokeWidth: 3, opacity: 1 },
  highlighter: { color: "#ffff00", strokeWidth: 20, opacity: 0.4 }
};
function createDrawing(drawingType, points) {
  const defaults = DRAWING_DEFAULTS[drawingType];
  return {
    id: generateId(),
    type: "drawing",
    drawingType,
    points,
    color: defaults.color,
    strokeWidth: defaults.strokeWidth,
    opacity: defaults.opacity
  };
}
const EQUIPMENT_COLORS = {
  goal: "#ffffff",
  // White goal posts
  mannequin: "#fbbf24",
  // Yellow mannequin (PTU-style)
  cone: "#f97316",
  // Orange cone
  ladder: "#eab308",
  // Yellow ladder
  hoop: "#ef4444",
  // Red hoop
  hurdle: "#4a4a4a",
  // Dark gray hurdle
  pole: "#f97316"
  // Orange pole
};
function createEquipment(position, equipmentType, variant = "standard", gridSize = DEFAULT_PITCH_CONFIG.gridSize) {
  return {
    id: generateId(),
    type: "equipment",
    position: snapToGrid(position, gridSize),
    equipmentType,
    variant,
    rotation: 0,
    color: EQUIPMENT_COLORS[equipmentType],
    scale: 1
  };
}
function moveElement(element, newPosition, gridSize = DEFAULT_PITCH_CONFIG.gridSize, snap = true) {
  if (isArrowElement(element)) {
    const oldCenter = {
      x: (element.startPoint.x + element.endPoint.x) / 2,
      y: (element.startPoint.y + element.endPoint.y) / 2
    };
    const target = snap ? snapToGrid(newPosition, gridSize) : newPosition;
    const dx = target.x - oldCenter.x;
    const dy = target.y - oldCenter.y;
    return {
      ...element,
      startPoint: { x: element.startPoint.x + dx, y: element.startPoint.y + dy },
      endPoint: { x: element.endPoint.x + dx, y: element.endPoint.y + dy }
    };
  }
  return {
    ...element,
    position: snap ? snapToGrid(newPosition, gridSize) : newPosition
  };
}
function duplicateElement(element, offset = { x: 20, y: 20 }) {
  if (isArrowElement(element)) {
    return {
      ...element,
      id: generateId(),
      startPoint: {
        x: element.startPoint.x + offset.x,
        y: element.startPoint.y + offset.y
      },
      endPoint: {
        x: element.endPoint.x + offset.x,
        y: element.endPoint.y + offset.y
      }
    };
  }
  const el = element;
  return {
    ...el,
    id: generateId(),
    position: {
      x: el.position.x + offset.x,
      y: el.position.y + offset.y
    }
  };
}
function duplicateElements(elements, offset = { x: 20, y: 20 }) {
  return elements.map((el) => duplicateElement(el, offset));
}
function findElementById(elements, id) {
  return elements.find((el) => el.id === id);
}
function filterElementsByIds(elements, ids) {
  return elements.filter((el) => ids.includes(el.id));
}
function removeElementsByIds(elements, ids) {
  return elements.filter((el) => !ids.includes(el.id));
}
function updateElements(elements, updates) {
  const updateMap = new Map(updates.map((el) => [el.id, el]));
  return elements.map((el) => updateMap.get(el.id) ?? el);
}
function isWithinBounds(position, pitchConfig) {
  const { width, height, padding } = pitchConfig;
  return position.x >= padding && position.x <= width + padding && position.y >= padding && position.y <= height + padding;
}
function clampToBounds(position, pitchConfig) {
  const { width, height, padding } = pitchConfig;
  return {
    x: Math.max(padding, Math.min(width + padding, position.x)),
    y: Math.max(padding, Math.min(height + padding, position.y))
  };
}
function getInitialFormation442(team, pitchConfig = DEFAULT_PITCH_CONFIG) {
  const { width, height, padding } = pitchConfig;
  const isHome = team === "home";
  const halfWidth = width / 2;
  const baseX = isHome ? padding + halfWidth * 0.15 : padding + width - halfWidth * 0.15;
  const multiplier = isHome ? 1 : -1;
  const positions = [
    // GK
    { x: baseX, y: padding + height / 2 },
    // Defenders (4)
    { x: baseX + multiplier * halfWidth * 0.25, y: padding + height * 0.2 },
    { x: baseX + multiplier * halfWidth * 0.25, y: padding + height * 0.4 },
    { x: baseX + multiplier * halfWidth * 0.25, y: padding + height * 0.6 },
    { x: baseX + multiplier * halfWidth * 0.25, y: padding + height * 0.8 },
    // Midfielders (4)
    { x: baseX + multiplier * halfWidth * 0.55, y: padding + height * 0.2 },
    { x: baseX + multiplier * halfWidth * 0.55, y: padding + height * 0.4 },
    { x: baseX + multiplier * halfWidth * 0.55, y: padding + height * 0.6 },
    { x: baseX + multiplier * halfWidth * 0.55, y: padding + height * 0.8 },
    // Strikers (2)
    { x: baseX + multiplier * halfWidth * 0.8, y: padding + height * 0.35 },
    { x: baseX + multiplier * halfWidth * 0.8, y: padding + height * 0.65 }
  ];
  return isHome ? positions : positions.map(({ x: x3, y: y3 }) => ({ x: x3, y: 2 * padding + height - y3 }));
}
const shirts442 = [1, 3, 4, 5, 2, 11, 8, 6, 7, 9, 10];
function createTeamLineup(team, pitchConfig = DEFAULT_PITCH_CONFIG) {
  const positions = getInitialFormation442(team, pitchConfig);
  return positions.map((pos, index) => ({ ...createPlayer({
    orientation: team === "home" ? 90 : 270,
    position: pos,
    team,
    number: shirts442[index],
    isGoalkeeper: index === 0,
    gridSize: pitchConfig.gridSize
  }), directionSet: false }));
}
function createInitialBoard(pitchConfig = DEFAULT_PITCH_CONFIG) {
  const homeTeam = createTeamLineup("home", pitchConfig);
  const awayTeam = createTeamLineup("away", pitchConfig);
  return [...homeTeam, ...awayTeam];
}
const DEFAULT_STEP_DURATION = 1e3;
function createStep(elements, name, duration = DEFAULT_STEP_DURATION) {
  return {
    id: generateId(),
    name: name ?? `Step ${Date.now()}`,
    elements: structuredClone(elements),
    duration
  };
}
function updateStepElements(step, elements) {
  return {
    ...step,
    elements: structuredClone(elements)
  };
}
function updateStepName(step, name) {
  return {
    ...step,
    name
  };
}
function updateStepDuration(step, duration) {
  return {
    ...step,
    duration: Math.max(100, duration)
    // Minimum 100ms
  };
}
function duplicateStep(step, nameSuffix = " (copy)") {
  return {
    ...step,
    id: generateId(),
    name: step.name + nameSuffix,
    elements: structuredClone(step.elements)
  };
}
function insertStepAt(steps, step, index) {
  const newSteps = [...steps];
  newSteps.splice(index, 0, step);
  return newSteps;
}
function removeStepAt(steps, index) {
  if (index < 0 || index >= steps.length)
    return steps;
  const newSteps = [...steps];
  newSteps.splice(index, 1);
  return newSteps;
}
function moveStep(steps, fromIndex, toIndex) {
  if (fromIndex < 0 || fromIndex >= steps.length || toIndex < 0 || toIndex >= steps.length) {
    return steps;
  }
  const newSteps = [...steps];
  const [removed] = newSteps.splice(fromIndex, 1);
  newSteps.splice(toIndex, 0, removed);
  return newSteps;
}
function getTotalDuration(steps) {
  return steps.reduce((total, step) => total + step.duration, 0);
}
function findStepById(steps, id) {
  return steps.find((step) => step.id === id);
}
function findStepIndexById(steps, id) {
  return steps.findIndex((step) => step.id === id);
}
function isDefaultStepName(name) {
  return !name || name === "Initial Setup" || /^Step \d+$/.test(name);
}
const MAX_MOTION_POINTS = 40;
const STRAIGHT_BASE_PX = 5;
const STRAIGHT_RATIO = 0.02;
const DETAIL_PX = 1.5;
const TRAIL_SPACING = 6;
const HANDLE_DETAIL_PX = 14;
const MAX_CORNER_HANDLES = 6;
const MIN_LEG_WITH_HANDLE = 56;
const CORNER_DEGREES = 40;
const distance = (a3, b3) => Math.hypot(b3.x - a3.x, b3.y - a3.y);
const lerp = (a3, b3, t3) => ({
  x: a3.x + (b3.x - a3.x) * t3,
  y: a3.y + (b3.y - a3.y) * t3
});
function distanceToSegment(p3, a3, b3) {
  const lengthSq = (b3.x - a3.x) ** 2 + (b3.y - a3.y) ** 2;
  if (lengthSq === 0)
    return distance(p3, a3);
  const t3 = Math.max(0, Math.min(1, ((p3.x - a3.x) * (b3.x - a3.x) + (p3.y - a3.y) * (b3.y - a3.y)) / lengthSq));
  return distance(p3, lerp(a3, b3, t3));
}
function positionAlongPath(from, via, to, t3) {
  if (!via || via.length === 0)
    return lerp(from, to, t3);
  if (t3 <= 0)
    return from;
  if (t3 >= 1)
    return to;
  const points = [from, ...via, to];
  const lengths = points.slice(1).map((point, i2) => distance(points[i2], point));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let left = total * t3;
  for (let i2 = 0; i2 < lengths.length; i2 += 1) {
    if (left <= lengths[i2] && lengths[i2] > 0)
      return lerp(points[i2], points[i2 + 1], left / lengths[i2]);
    left -= lengths[i2];
  }
  return to;
}
const round = (n3) => Math.round(n3 * 10) / 10;
function keyIndexes(points, tolerance) {
  const keep = /* @__PURE__ */ new Set([0, points.length - 1]);
  const spans = [[0, points.length - 1]];
  while (spans.length > 0) {
    const [a3, b3] = spans.pop();
    let farthest = -1;
    let most = tolerance;
    for (let i2 = a3 + 1; i2 < b3; i2 += 1) {
      const d = distanceToSegment(points[i2], points[a3], points[b3]);
      if (d > most) {
        farthest = i2;
        most = d;
      }
    }
    if (farthest < 0)
      continue;
    keep.add(farthest);
    spans.push([a3, farthest], [farthest, b3]);
  }
  return [...keep].sort((a3, b3) => a3 - b3);
}
function keysWithin(points, tolerance, limit) {
  let detail = tolerance;
  let keys = keyIndexes(points, detail);
  while (keys.length - 2 > limit) {
    detail *= 1.35;
    keys = keyIndexes(points, detail);
  }
  return keys;
}
function dense(points, spacing) {
  const result = [points[0]];
  for (let i2 = 1; i2 < points.length; i2 += 1) {
    const parts = 2 * Math.max(1, Math.ceil(distance(points[i2 - 1], points[i2]) / spacing / 2));
    for (let part = 1; part <= parts; part += 1)
      result.push(lerp(points[i2 - 1], points[i2], part / parts));
  }
  return result;
}
function stored(points) {
  const from = points[0];
  const to = points[points.length - 1];
  const bend = Math.max(0, ...points.map((p3) => distanceToSegment(p3, from, to)));
  if (bend <= STRAIGHT_BASE_PX + distance(from, to) * STRAIGHT_RATIO)
    return void 0;
  const keys = keysWithin(points, DETAIL_PX, MAX_MOTION_POINTS).slice(1, -1);
  return keys.map((i2) => ({ x: round(points[i2].x), y: round(points[i2].y) }));
}
function motionPathFromTrail(from, trail, to) {
  const inner = trail.filter((p3) => Number.isFinite(p3.x) && Number.isFinite(p3.y));
  const points = dense([from, ...inner, to], TRAIL_SPACING);
  return stored(points.map((p3, i2) => i2 === 0 || i2 === points.length - 1 ? p3 : {
    x: (points[i2 - 1].x + 2 * p3.x + points[i2 + 1].x) / 4,
    y: (points[i2 - 1].y + 2 * p3.y + points[i2 + 1].y) / 4
  }));
}
function moveTrail(trail, drawnFrom, from, to) {
  if (trail.length === 0)
    return [];
  const points = [drawnFrom, ...trail];
  const lengths = points.slice(1).map((p3, i2) => distance(points[i2], p3));
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  const end = trail[trail.length - 1];
  let done = 0;
  return trail.map((p3, i2) => {
    done += lengths[i2];
    const t3 = done / total;
    return {
      x: p3.x + (from.x - drawnFrom.x) * (1 - t3) + (to.x - end.x) * t3,
      y: p3.y + (from.y - drawnFrom.y) * (1 - t3) + (to.y - end.y) * t3
    };
  });
}
function grips(points) {
  const keys = keysWithin(points, HANDLE_DETAIL_PX, MAX_CORNER_HANDLES);
  const along = [0];
  for (let i2 = 1; i2 < points.length; i2 += 1)
    along.push(along[i2 - 1] + distance(points[i2 - 1], points[i2]));
  const middleOf = (a3, b3) => {
    const half = (along[a3] + along[b3]) / 2;
    let at = a3;
    while (at < b3 && along[at] < half)
      at += 1;
    return at;
  };
  return keys.slice(0, -1).flatMap((start, i2) => {
    const end = keys[i2 + 1];
    const legs = along[end] - along[start] < MIN_LEG_WITH_HANDLE ? [] : [{ position: points[middleOf(start, end)], between: true, at: middleOf(start, end), start, end }];
    if (i2 + 2 < keys.length)
      legs.push({ position: points[end], between: false, at: end, start, end: keys[i2 + 2] });
    return legs;
  });
}
const HANDLE_SPACING = 8;
function runHandles(points) {
  return grips(dense(points, HANDLE_SPACING)).map(({ position, between }) => ({ position, between }));
}
function isCorner(points, at) {
  const before = points[Math.max(0, at - 3)];
  const after = points[Math.min(points.length - 1, at + 3)];
  const turn = Math.atan2(after.y - points[at].y, after.x - points[at].x) - Math.atan2(points[at].y - before.y, points[at].x - before.x);
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > CORNER_DEGREES * Math.PI / 180;
}
function bendRun(points, index, to) {
  const run = dense(points, HANDLE_SPACING);
  const grip = grips(run)[index];
  if (!grip)
    return stored(run);
  const { at, start, end } = grip;
  const dx = to.x - run[at].x;
  const dy = to.y - run[at].y;
  const corner = isCorner(run, at);
  return stored(run.map((p3, i2) => {
    if (i2 <= start || i2 >= end)
      return p3;
    const t3 = i2 <= at ? (i2 - start) / (at - start) : (end - i2) / (end - at);
    const share = corner ? t3 : Math.sin(t3 * Math.PI / 2);
    return { x: p3.x + dx * share, y: p3.y + dy * share };
  }));
}
const LINE_LENGTH = 20;
const BUBBLE_WIDTH = 190;
const FONT_SIZE = 18;
const PADDING = 8;
const LOOK = {
  note: { backgroundColor: "#0b1425", borderColor: "#75efd0" },
  thought: { backgroundColor: "#ffffff", borderColor: "#cbd5e1" },
  speech: { backgroundColor: "#ffffff", borderColor: "#cbd5e1" },
  detail: { backgroundColor: "#0b1425", borderColor: "#ffe45c" }
};
function sizeOf(content) {
  const lines = content.length > LINE_LENGTH ? Math.ceil(content.length / LINE_LENGTH) : 1;
  return {
    width: lines > 1 ? BUBBLE_WIDTH : content.length * FONT_SIZE * 0.62,
    height: lines * FONT_SIZE * 1.2
  };
}
function createBubble(kind, content, place, board, anchorId) {
  const { width, height } = sizeOf(content);
  const margin = PADDING * 2;
  let { x: x3, y: y3 } = place;
  if (kind === "note") {
    x3 -= width / 2;
    y3 -= height / 2;
  } else {
    const side = kind === "detail" ? 58 : 22;
    x3 = place.x + side + width + margin <= board.width ? place.x + side : place.x - side - width;
    const above = place.y - (kind === "detail" ? 34 : 62) - height;
    y3 = above >= margin ? above : place.y + 48;
  }
  return {
    id: generateId(),
    type: "text",
    position: {
      x: Math.round(Math.max(margin, Math.min(board.width - width - margin, x3))),
      y: Math.round(Math.max(margin, Math.min(board.height - height - margin, y3)))
    },
    ...bubbleText(content),
    fontSize: FONT_SIZE,
    fontFamily: "Inter",
    color: "#ffffff",
    ...LOOK[kind],
    bold: true,
    italic: false,
    textAlign: "center",
    bubble: kind,
    ...anchorId ? { anchorId } : {}
  };
}
function bubbleText(content) {
  return { content, boxWidth: content.length > LINE_LENGTH ? BUBBLE_WIDTH : void 0 };
}
function bubblePointer(kind, box, player, gap, unit = 1) {
  if (kind === "note")
    return null;
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const dx = player.x - middle.x;
  const dy = player.y - middle.y;
  const share = Math.min(box.width / 2 / Math.max(1e-6, Math.abs(dx)), box.height / 2 / Math.max(1e-6, Math.abs(dy)));
  const length = Math.hypot(dx, dy);
  if (share >= 1 || length * (1 - share) <= gap)
    return null;
  const from = { x: middle.x + dx * share, y: middle.y + dy * share };
  const to = { x: player.x - dx / length * gap, y: player.y - dy / length * gap };
  if (kind === "detail")
    return { shape: "line", from, to };
  if (kind === "thought") {
    return {
      shape: "dots",
      dots: [0.18, 0.55, 0.92].map((t3, i2) => ({
        x: from.x + (to.x - from.x) * t3,
        y: from.y + (to.y - from.y) * t3,
        r: (7 - i2 * 1.9) * unit
      }))
    };
  }
  const half = 9 * unit;
  const flat = Math.abs(dx) * box.height < Math.abs(dy) * box.width;
  const inside = (value, start, size) => Math.max(start + Math.min(size / 2, half * 1.9), Math.min(start + size - Math.min(size / 2, half * 1.9), value));
  const root = flat ? { x: inside(from.x, box.x, box.width), y: from.y } : { x: from.x, y: inside(from.y, box.y, box.height) };
  return {
    shape: "tail",
    points: flat ? [{ x: root.x - half, y: root.y }, to, { x: root.x + half, y: root.y }] : [{ x: root.x, y: root.y - half }, to, { x: root.x, y: root.y + half }]
  };
}
const placeOf = (elements, id) => {
  const element = elements.find((e2) => e2.id === id);
  return element && "position" in element ? element.position : void 0;
};
function carryBubbles(before, after) {
  return after.map((element) => {
    if (element.type !== "text" || !element.anchorId || element.locked)
      return element;
    const old = before.find((e2) => e2.id === element.id);
    const from = placeOf(before, element.anchorId);
    const to = placeOf(after, element.anchorId);
    if (!old || old.type !== "text" || !from || !to || from.x === to.x && from.y === to.y)
      return element;
    if (old.position.x !== element.position.x || old.position.y !== element.position.y)
      return element;
    return { ...element, position: { x: element.position.x + to.x - from.x, y: element.position.y + to.y - from.y } };
  });
}
const belongsToOneStep = (element) => element.type === "zone" && element.spotlight === true || element.type === "text" && element.bubble !== void 0;
const DEFAULT_TEXT_FONT_STACK = "'Inter Variable', Inter, system-ui, -apple-system, sans-serif";
function textFontStack(family) {
  const name = family == null ? void 0 : family.trim();
  if (!name || name === "Inter" || name === "Inter Variable")
    return DEFAULT_TEXT_FONT_STACK;
  if (name.includes(","))
    return name;
  return `${name}, system-ui, sans-serif`;
}
function facingPlayer(player, orientation) {
  const rest = { ...player };
  delete rest.gaze;
  delete rest.turnPath;
  delete rest.gazePath;
  return { ...rest, orientation, directionSet: true };
}
function faceBall(elements, ballId, isLocked) {
  const ball = elements.find((element) => element.id === ballId);
  if (!ball || !isBallElement(ball))
    return elements;
  return elements.map((element) => {
    if (!isPlayerElement(element) || isLocked(element.id))
      return element;
    const direction = directionTo(element.position, ball.position);
    if (direction === void 0)
      return element;
    return facingPlayer(element, Math.round(direction) % 360);
  });
}
const DOCUMENT_VERSION = "1.0.0";
const STORAGE_KEY = "tmc-studio-board";
function createDocument(name = "Untitled Board", pitchConfig = DEFAULT_PITCH_CONFIG, teamSettings = DEFAULT_TEAM_SETTINGS) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const initialElements = createInitialBoard(pitchConfig);
  const initialStep = createStep(initialElements, "Initial Setup");
  return {
    version: DOCUMENT_VERSION,
    name,
    createdAt: now,
    updatedAt: now,
    currentStepIndex: 0,
    steps: [initialStep],
    pitchConfig,
    teamSettings,
    playerDefaults: DEFAULT_PLAYER_DEFAULTS,
    squad: DEFAULT_SQUAD,
    squadVisible: false
  };
}
function serializeDocument(document) {
  return JSON.stringify(document, null, 2);
}
function deserializeDocument(json) {
  try {
    const parsed = JSON.parse(json);
    if (!parsed.version || !parsed.steps || !Array.isArray(parsed.steps) || !parsed.pitchConfig) {
      console.error("Invalid document format");
      return null;
    }
    return migrateDocument(parsed);
  } catch (error) {
    console.error("Failed to parse document:", error);
    return null;
  }
}
function migrateDocument(doc) {
  const teamSettings = doc.teamSettings ?? DEFAULT_TEAM_SETTINGS;
  return {
    ...doc,
    version: DOCUMENT_VERSION,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    teamSettings
  };
}
function saveToLocalStorage(document) {
  try {
    const json = serializeDocument({
      ...document,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    localStorage.setItem(STORAGE_KEY, json);
    return true;
  } catch (error) {
    console.error("Failed to save to localStorage:", error);
    return false;
  }
}
function loadFromLocalStorage() {
  try {
    const json = localStorage.getItem(STORAGE_KEY);
    if (!json)
      return null;
    return deserializeDocument(json);
  } catch (error) {
    console.error("Failed to load from localStorage:", error);
    return null;
  }
}
function clearLocalStorage() {
  localStorage.removeItem(STORAGE_KEY);
}
function hasLocalStorageDocument() {
  return localStorage.getItem(STORAGE_KEY) !== null;
}
function exportDocument(boardDoc, filename) {
  const json = serializeDocument(boardDoc);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = globalThis.document.createElement("a");
  link.href = url;
  link.download = filename ?? `${boardDoc.name.replace(/\s+/g, "-")}.tmc.json`;
  globalThis.document.body.appendChild(link);
  link.click();
  globalThis.document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
function importDocument(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      var _a;
      const content = (_a = event.target) == null ? void 0 : _a.result;
      if (content) {
        resolve(deserializeDocument(content));
      } else {
        resolve(null);
      }
    };
    reader.onerror = () => {
      console.error("Failed to read file");
      resolve(null);
    };
    reader.readAsText(file);
  });
}
function createSnapshot(elements, selectedIds) {
  return {
    elements: structuredClone(elements),
    selectedIds: [...selectedIds],
    timestamp: Date.now()
  };
}
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const MAX_STEPS = 500;
const MAX_REPORTED_ISSUES = 20;
const ELEMENT_TYPES = /* @__PURE__ */ new Set([
  "player",
  "ball",
  "arrow",
  "zone",
  "text",
  "drawing",
  "equipment"
]);
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function push(list, message) {
  if (list.length < MAX_REPORTED_ISSUES)
    list.push(message);
}
function checkPoint(value, path, issues) {
  if (value === void 0)
    return;
  if (!isRecord(value)) {
    push(issues.errors, `${path} is not an object`);
    return;
  }
  for (const axis of ["x", "y"]) {
    if (!Number.isFinite(value[axis]))
      push(issues.errors, `${path}.${axis} is not a finite number`);
  }
}
function checkFiniteNumbers(value, path, issues) {
  if (value === void 0)
    return;
  if (!Array.isArray(value)) {
    push(issues.errors, `${path} is not an array`);
    return;
  }
  const bad = value.findIndex((n3) => !Number.isFinite(n3));
  if (bad !== -1)
    push(issues.errors, `${path}[${bad}] is not a finite number`);
}
function checkElement(element, path, seenIds, issues) {
  if (!isRecord(element)) {
    push(issues.errors, `${path} is not an object`);
    return;
  }
  if (typeof element.id !== "string" || element.id.length === 0) {
    push(issues.errors, `${path}.id is missing`);
  } else if (seenIds.has(element.id)) {
    push(issues.warnings, `${path}.id is duplicated in the step`);
  } else {
    seenIds.add(element.id);
  }
  if (typeof element.type !== "string") {
    push(issues.errors, `${path}.type is missing`);
  } else if (!ELEMENT_TYPES.has(element.type)) {
    push(issues.warnings, `${path}.type "${element.type}" is unknown`);
  }
  checkPoint(element.position, `${path}.position`, issues);
  checkPoint(element.startPoint, `${path}.startPoint`, issues);
  checkPoint(element.endPoint, `${path}.endPoint`, issues);
  if (element.motionPath !== void 0) {
    if (!Array.isArray(element.motionPath)) {
      push(issues.errors, `${path}.motionPath is not an array`);
    } else {
      element.motionPath.forEach((point, index) => checkPoint(point, `${path}.motionPath[${index}]`, issues));
    }
  }
  checkFiniteNumbers(element.turnPath, `${path}.turnPath`, issues);
  checkFiniteNumbers(element.gazePath, `${path}.gazePath`, issues);
  checkFiniteNumbers(element.points, `${path}.points`, issues);
  for (const size of ["width", "height"]) {
    if (element[size] !== void 0 && !Number.isFinite(element[size])) {
      push(issues.errors, `${path}.${size} is not a finite number`);
    }
  }
}
function validateBoardDocument(doc) {
  const issues = { errors: [], warnings: [] };
  if (!isRecord(doc)) {
    return { ok: false, errors: ["document is not an object"], warnings: [] };
  }
  if (typeof doc.version !== "string" || doc.version.length === 0)
    push(issues.errors, "version is missing");
  if (typeof doc.name !== "string")
    push(issues.errors, "name is not a string");
  if (!isRecord(doc.pitchConfig)) {
    push(issues.errors, "pitchConfig is missing");
  } else if (!Number.isFinite(doc.pitchConfig.width) || !Number.isFinite(doc.pitchConfig.height)) {
    push(issues.errors, "pitchConfig size is not finite");
  }
  if (!Array.isArray(doc.steps)) {
    push(issues.errors, "steps is not an array");
  } else {
    if (doc.steps.length === 0)
      push(issues.errors, "steps is empty");
    if (doc.steps.length > MAX_STEPS)
      push(issues.errors, `steps has more than ${MAX_STEPS} items`);
    const stepIds = /* @__PURE__ */ new Set();
    doc.steps.forEach((step, index2) => {
      const path = `steps[${index2}]`;
      if (!isRecord(step)) {
        push(issues.errors, `${path} is not an object`);
        return;
      }
      if (typeof step.id !== "string" || step.id.length === 0) {
        push(issues.errors, `${path}.id is missing`);
      } else if (stepIds.has(step.id)) {
        push(issues.warnings, `${path}.id is duplicated`);
      } else {
        stepIds.add(step.id);
      }
      if (!Array.isArray(step.elements)) {
        push(issues.errors, `${path}.elements is not an array`);
        return;
      }
      const elementIds = /* @__PURE__ */ new Set();
      step.elements.forEach((element, elementIndex) => checkElement(element, `${path}.elements[${elementIndex}]`, elementIds, issues));
    });
    const index = doc.currentStepIndex;
    if (index !== void 0 && (!Number.isInteger(index) || index < 0 || index >= doc.steps.length)) {
      push(issues.warnings, "currentStepIndex is out of range");
    }
  }
  if (issues.errors.length === 0) {
    try {
      const bytes = new TextEncoder().encode(JSON.stringify(doc)).length;
      if (bytes > MAX_DOCUMENT_BYTES)
        push(issues.errors, `document is larger than ${MAX_DOCUMENT_BYTES} bytes`);
    } catch {
      push(issues.errors, "document cannot be serialized to JSON");
    }
  }
  return { ok: issues.errors.length === 0, errors: issues.errors, warnings: issues.warnings };
}
function squaredDistance(a3, b3) {
  const dx = a3.x - b3.x;
  const dy = a3.y - b3.y;
  return dx * dx + dy * dy;
}
function hungarian(cost) {
  var _a;
  const n3 = cost.length;
  const m3 = ((_a = cost[0]) == null ? void 0 : _a.length) ?? 0;
  const INF = 1e30;
  const u3 = new Array(n3 + 1).fill(0);
  const v3 = new Array(m3 + 1).fill(0);
  const p3 = new Array(m3 + 1).fill(0);
  const way = new Array(m3 + 1).fill(0);
  for (let i2 = 1; i2 <= n3; i2++) {
    p3[0] = i2;
    let j0 = 0;
    const minv = new Array(m3 + 1).fill(INF);
    const used = new Array(m3 + 1).fill(false);
    do {
      used[j0] = true;
      const i0 = p3[j0];
      let delta = INF;
      let j1 = 0;
      for (let j3 = 1; j3 <= m3; j3++) {
        if (used[j3])
          continue;
        const cur = cost[i0 - 1][j3 - 1] - u3[i0] - v3[j3];
        if (cur < minv[j3]) {
          minv[j3] = cur;
          way[j3] = j0;
        }
        if (minv[j3] < delta) {
          delta = minv[j3];
          j1 = j3;
        }
      }
      for (let j3 = 0; j3 <= m3; j3++) {
        if (used[j3]) {
          u3[p3[j3]] += delta;
          v3[j3] -= delta;
        } else {
          minv[j3] -= delta;
        }
      }
      j0 = j1;
    } while (p3[j0] !== 0);
    do {
      const j1 = way[j0];
      p3[j0] = p3[j1];
      j0 = j1;
    } while (j0 !== 0);
  }
  const assignment = new Array(n3).fill(-1);
  for (let j3 = 1; j3 <= m3; j3++) {
    if (p3[j3] !== 0) {
      assignment[p3[j3] - 1] = j3 - 1;
    }
  }
  return assignment;
}
function assignToTargets(from, targets) {
  const result = /* @__PURE__ */ new Map();
  const n3 = from.length;
  const m3 = targets.length;
  if (n3 === 0 || m3 === 0)
    return result;
  if (n3 <= m3) {
    const cost = from.map((player) => targets.map((target) => squaredDistance(player.position, target)));
    const assignment = hungarian(cost);
    for (let i2 = 0; i2 < n3; i2++) {
      const target = targets[assignment[i2]];
      result.set(from[i2].id, { x: target.x, y: target.y });
    }
  } else {
    const cost = targets.map((target) => from.map((player) => squaredDistance(player.position, target)));
    const assignment = hungarian(cost);
    for (let t3 = 0; t3 < m3; t3++) {
      const player = from[assignment[t3]];
      const target = targets[t3];
      result.set(player.id, { x: target.x, y: target.y });
    }
  }
  return result;
}
function cross(o3, a3, b3) {
  return (a3.x - o3.x) * (b3.y - o3.y) - (a3.y - o3.y) * (b3.x - o3.x);
}
function convexHull(points) {
  if (points.length < 3) {
    return points.map((p3) => ({ x: p3.x, y: p3.y }));
  }
  const sorted = points.map((p3) => ({ x: p3.x, y: p3.y })).sort((a3, b3) => a3.x === b3.x ? a3.y - b3.y : a3.x - b3.x);
  const unique = [];
  for (const point of sorted) {
    const last = unique[unique.length - 1];
    if (!last || last.x !== point.x || last.y !== point.y) {
      unique.push(point);
    }
  }
  if (unique.length < 3) {
    return unique;
  }
  const lower = [];
  for (const point of unique) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper = [];
  for (let i2 = unique.length - 1; i2 >= 0; i2--) {
    const point = unique[i2];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
      upper.pop();
    }
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}
export {
  j as DEFAULT_ARROW_DEFAULTS,
  a as DEFAULT_BALL_DEFAULTS,
  k as DEFAULT_COACHING_PROFILE,
  l as DEFAULT_EQUIPMENT_DEFAULTS,
  m as DEFAULT_EXERCISE_DETAILS,
  b as DEFAULT_LINE_SETTINGS,
  n as DEFAULT_PITCH_BOARD_ID,
  DEFAULT_PITCH_CONFIG,
  o as DEFAULT_PITCH_SETTINGS,
  DEFAULT_PLAYER_DEFAULTS,
  p as DEFAULT_PLAYER_ORIENTATION_SETTINGS,
  q as DEFAULT_SESSION_PLAN_DETAILS,
  DEFAULT_SQUAD,
  DEFAULT_STEP_DURATION,
  DEFAULT_TEAM_SETTINGS,
  r as DEFAULT_TEXT_DEFAULTS,
  s as DEFAULT_ZONE_DEFAULTS,
  t as DEFAULT_Z_INDEXES,
  DOCUMENT_VERSION,
  F as FREE_SQUAD_LIMIT,
  H as HALF_BOARD_DEPTH_M,
  MAX_DOCUMENT_BYTES,
  M as MAX_GAZE,
  MAX_MOTION_POINTS,
  MAX_STEPS,
  P as PENALTY_BOARD_DEPTH_M,
  u as PITCH_BOARDS,
  v as PITCH_THEMES,
  w as PLAIN_PITCH_LINES,
  x as PREMIUM_SQUAD_PER_TEAM_LIMIT,
  y as PREMIUM_SQUAD_TOTAL_LIMIT,
  STORAGE_KEY,
  c as alongTurn,
  a2 as armShape,
  assignToTargets,
  b2 as ballArt,
  e as ballSpin,
  belongsToOneStep,
  bendRun,
  f as bodyTurn,
  bubblePointer,
  bubbleText,
  carryBubbles,
  clampToBounds,
  clearLocalStorage,
  h as colorOnPitch,
  convexHull,
  createArrow,
  createBall,
  createBubble,
  createDocument,
  createDrawing,
  createEquipment,
  createInitialBoard,
  createPlayer,
  createPolygonZone,
  createSnapshot,
  createSquadPlayer,
  createStep,
  createTeamLineup,
  createText,
  createZone,
  deserializeDocument,
  directionTo,
  duplicateElement,
  duplicateElements,
  duplicateStep,
  exportDocument,
  i as extendGaze,
  j2 as extendTurn,
  faceBall,
  filterElementsByIds,
  findElementById,
  findStepById,
  findStepIndexById,
  k2 as gazeAt,
  g2 as gazeOf,
  generateId,
  generateSquadId,
  l2 as getContrastRatio,
  g as getElementZIndex,
  getInitialFormation442,
  z as getPitchBoardId,
  A as getPitchDimensions,
  m2 as getReadableTextColor,
  n2 as getRelativeLuminance,
  getTotalDuration,
  hasLocalStorageDocument,
  B as hasPosition,
  o2 as hasSetDirection,
  importDocument,
  insertStepAt,
  isArrowElement,
  isBallElement,
  isDefaultStepName,
  C as isDrawingElement,
  E as isEquipmentElement,
  p2 as isLightPitch,
  G as isPlainPitchLines,
  isPlayerElement,
  I as isTextElement,
  isWithinBounds,
  J as isZoneElement,
  q2 as keepDirections,
  loadFromLocalStorage,
  motionPathFromTrail,
  moveElement,
  moveStep,
  moveTrail,
  positionAlongPath,
  s2 as recordTurn,
  removeElementsByIds,
  removeStepAt,
  r2 as resolveReadableTextColor,
  runHandles,
  saveToLocalStorage,
  serializeDocument,
  t2 as setFollowing,
  snapToGrid,
  u2 as standingDirection,
  v2 as swingsOf,
  textFontStack,
  w2 as turnLength,
  x2 as turnTowards,
  y2 as turnedDirection,
  updateElements,
  updateStepDuration,
  updateStepElements,
  updateStepName,
  validateBoardDocument,
  z2 as watchedBall
};
