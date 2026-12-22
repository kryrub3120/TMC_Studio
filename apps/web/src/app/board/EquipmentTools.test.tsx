import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EquipmentElement } from '@tmc/core';
import { LanguageProvider, SHARED_COLORS, type Language } from '@tmc/ui';
import { en } from '../../../../../packages/ui/src/locales/en';
import { pl } from '../../../../../packages/ui/src/locales/pl';
import { es } from '../../../../../packages/ui/src/locales/es';
import { useBoardStore } from '../../store';
import { EquipmentTools, runEquipmentToolAction } from './EquipmentTools';

const locales = { en, pl, es } as const;
const languages: Language[] = ['en', 'pl', 'es'];
const EDIT_BUTTONS = [
  'smaller',
  'larger',
  'rotate-left',
  'rotate-right',
  'color-prev',
  'color-next',
] as const;

function ladder(overrides: Partial<EquipmentElement> = {}): EquipmentElement {
  return {
    id: 'ladder-1',
    type: 'equipment',
    equipmentType: 'ladder',
    variant: 'standard',
    position: { x: 100, y: 100 },
    rotation: 0,
    color: '#eab308',
    scale: 1,
    ...overrides,
  };
}

function seed(element: EquipmentElement) {
  useBoardStore.setState({
    elements: [element],
    selectedIds: [element.id],
    groups: [],
    history: [],
    historyIndex: -1,
    isContinuous: false,
  });
}

function current(): EquipmentElement {
  return useBoardStore.getState().elements[0] as EquipmentElement;
}

function render(language: Language, equipment: EquipmentElement): string {
  return renderToStaticMarkup(
    <LanguageProvider initialLanguage={language}>
      <EquipmentTools equipment={equipment} onClose={() => {}} />
    </LanguageProvider>,
  );
}

function buttonTag(html: string, testId: string): string {
  return html.match(new RegExp(`<button[^>]*data-testid="${testId}"[^>]*>`))?.[0] ?? '';
}

describe('EquipmentTools', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it.each(languages)('renders touch-friendly ladder controls with %s labels', (language) => {
    const element = ladder();
    seed(element);
    const html = render(language, element);
    const copy = locales[language].equipmentTools;

    expect(html).toContain('data-testid="equipment-tools"');
    expect(html).toContain('data-touch-layer=""');
    expect(html).toContain('data-equipment-type="ladder"');
    expect(html).toContain('data-locked="false"');
    expect(html).toContain(`aria-label="${copy.label}"`);
    expect(html).toContain(`aria-label="${copy.smaller}"`);
    expect(html).toContain(`aria-label="${copy.larger}"`);
    expect(html).toContain(`aria-label="${copy.rotateLeft}"`);
    expect(html).toContain(`aria-label="${copy.rotateRight}"`);
    expect(html).toContain(`aria-label="${copy.previousColor}"`);
    expect(html).toContain(`aria-label="${copy.nextColor}"`);
    expect(html).toContain(`aria-label="${copy.lock}"`);
    expect(html).toContain(`aria-label="${copy.close}"`);
    expect(html).toContain(copy.sizeValue.replace('{{percent}}', '100'));
    expect(html).toContain(copy.rotationValue.replace('{{degrees}}', '0'));
    expect(html).toContain(copy.colorValue.replace('{{color}}', '#eab308'));
    expect(html).toContain('#eab308');
    expect(html).not.toContain('equipmentTools.');

    for (const testId of EDIT_BUTTONS) {
      const tag = buttonTag(html, `equipment-tools-${testId}`);
      expect(tag).toContain('min-h-11');
      expect(tag).toContain('min-w-11');
      expect(tag).not.toContain(' disabled=""');
      expect(tag).not.toContain('aria-label="equipmentTools.');
    }
    expect(buttonTag(html, 'equipment-tools-lock')).not.toContain(' disabled=""');
    expect(buttonTag(html, 'equipment-tools-close')).not.toContain(' disabled=""');
    expect(html).not.toContain('data-testid="equipment-tools-locked"');
  });

  it('disables edits on a locked iPad Focus selection and offers unlock', () => {
    const element = ladder({ locked: true });
    seed(element);
    const html = render('en', element);
    const copy = locales.en.equipmentTools;

    expect(html).toContain('data-locked="true"');
    expect(html).toContain(`aria-label="${copy.unlock}"`);
    expect(html).not.toContain(`aria-label="${copy.lock}"`);
    expect(html).toContain('data-testid="equipment-tools-locked"');
    expect(html).toContain(copy.lockedHint);

    for (const testId of EDIT_BUTTONS) {
      expect(buttonTag(html, `equipment-tools-${testId}`)).toContain(' disabled=""');
    }
    const lock = buttonTag(html, 'equipment-tools-lock');
    expect(lock).not.toContain(' disabled=""');
    expect(lock).toContain('aria-pressed="true"');
    expect(buttonTag(html, 'equipment-tools-close')).not.toContain(' disabled=""');
  });

  it('keeps equipment in a locked group unedited', () => {
    const element = ladder();
    useBoardStore.setState({
      elements: [element],
      selectedIds: [element.id],
      groups: [{
        id: 'g1',
        name: 'Locked group',
        memberIds: [element.id],
        locked: true,
        visible: true,
      }],
    });

    runEquipmentToolAction(element, 'rotateRight');
    runEquipmentToolAction(element, 'colorNext');
    expect(current().rotation).toBe(0);
    expect(current().color).toBe('#eab308');

    runEquipmentToolAction(element, 'toggleLock');
    expect(useBoardStore.getState().groups[0].locked).toBe(true);
    runEquipmentToolAction(element, 'rotateRight');
    expect(current().rotation).toBe(0);
  });

  it('renders the current ladder size, rotation and color values', () => {
    const element = ladder({ scale: 1.75, rotation: 270, color: '#3b82f6' });
    seed(element);
    const html = render('pl', element);

    expect(html).toContain('175%');
    expect(html).toContain('270°');
    expect(html).toContain('background-color:#3b82f6');
    expect(html).toContain('Kolor: #3b82f6');
  });

  it('edits a selected ladder size, rotation and color through store actions', () => {
    const element = ladder();
    seed(element);

    runEquipmentToolAction(element, 'larger');
    expect(current().scale).toBeCloseTo(1.1);
    runEquipmentToolAction(element, 'smaller');
    expect(current().scale).toBeCloseTo(1);

    runEquipmentToolAction(element, 'rotateRight');
    expect(current().rotation).toBe(15);
    runEquipmentToolAction(element, 'rotateLeft');
    expect(current().rotation).toBe(0);

    runEquipmentToolAction(element, 'colorNext');
    expect(current().color).toBe(SHARED_COLORS[6]);
    runEquipmentToolAction(element, 'colorPrev');
    expect(current().color).toBe(SHARED_COLORS[5]);
  });

  it('blocks size, rotation and color changes while locked, then unlocks', () => {
    const element = ladder();
    seed(element);

    runEquipmentToolAction(element, 'toggleLock');
    expect(current().locked).toBe(true);

    runEquipmentToolAction(element, 'larger');
    runEquipmentToolAction(element, 'rotateRight');
    runEquipmentToolAction(element, 'colorNext');
    expect(current().scale).toBe(1);
    expect(current().rotation).toBe(0);
    expect(current().color).toBe('#eab308');

    runEquipmentToolAction(element, 'toggleLock');
    expect(current().locked).toBe(false);
    runEquipmentToolAction(element, 'colorNext');
    expect(current().color).toBe(SHARED_COLORS[6]);
  });

  it('does nothing when the equipment is not the single selection', () => {
    const element = ladder();
    seed(element);
    useBoardStore.setState({ selectedIds: [] });

    runEquipmentToolAction(element, 'larger');
    runEquipmentToolAction(element, 'toggleLock');
    expect(current().scale).toBe(1);
    expect(current().locked).toBeUndefined();
  });

  it('has all equipmentTools texts in EN, PL and ES', () => {
    const keys = Object.keys(en.equipmentTools) as (keyof typeof en.equipmentTools)[];
    for (const language of languages) {
      for (const key of keys) {
        const value = locales[language].equipmentTools[key];
        expect(typeof value).toBe('string');
        expect(value.trim().length).toBeGreaterThan(0);
      }
      expect(Object.keys(locales[language].equipmentTools).sort()).toEqual([...keys].sort());
    }
  });
});
