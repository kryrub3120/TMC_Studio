/** The club I belong to, the squads I work with and the one that is open. */
import { create } from 'zustand';
import { getClubPeople, getMyClub, getSquads, type Club, type SquadInfo } from '../lib/club';

export const ACTIVE_SQUAD_KEY = 'tmc-studio-active-squad';

interface ClubState {
  club: Club | null;
  squads: SquadInfo[];
  people: Record<string, string>;
  /** The squad chosen on this device; null until one is picked. */
  picked: string | null;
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
  refresh: async () => {
    const club = await getMyClub();
    if (!club) {
      set({ club: null, squads: [], people: {} });
      return;
    }
    const [squads, people] = await Promise.all([getSquads(), getClubPeople(club.id)]);
    // Only the squads I work with: a coordinator sees all, a coach their own staffs.
    set({ club, squads: squads.filter((s) => s.organizationId === club.id || s.organizationId === null), people });
  },
  pick: (squadId) => {
    try {
      localStorage.setItem(ACTIVE_SQUAD_KEY, squadId);
    } catch { /* Private mode: kept in memory. */ }
    set({ picked: squadId });
  },
  clear: () => set({ club: null, squads: [], people: {} }),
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
