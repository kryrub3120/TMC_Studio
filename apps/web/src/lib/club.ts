/**
 * What a Team or a Club shares: its squads and staff, roles, copies between the
 * libraries, proposals and who is drawing. The database decides who may do what.
 */
import { supabase } from './supabase';
import { isDevCloudActive } from './devCloud';
import { logger } from './logger';

export interface Club {
  id: string;
  name: string;
  role: 'owner' | 'coordinator' | 'member';
  /** A Club: every squad has its own staff. Otherwise a Team. */
  staffOnly: boolean;
  /** False after the plan ran out: shared work is read only. */
  active: boolean;
  seats: number;
  squadLimit: number;
  staffLimit: number;
}

export interface SquadInfo {
  id: string;
  name: string;
  /** Null for a coach's own squad. */
  organizationId: string | null;
  staff: string[];
}

/** Without a club, in the local development cloud, or on a read error: null. */
export async function getMyClub(): Promise<Club | null> {
  if (!supabase || isDevCloudActive()) return null;
  const { data, error } = await supabase.rpc('get_my_club');
  if (error) {
    logger.warn('[Club] Could not read the club:', error);
    return null;
  }
  return (data as Club | null) ?? null;
}

export async function getSquads(): Promise<SquadInfo[]> {
  if (!supabase || isDevCloudActive()) return [];
  const { data, error } = await supabase
    .from('squads')
    .select('id, name, organization_id, squad_staff(user_id)')
    .order('created_at');
  if (error) {
    logger.warn('[Club] Could not read the squads:', error);
    return [];
  }
  return (data as unknown as { id: string; name: string; organization_id: string | null; squad_staff: { user_id: string }[] }[])
    .map((s) => ({ id: s.id, name: s.name, organizationId: s.organization_id, staff: s.squad_staff.map((m) => m.user_id) }));
}

/** Names of the people in my club, by user id. */
export async function getClubPeople(organizationId: string): Promise<Record<string, string>> {
  if (!supabase || isDevCloudActive()) return {};
  const { data, error } = await supabase.rpc('org_people', { p_org: organizationId });
  if (error) return {};
  return Object.fromEntries((data as { user_id: string; full_name: string | null; email: string }[])
    .map((p) => [p.user_id, p.full_name?.trim() || p.email]));
}

function fail(error: { message: string } | null): void {
  if (error) throw error;
}

export async function createClubSquad(organizationId: string, name: string, lineupNames: string[]): Promise<void> {
  if (isDevCloudActive()) return; // DEV-ONLY: the development cloud has no squads of a club.
  fail((await supabase!.from('squads').insert({ organization_id: organizationId, name, lineup_names: lineupNames })).error);
}

/** Several squads in one write: the database takes all of them or none. */
export async function createClubSquads(organizationId: string, names: string[], lineupNames: string[]): Promise<void> {
  if (isDevCloudActive()) return; // DEV-ONLY: the development cloud has no squads of a club.
  const last = await supabase!.from('squads').select('created_at').eq('organization_id', organizationId)
    .order('created_at', { ascending: false }).limit(1);
  fail(last.error);
  // Listed by creation time, which one insert would give them all alike: in the order pasted, after the rest.
  const newest = last.data?.[0]?.created_at as string | undefined;
  const from = Math.max(Date.now(), newest ? Date.parse(newest) + 1 : 0);
  fail((await supabase!.from('squads').insert(names.map((name, index) => ({
    organization_id: organizationId, name, lineup_names: lineupNames, created_at: new Date(from + index).toISOString(),
  })))).error);
}

export async function moveSquadToClub(squadId: string, organizationId: string): Promise<void> {
  if (isDevCloudActive()) return; // DEV-ONLY: the development cloud has no squads of a club.
  fail((await supabase!.rpc('move_squad_to_org', { p_squad: squadId, p_org: organizationId })).error);
}

export async function setStaff(squadId: string, userId: string, on: boolean): Promise<void> {
  const table = supabase!.from('squad_staff');
  fail((await (on ? table.insert({ squad_id: squadId, user_id: userId }) : table.delete().eq('squad_id', squadId).eq('user_id', userId))).error);
}

export async function setMemberRole(memberId: string, role: 'coordinator' | 'member'): Promise<void> {
  fail((await supabase!.rpc('set_member_role', { p_member: memberId, p_role: role })).error);
}

// --- Libraries ----------------------------------------------------------------

/** A copy in my own library (both null), a squad's (both set) or the club's. */
export async function copyProject(projectId: string, organizationId: string | null, squadId: string | null): Promise<void> {
  fail((await supabase!.rpc('copy_project', { p_id: projectId, p_org: organizationId, p_squad: squadId })).error);
}

export async function proposeProject(projectId: string, organizationId: string): Promise<void> {
  const { error } = await supabase!.from('club_proposals').insert({ project_id: projectId, organization_id: organizationId });
  // Proposed already.
  if (error && error.code !== '23505') throw error;
}

export async function getProposals(): Promise<string[]> {
  if (!supabase || isDevCloudActive()) return [];
  const { data, error } = await supabase.from('club_proposals').select('project_id');
  return error ? [] : (data as { project_id: string }[]).map((row) => row.project_id);
}

/** The coordinator takes a copy into the club's library, or turns it down. */
export async function answerProposal(projectId: string, organizationId: string, accept: boolean): Promise<void> {
  if (accept) await copyProject(projectId, organizationId, null);
  fail((await supabase!.from('club_proposals').delete().eq('project_id', projectId)).error);
}

// --- One person draws ----------------------------------------------------------

/** The user who may draw now; `force` takes over. Null when it cannot be asked. */
export async function takeEditing(projectId: string, device: string, force = false): Promise<string | null> {
  if (!supabase || isDevCloudActive()) return null;
  const { data, error } = await supabase.rpc('take_editing', { p_id: projectId, p_device: device, p_force: force });
  return error ? null : (data as string);
}
