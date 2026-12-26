import { useSyncExternalStore } from 'react';
import { BOARD_FONT_STACK } from '@tmc/core';

/** Until the face has loaded; a change of family makes Konva measure and draw again. */
const FALLBACK = "'Arial Narrow', system-ui, sans-serif";
/** Letters of both subsets, so that the Polish ones are loaded, too. */
const SAMPLE = 'AaĄąŁłŻżÑñ0123';

let ready = false;
let loading = false;
const listeners = new Set<() => void>();

function load(): void {
  if (loading || typeof document === 'undefined' || !document.fonts?.load) return;
  loading = true;
  Promise.all(['600', '700'].map((weight) => document.fonts.load(`${weight} 20px 'Barlow Condensed'`, SAMPLE)))
    .then(() => {
      ready = true;
      listeners.forEach((listener) => listener());
    })
    .catch(() => {
      loading = false;
    });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  load();
  return () => { listeners.delete(listener); };
};

export function useBoardFont(): string {
  return useSyncExternalStore(subscribe, () => (ready ? BOARD_FONT_STACK : FALLBACK), () => FALLBACK);
}
