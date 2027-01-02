/** The sheets of paper the PDF will have: name, step number, caption and the mark. */

import { useEffect, useState, type RefObject } from 'react';
import { isDefaultStepName } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../store';
import { FRAMES } from './exportVideo';
import type { Show, ShowRenderer } from './ShowRenderer';
import type { StageAssets } from './StageSource';

interface PdfPagesProps {
  name: string;
  steps: Show['steps'];
  /** The one step on paper; all of them when missing. */
  chosen?: number;
  /** What is being painted; a change draws the sheets again. */
  source: Show;
  shape: keyof typeof FRAMES;
  draw: (assets: StageAssets) => ShowRenderer;
  assets: RefObject<StageAssets | null>;
}

/** A thumbnail needs a fraction of the pixels of the file. */
const RATIO = 0.4;

export function PdfPages({ name, steps, chosen, source, shape, draw, assets }: PdfPagesProps) {
  const { t } = useTranslation();
  const [pictures, setPictures] = useState<string[]>([]);
  const names = useBoardStore((s) => s.document.steps);

  useEffect(() => {
    let frame = 0;
    // The pitch off the screen is painted first.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (!assets.current) return;
        const renderer = draw(assets.current);
        const { width, height } = FRAMES[shape];
        const canvas = document.createElement('canvas');
        canvas.width = width * RATIO;
        canvas.height = height * RATIO;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        renderer.resize(width, height, RATIO);
        setPictures(steps.map((_, i) => {
          renderer.draw(ctx, renderer.timeline.restAt(i), { flat: true, intro: false });
          return canvas.toDataURL('image/jpeg', 0.85);
        }));
      });
    });
    return () => cancelAnimationFrame(frame);
  // `draw` is new on every render; what it draws is `source`.
  }, [source, shape]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = steps.map((_, i) => i).filter((i) => chosen === undefined || i === chosen);
  return (
    <div className="tmc-pdf-pages" data-testid="pdf-pages" data-upright={shape === 'tall' || undefined}>
      {shown.map((i) => {
        const caption = names[i]?.name;
        return (
          <figure key={i} data-testid="pdf-page">
            <div>
              <b>{name}</b>
              {steps.length > 1 && <span>{t('exportToast.pdfStep', { current: i + 1, total: steps.length })}</span>}
            </div>
            {pictures[i] && <img src={pictures[i]} alt="" />}
            <div>
              <em>{caption && !isDefaultStepName(caption) ? caption : ''}</em>
            </div>
          </figure>
        );
      })}
    </div>
  );
}
