/** The look of the text chosen on the board, at the foot of the screen until it is closed. */

import { createPortal } from 'react-dom';
import { useTranslation } from '@tmc/ui';
import { CaptionStylePicker } from './CaptionStylePicker';

export function TextLookSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation();
  return createPortal(
    <div className="caption-sheet" role="dialog" aria-label={t('captionLook.title')} data-testid="text-look" data-touch-layer=""
      onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <button type="button" className="caption-sheet-close" aria-label={t('captionLook.close')} onClick={onClose}>×</button>
      <CaptionStylePicker target={id} />
    </div>,
    document.body,
  );
}
