import { useEffect, useState } from 'react';
import { PRIMARY, QUIET, useTranslation } from '@tmc/ui';

const isTauri =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

type Phase = 'hidden' | 'available' | 'downloading' | 'error';

/**
 * In-app auto-update prompt. Active only in the Tauri desktop build.
 * On startup it checks GitHub Releases (latest.json) for a newer version and,
 * if found, shows a popup. The user installs with one click; the app then
 * downloads, applies the update and relaunches.
 */
export function UpdatePrompt() {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>('hidden');
  const [version, setVersion] = useState<string | null>(null);
  const [pct, setPct] = useState(0);
  // The Tauri Update object (typed at runtime; package present only in desktop build).
  // Tauri Update object (typed loosely; only present in the desktop build).
  const [update, setUpdate] = useState<any>(null);

  useEffect(() => {
    if (!isTauri) return;
    let cancelled = false;
    (async () => {
      try {
        const { check } = await import('@tauri-apps/plugin-updater');
        const found: any = await check();
        if (found && !cancelled) {
          setUpdate(found);
          setVersion(found.version);
          setPhase('available');
        }
      } catch {
        // No update server reachable / not a desktop build — stay hidden.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const install = async () => {
    if (!update) return;
    setPhase('downloading');
    try {
      let total = 0;
      let received = 0;
      await update.downloadAndInstall((e: UpdateEvent) => {
        if (e.event === 'Started') total = e.data?.contentLength ?? 0;
        else if (e.event === 'Progress') {
          received += e.data?.chunkLength ?? 0;
          if (total) setPct(Math.min(100, Math.round((received / total) * 100)));
        } else if (e.event === 'Finished') setPct(100);
      });
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch {
      setPhase('error');
    }
  };

  if (phase === 'hidden') return null;

  const failed = phase === 'error';
  return (
    <div
      role="dialog"
      aria-labelledby="update-title"
      className="fixed bottom-5 right-5 z-[9999] flex w-[400px] max-w-[calc(100vw-2.5rem)] flex-col gap-4 rounded-[20px] border border-border bg-surface p-5 text-text shadow-2xl"
      style={{ animation: 'tmc-up-rise .35s cubic-bezier(.22,.61,.36,1) both' }}
    >
      <style>{`@keyframes tmc-up-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div className="space-y-1" aria-live="polite">
        <p id="update-title" className="text-lg font-bold">{t(failed ? 'update.failedTitle' : 'update.title', { version: version ?? '' })}</p>
        <p className="text-[15px] leading-[22px] text-muted">
          {phase === 'downloading' ? t('update.downloading', { percent: pct }) : t(failed ? 'update.failedText' : 'update.text')}
        </p>
      </div>
      {phase === 'downloading' ? (
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface2">
          <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
      ) : (
        <div className="flex gap-3">
          <button type="button" onClick={() => setPhase('hidden')} className={QUIET}>{t('update.later')}</button>
          <button type="button" onClick={install} className={PRIMARY}>{t(failed ? 'update.retry' : 'update.install')}</button>
        </div>
      )}
    </div>
  );
}

type UpdateEvent =
  | { event: 'Started'; data?: { contentLength?: number } }
  | { event: 'Progress'; data?: { chunkLength?: number } }
  | { event: 'Finished'; data?: undefined };

export default UpdatePrompt;
