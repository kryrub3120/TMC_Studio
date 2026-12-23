/** The place beside the pitch where the library is shown; the library itself lives with the dialogs. */

import { useEffect, useRef } from 'react';
import { create } from 'zustand';

export const useLibrarySlot = create<{ slot: HTMLElement | null }>(() => ({ slot: null }));

export function LibrarySlot({ isWide }: { isWide: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    useLibrarySlot.setState({ slot: ref.current });
    return () => useLibrarySlot.setState({ slot: null });
  }, []);
  return <div ref={ref} className="work-slot" data-wide={isWide} data-testid="panel-library" />;
}
