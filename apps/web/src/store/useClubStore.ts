/** The club I belong to, the squads I work with and the one that is open. */
import { create } from 'zustand';
import { getClubPeople, getMyClub, getProposals, getSquads, type Club, type SquadInfo } from '../lib/club';
import type { Bank } from '../lib/banks';

export const ACTIVE_SQUAD_KEY = 'tmc-studio-active-squad';

interface ClubState {
  club: Club | null;
  squads: SquadInfo[];
  people: Record<string, string>;
  /** The squad chosen on this device; null until one is picked. */
  picked: string | null;
  /** Saved squads of the open squad and the two that are on the pitch. */
  lineups: { names: string[]; shown: [number, number] } | null;
  /** The library shown. */
  bank: Bank;
  /** Projects waiting for the coordinator. */
  proposals: string[];
  showBank: (bank: Bank) => void;
  refresh: () => Promise<void>;
  pick: (squadId: string) => void;
  clear: () => void;
}

const read = () => {
  try {
    return localStorage.getItem(ACTIVE_SQUAD_KEY);
  } catch {
    return null;
  }
};

export const useClubStore = create<ClubState>((set) => ({
  club: null,
  squads: [],
  people: {},
  picked: read(),
  bank: 'mine',
  lineups: null,
  proposals: [],
  showBank: (bank) => set({ bank }),
  refresh: async () => {
    const club = await getMyClub();
    if (!club) {
      set({ club: null, squads: [], people: {}, proposals: [], bank: 'mine' });
      return;
    }
    const [squads, people, proposals] = await Promise.all([getSquads(), getClubPeople(club.id), getProposals()]);
    // Only the squads I work with: a coordinator sees all, a coach their own staffs.
    set({ club, squads, people, proposals });
  },
  pick: (squadId) => {
    try {
      localStorage.setItem(ACTIVE_SQUAD_KEY, squadId);
    } catch { /* Private mode: kept in memory. */ }
    set({ picked: squadId });
  },
  clear: () => set({ club: null, squads: [], people: {}, proposals: [], bank: 'mine', lineups: null }),
}));

/**
 * The club squad the app works in: the picked one, else the first. Null for a
 * coach without a club squad, who keeps their own squad and private sessions.
 */
export function activeSquad(state: Pick<ClubState, 'club' | 'squads' | 'picked'> = useClubStore.getState()): SquadInfo | null {
  const { club, squads, picked } = state;
  if (!club) return null;
  const shared = squads.filter((s) => s.organizationId === club.id);
  return shared.find((s) => s.id === picked) ?? shared[0] ?? null;
}
