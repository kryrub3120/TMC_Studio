export type Lang = 'pl' | 'en' | 'es';

export const KINDS = ['rondo', 'throwin', 'defence'] as const;

export function isDraftKind(value: unknown): value is Draft['kind'] {
  return KINDS.some(kind => kind === value);
}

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
};

/** Where a published drill lives. The panel publishes the Polish version. */
export const DRILL_URLS: Record<Draft['kind'], string> = {
  rondo: 'https://rondopedia.com/pl/ronda/',
  throwin: 'https://throwinpedia.com/pl/auty/',
  defence: 'https://defensopedia.com/pl/cwiczenia/',
};
