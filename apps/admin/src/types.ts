export type Lang = 'pl' | 'en' | 'es';

export type Draft = {
  id: string;
  kind: 'rondo' | 'throwin';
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
