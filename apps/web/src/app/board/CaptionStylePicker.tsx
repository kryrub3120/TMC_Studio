/** Place and colour of the captions, kept to a few choices that always read well on grass. */

import type { CaptionAlign } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import './captionStyle.css';

export const CAPTION_COLORS = ['#ffffff', '#ffd60a', '#75efd0', '#ff7a6b'] as const;
const ALIGNS: { id: CaptionAlign; path: string }[] = [
  { id: 'left', path: 'M4 6h16M4 12h9M4 18h13' },
  { id: 'center', path: 'M4 6h16M7.5 12h9M5.5 18h13' },
  { id: 'right', path: 'M4 6h16M11 12h9M7 18h13' },
];

/** Until the coach chooses, the place depends on the shape of the screen. */
export const captionAlign = (chosen?: CaptionAlign): CaptionAlign =>
  chosen ?? (window.innerWidth > window.innerHeight * 1.05 ? 'right' : 'center');

export function CaptionStylePicker() {
  const { t } = useTranslation();
  const style = useBoardStore((s) => s.document.captionStyle);
  const setStyle = useBoardStore((s) => s.setCaptionStyle);
  const align = captionAlign(style?.align);
  const color = style?.color ?? CAPTION_COLORS[0];
  return (
    // Keeping the focus in the caption keeps the keyboard on the screen.
    <div className="caption-style" data-testid="caption-style" onMouseDown={(e) => e.preventDefault()}>
      <div role="group" aria-label={t('motionBar.captionPlace')}>
        {ALIGNS.map(({ id, path }) => (
          <button type="button" key={id} aria-pressed={align === id} data-testid={'caption-align-' + id}
            aria-label={t(`motionBar.${id}`)} onClick={() => setStyle({ align: id })}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
              strokeLinecap="round" aria-hidden="true"><path d={path} /></svg>
          </button>
        ))}
      </div>
      <div role="group" aria-label={t('motionBar.captionColor')}>
        {CAPTION_COLORS.map((value, i) => (
          <button type="button" key={value} aria-pressed={color === value} data-testid={'caption-color-' + i}
            aria-label={t('motionBar.captionColor') + ' ' + (i + 1)} onClick={() => setStyle({ color: value })}>
            <span style={{ background: value }} />
          </button>
        ))}
      </div>
    </div>
  );
}
