/**
 * What this browser keeps about an account (the team in the coaching profile,
 * unsent squad and plan changes) belongs to that account only. When it leaves,
 * the data is put aside under its id and comes back when it signs in again.
 * A guest's own work has no owner, so it moves into the account that signs in.
 */
import { DEFAULT_COACHING_PROFILE, type CoachingProfile } from '@tmc/core';
import { logger } from '../lib/logger';
import { clearPendingPreferences, useUIStore } from './useUIStore';
import { SQUAD_STORAGE_KEY, recordGuestWork, syncSquad, withoutSquadChange } from './squadSync';
import type { useSharedPlanStore } from './sharedPlan';

/** Whose team is in the coaching profile now; none for a guest. */
export const OWNER_KEY = 'tmc-studio-owner';
/** Who was last signed in over the board on screen. A sign-out by button clears both. */
export const BOARD_OWNER_KEY = 'tmc-studio-board-owner';
/** The Supabase session, see lib/supabase.ts. */
const SESSION_KEY = 'tmc-auth-token';

interface Parked {
  profile: CoachingProfile;
  squad: string | null;
  plan?: ReturnType<typeof useSharedPlanStore.getState>;
}

const parkedKey = (userId: string) => `tmc-studio-left:${userId}`;

function readParked(userId: string): Parked | null {
  try {
    return JSON.parse(localStorage.getItem(parkedKey(userId)) ?? 'null') as Parked | null;
  } catch {
    return null;
  }
}

const byId = <T extends { id: string }>(own: T[] = [], guest: T[] = []) =>
  [...own, ...guest.filter((item) => !own.some((other) => other.id === item.id))];

/** The account's own team, plus what was added here while signed out. */
function withGuestWork(own: CoachingProfile, guest: CoachingProfile): CoachingProfile {
  const filled = Object.fromEntries(Object.entries(own).filter(([, value]) => value !== '' && value !== undefined));
  return {
    ...guest,
    ...filled,
    staff: byId(own.staff, guest.staff),
    squad: byId(own.squad, guest.squad),
    positionGroups: byId(own.positionGroups, guest.positionGroups),
  } as CoachingProfile;
}

/** Whose team this tab holds; another tab may have changed the note in storage. */
let inTab: string | null = null;

/** The squad record on this device, if it is that account's. */
function squadRecord(userId: string): string | null {
  const record = localStorage.getItem(SQUAD_STORAGE_KEY);
  try {
    return (JSON.parse(record ?? 'null') as { userId?: string } | null)?.userId === userId ? record : null;
  } catch {
    return null;
  }
}

/**
 * Call on every change of the signed-in account, before anything of the new one
 * is loaded. `userId` is null when nobody is signed in.
 */
export function changeAccount(userId: string | null, keepSession = true): void {
  try {
    // A session that could not be renewed offline is still there: the coach has not left.
    if (!userId && keepSession && localStorage.getItem(SESSION_KEY)) return;
    const owner = inTab ?? localStorage.getItem(OWNER_KEY);
    const boardOwner = localStorage.getItem(BOARD_OWNER_KEY);
    const leaving = owner && owner !== userId ? owner : null;
    const otherBoard = Boolean(userId && boardOwner && boardOwner !== userId);
    const arriving = userId && owner !== userId ? readParked(userId) : null;

    if (leaving) {
      const parked: Parked = {
        profile: useUIStore.getState().coachingProfile,
        // Another tab may have put the record aside already.
        squad: squadRecord(leaving) ?? readParked(leaving)?.squad ?? null,
      };
      localStorage.setItem(parkedKey(leaving), JSON.stringify(parked));
      // First stop the sync, so it never takes the emptied profile for the coach's change.
      void syncSquad(null);
      clearPendingPreferences();
      if (squadRecord(leaving)) localStorage.removeItem(SQUAD_STORAGE_KEY);
      withoutSquadChange(() => useUIStore.setState({ coachingProfile: DEFAULT_COACHING_PROFILE }));
    }

    if (arriving) {
      withoutSquadChange(() => useUIStore.setState({
        coachingProfile: withGuestWork(arriving.profile, useUIStore.getState().coachingProfile),
      }));
      if (arriving.squad) localStorage.setItem(SQUAD_STORAGE_KEY, arriving.squad);
      // What was added here as a guest is an unsent change of the account's own team.
      recordGuestWork(userId!);
      localStorage.removeItem(parkedKey(userId!));
    }

    inTab = userId;
    if (userId) {
      localStorage.setItem(OWNER_KEY, userId);
      localStorage.setItem(BOARD_OWNER_KEY, userId);
    } else {
      localStorage.removeItem(OWNER_KEY);
    }

    if (leaving || otherBoard || arriving) void swapWork(leaving, otherBoard, userId, arriving);
  } catch (error) {
    logger.error('[Account] Could not separate the account data:', error);
  }
}

/** The board, the project list and the unsent plans; loaded late, the board store imports the auth store. */
async function swapWork(leaving: string | null, otherBoard: boolean, userId: string | null, arriving: Parked | null) {
  const [{ useBoardStore }, plans] = await Promise.all([import('./index'), import('./sharedPlan')]);
  if (leaving || otherBoard) useBoardStore.setState({ cloudProjects: [], cloudFolders: [] });
  if (otherBoard) {
    const board = useBoardStore.getState();
    board.clearAutoSaveTimer();
    board.newDocument();
    localStorage.removeItem('tmc-studio-board');
  }
  if (leaving) {
    const plan = plans.useSharedPlanStore.getState();
    const parked = readParked(leaving);
    if (parked && plan.userId === leaving) {
      localStorage.setItem(parkedKey(leaving), JSON.stringify({ ...parked, plan }));
    }
    plans.claimSharedPlan('');
  }
  if (arriving?.plan && userId) plans.useSharedPlanStore.setState(arriving.plan, true);
}

/** Once at start: browsers from before the owner was noted, and sessions that ended while closed. */
export function checkAccountData(userId: string | null): void {
  try {
    if (!localStorage.getItem(OWNER_KEY)) {
      const saved = JSON.parse(localStorage.getItem(SQUAD_STORAGE_KEY) ?? 'null') as { userId?: string } | null;
      const known = saved?.userId ?? userId;
      if (known) localStorage.setItem(OWNER_KEY, known);
    }
  } catch { /* A broken entry names nobody. */ }
  if (userId) changeAccount(userId);
  else changeAccount(null);
}
