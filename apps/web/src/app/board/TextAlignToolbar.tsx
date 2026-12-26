/**
 * TextAlignToolbar - floating mini-toolbar shown above a selected (not
 * editing) text element: bold, italic and alignment. Mouse-friendly
 * counterpart to the Ctrl+B/Ctrl+I/Alt+Left-Right keyboard shortcuts and the
 * context menu entries.
 * No store imports - receives everything via props.
 */

import type { TextAlign } from '@tmc/core';
import { useTranslation } from '@tmc/ui';

export interface TextAlignToolbarProps {
  visible: boolean;
  /** Page-absolute pixel position (e.g. from Konva's getClientRect), NOT a
   *  ready-made CSSProperties object — this component owns the fixed
   *  positioning + anchor transform itself. */
  style: { left: number; top: number } | null;
  align: TextAlign;
  onSetAlign: (align: TextAlign) => void;
  bold: boolean;
  italic: boolean;
  onToggleBold: () => void;
  onToggleItalic: () => void;
  /** Colour, plate and size of the text. */
  look: boolean;
  onToggleLook: () => void;
}

const ALIGN_ICONS: Record<TextAlign, React.ReactNode> = {
  left: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
      <path d="M4 6h16" /><path d="M4 12h10" /><path d="M4 18h13" />
    </svg>
  ),
  center: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
      <path d="M4 6h16" /><path d="M7 12h10" /><path d="M5.5 18h13" />
    </svg>
  ),
  right: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
      <path d="M4 6h16" /><path d="M10 12h10" /><path d="M7 18h13" />
    </svg>
  ),
  justify: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
      <path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" />
    </svg>
  ),
};

const BoldIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <path d="M6 4h6a4 4 0 0 1 0 8H6z" /><path d="M6 12h7a4 4 0 0 1 0 8H6z" />
  </svg>
);

const ItalicIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
    <path d="M11 4h6" /><path d="M7 20h6" /><path d="M14 4L10 20" />
  </svg>
);

const ALIGN_ORDER: TextAlign[] = ['left', 'center', 'right', 'justify'];
const TOOLBAR_GAP_PX = 14;

// Touch devices (coarse pointer) get 44px alignment buttons for a comfortable
// tap target; mouse/trackpad keeps the compact desktop size.
const ALIGN_TOUCH_CLASSES =
  '[@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center [@media(pointer:coarse)]:justify-center [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:p-0';

export function TextAlignToolbar({
  visible,
  style,
  align,
  onSetAlign,
  bold,
  italic,
  onToggleBold,
  onToggleItalic,
  look,
  onToggleLook,
}: TextAlignToolbarProps) {
  const { t } = useTranslation();
  if (!visible || !style || typeof document === 'undefined') return null;

  // Keep this in BoardPage's overlay tree instead of portaling to <body>.
  // During Vite hot updates the body portal could leave a stale toolbar behind,
  // which looked like a double render. This component is already rendered as a
  // sibling of the transformed canvas shell, so fixed viewport coordinates are
  // stable without a portal.
  return (
    <div
      data-testid="text-toolbar"
      className="fixed z-floating pointer-events-auto animate-fade-in [@media(pointer:coarse)]:w-max [@media(pointer:coarse)]:[--edge:150px] [@media(pointer:coarse)]:[--top:70px]"
      style={{ left: `clamp(var(--edge, 0px), ${style.left}px, 100vw - var(--edge, 0px))`, top: `max(var(--top, 0px), ${style.top}px)`, transform: `translate(-50%, calc(-100% - ${TOOLBAR_GAP_PX}px))` }}
    >
      <div className="flex items-center gap-0.5 px-1 py-0.5 bg-surface/95 backdrop-blur-md border border-border rounded-lg shadow-lg">
        <button
          type="button"
          onClick={onToggleLook}
          aria-pressed={look} data-testid="text-look-open"
          aria-label={t('captionLook.title')} data-tip={t('captionLook.title')}
          className={`p-1.5 rounded-md transition-colors ${ALIGN_TOUCH_CLASSES} ${
            look ? 'bg-surface2' : 'hover:bg-surface2'
          }`}
        >
          <span aria-hidden="true" className="block h-4 w-4 rounded-full border border-white/70"
            style={{ background: 'conic-gradient(#ffd60a, #ff7a6b, #7a3ff2, #75efd0, #ffd60a)' }} />
        </button>
        <div className="w-px h-5 bg-border mx-0.5" />
        <button
          type="button"
          onClick={onToggleBold}
          aria-label={t('textEdit.bold')} data-tip={t('textEdit.bold')}
          className={`p-1.5 rounded-md transition-colors ${ALIGN_TOUCH_CLASSES} ${
            bold ? 'text-accent bg-surface2' : 'text-muted hover:text-text hover:bg-surface2'
          }`}
        >
          <BoldIcon />
        </button>
        <button
          type="button"
          onClick={onToggleItalic}
          aria-label={t('textEdit.italic')} data-tip={t('textEdit.italic')}
          className={`p-1.5 rounded-md transition-colors ${ALIGN_TOUCH_CLASSES} ${
            italic ? 'text-accent bg-surface2' : 'text-muted hover:text-text hover:bg-surface2'
          }`}
        >
          <ItalicIcon />
        </button>

        <div className="w-px h-5 bg-border mx-0.5" />

        {ALIGN_ORDER.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => onSetAlign(a)}
            aria-label={a} data-tip={a}
            className={`p-1.5 rounded-md transition-colors ${ALIGN_TOUCH_CLASSES} ${
              align === a
                ? 'text-accent bg-surface2'
                : 'text-muted hover:text-text hover:bg-surface2'
            }`}
          >
            {ALIGN_ICONS[a]}
          </button>
        ))}
      </div>
    </div>
  );
}

export default TextAlignToolbar;
