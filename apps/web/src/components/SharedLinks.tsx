/**
 * The owner's working links: copy, open or turn off. Used in the account panel
 * and in the column of "Share". A link has no end date; turning it off is final.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDialog, useTranslation } from '@tmc/ui';
import { SHARE_LIMITS, shareUrl } from '../lib/sharedAnimations';
import { linkPreview, listSharedLinks, revokeLink, sessionUrl, type OwnLink } from '../lib/sharedSessions';
import { logger } from '../lib/logger';
import './sharedLinks.css';

const PAGE = 20;
/** Above this a paid account is told where its limit is. */
const PAID_WARNING = 450;
const addressOf = (link: OwnLink) => link.kind === 'session' ? sessionUrl(link.id) : shareUrl(link.id);

interface SharedLinksProps {
  paid: boolean;
  onUpgrade: () => void;
  /** "Share this board" on the empty list. */
  onShare: () => void;
  onRevoked?: (id: string) => void;
}

function Preview({ link }: { link: OwnLink }) {
  const [picture, setPicture] = useState<string | null>(null);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let alive = true;
    const load = () => void linkPreview(link)
      .then((data) => { if (alive) setPicture(data); })
      .catch((error) => logger.error('Share preview error:', error));
    // Each picture is large: only the rows that are looked at fetch theirs.
    if (typeof IntersectionObserver === 'undefined') { load(); return () => { alive = false; }; }
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      seen.disconnect();
      load();
    });
    if (box.current) seen.observe(box.current);
    return () => { alive = false; seen.disconnect(); };
    // A row keeps its link: the id is enough to say it changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [link.id]);
  return (
    <span className="tmc-links-picture" ref={box} aria-hidden="true">
      {picture && <img alt="" src={`data:image/jpeg;base64,${picture}`} />}
    </span>
  );
}

function Confirm({ link, onCancel, onDone }: { link: OwnLink; onCancel: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const [state, setState] = useState<'ask' | 'busy' | 'failed'>('ask');
  const dialog = useDialog(true, state === 'busy' ? undefined : onCancel);
  const turnOff = async () => {
    setState('busy');
    try {
      await revokeLink(link);
      onDone();
    } catch (error) {
      logger.error('Share link revoke error:', error);
      setState('failed');
    }
  };
  return createPortal(
    <div className="tmc-links-ask" data-touch-layer="" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="tmc-links-ask-title" tabIndex={-1} ref={dialog} data-testid="links-confirm">
        <h3 id="tmc-links-ask-title">{t('sharedLinks.askTitle', { title: link.title })}</h3>
        <p>{t('sharedLinks.askText')}</p>
        {state === 'failed' && <p role="alert" className="tmc-links-error">{t('sharedLinks.offFailed')}</p>}
        <div>
          <button type="button" className="tmc-links-btn" data-testid="links-cancel" disabled={state === 'busy'} onClick={onCancel}>{t('sharedLinks.cancel')}</button>
          <button type="button" className="tmc-links-btn tmc-links-danger" data-testid="links-confirm-off" disabled={state === 'busy'} onClick={() => void turnOff()}>
            {t(state === 'failed' ? 'sharedLinks.retry' : 'sharedLinks.off')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function SharedLinks({ paid, onUpgrade, onShare, onRevoked }: SharedLinksProps) {
  const { t, language } = useTranslation();
  const [links, setLinks] = useState<OwnLink[] | 'loading' | 'failed'>('loading');
  const [shown, setShown] = useState(PAGE);
  const [asking, setAsking] = useState<OwnLink | null>(null);
  const [turnedOff, setTurnedOff] = useState(false);
  /** The last copy: done, or refused by the clipboard and then shown to be selected. */
  const [copy, setCopy] = useState<{ id: string; ok: boolean } | null>(null);

  const load = useCallback(() => {
    setLinks('loading');
    void listSharedLinks().then(setLinks).catch((error) => {
      logger.error('Share list error:', error);
      setLinks('failed');
    });
  }, []);
  useEffect(load, [load]);

  const copyLink = async (link: OwnLink) => {
    const { id } = link;
    try {
      await navigator.clipboard.writeText(addressOf(link));
      setCopy({ id, ok: true });
    } catch {
      setCopy({ id, ok: false });
    }
  };
  const date = (value: string) => value ? new Date(value).toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  const count = Array.isArray(links) ? links.length : 0;
  const full = !paid && count >= SHARE_LIMITS.free;

  return (
    <div className="tmc-links" data-testid="shared-links">
      <p className="tmc-links-lead">{t('sharedLinks.lead')}</p>
      {links === 'loading' && (
        <div role="status" aria-label={t('sharedLinks.loading')}>
          {[0, 1, 2].map((row) => <div key={row} className="tmc-links-row tmc-links-ghost" />)}
        </div>
      )}
      {links === 'failed' && (
        <div className="tmc-links-empty" role="alert">
          <p>{t('sharedLinks.loadFailed')}</p>
          <button type="button" className="tmc-links-btn tmc-links-main" data-testid="links-retry" onClick={load}>{t('sharedLinks.retry')}</button>
        </div>
      )}
      {Array.isArray(links) && count === 0 && (
        <div className="tmc-links-empty">
          {turnedOff && <p role="status">{t('sharedLinks.turnedOff')}</p>}
          <b>{t('sharedLinks.emptyTitle')}</b>
          <p>{t('sharedLinks.emptyText')}</p>
          <button type="button" className="tmc-links-btn tmc-links-main" data-testid="links-share" onClick={onShare}>{t('sharedLinks.shareBoard')}</button>
        </div>
      )}
      {Array.isArray(links) && count > 0 && (
        <>
          <p className="tmc-links-count">
            <span>{t('sharedLinks.active')}</span>
            <b data-testid="links-count">
              {!paid && count <= SHARE_LIMITS.free ? t('sharedLinks.of', { count, limit: SHARE_LIMITS.free })
                : paid && count >= PAID_WARNING ? t('sharedLinks.of', { count, limit: SHARE_LIMITS.paid }) : count}
            </b>
          </p>
          {!paid && count <= SHARE_LIMITS.free && <progress max={SHARE_LIMITS.free} value={count} />}
          {full && (
            <div className="tmc-links-full" data-testid="links-full">
              <b>{t('sharedLinks.fullTitle', { limit: SHARE_LIMITS.free })}</b>
              <p>{t('sharedLinks.fullText')}</p>
              <button type="button" className="tmc-links-btn tmc-links-main" onClick={onUpgrade}>{t('sharedLinks.seePro')}</button>
            </div>
          )}
          {turnedOff && <p role="status" data-testid="links-turned-off">{t('sharedLinks.turnedOff')}</p>}
          <ul>
            {links.slice(0, shown).map((link) => {
              const updated = Date.parse(link.updatedAt) - Date.parse(link.createdAt) > 1000;
              return (
                <li key={link.id} className="tmc-links-row" data-testid="links-row">
                  <div className="tmc-links-about">
                    <Preview link={link} />
                    <div>
                      <b>{link.title}</b>
                      <small>{t(updated ? 'sharedLinks.updated' : 'sharedLinks.shared', { date: date(updated ? link.updatedAt : link.createdAt) })}</small>
                      <small>{t(link.kind === 'session' ? 'sessionLink.tag' : link.view === '25d' ? 'show.tilted' : 'show.flat')}</small>
                    </div>
                  </div>
                  <div className="tmc-links-actions">
                    <button type="button" className="tmc-links-btn tmc-links-copy" data-testid="links-copy" onClick={() => void copyLink(link)}>
                      {copy?.id === link.id && copy.ok ? `✓ ${t('sharePost.linkCopied')}` : t('sharePost.linkCopy')}
                    </button>
                    <a className="tmc-links-btn" data-testid="links-open" href={addressOf(link)} target="_blank" rel="noopener noreferrer">{t('sharedLinks.open')}</a>
                    <button type="button" className="tmc-links-btn tmc-links-danger" data-testid="links-off" onClick={() => { setTurnedOff(false); setAsking(link); }}>{t('sharedLinks.off')}</button>
                  </div>
                  {copy?.id === link.id && !copy.ok && <output>{addressOf(link)}</output>}
                </li>
              );
            })}
          </ul>
          {count > shown && (
            <button type="button" className="tmc-links-btn" data-testid="links-more" onClick={() => setShown((value) => value + PAGE)}>{t('sharedLinks.more')}</button>
          )}
        </>
      )}
      {asking && (
        <Confirm link={asking} onCancel={() => setAsking(null)} onDone={() => {
          setLinks((old) => Array.isArray(old) ? old.filter((link) => link.id !== asking.id) : old);
          setTurnedOff(true);
          onRevoked?.(asking.id);
          setAsking(null);
        }} />
      )}
    </div>
  );
}
