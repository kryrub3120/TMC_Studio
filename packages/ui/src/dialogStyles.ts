/** One look for everything inside a window: buttons, fields, links. */

const BUTTON = 'min-h-[52px] rounded-xl px-4 text-base font-bold leading-5 transition-colors disabled:cursor-not-allowed disabled:opacity-50';

/** Dark text on green: white is not readable there. */
export const PRIMARY = `${BUTTON} w-full bg-accent text-[#062016] hover:bg-accent-hover`;
export const DANGER = `${BUTTON} w-full bg-red-600 text-white hover:bg-red-700`;
export const QUIET = `${BUTTON} w-full border border-border bg-surface2 text-text hover:bg-border/60`;
export const LINK = 'min-h-11 px-1 text-[15px] font-medium text-text underline decoration-accent decoration-2 underline-offset-[5px] hover:decoration-accent-hover disabled:opacity-50';
/** 16 px, or an iPhone zooms the page in. */
export const INPUT = 'w-full min-h-[52px] rounded-xl border border-border bg-surface2 px-4 text-base text-text placeholder:text-muted/60 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent';
export const LABEL = 'flex flex-col gap-2 text-sm font-semibold text-text';
export const ERROR = 'rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-3 text-sm text-red-700 dark:text-red-300';
export const TITLE = 'text-2xl font-bold leading-[30px] text-text';
export const TEXT = 'text-[15px] leading-6 text-muted';
/** Behind a window. No blur: the pitch stays sharp. */
export const BACKDROP = 'absolute inset-0 bg-black/60';
