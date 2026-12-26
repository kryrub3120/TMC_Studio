import React from 'react';
import { useTranslation } from './i18n.js';

export interface CloseButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /**
   * The name of the screen this leads back to ("Board", "Show", "Account"): the button
   * is then "← Board". Without it the button is an X, for a bar, a panel or a window.
   */
  back?: string;
}

/**
 * The one way to close or to go back. Both shapes are 48 px high and belong in the
 * top right corner; the caller only places it. The click area reaches 6 px further.
 */
export const CloseButton = React.forwardRef<HTMLButtonElement, CloseButtonProps>(function CloseButton(
  { back, className = '', 'aria-label': label, ...rest }, ref,
) {
  const { t } = useTranslation();
  return (
    <button type="button" ref={ref} {...rest}
      aria-label={label ?? (back ? t('common.backTo', { name: back }) : t('common.close'))}
      className={`relative flex h-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#7f93b8] bg-[#2a3d60] text-white after:absolute after:-inset-1.5 hover:bg-[#344a73] ${back ? 'gap-2 pl-[13px] pr-[18px] text-base font-bold' : 'w-12'} ${className}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={back ? 'M19 12H5M11 6l-6 6 6 6' : 'M6 6l12 12M18 6L6 18'} />
      </svg>
      {back && <span className="whitespace-nowrap">{back}</span>}
    </button>
  );
});
