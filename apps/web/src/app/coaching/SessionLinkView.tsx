/** "Link to the session", in the session panel: what the page shows, the address and switching it off. */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '@tmc/ui';
import { logger } from '../../lib/logger';
import { track, EVENTS } from '../../lib/analytics';
import {
  drillPages, findSessionLink, listSharedLinks, NO_OPTIONS, revokeSessionLink, sessionCopy, sessionUrl, shareSession,
  type SessionCopy, type SessionLink, type SessionOptions, type SessionSource,
} from '../../lib/sharedSessions';
import type { DrillPage } from '../../lib/drillPage';
import { ShowRenderer, type Show } from '../../stage/ShowRenderer';
import { StageSource, type StageAssets } from '../../stage/StageSource';
import { soft } from './planUi';

interface Props {
  /** The saved session the link belongs to; null while it is not saved yet. */
  projectId: string | null;
  title: string;
  source: SessionSource;
  signedIn: boolean;
  readOnly: boolean;
  onSignIn: () => void;
  onAllLinks: () => void;
}

const main = 'min-h-[52px] shrink-0 rounded-2xl bg-accent px-4 text-sm font-bold text-bg disabled:opacity-50';

/** The picture for link previews: the first drawing of the session. */
function picture(show: Show, assets: StageAssets): string | null {
  const renderer = new ShowRenderer(show, assets);
  const node = document.createElement('canvas');
  node.width = 1200;
  node.height = 630;
  renderer.resize(1200, 630, 1);
  const ctx = node.getContext('2d');
  if (!ctx) return null;
  renderer.draw(ctx, renderer.timeline.restAt(0), { flat: true, intro: false });
  return node.toDataURL('image/jpeg', 0.8).split(',')[1];
}

export function SessionLinkView({ projectId, title, source, signedIn, readOnly, onSignIn, onAllLinks }: Props) {
  const { t, language } = useTranslation();
  const [link, setLink] = useState<SessionLink | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [options, setOptions] = useState<SessionOptions>(NO_OPTIONS);
  const [pages, setPages] = useState<Record<string, DrillPage | null>>();
  const [count, setCount] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'failed' | 'limit'>();
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  const assets = useRef<StageAssets>(null);

  const countLinks = useCallback(() => void listSharedLinks().then(all => setCount(all.length)).catch(() => undefined), []);
  useEffect(() => {
    if (!signedIn || !projectId) return;
    let alive = true;
    setLoaded(false);
    void findSessionLink(projectId).then(found => {
      if (!alive) return;
      setLink(found);
      setOptions(found?.options ?? NO_OPTIONS);
      setLoaded(true);
    }).catch(reason => {
      logger.error('Session link error:', reason);
      if (alive) setError('failed');
    });
    countLinks();
    return () => { alive = false; };
  }, [signedIn, projectId, countLinks]);

  const codes = source.items.map(item => item.code).filter((code): code is string => Boolean(code)).join(',');
  useEffect(() => {
    let alive = true;
    setPages(undefined);
    void drillPages(codes ? codes.split(',') : [], language).then(found => { if (alive) setPages(found); });
    return () => { alive = false; };
  }, [codes, language]);

  const now = pages ? sessionCopy(source, options, pages) : undefined;
  const stale = Boolean(link && now && link.stamp !== now.stamp);
  const first = now?.items.find(item => item.show)?.show;
  const steps = useMemo(() => first?.steps, [first && JSON.stringify(first.steps)]); // eslint-disable-line react-hooks/exhaustive-deps

  const publish = async (copy: SessionCopy) => {
    if (!projectId) return;
    setBusy(true);
    setError(undefined);
    try {
      const show = copy.items.find(item => item.show)?.show;
      await document.fonts?.load('700 20px Inter', '0123').catch(() => undefined);
      const preview = show && assets.current ? picture({ ...show, mark: true }, assets.current) : null;
      const id = await shareSession(projectId, title, copy, preview);
      setLink({ id, options: copy.options, stamp: copy.stamp });
      countLinks();
      track(EVENTS.SHARE_LINK_MADE, { view: 'session' });
    } catch (reason) {
      logger.error('Session link error:', reason);
      setError(String((reason as { message?: string }).message).includes('share_limit') ? 'limit' : 'failed');
    } finally {
      setBusy(false);
    }
  };

  const toggle = (key: keyof SessionOptions) => {
    const next = { ...options, [key]: !options[key] };
    setOptions(next);
    // What is taken back leaves the page at once; what is added waits for "update".
    if (link && !next[key] && pages) void publish(sessionCopy(source, next, pages));
  };

  const copyLink = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(sessionUrl(link.id));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const revoke = async () => {
    if (!link) return;
    setBusy(true);
    setError(undefined);
    try {
      await revokeSessionLink(link.id);
      setLink(null);
      setAsking(false);
      setCopied(false);
      countLinks();
    } catch (reason) {
      logger.error('Session link revoke error:', reason);
      setError('failed');
    } finally {
      setBusy(false);
    }
  };

  const fromLibrary = source.items.filter(item => item.code).map(item => item.name);

  if (!signedIn) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4" data-testid="session-link">
        <p className="text-sm text-muted">{t('sessionLink.account')}</p>
        <button type="button" className={main} onClick={onSignIn}>{t('topbar.signIn')}</button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4" data-testid="session-link">
      <p className="text-sm text-muted">{t('sessionLink.lead')}</p>
      {!projectId && <p className="text-sm font-semibold" role="status">{t('sessionLink.notSaved')}</p>}
      {!source.items.length && <p className="text-sm font-semibold">{t('sessionLink.empty')}</p>}
      {link && <output data-testid="session-link-url" className="select-all break-all rounded-2xl border border-border bg-bg px-3 py-3 text-sm">{sessionUrl(link.id)}</output>}
      {link ? (
        <button type="button" data-testid="session-link-copy" className={main} onClick={() => void copyLink()}>
          {copied ? `✓ ${t('sharePost.linkCopied')}` : t('sharePost.linkCopy')}
        </button>
      ) : (
        <button type="button" data-testid="session-link-create" className={main}
          disabled={busy || readOnly || !loaded || !now || !source.items.length}
          onClick={() => now && void publish(now)}>{t('sharePost.linkCreate')}</button>
      )}
      {stale && !readOnly && (
        <div role="status" data-testid="session-link-stale" className="flex flex-col gap-2 rounded-2xl border border-accent/60 p-3">
          <p className="text-sm font-semibold">{t('sessionLink.stale')}</p>
          <button type="button" data-testid="session-link-update" className={`${soft} min-h-11`} disabled={busy}
            onClick={() => now && void publish(now)}>{t('sessionLink.update')}</button>
        </div>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-red-400">{t(error === 'limit' ? 'sharePost.linkLimit' : 'sessionLink.failed')}</p>}
      <div className="flex flex-col border-t border-border pt-2">
        <h3 className="py-1 text-sm font-bold">{t('sessionLink.showAlso')}</h3>
        {(['place', 'notes', 'names'] as const).map(key => (
          <button key={key} type="button" role="switch" aria-checked={options[key]} data-testid={`session-link-${key}`}
            disabled={busy || readOnly || (Boolean(projectId) && !loaded)} onClick={() => toggle(key)}
            className="flex min-h-14 items-center gap-3 text-left disabled:opacity-60">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{t(`sessionLink.${key}`)}</span>
              <span className="block text-xs text-muted">{t(`sessionLink.${key}Hint`)}</span>
            </span>
            <span aria-hidden="true" className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 ${options[key] ? 'justify-end bg-accent' : 'bg-surface2'}`}>
              <span className="h-5 w-5 rounded-full bg-white shadow" />
            </span>
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">
        {t('sessionLink.never')}{fromLibrary.length > 0 && ` ${t('sessionLink.library', { names: fromLibrary.join(', ') })}`}
      </p>
      {asking ? (
        <div role="alertdialog" aria-label={t('sharedLinks.off')} className="mt-auto flex flex-col gap-2 rounded-2xl border border-border p-3">
          <p className="text-sm">{t('sessionLink.offAsk')}</p>
          <div className="flex gap-2">
            <button type="button" className={`${soft} min-h-11 flex-1`} disabled={busy} onClick={() => setAsking(false)}>{t('sharedLinks.cancel')}</button>
            <button type="button" data-testid="session-link-off-confirm" className={`${soft} min-h-11 flex-1 text-red-400`} disabled={busy} onClick={() => void revoke()}>{t('sharedLinks.off')}</button>
          </div>
        </div>
      ) : (
        <div className="mt-auto flex gap-2">
          <button type="button" className={`${soft} min-h-11 flex-1`} onClick={onAllLinks}>
            {t('sharedLinks.all')}{count ? ` (${count})` : ''}
          </button>
          {link && !readOnly && <button type="button" data-testid="session-link-off" className={`${soft} min-h-11 flex-1 text-red-400`} onClick={() => setAsking(true)}>{t('sharedLinks.off')}</button>}
        </div>
      )}
      {steps && first && <StageSource ref={assets} steps={steps} pitchConfig={first.pitchConfig} pitchSettings={first.pitchSettings} captionStyle={first.captionStyle} />}
    </div>
  );
}
