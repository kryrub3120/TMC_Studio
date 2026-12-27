import { activeSquad, useClubStore } from '../store/useClubStore';
import { addLineup, showLineups } from '../store/squadSync';

/** For a Club squad: every saved squad, the two on the pitch and how to add one. */
export function useLineups() {
  const lineups = useClubStore((s) => (s.club?.staffOnly && s.club.active && activeSquad(s) ? s.lineups : null));
  return lineups ? { ...lineups, onShow: (pair: [number, number]) => void showLineups(pair), onAdd: () => void addLineup() } : undefined;
}
