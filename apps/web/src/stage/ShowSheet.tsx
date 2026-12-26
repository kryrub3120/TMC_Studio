/**
 * The column beside the animation in the show: what to save, the Pro plan and
 * the account. The animation keeps playing next to it, framed like the file.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createCheckoutUrl, getDisplayPrices, SAVE_PERCENT, STRIPE_PRICES, useTranslation, type Cycle } from '@tmc/ui';
import { EVENTS, track } from '../lib/analytics';
import { logger } from '../lib/logger';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import type { SaveFormat, SaveScope } from './showIntent';

/** A title, what there is to choose, and the main button at the bottom. */
export function SidePanel({ name, title, children, foot }: { name: string; title: string; children: ReactNode; foot?: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => panel.current?.focus({ preventScroll: true }), [name]);
  return (
    <div className="tmc-share" data-testid="show-sheet" data-sheet={name} role="group" aria-label={title} ref={panel} tabIndex={-1}>
      <div className="tmc-share-head"><h2>{title}</h2></div>
      <div className="tmc-share-body">{children}</div>
      <div className="tmc-share-foot">{foot}</div>
    </div>
  );
}

/** Which way the pitch stands in the file; the board stays as it is. */
export function FilePitch({ upright, half, onUpright, disabled }: {
  upright: boolean;
  /** Only a part of the pitch is shown, so the two ways are named after its goal. */
  half: boolean;
  onUpright: (upright: boolean) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <span aria-hidden="true">{t('showSheet.filePitch')}</span>
      <div className="tmc-share-seg" role="group" aria-label={t('showSheet.filePitch')}>
        {[true, false].map((way) => (
          <button type="button" key={String(way)} data-testid={way ? 'file-upright' : 'file-lying'} aria-pressed={upright === way} disabled={disabled} onClick={() => onUpright(way)}>
            <i className={way ? 'tmc-shape-tall' : 'tmc-shape-wide'} aria-hidden="true" />
            {t(half ? (way ? 'showSheet.goalTop' : 'showSheet.goalSide') : (way ? 'showSheet.upright' : 'showSheet.lying'))}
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

const PLAN_OF: Record<SaveFormat, 'pro' | 'account' | 'guest'> = { film25: 'pro', film2d: 'account', gif: 'account', image: 'guest', pdf: 'pro' };

export function SavePanel({ name, gate, scenes, tiles, chosen, onChoose, shape, pitch, label, busy, onSave, failed, changed, onShare }: {
  name: string;
  /** The account or Pro panel, asked for on the way; it takes the place of the choices. */
  gate?: ReactNode;
  /** Missing for a single step: there is nothing to choose from. */
  scenes?: {
    scope: SaveScope;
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
  /** The shape of the file. */
  shape: 'wide' | 'square' | 'tall';
  /** Missing where the file cannot turn the pitch. */
  pitch?: ReactNode;
  /** Text of the main button. */
  label: string;
  busy: boolean;
  onSave: () => void;
  failed: string | null;
  /** A file already made no longer fits the choices. */
  changed: boolean;
  /** Offered once the file is made. */
  onShare?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <SidePanel name={name} title={t('showSheet.title')} foot={gate ? undefined : (
      <>
        <button type="button" className="tmc-share-main" data-testid="show-do-save" disabled={busy} onClick={onSave}>{label}</button>
        {onShare && <button type="button" className="tmc-share-alt" data-testid="show-then-share" onClick={onShare}>{t('sharePost.button')}</button>}
      </>
    )}>
      {gate ?? (
        <>
          {scenes && (
            <div>
              <div className="tmc-share-seg tmc-share-scope" role="group" aria-label={t('showSheet.title')}>
                {(['film', 'step', 'steps'] as const).map((option) => (
                  <button type="button" key={option} data-testid={`show-scope-${option}`} aria-pressed={scenes.scope === option} disabled={busy} onClick={() => scenes.onScope(option)}>
                    {t(`showSheet.scope.${option}`, { number: scenes.current + 1 })}
                  </button>
                ))}
              </div>
              {scenes.scope === 'step' && <StepNumbers count={scenes.count} current={scenes.current} onPick={scenes.onPick} testId="sheet-step" disabled={busy} />}
            </div>
          )}
          <div className="tmc-share-kinds" role="group" aria-label={t('showSheet.kind')}>
            {tiles.map(({ format }) => (
              <button type="button" key={format} data-testid={`show-format-${format}`} aria-pressed={format === chosen} disabled={busy} onClick={() => onChoose(format)}>
                <i className={`tmc-shape-${shape}`} aria-hidden="true" />
                <span>
                  {t(`showSheet.formats.${format}`)}
                  <small data-pro={PLAN_OF[format] === 'pro' || undefined}>{t(`showSheet.plans.${PLAN_OF[format]}`)}</small>
                </span>
              </button>
            ))}
          </div>
          {chosen === 'image' && scenes && (
            <div className="tmc-share-seg" role="group" aria-label={t('sharePost.view')}>
              {[false, true].map((above) => (
                <button type="button" key={String(above)} data-testid={above ? 'show-image-flat' : 'show-image-25d'} aria-pressed={scenes.flat === above} disabled={busy} onClick={() => scenes.onFlat(above)}>
                  {t(above ? 'show.flat' : 'show.tilted')}
                  {!above && <small>{t('showSheet.plans.pro')}</small>}
                </button>
              ))}
            </div>
          )}
          {pitch}
          {changed && <p className="tmc-share-note" role="status">{t('showSheet.changed')}</p>}
          {failed && <p className="tmc-show-sheet-error" role="alert">{failed}</p>}
        </>
      )}
    </SidePanel>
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
  const prices = getDisplayPrices(language).pro;

  const buy = async () => {
    setState('busy');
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
      {state === 'failed' && <p className="tmc-show-sheet-error" role="alert">{t('pricing.checkoutFailed')}</p>}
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
          <button type="button" data-testid="show-google" disabled={state === 'busy'} onClick={() => void attempt(signInWithGoogle, 'idle')}>{t('showSheet.google')}</button>
          <form onSubmit={(event) => { event.preventDefault(); void attempt(() => sendSignInLink(email.trim()), 'sent'); }}>
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} aria-label={t('auth.email')} placeholder={t('auth.email')} data-testid="show-email" />
            <button type="submit" className="tmc-show-main" data-testid="show-send-link" disabled={state === 'busy'}>{t('showSheet.sendLink')}</button>
          </form>
        </>
      )}
      {state === 'failed' && <p className="tmc-show-sheet-error" role="alert">{t('showSheet.signInFailed')}</p>}
    </div>
  );
}
