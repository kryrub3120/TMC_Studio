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
  mergeSquads, profileWithSquad, same, shownWithout, squadFromProfile, withoutLineup,
  type CloudSquad, type DefaultNames, type Shown, type SquadContent,
} from '../lib/squadData';
import { useUIStore } from './useUIStore';
import { activeSquad, useClubStore } from './useClubStore';

export const SQUAD_STORAGE_KEY = 'tmc-studio-squad';

interface Synced { userId: string; squad: CloudSquad; shown?: Shown; /** Saved from a club squad, not the coach's own. */ club?: boolean }

/** The two squads of each Club squad that this device has on the pitch. */
export const LINEUPS_STORAGE_KEY = 'tmc-studio-lineups';

function readPairs(): Record<string, Shown> {
  try {
    return JSON.parse(localStorage.getItem(LINEUPS_STORAGE_KEY) ?? '{}') as Record<string, Shown>;
  } catch {
    return {};
  }
}

function shownOf(squad: { id: string; lineupNames: string[] }): Shown {
  const pair = readPairs()[squad.id];
  return pair && pair[0] !== pair[1] && pair.every((n) => n >= 1 && n <= squad.lineupNames.length) ? pair : [1, 2];
}

let account: { userId: string; pro: boolean } | null = null;
let synced: Synced | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();

const names = (): DefaultNames => ({
  team: translate('myTeam.defaultName'),
  lineups: [translate('myTeam.lineup1'), translate('myTeam.lineup2')],
});

const content = ({ id: _id, version: _version, ...squad }: CloudSquad): SquadContent => squad;

function stored(userId: string): Synced | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(SQUAD_STORAGE_KEY) ?? 'null') as Synced | null;
    return saved?.userId === userId ? saved : undefined;
  } catch {
    return undefined;
  }
}

/** Whether this device remembers a team for that account (from settings; never a reason to overwrite a club). */
export function hasRememberedSquad(userId: string): boolean {
  return Boolean(stored(userId));
}

function remember(userId: string, squad: CloudSquad, club = synced?.userId === userId && synced.club === true) {
  const shown = shownOf(squad);
  synced = { userId, squad, shown, club };
  useClubStore.setState({ lineups: { names: squad.lineupNames, shown } });
  try {
    localStorage.setItem(SQUAD_STORAGE_KEY, JSON.stringify(synced));
  } catch { /* Private mode: kept in memory. */ }
}

/** Shows the merged team in the app without sending the whole profile anywhere. */
function show(squad: SquadContent) {
  const profile = useUIStore.getState().coachingProfile;
  const next = profileWithSquad(profile, squad, synced?.shown);
  if (!same(next, profile)) useUIStore.setState({ coachingProfile: next });
}

/** Writes `wanted`; when somebody else saved in between, merges with them first. */
async function write(userId: string, base: CloudSquad, wanted: SquadContent): Promise<void> {
  if (same(wanted, content(base))) return;
  const { players, ...fields } = wanted;
  const version = await saveSquad(base.id, base.version, fields, players);
  if (account?.userId !== userId) return; // Signed out or switched while saving.
  if (version !== null) {
    remember(userId, { ...wanted, id: base.id, version });
    return;
  }
  const server = await getMySquad(userId, base.id);
  if (!server || account?.userId !== userId) return;
  const merged = mergeSquads(content(base), wanted, content(server));
  const { players: rows, ...rest } = merged;
  const next = same(merged, content(server)) ? server.version : await saveSquad(server.id, server.version, rest, rows);
  if (next === null || account?.userId !== userId) return; // A third write in between: the next change tries again.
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
  // What was read is not for whoever is signed in by now.
  if (account?.userId !== userId) return;
  // Only a coach's own squad is made from the settings; a club's is made in Settings > Club.
  if (!server && shared) return;
  const profile = useUIStore.getState().coachingProfile;
  if (!server) {
    const kept = stored(userId);
    // This device showed a club squad that is gone (left or deleted): it must not become the coach's own team.
    if (kept && kept.club !== false) {
      try {
        localStorage.removeItem(SQUAD_STORAGE_KEY);
      } catch { /* Private mode: kept in memory. */ }
      synced = null;
      const { teamName: _teamName, lineupNames: _lineupNames, ...rest } = useUIStore.getState().coachingProfile;
      useUIStore.setState({
        coachingProfile: {
          ...rest,
          staff: [],
          positionGroups: [],
          squad: [],
          sessionDefaults: {
            dateOffsetDays: 1,
            nameTemplate: '',
            ...rest.sessionDefaults,
            venue: '',
            startTime: '',
            microcycleDay: '',
          },
        },
      });
      useClubStore.setState({ lineups: null });
      return;
    }
    // The first time: what the coach had in settings moves to their team.
    const wanted = squadFromProfile(profile, pro, names());
    if (!wanted.players.length && !wanted.people.length && !wanted.groups.length) return;
    const { players: _players, ...fields } = wanted;
    const created = await createMySquad(userId, fields);
    if (account?.userId !== userId) return;
    remember(userId, created, false);
    await write(userId, created, wanted);
    show(wanted);
    askAboutOtherTeams();
    return;
  }
  const kept = stored(userId);
  const shown = shownOf(server);
  // What another squad, or other squads on the pitch, had must not be merged into this one.
  const before = kept?.squad.id === server.id && String(kept.shown ?? [1, 2]) === String(shown) ? kept.squad : undefined;
  // Changes this device has not sent yet go on top of what the cloud has.
  const local = before && squadFromProfile(profile, pro, names(), before.players, shown, before.lineupNames);
  const merged = before && local ? mergeSquads(content(before), local, content(server)) : content(server);
  remember(userId, server, Boolean(shared));
  show(merged);
  await write(userId, server, merged);
}

async function push(): Promise<void> {
  if (!account) return;
  const { userId, pro } = account;
  const profile = useUIStore.getState().coachingProfile;
  if (synced?.userId !== userId) return load();
  const { squad, shown } = synced;
  await write(userId, squad, squadFromProfile(profile, pro, names(), squad.players, shown, squad.lineupNames));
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

/** Puts two other squads of the open Club squad on the pitch, after sending what is left of these. */
export function showLineups(pair: Shown) {
  clearTimeout(timer);
  void run(push);
  return run(async () => {
    if (!synced) return;
    try {
      localStorage.setItem(LINEUPS_STORAGE_KEY, JSON.stringify({ ...readPairs(), [synced.squad.id]: pair }));
    } catch { /* Private mode: the first two stay. */ }
    synced = null;
    await load();
  });
}

/** A new empty squad in the open Club squad; it goes to the away side, ready to be filled. */
export async function addLineup() {
  clearTimeout(timer);
  await run(push);
  let pair: Shown | undefined;
  await run(async () => {
    if (!synced) return;
    const { userId, squad } = synced;
    const server = await getMySquad(userId, squad.id);
    if (!server) return;
    const { id, version, players, ...fields } = server;
    const lineupNames = [...server.lineupNames, translate('club.lineupName', { number: server.lineupNames.length + 1 })];
    const next = await saveSquad(id, version, { ...fields, lineupNames }, players);
    if (next !== null) pair = [shownOf(server)[0], lineupNames.length];
  });
  if (pair) await showLineups(pair);
}

/** How many players saved lineup `lineup` of the open squad has. */
export const lineupSize = (lineup: number) => synced?.squad.players.filter((p) => p.lineup === lineup).length ?? 0;

/** Removes a saved lineup of the open Club squad, with its players. */
export function removeLineup(lineup: number) {
  clearTimeout(timer);
  void run(push);
  return run(async () => {
    if (!synced) return;
    const { userId, squad } = synced;
    const server = await getMySquad(userId, squad.id);
    // Somebody changed the list since it was shown here: the number may mean another squad now.
    if (!server || server.lineupNames.length <= 2 || server.lineupNames[lineup - 1] !== squad.lineupNames[lineup - 1]) return load();
    let version: number | null = server.version;
    for (const { players, ...fields } of withoutLineup(content(server), lineup)) {
      version = await saveSquad(server.id, version, fields, players);
      if (version === null) break; // Somebody else saved in between: show what there is.
    }
    try {
      if (version !== null) {
        localStorage.setItem(LINEUPS_STORAGE_KEY, JSON.stringify({ ...readPairs(), [server.id]: shownWithout(shownOf(server), lineup) }));
      }
      localStorage.removeItem(SQUAD_STORAGE_KEY);
    } catch { /* Private mode: the first two are shown. */ }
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
