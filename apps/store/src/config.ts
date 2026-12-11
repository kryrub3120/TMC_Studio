import { metadata } from './site';
import { StoreAccount } from './StoreAccount';
import { StoreHome, StoreNotFound } from './StoreHome';

export const site = { ...metadata, account: StoreAccount, home: StoreHome, notFound: StoreNotFound };
