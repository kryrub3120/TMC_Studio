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
