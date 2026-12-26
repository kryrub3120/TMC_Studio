/**
 * How the coach's words look: colour, plate and size, for the whole project or
 * for one caption, and the place of the step's caption. The fonts stay.
 */

import { useState, type CSSProperties } from 'react';
import {
  CAPTION_PALETTE, coachColors, hasCaptionColor, isLightPitch, isTextElement, MAX_TITLE_FACTOR,
  type CaptionAlign, type CaptionBackground, type CaptionLookOverride, type CaptionSize, type CaptionStyle,
} from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import type { CaptionTarget } from '../../store/slices/documentSlice';
import { useUIStore } from '../../store/useUIStore';
import './captionStyle.css';

const ALIGNS: { id: CaptionAlign; path: string }[] = [
  { id: 'left', path: 'M4 6h16M4 12h9M4 18h13' },
  { id: 'center', path: 'M4 6h16M7.5 12h9M5.5 18h13' },
  { id: 'right', path: 'M4 6h16M11 12h9M7 18h13' },
];
const BACKGROUNDS: readonly CaptionBackground[] = ['dark', 'light', 'color'];
const SIZES: readonly CaptionSize[] = ['small', 'medium', 'large'];
type Tab = 'color' | 'background' | 'size';

/** Until the coach chooses, a caption stands in the middle, on screen and in the file. */
export const captionAlign = (chosen?: CaptionAlign): CaptionAlign => chosen ?? 'center';

/** Colours and size of the caption on the board, the same as in the file; read by `.coach-title`. */
export function titleVars(style: CaptionStyle | undefined, own: CaptionLookOverride | undefined): CSSProperties {
  const { plate, ink, mark, markLine, factor } = coachColors(style, own);
  return {
    '--accent': mark ?? plate,
    '--line': markLine ?? plate,
    '--plate': plate,
    '--ink': ink,
    '--grow': Math.min(factor, MAX_TITLE_FACTOR),
  } as CSSProperties;
}

export function useCaptionPrint(): boolean {
  const printMode = useUIStore((s) => s.isPrintMode);
  const pitch = useBoardStore((s) => s.document.pitchSettings?.primaryColor);
  return printMode || isLightPitch(pitch ?? '');
}

interface Props {
  /** The text on the board, or the caption of the current step. */
  target?: CaptionTarget;
  /** Only place and colour: beside the animation there is room for no more. */
  compact?: boolean;
}

export function CaptionStylePicker({ target = 'title', compact = false }: Props) {
  const { t } = useTranslation();
  const style = useBoardStore((s) => s.document.captionStyle);
  const element = useBoardStore((s) => (target === 'title' ? undefined : s.elements.find((e) => e.id === target)));
  const titleLook = useBoardStore((s) => s.document.steps[s.currentStepIndex]?.titleLook);
  const homeColor = useBoardStore((s) => s.document.teamSettings?.home.primaryColor);
  const changed = useBoardStore((s) => !!s.document.captionStyle?.color || !!s.document.captionStyle?.background
    || !!s.document.captionStyle?.size || s.document.steps.some((step) => step.titleLook)
    || s.elements.some((e) => isTextElement(e) && e.look));
  const profile = useUIStore((s) => s.coachingProfile);
  const print = useCaptionPrint();

  const text = element && isTextElement(element) ? element : undefined;
  const own = target === 'title' ? titleLook : text?.look;
  const coach = !text || hasCaptionColor(text) || !text.bubble;
  const [one, setOne] = useState(!!own);
  const [tab, setTab] = useState<Tab>('color');
  const color = own?.color ?? style?.color ?? CAPTION_PALETTE[0];
  const background = own?.background ?? style?.background ?? 'dark';
  const size = own?.size ?? style?.size ?? 'medium';
  const align = captionAlign(style?.align);
  const teamColor = profile.myKit?.primaryColor ?? homeColor;
  // The palette keeps its numbers; the team's colour is one more, if it is not among them.
  const extra = teamColor && !CAPTION_PALETTE.some((c) => c === teamColor.toLowerCase()) ? teamColor : undefined;
  // Beside the animation there is room for the first four only.
  const colors: { value: string; id: string }[] = [
    ...CAPTION_PALETTE.slice(0, compact ? 4 : undefined).map((value, i) => ({ value: value as string, id: String(i) })),
    ...(extra && !compact ? [{ value: extra, id: 'team' }] : []),
  ];
  const showColors = coach && !print;
  const kept = profile.captionStyle;
  const remembered = !!kept && (kept.color ?? CAPTION_PALETTE[0]) === (style?.color ?? CAPTION_PALETTE[0])
    && (kept.background ?? 'dark') === (style?.background ?? 'dark') && (kept.size ?? 'medium') === (style?.size ?? 'medium');

  const set = (change: CaptionLookOverride) => useBoardStore.getState().setCaptionLook(target, change, one && !compact ? 'one' : 'all');
  const scope = (next: boolean) => {
    setOne(next);
    // Back to "all": this caption follows the project again.
    if (!next && own) useBoardStore.getState().setCaptionLook(target, {}, 'all');
  };
  const remember = () => useUIStore.getState().setCoachingProfile({
    ...profile,
    captionStyle: { color: style?.color ?? CAPTION_PALETTE[0], background: style?.background ?? 'dark', size: style?.size ?? 'medium' },
  });

  const places = target === 'title' && (
    <div role="group" aria-label={t('motionBar.captionPlace')}>
      {ALIGNS.map(({ id, path }) => (
        <button type="button" key={id} aria-pressed={align === id} data-testid={'caption-align-' + id}
          aria-label={t(`motionBar.${id}`)} onClick={() => useBoardStore.getState().setCaptionStyle({ align: id })}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
            strokeLinecap="round" aria-hidden="true"><path d={path} /></svg>
        </button>
      ))}
    </div>
  );
  const swatches = showColors && (
    <div role="group" aria-label={t('motionBar.captionColor')} data-part="color">
      {colors.map(({ value, id }) => (
        <button type="button" key={value} aria-pressed={color === value} data-testid={'caption-color-' + id}
          aria-label={value === teamColor ? t('captionLook.teamColor') : t('motionBar.captionColor') + ' ' + value}
          onClick={() => set({ color: value })}>
          <span style={{ background: value }} />
        </button>
      ))}
      {!compact && (
        <label className="caption-own" title={t('captionLook.own')}>
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#ffffff'} aria-label={t('captionLook.own')}
            data-testid="caption-color-own" onChange={(e) => set({ color: e.target.value })} />
        </label>
      )}
    </div>
  );

  return (
    // Keeping the focus in the caption keeps the keyboard on the screen.
    <div className={'caption-style' + (compact ? ' compact' : '')} data-testid="caption-style" data-tab={showColors ? tab : 'size'}
      onMouseDown={(e) => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); }}>
      {compact ? <>{places}{swatches}</> : (
        <>
          {showColors && (
            <div className="caption-tabs" role="group">
              {(['color', 'background', 'size'] as const).map((id) => (
                <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{t(`captionLook.${id}`)}</button>
              ))}
            </div>
          )}
          {!showColors && <p className="caption-hint">{t(print ? 'captionLook.hintPrint' : 'captionLook.hintPlayer')}</p>}
          <div className="caption-row">
            {swatches}
            {showColors && (
              <div role="group" aria-label={t('captionLook.background')} data-part="background">
                {BACKGROUNDS.map((id) => (
                  <button type="button" key={id} className="caption-word" aria-pressed={background === id}
                    data-testid={'caption-background-' + id} onClick={() => set({ background: id })}>
                    {t(id === 'color' ? 'captionLook.colorBg' : `captionLook.${id}`)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="caption-row">
            <div role="group" aria-label={t('captionLook.size')} data-part="size">
              {SIZES.map((id) => (
                <button type="button" key={id} className="caption-word" aria-pressed={size === id}
                  data-testid={'caption-size-' + id} onClick={() => set({ size: id })}>
                  {t(`captionLook.${id}`)}
                </button>
              ))}
            </div>
            {places}
            <div role="group">
              <button type="button" className="caption-word" aria-pressed={!one} data-testid="caption-scope-all" onClick={() => scope(false)}>
                {t('captionLook.all')}
              </button>
              <button type="button" className="caption-word" aria-pressed={one} data-testid="caption-scope-one" onClick={() => scope(true)}>
                {t('captionLook.one')}
              </button>
            </div>
            <button type="button" className="caption-word" disabled={remembered} data-testid="caption-remember" onClick={remember}>
              {t(remembered ? 'captionLook.remembered' : 'captionLook.remember')}
            </button>
            {changed && (
              <button type="button" className="caption-word caption-restore" data-testid="caption-restore"
                onClick={() => { setOne(false); useBoardStore.getState().resetCaptionLooks(); }}>
                {t('captionLook.restore')}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
