/** The coach's own animation in 2.5D, playing inside the Pro card of the price list. */

import { useEffect, useRef, useState } from 'react';
import { useBoardStore } from '../store';
import { useUIStore } from '../store/useUIStore';
import { buildShow } from './buildShow';
import { ShowRenderer } from './ShowRenderer';
import { StageSource, type StageAssets } from './StageSource';

const NOTHING_HIDDEN: ReadonlySet<string> = new Set();

export default function ShowPreview() {
  const [show] = useState(() => {
    const { document, currentStepIndex, elements } = useBoardStore.getState();
    const { layerVisibility, stepDuration } = useUIStore.getState();
    return buildShow({ document, currentStepIndex, elements, layers: layerVisibility, hiddenIds: NOTHING_HIDDEN, stepDuration, mark: true });
  });
  const canvas = useRef<HTMLCanvasElement>(null);
  const assets = useRef<StageAssets>(null);

  useEffect(() => {
    let frame = 0;
    let start: number | undefined;
    let renderer: ShowRenderer | null = null;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = (now: number) => {
      const node = canvas.current;
      const ctx = node?.getContext('2d');
      if (!node || !ctx || !assets.current) return;
      if (node.clientWidth) {
        const ratio = Math.min(2, devicePixelRatio || 1);
        if (node.width !== Math.round(node.clientWidth * ratio)) {
          node.width = Math.round(node.clientWidth * ratio);
          node.height = Math.round(node.clientHeight * ratio);
        }
        renderer ??= new ShowRenderer(show, assets.current);
        renderer.resize(node.clientWidth, node.clientHeight, ratio);
        start ??= now;
        const { duration } = renderer.timeline;
        renderer.draw(ctx, still ? duration : (now - start) % (duration + 800), { flat: false });
        if (still) return;
      }
      frame = requestAnimationFrame(tick);
    };
    // Texts on the off-screen board measure themselves after its first render.
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(tick); });
    return () => cancelAnimationFrame(frame);
  }, [show]);

  return (
    <>
      <canvas ref={canvas} data-testid="pricing-preview" aria-hidden="true" className="block aspect-video w-full rounded-lg" />
      <StageSource ref={assets} steps={show.steps} pitchConfig={show.pitchConfig} pitchSettings={show.pitchSettings} accent={show.captionStyle?.color} />
    </>
  );
}
