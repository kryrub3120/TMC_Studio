/**
 * Typing a caption. An editable text instead of an <input>: iPad browsers put
 * passwords, cards and addresses above the keyboard for every form field.
 */

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { captionAlign, CaptionStylePicker } from './CaptionStylePicker';

interface CaptionFormProps {
  caption: string;
  maxLength?: number;
  hint?: string;
  /** Without the place, colour and preview of captions. */
  plain?: boolean;
  onSave: (caption: string) => void;
  onCancel: () => void;
}

export const CaptionForm = forwardRef<{ focus: () => void }, CaptionFormProps>(function CaptionForm(
  { caption, maxLength = 48, hint, plain = false, onSave, onCancel },
  ref,
) {
  const { t } = useTranslation();
  const { color, align } = useBoardStore((s) => s.document.captionStyle) ?? {};
  const form = useRef<HTMLFormElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const closed = useRef(false);
  const [typed, setTyped] = useState(caption);
  // The field is at the top, so the browser need not move the page to show it.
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

  // The board swallows taps, so tapping it would leave the keyboard open.
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!form.current?.contains(event.target as Node)) finish.current(true);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, []);

  return (
    <form ref={form} className="coach-pill coach-caption" data-testid="motion-caption-form"
      onSubmit={(e) => { e.preventDefault(); close(true); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(true); }}>
      <div className="coach-caption-line">
        <div ref={text} role="textbox" tabIndex={0} spellCheck enterKeyHint="done" inputMode="text"
          className="coach-caption-text" data-testid="motion-caption-input"
          data-placeholder={hint ?? t('motionBar.captionHint')} aria-label={hint ?? t('motionBar.caption')}
          style={plain ? undefined : { color }}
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
        <button type="submit" className="coach-caption-done" onMouseDown={(e) => e.preventDefault()}>{t('motionBar.done')}</button>
      </div>
      {!plain && <CaptionStylePicker />}
      {!plain && typed.trim() && (
        <div className="coach-title" style={{ color, textAlign: captionAlign(align) }} aria-hidden="true" data-testid="caption-preview">{typed}</div>
      )}
    </form>
  );
});
