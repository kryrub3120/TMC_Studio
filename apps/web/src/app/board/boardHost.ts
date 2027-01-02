import { createContext, type RefObject } from 'react';

/**
 * The board on screen. The bar lies under it in the editor, so what belongs on
 * the pitch (the caption field, the layers that take taps) is drawn into this.
 */
export const BoardHost = createContext<RefObject<HTMLElement | null> | null>(null);
