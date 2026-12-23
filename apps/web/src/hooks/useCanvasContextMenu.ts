/**
 * Hook for managing canvas context menu state
 * PR-UX-5: Canvas Context Menu
 */

import { useState, useCallback } from 'react';

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  elementId: string | null;
  /** Counts the openings, so that a second right click starts the wheel anew. */
  seq: number;
}

export function useCanvasContextMenu() {
  const [menuState, setMenuState] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    elementId: null,
    seq: 0,
  });

  const showMenu = useCallback((x: number, y: number, elementId: string | null) => {
    setMenuState((prev) => ({ visible: true, x, y, elementId, seq: prev.seq + 1 }));
  }, []);

  const hideMenu = useCallback(() => {
    setMenuState((prev) => ({ ...prev, visible: false }));
  }, []);

  return { menuState, showMenu, hideMenu };
}
