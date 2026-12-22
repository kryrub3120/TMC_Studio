import { DefenceCollection, DefenceCollections } from './DefenceCollections';
import { DefenceCard } from './DefenceCard';
import { DefenceHome } from './DefenceHome';
import { DefencePhasePage } from './DefencePhasePage';
import { site as metadata } from './site';

export const site = {
  ...metadata, library: 'defence' as const, home: DefenceHome,
  interactivePages: { drill: DefenceCard, collections: DefenceCollections, collection: DefenceCollection, phase: DefencePhasePage },
};
