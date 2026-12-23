/**
 * The strip under the animation in the show: what to save, the Pro plan and the
 * account. The animation keeps playing above it, so nothing has to be closed.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createCheckoutUrl, getDisplayPrices, SAVE_PERCENT, STRIPE_PRICES, useTranslation, type Cycle } from '@tmc/ui';
import { EVENTS, track } from '../lib/analytics';
import { logger } from '../lib/logger';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import type { SaveFormat } from './showIntent';

export function ShowSheet({ name, label, onClose, children }: { name: string; label: string; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => sheet.current?.focus({ preventScroll: true }), [name]);
  return (
    <div className="tmc-show-sheet" data-testid="show-sheet" data-sheet={name} role="group" aria-label={label} ref={sheet} tabIndex={-1}>
      <button type="button" className="tmc-show-sheet-close" data-testid="show-sheet-close" aria-label={t('common.close')} onClick={onClose}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
      {children}
    </div>
  );
}

export interface Tile {
  format: SaveFormat;
  /** What it takes to save it now. */
  needs: 'none' | 'account' | 'pro';
}

const PLAN_OF: Record<SaveFormat, 'pro' | 'account' | 'guest'> = { film25: 'pro', film2d: 'account', gif: 'account', image: 'guest', pdf: 'pro' };

export function ExportPanel({ tiles, chosen, onChoose, thumbnail, portrait, onPortrait, label, busy, onSave, failed }: {
  tiles: Tile[];
  chosen: SaveFormat;
  onChoose: (format: SaveFormat) => void;
  thumbnail: (canvas: HTMLCanvasElement, format: SaveFormat) => void;
  portrait: boolean;
  onPortrait: (portrait: boolean) => void;
  /** Text of the main button. */
  label: string;
  busy: boolean;
  onSave: () => void;
  failed: string | null;
}) {
  const { t } = useTranslation();
  const film = chosen === 'film25' || chosen === 'film2d' || chosen === 'gif';
  return (
    <>
      <h2>{t('showSheet.title')}</h2>
      <div className="tmc-show-tiles">
        {tiles.map(({ format }) => (
          <button type="button" key={format} data-testid={`show-format-${format}`} aria-pressed={format === chosen} disabled={busy} onClick={() => onChoose(format)}>
            <canvas width="240" height="136" aria-hidden="true" ref={(node) => { if (node) thumbnail(node, format); }} />
            <span>{t(`showSheet.formats.${format}`)}</span>
            <small data-pro={PLAN_OF[format] === 'pro' || undefined}>{t(`showSheet.plans.${PLAN_OF[format]}`)}</small>
          </button>
        ))}
      </div>
      {failed && <p className="tmc-show-sheet-error" role="alert">{failed}</p>}
      <div className="tmc-show-sheet-row">
        {film && (
          <div className="tmc-show-seg" role="group" aria-label={t('showSheet.shape')}>
            {[false, true].map((upright) => (
              <button type="button" key={String(upright)} data-testid={upright ? 'show-portrait' : 'show-landscape'} aria-pressed={portrait === upright} disabled={busy} onClick={() => onPortrait(upright)}>
                <i className={upright ? 'tall' : ''} aria-hidden="true" />
                {t(upright ? 'showSheet.portrait' : 'showSheet.landscape')}
              </button>
            ))}
          </div>
        )}
        <span className="tmc-show-sheet-gap" />
        <button type="button" className="tmc-show-main" data-testid="show-do-save" disabled={busy} onClick={onSave}>{label}</button>
      </div>
    </>
  );
}

export function ProPanel({ pdf, cancelled, cycle, onCycle, onBeforeCheckout, onSaveFlat, onCompare }: {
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
          <h2>{t(cancelled ? 'showSheet.cancelledTitle' : pdf ? 'showSheet.pdfTitle' : 'showSheet.proTitle')}</h2>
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
        {onSaveFlat && <button type="button" data-testid="show-save-flat" onClick={onSaveFlat}>{t('showSheet.saveFlat')}</button>}
        <button type="button" data-testid="show-compare" onClick={onCompare}>{t('showSheet.compare')}</button>
        <span>{t('showSheet.terms')}</span>
      </div>
    </>
  );
}

export function AccountPanel({ forPayment, onBeforeSignIn }: { forPayment: boolean; onBeforeSignIn: () => void }) {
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
        <h2>{t(forPayment ? 'showSheet.accountPayTitle' : 'showSheet.accountTitle')}</h2>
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
