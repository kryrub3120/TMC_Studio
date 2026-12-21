/**
 * Player formation transitions: optimal assignment to target positions and convex hull.
 */

import { Position } from './types.js';

/** Squared Euclidean distance between two positions. */
function squaredDistance(a: Position, b: Position): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/**
 * Hungarian algorithm for a rectangular cost matrix (rows <= columns).
 * Returns the assigned column for each row, minimizing total cost.
 */
function hungarian(cost: number[][]): number[] {
  const n = cost.length;
  const m = cost[0]?.length ?? 0;
  const INF = 1e30;

  const u = new Array<number>(n + 1).fill(0);
  const v = new Array<number>(m + 1).fill(0);
  const p = new Array<number>(m + 1).fill(0);
  const way = new Array<number>(m + 1).fill(0);

  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array<number>(m + 1).fill(INF);
    const used = new Array<boolean>(m + 1).fill(false);

    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = INF;
      let j1 = 0;

      for (let j = 1; j <= m; j++) {
        if (used[j]) continue;
        const cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
        if (cur < minv[j]) {
          minv[j] = cur;
          way[j] = j0;
        }
        if (minv[j] < delta) {
          delta = minv[j];
          j1 = j;
        }
      }

      for (let j = 0; j <= m; j++) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else {
          minv[j] -= delta;
        }
      }

      j0 = j1;
    } while (p[j0] !== 0);

    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0 !== 0);
  }

  const assignment = new Array<number>(n).fill(-1);
  for (let j = 1; j <= m; j++) {
    if (p[j] !== 0) {
      assignment[p[j] - 1] = j - 1;
    }
  }
  return assignment;
}

/**
 * Assign players to target positions minimizing the sum of squared distances.
 * Uses the Hungarian algorithm in O(n^3) without external dependencies.
 *
 * When there are more players than targets, excess players are omitted from the map.
 * When there are fewer players than targets, some targets remain unused.
 * Inputs are never mutated and the result is deterministic.
 */
export function assignToTargets(
  from: { id: string; position: Position }[],
  targets: Position[],
): Map<string, Position> {
  const result = new Map<string, Position>();
  const n = from.length;
  const m = targets.length;
  if (n === 0 || m === 0) return result;

  if (n <= m) {
    // Rows = players, columns = targets.
    const cost = from.map((player) =>
      targets.map((target) => squaredDistance(player.position, target)),
    );
    const assignment = hungarian(cost);
    for (let i = 0; i < n; i++) {
      const target = targets[assignment[i]];
      result.set(from[i].id, { x: target.x, y: target.y });
    }
  } else {
    // More players than targets: rows = targets, columns = players.
    const cost = targets.map((target) =>
      from.map((player) => squaredDistance(player.position, target)),
    );
    const assignment = hungarian(cost);
    for (let t = 0; t < m; t++) {
      const player = from[assignment[t]];
      const target = targets[t];
      result.set(player.id, { x: target.x, y: target.y });
    }
  }

  return result;
}

/** Cross product of vectors OA and OB. */
function cross(o: Position, a: Position, b: Position): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

/**
 * Convex hull using the monotone chain algorithm.
 * Collinear points on hull edges are excluded. For fewer than 3 input points,
 * returns a copy of the input.
 */
export function convexHull(points: Position[]): Position[] {
  if (points.length < 3) {
    return points.map((p) => ({ x: p.x, y: p.y }));
  }

  const sorted = points
    .map((p) => ({ x: p.x, y: p.y }))
    .sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));

  const unique: Position[] = [];
  for (const point of sorted) {
    const last = unique[unique.length - 1];
    if (!last || last.x !== point.x || last.y !== point.y) {
      unique.push(point);
    }
  }

  if (unique.length < 3) {
    return unique;
  }

  const lower: Position[] = [];
  for (const point of unique) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0
    ) {
      lower.pop();
    }
    lower.push(point);
  }

  const upper: Position[] = [];
  for (let i = unique.length - 1; i >= 0; i--) {
    const point = unique[i];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0
    ) {
      upper.pop();
    }
    upper.push(point);
  }

  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}
