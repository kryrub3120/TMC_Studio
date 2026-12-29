/**
 * Keeps the coach's saved team (players, staff without an account, position
 * groups, usual place and time) in the `squads` tables. The app goes on reading
 * the coaching profile; this loads it at sign-in and writes changes back.
 *
 * What the cloud last had is kept on the device, so changes made offline or on
 * another device are merged, never overwritten.
 *
 * Unsent changes are saved explicitly in the device record, per squad and per
 * tab. A profile loaded by the app (settings, another tab) is never taken for
 * an unsent change, and each tab removes only its own entry.
 */
import { translate } from '@tmc/ui';
import { createMySquad, getMySquad, saveSquad } from '../lib/supabase';
import { logger } from '../lib/logger';
import {
  mergeAll, mergeSquads, profileWithSquad, same, shownWithout, squadFromProfile, withoutLineup,
  type CloudSquad, type DefaultNames, type Shown, type SquadContent,
} from '../lib/squadData';
import type { CoachingProfile } from '@tmc/core';
import { useUIStore, setCloudProfileFilter } from './useUIStore';
import { activeSquad, useClubStore } from './useClubStore';

export const SQUAD_STORAGE_KEY = 'tmc-studio-squad';

/** Unsent work on one squad: the cloud state it was made on and the wanted state. */
interface PendingEntry {
  base: SquadContent;
  local: SquadContent;
}

/** Pending entries by squad id, then by tab id. */
type PendingMap = Record<string, Record<string, PendingEntry>>;

interface Synced {
  userId: string;
  squad: CloudSquad;
  shown?: Shown;
  /** Saved from a club squad, not the coach's own. */
  club?: boolean;
  /** Unsent changes, by squad id and tab id. */
  pending?: PendingMap;
}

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

const TAB_ID = typeof crypto !== 'undefined' && 'randomUUID' in crypto
  ? crypto.randomUUID()
  : `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;

let account: { userId: string; pro: boolean } | null = null;
let lastPro = true;
let synced: Synced | null = null;
/** This tab's entries, also kept in memory for private mode. */
const ownPending = new Map<string, PendingEntry>();
let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();
/** The squad whose data is in this tab's coaching profile; null for a loaded copy. */
let profileSquadId: string | null = null;
/** Updates made by the app itself, not by the coach. */
let muted = 0;
/** False when the browser refused the last write of the record. */
let written = true;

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

/** The app changing the profile (loading settings, another tab) is not a coach edit. */
export function withoutSquadChange(fn: () => void, keepSource = false): void {
  muted += 1;
  if (!keepSource) profileSquadId = null;
  try {
    fn();
  } finally {
    muted -= 1;
  }
}

/**
 * Unsent entries of this squad, by tab. The record is the truth, also about this
 * tab's entry: another tab may have sent it, or a part of it. Memory counts only
 * when the browser would not write the record.
 */
function readPending(userId: string, squadId: string): Record<string, PendingEntry> {
  const own = ownPending.get(squadId);
  const record = stored(userId);
  const disk = record?.pending?.[squadId] ?? {};
  if (!record || !written) return own ? { ...disk, [TAB_ID]: own } : { ...disk };
  if (disk[TAB_ID]) ownPending.set(squadId, disk[TAB_ID]);
  else ownPending.delete(squadId);
  return { ...disk };
}

function ownEntry(userId: string, squadId: string): PendingEntry | undefined {
  return readPending(userId, squadId)[TAB_ID];
}

function writeDisk(userId: string, squad: CloudSquad, shown: Shown, club: boolean, pending: PendingMap) {
  for (const [id, entries] of Object.entries(pending)) {
    if (!Object.keys(entries).length) delete pending[id];
  }
  const hasPending = Object.keys(pending).length > 0;
  synced = { userId, squad, shown, club };
  useClubStore.setState({ lineups: { names: squad.lineupNames, shown } });
  try {
    const record: Synced = { userId, squad, shown, club, ...(hasPending ? { pending } : {}) };
    localStorage.setItem(SQUAD_STORAGE_KEY, JSON.stringify(record));
    written = true;
  } catch {
    written = false; // Private mode: kept in memory.
  }
}

/** Changes only this tab's pending entry and leaves every other tab's entry in the record. */
function changePending(
  userId: string, squad: CloudSquad, shown: Shown, club: boolean,
  change: (pending: PendingMap) => void,
) {
  const disk = stored(userId);
  const pending: PendingMap = disk?.pending ? structuredClone(disk.pending) : {};
  change(pending);
  writeDisk(userId, squad, shown, club, pending);
}

function setOwnPending(userId: string, squad: CloudSquad, shown: Shown, club: boolean, base: SquadContent, local: SquadContent) {
  const entry: PendingEntry = { base, local };
  ownPending.set(squad.id, entry);
  changePending(userId, squad, shown, club, (pending) => {
    pending[squad.id] = { ...(pending[squad.id] ?? {}), [TAB_ID]: entry };
  });
}

function clearOwnPending(userId: string, squad: CloudSquad, shown: Shown, club: boolean) {
  if (ownPending.delete(squad.id)) {
    changePending(userId, squad, shown, club, (pending) => {
      const entries = pending[squad.id];
      if (entries) delete entries[TAB_ID];
    });
  } else {
    const disk = stored(userId)?.pending?.[squad.id]?.[TAB_ID];
    if (disk) changePending(userId, squad, shown, club, (pending) => {
      const entries = pending[squad.id];
      if (entries) delete entries[TAB_ID];
    });
  }
}

/** Remembers the base squad of this tab without touching pending entries of any tab. */
function remember(userId: string, squad: CloudSquad, club = synced?.userId === userId && synced.squad.id === squad.id ? synced.club === true : false) {
  const shown = shownOf(squad);
  const disk = stored(userId);
  const pending: PendingMap = disk?.pending ? structuredClone(disk.pending) : {};
  writeDisk(userId, squad, shown, club, pending);
}

/** Removes the entries just saved; a newer edit keeps its text but gets the saved state as its base. */
function settleAfterSave(userId: string, saved: CloudSquad, applied: Record<string, PendingEntry>, club: boolean) {
  const disk = stored(userId);
  const pending: PendingMap = disk?.pending ? structuredClone(disk.pending) : {};
  const entries = pending[saved.id];
  if (entries) {
    for (const [tabId, sent] of Object.entries(applied)) {
      const current = entries[tabId];
      if (!current) continue;
      if (same(current.base, sent.base) && same(current.local, sent.local)) {
        delete entries[tabId];
        if (tabId === TAB_ID) ownPending.delete(saved.id);
      } else {
        // Edited while saving: what was sent is no longer a change of that tab.
        const newer: PendingEntry = { base: mergeSquads(sent.base, sent.local, current.base), local: current.local };
        entries[tabId] = newer;
        if (tabId === TAB_ID) ownPending.set(saved.id, newer);
      }
    }
  }
  writeDisk(userId, saved, shownOf(saved), club, pending);
}

/**
 * Shows the squad with everything unsent on this device. This tab's change is
 * then counted from what the screen has without it, so that work of others that
 * is on the screen is never taken for this coach's own.
 */
function present(userId: string, squad: CloudSquad) {
  const entries = readPending(userId, squad.id);
  const { [TAB_ID]: own, ...others } = entries;
  const base = mergeAll(content(squad), Object.values(others));
  if (!own) {
    show(base);
    return;
  }
  const local = mergeAll(content(squad), Object.values(entries));
  const club = synced?.club === true;
  if (same(local, base)) clearOwnPending(userId, squad, shownOf(squad), club);
  else setOwnPending(userId, squad, shownOf(squad), club, base, local);
  show(local);
}

/** Shows the merged team in the app without sending the whole profile anywhere. */
function show(squad: SquadContent) {
  const profile = useUIStore.getState().coachingProfile;
  const next = profileWithSquad(profile, squad, synced?.shown);
  profileSquadId = synced?.squad.id ?? null;
  if (same(next, profile)) return;
  muted += 1;
  try {
    useUIStore.setState({ coachingProfile: next });
  } finally {
    muted -= 1;
  }
}

/** Writes `wanted`; when somebody else saved in between, merges with them first. */
async function write(
  userId: string, base: CloudSquad, wanted: SquadContent,
  applied: Record<string, PendingEntry>,
): Promise<void> {
  if (!Object.keys(applied).length) return;
  if (same(wanted, content(base))) {
    settleAfterSave(userId, base, applied, synced?.club === true);
    present(userId, base);
    return;
  }
  const { players, ...fields } = wanted;
  const version = await saveSquad(base.id, base.version, fields, players);
  if (account?.userId !== userId || synced?.squad.id !== base.id) return; // Signed out or switched while saving.
  if (version !== null) {
    const saved = { ...wanted, id: base.id, version };
    settleAfterSave(userId, saved, applied, synced?.club === true);
    present(userId, saved);
    return;
  }
  const server = await getMySquad(userId, base.id);
  if (!server || account?.userId !== userId || synced?.squad.id !== base.id) return;
  const merged = mergeAll(content(server), Object.values(applied));
  const { players: rows, ...rest } = merged;
  const next = same(merged, content(server)) ? server.version : await saveSquad(server.id, server.version, rest, rows);
  if (next === null || account?.userId !== userId || synced?.squad.id !== base.id) return; // A third write in between: the next change tries again.
  const saved = { ...merged, id: server.id, version: next };
  settleAfterSave(userId, saved, applied, synced?.club === true);
  present(userId, saved);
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
      const clubId = kept.squad.id;
      const pending: PendingMap = kept.pending ? structuredClone(kept.pending) : {};
      delete pending[clubId];
      ownPending.delete(clubId);
      try {
        if (Object.keys(pending).length) {
          // Changes of another squad (e.g. the private team) stay on the device.
          const rest = { ...kept, pending };
          localStorage.setItem(SQUAD_STORAGE_KEY, JSON.stringify(rest));
        } else {
          localStorage.removeItem(SQUAD_STORAGE_KEY);
        }
      } catch { /* Private mode: kept in memory. */ }
      synced = null;
      profileSquadId = null;
      const { teamName: _teamName, lineupNames: _lineupNames, ...rest } = useUIStore.getState().coachingProfile;
      withoutSquadChange(() => useUIStore.setState({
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
      }));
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
    const entry: PendingEntry = { base: content(created), local: wanted };
    ownPending.set(created.id, entry);
    await write(userId, created, wanted, { [TAB_ID]: entry });
    show(wanted);
    askAboutOtherTeams();
    return;
  }
  // Unsent changes are read only after the server answered, so an edit made during the call is kept.
  remember(userId, server, Boolean(shared));
  present(userId, server);
  const entries = readPending(userId, server.id);
  if (!Object.keys(entries).length) return;
  await write(userId, server, mergeAll(content(server), Object.values(entries)), entries);
}

async function push(): Promise<void> {
  if (!account) return;
  const { userId } = account;
  if (synced?.userId !== userId) return load();
  const { squad } = synced;
  // Only a change of the squad this tab is showing goes to that squad.
  if (profileSquadId !== squad.id) return;
  // Everything unsent on this device goes together: this tab may have removed what another has not sent yet.
  const entries = readPending(userId, squad.id);
  if (!entries[TAB_ID]) return;
  const wanted = mergeAll(content(squad), Object.values(entries));
  // Nothing to change in what this tab last read, but the cloud may have moved on (another tab sent it): look first.
  if (same(wanted, content(squad))) return load();
  await write(userId, squad, wanted, entries);
}

function recordChange(profile: CoachingProfile, previousProfile: CoachingProfile): void {
  if (!account || !synced || synced.userId !== account.userId) return;
  if (profileSquadId !== synced.squad.id) return;
  const { userId, pro } = account;
  const { squad, shown, club } = synced;
  const existing = ownEntry(userId, squad.id);
  // The base is what this tab had on screen before the coach's edit.
  const base = existing ? existing.base
    : squadFromProfile(previousProfile, pro, names(), squad.players, shown, squad.lineupNames);
  const wanted = squadFromProfile(profile, pro, names(), squad.players, shown, squad.lineupNames);
  const side = shownOf(squad);
  // Going back to the start is kept as an entry too: the earlier edit may be on its way to the cloud.
  if (!existing && same(wanted, base)) return;
  // The newest state of this tab replaces its older unsent state.
  setOwnPending(userId, squad, side, club === true, base, wanted);
  clearTimeout(timer);
  timer = setTimeout(() => void run(push), 800);
}

function run(task: () => Promise<void>) {
  // A failure keeps the change in the record; the next one, or the next sign-in, sends it.
  queue = queue.then(task).catch((error) => logger.warn('[Squad] Sync failed:', error));
  return queue;
}

useUIStore.subscribe((state, previous) => {
  if (!account || muted || state.coachingProfile === previous.coachingProfile) return;
  recordChange(state.coachingProfile, previous.coachingProfile);
});

/** Club team data does not belong in the account's settings copy. */
function profileForCloud(profile: CoachingProfile): CoachingProfile {
  if (!synced?.club || !account || synced.userId !== account.userId) return profile;
  const {
    teamName: _teamName, lineupNames: _lineupNames, staff: _staff, squad: _squad,
    positionGroups: _groups, sessionDefaults, ...rest
  } = profile;
  return {
    ...rest,
    staff: [],
    squad: [],
    positionGroups: [],
    sessionDefaults: {
      dateOffsetDays: 1,
      nameTemplate: '',
      ...sessionDefaults,
      venue: '',
      startTime: '',
      microcycleDay: '',
    },
  };
}

setCloudProfileFilter(profileForCloud);

/** Work done as a guest joins the account's team as its explicit unsent change (never a club's). */
export function recordGuestWork(userId: string): void {
  const record = stored(userId);
  if (!record || record.club === true) return;
  const profile = useUIStore.getState().coachingProfile;
  const base = content(record.squad);
  const wanted = squadFromProfile(profile, lastPro, names(), record.squad.players, record.shown, record.squad.lineupNames);
  if (same(wanted, base)) return;
  setOwnPending(userId, record.squad, shownOf(record.squad), false, base, wanted);
}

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
    profileSquadId = null;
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
    profileSquadId = null;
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
    profileSquadId = null;
    await load();
  });
}

/** Called once the account's preferences are loaded; null when nobody is signed in. */
export function syncSquad(user: { userId: string; pro: boolean } | null) {
  if (!user) {
    account = null;
    synced = null;
    profileSquadId = null;
    clearTimeout(timer);
    return queue;
  }
  lastPro = user.pro;
  const sameUser = account?.userId === user.userId;
  account = user;
  if (!sameUser || !synced || !profileSquadId) {
    const record = stored(user.userId);
    if (record) {
      synced = { userId: user.userId, squad: record.squad, shown: record.shown, club: record.club };
      // The tab's profile may still belong to another squad: show the remembered
      // one (with its unsent changes) before accepting any edit.
      present(user.userId, record.squad);
    } else if (!sameUser) {
      synced = null;
      profileSquadId = null;
    }
  }
  return run(load);
}
