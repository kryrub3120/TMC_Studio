import { RondoCard } from './RondoCard';
import { RondoHome } from './RondoHome';
import { site as metadata } from './site';

export const site = { ...metadata, home: RondoHome, interactivePages: { drill: RondoCard } };
