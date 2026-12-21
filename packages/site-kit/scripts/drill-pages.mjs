import { readRows } from './library-index.mjs';

const translation = 'locale,slug,title,summary,area,equipment,duration_note,tags,seo_title,seo_description,updated_at';
const contents = 'description,setup,steps,roles,signal,coaching_points,mistakes,easier,harder,variants,safety,practice,updated_at';
const facts = {
  rondo: 'format,players,rondo_type,positional,field_shape,work_min,rest_min,sets',
  throwin: 'zone,side,solution_type,throw_direction,players_in_action',
  defence: 'phase,unit,format,players,work_min,rest_min,sets',
};
const lists = {
  rondo: ['age', 'level', 'rondo_goal', 'rondo_type', 'positional', 'field_shape'],
  throwin: ['age', 'level', 'throwin_goal', 'zone', 'side', 'solution_type', 'throw_direction', 'innovation'],
  defence: ['age', 'level', 'defence_goal', 'defence_phase', 'defence_unit', 'innovation'],
};

/**
 * Sample drills (R-9xx, A-9xx, D-9xx; content/samples) show how pages look before real drills exist.
 * They stay out of search engines and the sitemap.
 */
export const isSampleDrill = (code) => /^[RAD]-9\d\d$/.test(code);

/** Prerender uses the public key and never requests full Premium rows. */
export async function loadDrillPages(library, indexes, env = process.env) {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = env;
  if (!url && !key) return [];
  if (!url || !key) throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  const detail = `${library}_details`;
  const filters = {
    library: `eq.${library}`,
    status: 'eq.ready',
    published_at: 'lte.now',
    'drill_translations.is_complete': 'eq.true',
    order: 'code.asc',
  };
  const [rows, freeRows, terms] = await Promise.all([
    readRows(url, key, 'drills', {
      ...filters,
      select: `id,code,access,age_groups,level,innovation,main_goal,extra_goals,updated_at,${detail}!inner(${facts[library]}),drill_translations!inner(${translation})`,
    }),
    readRows(url, key, 'drills', {
      ...filters,
      access: 'eq.free',
      select: `id,access,drill_translations!inner(locale,drill_contents(${contents})),drill_assets(board_document,video_url,updated_at)`,
    }),
    readRows(url, key, 'dictionary_terms', {
      select: 'list,code,label_en,label_pl,label_es',
      list: `in.(${lists[library].join(',')})`,
      order: 'list,sort,code',
    }),
  ]);

  const free = new Map(freeRows.filter((row) => row.access === 'free').map((row) => [row.id, row]));
  const name = { rondo: 'rondo', throwin: 'throwIn', defence: 'defenceDrill' }[library];
  return rows.map((row) => Object.fromEntries(row.drill_translations.map((text) => {
    const { locale } = text;
    const index = indexes?.[locale];
    const labels = {};
    for (const term of terms) {
      (labels[term.list] ??= {})[term.code] = term[`label_${locale}`] ?? term.label_en;
    }
    const published = row.access === 'free' ? free.get(row.id) : undefined;
    const body = published?.drill_translations.find((entry) => entry.locale === locale)?.drill_contents;
    const asset = published?.drill_assets;
    if (row.access === 'free' && !body) throw new Error(`Missing free drill content for ${row.code} (${locale}).`);
    const thumbnail = index?.drills.find((drill) => drill.code === row.code)?.thumbnail ?? null;
    const related = (index?.drills ?? []).filter((drill) => drill.code !== row.code && drill.access === 'free')
      .sort((a, b) => Number(b.goal === row.main_goal) - Number(a.goal === row.main_goal) || b.weight - a.weight)
      .slice(0, 3);
    return [locale, {
      route: { name, slug: text.slug },
      title: text.seo_title || text.title,
      description: text.seo_description || text.summary,
      noindex: isSampleDrill(row.code),
      lastModified: [row.updated_at, text.updated_at, body?.updated_at, asset?.updated_at].sort().filter(Boolean).at(-1),
      image: thumbnail,
      interactive: {
        name: 'drill',
        data: {
          library, id: row.id, code: row.code, access: row.access, ages: row.age_groups, level: row.level,
          innovation: row.innovation, goal: row.main_goal, extraGoals: row.extra_goals, details: row[detail], text, thumbnail, related, labels,
          slugs: Object.fromEntries(row.drill_translations.map((item) => [item.locale, item.slug])),
          full: published ? { body, board: asset?.board_document ?? null, video: asset?.video_url ?? null } : null,
        },
      },
    }];
  })));
}
