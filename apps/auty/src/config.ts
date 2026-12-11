import { ThrowinHome } from './ThrowinHome';
import { ThrowinZone } from './ThrowinZone';
import { site as metadata } from './site';

export const site = { ...metadata, library: 'throwin' as const, home: ThrowinHome, interactivePages: { zone: ThrowinZone } };
