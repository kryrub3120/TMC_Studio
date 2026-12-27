/**
 * The strip under the animation in the show: what to save or share, the Pro plan
 * and the account. The animation keeps playing above it, so nothing has to be closed.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CloseButton, createCheckoutUrl, getDisplayPrices, SAVE_PERCENT, STRIPE_PRICES, useTranslation, type Cycle, AccountTerms } from '@tmc/ui';
import { EVENTS, track } from '../lib/analytics';
import { logger } from '../lib/logger';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import type { FileLook } from './buildShow';
import type { SaveFormat, SaveScope } from './showIntent';
import type { PerPage } from '../utils/boardPdf';

/** The column beside or under the preview: a title, what to choose and the main button. */
export function ShowSheet({ name, label, title, onClose, backName, foot, children }: {
  name: string;
  label: string;
  /** Missing when the panel inside has a heading of its own. */
  title?: string;
  onClose: () => void;
  /** Where closing leads, when not to the show. */
  backName?: string;
  foot?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => sheet.current?.focus({ preventScroll: true }), [name]);
  return (
    <div className="tmc-share" data-testid="show-sheet" data-sheet={name} role="group" aria-label={label} ref={sheet} tabIndex={-1}>
      <div className="tmc-share-head">
        {title && <h2>{title}</h2>}
        <CloseButton corner back={backName ?? t('common.show')} data-testid="show-sheet-close" onClick={onClose} />
      </div>
      <div className="tmc-share-body">{children}</div>
      {foot && <div className="tmc-share-foot">{foot}</div>}
    </div>
  );
}

export type Orientation = 'portrait' | 'landscape';

/** How the file is painted; the board stays as it is. */
export function LookChoice({ value, onChange, disabled }: { value: FileLook; onChange: (value: FileLook) => void; disabled?: boolean }) {
  const { t } = useTranslation();
  return (
    <div>
      <span aria-hidden="true">{t('showSheet.look')}</span>
      <div className="tmc-share-seg" data-count="3" role="group" aria-label={t('showSheet.look')}>
        {(['color', 'print', 'bw'] as const).map((option) => (
          <button type="button" key={option} data-testid={`show-look-${option}`} aria-pressed={value === option} disabled={disabled} onClick={() => onChange(option)}>
            {t(`showSheet.looks.${option}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** How the pitch lies in the file; the board stays as it is. */
export function PitchChoice({ value, onChange, disabled }: { value: Orientation; onChange: (value: Orientation) => void; disabled?: boolean }) {
  const { t } = useTranslation();
  return (
    <div>
      <span aria-hidden="true">{t('showSheet.pitch')}</span>
      <div className="tmc-share-seg" role="group" aria-label={t('showSheet.pitch')}>
        {(['portrait', 'landscape'] as const).map((option) => (
          <button type="button" key={option} data-testid={`show-pitch-${option}`} aria-pressed={value === option} disabled={disabled} onClick={() => onChange(option)}>
            <i className="tmc-shape" data-shape={option === 'portrait' ? 'tall' : 'wide'} aria-hidden="true" />
            {t(`showSheet.${option}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The steps by number, to stop at one of them. */
export function StepNumbers({ count, current, onPick, testId, disabled }: {
  count: number;
  current: number;
  onPick: (index: number) => void;
  testId: string;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="tmc-show-steps" role="group" aria-label={t('bottomSteps.stepLabel')}>
      {Array.from({ length: count }, (_, i) => (
        <button type="button" key={i} data-testid={`${testId}-${i + 1}`} aria-pressed={i === current} disabled={disabled}
          aria-label={t('bottomSteps.defaultName', { number: i + 1 })} onClick={() => onPick(i)}>
          {i + 1}
        </button>
      ))}
    </div>
  );
}

export interface Tile {
  format: SaveFormat;
  /** What it takes to save it now. */
  needs: 'none' | 'account' | 'pro';
}

const PLAN_OF: Record<SaveFormat, 'pro' | 'account' | 'guest'> = { film25: 'pro', film2d: 'account', gif: 'account', image: 'guest', pdf: 'pro', jpg: 'guest', svg: 'guest' };
const isOther = (format: SaveFormat) => format === 'jpg' || format === 'svg';

export function ExportPanel({ scenes, tiles, chosen, onChoose, shape, perPage, look, pitch, label, busy, ready, onSave, failed, onShare, onClose, backName }: {
  /** Missing for a single step: there is nothing to choose from. */
  scenes?: {
    scope: SaveScope;
    /** The chosen file stands still: one step or all, no whole film. */
    stills: boolean;
    onScope: (scope: SaveScope) => void;
    count: number;
    current: number;
    onPick: (index: number) => void;
    /** Seen from above; chosen apart for a picture, a film has it in its tile. */
    flat: boolean;
    onFlat: (flat: boolean) => void;
  };
  tiles: Tile[];
  chosen: SaveFormat;
  onChoose: (format: SaveFormat) => void;
  /** Shape of the file, drawn on each tile. */
  shape: 'wide' | 'square' | 'tall';
  /** Only for a PDF of several steps. */
  perPage?: { value: PerPage; onChange: (value: PerPage) => void };
  /** The pitch is missing for the PDF, which prints the board as it lies. */
  look?: { value: FileLook; onChange: (value: FileLook) => void };
  pitch?: { value: Orientation; onChange: (value: Orientation) => void };
  /** Text of the main button. */
  label: string;
  busy: boolean;
  /** False while the picture is still being set up: there is nothing to save from yet. */
  ready: boolean;
  onSave: () => void;
  failed: string | null;
  /** Offered once the file is made. */
  onShare?: () => void;
  onClose: () => void;
  backName?: string;
}) {
  const { t } = useTranslation();
  return (
    <ShowSheet name="export" label={t('showSheet.title')} title={t('showSheet.title')} onClose={onClose} backName={backName}
      foot={(
        <>
          <button type="button" className="tmc-share-main" data-testid="show-do-save" disabled={busy || !ready} onClick={onSave}>{label}</button>
          {onShare && <button type="button" className="tmc-share-alt" data-testid="show-then-share" onClick={onShare}>{t('sharePost.button')}</button>}
        </>
      )}>
      <div className="tmc-show-tiles">
        {tiles.map(({ format }) => (
          <button type="button" key={format} data-testid={`show-format-${format}`} aria-pressed={format === chosen || (isOther(format) && isOther(chosen))} disabled={busy}
            onClick={() => onChoose(isOther(format) && isOther(chosen) ? chosen : format)}>
            {/* The PDF is a sheet of paper, upright whatever the pitch. */}
            <i className="tmc-shape" data-shape={format === 'pdf' ? 'tall' : shape} aria-hidden="true" />
            <span>
              {t(isOther(format) ? 'showSheet.formats.other' : `showSheet.formats.${format}`)}
              <small data-pro={PLAN_OF[format] === 'pro' || undefined}>{t(`showSheet.plans.${PLAN_OF[format]}`)}</small>
            </span>
          </button>
        ))}
      </div>
      {isOther(chosen) && (
        <div>
          <span aria-hidden="true">{t('showSheet.kind')}</span>
          <div className="tmc-share-seg" role="group" aria-label={t('showSheet.kind')}>
            {(['jpg', 'svg'] as const).map((option) => (
              <button type="button" key={option} data-testid={`show-kind-${option}`} aria-pressed={chosen === option} disabled={busy} onClick={() => onChoose(option)}>
                {option.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}
      {scenes && (
        <div className="tmc-show-scope">
          <div className="tmc-share-seg" data-count={scenes.stills ? undefined : '3'} role="group" aria-label={t('showSheet.steps')}>
            {(scenes.stills ? ['step', 'steps'] as const : ['film', 'step', 'steps'] as const).map((option) => (
              <button type="button" key={option} data-testid={`show-scope-${option}`} aria-pressed={scenes.scope === option} disabled={busy} onClick={() => scenes.onScope(option)}>
                {t(option === 'steps' && scenes.stills ? 'showSheet.scope.all' : `showSheet.scope.${option}`)}
              </button>
            ))}
          </div>
          {scenes.scope === 'step' && <StepNumbers count={scenes.count} current={scenes.current} onPick={scenes.onPick} testId="sheet-step" disabled={busy} />}
        </div>
      )}
      {chosen === 'image' && scenes && (
        <div>
          <span aria-hidden="true">{t('sharePost.pictureView')}</span>
          <div className="tmc-share-seg" role="group" aria-label={t('sharePost.view')}>
            {[true, false].map((above) => (
              <button type="button" key={String(above)} data-testid={above ? 'show-image-flat' : 'show-image-25d'} aria-pressed={scenes.flat === above} disabled={busy} onClick={() => scenes.onFlat(above)}>
                {t(above ? 'show.flat' : 'show.tilted')}
                {!above && <small>{t('showSheet.plans.pro')}</small>}
              </button>
            ))}
          </div>
        </div>
      )}
      {perPage && (
        <div>
          <span aria-hidden="true">{t('showSheet.perPage')}</span>
          <div className="tmc-share-seg" role="group" aria-label={t('showSheet.perPage')}>
            {([1, 2, 4, 8] as const).map((option) => (
              <button type="button" key={option} data-testid={`show-per-page-${option}`} aria-pressed={perPage.value === option} disabled={busy} onClick={() => perPage.onChange(option)}>
                {option}
              </button>
            ))}
          </div>
        </div>
      )}
      {look && <LookChoice value={look.value} onChange={look.onChange} disabled={busy} />}
      {pitch && <PitchChoice value={pitch.value} onChange={pitch.onChange} disabled={busy} />}
      {failed && <p className="tmc-show-sheet-error" role="alert">{failed}</p>}
    </ShowSheet>
  );
}

export function ProPanel({ share, pdf, cancelled, cycle, onCycle, onBeforeCheckout, onSaveFlat, onCompare }: {
  /** Asked for while sharing, not saving. */
  share?: boolean;
  pdf: boolean;
  cancelled: boolean;
  cycle: Cycle;
  onCycle: (cycle: Cycle) => void;
  /** Keeps the drawing and the intent: Stripe loads the page anew. */
  onBeforeCheckout: () => Promise<void>;
  /** Offered when the film from above can be had instead. */
  onSaveFlat?: () => void;
  onCompare: () => void;
}) {
  const { t, language } = useTranslation();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  /** The server's own words, when it says why it will not sell. */
  const [refusal, setRefusal] = useState<string | null>(null);
  const prices = getDisplayPrices(language).pro;

  const buy = async () => {
    setState('busy');
    setRefusal(null);
    track(EVENTS.PLAN_SELECTED, { plan: 'pro', cycle, isAuthenticated: true, from: 'show' });
    try {
      await onBeforeCheckout();
      const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
      window.location.href = await createCheckoutUrl({
        priceId: STRIPE_PRICES.pro[cycle],
        language,
        accessToken: data.session?.access_token,
        messages: { failed: t('pricing.checkoutFailed'), session: t('pricing.checkoutSessionFailed') },
      });
    } catch (error) {
      logger.error('Checkout error:', error);
      if (error instanceof Error && (error as { code?: string }).code) setRefusal(error.message);
      setState('failed');
    }
  };

  return (
    <>
      <div className="tmc-show-sheet-row">
        <div className="tmc-show-sheet-text">
          <h2>{t(cancelled ? 'showSheet.cancelledTitle' : share ? 'sharePost.proTitle' : pdf ? 'showSheet.pdfTitle' : 'showSheet.proTitle')}</h2>
          <p>{t('showSheet.proText')}</p>
        </div>
        <div className="tmc-show-prices" role="group" aria-label={t('pricing.billingCycle')}>
          {(['monthly', 'yearly'] as const).map((option) => (
            <button type="button" key={option} data-testid={`show-cycle-${option}`} aria-pressed={cycle === option} onClick={() => onCycle(option)}>
              <b>{prices[option]}</b>
              <small>{option === 'monthly' ? t('showSheet.perMonth') : t('showSheet.perYear', { percent: SAVE_PERCENT })}</small>
            </button>
          ))}
        </div>
        <button type="button" className="tmc-show-main" data-testid="show-buy" disabled={state === 'busy'} onClick={() => void buy()}>
          {t(state === 'busy' ? 'pricing.processing' : 'showSheet.buy')}
        </button>
      </div>
      {state === 'failed' && <p className="tmc-show-sheet-error" role="alert">{refusal ?? t('pricing.checkoutFailed')}</p>}
      <div className="tmc-show-sheet-links">
        {onSaveFlat && <button type="button" data-testid="show-save-flat" onClick={onSaveFlat}>{t(share ? 'sharePost.saveFlat' : 'showSheet.saveFlat')}</button>}
        <button type="button" data-testid="show-compare" onClick={onCompare}>{t('showSheet.compare')}</button>
        <span>{t('showSheet.terms')}</span>
      </div>
    </>
  );
}

export function AccountPanel({ share, forPayment, onBeforeSignIn }: { share?: boolean; forPayment: boolean; onBeforeSignIn: () => void }) {
  const { t } = useTranslation();
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const sendSignInLink = useAuthStore((s) => s.sendSignInLink);
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle');
  // The page is on its way to Google: another tap would start the way anew.
  const leaving = useAuthStore((s) => s.isOAuthInProgress);
  useEffect(() => {
    // "Back" from Google can bring this very page out of the browser's memory.
    const back = (event: PageTransitionEvent) => { if (event.persisted) useAuthStore.getState().cancelOAuth(false); };
    window.addEventListener('pageshow', back);
    return () => window.removeEventListener('pageshow', back);
  }, []);

  const attempt = async (action: () => Promise<void>, done: 'idle' | 'sent') => {
    setState('busy');
    onBeforeSignIn();
    try {
      await action();
      setState(done);
    } catch (error) {
      logger.error('Sign in from the show failed:', error);
      setState('failed');
    }
  };

  return (
    <div className="tmc-show-sheet-row">
      <div className="tmc-show-sheet-text">
        <h2>{t(forPayment ? 'showSheet.accountPayTitle' : share ? 'sharePost.accountTitle' : 'showSheet.accountTitle')}</h2>
        <p>{t('showSheet.accountText')}</p>
      </div>
      {state === 'sent' ? (
        <p className="tmc-show-sheet-sent" role="status" data-testid="show-link-sent">{t('showSheet.linkSent', { email })}</p>
      ) : (
        <>
          <button type="button" data-testid="show-google" disabled={state === 'busy' || leaving} onClick={() => void attempt(signInWithGoogle, 'idle')}>{t('showSheet.google')}</button>
          <form onSubmit={(event) => { event.preventDefault(); void attempt(() => sendSignInLink(email.trim()), 'sent'); }}>
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} aria-label={t('auth.email')} placeholder={t('auth.email')} data-testid="show-email" />
            <button type="submit" className="tmc-show-main" data-testid="show-send-link" disabled={state === 'busy'}>{t('showSheet.sendLink')}</button>
          </form>
        </>
      )}
      {state === 'failed' && <p className="tmc-show-sheet-error" role="alert">{t('showSheet.signInFailed')}</p>}
      <AccountTerms />
    </div>
  );
}
