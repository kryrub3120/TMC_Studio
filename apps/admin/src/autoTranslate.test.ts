import { describe, expect, it, vi } from 'vitest';
import { clearOutdated, needsTranslation, translateMissing, type Translate } from './autoTranslate';
import { createEmptyDraft } from './site';
import { missingTranslation, setTranslation } from './translations';
import type { Draft } from './types';

const step = (id: string, name: string) => ({ id, name, elements: [] });
const draft = {
  ...createEmptyDraft('d', 'defence'), title: 'Pressing', steps: ['A', '', 'B'],
  board: { steps: [step('s1', 'Initial Setup'), step('s2', 'Odbiór')] },
} as unknown as Draft;
const fake = () => vi.fn<Translate>(async (lang, items) =>
  items.map((item) => item.current ? `${item.current}!` : `${item.text}-${lang}`));

describe('automatic translation', () => {
  it('fills both languages, checks them once and keeps texts typed by hand', async () => {
    const translate = fake();
    const start = setTranslation(draft, 'en', { title: 'My own' });
    const next = (await translateMissing(start, translate))(start);
    expect(next.translations?.en).toEqual({ title: 'My own', steps: ['A-en!', '', 'B-en!'] });
    expect(next.translations?.es?.title).toBe('Pressing-es!');
    expect(next.board!.steps.map((item) => item.names)).toEqual([undefined, { en: 'Odbiór-en!', es: 'Odbiór-es!' }]);
    expect(missingTranslation(next, 'en')).toEqual([]);
    expect(needsTranslation(start)).toBe(true);
    expect(needsTranslation(next)).toBe(false);
    expect(translate).toHaveBeenCalledTimes(4);
    await translateMissing(next, translate);
    expect(translate).toHaveBeenCalledTimes(4);
  });

  it('does not overwrite what changed while it was working', async () => {
    const apply = await translateMissing(draft, fake());
    const latest = setTranslation({ ...draft, steps: ['A2', '', 'B'] }, 'en', { title: 'Typed' });
    const next = apply(latest);
    expect(next.steps).toEqual(['A2', '', 'B']);
    expect(next.translations?.en).toEqual({ title: 'Typed', steps: ['', '', 'B-en!'] });
  });

  it('clears only the translation of the Polish text that changed', async () => {
    const full = (await translateMissing(draft, fake()))(draft);
    const next = clearOutdated(full, { ...full, steps: ['A', '', 'B2', 'C'] });
    expect(next.translations?.en).toEqual({ title: 'Pressing-en!', steps: ['A-en!', '', '', ''] });
    expect(clearOutdated(full, { ...full, title: 'Nowy' }).translations?.es?.title).toBeUndefined();
    expect(clearOutdated(full, { ...full, players: '8' })).toEqual({ ...full, players: '8' });
  });
});
