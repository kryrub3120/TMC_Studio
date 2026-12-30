import {
  TRANSLATED_LISTS, TRANSLATED_TEXTS,
  type Draft, type DraftTranslation, type TranslatedList, type TranslatedText, type TranslationLang,
} from './types';

const filled = (value: string | undefined) => Boolean(value?.trim());

/** Fields to translate: filled in Polish. The zone of a throw-in is a dictionary code, not a text. */
export function translatable(draft: Draft): (TranslatedText | TranslatedList)[] {
  return [
    ...TRANSLATED_TEXTS.filter((field) => filled(draft[field]) && !(field === 'zone' && draft.kind === 'throwin')),
    ...TRANSLATED_LISTS.filter((field) => draft[field].some(filled)),
  ];
}

/** Fields still missing in `lang`. The site shows a language only when nothing is missing. */
export function missingTranslation(draft: Draft, lang: TranslationLang): (TranslatedText | TranslatedList)[] {
  const texts = draft.translations?.[lang] ?? {};
  return translatable(draft).filter((field) => {
    const polish = draft[field];
    if (typeof polish === 'string') return !filled(texts[field as TranslatedText]);
    return polish.some((item, index) => filled(item) && !filled(texts[field as TranslatedList]?.[index]));
  });
}

/** Empty texts are dropped, so an untouched language leaves no trace in the draft. */
export function setTranslation(draft: Draft, lang: TranslationLang, change: DraftTranslation): Draft {
  const texts = Object.fromEntries(Object.entries({ ...draft.translations?.[lang], ...change })
    .filter(([, value]) => typeof value === 'string' ? value !== '' : value?.some((item) => item !== ''))) as DraftTranslation;
  const translations = { ...draft.translations, [lang]: texts };
  if (!Object.keys(texts).length) delete translations[lang];
  const next = { ...draft, translations };
  if (!Object.keys(translations).length) delete (next as Draft).translations;
  return next;
}

export function setListTranslation(
  draft: Draft, lang: TranslationLang, field: TranslatedList, index: number, value: string,
): Draft {
  const current = draft.translations?.[lang]?.[field] ?? [];
  return setTranslation(draft, lang, {
    [field]: draft[field].map((_, position) => position === index ? value : current[position] ?? ''),
  });
}

/** Moves or removes a Polish list item together with its translations. */
export function arrangeList(draft: Draft, field: TranslatedList, arrange: (items: string[]) => string[]): Draft {
  let next: Draft = { ...draft, [field]: arrange(draft[field]) };
  for (const lang of ['en', 'es'] as const) {
    const list = draft.translations?.[lang]?.[field];
    if (list) next = setTranslation(next, lang, { [field]: arrange(draft[field].map((_, index) => list[index] ?? '')) });
  }
  return next;
}
