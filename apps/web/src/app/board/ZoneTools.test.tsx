import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ZoneElement } from '@tmc/core';
import { LanguageProvider, SHARED_COLORS, type Language } from '@tmc/ui';
import { en } from '../../../../../packages/ui/src/locales/en';
import { pl } from '../../../../../packages/ui/src/locales/pl';
import { es } from '../../../../../packages/ui/src/locales/es';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import {
  ZONE_TOOLS_CENTER,
  ZONE_TOOLS_COLOR_RADIUS,
  ZONE_TOOLS_COLORS,
  ZONE_TOOLS_DIMENSIONS,
  ZONE_TOOLS_OPACITIES,
  ZONE_TOOLS_OPACITY_RADIUS,
  ZONE_TOOLS_SIZE,
  ZONE_TOOLS_SWATCH_SIZE,
  ZoneTools,
  radialPosition,
} from './ZoneTools';

const zone: ZoneElement = {
  id: 'zone-1',
  type: 'zone',
  position: { x: 40, y: 60 },
  width: 120,
  height: 90,
  shape: 'rect',
  fillColor: '#3b82f6',
  opacity: 0.5,
};

function render(language: Language, element: ZoneElement = zone) {
  return renderToStaticMarkup(
    <LanguageProvider initialLanguage={language}>
      <ZoneTools zone={element} onClose={() => {}} />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  useBoardStore.setState({
    elements: [zone],
    groups: [],
    history: [],
    historyIndex: -1,
    isContinuous: false,
    selectedIds: [],
    markDirty: vi.fn(),
  });
  useUIStore.setState({ focusMode: false, viewportLocked: false });
});

afterEach(() => {
  useUIStore.setState({ focusMode: false, viewportLocked: false });
});

describe('ZoneTools', () => {
  it('exports its dimensions and keeps 44px touch targets inside the 276px ring', () => {
    expect(ZONE_TOOLS_SIZE).toBe(276);
    expect(ZONE_TOOLS_DIMENSIONS).toEqual({ width: 276, height: 276 });
    expect(ZONE_TOOLS_COLORS).toEqual(SHARED_COLORS);
    expect(ZONE_TOOLS_SWATCH_SIZE).toBeGreaterThanOrEqual(44);
    const half = ZONE_TOOLS_SWATCH_SIZE / 2;
    const points = [
      ...ZONE_TOOLS_COLORS.map((_, i) =>
        radialPosition(i, ZONE_TOOLS_COLORS.length, ZONE_TOOLS_COLOR_RADIUS),
      ),
      ...ZONE_TOOLS_OPACITIES.map((_, i) =>
        radialPosition(i, ZONE_TOOLS_OPACITIES.length, ZONE_TOOLS_OPACITY_RADIUS, 0.5),
      ),
      { left: ZONE_TOOLS_CENTER, top: ZONE_TOOLS_CENTER },
    ];
    for (const p of points) {
      expect(p.left - half).toBeGreaterThanOrEqual(0);
      expect(p.top - half).toBeGreaterThanOrEqual(0);
      expect(p.left + half).toBeLessThanOrEqual(ZONE_TOOLS_SIZE);
      expect(p.top + half).toBeLessThanOrEqual(ZONE_TOOLS_SIZE);
    }
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const distance = Math.hypot(
          points[i].left - points[j].left,
          points[i].top - points[j].top,
        );
        expect(distance).toBeGreaterThanOrEqual(ZONE_TOOLS_SWATCH_SIZE);
      }
    }
  });

  it.each([
    ['en', en, 'Zone options', 'Opacity 50%'],
    ['pl', pl, 'Ustawienia strefy', 'Przezroczystość 50%'],
    ['es', es, 'Opciones de la zona', 'Opacidad 50%'],
  ] as const)(
    'renders the radial color and opacity controls in %s',
    (language, dict, label, opacity50) => {
      const html = render(language as Language);
      expect(dict.zoneTools.label).toBe(label);
      expect(html).toContain(`aria-label="${label}"`);
      expect(html).toContain(`aria-label="${opacity50}"`);
      expect(html.match(/data-testid="zone-tools-color-/g)).toHaveLength(8);
      expect(html.match(/data-testid="zone-tools-opacity-/g)).toHaveLength(4);
      expect(html).toContain('data-testid="zone-tools-close"');
      expect(html).toContain('width:276px;height:276px');
      expect(html).toMatch(/data-testid="zone-tools-color-3b82f6"[^>]*aria-pressed="true"/);
      expect(html).toMatch(/data-testid="zone-tools-opacity-50"[^>]*aria-pressed="true"/);
    },
  );

  it('disables color and opacity while the zone is locked and ignores updates', () => {
    useBoardStore.setState({ elements: [{ ...zone, locked: true }] });
    const html = render('pl', { ...zone, locked: true });
    expect(html).toContain('data-locked="true"');
    expect(html).toContain('Odblokuj strefę, aby zmienić kolor lub przezroczystość');
    expect(html.match(/disabled=""/g)).toHaveLength(12);
    useBoardStore.getState().updateZoneStyle(zone.id, { fillColor: '#ff0000', opacity: 1 });
    expect(useBoardStore.getState().elements[0]).toMatchObject({
      fillColor: '#3b82f6',
      opacity: 0.5,
    });
  });

  it('respects a locked group and stays usable while iPad Focus locks the viewport', () => {
    useBoardStore.setState({
      groups: [{ id: 'g1', name: 'Group', memberIds: [zone.id], locked: true, visible: true }],
    });
    const lockedHtml = render('en');
    expect(lockedHtml).toContain('data-locked="true"');
    expect(lockedHtml.match(/disabled=""/g)).toHaveLength(12);

    useBoardStore.setState({ groups: [] });
    useUIStore.setState({ focusMode: true, viewportLocked: true });
    const focusHtml = render('en');
    expect(focusHtml).not.toContain('data-locked="true"');
    expect(focusHtml).not.toContain('disabled=""');
  });

  it('applies fill color and opacity through the board store with history', () => {
    const html = render('en');
    expect(html).not.toContain('disabled=""');
    useBoardStore.getState().updateZoneStyle(zone.id, { fillColor: '#eab308', opacity: 0.75 });
    expect(useBoardStore.getState().elements[0]).toMatchObject({
      fillColor: '#eab308',
      opacity: 0.75,
    });
    expect(useBoardStore.getState().history).toHaveLength(1);
  });
});
