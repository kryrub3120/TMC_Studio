import { renderReport } from './report.ts';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { createDictionaryLookup, parseDrillRow, type Database } from '@tmc/content';
import { applyRow, hasChanges, planRow, readResult, verifySlugs, type ImportPlan } from './database.ts';
import { readSheet, readTranslations } from './input.ts';

const translationDirectory = fileURLToPath(new URL('../../content/translations/', import.meta.url));

async function loadSheet(path: string) {
  try {
    return await readSheet(path);
  } catch (error) {
    // CSV parser exceptions include input cells. Keep private sheet content out of logs.
    if (error instanceof Error && 'code' in error) throw new Error('Nie można odczytać CSV. Sprawdź plik i format eksportu.');
    throw error;
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      file: { type: 'string', multiple: true },
      report: { type: 'boolean' },
      apply: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      reslug: { type: 'boolean' },
      translations: { type: 'string', multiple: true },
      help: { type: 'boolean' },
    },
  });
  const usage = [
    'pnpm content:import --file <csv> [--dry-run | --apply] [--reslug] [--translations <katalog>]',
    'pnpm content:import --report --file <csv> [--file <csv>…] [--translations <katalog>]',
  ].join('\n');
  if (values.help) {
    console.log(usage);
    return;
  }
  const files = values.file ?? [];
  if (!files.length || (values.apply && values['dry-run'])) throw new Error(usage);
  if (values.report) {
    if (values.apply || values['dry-run'] || values.reslug || files.length > 3) throw new Error(usage);
    const [sheets, translations] = await Promise.all([
      Promise.all(files.map(loadSheet)),
      readTranslations(translationDirectory, values.translations ?? []),
    ]);
    console.log(renderReport(sheets, translations));
    return;
  }
  if (files.length !== 1) throw new Error(usage);
  const apiUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!apiUrl || !serviceKey) throw new Error('Ustaw SUPABASE_URL i SUPABASE_SERVICE_ROLE_KEY w .env.content lub w CI.');

  const [{ library, rows }, translations] = await Promise.all([
    loadSheet(files[0]!),
    readTranslations(translationDirectory, values.translations ?? []),
  ]);
  const db = createClient<Database>(apiUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const dictionary = createDictionaryLookup(await readResult('Słownik', db.from('dictionary_terms')
    .select('list, code, label_pl').order('list').order('code')) ?? []);
  const report = { new: 0, changed: 0, unchanged: 0, skipped: 0, invalid: 0 };
  const plans: ImportPlan[] = [];
  const codes = new Set<string>();
  for (const [index, raw] of rows.entries()) {
    const number = index + 2;
    const parsed = parseDrillRow(raw, library, dictionary, number);
    for (const issue of parsed.warnings) console.warn(`Wiersz ${number}, ${issue.field}: ${issue.code}.`);
    if (parsed.kind === 'skipped') {
      report.skipped++;
      continue;
    }
    if (parsed.kind === 'error') {
      report.invalid++;
      for (const issue of parsed.errors) console.error(`Wiersz ${number}, ${issue.field}: ${issue.code}.`);
      continue;
    }
    const row = parsed.row;
    if (codes.has(row.code)) {
      report.invalid++;
      console.error(`Wiersz ${number}: powtórzony kod ${row.code}.`);
      continue;
    }
    codes.add(row.code);
    try {
      const plan = await planRow(db, row, raw, number, translations, Boolean(values.reslug));
      plans.push(plan);
      for (const warning of plan.warnings) console.warn(`Wiersz ${number}, ${row.code}: ${warning}`);
      if (!plan.old) report.new++;
      else if (hasChanges(plan)) report.changed++;
      else report.unchanged++;
    } catch (error) {
      report.invalid++;
      console.error(`Wiersz ${number}, ${row.code}: ${error instanceof Error ? error.message : 'Błąd walidacji.'}`);
    }
  }
  console.log(`${values.apply ? 'Zapis' : 'Próba'} (${library})`);
  console.table(report);
  if (report.invalid) throw new Error('Popraw błędy walidacji przed zapisem.');
  await verifySlugs(db, plans);
  if (!values.apply) return;

  const changes = plans.filter(hasChanges);
  for (const plan of changes) await applyRow(db, plan);
  if (changes.length) await triggerBuilds();
}

async function triggerBuilds() {
  const hooks = ['NETLIFY_BUILD_HOOK_RONDO', 'NETLIFY_BUILD_HOOK_AUTY', 'NETLIFY_BUILD_HOOK_DEFENSO'] as const;
  const results = await Promise.allSettled(hooks.map(async (name) => {
    const hook = process.env[name];
    if (!hook) {
      console.warn(`${name}: brak konfiguracji.`);
      return;
    }
    const url = new URL(hook);
    if (url.origin !== 'https://api.netlify.com' || !url.pathname.startsWith('/build_hooks/')) throw new Error();
    const response = await fetch(url, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error();
  }));
  const failed = hooks.filter((_, index) => results[index].status === 'rejected');
  if (failed.length) throw new Error(`Dane zapisane. Nie udało się uruchomić buildów: ${failed.join(', ')}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Import nie powiódł się.');
  process.exitCode = 1;
});
