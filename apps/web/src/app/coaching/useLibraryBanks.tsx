import { useTranslation, type ProjectItem } from '@tmc/ui';
import { inBank, shareSteps, type ShareStep } from '../../lib/banks';
import { answerProposal, copyProject, proposeProject } from '../../lib/club';
import { logger } from '../../lib/logger';
import type { Project } from '../../lib/supabase';
import { useBoardStore } from '../../store';
import { activeSquad, useClubStore } from '../../store/useClubStore';
import { useUIStore } from '../../store/useUIStore';
import { LibraryBanks } from './LibraryBanks';

/** What the library shows in a Team or a Club. Without one: nothing changes. */
export function useLibraryBanks(projects: Project[], items: ProjectItem[]) {
  const { t } = useTranslation();
  const { club, squads, picked, bank, proposals } = useClubStore();
  if (!club) return { header: undefined, items: undefined, actions: undefined };
  const squadId = activeSquad({ club, squads, picked })?.id ?? null;
  const shown = new Set(projects.filter((p) => inBank(p, bank, club, squadId)).map((p) => p.id));

  const run = async (step: ShareStep, id: string) => {
    try {
      if (step === 'toTeam') await copyProject(id, club.id, null);
      else if (step === 'toStaff') await copyProject(id, club.id, squadId);
      else if (step === 'toClub') await copyProject(id, club.id, null);
      else if (step === 'copyMine') await copyProject(id, null, null);
      else if (step === 'propose') await proposeProject(id, club.id);
      else await answerProposal(id, club.id, step === 'accept');
      useUIStore.getState().showToast(t(`club.done.${step}`));
      await Promise.all([useClubStore.getState().refresh(), useBoardStore.getState().fetchCloudProjects()]);
    } catch (error) {
      logger.error('[Club] Library step failed:', error);
      useUIStore.getState().showToast(t('club.failed'), 6000, 'info');
    }
  };

  return {
    header: <LibraryBanks />,
    // The coordinator's proposals wait at the top of the club's library.
    items: items
      .filter((item) => shown.has(item.id) || (bank === 'club' && club.role !== 'member' && proposals.includes(item.id)))
      .map((item) => proposals.includes(item.id) ? { ...item, name: `${t('club.proposed')} · ${item.name}` } : item),
    actions: (id: string) => {
      const project = projects.find((p) => p.id === id);
      if (!project) return [];
      return shareSteps(project, club, squadId, proposals.includes(id))
        .map((step) => ({ label: t(`club.step.${step}`), onClick: () => void run(step, id) }));
    },
  };
}
