/**
 * The board is an app screen, not a page: a finger must never drag the whole
 * screen, and the on-screen keyboard must not leave it moved up with a strip
 * of the page showing below (iPadOS does both even without anything to scroll).
 */

import { useEffect } from 'react';

const SCROLLS = /auto|scroll/;

/** Can this place scroll by itself, or does it need the movement (sliders, text)? */
export function takesTouchMove(target: EventTarget | null): boolean {
  for (let node = target instanceof Element ? target : null; node && node !== document.body; node = node.parentElement) {
    if (node.matches('input, textarea, select, [contenteditable]')) return true;
    const style = getComputedStyle(node);
    if (SCROLLS.test(style.overflowY) && node.scrollHeight > node.clientHeight) return true;
    if (SCROLLS.test(style.overflowX) && node.scrollWidth > node.clientWidth) return true;
  }
  return false;
}

const isTyping = () => document.activeElement?.matches('input, textarea, [contenteditable]') === true;

/** The keyboard slides away for up to half a second, and nothing tells when it is done. */
const SETTLE_AFTER_MS = [60, 250, 500, 900, 1500];

/** What the browser says about the visible part of the page. */
export interface ScreenState {
  scrollY: number;
  /** How far the visible part is moved down the page, without a pinch zoom. */
  offsetTop: number;
  height: number;
  /** The height at this width before typing; unknown after a rotation with the keyboard open. */
  fullHeight?: number;
}

/** Which marks of the keyboard are left on the screen after typing. */
export function leftByKeyboard({ scrollY, offsetTop, height, fullHeight }: ScreenState) {
  return {
    moved: Math.abs(scrollY) > 0.5 || Math.abs(offsetTop) > 0.5,
    short: fullHeight === undefined || height < fullHeight - 4,
  };
}

/** iPadOS ignores a scroll to the top when it thinks the page is there, so go away from it first. */
function scrollBack(root: HTMLElement): void {
  root.classList.remove('screen-lock');
  document.body.style.minHeight = 'calc(100% + 2px)';
  window.scrollTo(0, 1);
  window.scrollTo(0, 0);
  document.body.style.minHeight = '';
  root.classList.add('screen-lock');
  window.scrollTo(0, 0);
}

/** A full-screen element that goes and comes back makes WebKit measure the screen again. */
function measureAgain(): void {
  const page = document.querySelector<HTMLElement>('.board-page');
  if (!page) return;
  page.style.display = 'none';
  void page.offsetHeight;
  page.style.display = '';
}

export function useScreenLock(): void {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('screen-lock');
    const onMove = (event: TouchEvent) => {
      if (event.cancelable && event.touches.length === 1 && !takesTouchMove(event.target)) event.preventDefault();
    };
    // Heights by width: turning the tablet gives another screen.
    const fullHeights = new Map<number, number>();
    const remember = () => {
      if (!isTyping()) fullHeights.set(innerWidth, Math.max(innerHeight, fullHeights.get(innerWidth) ?? 0));
    };
    remember();

    let timers: number[] = [];
    let typed = false;
    let attempts = 0;
    const repair = () => {
      if (isTyping()) return;
      const view = window.visualViewport;
      const zoomed = Math.abs((view?.scale ?? 1) - 1) > 0.01;
      const left = leftByKeyboard({
        scrollY: window.scrollY,
        offsetTop: zoomed ? 0 : view?.offsetTop ?? 0,
        height: innerHeight,
        fullHeight: fullHeights.get(innerWidth),
      });
      if (typed && left.short) measureAgain();
      // Scrolling back is a scroll too: give up when the browser does not listen.
      if (!left.moved) attempts = 0;
      else if (attempts++ < 10) scrollBack(root);
    };
    const settle = () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers = SETTLE_AFTER_MS.map((ms, i) => window.setTimeout(() => {
        repair();
        if (i < SETTLE_AFTER_MS.length - 1) return;
        typed = isTyping();
        remember();
      }, ms));
    };
    const onFocus = () => { typed ||= isTyping(); };
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', settle);
    window.addEventListener('scroll', settle, { passive: true });
    window.addEventListener('resize', settle);
    window.visualViewport?.addEventListener('resize', settle);
    window.visualViewport?.addEventListener('scroll', settle);
    settle();
    return () => {
      root.classList.remove('screen-lock');
      timers.forEach((timer) => window.clearTimeout(timer));
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', settle);
      window.removeEventListener('scroll', settle);
      window.removeEventListener('resize', settle);
      window.visualViewport?.removeEventListener('resize', settle);
      window.visualViewport?.removeEventListener('scroll', settle);
    };
  }, []);
}
