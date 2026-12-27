import { activeSquad, useClubStore } from '../store/useClubStore';
import { useTranslation } from '@tmc/ui';
import { useUIStore } from '../store/useUIStore';
import { addLineup, lineupSize, removeLineup, showLineups } from '../store/squadSync';

/** For a Club squad: every saved squad, the two on the pitch and how to add or remove one. */
export function useLineups() {
  const lineups = useClubStore((s) => (s.club?.staffOnly && s.club.active && activeSquad(s) ? s.lineups : null));
  const { t } = useTranslation();
  const confirmRemove = (lineup: number) => {
    const { showConfirmModal, closeConfirmModal } = useUIStore.getState();
    showConfirmModal({
      title: t('club.removeLineupTitle', { name: lineups?.names[lineup - 1] ?? '' }),
      description: t('club.removeLineupText', { count: lineupSize(lineup) }),
      confirmLabel: t('club.removeLineup'),
      cancelLabel: t('confirm.cancel'),
      danger: true,
      onConfirm: () => {
        closeConfirmModal();
        void removeLineup(lineup);
      },
    });
  };
  return lineups ? { ...lineups, onShow: (pair: [number, number]) => void showLineups(pair), onAdd: () => void addLineup(), onRemove: confirmRemove } : undefined;
}
