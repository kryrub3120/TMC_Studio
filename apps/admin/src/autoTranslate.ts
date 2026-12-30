import { isDefaultStepName, setStepTranslation } from '@tmc/core';
import {
  TRANSLATED_LISTS, TRANSLATED_TEXTS, type Draft, type TranslatedList, type TranslatedText, type TranslationLang,
} from './types';
import { setListTranslation, setTranslation, translatable } from './translations';

export interface TranslationItem { field: string; text: string; current?: string }
export type Translate = (language: TranslationLang, items: TranslationItem[]) => Promise<string[]>;

interface Slot {
  field: string;
  polish: (draft: Draft) => string | undefined;
  value: (draft: Draft, lang: TranslationLang) => string | undefined;
  set: (draft: Draft, lang: TranslationLang, value: string) => Draft;
}

/** Every Polish text of the drill, the step names on the drawing included. */
function slots(draft: Draft): Slot[] {
  const texts = translatable(draft).flatMap((field): Slot[] => {
    if (typeof draft[field] === 'string') {
      const key = field as TranslatedText;
      return [{
        field: key, polish: (d) => d[key], value: (d, lang) => d.translations?.[lang]?.[key],
        set: (d, lang, value) => setTranslation(d, lang, { [key]: value }),
      }];
    }
    const key = field as TranslatedList;
    return draft[key].flatMap((polish, index) => polish.trim() ? [{
      field: key, polish: (d: Draft) => d[key][index], value: (d: Draft, lang: TranslationLang) => d.translations?.[lang]?.[key]?.[index],
      set: (d: Draft, lang: TranslationLang, value: string) => setListTranslation(d, lang, key, index, value),
    }] : []);
  });
  const names = (draft.board?.steps ?? []).filter((step) => step.name.trim() && !isDefaultStepName(step.name)).map((step): Slot => {
    const find = (d: Draft) => d.board?.steps.find((item) => item.id === step.id);
    return {
      field: 'step name on the drawing', polish: (d) => find(d)?.name, value: (d, lang) => find(d)?.names?.[lang],
      set: (d, lang, value) => d.board ? { ...d, board: setStepTranslation(d.board, step.id, lang, value) } : d,
    };
  });
  return [...texts, ...names];
}

const untranslated = (draft: Draft, lang: TranslationLang) => slots(draft).filter((slot) => !slot.value(draft, lang)?.trim());

export const needsTranslation = (draft: Draft): boolean =>
  (['en', 'es'] as const).some((lang) => untranslated(draft, lang).length > 0);

/**
 * Translates what is still missing, then has every new text checked once more. Texts already there stay.
 * Returns a function that puts the result into the draft as it is by then: a Polish text changed in the
 * meantime, or a translation typed by hand, wins.
 */
export async function translateMissing(draft: Draft, translate: Translate): Promise<(latest: Draft) => Draft> {
  const done = await Promise.all((['en', 'es'] as const).map(async (lang) => {
    const missing = untranslated(draft, lang);
    if (!missing.length) return [];
    const items = missing.map((slot) => ({ field: slot.field, text: slot.polish(draft)! }));
    const first = await translate(lang, items);
    const checked = await translate(lang, items.map((item, index) => ({ ...item, current: first[index]! })));
    return missing.map((slot, index) => ({ slot, lang, text: checked[index]! }));
  }));
  return (latest) => done.flat().reduce((next, { slot, lang, text }) =>
    slot.polish(latest) === slot.polish(draft) && !slot.value(latest, lang)?.trim() ? slot.set(next, lang, text) : next, latest);
}

/** After a Polish text changes, its old translations no longer match, so they are cleared. */
export function clearOutdated(before: Draft, after: Draft): Draft {
  let next = after;
  for (const lang of ['en', 'es'] as const) {
    for (const field of TRANSLATED_TEXTS) {
      if (before[field].trim() !== after[field].trim() && next.translations?.[lang]?.[field]) next = setTranslation(next, lang, { [field]: '' });
    }
    for (const field of TRANSLATED_LISTS) {
      before[field].forEach((item, index) => {
        if (item.trim() !== (after[field][index] ?? '').trim() && next.translations?.[lang]?.[field]?.[index]) {
          next = setListTranslation(next, lang, field, index, '');
        }
      });
    }
  }
  return next;
}
