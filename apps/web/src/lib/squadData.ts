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

const TEAM_OF_LINEUP = ['home', 'away'] as const;
export const lineupOf = (team: SquadPlayer['team']) => (team === 'home' ? 1 : team === 'away' ? 2 : 0);

/**
 * What the profile wants saved. `saved` are the players the cloud already has:
 * they stay also after a plan ends; only new ones are held to the plan's limit.
 */
export function squadFromProfile(profile: CoachingProfile, pro: boolean, names: DefaultNames, saved: SquadRow[] = []): SquadContent {
  const known = new Map(saved.map((row) => [row.id, row]));
  const room = [0, 0];
  let total = 0;
  const players: SquadRow[] = [];
  for (const p of profile.squad ?? []) {
    const lineup = lineupOf(p.team);
    const name = p.name.trim().slice(0, 60);
    if (!lineup || !name) continue;
    const fits = pro ? room[lineup - 1] < PREMIUM_SQUAD_PER_TEAM_LIMIT : lineup === 1 && total < FREE_SQUAD_LIMIT;
    if (!fits && known.get(p.id)?.lineup !== lineup) continue;
    room[lineup - 1]++;
    total++;
    players.push({
      id: p.id.slice(0, 80), lineup, position: players.length, name,
      number: Math.min(99, Math.max(1, Math.round(p.number) || 1)), goalkeeper: p.isGoalkeeper === true,
    });
  }
  const session = profile.sessionDefaults;
  return {
    name: profile.teamName?.trim().slice(0, 40) || names.team,
    lineupNames: [0, 1].map((i) => profile.lineupNames?.[i]?.trim().slice(0, 40) || names.lineups[i]!),
    people: profile.staff ?? [],
    groups: profile.positionGroups ?? [],
    defaults: { venue: session?.venue ?? '', startTime: session?.startTime ?? '', microcycleDay: session?.microcycleDay ?? '' },
    players,
  };
}

/** The profile with the saved team in it. Players of teams that have no saved squad stay. */
export function profileWithSquad(profile: CoachingProfile, squad: SquadContent): CoachingProfile {
  const saved = new Set(squad.players.map((p) => p.id));
  const own = (profile.squad ?? []).filter((p) => !lineupOf(p.team) && !saved.has(p.id));
  return {
    ...profile,
    teamName: squad.name,
    lineupNames: [squad.lineupNames[0]!, squad.lineupNames[1] ?? ''],
    staff: squad.people,
    positionGroups: squad.groups,
    squad: [
      ...squad.players.map((p): SquadPlayer => ({
        id: p.id, name: p.name, number: p.number, team: TEAM_OF_LINEUP[p.lineup - 1] ?? 'away', isGoalkeeper: p.goalkeeper,
      })),
      ...own,
    ],
    sessionDefaults: { dateOffsetDays: 1, nameTemplate: '', ...profile.sessionDefaults, ...squad.defaults } as SessionDefaults,
  };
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
  // New here, or removed there but edited here: kept.
  merged.push(...local.filter((item) => !have.has(item.id) && !same(item, was.get(item.id))));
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
