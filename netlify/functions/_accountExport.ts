/**
 * Account data export (GDPR right of access and portability).
 *
 * One JSON file with everything stored for the account: the profile, the terms accepted
 * when it was made (auth app_metadata), TMC Studio
 * projects, folders, tags and club memberships, and the content-site data
 * (saved drills, training plans with their items, entitlements, mailing-list
 * entries by e-mail). Reads run with the service role after the caller's JWT
 * was verified, always filtered by the caller's own id or e-mail.
 *
 * A synchronous Netlify Function may return about 6 MB. When the full file is
 * larger, the board documents of the projects are left out and the file says
 * so: every project can still be exported from the editor.
 */

export interface ExportQuery {
  table: string;
  select: string;
  /** Equality filter, always on the caller's own id or e-mail. */
  eq: [column: string, value: string];
  order: string;
  pageSize?: number;
}

export interface ExportReader {
  /** Every row that matches, read page by page. Throws when a page fails. */
  readAll(query: ExportQuery): Promise<unknown[]>;
  /** The caller's profile row. Throws when it cannot be read. */
  profile(userId: string): Promise<unknown>;
  /** The app_metadata of the caller's auth user. Throws when it cannot be read. */
  appMetadata(userId: string): Promise<Record<string, unknown>>;
}

export const EXPORT_MAX_BYTES = 5_500_000;

export const SUBSCRIBER_EXPORT_COLUMNS =
  'id,email,list,locale,source_site,consent_version,consent_at,confirmed_at,unsubscribed_at';

const PROJECT_SUMMARY_COLUMNS =
  'id,name,description,thumbnail_url,is_public,is_template,version,created_at,updated_at';

export interface AccountExport {
  exported_at: string;
  profile: unknown;
  /** Written once by welcome-account.ts; accounts made before it have none. */
  terms_consent: { terms_version: unknown; accepted_at: unknown } | null;
  projects: unknown[];
  projects_without_documents?: true;
  project_folders: unknown[];
  project_tags: unknown[];
  organization_memberships: unknown[];
  saved_drills: unknown[];
  training_plans: unknown[];
  training_plan_items: unknown[];
  entitlements: unknown[];
  shared_animations: unknown[];
  shared_sessions: unknown[];
  squads: unknown[];
  squad_players: unknown[];
  subscribers: unknown[];
}

export async function buildAccountExport(
  reader: ExportReader,
  user: { id: string; email?: string | null },
  options: { now?: Date; maxBytes?: number } = {},
): Promise<AccountExport> {
  const { id } = user;
  const email = user.email?.trim().toLowerCase();
  const byUser = (table: string, order: string, select = '*'): ExportQuery => ({ table, select, eq: ['user_id', id], order });

  const [
    profile,
    appMetadata,
    projects,
    project_folders,
    project_tags,
    organization_memberships,
    saved_drills,
    training_plans,
    training_plan_items,
    entitlements,
    shared_animations,
    shared_sessions,
    squads,
    squad_players,
    subscribers,
  ] = await Promise.all([
    reader.profile(id),
    reader.appMetadata(id),
    // Board documents can be large: smaller pages keep each response modest.
    reader.readAll({ ...byUser('projects', 'id'), pageSize: 50 }),
    reader.readAll(byUser('project_folders', 'id')),
    reader.readAll(byUser('project_tags', 'id')),
    reader.readAll(byUser('organization_members', 'id', 'organization_id,role,created_at,organizations(name)')),
    reader.readAll(byUser('saved_drills', 'drill_id')),
    reader.readAll(byUser('training_plans', 'id')),
    reader.readAll({
      table: 'training_plan_items',
      select: '*,training_plans!inner(user_id)',
      eq: ['training_plans.user_id', id],
      order: 'id',
    }),
    reader.readAll(byUser('entitlements', 'id')),
    // Which links there are; what they show is a copy of the projects above.
    reader.readAll(byUser('shared_animations', 'id', 'id,project_id,title,view,created_at,updated_at,revoked_at')),
    reader.readAll(byUser('shared_sessions', 'id', 'id,project_id,title,payload,created_at,updated_at,revoked_at')),
    reader.readAll({ table: 'squads', select: '*', eq: ['owner_id', id], order: 'id' }),
    reader.readAll({
      table: 'squad_players',
      select: '*,squads!inner(owner_id)',
      eq: ['squads.owner_id', id],
      order: 'id',
    }),
    email
      ? reader.readAll({ table: 'subscribers', select: SUBSCRIBER_EXPORT_COLUMNS, eq: ['email', email], order: 'id' })
      : Promise.resolve([]),
  ]);

  const data: AccountExport = {
    exported_at: (options.now ?? new Date()).toISOString(),
    profile,
    terms_consent: appMetadata.terms_version
      ? { terms_version: appMetadata.terms_version, accepted_at: appMetadata.terms_accepted_at }
      : null,
    projects,
    project_folders,
    project_tags,
    organization_memberships,
    saved_drills,
    training_plans,
    training_plan_items,
    entitlements,
    shared_animations,
    shared_sessions,
    squads,
    squad_players,
    subscribers,
  };

  if (serializeAccountExport(data).length <= (options.maxBytes ?? EXPORT_MAX_BYTES)) return data;
  return { ...data, projects: projects.map(withoutDocument), projects_without_documents: true };
}

export function serializeAccountExport(data: AccountExport): Buffer {
  return Buffer.from(JSON.stringify(data, null, 2), 'utf8');
}

function withoutDocument(project: unknown): unknown {
  if (!project || typeof project !== 'object') return project;
  const summary: Record<string, unknown> = {};
  for (const column of PROJECT_SUMMARY_COLUMNS.split(',')) {
    if (column in project) summary[column] = (project as Record<string, unknown>)[column];
  }
  return summary;
}
