import { metadata } from './site';
import { StoreHome, StoreNotFound } from './StoreHome';

export const site = { ...metadata, home: StoreHome, notFound: StoreNotFound };
