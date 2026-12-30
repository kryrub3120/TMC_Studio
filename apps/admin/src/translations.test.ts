import { describe, expect, it } from 'vitest';
import { createEmptyDraft } from './site';
import { arrangeList, missingTranslation, setListTranslation, setTranslation } from './translations';

const draft = { ...createEmptyDraft('d', 'rondo'), title: 'Rondo', zone: '10 m', steps: ['A', '', 'B'] };

describe('drill translations', () => {
  it('asks only for what is filled in Polish', () => {
    expect(missingTranslation(draft, 'en')).toEqual(['title', 'zone', 'steps']);
    expect(missingTranslation({ ...draft, kind: 'throwin', zone: 'high' }, 'en')).toEqual(['title', 'steps']);
    let en = setTranslation(draft, 'en', { title: 'Rondo EN', zone: '10 m' });
    en = setListTranslation(en, 'en', 'steps', 0, 'A en');
    expect(missingTranslation(en, 'en')).toEqual(['steps']);
    en = setListTranslation(en, 'en', 'steps', 2, 'B en');
    expect(missingTranslation(en, 'en')).toEqual([]);
    expect(missingTranslation(en, 'es')).toEqual(['title', 'zone', 'steps']);
  });

  it('leaves no trace after the last text is cleared', () => {
    const en = setListTranslation(draft, 'en', 'steps', 2, 'B en');
    expect(en.translations).toEqual({ en: { steps: ['', '', 'B en'] } });
    expect(setListTranslation(en, 'en', 'steps', 2, '')).toEqual(draft);
  });

  it('keeps a translation with its Polish item when the list changes', () => {
    const en = setListTranslation(draft, 'en', 'steps', 2, 'B en');
    const moved = arrangeList(en, 'steps', ([a, b, c]) => [c!, a!, b!]);
    expect(moved.steps).toEqual(['B', 'A', '']);
    expect(moved.translations?.en?.steps).toEqual(['B en', '', '']);
    expect(arrangeList(moved, 'steps', (items) => items.slice(1)).translations).toBeUndefined();
  });
});
