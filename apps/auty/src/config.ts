import { ThrowinCard } from './ThrowinCard';
import { ThrowinHome } from './ThrowinHome';
import { site as metadata } from './site';

export const site = { ...metadata, library: 'throwin' as const, home: ThrowinHome, interactivePages: { drill: ThrowinCard } };
