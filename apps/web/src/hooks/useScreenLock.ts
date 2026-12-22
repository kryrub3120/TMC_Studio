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

export function useScreenLock(): void {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('screen-lock');
    const onMove = (event: TouchEvent) => {
      if (event.cancelable && event.touches.length === 1 && !takesTouchMove(event.target)) event.preventDefault();
    };
    let timer = 0;
    const settle = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!isTyping()) window.scrollTo(0, 0);
      }, 60);
    };
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('focusout', settle);
    window.addEventListener('scroll', settle, { passive: true });
    window.visualViewport?.addEventListener('resize', settle);
    settle();
    return () => {
      root.classList.remove('screen-lock');
      window.clearTimeout(timer);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('focusout', settle);
      window.removeEventListener('scroll', settle);
      window.visualViewport?.removeEventListener('resize', settle);
    };
  }, []);
}
