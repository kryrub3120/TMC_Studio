/**
 * Keeps the coach's saved team (players, staff without an account, position
 * groups, usual place and time) in the `squads` tables. The app goes on reading
 * the coaching profile; this loads it at sign-in and writes changes back.
 *
 * What the cloud last had is kept on the device, so changes made offline or on
 * another device are merged, never overwritten.
 */
import { translate } from '@tmc/ui';
import { createMySquad, getMySquad, saveSquad } from '../lib/supabase';
import { logger } from '../lib/logger';
import {
  mergeSquads, profileWithSquad, same, squadFromProfile,
  type CloudSquad, type DefaultNames, type SquadContent,
} from '../lib/squadData';
import { useUIStore } from './useUIStore';
import { activeSquad, useClubStore } from './useClubStore';

export const SQUAD_STORAGE_KEY = 'tmc-studio-squad';

interface Synced { userId: string; squad: CloudSquad }

let account: { userId: string; pro: boolean } | null = null;
let synced: Synced | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();

const names = (): DefaultNames => ({
  team: translate('myTeam.defaultName'),
  lineups: [translate('myTeam.lineup1'), translate('myTeam.lineup2')],
});

const content = ({ id: _id, version: _version, ...squad }: CloudSquad): SquadContent => squad;

function stored(userId: string): CloudSquad | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(SQUAD_STORAGE_KEY) ?? 'null') as Synced | null;
    return saved?.userId === userId ? saved.squad : undefined;
  } catch {
    return undefined;
  }
}

function remember(userId: string, squad: CloudSquad) {
  synced = { userId, squad };
  try {
    localStorage.setItem(SQUAD_STORAGE_KEY, JSON.stringify(synced));
  } catch { /* Private mode: kept in memory. */ }
}

/** Shows the merged team in the app without sending the whole profile anywhere. */
function show(squad: SquadContent) {
  const profile = useUIStore.getState().coachingProfile;
  const next = profileWithSquad(profile, squad);
  if (!same(next, profile)) useUIStore.setState({ coachingProfile: next });
}

/** Writes `wanted`; when somebody else saved in between, merges with them first. */
async function write(userId: string, base: CloudSquad, wanted: SquadContent): Promise<void> {
  if (same(wanted, content(base))) return;
  const { players, ...fields } = wanted;
  const version = await saveSquad(base.id, base.version, fields, players);
  if (version !== null) {
    remember(userId, { ...wanted, id: base.id, version });
    return;
  }
  const server = await getMySquad(userId, base.id);
  if (!server) return;
  const merged = mergeSquads(content(base), wanted, content(server));
  const { players: rows, ...rest } = merged;
  const next = same(merged, content(server)) ? server.version : await saveSquad(server.id, server.version, rest, rows);
  if (next === null) return; // A third write in between: the next change tries again.
  remember(userId, { ...merged, id: server.id, version: next });
  show(merged);
}

/** Players of "team 3" and "team 4" had their own list; ask once where they go. */
function askAboutOtherTeams() {
  const { coachingProfile: profile, showConfirmModal, closeConfirmModal, setCoachingProfile } = useUIStore.getState();
  const others = (profile.squad ?? []).filter((p) => p.team === 'team3' || p.team === 'team4');
  if (!others.length || !account?.pro) return;
  showConfirmModal({
    title: translate('myTeam.otherTitle'),
    description: translate('myTeam.otherText', { count: others.length, squad: profile.lineupNames?.[1] || names().lineups[1] }),
    confirmLabel: translate('myTeam.otherMove'),
    cancelLabel: translate('myTeam.otherKeep'),
    onConfirm: () => {
      closeConfirmModal();
      const current = useUIStore.getState().coachingProfile;
      setCoachingProfile({
        ...current,
        squad: (current.squad ?? []).map((p) => (p.team === 'team3' || p.team === 'team4' ? { ...p, team: 'away' } : p)),
      });
    },
  });
}

async function load(): Promise<void> {
  if (!account) return;
  const { userId, pro } = account;
  await useClubStore.getState().refresh();
  const shared = activeSquad();
  const server = await getMySquad(userId, shared?.id);
  // Only a coach's own squad is made from the settings; a club's is made in Settings > Club.
  if (!server && shared) return;
  const profile = useUIStore.getState().coachingProfile;
  if (!server) {
    // The first time: what the coach had in settings moves to their team.
    const wanted = squadFromProfile(profile, pro, names());
    if (!wanted.players.length && !wanted.people.length && !wanted.groups.length) return;
    const { players: _players, ...fields } = wanted;
    const created = await createMySquad(userId, fields);
    remember(userId, created);
    await write(userId, created, wanted);
    show(wanted);
    askAboutOtherTeams();
    return;
  }
  const kept = stored(userId);
  // What another squad had must not be merged into this one.
  const before = kept?.id === server.id ? kept : undefined;
  // Changes this device has not sent yet go on top of what the cloud has.
  const local = before && squadFromProfile(profile, pro, names(), before.players);
  const merged = before && local ? mergeSquads(content(before), local, content(server)) : content(server);
  remember(userId, server);
  show(merged);
  await write(userId, server, merged);
}

async function push(): Promise<void> {
  if (!account) return;
  const { userId, pro } = account;
  const profile = useUIStore.getState().coachingProfile;
  if (synced?.userId !== userId) return load();
  await write(userId, synced.squad, squadFromProfile(profile, pro, names(), synced.squad.players));
}

function run(task: () => Promise<void>) {
  // A failure keeps the change in the profile; the next one, or the next sign-in, sends it.
  queue = queue.then(task).catch((error) => logger.warn('[Squad] Sync failed:', error));
  return queue;
}

useUIStore.subscribe((state, previous) => {
  if (!account || state.coachingProfile === previous.coachingProfile) return;
  clearTimeout(timer);
  timer = setTimeout(() => void run(push), 800);
});

/** Somebody else changed the squad: merge it in. */
export function reloadSquad() {
  return run(load);
}

/** Opens another of the club's squads, after sending what is left of this one. */
export function switchSquad(squadId: string) {
  clearTimeout(timer);
  void run(push);
  return run(async () => {
    useClubStore.getState().pick(squadId);
    synced = null;
    await load();
  });
}

/** Called once the account's preferences are loaded; null when nobody is signed in. */
export function syncSquad(user: { userId: string; pro: boolean } | null) {
  account = user;
  if (!user) {
    synced = null;
    clearTimeout(timer);
    return queue;
  }
  return run(load);
}
