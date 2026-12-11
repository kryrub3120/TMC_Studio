import { RondoCard } from './RondoCard';
import { RondoLibrary } from './RondoLibrary';
import { RondoCollection, RondoCollections } from './RondoCollections';
import { RondoHome } from './RondoHome';
import { site as metadata } from './site';

export const site = { ...metadata, library: 'rondo' as const, home: RondoHome, interactivePages: { drill: RondoCard, library: RondoLibrary, collection: RondoCollection, collections: RondoCollections } };
