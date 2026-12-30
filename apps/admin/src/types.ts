export type Lang = 'pl' | 'en' | 'es';

export const KINDS = ['rondo', 'throwin', 'defence'] as const;

export function isDraftKind(value: unknown): value is Draft['kind'] {
  return KINDS.some(kind => kind === value);
}

/** Lists follow the order of the Polish ones; a missing text is an empty string. */
export const TRANSLATED_TEXTS = ['title', 'description', 'zone'] as const;
export const TRANSLATED_LISTS = ['steps', 'coaching', 'mistakes', 'easier', 'harder', 'variants'] as const;
export type TranslatedText = typeof TRANSLATED_TEXTS[number];
export type TranslatedList = typeof TRANSLATED_LISTS[number];
export type TranslationLang = Exclude<Lang, 'pl'>;
export type DraftTranslation = Partial<Record<TranslatedText, string> & Record<TranslatedList, string[]>>;

export type Draft = {
  id: string;
  kind: typeof KINDS[number];
  phase?: string;
  unit?: string;
  goal?: string;
  age?: string;
  level?: string;
  format?: string;
  rondoType?: string;
  positional?: string;
  fieldShape?: string;
  side?: string;
  solutionType?: string;
  throwDirection?: string;
  revision: number;
  title: string;
  description: string;
  players: string;
  zone: string;
  steps: string[];
  coaching: string[];
  mistakes: string[];
  easier: string[];
  harder: string[];
  variants: string[];
  access: 'free' | 'premium';
  projectId: string | null;
  board: import('@tmc/core').BoardDocument | null;
  translations?: Partial<Record<TranslationLang, DraftTranslation>>;
};

/** Where the Polish version of a published drill lives. */
export const DRILL_URLS: Record<Draft['kind'], string> = {
  rondo: 'https://rondopedia.com/pl/ronda/',
  throwin: 'https://throwinpedia.com/pl/auty/',
  defence: 'https://defensopedia.com/pl/cwiczenia/',
};
