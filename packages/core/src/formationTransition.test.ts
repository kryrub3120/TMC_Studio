/**
 * Tests for formation transition helpers
 */
import { describe, it, expect } from 'vitest';
import { assignToTargets, convexHull } from './formationTransition.js';
import { Position } from './types.js';

/** Deterministic PRNG for reproducible test fixtures. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function squaredDistance(a: Position, b: Position): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function totalCost(
  players: { id: string; position: Position }[],
  assignment: Map<string, Position>,
): number {
  let sum = 0;
  for (const player of players) {
    const target = assignment.get(player.id);
    if (target) {
      sum += squaredDistance(player.position, target);
    }
  }
  return sum;
}

function bruteForceMinCost(
  players: { id: string; position: Position }[],
  targets: Position[],
): number {
  function search(index: number, used: boolean[], cost: number): number {
    if (index === players.length) return cost;
    let best = Infinity;
    for (let j = 0; j < targets.length; j++) {
      if (used[j]) continue;
      used[j] = true;
      const next =
        cost + squaredDistance(players[index].position, targets[j]);
      best = Math.min(best, search(index + 1, used, next));
      used[j] = false;
    }
    return best;
  }
  return search(0, new Array<boolean>(targets.length).fill(false), 0);
}

describe('assignToTargets', () => {
  it('leaves every player in place for an identical setup', () => {
    const positions: Position[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 50, y: 60 },
      { x: 10, y: 90 },
      { x: 200, y: 150 },
    ];
    const players = positions.map((position, index) => ({
      id: `p${index + 1}`,
      position,
    }));
    // Reversed targets still yield zero-cost matching to the same positions.
    const targets = [...positions].reverse();

    const assignment = assignToTargets(players, targets);

    expect(assignment.size).toBe(players.length);
    players.forEach((player) => {
      expect(assignment.get(player.id)).toEqual(player.position);
    });
  });

  it('matches brute force for random 6x6 setups with fixed seed', () => {
    const rand = mulberry32(292);
    for (let trial = 0; trial < 30; trial++) {
      const players = Array.from({ length: 6 }, (_, i) => ({
        id: `p${i + 1}`,
        position: {
          x: Math.floor(rand() * 100),
          y: Math.floor(rand() * 100),
        },
      }));
      const targets = Array.from({ length: 6 }, () => ({
        x: Math.floor(rand() * 100),
        y: Math.floor(rand() * 100),
      }));

      const assignment = assignToTargets(players, targets);
      const expected = bruteForceMinCost(players, targets);

      expect(assignment.size).toBe(6);
      expect(totalCost(players, assignment)).toBe(expected);
    }
  });

  it('uses each target at most once', () => {
    const rand = mulberry32(7);
    const players = Array.from({ length: 8 }, (_, i) => ({
      id: `p${i + 1}`,
      position: { x: Math.floor(rand() * 100), y: Math.floor(rand() * 100) },
    }));
    const targets = Array.from({ length: 8 }, () => ({
      x: Math.floor(rand() * 100),
      y: Math.floor(rand() * 100),
    }));

    const assignment = assignToTargets(players, targets);
    const keys = [...assignment.values()].map((t) => `${t.x},${t.y}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('assigns 10 of 11 players to 10 targets', () => {
    const players = Array.from({ length: 11 }, (_, i) => ({
      id: `p${i + 1}`,
      position: { x: i * 10, y: (i % 2) * 50 },
    }));
    const targets = Array.from({ length: 10 }, (_, i) => ({
      x: i * 10,
      y: 25,
    }));

    const assignment = assignToTargets(players, targets);

    expect(assignment.size).toBe(10);
    const usedTargets = new Set(
      [...assignment.values()].map((t) => `${t.x},${t.y}`),
    );
    expect(usedTargets.size).toBe(10);
    for (const key of assignment.keys()) {
      expect(players.some((p) => p.id === key)).toBe(true);
    }
  });

  it('assigns all 9 players to 10 targets', () => {
    const players = Array.from({ length: 9 }, (_, i) => ({
      id: `p${i + 1}`,
      position: { x: i * 10, y: 0 },
    }));
    const targets = Array.from({ length: 10 }, (_, i) => ({
      x: i * 10,
      y: 100,
    }));

    const assignment = assignToTargets(players, targets);

    expect(assignment.size).toBe(9);
    const usedTargets = new Set(
      [...assignment.values()].map((t) => `${t.x},${t.y}`),
    );
    expect(usedTargets.size).toBe(9);
  });
});

describe('convexHull', () => {
  it('returns 4 corners for a square with a point in the middle', () => {
    const points: Position[] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 5, y: 5 },
    ];

    const hull = convexHull(points);

    expect(hull).toHaveLength(4);
    const keys = new Set(hull.map((p) => `${p.x},${p.y}`));
    expect(keys).toEqual(new Set(['0,0', '10,0', '10,10', '0,10']));
  });

  it('collinear points reduce to the two endpoints', () => {
    const points: Position[] = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 3 },
    ];

    const hull = convexHull(points);

    expect(hull).toHaveLength(2);
    const keys = new Set(hull.map((p) => `${p.x},${p.y}`));
    expect(keys).toEqual(new Set(['0,0', '3,3']));
  });

  it('returns a copy for fewer than 3 points', () => {
    const points: Position[] = [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ];

    const hull = convexHull(points);

    expect(hull).toEqual(points);
    expect(hull).not.toBe(points);
  });
});
