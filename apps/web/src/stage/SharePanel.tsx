/**
 * The share panel: beside the film exactly as it will be sent, one column with
 * the text of the post, the view and the steps to take. The main button at the
 * bottom always says what it will do next.
 */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CloseButton, useTranslation } from '@tmc/ui';
import { canShare } from './exportVideo';
import type { FileLook } from './buildShow';
import { LookChoice, PitchChoice, type Orientation } from './ShowSheet';
import { xPostUrl } from './sharePost';

export type Post = { step: 'none' | 'failed' } | { step: 'busy'; percent: number } | { step: 'ready'; file: File; system: boolean };

/** Two things a coach may want from "Share": a link to send, or a file to keep. */
export type ShareTab = 'link' | 'film';

export interface PostLink {
  /** Whether the post carries the link. */
  on: boolean;
  onToggle: (on: boolean) => void;
  /** Set once the page shows what the preview shows. */
  url?: string;
  /** A link of this board is live, also one that shows an earlier version. */
  live: boolean;
  state: 'idle' | 'busy' | 'failed' | 'limit' | 'copied';
  onCopy: () => void;
  onRevoke: () => void;
  /** The list of all the owner's links, and how many there are once known. */
  onAll?: () => void;
  count?: number;
}

/** The system share sheet takes films here; asked before the file exists. */
const takesFiles = () => canShare(new File([], 'a.mp4', { type: 'video/mp4' }));

interface SharePanelProps {
  name: string;
  /** The account or Pro panel, asked for on the way; the steps make room for it. */
  gate?: ReactNode;
  /** What the way back from the gate is called. */
  backLabel?: string;
  onBack: () => void;
  onClose: () => void;
  backName?: string;
  text: string;
  onText: (text: string) => void;
  flat: boolean;
  onFlat: (flat: boolean) => void;
  look: FileLook;
  onLook: (value: FileLook) => void;
  /** How the pitch lies in the file. */
  pitch: Orientation;
  onPitch: (value: Orientation) => void;
  /** Missing when no player carries a name. */
  names?: boolean;
  onNames: (names: boolean) => void;
  /** One step: a picture instead of a film. */
  single: boolean;
  post: Post;
  /** Who is asking: a guest needs an account first, and 2.5D needs Pro. */
  account: boolean;
  pro: boolean;
  /** The page of the animation. Missing where there can be none (a drill from our library). */
  link?: PostLink;
  /** For a library drill: the public page it has instead of a link of its own. */
  page?: { url: string; site: string };
  /** Unset until chosen: the link, or the film where there can be no link. */
  tab?: ShareTab;
  onTab: (tab: ShareTab) => void;
  onPrepare: () => void;
  /** Opens the system share sheet; true once something was sent. */
  onApps: (file: File) => Promise<boolean>;
}

export function SharePanel({ name, gate, backLabel, onBack, onClose, backName, text, onText, flat, onFlat, look, onLook, pitch, onPitch, names, onNames, single, post, account, pro, link, page, tab: chosen, onTab, onPrepare, onApps }: SharePanelProps) {
  const url = link?.on ? link.url : undefined;
  const { t, language } = useTranslation();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => panel.current?.focus({ preventScroll: true }), [name]);
  /** X was opened, or the file left through another app. */
  const [sent, setSent] = useState(false);
  const ready = post.step === 'ready';
  useEffect(() => setSent(false), [post]);
  const busy = post.step === 'busy';
  const touch = post.step === 'ready' ? post.system : takesFiles();
  const needsPro = !flat && !pro;
  const tab = chosen ?? (link || page ? 'link' : 'film');
  const [pageCopied, setPageCopied] = useState(false);
  // Polish declines the names: "do Rondopedii".
  const siteName = page && (language === 'pl' ? page.site.replace(/pedia$/, 'pedii') : page.site);

  type Step = { id: string; title: string; hint: string };
  const steps: Step[] = [];
  if (!account) steps.push({ id: 'account', title: t('sharePost.steps.account'), hint: t('sharePost.steps.accountHint') });
  if (needsPro) steps.push({ id: 'pro', title: t('sharePost.steps.pro'), hint: t('sharePost.steps.proHint') });
  steps.push({
    id: 'make',
    title: t(single ? 'sharePost.makePicture' : 'sharePost.makeFilm'),
    hint: t(touch ? 'sharePost.steps.makeTouchHint' : 'sharePost.steps.makeHint'),
  });
  if (touch) steps.push({ id: 'apps', title: t('sharePost.chooseApp'), hint: t('sharePost.copyHint') });
  else {
    steps.push({ id: 'x', title: t('sharePost.openX'), hint: t('sharePost.steps.xHint') });
    steps.push({ id: 'drag', title: t(single ? 'sharePost.steps.dragPicture' : 'sharePost.steps.drag'), hint: t(single ? 'sharePost.pictureHint' : 'sharePost.filmHint') });
  }
  const at = !ready ? 0 : steps.findIndex((s) => s.id === 'make') + 1 + (sent ? 1 : 0);

  const main = () => {
    if (tab === 'link') {
      if (page) {
        return (
          <button type="button" className="tmc-share-main" data-testid="share-page-copy"
            onClick={() => void navigator.clipboard.writeText(page.url).then(() => setPageCopied(true))}>
            {pageCopied ? t('sharePost.linkCopied') : t('sharePost.drillCopy', { site: siteName ?? '' })}
          </button>
        );
      }
      return link && (
        <button type="button" className="tmc-share-main" data-testid="share-link-copy" disabled={busy || link.state === 'busy'} onClick={link.onCopy}>
          {t(link.state === 'copied' ? 'sharePost.linkCopied' : link.url ? 'sharePost.linkCopy' : 'sharePost.linkCreate')}
        </button>
      );
    }
    if (post.step === 'ready' && post.system && !sent) {
      return (
        <button type="button" className="tmc-share-main" data-testid="share-apps" onClick={() => void onApps(post.file).then(setSent)}>
          {t('sharePost.chooseApp')}
        </button>
      );
    }
    if (ready && !touch && !sent) {
      return (
        // Marked as sent only after the click has opened X: the link leaves the page then.
        <a className="tmc-share-main" data-testid="share-x" href={xPostUrl(text, url)} target="_blank" rel="noopener noreferrer" onClick={() => setTimeout(() => setSent(true))}>
          {t('sharePost.openX')}
        </a>
      );
    }
    if (ready) return <button type="button" className="tmc-share-main" data-testid="share-done" onClick={onClose}>{t('sharePost.done')}</button>;
    return (
      <button type="button" className="tmc-share-main" data-testid="share-prepare" disabled={busy} onClick={onPrepare}
        style={post.step === 'busy' ? ({ '--share-progress': `${post.percent}%` } as CSSProperties) : undefined}>
        {post.step === 'busy' ? t('show.saving', { percent: post.percent })
          : !account ? t('showSheet.nextAccount')
          : needsPro ? t('showSheet.nextPro')
          : t(single ? 'sharePost.makePicture' : 'sharePost.makeFilm')}
      </button>
    );
  };

  return (
    <div className="tmc-share" data-testid="show-sheet" data-sheet={name} role="group" aria-label={t('sharePost.heading')} ref={panel} tabIndex={-1}>
      <div className="tmc-share-head">
        <h2>{t('sharePost.heading')}</h2>
        <CloseButton corner back={backName ?? t('common.show')} data-testid="show-sheet-close" onClick={onClose} />
      </div>
      <div className="tmc-share-body">
        {gate ?? (
          <>
            <div className="tmc-share-seg" role="tablist" aria-label={t('sharePost.heading')}>
              {(['link', 'film'] as const).map((value) => (
                <button type="button" role="tab" key={value} data-testid={`share-tab-${value}`} aria-selected={tab === value} aria-pressed={tab === value} disabled={busy} onClick={() => onTab(value)}>
                  {t(value === 'link' ? 'sharePost.linkCreate' : single ? 'sharePost.makePicture' : 'sharePost.makeFilm')}
                </button>
              ))}
            </div>
            {tab === 'link' && (link ? (
                <section className="tmc-share-link" data-testid="share-card">
                  <h3>{t('sharePost.link')}</h3>
                  <p>{t(link.live && !link.url ? 'sharePost.linkStale' : 'sharePost.linkHint')}</p>
                  {link.url && <output data-testid="share-link-url">{link.url}</output>}
                  {(link.live || link.onAll) && (
                    <div>
                      {link.live && (
                        <button type="button" data-testid="share-link-off" disabled={busy || link.state === 'busy'} onClick={link.onRevoke}>{t('sharePost.linkOff')}</button>
                      )}
                      {link.onAll && (
                        <button type="button" data-testid="share-link-all" disabled={busy} onClick={link.onAll}>
                          {t('sharedLinks.all')}{link.count ? ` (${link.count})` : ''}
                        </button>
                      )}
                    </div>
                  )}
                  {(link.state === 'failed' || link.state === 'limit') && (
                    <p className="tmc-show-sheet-error" role="alert">{t(link.state === 'limit' ? 'sharePost.linkLimit' : 'sharePost.linkFailed')}</p>
                  )}
                </section>
              ) : page ? (
                <section className="tmc-share-link" data-testid="share-card">
                  <h3>{t('sharePost.drillLink')}</h3>
                  <p>{t('sharePost.drillText', { site: page.site })}</p>
                  <output data-testid="share-link-url">{page.url}</output>
                </section>
              ) : (
                <section className="tmc-share-link" data-testid="share-card" data-locked="">
                  <h3>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                    {t('sharePost.link')}
                  </h3>
                  <p>{t('sharePost.linkLibrary')}</p>
                </section>
              ))}
            {tab === 'film' && (
            <label>
              <span>{t('sharePost.text')}</span>
              <textarea rows={2} maxLength={240} value={text} data-testid="share-text" onChange={(event) => onText(event.target.value)} />
            </label>
            )}
            {(tab === 'film' || link) && (
              <>
            <div>
              <span aria-hidden="true">{t(single ? 'sharePost.pictureView' : 'sharePost.filmView')}</span>
              <div className="tmc-share-seg" role="group" aria-label={t('sharePost.view')}>
                {[true, false].map((above) => (
                  <button type="button" key={String(above)} data-testid={above ? 'share-flat' : 'share-25d'} aria-pressed={flat === above} disabled={busy} onClick={() => onFlat(above)}>
                    {t(above ? 'show.flat' : 'show.tilted')}
                    {!above && !pro && <small>{t('showSheet.plans.pro')}</small>}
                  </button>
                ))}
              </div>
            </div>
            <LookChoice value={look} onChange={onLook} disabled={busy} />
            <PitchChoice value={pitch} onChange={onPitch} disabled={busy} />
            {names !== undefined && (
              <button type="button" role="switch" className="tmc-share-names" data-testid="share-names" aria-checked={names} disabled={busy} onClick={() => onNames(!names)}>
                {t('sharePost.names')}
                <i aria-hidden="true" />
              </button>
            )}
              </>
            )}
            {tab === 'film' && (
              <>
            {link && (
              <button type="button" role="switch" className="tmc-share-names" data-testid="share-link" aria-checked={link.on} disabled={busy} onClick={() => link.onToggle(!link.on)}>
                {t('sharePost.linkInPost')}
                <i aria-hidden="true" />
              </button>
            )}
            {post.step === 'failed' && <p className="tmc-show-sheet-error" role="alert">{t(single ? 'show.pictureFailed' : 'show.failed')}</p>}
            <ol className="tmc-share-steps">
              {steps.map((step, index) => (
                <li key={step.id} data-state={index < at ? 'done' : index === at ? 'now' : undefined} aria-current={index === at ? 'step' : undefined}>
                  <i aria-hidden="true">{index < at ? '✓' : index + 1}</i>
                  <span>
                    <b>{step.title}</b>
                    {index === at && <small role="status">{step.hint}</small>}
                  </span>
                </li>
              ))}
            </ol>
              </>
            )}
          </>
        )}
      </div>
      <div className="tmc-share-foot">
        {gate ? (
          <button type="button" className="tmc-share-alt" data-testid="share-back" onClick={onBack}>{backLabel ?? t('sharePost.back')}</button>
        ) : (
          <>
            {main()}
            {tab === 'film' && (ready ? (
              <button type="button" className="tmc-share-alt" data-testid="share-again" onClick={() => onFlat(flat)}>{t('sharePost.again')}</button>
            ) : (
              <a className="tmc-share-alt" data-testid="share-x-plain" href={xPostUrl(text, url)} target="_blank" rel="noopener noreferrer">{t('sharePost.textOnly')}</a>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
