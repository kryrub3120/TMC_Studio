import { ThrowinCard } from './ThrowinCard';
import { ThrowinHome } from './ThrowinHome';
import { site as metadata } from './site';

export const site = { ...metadata, home: ThrowinHome, interactivePages: { drill: ThrowinCard } };
