/**
 * ZoneTools — radial touch menu for a selected zone's fill color and opacity.
 *
 * Standalone: the parent positions this element (use ZONE_TOOLS_DIMENSIONS or
 * ZONE_TOOLS_CENTER) and decides when to mount it. Changes go through
 * useBoardStore.updateZoneStyle, so locked elements and locked groups keep
 * their look and history/autosave stay in the store. Pointer events stay
 * inside the menu, so it also works on iPad while Focus holds the viewport
 * lock.
 */

import { useEffect, type CSSProperties } from 'react';
import { isZoneElement, type ZoneElement } from '@tmc/core';
import { SHARED_COLORS, useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';

export const ZONE_TOOLS_SIZE = 276;
export const ZONE_TOOLS_CENTER = ZONE_TOOLS_SIZE / 2;
export const ZONE_TOOLS_DIMENSIONS = {
  width: ZONE_TOOLS_SIZE,
  height: ZONE_TOOLS_SIZE,
} as const;
export const ZONE_TOOLS_SWATCH_SIZE = 44;
export const ZONE_TOOLS_COLOR_RADIUS = 112;
export const ZONE_TOOLS_OPACITY_RADIUS = 56;
export const ZONE_TOOLS_COLORS: readonly string[] = SHARED_COLORS;
export const ZONE_TOOLS_OPACITIES = [0.25, 0.5, 0.75, 1] as const;

/** Center of a button on the ring (px relative to the menu's top-left). */
export function radialPosition(index: number, count: number, radius: number, offset = 0) {
  const angle = ((index + offset) / count) * Math.PI * 2;
  return {
    left: ZONE_TOOLS_CENTER + radius * Math.sin(angle),
    top: ZONE_TOOLS_CENTER - radius * Math.cos(angle),
  };
}

const RING_ANCHOR: CSSProperties = {
  position: 'absolute',
  transform: 'translate(-50%, -50%)',
};

export function ZoneTools({ zone, onClose }: { zone: ZoneElement; onClose: () => void }) {
  const { t } = useTranslation();
  const current = useBoardStore((s) => {
    const el = s.elements.find((e) => e.id === zone.id);
    return el && isZoneElement(el) ? el : zone;
  });
  const locked = useBoardStore((s) => s.isElementLocked(zone.id));
  const updateZoneStyle = useBoardStore((s) => s.updateZoneStyle);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const fill = current.fillColor?.toLowerCase();
  const apply = (patch: { fillColor?: string; opacity?: number }) => {
    if (locked) return;
    updateZoneStyle(current.id, patch);
  };

  return (
    <div
      role="group"
      aria-label={t('zoneTools.label')}
      data-testid="zone-tools"
      data-locked={locked ? 'true' : undefined}
      className="relative z-30 touch-manipulation select-none rounded-full border border-border bg-surface/95 text-text shadow-lg backdrop-blur-md"
      style={ZONE_TOOLS_DIMENSIONS}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {locked && (
        <span className="sr-only" role="status">
          {t('zoneTools.locked')}
        </span>
      )}
      <div role="group" aria-label={t('zoneTools.color')}>
        {ZONE_TOOLS_COLORS.map((color, i) => {
          const active = fill === color.toLowerCase();
          const pos = radialPosition(i, ZONE_TOOLS_COLORS.length, ZONE_TOOLS_COLOR_RADIUS);
          return (
            <button
              key={color}
              type="button"
              data-testid={`zone-tools-color-${color.slice(1)}`}
              aria-label={t('zoneTools.colorValue', { color })}
              aria-pressed={active}
              disabled={locked}
              onClick={() => apply({ fillColor: color })}
              className={`rounded-full border-2 disabled:opacity-40 ${
                active
                  ? 'border-accent ring-2 ring-accent ring-offset-1 ring-offset-surface'
                  : 'border-white/70'
              }`}
              style={{
                ...RING_ANCHOR,
                left: pos.left,
                top: pos.top,
                width: ZONE_TOOLS_SWATCH_SIZE,
                height: ZONE_TOOLS_SWATCH_SIZE,
                backgroundColor: color,
              }}
            />
          );
        })}
      </div>
      <div role="group" aria-label={t('zoneTools.opacity')}>
        {ZONE_TOOLS_OPACITIES.map((opacity, i) => {
          const percent = Math.round(opacity * 100);
          const active = Math.abs(current.opacity - opacity) < 0.01;
          const pos = radialPosition(
            i,
            ZONE_TOOLS_OPACITIES.length,
            ZONE_TOOLS_OPACITY_RADIUS,
            0.5,
          );
          return (
            <button
              key={opacity}
              type="button"
              data-testid={`zone-tools-opacity-${percent}`}
              aria-label={t('zoneTools.opacityValue', { percent })}
              aria-pressed={active}
              disabled={locked}
              onClick={() => apply({ opacity })}
              className={`rounded-full text-xs font-semibold tabular-nums disabled:opacity-40 ${
                active ? 'bg-accent text-slate-950' : 'bg-surface2 text-text'
              }`}
              style={{
                ...RING_ANCHOR,
                left: pos.left,
                top: pos.top,
                width: ZONE_TOOLS_SWATCH_SIZE,
                height: ZONE_TOOLS_SWATCH_SIZE,
              }}
            >
              {percent}%
            </button>
          );
        })}
      </div>
      <button
        type="button"
        data-testid="zone-tools-close"
        aria-label={t('zoneTools.close')}
        onClick={onClose}
        className="flex items-center justify-center rounded-full bg-surface2 text-text active:bg-accent active:text-slate-950"
        style={{
          ...RING_ANCHOR,
          left: ZONE_TOOLS_CENTER,
          top: ZONE_TOOLS_CENTER,
          width: ZONE_TOOLS_SWATCH_SIZE,
          height: ZONE_TOOLS_SWATCH_SIZE,
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}
