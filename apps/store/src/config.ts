import { StorePass } from './StorePass';
import { StoreEbookConfirm } from './StoreEbookConfirm';
import { StoreEbook } from './StoreEbook';
import { metadata } from './site';
import { StoreAccount } from './StoreAccount';
import { StoreHome, StoreNotFound } from './StoreHome';

export const site = { ...metadata, interactivePages: { ...metadata.interactivePages, pass: StorePass, ebook: StoreEbook, ebookConfirm: StoreEbookConfirm }, account: StoreAccount, home: StoreHome, notFound: StoreNotFound };
