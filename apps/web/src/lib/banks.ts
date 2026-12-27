/**
 * Which library a saved project is in. Without a club there is only my own.
 * A Team has two: mine and the Team's. A Club has three: mine, the squad staff's
 * and the club's.
 */
import type { Club } from './club';

export type Bank = 'mine' | 'staff' | 'club';

interface Placed { organization_id?: string | null; squad_id?: string | null }

export const banksOf = (club: Club | null): Bank[] => (!club ? [] : club.staffOnly ? ['mine', 'staff', 'club'] : ['mine', 'club']);

export function inBank(project: Placed, bank: Bank, club: Club, squadId: string | null): boolean {
  const shared = project.organization_id === club.id;
  if (bank === 'mine') return !project.organization_id;
  // In a Team everyone sees everything, so its sessions belong to the Team too.
  if (!club.staffOnly) return shared;
  return bank === 'staff' ? shared && project.squad_id === squadId : shared && !project.squad_id;
}

/** Only my private work counts against the plan's limits. */
export const isPrivate = (project: Placed) => !project.organization_id;

export type ShareStep = 'toTeam' | 'toStaff' | 'propose' | 'toClub' | 'copyMine' | 'accept' | 'reject';

/** What can be done with a project from the library it is in. Every step makes a copy. */
export function shareSteps(project: Placed, club: Club, squadId: string | null, proposed: boolean): ShareStep[] {
  if (!project.organization_id) {
    if (!club.active) return [];
    if (!club.staffOnly) return ['toTeam'];
    return squadId ? ['toStaff'] : [];
  }
  if (project.organization_id !== club.id) return ['copyMine'];
  const manages = club.role !== 'member';
  if (!club.staffOnly || !club.active) return ['copyMine'];
  if (!project.squad_id) return ['copyMine'];
  if (manages) return proposed ? ['accept', 'reject', 'copyMine'] : ['toClub', 'copyMine'];
  return proposed ? ['copyMine'] : ['propose', 'copyMine'];
}
