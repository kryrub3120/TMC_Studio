import {
  inspectDrillRow, missingTranslationFields, TRANSLATION_LOCALES,
  type DrillTranslationFile, type Library, type SheetRow,
} from '@tmc/content';
import { boardFilePath, polishSource, projectId } from './input.ts';

export function renderReport(
  sheets: readonly { library: Library; rows: SheetRow[] }[],
  translations: ReadonlyMap<string, DrillTranslationFile>,
) {
  if (new Set(sheets.map(({ library }) => library)).size !== sheets.length) {
    throw new Error('Podaj różne arkusze: „Moje ronda”, „Moje auty”, „Moja obrona”.');
  }
  const lines = ['# Braki do statusu „Gotowe”'];
  for (const { library, rows } of sheets) {
    lines.push('', { rondo: '## Moje ronda', throwin: '## Moje auty', defence: '## Moja obrona' }[library], '',
      '| Wiersz | ID | Do uzupełnienia lub poprawy | EN | ES |',
      '| ---: | --- | --- | --- | --- |');
    const seen = new Set<string>();
    for (const [index, raw] of rows.entries()) {
      // Check required fields as if ready. Offline, dictionary labels cannot be verified.
      const number = index + 2;
      const result = inspectDrillRow({ ...raw, Status: 'Gotowe' }, library, (_, label) => label, number);
      if (result.kind === 'skipped') {
        if (Object.values(raw).some((cell) => cell?.trim())) {
          lines.push(`| ${number} | — | Pominięto (niepoprawne ID) | — | — |`);
        }
        continue;
      }
      const { row } = result;
      const gaps = new Set<string>();
      if (seen.has(row.code)) gaps.add('Powtórzone ID');
      seen.add(row.code);
      if (result.kind === 'error') {
        for (const { field } of result.errors) {
          if (!field.startsWith('Diagram')) gaps.add(field);
        }
      }
      try {
        if (!boardFilePath(row.diagram ?? '')) projectId(row.diagram ?? '');
      } catch {
        gaps.add('Link lub UUID diagramu TMC');
      }
      if (!row.coaching_points.length) gaps.add('Punkty coachingowe');
      if (!row.mistakes.length) gaps.add('Typowe błędy');
      if (library !== 'throwin') {
        if (!row.easier.length) gaps.add('Progresja – łatwiej');
        if (!row.harder.length) gaps.add('Progresja – trudniej');
      } else if (!row.variants.length) gaps.add('Warianty / decyzje');

      const source = polishSource(row);
      const locales = TRANSLATION_LOCALES.map((locale) => {
        const { title, description, steps } = row.translations[locale];
        const translated = {
          code: row.code, locale, title: title ?? undefined, description: description ?? undefined,
          steps, ...translations.get(`${row.code}.${locale}`),
        };
        const missing = missingTranslationFields(source, translated);
        // Title and description are required even when their Polish cells are empty.
        for (const field of ['title', 'description'] as const) {
          if (!source[field] && !translated[field]) missing.push(field);
        }
        return missing.join(', ') || 'OK';
      });
      lines.push(`| ${number} | ${row.code} | ${[...gaps].join(', ') || 'OK'} | ${locales.join(' | ')} |`);
    }
  }
  return lines.join('\n');
}
