import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const dictionaries = {
  rondo: 'age,rondo_goal,rondo_type,level,positional,players,access',
  throwin: 'age,throwin_goal,zone,solution_type,side,throw_direction,level,access',
};

export async function readRows(baseUrl, key, table, params) {
  const url = new URL(`/rest/v1/${table}`, baseUrl);
  url.search = new URLSearchParams(params);
  const rows = [];
  for (;;) {
    url.searchParams.set('offset', String(rows.length));
    url.searchParams.set('limit', '500');
    const response = await fetch(url, { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Could not load ${table} (HTTP ${response.status}).`);
    const page = await response.json();
    if (page.length === 0) return rows;
    rows.push(...page);
  }
}

/** Client indexes contain only public metadata and setup thumbnails. */
export async function writeLibraryIndexes(dist, library, languages, env = process.env) {
  const { VITE_SUPABASE_URL: baseUrl, VITE_SUPABASE_ANON_KEY: key } = env;
  if (Boolean(baseUrl) !== Boolean(key)) throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  const detail = library === 'rondo' ? 'rondo_details!inner(format,players,rondo_type,positional)'
    : 'throwin_details!inner(zone,solution_type,players_in_action,side,throw_direction)';
  const [rows, terms] = baseUrl ? await Promise.all([
    readRows(baseUrl, key, 'drills', {
      select: `id,code,access,age_groups,main_goal,extra_goals,sort_weight,thumb_path,level,${detail},drill_translations!inner(locale,slug,title,summary,area)`,
      library: `eq.${library}`,
      status: 'eq.ready',
      published_at: 'lte.now',
      'drill_translations.is_complete': 'eq.true',
      order: 'published_at.desc,code.asc',
    }),
    readRows(baseUrl, key, 'dictionary_terms', {
      select: 'list,code,label_en,label_pl,label_es',
      list: `in.(${dictionaries[library]})`,
      order: 'list,sort,code',
    }),
  ]) : [[], []];
  const directory = join(dist, 'data');
  await mkdir(directory, { recursive: true });
  const indexes = {};
  for (const language of languages) {
    const labels = {};
    for (const term of terms) {
      (labels[term.list] ??= {})[term.code] = term[`label_${language}`] ?? term.label_en;
    }
    const drills = rows.flatMap((row) => {
      const text = row.drill_translations.find(({ locale }) => locale === language);
      if (!text) return [];
      const thumbnail = row.thumb_path
        ? new URL(`/storage/v1/object/public/content-thumbs/${row.thumb_path.split('/').map(encodeURIComponent).join('/')}`, baseUrl).href
        : null;
      const details = library === 'rondo' ? {
        format: row.rondo_details.format, players: row.rondo_details.players, type: row.rondo_details.rondo_type, positional: row.rondo_details.positional,
      } : {
        zone: row.throwin_details.zone, side: row.throwin_details.side, direction: row.throwin_details.throw_direction,
        type: row.throwin_details.solution_type, players: row.throwin_details.players_in_action,
      };
      return [{
        id: row.id, code: row.code, access: row.access, ages: row.age_groups, goal: row.main_goal,
        extraGoals: row.extra_goals, level: row.level, weight: row.sort_weight, thumbnail,
        slug: text.slug, title: text.title, summary: text.summary, area: text.area,
        ...details,
      }];
    });
    indexes[language] = { drills, labels };
    await writeFile(join(directory, `index.${language}.json`), JSON.stringify(indexes[language]));
  }
  return indexes;
}
