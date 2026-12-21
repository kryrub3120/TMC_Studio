#!/usr/bin/env node
/**
 * Production guard: Premium drill content never reaches anonymous visitors (task C8-2).
 *
 * Two checks against the live system, using only the public anon key:
 * 1. Supabase REST as anon: Premium drills return no `drill_contents` and no
 *    `drill_assets` (board documents, videos). This catches an RLS regression
 *    on production, which the local pgTAP tests cannot see.
 * 2. Prerendered HTML: every Premium drill page listed in a site's sitemap is
 *    fetched and must not contain the markers of full drill content.
 *
 * Usage: SUPABASE_URL=… SUPABASE_ANON_KEY=… node scripts/check-premium-leak.mjs
 * Optional: PREMIUM_GUARD_SITES="rondo=rondopedia.com,throwin=throwinpedia.com"
 * Exit code 1 on any leak or failed request.
 */

/** Words that only appear when the full drill body or board was rendered. */
export const LEAK_MARKERS = /board_document|coaching_points|"steps"\s*:|data-drill-steps|data-coaching-points/;

const DEFAULT_SITES = { rondo: 'rondopedia.com', throwin: 'throwinpedia.com', defence: 'defensopedia.com' };

export function parseSites(value) {
  if (!value) return { ...DEFAULT_SITES };
  return Object.fromEntries(value.split(',').map((pair) => pair.trim().split('=')).filter(([k, v]) => k && v));
}

async function rest(fetchImpl, baseUrl, key, table, params) {
  const url = new URL(`/rest/v1/${table}`, baseUrl);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const response = await fetchImpl(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!response.ok) throw new Error(`${table}: HTTP ${response.status}`);
  return response.json();
}

function hasContent(value) {
  if (value == null) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

/** Check 1: anon REST. Returns the Premium translations (for check 2) and the problems found. */
export async function checkApi({ fetchImpl = fetch, baseUrl, key }) {
  const problems = [];
  const translations = await rest(fetchImpl, baseUrl, key, 'drill_translations', {
    select: 'locale,slug,drill_contents(*),drills!inner(code,access,library)',
    'drills.access': 'eq.premium',
  });
  for (const row of translations) {
    if (hasContent(row.drill_contents)) problems.push(`API: drill_contents visible for Premium ${row.drills.code} (${row.locale})`);
  }
  const assets = await rest(fetchImpl, baseUrl, key, 'drill_assets', {
    select: 'drill_id,drills!inner(code,access)',
    'drills.access': 'eq.premium',
  });
  for (const row of assets) problems.push(`API: drill_assets visible for Premium ${row.drills?.code ?? row.drill_id}`);
  return { translations, problems };
}

export function sitemapUrls(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
}

/** Check 2: prerendered HTML of every Premium drill page in the sitemaps. */
export async function checkHtml({ fetchImpl = fetch, sites, translations }) {
  const problems = [];
  let checked = 0;
  for (const [library, domain] of Object.entries(sites)) {
    const slugs = new Set(translations.filter((row) => row.drills.library === library).map((row) => row.slug));
    if (slugs.size === 0) continue;
    const response = await fetchImpl(`https://${domain}/sitemap.xml`);
    if (!response.ok) {
      problems.push(`HTML: ${domain}/sitemap.xml HTTP ${response.status}`);
      continue;
    }
    const pages = sitemapUrls(await response.text()).filter((url) => slugs.has(new URL(url).pathname.split('/').filter(Boolean).pop()));
    for (const url of pages) {
      const page = await fetchImpl(url);
      checked += 1;
      if (!page.ok) {
        problems.push(`HTML: ${url} HTTP ${page.status}`);
        continue;
      }
      const marker = (await page.text()).match(LEAK_MARKERS);
      if (marker) problems.push(`HTML: ${url} contains "${marker[0]}"`);
    }
  }
  return { checked, problems };
}

export async function main(env = process.env, fetchImpl = fetch, log = console) {
  const baseUrl = env.SUPABASE_URL;
  const key = env.SUPABASE_ANON_KEY;
  if (!baseUrl || !key) throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY (public anon key).');
  const api = await checkApi({ fetchImpl, baseUrl, key });
  const html = await checkHtml({ fetchImpl, sites: parseSites(env.PREMIUM_GUARD_SITES), translations: api.translations });
  const problems = [...api.problems, ...html.problems];
  log.log(`Premium translations: ${api.translations.length}; Premium pages checked: ${html.checked}`);
  if (api.translations.length === 0) log.log('No published Premium drills yet: nothing to compare, the check passes.');
  for (const problem of problems) log.error(`::error::${problem}`);
  return problems.length === 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().then((ok) => process.exit(ok ? 0 : 1), (error) => {
    console.error(`::error::${error.message}`);
    process.exit(1);
  });
}
