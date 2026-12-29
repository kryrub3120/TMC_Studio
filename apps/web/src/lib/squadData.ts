/**
 * The coach's saved team: how the coaching profile maps to the `squads` tables,
 * and how changes made on two devices are put together.
 */
import {
  FREE_SQUAD_LIMIT, PREMIUM_SQUAD_PER_TEAM_LIMIT,
  type CoachingPositionGroup, type CoachingProfile, type SessionDefaults, type SquadPlayer, type StaffPreset,
} from '@tmc/core';

export interface SquadRow {
  id: string;
  /** 1 is the home squad, 2 the second one (away). */
  lineup: number;
  position: number;
  number: number;
  name: string;
  goalkeeper: boolean;
}

export interface SquadFields {
  name: string;
  lineupNames: string[];
  people: StaffPreset[];
  groups: CoachingPositionGroup[];
  defaults: Pick<SessionDefaults, 'venue' | 'startTime' | 'microcycleDay'>;
}

export interface CloudSquad extends SquadFields {
  id: string;
  version: number;
  players: SquadRow[];
}

export type SquadContent = SquadFields & { players: SquadRow[] };

export interface DefaultNames { team: string; lineups: [string, string] }

/** Which of the saved squads are on the pitch: home, then away. A Club squad may have more than two. */
export type Shown = [number, number];
const FIRST_TWO: Shown = [1, 2];
/** 1 for the home squad on the pitch, 2 for the away one, 0 for a team that is not saved. */
export const lineupOf = (team: SquadPlayer['team']) => (team === 'home' ? 1 : team === 'away' ? 2 : 0);

/**
 * What the profile wants saved. `saved` are the players the cloud already has:
 * they stay also after a plan ends; only new ones are held to the plan's limit.
 */
export function squadFromProfile(
  profile: CoachingProfile, pro: boolean, names: DefaultNames, saved: SquadRow[] = [],
  shown: Shown = FIRST_TWO, savedNames: string[] = [],
): SquadContent {
  const known = new Map(saved.map((row) => [row.id, row]));
  const room = [0, 0];
  let total = 0;
  const players: SquadRow[] = [];
  for (const p of profile.squad ?? []) {
    const side = lineupOf(p.team);
    const name = p.name.trim().slice(0, 60);
    if (!side || !name) continue;
    const lineup = shown[side - 1]!;
    const fits = pro ? room[side - 1] < PREMIUM_SQUAD_PER_TEAM_LIMIT : side === 1 && total < FREE_SQUAD_LIMIT;
    if (!fits && known.get(p.id)?.lineup !== lineup) continue;
    room[side - 1]++;
    total++;
    players.push({
      id: p.id.slice(0, 80), lineup, position: players.length, name,
      number: Math.min(99, Math.max(1, Math.round(p.number) || 1)), goalkeeper: p.isGoalkeeper === true,
    });
  }
  // Squads that are not on the pitch stay as they are.
  for (const row of saved) {
    if (!shown.includes(row.lineup) && !players.some((p) => p.id === row.id)) players.push({ ...row, position: players.length });
  }
  const lineupNames = savedNames.length > 2 ? [...savedNames] : ['', ''];
  shown.forEach((lineup, side) => {
    lineupNames[lineup - 1] = profile.lineupNames?.[side]?.trim().slice(0, 40) || savedNames[lineup - 1] || names.lineups[side]!;
  });
  const session = profile.sessionDefaults;
  return {
    name: profile.teamName?.trim().slice(0, 40) || names.team,
    lineupNames,
    people: profile.staff ?? [],
    groups: profile.positionGroups ?? [],
    defaults: { venue: session?.venue ?? '', startTime: session?.startTime ?? '', microcycleDay: session?.microcycleDay ?? '' },
    players,
  };
}

/** The profile with the saved team in it. Players of teams that have no saved squad stay. */
export function profileWithSquad(profile: CoachingProfile, squad: SquadContent, shown: Shown = FIRST_TWO): CoachingProfile {
  const saved = new Set(squad.players.map((p) => p.id));
  const own = (profile.squad ?? []).filter((p) => !lineupOf(p.team) && !saved.has(p.id));
  return {
    ...profile,
    teamName: squad.name,
    lineupNames: [squad.lineupNames[shown[0] - 1]!, squad.lineupNames[shown[1] - 1] ?? ''],
    staff: squad.people,
    positionGroups: squad.groups,
    squad: [
      ...squad.players.filter((p) => shown.includes(p.lineup)).map((p): SquadPlayer => ({
        id: p.id, name: p.name, number: p.number, team: p.lineup === shown[0] ? 'home' : 'away', isGoalkeeper: p.goalkeeper,
      })),
      ...own,
    ],
    sessionDefaults: { dateOffsetDays: 1, nameTemplate: '', ...profile.sessionDefaults, ...squad.defaults } as SessionDefaults,
  };
}

/**
 * The squad without saved lineup `removed`, as the writes that get there. Later
 * lineups move up one at a time, into a place just emptied: the database counts
 * the players in a lineup row by row and must never see two lineups in one.
 */
export function withoutLineup(squad: SquadContent, removed: number): SquadContent[] {
  const count = squad.lineupNames.length;
  let players = squad.players.filter((p) => p.lineup !== removed);
  const names = [...squad.lineupNames];
  if (removed === count) return [{ ...squad, players, lineupNames: names.slice(0, -1) }];
  const steps: SquadContent[] = [];
  for (let from = removed + 1; from <= count; from++) {
    players = players.map((p) => (p.lineup === from ? { ...p, lineup: from - 1 } : p));
    names[from - 2] = names[from - 1]!;
    steps.push({ ...squad, players, lineupNames: from === count ? names.slice(0, -1) : [...names] });
  }
  return steps;
}

/** The pair on the pitch after lineup `removed` is gone. */
export function shownWithout(shown: Shown, removed: number): Shown {
  const moved = shown.map((n) => (n === removed ? 0 : n > removed ? n - 1 : n));
  const free = () => (moved.includes(1) ? 2 : 1);
  return [moved[0] || free(), moved[1] || free()];
}

/** Key order must not decide: the database returns JSON with its own. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  return [...keys].every((key) => same(x[key], y[key]));
}

/** `server` with what this device changed since `base`: added, edited and removed items. */
export function mergeById<T extends { id: string }>(base: T[], local: T[], server: T[]): T[] {
  const was = new Map(base.map((item) => [item.id, item]));
  const mine = new Map(local.map((item) => [item.id, item]));
  const merged = server.flatMap((item) => {
    const before = was.get(item.id);
    const now = mine.get(item.id);
    if (before && !now) return [];
    return [now && !same(now, before) ? now : item];
  });
  const have = new Set(merged.map((item) => item.id));
  // Only items new here are added: when the other device removed one, its removal wins.
  merged.push(...local.filter((item) => !have.has(item.id) && !was.has(item.id)));
  return merged;
}

export function mergeSquads(base: SquadContent, local: SquadContent, server: SquadContent): SquadContent {
  const pick = <K extends keyof SquadContent>(key: K) => (same(local[key], base[key]) ? server[key] : local[key]);
  // A place in the list is not an edit of the player.
  const unplaced = (rows: SquadRow[]) => rows.map((row) => ({ ...row, position: 0 }));
  return {
    name: pick('name'),
    lineupNames: pick('lineupNames'),
    defaults: pick('defaults'),
    people: mergeById(base.people, local.people, server.people),
    groups: mergeById(base.groups, local.groups, server.groups),
    players: mergeById(unplaced(base.players), unplaced(local.players), unplaced(server.players))
      .map((row, position) => ({ ...row, position })),
  };
}

/**
 * `server` with several unsent changes made on this device. What one of them
 * removed stays removed, whichever comes first: the removal may be of an item
 * that another one is only about to add.
 */
export function mergeAll(server: SquadContent, changes: { base: SquadContent; local: SquadContent }[]): SquadContent {
  const merged = changes.reduce((squad, { base, local }) => mergeSquads(base, local, squad), server);
  const kept = <T extends { id: string }>(items: T[], list: (squad: SquadContent) => { id: string }[]) => {
    const removed = new Set(changes.flatMap(({ base, local }) => {
      const mine = new Set(list(local).map((item) => item.id));
      return list(base).filter((item) => !mine.has(item.id)).map((item) => item.id);
    }));
    return items.filter((item) => !removed.has(item.id));
  };
  return {
    ...merged,
    people: kept(merged.people, (squad) => squad.people),
    groups: kept(merged.groups, (squad) => squad.groups),
    players: kept(merged.players, (squad) => squad.players).map((row, position) => ({ ...row, position })),
  };
}
