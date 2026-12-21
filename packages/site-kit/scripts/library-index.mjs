import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const dictionaries = {
  rondo: 'age,rondo_goal,rondo_type,level,positional,players,access',
  throwin: 'age,throwin_goal,zone,solution_type,side,throw_direction,level,access',
  defence: 'age,defence_goal,defence_phase,defence_unit,level,access',
};

const detailColumns = {
  rondo: 'format,players,rondo_type,positional',
  throwin: 'zone,solution_type,players_in_action,side,throw_direction',
  defence: 'phase,unit,format,players',
};
const drillDetails = {
  rondo: ({ rondo_details: d }) => ({ format: d.format, players: d.players, type: d.rondo_type, positional: d.positional }),
  throwin: ({ throwin_details: d }) => ({
    zone: d.zone, side: d.side, direction: d.throw_direction, type: d.solution_type, players: d.players_in_action,
  }),
  defence: ({ defence_details: d }) => ({ phase: d.phase, type: d.unit, format: d.format ?? undefined, players: d.players }),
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
  const detail = `${library}_details!inner(${detailColumns[library]})`;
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
      return [{
        id: row.id, code: row.code, access: row.access, ages: row.age_groups, goal: row.main_goal,
        extraGoals: row.extra_goals, level: row.level, weight: row.sort_weight, thumbnail,
        slug: text.slug, title: text.title, summary: text.summary, area: text.area,
        ...drillDetails[library](row),
      }];
    });
    indexes[language] = { drills, labels };
    await writeFile(join(directory, `index.${language}.json`), JSON.stringify(indexes[language]));
  }
  return indexes;
}
