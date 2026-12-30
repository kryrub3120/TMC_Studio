import { describe, expect, it } from 'vitest';
import { createDocument } from './serialization.js';
import { localizeBoardSteps, setStepTranslation } from './stepNames.js';

function board() {
  const doc = createDocument('Test');
  doc.steps = [{
    id: 's1', name: 'Ustawienie', names: { en: 'Setup', es: 'Colocación' }, elements: [], duration: 1000,
  }];
  return doc;
}

describe('localizeBoardSteps', () => {
  it('picks the step name in the requested language and drops names', () => {
    const source = board();
    const en = localizeBoardSteps(source, 'en');
    const es = localizeBoardSteps(source, 'es');
    const pl = localizeBoardSteps(source, 'pl');
    expect(en.steps[0]).toEqual({ id: 's1', name: 'Setup', elements: [], duration: 1000 });
    expect(es.steps[0]).toEqual({ id: 's1', name: 'Colocación', elements: [], duration: 1000 });
    expect(pl.steps[0]).toEqual({ id: 's1', name: 'Ustawienie', elements: [], duration: 1000 });
    expect(en.steps[0]).not.toHaveProperty('names');
    expect(pl.steps[0]).not.toHaveProperty('names');
  });

  it('does not change the input document', () => {
    const source = board();
    const before = JSON.parse(JSON.stringify(source));
    const result = localizeBoardSteps(source, 'en');
    expect(source).toEqual(before);
    expect(result).not.toBe(source);
    expect(result.steps).not.toBe(source.steps);
    expect(result.steps[0]).not.toBe(source.steps[0]);
  });

  it('keeps the Polish name when a translation is missing or blank', () => {
    const source = board();
    source.steps = [
      { id: 's1', name: 'Ustawienie', names: { en: '   ' }, elements: [], duration: 1000 },
      { id: 's2', name: 'Odbiór', names: {}, elements: [], duration: 1000 },
      { id: 's3', name: 'Podanie i ruch', elements: [], duration: 1000 },
    ];
    const result = localizeBoardSteps(source, 'en');
    expect(result.steps.map((step) => step.name)).toEqual(['Ustawienie', 'Odbiór', 'Podanie i ruch']);
    expect(result.steps.every((step) => !('names' in step))).toBe(true);
  });

  it('does not throw on malformed names', () => {
    const source = board();
    source.steps = [
      { id: 's1', name: 'Ustawienie', elements: [], duration: 1000 },
      { id: 's2', name: 'Odbiór', elements: [], duration: 1000 },
      { id: 's3', name: 'Podanie i ruch', elements: [], duration: 1000 },
      { id: 's4', name: 'Wycofanie i blok strzału', elements: [], duration: 1000 },
    ];
    (source.steps[0] as unknown as { names: unknown }).names = 'Setup';
    (source.steps[1] as unknown as { names: unknown }).names = null;
    (source.steps[2] as unknown as { names: unknown }).names = { en: 42, es: { text: 'Colocación' } };
    (source.steps[3] as unknown as { names: unknown }).names = ['Setup'];
    for (const language of ['en', 'es', 'pl'] as const) {
      const result = localizeBoardSteps(source, language);
      expect(result.steps.map((step) => step.name)).toEqual(['Ustawienie', 'Odbiór', 'Podanie i ruch', 'Wycofanie i blok strzału']);
      expect(result.steps.every((step) => !('names' in step))).toBe(true);
    }
  });
});

describe('setStepTranslation', () => {
  it('sets and removes one translation without touching the source', () => {
    const source = createDocument('Test');
    const id = source.steps[0]!.id;
    const both = setStepTranslation(setStepTranslation(source, id, 'en', 'Win it'), id, 'es', 'Robo');
    expect(both.steps[0]!.names).toEqual({ en: 'Win it', es: 'Robo' });
    expect(source.steps[0]).not.toHaveProperty('names');
    const onlyEs = setStepTranslation(both, id, 'en', '');
    expect(onlyEs.steps[0]!.names).toEqual({ es: 'Robo' });
    expect(setStepTranslation(onlyEs, id, 'es', '').steps[0]).not.toHaveProperty('names');
    expect(setStepTranslation(source, 'other', 'en', 'x').steps).toEqual(source.steps);
  });
});
