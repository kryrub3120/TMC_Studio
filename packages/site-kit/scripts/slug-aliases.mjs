// Build-only read of public metadata. The inner joins apply the same RLS
// visibility as the published drill pages, including translation completeness.
export async function loadSlugAliases(site, env = process.env) {
  const library = { rondopedia: 'rondo', throwinpedia: 'throwin', defensopedia: 'defence' }[site.id];
  const { VITE_SUPABASE_URL: baseUrl, VITE_SUPABASE_ANON_KEY: key } = env;
  if (!library || (!baseUrl && !key)) return [];
  if (!baseUrl || !key) throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');

  const url = new URL('/rest/v1/drill_slug_aliases', baseUrl);
  url.search = new URLSearchParams({
    select: 'locale,old_slug,drill:drills!inner(library,translations:drill_translations!inner(locale,slug))',
    'drill.library': `eq.${library}`,
    order: 'locale,old_slug',
  });

  const aliases = [];
  let offset = 0;
  while (true) {
    url.searchParams.set('offset', String(offset));
    url.searchParams.set('limit', '500');
    const response = await fetch(url, { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Could not load drill slug aliases (HTTP ${response.status}).`);
    const rows = await response.json();
    if (rows.length === 0) return aliases;
    for (const row of rows) {
      const translation = row.drill.translations.find(({ locale }) => locale === row.locale);
      if (translation) aliases.push({ locale: row.locale, old_slug: row.old_slug, slug: translation.slug });
    }
    offset += rows.length;
  }
}
