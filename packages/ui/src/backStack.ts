/**
 * One list of everything that is open over the board, the newest last. The back
 * button of the browser (and the back gesture) closes the newest one, one step a
 * press, instead of leaving the app.
 *
 * Each open layer owns one history entry with the same address. The registry only
 * counts them: whatever closes a layer (its button, Escape), the entry goes too.
 */
import { useEffect, useRef } from 'react';

export interface LayerOptions {
  /** Escape closes it here. Leave off when the component already handles Escape. */
  escape?: boolean;
}

interface Layer {
  close: () => void;
  escape: boolean;
}

const layers: Layer[] = [];
/** Asks "leave the app?". Set only by the editor, and not on the desktop build. */
let exitPrompt: (() => void) | null = null;
/** True when the extra entry under the board exists, so the next back asks first. */
let armed = false;
/** False in a tab opened straight on the board: there is no page to go back to. */
let pageBehind = false;
/** True while our own history.go() is on its way. */
let travelling: ReturnType<typeof setTimeout> | null = null;
/** True once another page is on its way: a step in the history now would cancel it. */
let leaving = false;
/** Our entries that still exist in front of the current one. */
let ahead = 0;
let scheduled = false;
let started = false;
let escapeBlocked: () => boolean = () => false;

const level = (): number => Number(window.history.state?.tmcLayer) || 0;
const wanted = () => layers.length + (armed ? 1 : 0);

function sync() {
  scheduled = false;
  if (travelling !== null || leaving) return;
  const current = level();
  seen = current;
  const target = wanted();
  if (target < current) return go(target - current);
  if (target === current) return;
  // Just came back from them: step forward again instead of adding new ones.
  if (ahead >= target - current) return go(target - current);
  // Chrome skips over entries added before the first click, so wait for one.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  for (let next = current + 1; next <= target; next++) {
    window.history.pushState({ ...window.history.state, tmcLayer: next }, '');
  }
  ahead = 0;
  seen = target;
}

function go(delta: number) {
  // A popstate that never comes must not stop the registry for good.
  travelling = setTimeout(() => { travelling = null; sync(); }, 1000);
  ahead = Math.max(0, ahead - delta);
  window.history.go(delta);
}

function schedule() {
  if (scheduled || typeof window === 'undefined') return;
  scheduled = true;
  queueMicrotask(sync);
}

/** The entry we are on after each popstate. */
let seen = 0;

function onPopState() {
  const now = level();
  if (travelling !== null) {
    clearTimeout(travelling);
    travelling = null;
    seen = now;
    return sync();
  }
  const back = seen - now;
  seen = now;
  if (back <= 0) return schedule();
  ahead += back;
  const closing = layers.slice(-back).reverse();
  if (back > closing.length && armed) {
    armed = false;
    ahead = 0;
    exitPrompt?.();
  }
  closing.forEach((layer) => layer.close());
  // After React has taken the closed layers off the list.
  setTimeout(sync, 0);
}

/** Every click or key arms the question again; the browser counts these as the user's own. */
function onGesture(event: Event) {
  if (event instanceof KeyboardEvent && event.key === 'Escape') return;
  if (exitPrompt && !armed && !promptOpen) armed = true;
  // The handler of this very event may open a layer: count after it.
  setTimeout(sync, 0);
}

let promptOpen = false;

function onEscape(event: KeyboardEvent) {
  const top = layers[layers.length - 1];
  if (event.key !== 'Escape' || event.defaultPrevented || !top?.escape || escapeBlocked()) return;
  if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  top.close();
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  seen = level();
  // A reload keeps the entry we were on: its extra entry is still there.
  armed = seen > 0;
  window.addEventListener('popstate', onPopState);
  // The page came back from the browser's memory just as it was left.
  window.addEventListener('pageshow', () => { leaving = false; });
  window.addEventListener('pointerup', onGesture, true);
  window.addEventListener('keydown', onGesture, true);
}

// Added when the module loads, so it runs before any shortcut has had a chance to
// clear the selection that the guard looks at.
if (typeof window !== 'undefined') window.addEventListener('keydown', onEscape, true);

/** Adds a layer; the returned function takes it off the list. */
export function addLayer(close: () => void, options: LayerOptions = {}): () => void {
  start();
  const layer = { close, escape: Boolean(options.escape) };
  layers.push(layer);
  schedule();
  return () => {
    const at = layers.indexOf(layer);
    if (at < 0) return;
    layers.splice(at, 1);
    schedule();
  };
}

/**
 * While `open`, back (and Escape with `escape`) calls `close`. A layer that must
 * not be closed right now passes no `close`: back then stays where it is.
 */
export function useLayer(open: boolean, close: (() => void) | undefined, { escape }: LayerOptions = {}) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return;
    return addLayer(() => latest.current?.(), { escape });
  }, [open, escape]);
}

/** Escape first ends what is going on on the pitch (a selection, drawing). */
export function setEscapeGuard(blocked: () => boolean) {
  escapeBlocked = blocked;
}

/** `ask` opens the "leave the app?" question; `open` tells whether it is on screen. */
export function setExitPrompt(ask: (() => void) | null) {
  start();
  exitPrompt = ask;
  if (ask) pageBehind = window.history.length > 1;
  if (!ask) {
    armed = false;
    schedule();
  }
}

/** The same question for a way out that is a button. False where nothing asks (desktop). */
export function askToLeave() {
  exitPrompt?.();
  return exitPrompt !== null;
}

/** Closing the question means "stay": the next back asks again. */
export function setExitPromptOpen(open: boolean) {
  promptOpen = open;
  if (open || !exitPrompt) return;
  armed = true;
  schedule();
}

/** Whether "leave" can go back, or has to open another page. */
export function hasPageBehind() {
  return pageBehind;
}

/** Opens another page from inside an open layer (a menu), whose own entry gives way to it. */
export function openPage(href: string) {
  start();
  leaving = true;
  if (level() > 0) window.location.replace(href);
  else window.location.assign(href);
}

/** Tests only. */
export function resetBackStack() {
  layers.length = 0;
  exitPrompt = null;
  armed = false;
  pageBehind = false;
  promptOpen = false;
  ahead = 0;
  seen = 0;
  scheduled = false;
  leaving = false;
  if (travelling !== null) clearTimeout(travelling);
  travelling = null;
}
