import { e as isPlayerElement, d as isBallElement } from "../entry-server.js";
const normalize$1 = (degrees) => (degrees % 360 + 360) % 360;
function turnTowards(from, to, t) {
  const difference = normalize$1(to - from + 180) - 180;
  return normalize$1(from + difference * t);
}
function directionTo(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.hypot(dx, dy) < 1)
    return void 0;
  return normalize$1(Math.atan2(dy, dx) * 180 / Math.PI + 90);
}
function watchedBall(elements, position) {
  let best;
  let bestDistance = Infinity;
  for (const element of elements) {
    if (!isBallElement(element) || element.variant === "cluster")
      continue;
    const d = Math.hypot(element.position.x - position.x, element.position.y - position.y);
    if (d < bestDistance) {
      best = element;
      bestDistance = d;
    }
  }
  return best;
}
function hasSetDirection(player) {
  return player.directionSet ?? (player.orientation ?? 0) !== 0;
}
function opponentsCentre(elements, player) {
  const opponents = elements.filter((e) => isPlayerElement(e) && e.team !== player.team);
  if (opponents.length === 0)
    return void 0;
  return {
    x: opponents.reduce((sum, p) => sum + p.position.x, 0) / opponents.length,
    y: opponents.reduce((sum, p) => sum + p.position.y, 0) / opponents.length
  };
}
function standingDirection(player, elements) {
  var _a;
  if (hasSetDirection(player))
    return player.orientation ?? 0;
  const watched = ((_a = watchedBall(elements, player.position)) == null ? void 0 : _a.position) ?? opponentsCentre(elements, player);
  return (watched ? directionTo(player.position, watched) : void 0) ?? player.orientation ?? 0;
}
function keepDirections(elements) {
  return elements.map((element) => isPlayerElement(element) && !hasSetDirection(element) ? { ...element, orientation: Math.round(standingDirection(element, elements)) % 360, directionSet: false } : element);
}
function setFollowing(elements, directions) {
  return elements.map((element) => {
    if (!isPlayerElement(element) || !directions.has(element.id))
      return element;
    const direction = directions.get(element.id);
    if (direction !== void 0)
      return hasSetDirection(element) ? element : { ...element, orientation: direction, directionSet: true };
    const { turnPath: _turn, ...rest } = element;
    return { ...rest, directionSet: false };
  });
}
const MIN_SWING = 25;
const MAX_SWINGS = 8;
const MAX_GAZE = 180;
const normalize = (degrees) => (degrees % 360 + 360) % 360;
const shortest = (degrees) => 180 - normalize(180 - degrees);
function swingsOf(start, values) {
  const swings = [];
  let extreme = start;
  let heading = 0;
  for (const value of values) {
    if (heading === 0) {
      if (Math.abs(value - start) < MIN_SWING)
        continue;
      heading = Math.sign(value - start);
      extreme = value;
    } else if ((value - extreme) * heading > 0)
      extreme = value;
    else if ((extreme - value) * heading >= MIN_SWING) {
      swings.push(extreme);
      heading = -heading;
      extreme = value;
    }
  }
  return [...swings.slice(0, MAX_SWINGS), values[values.length - 1] ?? start].map(Math.round);
}
function recordTurn(startAngle, limits = [-Infinity, Infinity]) {
  let angle = startAngle;
  let turned = 0;
  const values = [];
  return {
    add: (next) => {
      turned = Math.max(limits[0], Math.min(limits[1], turned + shortest(next - angle)));
      angle = next;
      values.push(turned);
      return turned;
    },
    path: () => swingsOf(0, values)
  };
}
const usable = (path) => Array.isArray(path) && path.length > 0 && path.every((n) => Number.isFinite(n));
function bodyTurn(from, to, recorded) {
  const direct = shortest(to - from);
  if (!usable(recorded))
    return [direct];
  const total = direct + 360 * Math.round((recorded[recorded.length - 1] - direct) / 360);
  return [...recorded.slice(0, -1), total];
}
function extendTurn(from, start, recorded, gesture) {
  const turn = bodyTurn(from, start, recorded);
  const before = turn[turn.length - 1];
  const path = swingsOf(0, [...turn, ...gesture.map((n) => before + n)]);
  return path.length === 1 && Math.abs(path[0]) <= 180 ? void 0 : path;
}
function extendGaze(previous, player, gesture) {
  const start = player.gaze ?? 0;
  const path = swingsOf(previous, [...player.gazePath ?? [], start, ...gesture.map((n) => start + n)]);
  const gaze = path[path.length - 1];
  return path.length > 1 ? { gaze, gazePath: path.slice(0, -1) } : { gaze };
}
const smoothstep = (t) => t * t * (3 - 2 * t);
function alongTurn(start, stops, t) {
  if (t <= 0 || stops.length === 0)
    return start;
  const end = stops[stops.length - 1];
  if (t >= 1)
    return end;
  if (stops.length === 1)
    return start + (end - start) * t;
  const points = [start, ...stops];
  const lengths = stops.map((stop, i) => Math.abs(stop - points[i]) + 30);
  let left = lengths.reduce((sum, n) => sum + n, 0) * t;
  for (let i = 0; i < lengths.length; i += 1) {
    if (left <= lengths[i])
      return points[i] + (stops[i] - points[i]) * smoothstep(left / lengths[i]);
    left -= lengths[i];
  }
  return end;
}
function turnLength(start, stops) {
  return stops.reduce((sum, stop, i) => sum + Math.abs(stop - (i === 0 ? start : stops[i - 1])), 0);
}
function turnedDirection(from, to, recorded, t) {
  if (!usable(recorded))
    return turnTowards(from, to, t);
  return normalize(from + alongTurn(0, bodyTurn(from, to, recorded), t));
}
function gazeOf(player, settings) {
  if ((settings == null ? void 0 : settings.separateVision) !== true || !Number.isFinite(player.gaze))
    return 0;
  return Math.max(-MAX_GAZE, Math.min(MAX_GAZE, player.gaze));
}
function gazeAt(from, to, settings, t) {
  const start = gazeOf(from, settings);
  if (!to || (settings == null ? void 0 : settings.separateVision) !== true)
    return start;
  const swings = usable(to.gazePath) ? to.gazePath : [];
  return alongTurn(start, [...swings, gazeOf(to, settings)], t);
}
const SHOULDER = [-0.05, 0.75];
const ELBOW = [0.12, 1.42];
const HAND = [0.86, 1.7];
const SHOULDER_WIDTH = 0.46;
const HAND_WIDTH = 0.28;
const SEGMENTS = 8;
const REACH = { triangle: 1.12, diamond: 1.08, square: 1.03 };
function armShape(radius, side, shape = "circle") {
  const reach = REACH[shape] ?? 1;
  const curve = (axis, t) => (1 - t) ** 2 * SHOULDER[axis] + 2 * (1 - t) * t * ELBOW[axis] + t ** 2 * HAND[axis];
  const slope = (axis, t) => 2 * (1 - t) * (ELBOW[axis] - SHOULDER[axis]) + 2 * t * (HAND[axis] - ELBOW[axis]);
  const half0 = SHOULDER_WIDTH / 2 * radius;
  const outer = [SHOULDER[0] * radius - half0, 0];
  const inner = [[SHOULDER[0] * radius + half0, 0]];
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
    hand: { x: HAND[0] * radius, y: HAND[1] * reach * radius * side }
  };
}
const PATCH = 0.355;
const EDGE_POINTS = 4;
const SEAM_POINTS = 6;
const ROLL = 0.55;
const RADIUS = 11;
const MIN_ROLL = 20;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const length = Math.hypot(...v);
  return [v[0] / length, v[1] / length, v[2] / length];
};
function between(a, b, t) {
  const angle = Math.acos(Math.min(1, dot(a, b)));
  const s = Math.sin(angle);
  const p = Math.sin((1 - t) * angle) / s;
  const q = Math.sin(t * angle) / s;
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
}
function rolled(v, { x, y, turn }) {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const along = v[0] * x + v[1] * y;
  const move = along * (cos - 1) + v[2] * sin;
  return [v[0] + x * move, v[1] + y * move, v[2] * cos - along * sin];
}
function build() {
  const golden = (1 + Math.sqrt(5)) / 2;
  const raw = [];
  for (const a of [-1, 1])
    for (const b of [-golden, golden])
      raw.push(unit([0, a, b]), unit([a, b, 0]), unit([b, 0, a]));
  const near = (c, all) => all.filter((o) => o !== c && dot(o, c) > 0.4);
  const front = raw[0];
  const right = unit(cross(front, near(front, raw)[0]));
  const up = cross(front, right);
  const centres = raw.map((v) => rolled(rolled([dot(v, up), -dot(v, right), dot(v, front)], { x: -1, y: 0, turn: 0.2 }), { x: 0, y: -1, turn: 0.16 }));
  const patches = [];
  const seams = [];
  centres.forEach((c, index) => {
    const around = near(c, centres);
    const u = unit(cross(c, around[0]));
    const v = cross(c, u);
    const angle = (o) => Math.atan2(dot(o, v), dot(o, u));
    around.sort((a, b) => angle(a) - angle(b));
    const reach = PATCH / Math.acos(dot(c, around[0]));
    const corners = around.map((o) => between(c, o, reach));
    patches.push(corners.flatMap((corner, i) => Array.from({ length: EDGE_POINTS }, (_, j) => between(corner, corners[(i + 1) % corners.length], j / EDGE_POINTS))));
    for (const o of around) {
      if (centres.indexOf(o) < index)
        continue;
      seams.push(Array.from({ length: SEAM_POINTS }, (_, i) => between(c, o, reach + (1 - 2 * reach) * i / (SEAM_POINTS - 1))));
    }
  });
  return { patches, seams };
}
let sphere;
let resting;
function project(spin) {
  sphere ?? (sphere = build());
  const turned = (points) => spin ? points.map((p) => rolled(p, spin)) : points;
  const patches = [];
  for (const patch of sphere.patches) {
    const points = turned(patch);
    if (!points.some((p) => p[2] > 0))
      continue;
    patches.push(points.flatMap(([x, y, z]) => {
      const edge = z < 0 ? Math.hypot(x, y) || 1 : 1;
      return [x / edge, y / edge];
    }));
  }
  const seams = [];
  for (const seam of sphere.seams) {
    const seen = turned(seam).filter((p) => p[2] > 0);
    if (seen.length > 1)
      seams.push(seen.flatMap(([x, y]) => [x, y]));
  }
  return { patches, seams };
}
function ballArt(spin) {
  if (spin && spin.turn !== 0)
    return project(spin);
  resting ?? (resting = project());
  return resting;
}
function ballSpin(from, to, at) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < MIN_ROLL)
    return null;
  const x = dx / length;
  const y = dy / length;
  const done = Math.max(0, Math.min(1, ((at.x - from.x) * x + (at.y - from.y) * y) / length));
  if (done === 0 || done === 1)
    return null;
  const turns = Math.max(1, Math.round(length * ROLL / (2 * Math.PI * RADIUS)));
  return { x, y, turn: done * turns * 2 * Math.PI };
}
function hexToRgb(hex) {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) {
    h = h.split("").map((c) => c + c).join("");
  }
  const num = parseInt(h, 16);
  return {
    r: num >> 16 & 255,
    g: num >> 8 & 255,
    b: num & 255
  };
}
function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}
function getContrastRatio(hexA, hexB) {
  const lA = getRelativeLuminance(hexA);
  const lB = getRelativeLuminance(hexB);
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}
function getReadableTextColor(backgroundHex) {
  return getRelativeLuminance(backgroundHex) > 0.5 ? "#000000" : "#ffffff";
}
function resolveReadableTextColor(backgroundHex, preferredHex, minContrast = 2.5) {
  if (preferredHex && getContrastRatio(backgroundHex, preferredHex) >= minContrast) {
    return preferredHex;
  }
  return getReadableTextColor(backgroundHex);
}
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
function isLightPitch(pitchColor) {
  return HEX.test(pitchColor.trim()) && getRelativeLuminance(pitchColor) > 0.6;
}
function colorOnPitch(color, pitchColor) {
  if (!isLightPitch(pitchColor))
    return color;
  return HEX.test(color.trim()) && getContrastRatio(color, pitchColor) >= 1.6 ? color : "#1f2937";
}
export {
  MAX_GAZE as M,
  armShape as a,
  ballArt as b,
  alongTurn as c,
  directionTo as d,
  ballSpin as e,
  bodyTurn as f,
  gazeOf as g,
  colorOnPitch as h,
  extendGaze as i,
  extendTurn as j,
  gazeAt as k,
  getContrastRatio as l,
  getReadableTextColor as m,
  getRelativeLuminance as n,
  hasSetDirection as o,
  isLightPitch as p,
  keepDirections as q,
  resolveReadableTextColor as r,
  recordTurn as s,
  setFollowing as t,
  standingDirection as u,
  swingsOf as v,
  turnLength as w,
  turnTowards as x,
  turnedDirection as y,
  watchedBall as z
};
