import { useTranslation } from '@tmc/ui';
import { takeEditing } from '../../lib/club';
import { deviceId } from '../../lib/sharedProject';
import { useBoardStore } from '../../store';
import { useClubStore } from '../../store/useClubStore';
import { useLiveStore } from '../../store/useLiveStore';

const swallow = (event: React.SyntheticEvent) => event.stopPropagation();

/** Over the pitch while somebody else draws: I see it live and can take over. */
export function WatchOverlay() {
  const { t } = useTranslation();
  const projectId = useBoardStore((s) => s.cloudProjectId);
  const watching = useLiveStore((s) => s.watching);
  const name = useClubStore((s) => (watching?.userId ? s.people[watching.userId] : undefined));
  if (!watching || watching.projectId !== projectId) return null;

  const takeOver = async () => {
    await useBoardStore.getState().refreshFromCloud();
    await takeEditing(watching.projectId, deviceId(), true);
    useLiveStore.getState().draw();
  };

  return (
    <div data-touch-layer className="absolute inset-0 z-30 cursor-default"
      onPointerDown={swallow} onPointerMove={swallow} onPointerUp={swallow} onClick={swallow} onDoubleClick={swallow}>
      <div role="status" className="absolute left-1/2 top-3 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-3 py-2 text-sm text-text shadow-lg">
        <span>{name ? t('club.watching', { name }) : t('club.watchingUnknown')}</span>
        <button type="button" onClick={() => void takeOver()} className="rounded-xl bg-accent px-3 py-1.5 font-semibold text-bg">
          {t('club.takeOver')}
        </button>
      </div>
    </div>
  );
}
