/**
 * Typing a caption. An editable text instead of an <input>: iPad browsers put
 * passwords, cards and addresses above the keyboard for every form field.
 */

import { forwardRef, useContext, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLayer, useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { BoardHost } from './boardHost';
import { captionAlign, CaptionStylePicker, titleVars } from './CaptionStylePicker';

const PLACE = { left: 'flex-start', center: 'center', right: 'flex-end' } as const;
/** A tablet types on the screen: the field then rides on top of the keyboard. */
const TABLET = '(pointer: coarse) and (min-width: 768px) and (min-height: 600px)';

interface CaptionFormProps {
  caption: string;
  maxLength?: number;
  hint?: string;
  /** Without the place, colour and preview of captions. */
  plain?: boolean;
  /** A text that will stand on the pitch: typed in its middle, not at its foot. */
  note?: boolean;
  /** Choices under the field; they get what was typed so far. */
  extra?: (typed: string) => ReactNode;
  onSave: (caption: string) => void;
  onCancel: () => void;
}

export const CaptionForm = forwardRef<{ focus: () => void }, CaptionFormProps>(function CaptionForm(
  { caption, maxLength = 48, hint, plain = false, note = false, extra, onSave, onCancel },
  ref,
) {
  const { t } = useTranslation();
  const style = useBoardStore((s) => s.document.captionStyle);
  const titleLook = useBoardStore((s) => s.document.steps[s.currentStepIndex]?.titleLook);
  const align = style?.align;
  const host = useContext(BoardHost);
  const form = useRef<HTMLFormElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const closed = useRef(false);
  const [typed, setTyped] = useState(caption);
  const [tablet] = useState(() => window.matchMedia(TABLET).matches);
  const [looks, setLooks] = useState(false);
  const styled = !plain && (!tablet || looks);

  // The keyboard covers the page without resizing it; only the visual viewport knows its top.
  useLayoutEffect(() => {
    const view = window.visualViewport;
    if (!tablet || !view) return;
    const pin = () => form.current?.style.setProperty(
      '--keyboard', `${Math.max(0, window.innerHeight - view.height - view.offsetTop)}px`);
    pin();
    view.addEventListener('resize', pin);
    view.addEventListener('scroll', pin);
    return () => {
      view.removeEventListener('resize', pin);
      view.removeEventListener('scroll', pin);
    };
  }, [tablet]);
  // The field is inside the board, so the browser need not move the page to show it.
  useImperativeHandle(ref, () => ({ focus: () => text.current?.focus({ preventScroll: true }) }), []);

  // The browser owns the text from here on; React must not render it again.
  useLayoutEffect(() => {
    const node = text.current!;
    try {
      node.contentEditable = 'plaintext-only';
    } catch {
      node.contentEditable = 'true';
    }
    node.textContent = caption;
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(false);
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
    // Within the tap that opened it, or iPadOS shows no keyboard.
    node.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = (save: boolean) => {
    if (closed.current) return;
    closed.current = true;
    const value = (text.current?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
    // iPadOS keeps the keyboard when a focused field just disappears.
    text.current?.blur();
    if (save) onSave(value);
    else onCancel();
  };
  const finish = useRef(close);
  finish.current = close;
  // Back ends typing and keeps the words; it does not leave the app.
  useLayer(true, () => finish.current(true));

  // The board swallows taps, so tapping it would leave the keyboard open.
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!form.current?.contains(event.target as Node)) finish.current(true);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, []);

  const content = (
    <form ref={form} className={'coach-pill coach-caption' + (note ? ' note' : '') + (plain ? '' : ' step') + (tablet ? ' above-keys' : '')} data-testid="motion-caption-form" data-touch-layer=""
      onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
      onSubmit={(e) => { e.preventDefault(); close(true); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(true); }}>
      <div className="coach-caption-line">
        <div ref={text} role="textbox" tabIndex={0} spellCheck enterKeyHint="done" inputMode="text"
          className="coach-caption-text" data-testid="motion-caption-input"
          data-placeholder={hint ?? t('motionBar.captionHint')} aria-label={hint ?? t('motionBar.caption')}
          onInput={(e) => setTyped(e.currentTarget.textContent ?? '')}
          onBeforeInput={(e) => {
            const typed = (e as unknown as { data?: string | null }).data ?? '';
            const selected = getSelection()?.toString().length ?? 0;
            if ((text.current?.textContent ?? '').length - selected + typed.length > maxLength) e.preventDefault();
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              close(true);
            } else if (e.key === 'Escape') close(false);
          }} />
        {tablet && !plain && (
          <button type="button" className="coach-caption-looks" data-testid="caption-looks" aria-pressed={looks}
            onMouseDown={(e) => e.preventDefault()} onClick={() => setLooks((open) => !open)}>{t('motionBar.captionLook')}</button>
        )}
        <button type="submit" className="coach-caption-done" onMouseDown={(e) => e.preventDefault()}>{t('motionBar.done')}</button>
      </div>
      {extra?.(typed)}
      {styled && <CaptionStylePicker />}
      {styled && typed.trim() && (
        <div className="coach-title" style={{ ...titleVars(style, titleLook), alignSelf: PLACE[captionAlign(align)] }} aria-hidden="true" data-testid="caption-preview">{typed}</div>
      )}
    </form>
  );
  return host?.current ? createPortal(content, host.current) : content;
});
