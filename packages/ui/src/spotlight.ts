/** Rings a real button of the editor for a moment, with a small "Here" beside it. */
export const findVisible = (selector: string): HTMLElement | null =>
  Array.from(document.querySelectorAll<HTMLElement>(selector)).find((element) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden';
  }) ?? null;

let clear: (() => void) | null = null;

export function spotlight(element: HTMLElement, label: string): void {
  clear?.();
  const box = element.getBoundingClientRect();
  const ring = document.createElement('div');
  ring.dataset.testid = 'spotlight';
  ring.className = 'pointer-events-none fixed z-[1000] rounded-xl ring-4 ring-accent';
  Object.assign(ring.style, {
    left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`,
  });
  const tag = document.createElement('span');
  tag.textContent = label;
  tag.className = 'absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-accent px-3 py-1.5 text-sm font-extrabold text-[#062016]';
  tag.classList.add(box.bottom + 48 < window.innerHeight ? 'top-full' : 'bottom-full', 'my-2');
  ring.appendChild(tag);
  document.body.appendChild(ring);

  const timer = window.setTimeout(() => clear?.(), 4000);
  const stop = () => clear?.();
  // The next click anywhere ends it; wait so that this click does not.
  const later = window.setTimeout(() => window.addEventListener('pointerdown', stop, { once: true }), 0);
  clear = () => {
    window.clearTimeout(timer);
    window.clearTimeout(later);
    window.removeEventListener('pointerdown', stop);
    ring.remove();
    clear = null;
  };
}
