/**
 * @tmc/content — shared types for the content libraries (Rondopedia, Throwinpedia, Defensopedia).
 *
 * `Database` is generated from Supabase (db.types.ts). Postgres CHECK constraints come out as
 * plain `string`, so the unions below narrow them; db.types.test.ts keeps them in step with
 * the migration.
 */
import type { Database, Tables } from './db.types';

export type { Database, Json, Tables, TablesInsert, TablesUpdate } from './db.types';

export const LIBRARIES = ['rondo', 'throwin', 'defence'] as const;
export type Library = (typeof LIBRARIES)[number];

export const LOCALES = ['pl', 'en', 'es'] as const;
export type ContentLocale = (typeof LOCALES)[number];

export const ACCESS_LEVELS = ['free', 'premium'] as const;
export type Access = (typeof ACCESS_LEVELS)[number];

export const DRILL_STATUSES = ['draft', 'in_progress', 'ready', 'archived'] as const;
export type DrillStatus = (typeof DRILL_STATUSES)[number];

export const COLLECTION_STATUSES = ['draft', 'ready', 'archived'] as const;
export type CollectionStatus = (typeof COLLECTION_STATUSES)[number];

export const PLAN_KINDS = ['session', 'match'] as const;
export type PlanKind = (typeof PLAN_KINDS)[number];

export const CONTENT_PRODUCTS = ['rondo_premium', 'throwin_premium', 'defence_premium', 'pass'] as const;
export type ContentProduct = (typeof CONTENT_PRODUCTS)[number];

export const ENTITLEMENT_STATUSES = [
  'trialing', 'active', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid', 'paused',
] as const;
export type EntitlementStatus = (typeof ENTITLEMENT_STATUSES)[number];

export const SUBSCRIBER_LISTS = ['newsletter_rondo', 'newsletter_throwin', 'ebook_rondo_50', 'ebook_throwin', 'ebook_defence'] as const;
export type SubscriberList = (typeof SUBSCRIBER_LISTS)[number];

export const SOURCE_SITES = ['rondopedia.com', 'throwinpedia.com', 'tacticsmadeclear.store'] as const;
export type SourceSite = (typeof SOURCE_SITES)[number];

/** Row types with the CHECK-constrained columns narrowed. */
export type Drill = Omit<Tables<'drills'>, 'library' | 'access' | 'status'> & {
  library: Library;
  access: Access;
  status: DrillStatus;
};
export type DrillTranslation = Omit<Tables<'drill_translations'>, 'locale'> & { locale: ContentLocale };
export type DrillContent = Omit<Tables<'drill_contents'>, 'locale'> & { locale: ContentLocale };
export type RondoDetails = Tables<'rondo_details'>;
export type ThrowinDetails = Tables<'throwin_details'>;
export type DefenceDetails = Tables<'defence_details'>;
export type DrillAssets = Tables<'drill_assets'>;
export type DictionaryTerm = Tables<'dictionary_terms'>;
export type Collection = Omit<Tables<'collections'>, 'library' | 'access' | 'status'> & {
  library: Library;
  access: Access;
  status: CollectionStatus;
};
export type CollectionTranslation = Omit<Tables<'collection_translations'>, 'locale'> & { locale: ContentLocale };
export type CollectionItem = Tables<'collection_items'>;
export type SavedDrill = Tables<'saved_drills'>;
export type TrainingPlan = Omit<Tables<'training_plans'>, 'library' | 'kind'> & { library: Library; kind: PlanKind };
export type TrainingPlanItem = Tables<'training_plan_items'>;
export type Entitlement = Omit<Tables<'entitlements'>, 'product' | 'status' | 'billing_cycle'> & {
  product: ContentProduct;
  status: EntitlementStatus;
  billing_cycle: 'monthly' | 'yearly' | null;
};

/** Content-library tables added by migrations 20261210220000 and 20261222090000 (defence_details). */
export const CONTENT_TABLES = [
  'dictionary_terms',
  'drills',
  'drill_editorial',
  'rondo_details',
  'throwin_details',
  'defence_details',
  'drill_assets',
  'drill_translations',
  'drill_contents',
  'drill_slug_aliases',
  'collections',
  'collection_translations',
  'collection_items',
  'saved_drills',
  'training_plans',
  'training_plan_items',
  'entitlements',
  'subscribers',
] as const satisfies ReadonlyArray<keyof Database['public']['Tables']>;

export {
  createDictionaryLookup,
  createSlug,
  parseAccess,
  parseDrillCode,
  parseDuration,
  parseList,
  parseRoles,
  parseStatus,
  parseSteps,
} from './sheet-fields.js';
export type { DictionaryLookup, SheetRole, SheetStep } from './sheet-fields.js';
export { inspectDrillRow, parseDrillRow } from './sheet-row.js';
export type { DrillRowResult, ParsedDrillRow, SheetIssue, SheetRow } from './sheet-row.js';
export { missingTranslationFields, TRANSLATION_LOCALES, validateTranslationFile } from './translations.js';
export type { DrillSourceText, DrillTranslationFile, TranslationLocale } from './translations.js';
